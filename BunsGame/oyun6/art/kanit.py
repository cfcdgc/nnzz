"""BG6 art build, second half: parcalar.json, K4 inspection sheets, proof images, measurement, store art."""
import json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw
import kes, build as B

QA = os.path.join(B.HERE, 'qa')
OLCUM = os.path.normpath(os.path.join(B.HERE, '..', '..', '..', '..', 'orkestra', 'referans', 'bizim-fark-olcum.py'))
ORDER = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1', 'W', 'S']
ADLAR = {'L1': '10', 'L2': 'J', 'L3': 'Q', 'L4': 'K', 'L5': 'A', 'H4': 'tomar', 'H3': 'cam goz', 'H2': 'altin dis', 'H1': 'yuzuk', 'W': 'WILD', 'S': 'BONUS'}


def fills(whole):
    out = {}
    for sid, im in whole.items():
        a = np.asarray(im).astype(int)
        op = a[..., 3] > 40
        ys, xs = np.nonzero(op); full = max(xs.max() - xs.min() + 1, ys.max() - ys.min() + 1) / B.SYM
        vis = op & (np.sqrt(((a[..., :3] - np.array(B.BOARD)) ** 2).sum(-1)) > 48)       # what differs from the board (ink outline does not)
        ys, xs = np.nonzero(vis); seen = max(xs.max() - xs.min() + 1, ys.max() - ys.min() + 1) / B.SYM
        out[sid] = {'uzun_kenar': round(full * 100, 1), 'gorunen_uzun_kenar': round(seen * 100, 1), 'kaplama': round(vis.mean() * 100, 1)}
    return out


def symbol_proof(whole, F, path):
    big, cell, small = 228, 114, 60
    W = big * 6; H = big * 2 + 30 + cell + 26 + small + 40
    cv = Image.new('RGB', (W, H), B.BOARD); d = ImageDraw.Draw(cv)
    for i, sid in enumerate(ORDER):
        im = whole[sid].resize((big, big), Image.LANCZOS); x, y = (i % 6) * big, (i // 6) * big
        cv.paste(im, (x, y), im); d.rectangle([x, y, x + big - 1, y + big - 1], outline=(58, 50, 90))
        d.text((x + 4, y + 3), '%s %s  %%%s / %%%s' % (sid, ADLAR[sid], F[sid]['uzun_kenar'], F[sid]['gorunen_uzun_kenar']), fill=(255, 255, 120))
    d.text((big * 5 + 8, big + 20), 'ust: 2x (228 px)\norta: oyun hucresi 114 px\nalt: 60 px\nyuzde: uzun kenar / hucre\n(tam / kontursuz gorunen)', fill=(220, 220, 220))
    y = big * 2 + 30
    for i, sid in enumerate(ORDER):
        im = whole[sid].resize((cell, cell), Image.LANCZOS); cv.paste(im, (i * cell, y), im)
        d.line([(i * cell, y), (i * cell, y + cell)], fill=(170, 130, 40))
    d.rectangle([0, y, len(ORDER) * cell, y + cell], outline=(170, 130, 40))
    y += cell + 26
    for i, sid in enumerate(ORDER):
        im = whole[sid].resize((small, small), Image.LANCZOS); cv.paste(im, (i * small, y), im)
    med = float(np.median([F[s]['uzun_kenar'] for s in ORDER])); medv = float(np.median([F[s]['gorunen_uzun_kenar'] for s in ORDER]))
    d.text((len(ORDER) * small + 16, y + 6), 'BG6 Eye Owe You - semboller. Medyan doluluk %%%.1f (kontursuz gorunen %%%.1f); esik %%84' % (med, medv), fill=(255, 255, 255))
    cv.save(path, quality=90)
    return med, medv


def parcalar(ctx, F):
    sc, boxes = ctx['sc'], ctx['boxes']

    def src(ad, grup=None):
        pref = {'maskot': ('s3_maskot_bas', 's4_maskot_el', 's1_semboller'), 'sahne': ('s7_esyalar', 's5_cerceve'), 'arayuz': ('s8_logo',), 'tahta': ('s5_cerceve',)}.get(grup, ())
        hits = [(k.split('/')[0], v) for k, v in boxes.items() if k.split('/')[1] == ad or (ad == 'etiket' and k.endswith('/X1'))]
        hits.sort(key=lambda h: pref.index(h[0]) if h[0] in pref else 99)
        return {'sayfa': hits[0][0], 'kutu': hits[0][1]} if hits else None
    def rec(p):
        r = {'ad': p['ad'], 'dosya': ('maskot.json#' + p['ad']) if p['grup'] == 'maskot' else ('sahne/' + p['ad'] + '.webp'),
             'kaynak': p['kaynak'] or src(p['ad'], p['grup']), 'boyut': [p['w'], p['h']], 'konum': [p['x'], p['y']],
             'pivot': [round(p['pivot'][0] * p['w'], 1), round(p['pivot'][1] * p['h'], 1)], 'pivot_oran': list(p['pivot']),
             'ebeveyn': p['ebeveyn'], 'z': p['z'], 'gizli': p['gizli']}
        if p['rot']: r['rot'] = p['rot']
        if p['not_']: r['not'] = p['not_']
        return r
    FR = sc.FR
    out = {
        'aciklama': 'BG6 Eye Owe You parca listesi. Birimler 1280x720 yatay tasarim pikseli; doku = boyut x doku_olcegi. konum = parcanin sol ust kosesi '
                    '(dinlenme pozu, sahne koordinati); pivot = donme/olcek merkezi, parca koordinatinda (sol ustten). z buyuk olan ustte. '
                    'Kukla tanimina cevirirken: x,y = konum + pivot - ebeveynin (konum + pivot). Hicbir parca bukulmez.',
        'tasarim': {'yatay': [1280, 720], 'doku_olcegi': B.PX, 'hucre': B.CELL, 'izgara': [B.COLS, B.ROWS],
                    'ic_alan': [B.GX, B.GY, B.GX + B.GW, B.GY + B.GH], 'cerceve_dis': [round(v, 1) for v in FR],
                    'cerceve_bant': {'sol': round(B.GX - FR[0], 1), 'ust': round(B.GY - FR[1], 1), 'sag': round(FR[2] - B.GX - B.GW, 1), 'alt': round(FR[3] - B.GY - B.GH, 1)},
                    'tahta_rengi': '#%02X%02X%02X' % B.BOARD, 'goz_merkez': list(B.EYE), 'goz_yuvasi_cap': B.SOCKET,
                    'mercek': {'dinlenme_hucre': list(B.LENS_CELL), 'merkez': [sc.lens[0], sc.lens[1]], 'ic_cap': round(sc.lens[2], 1), 'dis_cap': 132,
                               'satir_merkez_y': [B.GY + r * B.CELL + B.CELL / 2 for r in range(B.ROWS)], 'sutun_merkez_x': [B.GX + c * B.CELL + B.CELL / 2 for c in range(B.COLS)]},
                    'tezgah_ust_y': B.COUNTER_Y, 'bar_bolgesi_y': 626,
                    'dikey': {'hucre': 132, 'ic_alan_boyut': [660, 528], 'cerceve': 'sahne/cerceve_dikey.webp', 'cerceve_ic': [v / B.PX for v in ctx['inner_p']],
                              'not': 'dikey duzen kodla dizilir; parcalar ayni, olcek 132/114'}},
        'cerceve': {'yatay': {'dosya': 'sahne/cerceve_yatay.webp', 'boyut': [ctx['frame_land'].width / B.PX, ctx['frame_land'].height / B.PX], 'ic_alan_dokuda': ctx['inner'],
                              'not': 'ici seffaf; tahta_zemin (duz renk) ve semboller altinda, cerceve ustte. 9 dilim: kose 150x138 kaynak px, kenarlar aynali eklemeyle uzatildi (percinler yuvarlak kalir)'},
                    'dikey': {'dosya': 'sahne/cerceve_dikey.webp', 'ic_alan_dokuda': ctx['inner_p']},
                    'demir': {'dosya': 'sahne/demir.webp', 'not': '4 ince pirinc makara ayiricisi; sembollerin altinda'}},
        'semboller': {sid: {'kare': 'symbols.json#' + sid, 'ad': ADLAR[sid], 'tuval': B.SYM, 'doluluk': F[sid], 'parca_atlasi': 'sympart.json',
                            'parcalar': ctx['symrecs'][sid]} for sid in ORDER},
        'maskot': [rec(p) for p in sorted(sc.parts, key=lambda p: p['z']) if p['grup'] == 'maskot'],
        'sahne': [rec(p) for p in sorted(sc.parts, key=lambda p: p['z']) if p['grup'] in ('sahne', 'arayuz')],
        'tahta': [rec(p) for p in sorted(sc.parts, key=lambda p: p['z']) if p['grup'] == 'tahta'],
        'efekt': {'atlas': 'fx.json', 'kareler': sorted(ctx['fx']), 'not': 'isin_yumusak: merkezden sonen isin (add/screen); etiket_siyah: en ust kademe etiketi'},
        'arayuz': {'logo': 'ui/logo.webp', 'basliklar': ['ui/' + n + '.webp' for n in B.sayfalar.SEED['s8_logo'] if n.startswith('t_')]},
        'bonus_sahneleri': {'not': 'yeni uretim yok: katman tonlamasi (Pixi tint / carpma katmani)',
                            'iou_spins': {'bg_duvar_tint': '#8C7BD8', 'bg_tezgah_tint': '#9A8AD0', 'neon': 'parlak', 'ek': 'kepenk yari inik, fis_mili 1.5x'},
                            'tag_sale': {'bg_duvar_tint': '#FFE9B0', 'ek': 'bayraklar gorunur; tahtada etiketler (fx#etiket) birikir'},
                            'paid_in_full': {'bg_duvar_tint': '#FFB08A', 'ek': 'kasa_acik gorunur (kasa_kapali gizli), goz_kanli alpha 1, lup_halka olcek 2 (2x2), defter logonun yerine'},
                            'giris_karti': 'kepenk.webp (doseme) + kilit.webp + ui/t_*.webp + resim: fis_mili / fx#etiket yelpazesi / kasa_acik'},
    }
    json.dump(out, open(os.path.join(B.HERE, 'parcalar.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    return out


def measure(path, FR):
    o = [round(v) for v in FR]; i = [B.GX, B.GY, B.GX + B.GW, B.GY + B.GH]
    r = subprocess.run([sys.executable, OLCUM, path] + [str(v) for v in o + i + [B.COLS, B.ROWS]], capture_output=True, text=True)
    try:
        return json.loads(r.stdout)
    except Exception:
        return {'hata': (r.stdout + r.stderr)[-400:]}


def store(ctx):
    sc = ctx['sc']; os.makedirs(B.STORE, exist_ok=True)
    # symbols without words under the cover crop: swap WILD/BONUS cells, put the ring under the loupe
    # no words and no letters on store art: every cell shows an object symbol, the ring sits under the loupe
    cyc = ['H4', 'H3', 'H2', 'H1', 'H3', 'H2', 'H4', 'H1', 'H2', 'H3', 'H1', 'H4', 'H2', 'H3', 'H1', 'H4', 'H2', 'H3', 'H4', 'H1']
    keep = {}
    for i, sid in enumerate(cyc):
        ad = 'sym_%d_%d' % (i % B.COLS, i // B.COLS)
        if ad == 'sym_%d_%d' % B.LENS_CELL: sid = 'H1'
        p = sc.get(ad); keep[ad] = p['tex']; p['tex'] = ctx['whole'][sid].resize(p['tex'].size, Image.LANCZOS)
    tag = sc.get('etiket'); ip = sc.get('ip'); tag['gizli'] = True
    res = {}
    for name, (x0, y0, w, h, W, H) in {'kapak_16x9': (350, -42, 760, 427.5, 1920, 1080), 'kutucuk_3x4': (424, -44, 432, 576, 1200, 1600)}.items():
        R = W / w
        bgl = sc.render((w, h), R, groups=('sahne',), off=(-x0, 0), only=('bg_duvar', 'bg_tezgah', 'neon', 'lamba'))   # wall starts at the top edge
        fg = sc.render((w, h), R, groups=('maskot', 'tahta', 'sembol'), off=(-x0, -y0))
        bgl.convert('RGB').save(os.path.join(B.STORE, name + '_arka.jpg'), quality=92)
        fg.save(os.path.join(B.STORE, name + '_on.png'))
        full = bgl.copy(); full.alpha_composite(fg); full.convert('RGB').save(os.path.join(B.STORE, name + '.jpg'), quality=92)
        res[name] = full.size
    for ad, t in keep.items():
        sc.get(ad)['tex'] = t
    tag['gizli'] = False
    return res


def run(ctx):
    os.makedirs(QA, exist_ok=True); os.makedirs(B.KANIT, exist_ok=True)
    sc = ctx['sc']
    F = fills(ctx['whole'])
    med, medv = symbol_proof(ctx['whole'], F, os.path.join(B.KANIT, 'BG6-semboller.jpg'))
    pj = parcalar(ctx, F)
    # K4 inspection sheets
    kes.sheet(ctx['partsprites'], 10, 150, os.path.join(QA, 'k4_sembol_parcalari.jpg'), bg=(88, 96, 120))
    kes.sheet({p['ad']: p['tex'] for p in sc.parts if p['grup'] == 'maskot'}, 6, 330, os.path.join(QA, 'k4_maskot_parcalari.jpg'), bg=(232, 150, 60))
    kes.sheet(ctx['fx'], 6, 200, os.path.join(QA, 'k4_efekt.jpg'), bg=(88, 96, 120))
    # mascot at rest: parts only, then in the game context
    R = 2; x0, y0, w, h = 300, -46, 1000, 500
    a = sc.render((w, h), R, groups=('maskot',), off=(-x0, -y0), bg=(232, 150, 60, 255))
    b = sc.render((w, h), R, groups=('maskot', 'tahta', 'sembol'), off=(-x0, -y0), bg=(154, 114, 245, 255))
    d = ImageDraw.Draw(b); d.line([(0, -y0 * R), (w * R, -y0 * R)], fill=(255, 255, 255), width=1)
    cv = Image.new('RGB', (w * R, h * R * 2 + 6), (0, 0, 0)); cv.paste(a.convert('RGB'), (0, 0)); cv.paste(b.convert('RGB'), (0, h * R + 6))
    ImageDraw.Draw(cv).text((8, 6), 'BG6 maskot, dinlenme pozu, parcalardan kodla (2x). Ust: yalniz parcalar. Alt: tahta ile (beyaz cizgi = ekranin ust kenari).', fill=(0, 0, 0))
    cv.save(os.path.join(B.KANIT, 'BG6-maskot.jpg'), quality=90)
    # layout mock-up 1280x720
    mock = sc.render((1280, 720), 2, bg=(0, 0, 0, 255)).resize((1280, 720), Image.LANCZOS).convert('RGB')
    mp = os.path.join(B.KANIT, 'BG6-duzen.jpg'); mock.save(mp, quality=92)
    m = measure(mp, sc.FR)
    st = store(ctx)
    rep = {'doluluk': F, 'doluluk_medyan': med, 'gorunen_medyan': medv, 'olcum': m, 'atlas': ctx['info'], 'store': st,
           'sayim': {'sembol': len(ctx['whole']), 'sembol_parcasi': len(ctx['partsprites']), 'maskot_parcasi': sum(p['grup'] == 'maskot' for p in sc.parts),
                     'sahne': sum(p['grup'] in ('sahne', 'arayuz') for p in sc.parts), 'efekt': len(ctx['fx'])}}
    json.dump(rep, open(os.path.join(QA, 'k4_olcum.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    keys = ('tahta_gen', 'tahta_yuk', 'tahta_alt', 'koyu_V10_pct', 'canli_pct', 'sicak_10_50_pay', 'en_buyuk_ton_pay', 'zemin_V', 'tahta_V', 'zemin_ayrinti_orani',
            'bos_siyah_tahta_disi_pct', 'sembol_uzun_kenar_pct', 'sembol_kaplama_pct', 'kutle_kalinlik_hucre_pct')
    print('doluluk medyan', med, 'gorunen', medv)
    print({k: m.get(k) for k in keys} if 'hata' not in m else m)
    print(rep['sayim'], ctx['info'], st)
