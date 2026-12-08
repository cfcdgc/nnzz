# AW44 Tarantula Overture — K2 öz puanı (4 Aralık 2026, Aşama A ajanı)

Kontrol sayfası (şef buna bakar): `art/k2/tabaka.jpg` (soldan: stil karesi · sembol sayfası dizilimi · bonus girişi · Three Acts anı · kapak).
Ölçüm: `python orkestra/referans/bizim-fark-olcum.py art/k2/k2-kare.png 300 0 969 631 362 184 925 597 7 6` (1280×720; dış kutu =
proscenium çerçevesi + ona yapışık kraliçe ve bacak uçları, iç kutu = 7×6 ağ alanı; kutular gözle, 1024 px küçültmeden okundu).

**Tek cümle:** Tahta, terk edilmiş operanın sahne ağzına gerilmiş dev örümcek ağıdır; örümcek kraliçe (opera divası) sekiz bacağıyla
çerçevenin kenarlarını tutar, bir ipek ipi arp teli gibi çekip ağı titretir; ipeklerin kesiştiği yerlerdeki çiy damlaları soldan uzanan
ipek yolunun çarpanıdır.

## 0. HEDEF-TARZ §3 eski tarz belirtileri
| Belirti | Durum |
|---|---|
| Maskot tahtanın yanında, dokunmuyor, iş yapmıyor | **yok**: kraliçe kemerin üstünde, eldivenli eli bir ipek ipi çekiyor; bacak uçları çerçevenin dört köşesini ve iki yanını kavrıyor |
| Yarı gerçekçi / yağlı boya / gerçek insan (oyun ekranı) | **yok**: dolgun hacimli karikatür, ince koyu kontur (kapak muaf: kapak yarı gerçekçi) |
| Altın-kahve tek ton, hücre başına çerçeve | **yok**: sıcak ton (10–50°) payı %18; mor ve kırmızı sahne ışığı baskın; hücre kutusu yok, yalnız ipek ipler |
| İnce serifli aynı altın harfler | **yok**: tombul mücevher harfler, beş ayrı doygun renk (safir, topaz, ametist, yakut, altın), üstlerinde ince ipek sargı |
| "Logo + tahta + sağda yarım boy maskot" kalıbı | **yok**: maskot tahtanın üstünde ve ona yapışık; fikir ağın kendisinde (ipek yolu + düğümdeki damla) |
| Tahta süs, iş görmüyor | **yok**: ağ = ödeme kuralı (ipek yolu), düğüm = damla çarpanı, kraliçenin çektiği ip = taban olayı (Pluck) |
Kıyas: `kiyas-eski-yeni.jpg` (bir kez görüldü) alt iki sırasına ait görünüyor (Bonelegs / Mimic ailesi: tahta bir nesne, maskot ona tutunuyor).

## 1–8. gorsel-kurallar §6
| # | Madde | Ölçü | Sonuç |
|---|---|---|---|
| 1 | Tek cümle okunuyor; maskot tahtaya değip iş yapıyor | ağ + ipi çeken el + çerçeveyi kavrayan bacaklar + "x10" damla parlayan yol üstünde | **geçti** |
| 2 | Tahta + çerçeve (+ yapışık maskot) ≥ %80 Y; siyah şerit %0 | **%87,6 Y** (üst %0, alt %87,6); tahta dışı boş siyah %0,4; alt %16 boş siyah %2,5; genişlik %52,3 G, merkez x %49,6 | **geçti** (çerçeve tek başına ~y %15–88 = %73; kraliçe üst payı dolduruyor) |
| 3 | Sembol doluluğu ≥ %84; tek nesne, ayrı renk/siluet; 60 px okunur | model karesinde uzun kenar **%73** (model seyrek çizdi, madde 8); kod dizilimi `semboller-tahta.png` 80 px kare hücrede **%88**; 60 px şeritte 16 sembol ayrılıyor | **geçti (kod diziliminde)**; not: CHANDELIER ince altın kollu, 60 px'te en zayıf okunan; Aşama B'de kristalleri biraz iri kesilebilir |
| 4 | Koyu ≤ %15, canlı ≥ %12, tek ton ≤ %40 | koyu **%9,6** · canlı **%29,6** · sıcak **%18** · en büyük ton kutusu %33 | **geçti** |
| 5 | Arka plan tahtadan parlak, az ayrıntılı | zemin V 64,4 / tahta V 38,0 = **1,69×**; ayrıntı oranı **0,41** | **geçti** (sınırda: loca katları ayrıntılı; Aşama B arka planı daha bulanık kurmalı) |
| 6 | Karikatür; fotoğraf gerçekçiliği yok; AI kusuru yok | logo "TARANTULA OVERTURE" doğru; "WILD", "BONUS", "x2/x5/x10" doğru; anlamsız yazı yok; küçük ölçekte el/uzuv kusuru görülmedi | **geçti** (tam boy el/bacak denetimi Aşama B'de, kukla kurulunca) |
| 7 | OYUNLAR.md ve bu dalgadan farklı | aşağıda | **geçti** (risk notuyla) |
| 8 | Model yerleşimi tutmazsa kodla dizilim | `art/gen/k2_dizilim.py` → `semboller-tahta.png` + `sym/*.png` (16 kesik sembol); ek görsel çağrısı yok | **yapıldı** |

**Puan: 8/8.**

### 7. Fark
- En yakın kendi oyunumuz **Medusa Statuary** (AW Özel, çekici kötü kadın). Fark: bahçe değil opera, yılan değil örümcek, taş heykel değil
  çiy damlası, satır+sütun dizisi değil bağlı ipek yolu; palet mor-kırmızı sahne ışığı + bordo kadife + altın.
- **AW42 Banshee Keening** (aynı dalga, "tehlikeli kadın"): Banshee soluk deniz gümüşü / yosun yeşili / çığlık camgöbeği, hayalet, fırtına,
  vitray. Tarantula: opera divası tavrı (şarkı söyleyen, sahnede, mücevherli taç), mor + kırmızı sahne ışığı, sıcak altın; soluk yeşil ve
  hayalet tonu yok (istemlerde açıkça yasaklandı). Tek yeşil: zehir şişesinin doygun zümrüt sıvısı (soluk değil).
- Bu dalga: AW35 Krampus (buz mavisi), AW37 Ogre (mint-pembe), BG36 bukalemun (mor-camgöbeği vitrin): bukalemunun moruyla bizim
  morumuz yakın olabilir; ayıran: bizde mor ışık, ana kütle bordo-altın proscenium ve beyaz ipek.

## Diğer taslaklar (tabakada)
- **Bonus girişi** (`bonus-giris.png`, Duet): perde açılır, kraliçe ağın ortasında iki kolunu açıp tiz notayı basar, damlalar ipeklerden
  dökülür, avize yeniden yanar; "DUET / 10 FREE SPINS". Kalkık kollar kabarık dantel kol başlarının **altından** çıkacak biçimde istendi
  (kural 18); küçük ölçekte öyle görünüyor, tam boy denetim Aşama B'de.
- **Ek bonus anı** (`three-acts-ani.png`, Three Acts): ipek iplere asılı üç afiş ARIA (15 SPINS, çok küçük damla) / DUET (10 SPINS) /
  FINALE (6 SPINS, üç dev kırmızı damla); kraliçe yukarıdan baş aşağı sarkıp afişleri sunuyor. Aşama B alım kartı amblemleri için kaynak.
- **Kapak** (`kapak-taslak.png`, 3:4, yarı gerçekçi): diva kraliçe göğüsten yukarı, yüz üst yarıda, izleyiciye bakıyor, alnında altı yakut
  göz, örümcek bacağı taç, eldivenli elinde kırmızı gül; arkasında dört tarantula bacağı taç gibi; mor (sol) + kırmızı (sağ) spot. Alt %35
  sakin. Izgara `kapak-izgara.jpg` (anahtar `.anahtar.txt`, açılmadı). Not: göğüs dekoltesi belirgin; Stake kapak kuralına aykırı
  bir şey görmedim ama Aşama B parlak arka plan katmanını ayrı üretirken ön planı biraz daha kapalı yaka ile kesebilir (karar: ajan, öneri).

## Harcama (`art/gen/spend.jsonl`, OpenAI doğrudan, `gpt-image-2.6-sunburst`, tahmini)
| Çağrı | Ayar | $ |
|---|---|---:|
| k2_v1 | 16:9 medium | 0,0372 |
| k2_v2 | 16:9 high, ref k2_v1 (uzaklaştır, 6 satırın hepsi görünsün) | 0,0424 |
| semboller_v1 | 1536×1536 high, şeffaf, ref sembol kırpması | 0,0872 |
| bonus_giris_v1 | 16:9 medium | 0,0301 |
| ek_bonus_ani_v1 | 16:9 medium | 0,0304 |
| kapak_v1 | 3:4 high | 0,0513 |
| **Toplam** | | **0,2786** (tavan 0,55) |
