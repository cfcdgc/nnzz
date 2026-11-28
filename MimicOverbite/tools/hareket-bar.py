"""Never-moved blocks over the whole idle run, the control bar left out (the AW17 target: <= 12 %).
   python tools/hareket-bar.py <frames dir>   (times.json from tools/kanit.js hareket)"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
d = Path(sys.argv[1]); B, THR = 40, 9
meta = json.loads((d / 'times.json').read_text())
fr = [np.asarray(Image.open(f).convert('L'), dtype=np.int16) for f in sorted(d.glob('f*.jpg'))]
H, W = fr[0].shape; gy, gx = H // B, W // B
acc = np.zeros((H, W), bool)
for i in range(len(fr) - 1):
    acc |= np.abs(fr[i + 1] - fr[i]) > THR
    acc |= np.abs(fr[i + 1] - fr[0]) > THR
mv = acc[:gy * B, :gx * B].reshape(gy, B, gx, B).mean(axis=(1, 3)) >= .015
inbar = np.zeros((gy, gx), bool)
if meta.get('bar'):
    x0, y0, x1, y1 = meta['bar']; inbar[max(0, y0 // B):min(gy, -(-y1 // B)), max(0, x0 // B):min(gx, -(-x1 // B))] = True
out = float((~mv & ~inbar).sum() / max(1, (~inbar).sum()))
print(f'  never moved in {meta["times"][-1] / 1000:.1f} s, control bar left out: {100 * out:.1f}% of {(~inbar).sum()} blocks')
