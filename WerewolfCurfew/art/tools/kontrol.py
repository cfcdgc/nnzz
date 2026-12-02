# AW27 art control sheet -> orkestra/kanit02/AW27-sanat.jpg (run from art/: python tools/kontrol.py)
import os
from PIL import Image, ImageDraw
G = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))) + '/'
A = G + 'game/assets/art/'
OUTP = os.path.normpath(G + '../../orkestra/kanit02/AW27-sanat.jpg')
W = 1920
sheet = Image.new('RGB', (W, 2060), (26, 28, 36)); d = ImageDraw.Draw(sheet)
def lab(x, y, t): d.rectangle([x, y, x + 7 * len(t) + 6, y + 14], fill=(0, 0, 0)); d.text((x + 3, y + 1), t, fill=(255, 230, 80))
def tile(im, size, bgc):
    im = im.convert('RGBA'); s = min(size[0] / im.width, size[1] / im.height)
    r = im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.LANCZOS)
    b = Image.new('RGBA', size, bgc + (255,)); b.alpha_composite(r, ((size[0] - r.width) // 2, (size[1] - r.height) // 2)); return b.convert('RGB')
sheet.paste(Image.open(G + 'art/out/sahne_land.png').resize((1280, 720)), (0, 0)); lab(4, 4, 'sahne 1280x720 (bar yer tutucu): tahta+cerceve %86,5 Y, hucre 88, doluluk ortanca %87')
sheet.paste(Image.open(G + 'art/out/sahne_port.png').resize((405, 720)), (1280, 0)); lab(1284, 4, 'dikey oneri 720x1280')
sheet.paste(tile(Image.open(G + 'art/maskot-birlesik.png'), (235, 720), (232, 120, 168)), (1685, 0)); lab(1689, 4, 'maskot birlesik')
y = 730
names = ['L1', 'L2', 'L3', 'L4', 'L5', 'H1', 'H2', 'H3', 'H4', 'H5', 'W', 'S']
for i, n in enumerate(names):
    sheet.paste(tile(Image.open(A + f'sym/{n}.webp'), (150, 150), (20, 26, 38)), (i * 160, y)); lab(i * 160 + 2, y + 2, n)
y = 890; lab(0, y, '60 px serit')
for i, n in enumerate(names):
    sheet.paste(tile(Image.open(A + f'sym/{n}.webp'), (60, 60), (20, 26, 38)), (90 + i * 62, y))
y = 960
parts = sorted(f for f in os.listdir(A + 'sym') if '_' in f)
for i, f in enumerate(parts):
    sheet.paste(tile(Image.open(A + 'sym/' + f), (110, 110), (150, 70, 140) if i % 2 else (60, 140, 90)), (i * 118, y)); lab(i * 118 + 2, y + 2, f[:-5])
y = 1080
mp = [f for f in sorted(os.listdir(A + 'maskot')) if f.endswith('.webp')]
for i, f in enumerate(mp):
    sheet.paste(tile(Image.open(A + 'maskot/' + f), (130, 130), (232, 120, 168) if i % 2 else (90, 200, 140)), (i * 136, y)); lab(i * 136 + 2, y + 2, f[:-5])
y = 1220
for i, n in enumerate(['inn_sign', 'bracket', 'lantern', 'barricade', 'cloud_a', 'cloud_b', 'fog']):
    sheet.paste(tile(Image.open(A + f'bg/{n}.webp'), (150, 120), (232, 120, 168)), (i * 156, y)); lab(i * 156 + 2, y + 2, n)
fxn = ['moon_p0_new', 'moon_p1_crescent', 'moon_p2_half', 'moon_p3_gibbous', 'moon_p4_full', 'moon_p5_blood', 'bat_body', 'bat_wingL', 'bat_wingR', 'hole_rim',
       'splinter_a', 'bell', 'slash_light', 'spark', 'beam', 'glow_silver']
for i, n in enumerate(fxn):
    sheet.paste(tile(Image.open(A + f'fx/{n}.webp'), (80, 80), (30, 40, 70)), (1100 + (i % 10) * 82, y + (i // 10) * 84))
lab(1100, y - 14, 'fx: ay evreleri x1..x25 + kanli x100, yarasa, delik, kiymik, can, isik')
y = 1360
for i, n in enumerate(['howl', 'onebadnight', 'curfewbell', 'fullmoon', 'mysterymoon', 'unhinged']):
    sheet.paste(tile(Image.open(A + f'bonus/{n}.webp'), (150, 150), (20, 26, 38)), (i * 156, y)); lab(i * 156 + 2, y + 2, n)
y = 1520
sheet.paste(tile(Image.open(A + 'logo/logo.webp'), (420, 250), (232, 120, 168)), (0, y)); lab(2, y + 2, 'logo')
sheet.paste(tile(Image.open(G + 'store/fg-3x4.png'), (300, 400), (60, 170, 90)), (430, y)); lab(432, y + 2, 'fg-3x4 seffaf')
sheet.paste(tile(Image.open(G + 'store/onizleme-3x4.jpg'), (300, 400), (0, 0, 0)), (740, y)); lab(742, y + 2, 'kapak onizleme 3:4')
sheet.paste(tile(Image.open(G + 'store/fg-16x9.png'), (440, 250), (60, 170, 90)), (1050, y)); lab(1052, y + 2, 'fg-16x9 seffaf')
sheet.paste(tile(Image.open(G + 'store/onizleme-16x9.jpg'), (440, 250), (0, 0, 0)), (1480, y)); lab(1482, y + 2, 'kapak onizleme 16:9')
sheet.paste(tile(Image.open(G + 'store/bg-3x4.png'), (160, 214), (0, 0, 0)), (1050, y + 260)); lab(1052, y + 262, 'bg-3x4')
sheet.paste(tile(Image.open(G + 'store/bg-16x9.png'), (380, 214), (0, 0, 0)), (1220, y + 260)); lab(1222, y + 262, 'bg-16x9')
sheet.save(OUTP, quality=82); print(OUTP, sheet.size, os.path.getsize(OUTP))
