"""Contact sheet with alpha shown on a contrast background.
python art/gen/qa_sheet.py out.jpg cols cellw [bg=#RRGGBB] file1 file2 ...
Transparent pictures are composited on the given background (default mid magenta-grey, so dark and light edges both show)."""
import sys, os
from PIL import Image, ImageDraw

out, cols, cw = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
rest = sys.argv[4:]
bg = (120, 96, 120)
if rest and rest[0].startswith('bg='):
    h = rest.pop(0)[3:].lstrip('#')
    bg = tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
ims = []
for f in rest:
    im = Image.open(f).convert('RGBA')
    im = im.resize((cw, max(1, int(im.height * cw / im.width))), Image.LANCZOS)
    base = Image.new('RGBA', im.size, bg + (255,))
    base.alpha_composite(im)
    im = base.convert('RGB')
    d = ImageDraw.Draw(im)
    lab = os.path.basename(f)[:30]
    d.rectangle([0, 0, 7 * len(lab) + 6, 13], fill=(0, 0, 0))
    d.text((3, 1), lab, fill=(255, 255, 0))
    ims.append(im)
rows = (len(ims) + cols - 1) // cols
ch = max(i.height for i in ims)
s = Image.new('RGB', (cols * cw, rows * ch), (40, 40, 40))
for k, im in enumerate(ims):
    s.paste(im, ((k % cols) * cw, (k // cols) * ch))
os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
s.save(out, quality=82)
print(out, s.size)
