"""dongu-seviye.py: the two loops (gallop_loop, count_loop) sit 5-7 dB under their role's level (qa/ses/oyun/ses-denetim.md): the kit's
master gives loops plain gain only, and their hoof / marimba peaks stopped it. This lifts the loop files in game/assets/ses through a
clean look-ahead peak limiter (no clipping, true peak <= -2 dBFS) and encodes them again. Run it after every ses-master.py run that
rewrites the loops.   python tools/dongu-seviye.py
"""
import os, sys
import numpy as np
from scipy.ndimage import maximum_filter1d, uniform_filter1d
sys.path.insert(0, os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..', 'studio-kit', 'kits', 'ses', 'araclar')))
import ses_ortak as so
SES = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game', 'assets', 'ses'))
HEDEF = {'gallop_loop': -16.0, 'count_loop': -13.0}
def limit(x, ceil_db, look=0.003):
    n = max(1, int(look * so.SR)); env = maximum_filter1d(np.abs(x).max(axis=1), size=2 * n + 1)
    g = np.minimum(1.0, so.lin(ceil_db) / np.maximum(env, 1e-9)); g = maximum_filter1d(-g, size=2 * n + 1) * -1     # min over the window
    g = uniform_filter1d(g, size=n)
    return x * g[:, None]
for ad, hedef in HEDEF.items():
    for ext, kb in (('webm', 80), ('mp3', 112)):
        p = os.path.join(SES, ad + '.' + ext)
        x = so.decode(p); once = so.db(so.loud_mean(x)) if np.ndim(so.loud_mean(x)) == 0 and so.loud_mean(x) > 0 else so.loud_mean(x)
        lv = so.loud_mean(x)
        g = hedef - lv
        y = x
        for _ in range(4):
            y = limit(x * so.lin(g), so.CEIL_DB - 0.4)
            g += hedef - so.loud_mean(y)
        for _ in range(5):
            so.encode(y, p, kb, 2)
            tp = so.true_peak_db(so.decode(p))
            if tp <= so.CEIL_DB + 0.01: break
            y = y * so.lin(so.CEIL_DB - tp - 0.1)
        print(ad, ext, 'level %.1f -> %.1f dB, true peak %.2f' % (lv, so.loud_mean(so.decode(p)), tp))
