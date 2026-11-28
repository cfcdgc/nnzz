# Underdog art build: generated sheets (art/gen/raw) -> keyed parts (art/cut) -> game sprites (game/assets) + art/parcalar.json.
#   python art/build.py cut        key every sheet and cut it by CONNECTED parts (never by straight grid lines)
#   python art/build.py game       symbols + dog + frame + scene + atlases + parcalar.json (from art/cut)
#   python art/build.py all        cut + game
# Stages live in build_*.py next to this file so each can be re-run alone.
import os, sys, json
import numpy as np
from PIL import Image
from keylib import key_green, key_black, comps, take, trim

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'gen', 'raw')
CUT = os.path.join(HERE, 'cut')
BOXES = {}                                                     # "page/name" -> source box on the raw sheet


def save(page, name, im, box):
    d = os.path.join(CUT, page); os.makedirs(d, exist_ok=True)
    im.save(os.path.join(d, name + '.png'))
    BOXES[page + '/' + name] = [int(v) for v in box]


def grid_cut(page, cols, rows, names, split=(), min_area=120, join=4):
    """Every connected part goes to the grid cell that holds its centre; parts of one cell are one sprite unless the cell is in `split`."""
    im = Image.open(os.path.join(RAW, page + '.png'))
    k = key_green(im)
    cs, lab = comps(k, min_area=min_area, join=join)
    W, H = k.size
    cells = {}
    for c in cs:
        cells.setdefault((min(rows - 1, int(c['cy'] * rows / H)), min(cols - 1, int(c['cx'] * cols / W))), []).append(c)
    for (r, cidx), items in sorted(cells.items()):
        nm = names[r * cols + cidx]
        if nm is None:
            continue
        if nm in split:
            for i, c in enumerate(sorted(items, key=lambda c: (c['cx']))):
                if c['area'] < 1500:
                    continue
                s, box = take(k, lab, [c]); save(page, '%s%d' % (nm, i + 1), s, box)
        else:
            s, box = take(k, lab, items); save(page, nm, s, box)
    return k


def rows_cut(page, row_names, min_area=600, join=3, y_gap=40):
    """Sheets laid out in loose rows: cluster parts by their vertical centre, name them left to right inside each row."""
    im = Image.open(os.path.join(RAW, page + '.png'))
    k = key_green(im)
    cs, lab = comps(k, min_area=min_area, join=join)
    cs.sort(key=lambda c: c['cy'])
    rows, cur = [], [cs[0]]
    for c in cs[1:]:
        if c['cy'] - np.mean([q['cy'] for q in cur]) > y_gap:
            rows.append(cur); cur = [c]
        else:
            cur.append(c)
    rows.append(cur)
    if len(rows) != len(row_names):
        print('  !', page, 'found', len(rows), 'rows, expected', len(row_names), [len(r) for r in rows])
    for r, names in zip(rows, row_names):
        r.sort(key=lambda c: c['cx'])
        if len(r) != len(names):
            print('  !', page, 'row has', len(r), 'parts, expected', len(names), names[0])
        for c, nm in zip(r, names):
            s, box = take(k, lab, [c]); save(page, nm, s, box)
    return k


def main_cut(page, main, others, min_area=3000, join=6):
    """One big object plus a column of small ones: the largest part is `main`, the rest are named top to bottom."""
    k = key_green(Image.open(os.path.join(RAW, page + '.png')))
    cs, lab = comps(k, min_area=min_area, join=join)
    s, box = take(k, lab, [cs[0]]); save(page, main, s, box)
    rest = sorted(cs[1:], key=lambda c: c['cy'])
    if len(rest) != len(others):
        print('  !', page, 'has', len(rest), 'small parts, expected', len(others))
    for c, nm in zip(rest, others):
        s, box = take(k, lab, [c]); save(page, nm, s, box)


def cut_fx():
    names = ['bite', 'crumbs', 'ember', 'rays', 'ring', 'wisp', 'dust', 'drool', 'column', 'flame']
    im = Image.open(os.path.join(RAW, 'fx.png')).convert('RGB')
    W, H = im.size
    for i, nm in enumerate(names):
        c, r = i % 5, i // 5
        cell = im.crop((c * W // 5, r * H // 2, (c + 1) * W // 5, (r + 1) * H // 2))
        k = key_black(cell)
        # a glow has no hard border: fade the outer 10 px of the cell so no rectangular edge can survive
        a = np.asarray(k).copy(); h, w = a.shape[:2]
        yy, xx = np.mgrid[0:h, 0:w]
        edge = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy))
        a[..., 3] = (a[..., 3] * np.clip(edge / 10.0, 0, 1)).astype(np.uint8)
        k = Image.fromarray(a, 'RGBA')
        t, box = trim(k, thr=6)
        save('fx', nm, t, (c * W // 5 + box[0], r * H // 2 + box[1], c * W // 5 + box[2], r * H // 2 + box[3]))


def round_paw_stub(cap=0.27):
    """The paw sheet ends its wrist in a straight cut. That end shows above the shoulder mass, so it gets a round cap here (K4 fix)."""
    p = os.path.join(CUT, 'm3', 'paw.png')
    a = np.asarray(Image.open(p)).copy()
    h, w = a.shape[:2]; c = int(h * cap)
    xs = np.nonzero(a[c, :, 3] > 128)[0]
    cx, rx = (xs.min() + xs.max()) / 2, (xs.max() - xs.min()) / 2 + 1
    yy, xx = np.mgrid[0:c, 0:w]
    lim = rx * np.sqrt(np.clip(1 - ((c - yy) / c) ** 2, 0, 1))
    soft = np.clip(lim - np.abs(xx - cx) + 0.5, 0, 1)
    a[:c, :, 3] = (a[:c, :, 3] * soft).astype(np.uint8)
    Image.fromarray(a, 'RGBA').save(p)


def cut_all():
    grid_cut('s1', 4, 3, ['L1', 'L2', 'L3', 'L4', 'L5', 'H1', 'H2', 'H3', 'H4', 'W', 'S', 'B1'])
    grid_cut('s2', 4, 3, ['H1_body', 'H1_crest', 'H4_cage', 'H4_flame', 'H2_body', 'H2_coin', 'H3_body', 'S_bowl', 'S_steak', 'B2', 'B3', 'B4'], split=('H2_coin',))
    rows_cut('m1', [['snarl_head', 'chomp_head', 'snooze_head'], ['snarl_jaw', 'chomp_jaw', 'snooze_jaw']], y_gap=150)
    rows_cut('m2', [['snarl_earL', 'snarl_earR', 'chomp_earL', 'chomp_earR', 'snooze_earL', 'snooze_earR'],
                    ['snarl_collar', 'chomp_collar', 'snooze_collar'],
                    ['snarl_iris', 'chomp_iris', 'snooze_iris', 'snarl_lid', 'chomp_lid', 'snooze_lid'],
                    ['snarl_browL', 'snarl_browR', 'chomp_browL', 'chomp_browR', 'snooze_browL', 'snooze_browR'],
                    ['snarl_tongue', 'chomp_tongue', 'snooze_tongue', 'tag', 'link']], y_gap=55)
    rows_cut('m3', [['body'], ['neck', 'paw', 'toe1', 'toe2', 'toe3', 'toe4', 'tail']], y_gap=150)
    grid_cut('props', 5, 2, ['pillar', 'bonebowl', 'rocks', 'stalagmites', 'chainlink', 'bell', 'chest', 'brokenlink', 'emptybowl', 'pawmedal'], split=('chainlink',))
    main_cut('frame', 'frame', ['plaque_bone', 'plaque_bar', 'plaque_bowl'])
    main_cut('logo', 'logo', ['title_dinner', 'title_frenzy', 'title_leash', 'title_bite'])
    cut_fx()
    round_paw_stub()
    json.dump(BOXES, open(os.path.join(CUT, 'boxes.json'), 'w'), indent=0)
    for k, v in BOXES.items():
        print(k, v, (v[2] - v[0], v[3] - v[1]))


if __name__ == '__main__':
    st = sys.argv[1:] or ['all']
    if 'cut' in st or 'all' in st:
        cut_all()
    if 'game' in st or 'all' in st:                            # symbols + dog + frame + scene + atlases + parcalar.json
        import build_game
        build_game.run([])
