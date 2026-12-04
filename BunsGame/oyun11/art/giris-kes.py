"""giris-kes.py: the bonus intro art (2 Dec 2026 night fix) from art/gen/raw/ to game/assets/art/giris/.
   python art/giris-kes.py   (from the game folder)
   - giris_<kind>.png (16:9 scene plates, quality medium) -> giris/<kind>.webp 1536x864
   - ad_<kind>.png (painted bonus names, transparent)     -> trimmed giris/ad_<kind>.webp (max 1100 px wide)
   - free_spins.png (painted label)                        -> trimmed giris/free_spins.webp
   - zincir_halka.png (chain + ring sheet), if present     -> sahne/zincir.webp, sahne/halka.webp (cut by connected parts)
   The spin count uses the game's own painted digits (glif/0..9), already in the game."""
import os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'gen', 'raw')
ART = os.path.join(HERE, '..', 'game', 'assets', 'art')
OUT = os.path.join(ART, 'giris')
os.makedirs(OUT, exist_ok=True)


def trim(im, pad=6):
    a = np.array(im)[:, :, 3]
    ys, xs = np.where(a > 8)
    return im.crop((max(0, xs.min() - pad), max(0, ys.min() - pad), min(im.width, xs.max() + pad + 1), min(im.height, ys.max() + pad + 1)))


for k in ('race', 'court', 'king'):
    im = Image.open(os.path.join(RAW, 'giris_' + k + '.png')).convert('RGB').resize((1536, 864), Image.LANCZOS)
    im.save(os.path.join(OUT, k + '.webp'), quality=84, method=6)
    ad = trim(Image.open(os.path.join(RAW, 'ad_' + k + '.png')).convert('RGBA'))
    if ad.width > 1100:
        ad = ad.resize((1100, round(ad.height * 1100 / ad.width)), Image.LANCZOS)
    ad.save(os.path.join(OUT, 'ad_' + k + '.webp'), quality=90, method=6)
    print(k, 'scene 1536x864, name', ad.size)
fs = trim(Image.open(os.path.join(RAW, 'free_spins.png')).convert('RGBA'))
if fs.width > 700:
    fs = fs.resize((700, round(fs.height * 700 / fs.width)), Image.LANCZOS)
fs.save(os.path.join(OUT, 'free_spins.webp'), quality=90, method=6)
print('free_spins', fs.size)

zh = os.path.join(RAW, 'zincir_halka.png')
if os.path.exists(zh):
    from scipy import ndimage
    im = Image.open(zh).convert('RGBA')
    a = np.array(im)[:, :, 3] > 24
    lab, n = ndimage.label(ndimage.binary_dilation(a, iterations=6))
    parts = sorted([s for s in ndimage.find_objects(lab) if s is not None], key=lambda s: -(s[0].stop - s[0].start) * (s[1].stop - s[1].start))[:2]
    parts.sort(key=lambda s: s[1].start)          # left: chain, right: ring
    for ad, s in zip(('zincir', 'halka'), parts):
        sub = im.crop((s[1].start, s[0].start, s[1].stop, s[0].stop))
        m = (lab[s] == lab[s][(lab[s] > 0)].max()) if False else None
        sub = trim(sub, 2)
        sub.save(os.path.join(ART, 'sahne', ad + '.webp'), quality=90, method=6)
        print(ad, sub.size)
