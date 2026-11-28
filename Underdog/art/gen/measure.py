# Measures the dark reel area of a K2 frame: python measure.py raw/k2a.png
import sys
import numpy as np
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB').resize((1280, 720), Image.LANCZOS)
a = np.asarray(im).astype(float)
lum = a.mean(axis=2)
# reel ground = bluish near-black (lum < 26, blue >= red); fur and rock are lighter or warmer
dark = (lum < 26) & (a[..., 2] >= a[..., 0])
def span(share, thr, smooth):
    k = np.convolve(share, np.ones(smooth)/smooth, mode='same') > thr
    best = (0, 0); i = 0
    while i < len(k):
        if k[i]:
            j = i
            while j < len(k)-1 and k[j+1]: j += 1
            if j - i > best[1] - best[0]: best = (i, j)
            i = j + 1
        else: i += 1
    return best
y0, y1 = span(dark[:, int(1280*0.3):int(1280*0.7)].mean(axis=1), 0.2, 25)
x0, x1 = span(dark[y0:y1].mean(axis=0), 0.12, 121)
y0, y1 = span(dark[:, x0:x1].mean(axis=1), 0.2, 25)
print('reel area px', x0, x1, y0, y1)
print('reel area %%: x %.1f-%.1f (w %.1f)  y %.1f-%.1f (h %.1f)' % (x0/12.8, x1/12.8, (x1-x0)/12.8, y0/7.2, y1/7.2, (y1-y0)/7.2))
print('cell px: %.0f x %.0f' % ((x1-x0)/5, (y1-y0)/4))
inner = dark[y0:y1, x0:x1]
print('non-dark share inside reel area (symbol coverage proxy): %.2f' % (1-inner.mean()))
hsv = np.asarray(im.convert('HSV')).astype(float)
bg = np.ones((720,1280), bool); bg[max(0,y0-150):y1+20, x0-30:x1+30] = False
bd = np.zeros((720,1280), bool); bd[y0:y1, x0:x1] = True
print('mean V  bg %.0f board %.0f | mean S bg %.0f board(symbol px) %.0f' % (hsv[...,2][bg].mean(), hsv[...,2][bd].mean(), hsv[...,1][bg].mean(), hsv[...,1][bd & ~dark].mean()))
strip = a[int(720*0.87):]
print('bottom 13%% strip: mean lum %.0f, share of near-black px %.2f' % (strip.mean(), (strip.mean(axis=2) < 25).mean()))
