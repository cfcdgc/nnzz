# BG38 Hyena Overdue: K2 öz puanı (4 Aralık 2026, Aşama A ajanı)

Tek cümle: **Tahta, hacizci sırtlanın çekici kamyonunun kasasıdır: altı haciz sandığı yan yana; sırtlan kasanın sağ kenarına tırmanıp
kazanan eşyalara kırmızı SEIZED etiketi yapıştırır, kamyonun vinci kancasıyla kazanan sembolü sandığından kaldırır; bonusta toplanan
etiketler en düşük harfi bir üst harfe yükseltir (üstteki 10→J→Q→K→A etiket rayı).**

Teslim (hepsi `art/k2/`): `k2-stil-karesi.jpg` (model karesi, istem `art/gen/istem/k2_v1.txt`, high, 1536×864 → 1280×720),
`sembol-sayfasi.jpg` + `sembol/*.png` (13 sembol, şeffaf, `tools/kes.py`), `k2-dizilim.png` (ayrı sayfalardan kodla dizilim,
`tools/dizilim.py`; ölçüm karesi), `semboller-tahta.png` (oyun boyu 94 px ve 60 px şeridi), `bonus-giris-taslak.jpg` (Tow Night girişi),
`seized-ani.jpg` (ek bonus anı: SEIZED yükseltmesi), `kapak-taslak.png` (3:4, 1224×1632) + `kapak-izgara.jpg` (anahtar açılmadı),
`tabaka.jpg` (şefin bakacağı tek kontak tabakası). Ölçüm: `orkestra/referans/bizim-fark-olcum.py` → `olcum-kare.json`, `olcum-dizilim.json`
(kutular: dış 273,27–1020,610; iç 292,116–998,592; göz ölçüsü ±8 px).

## (a) HEDEF-TARZ §3 eski tarz belirtileri
| Belirti | Durum |
|---|---|
| Maskot tahtanın yanında durur, iş yapmaz | **yok**: sırtlan kasanın arka basamağına çıkmış, gövdesiyle sandıkların sağ kenarına yaslanıyor, bir eli sandığın içine uzanıp K'ya SEIZED etiketi yapıştırıyor, öteki eli vinç kolunda; vinç kancası A'yı hücresinden kaldırıyor |
| Yarı gerçekçi / yağlı boya / gerçekçi insan (oyun ekranı) | **yok**: kalın konturlu cel, düz renk, tek sert gölge (kapak yarı gerçekçi; kapak muaf) |
| Altın-kahve tek ton, hücre başına süslü çerçeve | **yok**: hücre kutusu yok, koyu asfalt zemin; pas kırmızısı + tehlike sarısı + amber gökyüzü + asfalt mavisi |
| İnce serifli, aynı renkte harfler | **yok**: krom kenarlı tombul araba boyası harfler, beş ayrı renk, her birinde küçük haciz etiketi |
| "Logo + tahta + sağda yarım boy maskot" kalıbı tek başına | kalıp yerleşim olarak var (logo sol üst, maskot sağda) ama **fikir tahtada**: kasa = tahta, etiket rayı = mekanik göstergesi, vinç = kazanç hareketi |
| Süs çerçeve, iş görmeyen | **yok**: kamyon kasası tahtanın kendisi, üst ray yükseltme sayacı |
`kiyas-eski-yeni.jpg` yanında kare alt iki sıraya (Eye Owe You / Roll Model ailesi, Buns cel) ait görünüyor.

## (b) gorsel-kurallar §6 sekiz madde
| # | Madde | Kare (model) | Dizilim (kodla) | Sonuç |
|---|---|---|---|---|
| 1 | Fikir okunuyor, maskot tahtaya değip iş yapıyor | evet (etiket yapıştırma + vinç kolu) | dizilimde uzanan el sembollerin altında kaldı (yalnız ölçüm karesi) | **geçti** |
| 2 | Tahta + çerçeve ≥ %80 Y, siyah/boş şerit %0 | **%81,0** (y %3,8–84,7), tahta dışı boş siyah %0,6, alt %16 boş siyah %3,9 (kamyon şasisi ve lastikler koyu) | aynı | **geçti** (alt şeritteki koyu şasi sahne; bar oraya oturacak) |
| 3 | Sembol doluluğu ≥ %84, tek nesne, ayrı renk/siluet, 60 px okunur | uzun kenar %94 (model hücresi 118×95, kare değil) | kare 94 px hücrede uzun kenar **%88** (yapı gereği; ölçüm betiği hücreyi 118 px saydığı için %78 yazıyor) | **geçti**; 60 px şeridi `semboller-tahta.png`: 13 sembol okunuyor, en zayıf avize (ince kristaller) → Aşama B'de avizeyi tombullaştır |
| 4 | Koyu ≤ %15, canlı ≥ %12, tek ton ≤ %40 | koyu **%19,5**, canlı %36,1, sıcak 10–50° payı %39, en büyük ton kutusu **%49** | koyu **%12,5**, canlı %31,1, sıcak %38, en büyük ton %49 | **kısmen**: koyu modelde fazla (kamyon şasisi + lastikler), dizilimde geçiyor; en büyük ton kutusu %49 (pas kırmızısı sandıklar + amber gökyüzü aynı turuncu-kırmızı kutuda) |
| 5 | Arka plan tahtadan parlak, az ayrıntılı | zemin V 59,7 / tahta V 45,9 (1,3×; referans 1,5–3,3×), ayrıntı oranı 0,62 | 59,7 / 36,1 (1,65×), 1,0 | **geçti** (oyunda tahta zemini dizilimdeki gibi koyu düz olacak) |
| 6 | Karikatür, AI kusuru yok | eller tam boy kırpımda bakıldı: kol vinç kolunda yumruk, uzanan elin parmakları düzgün; kalkık kol yeleğin dolgulu omuz pedinin altından çıkıyor; yüz açık; anlamsız yazı yok | — | **geçti** |
| 7 | OYUNLAR.md ve bu dalgadan farklı | bkz. (c) | | **geçti** |
| 8 | Model yerleşimi tutmazsa dizilim | model hücreleri 118×95 (kare değil); ölçüm dizilimde, kare 94 px hücre | | **yapıldı** |

**Puan: 7/8 geçti, 1 kısmen (madde 4).** Madde 4 için Aşama B'ye: (1) kamyon şasisi/lastikler koyu laciverde değil asfalt mavisi
(#3A4A66) tonunda ve ıslak asfaltın yansımalarıyla aydınlatılsın; (2) sandık dış yüzleri pas kırmızısından biraz daha soğuk
"çekici kırmızısı"na (#C8382E) ve tehlike sarısı şeritlere kaydırılsın, gökyüzünün alt yarısı amber kalsın, üst yarısı asfalt mavisi
(en büyük ton kutusunu böler). Bu ayar boyama değil renk düzeltmesi; yeni üretim gerekmez.

## (c) Fark
Bu dalgada (AW35 Krampus sepeti kırmızı-siyah, BG36 bukalemun vitrini mor-camgöbeği, AW37 et rayı mint-pembe) kamyon/çekici/sırtlan
yok; OYUNLAR.md'de sırtlan ve haciz sahası yok. En yakın: Roll Model (otoyol, araba) → gece haciz sahası, ızgarada araba sembolü yok;
Eye Owe You (para mizahı, rehinci) → bizde tahta kamyon kasası, maskot tahtanın yanında tırmanan hacizci, mekanik sembol yükseltme.

## (d) Harcama (`art/gen/spend.jsonl`, OpenAI doğrudan, `gpt-image-2.6-sunburst`, ücret jetondan tahmin)
| Çağrı | Kalite | $ |
|---|---|---:|
| k2_v1 (stil karesi) | high | 0,0419 |
| sembol_v1 (13 sembol, şeffaf, 1536×1024) | high | 0,0454 |
| bonus_giris_v1 (Tow Night girişi) | medium | 0,0302 |
| seized_an_v1 (ek bonus anı) | medium | 0,0319 |
| kapak_v1 (3:4) | high | 0,0510 |
| **Toplam** | | **0,2004** (Aşama A tavanı 0,55; oyun tavanı 1,85) |
Atılan üretim yok; beş çağrının hepsi ilk denemede kabul edildi.

## Kapak
`kapak-taslak.png`: göğüsten yukarı, yüz üst %45'te, izleyiciye bakan, altın dişli, salyalı, sırıtan sırtlan hacizci; bir elinde
senin araba anahtarın (kırmızı etiketli), omzunda çelik çekici kancası; parlak amber haciz sahası, vinçte asılı araba, yazı yok.
Kanca: tehdit + para + kara mizah (sevimli değil). Izgara testi koştu (`kapak-izgara.jpg`), anahtar açılmadı (şef/sahip bakar).
Teslimde katmanlar (`fg-3x4.png`, `fg-16x9.png`, ızgarasız arka plan) Aşama B'de ayrıca üretilmeli (bu taslak tek parça).
Kapaktaki şapkada yazı yok (kanca amblemi); oyundaki şapkada "TOW" yazıyor → Aşama B oyundaki şapkayı da kanca amblemine çevirebilir
(karar: ajan, öneri; kapak/oyun tutarlılığı).
