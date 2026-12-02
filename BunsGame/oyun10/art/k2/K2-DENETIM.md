# BG30 Octopus Underhand — K2 denetimi (2 Aralık 2026, K2 ajanı)

Kontrol sayfası: `orkestra/kanit02/BG30-k2.jpg` (k2-kare, k2-dizilim, semboller-tahta, maskot-tam, kapak-taslak, kiyas-eski-yeni).
Ölçüm betiği `orkestra/referans/bizim-fark-olcum.py`; çıktılar `olcum-dizilim.json`, `olcum-kare.json`; yerleşim `dizilim.json`.
Kutular (1280×720): dizilim dış çerçeve 250,18–1030,600 (önlük 600–628 hariç), iç alan 290,64–990,564; kare dış 236,108–1124,652, iç 282,150–1088,616 (gözle).

## (a) HEDEF-TARZ §3 eski tarz belirtileri
| Belirti | Durum |
|---|---|
| Maskot tahtanın yanında durur, dokunmaz, iş yapmaz | **yok** (k2-kare: kollar rayın üstünde, bir kol 2. satır boyunca uzanıp yeninden WILD as bırakıyor). Dizilimde maskot köşeye tutunuyor, kolları sağ rayın üstünde; hat kolu dizilimde yok (kodla yapılacak) → bkz. risk |
| Yarı gerçekçi / yağlı boya / gerçekçi insan (oyun ekranı) | **yok** (kalın konturlu cel; kapak muaf ve yarı gerçekçi) |
| Altın-kahve tek ton, koyu ciddi hava; her hücre süslü çerçevede | **yok** (en büyük ton payı %29; hücre kutusu yok) |
| İnce serifli, hepsi aynı altın harf | **yok** (tombul lake harfler, 5 ayrı renk) |
| "Logo sol üst + ortada tahta + sağda yarım boy maskot" tek başına | **yok sayılır**: maskot sağ üstte ama tahtanın köşesine tutunuyor ve mekanik onun kolu (hat = kol). Kalıba en yakın madde bu; şefin gözü |
| Tahta süs çerçevesi, iş görmüyor | **yok**: tahta kumar masasının kendisi (deri ray + çuha), as kartları masaya kayıyor |

## (b) gorsel-kurallar §6
| # | Madde | k2-dizilim (ölçüm) | k2-kare (model) |
|---|---|---|---|
| 0 | Kıyas sayfasında hangi sıra | alt iki sıra (Buns hedef) | alt iki sıra |
| 1 | Tek cümlelik fikir okunuyor; maskot değiyor, iş yapıyor | köşeye tutunuyor, kollar rayda (iş kodla) | evet: kol hat boyunca, yenden WILD as |
| 2 | Tahta + çerçeve ≥ %80 Y; siyah şerit %0 | **%80,8** Y (önlükle %84,7; maskotla %87), G %60,9, merkez %50,0; siyah şerit %0, alt %16 siyah %0 | çerçeve %75,6 Y (maskot dahil %90,6), merkez %53,1, hafif perspektif |
| 3 | Sembol doluluğu ≥ %84; tek nesne, ayrı renk/siluet; 60 px okunur | uzun kenar **%85**, hücre 100×100, 2/35 hücre %25 altı kaplama (ince kart/zar); 60 px şeridi `semboller-tahta.png` altında: 11 sembol ayrı okunuyor (gözle) | uzun kenar %86, hücre 115×93 (kare değil) |
| 4 | Koyu ≤ %15, canlı ≥ %12, tek ton ≤ %40 | koyu **%6,6**, canlı **%40,2**, en büyük ton **%29** | koyu **%18,8 (aşıyor)**, canlı %48,2, ton %32 |
| 5 | Arka plan tahtadan parlak, az ayrıntılı | zemin V 61,9 / çuha V 37 = **1,7×**; ayrıntı oranı **0,82** (hedef ~0,5; maskot, logo ve lombozlar "zemin" sayılıyor; çizgili duvar kâğıdı 3 px bulanık) | 0,93 |
| 6 | Karikatür; gerçek insan yok; AI kusuru yok | cel, insan yok; kusur görülmedi (el/parmak yok, kollar kesintisiz, yazılar doğru: OCTOPUS UNDERHAND, WILD, x2, BONUS) | WILD kartını bırakan yen kolu tutarlı; sağdaki kol rayın arkasından geçiyor; kusur görülmedi |
| 7 | OYUNLAR.md ve bu dalgayla benzeşmiyor | bkz. (c) | |
| 8 | Model yerleşimi tutmuyor → dizilimde ölç | ölçüm dizilimde yapıldı | kare stil hedefi |

## (c) Fark
Bu dalga: tek kumarhane/su teması, tek kafadanbacaklı, tek deniz yeşili-bordo-mercan palet, tek "masa" tahtası (kapı, lamba, piramit,
kalkan/heykel, ızgara değil). Buns'ta en yakın Eye Owe You (hat, tahtaya eğilen dolandırıcı): orada baş dilimi ortadan üstten bakar ve
büyüteç çubuğu tek hücreyi gösterir; burada maskot sağ üst köşeye tutunur, kol hattın tamamını izler ve wild bırakır, sahne hardal-mercan
dükkân değil deniz yeşili nehir gemisi salonu.

## (d) Harcama (`art/gen/spend.jsonl`, gen.mjs jeton tahmini, `costEst`)
| Çağrı | Kalite | $ |
|---|---|---:|
| k2_v1 (16:9 kare) | high | 0,03982 |
| sym_v1 (12 sembol, şeffaf) | high | 0,05226 |
| maskot_v1 (şeffaf) | high | 0,05518 |
| cerceve_v1 (masa rayı, şeffaf) | medium | 0,04202 |
| arka_v1 (salon) | medium | 0,02934 |
| kapak_v1 (3:4) | high | 0,05078 |
| logo_v1 (şeffaf) | medium | 0,03513 |
| **Toplam** | | **0,30453** (K2 tavanı 0,45) |

## Riskler / doğrulanmayan
- Dizilimde maskot yalnız köşeye tutunuyor; "maskot iş yapar" kanıtı k2-kare'de ve montaj planında. Oyunda hat kolu yapılmazsa
  bu kare "yanında duran maskot"a kayar.
- Ad: "Octopus" tam kelime 0, ama "Octo" ile başlayan 10 canlı ad var (Octo Heist, Octo Plunder, Octo's Lair…) ve "Riverboat Deal",
  "Card Shark" var. K1 bunu "Octopus 0" diye geçti; şef karar versin (`SEF-NOTLARI.md`).
- Kapak ızgara testi çalıştı (`kapak-izgara.jpg`); sonucu sahibin cevabına bağlı, anahtar açılmadı.
- Fiyatlar OpenAI faturasından değil gen.mjs'in jeton tablosundan.
