"""Chameleon Showcase (BG36) art build: raw sheets (art/gen/raw) -> game/assets/art/ + parcalar.json (pixel sizes).
Run from the game folder: python art/build.py
Cutting is by connected parts (kes.py, copied from BG30); nothing is cut along straight grid lines.
The board frame is re-composed from the painted case (9-slice with a uniform border scale; the header's socket row is
replaced by a clean brass strip so the code can put one alarm lamp exactly over each of the 7 columns)."""
import json, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
import kes

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'gen', 'raw')
GAME = os.path.normpath(os.path.join(HERE, '..', 'game', 'assets', 'art'))
OUT = {}


def save(img, rel, cap=None, q=90):
    if cap and max(img.size) > cap:
        s = cap / max(img.size)
        img = img.resize((max(1, round(img.width * s)), max(1, round(img.height * s))), Image.LANCZOS)
    p = os.path.join(GAME, rel + '.webp')
    os.makedirs(os.path.dirname(p), exist_ok=True)
    img.save(p, 'WEBP', quality=q, method=6)
    OUT[rel] = [img.width, img.height]
    return img


def raw(n):
    return Image.open(os.path.join(RAW, n + '.png')).convert('RGBA')


def grid(sheet, cols, rows, names, cap, join=5, min_area=200):
    got = kes.grid_cut(raw(sheet), cols, rows, names, join=join, min_area=min_area)
    miss = [n for n in names if n and n.split('/')[-1] and n not in got]
    if miss:
        print('MISSING in', sheet, miss)
    for nm, (img, box, ps) in got.items():
        save(img, nm, cap)
    return got


# ---- symbols (the K2 sheet: 10 J Q K A crown heart scarab / pearls WILD(hat, unused) BONUS diamond(tag, unused))
grid('semboller_v1', 4, 3, ['sym/T', 'sym/J', 'sym/Q', 'sym/K', 'sym/A', 'sym/C', 'sym/H_k2', 'sym/S', 'sym/P', None, 'sym/B_k2', None], 300)
# ---- symbol parts (WILD without a hat, plain diamond, blank tag, siren dome + base, scarab rig, heart rig, sparkle, blue heart)
grid('parca_v1', 4, 3, ['sym/W', 'sym/D', 'sym/parca/etiket', 'sym/parca/kubbe', 'sym/parca/taban', 'sym/parca/bocek', 'sym/parca/kabukL', 'sym/parca/kabukR',
                        'sym/parca/kalp', 'sym/parca/zincir', 'sym/parca/yildiz', 'esya/mavi_kalp'], 300)
# ---- mascot parts
grid('maskot_v1', 3, 3, ['maskot/bas', 'maskot/bas_acik', 'maskot/govde', 'maskot/kol_ust', 'maskot/kol_alt', 'maskot/el_acik', 'maskot/el_yumruk', 'maskot/el_tutan', 'maskot/cekic'], 520)
grid('maskot_v2', 2, 2, ['maskot/alt', 'maskot/alt_comel', 'maskot/kuyruk', 'maskot/dil_uc'], 520)
# ---- props
grid('esya_v1', 4, 3, ['esya/lamba', 'esya/lamba_yanik', 'esya/zil', 'esya/avize', 'esya/kamera', 'esya/fener', 'esya/kaide1', 'esya/kaide2', 'esya/ip', 'esya/canta', 'esya/cam', 'esya/para'], 400)
# ---- lettering
lg = kes.grid_cut(raw('logo_v1'), 1, 1, ['logo/logo'], join=12, min_area=400)
save(lg['logo/logo'][0], 'logo/logo', 900)
grid('yazi_v1', 1, 5, ['yazi/lights', 'yazi/crown', 'yazi/blue', 'yazi/smash', 'yazi/fs'], 900, join=14, min_area=400)

# ---- scene plates (opaque)
def plate(n, rel, w=1536, q=86):
    im = Image.open(os.path.join(RAW, n + '.png')).convert('RGB')
    if im.width != w:
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    save(im, rel, None, q)


plate('arka_v1', 'sahne/arka')
plate('giris_lights', 'giris/plaka_lights', 1280, 82)
plate('giris_crown', 'giris/plaka_crown', 1280, 82)
plate('giris_blue', 'giris/plaka_blue', 1280, 82)

# ---- the board frame: 9-slice from the painted case. Original velvet interior x 48..1488, y 156..1082 (measured).
def frame():
    im = Image.open(os.path.join(RAW, 'cerceve_v1.png')).convert('RGBA')
    a = np.asarray(im).copy()
    L, T, R, B = 48, 156, 1488, 1082
    # header: replace x 60..1476 of the header band by a clean brass column taken between two sockets (x 372..392)
    strip = a[0:T, 372:392]
    col = strip.mean(axis=1, keepdims=True).astype(np.uint8)          # vertical profile of the bar (uniform along x)
    a[0:T, 64:1472] = np.repeat(col, 1472 - 64, axis=1)
    src = Image.fromarray(a, 'RGBA')
    b = 0.84                                                      # border scale (texture), interior 1456 x 1040 (2 x 728 x 520)
    IW, IH = 1456, 1040
    l, t, r, bt = round(L * b), round(T * b), round((im.width - R) * b), round((im.height - B) * b)
    W, H = l + IW + r, t + IH + bt
    out = Image.new('RGBA', (W, H))
    def put(box, dst):
        piece = src.crop(box).resize((dst[2] - dst[0], dst[3] - dst[1]), Image.LANCZOS)
        out.paste(piece, (dst[0], dst[1]))
    sw, sh = im.width, im.height
    put((0, 0, L, T), (0, 0, l, t)); put((R, 0, sw, T), (l + IW, 0, W, t))
    put((0, B, L, sh), (0, t + IH, l, H)); put((R, B, sw, sh), (l + IW, t + IH, W, H))
    put((L, 0, R, T), (l, 0, l + IW, t)); put((L, B, R, sh), (l, t + IH, l + IW, H))
    put((0, T, L, B), (0, t, l, t + IH)); put((R, T, sw, B), (l + IW, t, W, t + IH))
    put((L, T, R, B), (l, t, l + IW, t + IH))
    save(out, 'cerceve/cerceve', None, 90)
    OUT['cerceve/ic'] = [l, t, IW, IH]                            # interior box in texture px
    return out


frame()
json.dump(OUT, open(os.path.join(GAME, 'parcalar.json'), 'w'), indent=1)
print('wrote', len(OUT), 'entries ->', GAME)
