DURUM: bitti

# BG30 Octopus Underhand — son sanat (sanat ajanı, 2 Aralık 2026)

Yeniden üretim: `python art/build.py` (oyun klasöründen; ham sayfalar `art/gen/raw/` → `game/assets/art/` + `store/` + kanıt).
Kesim bağlı parçalara göre (`art/kes.py`, BG6/BG22'den kopya); düz ızgara çizgisiyle dilimleme yok.
Bütün ölçüler, pivotlar, katman sırası ve kol tarifi: **`game/assets/art/parcalar.json`** (maskot ayrıca `game/assets/art/maskot/parcalar.json`).
Kontrol sayfası: `orkestra/kanit02/BG30-sanat.jpg`. Önizlemeler: `art/sahne-onizleme.png` (1280×720 oyun düzeni taslağı), `art/maskot-birlesik.png`.

## Dosyalar (`game/assets/art/`, 87 dosya: 85 webp + 2 json, 1,7 MB)
| Klasör | İçerik |
|---|---|
| `sym/` | 12 sembol 256×256 (hücre 100 px = 256 doku px): clam, chips, pistol, cash, A, K, Q, J, 10, WILD, BONUS, back (kart sırtı, as çevirme). K2 setinin kendisi (stil kilitli). Ayrıca `clam_rig`, `WILD_rig`, `BONUS_rig` (parçalardan kurulmuş dinlenme pozu önizlemesi) |
| `sym/parca/` | kazanç hikâyesi parçaları: clam_alt, clam_kapak, inci · fis (kuleden fırlayan fiş) · namlu_alevi · banknot, para_klipsi · zar1, zar2, bonus_serit · wild_kart (rozetsiz), rozet (ortası boş: ×N'yi kod yazar) |
| `maskot/` | bas, govde, siper, monokl, puro, kas_L/R, kapak_kapali_L/R, goz_acik, agiz_o, agiz_sikili, kok, uc_sarmal, uc_kart, uc_fis, uc_yen (gömlek yeni), uc_kanca (raya tutunan uç) |
| `maskot/kol/` | kol segmentleri: **kolT_00–03** (sabit kalınlıklı tüp, her uzunlukta kol için döngüyle), kolA_00–12 (uzun, sivrilen), kolB_00–08 (kısa) |
| `sahne/` | duvar (1536×864, lomboz camları şeffaf delik), nehir (lombozun arkasında kayan gün batımı), perde, avize, vapur, yayin_baligi, marti |
| `cerceve/` | ray (deri masa rayı + önlük, 1560×1220 = 2×), cuha (koyu düz oyun zemini, 1400×1000) |
| `logo/` | logo.webp (OCTOPUS UNDERHAND, K2 logosu) |
| `bonus/` | ace_up, riverboat_night, all_eight_arms, stacked_deck (yuvarlak giriş amblemleri, yazısız) + ışık renkleri parcalar.json'da |

`store/`: `bg-3x4.png` 1224×1632, `bg-16x9.png` 1920×1080 (parlak salon, ızgara/yazı/karakter yok, koyu kenar yok), `fg-3x4.png` 1224×1632
(şeffaf, yarı gerçekçi krupiye, baş üstte %3,6 pay, yüz üst %45'te, alt %20 sönümlü), `fg-16x9.png` 1920×1080 (ayrı üretim, karakter sağda,
kollar sola), `KAPAK.md` (gradyan önerisi).

## Ölçümler (doğrulandı, `parcalar.json`)
- Sembol doluluğu (uzun kenar / hücre): yüksekler **%93**, WILD/BONUS/kart sırtı %95, harfler **%85** (J %84,8); parça rigleri clam %86, WILD %98, BONUS %93.
  Şef K2 şartı 2: yüksekler harflerden büyük (%93 / %85) ve harfler ×0,94 parlaklıkta (karar: ajan).
- Tahta + çerçeve %80,8 Y (önlükle %84,7), G %60,9, çuha ortalama V 35,3/255.
- `bizim-fark-olcum.py` (sahne-onizleme): koyu V<10 %6,6, canlı %37,3, en büyük ton %29, tahta dışı siyah %0, alt %16 siyah %0.
- Duvar ayrıntısı (kenar yoğunluğu, 1280×720): K2 duvarı 2,27 → son duvar 1,82 (avize/perde ayrı katmana alındı, çizgiler geniş ve soluk). Şef şartı 3.
  (`zemin_ayrinti_orani` önizlemede 0,96: bu ölçü maskotu, kolları ve logoyu da "zemin" sayıyor.)

## Maskot (kesme kukla, mesh bükme yok)
- 12 baş/gövde/yüz parçası + 1 kök + 5 kol ucu + 26 kol segmenti (kolT 4, kolA 13, kolB 9) = 44 doku.
- Montaj: baş gövdenin **arkasında**, çene yaka/papyonun altına girer (gövdenin boyun kütüğü kesildi). Kollar gövdenin arkasında, kökleri yelek eteğinin
  altında. Gizli parçalar (kapalı göz kapakları, açık göz, "o" ağız, sıkılı diş) aynı yerde açılır; kapladıkları görüldü (`art/qa/yuz.jpg`).
- Kol = segment zinciri: her segment sonunda konturlu yuvarlak başlık bir sonrakinin düz kesiğini örter; ±18° eklemde boşluk yok. Tüp segmentleri
  (kolT) sabit kalınlıkta, kolun sivrilmesini segment ölçeği verir; hat kolu ~750 px böyle kuruldu (`tube_chain`, önizlemede). Yön değişince
  segment ve uç sy=-1 ile aynalanır (vantuzlar raya/tahtaya baksın).
- Şef K2 şartı 1 ve 4: önizlemede 3 kol rayı sarar (üst ray, sağ ray, sağ alt köşe; `uc_kanca` vantuzları rayda), hat kolu sağ rayın **altından**
  çıkıp kazanan hat boyunca uzanır, ucunda gömlek yeni (as kartı yenden kayar). Katman: arka kollar < tahta < hat kolu < ray < ön kollar < gövde+baş.

## Harcama (`art/gen/spend.jsonl`, gen.mjs jeton tahmini)
K2 0,3045 $ (7 çağrı) + son sanat 0,5211 $ (11 çağrı: m1_bas, m2_kollar, s_parca, p_esya, b_giris, arka_v2 high; nehir_v1 medium;
kapak_fg34, kapak_fg169, kapak_bg34, kapak_bg169 high) = **0,8256 $ / 1,85**. Atılan üretim yok; K2'nin sembol, çerçeve, logo sayfaları aynen kullanıldı.

## Doğrulanmadı
- Maskot ve kollar oyunun içinde (PixiJS, gerçek animasyonla) görülmedi: yalnız kodla dizilmiş önizlemede. Birleştirme ajanı tam boy bakmalı.
- Her sprite tek tek tam boyda incelenmedi; kontrol sayfası ölçeğinde (≤ 100 px hücre) ve ham sayfalar yarı boyda görüldü.
- Dikey (portrait) arka plan üretilmedi: duvar düz çizgili ve sade, dikeyde kodla kırpılıp uzatılması varsayıldı.
- Kapak ızgara testi (`kapak-izgara.py`) son katmanlarla yeniden koşulmadı; fg'ler K2 kapak taslağının karakteriyle aynı.
- 16:9 ön planda başın tepesi tuval üst kenarında kesik (karakter tam yüksekliği dolduruyor); 3:4'te 1224 genişliğe göre %2 yan boşluk var.
- Nehir görseli modelin çizdiği lomboz çerçevesinin içinden kırpıldı (920×640); kaydırma payı ±%10 civarı.

## Düzeltme turu 2 Aralık 2026 gece (bonus giriş sahneleri; `orkestra/k2-2aralik/DUZELTME-2aralik-gece.md`)
Aynı yol (`art/gen/gen.mjs`, OpenAI doğrudan, `gpt-image-2.6-sunburst`), aynı K2 çizim dili (kalın mürekkep kontur, düz doygun renk, tek sert gölge).
7 çağrı, **0,1675 $** (sahne plakaları `quality=medium` 3 × ~0,029; boyalı adlar + rakam sayfası `quality=high`, şeffaf, 4 × ~0,017–0,029).
Defter toplamı **0,9930 $ / 1,85** (K2 0,3045 + son sanat 0,5211 + bu tur 0,1675). Atılan üretim yok.
| Dosya (`game/assets/art/giris/`) | İstem | Ne |
|---|---|---|
| `river.webp` 1536×864 | `giris_river` | ay ışığında nehir, uzakta vapur, güverte korkuluğu, ampul dizisi (karaktersiz) |
| `arms.webp` | `giris_arms` | sekiz ışınlı güneş patlaması, açılmış kadife perde, spot ışığı, çuha (karaktersiz) |
| `stacked.webp` | `giris_stacked` | kırmızı arka oda, sallanan lamba, masada kart kulesi ve aslar (karaktersiz) |
| `ad_river/ad_arms/ad_stacked.webp` | `ad_*` | boyalı bonus adları; harf harf doğru (RIVERBOAT NIGHT, ALL EIGHT ARMS, STACKED DECK), gözle bakıldı |
| `rakam.webp` + `rakam.json` | `rakam` | 0–9 boyalı rakam takımı (alfa sütun profiline göre kesildi, kit atlas biçimi) |
| `free_spins.webp` | `rakam` | aynı sayfanın alt satırı, boyalı FREE SPINS |
Kesim: `python art/giris-kes.py` (ham → oyun). Sosyal modda ayrı ad gerekmedi: üç adda yasak kelime yok.
Maskot sahnelerde yeniden boyatılmadı: aynı kukla tanımından ikinci kukla + kodla çizilen kollar.
Görsel denetim kapısı için yapılan düzeltmeler (yeni görsel üretilmedi, harcama 0): fiş tutan kol ekranın üstünden taşıyordu (indirildi, uç başın
yanında); kart tutan kol sad pozunda sağ kenara taşıyordu (sola alındı); All Eight Arms girişinin ilk karesinde krupiye kolsuzdu (8 kol bacak gibi
gövdenin altında başlar, sonra yelpaze açılır). 1:1 kırpımlar `orkestra/kanit03/BG30-kirpim/`.

## Bağımsız görsel denetim turu (2 Aralık 2026 gece)
Yeni üretim yok (defter 0,9930 $ / 1,85). Kollar kodla yeniden düzenlendi (8 kol, kart eli kolun ucu, `uc_fis` boşta kullanılmıyor,
yalnız Stacked Deck girişinde fiş eli). `giris/rakam` atlası komşu rakam kıymıklarından temizlendi (`art/giris-kes.py`).

## Görsel denetim 2. tur + kit 0.3.3 toplam sahnesi (2 Aralık 2026 gece)
Şef kararı: River ve Stacked krupiyesi kodla kol eklenerek değil, **tek parça boyanmış figür** (8 uzuv gövdeden, puro ağızda). Aynı yol
(`art/gen/gen.mjs`, OpenAI doğrudan, `gpt-image-2.6-sunburst`, `refs=art/k2/maskot-tam.png`), şeffaf, `quality=high`.
| Dosya (`game/assets/art/giris/`) | İstem | Ne | Ücret |
|---|---|---|---|
| `krupiye_river.webp` 702×900 | `krupiye_river` | kart yelpazeli krupiye, 2 kalça kıvrımı + 4 bacak + halka + kart kolu = 8 | 0,0539 $ |
| `krupiye_stacked.webp` 670×900 | `krupiye_stacked` (refs: maskot-tam + krupiye_river) | yumruk kolu + fiş kolu + 2 kıvrım + 4 bacak = 8 | 0,0690 $ |
| (atıldı) `raw/krupiye_stacked_v1-7kol.png` | ilk istem | 7 uzuv çıktı | 0,0539 $ |
| `ad_toplam.webp` | `ad_toplam` | boyalı TOTAL WIN (sosyal modda da geçerli) | 0,0170 $ |
Kesim: `python art/krupiye-kes.py` (kırpma + ölçek, nokta tablosu `giris/krupiye.json`: zemin çizgisi, kart yelpazesi, yumruk).
Figürden parça kesilmedi: Stacked'de etek kenarından üst gövde ayrılıp eğdirildi, köşelerde bacak kökü ve düz deri yaması göründüğü için
bırakıldı; vuruş tüm figürün ayaklarından uzayıp basılmasıyla. Bu tur 0,1937 $; defter toplamı **1,1867 $ / 1,85**.
