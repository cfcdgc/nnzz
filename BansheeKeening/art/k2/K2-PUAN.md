# AW42 Banshee Keening — K2 öz puanı (4 Aralık 2026, Aşama A ajanı)

Tek cümle: **Tahta, fırtınalı İrlanda kayalığındaki yıkık şapelin sivri kemerli vitray penceresidir; banshee kemerin tepesinde süzülüp
ellerini cama bastırır ve çığlık atar, çığlığı bir sütunu boydan boya kaplayan wild olur, her yeniden dönüşte bir sütun sola yürür ve
çarpanı büyür; kemerin tepesindeki gül pencere tur içi çarpan göstergesidir.**

Dosyalar (`art/k2/`): `k2-kare.png` (model çıktısı `k2_v2`, olduğu gibi) · `semboller.png` (12 parça, koyu cam zeminde 4×3) ·
`sym/*.png` (sayfadan kesilmiş tek tek semboller; `art/gen/k2_dizilim.py`) · `semboller-tahta.png` (oyun geometrisi: 5-6-6-6-6-5, kare
80 px hücre, FILL 0,88 + altta 60 px şerit) · `dizilim-olcum.json` · `keen-ani.png` (ek bonus "The Keen" anı) · `bonus-giris.png` (Wake
girişi) · `kapak-taslak.png` (3:4) · `kapak-izgara.jpg` (+ `.anahtar.txt`, sahip cevap vermeden açılmaz) · **`tabaka.jpg`** (şefe tek sayfa:
üst sıra K2 / Keen anı / bonus girişi, alt sıra semboller tahtada / kapak / kapak ızgarası).

Ölçüm: `python orkestra/referans/bizim-fark-olcum.py art/k2/k2-kare.png 305 0 985 636 380 200 912 617 6 6` (1280×720; dış kutu banshee
başı + kemer + söveler, iç alan gece camı).

## (a) HEDEF-TARZ §3 eski tarz belirtileri
| Belirti | Durum |
|---|---|
| Maskot tahtanın yanında, dokunmaz, iş yapmaz | **yok**: banshee kemerin tepesinde, iki eli camın üstüne basılı, saçı ve kefeni kemerin üstüne taşıyor; çığlığı Keen wild'ı olarak sütuna iner |
| Yarı gerçekçi / yağlı boya / gerçek insan (oyun ekranı) | **yok**: dolgun hacimli karikatür, ince koyu kontur. Banshee yüzü stilize (uzun yüz, beyaz parlayan gözler); kapak muaf ve yarı gerçekçi |
| Altın-kahve tek ton, koyu ciddi hava, hücre başına çerçeve | **yok**: sıcak ton payı %14; turkuaz deniz + leylak gök + yosun yeşili baskın; hücre kutusu yok, yalnız ince kurşun sütun çizgileri |
| İnce serifli aynı altın harfler | **yok**: tombul vitray cam harfler, beş ayrı doygun renk (10 safir, J yosun yeşili, Q mor, K yakut, A kehribar) |
| "Logo + tahta + sağda yarım boy maskot" kalıbı | **yok**: maskot ortada tahtanın tepesinde; fikir pencerenin kendisinde (gül pencere = çarpan, sütun = yürüyen çığlık) |
| Tahta süs, iş görmüyor | **yok**: kemer biçimi makara biçimi (dış sütunlar 5, iç sütunlar 6), gül pencere çarpanı taşır |
Kıyas: `kiyas-eski-yeni.jpg` alt iki sırasına (hedef) ait görünüyor; Bonelegs/Underdog ailesi (nesne tahta + maskot tahtaya değiyor).
v1 atıldı: arka plan ayrıntılı ve gri çıktı (canlı %8,5 < 12, ayrıntı oranı 0,82, zemin/tahta 1,39×); v2 aynı düzeni sadeleştirdi.

## (b) gorsel-kurallar §6 sekiz madde
| # | Madde | Ölçü | Sonuç |
|---|---|---|---|
| 1 | Tek cümle okunuyor, maskot tahtaya değip iş yapıyor | eller camda, gül pencere "x5" başının altında; Keen anı (`keen-ani.png`) çığlığın sütunu kaplayıp sola yürüdüğünü gösteriyor | **geçti** |
| 2 | Tahta + çerçeve (+ maskot) Y ≥ %80; siyah/boş şerit %0 | **%88,3** (üst %0, alt %88,3); boş siyah %0, alt %16'da boş siyah %0 | **geçti** |
| 3 | Sembol doluluğu ≥ %84; tek nesne, ayrı renk/siluet; 60 px okunur | dizilim: uzun kenar **%87,5**, kaplama ort. %46,5 (en düşük %35, harf "J"); K2'de %92, 25 altı hücre 0/36; 60 px şerit `semboller-tahta.png` altında 11 sembol ayrılıyor | **geçti** |
| 4 | Koyu ≤ %15, canlı ≥ %12, tek ton ≤ %40 | koyu **%3,6** · canlı **%26,4** · sıcak (10–50°) %14 · en büyük ton kutusu **%26** | **geçti** |
| 5 | Arka plan tahtadan parlak, az ayrıntılı | zemin V 76,5 / tahta V 47,2 = **1,62×**; ayrıntı oranı **0,45** | **geçti** |
| 6 | Karikatür; fotoğraf gerçekçiliği yok; AI kusuru yok | logo doğru yazılmış ("BANSHEE KEENING"); eller 4 parmak + başparmak, ikisi de yenden çıkıyor; anlamsız yazı yok; fazladan uzuv yok | **geçti** |
| 7 | OYUNLAR.md ve bu dalgadan farklı | aşağıda (c) | **geçti** |
| 8 | Model yerleşimi tutmazsa kodla dizilim | K2'deki hücreler 89×70 (kare değil); gerçek geometri `semboller-tahta.png`'de kodla (kare 80 px, 5-6-6-6-6-5) | **geçti** |
**Puan: 8/8.** Sınırda olan: harf "J" kaplaması %35 (ince harf; uzun kenar %88), BROOCH'ın gümüş halkası küçükte gri kalıyor (taş kırmızı, okunuyor).

## (c) Fark
Bu dalga: AW35 Krampus (buz mağarası, kırmızı-siyah, küme), AW37 Ogre (mint fayans tütsühane, hat), BG36 bukalemun (mor vitrin), BG38
sırtlan (amber çekici sahası), AW44 Tarantula (opera, bordo-altın). Bizimki gündüz-akşam arası fırtınalı deniz kayalığı, turkuaz + leylak
+ yosun + çığlık camgöbeği, sivri kemerli vitray pencere, hayalet kadın. OYUNLAR.md'de en yakın **Spooky Suds** (hayalet; sevimli
çarşaf hayalet, çamaşırhane) → tehlikeli-güzel banshee, kayalık şapel. **Jaguar Heartbreak** (AW şekilli yol 5-6-7-7-6-5, "too static") →
farklı şekil (kemer), yürüyen wild sürekli büyük hareket. **Bonelegs** (cadı kulübesi) → kulübe değil pencere, palet turkuaz-leylak.

## (d) Maskot eklem riski (kural 18) için K2'de alınan tasarım kararı
Banshee'nin omuzları ve üst kolları yosun yeşili şal + kefenin geniş, sarkan çan yenleriyle tamamen örtülü; iki ön kol yenin **içinden**
çıkıyor (`k2-kare.png`'de gözle: çıplak omuz eklemi yok, kopuk uzuv yok). Kollar kalkarken pivot yenin içinde kalır, yen kumaşı kolla
birlikte döner (ayrı yen parçası kolun üstünde, kural 18). Yüz tek parça kafa (çığlık ağzı kesme parça değil; ağız açılışı ayrı kafa
dokusu takası değil, kafa içinde çene parçası yok: Aşama B iki kafa dokusu "kapalı/çığlık" arasında kısa geçişle ya da tek çığlık kafası +
ölçek/eğilme ile çözer). Saç ve şal ikincil hareket (rüzgâr) taşır; kopma riski olan uç yok.

## (e) Aşama B için görsel notlar
- Oyunda kemer çerçevesi, banshee kuklası, gül pencere ve arka plan **ayrı sayfalardan** kodla dizilir; hücre 80 px kare (TASARIM.md §1).
- `keen-ani.png`'de tam sütun Keen wild'ı soluk camgöbeği; oyunda sütun boyu wild ayrı doku (yüz üstte, saç/kefen aşağı akar) + üstünde
  çarpan rozeti. Önceki konumdaki soluk iz yalnız geçiş efekti (0,4 sn), kitapta yok.
- Kapak taslağı yarı gerçekçi ve güçlü kanca; ama ızgarada gri-soluk kalıyor. Stake kutucuk kuralı "parlak arka plan" ister: son katmanda
  arka plan daha parlak (ay + turkuaz deniz + leylak bulut), ön plan `fg-3x4.png` / `fg-16x9.png` ayrı ve şeffaf. Kapaktaki kadın oyundaki
  banshee'nin kendisi (gümüş saç, beyaz göz, kefen + yosun şal).
- Semboller: BELL ve LANTERN küçükte iyi; BROOCH'ın halkası daha açık gümüş olabilir. ROSE (12. parça) sembol değil, gül pencere göstergesi.

## (f) Harcama (`art/gen/spend.jsonl`, OpenAI doğrudan `gpt-image-2.6-sunburst`, tahmini)
| Çağrı | Ayar | $ |
|---|---|---:|
| k2_v1 | 16:9 high | 0,0416 |
| k2_v2 | 16:9 high, ref k2_v1 (arka plan + kemer biçimi) | 0,0483 |
| semboller_v1 | 4:3 high, şeffaf, ref sembol kırpması | 0,0607 |
| bonus_giris_v1 | 16:9 medium, ref k2_v2 | 0,0430 |
| keen_v1 | 16:9 medium, ref k2_v2 | 0,0437 |
| kapak_v1 | 3:4 high | 0,0512 |
| **Toplam** | Aşama A tavanı 0,55 $ | **0,2885** |
