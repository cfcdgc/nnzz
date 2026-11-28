"""Copies the accepted art (art/out) into game/assets in the shapes the stage uses (no image model, code only).
   python art/tools/oyun_hazirla.py
The chest is re-cut for the 76 px cell (SEF: cell >= 76, frame above the bar): the lid is drawn 0.8x flatter, the side walls
are cropped to the plank, the base keeps only the under-curve of the beam. Textures are written at 1.5x the 1280x720 game
size (texture px = 1.5 * design px). Everything else is copied as is.
"""
import os, shutil
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
SRC = os.path.join(ROOT, 'art', 'out')
DST = os.path.join(ROOT, 'game', 'assets')
R = 1.5                                    # texture px per design px

def out(rel, im, q=90):
    p = os.path.join(DST, rel + '.webp'); os.makedirs(os.path.dirname(p), exist_ok=True)
    im.save(p, 'WEBP', quality=q, method=6)

def load(rel):
    return Image.open(os.path.join(SRC, rel + '.webp')).convert('RGBA')

def fit(im, w, h):
    return im.resize((max(1, round(w * R)), max(1, round(h * R))), Image.LANCZOS)

# ---- plain copies (symbols, effects, background, logo, bonus emblems)
for d in ['sym', 'fx', 'bg', 'bonus']:
    os.makedirs(os.path.join(DST, d), exist_ok=True)
    for f in os.listdir(os.path.join(SRC, d)):
        if f.endswith('.webp') and f not in ('pouch.webp', 'wild_blank.webp', 'bonus_blank.webp'):
            shutil.copy2(os.path.join(SRC, d, f), os.path.join(DST, d, f))
os.makedirs(os.path.join(DST, 'logo'), exist_ok=True)
shutil.copy2(os.path.join(SRC, 'logo', 'logo_512.webp'), os.path.join(DST, 'logo', 'logo.webp'))

# ---- chest (design units: cell 76; lid scale K = 0.638 of the 1.5x art)
K = 0.638
lid = load('chest/lid')                                   # 956 x 197
out('chest/lid', fit(lid, lid.width * K, 100))            # flatter: 610 x 100 (natural 126)
for f in ['eye', 'eyelid']:
    im = load('chest/' + f); out('chest/' + f, fit(im, im.width * K, im.height * K * 0.8))
for f in ['pupil', 'crown', 'hinge', 'lock', 'lock_glow', 'tooth_cracked'] + \
         ['tooth%d' % i for i in range(1, 8)] + ['tooth%d_gold' % i for i in range(1, 8)]:
    im = load('chest/' + f); out('chest/' + f, fit(im, im.width * K, im.height * K))
for f in ['tongue_A', 'tongue_B', 'tongue_C']:                # the tongue is drawn 1.45x the chest scale (a big juicy lick)
    im = load('chest/' + f); out('chest/' + f, fit(im, im.width * K * 1.45, im.height * K * 1.45))
tl = load('chest/teeth_low'); out('chest/teeth_low', fit(tl, 240, 22))
body = load('chest/body')                                 # 928 x 842, walls x 18..92, beam y 753..840
tile = body.crop((18, 110, 86, 366))                      # one rivet period pair of the left wall (rivets at 63 and 192)
wall = Image.new('RGBA', (tile.width, tile.height * 5))
for i in range(5): wall.paste(tile, (0, i * tile.height))  # long enough for 8 rows; the stage cuts it to the height it needs
out('chest/wall', fit(wall, 36, 36 * wall.height / wall.width))
cap = body.crop((18, 0, 120, 110))                        # the copper corner bracket on top of the left wall
out('chest/cap', fit(cap, 36 * cap.width / 68, 36 * cap.height / 68))
beam = body.crop((0, 790, 928, 842))                      # the under-curve of the base beam with its copper ends
out('chest/beam', fit(beam, 620, 24))
floor = load('chest/floor')
out('chest/floor', fit(floor, 532, 520), q=85)
print('ok ->', DST)
