"""Writes art/PARCALAR.md from the files on disk (sizes are read, not typed). python parcalar_yaz.py"""
import os, glob, json
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(H, '..'); P = os.path.join(A, 'parca')
def sz(f): im = Image.open(f); return '%d×%d' % im.size
# name pattern -> (what, pivot, layer)
INFO = {
 'cark/rim.png': ('sabit jant (lake zümrüt ahşap, 32 pirinç çivi, 24 ampul); tam daire, merkez = resim merkezi', 'merkez [0.5,0.5]', 'çark üstü (dönen yüzün önünde), dönmez'),
 'cark/face_full.png': ('dönen yüzün tamamı: iç alan + 12 orta + 16 dış dilim + pirinç ayraçlar + çentikler', 'merkez [0.5,0.5]', 'dönen grup tabanı'),
 'cark/inner_field.png': ('teal-siyah iç alan diski (asistanın arkası boş)', 'cark.json', 'dönen grup, en alt'),
 'cark/wedge_outer_ivory.png': ('dış halka dilimi (fildişi), 12 yönünde; k çift dilimler, k×22,5° döndür', 'cark.json pivot_px (çark merkezi)', 'dönen grup'),
 'cark/wedge_outer_emerald.png': ('dış halka dilimi (zümrüt); k tek', 'cark.json', 'dönen grup'),
 'cark/wedge_mid_sapphire.png': ('orta halka dilimi (safir); k çift, k×30°', 'cark.json', 'dönen grup'),
 'cark/wedge_mid_violet.png': ('orta halka dilimi (mor); k tek', 'cark.json', 'dönen grup'),
 'cark/wedge_outer_flash.png': ('dış dilim beyaz maske: isabet / katlama parlaması (add)', 'cark.json', 'dönen grup, dilimin üstü'),
 'cark/wedge_mid_flash.png': ('orta dilim beyaz maske (add)', 'cark.json', 'dönen grup'),
 'cark/sep_outer.png': ('pirinç ayraç halkası dış/orta (jantın boyalı kenarından)', 'merkez', 'dönen grup'),
 'cark/sep_mid.png': ('pirinç ayraç halkası orta/iç', 'merkez', 'dönen grup'),
 'cark/sep_face.png': ('yüzün kenar halkası (jantın altında)', 'merkez', 'dönen grup'),
 'cark/ticks_outer.png': ('dış halka dilim çentikleri (yüz boyunda)', 'merkez', 'dönen grup'),
 'cark/ticks_mid.png': ('orta halka çentikleri', 'merkez', 'dönen grup'),
 'cark/post_l.png': ('sol zümrüt direk + krom topuz + spot lamba', 'alt orta', 'çarkın arkası (sehpa)'),
 'cark/post_r.png': ('sağ direk', 'alt orta', 'çarkın arkası'),
 'cark/plinth.png': ('sehpa kaidesi (krom ayaklı); orta kısmı yatay uzatılabilir', 'alt orta', 'çarkın arkası, zemin'),
 'cark/rim_handle.png': ('jant kolu (atıcının tuttuğu); atıcının wheelFore parçasında kol zaten elde', 'merkez', 'dönen grup, jant kenarı'),
 'cark/hub_cap.png': ('pirinç göbek kapağı yakut taşlı (asistan serbestken görünür)', 'merkez', 'dönen grup'),
 'cark/stud.png': ('tek pirinç çivi (süs / parçacık)', 'merkez', 'efekt'),
 'cark/stand_full.png': ('KAYNAK: sehpanın tek parça hali (ara mil var); oyunda kullanma', '-', '-'),
 'cark/rim_raw.png': ('KAYNAK: kesilmiş ham jant; oyunda rim.png kullan', '-', '-'),
}
GROUPS = [
 ('cark', 'Çark (tahta): sabit jant + dönen yüz + sehpa', 'cark/*.png'),
 ('cark/doku', 'Dilim malzeme dokuları (boyanmış lake, kare)', 'cark/doku/*.png'),
 ('cark/kilpayi', 'Kıl Payı bandı (asistan silüetinden türetilmiş, 8 dilim)', 'cark/kilpayi/*.png'),
 ('levha', 'Değer levhaları (boş yüz; rakam atlasla yazılır)', 'levha/*.png'),
 ('rakam', 'Rakam atlası (0–9 × . K), üç malzeme', 'rakam/*.png'),
 ('bicak', 'Bıçaklar ve saplanma izi', 'bicak/*.png'),
 ('asistan', 'Asistan parçaları (ham kesim; oyunda asistan/kukla/ kullan)', 'asistan/*.png'),
 ('asistan/kukla', 'Asistan kuklası (ölçeklenmiş dokular + assistant.kukla.json)', 'asistan/kukla/*.png'),
 ('atici', 'Atıcı parçaları (ham kesim; oyunda atici/kukla/ kullan)', 'atici/*.png'),
 ('atici/kukla', 'Atıcı kuklası (thrower.kukla.json)', 'atici/kukla/*.png'),
 ('arkaplan', 'Arka plan katmanları', 'arkaplan/*'),
 ('isik', 'Işık ve efekt dokuları (siyah zeminden: alfa = parlaklık, add/screen ile)', 'isik/*.png'),
 ('logo', 'Logo', 'logo/*.png'),
 ('arayuz', 'Arayüz yuvaları (ui-core API §2)', 'arayuz/*.png'),
]
DESC = {
 'tex_': 'kare lake doku (dilim dokusu kaynağı)', 'kilpayi_band': 'bandın tamamı', 'kilpayi_seg': 'tek dilim (kodla parlat)',
 'plate_low_s': 'düşük basamak, fildişi yüz + krom, kısa (≤3 karakter)', 'plate_low_w': 'düşük, geniş (×1000 ya da 4–5 karakter)',
 'plate_mid_s': 'orta basamak, yakut yüz + krom, kısa', 'plate_mid_w': 'orta, geniş', 'plate_top_s': 'Kıl Payı basamağı, yakut yüz + altın + elmas, kısa',
 'plate_top_w': 'Kıl Payı, geniş', 'atlas_dusuk': 'zümrüt-siyah lake rakamlar (fildişi levha üstüne)', 'atlas_orta': 'fildişi-krom rakamlar (yakut levha)',
 'atlas_kilpayi': 'altın rakamlar (Kıl Payı levhası)', 'knife_stuck_l': 'saplanmış çelik bıçak, sap sola-yukarı', 'knife_stuck_c': 'saplanmış, karşıdan',
 'knife_stuck_r': 'saplanmış, sap sağa-yukarı', 'knife_fly': 'havada (yan profil, uç sağda; dönüş kodla)', 'knife_gold_fly': 'altın bıçak havada',
 'knife_gold_stuck': 'altın bıçak saplanmış', 'knife_fire_fly': 'alevli bıçak havada (Fire Wheel)', 'knife_fire_stuck': 'alevli bıçak saplanmış',
 'crack_1': 'saplanma çatlağı/kıymık izi (bıçağın altına)', 'crack_2': 'küçük çatlak izi',
 'tent_16x9': 'çadır içi 16:9 (2048×1152), tahtanın arkası boş, tahtadan parlak', 'tent_9x16': 'çadır içi dikey 9:16',
 'crowd_near': 'yakın seyirci silüetleri şeridi', 'crowd_far': 'uzak, bulanık seyirci şeridi', 'garland_': 'soğuk beyaz ampul dizisi (ampul ışığı kodla)',
 'rope': 'yakut kadife ip + krom direkler (sol ön)', 'knife_case': 'yedek bıçak çantası (sol ön)',
 'grade_fire': 'Fire Wheel renk katmanı (sıcak kenar, multiply/overlay değil normal alfa)', 'grade_death': 'Death Wheel renk katmanı (soğuk mor-karanlık kenar)',
 'beam_violet': 'mor spot huzmesi (yavaş salınır)', 'beam_blue': 'mavi-mor spot huzmesi', 'cone_white': 'üst beyaz spot konisi', 'lamp_flare': 'spot lamba parlaması',
 'haze': 'sis bulutu (paralaks)', 'halo_ring': 'ışık halkası (isabet/şok halkası)', 'fire_ring': 'Fire Wheel: jant alev halkası', 'fire_tongue': 'tek alev dili',
 'embers': 'köz/kıvılcım kümesi', 'death_mist_ring': 'Death Wheel: soğuk sis halkası', 'death_cone': 'Death Wheel: soğuk kızıl-mor spot', 'death_smoke': 'soğuk duman',
 'logo': 'KNIFE ASSISTANT logosu (şeffaf, 1449 px)', 'emb_blindfold': 'alım kartı amblemi: Blindfold Act (~100×)', 'emb_firewheel': 'alım kartı amblemi: Fire Wheel (~300×)',
 'emb_goldknives': 'ante amblemi: Gold Knives', 'card_blindfold': 'özel tur giriş/toplam kartı: Blindfold Act', 'card_firewheel': 'özel tur kartı: Fire Wheel',
 'card_deathwheel': 'doğal jackpot kartı: Death Wheel (asistan serbest, atıcı çarkta)', 'card_goldknives': 'kurallar görseli: Gold Knives (ek)',
 'intro_1_wheel': 'giriş paneli 1: bıçak çarkı + Kıl Payı', 'intro_2_goldknives': 'giriş paneli 2: Gold Knives / altın bıçak', 'intro_3_blindfold': 'giriş paneli 3: Blindfold Act',
 'rules_closeshave': 'kurallar görseli: Kıl Payı yakın plan (ek)',
}
def desc(fn):
    b = os.path.splitext(os.path.basename(fn))[0]
    for k, v in DESC.items():
        if b == k or b.startswith(k): return v
    return ''
out = ['# Knife Assistant — sanat parçaları (sanat dalgası, 1 Aralık 2026)', '',
 'Sahne ajanı bunu okur. Boyutlar diskten okundu (`art/gen/parcalar_yaz.py`). Bütün dokular şeffaf PNG (arka plan levhaları WebP), oyun boyutunun',
 '~2–2,5 katı çözünürlükte. **Kopyalama yok:** `game/assets/art/`a birleştirme ajanı taşır. Yeniden üretim: `art/gen/` (`dalga.mjs` → `kes_hepsi.py` →',
 '`rakam.py` → `cark.py` → `kukla.py` → `kontrol.py`). Kontrol sayfası `qa/sanat/kontrol.jpg`, tek ekran `qa/sanat/ekran-1280.png`.', '',
 '## Yerleşim önerisi (1280×720, K2 kilidi; `kontrol.py` bunu kodla kuruyor)',
 '- Çark: jant çapı 620 px (%86 Y), merkez (640, 331); `rim.png` ölçeği 620/1500. Yüz (`face_full`) aynı ölçekte, aynı merkezde **döner**; jant, direkler, kaide dönmez.',
 '- Halka yarıçapları (doku px, `cark/cark.json`): yüz 614, dış halka 454–614 (16 dilim, fildişi/zümrüt), orta 307–454 (12 dilim, safir/mor), iç alan < 307.',
 '  Açı 0 = saat 12, saat yönünde. Dilim k, `k × adım` döndürülmüş tek sprite (çift k: ilk renk, tek k: ikinci renk); pivot = çark merkezi (`pivot_px`).',
 '- Asistan dönen grubun çocuğu: figür boyu ≈ yüz çapı (`kontrol.py`: ölçek = 2·614·0,413 / figür boyu). Kıl Payı bandı aynı uzayda, asistanın **arkasında**,',
 '  ofsetleri `cark/kilpayi/kilpayi.json`\'da gövde pivotuna göre. Bandın 8 dilimi ayrı (`kilpayi_seg0..7`, dilim k saat 12\'den k×45°).',
 '- Bıçak ~72 px boy (60 px alt sınır), saplanma izi altında; levha 60 px yükseklik, ≥ ×1000 için geniş levha ya da `×1K` (atlas `K` içerir; 60 px sayfası `qa/sanat/levha-60px.png`).',
 '- Atıcı sağda, `wheelFore` elindeki kol jantın ~saat 4 noktasında; logo sol üst ~256 px genişlik. Alt %12 bar (kit) için boş bırakılmadı: sahne barın altında sürer.',
 '- Değer basamağı → malzeme: dış halka = `plate_low` + `atlas_dusuk`, orta halka = `plate_mid` + `atlas_orta`, Kıl Payı = `plate_top` + `atlas_kilpayi` (karar: ajan; şef notu: levha yüzü fildişi/yakut).', '',
 '## Kuklalar (kesme parça; ağ bükme yok; uzuv ek yeri kostüm kenarının altında)',
 '- `asistan/kukla/assistant.kukla.json` ve `atici/kukla/thrower.kukla.json`: Sahne.Kukla şeması (parça adı, ebeveyn, x/y = ebeveyn pivotuna göre, rot, size tasarım birimi = doku px × 0,5,',
 '  pivot 0..1, z, tex). Dinlenme pozu bu dosyalardadır; klip/yay/arc sahne ajanının işi. `states_hint` alanı durumları anlatır.',
 '- **Asistan** (17 parça): body (tulum, kolsuz/başsız), head (sakin) + head_brow / head_closeshave / head_wink (aynı boyun pivotu, takas), plume (başın arkasında, yay ver),',
 '  upperArmL/R (omuz başlığının altından), forearmL/R (opera eldiveni + yumruk), cuffL/R (bilek kelepçesi, ön kolun çocuğu), ankleCuff; **Death Wheel**: freeArmKnife (bıçak elle tek parça) + freeArmHip (gizli, takas).',
 '- **Atıcı** (13 parça): body (frak), coatTail (arkada, salınır), head (sırıtma) + head_focus / head_delight / head_blindfold (Blindfold Act), wheelUpper + wheelFore (eli jant kolunu tutar, kol elle tek parça),',
 '  throwUpper + fanHand (dinlenme: bıçak yelpazesi) / throwFore (atış: elde bıçak; kurmada fanHand → throwFore görünürlük takası, fırlayan bıçak `knife_fly`).',
 '- Birleşmiş haller: `qa/sanat/asistan-kukla.png`, `asistan-serbest.png`, `atici-kukla.png`, `atici-atis.png`.', '']
for grp, title, pat in GROUPS:
    files = sorted(glob.glob(os.path.join(P, pat)))
    files = [f for f in files if os.path.isfile(f) and not f.endswith('.json')]
    if not files: continue
    out += ['## %s — `art/parca/%s/`' % (title, grp), '', '| Dosya | Boyut | Ne | Pivot | Katman |', '|---|---|---|---|---|']
    for f in files:
        rel = os.path.relpath(f, P).replace('\\', '/')
        what, piv, lay = INFO.get(rel, (desc(f), '', ''))
        if grp in ('rakam',) and '/' in rel[6:]: continue
        if grp.endswith('kukla'): what, piv, lay = 'kukla dokusu', 'json', 'kukla'
        if grp in ('asistan', 'atici'): piv, lay = 'kukla json', 'karakter'
        if grp == 'isik': lay = lay or 'add/screen'
        if grp == 'arkaplan': lay = lay or 'arka plan (tahtanın arkası)'
        if grp == 'bicak': piv, lay = piv or ('uç/orta' if 'fly' in rel else 'saplanma noktası: alt orta'), lay or 'dönen grubun çocuğu (saplanınca)'
        if grp == 'levha': piv, lay = 'merkez', 'bıçağın yanında / dilim üstünde'
        out.append('| `%s` | %s | %s | %s | %s |' % (rel, sz(f), what, piv, lay))
    if grp == 'rakam':
        out.append('| `rakam/<dusuk|orta|kilpayi>/<0-9,x,dot,K>.png` | ~100–150×180–220 | tek tek glif (atlasın kaynağı) | sol alt | — |')
        out.append('')
        out.append('Atlas çerçeveleri `rakam/atlas_<basamak>.json` (`frames`: x, y, w, h; aynı basamakta bütün glifler aynı yükseklik, taban hizalı). Glifler arası ~6 px bindirerek yaz.')
    out.append('')
out += ['## Mağaza (Studio Media Editor) — `store/`', '', '| Dosya | Boyut | Ne |', '|---|---|---|']
S = os.path.join(A, '..', 'store')
for f, w in [('bg-3x4.png', 'çadır içi, parlak; çark/tahta yok, yazı yok, karanlık kenar yok'), ('bg-16x9.png', 'aynı dünya 16:9'),
             ('fg-3x4.png', 'asistan (kapak taslağındaki tavır), şeffaf, tuvali doldurur, yüz üst %45\'te; iki bıçak başının yanında'),
             ('fg-16x9.png', 'ayrı çizim, asistan sağda, tam boy yükseklik, şeffaf'), ('kapak-taslak.png', 'K2 kapak taslağı (dokunulmadı)')]:
    out.append('| `store/%s` | %s | %s |' % (f, sz(os.path.join(S, f)), w))
out += ['', '## Kararlar (ajan)',
 '- Kıl Payı halkası 8 dilimli **silüet bandı** olarak yapıldı (K2\'deki gibi silüeti izler), eş merkezli halka değil: şef listesindeki "iç Kıl Payı 8" ile K2 brifindeki "silüetten türetilen bant" birlikte. Gerekçe: tek cümle "asistana ne kadar yakın".',
 '- Dilimler resim modeline çizdirilmedi (sayıyı tutmaz): boyanmış lake dokular kodla kutupsal eşlendi, ayraçlar jantın boyalı pirinç kenarından açılıp yeniden saruldu.',
 '- Dinlenme başları kuklada önden bakan ifade setinden (sakin/kaş/kıl payı/göz kırpma aynı açıda: takasta zıplama olmaz). `head_calm` (3/4) yedek.',
 '- Death Wheel kartı ikinci kez üretildi: ilk sürümde asistan arkadan, kalça vurgulu pozdaydı (cinsel değil kuralı).',
 '- Mystery yok (şef, 1 Ara): Mystery amblemi/kartı üretilmedi. Bonus yapısı `studio-kit/arastirma/BURST-YOL-HARITASI.md` §5.', '']
open(os.path.join(A, 'PARCALAR.md'), 'w', encoding='utf8').write('\n'.join(out) + '\n'); print(len(out), 'lines')
