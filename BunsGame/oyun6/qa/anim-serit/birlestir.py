"""BG6 win-clip strips (klip-serit.js output) -> orkestra/kanit/BG6-klipler.jpg: one row per symbol, 10 frames, width <= 1800"""
import os
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); KANIT = os.path.join(HERE, '..', '..', '..', '..', '..', 'orkestra', 'kanit')
ids = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1', 'W', 'S', 'X1', 'X2']
rows = []
for i in ids:
    im = Image.open(os.path.join(HERE, i + '-win.png')).convert('RGB')
    k = 1760 / im.width; rows.append((i, im.resize((1760, round(im.height * k)), Image.LANCZOS)))
H = sum(r.height + 6 for _, r in rows)
page = Image.new('RGB', (1800, H), (20, 18, 30)); d = ImageDraw.Draw(page); y = 0
for i, r in rows:
    page.paste(r, (40, y)); d.text((6, y + r.height // 2 - 6), i, fill=(240, 232, 255)); y += r.height + 6
page.save(os.path.join(KANIT, 'BG6-klipler.jpg'), quality=88); print(page.size)
