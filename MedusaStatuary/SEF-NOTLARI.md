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
