"""Chameleon Showcase store layers (Studio Media Editor): store/bg-3x4.png 1224x1632, bg-16x9.png 1920x1080 (bright scene,
no text), store/fg-3x4.png 1224x1632, fg-16x9.png 1920x1080 (transparent foreground: the masked chameleon thief), plus
store/onizleme-3x4.png (bg + fg, for kapak-izgara.py only; not uploaded). Sources: art/gen/raw/kapak_*.png.
Run from the game folder: python art/kapak.py"""
import os
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'gen', 'raw')
OUT = os.path.normpath(os.path.join(HERE, '..', 'store'))
os.makedirs(OUT, exist_ok=True)
SIZES = {'3x4': (1224, 1632), '16x9': (1920, 1080)}
SRC = {'3x4': '34', '16x9': '169'}
for k, (w, h) in SIZES.items():
    bg = Image.open(os.path.join(RAW, 'kapak_bg' + SRC[k] + '.png')).convert('RGB').resize((w, h), Image.LANCZOS)
    fg = Image.open(os.path.join(RAW, 'kapak_fg' + SRC[k] + '.png')).convert('RGBA').resize((w, h), Image.LANCZOS)
    bg.save(os.path.join(OUT, 'bg-' + k + '.png'), optimize=True)
    fg.save(os.path.join(OUT, 'fg-' + k + '.png'), optimize=True)
    if k == '3x4':
        c = bg.convert('RGBA'); c.alpha_composite(fg); c.convert('RGB').save(os.path.join(OUT, 'onizleme-3x4.png'))
    print(k, (w, h))
