# BG22 Vampire Teller — sanat ölçümleri (27 Kasım 2026)

Kaynak: `python art/build2.py` (ham sayılar `art/qa/olcum.json`), düzen ölçümü `bash art/olc.sh` → `orkestra/referans/bizim-fark-olcum.py`
(ham `art/qa/olcum_duzen.json`). Kontrol sayfası: `orkestra/kanit27/BG22-sanat.jpg`.

## 1. Sembol doluluğu (hücre = 256 px tuval; dinlenme pozu, saydam olmayan piksellerin kutusu)
| sembol | uzun kenar | en | boy | kaplama (alan) |
|---|---:|---:|---:|---:|
| coin (kan sikkesi) | **%87,9** | %78,9 | %87,9 | %51,2 |
| goblet (kadeh) | **%87,9** | %85,9 | %87,9 | %50,7 |
| bonus (ay + şerit) | **%87,9** | %87,9 | %75,4 | %47,3 |
| garlic | **%87,9** | %78,1 | %87,9 | %41,4 |
| stake | **%87,9** | %82,4 | %87,9 | %23,6 |
| holy (şişe + mantar) | **%88,3** | %68,8 | %88,3 | %37,6 |
| mirror | **%87,9** | %60,5 | %87,9 | %30,5 |
Hepsi hedef aralıkta (%84–90). Kazık ve ayna ince siluetli olduğu için alan kaplaması düşük (%24 / %31); uzun kenar kuralı tutuyor.
Kilitli sikkede buz halkası diskin %112'si (sikke + halka uzun kenarı %90). Sikke değer alanı: merkez (128, 115.7), 138×132 tuval px.
Oyun düzeninde (hücre 110, ölçüm betiği) sembol uzun kenar medyanı **%85**, kaplama %36.
60 px'te okunurluk: kontrol sayfasının üst satırı (116 ve 60 px, tahta renginde): 8 sembolün 8'i ayrı renk ve siluetle seçiliyor (göz).
Renk ayrımı: kırmızı sikke / limon-altın kadeh / turuncu ay / krem sarımsak / soluk huş kazık / kobalt şişe / turkuaz ayna.

## 2. Yatay düzen taslağı (1280×720, hücre 110, bar = kit yer tutucusu)
| ölçü | değer | hedef | sonuç |
|---|---:|---|---|
| tahta + çerçeve yüksekliği | **%85,6 Y** (y 40–656) | ≥ %74 (ref %82–86) | geçti |
| tahta + çerçeve genişliği | %55,4 G | ref %40–58 | geçti |
| + yapışık yarasa | %90,4 Y | — | |
| logo | 256 px = %20 G, sol üst (14,8) | ~%20 G | geçti |
| koyu piksel (V<10) | %3,0 | ≤ %15 | geçti |
| canlı piksel (S>.5, V>.5) | %12,7 | ≥ %12 | geçti (sınırda) |
| tek ton payı (canlı piksellerde 30° kutu) | **%57** (kırmızı 330–360°) | ≤ %40 | **geçmedi** (aşağıda) |
| tahta dışı boş siyah | %0,0 | %0 | geçti |
| arka plan V / tahta V | 73,6 / 37,3 | arka plan parlak | geçti |
| ayrıntı oranı (arka plan / tahta kenar yoğunluğu) | **0,75** (betiğin tanımı: maskot + logo dahil) · **0,58** (maskot + logo hariç, yalnız sahne) | ≤ 0,6 (görev), ref 0,39–0,76 | sahne geçti; toplam ref aralığında ama 0,6'nın üstünde |

Tek ton: kanın kırmızısı oyunun kimliği; 20 hücrenin 7'si kırmızı sikke + kırmızı conta + kanatlar + logo harfleri. Contayı koyulaştırmak
denendi (×0,6): pay %57 → %52, ama canlı pay %12,7 → %11,1'e düştü; asıl conta korundu (karar: ajan). Oyunda pay hücre karışımına bağlı
(K2'de %32 idi); birleştirmede ölçülmeli. Ayrıntı: duvar levhası 2,4 px, kapı ve vezne 2,4 doku px bulanık pişirildi (3★ arka planlar yumuşak);
keskin levha `sahne/bg_*_sharp.webp`.

## 3. Dikey düzen taslağı (720×1280)
Hücre 110, çerçeve 709×617 → %48,2 Y, tahta y 400–840. Logo 300 px üstte, yarasa çerçevenin üstünde. Yalnız taslak; ölçüm betiği yatay için.

## 4. Maskot (TASARIM §6 parça listesi; tasarım px, hücre 116 ölçeğinde)
| istenen | parça | boyut | var |
|---|---|---|---|
| gövde | `torso` | 144×101 | ✓ |
| ayrı göbek (şişer, çarpan sayacı) | `belly` + `tag` | 137×105, etiket 33×47 | ✓ |
| baş | `head` | 120×90 | ✓ |
| iki kulak | `earL`, `earR` | 39×81 | ✓ |
| gözler + göz bebekleri | göz beyazı başın içinde (boş), `pupilL/R` 25×28, kapak `lidL/R` 42×27 | ✓ |
| vizör | `visor` | 104×54 | ✓ |
| kanatlar | `wingL`, `wingR` | 161×108, 156×109 | ✓ |
| iki kanat-el | `handL`, `handR` | 41×35 | ✓ |
| ayaklar | `footL`, `footR` | 42×38 | ✓ |
| pipet (uzayabilir) | `straw` 101×10 + `strawBend` 23×45 | ✓ |
| ek | `tongue` 24×34 (dudak yalama) | ✓ |
Birleşik kutu (kök = gövde merkezi): x −192…190, y −75…170 (pipet dahil). Yatay taslakta yarasa y 6–~156 (pipet hariç) = %22 Y.
Tam boy bakış (kontrol sayfası alt satır, 2× doku): yüz açık (vizör alnın üstünde, göz bebekleri göz beyazında, pipet ağız köşesinden aşağı),
kulaklar başın arkasında, kanatlar gövdenin arkasında, eller göbeğin iki yanında başlığı kavrıyor, ayaklar yukarıda; kopuk ya da yüzü örten
parça görülmedi. Hareket hâlinde (klip) kontrol edilmedi.

## 5. Harcama (görsel)
| çağrı | $ |
|---|---:|
| s1_semboller (3:2, ref) | 0,178968 |
| s2_maskot (3:2, ref) | 0,175400 |
| s3_arkaplan (16:9) | 0,132464 |
| s3b_arkaplan_dikey (9:16) | 0,132480 |
| s4_esyalar | 0,133744 |
| s5_cerceve | 0,133248 |
| s6_logo | 0,131752 |
| s7_bonus | 0,132936 |
| s8_magaza (ref) | 0,135216 |
| **bu iş** | **1,286208** (tavan 1,50) |
| K2 dahil oyun toplamı | 1,428552 (oyun tavanı 2,30) |
Yeniden üretim yapılmadı: dokuz sayfanın dokuzu ilk denemede kullanılabilir çıktı (logo yazımı doğru, BONUS doğru).
