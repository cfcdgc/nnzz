"""The chef's one contact sheet: qa/SEF-TABAKA.jpg (welcome, idle, approach, big win, Quill rest + extreme poses, the bar on a phone
and in the popouts, the cover). Every picture comes from the proof runs (tools/kanit.js, tools/ai.js) and store/.
   python tools/sef-tabaka.py"""
import os
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
Q = lambda *a: os.path.join(ROOT, *a)
ROWS = [
    [('qa/ai/giris-1280x720.jpg', 'Welcome (oyun.giris)'), ('qa/kanit/an-bosta.jpg', 'Idle'), ('qa/kanit/an-yaklasma.jpg', 'Approach: two candidate cubbies')],
    [('qa/kanit/an-buyuk.jpg', 'Big win'), ('qa/kanit/maskot.jpg', 'Quill: rest + extreme poses (full size)')],
    [('qa/ai/boy-390x844.jpg', 'Phone 390x844'), ('qa/ai/boy-425x812.jpg', 'Phone 425x812'), ('qa/ai/boy-400x225.jpg', 'Popout S 400x225'),
     ('qa/ai/boy-640x360.jpg', 'Popout 640x360'), ('qa/ai/boy-800x450.jpg', 'Popout L 800x450'), ('qa/kapak/onizleme-3x4.jpg', 'Cover 3:4 (bg + fg)')],
]
H = [430, 430, 400]
W = 2400
try:
    F = ImageFont.truetype('arial.ttf', 22)
except Exception:
    F = ImageFont.load_default()
rows = []
for row, h in zip(ROWS, H):
    ims = []
    for f, label in row:
        p = Q(f)
        if not os.path.exists(p):
            im = Image.new('RGB', (int(h * 1.6), h), (60, 20, 20)); ImageDraw.Draw(im).text((20, h // 2), 'MISSING ' + f, fill=(255, 200, 200), font=F)
        else:
            im = Image.open(p).convert('RGB')
        k = h / im.height; im = im.resize((max(1, round(im.width * k)), h), Image.LANCZOS)
        d = ImageDraw.Draw(im); tw = d.textlength(label, font=F); d.rectangle((0, 0, tw + 16, 32), fill=(0, 0, 0)); d.text((8, 4), label, fill=(255, 230, 120), font=F)
        ims.append(im)
    tot = sum(i.width for i in ims) + 8 * (len(ims) - 1)
    if tot > W:
        k = W / tot; ims = [i.resize((max(1, round(i.width * k)), max(1, round(i.height * k))), Image.LANCZOS) for i in ims]
    rh = max(i.height for i in ims); r = Image.new('RGB', (W, rh), (24, 24, 28)); x = 0
    for i in ims:
        r.paste(i, (x, 0)); x += i.width + 8
    rows.append(r)
out = Image.new('RGB', (W, sum(r.height for r in rows) + 8 * (len(rows) - 1)), (24, 24, 28)); y = 0
for r in rows:
    out.paste(r, (0, y)); y += r.height + 8
out.save(Q('qa', 'SEF-TABAKA.jpg'), quality=80)
print(Q('qa', 'SEF-TABAKA.jpg'), out.size)
