# Second half of the Underdog art build: cut parts (art/cut) -> game/assets (transparent webp + atlases) and art/parcalar.json.
# Stages: symbols, dog, scene, pack (run through build.py; `all` runs every stage).
import os, json, math
import numpy as np
from PIL import Image, ImageFilter, ImageEnhance
from scipy import ndimage as ndi
import layout as L, symdef, dogdef, riglib, cave_grade
from keylib import trim, hue_shift

HERE = os.path.dirname(os.path.abspath(__file__))
CUT = os.path.join(HERE, 'cut')
OUT = os.path.normpath(os.path.join(HERE, '..', 'game', 'assets'))
BOXES = json.load(open(os.path.join(CUT, 'boxes.json'))) if os.path.exists(os.path.join(CUT, 'boxes.json')) else {}
DOC = {'meta': {}, 'symbols': {}, 'dog': {}, 'frame': {}, 'scene': {}, 'fx': {}}
ATLAS = {}                                                      # atlas name -> [(key, image)]
DOG_K = 0.6                                                     # dog parts are exported at 0.6 of the painted size (2.5x the landscape design size)
FRAME_K = 2.0                                                   # the frame is exported at 2x design size


def webp(im, rel, q=90, lossless=False):
    p = os.path.join(OUT, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    im.save(p, 'WEBP', quality=q, method=4, lossless=lossless, exact=False)
    return rel.replace('\\', '/')


def clean_edges(im):
    """Zero the colour of fully transparent pixels and bleed edge colour outward, so scaling never pulls in dark or green fringes."""
    a = np.asarray(im).copy()
    al = a[..., 3]
    solid = al > 8
    if solid.any() and not solid.all():
        idx = ndi.distance_transform_edt(~solid, return_distances=False, return_indices=True)
        a[..., :3] = a[..., :3][idx[0], idx[1]]
    return Image.fromarray(a, 'RGBA')


def src_box(key):
    b = BOXES.get(key)
    return {'sheet': 'art/gen/raw/%s.png' % key.split('/')[0], 'box': b} if b else None


# ------------------------------------------------------------------ symbols
SRC_KEY = {'L1': 's1/L1', 'L2': 's1/L2', 'L3': 's1/L3', 'L4': 's1/L4', 'L5': 's1/L5', 'W': 's1/W', 'B1': 's1/B1', 'B2': 's2/B2', 'B3': 's2/B3', 'B4': 's2/B4', 'S': 's2/S_bowl'}


def build_symbols():
    A = symdef.assemblies()
    whole, parts = {}, {}
    for n in symdef.ORDER:
        if n in A:
            layers = A[n]
        else:
            layers = [dict(part='body', im=symdef.cut(n), x=0, y=0, z=0, piv=(0.5, 1.0))]
        rc = symdef.RECOLOUR.get(n)
        if rc:
            for l in layers:
                if l['part'] == 'body':
                    l['im'] = hue_shift(l['im'], **rc)
        flat, org = symdef.flatten(layers)
        solid, sorg = symdef.flatten([l for l in layers if l['z'] >= 0])      # a glow layer does not count as the symbol's size
        t, tb = trim(solid, thr=40)
        tb = (tb[0] + sorg[0] - org[0], tb[1] + sorg[1] - org[1], tb[2] + sorg[0] - org[0], tb[3] + sorg[1] - org[1])
        whole[n] = (flat, org, tb, layers)
    low_w = max(whole[n][2][2] - whole[n][2][0] for n in ('L1', 'L2', 'L3', 'L4', 'L5'))
    f_low = symdef.LOW_WIDEST * symdef.CELL / low_w
    for n in symdef.ORDER:
        flat, org, tb, layers = whole[n]
        bw, bh = tb[2] - tb[0], tb[3] - tb[1]
        f = f_low if n.startswith('L') else symdef.FILL[n] * symdef.CELL / max(bw, bh)
        # canvas: the trimmed symbol centred in the cell
        ox = symdef.CELL / 2 - (tb[0] + bw / 2) * f                 # cell x of the flat picture's left edge
        oy = symdef.CELL / 2 - (tb[1] + bh / 2) * f
        cell = Image.new('RGBA', (symdef.CELL, symdef.CELL), (0, 0, 0, 0))
        fs = clean_edges(flat).resize((max(1, round(flat.width * f)), max(1, round(flat.height * f))), Image.LANCZOS)
        cell.alpha_composite(fs, (round(ox), round(oy)))
        webp(cell, 'sym/%s.webp' % n, q=92)
        ATLAS.setdefault('symbols', []).append((n, cell))
        rec = {'label': symdef.LABEL[n], 'file': 'sym/%s.webp' % n, 'atlas': 'symbols', 'cell': symdef.CELL,
               'scale_from_sheet': round(f, 4), 'box_in_cell': [round(ox + tb[0] * f, 1), round(oy + tb[1] * f, 1), round(ox + tb[2] * f, 1), round(oy + tb[3] * f, 1)],
               'fill_long_side': round(max(bw, bh) * f / symdef.CELL, 3), 'fill_w': round(bw * f / symdef.CELL, 3), 'fill_h': round(bh * f / symdef.CELL, 3),
               'source': src_box(SRC_KEY.get(n, 's2/%s_body' % n)),
               'parts': []}
        if len(layers) == 1:
            # one-piece symbol: the cell picture itself is the body (squash / hop / shimmer act on it); pivot = foot of the symbol
            bx = rec['box_in_cell']
            rec['parts'].append({'name': 'body', 'file': rec['file'], 'atlas': 'symbols', 'key': n, 'size': [symdef.CELL, symdef.CELL],
                                 'pivot': [symdef.CELL / 2, bx[3]], 'pivot_norm': [0.5, round(bx[3] / symdef.CELL, 4)], 'parent': None, 'z': 0, 'static': False,
                                 'rest': {'x': symdef.CELL / 2, 'y': bx[3]}, 'rest_centre_origin': {'x': 0, 'y': round(bx[3] - symdef.CELL / 2, 1)}, 'note': 'whole symbol'})
        if len(layers) > 1:
            for l in sorted(layers, key=lambda l: l['z']):
                pim = clean_edges(l['im'])
                pw, ph = max(1, round(pim.width * f)), max(1, round(pim.height * f))
                pim = pim.resize((pw, ph), Image.LANCZOS)
                key = '%s_%s' % (n, l['part'])
                # identical pictures (lyre strings) are stored once
                fkey = '%s_string' % n if l['part'].startswith('string') else key
                if fkey not in [k for k, _ in ATLAS.get('symparts', [])]:
                    webp(pim, 'sym/parts/%s.webp' % fkey, q=92)
                    ATLAS.setdefault('symparts', []).append((fkey, pim))
                x = ox + (l['x'] - org[0]) * f; y = oy + (l['y'] - org[1]) * f
                px, py = l['piv']
                rec['parts'].append({'name': l['part'], 'file': 'sym/parts/%s.webp' % fkey, 'atlas': 'symparts', 'key': fkey, 'size': [pw, ph],
                                     'pivot': [round(px * pw, 1), round(py * ph, 1)], 'pivot_norm': [px, py], 'parent': None if l['part'] == 'body' else 'body',
                                     'z': l['z'], 'static': bool(l.get('static')),
                                     'rest': {'x': round(x + px * pw, 1), 'y': round(y + py * ph, 1)},        # pivot position, cell px, origin = cell top-left
                                     'rest_centre_origin': {'x': round(x + px * pw - symdef.CELL / 2, 1), 'y': round(y + py * ph - symdef.CELL / 2, 1)},
                                     'note': l.get('note', '')})
        DOC['symbols'][n] = rec
    # WILD: the five lava pads as glow overlays cut by colour from the finished symbol (they only ever grow, so the painted pads stay under them)
    wcell = Image.open(os.path.join(OUT, 'sym', 'W.webp')).convert('RGBA')
    a = np.asarray(wcell).astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    lava = (r > 190) & (g > 80) & (b < 110) & (r - b > 120)
    lava[int(symdef.CELL * 0.60):] = False                       # the word plate below is not a pad
    lab, k = ndi.label(ndi.binary_closing(lava, iterations=1))
    pads = sorted([(ndi.sum(lava, lab, i), i) for i in range(1, k + 1)], reverse=True)[:5]
    pads = sorted(pads, key=lambda t: ndi.center_of_mass(lab == t[1])[1])
    for j, (ar, i) in enumerate(pads):
        m = ndi.binary_dilation(lab == i, iterations=2)
        ys, xs = np.nonzero(m)
        box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
        arr = np.asarray(wcell).copy(); arr[..., 3] = np.where(m, arr[..., 3], 0)
        pim = clean_edges(Image.fromarray(arr, 'RGBA').crop(box))
        key = 'W_pad%d' % (j + 1)
        webp(pim, 'sym/parts/%s.webp' % key, q=92); ATLAS['symparts'].append((key, pim))
        DOC['symbols']['W']['parts'].append({'name': 'pad%d' % (j + 1), 'file': 'sym/parts/%s.webp' % key, 'atlas': 'symparts', 'key': key, 'size': list(pim.size),
                                             'pivot': [pim.width / 2, pim.height / 2], 'pivot_norm': [0.5, 0.5], 'parent': 'body', 'z': 1 + j * 0.1, 'static': False, 'overlay': True,
                                             'rest': {'x': round((box[0] + box[2]) / 2, 1), 'y': round((box[1] + box[3]) / 2, 1)},
                                             'rest_centre_origin': {'x': round((box[0] + box[2]) / 2 - 128, 1), 'y': round((box[1] + box[3]) / 2 - 128, 1)},
                                             'note': 'glow overlay of a lava pad (blend add): scale up 1 -> 1.25 in turn; never shrink below 1'})
    fills = sorted(DOC['symbols'][n]['fill_long_side'] for n in symdef.ORDER[:12])
    DOC['meta']['symbol_fill_median_12'] = round((fills[5] + fills[6]) / 2, 3)
    print('symbols:', {n: DOC['symbols'][n]['fill_long_side'] for n in symdef.ORDER}, 'median(12)', DOC['meta']['symbol_fill_median_12'])


# ------------------------------------------------------------------ dog
def build_dog():
    P = dogdef.parts()
    by = {p['name']: p for p in P}
    out = []
    done = {}
    for p in sorted(P, key=lambda p: p['z']):
        im = riglib.src_image(p['src'])
        fkey = p['src'].split('/')[1] + ('_flip' if p.get('flip') else '')
        if fkey not in done:
            e = im.transpose(Image.FLIP_LEFT_RIGHT) if p.get('flip') else im
            e = clean_edges(e)
            e = e.resize((max(1, round(e.width * DOG_K)), max(1, round(e.height * DOG_K))), Image.LANCZOS)
            webp(e, 'dog/%s.webp' % fkey, q=90)
            ATLAS.setdefault('dog', []).append((fkey, e))
            done[fkey] = e.size
        ew, eh = done[fkey]
        s = p['s']; sx, sy = (s if isinstance(s, (tuple, list)) else (s, s))
        dw, dh = im.width * sx, im.height * sy                    # design size of the full picture at scale 1
        px = (1 - p['piv'][0]) if p.get('flip') else p['piv'][0]
        py = p['piv'][1]
        par = by.get(p['parent'])
        rec = {'name': p['name'], 'file': 'dog/%s.webp' % fkey, 'atlas': 'dog', 'key': fkey, 'source': src_box(p['src']), 'mirrored_copy': bool(p.get('flip')),
               'size': [ew, eh], 'design_size': [round(dw, 2), round(dh, 2)],
               'pivot': [round(px * ew, 1), round(py * eh, 1)], 'pivot_norm': [round(px, 3), py],
               'parent': p['parent'], 'z': p['z'], 'layer': 'behind_frame' if p['z'] < 0 else 'front',
               'rest': {'x': p['at'][0], 'y': p['at'][1], 'rot': p.get('rot', 0), 'sx': p.get('sx', 1), 'sy': p.get('sy', 1)},
               'local': {'x': round(p['at'][0] - (par['at'][0] if par else 0), 2), 'y': round(p['at'][1] - (par['at'][1] if par else 0), 2)},
               'note': p.get('note', '')}
        for k in ('arc', 'spring', 'range_px'):
            if k in p:
                rec[k] = p[k]
        out.append(rec)
    DOC['dog'] = {'space': 'landscape design px, 1280x720, origin top-left of the screen; local = pivot offset from the parent pivot (parents are not rotated at rest)',
                  'export_scale': DOG_K, 'frame_z': 0, 'heads': {h: {'cx': d['cx'], 'reel': d['reel'] + 1} for h, d in dogdef.HEADS.items()},
                  'parts': out}
    print('dog parts:', len(out), 'files:', len(done))


# ------------------------------------------------------------------ frame
def frame_source():
    """Frame cut-out with the flat painted opening made transparent (the game paints its own board ground)."""
    im = Image.open(os.path.join(CUT, 'frame', 'frame.png')).convert('RGBA')
    a = np.asarray(im).astype(int)
    x0, y0, x1, y1 = L.FRAME_SRC_INNER
    c = a[(y0 + y1) // 2 - 40:(y0 + y1) // 2 + 40, (x0 + x1) // 2 - 40:(x0 + x1) // 2 + 40, :3].reshape(-1, 3).mean(0)
    flat = (np.abs(a[..., :3] - c).sum(-1) < 30) & (a[..., 3] > 200)
    lab, n = ndi.label(flat)
    big = lab == (np.argmax(ndi.sum(flat, lab, range(1, n + 1))) + 1)
    big = ndi.binary_fill_holes(big)
    soft = ndi.gaussian_filter(big.astype(float), 1.2)
    out = np.asarray(im).copy()
    out[..., 3] = (out[..., 3] * (1 - soft)).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


def tile_mirror(strip, length, axis):
    """Fill `length` px along `axis` with the strip and its mirror image alternately (no stretching of the painted texture)."""
    w, h = strip.size
    n = (w if axis == 0 else h)
    out = Image.new('RGBA', (length, h) if axis == 0 else (w, length), (0, 0, 0, 0))
    pos, k = 0, 0
    while pos < length:
        s = strip if k % 2 == 0 else strip.transpose(Image.FLIP_LEFT_RIGHT if axis == 0 else Image.FLIP_TOP_BOTTOM)
        out.paste(s, (pos, 0) if axis == 0 else (0, pos)); pos += n; k += 1
    return out


def frame_image(k):
    """9-slice assembly at k px per design px: corners keep their painted proportions, edges are mirror-tiled to the 5x4 square-cell opening."""
    src = frame_source()
    s = L.FRAME_S * k
    full = src.resize((round(src.width * s), round(src.height * s)), Image.LANCZOS)
    cx1, cx2, cy1, cy2 = [round(v * s) for v in L.FRAME_SRC_CUTS]
    ix0, iy0, ix1, iy1 = [v * s for v in L.FRAME_SRC_INNER]
    inner_w, inner_h = round((L.REEL[2] - L.REEL[0]) * k), round((L.REEL[3] - L.REEL[1]) * k)
    mid_w = inner_w - round(cx1 - ix0) - round(ix1 - cx2)
    mid_h = inner_h - round(cy1 - iy0) - round(iy1 - cy2)
    Wd, Hd = cx1 + mid_w + (full.width - cx2), cy1 + mid_h + (full.height - cy2)
    out = Image.new('RGBA', (Wd, Hd), (0, 0, 0, 0))
    xs = [(0, cx1, 0), (cx1, cx2, cx1), (cx2, full.width, cx1 + mid_w)]
    ys = [(0, cy1, 0), (cy1, cy2, cy1), (cy2, full.height, cy1 + mid_h)]
    for yi, (ya, yb, yd) in enumerate(ys):
        for xi, (xa, xb, xd) in enumerate(xs):
            piece = full.crop((xa, ya, xb, yb))
            if xi == 1:
                piece = tile_mirror(piece, mid_w, 0)
            if yi == 1:
                piece = tile_mirror(piece, mid_h, 1)
            if xi == 1 and yi == 1:
                continue                                          # the opening
            out.paste(piece, (xd, yd))
    inner = (round(ix0), round(iy0), round(ix0) + inner_w, round(iy0) + inner_h)
    return out, inner


def build_frame():
    im, inner = frame_image(FRAME_K)
    webp(clean_edges(im), 'frame/frame.webp', q=90)
    k = FRAME_K
    DOC['frame'] = {'file': 'frame/frame.webp', 'size': list(im.size), 'export_scale': k, 'inner_px': list(inner),
                    'design_pos': [L.REEL[0] - inner[0] / k, L.REEL[1] - inner[1] / k], 'design_size': [im.width / k, im.height / k],
                    'opening_design': list(L.REEL), 'cell': L.CELL, 'grid': [L.COLS, L.ROWS], 'floor_colour': '#%02x%02x%02x' % L.FLOOR,
                    'lintel_design': [L.REEL[0] - inner[0] / k, L.REEL[1] - inner[1] / k, L.REEL[0] - inner[0] / k + im.width / k, L.REEL[1]],
                    'source': src_box('frame/frame'),
                    'note': 'opening is transparent: draw the flat floor colour and the reels under it. Built by 9-slice with mirror-tiled edges (build_game.frame_image) so it can be rebuilt for any grid.',
                    'plaques': {}}
    for n in ('plaque_bone', 'plaque_bar', 'plaque_bowl'):
        p = clean_edges(Image.open(os.path.join(CUT, 'frame', n + '.png')).convert('RGBA'))
        p = p.resize((round(p.width * 0.75), round(p.height * 0.75)), Image.LANCZOS)
        DOC['frame']['plaques'][n] = {'file': webp(p, 'frame/%s.webp' % n, q=90), 'size': list(p.size), 'source': src_box('frame/' + n),
                                      'use': {'plaque_bone': 'spins-left counter (bonus)', 'plaque_bar': 'win / multiplier strip under the board', 'plaque_bowl': 'bonus total sign'}[n]}
    print('frame', im.size, 'inner', inner)


# ------------------------------------------------------------------ background, props, logo, fx
BG_GRADE = dict(val=0.76, sat=0.95, hue=-6, hue_floor=45, tint=(1.04, 0.92, 1.00), floor_dark=0.86)   # tuned with art/tune_bg.py against GORSEL-KURALLAR section 6


def grade_bg(im, val=1.0, sat=1.0, tint=(1, 1, 1), floor_dark=1.0, hue=0, hue_floor=0):
    """Colour and light change of the one painted plate. `hue` turns the whole plate, `hue_floor` turns the lower part further
    (walls stay violet, floor and low mist go toward magenta-crimson), so the scene is not one single hue."""
    h = im.height
    if hue or hue_floor:
        hsv = np.asarray(im.convert('HSV')).astype(np.float32)
        ramp = np.clip((np.arange(h) / h - 0.38) / 0.34, 0, 1)[:, None]
        hsv[..., 0] = (hsv[..., 0] + (hue + hue_floor * ramp) * 255 / 360) % 255
        im = Image.fromarray(hsv.astype(np.uint8), 'HSV').convert('RGB')
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255
    g = a.mean(-1, keepdims=True)
    a = g + (a - g) * sat
    a = a * np.array(tint, np.float32) * val
    ramp = np.clip((np.arange(h) / h - 0.60) / 0.40, 0, 1)[:, None, None]     # the floor is a little deeper than the mist
    a = a * (1 - ramp * (1 - floor_dark))
    return Image.fromarray((a.clip(0, 1) * 255).astype(np.uint8), 'RGB')


BONUS_GRADES = {
    'dinner': dict(val=0.94, sat=0.22, tint=(1.30, 1.00, 0.62), floor_dark=0.86, hue=0),      # Dinner Bell: gold-amber (near-monochrome plate tinted gold)
    'frenzy': dict(val=0.66, sat=1.22, tint=(1.12, 0.84, 0.96), floor_dark=0.80, hue=52),     # Feeding Frenzy: crimson-violet
    'leash':  dict(val=0.92, sat=0.80, tint=(0.90, 1.00, 1.14), floor_dark=0.86, hue=-52),    # Off the Leash: blue-white
}


def build_scene():
    raw = Image.open(os.path.join(HERE, 'gen', 'raw', 'bg.png')).convert('RGB')
    # 26 Nov 2026: the violet grade (BG_GRADE / grade_bg above, kept for reference) was replaced by the cold cavern grade of
    # art/cave_grade.py (petrol blue / sea green + orange ember cracks): two other games of the batch were violet too.
    CG = cave_grade.GRADES
    main = cave_grade.grade(raw, 'main')
    DOC['scene']['bg'] = {'file': webp(main, 'bg/bg-main.webp', q=84), 'size': list(main.size), 'role': 'far layer (cavern walls, ember curtain, cracked floor that continues under the bar)',
                          'grade': CG['main'], 'grade_fn': 'cave_grade.grade_cave', 'source': 'art/gen/raw/bg.png',
                          'note': 'cover-fit to the visible window; the plate is soft on purpose (no blur filter needed)'}
    DOC['scene']['bonus_bg'] = {}
    for n, g in CG.items():
        if n == 'main':
            continue
        DOC['scene']['bonus_bg'][n] = {'file': webp(cave_grade.grade(raw, n), 'bg/bg-%s.webp' % n, q=82), 'grade': g, 'grade_fn': 'cave_grade.grade_cave', 'note': 'colour/light change made in code from the same plate (no new generation)'}
    props = {'pillar': (0.50, 'mid layer, right of the board: the chain from the collars ends on its ring'), 'bonebowl': (0.42, 'mid layer, lower left, small and soft'),
             'rocks': (0.50, 'mid layer, bottom corners'), 'stalagmites': (0.50, 'mid layer, behind the board edges'),
             'chainlink1': (0.40, 'chain drawn in code: front-facing link'), 'chainlink2': (0.40, 'chain drawn in code: side-on link'),
             'bell': (0.70, 'Dinner Bell intro picture / card'), 'chest': (0.70, 'Mystery Bone: the closed chest'), 'brokenlink': (0.70, 'Off the Leash (hidden bonus) intro: the snapped link'),
             'emptybowl': (0.70, 'Mystery result: empty'), 'pawmedal': (0.70, 'Feeding Frenzy card / empty-tag paw mark')}
    DOC['scene']['props'] = {}
    for n, (k, use) in props.items():
        p = clean_edges(Image.open(os.path.join(CUT, 'props', n + '.png')).convert('RGBA'))
        if n in cave_grade.PROP_HUE:                               # violet stone -> cold cavern stone
            p = cave_grade.stone(p, **cave_grade.PROP_HUE[n])
        p = p.resize((round(p.width * k), round(p.height * k)), Image.LANCZOS)
        DOC['scene']['props'][n] = {'file': webp(p, 'props/%s.webp' % n, q=90), 'size': list(p.size), 'use': use, 'source': src_box('props/' + n)}
    DOC['scene']['logo'] = {}
    for n in ('logo', 'title_dinner', 'title_frenzy', 'title_leash', 'title_bite'):
        p = clean_edges(Image.open(os.path.join(CUT, 'logo', n + '.png')).convert('RGBA'))
        k = 0.70
        p = p.resize((round(p.width * k), round(p.height * k)), Image.LANCZOS)
        DOC['scene']['logo'][n] = {'file': webp(p, 'logo/%s.webp' % n, q=92), 'size': list(p.size), 'source': src_box('logo/' + n)}
    DOC['scene']['logo']['logo']['design'] = {'x': L.LOGO[0], 'y': L.LOGO[1], 'w': L.LOGO[2]}
    blend = {'bite': 'normal', 'crumbs': 'normal', 'ember': 'add', 'rays': 'add', 'ring': 'add', 'wisp': 'add', 'dust': 'normal', 'drool': 'normal', 'column': 'add', 'flame': 'add'}
    for n, bl in blend.items():
        p = Image.open(os.path.join(CUT, 'fx', n + '.png')).convert('RGBA')
        p = p.resize((round(p.width * 0.6), round(p.height * 0.6)), Image.LANCZOS)
        ATLAS.setdefault('fx', []).append((n, p))
        DOC['fx'][n] = {'file': webp(p, 'fx/%s.webp' % n, q=88), 'atlas': 'fx', 'size': list(p.size), 'blend': bl, 'source': src_box('fx/' + n)}
    print('scene: bg + 3 bonus grades,', len(props), 'props, logo + 4 titles,', len(blend), 'fx')


# ------------------------------------------------------------------ atlases
def pack(name, items, width=2048, pad=2):
    """Simple shelf packer; json in the short form { key: [x, y, w, h] } read by Sahne.doku."""
    if name == 'symbols':
        cols = 4
        W = cols * symdef.CELL; H = math.ceil(len(items) / cols) * symdef.CELL
        sheet = Image.new('RGBA', (W, H), (0, 0, 0, 0)); js = {}
        for i, (k, im) in enumerate(items):
            x, y = (i % cols) * symdef.CELL, (i // cols) * symdef.CELL
            sheet.paste(im, (x, y)); js[k] = [x, y, symdef.CELL, symdef.CELL]
    else:
        items = sorted(items, key=lambda t: -t[1].height)
        x = y = pad; rowh = 0; pos = []
        for k, im in items:
            if x + im.width + pad > width:
                x = pad; y += rowh + pad; rowh = 0
            pos.append((k, im, x, y)); x += im.width + pad; rowh = max(rowh, im.height)
        sheet = Image.new('RGBA', (width, y + rowh + pad), (0, 0, 0, 0)); js = {}
        for k, im, x, y in pos:
            sheet.paste(im, (x, y)); js[k] = [x, y, im.width, im.height]
    webp(sheet, name + '.webp', q=90)
    json.dump(js, open(os.path.join(OUT, name + '.json'), 'w'), separators=(',', ':'))
    return list(sheet.size)


def run(stages):
    alls = not stages or 'all' in stages
    if alls or 'symbols' in stages: build_symbols()
    if alls or 'dog' in stages: build_dog()
    if alls or 'scene' in stages: build_frame(); build_scene()
    if alls:
        DOC['meta'].update({'game': 'Underdog (AW17)', 'design': [L.W, L.H], 'cell': L.CELL, 'grid': [L.COLS, L.ROWS], 'reel_area': list(L.REEL),
                            'frame_outer': list(L.FRAME_OUT), 'tag': {'x': list(L.TAG_X), 'y': L.TAG_Y, 'd': L.TAG_D}, 'bar_top': L.BAR_TOP,
                            'units': 'symbols: px of the 256 cell; dog: landscape design px; pivots: px inside the exported picture',
                            'atlases': {}})
        for n, items in ATLAS.items():
            DOC['meta']['atlases'][n] = {'image': n + '.webp', 'json': n + '.json', 'size': pack(n, items), 'frames': len(items)}
        json.dump(DOC, open(os.path.join(HERE, 'parcalar.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
        tot = sum(os.path.getsize(os.path.join(dp, f)) for dp, _, fs in os.walk(OUT) for f in fs)
        print('atlases:', {n: v['size'] for n, v in DOC['meta']['atlases'].items()}, '| game/assets total %.2f MB' % (tot / 1e6))
