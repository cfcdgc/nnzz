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
