# AW31 Medusa Statuary — K2 denetimi (2 Aralık 2026)

Kontrol sayfası: `<kök>/orkestra/kanit02/AW31-k2.jpg` (k2-kare · k2-dizilim · semboller-tahta · maskot-tam · kapak-taslak · kiyas-eski-yeni).
Ölçüm: `python <kök>/orkestra/referans/bizim-fark-olcum.py <kare> <dış kutu> <iç kutu> 6 5` (1280×720) ve `art/gen/k2_dizilim.py` → `olcum.json`.
Kutular — k2-kare: dış 282,46–1008,618 · iç 322,126–962,556 (gözle + koyu piksel profiliyle); k2-dizilim: dış 319,20–960,633 · iç 381,97–909,537 (kodla, kesin).

## (a) HEDEF-TARZ §3 eski tarz belirtileri
| Belirti | Durum |
|---|---|
| Maskot tahtanın yanında durur, dokunmaz, iş yapmaz | **yok**: Medusa kaidenin sağ üst köşesinin arkasından uzanır, kolu üst pervazda, tırnağı taş heykele dokunur; kuyruğu tahtanın sol kenarını ve tabanını sarar; k2-kare'de üç saç yılanı ilk satıra sarkar |
| Yarı gerçekçi / yağlı boya / gerçekçi insan (oyun ekranı) | **yok**: dolgun hacimli stilize karikatür (büyük göz, tombul biçim, ince koyu kontur). Kapak yarı gerçekçi (kapak-tiklanma §4 muafiyeti) |
| Altın-kahve tek ton, koyu ciddi hava, her hücre ayrı süslü çerçeve | **yok**: en büyük ton payı %35 / %26, sıcak (10–50°) pay %33 / %49; gündüz, parlak; hücre kutusu yok |
| İnce serifli, işlemeli, hepsi aynı altın harfler | **yok**: tombul 10 J Q K A, beş ayrı doygun renk |
| "Logo sol üst + ortada tahta + sağda yarım boy maskot" kalıbı tek başına | **yok**: maskot tahtanın arkasından geçen yılan gövdesiyle tahtaya bağlı, tahtayı sarar ve tahtada iş yapar (heykele dokunur) |
| Tahta süslü çerçeve ama iş görmüyor | **yok**: tahta = heykel kaidesi; taşlaşan semboller kaidenin minyatürü küçük kaidelerde çarpanı taşır (fikir tahtada) |

Kıyas (`kiyas-eski-yeni.jpg` yanında): alt iki sıraya (Underdog / Bonelegs / Mimic) ait görünüyor: büyük koyu tahta, tombul renkli semboller,
tahtaya bağlı karikatür maskot, parlak sakin arka plan.

## (b) gorsel-kurallar §6 sekiz madde
| # | Madde | k2-kare (model) | k2-dizilim (kodla) |
|---|---|---|---|
| 1 | Fikir kareden okunuyor; maskot değiyor ve iş yapıyor | evet (taş heykeller x5/x2 kaidede, Medusa tırnağıyla dokunuyor) | evet (aynı; saç yılanları pervaza sarkmıyor, oyunda eklenecek) |
| 2 | Tahta+çerçeve(+maskot) ≥ %80 Y; siyah şerit %0 | çerçeve+kuyruk %79,4 (y %6,4–85,8); Medusa dahil %85,8 (y 0–85,8) · siyah %0 | **%85,1** (y %2,8–87,9) · siyah %0; tahta tabanı y 633, bar bölgesi 634'ten başlar |
| 3 | Sembol doluluğu ≥ %84, tek nesne, ayrı renk/siluet, 60 px okunur | uzun kenar %89, kaplama %53 — ama hücre **107×86 (kare değil)** | uzun kenar **%86**, kaplama %46, hücre **88×88**; `semboller-tahta.png` 100 px hücrede %86 / %47,4; 60 px şeridinde 12 sembolün hepsi seçiliyor (gözle) |
| 4 | Koyu ≤ %15, canlı ≥ %12, tek ton ≤ %40 | koyu %3,6 · canlı %19,3 · en büyük ton %35 · ton kutusu 7 | koyu %1,3 · canlı %20,2 · en büyük ton %26 · ton kutusu 6 (sıcak pay %49, BIZIM-FARK sınırı ≤ %50) |
| 5 | Arka plan tahtadan parlak, az ayrıntılı | zemin V 78 / tahta V 48,6 = 1,6× · ayrıntı oranı 0,60 | 70,7 / 42,6 = 1,66× · ayrıntı 0,44 |
| 6 | Karikatür; gerçek insan yok; AI kusuru yok | evet; eller beşer parmak (büyüterek bakıldı); yazılar doğru ("MEDUSA STATUARY", WILD, BONUS, x5, x2) | evet; logo dizilimde yok (yalnız k2-kare'de) |
| 7 | OYUNLAR.md ve dalgadaki oyunlara benzemiyor | aşağıda (c) | — |
| 8 | Model yerleşimi tutmazsa ayrı parçalardan kodla dizilim | model hücreleri yatık çizdi (107×86) → dizilim yapıldı | tahta (`cerceve.png` 9 dilim), semboller (`semboller.png`), maskot (`maskot2.png`), arka plan (`arkaplan.png`) ayrı; ölçüm bunda |

## (c) Fark (tek satır)
Dalgada tek gündüz/parlak Ege paleti ve tek beyaz mermer + pas-yeşili tahta (AW27 gece mavisi kapı, AW29 obsidyen piramit, BG28 turkuaz-macenta
lamba, BG30 bordo masa, BG32 sodyum sarısı ızgara); tek gorgon/insansı-yılan maskot; `OYUNLAR.md`'de Yunan, yılan, heykel teması 0 satır
(`grep -i "yunan|greek|snake|medusa|statu"` boş). En yakın kendi oyunumuz Mimic Overbite (mor-çerçeveli tahta + üstte gözler): biz beyaz mermer,
koyu yeşil zemin, maskot sağ üstten uzanan karakter.

## (d) Harcama (`art/gen/spend.jsonl`, OpenAI doğrudan, `gpt-image-2.6-sunburst`, ücret jetondan tahmini)
| Çağrı | Kalite | $ |
|---|---|---:|
| k2_v1 (16:9) | medium | 0,0356 |
| k2_v2 (16:9, v1 referanslı düzeltme) | high | 0,0479 |
| semboller (3:2, şeffaf) | high | 0,0445 |
| maskot (3:2, şeffaf; ikinci poz olarak kaldı) | high | 0,0434 |
| kapak (3:4) | high | 0,0513 |
| arkaplan (16:9, oyunda kullanılabilir) | medium | 0,0291 |
| cerceve (1:1, şeffaf; oyunda kullanılabilir) | medium | 0,0451 |
| maskot2 (3:2, şeffaf; oyun pozu) | high | 0,0435 |
| **Toplam** | 8 çağrı | **0,340** (tavan 0,45) |

## Açık riskler
- k2-kare'nin hücreleri kare değil; oyun düzeni dizilimdeki gibi 88 px kare hücre olmalı.
- Dizilimde Medusa'nın saç tepesi ekranın üstünden taşıyor (yüz görünür); arka plan sayfasındaki iki heykel k2-kare'dekinden büyük ve keskin.
- Kapakta Medusa'nın eli yüzünden daha bej (yeşil ten tutarsızlığı); `fg-3x4.png` / `fg-16x9.png` katmanları henüz yok (K2 kapsamı değil).
- Uppercut "Gaze of Medusa"nın ekranına bakılmadı (yalnız ad kontrolü); kompozisyon benzerliği gözle teyit edilmedi.
