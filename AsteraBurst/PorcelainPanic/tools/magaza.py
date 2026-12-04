"""Store layers for Studio's media editor (kapak-tiklanma.md): store-art/{bg,fg}-{3x4,16x9}.png (+ art/store/kapak-taslak-3x4.jpg, preview only, not shipped).
   3:4: 1224 x 1632 (3 x 408 x 546); 16:9: 1920 x 1080. Backgrounds: the art agent's bright shop corridors (art/store/store-bg-*.jpg).
   Foregrounds (transparent): 16:9 = art/store/store-fg-169.png; 3:4 = art/raw/store-fg-34-v2.png (2 Dec 2026, regenerated: in the first
   one the bull ran off the left and bottom edges), a 2:3 picture centred on the 3:4 canvas, so the bull keeps ~8 % on both sides.
   python tools/magaza.py                                                                                                     """
import os
from PIL import Image
R = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
OUT = os.path.join(R, 'store-art'); os.makedirs(OUT, exist_ok=True)
A = lambda *p: os.path.join(R, 'art', *p)
def fit(src, W, H):
    im = Image.open(src).convert('RGBA'); k = H / im.height; im = im.resize((round(im.width * k), H), Image.LANCZOS)
    c = Image.new('RGBA', (W, H)); c.alpha_composite(im, ((W - im.width) // 2, 0)) if im.width <= W else c.alpha_composite(im.crop(((im.width - W) // 2, 0, (im.width - W) // 2 + W, H)))
    return c
for tag, W, H, bg, fg in [('3x4', 1224, 1632, A('store', 'store-bg-34.jpg'), A('raw', 'store-fg-34-v2.png')), ('16x9', 1920, 1080, A('store', 'store-bg-169.jpg'), A('store', 'store-fg-169.png'))]:
    b = fit(bg, W, H); f = fit(fg, W, H)
    b.convert('RGB').save(os.path.join(OUT, 'bg-%s.png' % tag), optimize=True); f.save(os.path.join(OUT, 'fg-%s.png' % tag), optimize=True)
    if tag == '3x4':
        p = b.copy(); p.alpha_composite(f); p.convert('RGB').save(A('store', 'kapak-taslak-3x4.jpg'), quality=90)
    bb = f.getchannel('A').getbbox(); print(tag, (W, H), 'fg box', bb, 'side margins %.1f%% / %.1f%%' % (100 * bb[0] / W, 100 * (W - bb[2]) / W))
