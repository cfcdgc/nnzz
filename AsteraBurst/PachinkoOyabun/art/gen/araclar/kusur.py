"""Defect-hunt page: each part shown twice (magenta | dark grey), scaled to at most --max px (no upscaling).
python kusur.py out.jpg --max 520 --width 1600 file ..."""
import sys, os
from PIL import Image, ImageDraw
a = sys.argv[1:]; out = a[0]; mx = 520; W = 1600; files = []
i = 1
while i < len(a):
    if a[i] == '--max': mx = int(a[i + 1]); i += 2
    elif a[i] == '--width': W = int(a[i + 1]); i += 2
    else: files.append(a[i]); i += 1
tiles = []
for f in files:
    im = Image.open(f).convert('RGBA'); s = min(1, mx / max(im.size)); im = im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.LANCZOS)
    t = Image.new('RGB', (im.width * 2 + 6, im.height + 14), (20, 20, 20))
    for k, c in enumerate([(255, 0, 255), (48, 48, 52)]):
        b = Image.new('RGBA', im.size, c + (255,)); b.alpha_composite(im); t.paste(b.convert('RGB'), (k * (im.width + 6), 14))
    ImageDraw.Draw(t).text((2, 1), os.path.basename(f) + f' {Image.open(f).size}', fill=(255, 255, 0))
    tiles.append(t)
rows, x, y, rh, pos = [], 0, 0, 0, []
for t in tiles:
    if x + t.width > W and x > 0: x = 0; y += rh + 6; rh = 0
    pos.append((x, y)); x += t.width + 6; rh = max(rh, t.height)
S = Image.new('RGB', (W, y + rh), (10, 10, 10))
for t, p in zip(tiles, pos): S.paste(t, p)
S.save(out, quality=85); print(out, S.size)
