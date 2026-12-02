# BG30 Octopus Underhand — şef notları

## K2 (2 Aralık 2026, K2 ajanı)
- karar: ajan (tahta zemini) — bordo yalnız deri **ray** (çerçeve); sembollerin oturduğu çuha çok koyu şarap-siyahı (V ≈ 37/255). Brifin "zemin koyu düz" şartı.
- karar: ajan (kompozisyon) — maskot sağ üst köşeye tutunur; Eye Owe You'nun "ortada üstten bakan baş" kompozisyonu tekrarlanmasın.
- karar: ajan (ölçüm) — model karesi çerçeveyi %75,6 Y ve hafif perspektifle çizdi; ölçüm kodla dizilmiş `k2-dizilim.png`'de (%80,8 Y, merkez %50, hücre 100).
- karar: ajan (sembol) — 4 yüksek (istiridye-inci, fiş kulesi, derringer, para tomarı) + 10 J Q K A kart renkli + WILD as kartı (×N rozet) + BONUS zar; 12. parça kart sırtı (as çevirme için).
- karar: ajan (arka plan) — oyunda 3 px bulanık (dizilimde öyle ölçüldü); yine de ayrıntı oranı 0,82 (hedef ~0,5): sahne ajanı duvar kâğıdı çizgilerini kısabilir.
- Şefe soru (karar şefin): "Octo…" köklü 10 canlı ad var (Octo Heist, Octo Plunder, Octo's Lair, Octo Splash…), ayrıca "Riverboat Deal" ve "Card Shark". "Octopus" tam kelime 0. Ad değişmedi.
- Harcama 0,3045 $ / 0,45 (7 çağrı). Oyunun görsel tavanından kalan ~1,55 $.
- Kapak: `art/k2/kapak-izgara.jpg` sahibe gösterilecek; anahtar dosyası açılmadı.

## Şef K2 kabulü (2 Aralık 2026; sahip "kararlar sizde", karar: şef)
Kabul, **şartlı**. `orkestra/kanit02/BG30-k2.jpg` gözle görüldü: k2-kare hedef aileye ait (kollar masayı sarıyor, yenden WILD kayıyor),
kapak tutan kümeye yakın (tavırlı krupiye, puro, monokl). Ad kalıyor (Octopus tam kelime 0 canlı oyunda).
Şartlar: (1) **Dizilimdeki gibi "köşede duran maskot" olmaz**: oyunda en az 3 kol masanın deri rayını sürekli sarar (boşta kıvrılır,
vantuzlar raya yapışır), hat kolu kazanan hat boyunca tahtanın üstünden uzanıp WILD'ı bırakır; gövde rayın arkasından yükselir.
(2) Tahta harf baskın görünmesin: yüksek semboller (istiridye-inci, fiş, derringer, para destesi) harflerden daha büyük ve parlak, sıklıkları
makul. (3) Arka plan çizgili duvar kâğıdının ayrıntısını azalt, tahtadan sakin kalsın. (4) Kollar kesme parça zinciri, mesh bükme yok.

## Matematik (2 Aralık 2026, matematik ajanı; ayrıntı `math/DURUM.md`, olaylar `math/OLAYLAR.md`)
- karar: ajan (as zamanlaması) — aslar taşlar indikten sonra yenden gelir; sayı, hücre (2–6. makara) ve çarpan kendi tablolarından,
  tahtaya bakmaz (dürüst, `verify` ölçer). Kol yolu `sleeve.aces[].line`: asın içinde olduğu en iyi kazanan hat, yoksa asın satırı.
  "Kazanan hat boyunca kol" sahnede okunur; as hattı seçerek düşmez (o, tahtaya bakan gizli hile olurdu).
- karar: ajan (aynı hatta aslar çarpılır, K1) — tabanda as çarpanı en çok ×25 (×2 %65); büyük çarpımlar (×250+) birden çok asın
  çarpımından ve bonuslardan gelir. Taban std ≤ 7,5 için tabandaki ×50–×500 aslar kaldırıldı (ön ölçüm `math/olc.js`: ×100'e kadar as tablosuyla doğal taban std 8,65, ×25 ile 6,86).
- karar: ajan (bonuslar) — Riverboat Night 10 spin, aslar yapışkan (×2; çok nadir ×10–×100) · All Eight Arms **8 spin**, her spin 8 as
  (adıyla uyumlu; ×2, çok nadir büyük) · Stacked Deck (gizli) 10 spin, **2. ve 3. makara tam as açılır**, aslar kalır, yeni as komşusunu
  ×2 (en çok ×8). K1'deki "rastgele yapışkan aslar + komşu katlama" ölçüldü: dağılım ikiye bölünüyordu (yarısı taban altında, %4'ü 5.000×);
  açılışta tam as sütunları her spini kazandırır, en üst sonuç düzgünleşti (doğal en düşük > Mystery fiyatı).
- karar: ajan (fiyatlar ve paylar) — Marked Cards 2× · Ace Up 100× (tek spin, 2.–3. makara tam as, her alım öder) · Riverboat Night 32× ·
  All Eight Arms 145× · Mystery Deck 175×, paylar Riverboat %50 / Arms %35 / Stacked %15 (boş yok). Fiyatlar bonus ortalamalarından
  (doğal RTP ≈ %96,7 olsun diye). Stacked Deck tabanı = Mystery fiyatı (kural; `floor` olayı).
- karar: ajan (ad) — mod anahtarları `base, ante, aceup, river, arms, mystery`; etiketler Base game, Marked Cards, Ace Up, Riverboat Night,
  All Eight Arms, Mystery Deck; gizli Stacked Deck. Yasak kelime yok ("Stacked" ≠ "stake").
- Not (sahne/sanat): düşük semboller arasında harf **A** var, WILD da **as kartı**; karışmasın diye WILD kartında ×N rozeti ve kart sırtı
  çevirme şart. Şef karar verirse `A` harfi oyunda kalabilir (matematik etkilenmez, yalnız görsel).

## Son sanat (2 Aralık 2026, sanat ajanı) — ayrıntı `art/SANAT-DURUM.md`, ölçüler `game/assets/art/parcalar.json`
- karar: ajan (sembol) — K2 sembol seti aynen (stil kilitli); clam, WILD, BONUS ek parça sayfasından **parçalı rig** (kapak/inci, rozetsiz kart + boş rozet, iki zar + şerit). WILD rozetinin ortası boş: ×N rakamını kod yazar (çarpan değişken).
- karar: ajan (şart 2) — yüksekler hücrenin %93'ü, harfler %85'i ve ×0,94 parlaklık; harfler tahtada baskın görünmesin.
- karar: ajan (şart 1, maskot yeri) — gövde rayın arkasına alınmadı: tahtanın üst rayı ekranın %2,5'inde başladığı için rayın arkasından yükselen gövdenin yüzü kalmıyor. Gövde sağ üst köşede rayın yanında, 3 ön kol rayı sarar (üst, sağ, sağ alt), hat kolu sağ rayın **altından** çıkar. Katman: arka kollar < tahta < hat kolu < ray < ön kollar < gövde+baş (kol kökleri yelek eteğinin altında kalsın diye gövde en önde).
- karar: ajan (kol) — kollar için sabit kalınlıklı "tüp" segmentleri (kolT) üretildi: düz çizilmiş dokunacın kalın kısmı bir kez, çevrimdışı düzleştirildi (sütun başına dikey yeniden örnekleme, en çok ~1,6×); oyunda her parça katı, sivrilme segment ölçeğiyle. Sivrilen kolA tek başına 750 px hat kolu için çok inceliyordu.
- karar: ajan (arka plan, şart 3) — duvar yeniden üretildi: geniş soluk çizgiler, avize ve perde ayrı katman, lomboz camları şeffaf delik (arkasında kayan nehir + vapur/yayın balığı/martı). Kenar yoğunluğu K2 duvarına göre %20 düşük (2,27 → 1,82).
- karar: ajan (kapak) — fg-3x4 yüksekliğe göre sığdırıldı (baş üstte %3,6 pay, yanlarda ~%2 şeffaf boşluk); genişliğe göre sığdırmak başı kesiyordu. Gradyan 3:4 `#661317`.
- Harcama: son sanat 0,5211 $ (11 çağrı) + K2 0,3045 $ = 0,8256 $ / 1,85.

## Şef sanat bakışı (2 Ara, BG30-sanat.jpg) — kabul, birleştirmeye iki ZORUNLU not
- Semboller, logo, bonus amblemleri, kapak: kabul (net, ayrı renk, 60 px şeritte okunuyor).
- ZORUNLU 1: Kollarda segment ekleri koyu halka gibi görünüyor ("sosis/tırtıl zinciri"). Oyunda kol **tek parça, kesintisiz** görünmeli:
  ya ekleri daha çok bindir (konturlu uç bir sonrakinin kesiğini ve konturunu tamamen örtsün), ya da kolu kodla çiz (kalın koyu kontur +
  turuncu dolgu + açık şerit + vantuz damgaları, spline boyunca; resim bükme değil). Tam boyda bakıp `kanit02/BG30-maskot.jpg`'ye koy.
- ZORUNLU 2: Hat kolu boşta tahtanın üstünde durmaz (önizlemede 2.–3. satırdaki sembolleri örtüyor). Yalnız hat kazancında kazanan hat
  boyunca uzanır, sonra geri çekilir; sembollerin yüzünü kazanç sunumu dışında örtmez. Boşta kollar yalnız rayı sarar.
- Not: gövdenin rayın yanında durması kabul (karar: ajan, gerekçe yazılı). Maskot oyunda tam boy görülmeden kanıt geçmez.

## Birleştirme (2 Aralık 2026, birleştirme ajanı)
- karar: ajan (kollar, ZORUNLU 1) — kollar resim parçası değil, **kodla çizilir**: spline boyunca koyu kontur + turuncu dolgu + alt gölge şeridi + açık şerit + vantuz damgaları (`sahne-oyun.js` `kolCiz`). Renkler kolA resminden örneklendi. `art/.../maskot/kol` tüp segmentleri oyunda kullanılmıyor (pakete girmez). Yalnız kol uçları boyanmış: kart tutan uç (`uc_kart`), fiş tutan uç (`uc_fis`), hat kolunun gömlek yeni (`uc_yen`).
- karar: ajan (kollar, ZORUNLU 2) — boşta 5 kol: 3 ön kol rayı sarar (üst ray, sağ ray, alt ray; uçları kıvrık, her kare yeniden çizilir), 2 arka kol (kart, fiş) perdenin önünde salınır. Hat kolu yalnız as dağıtırken ve kazanan as hattını süpürürken çıkar, sonra geri çekilip silinir (`checks kollar`: boşta ve tur sonunda hat kolu 0).
- karar: ajan (avize) — yatayda avize gizli (logo/lombozla çakışıyordu); yerine duvarda gezen yumuşak lamba ışığı. Dikeyde avize masanın üstünde sallanır.
- karar: ajan (mod amblemleri) — Marked Cards = BONUS zar sembolü, Mystery Deck = kart sırtı (ikisi için ayrı amblem çizilmedi; görsel bütçesi harcanmadı), Ace Up / Riverboat Night / All Eight Arms / Stacked Deck = kendi bonus resimleri.
- karar: ajan (bonus geçişi) — boyanmış kırmızı perde (`sahne/perde.webp`) yatay kapanıp açılır; bonus türüne göre duvar/nehir tonu değişir (Riverboat Night gece mavisi).
- karar: ajan (sosyal ad) — "Cash Roll" sosyal modda "Banknote Roll" (cash yasaklı kelime). Diğer adlar iki modda aynı.
- karar: ajan (Mystery sayımı) — açılış spininde her zar makarası durunca zarın üstüne "#n" yazılır (n = o ana kadar düşen zar); 2 zar ekranda olunca kalan makaralar kitaptaki `anticipation` ile yavaşlar; kart/rulet yok, `hooks.mystery` çağrılmaz.
- karar: ajan (klip denetimi) — C/K/R kazanç kliplerine belirgin hazırlık (önce çök, sonra büyük eylem), S kazancı "zarlar havada döner" olarak yeniden yazıldı (P ile benzerlik 0,906 → eşik altı), R kazancı yatay sıkışma (C ile ayrışsın). `klip-denetim` ihlal 0.
- karar: ajan (maskot hareketi, koordinatör notu "yalnız yüz değişiyordu") — boşta: gövde nefesi `govde sy 0,05`, baş `y -9` gecikmeli; boşta klibinde bütün figür yavaş salınır (`$root x ±16, y +22, rot ±1,2°`, 4,2 sn). Tepkiler artık bütün gövdeyle: react_big önce yükselir, sonra tahtaya doğru eğilip çöker ve oturur (yukarı zıplama yatayda vizörü pencerenin üstünden kesiyordu, bu yüzden aşağı); react_small tahtaya doğru eğilir; bonus iki aşağı sekme. Yanal kayma kit sınırı (%5) yüzünden eğilme küçük, hareketin çoğu dikey. Düz kazanan hatta (as çarpanı yok) hat kolu kazanan hattın son hücresine uzanıp dokunur ve geri çekilir (`isaret`). Ölçüm (`node tools/kanit02.js`, tasarım px, gövde noktası): boşta gövde 16×10, baş 21×16 (±8/±5, ±10/±8); react_big gövde 62, baş 79 dikey; kazanç turunda hat kolu 5 kez, en uzun 895 px; maskot bölgesinde kareler arası değişen piksel %19–34. `klip-denetim` ihlal 0.
