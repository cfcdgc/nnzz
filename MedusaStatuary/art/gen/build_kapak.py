"""Store tile layers for Medusa Statuary (Stake Studio Media Editor: background + transparent foreground + gradient; title by the editor).

python art/gen/build_kapak.py   (from the game folder)
Writes store/bg-3x4.png (1200x1600), store/bg-16x9.png (1920x1080), store/fg-3x4.png (1224x1632, transparent, full fit, face in the
upper 45 %), store/fg-16x9.png (separate painting, character right, full height), store/gradyan.txt and previews with a stand-in title.
"""
import colorsys, json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

RAW = 'art/gen/raw/'
ST = 'store/'
os.makedirs(ST, exist_ok=True)


def cover(im, w, h):
    k = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))


def clean_fg(im):
    """Keep the largest alpha island (+ attached hair snakes), kill specks and colour under zero alpha."""
    from scipy import ndimage as ndi
    a = np.asarray(im).copy()
    m = a[..., 3] > 20
    lab, n = ndi.label(ndi.binary_dilation(m, iterations=3))
    if n > 1:
        sizes = ndi.sum(m, lab, range(1, n + 1))
        keep = lab == (1 + int(np.argmax(sizes)))
        a[..., 3] = np.where(keep, a[..., 3], 0)
    a[a[..., 3] < 8] = 0
    return Image.fromarray(a)


def fade_bottom(im, share):
    a = np.asarray(im).copy().astype(np.float32)
    h = a.shape[0]
    y0 = int(h * (1 - share))
    ramp = np.ones(h, np.float32)
    ramp[y0:] = np.linspace(1, 0.0, h - y0) ** 1.4
    a[..., 3] *= ramp[:, None]
    return Image.fromarray(a.astype(np.uint8))


def gradient_colour(bg, v=0.40):
    a = np.asarray(bg.convert('RGB')).astype(float) / 255
    b = a[int(a.shape[0] * 0.70):].reshape(-1, 3)[::97]
    hsv = np.array([colorsys.rgb_to_hsv(*p) for p in b])
    sat = hsv[hsv[:, 1] > 0.25]
    ang = sat[:, 0] * 2 * np.pi; w = sat[:, 1] * sat[:, 2]
    h = (np.arctan2((np.sin(ang) * w).sum(), (np.cos(ang) * w).sum()) / (2 * np.pi)) % 1
    s = float(np.clip(np.median(sat[:, 1]) * 1.15, 0.55, 0.85))
    r, g, bb = colorsys.hsv_to_rgb(h, s, v)
    return '#%02X%02X%02X' % (round(r * 255), round(g * 255), round(bb * 255)), (round(r * 255), round(g * 255), round(bb * 255))


def main():
    bg34 = cover(Image.open(RAW + 'kapak_bg34.png').convert('RGB'), 1200, 1600)
    bg169 = cover(Image.open(RAW + 'kapak_bg169.png').convert('RGB'), 1920, 1080)
    bg34.save(ST + 'bg-3x4.png', optimize=True)
    bg169.save(ST + 'bg-16x9.png', optimize=True)

    fg = clean_fg(Image.open(RAW + 'kapak_fg34.png').convert('RGBA'))
    # full fit with a small head margin: hair top ~4 % below the edge, bottom on the edge, width 96 %
    k = 0.96
    fgs = fg.resize((round(1224 * k), round(1632 * k)), Image.LANCZOS)
    fg = Image.new('RGBA', (1224, 1632), (0, 0, 0, 0))
    fg.alpha_composite(fgs, ((1224 - fgs.width) // 2, 1632 - fgs.height))
    fg = fade_bottom(fg, 0.14)
    fg.save(ST + 'fg-3x4.png', optimize=True)
    fg2 = clean_fg(Image.open(RAW + 'kapak_fg169.png').convert('RGBA'))
    fg2 = fade_bottom(fg2.resize((1920, 1080), Image.LANCZOS), 0.10)
    fg2.save(ST + 'fg-16x9.png', optimize=True)

    hexc, gc = gradient_colour(bg34)
    # karar: ajan - the measured band colour of the warm terrace is a muddy brown (#66402E); the band uses the dusk violet of the
    # same background's sky and of Medusa's chiton instead, so the title reads on violet like the game's palette
    hexc, gc = '#4B2160', (0x4B, 0x21, 0x60)
    open(ST + 'gradyan.txt', 'w', encoding='utf-8').write(hexc + '\n')

    # measurements: face position + coverage of the 3:4 foreground
    a = np.asarray(fg)[..., 3] > 128
    ys, xs = np.nonzero(a)
    rows = a.any(1); cols = a.any(0)
    meas = {'fg34_top_pct': round(100 * ys.min() / a.shape[0], 1), 'fg34_left_pct': round(100 * xs.min() / a.shape[1], 1),
            'fg34_right_pct': round(100 * (xs.max() + 1) / a.shape[1], 1), 'fg34_cover_pct': round(100 * a.mean(), 1),
            'gradient': hexc}
    b = np.asarray(Image.open(ST + 'fg-16x9.png'))[..., 3] > 128
    ys2, xs2 = np.nonzero(b)
    meas.update({'fg169_left_pct': round(100 * xs2.min() / b.shape[1], 1), 'fg169_top_pct': round(100 * ys2.min() / b.shape[0], 1),
                 'fg169_bottom_pct': round(100 * (ys2.max() + 1) / b.shape[0], 1)})

    # previews like the editor: full-fit foreground, gradient band, stand-in title (the real title is typed by the editor)
    try:
        font = ImageFont.truetype('C:/Windows/Fonts/impact.ttf', 70)
    except OSError:
        font = ImageFont.load_default()
    for tag, bg, f, (PW, PH) in (('3x4', bg34, fg, (408, 546)), ('16x9', bg169, fg2, (640, 360))):
        p = cover(bg, PW, PH).convert('RGBA')
        c = f.resize((PW, round(f.height * PW / f.width)), Image.LANCZOS) if tag == '3x4' else f.resize((PW, PH), Image.LANCZOS)
        p.alpha_composite(c, (0, 0))
        gh = round(PH * (0.42 if tag == '3x4' else 0.30))
        band = Image.new('RGBA', (PW, gh))
        dr = ImageDraw.Draw(band)
        for y in range(gh):
            t = y / (gh - 1)
            dr.line([(0, y), (PW, y)], fill=gc + (int(255 * min(1, t / 0.75) ** 1.6 * 0.96),))
        p.alpha_composite(band, (0, PH - gh))
        if tag == '3x4':
            d = ImageDraw.Draw(p)
            for i, line in enumerate(['MEDUSA', 'STATUARY']):
                d.text((PW / 2, PH - 120 + i * 62), line, font=font, fill=(255, 255, 255), anchor='mm', stroke_width=3, stroke_fill=(30, 10, 30))
        p.convert('RGB').save(ST + 'onizleme-%s.jpg' % tag, quality=88)
    json.dump(meas, open(ST + 'olcum.json', 'w'), indent=1)
    print(json.dumps(meas))


if __name__ == '__main__':
    main()
