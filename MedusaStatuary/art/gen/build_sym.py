"""Symbols for Medusa Statuary: colour set (K2 sheet), petrified twins, win-story parts, plinth and stone chips.

python art/gen/build_sym.py   (from the game folder)
Inputs : art/gen/raw/semboller.png (K2, 4x3), tas_semboller.png (stone twin, 4x3), sembol_parca.png (parts, 3x2)
Outputs: game/assets/art/sym/<id>.webp, <id>_stone.webp, part textures, plinth.webp, chip0..N.webp, sym.json
         art/qa/sym-board.png (6x5 board at 88 px + 60 px strip), art/qa/statue-preview.png
Units in sym.json: the kukla cell is 200 x 200 design units, origin top-left; textures are about 2x the design size.
"""
import json, os
import numpy as np
from PIL import Image, ImageFilter, ImageEnhance
from scipy import ndimage as ndi
from kes import RAW, OUT, rgba, grid_pieces, islands, piece, save

CELL = 200
FILL = 0.86                      # long side of every symbol, share of the cell (gorsel-kurallar: 84-88 %)
TEX = 2.0                        # texture px per design unit (cap; never upscaled)
ORDER = ['10', 'J', 'Q', 'K', 'A', 'HELMET', 'GRAPES', 'MIRROR', 'LYRE', 'WILD', 'BONUS', 'STATUE']
IDS = {'10': 'ten', 'J': 'j', 'Q': 'q', 'K': 'k', 'A': 'a', 'HELMET': 'helmet', 'GRAPES': 'grapes', 'MIRROR': 'mirror',
       'LYRE': 'lyre', 'WILD': 'wild', 'BONUS': 'bonus'}
os.makedirs('art/qa', exist_ok=True)


def trim(im):
    bb = im.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox()
    return im.crop(bb)


def rim_light(im, colour=(235, 250, 255), width=3, strength=0.85):
    """Thin bright outer rim (contrast on the dark verdigris board) under the painted contour."""
    a = np.asarray(im)[..., 3].astype(np.float32) / 255
    grown = ndi.grey_dilation(a, size=(2 * width + 1, 2 * width + 1))
    ring = np.clip(grown - a, 0, 1) * strength
    ring = ndi.gaussian_filter(ring, 0.8)
    pad = width + 2
    out = Image.new('RGBA', (im.size[0] + 2 * pad, im.size[1] + 2 * pad), (0, 0, 0, 0))
    glow = np.zeros((out.size[1], out.size[0], 4), np.uint8)
    rg = np.pad(ring, pad)
    glow[..., :3] = colour
    glow[..., 3] = (np.clip(rg, 0, 1) * 255).astype(np.uint8)
    out.alpha_composite(Image.fromarray(glow))
    out.alpha_composite(im, (pad, pad))
    return out


def main():
    col = grid_pieces(rgba(RAW + 'semboller.png'), 4, 3)
    stone = grid_pieces(rgba(RAW + 'tas_semboller.png'), 4, 3)
    parts = grid_pieces(rgba(RAW + 'sembol_parca.png'), 3, 2)
    colour = {n: trim(p) for n, p in zip(ORDER, col)}

    # ---- assembled symbols from parts (static picture == rest pose of the animated parts) ----
    wbody, whead, bbody, beye, hbody, hcrest = [trim(p) for p in parts]
    asm = {}

    # WILD: head (scaled to ~half the coil width) on top of the body's neck; vertical overlap chosen so the
    # assembled picture keeps the K2 WILD's aspect ratio (the stone twin was drawn from that picture)
    def aspect(im):
        return im.size[0] / im.size[1]
    k2 = {n: trim(p) for n, p in zip(ORDER, col)}
    a = np.asarray(wbody)[..., 3] > 128
    ys, xs = np.nonzero(a)
    top = ys.min()
    neck_x = xs[ys < top + 12].mean()
    s = wbody.size[0] * 0.50 / whead.size[0]
    whead = whead.resize((round(whead.size[0] * s), round(whead.size[1] * s)), Image.LANCZOS)
    hw, hh = whead.size
    hx = neck_x - hw * 0.47
    target = aspect(k2['WILD'])
    best = None
    for f in np.linspace(0.30, 0.95, 66):
        hy = top - hh * f
        W = max(wbody.size[0], hx + hw) - min(0, hx); H = wbody.size[1] - min(0, hy)
        d = abs(W / H - target)
        if best is None or d < best[0]:
            best = (d, hy)
    asm['WILD'] = dict(body=(wbody, 0, 0), head=(whead, hx, best[1]))

    # BONUS: eye centred in the dark socket, a hair larger than the socket so no rim gap shows
    b = np.asarray(bbody).astype(int)
    dark = (b[..., 3] > 200) & (b[..., :3].max(2) < 110) & (b[..., 2] > b[..., 1] + 15)
    lab, n = ndi.label(dark)
    big = 1 + int(np.argmax(ndi.sum(dark, lab, range(1, n + 1))))
    ys, xs = np.nonzero(lab == big)
    cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
    d = max(xs.max() - xs.min(), ys.max() - ys.min()) * 1.04
    s = d / max(beye.size)
    beye_s = beye.resize((round(beye.size[0] * s), round(beye.size[1] * s)), Image.LANCZOS)
    asm['BONUS'] = dict(body=(bbody, 0, 0), eye=(beye_s, cx - beye_s.size[0] / 2, cy - beye_s.size[1] / 2))

    # HELMET: crest clip on the dome top, crest about 0.85 of the helmet width; overlap chosen to keep the K2 aspect
    h = np.asarray(hbody)[..., 3] > 128
    ys, xs = np.nonzero(h)
    htop = ys.min()
    hcx = xs[ys < htop + 10].mean()
    s = (hbody.size[0] * 0.85) / hcrest.size[0]
    hcrest_s = hcrest.resize((round(hcrest.size[0] * s), round(hcrest.size[1] * s)), Image.LANCZOS)
    c = np.asarray(hcrest_s)[..., 3] > 128
    cys, cxs = np.nonzero(c)
    clip_x = cxs[cys > cys.max() - 12].mean()
    target = aspect(k2['HELMET'])
    best = None
    for f in np.linspace(0.40, 0.98, 59):
        cy_ = htop - hcrest_s.size[1] * f
        cx_ = hcx - clip_x
        W = max(hbody.size[0], cx_ + hcrest_s.size[0]) - min(0, cx_); H = hbody.size[1] - min(0, cy_)
        d = abs(W / H - target)
        if best is None or d < best[0]:
            best = (d, cy_)
    asm['HELMET'] = dict(crest=(hcrest_s, hcx - clip_x, best[1]), body=(hbody, 0, 0))

    def flatten(spec):
        xs0 = min(x for _, x, _ in spec.values()); ys0 = min(y for _, _, y in spec.values())
        xs1 = max(x + im.size[0] for im, x, _ in spec.values()); ys1 = max(y + im.size[1] for im, _, y in spec.values())
        W, H = int(np.ceil(xs1 - xs0)), int(np.ceil(ys1 - ys0))
        can = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        order = list(spec.keys())
        for k in order:                         # dict order == z order (back to front)
            im, x, y = spec[k]
            can.alpha_composite(im, (round(x - xs0), round(y - ys0)))
        boxes = {k: (x - xs0, y - ys0, spec[k][0].size[0], spec[k][0].size[1]) for k, (_, x, y) in spec.items()}
        return can, boxes, order

    # the K2 WILD/BONUS/HELMET pictures are replaced by the part assemblies (same design, animatable)
    asm_flat = {}
    for k, spec in asm.items():
        # z order: WILD body < head; BONUS body < eye; HELMET crest < body? crest sits in front of the dome top
        if k == 'HELMET':
            spec = {'body': spec['body'], 'crest': spec['crest']}
        asm_flat[k] = flatten(spec)
        colour[k] = asm_flat[k][0]

    # MIRROR contrast (sef sarti 4): lift the silver, then a thin cool-white rim
    m = colour['MIRROR']
    rgb = ImageEnhance.Contrast(ImageEnhance.Brightness(m.convert('RGB')).enhance(1.12)).enhance(1.12)
    m2 = rgb.convert('RGBA'); m2.putalpha(m.getchannel('A'))
    colour['MIRROR'] = rim_light(m2, (210, 250, 255), 3, 0.75)

    # ---- stone twins; slot 11 = plinth, slot 12 = chips ----
    sorder = ['10', 'J', 'Q', 'K', 'A', 'HELMET', 'GRAPES', 'MIRROR', 'LYRE', 'WILD']
    stone_im = {n: trim(p) for n, p in zip(sorder, stone[:10])}
    plinth = trim(stone[10])
    sheet = rgba(RAW + 'tas_semboller.png')
    sw, sh = sheet.size[0] // 4, sheet.size[1] // 3
    chips = []
    sub = sheet.crop((3 * sw, 2 * sh, 4 * sw, 3 * sh))
    for msk, bb in islands(sub, join=1, min_area=60):
        chips.append(trim(piece(sub, msk, bb)))
    chips.sort(key=lambda im: -im.size[0] * im.size[1])
    # stone statues get a soft warm rim so they never sink into the dark board (sef sarti 4)
    for n in stone_im:
        stone_im[n] = rim_light(stone_im[n], (255, 236, 200), 2, 0.55)

    meta = {'cell': CELL, 'fill': FILL, 'texPerUnit': TEX, 'symbols': {}, 'stone': {}, 'parts': {}, 'statue': {}, 'aux': {}}

    def put(name, im, rel):
        s = min(1.0, (FILL * CELL * TEX) / max(im.size))
        out = im.resize((max(1, round(im.size[0] * s)), max(1, round(im.size[1] * s))), Image.LANCZOS) if s < 1 else im
        save(out, rel)
        return out

    sizes = {}
    for k in ORDER[:-1]:
        im = colour[k]
        sc = FILL * CELL / max(im.size)               # design units per source px
        w, h = im.size[0] * sc, im.size[1] * sc
        put(k, im, 'sym/%s.webp' % IDS[k])
        sizes[k] = (sc, w, h)
        meta['symbols'][IDS[k]] = {'tex': 'sym/%s.webp' % IDS[k], 'size': [round(w, 1), round(h, 1)],
                                   'x': round((CELL - w) / 2, 1), 'y': round((CELL - h) / 2, 1), 'pivot': [0.5, 1.0]}

    # parts in the same design frame as the assembled picture
    for k, (flat, boxes, order) in asm_flat.items():
        sc, w, h = sizes[k]
        ox, oy = (CELL - w) / 2, (CELL - h) / 2
        pv = {'WILD': {'body': (0.5, 1.0), 'head': (0.47, 0.92)}, 'BONUS': {'body': (0.5, 0.5), 'eye': (0.5, 0.5)},
              'HELMET': {'body': (0.5, 1.0), 'crest': (0.5, 0.95)}}[k]
        src = {'WILD': {'body': wbody, 'head': asm['WILD']['head'][0]}, 'BONUS': {'body': bbody, 'eye': beye_s},
               'HELMET': {'body': hbody, 'crest': hcrest_s}}[k]
        for z, p in enumerate(order):
            bx, by, bw, bh = boxes[p]
            rel = 'sym/%s_%s.webp' % (IDS[k], p)
            im = src[p]
            s = min(1.0, TEX * sc)
            save(im.resize((max(1, round(im.size[0] * s)), max(1, round(im.size[1] * s))), Image.LANCZOS) if s < 1 else im, rel)
            meta['parts'].setdefault(IDS[k], {})[p] = {
                'tex': rel, 'z': z, 'size': [round(bw * sc, 1), round(bh * sc, 1)],
                'x': round(ox + bx * sc, 1), 'y': round(oy + by * sc, 1), 'pivot': list(pv[p]),
                'note': {'WILD': {'head': 'neck stump hides under nothing: head is in front; strike = rotate/translate from neck pivot',
                                  'body': 'coil + WILD banner; neck top is covered by the head'},
                         'BONUS': {'eye': 'fills the socket (4 % larger); look = translate <= 6 % of eye, blink = scaleY',
                                   'body': 'medallion with empty violet socket'},
                         'HELMET': {'crest': 'clip sits on the dome top; swish = rotate around the clip (pivot bottom)',
                                    'body': 'dome without crest'}}[k][p]}

    # stone twins fitted to the colour picture's box (same silhouette, so the petrify wipe lines up)
    for k in sorder:
        sc, w, h = sizes[k]
        st = stone_im[k]
        ar_c, ar_s = w / h, st.size[0] / st.size[1]
        tw, th = round(min(w * TEX, st.size[0] * 1.0)), None
        s = min(1.0, (max(w, h) * TEX) / max(st.size))
        st2 = st.resize((max(1, round(st.size[0] * s)), max(1, round(st.size[1] * s))), Image.LANCZOS) if s < 1 else st
        rel = 'sym/%s_stone.webp' % IDS[k]
        save(st2, rel)
        # uniform fit inside the colour picture's box, bottom-centre aligned (no stretching)
        fs_ = min(w / st.size[0], h / st.size[1])
        ws, hs_ = st.size[0] * fs_, st.size[1] * fs_
        meta['stone'][IDS[k]] = {'tex': rel, 'size': [round(ws, 1), round(hs_, 1)], 'x': round((CELL - ws) / 2, 1),
                                 'y': round((CELL - h) / 2 + h - hs_, 1), 'pivot': [0.5, 1.0],
                                 'aspectDrift': round(ar_s / ar_c - 1, 3)}

    # statue = stone twin scaled on top of the plinth; the multiplier is written by code on the plinth face
    pw = CELL * 0.62
    ps = pw / plinth.size[0]
    ph = plinth.size[1] * ps
    save(plinth.resize((round(pw * TEX), round(ph * TEX)), Image.LANCZOS) if pw * TEX < plinth.size[0] else plinth, 'sym/plinth.webp')
    py = CELL * 0.985 - ph
    pa = np.asarray(plinth)[..., :3].max(2)
    # flat face = the area between the bronze mouldings: rows whose middle is light marble
    mid = pa[:, plinth.size[0] // 4: 3 * plinth.size[0] // 4].mean(1)
    rows = np.nonzero(mid > 170)[0]
    f0, f1 = int(plinth.size[1] * .20), int(plinth.size[1] * .80)   # face between the bronze mouldings (measured by eye on the sheet)
    meta['statue'] = {
        'plinth': {'tex': 'sym/plinth.webp', 'size': [round(pw, 1), round(ph, 1)], 'x': round((CELL - pw) / 2, 1), 'y': round(py, 1),
                   'pivot': [0.5, 1.0]},
        'text': {'box': [round((CELL - pw) / 2 + pw * 0.10, 1), round(py + f0 * ps, 1), round(pw * 0.80, 1), round((f1 - f0) * ps, 1)],
                 'colour': '#ffd257', 'stroke': '#5a3a10', 'note': 'gold glowing digits "x5" written by code inside this box'},
        'symbol': {'scale': 0.74, 'bottom': round(py + ph * 0.18, 1), 'note': 'stone twin scaled 0.74 around its bottom centre, bottom edge sits on the plinth top'},
    }
    for i, ch in enumerate(chips[:8]):
        save(ch, 'sym/chip%d.webp' % i)
        meta['aux']['chip%d' % i] = {'tex': 'sym/chip%d.webp' % i, 'size': [round(ch.size[0] / TEX / 1.6, 1), round(ch.size[1] / TEX / 1.6, 1)]}

    json.dump(meta, open(OUT + 'sym/sym.json', 'w'), indent=1, ensure_ascii=False)

    # ---- QA: board at the game cell (88 px) + 60 px strip + statue preview ----
    floor = (2, 42, 37)
    cell = 88
    grid = [['K', 'HELMET', '10', 'STATUE', 'A', 'GRAPES'], ['Q', 'MIRROR', 'J', 'LYRE', '10', 'K'],
            ['A', 'J', 'WILD', 'Q', 'STATUE2', 'J'], ['GRAPES', '10', 'K', 'MIRROR', 'A', 'Q'], ['J', 'BONUS', 'Q', '10', 'HELMET', 'A']]

    def statue_img(k, mult_box=True):
        can = Image.new('RGBA', (CELL * 2, CELL * 2), (0, 0, 0, 0))
        S = meta['statue']; T = 2
        pl = plinth.resize((round(S['plinth']['size'][0] * T), round(S['plinth']['size'][1] * T)), Image.LANCZOS)
        sc_, w, h = sizes[k]
        st = stone_im[k].resize((round(w * T * S['symbol']['scale']), round(h * T * S['symbol']['scale'])), Image.LANCZOS)
        can.alpha_composite(st, (round(CELL - st.size[0] / 2), round(S['symbol']['bottom'] * T - st.size[1])))
        can.alpha_composite(pl, (round(S['plinth']['x'] * T), round(S['plinth']['y'] * T)))
        if mult_box:
            from PIL import ImageDraw, ImageFont
            d = ImageDraw.Draw(can)
            bx, by, bw, bh = [v * T for v in S['text']['box']]
            try:
                f = ImageFont.truetype('C:/Windows/Fonts/impact.ttf', int(bh * 0.95))
            except OSError:
                f = ImageFont.load_default()
            d.text((bx + bw / 2, by + bh / 2), 'x5', font=f, fill=(255, 210, 87), anchor='mm', stroke_width=3, stroke_fill=(90, 58, 16))
        return can

    def at_cell(im, c):
        s = FILL * c / max(im.size)
        return im.resize((max(1, round(im.size[0] * s)), max(1, round(im.size[1] * s))), Image.LANCZOS)

    W, H = 6 * cell + 40, 5 * cell + 40 + 90
    can = Image.new('RGBA', (W, H), (28, 30, 34, 255))
    can.paste(Image.new('RGBA', (6 * cell, 5 * cell), floor + (255,)), (20, 20))
    stats = []
    for r, row in enumerate(grid):
        for cidx, k in enumerate(row):
            if k.startswith('STATUE'):
                im = statue_img('HELMET' if k == 'STATUE' else 'LYRE')
                im = im.resize((cell, cell), Image.LANCZOS)
                can.alpha_composite(im, (20 + cidx * cell, 20 + r * cell))
                continue
            im = at_cell(colour[k], cell)
            x = 20 + cidx * cell + (cell - im.size[0]) // 2
            y = 20 + r * cell + (cell - im.size[1]) // 2
            can.alpha_composite(im, (x, y))
            al = np.asarray(im)[..., 3] > 128
            stats.append({'sym': k, 'long': max(im.size) / cell, 'cover': float(al.sum()) / cell / cell})
    x = 20
    for k in ORDER[:-1]:
        im = at_cell(colour[k], 60)
        can.alpha_composite(im, (x + (60 - im.size[0]) // 2, 5 * cell + 45 + (60 - im.size[1]) // 2))
        x += 48
    can.convert('RGB').save('art/qa/sym-board.png')
    # all statues in a row at 2x
    row = Image.new('RGBA', (len(sorder) * 200, 200), floor + (255,))
    for i, k in enumerate(sorder):
        row.alpha_composite(statue_img(k).resize((200, 200), Image.LANCZOS), (i * 200, 0))
    row.convert('RGB').save('art/qa/statue-preview.png')
    olc = {'hucre_px': cell, 'uzun_kenar_ort': round(float(np.mean([s['long'] for s in stats])), 3),
           'uzun_kenar_min': round(float(min(s['long'] for s in stats)), 3),
           'kaplama_ort': round(float(np.mean([s['cover'] for s in stats])), 3),
           'tas_en_boy_sapma_max': max(abs(v['aspectDrift']) for v in meta['stone'].values())}
    json.dump(olc, open('art/qa/sym-olcum.json', 'w'), indent=1)
    print(json.dumps(olc))


if __name__ == '__main__':
    main()
