# BG43 Peacock Limelight — K2 öz puanı (gorsel-kurallar.md §6)

Şefin bakacağı tek dosya `art/k2/tabaka.jpg` (1550×790). Sıra: üst satır stil karesi, koyu zeminde sembol sayfası, kapak; alt satır
Fan Spread anı, bonus girişi (FAN DANCE); en altta 60 px şeridi.
Ham çıktılar `art/gen/raw/`, istemler `art/gen/istem/*.txt` (her resmin kendi istemi; ortak şablon yok).

Ölçüm: `python orkestra/referans/bizim-fark-olcum.py art/k2/k2-kare.png 276 78 964 644 300 168 945 622 6 5`
(dış kutu altın sahne çerçevesi, iç kutu 6×5 siyah hücre alanı; 1280 ölçeğinde).

**Sonuç: 6/8** (madde 0 temiz; ✘ madde 4 ve 5).

| # | Madde | Ölçüm / gözlem | Puan |
|---|---|---|---|
| 0 | HEDEF-TARZ §3 eski tarz belirtileri | Maskot yanda durmuyor: tavus kuşu şov kızı tahtanın sağ üst köşesine asılı altın hilal salıncakta oturuyor, eldivenli eli 5. sütun 2. satıra bir tüy bırakıyor (o hücre parlayan WILD tüy). Kuyruk tüyleri tahtanın arkasında iki yana yelpaze açıyor. Karikatür boya, mor perde + tavus mavi-yeşili + altın, hücreler tek tek kutulanmamış. | temiz |
| 1 | Fikir okunuyor; maskot tahtaya değiyor ve iş yapıyor | "1920'ler kabare sahnesinde tavus kuşu şov kızı, kuyruğunu açıp tüylerini tahtaya WILD olarak atıyor." Salıncak çerçeveye bağlı, el tahtanın içinde, tüy hücrede. | ✔ |
| 2 | Tahta + çerçeve (+ maskot) ≥ %80 Y; boş şerit %0 | Yalnız çerçeve %78,6 Y. Çerçeveye yapışık kuyruk ve salıncaklı maskotla yaklaşık %89. Boş siyah %0,2, alt %16'da %1,6 (sahne zemini). **Oyun düzeni Aşama B'de kodla:** hücre 100 px, iç alan 600×500, çerçeve ≈ 660×580 (y 10 → 590 = %82 Y), bar bölgesi 600–720. | ✔ (koşullu) |
| 3 | Sembol doluluğu ≥ %84; tek nesne, ayrı renk/siluet; 60 px'te okunur | Stil karesinde sembol uzun kenarı hücrenin %86'sı. Sembol sayfasında 384 px hücrede %88–97 (WILD, BONUS ve x2 tüy kenara değiyor; kesimde %86'ya küçültülecek). 12 sembolün hepsi 60 px'te okunuyor (`semboller-60px.png`). Renkler: 10 mavi, J limon yeşili, Q mor, K mandalina, A sarı (ampullü sahne harfleri); pembe şampanya kadehi, kırmızı opera eldiveni, buz mavisi taşlı gerdanlık, altın mikrofon; WILD tavus tüyü gözü, BONUS altın takip spotu, x2 tüy etiketi. | ✔ |
| 4 | Koyu ≤ %15, canlı ≥ %12, tek ton ≤ %40 | koyu %13,8 ✔ · canlı %39,7 ✔ · **en büyük ton %43** ✘ (tavus mavi-yeşili kuyruk + krem zemin aynı ton kovasında) | ✘ |
| 5 | Arka plan tahtadan parlak, daha az ayrıntılı | zemin_V 63,3 > tahta_V 42,9 ✔ ama **ayrıntı oranı 1,04** ✘: kuyruk gözleri ve güneş ışınları tahta kadar ayrıntılı. | ✘ |
| 6 | Karikatür; AI kusuru yok (oyun ekranı) | Karikatür, gerçek insan yok, ekstra uzuv yok. Küçük kusurlar aşağıda. | ✔ |
| 7 | OYUNLAR.md'ye ve dalgaya benzemiyor | Tavus kuşu, kabare sahnesi, salıncak ve mavi-yeşil + krem + altın paleti OYUNLAR.md'de yok. Dalgadaki sahne temalı tek komşu AW44 Tarantula Overture (opera, bordo + siyah, ağ tahta): palet, maskot türü ve kompozisyon farklı. | ✔ |
| 8 | Yerleşim kodla kurulacak | Kabul. Tahta, semboller, maskot, kuyruk ve arka plan ayrı sayfalardan dizilecek; doluluk oyunda ölçülecek. | ✔ |

## Kusurlar ve Aşama B'ye düzeltme
- **Madde 4–5 (karar: ajan, yeniden üretmedim; tavan payı Aşama B'ye kalsın):** oyunda arka plan ayrı katman olacak. Krem zemini
  daha sade (güneş ışınsız, düz spot ışığı) ve kuyruğu ayrı, hareketli katman yap. Kuyruk tahtanın arkasında kalırsa ton payı
  %40 altına iner, ayrıntı oranı düşer. Bunu Aşama B oyun ekranında yeniden ölçsün.
- **Maskot tasarımı v2 geçerlidir:** `k2-kare.png` (= raw/k2_v2) — kuş gövdesi, boğazlı pullu korse, krem eldiven, altın kuş
  bacakları, mavi-yeşil jartiyer. `fan-spread-ani.png` ve `bonus-giris-taslak.png` v1 tasarımını taşıyor (çıplak insan bacağı,
  dekolte): yalnız **kompozisyon** örneğidir, maskot olarak kullanılmaz. v1 stil karesi `k2-kare-v1.png` aynı sebeple atıldı.
- Salıncak ipleri karenin üstünde kesik; logo sol üstte kuyruğun üstüne biniyor. Oyunda logo kuyruğun dışına alınacak.
- **Eklem riski (brif):** kaldırılmış kol mor tüy boanın altından, eldivenli kol krem eldiven manşetinden çıkıyor. Kesimde omuz ve
  dirsek eklemleri boanın / eldiven manşetinin altına konacak; kuş bacakları jartiyerin altından (TASARIM.md §Maskot).
- **Kapak:** `kapak-taslak.png` 1224×1632 (raw/kapak_v2). Yarı gerçekçi tavus kuşu şov kızı, tek göz kırpıyor, gagasında "şşş"
  parmağı, elinde tüy yelpaze; boğazlı pullu korse, tamamen kapalı (v1'de dekolte vardı, atıldı). Yazı yok. `kapak-izgara.jpg`
  üretildi. Not: anahtar dosyası iş sırasında bir kez yanlışlıkla ekrana basıldı; kapakla kıyas yapmadım, kör kıyas şefte.

## Harcama (art/gen/spend.jsonl, tahmini)
| Resim | Kalite | $ |
|---|---|---|
| k2_v1 (16:9) | high | 0,0413 |
| semboller_v1 (1536×1152, saydam) | high | 0,0524 |
| kapak_v1 (3:4) | high | 0,0515 |
| bonus_giris_v1 (16:9) | medium | 0,0300 |
| fanspread_v1 (16:9) | high | 0,0361 |
| kapak_v2 (3:4) | high | 0,0518 |
| k2_v2 (16:9; ilk deneme HTTP 500, ücretsiz) | high | 0,0420 |
| **Toplam** | | **0,3052** (Aşama A tavanı 0,55; oyun tavanı 1,85, kalan 1,545) |
