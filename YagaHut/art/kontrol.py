"""K4 contrast contact sheet: python art/kontrol.py out.jpg cols tile file1.png file2.png ...
Each sprite is fitted into a tile over a 2x2 checker of the board floor colour and the bright backdrop teal, so halos, grey
fringes, cut edges and stray pieces show on both a dark and a light ground."""
import sys, os
from PIL import Image, ImageDraw

DARK, LIGHT = (21, 16, 26), (96, 214, 204)


def tile(path, t, label=True):
    im = Image.open(path).convert('RGBA')
    bg = Image.new('RGB', (t, t), DARK)
    d = ImageDraw.Draw(bg)
    d.rectangle([t // 2, 0, t, t // 2], fill=LIGHT)
    d.rectangle([0, t // 2, t // 2, t], fill=LIGHT)
    k = min((t - 16) / im.width, (t - 16) / im.height, 1.0 if max(im.size) < t - 16 else 9)
    im2 = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    bg.paste(im2, ((t - im2.width) // 2, (t - im2.height) // 2), im2)
    if label:
        lab = os.path.splitext(os.path.basename(path))[0] + ' %dx%d' % im.size
        d.rectangle([0, 0, 6 * len(lab) + 6, 12], fill=(0, 0, 0))
        d.text((3, 0), lab, fill=(255, 255, 0))
    return bg


if __name__ == '__main__':
    out, cols, t = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
    files = sys.argv[4:]
    rows = (len(files) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * t, rows * t), (60, 60, 60))
    for i, f in enumerate(files):
        sheet.paste(tile(f, t), ((i % cols) * t, (i // cols) * t))
    sheet.save(out, quality=88)
    print(out, sheet.size)
