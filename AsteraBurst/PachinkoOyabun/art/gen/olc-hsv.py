"""HSV palette metrics for a 16:9 frame (resized 1280x720).
canli = S>0.5 & V>0.5 ; koyu = V<0.1 ; sicak = hue 10-50 deg & S>0.25 (share of all pixels)
also: dominant hue-bin share among vivid pixels (30 deg bins)."""
import sys, numpy as np
from PIL import Image
for f in sys.argv[1:]:
    im = Image.open(f).convert('RGB').resize((1280, 720))
    hsv = np.asarray(im.convert('HSV')).astype(float)
    h = hsv[..., 0] * 360 / 255; s = hsv[..., 1] / 255; v = hsv[..., 2] / 255
    canli = (s > .5) & (v > .5); koyu = v < .1; sicak = (h >= 10) & (h <= 50) & (s > .25)
    bins = np.histogram(h[s > .25], bins=12, range=(0, 360))[0]
    tot = max(1, (s > .25).sum())
    top = bins.argmax()
    print(f"{f.split('/')[-1]}: koyu {koyu.mean()*100:.1f}%  canli {canli.mean()*100:.1f}%  sicak(tum) {sicak.mean()*100:.1f}%  "
          f"sicak/renkli {sicak.sum()/tot*100:.1f}%  en-buyuk-ton {top*30}-{top*30+30}deg {bins[top]/tot*100:.1f}% renkli")
