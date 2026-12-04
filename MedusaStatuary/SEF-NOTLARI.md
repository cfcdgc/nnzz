# AW31 Medusa Statuary — şef notları

## K2 (2 Aralık 2026, K2 ajanı)
- Klasör şablondan kuruldu (`publish/`, `release/`, `qa/` hariç), `tools/ayar.json`: ad/slug/sürüm 0.1.0/aw/8860, `ikinciMarka` silindi. Kit-kur yapılmadı.
- Teslimler `art/k2/`; denetim `art/k2/K2-DENETIM.md`; kontrol sayfası `orkestra/kanit02/AW31-k2.jpg`; kapak ızgarası `art/k2/kapak-izgara.jpg`
  (anahtar `.anahtar.txt`, açılmadı). Harcama 0,340 $ / 0,45.
- karar: ajan (tahta nesnesi) — tunç kalkan yerine **mermer heykel kaidesi**: "Statuary" fikrini doğrudan taşıyor; taşlaşan sembollerin
  küçük kaideleri büyük kaidenin minyatürü; dikdörtgen tunç kalkan Uppercut'ın Medusa/kalkan çağrışımına daha yakındı.
- karar: ajan (maskot gövdesi) — Medusa yılan gövdeli: belden aşağısı kuyruk olup tahtanın arkasına girer; kesik bel kenarı sorunu yok,
  kuyruk tahtanın sol ve alt kenarını sarar (canlı çerçeve).
- karar: ajan (ızgara) — 6×5, oyun hücresi 88 px; daha büyük ızgara hücreyi 80 px altına düşürür.
- karar: ajan (dizilim) — model hücreleri 107×86 çizdi; ölçüm ayrı parçalardan kodla kurulan `k2-dizilim.png`'de (gorsel-kurallar §6.8).
  `maskot.png` (ilk poz, kol bel hizasında) pervaza uzanamadığı için oyun pozu olarak `maskot2.png` üretildi; ilki boşta/sıkılma
  ifadesi kaynağı `maskot-poz-yanak.png` olarak kaldı (çöp değil).
- Ad kontrolü: `stake-adlar-2aralik.txt`'de "statu" 0; "Medusa" 4–7 oyunda, "Gaze of Medusa" (Uppercut) var: hiçbir adda/yazıda "Gaze" yok.

## Şef K2 kabulü (2 Aralık 2026; sahip "kararlar sizde", karar: şef)
**Şartlı kabul.** `orkestra/kanit02/AW31-k2.jpg` gözle görüldü: tahta = mermer kaide nesnesi, Medusa kaidenin üstüne uzanıp heykele dokunuyor,
kuyruk tahtayı sarıyor, taşlaşan sembolün kaidesinde çarpan okunuyor; kapak tutan kümeye çok yakın (baştan çıkaran-ölümcül bakış).
Şartlar (sanat + birleştirme): (1) Sahne güneşli öğle değil **alacakaranlık / altın saat** (karanlık-epik + mizah, AW dili); arka plan yine
tahtadan parlak ve sakin, ama gökyüzü mor-turuncu, uzak heykellerin gölgeleri uzun. Arka plandaki taşlaşmış kahraman heykelleri küçük ve
yumuşak (tahtayla yarışmasın). (2) Oyundaki Medusa **tavırlı**: sıkılmış/uyuşuk değil; kapaktaki gibi yarı kapalı gözlü, tehlikeli gülümseme;
taşlaştırırken gözleri parlar, yılan saçları sembole doğru uzanır (her yılan ayrı kesme parça, başın arkasından çıkar). (3) Saç tepesi ekrandan
taşmasın. (4) Gümüş el aynası ve taş heykel sembolleri koyu zeminde soluk kalmasın (kontrast/parlak kenar).

## Matematik (2 Aralık 2026, matematik ajanı)
Motor `engine.js` (kök = `game/engine.js`), `math/ayar.json`, `math/run.js`, `math/verify.js`, olaylar `math/OLAYLAR.md`, durum `math/DURUM.md`.
- karar: ajan (ödeme kuralı) — **satır/sütun dizisi**: 5 satır (6 hücre) + 6 sütun (5 hücre) = 11 hat, hat başına en iyi tek 3–6'lı dizi,
  WILD yerine geçer. Son üç AW ailesinden (küme, sabit hat, yol) değil. Gerekçe: heykel yerinde kalır, aynı hücre hem satırında hem sütununda
  yeniden öder; "taşlar çizgide birikir" okunur, kaide çarpanı her yeni dizide ekranda görünür. Küme ödemesinde heykeller kümeyi
  kendiliğinden büyütüp RTP'yi patlatıyordu; Bonelegs'in 3+ yan yana kuralı ölçüldü ve en dengeli sonuç verdi.
- karar: ajan — dizi yalnız **en az bir yeni (taş olmayan) sembol** içeriyorsa öder (heykeller tek başına sonsuz ödemez).
- karar: ajan — **dizi başına tek taşlaşma** (rastgele yeni sembol); "bütün kazananlar taş olur" tahtayı 2 respinde dolduruyordu.
- karar: ajan — dizideki heykel çarpanları **toplanır** (çarpılınca doğal RTP binlerce % oldu); ödeyen dizideki eski heykel bir basamak
  çıkar (Unveiled'da iki). Merdiven x2…x1000.
- karar: ajan (bonus açılışları) — Stone Garden 2 taş WILD; Gorgon Glare bir tam taş WILD sütunu (2.–5.); Unveiled orta satır 6 taş WILD,
  sayaç 4 (diğerleri 3), sayaç yeni heykelde başa döner.
- karar: ajan — **Unveiled tabanı 300×** kuralda yazılı ve ekranda `floor` olayıyla gösterilir (Mystery üst sonuç taban şartı; tabansız
  doğal Unveiled ara sıra 300× altında kalıyordu).
- karar: ajan — HELMET/LYRE 6'lı ödemeleri yüksek (2500× / 1000× × kaide) ki maks. 10.000× her modda doğal yoldan ulaşılsın.
- karar: ajan (mod adları) — base "Base game", hiss "Hiss" (3×, BONUS sık), glance "One Glance" (100×, ücretli spinde bir tam WILD satırı,
  her alım öder), garden "Stone Garden" (100×), glare "Gorgon Glare" (300×), mystery "Mystery Stare" (300×). Gizli Unveiled satılmaz.
  Mystery payları %25 boş / %33 Garden / %34 Glare / %8 Unveiled, kart yok, sonuç ücretli spindeki BONUS sayısı.

## Son sanat (2 Aralık 2026, sanat ajanı) — `art/SANAT-DURUM.md` DURUM: bitti
- Kontrol sayfası `orkestra/kanit02/AW31-sanat.jpg`; tam boy oyun karesi `art/maskot-birlesik.png`. Harcama bu aşama 0,808 $ (16 çağrı), oyun toplamı 1,148 $ / 1,85.
- Şartlar: (1) alacakaranlık gök + uzun mor gölgeler, arka plan/tahta zemini 3,35×; heykeller bulanık ve puslu. (2) Medusa yarı kapalı
  göz (kapak katmanı scaleY 0,48), çarpık tehlikeli gülümseme, 12 yılan ayrı parça, taşlaştırma için göz parlaması. (3) saç tepesi y 6.
  (4) aynaya kontrast + soğuk dış kenar, taş ikizlere sıcak kenar ışığı.
- karar: ajan (taş semboller) — kod renk filtresi yerine ayrı üretim: K2 sembol sayfası referans verilip aynı ızgarada "taşlaşmış ikiz"
  boyatıldı (aynı siluet, mermer, çatlak); çarpan kaidesi ayrı boş yüzlü sprite, rakamı kod yazar. Gri filtre koyu zeminde soluk kalıyordu (şart 4).
- karar: ajan (WILD/BONUS/HELMET) — kazanç hikâyesi için parçalı yeniden boyandı (yılan başı, madalyon gözü, miğfer sorgucu); durağan
  resim parçaların birleşimi, yani durağan ve oynayan resim aynı. K2'deki tek parça hâlleri oyunda kullanılmıyor.
- karar: ajan (maskot pozu) — K2 planındaki "yanağa el" kolu yerine **elde bel** kolu (ek 1 çağrı, 0,069 $): yanak kolu yüzün önünden
  geçmek zorundaydı (yüzü örten nesne riski); elde bel aynı zamanda tavır. Uzanan kol tırnağıyla kaidenin sağ üst köşesine dokunur.
- karar: ajan (kuyruk katmanı) — gövde, çerçevenin dış sağ kenarında ikiye kesildi: kuyruk ucu çerçevenin arkasında (z −20), gövde
  çerçevenin önünde ve kolların üstünde (kol kökleri drape altında kalsın diye). Dikiş çerçeve kenarında, görünmez.
- karar: ajan (kapak gradyanı) — ölçülen kahve yerine menekşe #4B2160 (`store/KAPAK.md`).
- Birleştirme ajanına: `game/assets/art/sahne.json`, `sym/sym.json`, `maskot/parcalar.json` (pivot, yer, z, tepki önerileri) okunmalı.

## Şef sanat bakışı (2 Ara, AW31-sanat.jpg) — kabul
- Alacakaranlık, tavırlı Medusa, taş ikizler, semboller, logo, kapak: kabul. Dört K2 şartı karşılanmış görünüyor.
- Birleştirmeye notlar: (1) taşlaşma geçişi renkli → taş ikiz çapraz geçiş + taş tozu/çatlak örtüsü (miğfer/WILD oran farkı örtülsün,
  sıçrama görünmesin); (2) 12 yılan tek tek yavaş salınır (faz farklı, 2–4 sn döngü; titreme yok), taşlaştırmada iki yılan tahtaya uzanır,
  gözler parlar; (3) yılan kökleri başın arkasında boşluk bırakmamalı — tam boy oyunda bak, `kanit02/AW31-maskot.jpg`; (4) yapışkan heykel
  hücresi taş ikizle gösterilir ve çarpan kaidesi okunur (×N kodla, 60 px'de seçilmeli).

## Birleştirme ajanı kararları (2 Ara 2026)
- karar: ajan (dikey düzen) — 720×1280'de Medusa tahtanın sağ üstünde, gövdesinin alt ucu çerçeve başlığının 80 px altında, hiçbir hücrenin
  üstüne binmez (ilk denemede 150 px'ti, gövde ve kıvrım 0. satırın 3–5. sütunlarını örtüyordu). Kuyruk ucu dikeyde gizli; logo Medusa'nın solunda.
- karar: ajan (mod türleri) — Hiss, One Glance ve Mystery Stare aç/kapa (kapatılana kadar her spin o mod, ilk açılışta fiyatlı onay kartı);
  Stone Garden ve Gorgon Glare tek alım (onay kartı). Unveiled kitte `gizli`, menüde yok.
- karar: ajan (heykel hücresi) — heykel opak pas-yeşili bir niş üstünde durur (alttaki makara sembolü görünmez), taş ikiz ×0,74 kaidenin üstünde;
  kaide rakamı 200 birimlik hücrede 60 + 3×basamak yüksekliğinde (60 px hücrede ~18 px), basamak büyüdükçe rakam ve altın hale büyür.
- karar: ajan (taşlaşma) — renkli sembol küçülerek kaideye iner ve taş ikizine çapraz geçer (taş tozu, çatlak parçaları, petrify_burst);
  kaide aşağıdan yükselir, rakam sonda damgalanır. Heykelin kazanç/dur saati taşlaşma saatinden ayrı (rakamın görünmemesi hatası).
- karar: ajan (Mystery) — kart yok, kitin `mystery` kancası çağrılmaz; ücretli spin madalyonları sütun sütun indirir, 2 madalyon görününce
  dönen sütunlar yavaşlar (gerilim), bonus kartı kitin bonus kartıdır. Ortada kazanç levhası yok.
- karar: ajan (ses) — makara durması perde merdiveni + 4 çekim; sık sesler en az 2 çekim, aynı çekim art arda çalmaz (kit ses motoru).
- Şef notu (2 Ara, AW31-maskot.jpg "hareket çok az") uygulandı: idle'da gövde 4 sn'de ±7 px süzülür (kuyruk ters hareketle yerinde kalır,
  bel drapenin altında kayar), baş ±2,5°, uzanan kol 3 sn ritim, beldeki el 4 sn, 12 yılan uç açısı ±8–11° (2,4/3/4 sn, faz farklı), kuyruk
  ucu ±5,7°. petrify: iki yılan (00, 08) öngerilim → aşağı-sola uzanıp ×1,4 uzar (uç ~65 tasarım px) → tutar → döner; gövde öne eğilir.
  react_big: gövde 15 px yükselip geriye kıvrılır, uzanan kol havaya, yılanlar ±16° dışa. Mesh bükme yok. Ölçüm `qa/kanit/maskot-hareket.json`
  (maskot bölgesinde kareler arası ortalama fark idle 7,7 → 12,9; değişen piksel %14 → %23). karar: ajan
- Şef notu (2 Ara, AW31-mystery.jpg "tahta neredeyse siyah") uygulandı: kitin kendi ayarı kullanıldı, kit kopyasına dokunulmadı. `karartRenk: 0xa6a6ae`
  (duran sütunlar en çok ~%35 kararır; dönen/yavaşlayan sütun parlak ve çerçeveli kalır), yavaşlayan her sütun +0,7 sn (turbo +0,35 sn; kit
  varsayılanı 1,2). Yan etki: kazançta kaybeden semboller de ~%35 kararır (kabul). Ayrı beklenti karartması `orkestra/istekler-kit.md`'ye yazıldı.
  AW31-mystery.jpg yeniden çekildi. karar: ajan
- Ses (2 Ara, son tur): `ses-denetim` oyun paketi SARI (kırmızı 0, sarı 21), arayüz paketi SARI (kırmızı 0, sarı 7; kitin ortak paketi).
  Kırmızılar kapandı: count_loop seviyesi, ambience döngü dikişi, petrify/plinth_up/fs_spin üçüncü çekim (fs_spin için 7 istem denendi; geçen
  istem "big wooden rattle" ailesi). Sarılar bilerek bırakıldı: çekim süresi/vuruş sayısı farkı (reel_stop, petrify, crumble, win_small,
  sym_helmet) ses motorunun aynı çekimi art arda çalmamasıyla çeşitlilik sayıldı; 4–5 dB seviye farkları (count_tick, eye_land_a, fs_spin_2,
  anticipation) rolün altında, yani bastırmaz; sym_grapes 1 / sym_wild 2 çekim: 2+ istem marka kapısında düştü, bu iniş sesleri seyrek
  (p 2). Harcama defteri 3.625 / 4.000 kredi. Hiçbir ses kulakla dinlenmedi. karar: ajan

## Düzeltme turu, 2 Aralık 2026 gecesi (DUZELTME-2aralik-gece.md, v0.2.0)
- Kit ui-core 0.3.0 → 0.3.1 → 0.3.2 (`kit-kur.js aw ... --tam --ikinci yok`); kit kopyalarına elle dokunulmadı. Sahnede kendi para
  sayacımız yok (yalnız xN çarpanları ve hat etiketleri), kart/bar eşitliği kitte.
- Bonus girişi artık kitin kartı değil, oyunun kendi sahnesi (`oyun.bonusGiris` / `bonusGirisBitti`, `sahne-oyun.js` §6): her bonusun
  kendi boyanmış levhası, boyanmış adı ve boyanmış rakamla sayan "N RESPINS"; Medusa oynar, heykeller (fsTrigger'daki gerçek heykel sayısı
  ve kaide çarpanları) yükselir, ışık/parçacık/kamera itişi, `bonus_intro` sesi. Stone Garden 2,5 sn (yeşil bakış ışınları heykellere),
  Gorgon Glare 2,6 sn (altın ışınlar, renkli WILD'lar altın süpürmeyle taşa döner, sarsıntı), Unveiled 2,8 sn (koyu bulutlar pembe aydan
  açılır, taşlaşma flaşı). Son kareyi tutar; dokununca 0,6 sn geçiş (≤1,2 sn); `ctx.hizli` anında son kare, `ctx.atla` hemen bitirir.
  karar: ajan
- (Bağımsız denetimden sonra değişti) Girişte sütun YOK; Medusa'nın uzun kuyruğu gizli, yerine boyalı kuyruk ucu `maskot/tailEnd`
  (bg/tail_tip aynası, kesik satırları gövde kesiğiyle aynı hizada) etekten çıkıp kıvrılır. Telefonda da aynı. karar: ajan
- Kazanç çizgileri: spin bitince 0,9 sn sonra (turbo/otomatik 0,45 sn) `tahta.kazancTemizle()` (`sondur`); kazanç bantları, etiketler,
  karartma, kaldırılan kazananlar söner. Hat hat tekrar eden döngü yok (taşlaşma her kazancı zaten tek tek gösteriyor). karar: ajan
- Mystery: matematik ajanının "Mystery 2 sütun" değişikliğine göre kural metni "1. ve 2. makarada her zaman birer madalyon; boş sonuç =
  tam 2 madalyon" diye yazıldı; `checks.js`'e 1./2. makara ve boşta tam 2 kontrolü eklendi. Matematiğe dokunulmadı. karar: ajan

## Bağımsız denetim turu, 2 Aralık 2026 gecesi (10 kırmızı, `orkestra/kanit03/AW31/denetim/DENETIM.md`)
1. Kesik kuyruk / gök boşluğu: yatayda kuyruk sütunda maskelenir (`kuyrukMaske`); telefon ve girişte boyalı kuyruk ucu. Klipler kuyruğu
   ayrı oynatmıyor (ters hareket yok). karar: ajan
2. Yanaktan/boyundan ışın, gözler kapalıyken ışın: ışın artık `petrify` klibinin 'bakis' anında (gözler açık) ve her ışın canlı göz
   noktasından çıkar (`bakisBekle`, `gozEf`). karar: ajan
3. +3 sn ekranı: kare gerçek tur sonunda (final kancası + meşgul değil) çekilir; 3 sn'de parlaklık temiz tahtanın 1,001 katı. karar: ajan
4. Mystery sonu kırıntı/karartma: taş/çip parçacıkları 0,45–0,85 sn ömürlü, sürtünmeli, yerçekimi 1400; boş Mystery sonu +0/+2 sn çekilir.
   karar: ajan
5. Girişte tek sütun: sütun kaldırıldı (`sutun.webp` silindi, `art/giris-kes.py` artık üretmiyor). karar: ajan
6. TAP TO CONTINUE okunmuyor: oyunun CSS'i kitin ipucunu koyu, altın çerçeveli hap yapar (%130 yazı). karar: ajan
7. Telefonda küçük/gömülü heykeller: 4+ heykelde iki sıra, yükseklik 0,16H'ye kadar, zemin bant üstünde. karar: ajan
8. Telefonda girişte Mystery bildirimi: `bonusGiris` açılırken `ui.toast('')`. karar: ajan
9. Logonun Y'si altında iki uçan taş: `logo.webp`'den 8 kopuk alfa parçası silindi (eski: `art/logo-v1-tasli.webp`). karar: ajan
10. Masaüstünde Pegasus üstten kesik: başlangıç y'si pencere üstü + kanat yüksekliğinden hesaplanır. karar: ajan
- Kamera itişi yalnız arka planı büyütür (Medusa, ad, heykeller ekrandan taşmaz); en uç noktalar 1280×720, 1920×990, 390×844'te
  her karede ölçüldü (`qa/kanit/kanit03*.json` `uc`). karar: ajan

## Bonus toplam sahnesi, 2 Aralık 2026 gecesi (TOPLAM-SAHNESI-GOREVI.md, kit 0.3.3)
- Kit ui-core 0.3.3 (`kit-kur.js aw --tam --ikinci yok`). Bonus toplamı artık oyunun kendi sahnesi (`oyun.sayimSahnesi` /
  `sayimSahnesiBitti`, `sahne-oyun.js` §7): o bonusun giriş levhası tam ışıkta, bonusun boyalı adı başlık, Medusa (ikinci kukla, kuyruk
  ucuyla) gülerek; tutarı ve çarpanı kit yazar (`ctx.yer`: yatay 0,5, dikey 0,74). Işık ve ışınlar Medusa'nın çevresinde, tutar
  satırının arkasında parlak desen yok. Kazanç sınırında altın ışınlar, sarsıntı, Medusa'nın 'multiplier' bakışı (MAX WIN'i kit yazar).
  Giriş 1,2 sn (otomatik 0,8), dokununca son kare; sayım bitince Medusa bir kez daha güler. Yeni görsel üretilmedi. karar: ajan
- Çıkış: sahnenin altında taban hazırlanır (heykeller, gökyüzü, müzik, bonus tonu), sonra levha itilerek 0,6 sn'de söner; eski iris
  geçişi bu durumda oynamaz. Bonus sonundaki tahta kutlaması (ışın + para çeşmesi) sahnenin arkasında kalacağı için kaldırıldı. karar: ajan
- Kırpım v1'de görülen: telefonda giriş sahnelerinde boyalı ad Medusa'nın yüzünün üstündeydi. Kök: dikeyde ad ve sayaç pencerenin
  üstünde, Medusa da tepeden başlıyordu. Şimdi dikeyde Medusa sayacın altından başlar, heykellerin başına kadar sığacak ölçekte ortalanır.
  Büyük kazanç "sayım ortası" karesi kart açılmadan çekiliyordu (adım sınırı); araç artık kartı gerçek zamanla bekler, açılmazsa hata verir.
  karar: ajan

## Denetim 2. tur, 3 Aralık 2026 (`orkestra/kanit03/AW31/denetim2/DENETIM.md`)
- Kırmızı 1, kuyrukta dikiş: kök, kuyruk ucunun (`maskot/tailEnd`) arka plandaki boyalı kuyruk ucunun aynası olmasıydı; yeşili ve pul
  boyu gövdenin kuyruğundan farklıydı. Uç artık Medusa'nın kendi kuyruk boyasından (`torso` + `tail`, aynı tuval) `art/kuyruk-ucu.py`
  ile üretiliyor: gövdenin kesildiği sütundan (doku x 115) aynı yönle başlar, ilk bölüm kuyruğun kendi devam sütunlarını okur, sonra düz
  kısmın pulları kısa geçişlerle tekrar eder; sola gider, yukarı ve geri kıvrılır (215°), sivri uçla biter. Renk, pul boyu, kontur ve
  karın çizgisi kesintisiz. Eski uç `art/maskot-tailEnd-v1.webp`. Yeni görsel çağrısı yok. karar: ajan
- Kırmızı 2, telefonda Unveiled heykelleri: arka sıra ön sıranın tam arkasında 0,95 u yüksekteydi, kaideler yılanların başında duruyordu;
  Medusa'ya heykellerin başından 0,05 ekran aşağı izin vardı, ortadaki ×50 kaidesi kuyruğun önündeydi. Şimdi 4+ heykel tek zikzak sıra:
  her ikinci heykel bir adım geride (0,3 u yukarı, 0,84 boy) ve ön komşularıyla hiç çakışmaz (u ≤ aralık / 0,58), her kaidenin ayağı
  zeminde görünür. Medusa heykellerin başının üstünde biter. 390×844 hesap: 6 heykelde çakışma 0 px, Medusa altı 515 / heykel başı 519. karar: ajan
- Sarı: Garden toplam girişindeki koyu leke, tutarın arka gölgesiydi ve tutardan önce geliyordu; gölge artık tutarla gelir. karar: ajan
- Sarı: Unveiled toplamında SPINS rozeti 3 (tahta dolunca bonus 3 respin kala biter). Kitin rozeti; oyun sahte `fsSpin` çağıramaz
  (`R.fsSpins` sayar). `orkestra/istekler-kit.md`'ye yazıldı. Sad pozunun gülümsemesi yeni baş çizimi ister; bu turda yapılmadı.
- Kırmızı 3 (telefonda büyük kazanç TAP TO CONTINUE) kitin; kırmızı 4 şef kararıyla sarı. Oyunda değişiklik yok.

## Denetim 3. tur, 3 Aralık 2026 (`orkestra/kanit03/AW31/denetim3/DENETIM.md`, v0.2.2)
- Kırmızı 1, Unveiled'da kaideler havada. Kök: heykellerin ayağı levhanın zeminine göre değil pencereye göre (`altY - bant`)
  konuyordu; kamera itişi de zemini aşağı kaydırıyordu. Masaüstü: ayaklar levhanın yuvarlak mermer zemininde, levha biriminde
  ölçülü (zeminin arka kenarı v 0,72; ön sıra v 0,775, arka sıra v 0,745 ve 0,92 boy); heykeller itiş boyunca zemini izler; sıra kitin
  TAP TO CONTINUE hapının solunda biter. Telefon: zemin, ipucunun altında ince bir şerit; iki sıra, levhanın kendi mermer kenarından
  kesilmiş iki basamaklı terasta durur (arka basamağın üstü arka sıranın ayağında, ön basamağınki ön sıranınkinde), teras levhanın
  ışığını alır. Bütün girişlerde kaidelerin altında yumuşak temas gölgesi (Garden ×2 sarısı da). karar: ajan
- Kırmızı 2, masaüstü Glare sayacı heykel başlarını örtüyordu. Yatayda sayacın alt kenarı en yüksek baştan pencerenin %2,5'i kadar
  yukarıda kalır: önce ad en az paya kadar yükselir, yetmezse ad ve sayaç birlikte küçülür (en çok 0,6). karar: ajan
