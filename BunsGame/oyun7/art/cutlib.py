# Shared helpers for art/build.py: flat-colour keying with edge unmixing, connected-part cutting, atlas packing.
import os, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi


def key(im, tol=20, holes=True, hole_min=40, band=2, hole_chroma=4):
    """Flat-background sheet -> RGBA. Background = border-connected pixels close to the border colour
    (plus enclosed pockets of the same colour when holes=True). Edge pixels are unmixed against the
    nearest interior colour so no background-coloured fringe survives."""
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    h, w, _ = a.shape
    edge = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
    bg = np.median(edge, 0)
    near = np.abs(a - bg).max(-1) <= tol
    lab, n = ndi.label(near)
    border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    isbg = np.isin(lab, border[border > 0])
    removed = []
    if holes:
        # An enclosed pocket is background only when it is the same flat colour as the sheet background.
        # Grey highlights painted on black parts are close to the grey background but tinted or uneven: they stay.
        sizes = ndi.sum(near, lab, np.arange(1, n + 1))
        for i, sl in enumerate(ndi.find_objects(lab)):
            if (i + 1) in border or sizes[i] < hole_min:
                continue
            m = lab[sl] == i + 1
            c = a[sl][m]; dv = c.mean(0) - bg
            if np.abs(dv).max() > 12 or (dv.max() - dv.min()) > hole_chroma or c.std(0).max() > 8.5:
                continue
            isbg[sl] |= m
            removed.append((int(sl[1].start), int(sl[0].start), int(sizes[i])))
    dist = ndi.distance_transform_edt(~isbg)
    interior = dist > band + 0.5
    bandm = (~isbg) & (~interior)
    alpha = np.where(isbg, 0.0, 1.0).astype(np.float32)
    out = a.copy()
    if interior.any():
        d2, (iy, ix) = ndi.distance_transform_edt(~interior, return_indices=True)
        fg = a[iy, ix]
        v = fg - bg
        den = (v * v).sum(-1)
        al = ((a - bg) * v).sum(-1) / np.maximum(den, 1e-3)
        al = np.clip(al, 0, 1)
        ok = bandm & (den > 900) & (d2 <= 7)
        alpha[ok] = al[ok]
        out[ok] = fg[ok]
        # thin features with no interior nearby: assume a black ink edge when darker than the background
        thin = bandm & ~ok
        lum, bl = a.mean(-1), bg.mean()
        dark = thin & (lum < bl)
        alpha[dark] = np.clip(1 - lum[dark] / bl, 0, 1) ** 0.8
        out[dark] = np.minimum(a[dark], 40)
    alpha[alpha < 0.08] = 0
    rgba = np.dstack([np.clip(out, 0, 255), alpha * 255]).astype(np.uint8)
    return Image.fromarray(rgba, 'RGBA'), bg, removed


def parts(rgba, join=5, min_area=150):
    """Connected parts of an RGBA sheet (alpha joined across small gaps). Returns list of dicts sorted by area."""
    al = np.asarray(rgba)[..., 3] > 40
    lab, n = ndi.label(ndi.binary_dilation(al, iterations=join) if join else al)
    res = []
    for i, sl in enumerate(ndi.find_objects(lab)):
        m = (lab[sl] == i + 1) & al[sl]
        area = int(m.sum())
        if area < min_area:
            continue
        ys, xs = np.nonzero(m)
        x0, y0 = sl[1].start + xs.min(), sl[0].start + ys.min()
        x1, y1 = sl[1].start + xs.max() + 1, sl[0].start + ys.max() + 1
        res.append(dict(id=i + 1, box=(int(x0), int(y0), int(x1), int(y1)), area=area,
                        cx=float(sl[1].start + xs.mean()), cy=float(sl[0].start + ys.mean())))
    res.sort(key=lambda p: -p['area'])
    return res, lab


def crop_parts(rgba, lab, plist, pad=2):
    """One RGBA crop holding only the listed parts (neighbours that reach into the box are masked out)."""
    x0 = min(p['box'][0] for p in plist); y0 = min(p['box'][1] for p in plist)
    x1 = max(p['box'][2] for p in plist); y1 = max(p['box'][3] for p in plist)
    W, H = rgba.size
    x0, y0, x1, y1 = max(0, x0 - pad), max(0, y0 - pad), min(W, x1 + pad), min(H, y1 + pad)
    a = np.asarray(rgba)[y0:y1, x0:x1].copy()
    keep = np.isin(lab[y0:y1, x0:x1], [p['id'] for p in plist])
    a[~keep, 3] = 0
    return Image.fromarray(a, 'RGBA'), (x0, y0, x1, y1)


def grid_cut(rgba, cols, rows, names, join=5, min_area=150):
    """Cut a cols x rows sheet by connected parts: each part goes to the cell holding its centroid."""
    W, H = rgba.size
    plist, lab = parts(rgba, join, min_area)
    cells = {}
    for p in plist:
        c, r = min(cols - 1, int(p['cx'] / (W / cols))), min(rows - 1, int(p['cy'] / (H / rows)))
        cells.setdefault(r * cols + c, []).append(p)
    out = {}
    for k, nm in enumerate(names):
        if nm and k in cells:
            out[nm] = crop_parts(rgba, lab, cells[k])
    return out


def trim(im, pad=0):
    b = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    if not b:
        return im, (0, 0, im.width, im.height)
    b = (max(0, b[0] - pad), max(0, b[1] - pad), min(im.width, b[2] + pad), min(im.height, b[3] + pad))
    return im.crop(b), b


def fit(im, long_side):
    s = long_side / max(im.size)
    return im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS), s


def pack(sprites, out_base, max_w=2048, pad=2, quality=90):
    """Shelf-pack {name: RGBA} into out_base.webp + out_base.json ({name: [x, y, w, h]}, the short atlas form)."""
    items = sorted(sprites.items(), key=lambda kv: -kv[1].height)
    x = y = pad; rowh = 0; pos = {}; W = 0
    for nm, im in items:
        if x + im.width + pad > max_w:
            x = pad; y += rowh + pad; rowh = 0
        pos[nm] = (x, y); x += im.width + pad; rowh = max(rowh, im.height); W = max(W, x)
    H = y + rowh + pad
    sheet = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    meta = {}
    for nm, im in items:
        sheet.paste(im, pos[nm]); meta[nm] = [pos[nm][0], pos[nm][1], im.width, im.height]
    sheet.save(out_base + '.webp', quality=quality, method=6, exact=False)
    json.dump(meta, open(out_base + '.json', 'w'), separators=(',', ':'))
    return sheet.size, os.path.getsize(out_base + '.webp')


def contact(sprites, path, cell=None, cols=6, bg=(224, 32, 192), label=True, scale=1.0):
    """Review sheet: every sprite at (scaled) native size on a contrast colour."""
    from PIL import ImageDraw
    ims = [(n, (im if scale == 1 else im.resize((max(1, int(im.width * scale)), max(1, int(im.height * scale))), Image.LANCZOS))) for n, im in sprites]
    cw = cell or max(i.width for _, i in ims) + 12
    ch = max(i.height for _, i in ims) + 22
    rows = (len(ims) + cols - 1) // cols
    s = Image.new('RGB', (cols * cw, rows * ch), bg)
    d = ImageDraw.Draw(s)
    for k, (n, im) in enumerate(ims):
        x, y = (k % cols) * cw, (k // cols) * ch
        if (k % cols + k // cols) % 2:
            d.rectangle([x, y, x + cw, y + ch], fill=(20, 11, 42))
        s.paste(im, (x + (cw - im.width) // 2, y + 16 + (ch - 22 - im.height) // 2), im)
        if label:
            d.text((x + 3, y + 2), n, fill=(255, 255, 0))
    s.save(path, quality=88)
    return s.size
