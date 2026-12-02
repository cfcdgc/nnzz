# Motion in the mascot region between consecutive strip frames (tools/kanit02.js maskot): mean absolute pixel difference
# (0..255) inside Medusa's crop, and the share of pixels that changed by more than 12. Old frames: qa/kanit02-v1 (before
# the chef's 2 Dec note), new: qa/kanit02.   python tools/maskot-hareket.py
import glob, os, json
import numpy as np
from PIL import Image
CROP = (830, 0, 1280, 470)
def olc(d, klip):
    fs = sorted(glob.glob(os.path.join(d, 'maskot-%s-*.png' % klip)), key=lambda f: int(f.rsplit('-', 1)[1].split('.')[0]))
    a = [np.asarray(Image.open(f).convert('L').crop(CROP), dtype=np.int16) for f in fs]
    if len(a) < 2: return None
    m = [float(np.abs(a[i + 1] - a[i]).mean()) for i in range(len(a) - 1)]
    c = [float((np.abs(a[i + 1] - a[i]) > 12).mean() * 100) for i in range(len(a) - 1)]
    return {'ortFark': round(sum(m) / len(m), 2), 'enCokFark': round(max(m), 2), 'degisenPiksel%': round(sum(c) / len(c), 1)}
out = {}
for ad, d in (('once', 'qa/kanit02-v1'), ('sonra', 'qa/kanit02')):
    out[ad] = {k: olc(d, k) for k in ('idle', 'petrify', 'react_big')}
print(json.dumps(out, indent=1))
json.dump(out, open('qa/kanit/maskot-hareket.json', 'w'), indent=1)
