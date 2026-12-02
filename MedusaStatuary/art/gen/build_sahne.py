"""Scene art for Medusa Statuary: background layers, slow-motion props, board frame, logo, bonus emblems.

python art/gen/build_sahne.py   (from the game folder; needs kes.py next to it)
Writes game/assets/art/{bg/*, frame.webp, logo.webp, bonus/*} and game/assets/art/sahne.json (1280x720 design px).
"""
import json, os
import numpy as np
from PIL import Image, ImageFilter, ImageEnhance
from scipy import ndimage as ndi
from kes import RAW, OUT, rgba, grid_pieces, islands, piece, save

W, H = 1280, 720
CELL = 88
BAR_TOP = 634                    # kit bar zone: bottom 12 % stays dark and calm


def cover(im, w, h):
    k = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))


def trim(im):
    return im.crop(im.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox())


def longest_run(mask):
    mask = ndi.binary_closing(mask, structure=np.ones(15))
    best, start = (0, 0), None
    for i, v in enumerate(list(mask) + [False]):
        if v and start is None:
            start = i
        elif not v and start is not None:
            if i - start > best[1] - best[0]:
                best = (start, i)
            start = None
    return np.arange(*best)


def frame_9slice(src, cell, sb):
    """Rebuild the painted pedestal so its dark opening is exactly 6x5 square cells; borders keep scale sb."""
    f = src
    fa = np.asarray(f).astype(int)
    v = fa[..., :3].max(2)
    d = (v < 70) & (fa[..., 3] > 200)
    rows = longest_run(d[:, 420:600].mean(1) > 0.8)
    cols = longest_run(d[380:620].mean(0) > 0.8)
    ys, xs = np.where(fa[..., 3] > 128)
    L, R, T, B = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    il, ir, it, ib = cols.min(), cols.max() + 1, rows.min(), rows.max() + 1
    bl, br, bt, bb = [round(x * sb) for x in (il - L, R - ir, it - T, B - ib)]
    ow, oh = 6 * cell, 5 * cell
    out = Image.new('RGBA', (bl + ow + br, bt + oh + bb), (0, 0, 0, 0))
    xs_src = [L, il, ir, R]; ys_src = [T, it, ib, B]
    xs_dst = [0, bl, bl + ow, bl + ow + br]; ys_dst = [0, bt, bt + oh, bt + oh + bb]
    for i in range(3):
        for j in range(3):
            pc = f.crop((xs_src[j], ys_src[i], xs_src[j + 1], ys_src[i + 1]))
            tw, th = xs_dst[j + 1] - xs_dst[j], ys_dst[i + 1] - ys_dst[i]
            out.alpha_composite(pc.resize((tw, th), Image.LANCZOS), (xs_dst[j], ys_dst[i]))
    floor = tuple(int(x) for x in np.median(fa[it + 20:ib - 20, il + 20:ir - 20, :3].reshape(-1, 3), axis=0))
    return out, (bl, bt, br, bb), floor


def main():
    meta = {'design': [W, H], 'barTop': BAR_TOP}

    # ---------- background: far plate (opaque) + midground (transparent) ----------
    far = cover(rgba(RAW + 'bg_uzak.png'), W, H)
    # soften the far plate a little more: it must stay calmer than the board (gorsel-kurallar 2)
    far = far.filter(ImageFilter.GaussianBlur(1.2))
    # dusk exposure: scene ~3x the board floor brightness (gorsel-kurallar 2: 1.5-3.3x), not a midday glare
    far = ImageEnhance.Brightness(far.convert('RGB')).enhance(0.80).convert('RGBA')
    save(far, 'bg/far.jpg', q=88)
    mid = cover(rgba(RAW + 'bg_orta.png'), W, H)
    # sef sarti 1: background statues small and soft -> blur + haze toward the dusk sky; terrace (bottom 14 %) darker and calm
    ma = mid.getchannel('A')
    rgb = mid.convert('RGB').filter(ImageFilter.GaussianBlur(2.2))
    a = np.asarray(rgb).astype(np.float32)
    haze = np.array([236, 190, 200], np.float32)
    yy = np.arange(H)[:, None, None] / H
    t = np.clip((0.86 - yy) / 0.86, 0, 1) * 0.22                 # upper part hazier
    a = a * (1 - t) + haze * t
    dark = np.clip((yy - 0.84) / 0.06, 0, 1)                      # terrace: down to 55 % brightness
    a = a * (1 - dark * 0.45)
    mid = Image.fromarray(np.clip(a * 0.86, 0, 255).astype(np.uint8)).convert('RGBA')
    mid.putalpha(ma.filter(ImageFilter.GaussianBlur(1.2)))
    save(mid, 'bg/mid.webp')
    # bonus-mode far plate: dusk turned to violet night (hidden bonus "Unveiled" / super), code-graded
    a = np.asarray(far.convert('RGB')).astype(np.float32) / 255
    lum = a.mean(2, keepdims=True)
    night = np.clip(lum * np.array([0.62, 0.48, 0.98]) * 1.05 + a * 0.18, 0, 1)
    night[..., 2] = np.clip(night[..., 2] + 0.06, 0, 1)
    save(Image.fromarray((night * 255).astype(np.uint8)).convert('RGBA'), 'bg/far_night.jpg', q=88)
    meta['bg'] = {
        'far': {'tex': 'bg/far.jpg', 'box': [0, 0, W, H], 'parallax': 0.15, 'note': 'sun glow at about (180, 375): light beams pivot there'},
        'farNight': {'tex': 'bg/far_night.jpg', 'note': 'cross-fade for Gorgon Glare / Unveiled bonus'},
        'mid': {'tex': 'bg/mid.webp', 'box': [0, 0, W, H], 'parallax': 0.45,
                'note': 'colonnade left, balustrade right, dark slate terrace across the bottom 14 % (bar sits on it)'},
        'sun': [180, 375],
    }

    # ---------- props for big slow motion ----------
    props = rgba(RAW + 'sahne_nesne.png')
    isl = islands(props, join=2, min_area=800)
    pcs = [(bb, trim(piece(props, m, bb))) for m, bb in isl]
    tall = lambda b: (b[3] - b[1]) > (b[2] - b[0]) * 2.2
    wide = lambda b: (b[2] - b[0]) > (b[3] - b[1]) * 2.5
    cyp = sorted([p for p in pcs if tall(p[0])], key=lambda p: p[0][0])
    clouds = sorted([p for p in pcs if wide(p[0])], key=lambda p: (p[0][1], p[0][0]))
    low = sorted([p for p in pcs if not tall(p[0]) and not wide(p[0]) and p[0][1] > props.size[1] * 0.40], key=lambda p: p[0][0])
    names = {}
    for i, (_, im) in enumerate(cyp):
        save(im, 'bg/cypress%d.webp' % i, longest=700); names['cypress%d' % i] = im.size
    for i, (_, im) in enumerate(clouds):
        save(im, 'bg/cloud%d.webp' % i, longest=700); names['cloud%d' % i] = im.size
    for nm, (_, im) in zip(['pegasus_body', 'pegasus_wing', 'tail_tip'], low):
        save(im, 'bg/%s.webp' % nm, longest=520); names[nm] = im.size
    print('props', {k: v for k, v in names.items()})

    # ---------- frame (marble pedestal + serpent tail) ----------
    frame, (bl, bt, br, bb), floor = frame_9slice(rgba(RAW + 'cerceve_son.png'), CELL, 0.42)
    fw, fh = frame.size
    fx, fy = (W - fw) // 2, BAR_TOP - fh
    if fy < 4:
        raise SystemExit('frame too tall: %d' % fh)
    save(frame, 'frame.webp')
    ox, oy = fx + bl, fy + bt
    meta['board'] = {'cell': CELL, 'cols': 6, 'rows': 5, 'reel': [ox, oy, ox + 6 * CELL, oy + 5 * CELL],
                     'floor': '#%02x%02x%02x' % floor, 'note': 'reel opening, dark verdigris floor; symbols sit on it directly'}
    meta['frame'] = {'tex': 'frame.webp', 'box': [fx, fy, fx + fw, fy + fh], 'border': [bl, bt, br, bb],
                     'note': '9-slice already applied: opening = 6x5 x 88 px; bottom edge = bar top (frame never enters the bar)'}

    # ---------- logo ----------
    logo = trim(rgba(RAW + 'logo.png'))
    lw = round(W * 0.215)
    lh = round(logo.size[1] * lw / logo.size[0])
    save(logo, 'logo.webp', longest=900)
    meta['logo'] = {'tex': 'logo.webp', 'box': [14, 8, 14 + lw, 8 + lh], 'note': 'top-left, about 21 % of the width, touches the frame corner'}

    # ---------- bonus emblems (kit bonus intro card art) + petrify burst ----------
    em = grid_pieces(rgba(RAW + 'bonus_amblem.png'), 3, 2)
    enames = ['one_glance', 'stone_garden', 'gorgon_glare', 'unveiled', 'mystery_stare', 'petrify_burst']
    meta['bonus'] = {}
    for nm, im in zip(enames, em):
        im = trim(im)
        save(im, 'bonus/%s.webp' % nm, longest=520)
        meta['bonus'][nm] = {'tex': 'bonus/%s.webp' % nm, 'size': list(im.size)}

    meta['props'] = {k: {'tex': 'bg/%s.webp' % k} for k in names}
    json.dump(meta, open(OUT + 'sahne.json', 'w'), indent=1, ensure_ascii=False)
    print(json.dumps({'frame': meta['frame']['box'], 'reel': meta['board']['reel'], 'floor': meta['board']['floor'],
                      'frameY%': round(100 * fh / H, 1), 'logo': meta['logo']['box']}))


if __name__ == '__main__':
    main()
