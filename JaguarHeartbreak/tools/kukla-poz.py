#!/usr/bin/env python
"""Offline jaguar pose preview (no browser): the same parent-tree maths as game/sahne/kukla.js, the real part art.
   python tools/kukla-poz.py poses.json out.png [--renk]
   poses.json: [ { "ad": "label", "poz": { "<part>": rotDeg, ..., "_root": [dx, dy, rotDeg] }, "goster": ["kas_sol", ...] } ]
   Rotations are absolute part angles (as in art/parcalar.json pozlar; missing = 0 = as painted). A grey line marks the floor
   under the standing (durus) feet; --renk tints the limbs (arms red/orange, legs blue/cyan, tail green) to count them.     """
import json, math, os, sys
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(__file__), '..')
DEF = json.load(open(os.path.join(ROOT, 'game', 'assets', 'maskot.json'), encoding='utf8'))
ATL = json.load(open(os.path.join(ROOT, 'game', 'assets', 'art', 'maskot.json'), encoding='utf8'))
SHEET = Image.open(os.path.join(ROOT, 'game', 'assets', 'art', 'maskot.webp')).convert('RGBA')
RENK = {'kol_on_ust': (255, 48, 48), 'kol_on_alt': (255, 144, 144), 'omuz_on': (255, 48, 48), 'kol_arka_ust': (255, 136, 0), 'kol_arka_alt': (255, 192, 96),
        'bacak_on_ust': (32, 96, 255), 'bacak_on_alt': (128, 160, 255), 'bacak_arka_ust': (0, 192, 208), 'bacak_arka_alt': (128, 255, 255),
        'kuyruk1': (32, 192, 64), 'kuyruk2': (96, 224, 96), 'kuyruk3': (160, 255, 160)}
K = float(os.environ.get("POZ_K", "1"))                                   # preview px per design px


OLC = {}
TEX = {}
GIZLE = set()


def ciz(poz, goster, renk):
    parts = [p for p in DEF['parts'] if not p.get('aux')]
    by = {p['name']: p for p in parts}
    W = {}

    def mat(n):
        if n in W: return W[n]
        p = by[n]
        if p.get('parent'): pa = mat(p['parent'])
        else:
            r = poz.get('_root', [0, 0, 0]); pa = (1, 0, 0, 1, r[0], r[1])
        a, b, c, d, tx, ty = pa
        rot = poz.get(n, 0) if n != 'govde' else poz.get('_root', [0, 0, 0])[2]
        x, y = p.get('x', 0), p.get('y', 0)
        if n == 'govde' and not p.get('parent'): x, y = 0, 0
        cs, sn = math.cos(math.radians(rot)), math.sin(math.radians(rot))
        sx, sy = p.get('sx', 1), p.get('sy', 1)
        if n in OLC: sx, sy = OLC[n]
        la, lb, lc, ld = cs * sx, sn * sx, -sn * sy, cs * sy
        W[n] = (a * la + c * lb, b * la + d * lb, a * lc + c * ld, b * lc + d * ld, a * x + c * y + tx, b * x + d * y + ty)
        return W[n]
    img = Image.new('RGBA', (int(420 * K), int(460 * K)), (60, 66, 86, 255))
    ox, oy = 210 * K, 230 * K
    dr = ImageDraw.Draw(img)
    dr.line([(0, oy + 149 * K), (img.width, oy + 149 * K)], fill=(150, 150, 150, 255), width=2)
    for p in sorted(parts, key=lambda q: q['z']):
        n = p['name']
        if (p.get('hide') or p.get('visible') is False) and n not in goster: continue
        if n in GIZLE: continue
        tf = os.path.join(ROOT, 'game', 'assets', 'art', 'maskot', p.get('tex', n) + '.webp')
        if p.get('tex', n) != n and os.path.exists(tf): src = Image.open(tf).convert('RGBA')      # a part painted outside the atlas
        elif n not in ATL: continue
        else:
            x0, y0, w0, h0 = ATL[n]
            src = SHEET.crop((x0, y0, x0 + w0, y0 + h0))
        if n in TEX: src = Image.open(os.path.join(ROOT, TEX[n])).convert('RGBA')
        fx, fy = OLC.get(n, (p.get('sx', 1), p.get('sy', 1)))
        spr = src.resize((max(1, int(p['size'][0] * K * abs(fx))), max(1, int(p['size'][1] * K * abs(fy)))), Image.LANCZOS)
        if renk and n in RENK:
            col = Image.new('RGBA', spr.size, RENK[n] + (255,)); col.putalpha(spr.split()[3]); spr = Image.blend(spr, col, 0.55)
        a, b, c, d, tx, ty = mat(n)
        rot = math.degrees(math.atan2(b, a))
        pvx, pvy = p['pivot'][0] * spr.width, p['pivot'][1] * spr.height
        # rotate about the pivot: pad the sprite so the pivot is the centre
        pw = int(2 * max(pvx, spr.width - pvx)) + 2; ph = int(2 * max(pvy, spr.height - pvy)) + 2
        pad = Image.new('RGBA', (pw, ph), (0, 0, 0, 0)); pad.paste(spr, (int(pw / 2 - pvx), int(ph / 2 - pvy)))
        pr = pad.rotate(-rot, resample=Image.BICUBIC, expand=True)
        cx, cy = ox + (tx + DEF['base'][0] * 0) * K, oy + ty * K
        img.alpha_composite(pr, (int(cx - pr.width / 2), int(cy - pr.height / 2)))
    return img, W


def main():
    poses = json.load(open(sys.argv[1], encoding='utf8')); out = sys.argv[2]; renk = '--renk' in sys.argv
    tiles = []
    for q in poses:
        OLC.clear(); OLC.update(q.get('olcek', {})); TEX.clear(); TEX.update(q.get('tex', {})); GIZLE.clear(); GIZLE.update(q.get('gizle', []))
        im, W = ciz(q['poz'], q.get('goster', []), renk)
        if q.get('kirp'): im = im.crop(tuple(int(v * K) for v in q['kirp'])).resize((im.width, im.height))
        ayak = []
        for n in ('bacak_on_alt', 'bacak_arka_alt'):
            pp = next(x for x in DEF['parts'] if x['name'] == n); a_, b_, c_, d_, tx, ty = W[n]
            lx, ly = (0.5 - pp['pivot'][0]) * pp['size'][0], (0.97 - pp['pivot'][1]) * pp['size'][1]
            ayak.append((round(a_ * lx + c_ * ly + tx, 1), round(b_ * lx + d_ * ly + ty, 1)))
        print(q['ad'], 'ayak', ayak)
        ImageDraw.Draw(im).text((8, 8), q['ad'], fill=(255, 255, 255, 255))
        tiles.append(im)
    cols = min(4, len(tiles)); rows = (len(tiles) + cols - 1) // cols
    sh = Image.new('RGB', (cols * tiles[0].width, rows * tiles[0].height), 'black')
    for i, t in enumerate(tiles): sh.paste(t.convert('RGB'), ((i % cols) * t.width, (i // cols) * t.height))
    sh.save(out, quality=85)
    print(out, sh.size)


if __name__ == '__main__':
    main()
