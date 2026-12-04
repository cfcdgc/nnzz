"""All K3 sheets -> art/parca/<grup>/ (sanat ajani, 1 Aralik 2026). python parcala.py <oyun klasoru>
Sheets are cut by connected components (kes.py logic), green (#00FF00) window fills are keyed out, light textures are drawn
procedurally (soft gradients only: halo, trail, glint, glass glare, rain, fog, jackpot rays)."""
import sys, os, json, shutil, numpy as np
from PIL import Image, ImageFilter, ImageDraw
from scipy import ndimage as ndi

G = sys.argv[1]; RAW = os.path.join(G, 'art/gen/raw'); P = os.path.join(G, 'art/parca')
def d(*a):
    p = os.path.join(P, *a); os.makedirs(p, exist_ok=True); return p
def save(im, *a):
    f = os.path.join(P, *a); os.makedirs(os.path.dirname(f), exist_ok=True)
    if f.endswith('.jpg'): im.convert('RGB').save(f, quality=90)
    else: im.save(f, optimize=True)
    return im.size

def components(A, dil, amin):
    solid = A[..., 3] > 24
    grown = ndi.binary_dilation(solid, iterations=dil) if dil else solid
    lab, n = ndi.label(grown); comps = []
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        if int(((lab[sl] == i) & solid[sl]).sum()) >= amin: comps.append((sl, i))
    comps.sort(key=lambda c: (c[0][0].start + c[0][0].stop) / 2)
    rows, cur = [], []
    for c in comps:
        cy = (c[0][0].start + c[0][0].stop) / 2
        if cur and cy - (cur[0][0][0].start + cur[0][0][0].stop) / 2 > (cur[0][0][0].stop - cur[0][0][0].start) * 0.5:
            rows.append(cur); cur = []
        cur.append(c)
    if cur: rows.append(cur)
    return lab, [c for r in rows for c in sorted(r, key=lambda c: c[0][1].start)]

def cut_sheet(name, names, dil=4, amin=300, pad=6):
    A = np.asarray(Image.open(os.path.join(RAW, name + '.png')).convert('RGBA')).copy()
    lab, order = components(A, dil, amin)
    assert len(order) == len(names), (name, len(order), len(names))
    H, W = A.shape[:2]; out = {}
    for (sl, i), nm in zip(order, names):
        if nm == '-': continue
        y0, y1 = max(0, sl[0].start - pad), min(H, sl[0].stop + pad); x0, x1 = max(0, sl[1].start - pad), min(W, sl[1].stop + pad)
        sub = A[y0:y1, x0:x1].copy()
        keep = ndi.binary_dilation(lab[y0:y1, x0:x1] == i, iterations=2)
        sub[..., 3] = np.where(keep & (sub[..., 3] >= 8), sub[..., 3], 0); sub[sub[..., 3] == 0, :3] = 0
        im = Image.fromarray(sub, 'RGBA'); im = im.crop(im.getbbox()); out[nm] = im
    return out

def key_green_holes(im):
    """Green (#00FF00) or transparent areas enclosed by the object become fully transparent; green spill on the rim removed."""
    A = np.asarray(im.convert('RGBA')).astype(np.float32); r, g, b, a = [A[..., k] for k in range(4)]
    greenish = (g - np.maximum(r, b) > 40) & (g > 90)
    hole = greenish | (a < 128)
    lab, n = ndi.label(hole); H, W = hole.shape
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    inner = np.isin(lab, [k for k in range(1, n + 1) if k not in border])
    inner = ndi.binary_closing(inner, iterations=2) | inner
    sizes = ndi.sum(inner, ndi.label(inner)[0], None)
    rim = ndi.binary_dilation(inner, iterations=4) & ~inner
    a2 = np.where(inner, 0, a)
    # partly green rim pixels: fade with their greenness and pull the green down
    gdom = np.clip((g - np.maximum(r, b)) / 120.0, 0, 1)
    a2 = np.where(rim, a2 * (1 - gdom), a2)
    g2 = np.where(rim | greenish, np.minimum(g, np.maximum(r, b) + 10), g)
    out = np.dstack([r, g2, b, a2]).clip(0, 255).astype(np.uint8); out[out[..., 3] == 0, :3] = 0
    lab2, n2 = ndi.label(inner); boxes = [(s[1].start, s[0].start, s[1].stop, s[0].stop) for s in ndi.find_objects(lab2)]
    areas = ndi.sum(inner, lab2, range(1, n2 + 1)); boxes = [b for b, ar in zip(boxes, areas) if ar > 400]
    return Image.fromarray(out, 'RGBA'), sorted(boxes)

def neon_glow(im, blur=14, gain=1.6):
    """Additive glow layer from the saturated bright neon pixels of a sprite (same size, aligns 1:1)."""
    A = np.asarray(im.convert('RGBA')).astype(np.float32); rgb = A[..., :3] / 255; a = A[..., 3] / 255
    mx, mn = rgb.max(2), rgb.min(2); sat = (mx - mn) / np.maximum(mx, 1e-3)
    hue_mag = (rgb[..., 0] > 0.6) & (rgb[..., 2] > 0.55) & (rgb[..., 1] < 0.55)
    hue_cy = (rgb[..., 2] > 0.6) & (rgb[..., 1] > 0.6) & (rgb[..., 0] < 0.55)
    m = ((sat > 0.62) & (mx > 0.9) & (hue_mag | hue_cy)).astype(np.float32) * a
    m = ndi.binary_opening(m > 0.5, iterations=2).astype(np.float32)   # tubes are thick strokes; chrome glints are specks
    col = np.dstack([rgb[..., k] * m for k in range(3)])
    col = np.dstack([ndi.gaussian_filter(col[..., k], blur) for k in range(3)]); mm = ndi.gaussian_filter(m, blur)
    al = np.clip(mm * gain, 0, 1); c = col / np.maximum(mm[..., None], 1e-3)
    out = np.dstack([np.clip(c, 0, 1) * 255, al * 255]).astype(np.uint8); out[out[..., 3] < 3] = 0
    return Image.fromarray(out, 'RGBA')

def radial(size, color, power=2.0, inner=0.0):
    w, h = size; y, x = np.mgrid[0:h, 0:w]; r = np.hypot((x - w / 2 + .5) / (w / 2), (y - h / 2 + .5) / (h / 2))
    t = np.clip((1 - r) / (1 - inner), 0, 1) ** power
    return Image.fromarray(np.dstack([np.full((h, w), c, np.uint8) for c in color] + [(t * 255).astype(np.uint8)]), 'RGBA')

def trail(w, h, color, core=(255, 255, 255)):
    """Tapered motion streak, head at the bottom (falling ball), fades upward."""
    y, x = np.mgrid[0:h, 0:w]; v = y / (h - 1)            # 0 top .. 1 bottom (head)
    half = (0.08 + 0.42 * v ** 0.8) * w / 2; dx = np.abs(x - w / 2 + .5)
    edge = np.clip(1 - dx / np.maximum(half, 1), 0, 1) ** 1.4
    a = edge * v ** 1.6; coreT = np.clip(1 - dx / np.maximum(half * 0.35, 1), 0, 1) * v ** 2
    rgb = np.dstack([np.array(color)[k] * (1 - coreT) + np.array(core)[k] * coreT for k in range(3)])
    return Image.fromarray(np.dstack([rgb, a * 255]).clip(0, 255).astype(np.uint8), 'RGBA')

def glint(s, color=(255, 255, 255)):
    y, x = np.mgrid[0:s, 0:s]; cx = (x - s / 2 + .5) / (s / 2); cy = (y - s / 2 + .5) / (s / 2)
    r = np.hypot(cx, cy)
    star = np.maximum(np.clip(1 - np.abs(cx) * 9, 0, 1) * np.clip(1 - np.abs(cy), 0, 1) ** 2,
                      np.clip(1 - np.abs(cy) * 9, 0, 1) * np.clip(1 - np.abs(cx), 0, 1) ** 2)
    core = np.clip(1 - r * 3.2, 0, 1) ** 1.5; halo = np.clip(1 - r, 0, 1) ** 3 * 0.35
    a = np.clip(star + core + halo, 0, 1)
    return Image.fromarray(np.dstack([np.full((s, s), c, np.uint8) for c in color] + [(a * 255).astype(np.uint8)]), 'RGBA')

def grade_like(src, ref_from, ref_to):
    """Colour transfer: apply the per-channel mean/std change ref_from -> ref_to (16:9 pair) to src (9:16)."""
    s = np.asarray(src.convert('RGB')).astype(np.float32); f = np.asarray(ref_from.convert('RGB')).astype(np.float32)
    t = np.asarray(ref_to.convert('RGB')).astype(np.float32); out = np.empty_like(s)
    for k in range(3):
        out[..., k] = (s[..., k] - f[..., k].mean()) * (t[..., k].std() / max(f[..., k].std(), 1)) + t[..., k].mean()
    return Image.fromarray(out.clip(0, 255).astype(np.uint8))

meta = {}
# ---------- existing K2 parts: reuse, move into groups ----------
MOVE = {'top_gumus': 'top', 'top_altin': 'top', 'top_iz': 'top', 'lale_kapali': 'makine', 'lale_acik': 'makine',
        'cep_celik': 'makine', 'cep_cam': 'makine', 'cep_neon': 'makine', 'kutu_kapali': 'makine', 'kutu_cam': 'makine',
        'kutu_mor': 'makine', 'kutu_yesil': 'makine', 'kutu_altin': 'makine', 'civi': 'k2', 'bas_sirit': 'k2', 'bas_kukre': 'k2', 'durtme': 'k2'}
for nm, grp in MOVE.items():
    s = os.path.join(P, nm + '.png'); t = os.path.join(d(grp), (('k2_' + nm) if grp == 'k2' else nm) + '.png')
    if os.path.exists(s): shutil.move(s, t)
# single pin from the K2 pin group (component 3 = a whole pin)
civ = cut_sheet_from = Image.open(os.path.join(P, 'k2', 'k2_civi.png')).convert('RGBA')
A = np.asarray(civ).copy(); lab, order = components(A, 1, 50)
sl, i = order[4]; sub = A[sl].copy(); sub[..., 3] = np.where(lab[sl] == i, sub[..., 3], 0); sub[sub[..., 3] == 0, :3] = 0
save(Image.fromarray(sub, 'RGBA'), 'makine', 'civi.png')

# ---------- machine ----------
def glass(holes):
    wx0, wy0, wx1, wy1 = max(holes, key=lambda b: (b[2] - b[0]) * (b[3] - b[1])); ww, wh = wx1 - wx0, wy1 - wy0
    y, x = np.mgrid[0:wh, 0:ww]; u = (x / ww - y / wh * 0.55 * wh / ww * 1.5)
    band = np.exp(-((u - 0.18) / 0.05) ** 2) * 0.30 + np.exp(-((u - 0.30) / 0.018) ** 2) * 0.22 + np.exp(-((u - 0.78) / 0.03) ** 2) * 0.10
    band *= np.clip(1.15 - y / wh, 0, 1)
    edge = np.clip(1 - np.minimum.reduce([x, y, ww - 1 - x, wh - 1 - y]) / 26.0, 0, 1) ** 2 * 0.18
    a = np.clip(band + edge, 0, 1)
    return Image.fromarray(np.dstack([np.full((wh, ww), 235, np.uint8), np.full((wh, ww), 245, np.uint8), np.full((wh, ww), 255, np.uint8),
                                      (a * 255).astype(np.uint8)]), 'RGBA')
for src, nm in (('makine_govde', 'dikey'), ('makine_govde_genis', 'genis')):
    gv = Image.open(os.path.join(RAW, src + '.png')).convert('RGBA'); gv = gv.crop(gv.getbbox())
    gv, holes = key_green_holes(gv); save(gv, 'makine', f'govde_{nm}.png'); meta[f'govde_{nm}_pencere'] = holes
    save(neon_glow(gv), 'makine', f'govde_{nm}_neon.png'); save(glass(holes), 'makine', f'cam_yansima_{nm}.png')
    for old in ('govde.png', 'govde_neon.png', 'cam_yansima.png'):
        if os.path.exists(os.path.join(P, 'makine', old)): os.remove(os.path.join(P, 'makine', old))
cz = Image.open(os.path.join(RAW, 'civi_zemin.png')).convert('RGB'); save(cz, 'makine', 'civi_zemin_dikey.jpg')
if os.path.exists(os.path.join(P, 'makine', 'civi_zemin.jpg')): os.remove(os.path.join(P, 'makine', 'civi_zemin.jpg'))
# landscape backboard: centre crop to the wide window aspect, kept the darker pocket band at the bottom
wb = max(meta['govde_genis_pencere'], key=lambda b: (b[2] - b[0]) * (b[3] - b[1])); asp = (wb[2] - wb[0]) / (wb[3] - wb[1])
ch = int(cz.width / asp); save(cz.crop((0, cz.height - ch, cz.width, cz.height)).resize((1536, int(1536 / asp)), Image.LANCZOS), 'makine', 'civi_zemin_genis.jpg')
mp = cut_sheet('makine_parca', ['lale_govde', 'lale_yaprak_sol', 'lale_yaprak_sag', 'ekran_cerceve', 'kutu_kirmizi', 'kutu_mavi',
                                'kutu_beyaz', 'ray', 'bolme', 'tepsi', 'kol_taban', 'kol_kadran'])
mp['ekran_cerceve'], eh = key_green_holes(mp['ekran_cerceve']); meta['ekran_pencereler'] = eh
for k, v in mp.items(): save(v, 'makine', k + '.png')
# impact ring on the glass (fist thump), soft ring
s = 512; yy, xx = np.mgrid[0:s, 0:s]; rr = np.hypot(xx - s / 2 + .5, yy - s / 2 + .5) / (s / 2)
ring = np.exp(-((rr - 0.78) / 0.07) ** 2) + np.exp(-((rr - 0.5) / 0.04) ** 2) * 0.5 + np.clip(1 - rr / 0.25, 0, 1) ** 2 * 0.6
save(Image.fromarray(np.dstack([np.full((s, s), 220, np.uint8), np.full((s, s), 250, np.uint8), np.full((s, s), 255, np.uint8),
                                (np.clip(ring, 0, 1) * 255).astype(np.uint8)]), 'RGBA'), 'efekt', 'cam_halka.png')

# ---------- balls ----------
save(glint(128), 'top', 'top_parlama.png')
save(radial((256, 256), (255, 205, 80), power=2.2), 'top', 'top_altin_hale.png')
save(trail(96, 384, (255, 196, 60), (255, 246, 210)), 'top', 'iz_altin.png')
save(trail(64, 256, (190, 225, 255), (255, 255, 255)), 'top', 'iz_gumus.png')
save(radial((128, 128), (190, 240, 255), power=2.5), 'efekt', 'civi_isik.png')     # pin flash when a ball touches it

# ---------- puppet ----------
kg = cut_sheet('kukla_govde', ['kol_ust_yumruk', 'govde', 'kol_alt_yumruk', 'kol_ust_kol', 'kol_alt_kol', 'bacak_tekme'])
for k, v in kg.items(): save(v, 'kukla', k + '.png')
kb = cut_sheet('kukla_bas', ['bas_sirit', 'bas_gergin', 'bas_ofke', 'bas_kahkaha', 'bas_fever'])
for k, v in kb.items(): save(v, 'kukla', k + '.png')

# ---------- background ----------
b16 = Image.open(os.path.join(RAW, 'bg_16x9.png')).convert('RGB'); b916 = Image.open(os.path.join(RAW, 'bg_9x16.png')).convert('RGB')
fv = Image.open(os.path.join(RAW, 'bg_fever.png')).convert('RGB'); kk = Image.open(os.path.join(RAW, 'bg_kakuhen.png')).convert('RGB')
save(b16, 'arka', 'bg_16x9.jpg'); save(b916, 'arka', 'bg_9x16.jpg')
save(fv, 'arka', 'bg_fever_16x9.jpg'); save(kk, 'arka', 'bg_kakuhen_16x9.jpg')
save(grade_like(b916, b16, fv), 'arka', 'bg_fever_9x16.jpg'); save(grade_like(b916, b16, kk), 'arka', 'bg_kakuhen_9x16.jpg')
dk = cut_sheet('dekor', ['fener_kirmizi', 'fener_magenta', 'fener_lila', 'neon_ok', 'neon_yildiz', 'neon_halka', 'neon_boynuz_sol',
                         'neon_boynuz_sag', 'neon_simsek'])
for k, v in dk.items(): save(v, 'arka', k + '.png')
# rain tile (tileable vertically and horizontally), thin slanted streaks
rng = np.random.default_rng(7); W, H = 512, 512; rain = Image.new('RGBA', (W, H)); dr = ImageDraw.Draw(rain)
for _ in range(110):
    x0 = rng.uniform(0, W); y0 = rng.uniform(0, H); L = rng.uniform(26, 70); al = int(rng.uniform(40, 120))
    for ox in (-W, 0, W):
        for oy in (-H, 0, H):
            dr.line([(x0 + ox, y0 + oy), (x0 + ox - L * 0.18, y0 + oy + L)], fill=(225, 235, 255, al), width=2)
save(rain.filter(ImageFilter.GaussianBlur(0.6)), 'arka', 'yagmur.png')
# fog band (tileable horizontally) for slow drift
fw, fh = 1024, 256; noise = ndi.gaussian_filter(rng.random((fh, fw * 1)), (18, 40), mode='wrap')
noise = (noise - noise.min()) / (noise.max() - noise.min()); vy = np.sin(np.linspace(0, np.pi, fh))[:, None] ** 1.5
fa = np.clip((noise - 0.35) * 1.6, 0, 1) * vy * 0.55
save(Image.fromarray(np.dstack([np.full((fh, fw), 245, np.uint8), np.full((fh, fw), 215, np.uint8), np.full((fh, fw), 255, np.uint8),
                                (fa * 255).astype(np.uint8)]), 'RGBA'), 'arka', 'sis.png')
# jackpot gold light: rays from top centre, transparent, both orientations
def rays(w, h, n=14, seed=3):
    r = np.random.default_rng(seed); y, x = np.mgrid[0:h, 0:w]; cx, cy = w / 2, -h * 0.08
    ang = np.arctan2(y - cy, x - cx); dist = np.hypot(x - cx, y - cy) / np.hypot(w, h)
    a = np.zeros((h, w))
    for k in range(n):
        th = np.pi / 2 + r.uniform(-1.0, 1.0); wd = r.uniform(0.025, 0.07); a += np.exp(-((ang - th) / wd) ** 2) * r.uniform(0.4, 1)
    a = np.clip(a, 0, 1) * np.clip(1.1 - dist * 1.2, 0, 1) * 0.75 + np.clip(1 - dist * 2.2, 0, 1) ** 2 * 0.35
    return Image.fromarray(np.dstack([np.full((h, w), 255, np.uint8), np.full((h, w), 214, np.uint8), np.full((h, w), 110, np.uint8),
                                      (np.clip(a, 0, 1) * 255).astype(np.uint8)]), 'RGBA')
save(rays(1920, 1080), 'arka', 'isik_jackpot_16x9.png'); save(rays(1080, 1920, seed=5), 'arka', 'isik_jackpot_9x16.png')

# ---------- logo ----------
lg = Image.open(os.path.join(RAW, 'logo.png')).convert('RGBA'); A = np.asarray(lg).copy(); A[A[..., 3] < 10] = 0
lg = Image.fromarray(A, 'RGBA'); bb = lg.getbbox(); lg = lg.crop((max(0, bb[0] - 4), max(0, bb[1] - 4), min(lg.width, bb[2] + 4), min(lg.height, bb[3] + 4))); save(lg, 'logo', 'logo.png')

# ---------- store (Studio media editor layers) ----------
S = os.path.join(G, 'store')
f34 = Image.open(os.path.join(RAW, 'store_fg3x4.png')).convert('RGBA').resize((1224, 1632), Image.LANCZOS)
c = Image.new('RGBA', (1224, 1632)); c.alpha_composite(f34, (0, 65)); c.save(os.path.join(S, 'fg-3x4.png'), optimize=True)
f169 = Image.open(os.path.join(RAW, 'store_fg16x9.png')).convert('RGBA').resize((1920, 1080), Image.LANCZOS)
c = Image.new('RGBA', (1920, 1080)); c.alpha_composite(f169, (0, 40)); A = np.asarray(c).copy()
ramp = np.clip((1080 - np.arange(1080)) / (1080 * 0.12), 0, 1) ** 1.2; A[..., 3] = (A[..., 3] * ramp[:, None]).astype(np.uint8)
Image.fromarray(A, 'RGBA').save(os.path.join(S, 'fg-16x9.png'), optimize=True)
def soften_signs(im, r, until):
    """The far machines' top panels carry blocky light patterns that can read as pseudo-writing: blur the upper part
    (sign zone) into soft glow, fading back to the sharp painting below `until` (fraction of height)."""
    bl = im.filter(ImageFilter.GaussianBlur(r)); h = im.height
    m = np.clip((until - np.arange(h) / h) / 0.12, 0, 1)[:, None] * np.ones((1, im.width))
    return Image.composite(bl, im, Image.fromarray((m * 255).astype(np.uint8)))
soften_signs(Image.open(os.path.join(RAW, 'store_bg3x4.png')).convert('RGB').resize((1224, 1632), Image.LANCZOS), 7, 0.42).save(os.path.join(S, 'bg-3x4.png'), optimize=True)
soften_signs(Image.open(os.path.join(RAW, 'store_bg16x9.png')).convert('RGB').resize((1920, 1080), Image.LANCZOS), 8, 0.62).save(os.path.join(S, 'bg-16x9.png'), optimize=True)

# ---------- inventory ----------
inv = {}
for root, _, files in os.walk(P):
    for f in sorted(files):
        if f.endswith(('.png', '.jpg')):
            im = Image.open(os.path.join(root, f)); inv[os.path.relpath(os.path.join(root, f), P).replace('\\', '/')] = im.size
json.dump({'meta': meta, 'boyut': inv}, open(os.path.join(G, 'art/gen/parca-envanter.json'), 'w'), indent=1)
print(json.dumps(meta)); print(len(inv), 'parca')
