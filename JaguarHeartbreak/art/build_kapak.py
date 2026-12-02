"""Store tile layers (Stake Media Editor): store/bg-3x4.png, bg-16x9.png (bright, no board/text/dark edges),
store/fg-3x4.png (1224x1632, transparent, fills the canvas, face in the top 45%), store/fg-16x9.png (separate generation,
1920x1080 transparent, figure right of centre, full height), store/gradyan.txt + previews with a stand-in title.

  python art/build_kapak.py       (needs store/ham/fg16_kes.png from studio-kit/orkestra/araclar/kapak/kes.py)
"""
import os, subprocess, sys, colorsys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
RAW = os.path.join(HERE, 'gen', 'raw')
ST = os.path.join(ROOT, 'store')


def cover(im, W, H):
    k = max(W / im.width, H / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x, y = (im.width - W) // 2, (im.height - H) // 2
    return im.crop((x, y, x + W, y + H))


def grad_colour(bg):
    a = np.asarray(bg.convert('RGB')).astype(float) / 255
    b = a[int(a.shape[0] * 0.70):].reshape(-1, 3)[::53]
    hsv = np.array([colorsys.rgb_to_hsv(*p) for p in b])
    sat = hsv[hsv[:, 1] > 0.25]
    ang = sat[:, 0] * 2 * np.pi; w = sat[:, 1] * sat[:, 2]
    h = (np.arctan2((np.sin(ang) * w).sum(), (np.cos(ang) * w).sum()) / (2 * np.pi)) % 1
    s = float(np.clip(np.median(sat[:, 1]) * 1.15, 0.55, 0.85))
    r, g, bb = colorsys.hsv_to_rgb(h, s, 0.34)
    return '#%02X%02X%02X' % (round(r * 255), round(g * 255), round(bb * 255))


def soft_bottom(im, frac=0.09):
    a = np.asarray(im).copy()
    H = a.shape[0]; fb = int(H * frac)
    al = a[..., 3].astype(np.float32)
    al[-fb:] *= (np.linspace(1, 0, fb) ** 1.5)[:, None]
    a[..., 3] = al.clip(0, 255).astype(np.uint8)
    return Image.fromarray(a, 'RGBA')


def main():
    os.makedirs(ST, exist_ok=True)
    bg34 = cover(Image.open(os.path.join(RAW, 'kapak_bg_3x4.png')).convert('RGB'), 1200, 1600)
    bg169 = cover(Image.open(os.path.join(RAW, 'kapak_bg_16x9.png')).convert('RGB'), 1920, 1080)
    bg34.save(os.path.join(ST, 'bg-3x4.png'), optimize=True)
    bg169.save(os.path.join(ST, 'bg-16x9.png'), optimize=True)
    # 3:4 foreground: generated on a transparent canvas of the same ratio; scale to 1224x1632, soft fade where the chest is cut
    fg = Image.open(os.path.join(RAW, 'kapak_fg_3x4.png')).convert('RGBA').resize((1224, 1632), Image.LANCZOS)
    fg = soft_bottom(fg, 0.08)
    fg.save(os.path.join(ST, 'fg-3x4.png'), optimize=True)
    # 16:9 foreground: colour-keyed cut, placed right of centre at full height on a 1920x1080 canvas
    cut = Image.open(os.path.join(ST, 'ham', 'fg16_kes.png')).convert('RGBA')
    k = 1080 / cut.height
    cut = cut.resize((round(cut.width * k), 1080), Image.LANCZOS)
    can = Image.new('RGBA', (1920, 1080))
    x = min(1920 - cut.width - 40, int(1920 * 0.93) - cut.width)
    can.alpha_composite(cut, (max(x, 0), 0))
    can.save(os.path.join(ST, 'fg-16x9.png'), optimize=True)
    gc = grad_colour(bg34)
    open(os.path.join(ST, 'gradyan.txt'), 'w').write(gc + '\n')
    # face position check on the 3:4 layer: alpha-weighted top of the head and the eye row are reported in KAPAK.md by hand
    a = np.asarray(fg)[..., 3] > 40
    rows = np.nonzero(a.any(1))[0]
    print('fg-3x4 top', rows.min() / 1632, 'bottom', rows.max() / 1632)
    # previews with a stand-in title (Studio writes the real one)
    gcol = tuple(int(gc[i:i + 2], 16) for i in (1, 3, 5))
    FONT = 'C:/Windows/Fonts/impact.ttf'
    for tag, bg, fgi, (PW, PH), txt in (('3x4', bg34, fg, (408, 546), True), ('16x9', bg169, can, (640, 360), False)):
        p = cover(bg, PW, PH).convert('RGBA')
        f2 = fgi.resize((PW, round(fgi.height * PW / fgi.width)), Image.LANCZOS) if tag == '3x4' else fgi.resize((PW, PH), Image.LANCZOS)
        p.alpha_composite(f2, (0, PH - f2.height))
        gh = round(PH * (0.42 if txt else 0.30)); band = Image.new('RGBA', (PW, gh))
        dr = ImageDraw.Draw(band)
        for y in range(gh):
            t = y / (gh - 1); dr.line([(0, y), (PW, y)], fill=gcol + (int(255 * min(1, (t / 0.75)) ** 1.6 * 0.96),))
        p.alpha_composite(band, (0, PH - gh))
        d = ImageDraw.Draw(p)
        lines = ['JAGUAR', 'HEARTBREAK'] if txt else ['JAGUAR HEARTBREAK']
        size = 64 if txt else 46
        f = ImageFont.truetype(FONT, size)
        while max(d.textlength(l, font=f) for l in lines) > PW * (0.84 if txt else 0.5):
            size -= 2; f = ImageFont.truetype(FONT, size)
        lh = size * 0.98; y0 = PH - PH * 0.06 - lh * len(lines)
        for i, l in enumerate(lines):
            xx = (PW - d.textlength(l, font=f)) / 2 if txt else PW * 0.05
            d.text((xx, y0 + i * lh), l, font=f, fill=(255, 255, 255), stroke_width=3, stroke_fill=(20, 10, 30))
        p.convert('RGB').save(os.path.join(ST, f'onizleme-{tag}.jpg'), quality=90)
    print('gradient', gc)


if __name__ == '__main__':
    main()
