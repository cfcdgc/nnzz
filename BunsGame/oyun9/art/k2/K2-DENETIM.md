# BG28 Genie Loophole: K2 denetimi (2 Aralık 2026)

Teslim: `k2-kare.png` (model karesi, istem `art/gen/istem/k2_v2.txt`, high), `k2-dizilim.png` (ayrı sayfalardan kodla dizilim,
`tools/dizilim.py`; ölçümün asıl yapıldığı kare), `semboller.png`, `semboller-tahta.png`, `maskot-tam.png` + `maskot-plan.md`,
`kapak-taslak.png` + `kapak-izgara.jpg`. Kontrol sayfası: `orkestra/kanit02/BG28-k2.jpg`.
Ölçüm: `orkestra/referans/bizim-fark-olcum.py` → `olcum-dizilim.json` (kutular kesin, koddan) ve `olcum-kare.json` (kutular göz ölçüsü, ±10 px).

## (a) HEDEF-TARZ §3 eski tarz belirtileri
| Belirti | Durum |
|---|---|
| Maskot tahtanın yanında durur, iş yapmaz | **yok**: cin lambanın ağzından çıkar, kenarına yaslanır, parmağıyla yolu duman şeridiyle bağlar |
| Yarı gerçekçi / yağlı boya / gerçekçi insan (oyun ekranı) | **yok**: kalın konturlu cel; yalnız kapak yarı gerçekçi (kapak muaf) |
| Altın-kahve tek ton, koyu ciddi hava, hücre başına süslü çerçeve | **yok** hava ve hücre çerçevesi; ama pirinç lamba nedeniyle sıcak ton payı yüksek, bkz. (b) 4 |
| İnce serifli, aynı altın renkte harfler | **yok**: tombul kadife yastık harfler, beş ayrı renk |
| "Logo sol üst + tahta + sağda yarım boy maskot" kalıbı tek başına | **yok**: maskotun kuyruğu lambanın ağzından çıkıyor, kulptaki mühürler mekanik; fikir tahtanın kendisinde |
| Süs çerçeve, iş görmeyen | **yok**: lamba = tahta, kulp = çarpan göstergesi, ağız = cinin çıkış yeri |
`kiyas-eski-yeni.jpg` yanında (kontrol sayfası) kare alt iki sıraya (Eye Owe You / Roll Model ailesi) ait görünüyor.

## (b) gorsel-kurallar §6 sekiz madde
| # | Madde | Dizilim (kodla) | Model karesi | Sonuç |
|---|---|---|---|---|
| 1 | Fikir kareden okunuyor, maskot tahtaya değip iş yapıyor | evet | evet (cin sol koluyla lamba kenarına yaslanıp işaret ediyor) | geçti |
| 2 | Tahta + çerçeve ≥ %80 Y, siyah/boş şerit %0 | **%86,2** (y 0–621), boş siyah tahta dışı %0,0, alt %16 boş siyah %0,0 | %87,1, %0,1 / %0,0 | geçti |
| 3 | Sembol doluluğu ≥ %84, tek nesne, ayrı renk/siluet, 60 px okunur | uzun kenar **%88,1** (her sembol), ölçüm betiği medyanı %86; hücre 84 px; 60 px şeridi `semboller-tahta.png` alt sıra | uzun kenar %89, hücre ~85×88 | geçti (60 px: göz, kontrol sayfası) |
| 4 | Koyu ≤ %15, canlı ≥ %12, tek ton ≤ %40 | koyu **%10,7**, canlı **%51,0**, sıcak 10–50° payı **%49**, en büyük ton kutusu %48 | koyu %15,4, canlı %56,8, sıcak %43, en büyük ton %34 | **kısmen**: tek ton payı %43–49 (hedef ≤ %40) |
| 5 | Arka plan tahtadan parlak, az ayrıntılı | zemin V 66 / tahta V 46; ayrıntı oranı 0,70 | 70 / 56; 0,72 | geçti |
| 6 | Karikatür, AI kusuru yok | el/parmak 560 px'te bakıldı: beşer parmak, kopuk uzuv yok; anlamsız yazı yok (tomardaki dalgalı çizgiler bilerek okunmaz) | aynı; tomar ve gözlük doğru | geçti |
| 7 | OYUNLAR.md ve bu dalgadan farklı | bkz. (c) | | geçti |
| 8 | Model yerleşimi tutmazsa dizilim | model karesinde hücreler neredeyse kare çıktı ama sembol aralığı eşit değil; ölçüm dizilimde | | yapıldı |

**Madde 4 notu (en büyük görsel risk):** sıcak ton payını pirinç lamba gövdesi + turuncu A + altın sikke + harflerdeki altın biye taşıyor.
Lambanın yan gövdesini %33 daraltmak (sx 0,74 → 0,5) payı yalnız %49 → %43'e indirdi (ölçüldü). Oyunda önerilen: lambanın yan
şişkinliklerine turkuaz mine/emaye bantlar ve macenta taş kakmalar (pirincin bir kısmı turkuaz-macentaya döner), A harfini
turuncudan sarıya değil **mercan pembesine** çekmeyi değerlendirmek. Karar şefin (K2 onayıyla birlikte).

## (c) Fark (bir satır)
Bu dalgada başka lamba/cin/turkuaz-macenta yok (AW27 kapı mavi-gümüş, AW29 piramit siyah-yeşim, BG30 bordo çuha masa, AW31 tunç
kalkan, BG32 dökme demir ızgara); OYUNLAR.md'de cin/lamba yok; en yakın Eye Owe You (Buns para mizahı) → bizde yol mekaniği, kadın
avukat-cin, lamba gövdesi tahta, kadife yastık harfler (EOY mineli kolye harf).

## (d) Harcama (`art/gen/spend.jsonl`, OpenAI doğrudan, `gpt-image-2.6-sunburst`; ücret jeton sayısından tahmin, `costEst`)
| Çağrı | Kalite | $ |
|---|---|---:|
| k2_v1 (tam kare, ilk deneme) | medium | 0,0365 |
| k2_v2 (tam kare, seçilen) | high | 0,0414 |
| sembol_v1 (11 sembol, şeffaf) | high | 0,0524 |
| maskot_v1 (şeffaf) | high | 0,0435 |
| lamba_v1 (tahta çerçevesi, şeffaf) | high | 0,0348 |
| arka_v1 (arka plan) | medium | 0,0293 |
| kapak_v1 (3:4) | high | 0,0508 |
| **Toplam** | | **0,2886** (K2 tavanı 0,45; oyun tavanı 1,85) |
Atılan üretim yok: yedi çağrının hepsi oyunda kullanılacak parça ya da teslim karesi (k2_v1 yalnız ilk stil denemesi).

## Kapak
`kapak-taslak.png` 1224×1632 (ham 1152×1536 → LANCZOS). Göğüsten yukarı, yüz üst yarıda büyük, izleyiciye bakıyor, göz kırpıyor,
sol elde pirinç lamba, sağ elde mühürlü sözleşme; arka plan parlak turkuaz-macenta, yazı yok. Alt %35'i sözleşme ve duman dolduruyor
(başlık editörde onun üstüne biner; "full fit" kuralıyla uyumlu). Izgara testi koştu: `kapak-izgara.jpg` (anahtar açılmadı, şef bakar).
Teslimde kapak katmanları (`fg-3x4.png`, `fg-16x9.png`, ızgarasız arka plan) ayrıca üretilmeli; bu taslak tek parça.
