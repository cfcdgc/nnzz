"""Cover layers for Stake Engine: python kapak.py
Reads art/gen/raw/kapak_{bg34,bg169,fg34,fg169}_v1.png, writes store/bg-3x4.png fg-3x4.png (1224x1632),
bg-16x9.png fg-16x9.png (1920x1080) and editor-like previews onizleme-3x4.jpg / onizleme-16x9.jpg."""
import os, colorsys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
RAW = os.path.join(ROOT, 'art', 'gen', 'raw'); OUT = os.path.join(ROOT, 'store')
FONT = 'C:/Windows/Fonts/impact.ttf'
GRAD = (0x8A, 0x1E, 0x1A)   # deep tow red, from the cover palette; keeps the white title readable


def cover(im, W, H):
    k = max(W / im.width, H / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x, y = (im.width - W) // 2, (im.height - H) // 2; return im.crop((x, y, x + W, y + H))


def bright(im, g=0.92, s=1.06):
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255
    return ImageEnhance.Color(Image.fromarray((a ** g * 255).clip(0, 255).astype(np.uint8))).enhance(s)


def fade(fg, frac=0.20, lo=0.5):
    a = np.asarray(fg).copy(); H = a.shape[0]; y0 = int(H * (1 - frac))
    k = np.ones(H, np.float32); k[y0:] = np.linspace(1, lo, H - y0)
    a[..., 3] = (a[..., 3] * k[:, None]).astype(np.uint8); return Image.fromarray(a, 'RGBA')


def preview(bg, fg, PW, PH, title, fh):
    p = cover(bg, PW, PH).convert('RGBA')
    h = round(PH * fh); w = round(fg.width * h / fg.height)
    if w > PW: w = PW; h = round(fg.height * w / fg.width)
    p.alpha_composite(fg.resize((w, h), Image.LANCZOS), ((PW - w) // 2, PH - h))
    gh = round(PH * (0.42 if title else 0.30)); band = Image.new('RGBA', (PW, gh)); d = ImageDraw.Draw(band)
    for y in range(gh):
        t = y / (gh - 1); d.line([(0, y), (PW, y)], fill=GRAD + (int(255 * min(1, t / 0.75) ** 1.6 * 0.96),))
    p.alpha_composite(band, (0, PH - gh))
    if title:
        dr = ImageDraw.Draw(p); f = ImageFont.truetype(FONT, 70); lines = title.split('|'); y = PH - 30 - 74 * len(lines)
        for ln in lines:
            tw = dr.textlength(ln, font=f); dr.text(((PW - tw) / 2, y), ln, font=f, fill='white', stroke_width=3, stroke_fill=(40, 10, 10)); y += 74
    return p.convert('RGB')


def main():
    os.makedirs(OUT, exist_ok=True)
    for tag, (W, H), (PW, PH), fh, title in (('3x4', (1224, 1632), (408, 544), 1.0, 'HYENA|OVERDUE'), ('16x9', (1920, 1080), (640, 360), 1.0, None)):
        src = '34' if tag == '3x4' else '169'
        bg = bright(cover(Image.open(os.path.join(RAW, f'kapak_bg{src}_v1.png')).convert('RGB'), W, H))
        bg.save(os.path.join(OUT, f'bg-{tag}.png'), optimize=True)
        fg = cover(Image.open(os.path.join(RAW, f'kapak_fg{src}_v1.png')).convert('RGBA'), W, H)
        if tag == '3x4': fg = fade(fg)
        fg.save(os.path.join(OUT, f'fg-{tag}.png'), optimize=True)
        preview(bg, fg, PW, PH, title, fh).save(os.path.join(OUT, f'onizleme-{tag}.jpg'), quality=88)
        L = np.asarray(bg.convert('L')); print(tag, 'bg mean L %.0f, dark<50 %.1f%%' % (L.mean(), (L < 50).mean() * 100),
              'fg alpha cover %.0f%%' % ((np.asarray(fg)[..., 3] > 20).mean() * 100))


if __name__ == '__main__':
    main()
