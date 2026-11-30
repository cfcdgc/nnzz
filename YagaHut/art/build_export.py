"""Export stage of the Bonelegs art build: cut sprites -> rigid cut-out actors (symbols, lantern, hut) -> game/assets + parcalar.json.

Coordinates. Every actor has a design box (symbols 256x256, lantern 160x460, hut and scene 1280x720) with the origin at its
TOP-LEFT here. parcalar.json gives for each part: `abs` (pivot in that top-left space), and `x`,`y` in the kukla.js convention
(pivot relative to the parent's pivot, or to the box CENTRE for root-level parts; +y down; `rot` degrees, clockwise positive).
Nothing is ever bent: parts are rigid sprites; a moving part's root is drawn longer and sits under the part that covers it.
"""
import json, math, os
import numpy as np
from PIL import Image, ImageOps, ImageDraw, ImageFilter
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
CUTS = os.path.join(HERE, 'cuts')
GAME = os.path.normpath(os.path.join(HERE, '..', 'game', 'assets'))
FLOOR = (21, 16, 26)                       # board floor colour #15101a (TASARIM section 3)
CELL, BX, BY = 100, 390, 92                # 16:9 board: 5x5 square cells of 100 px, top-left of the grid
_cuts = json.load(open(os.path.join(CUTS, 'cuts.json')))['cuts']


def L(name):
    return Image.open(os.path.join(CUTS, name + '.png')).convert('RGBA')


def rs(im, w, h=None):
    """Premultiplied resize (no dark fringes)."""
    if h is None:
        h = im.height * w / im.width
    w, h = max(1, int(round(w))), max(1, int(round(h)))
    return im.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA')


def arr(im):
    return np.asarray(im).astype(np.float32)


def hsv(a):
    r, g, b = a[..., 0] / 255, a[..., 1] / 255, a[..., 2] / 255
    mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b); d = mx - mn
    dd = np.where(d > 1e-6, d, 1)
    h = np.where(mx == r, ((g - b) / dd) % 6, np.where(mx == g, (b - r) / dd + 2, (r - g) / dd + 4)) * 60
    return np.where(d > 1e-6, h, 0), np.where(mx > 0, d / np.maximum(mx, 1e-6), 0), mx


def biggest(mask, minarea=40):
    lab, n = ndi.label(mask)
    if not n:
        return None
    ar = ndi.sum(mask, lab, np.arange(1, n + 1))
    i = int(ar.argmax())
    if ar[i] < minarea:
        return None
    m = lab == i + 1
    ys, xs = np.where(m)
    return dict(mask=m, cx=float(xs.mean()), cy=float(ys.mean()), box=(int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1), area=int(ar[i]))


def punch(im, mask, feather=1.2):
    """Front piece of a hollow object: the opening `mask` becomes transparent so an inner part can rise through it."""
    a = arr(im).copy()
    m = ndi.gaussian_filter(mask.astype(np.float32), feather)
    a[..., 3] *= (1 - np.clip(m * 1.6, 0, 1))
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


def rotated(im, pivot_px, rot):
    """Rotate `im` about pivot_px by `rot` degrees (clockwise positive). Returns (image, pivot inside it)."""
    if not rot:
        return im, pivot_px
    px, py = pivot_px
    r = int(math.ceil(max(math.hypot(px, py), math.hypot(im.width - px, py), math.hypot(px, im.height - py), math.hypot(im.width - px, im.height - py)))) + 2
    pad = Image.new('RGBA', (2 * r, 2 * r), (0, 0, 0, 0))
    pad.paste(im, (int(round(r - px)), int(round(r - py))))
    out = pad.convert('RGBa').rotate(-rot, resample=Image.BICUBIC, center=(r, r)).convert('RGBA')
    return out, (r, r)


def recolor(im, h0, h1, shift=0.0, to=None, sat=1.0, val=1.0, smin=0.0):
    """Selective recolour of the hues h0..h1 (degrees): shift them, or move them onto `to`; scale saturation / value.
    Used for the K4 palette fix (GORSEL-KURALLAR 6.4: one warm brown-gold tone must not carry the screen)."""
    a = arr(im)
    h, s, v = hsv(a)
    w = smooth_step(h, h0 - 6, h0 + 2) * (1 - smooth_step(h, h1 - 2, h1 + 6)) * (s >= smin)
    hn = (to + (h - (h0 + h1) / 2) * 0.35) if to is not None else h + shift
    h2 = (h + (hn - h) * w) % 360
    s2 = np.clip(s * (1 + (sat - 1) * w), 0, 1)
    v2 = np.clip(v * (1 + (val - 1) * w), 0, 1)
    c = v2 * s2
    hp = h2 / 60.0
    x = c * (1 - np.abs(hp % 2 - 1))
    z = np.zeros_like(c)
    idx = np.floor(hp).astype(int) % 6
    r = np.choose(idx, [c, x, z, z, x, c]); g = np.choose(idx, [x, c, c, x, z, z]); b = np.choose(idx, [z, z, x, c, c, x])
    m = v2 - c
    out = np.dstack([(r + m) * 255, (g + m) * 255, (b + m) * 255, a[..., 3]])
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGBA')


def smooth_step(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


class Actor:
    """A rigid cut-out figure. Parts are added in WORKING units; finish() maps them into the design box."""

    def __init__(self, name, size, group):
        self.name, self.size, self.group, self.parts, self.meta = name, size, group, [], {}

    def add(self, name, im, x=None, y=None, cx=None, cy=None, w=None, pivot=(0.5, 0.5), z=0, parent=None, rot=0, flip=False,
            hide=False, aux=False, src=None, note=None, body=True, blend=None, share=None):
        hi = im
        if w is not None:
            im = rs(im, w)
        if flip:
            im = ImageOps.mirror(im)
        if cx is not None:
            x = cx - im.width / 2
        if cy is not None:
            y = cy - im.height / 2
        self.parts.append(dict(name=name, im=im, hi=hi, x=float(x), y=float(y), pivot=pivot, z=z, parent=parent, rot=rot, flip=flip, hide=hide,
                               aux=aux, src=src, note=note, body=body and not hide and not aux, blend=blend, share=share))
        return self.parts[-1]

    def bbox(self, only_body=True):
        b = [1e9, 1e9, -1e9, -1e9]
        for p in self.parts:
            if only_body and not p['body']:
                continue
            a = np.asarray(p['im'])[..., 3] > 24
            ys, xs = np.where(a)
            b = [min(b[0], p['x'] + xs.min()), min(b[1], p['y'] + ys.min()), max(b[2], p['x'] + xs.max() + 1), max(b[3], p['y'] + ys.max() + 1)]
        return b

    def fit(self, fill):
        """Scale and centre the working layout so the long side of the visible body is `fill` of the box."""
        b = self.bbox()
        k = fill * max(self.size) / max(b[2] - b[0], b[3] - b[1])
        ox = (self.size[0] - (b[2] - b[0]) * k) / 2 - b[0] * k
        oy = (self.size[1] - (b[3] - b[1]) * k) / 2 - b[1] * k
        for p in self.parts:
            p['im'] = rs(p['im'], p['im'].width * k, p['im'].height * k)
            p['x'], p['y'] = p['x'] * k + ox, p['y'] * k + oy
        self.meta['fill'] = fill
        return self

    def render(self, show_hidden=False, pose=None, scale=1.0, size=None, off=(0, 0)):
        """Rest-pose composite (PIL). pose = {part: dict(rot=, dx=, dy=, sy=)} for a test pose."""
        W, H = size or self.size
        out = Image.new('RGBA', (int(round(W * scale)), int(round(H * scale))), (0, 0, 0, 0))
        byn = {p['name']: p for p in self.parts}
        for p in sorted(self.parts, key=lambda q: q['z']):
            ps = (pose or {}).get(p['name'], {})
            if p['hide'] and not show_hidden and p['name'] not in (pose or {}):
                continue
            im = p['im']
            pv = (p['pivot'][0] * im.width, p['pivot'][1] * im.height)
            ax, ay = p['x'] + pv[0], p['y'] + pv[1]
            rot = p['rot'] + ps.get('rot', 0)
            # a child follows its parent's test rotation rigidly
            par = byn.get(p['parent']) if p['parent'] else None
            while par is not None:
                pp = (pose or {}).get(par['name'], {})
                if pp:
                    qx, qy = par['x'] + par['pivot'][0] * par['im'].width, par['y'] + par['pivot'][1] * par['im'].height
                    t = math.radians(pp.get('rot', 0))
                    dx, dy = ax - qx, ay - qy
                    ax, ay = qx + dx * math.cos(t) - dy * math.sin(t) + pp.get('dx', 0), qy + dx * math.sin(t) + dy * math.cos(t) + pp.get('dy', 0)
                    rot += pp.get('rot', 0)
                par = byn.get(par['parent']) if par['parent'] else None
            ax += ps.get('dx', 0); ay += ps.get('dy', 0)
            if ps.get('sy') is not None or ps.get('sx') is not None:
                nw, nh = max(1, im.width * ps.get('sx', 1)), max(1, im.height * ps.get('sy', 1))
                im = rs(im, nw, nh); pv = (p['pivot'][0] * im.width, p['pivot'][1] * im.height)
            if scale != 1.0:
                im = rs(im, im.width * scale, im.height * scale); pv = (pv[0] * scale, pv[1] * scale)
            im, pv = rotated(im, pv, rot)
            layer = Image.new('RGBA', out.size, (0, 0, 0, 0))
            layer.paste(im, (int(round((ax + off[0]) * scale - pv[0])), int(round((ay + off[1]) * scale - pv[1]))))
            out = Image.alpha_composite(out, layer)
        return out

    def describe(self, atlas, ts=1.0):
        byn = {p['name']: p for p in self.parts}
        W, H = self.size
        out = []

        def world(p):
            """Rest world matrix exactly as kukla.js builds it: T(pivot) * R(rot) * S(sx, 1)."""
            im = p['im']
            ax, ay = p['x'] + p['pivot'][0] * im.width, p['y'] + p['pivot'][1] * im.height
            t = math.radians(p['rot']); sxx = -1 if p['flip'] else 1
            return np.array([[math.cos(t) * sxx, -math.sin(t), ax], [math.sin(t) * sxx, math.cos(t), ay], [0, 0, 1]])

        for p in sorted(self.parts, key=lambda q: q['z']):
            im = p['im']
            pv = (p['pivot'][0] * im.width, p['pivot'][1] * im.height)
            ax, ay = p['x'] + pv[0], p['y'] + pv[1]
            par = byn.get(p['parent']) if p['parent'] else None
            Mw = world(p)
            Ml = Mw if par is None else np.linalg.inv(world(par)) @ Mw
            lsx = -1 if np.linalg.det(Ml[:2, :2]) < 0 else 1
            lrot = math.degrees(math.atan2(-Ml[0, 1], Ml[1, 1]))
            lx, ly = (Ml[0, 2] - W / 2, Ml[1, 2] - H / 2) if par is None else (Ml[0, 2], Ml[1, 2])
            key = self.group + '/' + (p['share'] or (self.name + '_' + p['name']))
            d = dict(name=p['name'], tex=key, atlas=self.group, size=[im.width, im.height], pivot=[round(p['pivot'][0], 4), round(p['pivot'][1], 4)],
                     pivotPx=[round(pv[0], 1), round(pv[1], 1)], parent=p['parent'], z=p['z'], x=round(lx, 1), y=round(ly, 1), rot=round(lrot, 2),
                     abs=[round(ax, 1), round(ay, 1)], rotAbs=p['rot'])
            if lsx < 0:
                d['sx'] = -1
            if p.get('sx_rest'):
                d['sx'] = p['sx_rest']; d['size'] = [p['round'].width, p['round'].height]
                d['pivotPx'] = [round(p['pivot'][0] * p['round'].width, 1), round(p['pivot'][1] * p['round'].height, 1)]
            if p['flip']:
                d['pivot'] = [round(1 - p['pivot'][0], 4), round(p['pivot'][1], 4)]
                d['pivotPx'] = [round(im.width - pv[0], 1), round(pv[1], 1)]
                d['mirrored'] = True
                d['note_flip'] = 'drawn mirrored in the rest pose; the texture is stored unmirrored (shared with the left side) and pivot is in texture space. '                                  'The mirror comes from sx = -1 on this part or on its parent chain'
            if p['hide']:
                d['hide'] = True
            if p['aux']:
                d['aux'] = True
            if p['blend']:
                d['blend'] = p['blend']
            if p['src']:
                d['src'] = dict(sheet=p['src'].split('/')[0], sprite=p['src'].split('/')[1], box=_cuts.get(p['src'], {}).get('box'))
            if p['note']:
                d['note'] = p['note']
            out.append(d)
            if p.get('sx_rest'):
                tex = p['round']
            elif ts > 1.0 and p['hi'].width > im.width:
                tex = rs(p['hi'], min(p['hi'].width, im.width * ts))          # sharper texture for large screens; `size` stays in design px
            else:
                tex = ImageOps.mirror(im) if p['flip'] else im
            d['texSize'] = [tex.width, tex.height]
            d['texScale'] = round(tex.width / d['size'][0], 3)
            atlas.setdefault(self.group, {})[key.split('/', 1)[1]] = tex
        return dict(size=list(self.size), parts=out, **self.meta)


# ----------------------------------------------------------------------------------------------------------- symbols
def detect_blob(im, fn, region=None, it=1):
    a = arr(im); h, s, v = hsv(a); al = a[..., 3] > 128
    yy, xx = np.indices(al.shape)
    m = al & fn(h, s, v, xx / al.shape[1], yy / al.shape[0])
    return biggest(ndi.binary_opening(m, iterations=it))


def build_symbols():
    A = {}
    S1, S2, S3, F1, FX = 's1_semboller/', 's2_ozel/', 's3_parcalar/', 'f1_fenerler/', 'fx1_efekt/'

    def simple(sid, fill, base=None):
        a = Actor(sid, (256, 256), 'sym')
        b = L(S1 + (base or sid))
        a.add('body', b, x=0, y=0, pivot=(0.5, 1.0), z=2, src=S1 + (base or sid))
        return a, b

    # --- lows: lacquered wood letters. One rigid piece each; life comes from a small second part.
    a, b = simple('L1', 0.90)
    hole = biggest(ndi.binary_fill_holes(np.asarray(b)[..., 3] > 128) & ~(np.asarray(b)[..., 3] > 128))
    a.add('glow', L(FX + 'ring'), cx=hole['cx'], cy=hole['cy'], w=(hole['box'][2] - hole['box'][0]) * 1.5, z=1, parent='body', hide=True, aux=True,
          blend='add', src=FX + 'ring', share='fx_ring', note='ember ring that grows out of the counter of the 0 on a win')
    a.meta['note'] = 'the digits touch on the sheet, so 1 and 0 are one rigid piece (a straight cut would show)'
    A['L1'] = a.fit(0.90)

    a, b = simple('L2', 0.88)
    al = np.asarray(b)[..., 3] > 128
    ys, xs = np.where(al[:, :int(b.width * 0.55)])
    by = ys.max(); bx = xs[ys >= by - 3].mean()
    a.add('drop', L(S2 + 'L2_drop'), cx=bx, cy=by - 6, w=34, pivot=(0.5, 0.05), z=1, parent='body', src=S2 + 'L2_drop',
          note='hangs under the hook: its upper half is hidden behind the letter; stretches (sy) and falls on a win')
    A['L2'] = a.fit(0.88)

    a, b = simple('L3', 0.88)
    al = np.asarray(b)[..., 3] > 128
    hole = biggest(ndi.binary_fill_holes(al) & ~al)
    hw = hole['box'][2] - hole['box'][0]
    a.add('eye', L(S2 + 'L3_eye'), cx=hole['cx'], cy=hole['cy'], w=hw * 1.34, z=1, parent='body', src=S2 + 'L3_eye',
          note='peeks through the counter of the Q from behind; blink = sy of this part')
    A['L3'] = a.fit(0.88)

    a, b = simple('L4', 0.88)
    a.meta['note'] = 'single rigid piece (arms are not separate); sparks come from the fx atlas'
    A['L4'] = a.fit(0.88)

    a, b = simple('L5', 0.88)
    rec = detect_blob(b, lambda h, s, v, fx, fy: (v < 0.64) & (fx > 0.3) & (fx < 0.7) & (fy > 0.35) & (fy < 0.75))
    a.add('flame', L(F1 + 'flame_s'), cx=rec['cx'], cy=rec['box'][3] - (rec['box'][3] - rec['box'][1]) * 0.62, w=(rec['box'][2] - rec['box'][0]) * 0.92,
          pivot=(0.5, 0.96), z=3, parent='body', src=F1 + 'flame_s', share='flame_s', body=False,
          note='burns inside the dark triangular recess of the A; grows by sy from its base')
    A['L5'] = a.fit(0.88)

    # --- H5 goose: the painted beak is the upper beak; a separate lower jaw swings out from under it
    a, b = simple('H5', 0.92)
    a.parts[0]['z'] = 3
    eye = detect_blob(b, lambda h, s, v, fx, fy: (h > 30) & (h < 62) & (s > 0.55) & (v > 0.7) & (fy < 0.45))
    beak = detect_blob(b, lambda h, s, v, fx, fy: (h > 12) & (h < 40) & (s > 0.7) & (v > 0.6) & (fy < 0.62))
    x0, y0, x1, y1 = beak['box']
    hx, hy = x0 + (x1 - x0) * 0.16, y0 + (y1 - y0) * 0.55
    jaw = L(S3 + 'H5_jaw')
    a.add('jaw', jaw, x=hx - 0.08 * (x1 - x0) * 0.86, y=hy - 0.22 * (x1 - x0) * 0.86 * jaw.height / jaw.width, w=(x1 - x0) * 0.86, pivot=(0.08, 0.22), z=1, parent='body',
          src=S3 + 'H5_jaw', note='lower beak; hidden behind the painted beak at rest, hinge = pivot, opens with rot +8..+24')
    tg = L(S3 + 'H5_tongue')
    a.add('tongue', tg, x=hx + 4, y=hy - 6, w=(x1 - x0) * 0.62, pivot=(0.04, 0.5), z=0, parent='body', src=S3 + 'H5_tongue',
          note='behind the jaw; flick with sx and a small rot')
    if eye:
        ew = (eye['box'][2] - eye['box'][0])
        a.add('lid', L(S3 + 'H5_lid'), cx=eye['cx'], cy=eye['cy'] - ew * 0.25, w=ew * 2.3, pivot=(0.5, 0.0), z=4, parent='body', hide=True, src=S3 + 'H5_lid',
              note='feathered eyelid; blink = show + sy 0.4->1')
    a.add('feather', L(S3 + 'H5_feather'), cx=b.width * 0.35, cy=b.height * 0.55, w=70, z=5, parent=None, hide=True, aux=True, src=S3 + 'H5_feather',
          share='H5_feather', note='loose feather for the win clip (two instances fall straight down)')
    A['H5'] = a.fit(0.92)

    # --- H4 cauldron
    a, b = simple('H4', 0.92)
    brew = detect_blob(b, lambda h, s, v, fx, fy: (h > 70) & (h < 130) & (s > 0.5) & (v > 0.5) & (fy < 0.4))
    x0, y0, x1, y1 = brew['box']; bw = x1 - x0
    for i, (fx_, fy_, sz) in enumerate([(0.22, 0.45, 0.17), (0.52, 0.3, 0.22), (0.8, 0.5, 0.15)]):
        a.add('bubble%d' % (i + 1), L(S3 + 'H4_bubble'), cx=x0 + bw * fx_, cy=y0 + (y1 - y0) * fy_, w=bw * sz, pivot=(0.5, 0.9), z=3, parent='body', hide=True, aux=True,
              src=S3 + 'H4_bubble', share='H4_bubble', note='grows from its base on the brew surface, then pops (three phases)')
    a.add('foam', L(S3 + 'H4_foam'), cx=x0 + bw * 0.5, y=y0 + (y1 - y0) * 0.55, w=bw * 0.86, pivot=(0.5, 0.04), z=3, parent='body', hide=True, src=S3 + 'H4_foam',
          note='pours over the gold rim: sy 0->1 from its top edge')
    st = L(S3 + 'H4_steam')
    a.add('steam', st, cx=x0 + bw * 0.5, y=y0 - bw * 0.36, w=bw * 0.5, pivot=(0.5, 1.0), z=4, parent=None, hide=True, aux=True, src=S3 + 'H4_steam',
          note='skull-shaped steam; rises by y -30% and grows')
    a.add('drop', L(S3 + 'H4_drop'), cx=x0 + bw * 0.9, cy=y1, w=bw * 0.1, pivot=(0.5, 0.1), z=4, parent='body', hide=True, aux=True, src=S3 + 'H4_drop')
    A['H4'] = a.fit(0.92)

    # --- H3 egg: built from the separate cap and base (the whole egg on sheet 1 was the model for them)
    a = Actor('H3', (256, 256), 'sym')
    base, cap = L(S3 + 'H3_base'), L(S3 + 'H3_cap')
    glow = detect_blob(base, lambda h, s, v, fx, fy: (v > 0.93) & (s < 0.62) & (fy < 0.36))
    capw = base.width * 0.9
    caph = cap.height * capw / cap.width
    by0 = caph - 38
    a.add('glow', L(FX + 'rays'), cx=base.width / 2, cy=by0 + 30, w=base.width * 0.9, pivot=(0.5, 0.92), z=0, hide=True, aux=True, blend='add', src=FX + 'rays', share='fx_rays',
          note='light column behind the shell; sy 0->1 from the opening')
    a.add('base_back', base, x=0, y=by0, pivot=(0.5, 1.0), z=1, src=S3 + 'H3_base', share='H3_base', note='full lower shell with the glowing opening (back layer)')
    nd = L(S3 + 'H3_needle')
    a.add('needle', nd, cx=base.width / 2, y=by0 + 66, w=nd.width * 0.55, pivot=(0.5, 1.0), z=2, parent='base_back', hide=False, body=False, src=S3 + 'H3_needle',
          note='hidden inside the shell (behind base_front); rises by y on a win')
    a.add('base_front', punch(base, ndi.binary_dilation(glow['mask'], iterations=2)), x=0, y=by0, pivot=(0.5, 1.0), z=3, parent='base_back', src=S3 + 'H3_base',
          note='same shell with the opening cut away: the needle rises between back and front')
    a.add('cap', cap, cx=base.width / 2, y=0, w=capw, pivot=(0.5, 1.0), z=4, parent='base_back', src=S3 + 'H3_cap', note='top shell; lifts by y -14%, drops back with a tap')
    A['H3'] = a.fit(0.92)

    # --- H2 nesting doll: top half lifts, a smaller doll rises out of the bottom half, a gold one behind it
    a = Actor('H2', (256, 256), 'sym')
    bot, top = L(S3 + 'H2_bottom'), L(S3 + 'H2_top')
    ins = detect_blob(bot, lambda h, s, v, fx, fy: (v < 0.46) & (fy < 0.32) & (fx > 0.08) & (fx < 0.92))
    topw = bot.width * 1.04
    toph = top.height * topw / top.width
    by0 = toph - 46
    a.add('bottom_back', bot, x=0, y=by0, pivot=(0.5, 1.0), z=1, src=S3 + 'H2_bottom', share='H2_bottom')
    sm, gd = L(S3 + 'H2_small'), L(S3 + 'H2_gold')
    smw = bot.width * 0.6
    a.add('gold', gd, cx=bot.width / 2, y=by0 + bot.height - smw * 0.5 * gd.height / gd.width - 14, w=smw * 0.5, pivot=(0.5, 1.0), z=2, parent='small', hide=False, body=False, src=S3 + 'H2_gold',
          note='innermost doll: hidden behind the small doll, rises above its head')
    a.add('small', sm, cx=bot.width / 2, y=by0 + bot.height - smw * sm.height / sm.width - 9, w=smw, pivot=(0.5, 1.0), z=2.5, parent='bottom_back', hide=False, body=False, src=S3 + 'H2_small',
          note='inner doll: hidden behind top and bottom_front at rest, rises by y when the top lifts')
    a.add('bottom_front', punch(bot, ndi.binary_dilation(ins['mask'], iterations=2)), x=0, y=by0, pivot=(0.5, 1.0), z=3, parent='bottom_back', src=S3 + 'H2_bottom',
          note='bottom half with the hollow cut away')
    a.add('top', top, cx=bot.width / 2, y=0, w=topw, pivot=(0.5, 1.0), z=4, parent='bottom_back', src=S3 + 'H2_top', note='lifts by y -22% (never rotates)')
    A['H2'] = a.fit(0.92)

    # --- H1 cat
    a, b = simple('H1', 0.94)
    aa = arr(b); h, s, v = hsv(aa); al = aa[..., 3] > 128
    lab, n = ndi.label(ndi.binary_opening(al & (h > 35) & (h < 65) & (s > 0.6) & (v > 0.7), iterations=2))
    eyes = sorted([((lab == i).sum(), i) for i in range(1, n + 1)], reverse=True)[:2]
    eyes = sorted([ndi.center_of_mass(lab == i) + ((lab == i).sum(),) for _, i in eyes], key=lambda t: t[1])
    for side, (cy, cx, area) in zip('LR', eyes):
        r = math.sqrt(area / math.pi)
        a.add('eye' + side, L(S3 + 'H1_eye'), cx=cx, cy=cy, w=r * 2.3, z=3, parent='body', src=S3 + 'H1_eye', share='H1_eye',
              note='blank eyeball laid over the painted eye so the pupil can move and change shape')
        pu = L(S3 + 'H1_pupil')
        puw = r * 1.25
        slit = rs(pu, puw * 0.3, puw * pu.height / pu.width * 1.05)
        pp = a.add('pupil' + side, slit, cx=cx, cy=cy, z=4, parent='eye' + side, src=S3 + 'H1_pupil', share='H1_pupil',
                   note='round pupil texture squeezed to a slit by the rest sx 0.3; dilate = sx toward 1 (multiply by up to 3.3); look = x,y +-2')
        pp['sx_rest'] = 0.3; pp['round'] = rs(pu, puw, puw * pu.height / pu.width * 1.05)
        a.add('lid' + side, L(S3 + 'H1_lid'), cx=cx, y=cy - r * 1.3, w=r * 2.7, pivot=(0.5, 0.0), z=5, parent='body', hide=True, src=S3 + 'H1_lid', share='H1_lid',
              note='blink: show, sy 0.3->1 from the top edge')
    mcx = (eyes[0][1] + eyes[1][1]) / 2
    mcy = eyes[0][0] + (eyes[1][1] - eyes[0][1]) * 0.36
    a.add('mouth', L(S3 + 'H1_mouth'), cx=mcx, y=mcy, w=(eyes[1][1] - eyes[0][1]) * 0.78, pivot=(0.5, 0.06), z=5, parent='body', hide=True, src=S3 + 'H1_mouth',
          note='hissing mouth; opens with sy 0->1 from its top edge over the painted grin')
    A['H1'] = a.fit(0.94)

    # --- W wild mortar: assembled from body + pestle + ribbon; the pestle sits between the back and the punched front of the body
    a = Actor('W', (256, 256), 'sym')
    body, pes, rib = L(S2 + 'W_body'), L(S2 + 'W_pestle'), L(S2 + 'W_ribbon')
    mouth = detect_blob(body, lambda h, s, v, fx, fy: (v < 0.3) & (fy < 0.2))
    body = rs(body, body.width * 1.12, body.height * 0.94)             # a little squatter, closer to the complete symbol on the sheet
    mm = np.asarray(Image.fromarray((mouth['mask'] * 255).astype(np.uint8)).resize(body.size)) > 127
    a.add('body_back', body, x=0, y=0, pivot=(0.5, 1.0), z=1, src=S2 + 'W_body', share='W_body')
    ys, xs = np.where(mm)
    pw = body.width * 0.66
    ph = pes.height * pw / pes.width
    a.add('pestle', pes, x=xs.mean() - pw * 0.30, y=ys.mean() - ph * 0.60, w=pw, pivot=(0.14, 0.88), z=2, parent='body_back', src=S2 + 'W_pestle',
          note='bone pestle; its lower end is inside the mortar (behind body_front). Bob with y, small rot about the hidden end')
    a.add('body_front', punch(body, ndi.binary_dilation(mm, iterations=2)), x=0, y=0, pivot=(0.5, 1.0), z=3, parent='body_back', src=S2 + 'W_body')
    rw = body.width * 1.28
    a.add('ribbon', rib, cx=body.width / 2, cy=body.height * 0.60, w=rw, pivot=(0.5, 0.5), z=4, parent='body_back', src=S2 + 'W_ribbon',
          note='WILD banner; unrolls with sx 0->1 from its centre')
    A['W'] = a.fit(0.97)

    # --- S bonus window
    a = Actor('S', (256, 256), 'sym')
    ring, rays, rib, eyes_, hand = L(S2 + 'S_ring'), L(S2 + 'S_rays'), L(S2 + 'S_ribbon'), L(S2 + 'S_eyes'), L(S2 + 'S_hand')
    dk = detect_blob(ring, lambda h, s, v, fx, fy: (v < 0.22))
    cx, cy = dk['cx'], dk['cy']; rin = (dk['box'][2] - dk['box'][0]) / 2
    a.add('rays', rays, cx=cx, cy=cy, w=ring.width * 1.2, z=0, src=S2 + 'S_rays', note='sunburst behind the window; pulse by scale only, never rotate')
    a.add('ring', ring, x=0, y=0, pivot=(0.5, 0.5), z=2, src=S2 + 'S_ring')
    ea = np.asarray(eyes_)[..., 3] > 128
    lab, n = ndi.label(ea)
    order = sorted(range(1, n + 1), key=lambda i: -(lab == i).sum())[:2]
    order = sorted(order, key=lambda i: ndi.center_of_mass(lab == i)[1])
    ek = rin * 1.62 / eyes_.width
    for side, i in zip('LR', order):
        ys, xs = np.where(lab == i)
        e = eyes_.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
        ecx = cx + ((xs.min() + xs.max()) / 2 - eyes_.width / 2) * ek
        a.add('eye' + side, e, cx=ecx, cy=cy + rin * 0.06, w=e.width * ek, z=3, parent='ring', src=S2 + 'S_eyes',
              note='blink = sy toward 0.1; look = x,y +-3; grow on a win')
    rbw = ring.width * 1.12
    rbh = rib.height * rbw / rib.width
    rby = ring.height - rbh * 0.62
    hw = ring.width * 0.2
    hh = hand.height * hw / hand.width
    for side, sgn in (('L', -1), ('R', 1)):
        a.add('hand' + side, hand, cx=cx + sgn * rin * 0.9, y=rby + rbh * 0.5 - hh * 0.5 + 6, w=hw, pivot=(0.5, 1.0), z=3.5, flip=(sgn > 0), body=False, src=S2 + 'S_hand',
              share='S_hand', note='hidden behind the ribbon at rest; climbs up (y) and hooks its fingers over the ring on a win')
    a.add('ribbon', rib, cx=cx, y=rby, w=rbw, pivot=(0.5, 0.5), z=5, src=S2 + 'S_ribbon', note='BONUS banner; wave = three sy pulses')
    A['S'] = a.fit(0.97)

    a, b = simple('X', 0.95)
    a.meta['note'] = 'single piece: charred disc with the branded footprint; embers and smoke ring come from the fx atlas'
    A['X'] = a.fit(0.95)
    a, b = simple('We', 0.95)
    a.meta['note'] = 'single piece ember tile; grows from the cell floor with sy'
    A['We'] = a.fit(0.95)
    return A


# ----------------------------------------------------------------------------------------------------------- lantern
def build_lantern():
    F1 = 'f1_fenerler/'
    a = Actor('fener', (160, 460), 'fener')
    k = 96 / 258.0                                             # skull is 96 design px wide (7.5% of 1280)
    sk, jaw, st = L(F1 + 'skull'), L(F1 + 'jaw'), recolor(L(F1 + 'stakeA'), 8, 58, to=196, sat=0.42, val=1.06)
    skw, skh = sk.width * k, sk.height * k
    x0, y0 = (160 - skw) / 2, 78
    stw = st.width * k
    a.add('stake', st, cx=80, y=y0 + skh * 0.72, w=stw, pivot=(0.5, 0.0), z=0, src=F1 + 'stakeA', note='top end is hidden behind the skull; runs down to the ground')
    a.add('plaque', L(F1 + 'plaque'), cx=80, y=y0 + skh * 1.22, w=74, pivot=(0.5, 0.06), z=1, parent='stake', hide=True, src=F1 + 'plaque',
          note='optional hanging plaque for the painted multiplier digits (swings on a spring from its ropes)')
    a.add('jaw', jaw, cx=80, y=y0 + skh * 0.60, w=jaw.width * k, pivot=(0.5, 0.12), z=2, parent='skull', src=F1 + 'jaw',
          note='hinge ends are hidden behind the cheeks; "tak" = y +6 or rot about the hinge line')
    a.add('skull', sk, x=x0, y=y0, w=skw, pivot=(0.5, 0.95), z=3, parent='stake', src=F1 + 'skull')
    em = L(F1 + 'embers')
    a.add('embers', em, cx=80 + 0.2, cy=y0 + 121.5 * k, w=170 * k, z=4, parent='skull', src=F1 + 'embers', body=False,
          note='coals in the eye sockets: unlit = scale 0.45 and tint dark, lit = scale 1')
    for nm, w_, z_, dy in (('flame_s', 60, 5, 0.30), ('flame_b', 104, 5, 0.34), ('flame_g', 132, 5, 0.38)):
        f = L(F1 + nm)
        a.add(nm, f, cx=80, y=y0 + skh * dy - f.height * w_ / f.width, w=w_, pivot=(0.5, 0.97), z=z_, parent='skull', hide=True, src=F1 + nm, share=nm,
              note='flame stage standing on the cranium; grows with sy from its base (pivot)')
    return a


# ----------------------------------------------------------------------------------------------------------- hut
def slice9(im, box, tl, tt, tr, tb, iw, ih):
    """Resize a frame so its opening `box` becomes iw x ih and its four borders become tl/tt/tr/tb wide."""
    x0, y0, x1, y1 = box
    xs, ys = [0, x0, x1, im.width], [0, y0, y1, im.height]
    tw, th = [tl, iw, tr], [tt, ih, tb]
    out = Image.new('RGBA', (int(sum(tw)), int(sum(th))), (0, 0, 0, 0))
    oy = 0
    for r in range(3):
        ox = 0
        for c in range(3):
            piece = im.crop((xs[c], ys[r], xs[c + 1], ys[r + 1]))
            out.paste(rs(piece, tw[c], th[r]), (int(ox), int(oy)))
            ox += tw[c]
        oy += th[r]
    return out


def fix_foot(foot):
    """K4 repair: the painted foot has only two clawed front toes. A third (middle) toe is made from a copy of the left
    toe, turned to point straight down and laid BEHIND the other two, so the foot reads as three toes like the STOMP print."""
    a = arr(foot); h, s, v = hsv(a); al = a[..., 3] > 128
    W, H = foot.size
    # left toe = everything left of 46% and below 38% of the sprite
    box = (0, int(H * 0.40), int(W * 0.47), H)
    toe = foot.crop(box)
    m = Image.new('L', toe.size, 0)
    d = ImageDraw.Draw(m)
    d.polygon([(toe.width * 0.30, 0), (toe.width, 0), (toe.width, toe.height * 0.62), (toe.width * 0.72, toe.height), (0, toe.height), (0, toe.height * 0.30)], fill=255)
    m = m.filter(ImageFilter.GaussianBlur(6))
    ta = np.asarray(toe).copy(); ta[..., 3] = (ta[..., 3].astype(np.float32) * np.asarray(m) / 255).astype(np.uint8)
    toe = Image.fromarray(ta, 'RGBA')
    toe = rs(toe, toe.width * 0.86, toe.height * 0.86)
    toe, pv = rotated(toe, (toe.width * 0.8, toe.height * 0.15), -42)
    canvas = Image.new('RGBA', (W, H + 26), (0, 0, 0, 0))
    canvas.paste(toe, (int(W * 0.515 - pv[0]), int(H * 0.50 - pv[1])))
    front = Image.new('RGBA', canvas.size, (0, 0, 0, 0)); front.paste(foot, (0, 0))
    return Image.alpha_composite(canvas, front)


def build_hut(repair_foot=True, cols=5, rows=5, bx=BX, by=BY):
    """The hut = board frame + roof + two chicken legs. The frame is 9-sliced, so any grid size works (store tile uses 3x4)."""
    H1, H2 = 'h1_kulube/', 'h2_bacak/'
    a = Actor('kulube', (1280, 720), 'kulube')
    gw, gh, cxm = cols * CELL, rows * CELL, bx + cols * CELL / 2
    # frame: opening -> exactly the grid; side columns narrowed to 0.8, sill to 0.75 (GORSEL-KURALLAR: thin frame). Logs recoloured red-brown.
    fr = recolor(L(H1 + 'frame'), 10, 50, shift=-15, sat=1.04)
    dk = detect_blob(fr, lambda h, s, v, fx, fy: (v < 0.2), it=5)
    x0, y0, x1, y1 = dk['box']
    ins = 6
    box = (x0 + ins, y0 + ins, x1 - ins, y1 - ins)
    sx, sy = 5 * CELL / (box[2] - box[0]), 5 * CELL / (box[3] - box[1])
    tl, tr = round(box[0] * sx * 0.8), round((fr.width - box[2]) * sx * 0.8)
    tt, tb = round(box[1] * sy), round((fr.height - box[3]) * sy * 0.75)
    f9 = slice9(fr, box, tl, tt, tr, tb, gw, gh)
    fa = arr(f9)
    cy_, cx_ = tt + gh // 2, tl + gw // 2
    dist = np.sqrt(((fa[..., :3] - fa[cy_, cx_, :3]) ** 2).sum(-1))
    lab, _ = ndi.label((dist < 22) & (fa[..., 3] > 200))
    hole = ndi.binary_fill_holes(lab == lab[cy_, cx_])
    floor_rgb = [int(v) for v in np.median(fa[hole][:, :3], 0)]
    fa[..., 3] *= (1 - np.clip(ndi.gaussian_filter(hole.astype(np.float32), 1.0) * 1.5, 0, 1))
    f9 = Image.fromarray(fa.astype(np.uint8), 'RGBA')
    hy, hx = np.where(hole)
    a.meta['board'] = dict(x=bx, y=by, cell=CELL, cols=cols, rows=rows, floor='#%02x%02x%02x' % FLOOR, painted_floor=floor_rgb,
                           floorRect=[bx - 40, by - 26, gw + 80, gh + 48],
                           opening=[bx - tl + int(hx.min()), by - tt + int(hy.min()), int(hx.max() - hx.min() + 1), int(hy.max() - hy.min() + 1)],
                           note='the frame opening is transparent; draw the flat floor colour over floorRect (it reaches under the logs, roof and sill, whose inner '
                                'edges are irregular), then the symbols, then the frame. opening = the area actually free of frame pixels')
    a.add('frame', f9, x=bx - tl, y=by - tt, pivot=(0.5, 1.0), z=10, src=H1 + 'frame',
          note='log frame, 9-sliced in build_export.slice9 so the opening is exactly cols x rows cells; borders L/T/R/B = %d/%d/%d/%d px' % (tl, tt, tr, tb))
    # roof (straw recoloured to hay-green)
    rf = recolor(L(H1 + 'roof'), 28, 56, shift=17, sat=0.95)
    dd = detect_blob(rf, lambda h, s, v, fx, fy: (v < 0.22) & (fx > 0.4) & (fx < 0.6))
    kr = (gw + 246) / rf.width
    ral = np.asarray(rf)[..., 3] > 128
    ybot = np.where(ral[:, int(dd['cx'])])[0].max()
    ry = (by + 2) - ybot * kr
    rx = cxm - dd['cx'] * kr
    a.add('roof', rf, x=rx, y=ry, w=rf.width * kr, pivot=(0.5, 1.0), z=12, src=H1 + 'roof',
          note='eave; its ridge runs off the top of the screen. Bounces 2 px on reel stops')
    dcx, dcy, dr = cxm, ry + dd['cy'] * kr, (dd['box'][2] - dd['box'][0]) / 2 * kr
    a.meta['dormer'] = dict(cx=round(float(dcx), 1), cy=round(float(dcy), 1), r=round(float(dr), 1),
                            note='inside of the round dormer window: eyes when idle, total multiplier when lit (the painted digits may overflow the ring)')
    ey = L(H2 + 'eyes')
    a.add('eyes', ey, cx=dcx, cy=dcy + 1, w=dr * 1.72, z=13, parent='roof', src=H2 + 'eyes', note='look = x,y +-3 inside the dark window; doze/blink = sy')
    ch = L(H2 + 'chimney')
    cw = 62 * kr / 0.5
    a.add('chimney', ch, cx=cxm + 214 * kr / 0.5, y=by - 4 - cw * ch.height / ch.width, w=cw, pivot=(0.5, 1.0), z=11, parent='roof', src=H2 + 'chimney',
          note='base hidden behind the roof; puffs come from the fx atlas')
    # legs (left leg painted, right leg mirrored). Rest pose = squat. Feathers recoloured to moonlit white.
    kl = 0.31
    th, sh, ft = recolor(L(H2 + 'thigh'), 8, 62, to=214, sat=0.5, val=1.03), L(H2 + 'shin'), L(H2 + 'foot')
    if repair_foot:
        ft = fix_foot(ft)
    for side, sg in (('L', -1), ('R', 1)):
        mirror = sg > 0
        M = (lambda x: 2 * cxm - x) if mirror else (lambda x: x)
        knee = (bx - 136, by + gh - 136)
        trot = 30
        tw, thh = th.width * kl, th.height * kl
        tp = (0.5, 0.16)
        kd = thh * (0.80 - tp[1])
        hip = (knee[0] + math.sin(math.radians(trot)) * kd, knee[1] - math.cos(math.radians(trot)) * kd)
        a.add('thigh' + side, th, x=M(hip[0]) - tp[0] * tw, y=hip[1] - tp[1] * thh, w=tw, pivot=tp, z=4,
              rot=(-trot if mirror else trot), flip=mirror, src=H2 + 'thigh', share='thigh',
              note='hip end hidden behind the frame and the board floor; the feather skirt covers the knee. Safe arc about +-18 deg')
        sw, shh = sh.width * kl, sh.height * kl
        sp = (0.5, 0.09)
        srot = 5
        a.add('shin' + side, sh, x=M(knee[0]) - sp[0] * sw, y=knee[1] - sp[1] * shh, w=sw, pivot=sp, z=3, rot=(-srot if mirror else srot), flip=mirror, parent='thigh' + side,
              src=H2 + 'shin', share='shin', note='knee knob under the thigh feathers, ankle knob behind the foot knuckle')
        ad = shh * (0.84 - sp[1])
        ank = (knee[0] - math.sin(math.radians(srot)) * ad, knee[1] + math.cos(math.radians(srot)) * ad)
        fw, fh = ft.width * kl, ft.height * kl
        fp = (0.56, 0.17)
        fpx = (1 - fp[0]) if mirror else fp[0]
        a.add('foot' + side, ft, x=M(ank[0]) - fpx * fw, y=ank[1] - fp[1] * fh, w=fw, pivot=(fpx, fp[1]), z=5, flip=mirror,
              parent='shin' + side, src=H2 + 'foot', share='foot',
              note='ankle knuckle covers the shin end; stomp = lift 24 px together with the shin. Third (middle) toe added in code (fix_foot)')
    return a


def build_bonus_parts(hut):
    """Bonus-only sprites, positioned in the same 1280x720 space as the hut (not part of the rest pose)."""
    BN = 'bn1_bonus/'
    b = Actor('bonus', (1280, 720), 'bonus')
    roof = next(p for p in hut.parts if p['name'] == 'roof')
    rb = recolor(L(BN + 'roof_back'), 28, 56, shift=17, sat=0.95, smin=0.45)
    ral = np.asarray(rb)[..., 3] > 128
    mouth = detect_blob(rb, lambda h, s, v, fx, fy: (v < 0.25) & (fx > 0.4) & (fx < 0.6) & (fy < 0.6))
    kr = roof['im'].width / rb.width
    cxs = mouth['cx']
    ybot = np.where(ral[:, int(cxs)])[0].max()
    b.add('roof_back', rb, x=640 - cxs * kr, y=(BY + 2) - ybot * kr, w=rb.width * kr, pivot=(0.5, 1.0), z=12, src=BN + 'roof_back',
          note='back face of the roof (oven mouth, garlic, peppers): swapped for `roof` at the zero point of the 180 degree turn')
    mw = (mouth['box'][2] - mouth['box'][0]) * kr
    mx0, my0 = 640 - cxs * kr + mouth['box'][0] * kr, (BY + 2) - ybot * kr + mouth['box'][1] * kr
    dr = L(BN + 'door')
    b.add('door', dr, x=mx0 - mw * 0.12, y=my0 - mw * 0.1, w=mw * 1.24, pivot=(0.96, 0.5), z=13, parent='roof_back', src=BN + 'door',
          note='iron oven door; hinge on its right edge (opens with sx 1->0.1 for the Mystery reveal)')
    sd = L(BN + 'side')
    fr = next(p for p in hut.parts if p['name'] == 'frame')
    sh = (fr['y'] + fr['im'].height) - roof['y'] - 10
    b.add('side', sd, cx=640, y=roof['y'] + 10, w=sd.width * sh / sd.height, pivot=(0.5, 1.0), z=12, hide=True, src=BN + 'side',
          note='in-between frame of the turn: shown while the front/back sx passes through 0 (with dust and a hop)')
    wi = L(BN + 'witch')
    b.add('witch', wi, cx=640, y=150, w=300, pivot=(0.5, 1.0), z=20, hide=True, src=BN + 'witch', note='bonus intro / Mystery card art (not on the board)')
    cd = L(BN + 'card')
    b.add('card', cd, cx=640, y=30, w=150, pivot=(0.5, 1.0), z=14, hide=True, parent='roof_back', src=BN + 'card',
          note='hand with a blank card: rises out of the oven mouth; the card face (bonus name or blank) is drawn on top in code')
    rd = L(BN + 'rider')
    b.add('rider', rd, cx=1060, y=70, w=230, z=1, hide=True, src=BN + 'rider', note='hidden bonus (Black Rider): crosses the sky in front of the moon, slides in x only')
    return b


# ----------------------------------------------------------------------------------------------------------- scene
LANTERNS = [(154, 216), (83, 345), (141, 475), (1126, 150), (1197, 292), (1139, 440)]      # skull centres, design px


def build_scene():
    B2, FX, F1 = 'b2_orta/', 'fx1_efekt/', 'f1_fenerler/'
    s = Actor('sahne', (1280, 720), 'sahne')
    items = [  # name, sprite, design width, anchor x, anchor y (bottom centre), z, flip
        ('trunkL', 'trunkA', 118, -8, 760, 1, False), ('trunkR', 'trunkB', 84, 1262, 760, 1, True),
        ('branchL', 'branchA', 120, 22, 214, 30, False), ('branchR', 'branchB', 84, 1262, 236, 30, False),
        ('fernL', 'fern', 220, 60, 742, 31, False), ('fernR', 'fern', 200, 1236, 746, 31, True),
        ('shroomsL', 'shrooms3', 104, 96, 722, 32, False), ('shroomR', 'shroom1', 60, 1100, 716, 32, False),
        ('moundL', 'mound', 150, 150, 612, 6, False), ('moundR', 'mound', 170, 1236, 650, 4, True),
        ('rootR', 'root', 150, 1224, 716, 31, False), ('leavesL', 'leaves', 96, 60, 640, 6, False), ('grassR', 'grass', 120, 1196, 684, 6, False),
    ]
    for nm, sp, w, ax, ay, z, fl in items:
        im = L(B2 + sp)
        hgt = im.height * w / im.width
        s.add(nm, im, x=ax - w / 2, y=ay - hgt, w=w, pivot=(0.5, 1.0), z=z, flip=fl, src=B2 + sp, share=sp,
              note='mid/near scenery; sway = small rot about the pivot (branches hang: pivot would be their top)')
    cr = L(F1 + 'crow')
    s.add('crow', cr, cx=962, cy=84, w=58, pivot=(0.5, 1.0), z=40, src=F1 + 'crow', note='perched on the right end of the roof, facing the board; one rigid piece (no separate head): fluff = squash/stretch, never flies')
    return s


# ----------------------------------------------------------------------------------------------------------- output
def save_webp(im, path, q=92):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path, 'WEBP', quality=q, method=6, exact=False)


def pack(name, sprites, maxw=2048, pad=2):
    """Shelf packer -> <name>.webp + <name>.json (TexturePacker hash, no rotation, no trim)."""
    items = sorted(sprites.items(), key=lambda kv: -kv[1].height)
    x = y = rowh = 0
    pos = {}
    W = 0
    for k, im in items:
        if x + im.width + pad > maxw:
            x, y, rowh = 0, y + rowh + pad, 0
        pos[k] = (x, y)
        x += im.width + pad; rowh = max(rowh, im.height); W = max(W, x)
    Hh = y + rowh
    sheet = Image.new('RGBA', (W, Hh), (0, 0, 0, 0))
    frames = {}
    for k, im in items:
        sheet.paste(im, pos[k])
        frames[name + '/' + k] = dict(frame=dict(x=pos[k][0], y=pos[k][1], w=im.width, h=im.height), rotated=False, trimmed=False,
                                      spriteSourceSize=dict(x=0, y=0, w=im.width, h=im.height), sourceSize=dict(w=im.width, h=im.height))
    save_webp(sheet, os.path.join(GAME, name + '.webp'))
    json.dump(dict(frames=frames, meta=dict(image=name + '.webp', size=dict(w=W, h=Hh), scale='1', format='RGBA8888')),
              open(os.path.join(GAME, name + '.json'), 'w'), indent=1)
    return (W, Hh, len(items))


def bg_plate():
    """Far background plate: softened in code so it carries about half the detail of the board (GORSEL-KURALLAR 2 and 6.5)."""
    bg = Image.open(os.path.join(HERE, 'gen', 'raw', 'b1_arkaplan.png')).convert('RGB')
    gp = os.path.join(HERE, 'arkaplan-ayar.json')
    g = json.load(open(gp)) if os.path.exists(gp) else {}
    if g.get('blur'):
        bg = bg.filter(ImageFilter.GaussianBlur(g['blur']))
    from PIL import ImageEnhance
    if g.get('brightness', 1) != 1:
        bg = ImageEnhance.Brightness(bg).enhance(g['brightness'])
    if g.get('saturation', 1) != 1:
        bg = ImageEnhance.Color(bg).enhance(g['saturation'])
    return bg


def build_all(repair_foot=True):
    syms = build_symbols()
    lantern = build_lantern()
    hut = build_hut(repair_foot)
    bonus = build_bonus_parts(hut)
    scene = build_scene()
    return syms, lantern, hut, bonus, scene


def rig_selfcheck(doc):
    """Forward kinematics with the kukla.js formulas: local x, y, rot, sx must reproduce every part's `abs` pivot."""
    worst = 0.0
    actors = list(doc['semboller'].items()) + [(k, doc[k]) for k in ('fener', 'kulube', 'bonus', 'sahne')]
    for an, act in actors:
        W, H = act['size']
        byn = {p['name']: p for p in act['parts']}

        def mat(p):
            t = math.radians(p['rot']); sx = p.get('sx', 1)
            x, y = (p['x'] + W / 2, p['y'] + H / 2) if not p['parent'] else (p['x'], p['y'])
            m = np.array([[math.cos(t) * sx, -math.sin(t), x], [math.sin(t) * sx, math.cos(t), y], [0, 0, 1]])
            return m if not p['parent'] else mat(byn[p['parent']]) @ m

        for p in act['parts']:
            m = mat(p)
            worst = max(worst, abs(m[0, 2] - p['abs'][0]), abs(m[1, 2] - p['abs'][1]))
            assert (not p['parent']) or p['parent'] in byn, (an, p['name'])
    assert worst < 0.6, worst
    print('rig self-check: local transforms reproduce abs pivots, worst error %.2f px' % worst)


def cmd_export():
    syms, lantern, hut, bonus, scene = build_all()
    atlas = {}
    doc = dict(oyun='Bonelegs (AW18)', surum=1,
               birim='design px. semboller: 256x256 box (one cell). fener: 160x460 box. kulube / bonus / sahne: the 1280x720 landscape scene.',
               kurallar=['size = design px (use it for the sprite size); texSize / texScale = stored texture pixels (up to 1.5x for sharpness)', 'abs = pivot in the box, origin top-left', 'x,y = kukla.js rest transform: pivot relative to the parent pivot, or to the box CENTRE for root parts',
                         'rot in degrees, clockwise positive; sx -1 = mirrored at rest', 'hide = not visible in the rest pose; aux = helper sprite, not part of the body',
                         'textures live in the atlas named by `atlas` under the key `tex`'],
               semboller={}, fener=None, kulube=None, bonus=None, sahne=None)
    fills = {}
    for sid, a in syms.items():
        doc['semboller'][sid] = a.describe(atlas)
        st = a.render()
        save_webp(st, os.path.join(GAME, 'sym', sid + '.webp'))
        al = np.asarray(st)[..., 3] > 24
        ys, xs = np.where(al)
        bw, bh = xs.max() - xs.min() + 1, ys.max() - ys.min() + 1
        doc['semboller'][sid]['statik'] = 'sym/' + sid + '.webp'
        doc['semboller'][sid]['bbox'] = [int(xs.min()), int(ys.min()), int(bw), int(bh)]
        doc['semboller'][sid]['doluluk'] = round(max(bw, bh) / 256, 3)
        doc['semboller'][sid]['kaplama'] = round(float(al.mean()), 3)
        fills[sid] = max(bw, bh) / 256
    doc['fener'] = lantern.describe(atlas, 1.5)
    doc['fener']['yerler16x9'] = [dict(skullCentre=list(p), origin=[p[0] - 80, round(p[1] - 78 - 96 * 257 / 258 / 2, 1)]) for p in LANTERNS]
    doc['fener']['note'] = 'one lantern kit used six times (3 left, 3 right); origin = top-left of the 160x460 box for each lantern'
    doc['kulube'] = hut.describe(atlas, 1.5)
    doc['bonus'] = bonus.describe(atlas, 1.5)
    doc['sahne'] = scene.describe(atlas, 1.5)
    # effect textures (no rest pose)
    fx = {}
    for nm, w in (('spark', 96), ('ember', 96), ('lick', 72), ('comet', 180), ('splinter', 72), ('feather', 72), ('leaf', 64), ('bone', 72), ('smoke', 128),
                  ('dust', 200), ('rays', 256), ('ring', 256)):
        fx[nm] = rs(L('fx1_efekt/' + nm), w)
    fx['fireball'] = rs(L('f1_fenerler/fireball'), 120)
    for k, im in list(atlas.get('sym', {}).items()):
        if k.startswith('fx_'):
            fx[k[3:] + '_sym'] = atlas['sym'].pop(k)
    # symbol parts that reuse an fx texture point at the fx atlas
    for sid, d in doc['semboller'].items():
        for p in d['parts']:
            if p['tex'].startswith('sym/fx_'):
                p['tex'] = 'fx/' + p['tex'][7:] + '_sym'; p['atlas'] = 'fx'
    atlas['fx'] = fx
    # spare textures that are not in a rest pose
    stb = recolor(L('f1_fenerler/stakeB'), 8, 58, to=196, sat=0.42, val=1.06)
    atlas['fener']['stakeB'] = rs(stb, stb.width * (96 / 258.0) * 1.5)
    tf = recolor(L('h2_bacak/tuft'), 8, 62, to=214, sat=0.5, val=1.03)
    atlas['kulube']['tuft'] = rs(tf, 110)
    doc['ekDokular'] = {'fener/stakeB': 'second stake shape (same scale as fener/fener_stake): swap by tex for variety',
                        'kulube/tuft': 'loose feather tuft for stomps and the 180 degree turn (particle, about 70 design px)',
                        'fx/fireball': 'ember ball that flies from a lit lantern to the dormer window'}
    doc['fx'] = dict(atlas='fx', dokular={k: [v.width, v.height] for k, v in fx.items()},
                     note='spark, ember, lick, comet, smoke, dust, rays, ring: brightness-keyed (work with normal or add blending); splinter, feather, leaf, bone: solid')
    doc['atlaslar'] = {}
    for name, sprites in atlas.items():
        doc['atlaslar'][name] = dict(zip(('w', 'h', 'n'), pack(name, sprites)))
    # single large files
    bg = bg_plate()
    os.makedirs(os.path.join(GAME, 'bg'), exist_ok=True)
    bg.save(os.path.join(GAME, 'bg', 'orman.jpg'), quality=88)
    logo = L('t1_logo/logo')
    save_webp(rs(logo, 640), os.path.join(GAME, 'logo.webp'))
    doc['tekler'] = dict(arkaplan=dict(dosya='bg/orman.jpg', size=list(bg.size), note='far plate, cover-fit behind everything; the ground continues under the bet bar'),
                         logo=dict(dosya='logo.webp', size=[640, int(round(640 * logo.height / logo.width))], yer16x9=[20, 14, 256], note='x, y, width in design px (20% of 1280)'))
    rig_selfcheck(doc)
    json.dump(doc, open(os.path.join(HERE, 'parcalar.json'), 'w', encoding='utf8'), indent=1, ensure_ascii=False)
    fv = sorted(fills.values())
    print('symbol fill:', {k: round(v, 3) for k, v in fills.items()}, 'median', round(fv[len(fv) // 2], 3))
    print('atlases:', doc['atlaslar'])
    print('parts: symbols', sum(len(d['parts']) for d in doc['semboller'].values()), 'lantern', len(doc['fener']['parts']), 'hut', len(doc['kulube']['parts']),
          'bonus', len(doc['bonus']['parts']), 'scene', len(doc['sahne']['parts']), 'fx', len(fx))
