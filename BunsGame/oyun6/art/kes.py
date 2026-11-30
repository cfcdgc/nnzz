"""Cutting helpers for the BG6 art build: chroma-key matting, connected-part cutting, packing.
Sheets are generated on a flat key colour (magenta or green); nothing is cut along straight grid lines:
every sprite is the set of connected parts whose centre falls in its cell (or that a seed point selects)."""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi


def matte(im, tol=70, band=3, key=None, min_hole=3):
    """RGB sheet on a flat key colour -> RGBA with unmixed edge pixels.
    key: None = median of the image border. Every key-coloured region (also enclosed holes) becomes transparent."""
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    if key is None:
        b = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
        key = np.median(b, axis=0)
    key = np.asarray(key, np.float32)
    d = np.sqrt(((a - key) ** 2).sum(-1))
    bg = d < tol
    lab, n = ndi.label(bg)
    if n:
        area = ndi.sum(bg, lab, np.arange(1, n + 1))
        small = np.isin(lab, np.nonzero(area < min_hole)[0] + 1)     # specks of key-like colour inside art stay opaque
        bg &= ~small
    near = ndi.binary_dilation(bg, iterations=band) & ~bg      # edge band: mixed pixels
    inner = ~bg & ~near
    # foreground colour estimate for band pixels = nearest interior pixel
    idx = ndi.distance_transform_edt(~inner, return_distances=False, return_indices=True)
    F = a[idx[0], idx[1]]
    fk = F - key
    den = (fk ** 2).sum(-1)
    al = np.where(den > 1, ((a - key) * fk).sum(-1) / np.maximum(den, 1), 1.0)
    al = np.clip(al, 0, 1)
    alpha = np.ones(d.shape, np.float32)
    alpha[near] = al[near]
    alpha[bg] = 0
    rgb = a.copy()
    mix = near & (alpha < 0.92)
    rgb[mix] = F[mix]
    # despill: band pixels that kept their colour lose the key cast
    out = np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype(np.uint8)
    return Image.fromarray(out, 'RGBA'), key


def parts(rgba, join=5, min_area=60):
    """Label connected opaque regions (regions closer than `join` px count as one). Returns (labels, [info])."""
    al = np.asarray(rgba)[..., 3] > 40
    grown = ndi.binary_dilation(al, iterations=join) if join else al
    lab, n = ndi.label(grown)
    lab = lab * al
    out = []
    for i, sl in enumerate(ndi.find_objects(ndi.label(grown)[0]), 1):
        m = lab[sl] == i
        area = int(m.sum())
        if area < min_area:
            lab[lab == i] = 0
            continue
        ys, xs = np.nonzero(m)
        y0, x0 = sl[0].start + ys.min(), sl[1].start + xs.min()
        y1, x1 = sl[0].start + ys.max() + 1, sl[1].start + xs.max() + 1
        out.append({'id': i, 'box': [int(x0), int(y0), int(x1), int(y1)], 'area': area,
                    'c': [float(sl[1].start + xs.mean()), float(sl[0].start + ys.mean())]})
    return lab, out


def take(rgba, lab, ids, pad=2):
    """Sprite made of the labelled parts `ids` only (neighbours inside the box are masked out). Returns (image, box)."""
    m = np.isin(lab, list(ids))
    ys, xs = np.nonzero(m)
    x0, y0, x1, y1 = max(xs.min() - pad, 0), max(ys.min() - pad, 0), min(xs.max() + 1 + pad, m.shape[1]), min(ys.max() + 1 + pad, m.shape[0])
    a = np.asarray(rgba)[y0:y1, x0:x1].copy()
    keep = ndi.binary_dilation(m[y0:y1, x0:x1], iterations=2)      # keep the soft edge of the kept parts
    a[..., 3] = np.where(keep, a[..., 3], 0)
    return Image.fromarray(a, 'RGBA'), [int(x0), int(y0), int(x1), int(y1)]


def grid_cut(rgba, cols, rows, names, join=5, min_area=60):
    """Cut a grid sheet by connected parts: a part belongs to the cell that holds its centre."""
    W, H = rgba.size
    lab, info = parts(rgba, join, min_area)
    cells = {}
    for p in info:
        c, r = min(int(p['c'][0] / (W / cols)), cols - 1), min(int(p['c'][1] / (H / rows)), rows - 1)
        cells.setdefault(r * cols + c, []).append(p)
    out = {}
    for k, nm in enumerate(names):
        if not nm or k not in cells:
            continue
        img, box = take(rgba, lab, [p['id'] for p in cells[k]])
        out[nm] = (img, box, cells[k])
    return out


def point_cut(rgba, seeds, join=4, min_area=60):
    """Cut a free-layout sheet: seeds = {name: (x, y) or [(x, y), ...]}; each point picks the part whose box holds it
    (smallest such box), several points join their parts into one sprite."""
    lab, info = parts(rgba, join, min_area)
    out = {}
    for nm, pts in seeds.items():
        if isinstance(pts[0], (int, float)):
            pts = [pts]
        ids = []
        for (x, y) in pts:
            hit = [p for p in info if p['box'][0] <= x < p['box'][2] and p['box'][1] <= y < p['box'][3]]
            if not hit:
                hit = sorted(info, key=lambda p: (p['c'][0] - x) ** 2 + (p['c'][1] - y) ** 2)[:1]
            ids.append(min(hit, key=lambda p: p['area'])['id'])
        img, box = take(rgba, lab, set(ids))
        out[nm] = (img, box)
    return out, info


def fit_square(img, size=256, fill=0.9, bottom=False):
    """Centre a sprite on a square canvas with its long side = fill * size."""
    bb = img.getbbox()
    img = img.crop(bb)
    k = fill * size / max(img.size)
    im2 = img.resize((max(1, round(img.width * k)), max(1, round(img.height * k))), Image.LANCZOS)
    cv = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    cv.alpha_composite(im2, ((size - im2.width) // 2, (size - im2.height) // 2))
    return cv, k, bb


def pack(sprites, width=2048, pad=2):
    """Shelf-pack {name: image} into one atlas. Returns (atlas image, {name: [x, y, w, h]})."""
    order = sorted(sprites.items(), key=lambda kv: -kv[1].height)
    x = y = rowh = 0
    pos = {}
    for nm, im in order:
        if x + im.width + pad > width:
            x, y, rowh = 0, y + rowh + pad, 0
        pos[nm] = [x, y, im.width, im.height]
        x += im.width + pad
        rowh = max(rowh, im.height)
    at = Image.new('RGBA', (width, y + rowh), (0, 0, 0, 0))
    for nm, im in sprites.items():
        at.alpha_composite(im, tuple(pos[nm][:2]))
    return at, pos


def save_webp(im, path, q=90):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path, 'WEBP', quality=q, method=6, exact=False)


def on_checker(img, bg=(70, 160, 90), scale=1.0, pad=6):
    """Sprite on a contrast colour for inspection."""
    if scale != 1.0:
        img = img.resize((max(1, round(img.width * scale)), max(1, round(img.height * scale))), Image.LANCZOS)
    cv = Image.new('RGBA', (img.width + 2 * pad, img.height + 2 * pad), bg + (255,))
    cv.alpha_composite(img, (pad, pad))
    return cv.convert('RGB')


def sheet(items, cols, cell, out, bg=(70, 160, 90), label=True, q=85):
    """Contact sheet of {name: RGBA} at a common cell size (each sprite scaled to fit)."""
    from PIL import ImageDraw
    names = list(items)
    rows = (len(names) + cols - 1) // cols
    S = Image.new('RGB', (cols * cell, rows * cell), bg)
    d = ImageDraw.Draw(S)
    for i, nm in enumerate(names):
        im = items[nm]
        k = min((cell - 12) / im.width, (cell - 24) / im.height, 1.0 if max(im.size) <= cell else 9)
        im2 = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
        x, y = (i % cols) * cell + (cell - im2.width) // 2, (i // cols) * cell + 14 + (cell - 14 - im2.height) // 2
        S.paste(im2, (x, y), im2)
        if label:
            d.text(((i % cols) * cell + 3, (i // cols) * cell + 1), nm[:22], fill=(255, 255, 0))
    S.save(out, quality=q)
    return S.size
