"""Build game/assets/art/*.webp from the raw sheets and the cut parts (art/kes/*). Re-run after any art change.
python art/build.py            (from the game folder or anywhere)"""
import os, sys, json
from PIL import Image
K = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(K, '..', 'game', 'assets', 'art')
def out(img, rel, q=88):
    p = os.path.join(G, rel + '.webp'); os.makedirs(os.path.dirname(p), exist_ok=True)
    img.save(p, 'WEBP', quality=q, method=6); return img.size
def scale(img, k):
    return img.resize((max(1, round(img.width * k)), max(1, round(img.height * k))), Image.LANCZOS)
def trim(img):
    bb = img.split()[3].getbbox(); return img.crop(bb) if bb else img
meta = {}
def put(src, rel, k=1.0, q=88, crop=True):
    im = Image.open(src).convert('RGBA' if src.endswith('.png') else 'RGB')
    if im.mode == 'RGBA' and crop: im = trim(im)
    im = scale(im, k) if k != 1 else im
    meta[rel] = out(im, rel, q)
R = os.path.join(K, 'gen', 'raw'); KE = os.path.join(K, 'kes')
put(os.path.join(R, 'b1-oda-yatay.png'), 'world/bg-land', 1.0, 84)
if os.path.exists(os.path.join(R, 'b2-oda-dikey.png')): put(os.path.join(R, 'b2-oda-dikey.png'), 'world/bg-port', 1.0, 84)
# the wall: keep the full 1536x1152 frame (cubby geometry is measured on it), scaled to 0.75
w = Image.open(os.path.join(R, 'b3-duvar.png')).convert('RGBA'); meta['world/wall'] = out(scale(w, 0.75), 'world/wall', 90)
for n, rel, k in [('p00', 'props/fan-stand', .6), ('p01', 'props/fan-blades', .6), ('p02', 'props/chandelier', .6), ('p03', 'props/basket', .6),
                  ('p04', 'props/tray', .6), ('p05', 'props/bundle', .6), ('p06', 'props/tag', .7), ('p07', 'props/paper-balls', .5)]:
    put(os.path.join(KE, 'esya', n + '.png'), rel, k)
for n, rel, k in [('p00', 'planes/dart', .55), ('p01', 'planes/glider', .55), ('p02', 'planes/stunt', .6), ('p03', 'props/envelope', .5),
                  ('p04', 'props/parcel', .6), ('p05', 'props/pigeon', .5), ('p06', 'props/pigeon-wing', .5), ('p07', 'fx/feather1', .4),
                  ('p08', 'fx/feather2', .4), ('p09', 'quill/rod', .6), ('p10', 'quill/stamp', .5), ('p11', 'fx/postmark', .7), ('p12', 'fx/splat', .6)]:
    put(os.path.join(KE, 'kucuk', n + '.png'), rel, k)
for n, rel in [('p00', 'quill/head'), ('p01', 'quill/wings-open'), ('p02', 'quill/torso'), ('p03', 'quill/wingL'), ('p04', 'quill/wingR')]:
    put(os.path.join(KE, 'quill', n + '.png'), rel, .5)
for f, rel, k in [('l1-logo.png', 'ui/logo', .6)]:
    if os.path.exists(os.path.join(R, f)): put(os.path.join(R, f), rel, k)
json.dump(meta, open(os.path.join(G, 'boyut.json'), 'w'), indent=0)
tot = sum(os.path.getsize(os.path.join(dp, f)) for dp, _, fs in os.walk(G) for f in fs)
print(len(meta), 'files', round(tot / 1024), 'KB')
