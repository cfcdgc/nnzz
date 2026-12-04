"""BG38: export every game texture to game/assets/art/<group>/<name>.webp from the cut pieces (art/gen/kes), the K2 symbols
(art/k2/sembol) and the raw paintings (art/gen/raw). Run from anywhere: python varlik.py [grup ...]"""
import os, sys
from PIL import Image, ImageEnhance
HERE = os.path.dirname(os.path.abspath(__file__)); ART = os.path.normpath(os.path.join(HERE, '..'))
GAME = os.path.normpath(os.path.join(ART, '..', 'game', 'assets', 'art')); KES = os.path.join(ART, 'gen', 'kes'); RAW = os.path.join(ART, 'gen', 'raw')


def kaydet(im, grup, ad, mx=None, q=90):
    d = os.path.join(GAME, grup); os.makedirs(d, exist_ok=True)
    if mx and max(im.size) > mx:
        k = mx / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    im.save(os.path.join(d, ad + '.webp'), 'WEBP', quality=q, method=6); return im.size


def sym():
    S = {'10': '10', 'J': 'J', 'Q': 'Q', 'K': 'K', 'A': 'A', 'tub': 'tub', 'gramophone': 'gramophone', 'record': 'record',
         'collar': 'collar', 'wild': 'wild', 'bonus': 'bonus', 'seized': 'seized'}
    for ad, src in S.items(): print('sym', ad, kaydet(Image.open(os.path.join(ART, 'k2', 'sembol', src + '.png')).convert('RGBA'), 'sym', ad, 240))
    # the chubby chandelier (Aşama B: the K2 one was the weakest at 60 px)
    print('sym chandelier', kaydet(Image.open(os.path.join(KES, 'fx', 'chandelier.png')).convert('RGBA'), 'sym', 'chandelier', 240))


def sahne():
    for ad in ['header', 'boom', 'deck', 'lever', 'tag', 'mast', 'post', 'badge', 'stamp']:
        print('sahne', ad, kaydet(Image.open(os.path.join(KES, 'sahne', ad + '.png')).convert('RGBA'), 'sahne', ad, 1000))
    ht = Image.open(os.path.join(KES, 'sahne', 'hooktrol.png')).convert('RGBA')
    tr = ht.crop((0, 0, ht.width, 164)); tr = tr.crop(tr.getbbox()); hk = ht.crop((0, 164, ht.width, ht.height)); hk = hk.crop(hk.getbbox())
    print('sahne trolley', kaydet(tr, 'sahne', 'trolley')); print('sahne hook', kaydet(hk, 'sahne', 'hook'))
    # the night yard: K2 item 4 colour correction (a touch brighter and cooler so the warm band is not the largest hue bin)
    bg = Image.open(os.path.join(RAW, 'arka_v1.png')).convert('RGB')
    bg = ImageEnhance.Brightness(bg).enhance(1.06)
    # Aşama B: the amber yard was 41 of the 53 % in the largest hue bin (30-60 deg) of the game screen. The 3-star backgrounds are
    # paler than their boards: the warm amber/yellow of the yard is desaturated to S <= 0.46 (hue and brightness kept)
    import numpy as np
    hsv = np.asarray(bg.convert('HSV')).astype(float); h, sat = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255
    warm = (h >= 22) & (h <= 68)
    sat = np.where(warm, np.minimum(sat * 0.62, 0.46), sat)
    hsv[..., 1] = np.clip(sat * 255, 0, 255); bg = Image.fromarray(hsv.astype('uint8'), 'HSV').convert('RGB')
    print('sahne bg', kaydet(bg, 'sahne', 'bg', q=86))


def fx():
    for ad in ['dust', 'sparkle', 'coin', 'key', 'ink', 'envelope', 'speed']:
        print('fx', ad, kaydet(Image.open(os.path.join(KES, 'fx', ad + '.png')).convert('RGBA'), 'fx', ad, 200))


def logo():
    print('logo', kaydet(Image.open(os.path.join(KES, 'logo', 'logo.png')).convert('RGBA'), 'logo', 'logo', 760))



def giris():
    for k in ['tow', 'impound', 'repo']:
        print('giris bg', k, kaydet(Image.open(os.path.join(RAW, 'giris_' + k + '_v1.png')).convert('RGB'), 'giris', 'bg_' + k, q=86))
    for k in ['tow', 'impound', 'repo', 'freespins', 'seized', 'notice']:
        print('giris ad', k, kaydet(Image.open(os.path.join(KES, 'giris', 'ad_' + k + '.png')).convert('RGBA'), 'giris', 'ad_' + k, 900))


def bonus():
    for k in ['townight', 'impound', 'mysterylot', 'finalnotice', 'latenotice']:
        print('bonus', k, kaydet(Image.open(os.path.join(KES, 'bonus', k + '.png')).convert('RGBA'), 'bonus', k, 256))
    # Repo King (hidden) uses the throne painting cropped round its throne for the rules page
    im = Image.open(os.path.join(RAW, 'giris_repo_v1.png')).convert('RGBA'); w, h = im.size
    print('bonus repo', kaydet(im.crop((int(w * 0.55), int(h * 0.05), int(w * 0.98), int(h * 0.82))), 'bonus', 'repoking', 256))


if __name__ == '__main__':
    gr = sys.argv[1:] or ['sym', 'sahne', 'fx', 'logo']
    for g in gr: globals()[g]()
