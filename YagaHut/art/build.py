"""Bonelegs art build.

  python art/build.py cut      raw sheets (art/gen/raw) -> keyed, component-cut sprites in art/cuts/<sheet>/<name>.png + cuts.json
  python art/build.py export   cuts -> game/assets (webp, transparent), atlas json, art/parcalar.json
  python art/build.py all      both

Cutting follows CONNECTED COMPONENTS: a sprite is every component whose centroid falls in its slot, so a part that leans
into the neighbouring grid cell is kept whole and the neighbour's pixels are masked out of the crop (no straight column cuts).
Sheets are painted on a flat backdrop (the image model has no transparent output): grey for solid sprites, black for effects.
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'gen', 'raw')
CUTS = os.path.join(HERE, 'cuts')
GAME = os.path.normpath(os.path.join(HERE, '..', 'game', 'assets'))


def grid(names, cols, rows, box=(0, 0, 1, 1)):
    x0, y0, x1, y1 = box
    out = {}
    for i, n in enumerate(names):
        c, r = i % cols, i // cols
        out[n] = (x0 + (x1 - x0) * c / cols, y0 + (y1 - y0) * r / rows, x0 + (x1 - x0) * (c + 1) / cols, y0 + (y1 - y0) * (r + 1) / rows)
    return out


# sheet -> backdrop kind, slots {name: fractional rect}; per-sprite alpha mode for the black sheet
SHEETS = {
    's1_semboller': dict(bg='grey', slots=grid(['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1', 'X', 'We'], 4, 3)),
    's2_ozel': dict(bg='grey', slots=grid(['W_full', 'W_body', 'W_pestle', 'W_ribbon', 'S_full', 'S_ring', 'S_rays', 'S_ribbon',
                                           'S_eyes', 'S_hand', 'L2_drop', 'L3_eye'], 4, 3)),
    's3_parcalar': dict(bg='grey', slots=grid(['H1_eye', 'H1_pupil', 'H1_lid', 'H1_mouth', 'H1_ear', 'H2_top', 'H2_bottom', 'H2_small',
                                               'H2_gold', 'H4_drop', 'H5_jaw', 'H5_tongue', 'H5_lid', 'H5_feather', 'H4_bubble',
                                               'H4_foam', 'H4_steam', 'H3_cap', 'H3_base', 'H3_needle'], 5, 4)),
    'f1_fenerler': dict(bg='grey', slots=dict(stakeA=(0, 0, .19, 1), stakeB=(.19, 0, .37, 1),
                                              **grid(['skull', 'jaw', 'plaque', 'embers', 'flame_s', 'flame_b', 'flame_g', 'fireball', 'crow'],
                                                     3, 1, (.37, 0, 1, 1)))),
    'fx1_efekt': dict(bg='black', slots=grid(['spark', 'ember', 'lick', 'comet', 'splinter', 'feather', 'leaf', 'bone', 'smoke', 'dust',
                                              'rays', 'ring'], 4, 3),
                      luma=['spark', 'ember', 'lick', 'comet', 'smoke', 'dust', 'rays', 'ring']),
    't1_logo': dict(bg='grey', slots=dict(logo=(0, 0, 1, 1))),
    'h1_kulube': dict(bg='grey', slots=dict(roof=(0, 0, 1, .36), frame=(0, .36, 1, 1))),
    'h2_bacak': dict(bg='grey', slots=dict(**grid(['thigh', 'shin', 'foot'], 3, 1, (0, 0, 1, .62)),
                                           **grid(['chimney', 'eyes', 'tuft'], 3, 1, (0, .62, 1, 1)))),
    'bn1_bonus': dict(bg='grey', slots=dict(roof_back=(0, 0, 1, .36), door=(0, .36, .21, 1), side=(.21, .36, .33, 1), witch=(.33, .36, .555, 1),
                                            card=(.555, .36, .69, 1), rider=(.69, .36, 1, 1))),
    'b2_orta': dict(bg='grey', slots=dict(trunkA=(0, 0, .15, 1), trunkB=(.15, 0, .30, 1))),
}
for _i, _n in enumerate(['branchA', 'branchB', 'fern', 'shrooms3', 'shroom1', 'grass', 'mound', 'root', 'leaves']):
    _c, _r = _i % 3, _i // 3
    SHEETS['b2_orta']['slots'][_n] = ([.30, .50, .72][_c], [0, .45, .75][_r], [.50, .72, 1][_c], [.45, .75, 1][_r])
# the lantern grid is 3x3 with uneven rows: rewrite its right-hand slots explicitly
_f = SHEETS['f1_fenerler']['slots']
for _i, _n in enumerate(['skull', 'jaw', 'plaque', 'embers', 'flame_s', 'flame_b', 'flame_g', 'fireball', 'crow']):
    _c, _r = _i % 3, _i // 3
    _f[_n] = ([.37, .59, .79][_c], [0, .34, .63][_r], [.59, .79, 1][_c], [.34, .63, 1][_r])


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def key_flat(rgb, kind='grey', tol=None):
    """Flat backdrop -> RGBA float (0..255). Backdrop = near-backdrop pixels connected to the border, plus enclosed flat holes."""
    a = rgb.astype(np.float32)
    h, w, _ = a.shape
    ring = np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3), a[:, :8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)])
    bg = np.median(ring, 0)
    dist = np.sqrt(((a - bg) ** 2).sum(-1))
    tol = tol or (24 if kind == 'grey' else 16)
    cand = dist < tol
    lab, n = ndi.label(cand)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    bgm = np.isin(lab, edge[edge > 0])
    # enclosed holes (letter counters, gaps between parts): large, very flat regions of the backdrop colour
    if n:
        idx = np.arange(1, n + 1)
        area = ndi.sum(cand, lab, idx)
        mean = ndi.mean(dist, lab, idx)
        hole = idx[(area >= 90) & (mean < (9 if kind == 'grey' else 6))]
        bgm |= np.isin(lab, hole)
    band = ndi.binary_dilation(bgm, iterations=3) & ~bgm
    alpha = np.where(bgm, 0.0, 1.0).astype(np.float32)
    lo, hi = (10, 46) if kind == 'grey' else (6, 30)
    alpha[band] = smooth(dist[band], lo, hi)
    # remove the backdrop colour from half-transparent edge pixels
    m = (alpha > 0.02) & (alpha < 0.98)
    out = a.copy()
    out[m] = np.clip((a[m] - (1 - alpha[m, None]) * bg) / alpha[m, None], 0, 255)
    return np.dstack([out, alpha * 255]), bg


def key_luma(rgb, gain=1.25):
    """Black backdrop glow -> RGBA: alpha from brightness, colour un-multiplied so it also works with normal blending."""
    a = rgb.astype(np.float32)
    mx = a.max(-1) / 255
    alpha = np.clip((mx - 0.03) * gain, 0, 1)
    col = np.where(alpha[..., None] > 0.01, np.clip(a / np.maximum(mx[..., None], 1e-3), 0, 255), 0)
    return np.dstack([col, alpha * 255])


def cut_sheet(name, spec, report):
    path = os.path.join(RAW, name + '.png')
    if not os.path.exists(path) or not spec['slots']:
        return
    rgb = np.asarray(Image.open(path).convert('RGB'))
    H, W, _ = rgb.shape
    kind = spec['bg']
    rgba, bg = key_flat(rgb, kind)
    luma = key_luma(rgb) if kind == 'black' else None
    mask = rgba[..., 3] > 24
    if kind == 'black':
        mask = rgb.max(-1) > 20
    lab, n = ndi.label(ndi.binary_dilation(mask, iterations=2))
    lab = lab * mask
    idx = np.arange(1, n + 1)
    area = ndi.sum(mask, lab, idx)
    cen = ndi.center_of_mass(mask, lab, idx)
    owner = {}
    for i, a_, c in zip(idx, area, cen):
        if a_ < 30:
            continue
        fy, fx = c[0] / H, c[1] / W
        for sn, (x0, y0, x1, y1) in spec['slots'].items():
            if x0 <= fx < x1 and y0 <= fy < y1:
                owner[i] = sn
                break
    os.makedirs(os.path.join(CUTS, name), exist_ok=True)
    for sn in spec['slots']:
        ids = [i for i, o in owner.items() if o == sn]
        if not ids:
            report['missing'].append(name + '/' + sn)
            continue
        big = max(area[i - 1] for i in ids)
        ids = [i for i in ids if area[i - 1] >= max(30, big * 0.0015)]
        m = np.isin(lab, ids)
        if kind == 'black':
            m = ndi.binary_dilation(m, iterations=10 if sn in spec.get('luma', []) else 2)
            other = np.isin(lab, [i for i, o in owner.items() if o != sn])
            m &= ~ndi.binary_dilation(other, iterations=2)
        else:
            m = ndi.binary_dilation(m, iterations=2) & (rgba[..., 3] > 0) & ~np.isin(lab, [i for i, o in owner.items() if o != sn])
        ys, xs = np.where(m)
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        src = luma if (kind == 'black' and sn in spec.get('luma', [])) else rgba
        crop = src[y0:y1, x0:x1].copy()
        crop[..., 3] *= m[y0:y1, x0:x1]
        if kind == 'black' and src is rgba:
            # solid debris painted on black: its dark outline / shadow would show as a black fringe on a bright ground
            lum = crop[..., :3].max(-1)
            near = ndi.distance_transform_edt(crop[..., 3] > 0) <= 9
            crop[..., 3] = np.where(near, crop[..., 3] * smooth(lum, 34, 80), crop[..., 3])
        Image.fromarray(np.clip(crop, 0, 255).astype(np.uint8), 'RGBA').save(os.path.join(CUTS, name, sn + '.png'))
        touch = bool(x0 <= 1 or y0 <= 1 or x1 >= W - 1 or y1 >= H - 1)
        report['cuts'][name + '/' + sn] = dict(box=[int(x0), int(y0), int(x1 - x0), int(y1 - y0)], comps=len(ids), touches_edge=touch)
    report['bg'][name] = [round(float(v), 1) for v in bg]


def cmd_cut(only=None):
    rp = os.path.join(CUTS, 'cuts.json')
    report = json.load(open(rp)) if os.path.exists(rp) else dict(cuts={}, missing=[], bg={})
    report['missing'] = []
    for name, spec in SHEETS.items():
        if only and name not in only:
            continue
        cut_sheet(name, spec, report)
    os.makedirs(CUTS, exist_ok=True)
    json.dump(report, open(rp, 'w'), indent=1)
    for k, v in report['cuts'].items():
        if (not only) or k.split('/')[0] in only:
            print(k, v['box'], 'comps', v['comps'], 'EDGE' if v['touches_edge'] else '')
    print('missing:', report['missing'])


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if cmd in ('cut', 'all'):
        cmd_cut(sys.argv[2:] or None)
    if cmd in ('export', 'all'):
        from build_export import cmd_export
        cmd_export()
