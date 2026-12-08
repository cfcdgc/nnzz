"""Kapak katmanlarını kurar (AW44 Tarantula Overture, 4 Ara 2026). python art/gen/kapak_kur.py
raw/kapak_bg34, kapak_bg169, kapak_fg34, kapak_fg169 -> store/ (bg/fg, önizlemeler, ızgara adayı, ölçüler)."""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi
G = r'C:/Users/cifci/Desktop/fizzlab/asteraworks/TarantulaOverture'
RAW, ST = G + '/art/gen/raw/', G + '/store/'
GRAD = tuple(int(sys.argv[1].lstrip('#')[i:i + 2], 16) for i in (0, 2, 4)) if len(sys.argv) > 1 else (0x5A, 0x12, 0x3C)

def fixalpha(im, fade=0.0):
    a = np.asarray(im.convert('RGBA')).astype(np.float32).copy()
    al = np.clip(a[..., 3] * 255 / 250, 0, 255)
    if fade:  # alt kenar yumuşak sönüm (kapak-tiklanma: alt %20)
        H = al.shape[0]; y = np.linspace(0, 1, H)[:, None]
        al *= 1 - 0.85 * np.clip((y - (1 - fade)) / fade, 0, 1) ** 1.5
    a[..., 3] = al; a[..., :3][al == 0] = 0
    return Image.fromarray(a.round().astype(np.uint8), 'RGBA')

bg34 = Image.open(RAW + 'kapak_bg34.png').convert('RGB').resize((1224, 1632), Image.LANCZOS); bg34.save(ST + 'bg-3x4.png', optimize=True)
bg169 = Image.open(RAW + 'kapak_bg169.png').convert('RGB').resize((1920, 1080), Image.LANCZOS); bg169.save(ST + 'bg-16x9.png', optimize=True)
c34 = fixalpha(Image.open(RAW + 'kapak_fg34.png'), 0.20).resize((1224, 1632), Image.LANCZOS)
_t = Image.new('RGBA', (1224, 1632), (0, 0, 0, 0)); _t.alpha_composite(c34, (0, 49)); c34 = _t  # tacın üstüne ~%3 pay; alt kenar sönümlü
c34.save(ST + 'fg-3x4.png', optimize=True)
c169 = fixalpha(Image.open(RAW + 'kapak_fg169.png'), 0.15).resize((1920, 1080), Image.LANCZOS); c169.save(ST + 'fg-16x9.png', optimize=True)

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
            dr.text(((PW - dr.textlength(l, font=fnt)) / 2, y0 + i * lh), l, font=fnt, fill=(255, 255, 255), stroke_width=max(2, size // 25), stroke_fill=(30, 8, 20))
    return p.convert('RGB')
prev(bg34, c34, 816, 1092, 0.42, 'TARANTULA|OVERTURE').save(ST + 'onizleme-3x4.jpg', quality=90)
prev(bg169, c169, 1280, 720, 0.30).save(ST + 'onizleme-16x9.jpg', quality=90)
prev(bg34, c34, 408, 546, 0.42, 'TARANTULA|OVERTURE').save(ST + 'izgara-aday.png')

def olc(path, tag):
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32) / 255
    import matplotlib.colors as mc
    hsv = mc.rgb_to_hsv(a); hue, s, v = hsv[..., 0] * 360, hsv[..., 1], hsv[..., 2]; col = s > 0.25
    green = col & (hue >= 70) & (hue < 190); Hh, Ww = v.shape; e = int(min(Hh, Ww) * 0.05)
    edge = np.concatenate([v[:e].ravel(), v[-e:].ravel(), v[:, :e].ravel(), v[:, -e:].ravel()])
    print(f"{tag}: V ort {v.mean()*100:.1f}, koyu(V<0.2) %{(v<0.2).mean()*100:.1f}, kenar %5 V ort {edge.mean()*100:.1f}, alt %35 V {v[int(Hh*.65):].mean()*100:.1f}, yeşil/turkuaz %{green.mean()*100:.2f}")
for p, t in ((ST + 'bg-3x4.png', 'bg-3x4'), (ST + 'bg-16x9.png', 'bg-16x9'), (G + '/art/k2/kapak-taslak.png', 'K2 taslak')):
    olc(p, t)
for p, t in ((ST + 'fg-3x4.png', 'fg-3x4'), (ST + 'fg-16x9.png', 'fg-16x9')):
    im = np.asarray(Image.open(p)); al = im[..., 3]; ys, xs = np.where(al > 128); H, W = al.shape
    # yüz: açık ten pikselleri (V>0.55, S<0.40, R>=G) üst %65'te en büyük bileşen
    rgb = im[..., :3].astype(np.float32) / 255; mx, mn = rgb.max(2), rgb.min(2); sat = (mx - mn) / np.maximum(mx, 1e-6)
    skin = (al > 200) & (mx > 0.55) & (sat < 0.40) & (rgb[..., 0] >= rgb[..., 1]); skin[int(H * .65):] = False
    lab, n = ndi.label(ndi.binary_opening(skin, iterations=2)); sz = ndi.sum(np.ones_like(lab), lab, range(1, n + 1))
    fy, fx = np.where(lab == 1 + int(np.argmax(sz)))
    print(t, Image.open(p).size, f"kutu x %{xs.min()/W*100:.1f}-%{xs.max()/W*100:.1f}, y %{ys.min()/H*100:.1f}-%{ys.max()/H*100:.1f}; "
          f"yüz (ten) y %{fy.min()/H*100:.1f}-%{fy.max()/H*100:.1f}, x %{fx.min()/W*100:.1f}-%{fx.max()/W*100:.1f}; saydam %{(al==0).mean()*100:.1f}")
