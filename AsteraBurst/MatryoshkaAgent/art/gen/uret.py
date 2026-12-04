"""Dalga 2: kodla uretilen katmanlar + rakam atlasi + magaza katmanlari (1 Aralik 2026).
python art/gen/uret.py   (kes2.py'den sonra)
- yeni parcalarda alfa duzeltme (model en cok 253 veriyor -> 255)
- rakam atlasi: rakam_ham/ -> rakam/rakam_{mavi,mor,altin}.png + .json (glif yuksekligi 160 px)
- isik ve golge: lamba konisi, mikrofilm halesi, altin hale, bebek golgesi, masa ustu golgesi, Deep Cover / Red Square isik katmanlari
- kar: tane spritelari + dongulu kar katmanlari; disari (pencere disi) katmanlari 16:9 ve 9:16
- magaza: store/bg-16x9.png, bg-3x4.png, fg-3x4.png (1224x1632), fg-16x9.png
"""
import os, json, glob
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

H = os.path.dirname(os.path.abspath(__file__)); G = os.path.normpath(os.path.join(H, '..', '..'))
P = os.path.join(G, 'art', 'parca'); ST = os.path.join(G, 'store')
rng = np.random.default_rng(1201)


def kaydet(arr, *yol):
    f = os.path.join(P, *yol); os.makedirs(os.path.dirname(f), exist_ok=True)
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).save(f, optimize=True); return f


# 1. alfa duzeltme (yalniz dalga 2 klasorleri; K2'nin duz art/parca/*.png'lerine dokunulmaz)
for grup in ('bebek', 'nesne', 'casus', 'masa', 'logo', 'rakam_ham', 'ui'):
    for f in glob.glob(os.path.join(P, grup, '*.png')):
        a = np.asarray(Image.open(f).convert('RGBA')).astype(np.float32)
        if a[..., 3].max() >= 255:
            continue
        a[..., 3] = np.clip(a[..., 3] * 255 / 250, 0, 255)
        Image.fromarray(a.astype(np.uint8)).save(f, optimize=True)

# 1a. altin bebek: kenara gomulu soluk hale seridini at (kenardan 8 px icinde, parlak ve az doygun pikseller)
for ad in ('altin_ust', 'altin_alt'):
    f = os.path.join(P, 'bebek', ad + '.png'); a = np.asarray(Image.open(f).convert('RGBA')).astype(np.float32)
    rgb = a[..., :3]; mx, mn = rgb.max(-1), rgb.min(-1); sat = (mx - mn) / np.maximum(mx, 1)
    d = ndi.distance_transform_edt(a[..., 3] > 128)
    hale = (d < 8) & (mn > 150) & (sat < .42)
    hale = ndi.binary_dilation(hale, iterations=1) & (d < 9)
    m = (a[..., 3] > 128) & ~hale; m = ndi.binary_opening(m, iterations=1)
    lb, nn = ndi.label(m); m = lb == (1 + int(np.argmax(ndi.sum(m, lb, range(1, nn + 1))))); m = ndi.binary_fill_holes(m)
    a[..., 3] = ndi.gaussian_filter(m.astype(np.float32), .7) * 255
    Image.fromarray(a.astype(np.uint8)).save(f, optimize=True)

# 1b. kart ve panel resimleri: kenardaki yari saydam 1-2 px cizgiyi at (4 px iceri kirp, tam opak)
for f in glob.glob(os.path.join(P, 'ui', 'kart_*.png')) + glob.glob(os.path.join(P, 'ui', 'panel*.png')):
    im = Image.open(f).convert('RGBA'); a = np.asarray(im)
    if a[..., 3].min() == 255:   # zaten kirpilmis (tekrar calistirmada kuculmesin)
        continue
    ys, xs = np.where(a[..., 3] > 200)
    k = a[ys.min() + 4:ys.max() - 3, xs.min() + 4:xs.max() - 3].copy(); k[..., 3] = 255
    Image.fromarray(k).save(f, optimize=True)

# 1c. casus on yaka parcasi: govde ile ayni tuval; kurk yakanin boynu onden orten iki pervazi (bas govdenin ONUNDE, bu parcanin ARKASINDA)
g = np.asarray(Image.open(os.path.join(P, 'casus', 'govde.png')).convert('RGBA')).astype(np.float32); gh, gw = g.shape[:2]
lum = g[..., :3].mean(-1); yy, xx = np.mgrid[0:gh, 0:gw]
m = (lum > 140) & (g[..., 3] > 128) & (yy > gh * .13) & (yy < gh * .62) & (xx > gw * .18) & (xx < gw * .82)
m = ndi.binary_closing(m, iterations=4); m = ndi.binary_fill_holes(m)
lab, n = ndi.label(m); sz = ndi.sum(m, lab, range(1, n + 1)); m = np.isin(lab, [i + 1 for i, s_ in enumerate(sz) if s_ > 3000])
al = ndi.gaussian_filter(ndi.binary_dilation(m, iterations=2).astype(np.float32), 1.2) * g[..., 3]
rampa = lambda v, a_, b_: np.clip((v - a_) / (b_ - a_), 0, 1)   # kesik kenarlar yumusak (alttaki govdeyle ayni piksel, yalniz bas uzerinde gorunur)
al *= rampa(yy, gh * .13, gh * .19) * rampa(xx, gw * .18, gw * .26) * rampa(-xx, -gw * .82, -gw * .74)
kaydet(np.dstack([g[..., :3], al]), 'casus', 'govde_yaka_on.png')

# 2. rakam atlasi
KAR = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'x', '.', 'K']
AD = {'x': 'x', '.': 'nokta', 'K': 'K'}


def renklendir(a, koyu, orta, acik):
    """gumus glifi tek renge cevir: parlaklik -> koyu..orta..acik gradyani (konturu ve parlamayi korur)"""
    rgb = a[..., :3].astype(np.float32) / 255
    L = rgb.max(-1) * .6 + rgb.mean(-1) * .4
    k, o, c = (np.array(v, np.float32) / 255 for v in (koyu, orta, acik))
    t = L[..., None]
    lo = k + (o - k) * np.clip(t / .55, 0, 1)
    hi = o + (c - o) * np.clip((t - .55) / .45, 0, 1)
    out = np.where(t < .55, lo, hi)
    return np.dstack([out * 255, a[..., 3]])


setler = {
    'mavi': ('g', lambda a: renklendir(a, (8, 22, 60), (40, 120, 225), (225, 242, 255))),
    'mor': ('g', lambda a: renklendir(a, (34, 8, 58), (150, 60, 230), (245, 225, 255))),
    'altin': ('a', lambda a: a.astype(np.float32)),
}
ham = {}
for on in 'ga':
    for c in KAR:
        ham[on + c] = np.asarray(Image.open(os.path.join(P, 'rakam_ham', on + AD.get(c, c) + '.png')).convert('RGBA'))
for ad, (on, fn) in setler.items():
    boy = np.median([ham[on + c].shape[0] for c in '0123456789'])
    s = 160 / boy
    glif = {}
    for c in KAR:
        im = Image.fromarray(fn(ham[on + c]).clip(0, 255).astype(np.uint8))
        glif[c] = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    W = sum(g.width + 6 for g in glif.values()) + 6; Hh = max(g.height for g in glif.values()) + 12
    atl = Image.new('RGBA', (W, Hh)); x = 6; fr = {}
    for c, g in glif.items():
        y = Hh - 6 - g.height if c not in 'x' else (Hh - g.height) // 2   # rakamlar ve nokta tabana oturur, x ortada
        if c == '.':
            y = Hh - 6 - g.height
        atl.paste(g, (x, y)); fr[c] = {'x': x, 'y': y, 'w': g.width, 'h': g.height}; x += g.width + 6
    os.makedirs(os.path.join(P, 'rakam'), exist_ok=True)
    atl.save(os.path.join(P, 'rakam', f'rakam_{ad}.png'), optimize=True)
    json.dump({'image': f'rakam_{ad}.png', 'glyphHeight': 160, 'baseline': Hh - 6, 'frames': fr,
               'not': 'x = carpim isareti; nokta tabana oturur; tasarim yuksekligi 160 px (oyunda >= 28 px olcekle)'},
              open(os.path.join(P, 'rakam', f'rakam_{ad}.json'), 'w'), indent=1)


# 3. isik ve golge katmanlari (yumusak, merkezden sonen; sert kenar yok)
def radyal(w, h, renk, guc=1.0, us=2.0):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt(((x - w / 2) / (w / 2)) ** 2 + ((y - h / 2) / (h / 2)) ** 2)
    al = np.clip(1 - d, 0, 1) ** us * 255 * guc
    return np.dstack([np.full((h, w), c, np.float32) for c in renk] + [al])


# lamba konisi: tepe ortada dar, asagi genisler; yanlara ve asagi yumusak soner (blend add/screen, pivot ust orta)
w, h = 1100, 1250
y, x = np.mgrid[0:h, 0:w].astype(np.float32)
t = y / h
yari = 70 + t * (w / 2 - 70)
yan = np.clip(1 - np.abs(x - w / 2) / yari, 0, 1) ** 1.6
boy = np.clip(1 - t, 0, 1) ** 1.3 * np.clip(t / .04, 0, 1)
al = yan * boy * 150
kaydet(np.dstack([np.full((h, w), 235), np.full((h, w), 245), np.full((h, w), 255), al]), 'isik', 'lamba_isik.png')
kaydet(radyal(700, 700, (255, 240, 200), .9, 2.2), 'isik', 'lamba_parilti.png')
kaydet(radyal(900, 900, (255, 40, 50), 1.0, 1.8), 'isik', 'mikrofilm_hale.png')
kaydet(radyal(1400, 1600, (255, 205, 90), .85, 1.7), 'isik', 'altin_hale.png')
kaydet(radyal(900, 1000, (190, 210, 255), .7, 1.8), 'isik', 'siyah_hale.png')
# mikrofilm isik hali: parlak kopya (parlaklik + kirmizi ic isik), parca ayni boy
mf = np.asarray(Image.open(os.path.join(P, 'nesne', 'mikrofilm.png')).convert('RGBA')).astype(np.float32)
par = mf.copy(); par[..., 0] = np.clip(mf[..., 0] * 1.25 + 30, 0, 255); par[..., 1] = np.clip(mf[..., 1] * 1.1 + 10, 0, 255); par[..., 2] = np.clip(mf[..., 2] * 1.1 + 10, 0, 255)
kaydet(par, 'nesne', 'mikrofilm_parlak.png')
# bebek temas golgesi (multiply), masa ustu golgesi (arka kenar ve iki yan koyulasir; casus golgesi ortada)
kaydet(radyal(640, 150, (10, 25, 40), .75, 1.4), 'golge', 'bebek_golge.png')
masa = Image.open(os.path.join(P, 'masa', 'masa.png')); mw, mh = masa.size
felt_h = int(mh * .58)
y, x = np.mgrid[0:felt_h, 0:mw].astype(np.float32)
arka = np.clip(1 - y / (felt_h * .45), 0, 1) ** 1.5 * .45
yan = (np.abs(x - mw / 2) / (mw / 2)) ** 3 * .35
casus = np.exp(-(((x - mw * .5) / (mw * .16)) ** 2) - ((y / (felt_h * .55)) ** 2)) * .35
al = np.clip(arka + yan + casus, 0, .7) * 255 * (np.asarray(masa.convert('RGBA'))[:felt_h, :, 3] / 255.0)   # yalniz masanin ustunde
kaydet(np.dstack([np.full((felt_h, mw), 6), np.full((felt_h, mw), 20), np.full((felt_h, mw), 34), al]), 'golge', 'masa_ust_golge.png')

# Deep Cover ve Red Square isik katmanlari (16:9 ve 9:16; pencere kutusu kes2-liste.txt'ten)
PEN = {'169': ((2048, 1152), (357, 160, 1685, 623)), '916': ((1152, 2048), (189, 200, 962, 1001))}
for k, ((W_, H_), (x0, y0, x1, y1)) in PEN.items():
    y, x = np.mgrid[0:H_, 0:W_].astype(np.float32)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    dpen = np.sqrt(((x - cx) / ((x1 - x0) * .8)) ** 2 + ((y - cy) / ((y1 - y0) * 1.1)) ** 2)
    # Deep Cover: multiply renk perdesi (oda koyu lacivert-mor, pencere acik kalir)
    pen = np.clip(1 - dpen, 0, 1) ** 1.2
    rgb = np.stack([70 + 120 * pen, 80 + 130 * pen, 150 + 100 * pen], -1)
    kaydet(np.dstack([rgb, np.full((H_, W_), 255)]), 'isik', f'deepcover_perde_{k}.png')
    # Red Square: screen/add kirmizi-altin parilti (pencereden ve alttan yukselen)
    alt = np.clip(1 - (H_ - y) / (H_ * .55), 0, 1) ** 1.8
    glow = np.clip(np.clip(1 - dpen * .8, 0, 1) ** 1.5 * .8 + alt * .6, 0, 1)
    rgb = np.stack([np.full((H_, W_), 255.), 60 + 120 * glow, 30 + 40 * glow], -1)
    kaydet(np.dstack([rgb, glow * 200]), 'isik', f'redsquare_parilti_{k}.png')
# Deep Cover projektor huzmesi (add, pivot ust orta, dondurulerek tarar)
w, h = 600, 1500
y, x = np.mgrid[0:h, 0:w].astype(np.float32); t = y / h
yari = 30 + t * (w / 2 - 30)
al = np.clip(1 - np.abs(x - w / 2) / yari, 0, 1) ** 2 * (np.clip(1 - t, 0, 1) ** .9) * np.clip(t / .03, 0, 1) * 120
kaydet(np.dstack([np.full((h, w), 200), np.full((h, w), 225), np.full((h, w), 255), al]), 'isik', 'deepcover_huzme.png')
# Red Square isin yelpazesi (add, merkez pivot, yavas doner): yumusak kenarli 16 isin
w = 1600; y, x = np.mgrid[0:w, 0:w].astype(np.float32); dx, dy = x - w / 2, y - w / 2
r = np.sqrt(dx ** 2 + dy ** 2) / (w / 2); ang = np.arctan2(dy, dx)
isin = (0.5 + 0.5 * np.cos(ang * 16)) ** 6
al = isin * np.clip(1 - r, 0, 1) ** 1.4 * np.clip(r / .08, 0, 1) * 170
kaydet(np.dstack([np.full((w, w), 255), np.full((w, w), 200), np.full((w, w), 110), al]), 'isik', 'redsquare_isinlar.png')

# 4. kar: tane spritelari ve dongulu katmanlar (dikeyde dikissiz)
for i, s in enumerate((24, 48, 96), 1):
    kaydet(radyal(s, s, (255, 255, 255), 1.0, 1.6), 'arkaplan', f'kar_tane{i}.png')
for k, (W_, H_) in {'169': (2048, 1152), '916': (1152, 2048)}.items():
    for katman, (adet, rmin, rmax, bl, opak) in {'uzak': (520, 1.2, 3.0, 1.2, .55), 'yakin': (110, 3.5, 8.0, 2.5, .8)}.items():
        al = np.zeros((H_, W_), np.float32)
        yy, xx = np.mgrid[0:H_, 0:W_]
        for _ in range(adet):
            cx, cy, rr = rng.uniform(0, W_), rng.uniform(0, H_), rng.uniform(rmin, rmax)
            for oy in (-H_, 0, H_):
                y0, y1 = int(max(0, cy + oy - rr * 3)), int(min(H_, cy + oy + rr * 3))
                x0, x1 = int(max(0, cx - rr * 3)), int(min(W_, cx + rr * 3))
                if y1 <= y0 or x1 <= x0:
                    continue
                d = np.sqrt((xx[y0:y1, x0:x1] - cx) ** 2 + (yy[y0:y1, x0:x1] - cy - oy) ** 2) / rr
                al[y0:y1, x0:x1] = np.maximum(al[y0:y1, x0:x1], np.clip(1.3 - d, 0, 1) * opak * rng.uniform(.6, 1))
        al = ndi.gaussian_filter(al, bl, mode='wrap') * 255 * 1.6
        kaydet(np.dstack([np.full((H_, W_), 255), np.full((H_, W_), 255), np.full((H_, W_), 255), al]), 'arkaplan', f'kar_{katman}_{k}.png')

# 5. pencere disi katmanlari: disari gorunumu pencere kutusunu %8 payla (paralaks) kaplayacak sekilde tuvale yerlesir
dis = Image.open(os.path.join(H, 'raw', 'disari.png')).convert('RGB')
for k, ((W_, H_), (x0, y0, x1, y1)) in PEN.items():
    bw, bh = (x1 - x0) * 1.16, (y1 - y0) * 1.16
    s = max(bw / dis.width, bh / dis.height)
    im = dis.resize((round(dis.width * s), round(dis.height * s)), Image.LANCZOS)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    tuval = Image.new('RGB', (W_, H_), (150, 185, 225))
    tuval.paste(im, (round(cx - im.width / 2), round(cy - im.height * .55)))
    tuval.save(os.path.join(P, 'arkaplan', f'disari_{k}.jpg'), quality=90)


# 6. tam oda bilesimi (onizleme + magaza arka plani): disari + kar uzak + oda + kar yakin
def bilesim(k):
    W_, H_ = PEN[k][0]
    b = Image.open(os.path.join(P, 'arkaplan', f'disari_{k}.jpg')).convert('RGBA')
    b.alpha_composite(Image.open(os.path.join(P, 'arkaplan', f'kar_uzak_{k}.png')))
    b.alpha_composite(Image.open(os.path.join(P, 'arkaplan', f'oda_{k}.png')))
    b.alpha_composite(Image.open(os.path.join(P, 'arkaplan', f'kar_yakin_{k}.png')))
    return b


for k in PEN:
    bilesim(k).convert('RGB').save(os.path.join(P, 'arkaplan', f'oda_tam_{k}.jpg'), quality=88)
os.makedirs(ST, exist_ok=True)
bilesim('169').convert('RGB').resize((1920, 1080), Image.LANCZOS).save(os.path.join(ST, 'bg-16x9.png'), optimize=True)
b = bilesim('916').convert('RGB')                      # 1152x2048 -> ust 3:4 kesit (pencere ve aski icinde)
b.crop((0, 0, 1152, 1536)).resize((1224, 1632), Image.LANCZOS).save(os.path.join(ST, 'bg-3x4.png'), optimize=True)


# 7. on planlar: 3:4 tuval 1224x1632 (sec: fg_3x4_v2), figur %94, sac ustu %3 pay, alt %20 yumusak sonum
def alt_sonum(a, pay=.20):
    h = a.shape[0]; y = np.arange(h, dtype=np.float32)[:, None]
    f = np.clip((h - y) / (h * pay), 0, 1) ** 1.2
    a = a.astype(np.float32); a[..., 3] *= f; return a


fg = Image.open(os.path.join(H, 'raw', 'fg_3x4_v2.png')).convert('RGBA')
W_, H_ = 1224, 1632; s = .94 * W_ / fg.width
im = fg.resize((round(fg.width * s), round(fg.height * s)), Image.LANCZOS)
a = np.asarray(im).astype(np.float32); a[..., 3] = np.clip(a[..., 3] * 255 / 250, 0, 255)
tuval = Image.new('RGBA', (W_, H_)); tuval.paste(Image.fromarray(a.astype(np.uint8)), ((W_ - im.width) // 2, round(H_ * .03)))
Image.fromarray(alt_sonum(np.asarray(tuval)).astype(np.uint8)).save(os.path.join(ST, 'fg-3x4.png'), optimize=True)
fg = np.asarray(Image.open(os.path.join(H, 'raw', 'fg_16x9.png')).convert('RGBA')).astype(np.float32)
fg[..., 3] = np.clip(fg[..., 3] * 255 / 250, 0, 255)
Image.fromarray(alt_sonum(fg, .15).astype(np.uint8)).save(os.path.join(ST, 'fg-16x9.png'), optimize=True)
print('tamam')
