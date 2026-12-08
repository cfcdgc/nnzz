"""Exports the cut art into game/assets/art/ as webp at the size the game draws it (x2 for sharp screens, never above the source).
python art/build.py"""
import os, sys, json
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); OUT = os.path.join(ROOT, 'game', 'assets', 'art')
CUT = os.path.join(HERE, 'cut'); RAW = os.path.join(HERE, 'gen', 'raw'); K2 = os.path.join(HERE, 'k2', 'sym')
sys.path.insert(0, HERE); import maskot
n = 0; kb = 0
def kaydet(im, yol, q=88):
    global n, kb
    p = os.path.join(OUT, yol + '.webp'); os.makedirs(os.path.dirname(p), exist_ok=True)
    im.save(p, 'WEBP', quality=q, method=6); n += 1; kb += os.path.getsize(p) / 1024
def olcek(im, s):
    s = min(1.0, s); return im if s >= 0.999 else im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
def enBoy(im, m):  # longest side m
    return olcek(im, m / max(im.size))
def cut(sheet, ad): return Image.open(os.path.join(CUT, sheet, ad + '.png')).convert('RGBA')
# symbols (engine id <- K2 art id)
SYM = dict(L1='10', L2='J', L3='Q', L4='K', L5='A', H5='BIRCH', H4='GINGER', H3='STOCKING', H2='GIFT', H1='SOLDIER', S='BELL',
           C1='COAL', C2='COAL_HOT', C3='COAL_WHITE', X='HAMPER', TAG='TAG')
for k, v in SYM.items(): kaydet(enBoy(Image.open(os.path.join(K2, v + '.png')).convert('RGBA'), 184), 'sym/' + k, 90)
# puppet parts at 2x their world size
W = maskot.solve()
for ad, d in W.items(): kaydet(olcek(d['img'], d['sc'] * 2), 'maskot/' + ad, 90)
# hamper frame
for ad, s in dict(rim=0.95, bottom=0.95, wallL=0.62, wallR=0.62, cornerL=0.5, cornerR=0.5, tag=0.55).items(): kaydet(olcek(cut('son_cerceve', ad), s), 'board/' + ad, 90)
kaydet(enBoy(cut('son_cerceve', 'logo'), 760), 'logo/logo', 90)
# background and props
kaydet(Image.open(os.path.join(RAW, 'son_arkaplan.png')).convert('RGB'), 'bg/far', 84)
for ad, s in dict(lantern=0.5, icicles_a=0.75, icicles_b=0.6, raven_sit=0.42, raven_fly=0.36, gifts_a=0.8, gifts_b=0.7, sleigh=0.7, frost_puff=0.4, ember=0.4, snowflake=0.25).items():
    kaydet(olcek(cut('son_nesne', ad), s), 'bg/' + ad, 88)
# bonus intro plates, painted names, emblems and fx
for k in ('night', 'sleigh', 'long'): kaydet(Image.open(os.path.join(RAW, 'son_giris_' + k + '.png')).convert('RGB'), 'giris/bg_' + k, 82)
for ad in ('ad_night', 'ad_sleigh', 'ad_long', 'ad_fs', 'ad_lash'): kaydet(enBoy(cut('son_adlar', ad), 900), 'giris/' + ad, 90)
AMB = ['amb_list', 'amb_mystery', ('amb_moon', [2, 3, 4, 5, 6]), 'fx_glow_ember', 'fx_glow_violet', 'fx_star', 'fx_spark', 'fx_ice', 'fx_smoke', 'fx_slash']
sys.path.insert(0, HERE); from kes_lib import comps, crop, trim
im, lab, cs = comps(os.path.join(RAW, 'son_amblem.png'), grow=6, min_area=800); cs.sort(key=lambda c: (round(c['box'][1] / 150), c['box'][0]))
k = 0
for a in AMB:
    if isinstance(a, tuple): a, idx = a; sel = [cs[i] for i in idx]; k = max(idx) + 1
    else: sel = [cs[k]]; k += 1
    box = (min(c['box'][0] for c in sel), min(c['box'][1] for c in sel), max(c['box'][2] for c in sel), max(c['box'][3] for c in sel))
    p = trim(crop(im, lab, [c['id'] for c in sel], box)); kaydet(enBoy(p, 300), ('amblem/' if a.startswith('amb') else 'fx/') + a.split('_', 1)[1], 90)
# emblems from other sheets
kaydet(enBoy(cut('son_maskot_govde', 'bell'), 300), 'amblem/bell', 90)
kaydet(enBoy(cut('son_nesne', 'sleigh'), 320), 'amblem/sleigh', 90)
kaydet(enBoy(cut('son_nesne', 'birch'), 300), 'amblem/birch', 90)
print(n, 'files', round(kb), 'KB ->', OUT)
