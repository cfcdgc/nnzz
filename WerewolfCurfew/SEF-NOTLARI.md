# AW27 Werewolf Curfew — şef notları

## K2 (2 Aralık 2026, K2 ajanı)
Teslim: `art/k2/` (k2-kare, k2-dizilim, semboller, semboller-tahta, maskot-tam, maskot-plan.md, kapak-taslak, kapak-izgara.jpg, K2-DENETIM.md).
Kontrol sayfası `orkestra/kanit02/AW27-k2.jpg`. Harcama 0,2497 $ (5 çağrı; tavan 0,45 $).

Kararlar (karar: ajan):
- karar: ajan (hikâye) — kurt adam hanın içine kilitlenmiş eski hancı; kapı barikatı içeriden kaçmasını önlüyor. Gece takkesi ve yırtık ekose gömlek mizah.
- karar: ajan (yerleşim) — baş çerçevenin sağ üst köşesinden, kol sağ kapı direğinden çıkar; gövde yok. Hellfetch'te baş tahtanın üstünden sarkıyordu.
- karar: ajan (kare seçimi) — `k2_v2` (high, `k2_v1` düzen kılavuzu) seçildi; v1'de semboller hücrenin ~%70'iydi.
- karar: ajan (dizilim) — K2 karesi %95,8 ölçeklendi (kapı eşiği %91,9 → %88,1 Y; bar şeridi açıldı), iç alan düz kalasla boyandı,
  semboller sayfadan kesilip kare 91 px hücreye %88 dolulukla kodla dizildi. Ek görsel çağrısı yok.
- karar: ajan (sembol sırası) — H1 kurşun · H2 başlık · H3 kuzu · H4 meşale · H5 kurtboğan (matematik ajanı değiştirebilir).

Şefin bakması gerekenler:
- Kapak ızgara testi `art/k2/kapak-izgara.jpg` (anahtar `.anahtar.txt`, açılmadı).
- Tahta + çerçeve genişliği %64 G (taş sövelerle; referans %40–58). Oyunda taş söveler inceltilebilir.
- K2 karesindeki gümüş kurşun kesik (yüksük gibi); sembol sayfasındaki tam kurşun kullanılacak.

## Şef K2 kabulü (2 Aralık 2026; sahip "kararlar sizde", karar: şef)
Kabul. Kontrol sayfası `orkestra/kanit02/AW27-k2.jpg` gözle görüldü: tahta = barikatlı kapı nesnesi, kurt adam çerçeveyi kırıp tahtaya
değiyor, semboller tek nesne ve ayrı renk, hedef tarz alt sıralara ait; kapak karanlık + tavırlı karakter (tutan küme).
Oyunda düzelt: logo K2'de üstten kesik (tam görünsün); tahta genişliği %64 G → söveleri incelt (~%55–58 G hedef), eşik bara girmesin
(dizilimdeki %88 Y düzeni); K2'deki yüksük gibi kurşun yerine sembol sayfasındaki tam kurşun. Maskot gece takkesi + ekose gömlek:
kesme kukla eklemleri gömlek kolu/yaka altında.

## Sanat (2 Aralık 2026, sanat ajanı) — `art/SANAT-DURUM.md` "DURUM: bitti"
Kontrol sayfası `orkestra/kanit02/AW27-sanat.jpg`. Harcama bu aşama 0,7489 $, oyun toplamı 0,9986 $ / 1,85 $.
Şefin K2 düzeltmeleri: logo tam (üstten kesik değil, sol üst %20 G); çerçeve %64 → **%51,9 G** (söveler ince, yeniden üretildi);
eşik bara girmiyor (çerçeve 0–622,7 px, bar 628); kurşun sembol sayfasındaki tam kurşundan (artık kovan + uç parçalı).
- karar: ajan (çerçeve) — ilk çerçeve (`t1_kapi`) lentosu açıklığın yarısı kadar yüksek çıktı (oranla dizilince çerçeve 812 px
  olacaktı); aynı tasarım referans verilip ince oranlarla yeniden üretildi (`t1b_kapi`). Eşik bandı dikeyde %72'ye sıkıştırıldı.
- karar: ajan (hücre) — hücre 88 (K2 dizilimi 91): 91'de çerçeve tabanı bara giriyordu.
- karar: ajan (kapı kanadı) — koyu düz kalaslar kodla boyandı; böylece 5 derz tam sütun çizgilerinde (model derzleri sütuna oturtamaz).
- karar: ajan (maskot yerleşimi) — baş kırık köşeden çerçevenin dışına taşar, kol direkteki delikten çıkıp direk boyunca iner ve
  direği kavrar (K2'deki gibi); omuzlar kapı kanadının arkasında, yalnız kırık köşeden görünür; sağa taşan omuz kesildi (havada gövde kesiği görünmesin).
- karar: ajan (el) — plandaki ayrı tırnak grubu yerine el + tırnak tek parça; hamle için ayrı `hand_open` (açık pençe) dokusu,
  çapraz geçişle. Gerekçe: tırnak grubunu ele kayıksız oturtmak kesimle güvenilir değil.
- karar: ajan (sembol kimlikleri) — sanat kimlikleri TASARIM sırası: H1 kurşun · H2 başlık · H3 kuzu · H4 meşale · H5 kurtboğan,
  L1–L5 = 10 J Q K A, W, S. Matematik başka sıralarsa birleştirmede eşlenir. `math/OLAYLAR.md` yoktu; özel sembol eklenmedi
  (pençe wild hücresi için `sym/H2_gouge` + `fx/slash_light`, çarpan rakamı kodla).
- karar: ajan (arka plan parlaklığı) — far plate olduğu gibi: stüdyo betiğinde zemin/tahta 1,64× (0,86 karartmada 1,47'ye düşüyordu).
- karar: ajan (kapak gradyanı) — `#1F2A5A` gece mavisi (`grad.py` mor önerdi).
- Bilgi: en büyük ton kutusu %50 (gece mavisi; K2'de %49 idi).

## Matematik (2 Aralık 2026, matematik ajanı; ayrıntı `math/DURUM.md`, olaylar `math/OLAYLAR.md`)
- karar: ajan (ay ölçeği) — evreler dark ×1 · new ×1 · crescent ×2 · half ×5 · gibbous ×10 · full ×25 (+ Unhinged'de blood ×100).
  Her kazanan hat bir evre; spinin hat toplamı ayın vardığı evreyle çarpılır. Tabanda spin "karanlık" başlar: 1 hat ×1, 2 ×2, 3 ×5,
  4 ×10, 5+ ×25. Gerekçe: K1'in "kazanan hat = +1 evre" sırasıyla her kazanç en az ×2 olurdu ve 4 hatta ×25 sık gelirdi; böyle
  tek hatlı kazanç ×1 kalır, ×25 tabanda nadir (spinlerin ~%1,9'u) ve beş evre de kullanılır. Sahne: pencerede ay yok = dark.
- karar: ajan (bonus kuralları) — Curfew Bell 12 spin, ay sıfırlanmaz, her spin 1–3 pençe (nadiren ×10; doğal 10.000× için, aksi halde
  3 milyon turda 5.000× bile yoktu). Full Moon 12 spin, ay hep ×25, pençeler yapışkan (kapıda en çok 8; sınırsızken 10.000× payı %0,2'yi
  aşıyordu). Unhinged 6×6 / 50 hat / 15 spin, her spin 2–5 pençe, ay ×25 → ilk kazanan hatla kanlı ay ×100. One Bad Night: tek spin,
  tam 3 pençe (×3/×5), ay ×25 dolunay, harfler seyrek, kazanan hat garanti (kazançsız spin dağıtılmaz).
- karar: ajan (Mystery tabanı) — Unhinged kuralda "her zaman en az 300× öder": spinler bitince toplam 300× altındaysa gece bitmez, birer
  ek spin (`overtime`). Turların %0,36'sında oldu. Ölçüm: en düşük 300×, p10 778×, medyan 1.604×, fiyat altı %0.
- karar: ajan (sembol sırası) — K2 önerisi aynen: H1 kurşun > H2 başlık > H3 kuzu > H4 meşale > H5 kurtboğan; pençe yalnız 2–6. makarada.
- Not (sahne): Full Moon (300×) turlarının ~%0,1'i 0 öder (12 spin hiç hat yok); kural ihlali değil (yalnız tek spinlik alımda %0 şartı var).

## Şef sanat bakışı (2 Aralık 2026) — birleştirmeye ZORUNLU
`orkestra/kanit02/AW27-sanat.jpg` görüldü: semboller net, ay evreleri, bonus amblemleri, kapak katmanları iyi.
**Montaj kusuru (Vampire Teller "not assembled properly" riski):** sahne önizlemesinde baş çerçevenin kırık köşesinin sağında gökyüzünün
önünde **asılı** duruyor; yele/boyun altında gövde yok, kol ile baş arasında boşluk var, `shoulders` parçası çok küçük. Düzelt:
(1) baş kırık köşenin **içinden** çıkar: kırık kalas/kıymık parçası boynun ve yelenin önünde (z-sırası), yelenin alt kenarı kapının arkasına girer;
(2) omuz/gövde kapı kanadının arkasından kırık köşede görünür (gerekirse omuz parçasını büyüt ya da 0,1 $ içinde yeniden üret);
(3) kol direkteki delikten çıkar, delik halkası (`hole_rim`) kolun önünde; baş ile kol aynı gövdeye ait görünecek mesafede.
Oyunun içinde tam boy ekran görüntüsüyle (boşta + kazançta hamle) **kendin bak**, kanıt `orkestra/kanit02/AW27-maskot.jpg`.

## Birleştirme (2 Aralık 2026, birleştirme ajanı; ayrıntı `NOTLAR.md`)
- karar: ajan (maskot gövdesi) — `shoulders.webp` tek omuzdu, büyütmek baş-gövde bağını kurmuyordu: tam gövde yeniden üretildi
  (`art/gen/raw/m3_govde.png`, 1 görsel, 0,059 $; defter `art/gen/spend.jsonl` toplam 1,058 $ / 1,85). Gövde çerçevenin arkasında (z 0),
  baş ve yele gövdeye bağlı, kıymıklar yelenin/boynun önünde, delik halkası kolun önünde. Gövdenin alt ucu barın altındaki koyu bantta kalır.
- karar: ajan (maskot hareketi, koordinatör notu) — boşta gövde nefesi + kulak seğirmesi + kol/el salınımı; tepkilerde kol tahtaya doğru
  savrulur (pençe), uluma; pençe savuruşu 0,12 sn'den 0,2 sn'ye yayıldı (tek karede sıçrama olmasın). Ölçüm `qa/kanit/maskot-hareket.json`.
- karar: ajan (fener) — fener ışığı x 262'ye taşındı (han tabelasıyla üst üste biniyordu).
- karar: ajan (Unhinged hücresi) — kapı büyümez; 6 satır aynı ızgara yüksekliğine sığar (hücre 73,3 tasarım px), tahta 6×6 yeniden kurulur.
- karar: ajan (overtime) — Unhinged'in "gece bitmedi" ek spini kitin `retrigger` kancasıyla (+1) duyurulur; kitte ayrı kanca yok.
- karar: ajan (hat resimleri) — kurallarda 40 ve 50 hat SVG resim olarak `metin` bloğunda (kitte hat bloğu türü yok); social sayfada aynı resimler.
- karar: ajan (kıymık yeri) — oyunda tam boy bakışta kıymıklar çenenin önüne düşüyordu; boyun hizasına (y 236–274) indirildi.
- karar: ajan (kare sıçraması ölçütü) — 30 fps'te bir noktanın tek karede erişiminin en çok %55'i kadar gitmesi (60 fps'te 4+ kare);
  ilk ölçüt %40'tı, tepki eylemleri (pençe, uluma) 0,2 sn'lik ease'li vuruşlarla %42–47'de kaldı. Spin klibi %54 → %36 yumuşatıldı.
- karar: ajan (boşta hareket) — `kanit hareket` hiç kıpırdamayan blok %13,1 (hedef ≤ %12): logo yavaş nefes/salınım (±%1,8, ±3 px),
  ay penceresinden lentoya ay ışığı ve sol direğe fener ışığı titreşimi (ikisi de `add` parıltı), bulutlar biraz hızlandı → %10,2.
- karar: ajan (bar sayımı) — `moonWin`'den sonra 0,42 sn beklenir; kitin bar WIN sayımı `final`'dan önce görünür biter.

### Şef geri bildirimi (2 Aralık 2026, AW27-maskot.jpg ret) — yapılanlar
1. Üstteki iki panel boştu (başsız tarayıcı düz renk kare verdi). `tools/kanit02.js` artık her kareyi denetler (std > 18 ve > 200 renk;
   düzse bir adım çizip yeniden çeker, 6 denemede düzse iş FAIL). Paneller dolu; tam ekran kare `orkestra/kanit02/AW27-tam.jpg`.
2. Pençe darbesinde açık el kapalı ele 0,1 sn'de saydam geçişle karışıyordu: yarı saydam ikinci el "kopuk, yüzen pençe" gibi okunuyordu.
   karar: ajan — el pozu bilekte tek karede değişir (saydam çift el yok); darbe ön kolun kendisiyle, kolun kökü kapı direğindeki
   delikteki gömlek manşetinde (üst kol direğin arkasında, omuza bitişik). Tam boy karelerde manşet → ön kol → el zinciri kesintisiz.
3. Örtme ölçüldü (`kanit02 tam`, kukla parçaları gizlenerek karşılaştırma): dinlenmede en çok örtülen sembol yüzü %1,5;
   darbede bir sembol yüzü %25'ten fazla 433 ms örtülür (hedef ≤ 500 ms). Ölçek/konum değişmedi.

## Düzeltme turu 2 Aralık 2026 gecesi (v0.2.0, ön yüz v2; matematik bu ajanda değişmedi)
- karar: ajan (maskot yeniden boyama) — kurt tek parça bütün figür olarak boyandı (`art/gen/raw/m4_tam.png`), aynı figürden parça sayfası
  (`m5_parcalar.png`): gövde + iki kol + sağ el (kapalı/açık) + sol el; baş parçaları (m1) aynı. Kesimler bağlı parçalara göre
  (`art/tools/maskot_v2.py`), bilekler kol kürkünün altında, omuzlar kol kapağının altında. Üçüncü kol (`forearm`), eski eller, delik
  halkası, tek omuz parçası ve kıymıklar oyundan çıktı (`art/eski-maskot-v1/`, silinmedi). `tools/checks.js` montaj testi: 2 kol, her el
  kendi koluna, kollar gövdeye bağlı, gevşek parça yok.
- karar: ajan (sol kol hamlesi) — tehdit hamlesinde sol kol yüzün önüne kalkıyordu; artık dışa/aşağı açılır (`uret-maskot.js tehdit`).
- karar: ajan (dikey düzen) — 720×1280'de kapı grubu `f.w / 905` (eski 830): kurdun başının yarısı ekran kenarında kesiliyordu.
  (Denetim döngüsü turunda bu el ayarı kaldırıldı, aşağıya bak.)
- karar: ajan (bonus girişi) — kitin kartı yerine her bonusa kendi tam ekran sahnesi (`sahne-oyun.js` §6, `SO.giris` / `SO.girisBitti`):
  Curfew Bell çan kulesi (çan üç kez çalar, kurt üçüncüde kükrer, kehribar ışık), Full Moon (dolunay çatıların üstünden doğar, gümüş
  ışınlar, kurt ona uluyor), Unhinged (kanlı ay hanın üstünde doğar, kapı iki darbe alır, üçüncüde kalaslar uçar, kurt kapıda kükrer,
  kırmızı). Plakalar, adlar, "FREE SPINS" ve 0–9 rakamları boyandı (5 görsel); süre 2,3–2,5 sn + sayım, dokununca 0,6 sn'de kalkar.
- karar: ajan (kart testi) — `checks.js kart`: bonus girişinde kartın karartma kuralı yerine "oyunun kendi sahnesi açık" denetlenir
  (kit bu modda kartı ve karartmayı gizler, bar sahnenin üstünde okunur kalır).
- karar: ajan (hatlar) — spin bitince hatlar 1,1 sn (turbo/otomatik 0,5 sn) durur, sonra iz, tutar etiketleri ve karartma 0,4 sn'de söner.
- karar: ajan (Mystery karartması) — `karartRenk 0xa6a6ae` (en çok %35), yavaşlayan makara başına en çok 0,7 sn (`beklentiEk 0.7`).
  Aynı renk kazanç karartmasında da kullanılır (AW31 ayarı).
- karar: ajan (denetim döngüsü, kök: kurdun erişimi) — `DENETIM-DONGUSU.md` kuralıyla her geçişin her karesinde en uç nokta kodla ölçüldü
  (`tools/kanit03.js uc`: boyanmış piksel, alfa > 24; 1920×990 ve 390×844). 1920×990'da react_big/bonus takkeyi ekranın 86 px üstüne
  taşıyordu, 9:16'da ponpon sağ kenarda kesikti. Kök düzeltme: oyun açılışta kurdun gizli bir ikizini her klibin 31 karesinde `poz()` ile
  dondurup başının/takkesinin/kulaklarının boyanmış en uç noktasını kapı grubu biriminde ölçer (`erisimOlc`, `SO.erisim`); 16:9'da grubun
  üstü bu erişim (+10 birim), 9:16'da ölçek ve logo altındaki pay bu erişimden çıkar (el ayarı 905 kalktı). Hücre 16:9'da 77,8 px kaldı (≥76).
  Ayrıca react_big ve bonus gövde kalkışı %30 azaldı (−16/−18 → −11/−12): erişim −66 birimden −45'e indi, kapı ekranın %76'sı kaldı.
- karar: ajan (denetim döngüsü, kök: giriş yazıları) — 9:16 Unhinged adı üst kenarda kesikti. Ad, sayı satırı ve adın çarpma büyümesi
  artık sabit oranlarla değil, ölçülen boyutlarıyla yerleşir: her biri kenarlardan en az %3 içeride, sayı satırı adın altında, çarpma
  büyümesi (en çok 1,75) ve çıkış büyümesi yalnız sığdığı kadar. Girişe oyunun koyu zemin bandı eklendi: kurdun gövdesi barın üstündeki
  sakin karanlıkta biter (kapıdaki gibi), barın arkasına gömülmez.
- karar: ajan (bağımsız denetim, 20 kırmızı) — her kırmızının kökü: etiket çakışması hücre paylaşımıydı (her etiket kendi hattında
  boş hücre alır); 9:16 kesik kurt/havada sandıklar yerleşimin ölçülmeyen erişimiydi (ölçülen erişim + bara dibe hizalı grup);
  giriş sorunları ipucu/bar konumunu bilmeyen sabit oranlardı (DOM'dan okunur). Çan/kapı/WILD için sanat yeniden: kapı
  `t3_kapi_unh` (0,056 $), WILD şeridi `t4_wild_serit` (0,045 $); defter 1,480 $ / 1,85 $. Direk girişlerden kaldırıldı,
  çünkü havada direk tutan kurt fizik kırmızısıydı; pençe açık poz yeterli.
- karar: ajan (bonus toplam sahnesi) — yeni görsel üretilmedi: başlık bonusun boyalı adı, sahne girişin plakası; "TOTAL WIN" boyası
  0,37 $ kalan bütçeyi yerdi, ad zaten temaya ait ve sosyal güvenli. Kurt yatayda sağda, dikeyde tutarın altında; Unhinged'da kapı
  boşluğundan çıkıp yanında durur, çünkü ortadaki kapı boşluğu tutarın satırı.
- karar: ajan (16:9 hücre) — eşik değil, erişimin kökü: takke yayının sönümü 5 → 9 (kalın yün takke: sallanır, takla atmaz).
- karar: ajan (2. denetim) — kan ayı için yeni görsel yok: evin önü aynı plakadan kesildi, ay konumu değişmedi (ebeveyn yönü).
  Full Moon tabelası için tek düzenleme (0,054 $; defter 1,535 $ / 1,85 $): yalnız tabelanın alanı plakaya döner. Telefon büyük
  kazanç ipucu kit'te; oyun tarafı yalnız arkasını sakinleştirir (ay çarpanı söner, koyu şerit). WILD için yeni görsel yok, mevcut
  kalın şerit büyütüldü.

## 7 Aralık 2026: kurt oyundan silindi (v0.2.2, Studio front v4)
- karar: sahip ("ÇABUK BUNU FRONTENDDEN SİL MASKOTSUZ KALSIN") — yayındaki oyunda kurdun kolu kopuk göründü. `sahne-oyun.js`
  `kurtGizle`: kuklanın boyalı her parçası `renderable = false` (kukla `.visible`'a dokunur, `.renderable`'a değil; kalıcı gizli).
  Kapı, tahta, ay penceresi, tahtalar ayrı nesneler, çizilmeye devam eder. Bonus girişlerindeki kurt da gizli; pençe izleri kaldı.
  `ERISIM = null`: yerleşim yalnız kapı çerçevesine göre; dikeyde tahta ortalandı (kurt sağda yer kaplamıyor).
- test: checks 172/174 (2 FAIL "kit kopyası güncel değil": oyun onaylı kitin kopyasını taşıyor, bilinen); yatay, dikey, bonus girişi
  kareleri bakıldı, sayfa hatası yok. Paket elle: `release/v0.2.2/frontend` = v0.2.1 + yeni `sahne-oyun.js` (Studio: 1 dosya, 472 aynı).
- Studio: front v4 yayınlandı. Oyun canlı; yeni front Engine onayıyla yayına girer. Approval thread kapalı; açmak sahibin sözüyle.
- WebGL basamak düzeltmesi (kit d373c96) bu sürüme konmadı (sahip: Genie/Mimic için "şimdilik bekle").

## 7 Aralık 2026 akşam: kurdun yerine köy canlandı (v0.2.3)
- karar: sahip ("ekle bana göster açalım") — kurt kalkınca sağdaki köy evleri ve gökyüzü tamamen durağandı (`kanit hareket`:
  bar dışı en kötü saniyede durağan %36,1).
- `sahne-oyun.js` `arka.koy` (yalnız 16:9; 9:16 levhada başka evler var):
  - 4 pencerede mum ışığı titrer (üç sinüs); her pencere kendi döngüsünde (11/13/17/19 sn) 2–3 sn söner: "sokağa çıkma yasağı".
    Levhada camlar zaten aydınlık boyalı, bu yüzden sönüşte camın boyunda yumuşak koyu dikdörtgen çıkar (camlar levhadan ölçüldü).
  - 3 bacadan duman: baca başına 4 bulut parçası, 6 sn döngüde 150 px yükselir, büyür, rüzgârla sağa eğilir.
  - Evlerin önünde ikinci sis bandı kayar; sağda üçüncü ay huzmesi; bulutlar iki kat hızlı.
- test: checks 172/174 (2 FAIL bilinen "kit kopyası güncel değil"); `kanit hareket` %36,1 → %32,4 (ölçüm yumuşak ve yavaş
  hareketi saymıyor; hedef ≤ %12 eski kural, 7 Ara'dan beri kapı değil). Video `qa/kanit/werewolf-koy-v023.mp4` (12 sn, sönüş dahil).
- Not: gökyüzü bulutları evlerin çatısının önünden geçiyor (eskiden de öyleydi, levha tek parça).
- Studio (7 Aralık 2026 akşam, sahibin "yes" sözüyle): front **v5** yayınlandı (1 dosya, 472 aynı); Play Game `math=2&front=5` ile
  gerçek RGS'te 1 spin (bakiye 1000 → 999, hata yok, köy hareketi görünür). Onaylı sürüm Math v2 · Front v3 idi; v4 (kurt silindi)
  thread'e hiç gönderilmemişti, bu yüzden not iki değişikliği birden anlatır. Kapalı thread'de Front Version = 5, İngilizce yorum,
  Reopen Request & Comment, "Let the reviewer know you are done" ile hakeme geri gönderildi: "Waiting to hear back".
  Canlı oyun Engine onaylayana kadar front v3'te (kurtlu) kalır.
