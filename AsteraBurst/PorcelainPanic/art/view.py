"""view.py out.jpg width file [file...]: composite RGBA on magenta/checker contrast, scaled, side by side vertically"""
import sys
from PIL import Image
out, w = sys.argv[1], int(sys.argv[2]); ims=[]
for f in sys.argv[3:]:
    im = Image.open(f).convert('RGBA'); s = w / im.width
    im = im.resize((w, int(im.height*s)), Image.LANCZOS)
    bg = Image.new('RGBA', im.size, (60, 200, 120, 255)); bg.alpha_composite(im); ims.append(bg.convert('RGB'))
H = sum(i.height for i in ims); S = Image.new('RGB', (w, H)); y=0
for i in ims: S.paste(i, (0, y)); y += i.height
S.save(out, quality=82); print(out, S.size)
