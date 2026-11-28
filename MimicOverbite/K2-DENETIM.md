# AW21 Mimic Overbite — K2 denetimi (`gorsel-kurallar.md` §6, sayıyla)

Seçilen kare: `K2-stil-karesi.jpg` (= `art/gen/raw/k2_v3.png`, 1536×864 → 1280×720). Kıyas tahtası: `K2-kiyas.jpg`
(üstte kare, altta Uppercut King Coin ve Demon Blade). Kopyalar: `orkestra/kanit27/AW21-K2.jpg`, `AW21-K2-kiyas.jpg`.

Ölçüm: `python orkestra/referans/bizim-fark-olcum.py qa/k2/k2_v3_1280.jpg 313 7 967 653 380 140 907 587 7 6`
(dış çerçeve = sandık gövdesi, kapak tepesinden alt dudak altına; iç = 7×6 sembol alanı; kutular kareden elle okundu, ±10 px).
Referans değerleri `orkestra/referans/bizim-fark-kanit/olcum.json` (King Coin, Vampire 1000, Phoenix 2000, Deal with the Devil).

## Sekiz madde
| # | Madde | Ölçü / gözlem (v3) | Hedef | Sonuç |
|---|---|---|---|---|
| 1 | Tek cümlelik fikir kareden okunuyor; maskot tahtaya değiyor, iş yapıyor | Tahta = sandığın ağzı; 7 azı dişi her sütunun tam üstünde, ikisi altın taç "x2" "x5"; altındaki iki sütunda parlayan 5'li kadeh kümesi; kapakta iki sarı göz tahtaya bakıyor, dil alt dudaktan sarkıyor. Isırık (iş) durağan karede yalnızca "altın dişin altındaki küme" olarak okunuyor; hareket K3'te | okunur | **geçti** |
| 2 | Tahta + çerçeve (+ maskot) yüksekliği ≥ %80 Y; siyah/boş şerit %0 | yükseklik **%89,7** (üst %1,0, alt %90,7; dil dahil %97,2); genişlik %51,1 (3★ %40–58), merkez %50,0; tahta dışı boş siyah **%0,0**, alt %16'da boş siyah %0,0 | ≥ %80 (oyunda ≥ %74); %0 | **geçti** |
| 3 | Sembol doluluğu ≥ %84, tek nesne, ayrı renk ve siluet, 60 px'te okunur | sembol uzun kenarı / hücre medyanı **%87**; hücre 75×74 px (kare); kaplama %52 (3★ 38–52); kütle kalınlığı %27; 42 hücrenin 0'ı %25 altı. 4 yüksek: kırmızı yakut kadeh, yeşil iksir, mavi safir, mor kristal kafatası; harfler 10 mavi, J yeşil, Q pembe, K turuncu-kırmızı, A sarı; WILD altın takma diş, BONUS asma kilit. 42 hücre istemle birebir | ≥ %84 | **geçti** (not: J yeşili iksirle, 10 mavisi safirle aynı aile; siluet ve malzeme ayırıyor, üretimde ton kaydırılacak) |
| 4 | Koyu ≤ %15, canlı ≥ %12, tek ton ≤ %40 | koyu (V<10) **%10,0**; canlı **%34,4**; tek sıcak ton (`sicak_10_50_pay`, gorsel-kurallar §2 tablosundaki ölçü) **%19** | ≤15 / ≥12 / ≤40 | **geçti** — uyarı: canlı piksellerde en büyük ton kutusu (`en_buyuk_ton_pay`) **%67** (camgöbeği arka plan; 3★ referanslar %36–48), arka plan doygunluğu %75,7. Üretimde arka plan katmanı soldurulacak (3★: arka plan doygunluğu tahtanın ~%80'i) |
| 5 | Arka plan tahtadan parlak, daha az ayrıntılı | arka plan V **52,1** / tahta V **36,7** (oran 1,42); ayrıntı oranı **0,39** (3★ ~0,53, Phoenix 0,36, Vampire 0,42) | parlak, < 1 | **geçti** |
| 6 | Karikatür stilizasyon; fotoğraf gerçekçiliği, gerçek insan, AI kusuru yok | dolgun hacimli stilize boyama, ince koyu kontur; insan yok. Tam boy kırpmada (`qa/k2/k2_v3_detay.jpg`) yazılar doğru (MIMIC OVERBITE, WILD, BONUS, x2, x5, 10 J Q K A), 7 diş, 2 göz, dil tek parça; anlamsız yazı izi yok | yok | **geçti** |
| 7 | Hiçbir oyunumuza ve aynı dalgadaki oyunlara benzemiyor | Bonelegs ile yapı ilkesi ortak (tahta = yaratık/nesne, ortada, logo sol üst) ama tema, palet (mor-camgöbeği zindan / yeşil orman), çerçeve (diş + dil / çatı + bacak) ayrı. BG22 Vampire Teller: açık renk karo oda, çelik kasa çerçeve, sarkan yarasa: ayrı; ikisinde de soğuk camgöbeği var (BG22 açık, bizimki koyu zindan) | benzemiyor | **geçti** (not: dalgada iki soğuk camgöbeği oyun; üretimde arka planı ay ışığı mavi-mora kaydırmak ayrıştırır) |
| 8 | Model yerleşimi tutmaz; oyunda tahta, semboller, maskot, arka plan ayrı sayfalardan kodla dizilir | v1 ve v2'de tahta %74 / %66 G genişlikte ve hücreler yatık (109×75, 101×78) çıktı; v3'te (v2 referanslı düzeltme) 75×74 kare hücre ve %51 G tuttu. Oyunda ızgara kodla kurulur, doluluk orada yeniden ölçülür | bilgi | **not edildi** |

**Özet: 8/8 madde geçti** (4. ve 7. maddede üretime taşınan iki not: arka plan doygunluğu/ton baskınlığı ve dalgadaki camgöbeği).

## Denemeler (aynı ölçüm betiği)
| Deneme | Tahta Y / G | Hücre px | Koyu | Canlı | Sıcak ton | En büyük ton | Arka plan V / tahta V | Ayrıntı oranı | Sembol uzun kenar | Karar |
|---|---|---|---|---|---|---|---|---|---|---|
| k2_v1 | 92,6 / 73,8 | 109×75 | 9,2 | 21,8 | **44** ✗ | 40 | 44,0 / 37,9 | **0,93** ✗ | 89 | atıldı (arka plan altın yığınlarıyla kalabalık, ikinci sandık + taç arka planda, tahta çok geniş) |
| k2_v2 | 92,6 / 65,6 | 101×78 | 13,1 | 28,1 | 27 | 49 | 48,6 / 38,0 | 0,50 | 84 | yedek (arka plan düzeldi; tahta hâlâ geniş, hücre yatık) |
| **k2_v3** | **89,7 / 51,1** | **75×74** | **10,0** | **34,4** | **19** | 67 | **52,1 / 36,7** | **0,39** | **87** | **seçildi** |
