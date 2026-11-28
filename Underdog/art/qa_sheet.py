# K4(a) contact sheets: every cut sprite on a contrast ground.  python qa_sheet.py out.jpg scale bg(hex) page[/prefix] ...
import sys, os, glob
from PIL import Image, ImageDraw
out, sc, bg = sys.argv[1], float(sys.argv[2]), sys.argv[3]
col = tuple(int(bg[i:i + 2], 16) for i in (0, 2, 4))
files = []
for p in sys.argv[4:]:
    files += sorted(glob.glob(os.path.join('cut', p + '*.png')))
ims = [(os.path.basename(f)[:-4], Image.open(f)) for f in files]
W = 1500; x = y = 6; rowh = 0; places = []
for n, im in ims:
    w, h = max(1, int(im.width * sc)), max(1, int(im.height * sc))
    if x + w + 6 > W: x = 6; y += rowh + 18; rowh = 0
    places.append((n, im.resize((w, h), Image.LANCZOS), x, y)); x += w + 10; rowh = max(rowh, h)
S = Image.new('RGB', (W, y + rowh + 20), col); d = ImageDraw.Draw(S)
for n, im, x, y in places:
    S.paste(im, (x, y), im); d.text((x, y + im.height + 2), n, fill=(255, 255, 0) if sum(col) < 380 else (0, 0, 0))
S.save(out, quality=86); print(out, S.size)
