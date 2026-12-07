# -*- coding: utf-8 -*-
"""bilezik-ac.py (6 Dec 2026, owner: "the wrist is still outside"): the cuff's open end on armL/armR is painted as a flat skin
   disk, so the hand behind it looked like a cut tube. This clears that disk (flood fill from a seed inside it) so the hand's
   wrist is seen THROUGH the cuff's mouth; with --arka the far rim arc over the hand is cleared too.
   python tools/anim/bilezik-ac.py   (reads art/<part>-yedek-6ara.webp, writes game/assets/art/maskot/<part>.webp)"""
import sys
from collections import deque
from PIL import Image
SEEDS = {'armR': (199, 16), 'armL': (20, 70)}
FAR = {'armR': 'up', 'armL': 'left'}          # which side of the disk is the far rim
def run(n, seed, arka):
    im = Image.open('art/%s-yedek-6ara.webp' % n).convert('RGBA'); px = im.load(); W, H = im.size
    r0, g0, b0, _ = px[seed]; seen = {seed}; q = deque([seed]); reg = []
    while q:
        x, y = q.popleft(); reg.append((x, y))
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            u, v = x + dx, y + dy
            if 0 <= u < W and 0 <= v < H and (u, v) not in seen:
                r, g, b, a = px[u, v]
                if a > 200 and abs(r - r0) + abs(g - g0) + abs(b - b0) < 70: seen.add((u, v)); q.append((u, v))
    for p in reg: px[p] = (0, 0, 0, 0)
    if arka:   # far rim: dark outline pixels within 5 px of the disk, on the disk's far half (the hand passes in front of them)
        cx = sum(p[0] for p in reg) / len(reg); cy = sum(p[1] for p in reg) / len(reg); R = set(reg)
        for x, y in reg:
            for dx in range(-5, 6):
                for dy in range(-5, 6):
                    u, v = x + dx, y + dy
                    if (u, v) in R or not (0 <= u < W and 0 <= v < H): continue
                    far = v < cy if FAR[n] == 'up' else u < cx
                    r, g, b, a = px[u, v]
                    if far and a > 0 and r + g + b < 450: px[u, v] = (0, 0, 0, 0)
    im.save('game/assets/art/maskot/%s.webp' % n, lossless=True); print(n, len(reg), 'px cleared')
arka = '--arka' in sys.argv
for n, s in SEEDS.items(): run(n, s, arka)
