"""Bar diagnosis numbers (qa/BAR-TANI.md) from the frames of tools/bar-olc.js and, for comparison, a frame of another game
with known boxes.  python tools/bar-tani.py qa/bar/once.json [qa/bar/sonra.json] [--ref img.jpg bar=x,y,x1,y1 frame=x,y,x1,y1 ad]
Per frame: luma (Rec.709, 0-255) / saturation / busy-ness (luma std) of the ground AROUND the bar (left, right, the band
above it outside the frame), the bar plate's own luma, contrast between them, the frame-to-bar gap, the board+frame
height share, and the scene props that touch or nearly touch the bar."""
import sys, json, os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def luma(a): return 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
def sat(a):
    mx, mn = a.max(-1), a.min(-1)
    return np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0) * 100
def rel(L):  # WCAG relative luminance from 0-255 luma (approximation on luma)
    c = L / 255.0
    return np.where(c <= 0.03928, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

def olc(img, bar, frame, plates=None, props=None):
    a = np.asarray(Image.open(img).convert('RGB')).astype(np.float32)
    H, W = a.shape[:2]
    x0, y0, x1, y1 = [int(round(v)) for v in bar]
    fx0, fy0, fx1, fy1 = [int(round(v)) for v in frame] if frame else (0, 0, 0, 0)
    mask = np.zeros((H, W), bool)
    band = 60
    mask[y0:y1, :max(0, x0 - 4)] = True                    # left of the bar
    mask[y0:y1, min(W, x1 + 4):] = True                    # right of the bar
    mask[max(0, y0 - band):max(0, y0 - 4), x0:x1] = True   # band above the bar
    if frame: mask[fy0:fy1, fx0:fx1] = False               # not the board itself
    if props:
        pass
    L = luma(a); S = sat(a)
    ring = L[mask]; ringS = S[mask]
    pm = np.zeros((H, W), bool)
    for p in (plates or []):
        px, py, pw, ph = [int(round(v)) for v in (p['x'], p['y'], p['w'], p['h'])]
        pm[py + ph // 4: py + ph * 3 // 4, px + pw // 6: px + pw * 5 // 6] = True
    if not pm.any(): pm[y0 + 25:y1 - 25, x0 + 120:x0 + 300] = True
    plate = np.median(L[pm])
    Lr = float(ring.mean()); Lp = float(plate)
    hi, lo = max(rel(np.array(Lr)), rel(np.array(Lp))), min(rel(np.array(Lr)), rel(np.array(Lp)))
    out = {
        'ekran': f'{W}x{H}',
        'zemin_parlaklik': round(Lr, 1), 'zemin_parlaklik_p90': round(float(np.percentile(ring, 90)), 1),
        'zemin_doygunluk': round(float(ringS.mean()), 1), 'zemin_karisiklik_std': round(float(ring.std()), 1),
        'zemin_parlak_pay': round(float((ring > 140).mean() * 100), 1), 'zemin_koyu_pay': round(float((ring < 50).mean() * 100), 1),
        'levha_parlaklik': round(Lp, 1), 'kontrast_orani': round(float((hi + 0.05) / (lo + 0.05)), 2),
        'parlaklik_farki': round(Lr - Lp, 1),
    }
    if frame:
        out['cerceve_alt_y'] = fy1; out['bar_ust_y'] = y0; out['bosluk_px'] = y0 - fy1
        out['cerceve_yukseklik_pay'] = round((fy1 - fy0) / H * 100, 1)
    if props:
        yakin = {}
        for k, b in props.items():
            if not isinstance(b, dict): continue
            bx0, by0, bx1, by1 = b['x'], b['y'], b['x'] + b['w'], b['y'] + b['h']
            dx = max(x0 - bx1, bx0 - x1, 0); dy = max(y0 - by1, by0 - y1, 0)
            d = (dx * dx + dy * dy) ** 0.5
            if d < 60: yakin[k] = round(d, 1)
        out['bara_yakin_nesneler_px'] = yakin
    return out

def json_olc(path):
    J = json.load(open(path, encoding='utf8')); res = {}
    for k, v in J.items():
        b = v['bar']; c = (v.get('kutu') or {}).get('cerceve')
        fr = (c['x'], c['y'], c['x'] + c['w'], c['y'] + c['h']) if c else None
        plates = [v['ui'][n] for n in ('bar-plate-a', 'bar-plate-b') if n in v['ui']]
        res[k] = olc(os.path.join(ROOT, v['kare']), (b['x'], b['y'], b['x1'], b['y1']), fr, plates, v.get('props'))
    return res

if __name__ == '__main__':
    args = sys.argv[1:]; out = {}
    while args:
        a = args.pop(0)
        if a == '--ref':
            img = args.pop(0); kv = {}
            while args and '=' in args[0]: k, v = args.pop(0).split('='); kv[k] = [float(x) for x in v.split(',')]
            ad = args.pop(0)
            out[ad] = olc(img, kv['bar'], kv.get('frame'))
        else:
            out[os.path.splitext(os.path.basename(a))[0]] = json_olc(a)
    print(json.dumps(out, indent=1, ensure_ascii=False))
