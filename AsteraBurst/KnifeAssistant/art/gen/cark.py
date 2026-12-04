"""Builds the wheel (çark) layers from the painted sheets (1 Dec 2026). python cark.py
In : art/parca/cark/rim_raw.png (painted rim), art/parca/cark/doku/tex_*.png (painted lacquer swatches)
Out: art/parca/cark/
  rim.png            stationary rim (perfect circle, centre = image centre), RIM_PX square
  face_full.png      the whole rotating face (inner field + 12 middle + 16 outer wedges + brass separators), centre = image centre
  inner_field.png    teal-black disc under everything (radius R_MID0)
  wedge_outer_ivory.png / wedge_outer_emerald.png   one outer wedge centred on 12 o'clock (rotate by k*22.5 deg)
  wedge_mid_sapphire.png / wedge_mid_violet.png      one middle wedge centred on 12 o'clock (rotate by k*30 deg)
  wedge_outer_flash.png / wedge_mid_flash.png        white wedge masks for the hit/double flash (add blend)
  sep_outer.png / sep_mid.png / sep_face.png         brass beading rings (outer/middle border, middle/inner border, face edge)
  cark.json          all radii, wedge counts, angle convention and each wedge sprite's pivot (= wheel centre)
Wedge texture: the swatch is mapped in polar coordinates (grain runs radially), with a carved groove + highlight along the edges."""
import os, json, numpy as np
from PIL import Image
from scipy import ndimage as ndi
H = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(H, '..', 'parca', 'cark')
RIM_PX = 1500
# ---- rim: make it a true circle, centred
r = Image.open(os.path.join(D, 'rim_raw.png')).convert('RGBA'); al = np.asarray(r)[..., 3]
ys, xs = np.where(al > 128); r = r.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
OUT_D = RIM_PX - 8
r = r.resize((OUT_D, OUT_D), Image.LANCZOS)
rim = Image.new('RGBA', (RIM_PX, RIM_PX)); rim.paste(r, (4, 4)); rim.save(os.path.join(D, 'rim.png'), optimize=True)
ra = np.asarray(rim).astype(np.float32); C = RIM_PX / 2
# inner radius of the rim (median over angles)
inner = []
for ang in np.linspace(0, 2 * np.pi, 180, endpoint=False):
    rr = np.arange(400, 745); x = (C + rr * np.cos(ang)).astype(int); y = (C + rr * np.sin(ang)).astype(int)
    on = np.where(ra[y, x, 3] > 128)[0]; inner.append(rr[on[0]] if len(on) else 0)
R_IN = float(np.median(inner)); print('rim inner radius', R_IN, 'min/max', min(inner), max(inner))
RF = R_IN + 16                      # face radius (face runs under the rim)
R_OUT0, R_MID0 = 0.74 * RF, 0.50 * RF   # outer ring RF..R_OUT0, middle ring R_OUT0..R_MID0, inner field < R_MID0
N_OUT, N_MID = 16, 12
S = int(np.ceil(RF)) * 2 + 2; c = S / 2
Y, X = np.mgrid[:S, :S].astype(np.float32) + 0.5
DX, DY = X - c, Y - c; RR = np.hypot(DX, DY)
TH = (np.degrees(np.arctan2(DX, -DY)) + 360) % 360      # 0 = 12 o'clock, clockwise
tex = {n: np.asarray(Image.open(os.path.join(D, 'doku', 'tex_' + n + '.png')).convert('RGB')).astype(np.float32)
       for n in ['ivory', 'emerald', 'sapphire', 'violet', 'tealblack']}

# ---- brass beading strip taken from the painted rim's inner edge (polar unwrap), re-wrapped at any radius
def unwrap(img, r0, r1, n_ang=2048):
    rr = np.linspace(r0, r1, int(r1 - r0) * 2); aa = np.linspace(0, 2 * np.pi, n_ang, endpoint=False)
    A, Rr = np.meshgrid(aa, rr)                          # rows = radius, cols = angle (angle 0 = 12 o'clock, clockwise)
    xx = C + Rr * np.sin(A); yy = C - Rr * np.cos(A)
    return np.stack([ndi.map_coordinates(img[..., k], [yy, xx], order=1, mode='nearest') for k in range(4)], -1)
bead = unwrap(ra, R_IN - 3, R_IN + 22)                     # dark line + brass + dark line
def ring_from_strip(strip, rc, width):
    """paint strip (radius rows x angle cols) as a ring centred at radius rc with the given width; returns RGBA S x S"""
    rows, cols = strip.shape[:2]
    v = (RR - (rc - width / 2)) / width * (rows - 1); u = TH / 360 * cols
    out = np.stack([ndi.map_coordinates(strip[..., k], [v, u % cols], order=1, mode='wrap') for k in range(4)], -1)
    out[..., 3] *= ((v >= 0) & (v <= rows - 1))
    return out
def wedge_layer(tname, r0, r1, n, k, groove=3.0):
    """RGBA S x S of wedge k (0 = centred on 12 o'clock) of a ring with n wedges between radii r0<r1"""
    step = 360 / n; a0 = k * step - step / 2
    rel = (TH - a0) % 360
    inside = (rel < step) & (RR >= r0) & (RR < r1)
    t = tex[tname]; sh, sw = t.shape[:2]
    u = rel / step * (sw - 1); v = (r1 - RR) / (r1 - r0) * (sh - 1)
    col = np.stack([ndi.map_coordinates(t[..., k2], [np.clip(v, 0, sh - 1), np.clip(u, 0, sw - 1)], order=1) for k2 in range(3)], -1)
    # carved edges: distance (px) to the wedge's radial sides and to its arcs
    arc = np.minimum(RR - r0, r1 - RR)
    side = np.minimum(np.radians(rel), np.radians(step - rel)) * RR
    d = np.minimum(arc, side)
    dark = np.clip(d / groove, 0, 1) ** 0.6
    hi = np.exp(-((d - groove - 1.5) ** 2) / 2.0) * 0.22
    radial = 0.86 + 0.14 * np.clip((RR - r0) / (r1 - r0), 0, 1)        # slightly darker toward the hub
    col = col * (0.35 + 0.65 * dark)[..., None] * radial[..., None] + 255 * hi[..., None]
    a = inside.astype(np.float32) * 255
    # 1 px soft edge
    a = ndi.gaussian_filter(a, 0.6) * (RR < r1 + 1)
    return np.dstack([np.clip(col, 0, 255), a])
def over(dst, src):
    sa = src[..., 3:4] / 255; da = dst[..., 3:4] / 255; oa = sa + da * (1 - sa)
    rgb = (src[..., :3] * sa + dst[..., :3] * da * (1 - sa)) / np.maximum(oa, 1e-6)
    return np.dstack([rgb, oa[..., 0] * 255])
def save(arr, name, crop=False):
    arr = np.clip(arr, 0, 255).astype(np.uint8); off = (0, 0)
    if crop:
        ys, xs = np.where(arr[..., 3] > 4); y0, x0 = max(0, ys.min() - 2), max(0, xs.min() - 2)
        arr = arr[y0:ys.max() + 3, x0:xs.max() + 3]; off = (int(x0), int(y0))
    Image.fromarray(arr).save(os.path.join(D, name + '.png'), optimize=True); return off, arr.shape[1], arr.shape[0]

meta = {'note': 'units = px of these textures; angle 0 = 12 o clock, clockwise; wheel centre = centre of rim.png and face_full.png',
        'rim_px': RIM_PX, 'rim_inner_r': round(R_IN, 1), 'face_r': round(RF, 1), 'face_px': S,
        'outer_ring': {'r0': round(R_OUT0, 1), 'r1': round(RF, 1), 'wedges': N_OUT, 'colors': ['ivory', 'emerald'], 'step_deg': 360 / N_OUT},
        'middle_ring': {'r0': round(R_MID0, 1), 'r1': round(R_OUT0, 1), 'wedges': N_MID, 'colors': ['sapphire', 'violet'], 'step_deg': 360 / N_MID},
        'inner_field_r': round(R_MID0, 1), 'sprites': {}}
# inner field disc with a soft lacquer dome
fld = np.zeros((S, S, 4), np.float32)
t = tex['tealblack']; sh, sw = t.shape[:2]
fld[..., :3] = np.stack([ndi.map_coordinates(t[..., k], [np.clip((Y / S) * (sh - 1), 0, sh - 1), np.clip((X / S) * (sw - 1), 0, sw - 1)], order=1) for k in range(3)], -1)
fld[..., :3] *= (1.05 - 0.25 * np.clip(RR / R_MID0, 0, 1) ** 2)[..., None]
fld[..., 3] = (RR < R_MID0 + 2) * 255
off = save(fld, 'inner_field', crop=True); meta['sprites']['inner_field'] = {'offset': off[0], 'size': off[1:], 'pivot_px': [c - off[0][0], c - off[0][1]]}
face = fld.copy()
for ring, (r0, r1, n, names) in {'outer': (R_OUT0, RF, N_OUT, ['ivory', 'emerald']), 'mid': (R_MID0, R_OUT0, N_MID, ['sapphire', 'violet'])}.items():
    for k in range(n):
        face = over(face, wedge_layer(names[k % 2], r0, r1, n, k))
    for j, nm in enumerate(names):
        w = wedge_layer(nm, r0, r1, n, 0); off = save(w, 'wedge_%s_%s' % (ring, nm), crop=True)
        meta['sprites']['wedge_%s_%s' % (ring, nm)] = {'offset_in_face': off[0], 'size': off[1:], 'pivot_px': [c - off[0][0], c - off[0][1]],
                                                        'use': 'wedge k = %s, rotation = k*%g deg about pivot (wheel centre)' % ('even' if j == 0 else 'odd', 360 / n)}
    fl = wedge_layer('ivory', r0, r1, n, 0); fl[..., :3] = 255
    fl[..., 3] *= 0.85; off = save(fl, 'wedge_%s_flash' % ring, crop=True)
    meta['sprites']['wedge_%s_flash' % ring] = {'offset_in_face': off[0], 'size': off[1:], 'pivot_px': [c - off[0][0], c - off[0][1]], 'blend': 'add'}
for nm, rc in [('sep_mid', R_MID0), ('sep_outer', R_OUT0), ('sep_face', RF - 4)]:
    ringl = ring_from_strip(bead, rc, 16 if nm != 'sep_face' else 20); face = over(face, ringl)
    off = save(ringl, nm, crop=True); meta['sprites'][nm] = {'offset_in_face': off[0], 'size': off[1:], 'pivot_px': [c - off[0][0], c - off[0][1]], 'radius': round(rc, 1)}
# short brass ticks on the wedge borders (painted from the same beading strip, radial)
def ticks(r0, r1, n, w=7):
    out = np.zeros((S, S, 4), np.float32)
    for k in range(n):
        a0 = k * 360 / n - 180 / n
        rel = ((TH - a0 + 180) % 360) - 180
        d = np.radians(rel) * RR
        m = (np.abs(d) < w / 2) & (RR > r0 + 6) & (RR < r1 - 6)
        prof = np.clip(1 - np.abs(d) / (w / 2), 0, 1)
        col = np.array([120, 88, 48]) + np.array([130, 110, 80]) * (prof ** 2)[..., None]
        edge = (np.abs(d) > w / 2 - 1.4)
        col = np.where(edge[..., None], [20, 16, 12], col)
        out[m] = np.dstack([col, np.full(col.shape[:2], 255.0)])[m]
    return out
face = over(face, ticks(R_OUT0, RF, N_OUT)); face = over(face, ticks(R_MID0, R_OUT0, N_MID))
save(ticks(R_OUT0, RF, N_OUT), 'ticks_outer'); save(ticks(R_MID0, R_OUT0, N_MID), 'ticks_mid')
face[..., 3] *= (RR < RF + 1)
save(face, 'face_full'); meta['sprites']['face_full'] = {'size': [S, S], 'pivot_px': [c, c]}
meta['sprites']['ticks_outer'] = meta['sprites']['ticks_mid'] = {'size': [S, S], 'pivot_px': [c, c], 'note': 'full-face sized, rotate with the face'}
json.dump(meta, open(os.path.join(D, 'cark.json'), 'w'), indent=1)
# preview: rim over face
pv = Image.new('RGBA', (RIM_PX, RIM_PX), (40, 40, 48, 255)); f = Image.open(os.path.join(D, 'face_full.png'))
pv.alpha_composite(f, (int(C - S / 2), int(C - S / 2))); pv.alpha_composite(rim); pv.convert('RGB').resize((750, 750)).save(os.path.join(H, '..', '..', 'qa', 'sanat', 'cark-onizleme.jpg'), quality=85)
print(json.dumps({k: v for k, v in meta.items() if k != 'sprites'}))
