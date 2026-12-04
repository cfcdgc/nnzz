"""AW27 WILD symbol: the bold WILD ribbon (art/gen/raw/t4_wild_serit.png, made 2 Dec) laid wide across the medallion's foot so the
letters read on a phone (3 Dec visual audit 2, K18: at 178 px of the 256 canvas the letters were 6-7 CSS px on a 390 px phone and
the W read as a V; now the ribbon spans 252 px, 1.12x taller: the letters about 1.6x taller, ~10 px on the 6 x 5 board, ~9 px on the 6 x 6 one). No new painting.
  art/denetim-oncesi/sym/{W,W_medallion}.webp (the symbol before any ribbon) + the ribbon
    -> game/assets/art/sym/W.webp, sym/W_medallion.webp, sym/c/W_medallion.webp (cropped to BOX, see game/anim/uret-semboller.js)
python art/tools/wild_serit.py ; then node game/anim/uret-semboller.js
"""
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
SYM = os.path.join(ROOT, 'game', 'assets', 'art', 'sym')
ESKI = os.path.join(ROOT, 'art', 'denetim-oncesi', 'sym')
GEN = 252          # ribbon width on the 256 canvas (was 178)
ALT = 251          # ribbon bottom (was 241)
BOY = 1.12         # a little taller than the painting's own proportion: the letters gain height, also on the 6 x 6 Unhinged board

def main():
    r = Image.open(os.path.join(ROOT, 'art', 'gen', 'raw', 't4_wild_serit.png')).convert('RGBA')
    r = r.crop(r.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
    h = round(r.height * GEN / r.width * BOY); rs = r.resize((GEN, h), Image.LANCZOS)
    x0, y0 = 128 - GEN // 2, ALT - h
    for f in ('W', 'W_medallion'):
        im = Image.open(os.path.join(ESKI, f + '.webp')).convert('RGBA'); im.alpha_composite(rs, (x0, y0))
        im.save(os.path.join(SYM, f + '.webp'), 'WEBP', quality=92, method=6)
    m = Image.open(os.path.join(SYM, 'W_medallion.webp')).convert('RGBA')
    bb = m.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    m.crop(bb).save(os.path.join(SYM, 'c', 'W_medallion.webp'), 'WEBP', quality=92, method=6)
    print('ribbon', (x0, y0, x0 + GEN, ALT), 'W_medallion box', list(bb))

if __name__ == '__main__':
    main()
