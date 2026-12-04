# Knife Assistant — sanat parçaları (sanat dalgası, 1 Aralık 2026)

Sahne ajanı bunu okur. Boyutlar diskten okundu (`art/gen/parcalar_yaz.py`). Bütün dokular şeffaf PNG (arka plan levhaları WebP), oyun boyutunun
~2–2,5 katı çözünürlükte. **Kopyalama yok:** `game/assets/art/`a birleştirme ajanı taşır. Yeniden üretim: `art/gen/` (`dalga.mjs` → `kes_hepsi.py` →
`rakam.py` → `cark.py` → `kukla.py` → `kontrol.py`). Kontrol sayfası `qa/sanat/kontrol.jpg`, tek ekran `qa/sanat/ekran-1280.png`.

## Yerleşim önerisi (1280×720, K2 kilidi; `kontrol.py` bunu kodla kuruyor)
- Çark: jant çapı 620 px (%86 Y), merkez (640, 331); `rim.png` ölçeği 620/1500. Yüz (`face_full`) aynı ölçekte, aynı merkezde **döner**; jant, direkler, kaide dönmez.
- Halka yarıçapları (doku px, `cark/cark.json`): yüz 614, dış halka 454–614 (16 dilim, fildişi/zümrüt), orta 307–454 (12 dilim, safir/mor), iç alan < 307.
  Açı 0 = saat 12, saat yönünde. Dilim k, `k × adım` döndürülmüş tek sprite (çift k: ilk renk, tek k: ikinci renk); pivot = çark merkezi (`pivot_px`).
- Asistan dönen grubun çocuğu: figür boyu ≈ yüz çapı (`kontrol.py`: ölçek = 2·614·0,413 / figür boyu). Kıl Payı bandı aynı uzayda, asistanın **arkasında**,
  ofsetleri `cark/kilpayi/kilpayi.json`'da gövde pivotuna göre. Bandın 8 dilimi ayrı (`kilpayi_seg0..7`, dilim k saat 12'den k×45°).
- Bıçak ~72 px boy (60 px alt sınır), saplanma izi altında; levha 60 px yükseklik, ≥ ×1000 için geniş levha ya da `×1K` (atlas `K` içerir; 60 px sayfası `qa/sanat/levha-60px.png`).
- Atıcı sağda, `wheelFore` elindeki kol jantın ~saat 4 noktasında; logo sol üst ~256 px genişlik. Alt %12 bar (kit) için boş bırakılmadı: sahne barın altında sürer.
- Değer basamağı → malzeme: dış halka = `plate_low` + `atlas_dusuk`, orta halka = `plate_mid` + `atlas_orta`, Kıl Payı = `plate_top` + `atlas_kilpayi` (karar: ajan; şef notu: levha yüzü fildişi/yakut).

## Kuklalar (kesme parça; ağ bükme yok; uzuv ek yeri kostüm kenarının altında)
- `asistan/kukla/assistant.kukla.json` ve `atici/kukla/thrower.kukla.json`: Sahne.Kukla şeması (parça adı, ebeveyn, x/y = ebeveyn pivotuna göre, rot, size tasarım birimi = doku px × 0,5,
  pivot 0..1, z, tex). Dinlenme pozu bu dosyalardadır; klip/yay/arc sahne ajanının işi. `states_hint` alanı durumları anlatır.
- **Asistan** (17 parça): body (tulum, kolsuz/başsız), head (sakin) + head_brow / head_closeshave / head_wink (aynı boyun pivotu, takas), plume (başın arkasında, yay ver),
  upperArmL/R (omuz başlığının altından), forearmL/R (opera eldiveni + yumruk), cuffL/R (bilek kelepçesi, ön kolun çocuğu), ankleCuff; **Death Wheel**: freeArmKnife (bıçak elle tek parça) + freeArmHip (gizli, takas).
- **Atıcı** (13 parça): body (frak), coatTail (arkada, salınır), head (sırıtma) + head_focus / head_delight / head_blindfold (Blindfold Act), wheelUpper + wheelFore (eli jant kolunu tutar, kol elle tek parça),
  throwUpper + fanHand (dinlenme: bıçak yelpazesi) / throwFore (atış: elde bıçak; kurmada fanHand → throwFore görünürlük takası, fırlayan bıçak `knife_fly`).
- Birleşmiş haller: `qa/sanat/asistan-kukla.png`, `asistan-serbest.png`, `atici-kukla.png`, `atici-atis.png`.

## Çark (tahta): sabit jant + dönen yüz + sehpa — `art/parca/cark/`

| Dosya | Boyut | Ne | Pivot | Katman |
|---|---|---|---|---|
| `cark/face_full.png` | 1230×1230 | dönen yüzün tamamı: iç alan + 12 orta + 16 dış dilim + pirinç ayraçlar + çentikler | merkez [0.5,0.5] | dönen grup tabanı |
| `cark/hub_cap.png` | 277×278 | pirinç göbek kapağı yakut taşlı (asistan serbestken görünür) | merkez | dönen grup |
| `cark/inner_field.png` | 622×622 | teal-siyah iç alan diski (asistanın arkası boş) | cark.json | dönen grup, en alt |
| `cark/plinth.png` | 933×145 | sehpa kaidesi (krom ayaklı); orta kısmı yatay uzatılabilir | alt orta | çarkın arkası, zemin |
| `cark/post_l.png` | 244×883 | sol zümrüt direk + krom topuz + spot lamba | alt orta | çarkın arkası (sehpa) |
| `cark/post_r.png` | 240×882 | sağ direk | alt orta | çarkın arkası |
| `cark/rim.png` | 1500×1500 | sabit jant (lake zümrüt ahşap, 32 pirinç çivi, 24 ampul); tam daire, merkez = resim merkezi | merkez [0.5,0.5] | çark üstü (dönen yüzün önünde), dönmez |
| `cark/rim_handle.png` | 364×172 | jant kolu (atıcının tuttuğu); atıcının wheelFore parçasında kol zaten elde | merkez | dönen grup, jant kenarı |
| `cark/rim_raw.png` | 1517×1497 | KAYNAK: kesilmiş ham jant; oyunda rim.png kullan | - | - |
| `cark/sep_face.png` | 1230×1230 | yüzün kenar halkası (jantın altında) | merkez | dönen grup |
| `cark/sep_mid.png` | 634×634 | pirinç ayraç halkası orta/iç | merkez | dönen grup |
| `cark/sep_outer.png` | 928×928 | pirinç ayraç halkası dış/orta (jantın boyalı kenarından) | merkez | dönen grup |
| `cark/stand_full.png` | 933×1013 | KAYNAK: sehpanın tek parça hali (ara mil var); oyunda kullanma | - | - |
| `cark/stud.png` | 105×104 | tek pirinç çivi (süs / parçacık) | merkez | efekt |
| `cark/ticks_mid.png` | 1230×1230 | orta halka çentikleri | merkez | dönen grup |
| `cark/ticks_outer.png` | 1230×1230 | dış halka dilim çentikleri (yüz boyunda) | merkez | dönen grup |
| `cark/wedge_mid_flash.png` | 240×163 | orta dilim beyaz maske (add) | cark.json | dönen grup |
| `cark/wedge_mid_sapphire.png` | 240×163 | orta halka dilimi (safir); k çift, k×30° | cark.json | dönen grup |
| `cark/wedge_mid_violet.png` | 240×163 | orta halka dilimi (mor); k tek | cark.json | dönen grup |
| `cark/wedge_outer_emerald.png` | 246×172 | dış halka dilimi (zümrüt); k tek | cark.json | dönen grup |
| `cark/wedge_outer_flash.png` | 246×172 | dış dilim beyaz maske: isabet / katlama parlaması (add) | cark.json | dönen grup, dilimin üstü |
| `cark/wedge_outer_ivory.png` | 246×172 | dış halka dilimi (fildişi), 12 yönünde; k çift dilimler, k×22,5° döndür | cark.json pivot_px (çark merkezi) | dönen grup |

## Dilim malzeme dokuları (boyanmış lake, kare) — `art/parca/cark/doku/`

| Dosya | Boyut | Ne | Pivot | Katman |
|---|---|---|---|---|
| `cark/doku/tex_emerald.png` | 421×422 | kare lake doku (dilim dokusu kaynağı) |  |  |
| `cark/doku/tex_ivory.png` | 420×422 | kare lake doku (dilim dokusu kaynağı) |  |  |
| `cark/doku/tex_ruby.png` | 421×423 | kare lake doku (dilim dokusu kaynağı) |  |  |
| `cark/doku/tex_sapphire.png` | 421×422 | kare lake doku (dilim dokusu kaynağı) |  |  |
| `cark/doku/tex_tealblack.png` | 421×423 | kare lake doku (dilim dokusu kaynağı) |  |  |
| `cark/doku/tex_violet.png` | 421×423 | kare lake doku (dilim dokusu kaynağı) |  |  |

## Kıl Payı bandı (asistan silüetinden türetilmiş, 8 dilim) — `art/parca/cark/kilpayi/`

| Dosya | Boyut | Ne | Pivot | Katman |
|---|---|---|---|---|
| `cark/kilpayi/kilpayi_band.png` | 1277×2383 | bandın tamamı |  |  |
| `cark/kilpayi/kilpayi_seg0.png` | 944×1102 | tek dilim (kodla parlat) |  |  |
| `cark/kilpayi/kilpayi_seg1.png` | 443×1070 | tek dilim (kodla parlat) |  |  |
| `cark/kilpayi/kilpayi_seg2.png` | 160×211 | tek dilim (kodla parlat) |  |  |
| `cark/kilpayi/kilpayi_seg3.png` | 122×419 | tek dilim (kodla parlat) |  |  |
| `cark/kilpayi/kilpayi_seg4.png` | 437×555 | tek dilim (kodla parlat) |  |  |
| `cark/kilpayi/kilpayi_seg5.png` | 122×466 | tek dilim (kodla parlat) |  |  |
| `cark/kilpayi/kilpayi_seg6.png` | 158×216 | tek dilim (kodla parlat) |  |  |
| `cark/kilpayi/kilpayi_seg7.png` | 443×1070 | tek dilim (kodla parlat) |  |  |

## Değer levhaları (boş yüz; rakam atlasla yazılır) — `art/parca/levha/`

| Dosya | Boyut | Ne | Pivot | Katman |
|---|---|---|---|---|
| `levha/plate_low_s.png` | 456×247 | düşük basamak, fildişi yüz + krom, kısa (≤3 karakter) | merkez | bıçağın yanında / dilim üstünde |
| `levha/plate_low_w.png` | 979×248 | düşük, geniş (×1000 ya da 4–5 karakter) | merkez | bıçağın yanında / dilim üstünde |
| `levha/plate_mid_s.png` | 459×273 | orta basamak, yakut yüz + krom, kısa | merkez | bıçağın yanında / dilim üstünde |
| `levha/plate_mid_w.png` | 983×279 | orta, geniş | merkez | bıçağın yanında / dilim üstünde |
| `levha/plate_top_s.png` | 497×347 | Kıl Payı basamağı, yakut yüz + altın + elmas, kısa | merkez | bıçağın yanında / dilim üstünde |
| `levha/plate_top_w.png` | 1025×354 | Kıl Payı, geniş | merkez | bıçağın yanında / dilim üstünde |

## Rakam atlası (0–9 × . K), üç malzeme — `art/parca/rakam/`

| Dosya | Boyut | Ne | Pivot | Katman |
|---|---|---|---|---|
| `rakam/atlas_dusuk.png` | 1521×194 | zümrüt-siyah lake rakamlar (fildişi levha üstüne) |  |  |
| `rakam/atlas_kilpayi.png` | 1563×222 | altın rakamlar (Kıl Payı levhası) |  |  |
| `rakam/atlas_orta.png` | 1543×197 | fildişi-krom rakamlar (yakut levha) |  |  |
| `rakam/<dusuk|orta|kilpayi>/<0-9,x,dot,K>.png` | ~100–150×180–220 | tek tek glif (atlasın kaynağı) | sol alt | — |

Atlas çerçeveleri `rakam/atlas_<basamak>.json` (`frames`: x, y, w, h; aynı basamakta bütün glifler aynı yükseklik, taban hizalı). Glifler arası ~6 px bindirerek yaz.

## Bıçaklar ve saplanma izi — `art/parca/bicak/`

| Dosya | Boyut | Ne | Pivot | Katman |
|---|---|---|---|---|
| `bicak/crack_1.png` | 263×234 | saplanma çatlağı/kıymık izi (bıçağın altına) | saplanma noktası: alt orta | dönen grubun çocuğu (saplanınca) |
| `bicak/crack_2.png` | 166×197 | küçük çatlak izi | saplanma noktası: alt orta | dönen grubun çocuğu (saplanınca) |
| `bicak/knife_fire_fly.png` | 557×268 | alevli bıçak havada (Fire Wheel) | uç/orta | dönen grubun çocuğu (saplanınca) |
| `bicak/knife_fire_stuck.png` | 258×331 | alevli bıçak saplanmış | saplanma noktası: alt orta | dönen grubun çocuğu (saplanınca) |
| `bicak/knife_fly.png` | 533×194 | havada (yan profil, uç sağda; dönüş kodla) | uç/orta | dönen grubun çocuğu (saplanınca) |
| `bicak/knife_gold_fly.png` | 533×193 | altın bıçak havada | uç/orta | dönen grubun çocuğu (saplanınca) |
| `bicak/knife_gold_stuck.png` | 233×258 | altın bıçak saplanmış | saplanma noktası: alt orta | dönen grubun çocuğu (saplanınca) |
| `bicak/knife_stuck_c.png` | 260×293 | saplanmış, karşıdan | saplanma noktası: alt orta | dönen grubun çocuğu (saplanınca) |
| `bicak/knife_stuck_l.png` | 285×282 | saplanmış çelik bıçak, sap sola-yukarı | saplanma noktası: alt orta | dönen grubun çocuğu (saplanınca) |
| `bicak/knife_stuck_r.png` | 272×283 | saplanmış, sap sağa-yukarı | saplanma noktası: alt orta | dönen grubun çocuğu (saplanınca) |

## Asistan parçaları (ham kesim; oyunda asistan/kukla/ kullan) — `art/parca/asistan/`

| Dosya | Boyut | Ne | Pivot | Katman |
|---|---|---|---|---|
| `asistan/ankleCuff.png` | 290×158 |  | kukla json | karakter |
| `asistan/body.png` | 373×1435 |  | kukla json | karakter |
| `asistan/cuffL.png` | 169×126 |  | kukla json | karakter |
| `asistan/cuffR.png` | 170×126 |  | kukla json | karakter |
| `asistan/forearmL.png` | 150×444 |  | kukla json | karakter |
| `asistan/forearmR.png` | 151×444 |  | kukla json | karakter |
| `asistan/freeArmHip.png` | 359×390 |  | kukla json | karakter |
| `asistan/freeArmKnife.png` | 361×521 |  | kukla json | karakter |
| `asistan/head_brow.png` | 381×500 |  | kukla json | karakter |
| `asistan/head_calm.png` | 352×406 |  | kukla json | karakter |
| `asistan/head_calm2.png` | 385×497 |  | kukla json | karakter |
| `asistan/head_closeshave.png` | 384×501 |  | kukla json | karakter |
| `asistan/head_wink.png` | 377×501 |  | kukla json | karakter |
| `asistan/plume.png` | 418×413 |  | kukla json | karakter |
| `asistan/upperArmL.png` | 135×331 |  | kukla json | karakter |
| `asistan/upperArmR.png` | 137×332 |  | kukla json | karakter |

## Asistan kuklası (ölçeklenmiş dokular + assistant.kukla.json) — `art/parca/asistan/kukla/`

| Dosya | Boyut | Ne | Pivot | Katman |
|---|---|---|---|---|
| `asistan/kukla/assistant_ankleCuff.png` | 168×92 | kukla dokusu | json | kukla |
| `asistan/kukla/assistant_body.png` | 373×1435 | kukla dokusu | json | kukla |
| `asistan/kukla/assistant_cuffL.png` | 105×78 | kukla dokusu | json | kukla |
| `asistan/kukla/assistant_cuffR.png` | 105×78 | kukla dokusu | json | kukla |
| `asistan/kukla/assistant_forearmL.png` | 129×382 | kukla dokusu | json | kukla |
| `asistan/kukla/assistant_forearmR.png` | 130×382 | kukla dokusu | json | kukla |
| `asistan/kukla/assistant_freeArmHip.png` | 315×342 | kukla dokusu | json | kukla |
| `asistan/kukla/assistant_freeArmKnife.png` | 317×457 | kukla dokusu | json | kukla |
| `asistan/kukla/assistant_head.png` | 346×447 | kukla dokusu | json | kukla |
| `asistan/kukla/assistant_head_brow.png` | 343×450 | kukla dokusu | json | kukla |
| `asistan/kukla/assistant_head_calm2.png` | 346×447 | kukla dokusu | json | kukla |
| `asistan/kukla/assistant_head_closeshave.png` | 346×451 | kukla dokusu | json | kukla |
| `asistan/kukla/assistant_head_wink.png` | 339×451 | kukla dokusu | json | kukla |
| `asistan/kukla/assistant_plume.png` | 326×322 | kukla dokusu | json | kukla |
| `asistan/kukla/assistant_upperArmL.png` | 116×285 | kukla dokusu | json | kukla |
| `asistan/kukla/assistant_upperArmR.png` | 118×286 | kukla dokusu | json | kukla |

## Atıcı parçaları (ham kesim; oyunda atici/kukla/ kullan) — `art/parca/atici/`

| Dosya | Boyut | Ne | Pivot | Katman |
|---|---|---|---|---|
| `atici/body.png` | 610×948 |  | kukla json | karakter |
| `atici/coatTail.png` | 667×521 |  | kukla json | karakter |
| `atici/fanHand.png` | 342×646 |  | kukla json | karakter |
| `atici/head_blindfold.png` | 391×531 |  | kukla json | karakter |
| `atici/head_delight.png` | 373×538 |  | kukla json | karakter |
| `atici/head_focus.png` | 382×532 |  | kukla json | karakter |
| `atici/head_grin.png` | 318×428 |  | kukla json | karakter |
| `atici/head_grin2.png` | 384×532 |  | kukla json | karakter |
| `atici/throwFore.png` | 173×725 |  | kukla json | karakter |
| `atici/throwUpper.png` | 177×494 |  | kukla json | karakter |
| `atici/wheelFore.png` | 210×677 |  | kukla json | karakter |
| `atici/wheelUpper.png` | 176×488 |  | kukla json | karakter |

## Atıcı kuklası (thrower.kukla.json) — `art/parca/atici/kukla/`

| Dosya | Boyut | Ne | Pivot | Katman |
|---|---|---|---|---|
| `atici/kukla/thrower_body.png` | 610×948 | kukla dokusu | json | kukla |
| `atici/kukla/thrower_coatTail.png` | 667×521 | kukla dokusu | json | kukla |
| `atici/kukla/thrower_fanHand.png` | 342×646 | kukla dokusu | json | kukla |
| `atici/kukla/thrower_head.png` | 315×436 | kukla dokusu | json | kukla |
| `atici/kukla/thrower_head_blindfold.png` | 321×435 | kukla dokusu | json | kukla |
| `atici/kukla/thrower_head_delight.png` | 306×441 | kukla dokusu | json | kukla |
| `atici/kukla/thrower_head_focus.png` | 313×436 | kukla dokusu | json | kukla |
| `atici/kukla/thrower_head_grin2.png` | 315×436 | kukla dokusu | json | kukla |
| `atici/kukla/thrower_throwFore.png` | 173×725 | kukla dokusu | json | kukla |
| `atici/kukla/thrower_throwUpper.png` | 177×494 | kukla dokusu | json | kukla |
| `atici/kukla/thrower_wheelFore.png` | 210×677 | kukla dokusu | json | kukla |
| `atici/kukla/thrower_wheelUpper.png` | 176×488 | kukla dokusu | json | kukla |

## Arka plan katmanları — `art/parca/arkaplan/`

| Dosya | Boyut | Ne | Pivot | Katman |
|---|---|---|---|---|
| `arkaplan/crowd_far.png` | 1536×141 | uzak, bulanık seyirci şeridi |  | arka plan (tahtanın arkası) |
| `arkaplan/crowd_near.png` | 1536×177 | yakın seyirci silüetleri şeridi |  | arka plan (tahtanın arkası) |
| `arkaplan/garland_1.png` | 1522×135 | soğuk beyaz ampul dizisi (ampul ışığı kodla) |  | arka plan (tahtanın arkası) |
| `arkaplan/garland_2.png` | 984×119 | soğuk beyaz ampul dizisi (ampul ışığı kodla) |  | arka plan (tahtanın arkası) |
| `arkaplan/garland_3.png` | 649×118 | soğuk beyaz ampul dizisi (ampul ışığı kodla) |  | arka plan (tahtanın arkası) |
| `arkaplan/grade_death_16x9.png` | 1024×576 | Death Wheel renk katmanı (soğuk mor-karanlık kenar) |  | arka plan (tahtanın arkası) |
| `arkaplan/grade_death_9x16.png` | 576×1024 | Death Wheel renk katmanı (soğuk mor-karanlık kenar) |  | arka plan (tahtanın arkası) |
| `arkaplan/grade_fire_16x9.png` | 1024×576 | Fire Wheel renk katmanı (sıcak kenar, multiply/overlay değil normal alfa) |  | arka plan (tahtanın arkası) |
| `arkaplan/grade_fire_9x16.png` | 576×1024 | Fire Wheel renk katmanı (sıcak kenar, multiply/overlay değil normal alfa) |  | arka plan (tahtanın arkası) |
| `arkaplan/knife_case.png` | 480×347 | yedek bıçak çantası (sol ön) |  | arka plan (tahtanın arkası) |
| `arkaplan/rope.png` | 566×325 | yakut kadife ip + krom direkler (sol ön) |  | arka plan (tahtanın arkası) |
| `arkaplan/tent_16x9.webp` | 2048×1152 | çadır içi 16:9 (2048×1152), tahtanın arkası boş, tahtadan parlak |  | arka plan (tahtanın arkası) |
| `arkaplan/tent_9x16.webp` | 1152×2048 | çadır içi dikey 9:16 |  | arka plan (tahtanın arkası) |

## Işık ve efekt dokuları (siyah zeminden: alfa = parlaklık, add/screen ile) — `art/parca/isik/`

| Dosya | Boyut | Ne | Pivot | Katman |
|---|---|---|---|---|
| `isik/beam_blue.png` | 426×987 | mavi-mor spot huzmesi |  | add/screen |
| `isik/beam_violet.png` | 370×983 | mor spot huzmesi (yavaş salınır) |  | add/screen |
| `isik/cone_white.png` | 411×596 | üst beyaz spot konisi |  | add/screen |
| `isik/death_cone.png` | 291×450 | Death Wheel: soğuk kızıl-mor spot |  | add/screen |
| `isik/death_mist_ring.png` | 531×501 | Death Wheel: soğuk sis halkası |  | add/screen |
| `isik/death_smoke.png` | 587×227 | soğuk duman |  | add/screen |
| `isik/embers.png` | 379×337 | köz/kıvılcım kümesi |  | add/screen |
| `isik/fire_ring.png` | 514×497 | Fire Wheel: jant alev halkası |  | add/screen |
| `isik/fire_tongue.png` | 234×435 | tek alev dili |  | add/screen |
| `isik/halo_ring.png` | 375×373 | ışık halkası (isabet/şok halkası) |  | add/screen |
| `isik/haze.png` | 665×266 | sis bulutu (paralaks) |  | add/screen |
| `isik/lamp_flare.png` | 322×317 | spot lamba parlaması |  | add/screen |

## Logo — `art/parca/logo/`

| Dosya | Boyut | Ne | Pivot | Katman |
|---|---|---|---|---|
| `logo/logo.png` | 1449×781 | KNIFE ASSISTANT logosu (şeffaf, 1449 px) |  |  |

## Arayüz yuvaları (ui-core API §2) — `art/parca/arayuz/`

| Dosya | Boyut | Ne | Pivot | Katman |
|---|---|---|---|---|
| `arayuz/card_blindfold.png` | 766×575 | özel tur giriş/toplam kartı: Blindfold Act |  |  |
| `arayuz/card_deathwheel.png` | 768×576 | doğal jackpot kartı: Death Wheel (asistan serbest, atıcı çarkta) |  |  |
| `arayuz/card_firewheel.png` | 763×572 | özel tur kartı: Fire Wheel |  |  |
| `arayuz/card_goldknives.png` | 762×573 | kurallar görseli: Gold Knives (ek) |  |  |
| `arayuz/emb_blindfold.png` | 471×472 | alım kartı amblemi: Blindfold Act (~100×) |  |  |
| `arayuz/emb_firewheel.png` | 477×472 | alım kartı amblemi: Fire Wheel (~300×) |  |  |
| `arayuz/emb_goldknives.png` | 479×471 | ante amblemi: Gold Knives |  |  |
| `arayuz/intro_1_wheel.png` | 760×507 | giriş paneli 1: bıçak çarkı + Kıl Payı |  |  |
| `arayuz/intro_2_goldknives.png` | 760×504 | giriş paneli 2: Gold Knives / altın bıçak |  |  |
| `arayuz/intro_3_blindfold.png` | 760×508 | giriş paneli 3: Blindfold Act |  |  |
| `arayuz/rules_closeshave.png` | 761×511 | kurallar görseli: Kıl Payı yakın plan (ek) |  |  |

## Mağaza (Studio Media Editor) — `store/`

| Dosya | Boyut | Ne |
|---|---|---|
| `store/bg-3x4.png` | 1224×1632 | çadır içi, parlak; çark/tahta yok, yazı yok, karanlık kenar yok |
| `store/bg-16x9.png` | 1536×864 | aynı dünya 16:9 |
| `store/fg-3x4.png` | 1224×1632 | asistan (kapak taslağındaki tavır), şeffaf, tuvali doldurur, yüz üst %45'te; iki bıçak başının yanında |
| `store/fg-16x9.png` | 1536×864 | ayrı çizim, asistan sağda, tam boy yükseklik, şeffaf |
| `store/kapak-taslak.png` | 1152×1536 | K2 kapak taslağı (dokunulmadı) |

## Kararlar (ajan)
- Kıl Payı halkası 8 dilimli **silüet bandı** olarak yapıldı (K2'deki gibi silüeti izler), eş merkezli halka değil: şef listesindeki "iç Kıl Payı 8" ile K2 brifindeki "silüetten türetilen bant" birlikte. Gerekçe: tek cümle "asistana ne kadar yakın".
- Dilimler resim modeline çizdirilmedi (sayıyı tutmaz): boyanmış lake dokular kodla kutupsal eşlendi, ayraçlar jantın boyalı pirinç kenarından açılıp yeniden saruldu.
- Dinlenme başları kuklada önden bakan ifade setinden (sakin/kaş/kıl payı/göz kırpma aynı açıda: takasta zıplama olmaz). `head_calm` (3/4) yedek.
- Death Wheel kartı ikinci kez üretildi: ilk sürümde asistan arkadan, kalça vurgulu pozdaydı (cinsel değil kuralı).
- Mystery yok (şef, 1 Ara): Mystery amblemi/kartı üretilmedi. Bonus yapısı `studio-kit/arastirma/BURST-YOL-HARITASI.md` §5.

