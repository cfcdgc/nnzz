# Underdog background grade (26 Nov 2026; measured with art/tune_bg.py: dark 2.8 %, vivid 19 %, warm tone 13 %, largest hue box 35 %): the one painted plate (art/gen/raw/bg.png, violet-pink) is re-coloured IN CODE into a
# cold petrol-blue / sea-green underground cavern with orange ember cracks. Why: the first grade was violet and two other games
# of the same batch (BG6, BG7) came out violet too; the four games must not look alike. No new generation.
#   python art/cave_grade.py            rebuild bg-main + 3 bonus plates + the stone props, patch art/parcalar.json (no full build)
#   python art/tune_bg.py               measure candidate grades with the reference ruler
# build_game.build_scene() uses the same functions, so a full `python art/build.py game` gives the same pictures.
import os, sys, json
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))


def _hsv2rgb(h, s, v):
    """h in degrees, s and v 0..1 (arrays) -> float rgb 0..1"""
    h = (h % 360) / 60.0
    i = np.floor(h).astype(int) % 6
    f = h - np.floor(h)
    p, q, t = v * (1 - s), v * (1 - s * f), v * (1 - s * (1 - f))
    r = np.choose(i, [v, q, p, p, t, v]); g = np.choose(i, [t, v, v, q, p, p]); b = np.choose(i, [p, p, t, v, v, q])
    return np.dstack([r, g, b])


def _smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def warm_mask(im):
    """Where the plate carries LIGHT: the pale lava curtain (hue < 60) and the glowing floor cracks (pink, 300-345, bright and
    saturated against the violet stone). Returns (curtain, cracks) as float masks 0..1."""
    hsv = np.asarray(im.convert('HSV')).astype(np.float32)
    h, s, v = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
    H = im.height
    yy = (np.arange(H) / H)[:, None]
    hot = np.maximum(_smooth(325, 350, h), (h < 62).astype(np.float32))                  # orange / peach hues
    curtain = hot * _smooth(0.05, 0.22, s) * (1 - _smooth(0.66, 0.74, yy))
    # cracks: bright pink veins on the floor. They are brighter and pinker than the slabs around them.
    pink = _smooth(292, 312, h) * (h < 350)
    local = ndi.gaussian_filter(v, 14)
    cracks = pink * _smooth(0.02, 0.10, v - local + (s - 0.42) * 0.5) * _smooth(0.66, 0.72, yy)
    cracks = np.clip(ndi.gaussian_filter(cracks, 0.7) * 1.25, 0, 1)
    return curtain, cracks


def grade_cave(im, hue_top=198, hue_bot=170, hue_keep=0.18, sat=1.5, sat_cap=0.78, val=0.74, gamma=1.0, floor_dark=0.84,
               ember=(24, 0.90, 1.0), curtain=(26, 0.62, 0.96), curtain_k=0.85, glow=0.55, mist_sat=0.8, hue_mist=0):
    """Cold cavern grade. Stone and mist: hue pulled to hue_top (walls) .. hue_bot (floor, low mist), keeping `hue_keep` of the
    painted hue variation; saturation raised (the plate is pastel) and capped. Light: the lava curtain turns ember orange
    (`curtain` = hue, sat, value gain) and the floor cracks turn into glowing orange embers (`ember`) with a soft glow."""
    im = im.convert('RGB')
    hsv = np.asarray(im.convert('HSV')).astype(np.float32)
    h, s, v = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
    H, W = v.shape
    yy = (np.arange(H) / H)[:, None] * np.ones((1, W), np.float32)
    cur, crk = warm_mask(im)
    ramp = _smooth(0.30, 0.78, yy)
    dh = ((h - 265 + 180) % 360) - 180                                                    # painted variation around violet
    hc = hue_top + (hue_bot - hue_top) * ramp + dh * hue_keep
    hc = hc - hue_mist * _smooth(0.70, 0.93, v) * (1 - _smooth(0.62, 0.74, yy))     # bright mist leans to the floor hue (sea green), dark rock stays petrol
    # the bright centre of the plate is pale mist: keep it paler than the walls so depth survives
    pale = _smooth(0.80, 0.97, v) * (1 - _smooth(0.70, 0.80, yy))
    sc = np.clip(s * sat * (1 - pale * (1 - mist_sat)), 0, sat_cap)
    vc = np.clip(v, 0, 1) ** gamma * val
    fl = _smooth(0.60, 1.0, yy)
    vc = vc * (1 - fl * (1 - floor_dark))
    cold = _hsv2rgb(hc, sc, vc)
    # light
    warm_c = _hsv2rgb(np.full_like(h, curtain[0]) + (v - 0.9) * 40, np.clip(curtain[1] + (0.95 - v) * 0.9, 0, 1), np.clip(v * curtain[2], 0, 1))
    out = cold * (1 - (cur * curtain_k)[..., None]) + warm_c * (cur * curtain_k)[..., None]
    emb = _hsv2rgb(np.full_like(h, ember[0]) + crk * 10, np.full_like(h, ember[1]) - crk * 0.14, np.full_like(h, ember[2]))
    out = out * (1 - crk[..., None]) + emb * crk[..., None]
    if glow:
        g = ndi.gaussian_filter(crk, 9) * glow + ndi.gaussian_filter(crk, 26) * glow * 0.8
        gc = _hsv2rgb(np.full_like(h, ember[0] - 6), np.full_like(h, 0.95), np.ones_like(h))
        out = 1 - (1 - out) * (1 - gc * np.clip(g, 0, 1)[..., None])                      # screen
    return Image.fromarray((out.clip(0, 1) * 255).astype(np.uint8), 'RGB')


def grade(im, name):
    """One of GRADES by name. A grade with `floor_of` keeps the floor of another grade (blended in over `floor_ramp`, fractions of
    the plate height), so a bonus mood is a light change in the same cavern and never a one-hue picture."""
    g = dict(GRADES[name]); other = g.pop('floor_of', None); ramp = g.pop('floor_ramp', (0.5, 0.8))
    a = grade_cave(im, **g)
    if not other:
        return a
    b = grade(im, other)
    k = _smooth(ramp[0], ramp[1], (np.arange(a.height) / a.height))[:, None, None]
    out = np.asarray(a).astype(np.float32) * (1 - k) + np.asarray(b).astype(np.float32) * k
    return Image.fromarray(out.astype(np.uint8), 'RGB')


# main game and the three bonus moods (all from the same plate; walls / floor hue, ember colour)
GRADES = {
    'main':   dict(hue_top=206, hue_bot=162, hue_mist=40, sat=1.5, sat_cap=0.72, gamma=1.8, val=0.92, floor_dark=0.84, ember=(18, 0.95, 1.0), curtain=(26, 0.62, 0.96), glow=0.7),
    # Dinner Bell: warm old-gold light floods the walls; the cold floor of the main cavern stays (gold above, sea green below)
    'dinner': dict(hue_top=44, hue_bot=30, hue_keep=0.10, sat=1.25, sat_cap=0.66, val=0.95, gamma=1.3, floor_dark=0.82, ember=(50, 0.70, 1.0), curtain=(46, 0.50, 1.0), glow=0.6, floor_of='main', floor_ramp=(0.50, 0.74)),
    # Feeding Frenzy: blood-red cavern, hotter and darker, white-yellow embers
    'frenzy': dict(hue_top=338, hue_bot=374, hue_keep=0.12, sat=1.7, sat_cap=0.82, val=0.64, floor_dark=0.78, ember=(40, 0.80, 1.0), curtain=(34, 0.70, 1.0), glow=0.75),
    # Off the Leash (hidden): the lava turns blue-white; midnight ultramarine rock, the cracks burn white-cyan
    'leash':  dict(hue_top=232, hue_bot=218, hue_keep=0.12, sat=1.75, sat_cap=0.84, val=0.60, floor_dark=0.80, ember=(192, 0.38, 1.0), curtain=(200, 0.30, 1.0), glow=0.8),
}
# stone props of the mid layer were painted violet like the plate: same stone, cold hue (the bone bowl and the chain keep their colours)
PROP_HUE = {'pillar': dict(hue=196, sat=0.72, val=1.0), 'rocks': dict(hue=188, sat=0.78, val=1.0), 'stalagmites': dict(hue=192, sat=0.74, val=1.0)}


def stone(im, hue=196, sat=0.72, val=1.0):
    """Re-colour a violet stone cut-out to the cold cavern hue; warm pixels (lava seams, brass) are left alone."""
    a = np.asarray(im.convert('RGBA')).copy()
    hsv = np.asarray(Image.fromarray(a[..., :3], 'RGB').convert('HSV')).astype(np.float32)
    h, s, v = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
    cold = _smooth(190, 225, h) * (1 - _smooth(320, 345, h))                              # violet / blue pixels only
    dh = ((h - 260 + 180) % 360) - 180
    rgb = _hsv2rgb(hue + dh * 0.2, np.clip(s * sat, 0, 1), np.clip(v * val, 0, 1))
    out = a[..., :3] / 255.0 * (1 - cold[..., None]) + rgb * cold[..., None]
    a[..., :3] = (out.clip(0, 1) * 255).astype(np.uint8)
    return Image.fromarray(a, 'RGBA')


def rebuild():
    """Write the four plates and the three stone props into game/assets and patch art/parcalar.json (scene.bg, scene.bonus_bg)."""
    out = os.path.normpath(os.path.join(HERE, '..', 'game', 'assets'))
    raw = Image.open(os.path.join(HERE, 'gen', 'raw', 'bg.png')).convert('RGB')
    doc_p = os.path.join(HERE, 'parcalar.json')
    doc = json.load(open(doc_p, encoding='utf-8'))
    for n, g in GRADES.items():
        rel = 'bg/bg-%s.webp' % n
        grade(raw, n).save(os.path.join(out, rel), 'WEBP', quality=84 if n == 'main' else 82, method=4)
        note = 'cold petrol / sea-green cavern with orange ember cracks; grade_cave in art/cave_grade.py (code, same plate)'
        if n == 'main':
            doc['scene']['bg'].update({'file': rel, 'grade': g, 'grade_fn': 'cave_grade.grade_cave', 'role': 'far layer (cavern walls, ember curtain, cracked floor that continues under the bar)'})
        else:
            doc['scene']['bonus_bg'][n] = {'file': rel, 'grade': g, 'grade_fn': 'cave_grade.grade_cave', 'note': 'colour/light change made in code from the same plate (no new generation)'}
        print(rel, os.path.getsize(os.path.join(out, rel)), note if n == 'main' else '')
    cut = os.path.join(HERE, 'cut', 'props')
    for n, g in PROP_HUE.items():
        k = 0.50
        p = Image.open(os.path.join(cut, n + '.png')).convert('RGBA')
        import build_game
        p = stone(build_game.clean_edges(p), **g)
        p = p.resize((round(p.width * k), round(p.height * k)), Image.LANCZOS)
        p.save(os.path.join(out, 'props', n + '.webp'), 'WEBP', quality=90, method=4)
        doc['scene']['props'][n]['recolour'] = g
        print('props/%s.webp' % n, p.size)
    json.dump(doc, open(doc_p, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)


if __name__ == '__main__':
    rebuild()
