# AW21 Mimic Overbite — sanat ölçümleri (27 Kasım 2026, sanat ajanı)

Kaynaklar: `out/proof/olcum.json` (`tools/compose.py`), düzen ölçümü
`python orkestra/referans/bizim-fark-olcum.py asteraworks/MimicOverbite/art/out/proof/layout_land_nobar.png 321 2 959 663 395 182 885 602 7 6`
(dış kutu = kapak tepesi → taban altı, iç kutu = 7×6 ızgara; kutular `layout.json`'dan, elle okunmadı). Düzen kodla dizildi:
arka plan + zincir + altın yığını + sandık + 42 sembol + logo; bar yok (barlı kopya `layout_land.png`, bar = yer tutucu kutu).
Kontrol sayfası `orkestra/kanit27/AW21-sanat.jpg`.

## 1. Semboller (256 tuval = 1 hücre; uzun kenar / hücre, hedef %84–90)
| Sembol | Uzun kenar | Kaplama (alfa) | Ana ton (doygun piksellerin tepe tonu) | Not |
|---|---:|---:|---|---|
| 10 | %86,7 | %54,9 | 175° turkuaz | maviden kaydırıldı (safir 225°) |
| J | %86,3 | %46,3 | 75° sarı-yeşil | zeytinden kaydırıldı (iksir 115°) |
| Q | %86,7 | %60,0 | 335° macenta | |
| K | %86,3 | %67,2 | 15° turuncu-kırmızı | |
| A | %86,7 | %50,7 | 35° güneş sarısı | |
| goblet | %87,1 | %49,5 | kırmızı %44 / altın %47 | kase yakut kırmızı, ayak ve ağız altın (aşağıda risk) |
| potion | %86,3 | %45,3 | 115° zümrüt | |
| gem | %86,3 | %56,8 | 225° safir | |
| skull | %86,3 | %49,6 | fildişi (doygun piksel %29) | **mor değil** (SEF §6) |
| pouch (yedek) | %86,3 | %54,5 | 25° deri | |
| wild | %87,1 | %52,1 | altın | WILD yazısı doğru |
| bonus | %87,1 | %43,2 | demir + turkuaz anahtar deliği | BONUS yazısı doğru |
Oyun düzeninde (70 px kare hücre) ölçüm betiği: sembol uzun kenarı medyanı **%84**, hücre kaplaması %39, 42 hücrenin 1'i %25 altı
(zemin tonuna yakın koyu kısımlar alfa sayılmıyor; betik zeminden ayrışan pikselleri sayar). 60 px'te okunurluk: kontrol sayfasının alt
şeridinde 12 sembol 60 px ve 95 px'te, tahta zemini renginde (göz kontrolü: hepsi ayrı siluet ve renk).

## 2. Ekran düzeni (1280×720)
| Ölçü | Değer | Hedef |
|---|---:|---|
| Tahta + çerçeve yüksekliği | **%91,8 Y** (y 2–663) | ≥ %74 (ORTAK ders 4, SEF §2) |
| Tahta + çerçeve genişliği | %49,8 G, merkez %50,0 | %40–58 |
| Hücre | 70 × 70 (kare) | kare |
| Logo | sol üst, %20 G | ~%20 G |
| Tahta dışı boş siyah | %0,1; alt %16'da %0,0 | %0 |
| Koyu (V<10) | %8,1 | ≤ %15 |
| Canlı (S>0,5, V>0,5) | %15,0 | ≥ %12 |
| Tek sıcak ton payı | %20 | ≤ %40 |
| **Canlı piksellerde en büyük ton kutusu** | **%34** (K2: %67) | ≤ %48 (SEF §3) |
| Arka plan V / tahta V | 62,0 / 34,6 (oran 1,79) | arka plan parlak |
| Arka plan ayrıntı oranı | 0,29 | ≲ 0,53 |
| Tahta zemini parlaklığı (`chest/floor`) | V ort. 24/100 (~61/255) | koyu, düz |
| **Bar levhası bölgesinde dil + altın pikseli** (x 232–1048, y ≥ 620) | **0** (yatay), **0** (dikey, y ≥ 1032) | 0 (SEF §1) |
Yalnız arka plan levhası (`bg/plate_land`): canlı piksel %3,6 (ham sayfa %10,4, K2 %35,2), ortalama doygunluk %33,6, V %65,9;
canlı piksellerin hepsi tek mavi kutuda (tek renkli soluk oda; çerçevenin tamamında tona katkısı küçük).
Dikey (720×1280): hücre 78, çerçeve y 150–886 (%57,5 Y; altında bar için 394 px), genişlik %98,8.

## 3. Sandık birleştirme (göz kontrolü, tam boy)
`compose.py` parçaları `layout.json`'la birleştirir; tam boy kırpım kontrol sayfasında (kapak kapalı ve 0,75 hücre açık).
Görülen: 7 diş her sütunun tam üstünde, alt kenarlar ızgaranın 2 px üstünde; gözler kapak deliklerinde, bebek aşağı-ortaya bakıyor;
kopuk ya da yüzer parça yok; kapak kalkınca arkada boyalı ağız içi (zemin) ve gövdenin üst kirişi görünüyor, boşluk yok; dil kökü
kapağın ve menteşenin altında saklı. Sembol parçaları (mantar fırlamış, çene 14° açık, üst damak 16 px kalkmış, kilit kancası 22 px
kalkmış) ayrı bir kontrol karesinde denendi: arkada delik kalmıyor (iksir boynu koyu cam, kafatası ve takma dişte koyu ağız içi).

## 4. Riskler / doğrulanmadı
- Kadeh (goblet) doygun piksellerinin %47'si altın (ayak + ağız): kırmızı kase baskın görünüyor ama A (sarı) ile ton ailesi paylaşıyor.
- Diş rakamları kontrol sayfasında düz yazıyla gösterildi (yer tutucu); oyunda kitin boyalı rakam atlası kullanılacak.
- Bar kit barı değil, yer tutucu kutu (232–1048 × 628–708, spin sağda Ø112); gerçek kit barıyla oran birleştirmede ölçülmeli.
- Hareket (ısırık, dil zinciri, göz kırpma) yalnızca durağan pozlarla denendi; klip yazılmadı (birleştirme/sahne işi).
- Dikey düzende dil ve sol menteşe ekran kenarına çok yakın (yukarıda).
