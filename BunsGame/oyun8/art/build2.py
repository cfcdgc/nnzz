"""BG22 art build, part 2 (frame, scene props, backgrounds, logo, bonus cards, store layers, layout drafts, control sheet).
  python build2.py      runs build.py's symbols + mascot first, then everything here."""
from build import *

# ================================================================================================ frame
SEAL_DARK = 1.0             # 0.6 tried: red share 57->52 % but vivid 12.7->11.1 %; kept original seal (karar: ajan)
BG_BLUR = 2.4               # texture px blur of the wall plate (~2 design px): 3-star backgrounds are soft
KF = BOARD_W / 932          # frame design px per texture px (inner opening 932 texture px = 580 design px)


def frame():
    sh = keyed('s5_cerceve')
    c, _ = by_centres(sh, {'frame': (645, 390), 'lamp_on': (1381, 227), 'lamp_off': (1381, 461), 'frost': (1384, 688)})
    F, box = c['frame']
    ox, oy = box[0], box[1]
    a = np.asarray(F).copy()
    # 1) move the three lamp sockets one rivet period (182 px) to the right, so the bat's belly does not hide them;
    #    the vacated stretch gets the plain header one period to its left (rivet rhythm 191-373-555 stays even)
    y0, y1 = 0, 184 - oy                     # header steel above the red seal
    d = 182
    patch = a[y0:y1, 470 - ox:795 - ox].copy()
    a[y0:y1, 470 - ox:652 - ox] = a[y0:y1, 470 - ox - d:652 - ox - d]
    a[y0:y1, 470 - ox + d:795 - ox + d] = patch
    # 2) make the opening 5:4: insert two copies of one rivet period of the side bars (rows 425-545), squeezed to 113 px
    cut = 425 - oy
    band = np.asarray(Image.fromarray(a[cut:545 - oy]).resize((a.shape[1], 113), Image.LANCZOS))
    a = np.concatenate([a[:cut], band, band, a[cut:]], 0)
    # darken the red rubber seal (V < 0.5): one big vivid-red ring made red 57% of all vivid pixels (rule <= 40%)
    rgb = a[..., :3].astype(np.float32)
    seal = (rgb[..., 0] > 140) & (rgb[..., 1] < 70) & (rgb[..., 2] < 90) & (a[..., 3] > 0)
    rgb[seal] *= SEAL_DARK
    a[..., :3] = np.clip(rgb, 0, 255).astype(np.uint8)
    F2 = Image.fromarray(a, 'RGBA')
    inner = [160 - ox, 212 - oy, 1092 - ox, 732 - oy + 226]
    # socket cups after the move: dark round blobs in the header
    al = a[..., 3] > 128; lum = a[..., :3].mean(-1)
    dark = (lum < 60) & al
    dark[184 - oy:] = False
    lab, n = ndi.label(dark)
    cups = []
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        m = lab[sl] == i
        hh, ww = m.shape
        if m.sum() > 1500 and ww < 150 and 0.6 < hh / ww < 1.6:
            ys, xs = np.nonzero(m)
            cups.append([round(float(sl[1].start + xs.mean()), 1), round(float(sl[0].start + ys.mean()), 1),
                         int(xs.max() - xs.min())])
    cups.sort()
    save(F2, 'cerceve/frame.webp', 92)
    sock = cups[0][2] if cups else 70
    lamp_sz = None
    for k in ('lamp_on', 'lamp_off'):
        im = rs(c[k][0], sock * 0.95 / c[k][0].width)
        save(im, f'cerceve/{k}.webp'); lamp_sz = list(im.size)
    save(rs(c['frost'][0], 0.6), 'cerceve/frost_clump.webp')
    meta = {'texture_size': list(F2.size), 'design_px_per_texture_px': round(KF, 5),
            'design_size': [round(F2.width * KF, 1), round(F2.height * KF, 1)],
            'inner_opening_texture_px': inner, 'inner_opening_design_px': [round(v * KF, 1) for v in inner],
            'lamp_sockets_texture_px': cups,
            'lamp_sockets_design_px': [[round(x * KF, 1), round(y * KF, 1), round(w * KF, 1)] for x, y, w in cups],
            'lamp_texture_size': lamp_sz,
            'note': 'place so that inner opening = board area (580x464 design); hinges stick out on the right; lamps centred on the sockets'}
    json.dump(meta, open(os.path.join(OUT, 'cerceve', 'cerceve.json'), 'w'), indent=1)
    return F2, meta


# ================================================================================================ background + props
PROPS_DESIGN = {   # name: (sheet centre, design size along axis, axis)  -> texture = 2x design (never upscaled)
    'door': ((301, 431), 430, 'h'), 'teller_window': ((749, 345), 225, 'h'), 'warn_off': ((1074, 122), 46, 'w'),
    'warn_on': ((1074, 266), 46, 'w'), 'fluoro': ((1212, 441), 230, 'w'), 'blood_bag': ((1042, 594), 72, 'h'),
    'pipe': ((758, 761), 30, 'h'), 'steam_big': ((1127, 761), 120, 'w'), 'steam_mid': ((1283, 768), 90, 'w'),
    'steam_small': ((1409, 788), 60, 'w')}


def prop_cuts():
    return by_centres(keyed('s4_esyalar'), {k: v[0] for k, v in PROPS_DESIGN.items()})[0]


def props():
    c = prop_cuts()
    meta = {}
    for k, (cc, ds, ax) in PROPS_DESIGN.items():
        im = c[k][0]
        kk = ds / (im.height if ax == 'h' else im.width)
        tex = rs(im, min(kk * 2, 1.0))
        if k in ('door', 'teller_window'):          # near props stay readable but softer than the board
            tex = tex.filter(ImageFilter.GaussianBlur(2.4))
        f = save(tex, f'sahne/{k}.webp')
        meta[k] = {'file': f, 'texture_size': list(tex.size), 'design_size': [round(im.width * kk, 1), round(im.height * kk, 1)]}
    # pipe tile: repeatable middle stretch between the two flanges (for a full-width pipe)
    p = Image.open(os.path.join(OUT, 'sahne', 'pipe.webp')).convert('RGBA')
    aa = np.asarray(p)[..., 3] > 128
    hcol = aa.sum(0); body = np.median(hcol[p.width // 3: 2 * p.width // 3])
    mid = [x for x in range(p.width // 4, 3 * p.width // 4) if abs(hcol[x] - body) <= 1]
    t0, t1 = mid[len(mid) // 4], mid[3 * len(mid) // 4]
    tile = p.crop((t0, 0, t1, p.height))
    save(tile, 'sahne/pipe_tile.webp')
    kp = meta['pipe']['design_size'][1] / p.height
    meta['pipe_tile'] = {'file': 'sahne/pipe_tile.webp', 'texture_size': list(tile.size),
                         'design_size': [round(tile.width * kp, 1), round(tile.height * kp, 1)],
                         'note': 'repeat horizontally; pipe.webp (with flanges) where the feet grip'}
    # soft light cone for the fluorescent lamps (additive, fades from the top centre; no hard edge) - effect, code-made
    W, H = 300, 420
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    half = 40 + (W / 2 - 40) * (yy / H)
    edge = np.clip(1 - np.abs(xx - W / 2) / half, 0, 1) ** 1.6
    fall = (1 - yy / H) ** 1.4
    al = (edge * fall * 120).astype(np.uint8)
    cone = Image.fromarray(np.dstack([np.full((H, W), 236, np.uint8), np.full((H, W), 255, np.uint8),
                                      np.full((H, W), 250, np.uint8), al]), 'RGBA').filter(ImageFilter.GaussianBlur(6))
    save(cone, 'sahne/light_cone.webp')
    meta['light_cone'] = {'file': 'sahne/light_cone.webp', 'texture_size': [W, H], 'design_size': [W, H],
                          'note': 'blend add/screen under each fluorescent lamp, alpha 0.5-0.9 flicker (code)'}
    land = Image.open(os.path.join(RAW, 's3_arkaplan.png')).convert('RGB')
    port = Image.open(os.path.join(RAW, 's3b_arkaplan_dikey.png')).convert('RGB')
    land.save(os.path.join(OUT, 'sahne', 'bg_land_sharp.webp'), 'WEBP', quality=88, method=4)
    port.save(os.path.join(OUT, 'sahne', 'bg_port_sharp.webp'), 'WEBP', quality=88, method=4)
    land.filter(ImageFilter.GaussianBlur(BG_BLUR)).save(os.path.join(OUT, 'sahne', 'bg_land.webp'), 'WEBP', quality=88, method=4)
    port.filter(ImageFilter.GaussianBlur(BG_BLUR)).save(os.path.join(OUT, 'sahne', 'bg_port.webp'), 'WEBP', quality=88, method=4)
    meta['bg_land'] = {'file': 'sahne/bg_land.webp', 'texture_size': list(land.size), 'design_size': [1280, 720]}
    meta['bg_port'] = {'file': 'sahne/bg_port.webp', 'texture_size': list(port.size), 'design_size': [720, 1280]}
    json.dump(meta, open(os.path.join(OUT, 'sahne', 'sahne.json'), 'w'), indent=1)
    return meta


# ================================================================================================ logo, bonus cards, store
def logo_cards_store():
    meta = {}
    c, _ = by_centres(keyed('s6_logo'), {'logo': (765, 456)})
    L = c['logo'][0]
    L2 = rs(L, 768 / L.width)
    save(L2, 'logo/logo.webp', 92)
    meta['logo'] = {'file': 'logo/logo.webp', 'texture_size': list(L2.size), 'design_size_land': [256, round(256 * L2.height / L2.width, 1)]}
    c, _ = by_centres(keyed('s7_bonus'), {'night_shift': (206, 432), 'compound_interest': (581, 432),
                                          'blood_moon': (954, 432), 'midnight_snack': (1327, 432)})
    for k, (im, box) in c.items():
        save(im, f'bonus/{k}.webp', 90)
        meta['bonus_' + k] = {'file': f'bonus/{k}.webp', 'texture_size': list(im.size)}
    st = keyed('s8_magaza')
    lab, info = kes.parts(st, 4, 150)
    ch, box = kes.take(st, lab, [p['id'] for p in info])
    ch = ch.crop(ch.getbbox())
    save(ch, 'magaza/character.webp', 92)
    pc = prop_cuts()

    def room(bg, W, H, door_h, win_h, floor_y):
        cv = bg.convert('RGBA').resize((W, H), Image.LANCZOS)
        d = rs(pc['door'][0], door_h / pc['door'][0].height)
        dx = W - d.width - int(W * 0.04)
        comp(cv, d, dx, floor_y - d.height)
        wv = rs(pc['warn_on'][0], d.width * 0.22 / pc['warn_on'][0].width)
        comp(cv, wv, dx + d.width // 2 - wv.width // 2, floor_y - d.height - wv.height + 4)
        w = rs(pc['teller_window'][0], win_h / pc['teller_window'][0].height)
        comp(cv, w, int(W * 0.04), floor_y - w.height)
        fl = rs(pc['fluoro'][0], W * 0.2 / pc['fluoro'][0].width)
        for fx in (0.2, 0.6):
            comp(cv, fl, int(W * fx), int(H * 0.03))
        return cv
    land = Image.open(os.path.join(RAW, 's3_arkaplan.png')); port = Image.open(os.path.join(RAW, 's3b_arkaplan_dikey.png'))
    bgs = {'cover_16x9': room(land, 1920, 1080, 700, 380, int(1080 * 0.87)),
           'tile_3x4': room(port.crop((0, port.height - int(port.width * 4 / 3), port.width, port.height)), 1200, 1600, 980, 520, int(1600 * 0.86))}
    for nm, (W, H, hk) in {'cover_16x9': (1920, 1080, 0.92), 'tile_3x4': (1200, 1600, 0.74)}.items():
        bgs[nm].convert('RGB').save(os.path.join(OUT, 'magaza', f'{nm}_bg.webp'), 'WEBP', quality=90)
        layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        k = min(H * hk / ch.height, W * 0.96 / ch.width)
        c2 = rs(ch, k)
        comp(layer, c2, int(W / 2 - c2.width / 2), int((H - c2.height) / 2) if nm == 'cover_16x9' else int(H * 0.05))
        save(layer, f'magaza/{nm}_character.webp', 92)
        prev = bgs[nm].copy(); prev.alpha_composite(layer)
        prev.convert('RGB').resize((W // 4, H // 4), Image.LANCZOS).save(os.path.join(QA, f'store_{nm}_preview.jpg'), quality=85)
        meta['store_' + nm] = {'bg': f'magaza/{nm}_bg.webp', 'character': f'magaza/{nm}_character.webp', 'size': [W, H]}
    meta['store_character_tight'] = {'file': 'magaza/character.webp', 'texture_size': list(ch.size)}
    json.dump(meta, open(os.path.join(OUT, 'logo_bonus_magaza.json'), 'w'), indent=1)
    return meta


# ================================================================================================ layout drafts + control sheet
GRID = [['coin', 'garlic', 'coin', 'holy', 'stake'], ['coin', 'mirror', 'goblet', 'coin', 'garlic'],
        ['stake', 'holy', 'coin', 'bonus', 'mirror'], ['mirror', 'coin', 'garlic', 'stake', 'coin']]
LOCKED = {(0, 2), (1, 0), (2, 2)}
BAT_ROOT = (470, 80)          # design px, landscape draft
LC = 110                      # draft cell (karar: ajan; TASARIM 116, sef 110-116): frame+board 86% Y
FRAME_BOTTOM = 656            # bar (kit) overlaps the bottom frame band


def sym_img(sid, size, locked=False):
    im = Image.open(os.path.join(OUT, 'sym', sid + '.webp')).convert('RGBA')
    if locked:
        D = json.load(open(os.path.join(OUT, 'sym', 'semboller.json')))
        fr = [p for p in D['coin']['parts'] if p['part'] == 'frost'][0]
        f = Image.open(os.path.join(OUT, fr['file'])).convert('RGBA')
        im = im.copy(); comp(im, f, fr['x'], fr['y'])
    return im.resize((size, size), Image.LANCZOS)


def layout_land(fmeta, smeta, bmeta, lmeta, bar=True):
    S = 2
    q = LC / CELL                                   # draw at 2x, save 1280x720
    cv = Image.open(os.path.join(OUT, 'sahne', 'bg_land.webp')).convert('RGBA').resize((1280 * S, 720 * S), Image.LANCZOS)

    def put(rel, x, y, w=None, h=None):
        im = Image.open(os.path.join(OUT, rel)).convert('RGBA')
        im = rs(im, (w * S / im.width) if w else (h * S / im.height))
        comp(cv, im, int(x * S), int(y * S)); return im
    dh = smeta['door']['design_size']
    put('sahne/door.webp', 1040, 625 - dh[1], h=dh[1])
    put('sahne/warn_on.webp', 1040 + dh[0] / 2 - 23, 625 - dh[1] - 40, w=46)
    put('sahne/teller_window.webp', 24, 625 - 225, h=225)
    cone = Image.open(os.path.join(OUT, 'sahne', 'light_cone.webp')).convert('RGBA').resize((300 * S, 420 * S))
    for fx in (40, 1020):
        put('sahne/fluoro.webp', fx, 190, w=200)
        comp(cv, cone, int((fx + 100 - 150) * S), int(200 * S))
    inner = [v * q for v in fmeta['inner_opening_design_px']]
    fw, fh = fmeta['design_size'][0] * q, fmeta['design_size'][1] * q
    BW, BH = LC * COLS, LC * ROWS
    bx, by = 640 - BW / 2, FRAME_BOTTOM - (fh - inner[3]) - BH
    fx0, fy0 = bx - inner[0], by - inner[1]
    d = ImageDraw.Draw(cv)
    d.rectangle([bx * S, by * S, (bx + BW) * S, (by + BH) * S], fill=BOARD_COL + (255,))
    for i in range(1, COLS):
        d.line([((bx + i * LC) * S, by * S), ((bx + i * LC) * S, (by + BH) * S)], fill=(34, 58, 64, 255), width=2)
    put('cerceve/frame.webp', fx0, fy0, w=fw)
    for r in range(ROWS):
        for col in range(COLS):
            comp(cv, sym_img(GRID[r][col], LC * S, (r, col) in LOCKED), int((bx + col * LC) * S), int((by + r * LC) * S))
    lw = fmeta['lamp_texture_size'][0] * KF * q
    lh = fmeta['lamp_texture_size'][1] * KF * q
    for i, (x, y, w) in enumerate(fmeta['lamp_sockets_design_px']):
        put('cerceve/lamp_on.webp' if i < 2 else 'cerceve/lamp_off.webp', fx0 + x * q - lw / 2, fy0 + y * q - lh * 0.6, w=lw)
    tile = Image.open(os.path.join(OUT, 'sahne', 'pipe_tile.webp')).convert('RGBA')
    t = rs(tile, smeta['pipe_tile']['design_size'][1] * S / tile.height)
    for x in range(0, 1280 * S, t.width):
        comp(cv, t, x, -t.height // 3)
    bat = Image.open(os.path.join(OUT, 'maskot', 'bat_assembled_proof.webp')).convert('RGBA')
    bb = bmeta['bbox_design']
    comp(cv, rs(bat, S / TEXM), int((BAT_ROOT[0] + bb[0]) * S), int((BAT_ROOT[1] + bb[1]) * S))
    lh_ = lmeta['logo']['design_size_land'][1]
    put('logo/logo.webp', 14, 8, w=256)
    ov = Image.new('RGBA', cv.size, (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
    nobar = cv.convert('RGB').resize((1280, 720), Image.LANCZOS)
    od.rounded_rectangle([(640 - 408) * S, 632 * S, (640 + 408) * S, 712 * S], radius=30 * S, fill=(20, 20, 26, 150), outline=(255, 255, 255, 120), width=2)
    od.ellipse([(640 - 56) * S, (672 - 56) * S, (640 + 56) * S, (672 + 56) * S], fill=(20, 20, 26, 170), outline=(255, 255, 255, 140), width=2)
    cv.alpha_composite(ov)
    out = cv.convert('RGB').resize((1280, 720), Image.LANCZOS)
    m = {'cell': LC, 'board': [bx, round(by, 1), bx + BW, round(by + BH, 1)],
         'frame_box': [round(fx0, 1), round(fy0, 1), round(fx0 + fw, 1), round(fy0 + fh, 1)],
         'bat_root': list(BAT_ROOT), 'bat_box': [round(BAT_ROOT[0] + v, 1) if i % 2 == 0 else round(BAT_ROOT[1] + v, 1) for i, v in enumerate(bb)],
         'logo_box': [14, 8, 270, round(8 + lh_, 1)], 'bar_placeholder': [232, 632, 1048, 712]}
    m['nobar'] = nobar
    return out, m


def layout_port(fmeta, bmeta):
    cell = 110; k = cell * COLS / 932
    cv = Image.open(os.path.join(OUT, 'sahne', 'bg_port.webp')).convert('RGBA').resize((720, 1280), Image.LANCZOS)
    F = rs(Image.open(os.path.join(OUT, 'cerceve', 'frame.webp')).convert('RGBA'), k)
    inner = [v * k for v in fmeta['inner_opening_texture_px']]
    bw, bh = cell * COLS, cell * ROWS
    bx, by = 360 - bw / 2, 400
    d = ImageDraw.Draw(cv); d.rectangle([bx, by, bx + bw, by + bh], fill=BOARD_COL + (255,))
    comp(cv, F, int(bx - inner[0]), int(by - inner[1]))
    for r in range(ROWS):
        for col in range(COLS):
            comp(cv, sym_img(GRID[r][col], cell, (r, col) in LOCKED), int(bx + col * cell), int(by + r * cell))
    L = Image.open(os.path.join(OUT, 'logo', 'logo.webp')).convert('RGBA'); L = rs(L, 300 / L.width); comp(cv, L, 210, 20)
    bat = rs(Image.open(os.path.join(OUT, 'maskot', 'bat_assembled_proof.webp')).convert('RGBA'), 0.5 * cell / CELL)
    bb = bmeta['bbox_design']; kk = cell / CELL
    rx, ry = 330, by - inner[1] + 52 * kk
    comp(cv, bat, int(rx + bb[0] * kk), int(ry + bb[1] * kk))
    return cv.convert('RGB'), {'cell': cell, 'board': [bx, by, bx + bw, by + bh], 'frame_size': list(F.size),
                               'frame_top': round(by - inner[1], 1), 'frame_bottom': round(by - inner[1] + F.height, 1)}


def control_sheet(land, port, D):
    ids = ['coin', 'goblet', 'bonus', 'garlic', 'stake', 'holy', 'mirror', 'coin']
    top_h = 22 + 116 + 8 + 60 + 10
    bat = Image.open(os.path.join(QA, 'bat_full.jpg'))
    W = 1280 + 20 + 380
    sheet = Image.new('RGB', (W, top_h + 720 + 12 + bat.height + 4), (30, 30, 34))
    d = ImageDraw.Draw(sheet)
    d.rectangle([0, 0, 10 + 8 * 124, top_h], fill=BOARD_COL)
    for i, s in enumerate(ids):
        locked = i == 7
        im = sym_img(s, 116, locked); sheet.paste(im, (10 + i * 124, 22), im)
        sm = sym_img(s, 60, locked); sheet.paste(sm, (10 + i * 124 + 28, 22 + 116 + 8), sm)
        d.text((10 + i * 124, 4), ('coin+frost' if locked else s) + '  %.0f%%' % (D[s]['fill_long_side'] * 100), fill=(255, 255, 0))
    d.text((1010, 10), 'cell 116 px and 60 px on #0C1C20; % = long side / cell', fill=(255, 255, 255))
    sheet.paste(land, (0, top_h))
    sheet.paste(port.resize((380, round(380 * 1280 / 720)), Image.LANCZOS), (1300, top_h))
    d.text((6, top_h + 4), 'landscape draft 1280x720 (code layout, bar = kit placeholder)', fill=(255, 255, 0))
    d.text((1306, top_h + 4), 'portrait draft 720x1280', fill=(255, 255, 0))
    sheet.paste(bat, (0, top_h + 732))
    d.text((6, top_h + 736), 'bat assembled from 17 visible cut parts, texture size (2x design)', fill=(255, 255, 0))
    return sheet


if __name__ == '__main__':
    D = symbols()
    json.dump(D, open(os.path.join(OUT, 'sym', 'semboller.json'), 'w'), indent=1)
    c, geo = mascot()
    full, bmeta, off = assemble(c, geo)
    kes.on_checker(full, (70, 160, 90)).save(os.path.join(QA, 'bat_full.jpg'), quality=88)
    F, fmeta = frame()
    smeta = props()
    lmeta = logo_cards_store()
    land, lm = layout_land(fmeta, smeta, bmeta, lmeta)
    port, pm = layout_port(fmeta, bmeta)
    lm.pop('nobar').save(os.path.join(QA, 'layout_land_nobar.png'))
    land.save(os.path.join(QA, 'layout_land.jpg'), quality=90); port.save(os.path.join(QA, 'layout_port.jpg'), quality=90)
    sheet = control_sheet(land, port, D)
    dst = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..', 'orkestra', 'kanit27', 'BG22-sanat.jpg'))
    sheet.save(dst, quality=86)
    fb, bb = lm['frame_box'], lm['bat_box']
    lm['frame_h_pct'] = round((fb[3] - max(0, fb[1])) / 720 * 100, 1)
    lm['frame_w_pct'] = round((fb[2] - fb[0]) / 1280 * 100, 1)
    lm['frame_plus_bat_h_pct'] = round((max(fb[3], bb[3]) - max(0, min(fb[1], bb[1]))) / 720 * 100, 1)
    pm['frame_h_pct'] = round((pm['frame_bottom'] - pm['frame_top']) / 1280 * 100, 1)
    olc = {'symbols': {k: {kk: v[kk] for kk in ('fill_long_side', 'fill_w', 'fill_h', 'coverage')} for k, v in D.items()},
           'coin_value_area': D['coin'].get('value_area'), 'bat_bbox_design': bmeta['bbox_design'], 'frame': fmeta,
           'land': lm, 'port': pm}
    json.dump(olc, open(os.path.join(QA, 'olcum.json'), 'w'), indent=1, default=float)
    print(json.dumps(olc['symbols'])); print(olc['coin_value_area'], olc['bat_bbox_design'])
    print(json.dumps(lm, default=float)); print(json.dumps(pm, default=float))
    print('frame', fmeta['design_size'], fmeta['inner_opening_design_px'], fmeta['lamp_sockets_design_px'])
    print('sheet', dst, sheet.size)
