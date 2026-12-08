# AW35 Krampus Hamper — K2 öz puanı (4 Aralık 2026, Aşama A ajanı)

Kontrol sayfası (şef buna bakar): `art/k2/tabaka.jpg` (stil karesi + sembol sayfası dizilimi + bonus girişi + Hamper anı + kapak).
Ölçüm: `python orkestra/referans/bizim-fark-olcum.py art/k2/k2-kare.png 324 0 956 629 367 203 920 587 8 6` (1280×720; dış kutu = sepet
çerçevesi + ona yapışık Krampus, iç kutu = 8×6 sembol alanı).

**Tek cümle:** Tahta, Krampus'un dev hasır sepetinin ön yüzüdür; Krampus sepetin arkasından kenarın üstüne eğilir, pençesiyle tahtadaki
yanan kömürleri sepete atar; kenara bağlı parşömen "yaramaz" etiketinin çarpanı her toplamada büyür.

## 0. HEDEF-TARZ §3 eski tarz belirtileri
| Belirti | Durum |
|---|---|
| Maskot tahtanın yanında, dokunmuyor, iş yapmıyor | **yok**: Krampus sepetin arkasında; bir eli sol üst kenarı kavrıyor, öteki kenarın üstünden tahtaya uzanıp "2x" kömürü pençeleriyle çekiyor |
| Yarı gerçekçi / yağlı boya / gerçek insan (oyun ekranı) | **yok**: dolgun hacimli karikatür boyama, ince koyu kontur (kapak muaf, kapak yarı gerçekçi) |
| Altın-kahve tek ton, her hücre ayrı çerçevede | **yok**: sıcak ton payı %11; baskın ton kırağı mavisi; hücre kutusu yok |
| İnce serifli aynı altın harfler | **yok**: tombul buz kaplı şeker harfler, beş ayrı doygun renk (camgöbeği, zehir yeşili, mor, kan kırmızısı, altın) |
| "Logo + tahta + sağda yarım boy maskot" kalıbı | **yok**: maskot tahtanın üstünde ve ona yapışık; fikir sepette (kömür + etiket) |
| Tahta süslü ama iş görmüyor | **yok**: sepet = toplayıcı, etiket = çarpan, kömür = değer |
Kıyas (`kiyas-eski-yeni.jpg` bir kez görüldü): kare alt iki sıraya (Underdog, Bonelegs, Mimic, Eye Owe You, Roll Model) ait görünüyor.

## 1–8. gorsel-kurallar §6
| # | Madde | Ölçü | Sonuç |
|---|---|---|---|
| 1 | Tek cümle okunuyor; maskot tahtaya değip iş yapıyor | sepet + kömürü çeken pençe + kenardaki "x5" etiket | **geçti** |
| 2 | Tahta + çerçeve (+ yapışık maskot) ≥ %80 Y; siyah şerit %0 | **%87,4 Y** (üst %0, alt %87,4); tahta dışı boş siyah %0,1; alt %16 boş siyah %0,0; genişlik %49,4 G, merkez x %50,0 | **geçti** (sepet tek başına y %18–87 = %69; Krampus başı üst payı dolduruyor) |
| 3 | Sembol doluluğu ≥ %84; tek nesne, ayrı renk/siluet; 60 px okunur | K2'de uzun kenar **%92**, kaplama %59, 25 altı hücre 0/48; kod dizilimi (`semboller-tahta.png`) 80 px hücrede %88; 60 px şeritte 16 sembol ayrılıyor | **geçti**; not: üç kömür kademesi (turuncu/mor/beyaz) 60 px'te yalnız çatlak rengiyle ayrılıyor, değer rakamı kodla büyük yazılmalı |
| 4 | Koyu ≤ %15, canlı ≥ %12, tek ton ≤ %40 | koyu **%9,4** · canlı **%34,7** · sıcak (10–50°) **%11** · en büyük ton kutusu %51 (kırağı mavisi; bilgi) | **geçti** |
| 5 | Arka plan tahtadan parlak, az ayrıntılı | zemin V 85,5 / tahta V 45,4 = **1,88×**; ayrıntı oranı **0,28** | **geçti** |
| 6 | Karikatür; fotoğraf gerçekçiliği yok; AI kusuru yok | logo "KRAMPUS HAMPER" doğru yazılmış; "BONUS", "x5", "x10", "1x/2x/5x" doğru; anlamsız yazı yok; eller 4 parmak + pençe; fazladan uzuv görülmedi (küçük ölçekte bakıldı) | **geçti** |
| 7 | OYUNLAR.md ve bu dalgadan farklı | aşağıda | **geçti** (risk notuyla) |
| 8 | Model yerleşimi tutmazsa kodla dizilim | `art/gen/k2_dizilim.py` → `semboller-tahta.png` + `sym/*.png` (16 kesik sembol); ek görsel çağrısı yok | **yapıldı** |

**Puan: 8/8.**

### 7. Fark
- En yakın kendi oyunumuz **Mimic Overbite** (AW Küme 7×6, karanlık hazine sandığı). Fark: kırağı mavisi buz mağarası (Mimic mor-zindan),
  kan kırmızısı hasır sepet (Mimic mor lake sandık + dişler), tahtanın üstüne eğilen ayrı karakter (Mimic'te sandığın kendisi maskot),
  çarpan sütun dişinde değil tek etikette, toplayıcı + kalıcı değerli kömür. Ölçü 8×6.
- Bu dalga: BG36 bukalemun/kuyumcu vitrini (mor-camgöbeği), AW37 ogre/et rayı (mint-pembe), BG38 sırtlan/çekici kasası (amber-pas);
  hiçbiriyle aile, palet, maskot türü ortak değil.
- **Risk:** AsteraBurst **Snow Shaker** (kış kasabası, mavi-beyaz). Bizim arka planımız da kırağı mavisi. Ayıran: ortam (mağara, kasaba
  değil), kırmızı-siyah sepet ana kütle, Krampus. Aşama B arka planı daha soğuk-mor/is tonuna çekebilir (karar: ajan, öneri).

## Diğer taslaklar (tabakada)
- **Bonus girişi** (`bonus-giris.png`): Krampus sepetin arkasında doğrulup dev pirinç çanı başının üstünde çalar, "KRAMPUSNACHT",
  kenarda "x1" etiket, "10 FREE SPINS". Kaldırılan kol kürk pelerinin yırtık kenarının **altından** çıkacak biçimde istendi
  (kural 18). Küçük ölçekte bakıldı; omuz ekleminin tam boy denetimi Aşama B'de (kukla kurulunca).
- **Ek bonus anı** (`hamper-ani.png`): tahta kararır, 6 kömür ışık yaylarıyla kenarın üstünden sepete uçar, etiket "x10" yanar,
  "13x × 10 = 130x" levhası. Bu karede sepet geniş (oran yalnız an için; oyunda stil karesi düzeni geçerli).
- **Kapak** (`kapak-taslak.png`, 3:4, yarı gerçekçi): Krampus göğüsten yukarı, yüz üst %45'te, sarı keçi gözleri izleyicide, sarkan
  kırmızı dil, pençesinde kor kömür, omzunda zincir ve huş dalı, arkada sepet kenarı. Alt %35 sakin. Izgara testi
  `kapak-izgara.jpg` (anahtar `.anahtar.txt`, açılmadı). Not: arka plan koyu mavi; Studio katmanında **parlak** arka plan ayrı üretilmeli.

## Harcama (`art/gen/spend.jsonl`, OpenAI doğrudan, `gpt-image-2.6-sunburst`, tahmini)
| Çağrı | Ayar | $ |
|---|---|---:|
| k2_v1 | 16:9 medium | 0,0369 |
| k2_v2 | 16:9 high, ref k2_v1 (daralt, kare hücre) | 0,0496 |
| semboller_v1 | 1536×1536 high, şeffaf, ref sembol kırpması | 0,0867 |
| bonus_giris_v1 | 16:9 medium | 0,0302 |
| hamper_ani_v1 | 16:9 medium | 0,0301 |
| kapak_v1 | 3:4 high | 0,0508 |
| **Toplam** | Aşama A tavanı 0,55 $ | **0,2844** |
