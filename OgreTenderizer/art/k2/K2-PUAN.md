# AW37 Ogre Tenderizer — K2 öz puanı (4 Aralık 2026, Aşama A ajanı)

Tek cümle: **Tahta, dev kasabın dağ geçidindeki tütsühanesinin et rayıdır: altı askı zinciri altı sütun, semboller kancalarda asılı;
ogre rayın arkasından satırını kaldırıp kazanan hattı keser ve kesilen parçaları rayın ucundaki pirinç teraziye atar.**

Dosyalar (`art/k2/`): `k2-kare.png` (model çıktısı `k2_v3`, olduğu gibi) · `k2-dizilim.png` (kodla dizilim: kare %96 ölçekli, eşik %88 Y'de,
iç alan düz koyu arduvaz duvar + 6 zincir, semboller kare hücrede, `art/gen/k2_dizilim.py`, ek görsel çağrısı yok) · `semboller.png`
(12 sembol, şeffaf, 4×3) · `semboller-tahta.png` (100 px hücrede 6×5 + 60 px şerit) · `weigh-in-ani.png` (ek bonus anı) · `bonus-giris.png`
(Market Day girişi) · `kapak-taslak.png` (3:4) · `kapak-izgara.jpg` (+ `.anahtar.txt`, sahip cevap vermeden açılmaz) · **`tabaka.jpg`** (şefe tek sayfa).

Ölçüm: `python orkestra/referans/bizim-fark-olcum.py <kare> ox0 oy0 ox1 oy1 ix0 iy0 ix1 iy1 6 5` (1280×720).
- `k2-kare.png`: dış kutu 318,0–975,660 (ogre + ray + direkler; sağdaki terazi çıkıntısı sayılmadı) · iç alan 355,192–935,645
  (sütun boşlukları ~358/450/545/644/740/836/930, satır boşlukları ~192/285/375/465/555/645: koyu piksel profili; hücre 97×91).
- `k2-dizilim.png`: dış kutu 330,0–962,634 · ızgara 383,184–906,620 (kare hücre 87 px, sembol kutusu 82 px = FILL 0,94).

## (a) HEDEF-TARZ §3 eski tarz belirtileri
| Belirti | Durum |
|---|---|
| Maskot tahtanın yanında, dokunmaz, iş yapmaz | **yok**: ogre rayın arkasında, iki kolu rayın üstünde; sağ eli satırı sol üst köşenin üstünde kaldırmış, sol eli jambonu terazinin kefesine bırakıyor |
| Yarı gerçekçi / yağlı boya / gerçek insan (oyun ekranı) | **yok**: dolgun hacimli karikatür, ince koyu kontur (kapak muaf; kapak yarı gerçekçi) |
| Altın-kahve tek ton, koyu ciddi hava, hücre başına çerçeve | **yok**: v3'te sıcak ton payı %16 (v2'de %60'tı, bu yüzden v3 yapıldı); mint fayans baskın; hücre kutusu yok, yalnız zincir |
| İnce serifli aynı altın harfler | **yok**: tombul emaye tabela harfleri, beş ayrı doygun renk, tepede küçük S-kanca |
| "Logo + tahta + sağda yarım boy maskot" kalıbı tek başına | **yok**: maskot ortada tahtanın arkasında; fikir rayın kendisinde (zincirde asılı semboller + terazi) |
| Tahta süs, iş görmüyor | **yok**: ray = askı (sallanma), terazi = Weigh-In seviye göstergesi, satır = WILD |
Kıyas: `kiyas-eski-yeni.jpg` alt iki sırasına (hedef) ait görünüyor; Mimic/Bonelegs ailesi (nesne tahta + maskot tahtaya değiyor).

## (b) gorsel-kurallar §6 sekiz madde
| # | Madde | Dizilim | K2 karesi | Sonuç |
|---|---|---|---|---|
| 1 | Tek cümle okunuyor, maskot tahtaya değip iş yapıyor | evet | evet (satır + jambon → terazi) | **geçti** |
| 2 | Tahta + çerçeve (+ yapışık maskot) Y ≥ %80; siyah/boş şerit %0 | **%88,1**; boş siyah %1,1; alt %16 boş siyah %0 | %91,7 (eşik 660 px, bar payı dar); boş siyah %0 | **geçti** (oyunda dizilim ölçüsü) |
| 3 | Sembol doluluğu ≥ %84; tek nesne, ayrı renk/siluet; 60 px okunur | uzun kenar **%84** (FILL 0,94; harflerin kancası kutuya dahil); kaplama %45; 25 altı hücre 0/30; 60 px şerit `semboller-tahta.png` altında 12'si ayrılıyor | %96 (hücre kare değil, gözle ~%88) | **geçti (sınırda)** |
| 4 | Koyu ≤ %15, canlı ≥ %12, tek ton ≤ %40 | koyu **%1,6** · canlı **%12,4** · sıcak (10–50°) **%15** · en büyük ton kutusu %53 (mint-camgöbeği) | %4,1 · %18,2 · %16 · %43 | **geçti** (canlı dizilimde sınırda; en büyük ton mint, bilgi) |
| 5 | Arka plan tahtadan parlak, az ayrıntılı | zemin V 80,5 / tahta V 41,3 = **1,95×**; ayrıntı oranı 0,56 | 81,2 / 54,9 = 1,48×; 0,47 | **geçti** |
| 6 | Karikatür; fotoğraf gerçekçiliği yok; AI kusuru yok | — | logo yazımı doğru ("OGRE TENDERIZER"); eller 4 parmak + başparmak; anlamsız yazı yok; fazladan uzuv yok | **geçti** |
| 7 | OYUNLAR.md ve bu dalgadan farklı | aşağıda (c) | | **geçti** |
| 8 | Model yerleşimi tutmazsa kodla dizilim | `k2-dizilim.png` yapıldı | | **geçti** |
**Puan: 8/8** (3 ve 4 sınırda; oyunda sembol sayfasından kodla dizilir, doluluk orada yeniden ölçülür).

## (c) Fark
Bu dalga: AW35 Krampus (buz mağarası, kırmızı-siyah), BG36 bukalemun (mor kadife vitrin), BG38 sırtlan (amber çekici sahası). Bizimki
mint fayans + jambon pembesi + dökme demir, gündüz tütsühane, dev (ogre). OYUNLAR.md'de en yakın **Werewolf Curfew** (AW Hat 6×5, sağ üst
köşeden çıkan baş, gece mavisi): bizde maskot ortada rayın arkasında, gündüz, palet mint-pembe, tahta sallanan et rayı, sayaç terazi.
**Undertaker's Toll** (kara mizah ölüm) → yemek/kasap. **Mimic Overbite** üst çene dişleri → bizde üstte ray + tekerlekler.

## (d) Maskot eklem riski (kural 18) için K2'de alınan tasarım kararı
Ogrenin iki omzu ve üst kolu kalın kahverengi kürk pelerinle örtülü; kollar pelerinin sarkan kenarının **altından** sıvalı gri kolla
çıkıyor. Satırı kaldıran kol pelerinin altında döner: kesme parça kuklada pivot pelerinin içinde kalır, çıplak omuz eklemi yok.
`k2-kare.png`'de iki kol da pelerinin altından çıkıyor (gözle; tam boy eklem denetimi Aşama B'de kuklada yapılır).

## (e) Aşama B için görsel notlar
- `weigh-in-ani.png` ve `bonus-giris.png` v2 (sıcak paletli) kareden türedi; oyunda v3'ün serin mint paletine uyarlanmalı.
- BONUS sembolü (pirinç ağırlık) küçük boyda zile benziyor: son sayfada daha basık "kefe ağırlığı" siluetine çekilmeli (karar: ajan).
- Kapak taslağı ızgarada başlıksız ve kahverengi-turuncu; Stake kutucuk kuralı "parlak arka plan" ister: son katmanlarda arka plan
  daha parlak (mint fayans + sıcak duman), ön plan `fg-3x4.png` / `fg-16x9.png` ayrı.

## (f) Harcama (`art/gen/spend.jsonl`, OpenAI doğrudan `gpt-image-2.6-sunburst`, tahmini)
| Çağrı | Ayar | $ |
|---|---|---:|
| k2_v1 | 16:9 medium | 0,0373 |
| k2_v2 | 16:9 high, ref k2_v1 | 0,0508 |
| kapak_v1 | 3:4 high | 0,0513 |
| semboller_v1 | 4:3 high, şeffaf, ref sembol kırpması | 0,0602 |
| bonus_giris_v1 | 16:9 medium, ref k2_v2 | 0,0426 |
| weighin_v1 | 16:9 medium, ref k2_v2 | 0,0432 |
| k2_v3 | 16:9 high, ref k2_v2 (palet düzeltmesi) | 0,0484 |
| **Toplam** | Aşama A tavanı 0,55 $ | **0,3337** |
