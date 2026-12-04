"""Split a transparent sprite sheet into its parts by connected components (never by straight lines).
python art/tools/kes.py <sheet.png> [--esik 24] [--birlestir 6] [--enaz 400] [--onizleme out.jpg]
Prints one line per part: index, bbox (x y w h), area, in reading order (rows, then left to right).
Used as a module by build.py: parcalar(path, ...) -> list of dicts {i, box, area, img (RGBA crop)}."""
import sys, json
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

def parcalar(path, esik=24, birlestir=6, enaz=400, satir=None):
    im = Image.open(path).convert('RGBA')
    a = np.asarray(im)
    m = a[:, :, 3] > esik
    big = ndimage.binary_dilation(m, iterations=birlestir) if birlestir else m
    lab, n = ndimage.label(big)
    out = []
    for i, sl in enumerate(ndimage.find_objects(lab), 1):
        if sl is None:
            continue
        ys, xs = sl
        own = (lab[sl] == i) & m[sl]
        area = int(own.sum())
        if area < enaz:
            continue
        sub = a[sl].copy()
        sub[:, :, 3] = np.where(lab[sl] == i, sub[:, :, 3], 0)
        # tighten to the real pixels
        yy, xx = np.nonzero(sub[:, :, 3] > esik)
        y0, y1, x0, x1 = yy.min(), yy.max() + 1, xx.min(), xx.max() + 1
        crop = Image.fromarray(sub[y0:y1, x0:x1])
        out.append({'box': [int(xs.start + x0), int(ys.start + y0), int(x1 - x0), int(y1 - y0)], 'area': area, 'img': crop})
    # reading order: cluster rows by vertical centre
    h = a.shape[0]
    tol = satir or h * 0.08
    out.sort(key=lambda p: p['box'][1] + p['box'][3] / 2)
    rows, cur = [], []
    for p in out:
        cy = p['box'][1] + p['box'][3] / 2
        if cur and abs(cy - (cur[-1]['box'][1] + cur[-1]['box'][3] / 2)) > tol and abs(cy - np.mean([q['box'][1] + q['box'][3] / 2 for q in cur])) > tol:
            rows.append(cur); cur = []
        cur.append(p)
    if cur:
        rows.append(cur)
    res = []
    for r in rows:
        res += sorted(r, key=lambda p: p['box'][0])
    for i, p in enumerate(res):
        p['i'] = i
    return res

if __name__ == '__main__':
    args = sys.argv[1:]
    path = args[0]
    opt = {k[2:]: args[i + 1] for i, k in enumerate(args) if k.startswith('--')}
    ps = parcalar(path, int(opt.get('esik', 24)), int(opt.get('birlestir', 6)), int(opt.get('enaz', 400)))
    for p in ps:
        print(p['i'], *p['box'], p['area'])
    if 'onizleme' in opt:
        im = Image.open(path).convert('RGBA')
        bg = Image.new('RGBA', im.size, (90, 90, 100, 255)); bg.alpha_composite(im)
        d = ImageDraw.Draw(bg)
        for p in ps:
            x, y, w, hh = p['box']; d.rectangle([x, y, x + w, y + hh], outline=(255, 0, 255, 255), width=3); d.text((x + 4, y + 4), str(p['i']), fill=(255, 255, 0, 255))
        bg.convert('RGB').resize((bg.width // 2, bg.height // 2)).save(opt['onizleme'], quality=80)
