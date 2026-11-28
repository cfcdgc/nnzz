"""Store art (Stake media editor wants a bright background layer + a transparent character layer, no text, no multipliers).
   python art/tools/magaza.py  ->  store/cover-16x9-{bg.jpg, fg.png, .jpg}, store/tile-3x4-{bg.jpg, fg.png, .jpg}
Built only from the accepted layers in art/out/store (cover_bg, tile_bg, char_chest); no image model."""
import os
from PIL import Image
ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
SRC = os.path.join(ROOT, 'art', 'out', 'store'); OUT = os.path.join(ROOT, 'store')
os.makedirs(OUT, exist_ok=True)
char = Image.open(os.path.join(SRC, 'char_chest.webp')).convert('RGBA')
bb = char.getbbox(); char = char.crop(bb)

def make(name, bg_file, size, h_frac, cx_frac, bottom_frac):
    W, H = size
    bg = Image.open(os.path.join(SRC, bg_file)).convert('RGB')
    k = max(W / bg.width, H / bg.height); bg = bg.resize((round(bg.width * k), round(bg.height * k)), Image.LANCZOS)
    bg = bg.crop(((bg.width - W) // 2, (bg.height - H) // 2, (bg.width - W) // 2 + W, (bg.height - H) // 2 + H))
    h = round(H * h_frac); w = round(char.width * h / char.height)
    if w > W * 0.92: w = round(W * 0.92); h = round(char.height * w / char.width)
    c = char.resize((w, h), Image.LANCZOS)
    fg = Image.new('RGBA', (W, H), (0, 0, 0, 0)); fg.paste(c, (round(W * cx_frac - w / 2), round(H * bottom_frac - h)), c)
    bg.save(os.path.join(OUT, name + '-bg.jpg'), quality=90)
    fg.save(os.path.join(OUT, name + '-fg.png'), optimize=True)
    comp = bg.convert('RGBA'); comp.alpha_composite(fg); comp.convert('RGB').save(os.path.join(OUT, name + '.jpg'), quality=90)
    print(name, W, H, 'character', w, h)

make('cover-16x9', 'cover_bg.webp', (1920, 1080), 0.86, 0.64, 0.97)    # right of centre: the editor puts the title on the left
make('tile-3x4', 'tile_bg.webp', (900, 1200), 0.64, 0.5, 0.93)
