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

## Gece düzeltmesi (2 Aralık 2026 gecesi, `DUZELTME-2aralik-gece.md`, v0.2.0)
- karar: ajan (kit) — `kit-kur.js buns --tam --ikinci yok` ile ui-core 0.3.1 + buns 3.2.2; kit kopyasına elle yazılmadı.
- karar: ajan (bonus girişleri) — her bonusun kendi tam ekran sahnesi (`sahne-oyun.js` §5, `GIRIS` tablosu): boyanmış sahne levhası
  (`assets/art/giris/<tür>.webp`), boyanmış ad (`ad_<tür>.webp`), boyanmış rakam atlası (`rakam.webp/json`) + FREE SPINS; krupiye ikinci bir
  kukla olarak rolünde. Riverboat Night (2,6 sn): ay, vapur, ateş böcekleri, korna; kart kolu kartı ada fırlatır. All Eight Arms (2,45 sn):
  spot ışığı, sekiz kol yıldız gibi açılır, uçlarda kart, ad çarpar + şok halkası. Stacked Deck (2,7 sn): lamba, kol kuleye vurur, kart
  fıskiyesi, sarsıntı, altın ad kuleden yükselir. Süre fonksiyonu saf (`poz(g,t)`), `ctx.hizli` son kareye, `ctx.atla` sona atlar,
  son kare tutulur; `bonusGirisBitti` 0,4 sn itme + solma, sonra perde 0,55 sn açılır. Krupiye ve sayaç kitin barının üstündeki
  serbest alana göre yerleşir (bar sahnenin üstünde kalır, kit davranışı). Sosyal modda yasak kelime yok, ayrı ad gerekmedi.
- karar: ajan (kazanç hatları) — `sondur()`: spin bitince 0,45 sn hepsi birlikte, sonra (hat >1 ve hat başına ≥0,2 sn kalıyorsa) tek tur
  hat hat (≤0,4 sn/hat, diğerleri karartılı), sonra karartma kalkar, iz/etiketler 0,35 sn'de söner, `kazancTemizle`. Toplam ~2 sn;
  turbo/hızlı/otomatikte ×0,55. Bonus spinlerinde ve retrigger'da da aynı. Yeni spin, tetikleme ve bonus çıkışı süren söndürmeyi iptal eder.
- karar: ajan (hat kolu kökü) — hat kolu artık sabit noktadan değil krupiyenin sol kol kökünden (`M.nokta('kokL')`) çıkar; kol her an gövdeye bağlı.
- karar: ajan (Mystery karartma) — `karartRenk 0xa6a6ae` (çarpımsal ≈ %35 kararma), sütun başına beklenti ekini 0,7 sn (turbo 0,35).
- Harcama: giriş sanatı 7 çağrı 0,1675 $ → toplam 0,9930 $ / 1,85. ElevenLabs yeni harcama 0 (mevcut sesler: count_tick, bonus sesleri).
- karar: ajan (görsel denetim, kendi kontrolüm) — fiş kolu indirildi ve ucu başın yanında yukarı bakar (react_big'de fiş ekranın üstünden taşıyordu);
  kart kolu 20 px sola (sad'de kartlar sağ kenara taşıyordu); All Eight Arms girişinde kollar başlangıçta gövdenin altında 8 bacak gibi durur
  (ilk karede kolsuz gövde vardı). Telefonda (390×844) giriş sahnelerinde kol uçları kit barının arkasına iner, gövde barın üstünde kalır:
  sahne barın altında devam ettiği için bırakıldı (denetçiye açık nokta).
- karar: ajan (Mystery, şef notu) — matematik ajanının "ilk iki makarada ≥2 BONUS" değişikliğinden sonra sahne kodu değişmedi (beklenti kitaptan
  gelir); kanıt ve tam checks yeniden alındı.

## Bağımsız görsel denetim turu (2 Aralık 2026 gece, `orkestra/kanit03/BG30/denetim/DENETIM.md`, 12 kırmızı)
- karar: ajan (8 kol, iki boyutta aynı figür) — boşta kollar 8: 3 ön kol (ray/tahta), kart eli, perde bağına sarılan kol, 3 bacak
  (yatayda güverteye basar, dikeyde üst rayın arkasına iner). Kart eli artık kolun kendi ucu: kol geri dönmeden incelir, son parçanın
  yönüne bakar, manşet ağzı kol ucu genişliğinde (`w1×1,08`), yön sola dönünce kartlar yine üstte kalır. Fiş kolu (başın arkasındaki damalı
  yama) kaldırıldı, yerine perde bağına kıvrılan kol. Dikeyde dar ekran yüzünden kart eli solda (yatayda sağda); parçalar aynı.
- karar: ajan (girişler) — her sahnede krupiye zemine basar (`zemin` plaka oranı, `girisBacak`), kalkan kollar eteğin altından önce aşağı
  çıkıp sonra yön değiştirir (`girisUzan`), kol uçları başlığın/sayacın altında kalır (`yaziAlti`), dikeyde ekran içinde kesilir.
  All Eight Arms: 6 yelpaze kolu ayrı açılarla (4 kart eli, 2 kıvrım) + 2 bacak = 8. Stacked Deck: masada 3 bacak, vuran kol eteğin
  altından çıkar, fiş eli ekran içinde; başlık sola, krupiye sağa.
- karar: ajan (kazanç hattı) — söndürme 1,7 sn'de biter (kural ~2 sn); kırpım ve kanıt aracına +2 sn karesi ve parlaklık ölçümü eklendi.
- karar: ajan (küçükler) — Mystery sayı rozeti BONUS şeridinden hücrenin sağ üst köşesine; dikey lomboz yuvarlak maskeli; dikey perde ve
  avize ekranın üstünden iner; dikeyde tahta bara yaklaştırıldı (boş bant yukarı, duvara); logo küçüldü (lombozun üstüne daha az biner,
  tam ayrılmadı: duvar resminde lombozun üstünde yer yok). Kit rozeti ("MYSTERY DECK ON" yarı saydam) `orkestra/istekler-kit.md`'ye yazıldı.
- Kırpım aracı: LISTE yalnız var olan dosyaları yazar, duvar ışığı kırpımı kaldırıldı (kenarı olmayan yumuşak ışık; tam karede).
- Harcama: bu turda görsel üretim yok (0,9930 $ / 1,85), ElevenLabs 0.
- karar: ajan (şef DENETIM-DONGUSU, kökten) — giriş sahnelerinde her kol ve ucundaki el, ekranın sol/sağ/üst kenarının içinde kalır:
  `ekranIci()` kolu kökü yönünde orantılı kısaltır (şekil aynı, elin kutusu dahil); tek kural, bütün sahneler. Ölçüm her oyun karesinde,
  iki boyutta (`tools/kirpim.js` → LISTE "Bonus intros", `tools/prova.js`). Öncesi 390×844: arms sol 92 / sağ 91 px, stacked sol 137 px taşma.
- karar: ajan (para tutarlılığı) — oyunun kendi çarpan tutarı (`carpanSay`) sayarken bar WIN/TOTAL her karede aynı değeri alır
  (`hooks.win` sayı her değiştikçe); kit ui-core 0.3.2'nin kart–bar kuralının oyundaki karşılığı.

## Görsel denetim 2. tur (2 Aralık 2026 gece, `orkestra/kanit03/BG30/denetim2/DENETIM.md`, 9 kırmızı) + kit 0.3.3 toplam sahnesi
- karar: şef (yol) — River ve Stacked krupiyesi için kol sayıp parça eklemek bırakıldı: figür tek parça boyandı (8 uzuv, hepsi gövdeden,
  puro ağızda; `art/gen/istem/krupiye_*.txt`, `art/krupiye-kes.py`), sonra kesim düşünüldü. Stacked'de etek kenarından kesip üst gövdeyi
  eğdirmek denendi: köşelerde bacak kökleri ve düz deri yaması göründü; bu yüzden hiçbir uzuv ayrı oynamaz, figür ayaklarından uzar/basılır
  (vuruşta yumruk kulenin tepesine iner; yer ve ölçek bu temastan hesaplanır, dar ekranda krupiye masada geriye çekilir). All Eight Arms
  kuklası kaldı (8 kolu geçti). Stacked ilk üretim 7 uzuvlu çıktı, atıldı (`raw/krupiye_stacked_v1-7kol.png`).
- karar: ajan (K1 Mystery/hat kolu) — tahtaya uzanan kol artık 9./10. uzuv değil: krupiyenin 3 ön kolundan biri (havuz); uzanırken o boşta
  kol çizilmez, hat kolu aynı kökten aynı katmanda çıkar; aynı anda en çok 3 kol, kalan aslar sırayla (sırada bekleyen %30 hızlı). checks:
  her karede çizilen uzuv ≤ 8.
- karar: ajan (K2/K8 kol çizimi, kök) — kol tek çokgen yerine her parça ayrı dışbükey parça (segment yamuğu + eklem kaması): keskin bükümde
  çokgen kendini kesip üçgenleyici dev üçgen dolduruyordu (telefonda turuncu "yelken", bacak dirseğinde koyu üçgen). Dikeyde hat kolu üst
  rayın üstünden sağ raya iner (yatay koordinatlı nokta kalmadı).
- karar: ajan (K3) — karartma rengi 0xbbbbc2 (~%27), Mystery mor ışığı güç 0,07 / vinyet 0,16: birlikte ~%30. Kırpım aracı hücre başına
  ölçer (aynı kare, tahta tonları ve mor ışık kapalı = 1,000), spin sonu ve +2 sn kareleri dahil.
  Kök neden (3 Ara): Mystery spininde makaralar durunca sleeve + hat kazancı gelir, ardından bonus; `sondur()` hiç çağrılmadığından
  kaybeden hücreler kol süpürmesi, sayım ve perdeye kadar (~6 sn+) kararık kalıyordu. Şimdi bonus geliyorsa hat kazancı parlak tahtada
  çizilir (`win`), zarlar kutlanırken kalan karartma ve mor ışık kalkar (`fsTrigger`). Ölçüm: spin sırasında kitin beklenti karartması
  ort. %21–27 (en koyu hücre %32); +2 sn'de karartma tonu 0. Ölçüm referansı yalnız karartma ailesi tonları kaldırır (gri-mavi).
- karar: ajan (K4) — Mystery sayı damgası tamamen kendi hücresinin içinde (r 0,17 hücre, tepe hücre içinde ~4 px; ray üst sırayı örtüyordu).
- karar: ajan (K5) — "O" ağız açılınca puro ağız köşesine kayar (`react_big`, `bonus` klipleri, puro x −48 / y +5 ağızla aynı anahtarlarda).
- karar: ajan (K9) — dikeyde avize gösterilmez (perde örtüyor, logo/lomboz yüzünden boş duvar yok).
- karar: ajan (0.3.3 toplam sahnesi) — `oyun.sayimSahnesi`: o bonusun giriş sahnesi son karesinde tutulur (plaka, krupiye yanda, boyalı
  TOTAL WIN, `ad_toplam`), tutar satırı `ctx.yer` (yatay 0,44, dikey 0,27), arkasında yumuşak koyu bant; sınırda başlık yok (kit MAX WIN
  yazar), krupiyenin arkasında altın ışınlar; girişte ve sayım bitince krupiye uzar. Kitin kart kutlaması (banknot yağmuru) bonus
  toplamında çalışmaz.

## Görsel denetim 3. tur (3 Aralık 2026, `orkestra/kanit03/BG30/denetim3/DENETIM.md`, 2 yeni kırmızı)
- karar: ebeveyn (Y1) — sıra: aslar dağıtılır → kollar tahtadan çekilir → hat kazancı. `win` içinde süpürme (WILD hattı) ve
  işaret (düz hat) artık hatlar ve tutar etiketi çizilmeden önce biter; aynı spinde aslar kolla dağıtıldıysa ikinci süpürme yok.
- karar: ebeveyn (Y2) — Stacked krupiyesinin ayakları masanın keçesine ölçülerek oturur: `art/masa-olc.py` plakadaki keçenin arka
  kenarını elipsle ölçer (en büyük hata 0,006), figürün ayak aralığını da ölçer (`krupiye.json` stacked.masa / ayak). Yerleştirme
  geriye giderken bir adım daha ayağı keçeden çıkaracaksa durur; telefonda pencereye yine sığmazsa önce plaka kayar (genişse ortalanır),
  sonra keçe üzerinde en çok genişliğinin onda biri kadar yana adım, son çare en çok %3 küçülme. Kırpım tablosunda "feet" sütunu var.
- S5 ("$2.4 1"): kaynak kitin buns rakam atlası (eşit hücre, ince '1'); oyunda düzeltilmedi, `orkestra/istekler-kit.md`'ye yazıldı.

## Görsel denetim 4. tur (3 Aralık 2026, `orkestra/kanit03/BG30/denetim4/DENETIM.md`, 1 kırmızı)
- karar: ajan (K1) — telefonda WILD kartının "×N" rozeti: rozetin yazısı hücre boyutundan ölçülür (`rozetYaz`, 36 × ölçek × hücre/200
  css px); 12 px'in altına düşüyorsa kartta ikinci, büyütülmüş rozet (`W.json` rozetK/sayiK, sağ üst köşeye çapalı, kartın içinde)
  gösterilir ve yazı en az 12 px olur. Masaüstünde eski rozet (23,6 px). Havuza dönen kartta rozet ayarları sıfırlanır.
- karar: ajan (S14) — telefonda Stacked girişinde FREE SPINS sayacı krupiyenin kafasına biniyorsa sayaç kafanın soluna alınır
  (figürün ölçülen sol üst omuz noktası `solUst`, `art/masa-olc.py` → `krupiye.json`), gerekirse en çok %40 küçülür. Kırpım tablosunda
  "count above the head" sütunu.
- karar: ajan (S15) — Mystery spininde dönüşümden sonraki hat kazancı: bonus geleceği için `sondur()` çağrılmıyordu, izler ve tutar
  etiketi sayım boyunca perdeye kadar kalıyordu. Artık kazanç başlarken turu olmayan bir sönme başlar (`sondur(.., { tur: false,
  bekle: 0.9 })`): hatlar ~0,9 sn görünür, ~1,2 sn'de tahta temiz. Çarpan sayımı efekt katmanında sürer.
- S16 ("$4 1.28"): kit tarafında, dokunulmadı; büyük kazancın sayım bittikten sonraki karesi çekildi (`buyuk-kazanc-sayim-sonu`).

## Görsel denetim 5. tur (3 Aralık 2026, `orkestra/kanit03/BG30/denetim5/DENETIM.md`, 1 kırmızı)
- karar: ajan (K2) — kök: motor doğru (hattın çarpanı hat üstündeki asların çarpımı: ×2 · ×2 = ×4). Çarpan sayımı (`carpanSay`) hattın
  çarpımını ("×4") ilk asın kartından tutara uçuruyordu; telefonda +2 sn karesine bu uçuş denk geliyor, "×2" rozetli kartın üstünde
  "×4" görünüyordu. Telefondaki büyük rozet ve kalan etiket suçlu değildi. Artık hattın her ası kendi rozetindeki çarpanı ("×2")
  tutara uçurur (arka arkaya 0,06 sn); kartta yalnız kendi çarpanı görünür, toplam tutarın sayımında belli olur.
- karar: ajan (S17) — telefondaki büyük rozetin sağ üst köşesi kartın görünen köşesine çekildi (`W.json` rozetK x 79 → 62, y −171 → −163;
  1:1 ölçümde ~4 px dışarı taşıyordu). Masaüstü rozeti (kartın köşesine biner) değişmedi.
- karar: ajan (S19) — tutar etiketi ve sayım hattın orta hücresinde, ama WILD kartı olan hücrede değil: hattın aslı olmayan, ortaya en
  yakın hücresi (`etiketHucre`; hat her zaman ödeyen sembolle başlar).

## Popout S/L düzeltmesi (4 Aralık 2026, v0.3.4)
- karar: ajan — Engine Support Issue (onaydan sonra): "Popout S/L modunda düzgün çalışmıyor". Kit ui-core 0.3.7 git'ten (studio-kit a770255 worktree; çalışma klasöründeki kit 0.4.0 yarımdı) `kit-kur.js buns oyun10 --tam --ikinci yok` ile kuruldu. Değişen: `ui/arayuz.js`, `ui/arayuz.css`, `ui/SURUM.json`; `sahne/efekt.js`, `sahne/kukla.js`, `rgs/money.js` yalnız CRLF→LF (kitle bayt bayt). Oyun kodu, sanat, matematik aynı. Sürüm 0.3.4 (`tools/ayar.json`).
