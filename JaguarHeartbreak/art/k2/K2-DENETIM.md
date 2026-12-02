# AW29 Jaguar Heartbreak — K2 denetimi (2 Aralık 2026)

Ölçülen kare: `k2-dizilim.png` (1280×720, `tools/k2_dizilim.py 74`). Betik:
`python orkestra/referans/bizim-fark-olcum.py art/k2/k2-dizilim.png 182 0 1097 633 417 97 861 615 6 7` → `olcum-dizilim.json`.
Dış kutu = piramit + disk (x 182–1097, y 0–633); iç kutu = basamaklı makara alanının çevreleyen dikdörtgeni (x 417–861, y 97–615);
merdivenin iki üst köşesindeki 6 hücrelik alan taştır, betiğin "tahta" ve "kaplama" değerleri bu yüzden düşük/karışık çıkar.
`k2-kare.png` modelin kendi karesidir (stil hedefi): hücreler yatık (~99×69 px), tahta ~%68 Y; ölçüm onda yapılmadı (gorsel-kurallar §6.8).
Kontrol sayfası: `orkestra/kanit02/AW29-k2.jpg` (üst: dizilim, model karesi, kıyas; alt: tahtada semboller + 60 px şerit, maskot, kapak).

## (a) HEDEF-TARZ §3 eski tarz belirtileri
| Belirti | Durum |
|---|---|
| Maskot tahtanın yanında durur, dokunmaz, iş yapmaz | **yok**: sol pençe 6. makaranın kenar taşını kavrıyor, ayağı yamaç basamağında, kalbi diske kaldırıyor |
| Yarı gerçekçi / yağlı boya / gerçekçi insan (oyun ekranı) | **yok**: dolgun hacimli karikatür boyama, jaguar yaratık-insan (kapak muaf, orada yarı gerçekçi) |
| Altın-kahve tek ton, koyu ciddi hava, her hücre süslü çerçevede | **yok**: sıcak tek ton %40 (sınırda, aşağıda), hücre çerçevesi yok, koyu düz zemin + ince oluk |
| İnce serifli, hepsi aynı altın harfler | **yok**: tombul taş harfler, beş ayrı renk |
| "Logo sol üst + orta tahta + sağda yarım boy maskot" kalıbı **tek başına** | **tek başına değil**: yerleşim bu üçlüyü içeriyor ama tahta nesnenin kendisi (piramit, makaralar basamak), maskot tam boy ve tahtaya tutunuyor. Risk olarak şef notunda |
| Süs çerçeve, iş görmüyor | **yok**: basamaklar makara, disk çarpan sayacı |
Kıyas (`kiyas-eski-yeni.jpg` yanında): alt iki sıraya (Bonelegs/Underdog ailesi) ait görünüyor; üst sıradaki koyu altın-kahve tablolara benzemiyor.

## (b) gorsel-kurallar §6, sayıyla
| # | Madde | Ölçü | Sonuç |
|---|---|---|---|
| 1 | Fikir okunuyor, maskot tahtaya değer ve iş yapar | piramit = tahta, basamak = makara (5-6-7-7-6-5), disk = çarpan, jaguar tutunup kalbi diske kaldırıyor | geçti |
| 2 | Tahta + çerçeve (+ maskot) ≥ %80 Y; siyah/boş şerit %0 | piramit+disk **%87,9 Y** (y 0–633); disk olmadan tepe başlığından tabana %74; makara alanı **%71,9 Y** (3★ %68–72); tahta dışı boş siyah **%0,1**, alt %16 boş siyah **%0** | geçti |
| 3 | Sembol doluluğu ≥ %84, tek nesne, ayrı renk/siluet, 60 px'te okunur | hücre **74×74 px**; uzun kenar **%88** (betik medyanı 88); sembol başına alan kaplaması %42 (J) – %65 (BONUS); betik kaplaması %57 (köşe taşları dahil); 42 hücrenin 0'ı %25 altı; 12 sembolün 12'si ayrı ana renk; 60 px şeridinde hepsi tanınıyor, WILD/BONUS kurdele yazısı küçük | geçti (yazı riski not edildi) |
| 4 | Koyu ≤ %15, canlı ≥ %12, tek ton ≤ %40 | koyu (V<10) **%11,0**; canlı **%29,5**; sıcak 10–50° payı **%40** (kum taşıyla %49'du; taş yeşim-griye çevrildi); en büyük ton kutusu %34 | geçti, tek ton **sınırda** |
| 5 | Arka plan tahtadan parlak, daha az ayrıntılı | arka plan V %64,5 / iç kutu V %45,1 (köşe taşları ve semboller dahil; düz zemin #0f1612 ≈ V %9); ayrıntı oranı **0,57** (arka plan kenarı tahtanın ~yarısı) | geçti |
| 6 | Karikatür, gerçek insan yok, AI kusuru yok | maskot tam boy bakıldı: 4 tırnaklı pençeler, bağlı uzuvlar, yüz açık; kapak pençesi ve kalp temiz; logo "JAGUAR HEARTBREAK" doğru yazılmış (iki karede de); semboller arasında anlamsız yazı yok | geçti |
| 7 | OYUNLAR.md ve bu dalgadan farklı | (c) | geçti |
| 8 | Model yerleşimi tutmadıysa ayrı sayfalardan kodla dizilim | yapıldı: arka plan + şeffaf piramit (tepe altı dikeyde ×1,288) + sembol sayfası + maskot | geçti |
Ek: bar bölgesi (alt %12) koyu sakin taş plaza, ortalama V **%27,5**; piramidin tabanı y 633'te biter, maskotun ayağı barın sağında (x > 1090).
Bilinen ödün: disk ekranın üstünden 84 px taşar (ışınlar ve dış üç halkanın tepesi dışarıda; halkalar yanlarda ve tepe üstünde kemer olarak okunur).

## (c) Fark
Bu dalgada: AW27 kurt adam/meşe han kapısı (gece mavisi-gümüş, Hat), AW31 Medusa/tunç (tunç-mermer-mor, Özel), Buns'ın üç oyunu
cel çizimli; Jaguar tek **gündüz-cangıl, obsidyen-yeşim-yakut** paletli, **piramit biçimli Yol** tahtalı, **yaratık-insan savaşçı** maskotlu
oyun. OYUNLAR.md'de Mezoamerika ya da piramit tahta yok; en yakın Ishtar's Gate (antik, Buns, 5×5 yol): burada tahta basamaklı, maskot tahtada iş yapıyor.

## (d) Harcama
`art/gen/spend.jsonl`: k2_v1 0,036 · semboller_v1 0,052 · maskot_v1 0,044 · kapak_v1 0,051 · arkaplan_v1 0,030 · piramit_v1 0,044
= **0,257 $** (OpenAI doğrudan, gpt-image-2.6-sunburst, jetondan tahmin). K2 tavanı 0,45 $. Atılan üretim yok.
