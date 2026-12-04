import sys, colorsys, numpy as np
from PIL import Image, ImageDraw, ImageFont
G = r'C:/Users/cifci/Desktop/fizzlab/asteraworks/KrampusHamper'
RAW, ST, SCR = G + '/art/gen/raw/', G + '/store/', r'C:/Users/cifci/AppData/Local/Temp/claude/s/225395081225/scratchpad/'
GRAD = (0x66, 0x22, 0x13)

def fixalpha(im):
    a = np.asarray(im).astype(np.float32).copy()
    al = np.clip(a[..., 3] * 255 / 250, 0, 255); a[..., 3] = al; a[..., :3][al == 0] = 0
    return Image.fromarray(a.round().astype(np.uint8), 'RGBA')

# backgrounds
bg34 = Image.open(RAW + 'kapak_bg34.png').convert('RGB').resize((1224, 1632), Image.LANCZOS); bg34.save(ST + 'bg-3x4.png', optimize=True)
bg169 = Image.open(RAW + 'kapak_bg169.png').convert('RGB').resize((1920, 1080), Image.LANCZOS); bg169.save(ST + 'bg-16x9.png', optimize=True)
# foregrounds
f = fixalpha(Image.open(RAW + 'kapak_fg34.png').convert('RGBA')); s = 0.95
w = round(1224 * s); h = round(f.height * w / f.width); f = f.resize((w, h), Image.LANCZOS)
c34 = Image.new('RGBA', (1224, 1632), (0, 0, 0, 0)); c34.alpha_composite(f, ((1224 - w) // 2, 1632 - h)); c34.save(ST + 'fg-3x4.png', optimize=True)
f = fixalpha(Image.open(RAW + 'kapak_fg169.png').convert('RGBA'))
h = round(1080 * s); w = round(f.width * h / f.height); f = f.resize((w, h), Image.LANCZOS)
c169 = Image.new('RGBA', (1920, 1080), (0, 0, 0, 0)); c169.alpha_composite(f, (1920 - w, 1080 - h)); c169.save(ST + 'fg-16x9.png', optimize=True)

def prev(bg, fg, PW, PH, gfrac, title=None):
    p = bg.resize((PW, PH), Image.LANCZOS).convert('RGBA'); p.alpha_composite(fg.resize((PW, PH), Image.LANCZOS))
    gh = round(PH * gfrac); band = Image.new('RGBA', (PW, gh)); d = ImageDraw.Draw(band)
    for y in range(gh):
        t = y / (gh - 1); d.line([(0, y), (PW, y)], fill=GRAD + (int(255 * min(1, t / 0.75) ** 1.6 * 0.96),))
    p.alpha_composite(band, (0, PH - gh))
    if title:
        dr = ImageDraw.Draw(p); lines = title.split('|'); size = int(PH * 0.14)
        fnt = ImageFont.truetype('C:/Windows/Fonts/impact.ttf', size)
        while max(dr.textlength(l, font=fnt) for l in lines) > PW * 0.84: size -= 2; fnt = ImageFont.truetype('C:/Windows/Fonts/impact.ttf', size)
        lh = size * 0.98; y0 = PH - PH * 0.06 - lh * len(lines)
        for i, l in enumerate(lines):
            dr.text(((PW - dr.textlength(l, font=fnt)) / 2, y0 + i * lh), l, font=fnt, fill=(255, 255, 255), stroke_width=max(2, size // 25), stroke_fill=(30, 8, 8))
    return p.convert('RGB')
prev(bg34, c34, 816, 1092, 0.42).save(ST + 'onizleme-3x4.jpg', quality=90)
prev(bg169, c169, 1280, 720, 0.30).save(ST + 'onizleme-16x9.jpg', quality=90)
prev(bg34, c34, 408, 546, 0.42, 'KRAMPUS|HAMPER').save(SCR + 'izgara-aday-krampus.jpg', quality=92)

# measurements
def olc(path, tag):
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32) / 255
    mx, mn = a.max(2), a.min(2); v = mx; s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    import matplotlib.colors as mc
    hsv = mc.rgb_to_hsv(a); hue = hsv[..., 0] * 360
    col = s > 0.25
    warm = col & ((hue < 50) | (hue >= 330)); blue = col & (hue >= 170) & (hue < 260)
    Hh, Ww = v.shape; e = int(min(Hh, Ww) * 0.05)
    edge = np.concatenate([v[:e].ravel(), v[-e:].ravel(), v[:, :e].ravel(), v[:, -e:].ravel()])
    lum = (0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2])
    print(f"{tag}: V ort {v.mean()*100:.1f}, parlaklık(lum) {lum.mean()*100:.1f}, koyu(V<0.2) %{(v<0.2).mean()*100:.1f}, kenar %5 V ort {edge.mean()*100:.1f}, "
          f"sıcak (0-50/330-360°, S>0.25) %{warm.mean()*100:.1f}, mavi (170-260°) %{blue.mean()*100:.1f}, gri/beyaz (S<=0.25) %{(~col).mean()*100:.1f}")
for p, t in ((ST + 'bg-3x4.png', 'bg-3x4'), (ST + 'bg-16x9.png', 'bg-16x9'), (ST + 'onizleme-3x4.jpg', 'onizleme-3x4'), (G + '/art/k2/kapak-taslak.png', 'K2 taslak (kıyas)')):
    olc(p, t)
for p, t in ((ST + 'fg-3x4.png', 'fg-3x4'), (ST + 'fg-16x9.png', 'fg-16x9')):
    al = np.asarray(Image.open(p))[..., 3]; ys, xs = np.where(al > 128); H, W = al.shape
    print(t, Image.open(p).size, f"üst pay %{ys.min()/H*100:.1f}, x %{xs.min()/W*100:.1f}-%{xs.max()/W*100:.1f}, alfa>250 %{(al>250).mean()*100:.1f}, saydam %{(al==0).mean()*100:.1f}")
