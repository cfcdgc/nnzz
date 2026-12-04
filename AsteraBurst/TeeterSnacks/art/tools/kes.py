"""Cut the generated sheets into sprites (connected parts, never straight slicing) and fit the girl's parts onto the
full reference figure (c1_tam) with masked template matching, so the rig rebuilds the figure. Writes art/out/*.png and
art/out/rig.json (positions in the c1 frame, 1024x1536)."""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.signal import fftconvolve
HERE = os.path.dirname(os.path.abspath(__file__)); ART = os.path.dirname(HERE)
RAW = os.path.join(ART, 'gen', 'raw'); OUT = os.path.join(ART, 'out'); os.makedirs(OUT, exist_ok=True)

def load(n): return Image.open(os.path.join(RAW, n + '.png')).convert('RGBA')

def comps(im, dil=6, minpx=1500):
    a = np.array(im)[..., 3] > 20
    lab, n = nd.label(nd.binary_dilation(a, iterations=dil))
    out = []
    for i, s in enumerate(nd.find_objects(lab)):
        m = (lab[s] == i + 1) & a[s]
        if m.sum() < minpx: continue
        out.append((s, i + 1))
    out.sort(key=lambda c: (c[0][0].start // 150, c[0][1].start))
    return out, lab

def cut(im, sl, labid, lab, pad=4):
    arr = np.array(im).copy(); m = lab == labid
    arr[..., 3] = np.where(m, arr[..., 3], 0)
    y0, y1, x0, x1 = sl[0].start, sl[0].stop, sl[1].start, sl[1].stop
    y0 = max(0, y0 - pad); x0 = max(0, x0 - pad); y1 = min(arr.shape[0], y1 + pad); x1 = min(arr.shape[1], x1 + pad)
    sub = Image.fromarray(arr[y0:y1, x0:x1]); bb = sub.getbbox()
    return sub.crop(bb), (x0 + bb[0], y0 + bb[1])

def save(img, name): img.save(os.path.join(OUT, name + '.png')); return img

def sheet(src, names, dil=6, row=False):
    im = load(src); cs, lab = comps(im, dil)
    if row: cs.sort(key=lambda c: c[0][1].start)
    if len(cs) != len(names): print('!!', src, len(cs), 'parts, expected', len(names)); 
    res = {}
    for (sl, i), n in zip(cs, names):
        if n: res[n] = cut(im, sl, i, lab)[0]; save(res[n], n)
    return res

def heads():
    im = load('c3_baslar'); a = np.array(im)[..., 3].astype(float)
    col = a.sum(0); W = a.shape[1]; cuts = [0]
    for k in range(1, 5):
        c = int(W * k / 5); lo, hi = c - 70, c + 70
        cuts.append(lo + int(np.argmin(col[lo:hi])))
    cuts.append(W); names = ['head_calm', 'head_blink', 'head_wince', 'head_joy', 'head_wow']; res = {}
    for k, n in enumerate(names):
        arr = np.array(im).copy(); arr[:, :cuts[k], 3] = 0; arr[:, cuts[k + 1]:, 3] = 0
        # keep only the largest blob (stray strands of the neighbour stay out)
        al = arr[..., 3] > 20; lab, nn = nd.label(nd.binary_dilation(al, iterations=1))
        if nn > 1:
            sz = nd.sum(al, lab, range(1, nn + 1)); keep = np.argmax(sz) + 1; arr[..., 3] = np.where(lab == keep, arr[..., 3], 0)
        sub = Image.fromarray(arr); res[n] = save(sub.crop(sub.getbbox()), n)
    return res

def match(part, ref, scales, region=None):
    """masked SSD of part over ref (both RGBA, quarter size), best (scale, x, y) in ref pixels."""
    q = 4; R = np.array(ref.resize((ref.width // q, ref.height // q), Image.LANCZOS)).astype(float) / 255
    Rc = R[..., :3] * R[..., 3:4]; best = None
    for s in scales:
        p = part.resize((max(1, int(part.width * s / q)), max(1, int(part.height * s / q))), Image.LANCZOS)
        P = np.array(p).astype(float) / 255; m = (P[..., 3] > 0.6).astype(float); Pc = P[..., :3] * P[..., 3:4]
        if m.sum() < 30: continue
        ssd = 0
        for ch in range(3):
            I = Rc[..., ch]; T = Pc[..., ch] * m
            corrIT = fftconvolve(I, T[::-1, ::-1], mode='valid'); corrI2 = fftconvolve(I * I, m[::-1, ::-1], mode='valid')
            ssd = ssd + (corrI2 - 2 * corrIT + (T * T).sum())
        # transparency mismatch: part opaque where the reference is empty
        ssd = ssd + 3 * fftconvolve(1 - R[..., 3], m[::-1, ::-1], mode='valid')
        ssd = ssd / m.sum()
        if region:
            x0, y0, x1, y1 = [v // q for v in region]; mask = np.full(ssd.shape, np.inf); mask[max(0, y0):y1, max(0, x0):x1] = 0; ssd = ssd + mask
        iy, ix = np.unravel_index(np.argmin(ssd), ssd.shape)
        if best is None or ssd[iy, ix] < best[0]: best = (ssd[iy, ix], s, ix * q, iy * q)
    return best

if __name__ == '__main__':
    parts = sheet('c2_parcalar', ['torso', 'armL', 'armR', 'legL', 'legR'], row=True)
    hs = heads()
    ref = load('c1_tam'); save(ref, 'girl_full')
    t = np.array(parts['torso']); t[:30, :, 3] = 0; parts['torso'] = save(Image.fromarray(t), 'torso')
    rig = {}
    bt = match(parts['torso'], ref, list(np.arange(0.9, 1.08, 0.02)))
    S = float(bt[1]); rig['torso'] = {'scale': round(S, 3), 'x': int(bt[2]), 'y': int(bt[3]), 'err': round(float(bt[0]), 4)}
    reg = {'armL': (0, 300, 470, 1100), 'armR': (520, 300, 1024, 1100), 'legL': (0, 750, 560, 1536), 'legR': (440, 750, 1024, 1536)}
    for n, r in reg.items():
        b = match(parts[n], ref, [S * k for k in (0.96, 0.98, 1.0, 1.02, 1.04)], r)
        rig[n] = {'scale': round(float(b[1]), 3), 'x': int(b[2]), 'y': int(b[3]), 'err': round(float(b[0]), 4)}
    b = match(hs['head_calm'], ref, list(np.arange(0.84, 1.16, 0.02)), (0, 0, 1024, 700))
    rig['head'] = {'scale': round(float(b[1]), 3), 'x': int(b[2]), 'y': int(b[3]), 'err': round(float(b[0]), 4)}
    for n, v in rig.items(): print(n, v)
    json.dump(rig, open(os.path.join(OUT, 'rig-fit.json'), 'w'), indent=1)
