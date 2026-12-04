"""Dalga 2 kesimi (1 Aralik 2026): seffaf sayfalari bagli parcalara gore keser, adlandirir; oda katmanlarinda yesil anahtari ayiklar.
python art/gen/kes2.py [sayfa ...]   ->  art/parca/<grup>/<ad>.png  +  art/parca/kes2-liste.txt
Siralama: satir (ust kenar / band px) sonra x. Beklenen parca sayisi tutmazsa kutular yazilir, dosya yazilmaz.
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

H = os.path.dirname(os.path.abspath(__file__))
P = os.path.join(H, '..', 'parca')

# sayfa: (grup, satir bandi px, en kucuk alan, adlar)
SAYFA = {
    'bebek_a': ('bebek', 500, 4000, ['general_ust', 'balerin_ust', 'casus_ust', 'general_alt', 'balerin_alt', 'casus_alt']),
    'bebek_b': ('bebek', 500, 4000, ['bilim_ust', 'satranc_ust', 'astronot_ust', 'bilim_alt', 'satranc_alt', 'astronot_alt']),
    'bebek_c': ('bebek', 500, 4000, ['siyah_ust', 'altin_ust', 'ic_kucuk', 'siyah_alt', 'altin_alt']),
    'nesne_ek': ('nesne', 380, 3000, ['oyuk_alt', 'oyuk_ust', 'lamba', 'mikrofilm', 'levha1_mavi', 'levha2_mor', 'levha3_altin']),
    'casus_govde': ('casus', 400, 4000, ['govde']),
    'casus_baslar': ('casus', 400, 4000, ['bas_soguk', 'bas_kas', 'bas_sevinc', 'bas_saskin']),
    'casus_kollar': ('casus', 380, 3000, ['ustkol_sol', 'ustkol_sag', 'onkol_sol', 'onkol_sag',
                                          '_eski_el1', '_eski_el2', '_eski_el3', '_eski_el4']),   # eller 4 parmakti: casus_eller sayfasi yerine gecer
    'casus_eller': ('casus', 500, 4000, ['el_acik_sol', 'el_acik_sag', 'el_tutan_sol', 'el_tutan_sag']),
    'casus_bonus': ('casus', 400, 4000, ['bonus_poz']),
    'ui_amblem': ('ui', 1000, 4000, ['amblem_safehouse', 'amblem_deepcover', '_eski_amblem_da']),
    'ui_kart': ('ui', 1000, 4000, ['kart_safehouse', 'kart_deepcover', 'kart_redsquare']),
    'ui_panel': ('ui', 1000, 4000, ['panel1_katman', 'panel2_ciftajan', 'panel3_mikrofilm']),
    'rakam_gumus': ('rakam_ham', 500, 800, ['g0', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8', 'g9', 'gx', 'gnokta', 'gK']),
    'rakam_altin': ('rakam_ham', 500, 800, ['a0', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'ax', 'anokta', 'aK']),
}
# sayfaya ozel: (cekirdek alfa esigi, genisletme, halesiz: cekirdekten 3 px disindaki yari saydam haleyi sil)
OPT = {'ui_amblem': (249, 0, False), 'bebek_c': (249, 1, True), 'rakam_gumus': (249, 0, False), 'rakam_altin': (249, 0, False)}
TEK = {'ui_amblem_da': ('ui', 'amblem_doubleagents'), 'masa': ('masa', 'masa'), 'logo': ('logo', 'logo')}   # tek parca: butun opak alanin kutusu
ODA = {'oda_169': 'oda_169', 'oda_916': 'oda_916'}


def kes(sayfa, grup, band, minA, adlar, liste):
    im = Image.open(os.path.join(H, 'raw', sayfa + '.png')).convert('RGBA')
    a = np.asarray(im)
    th, dil, halesiz = OPT.get(sayfa, (150, 3, False))
    if halesiz:
        a = a.copy(); body = ndi.binary_dilation(a[..., 3] >= th, iterations=1); a[..., 3] = np.where(body, a[..., 3], 0)
    core = a[..., 3] >= th
    if dil:
        core = ndi.binary_dilation(core, iterations=dil)
    lab0, n = ndi.label(core)
    if sayfa == 'bebek_c':   # altin bebegin hale ile birlesen iki yarisi: en ince satirdan ikiye bol
        for i, sl in enumerate(ndi.find_objects(lab0), 1):
            if sl is not None and sl[0].stop - sl[0].start > 1100:
                m = lab0[sl] == i
                rows = m.sum(1); h = len(rows)
                yc = int(np.argmin(rows[int(h * .45):int(h * .75)])) + int(h * .45)
                y = sl[0].start + yc
                blk = lab0[y - 3:y + 3, sl[1]]
                blk[blk == i] = 0
                a = a.copy(); a[y - 3:y + 3, sl[1].start:sl[1].stop, 3] = 0
                lab0, n = ndi.label(lab0 > 0)
                print('   altin bolundu y', y)
                break
    _, (iy, ix) = ndi.distance_transform_edt(lab0 == 0, return_indices=True)
    lab = np.where(a[..., 3] > 6, lab0[iy, ix], 0)
    kutu = []
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        if sl is None:
            continue
        alan = int(((lab[sl] == i) & (a[sl][..., 3] > 150)).sum())
        if alan < minA:
            continue
        kutu.append((sl, i, alan))
    kutu.sort(key=lambda b: (b[0][0].start // band, b[0][1].start))
    if len(kutu) != len(adlar):
        print('!!', sayfa, 'beklenen', len(adlar), 'bulunan', len(kutu))
        for sl, i, alan in kutu:
            print('   x', sl[1].start, sl[1].stop, 'y', sl[0].start, sl[0].stop, 'alan', alan)
        return
    os.makedirs(os.path.join(P, grup), exist_ok=True)
    for (sl, i, alan), ad in zip(kutu, adlar):
        y0, y1, x0, x1 = sl[0].start, sl[0].stop, sl[1].start, sl[1].stop
        y0, x0 = max(0, y0 - 4), max(0, x0 - 4)
        y1, x1 = min(a.shape[0], y1 + 4), min(a.shape[1], x1 + 4)
        sub = a[y0:y1, x0:x1].copy()
        sub[..., 3] = np.where(lab[y0:y1, x0:x1] == i, sub[..., 3], 0)
        f = os.path.join(P, grup, ad + '.png')
        Image.fromarray(sub).save(f, optimize=True)
        liste.append(f'{grup}/{ad}.png\t{sub.shape[1]}x{sub.shape[0]}\tsayfa {sayfa} x{x0} y{y0}')


def tek(sayfa, grup, ad, liste):
    im = Image.open(os.path.join(H, 'raw', sayfa + '.png')).convert('RGBA')
    a = np.asarray(im).copy()
    m = a[..., 3] > 6
    # kopuk kucuk lekeleri at (ana kutleye uzak, 400 px alti)
    lab, n = ndi.label(ndi.binary_dilation(m, iterations=6))
    sizes = ndi.sum(m, lab, range(1, n + 1))
    keep = np.isin(lab, [k + 1 for k, s in enumerate(sizes) if s >= 400])
    a[..., 3] = np.where(keep, a[..., 3], 0)
    ys, xs = np.where(a[..., 3] > 6)
    y0, y1, x0, x1 = max(0, ys.min() - 4), min(a.shape[0], ys.max() + 5), max(0, xs.min() - 4), min(a.shape[1], xs.max() + 5)
    os.makedirs(os.path.join(P, grup), exist_ok=True)
    Image.fromarray(a[y0:y1, x0:x1]).save(os.path.join(P, grup, ad + '.png'), optimize=True)
    liste.append(f'{grup}/{ad}.png\t{x1 - x0}x{y1 - y0}\tsayfa {sayfa}')


def oda(sayfa, ad, liste):
    a = np.asarray(Image.open(os.path.join(H, 'raw', sayfa + '.png')).convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    # yesil fazlasi: g - max(r,b); camda ~255, cercevede ~0
    ex = g - np.maximum(r, b)
    alpha = np.clip(1 - (ex - 40) / (140 - 40), 0, 1)
    # tasma temizligi: yesili r,b'nin ortalamasina indir
    g2 = np.minimum(g, np.maximum(r, b) + 6)
    out = np.dstack([r, g2, b, alpha * 255]).astype(np.uint8)
    os.makedirs(os.path.join(P, 'arkaplan'), exist_ok=True)
    Image.fromarray(out).save(os.path.join(P, 'arkaplan', ad + '.png'), optimize=True)
    cam = alpha < 0.5
    ys, xs = np.where(cam)
    liste.append(f'arkaplan/{ad}.png\t{a.shape[1]}x{a.shape[0]}\tcam (seffaf) kutusu x{xs.min()}-{xs.max()} y{ys.min()}-{ys.max()}, pay %{100 * cam.mean():.1f}')


if __name__ == '__main__':
    sec = sys.argv[1:]
    liste = []
    for s, v in SAYFA.items():
        if not sec or s in sec:
            kes(s, *v, liste)
    for s, (g, ad) in TEK.items():
        if not sec or s in sec:
            tek(s, g, ad, liste)
    for s, ad in ODA.items():
        if not sec or s in sec:
            oda(s, ad, liste)
    f = os.path.join(P, 'kes2-liste.txt')
    eski = open(f, encoding='utf8').read().splitlines() if os.path.exists(f) else []
    yeni = {l.split('\t')[0]: l for l in eski}
    yeni.update({l.split('\t')[0]: l for l in liste})
    open(f, 'w', encoding='utf8').write('\n'.join(sorted(yeni.values())) + '\n')
    print('\n'.join(liste))
