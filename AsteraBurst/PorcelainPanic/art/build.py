"""Porcelain Panic art build: raw/ sheets -> game/assets/art/ (webp parts, jpg strips) + qa/ check sheets.
python build.py            (all)      python build.py cut|walls|floor|bull|check
Cutting is by connected components (grouped by dilation so steam, sparkles and stars stay with their owner), never by columns.
"""
import sys, os, json
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'raw')
OUT = os.path.normpath(os.path.join(HERE, '..', 'game', 'assets', 'art'))
QA = os.path.join(HERE, 'qa')
INFO = {}  # name -> dict(w,h,src,...) written to qa/parts.json

def save_webp(im, rel, q=88):
    p = os.path.join(OUT, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    im.save(p, 'WEBP', quality=q, method=6, alpha_quality=90)
    return p

def components(rgba, dil, minarea):
    a = np.array(rgba)[..., 3] > 24
    grow = ndi.binary_dilation(a, iterations=dil) if dil else a
    lab, n = ndi.label(grow)
    groups = []
    for i in range(1, n + 1):
        m = (lab == i) & a
        area = int(m.sum())
        if area < minarea: continue
        ys, xs = np.where(m)
        groups.append(dict(mask=lab == i, area=area, x0=xs.min(), y0=ys.min(), x1=xs.max() + 1, y1=ys.max() + 1))
    # reading order: rows by vertical overlap, then x
    groups.sort(key=lambda g: g['y0'])
    rows = []
    for g in groups:
        cy = (g['y0'] + g['y1']) / 2
        for r in rows:
            if r['y0'] <= cy <= r['y1']:
                r['g'].append(g); r['y0'] = min(r['y0'], g['y0']); r['y1'] = max(r['y1'], g['y1']); break
        else:
            rows.append(dict(y0=g['y0'], y1=g['y1'], g=[g]))
    out = []
    for r in rows: out += sorted(r['g'], key=lambda g: g['x0'])
    return out

def cut_sheet(src, names, dil=10, minarea=400, maxside=None, scale=None, sub='', q=88, post=None):
    im = Image.open(os.path.join(RAW, src)).convert('RGBA')
    arr = np.array(im)
    gs = components(im, dil, minarea)
    if len(gs) != len(names):
        print('!!', src, 'found', len(gs), 'groups, expected', len(names), [(g['x0'], g['y0'], g['area']) for g in gs]); sys.exit(1)
    res = {}
    for g, nm in zip(gs, names):
        if nm is None: continue
        pad = 3
        x0, y0 = max(0, g['x0'] - pad), max(0, g['y0'] - pad)
        x1, y1 = min(im.width, g['x1'] + pad), min(im.height, g['y1'] + pad)
        a = arr.copy(); a[..., 3] = np.where(g['mask'], a[..., 3], 0)
        part = Image.fromarray(a).crop((x0, y0, x1, y1))
        s = scale or 1.0
        if maxside and max(part.size) * s > maxside: s = maxside / max(part.size)
        if s != 1.0: part = part.resize((max(1, round(part.width * s)), max(1, round(part.height * s))), Image.LANCZOS)
        if post: part = post(nm, part)
        rel = (sub + '/' if sub else '') + nm + '.webp'
        save_webp(part, rel, q)
        edge = g['x0'] == 0 or g['y0'] == 0 or g['x1'] >= im.width or g['y1'] >= im.height
        INFO[nm] = dict(file=rel, w=part.width, h=part.height, src=src, srcbox=[int(x0), int(y0), int(x1), int(y1)], scale=round(s, 4), touches_edge=bool(edge))
        res[nm] = part
    print(src, '->', len(res), 'parts')
    return res

def bull_post(nm, p):
    if nm == 'bull-tail': return p.transpose(Image.FLIP_LEFT_RIGHT)          # root to the right end (bull faces right)
    if 'far' in nm:                                                         # far legs one shade darker for depth
        a = np.array(p).astype(np.float32); a[..., :3] *= 0.8; return Image.fromarray(a.clip(0, 255).astype(np.uint8))
    return p

def cut_all():
    cut_sheet('bull-parts.png', ['bull-body', 'bull-head-steam', 'bull-leg-near-front', 'bull-leg-far-front', 'bull-leg-near-hind', 'bull-leg-far-hind', 'bull-tail'], dil=14, sub='bull',
              post=bull_post)
    cut_sheet('bull-heads.png', ['bull-head-determined', 'bull-head-dazed', 'bull-head-joy', 'bull-head-furious'], dil=14, scale=493/458, sub='bull')
    cut_sheet('bull-poses.png', ['bull-pose-slip', 'bull-pose-dazed', 'bull-pose-victory'], dil=22, sub='bull')
    cut_sheet('teyze.png', ['aunt-block', 'aunt-flung', 'aunt-stop', 'aunt-idle'], dil=22, sub='aunt')
    cut_sheet('shelves.png', ['shelf-teacups', 'rack-plates', 'pedestal-vases', 'cabinet-imperial'], dil=8, sub='world')
    cut_sheet('items-a.png', ['item-teacup', 'item-teapot', 'item-sugarbowl', 'item-creamer', 'item-plate', 'item-platestack', 'item-platter', 'item-tureen'], dil=10, scale=0.72, sub='items')
    cut_sheet('items-b.png', ['item-vase-baluster', 'item-gingerjar', 'item-bottlevase', 'item-gourdvase', 'item-imperial-vase', 'item-templejar', 'item-incense', 'item-lion'], dil=10, scale=0.7, sub='items')
    cut_sheet('props.png', ['golden-vase', 'cracked-plate', 'banana-peel', 'red-cape', 'coin-blank', 'chandelier'], dil=16, maxside=420, sub='props')
    cut_sheet('arches-a.png', ['arch-teacups', 'arch-plates'], dil=10, maxside=900, sub='world')
    cut_sheet('arches-b.png', ['arch-vases', 'arch-imperial'], dil=10, maxside=900, sub='world')
    cut_sheet('ming.png', ['ming-vase'], dil=6, maxside=900, sub='props')
    def blur(nm, p):
        # foreground pieces pass close to the camera: soft blur, alpha included
        return p.filter(ImageFilter.GaussianBlur(5))
    cut_sheet('fg.png', ['fg-palm', 'fg-case', 'fg-flowers'], dil=12, maxside=520, sub='world', post=blur, q=80)
    cut_sheet('particles.png', [f'shard-{i}' for i in range(1, 9)] + [f'splinter-{i}' for i in range(1, 5)] + [f'goldshard-{i}' for i in range(1, 5)]
              + [f'dust-{i}' for i in range(1, 5)] + [f'spark-{i}' for i in range(1, 5)], dil=6, minarea=1000, maxside=160, sub='fx')
    cut_sheet('ui-icons.png', ['face-calm', 'face-angry', 'face-raging', 'icon-teacup', 'icon-plate', 'icon-vase', 'icon-crown', 'icon-bull'], dil=4, maxside=300, sub='ui')

if __name__ == '__main__':
    what = sys.argv[1] if len(sys.argv) > 1 else 'cut'
    if what in ('cut', 'all'):
        cut_all()
        os.makedirs(QA, exist_ok=True)
        json.dump(INFO, open(os.path.join(QA, 'parts.json'), 'w'), indent=1)

# ---------- strips (opaque) ----------
def save_jpg(im, rel, q=82):
    p = os.path.join(OUT, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    im.convert('RGB').save(p, 'JPEG', quality=q, optimize=True, progressive=True); return p

def wall_strip(name):
    im = Image.open(os.path.join(RAW, 'wall-' + name + '.jpg')).convert('RGB')
    a = np.asarray(im).astype(np.float32)
    W = a.shape[1]; best = None
    for p in range(300, 1000):
        d = np.abs(a[:, :W - p] - a[:, p:]).mean()
        if best is None or d < best[0]: best = (d, p)
    d0, p = best
    k = max(1, (W - 64) // p); span = k * p
    s = 56 + ((W - 56 - span) // 2)       # keep >=48 px before start for the seam blend
    out = a[:, s:s + span].copy()
    F = 48                                 # crossfade the last F columns into the columns just before the start
    w = np.linspace(0, 1, F)[None, :, None]
    out[:, span - F:] = out[:, span - F:] * (1 - w) + a[:, s - F:s] * w
    strip = Image.fromarray(out.clip(0, 255).astype(np.uint8))
    if strip.width > 2048: strip = strip.resize((2048, round(strip.height * 2048 / strip.width)), Image.LANCZOS)
    rel = 'world/wall-' + name + '.jpg'; save_jpg(strip, rel)
    INFO['wall-' + name] = dict(file=rel, w=strip.width, h=strip.height, src='wall-' + name + '.jpg', period=int(p), repeats=int(k), err=round(float(d0), 2))
    print('wall', name, 'period', p, 'x', k, '->', strip.size, 'err', round(float(d0), 2))

def floor_strip():
    im = Image.open(os.path.join(RAW, 'floor.jpg')).convert('RGB')
    N = 6; T = im.width / N
    heights = [24, 28, 33, 38, 44, 51, 59, 68]   # far -> near rows (foreshortened), total 345; 24 tiles across 2048
    rows = []
    for i, h in enumerate(heights):
        j = i % N
        r = im.crop((0, round(j * T), im.width, round((j + 1) * T))).resize((512, h), Image.LANCZOS)
        rr = Image.new('RGB', (2048, h))
        for k in range(4): rr.paste(r, (k * 512, 0))
        rows.append(np.asarray(rr))
    a = np.concatenate(rows, 0).astype(np.float32)
    H = a.shape[0]
    for y in range(H):                     # oblique shear with wrap keeps the strip seamless
        a[y] = np.roll(a[y], int(round(-0.30 * y)), axis=0)
    t = np.linspace(0, 1, H)[:, None, None]
    a = a * (0.62 + 0.38 * t)              # far rows darker
    glow = np.exp(-((np.linspace(0, 1, H) - 0.30) ** 2) / 0.03)[:, None, None] * 18
    a = a + glow * np.array([1.0, 0.85, 0.6])[None, None, :]   # warm sheen band (chandelier reflection)
    strip = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    rel = 'world/floor.jpg'; save_jpg(strip, rel, 84)
    INFO['floor'] = dict(file=rel, w=strip.width, h=strip.height, src='floor.jpg', tile_px=2048 // 24)
    print('floor', strip.size)

def throne():
    im = Image.open(os.path.join(RAW, 'throne.jpg')).convert('RGBA')
    a = np.array(im); F = 160
    a[:, :F, 3] = (np.linspace(0, 255, F)[None, :]).astype(np.uint8)
    out = Image.fromarray(a)
    rel = 'world/throne-room.webp'; save_webp(out, rel, 84)
    INFO['throne-room'] = dict(file=rel, w=out.width, h=out.height, src='throne.jpg')

def store():
    d = os.path.join(HERE, 'store'); os.makedirs(d, exist_ok=True)
    for n in ['store-bg-169.jpg', 'store-bg-34.jpg']:
        Image.open(os.path.join(RAW, n)).convert('RGB').save(os.path.join(d, n), quality=92)
    for n in ['store-fg-169.png', 'store-fg-34.png']:
        Image.open(os.path.join(RAW, n)).save(os.path.join(d, n), optimize=True)
    print('store layers ->', d)

if __name__ == '__main__' and (len(sys.argv) > 1 and sys.argv[1] in ('strips', 'all')):
    if os.path.exists(os.path.join(QA, 'parts.json')): INFO.update(json.load(open(os.path.join(QA, 'parts.json'))))
    for n in ['teacups', 'plates', 'vases', 'imperial']: wall_strip(n)
    floor_strip(); throne(); store()
    json.dump(INFO, open(os.path.join(QA, 'parts.json'), 'w'), indent=1)
