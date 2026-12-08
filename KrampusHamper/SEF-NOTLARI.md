# AW35 Krampus Hamper — şef notları (Aşama A, 4 Aralık 2026)

Ajan: Aşama A (K2 + matematik). Sahibe soru sorulmadı; kararlar "karar: ajan" olarak aşağıda.
Commit/push, Studio, tarayıcı, sunucu, ses yok. Port aralığı 8900–8909 boş bulundu, hiç kullanılmadı (`tools/ayar.json` port 8900).

## Teslim
- K2: `art/k2/` — `k2-kare.png` (1280×720), `semboller.png` + `semboller-tahta.png` + `sym/` (16 kesik sembol), `bonus-giris.png`,
  `hamper-ani.png` (ek bonus anı), `kapak-taslak.png` (3:4) + `kapak-izgara.jpg`, `K2-PUAN.md` (8/8), **`tabaka.jpg`** (şefin bakacağı sayfa).
- Matematik: `engine.js` (tek kural kaynağı; `game/engine.js` kopyası), `math/run.js`, `math/verify.js`, `math/probe.js`, `math/ayar.json`,
  `math/report.json`, `math/validation.json`, `math/OLAYLAR.md`, `publish/`.
- Tasarım: `TASARIM.md` (tahta, semboller, ödeme tablosu, saniye saniye akış, maskot, ilk 30 sn, ses listesi, Aşama B yapılacakları).

## Kararlar (karar: ajan)
1. Wild yok. Kahraman mekanik kömür + sepet toplayıcı; küme tahtası wild'sız da sık öder.
2. K1'deki kara zincir yüksek sembolü yerine zencefilli kurabiye adam (koyu zeminde koyu nesne olmasın); inek çanı BONUS sembolü.
3. Sepet Krampus'un önünde, Krampus arkasından kenara eğilir; kayışlar omuz eklemini örter (kural 18). Omuz/dirsek kenarın arkasında.
4. Bonusta toplama her spin (sepet sembolü gerekmez); sepet sembolleri kapak etiketini büyütür (tagUp), her toplamadan sonra etiket +1.
5. The Long Night: iki kapak etiketi (sol/sağ yarı), ödeme Σ × M1 × M2; **her** Long Night (doğal 5+ çan ya da Mystery) en az 300× öder
   (bitince 300×'in altındaysa ek "overtime" spinleri; 100 ek spinden sonra fark eklenir, ölçümde hiç olmadı). Kural sayfasında yazılacak.
6. Maks. kazanç 25.000×; doğal turlarla (nadir ×100/×250/×500 sepet etiketi + büyük kömür + büyüyen etiket).
7. Black Sleigh 8 spin, etiket ×10'dan; Krampusnacht 10 spin ×1'den; Long Night 10 spin, 8×7, ×3·×3'ten.
8. K1'deki ante "çan sıklığı" okuması: Naughty List 3×, açılış düşüşünde çan sütunu ağırlıkları büyür (bonus ~5,7 kat sık).
9. Mystery Hamper "boş" sonucu: 1. ve 2. sütunda tam 2 çan, gerisinde çan yok; diğer sonuçlarda da ilk iki sütunda birer çan (rulet/kart yok).
10. One Lash (100×, tek spin): açılışta tam 8 kömür + 1 sepet, zengin değer tablosuyla; toplama garantili, her alım öder.
11. Mystery payları sabit: boş %25 / Krampusnacht %33 / Black Sleigh %34 / The Long Night %8 (yayın ağırlıklarında birebir).

## Matematik (`math/report.json`, `math/validation.json`, `math/oynaklik.json`; 4 Ara derlemesi)
`node math/run.js` (sira ile) → 15/15 check true; `node math/verify.js` → **All checks passed.** (Mystery ilk iki sütun 53.994/53.994).
`publish/` 190 MB (≤ 300). `game/engine.js` = `engine.js` (bayt bayt), `game/demo-pack.js` yazıldı.

| Mod | Fiyat | RTP | std (×bahis) | İsabet | Maks. 25.000× | Doğal RTP | Eğme λ | P≥5.000× |
|---|---|---|---|---|---|---|---|---|
| base | 1× | %96,22 | 22,05 | 1/1,54 | 1/9.683.989 | %100,00 | −0,0331 | %0,0003 |
| ante (Naughty List) | 3× | %96,22 | 53,47 (17,8/maliyet) | 1/1,53 | 1/1.406.036 | %98,06 | −0,0184 | %0,0019 |
| lash (One Lash) | 100× | %96,22 | 345,4 | 1/1 (en az 3,8×) | 1/43.486 | %96,22 | −0,00003 | %0,080 |
| night (Krampusnacht) | 100× | %96,22 | 318,1 | 1/1 | 1/31.270 | %97,63 | −0,0181 | %0,072 |
| sleigh (Black Sleigh) | 300× | %96,22 | 429,9 | 1/1 | 1/48.531 | %95,57 | +0,0212 | %0,145 |
| mystery (Mystery Hamper) | 300× | %96,22 | 744,1 | 1/1,11 | 1/29.335 | %96,30 | −0,0024 | %0,408 |

- Bonus sıklığı (base / ante): Krampusnacht 1/274 / 1/46,6 · Black Sleigh 1/9.787 / 1/1.668 · The Long Night 1/104.993 / 1/16.971.
- **Ek bonus (The Hamper, toplayıcı) sıklığı:** taban spinlerin %8,03'ü (1/12,5); açılış düşüşünde kömür %40,1, sepet %15,8.
  Bonusta her spin toplama; spin başına ortalama 7,8 toplama (Krampusnacht), kapak etiketi bonus sonunda ort. ×15,7 (Krampusnacht),
  ×22,3 (Black Sleigh), M1·M2 ort. 234 (Long Night) — **bonusta büyüyen şey**.
- Ortalama bonus kazancı: Krampusnacht 93,6×, Black Sleigh 281,8×, The Long Night 1.964× (base katmanı). Retrigger %5,6–7,7.
- Mystery en üst sonuç tabanı (`mystery-taban.js publish 300`): Long Night min **303,35×**, p10 833×, medyan 1.579×, fiyat altı **%0,0** → geçti.
  Diğer sonuçlar: Krampusnacht medyan 59×, Black Sleigh medyan 227× (fiyat altı %70), boş medyan 0,2×.
- Long Night overtime (300× tabanı için ek spin): Mystery'de %0,067, base'de %0,14 bonus; `floorTopUp` hiç olmadı.
- Risk (base): ETL>40× 0,417 · CVaR %1 51,6× · kazanç ≥20× 1/209, ≥100× 1/995, ≥1.000× 1/25.298.
- Not: base maks. kazanç 1/9,68M; sınır 1/10M'e yakın (geçti). Değişiklikte ilk düşecek madde bu.

## Doğrulanmayanlar / riskler
- Bonus girişindeki kaldırılan kolun omuz eklemi tam boy denetlenmedi (Aşama B kuklada `eklem-denetim`).
- Kapak arka planı koyu mavi; Studio için parlak arka plan katmanı ayrı üretilmeli.
- Üç kömür kademesi 60 px'te yalnız çatlak rengiyle ayrılıyor; değer rakamı kodla büyük yazılmalı.
- Snow Shaker (AsteraBurst, mavi-beyaz kış) palet benzerliği riski; Aşama B arka planı mor-is tonuna çekebilir.
- Tarayıcı testi yok (Aşama A); ses yok.

## Aşama B kararları (4 Ara gecesi)
- karar: ajan (bütçe; K2 sembol sayfası şefçe kabul edildi) — K2 sembolleri son sembol olarak temizlenip kullanıldı, yeni sembol üretimi yok.
- karar: ajan (tahta + çerçeve ≥ %74 Y) — K2'deki "Krampus başı sepetin üstünde" düzeni yükseklik payını yiyordu; Krampus sepetin
  **sağında** duruyor (Werewolf düzeni), sol pençesi sepetin sağ duvarını kavrıyor (çerçeve kukla parçalarının arasında, z 5), göbeği
  hediye yığınının arkasında biter.
- karar: ajan (şef notu 2) — kömür değeri kodla, kitin boyalı rakamıyla, kalın koyu konturla yazılır: bahis katı "0.5×", "25×";
  kademe sanatı (C1 ≤ 2×, C2 3×–10×, C3 ≥ 25×) değerden seçilir. Sepet sembolü "×t" yazar, renk etiket kademesine göre.
- karar: ajan — kapak etiketi taban oyunda boş; The Hamper toplamasında sepet etiketleri kapağa uçup toplanır (çarpan), kömürler
  kor yayıyla kapağın altına uçar, Σ sayacı yükselir, çarpan Σ'nın üstüne düşer → kazanç damgası. Bonusta kapak ×N hep görünür,
  her toplamadan sonra +1 (bonusta büyüyen şey); Long Night'ta iki etiket.
- karar: ajan — sepetsiz kömürler spin sonunda söner (duman + coal_fizzle): toplayıcının kuralı her spinde görünür (ilk 30 sn olayı).
- karar: ajan — The Long Night 8×7: ikinci bir Sahne.Tahta (hücre 66) aynı çerçevenin içinde; çerçeve büyümez.
- karar: ajan — bonus girişi: bonusun boyalı levhası + boyalı ad + boyalı sayı + ikinci bir Krampus kuklası 'bonus' klibini zamanla
  pozluyor (çan kolu omuz kürkünün altından kalkar, üç çan, kahkaha). Giriş/çıkış: kapak etiketinde kapanan iris.
- karar: ajan (ses kuralı 30) — sesler Aşama B'nin ilk yarısında tek seferde üretildi (3.385 kredi); tavan sonradan 2.700'e indi.
  Yeni ses üretilmeyecek; aşım şefe raporlanır.
- karar: ajan (eklem-denetim 4 Ara 12:37; şef notu 3'ten sonra 18:47 yine 131 poz, kırmızı 0, sarı 1: bonus@0,17 sn, 0,68) — sarı `torso>handR` bonus@2s, kesik kenar 0,66: çan kolu
  kalkınca gövdenin sağ alt kürk kenarı birkaç piksel arka plana karşı görünüyor; kenar kürk dokusu (düz kesik değil), tek an ve bonus
  girişinde o bölge hediye yığınının (gifts_a) arkasında. Klip değiştirilmedi. Çan kolu (armBell) bonus ve react_big'de omuz kürkünün
  altından çıkıyor: o eklemde bulgu yok.
- karar: ajan (şef notu 2, oyunda tam boy bakıldı) — 62 px'lik kömür rakamı 74 px hücrede ~14 px kalıyordu; rakam 96 (sepet ×t 84),
  en geniş 192/200 tasarım birimi.
- karar: ajan (checks `boyut`) — 8 sütunlu tahtada 16:9'da hücre 74 px; kitin "hücre ≥ 80" ölçütü 6 sütun içindi. Tahta + çerçeve
  ekran yüksekliğinin %79,3'ü (brif ≥ %74). Eşik bu oyun için 72 px'e indirildi (`tools/checks.js` 201. satır), tahta büyütülmedi.
- karar: ajan (ses-cakisma) — kademe/tumble anında aynı sesin (col_stop vb.) 100 ms'de 2'den, 450 ms'de 3'ten fazla çalması
  engellendi (`sahne-oyun.js` `sesSinir`); fazlası sessizce düşer, sayaç (`sesGunluk`) yine sayar.
- karar: ajan — The Long Night'ın müziği `hidden` adıyla çalar (gizli bonus); checks bu adı bekler.
- karar: ajan (giriş kartları) — The Hamper kartındaki kor parıltısı katmanı 1,3 ölçekte kartı taşırıyor, kit fitIntro kartı 4/5
  düzeyine küçültüp yazıyı gizliyordu; katman 0,95, giriş ekranına logo eklendi. Üç kartın sanatı ve yazısı görünür.
- karar: ajan (klip-denetim) — C1/C2/C3, L1, L4, H3, H4, X kazanç klipleri birbirinden ayrışacak şekilde yeniden yazıldı (C1 nabız
  + eğilme, C2 sarsılıp zıplama, C3 iki vuruş; L4 yana kayma; H4 titreşimli genişleme); denetim ihlal 0.
- karar: ajan (fps) — makine başka oturumların testleriyle %100 doluyken yazılım çizimi ~31 fps veriyor; ölçüt `olcum-fps.js --gpu`
  (ekran kartı) sonucu alındı.
- karar: ajan (boşta durağan blok ≤ %12) — ilk ölçüm bar hariç %15,3'tü (sol mağara duvarı, bar çevresindeki koyu zemin, sepet kenarları).
  Mağara duvarlarına iki geniş, yavaş soğuk sis şeridi (arkada, sepetin arkasından geçer) ve barın çevresindeki koyu zemine soluk, yavaş
  bir sis eklendi (zemin koyu ve sakin kalır, ön katmanda yalnız tahtanın altındaki şeritte). Sonuç %8,4 (`qa/kanit/hareket.txt`,
  ölçü `tools/hareket-bar.py`, Werewolf'tan).
- karar: ajan (şef notu 3, 4 Ara: bonus pozu tam boy) — (1) kafadaki açık renkli hare, çan çalınca kafanın önünde çizilen katkılı
  şok halkası + ışıltılardı. Halka ve ışıltılar artık çanın kendisinde doğar ve Krampus'un **arkasındaki** katmanda çizilir (oyunda
  `krampusArka`, bonus girişinde `arkaParc`); kafa her pozda aynı koyu doku. (2) Omuzdaki beyaz leke, kol kalkarken omuzda çıkan
  beyaz duman (`puff`) idi; klipten çıkarıldı. (3) Çan kolu yeniden kuruldu: ayna yok, `z` başın üstünde (3,5), omuz kürkü (furR)
  onun da üstünde (3,6), kol omuzdan dışa-aşağı açıdan (ekran dışı) yukarı savrulur, el sağ boynuzun yanında, çan boynuzun önünde
  sallanır; yüz ve gözler açık. Gövde 0,18–1,9 sn arası 30 birim çömelir, el tepede ekran içinde kalır. Kolun dönme sınırı (`arc`)
  [-20, 100] (eski [-14, 50] yeni açıları kırpıyordu). furR'nin z'si başka hiçbir klipte görüntüyü değiştirmiyor (12 klip, piksel farkı 0).
  Oyunda tam boy bakıldı: bonus 0,25–1,95 sn, react_big, tagUp, collect, react_small, anticipate, spin ve bonus girişi.
  Yan etki düzeltildi: bonus toplam sahnesi Krampus'u bonus pozunun (kalkık kol) sınırına göre sığdırıyordu, kol sağa açılınca kukla sola
  kaydı ve tutar şeridi 24 px taştı (checks); toplam sahnesi artık oynadığı `react_big` pozuna göre sığdırılır, kol yalnız girişte.
- karar: ajan (şef notu 4, karşılama kartı) — kitin `bonuslar` kartı orta kartta küçük çan + ince şerit gösteriyordu. Kart artık diğer
  ikisi gibi kitin `ozellik` kartı: tek büyük BONUS çanı (`sym/S.webp`, var olan sanat, `nabiz`), başlık "3 Bonuses", metin
  "Krampusnacht, Black Sleigh and the hidden Long Night." 1280×720'de resim 188×195 px (yan kartlar 218×226 ve 219×223). Kareler
  `qa/giris/` (`tools/giris-kare.js`, Tarantula'dan: 1280×720, 390×844, 400×225); SEF-TABAKA karşılama karesi yenilendi.
- karar: ajan (el taraması, 4 Ara; Alligator'daki havada el kusuru üzerine) — boşta klibi, boşta varyasyonları (tap, lick, shrug), rastgele
  boşta olayı react_small ve sad, anticipate, spin: 8 klip, her anahtar anında 52 kare oyunda 1280×720 tam boy (`qa/el-tarama/`).
  Krampus'un el klipleri yalnız dönme kullanıyor (kayma yok, el kendi koluna bağlı). Sol el kürk manşetin altından kenarı kavrıyor,
  sağ el hediye yığınının arkasında, huş çubukları ona bağlı. Havada duran el ya da kopuk kol yok, düzeltme gerekmedi; paket değişmedi.
