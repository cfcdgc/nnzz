"""Game textures from the art parts: art/parca/ -> game/assets/art/ (only what the stage uses; webp q85; large textures
reduced to ~1.5x the size they are shown at on a 1280x720 design).   python tools/varlik.py [--kuru]
The digit atlases are scaled with their json (frames, glyphHeight, baseline). Re-run after any art change."""
import os, sys, json
from PIL import Image

G = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SRC = os.path.join(G, 'art', 'parca'); DST = os.path.join(G, 'game', 'assets', 'art')
KURU = '--kuru' in sys.argv

# source (relative to art/parca) -> (target name without extension, scale or ('w', width))
L = {}
for y in ('general', 'balerin', 'casus', 'bilim', 'satranc', 'astronot', 'siyah', 'altin'):
    for h in ('ust', 'alt'):
        L[f'bebek/{y}_{h}.png'] = (f'bebek_{y}_{h}', 0.62)
L['bebek/ic_kucuk.png'] = ('bebek_ic', 0.45)
for p in ('govde', 'govde_yaka_on', 'bas_soguk', 'bas_kas', 'bas_sevinc', 'bas_saskin', 'ustkol_sol', 'ustkol_sag', 'onkol_sol', 'onkol_sag',
          'el_tutan_sol', 'el_tutan_sag', 'el_acik_sol', 'el_acik_sag'):
    L[f'casus/{p}.png'] = (f'casus_{p}', 0.5)
L['casus/bonus_poz.png'] = ('casus_bonus_poz', 0.55)
for p in ('levha1_mavi', 'levha2_mor', 'levha3_altin'):
    L[f'nesne/{p}.png'] = (p, 0.45)
L['nesne/mikrofilm.png'] = ('mikrofilm', 0.45)
L['nesne/mikrofilm_parlak.png'] = ('mikrofilm_parlak', 0.45)
L['nesne/lamba.png'] = ('lamba', 0.5)
L['masa/masa.png'] = ('masa', 1.0)
L['golge/bebek_golge.png'] = ('bebek_golge', 0.6)
L['golge/masa_ust_golge.png'] = ('masa_ust_golge', 0.75)
for o in ('169', '916'):
    L[f'arkaplan/disari_{o}.jpg'] = (f'disari_{o}', 1.0)
    L[f'arkaplan/oda_{o}.png'] = (f'oda_{o}', 1.0)
    L[f'arkaplan/kar_uzak_{o}.png'] = (f'kar_uzak_{o}', 0.75)
    L[f'arkaplan/kar_yakin_{o}.png'] = (f'kar_yakin_{o}', 0.75)
    L[f'isik/deepcover_perde_{o}.png'] = (f'deepcover_perde_{o}', 0.5)
    L[f'isik/redsquare_parilti_{o}.png'] = (f'redsquare_parilti_{o}', 0.5)
L['isik/lamba_isik.png'] = ('lamba_isik', 0.7)
L['isik/lamba_parilti.png'] = ('lamba_parilti', 0.5)
L['isik/mikrofilm_hale.png'] = ('mikrofilm_hale', 0.5)
L['isik/altin_hale.png'] = ('altin_hale', 0.4)
L['isik/siyah_hale.png'] = ('siyah_hale', 0.5)
L['isik/deepcover_huzme.png'] = ('deepcover_huzme', 0.6)
L['isik/redsquare_isinlar.png'] = ('redsquare_isinlar', 0.6)
L['logo/logo.png'] = ('logo', 0.5)
for p in ('amblem_safehouse', 'amblem_deepcover', 'amblem_doubleagents'):
    L[f'ui/{p}.png'] = (p, ('w', 256))
for p in ('kart_safehouse', 'kart_deepcover', 'kart_redsquare', 'panel1_katman', 'panel2_ciftajan', 'panel3_mikrofilm'):
    L[f'ui/{p}.png'] = (p, 0.5)

RAKAM = {'rakam_mavi': 0.5, 'rakam_mor': 0.5, 'rakam_altin': 0.5}


def kaydet(im, ad, opak):
    yol = os.path.join(DST, ad + '.webp')
    if not KURU:
        if opak:
            im.convert('RGB').save(yol, 'WEBP', quality=85, method=6)
        else:
            im.save(yol, 'WEBP', quality=85, method=6, alpha_quality=90)
    return os.path.getsize(yol) if os.path.exists(yol) else 0


def main():
    os.makedirs(DST, exist_ok=True)
    top, n = 0, 0
    for src, (ad, s) in L.items():
        im = Image.open(os.path.join(SRC, src))
        opak = im.mode == 'RGB'
        im = im.convert('RGB' if opak else 'RGBA')
        k = (s[1] / im.width) if isinstance(s, tuple) else s
        if k < 0.999:
            im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
        top += kaydet(im, ad, opak); n += 1
    for ad, k in RAKAM.items():
        js = json.load(open(os.path.join(SRC, 'rakam', ad + '.json'), encoding='utf-8'))
        im = Image.open(os.path.join(SRC, 'rakam', ad + '.png')).convert('RGBA')
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        top += kaydet(im, ad, False); n += 1
        fr = {c: {q: round(v * k) for q, v in f.items()} for c, f in js['frames'].items()}
        out = {'image': ad + '.webp', 'glyphHeight': round(js['glyphHeight'] * k), 'baseline': round(js['baseline'] * k), 'frames': fr,
               'not': 'scaled x%.2f from art/parca/rakam by tools/varlik.py' % k}
        if not KURU:
            json.dump(out, open(os.path.join(DST, ad + '.json'), 'w', encoding='utf-8'), indent=1)
    eski = [f for f in os.listdir(DST) if os.path.splitext(f)[0] not in {v[0] for v in L.values()} | set(RAKAM)]
    for f in eski:
        if not KURU:
            os.remove(os.path.join(DST, f))
    print('varlik: %d textures, %.1f MB -> %s%s' % (n, top / 1e6, DST, ('  (removed %d old)' % len(eski)) if eski else ''))


main()
