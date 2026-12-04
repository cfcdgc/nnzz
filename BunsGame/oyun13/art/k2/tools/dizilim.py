"""K2 layout mock in code (gorsel-kurallar §6 item 8): the K2 frame with its board interior repainted flat dark and the cut
symbols laid out at real game size on a strict 6x5 grid of square cells, so symbol fill and the board share can be measured.
Writes art/k2/k2-dizilim.png, art/k2/semboller-tahta.png (cells at game size + a 60 px strip) and art/k2/dizilim.json."""
import os, json
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); ART = os.path.normpath(os.path.join(HERE, '..', '..'))
K2 = os.path.join(ART, 'k2'); SYM = os.path.join(K2, 'sembol')
W, H = 1280, 720
# the K2 crates' dark interior is x 292-998, y 116-592 (cells 118 x 95 there): square cells of 94 px, columns at the crate pitch
CELL = 94; COLS, ROWS = 6, 5; FILL = 0.88; SEAM = 24
GW, GH = COLS * CELL + (COLS - 1) * SEAM, ROWS * CELL
IX0, IY0, IX1, IY1 = 292, 116, 998, 592
GX = IX0 + (IX1 - IX0 - GW) // 2; GY = IY0 + (IY1 - IY0 - GH) // 2
GRID = [['A', 'record', '10', 'Q', 'chandelier', 'J'],
        ['K', 'J', 'collar', 'A', '10', 'gramophone'],
        ['tub', 'Q', 'K', 'wild', 'collar', 'A'],
        ['10', 'gramophone', 'J', 'record', 'K', 'Q'],
        ['Q', 'A', 'bonus', '10', 'J', 'tub']]
scene = Image.open(os.path.join(K2, 'k2_v1_1280.jpg')).convert('RGBA')
d = ImageDraw.Draw(scene)
d.rectangle([IX0, IY0, IX1, IY1], fill=(20, 26, 38, 255))
for c in range(1, COLS):
    x = GX + c * CELL + (c - 1) * SEAM + SEAM // 2 - 3
    d.rectangle([x, IY0, x + 5, IY1], fill=(122, 38, 24, 255))
fills = {}
def put(img, nm, x0, y0, cell):
    s = Image.open(os.path.join(SYM, nm + '.png')).convert('RGBA')
    k = FILL * cell / max(s.size); s = s.resize((max(1, round(s.width * k)), max(1, round(s.height * k))), Image.LANCZOS)
    img.alpha_composite(s, (x0 + (cell - s.width) // 2, y0 + (cell - s.height) // 2)); return max(s.size) / cell
for r, row in enumerate(GRID):
    for c, nm in enumerate(row):
        fills[nm] = round(put(scene, nm, GX + c * (CELL + SEAM), GY + r * CELL, CELL), 3)
scene.convert('RGB').save(os.path.join(K2, 'k2-dizilim.png'))
# symbols at game size and at 60 px on the dark board colour
names = ['collar', 'record', 'chandelier', 'gramophone', 'tub', 'wild', 'bonus', 'seized', 'A', 'K', 'Q', 'J', '10']
sheet = Image.new('RGBA', (len(names) * CELL, CELL + 70), (20, 26, 38, 255))
for i, nm in enumerate(names):
    put(sheet, nm, i * CELL, 0, CELL); put(sheet, nm, i * CELL + (CELL - 60) // 2, CELL + 5, 60)
sheet.convert('RGB').save(os.path.join(K2, 'semboller-tahta.png'))
json.dump({'cell': CELL, 'seam': SEAM, 'grid': [GX, GY, GX + GW, GY + GH], 'fillLongSide': fills}, open(os.path.join(K2, 'dizilim.json'), 'w'), indent=1)
print('grid', GX, GY, GX + GW, GY + GH, 'cell', CELL)
