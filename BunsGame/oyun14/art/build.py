"""Peacock Limelight: cut every painted sheet (art/gen/raw) into the files the game and the store use.
  game/assets/art/sahne/   arka (the plate, softened: chef note 2), perde_ust, perde_yan, perde_on
  game/assets/art/cerceve/ cerceve (the stage proscenium; the opening is transparent)
  game/assets/art/logo/    logo
  game/assets/art/bonus/   a_<mode> round emblems of the buy cards (welcome / buy menu)
  game/assets/art/giris/   dance, revue, plume (intro plates), ad_* (painted names), free_spins, ad_toplam
  store/                   bg-3x4, fg-3x4 (1224x1632), bg-16x9, fg-16x9 (1920x1080)
Symbols: art/build_sym.py; mascot: art/is/parca.py.   python art/build.py"""
import sys, os, json; sys.path.insert(0, 'art')
from kes import *
from PIL import ImageFilter
G = 'game/assets/art/'
for d in ('sahne', 'cerceve', 'logo', 'bonus', 'giris'): os.makedirs(G + d, exist_ok=True)
os.makedirs('store', exist_ok=True)
def save(im, path, w=None, q=88):
    if w and im.width != w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(path, quality=q, method=4); return im.size
info = {}
# the back plate: softened (less detail than the board), the frame and the board carry the detail
arka = Image.open(RAW + 'arka.png').convert('RGB').filter(ImageFilter.GaussianBlur(2.2))
info['arka'] = save(arka, G + 'sahne/arka.webp', 1536, 84)
# curtains
pe = load('perde'); lab, out = comps(pe, 8)
for name, i in (('perde_ust', 0), ('perde_yan', 1), ('perde_on', 2)):
    info[name] = save(take(pe, lab, [out[i]['id']])[0], G + 'sahne/' + name + '.webp')
# frame: whole sheet (the opening x 93-1440, y 306-1275 is transparent)
info['cerceve'] = save(load('cerceve'), G + 'cerceve/cerceve.webp', None, 90)
# logo
lg = load('logo2'); info['logo'] = save(lg.crop(lg.getbbox()), G + 'logo/logo.webp', 900, 90)
# emblems (reading order of art/gen/istem/amblem.txt)
am = load('amblem'); lab, out = comps(am, 8)
for name, i in zip(['a_dance', 'a_revue', 'a_plume', 'a_bow', 'a_mystery', 'a_ante'], range(6)):
    info[name] = save(take(am, lab, [out[i]['id']])[0], G + 'bonus/' + name + '.webp', 320)
# painted names
ad = load('adlar'); lab, out = comps(ad, 8)
for name, i in zip(['ad_dance', 'ad_revue', 'ad_plume', 'ad_bow', 'ad_lime'], range(5)):
    info[name] = save(take(ad, lab, [out[i]['id']])[0], G + 'giris/' + name + '.webp', 760 if name != 'ad_lime' else 480)
if os.path.exists(RAW + 'adlar2.png'):
    ad = load('adlar2'); lab, out = comps(ad, 8)
    for name, ids in (('free_spins', [0]), ('ad_toplam', [1, 2]), ('ad_mystery', [3]), ('ad_front', [4])):
        info[name] = save(take(ad, lab, [out[i]['id'] for i in ids])[0], G + 'giris/' + name + '.webp', 640)
for k in ('dance', 'revue', 'plume'):
    info['giris_' + k] = save(Image.open(RAW + 'giris_' + k + '.png').convert('RGB'), G + 'giris/' + k + '.webp', 1536, 82)
# store art
Image.open(RAW + 'kapak_bg34.png').convert('RGB').resize((1224, 1632), Image.LANCZOS).save('store/bg-3x4.png')
Image.open(RAW + 'kapak_fg34.png').convert('RGBA').resize((1224, 1632), Image.LANCZOS).save('store/fg-3x4.png')
Image.open(RAW + 'kapak_bg169.png').convert('RGB').resize((1920, 1080), Image.LANCZOS).save('store/bg-16x9.png')
Image.open(RAW + 'kapak_fg169.png').convert('RGBA').resize((1920, 1080), Image.LANCZOS).save('store/fg-16x9.png')
json.dump(info, open('art/is/boyutlar.json', 'w'), indent=1)
print(json.dumps(info))
