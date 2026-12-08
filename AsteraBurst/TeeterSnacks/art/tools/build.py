"""Cut every generated sheet and write the game's textures (game/assets/art) and the store layers (art/store).
   python art/tools/build.py      (run art/tools/kes.py first: it writes the girl's parts into art/out)"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); ART = os.path.dirname(HERE); ROOT = os.path.dirname(ART)
RAW = os.path.join(ART, 'gen', 'raw'); OUT = os.path.join(ART, 'out'); G = os.path.join(ROOT, 'game', 'assets', 'art')
STORE = os.path.join(ART, 'store')
import sys; sys.path.insert(0, HERE)
from kes import comps, cut, load

def w(img, rel, q=88, lossless=False):
    p = os.path.join(G, rel + '.webp'); os.makedirs(os.path.dirname(p), exist_ok=True)
    img.save(p, 'WEBP', quality=q, method=6, lossless=lossless); return img
def fit(img, w_=None, h_=None):
    if w_: return img.resize((w_, round(img.height * w_ / img.width)), Image.LANCZOS)
    return img.resize((round(img.width * h_ / img.height), h_), Image.LANCZOS)
def sheet(src, names, row=False, dil=6):
    im = load(src); cs, lab = comps(im, dil)
    if row: cs.sort(key=lambda c: c[0][1].start)
    assert len(cs) == len(names), (src, len(cs), len(names))
    return {n: cut(im, sl, i, lab)[0] for (sl, i), n in zip(cs, names) if n}

meta = {}
# ---- the machine: one cabinet, crop to the painted body ----
m = load('m1_makine'); m = m.crop(m.getbbox()); meta['cabinet'] = {'w': m.width, 'h': m.height}
w(fit(m, 750), 'machine/cabinet')
# ---- snacks, coin, ticket, moth ----
s = sheet('a1_atistirmalik', ['snack_goldrow', 'snack_candy', 'snack_soda', 'snack_chips', 'ticket', 'coin', 'coin_edge', 'moth'])
for n, img in s.items(): w(fit(img, h_=200 if n.startswith('snack') else 120), 'props/' + n)
# ---- decor ----
d = sheet('a2_dekor', ['nightbox', 'flyer', 'board', 'tab_goldrow', 'tab_candy', 'tab_soda', 'tab_chips', 'lip'])
w(fit(d['nightbox'], 420), 'decor/nightbox'); w(fit(d['flyer'], 320), 'decor/flyer'); w(fit(d['board'], 380), 'decor/board')
w(fit(d['lip'], 1000), 'decor/lip')
for k in ('goldrow', 'candy', 'soda', 'chips'):
    t = d['tab_' + k]; a = np.array(t)[..., 3] > 40
    # the hook ends where the card's full width starts: first row wider than 80 % of the card
    widths = a.sum(1); top = int(np.argmax(widths > 0.8 * t.width)); meta['tab_' + k] = {'w': t.width, 'h': t.height, 'cardTop': top}
    w(fit(t.crop((0, top - 4, t.width, t.height)), 300), 'decor/card_' + k)
    if k == 'goldrow': w(fit(t.crop((0, 0, t.width, top + 6)), 300), 'decor/hook')
# ---- background ----
w(Image.open(os.path.join(RAW, 'b1_uzak_yatay.png')).convert('RGB'), 'bg/far_land', q=86)
w(Image.open(os.path.join(RAW, 'b2_uzak_dikey.png')).convert('RGB'), 'bg/far_port', q=86)
c = load('b3_kanopi'); c = c.crop(c.getbbox()); w(c, 'bg/canopy'); meta['canopy'] = {'w': c.width, 'h': c.height}
p = sheet('b4_pompa', ['pump', 'lamp', 'trash', 'oilcans', 'puddle'])
for n, img in p.items(): w(fit(img, h_=min(img.height, 520 if n in ('pump', 'lamp') else 260)), 'bg/' + n)
# ---- logo ----
l = load('l1_logo'); l = l.crop(l.getbbox()); w(fit(l, 760), 'ui/logo')
# ---- the girl: parts at 0.6 of the sheet scale (in game she is ~0.35 of it) ----
GS = 0.6; meta['girlScale'] = GS
HEADS = ('head_calm', 'head_blink', 'head_wince', 'head_joy', 'head_wow')
def neck(im):   # centre of the neck's bottom row: the heads are padded so it sits at the same x in every expression
    a = np.array(im)[..., 3] > 40; xs = np.where(a[a.shape[0] - 8])[0]; return (xs.min() + xs.max()) / 2
hs = {n: Image.open(os.path.join(OUT, n + '.png')) for n in HEADS}; nk = {n: neck(im) for n, im in hs.items()}
L_ = max(nk.values()); R_ = max(im.width - nk[n] for n, im in hs.items()); H_ = max(im.height for im in hs.values())
HW = int(np.ceil(L_ + R_)) + 2
for n, im in hs.items():
    c = Image.new('RGBA', (HW, H_), (0, 0, 0, 0)); c.paste(im, (int(round(L_ - nk[n])), H_ - im.height)); hs[n] = c
meta['head'] = {'w': HW, 'h': H_, 'neckX': L_}
for n in ('torso', 'armL', 'armR', 'legL', 'legR') + HEADS:
    im = hs[n] if n in hs else Image.open(os.path.join(OUT, n + '.png')); meta['girl_' + n] = {'w': im.width, 'h': im.height}
    w(im.resize((round(im.width * GS), round(im.height * GS)), Image.LANCZOS), 'girl/' + n, q=90)
json.dump(meta, open(os.path.join(ART, 'out', 'build-meta.json'), 'w'), indent=1)
# ---- store layers (Studio media editor): bright background + transparent foreground, 3:4 and 16:9 ----
os.makedirs(STORE, exist_ok=True)
Image.open(os.path.join(RAW, 'k5_bg34.png')).convert('RGB').resize((1224, 1632), Image.LANCZOS).save(os.path.join(STORE, 'bg-3x4.png'))
Image.open(os.path.join(RAW, 'k6_bg169.png')).convert('RGB').resize((1920, 1080), Image.LANCZOS).save(os.path.join(STORE, 'bg-16x9.png'))
load('k3_fg34').resize((1224, 1632), Image.LANCZOS).save(os.path.join(STORE, 'fg-3x4.png'))
load('k4_fg169').resize((1920, 1080), Image.LANCZOS).save(os.path.join(STORE, 'fg-16x9.png'))
print(json.dumps(meta))
