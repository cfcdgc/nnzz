"""giris-boya.py: the welcome / loading screen's pictures (Tur 4, 2 Dec 2026) into game/gorunum/boya/.
   python tools/giris-boya.py
   giris-dugme  the red-lacquer pill with the gold scalloped rim (art/raw/giris-dugme.png, art/prompts/giris-dugme.txt; CHARGE's family)
   giris-arka   the shop corridor behind the loading screen (store-art/bg-16x9.png), giris-arka-p the tall one (store-art/bg-3x4.png)
   giris-boga   the charging bull, front view, with the shopkeeper on his back (store-art/fg-3x4.png, the cover's own layer)"""
import os
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'game', 'gorunum', 'boya')
def kaydet(im, ad, w, q=88):
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    kw = dict(quality=q, method=6)
    if im.mode == 'RGBA': kw['alpha_quality'] = 95
    im.save(os.path.join(OUT, ad + '.webp'), 'WEBP', **kw); print(ad, im.size, os.path.getsize(os.path.join(OUT, ad + '.webp')) // 1024, 'KB')
p = Image.open(os.path.join(ROOT, 'art', 'raw', 'giris-dugme.png')).convert('RGBA')
a = p.split()[3].point(lambda v: 255 if v > 40 else 0); p = p.crop(a.getbbox()); kaydet(p, 'giris-dugme', 640)
kaydet(Image.open(os.path.join(ROOT, 'store-art', 'bg-16x9.png')).convert('RGB'), 'giris-arka', 1280, 80)
kaydet(Image.open(os.path.join(ROOT, 'store-art', 'bg-3x4.png')).convert('RGB'), 'giris-arka-p', 768, 80)
b = Image.open(os.path.join(ROOT, 'store-art', 'fg-3x4.png')).convert('RGBA'); b = b.crop(b.getbbox()); kaydet(b, 'giris-boga', 680, 80)
