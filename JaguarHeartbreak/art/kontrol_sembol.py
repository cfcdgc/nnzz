"""Static vs part-assembled symbols + one 'win pose' per symbol (parts moved like their win story), 60 px strip."""
import json, os, math
from PIL import Image, ImageDraw
import build_onizleme as O

F = O.sym_frames()
SY = O.SY['semboller']
WIN = {  # part name -> (dx, dy, rot) in design px / deg
    'heart': {'l': (-10, 2, -14), 'r': (10, 2, 14), 'cap': (0, -12, 0)},
    'mask': {'jaw': (0, 9, 0)}, 'skull': {'jaw': (0, 10, 6)},
    'plume': {'back': (0, -3, 0)}, 'cacao': {'lid': (6, -12, -35)},
    'wild': {'jaw': (0, 10, 0), 'head': (0, -4, 0)}, 'bonus': {'rays': (0, 0, 15)},
}


def actor(name, win=False, cell=74, k=3):
    m = SY[name]
    can = Image.new('RGBA', (cell * k * 2, cell * k * 2))
    for p in sorted(m['parts'], key=lambda p: p['z']):
        im = F[p['tex']]
        w, h = p['size']
        im = im.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)
        dx, dy, rot = WIN.get(name, {}).get(p['name'], (0, 0, 0)) if win else (0, 0, 0)
        if rot:
            im = im.rotate(-rot, resample=Image.BICUBIC, expand=True)
        can.alpha_composite(im, (int(round(cell * k + (p['x'] + dx) * k - im.width / 2)), int(round(cell * k + (p['y'] + dy) * k - im.height / 2))))
    return can.crop((cell * k // 2, cell * k // 2, cell * k * 3 // 2, cell * k * 3 // 2))


names = list(SY)
k = 3
tile = 74 * k
sheet = Image.new('RGB', (len(names) * (tile + 6), 3 * (tile + 6) + 90), (16, 24, 20))
d = ImageDraw.Draw(sheet)
for i, n in enumerate(names):
    st = F[n]
    w, h = SY[n]['statikSize']
    st = st.resize((round(w * k), round(h * k)), Image.LANCZOS)
    x = i * (tile + 6)
    sheet.paste(st, (x + (tile - st.width) // 2, (tile - st.height) // 2), st)
    a = actor(n)
    sheet.paste(a, (x, tile + 6), a)
    b = actor(n, True)
    sheet.paste(b, (x, 2 * (tile + 6)), b)
    s60 = actor(n, k=1).resize((60, 60), Image.LANCZOS)
    sheet.paste(s60, (x + 10, 3 * (tile + 6) + 10), s60)
d.text((4, 2), 'row1 static (paytable) | row2 game actor from parts, rest | row3 win pose | 60 px', fill=(255, 255, 0))
sheet.save(os.path.join(O.HERE, 'kontrol-semboller.png'))
print(sheet.size)
