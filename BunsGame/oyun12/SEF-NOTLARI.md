# BG36 Chameleon Showcase — şef notları (Aşama A, 4 Aralık 2026 gecesi)

- Klasör: `asteraworks/BunsGame/oyun12`. Şablon `studio-kit/kits/sablon-oyun`'dan kopyalandı.
- `tools/ayar.json`: port 8910, marka buns, slug `chameleon-showcase`. 8910–8919 netstat ile boş bulundu.
- Konsept: `orkestra/k1-4aralik/K1-SLOT.md` BG36-A. Sayılar yalnız `math/report.json` ve `math/validation.json`'dan alındı.
- Tarayıcı kullanılmadı (Aşama A'da gerek olmadı). Ses yok. Commit/push yok. Studio'ya dokunulmadı.

## Kararlar (karar: ajan)
1. **Wild yalnız dilden gelir.**
   - Düşen WILD sembolü yok.
   - Her spinde dil 0–3 mücevheri yalar, yaladığı hücre WILD olur. Base'de %13 spin.
   - Gerekçe: konseptin "imza olay ~1/7 spin" maddesi ve "maskot tahtaya müdahale eder" kuralı (ORTAK-4aralik §24, ilk 30 saniye).
   - Dilin sayısı ve yeri kendi tablosundan çekilir; mücevherlere bakmaz. Yalnız boş mücevher hücresini seçer (siren, elmas ya da WILD olmayan).
   - Dürüstlük: verify, dilin oranını, WILD sayısını ve sütunlara eşit dağılımı tabloya karşı ölçer.
2. **WILD her koşuyu ×2 yapar, çarpımlar birbiriyle çarpılır** (iki WILD ×4, üç ×8).
   - Yalnız WILD'lardan oluşan 3+ dizi Crown gibi öder; iki ucunda mücevher olmamalıdır.
   - Gerekçe: "küçük taban × büyük çarpan" ürün kuralı.
3. **Ödemeler ölçeklendi.**
   - En küçük 3'lü 0,45×, en büyük 7'li Crown 88×.
   - Ödeme konseptteki 0,3×'ten büyük. Satır+sütun koşusu 7×5'te seyrek oluşuyor; base isabeti %35'in üstünde tutmak ve taban RTP'yi kurmak için gerekti.
4. **Smash Round (hold & win, ek bonus):**
   - 6+ elmasla açılır, 3 yeniden dönüş vardır.
   - Dolan sütun başına alarm basamakları: ×1, ×2, ×3, ×5, ×10, ×15, ×25, ×50.
   - 35 elmas dolarsa Crown Jewel +1.000× eklenir (alarmdan önce).
   - Konsept ×2/×3/×5 diyordu. Merdiven ×50'ye uzatıldı, çünkü One Smash ve base'de 5.000× doğal yoldan ancak böyle ulaşılabiliyor.
   - Elmas değerleri 0,5×–500×.
5. **One Smash 70×, 10 elmas, alarm ×2'den başlar, dil yok.**
   - Konsept 60× ve 8 elmas diyordu.
   - 10 elmas ve "buy" değer tablosu (en küçük elmas 1×) ile en küçük alım tasarım gereği ≥ 10 × 1× × alarm ×2 = 20× olur. Bu, fiyatın %20'si olan 14×'ün üstündedir. verify her alımı ≥ %20 fiyat olarak denetler.
   - 8 elmas ayrıca ölçülmedi.
   - Fiyat RTP'den çıktı.
6. **Crown Room'un içinde Smash Round yok.**
   - Bedava spinlerde elmas düşmez.
   - Crown Room'un büyüyen şeyi **alarm zili**: her yeni WILD zili bir basamak çalar (×1 → ×250), zil hiç düşmez ve her kazancı çarpar.
   - Gerekçe: konseptin "her kilit turu alarm 2'den başlar" maddesi bonusu Smash'e bağlıyordu. Bonusta Smash ile bedava spinin iç içe geçmesi bir kitapta iki zamanlı akış demek. Sahne ve std için ayrı tutmak daha sade.
   - ORTAK-4aralik §24 karşılanıyor: Lights Out'ta yapışkan WILD, Crown Room'da biriken zil, Blue Heart'ta ikisi birden. Üçünde de yeniden tetikleme var (2+ siren → +3, en çok 25).
7. **Blue Heart (gizli, satılmaz): açılışta 100× ödül + 3 yapışkan WILD + zil ×2.**
   - Her yeni WILD hem yapışır hem zili çalar.
   - Konsept "vitrin 7×6, her spinde kilit turu" diyordu. Tahta boyu değişse sahne ve kabuk iki düzen ister; her spinde kilit turu da kitap boyunu şişirir.
   - Taban: Blue Heart Mystery fiyatının (109×) altında kalırsa fark `floor` olayıyla gösterilerek tamamlanır. Ölçülen en kötü sonuç fiyatın üstünde, bkz. report `blueFloorShare`.
8. **Mystery Case 109×, paylar %57 Lights Out / %35 Crown Room / %8 Blue Heart, boş yok.**
   - 1. ve 2. sütunda siren her zaman görünür.
   - Pay seçimi: en üst sonucun (Blue Heart) p10'u fiyatın 1,5 katını geçmeli ve RTP doğal kalmalı.
   - Fiyat tam ölçümden çıktı. Küçük denemede (scale 0,03) 104 seçilmişti. Tam derlemede sonuç ortalaması 105,2× çıktı (doğal %101,2, eğme −0,078), bu yüzden 109'a çıkarıldı (doğal ≈ %96,5).
   - Blue Heart'ın ölçülen en küçük sonucu her modda 109×'un üstünde (en küçüğü base'de 109,3×). Bu yüzden taban 109'a çıkınca hiçbir kitap değişmedi. Son yayın dosyaları tek bir tam derlemeden gelir (`--merge` index.json'daki fiyatı güncellemediği için kullanılmadı).
9. **Fiyatlar:**
   - Inside Job 2× (siren tablosu daha sık).
   - Lights Out 29× (30'da doğal %94,6, eğme 0,034'tü), Crown Room 93×.
   - Hepsi doğal RTP'yi %96,69'a yakın tutacak şekilde seçildi; eğme |λ| ≤ 0,03 hedefi.
10. **Aynı turda Smash ve bonus.** 6+ elmas ve 3+ siren birlikte düşerse önce Smash Round oynar, sonra bonus.
11. **K2 rötuşu.** Stil karesinde sarkan ip ve ilmik silindi, çünkü kumar oyununda yanlış çağrışım yapıyor. Orijinali `art/gen/raw/k2_v1.png`.
12. **WILD sembolündeki silindir şapka.** Sahnedeki maskotta yok. Aşama B'ye öneri: şapkasız WILD (tek beden, tek kostüm).

## Aşama B'nin bilmesi gerekenler
- Olaylar `math/OLAYLAR.md`, ekran akışı `TASARIM.md`.
- Sanat istemleri `art/gen/istem/`. Kalan görsel bütçesi 1,64 $ (oyun tavanı 1,85 $, Aşama A 0,2108 $ harcadı).
- `math/run.js` ağır iştir, `node orkestra/sira.js` ile koşulur. Sonra `node math/verify.js` çalışır, ardından `node math/oynaklik.js`.

## Aşama B kararları (4 Aralık 2026)
Hepsi "karar: ajan".
1. **Yerleşim (yatay):** hücre 104, vitrin çerçevesi 0,5 ölçekte 768×635 (iç cam 728×520). Logo solda, bukalemun vitrinin sağında yerde, tam boy ayakta. Blok kutusu 1330×646, serbest alana sığdırılır. Böylece çerçeve 720p'de yüksekliğin yaklaşık %83'ü olur.
2. **Yerleşim (dikey):** bukalemun vitrinin üst çerçevesinin üstünde durur, logo sol üstte.
3. **Maskot:** şapka hiçbir yerde yok (WILD sembolü şapkasız `sym/W`, sahne maskotu, kapak). Maske ve kırmızı papyon kapaktaki gibi.
   - Alt beden (siyah pantolon, frak kuyrukları, beyaz manşetli yeşil ayaklar) ayrı üretildi: `maskot_v2`, 0,07 $.
   - Kollar resimdeki boyun 0,62'si, eller 0,66'sı. Her uzuv bir üstteki kostüm kenarının altından çıkar.
4. **Koddan çizilenler:**
   - Dil tek eğridir: ağızdan çıkar, kalınlığı uca doğru incelir, uçta boyalı yapışkan top var. Hiçbir yerde parça parça değil.
   - Kuyruk tek eğridir: frak kuyruğunun altından çıkar, yerde kıvrılır, çizgileri var.
   - Göz bebekleri ve göz kapakları da koddan. İki göz ayrı ayrı gezer (bukalemun), hedefe kilitlenir, ayrı ayrı kırpar.
5. **İlk 30 saniye:**
   - Karşılama ekranının ilk kartı Smash Round.
   - Açılıştan 3 sn sonra ve boşta her 14 sn'de bukalemun dilini vitrinin camına atar. Bu yalnız süs, tahtada bir şey değişmez.
   - Arka planda 3 lazer sürekli, büyük ve yavaş tarar; Lights Out ve Inside Job'ta 5 lazer olur. Gece bekçisinin feneri 6–12 sn arayla duvardan geçer, kamera döner.
6. **Smash Round sahnesi (saniye saniye TASARIM §4.2):**
   - Çekiç bukalemunun sol yumruğunda belirir, kol başın arkasına kalkar, 0,66 sn'de cama iner.
   - Cam çatlağı koddan çizilir; boyalı cam kırıkları (`esya/cam`) saçılır.
   - Taşlar düşüp boşalır. Solda SMASH ROUND paneli var: 3 lamba ve alarm çarpanı.
   - Dolan her sütunun lambası yanar. Elmaslar panele uçar, toplam × alarm sayılır.
7. **Bonus giriş sahneleri oyunun kendisidir** (`oyun.bonusGiris`): boyalı levha, boyalı ad, sayım ve rolündeki kukla.
   - Lights Out: ipten iner.
   - Crown Room: zil sallanarak iner.
   - Blue Heart: kalp kasadan süzülür.
   - Bonus toplamı aynı levhanın üstünde kitin boyalı TOTAL WIN başlığıyla gösterilir.
8. **Kit 0.4.0 girişi:** kartlar Smash Round (elmas + çekiç katmanları) + bonuslar + maks. Alım kartlarında hareketli amblemler var:
   - Inside Job: siren titrer.
   - One Smash: elmas + çekiç.
   - Lights Out: fener salınır.
   - Crown Room: taç + zil.
   - Mystery Case: çanta yüzer.
9. **Popout testi oyunun kendisinde** (karar: ajan): kitin `kabuk-test.js popout` grubu kitin deneme oyununu ölçer ve çıktısını
   `studio-kit/kits/ui-core/qa/`'ya yazar (kit klasörüne yazmak yasak). Yerine `tools/popout-oyun.js` kitin aynı ölçüm işlevini
   (`__popOlc`) bu oyunun uzun metinleriyle 8 boyutta koşar (400×225 ve 640×360 dahil). 320×180 ve 225×400'de iki uzun kural paragrafı
   kaydırma kutusuna sığmıyordu; Smash Round ve Blue Heart metinleri kısa paragraflara bölündü.
10. **Düz kazanç kabuğa bir kez bildirilir** (karar: ajan): çarpansız kazançta `hooks.win` yalnız başta; çarpanlı koşuda sayım boyunca.
11. **Boşta durağan blok %39,8 → %6,1** (karar: ajan; brif ≤ %12, `qa/kanit/hareket.txt`): kanıt ölçümü tahtanın ve sol duvarın
    durduğunu gösterdi. Her sembolün boş klibine yavaş nefes (%2,5, klip süresinde; Heart'ın kalp atışı bunun üstünde), duvar 26 sn'de
    %3,5 itilir ve yavaşça kayar (31/23 sn, %4 taşma kenarı gizler), logo 2,9 sn'de nefes alır, vitrin çerçevesinin ışığı 2,7 sn'de
    hafifçe kabarır. Lazerler aynı kaldı. Ölçüm: 4 sn'de hiç kıpırdamayan blok %9,5, en kötü 1 sn %10,4 (bar dışı %6,1).
12. **Şef tabakası** `tools/tabaka.js`: büyük kazanç kartı `?hizli=1`'de aynı karede kapanıyordu (test içinde kart çekilene kadar
    açık tutulur); 07b karesini yutan satır içi yorum düzeltildi; telefon karesi dokunma emülasyonsuz (karar: ajan).
13. **Karşılama ekranı orta kartı** (koordinatör, 4 Ara): kitin `bonuslar` kartı üç geniş bonus plakasını yan yana dizip kartın ~%15'i
    kadar ince bir şerit yapıyordu (Studio'da da). Kart artık diğer ikisi gibi tek büyük resim: BONUS sireni (`sym/B_k2.webp`, var olan
    sanat, `nabiz` hareketi), başlık "3 Bonuses", metin "Lights Out, Crown Room and the hidden Blue Heart." 1280×720'de resim
    188×189 px (yan kartlar 170×156 ve 218×209). Kareler `qa/giris/` (`tools/giris-kare.js`: 1280×720, 390×844, 400×225).
