"""Cover layers for the Studio Media Editor -> store/ (bg-3x4.png 1224x1632, bg-16x9.png 1920x1080, fg-3x4.png, fg-16x9.png
transparent; previews onizleme-3x4.jpg 408x546 / onizleme-16x9.jpg 640x360 with a title band like the editor's).
python art/kapak.py"""
import os
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
K = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(K, 'gen', 'raw'); O = os.path.join(K, '..', 'store')
GRAD = (34, 96, 92)            # deep teal of the hall (gradient band behind the title)
def cover(im, W, H):
    k = max(W / im.width, H / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x, y = (im.width - W) // 2, (im.height - H) // 2; return im.crop((x, y, x + W, y + H))
def parlat(fg, g=0.6, b=1.15):
    # chef 4 Dec: the cover was darker than the real covers of the grid; lift the raven's shadows (blue-black, not grey), keep punch
    from PIL import ImageFilter
    a = fg.split()[3]; rgb = fg.convert('RGB').point(lambda v: int(255 * ((v / 255) ** g)))
    rgb = ImageEnhance.Brightness(rgb).enhance(b); rgb = ImageEnhance.Color(rgb).enhance(1.15)
    rgb = rgb.filter(ImageFilter.UnsharpMask(radius=3, percent=60, threshold=2)); rgb.putalpha(a); return rgb
def temiz(fg):
    # drop near-transparent fringe, keep soft edges
    a = fg.split()[3].point(lambda v: 0 if v < 10 else v); fg.putalpha(a); return fg
bg34 = cover(Image.open(os.path.join(R, 'c1-kapak-bg-3x4.png')).convert('RGB'), 1224, 1632)
bg34 = ImageEnhance.Brightness(bg34).enhance(1.16); bg34.save(os.path.join(O, 'bg-3x4.png'), optimize=True)
bg169 = cover(Image.open(os.path.join(R, 'c2-kapak-bg-16x9.png')).convert('RGB'), 1920, 1080)
bg169 = ImageEnhance.Brightness(bg169).enhance(1.16); bg169.save(os.path.join(O, 'bg-16x9.png'), optimize=True)
fg34 = parlat(temiz(Image.open(os.path.join(R, 'c3-kapak-fg-3x4.png')).convert('RGBA').resize((1224, 1632), Image.LANCZOS))); fg34.save(os.path.join(O, 'fg-3x4.png'), optimize=True)
fg169 = parlat(temiz(Image.open(os.path.join(R, 'c4-kapak-fg-16x9.png')).convert('RGBA').resize((1920, 1080), Image.LANCZOS))); fg169.save(os.path.join(O, 'fg-16x9.png'), optimize=True)
font = None
for f in ('C:/Windows/Fonts/impact.ttf', 'C:/Windows/Fonts/arialbd.ttf'):
    if os.path.exists(f): font = f; break
for tag, bg, fg, (PW, PH), txt in (('3x4', bg34, fg34, (408, 546), True), ('16x9', bg169, fg169, (640, 360), False)):
    p = bg.resize((PW, PH), Image.LANCZOS).convert('RGBA'); p.alpha_composite(fg.resize((PW, PH), Image.LANCZOS))
    gh = round(PH * (0.36 if txt else 0.28)); band = Image.new('RGBA', (PW, gh))
    for y in range(gh):
        t = y / (gh - 1); ImageDraw.Draw(band).line([(0, y), (PW, y)], fill=GRAD + (int(255 * min(1, t / 0.75) ** 1.6 * 0.95),))
    p.alpha_composite(band, (0, PH - gh))
    d = ImageDraw.Draw(p); size = 46 if txt else 40; fnt = ImageFont.truetype(font, size)
    lines = ['FOLDWING', 'AIRMAIL'] if txt else ['FOLDWING AIRMAIL']
    y = PH - len(lines) * (size + 4) - 14
    for ln in lines:
        w = d.textlength(ln, font=fnt); d.text(((PW - w) / 2 if txt else 22, y), ln, font=fnt, fill=(255, 244, 224), stroke_width=2, stroke_fill=(30, 10, 6)); y += size + 4
    p.convert('RGB').save(os.path.join(K, '..', 'qa', 'kapak', f'onizleme-{tag}.jpg'), quality=90)
print('ok')
