"""durgun.py <frames dir>: the brief's still measure on kanit.js hareket frames: 40 px blocks that never moved in the whole run,
over the whole screen and outside the control bar (times.json "bar"). Same block size, threshold and block rule as kits/tools/motion.py.
Prints one JSON line."""
import sys, json, glob
import numpy as np
from PIL import Image

d = sys.argv[1]
B, THR = 40, 9
meta = json.load(open(d + '/times.json'))
fr = [np.asarray(Image.open(f).convert('L'), dtype=np.int16) for f in sorted(glob.glob(d + '/f*.jpg'))]
H, W = fr[0].shape
gy, gx = H // B, W // B
acc = np.zeros((H, W), bool)
for i in range(len(fr) - 1):
    acc |= np.abs(fr[i + 1] - fr[i]) > THR
mv = acc[:gy * B, :gx * B].reshape(gy, B, gx, B).mean(axis=(1, 3)) >= .015
x0, y0, x1, y1 = meta['bar']
inbar = np.zeros((gy, gx), bool)
inbar[max(0, y0 // B):min(gy, -(-y1 // B)), max(0, x0 // B):min(gx, -(-x1 // B))] = True
print(json.dumps({'hicKipirdamayan': float(1 - mv.mean()), 'barDisindaHicKipirdamayan': float((~mv & ~inbar).sum() / max(1, (~inbar).sum()))}))
