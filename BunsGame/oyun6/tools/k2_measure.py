"""Rough measurement of the dark board panel in a K2 frame: python k2_measure.py <image>"""
import sys
from PIL import Image
import numpy as np
im = np.asarray(Image.open(sys.argv[1]).convert('RGB').resize((1280, 720))).astype(int)
r, g, b = im[..., 0], im[..., 1], im[..., 2]
dark = (r < 50) & (g < 45) & (b < 75) & (b >= r - 5)      # plum-navy velvet
cols = dark[:int(720 * .86)].sum(0)
xs = np.where(cols > 0.25 * 720)[0]; x0, x1 = xs.min(), xs.max()
rows = dark[:int(720 * .86), x0:x1].sum(1)
ys = np.where(rows > 0.3 * (x1 - x0))[0]; y0, y1 = ys.min(), ys.max()
print('panel x %.1f%%-%.1f%% (w %.1f%%)  y %.1f%%-%.1f%% (h %.1f%%)  px %dx%d' % (
    x0 / 12.8, x1 / 12.8, (x1 - x0) / 12.8, y0 / 7.2, y1 / 7.2, (y1 - y0) / 7.2, x1 - x0, y1 - y0))
sub = dark[y0:y1, x0:x1]
print('cell px (5x4): %.0f x %.0f ; non-velvet (item) share of panel: %.0f%%' % ((x1 - x0) / 5, (y1 - y0) / 4, 100 * (1 - sub.mean())))
bot = im[int(720 * .87):]
print('bottom 13%%: mean luminance %.0f, share of near-black pixels %.0f%%' % (bot.mean(), 100 * (bot.sum(2) < 60).mean()))
