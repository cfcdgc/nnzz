# AW29 Jaguar Heartbreak — şef notları (K2, 2 Aralık 2026)

## Ajan kararları
- **Hücre 74 px, disk ekranın üstünden taşar.** karar: ajan (gerekçe: tepenin üstündeki disk piramit nesnesinin ~%25'i kadar yer
  istiyor; orta makara 7 hücre olduğu için hem diski tam göstermek hem hücreyi büyük tutmak aynı anda olmuyor. Seçenekler kodla
  denendi: hücre 70 → disk 45 px taşar; hücre 74 → 84 px taşar (dış üç halkanın tepesi ve ışınlar ekran dışında, halkalar yanlarda
  ve tepenin üstünde kemer olarak okunuyor). Sahibin "en uzun makara ekran yüksekliğini doldurur, kısa makaralar hücreyi
  küçültmesin" sözü ve 7×7 referans bandı (72–76 px) için 74 seçildi. Makara alanı %71,9 Y (3★ referans %68–72).)
  Oyunda disk ayrı sprite olacak; şef diskin tam görünmesini isterse disk %15–20 küçültülüp tepeye oturtulur, hücre 74 kalır.
- **Taş yeşim-gri.** karar: ajan (kum rengi kireçtaşıyla sıcak 10–50° tek ton payı %49 çıktı, sınır %40; K1 paleti zaten
  "obsidyen + yeşim + altın + kurban kırmızısı"). K2 dizilimde renk kodla çevrildi (`tools/k2_dizilim.py` `jade_stone`), altın kenar
  çizgisi ve disk korunuyor. Son sanat sayfasında taş doğrudan yeşim-gri istenmeli. Sıcak pay %40'ta, **sınırda**: altın kürklü maskot
  tek başına sıcak pikselin ~%19'u; daha aşağı inmek gerekirse arka plan sisi daha yeşil/serin üretilir.
- **Model karesi stil hedefi, ölçüm dizilimde.** karar: ajan (gorsel-kurallar §6 madde 8: model hücreleri yatık çizdi, ~99×69 px,
  tahta ~%68 Y). Dizilim: arka plan + şeffaf piramit + sembol sayfası + maskot ayrı üretildi, kodla dizildi.
- **Maskotun duruşu:** sol pençe 6. makaranın kenar taşını köşenin ~50 px altından kavrıyor, kaldırılmış sol ayak sağ yamaçtaki
  basamakta, öbür ayak plazada (barın sağında, bara girmiyor), yakut kalp diske doğru havada. karar: ajan (yüz açık, eklemler
  görünür ve bağlı; kalbi diske atma hareketi buradan doğal çıkıyor).
- **Yüksek sembol sayısı 5** (kalp, maske, kafatası, tüy, kakao). karar: ajan (AW alışkanlığı 4–5; her biri ayrı ana renk).
  Matematik ajanı 4 isterse ilk çıkacak olan kakaodur (kakao kabuğu turuncusu K harfine yakın).
- **Mystery Sun'ın bonus sembolü = BONUS güneş taşı madalyonu.** karar: ajan (K1 "güneş taşı sembolleri sütun sütun iner").

## Açık riskler (şefin bakması gereken)
1. Disk ekranın üstünden taşıyor (yukarıda). Bir de **disk + tepe** yüzünden tahtanın ortası yüksek, iki yanın üstü boş: oraya logo
   (sol) ve jaguarın başı/kalbi (sağ) oturuyor. Boşlukta duran bir şey yok.
2. WILD ve BONUS rozet yazıları 60 px'te küçük (ikon okunuyor, yazı zor). Son sayfada kurdele yazısı kalınlaştırılmalı.
3. "Logo sol üst + ortada tahta + sağda maskot" yerleşimi var. Tek başına kalıp değil (tahta nesnenin kendisi, maskot tahtaya
   tutunuyor), ama hakem gözü için oyunda jaguar kazanan yol boyunca basamaklarda **gerçekten** zıplamalı (K1 fikri).
4. Kapakta jaguar yakut kalbi yüzünün yanında sıkıyor. Yetişkine yönelik tehdit kancası var ama çekici-kadın kancası yok. Izgara
   testinde ilk üçe girip girmediğine sahip bakacak (`art/k2/kapak-izgara.jpg`).
5. Tahtanın bir nesne olarak okunması (piramit) ve dikey basamaklar iyi; ama motorda **hücreler tam kare ve alt hizalı** olmalı
   (dizilimdeki gibi), model karesindeki yatık hücre değil.

## Harcama
Görsel: 6 çağrı, **0,257 $** (`art/gen/spend.jsonl`, OpenAI doğrudan, gpt-image-2.6-sunburst; tutar jetondan hesaplanan tahmin).
Tavan K2 0,45 $; oyunun kalanı için 1,85 − 0,257 = 1,593 $. Ses 0.

## Şef K2 kabulü (2 Aralık 2026; sahip "kararlar sizde", karar: şef)
**Şartlı kabul.** `orkestra/kanit02/AW29-k2.jpg` gözle görüldü: tahta = basamaklı piramit nesnesi, güneş diski çarpan göstergesi, kapak tutan
kümede (tehditkâr jaguar, yakut kalp). Şartlar (sanat + birleştirme):
(1) **Jaguar piramidin üstünde/basamağında**, sağda poz veren figür değil: boşta piramidin sağ omzuna tutunur ya da basamakta çömelir;
kazanan yolda basamak basamak zıplar (kesme kukla, ağırlık + iniş ezilmesi), tepeye çıkınca diskin halkasını pençesiyle yakar.
"Logo solda + tahta ortada + maskot sağda" kalıbı tek başına kalmasın.
(2) **Turkuaz maske ve yeşil kafatası birbirine çok yakın** (ikisi de yeşil-turkuaz yüz): birini ayrı renge ve siluete taşı (ör. kafatası
kemik beyazı + kırmızı göz; maske yeşim kalsın). Her yüksek sembol ayrı ana renk.
(3) WILD/BONUS kurdele yazısı 60 px'te okunur olsun (kalın, kısa). (4) Güneş diski en az yarısıyla ekranda okunsun (ışınlar logonun
arkasına taşabilir). (5) Tahta genişliği dar (piramit): yanlardaki basamak taşları sahneyi doldurur, iki yanda boş sahne kalmaz.

## Matematik ajanı kararları (2 Aralık 2026; ayrıntı `math/DURUM.md`, olaylar `math/OLAYLAR.md`)
- **Kalp = kazanan sembol.** karar: ajan (K1 "her kazanan yol bir kalp" 44.100 yolda her spinde onlarca kalp demekti; kazanan her
  *sembol* bir kalp: ekranda sayılır, jaguar sembol başına bir kalp atar). Spinin bütün kazancı diskin değeriyle çarpılır.
- **Disk 5 halka + güneş çekirdeği:** ×2 ×5 ×10 ×25 ×100, beş halka yanınca her kalp +×100 (×200..×500). karar: ajan (yalnız ×100'le
  10.000× taban oyunda 1/18 milyonda bir oluyordu, sınır 1/10 milyon; K1'deki "ekranda ×500'e kadar" da buna uyuyor). Sanat/sahne:
  diskin ortası (çekirdek) seviye 6–9'da giderek ısınır, sayı ×200..×500 yazar; halka sanatı 5 halka olarak kalır.
- **Ödemeler 1/1000 bahis** (en düşük 0,004×/yol), spin kazancı 0,01×'e aşağı yuvarlanır. karar: ajan (44.100 yolda ortalama kazanan
  yol sayısı ~20; 1/100 birimle ödeme tablosu çok yüksek kalıyordu). Kurallarda "wins are rounded down to 0.01× bet" yazılmalı.
- **Makaralar istifli** (bir hücre üstündekini %55 olasılıkla tekrarlar; bonuslarda %22–38). karar: ajan (istifsiz isabet %82'ydi;
  gerçek makara şeridi gibi istifle taban isabeti %35).
- **Obsidian Strike:** tek spin, makara 1 tamamen WILD, disk ×10'dan başlar, kazanç yoksa makaralar 2–6 kazanç gelene kadar yeniden
  döner (kuralda "the strike always lands a win"). karar: ajan (her alım öder kuralı; iki WILD makara denendi, dağılım daha kötüydü).
- **Feathered Serpent:** "her spinde bir basamak wild" = her bedava spinde yılan bir makaraya sarılır, 1–2 hücresi WILD olur.
  karar: ajan (tam makara WILD ortalamayı 300×'in 3 katına çıkarıyordu).
- **Night of the Jaguar:** 12 spin, tahta 7×6, disk ×10'dan başlar, kalp başına iki seviye, en az **300×** öder (`nightFloor` olayı).
  karar: ajan (kurallar §6 taban kuralı; doğal p10 ~536× ≥ 450×, tamamlama ancak turların küçük bir kısmında çalışır).
- **Mystery Sun payları tam %25 / %33 / %34 / %8** (boş / Fifth Sun / Feathered Serpent / Night). karar: ajan (ORTAK oranı; gizli bonus
  ortalaması ~1.980× ile ortalama 300×'e oturuyor, pay değişmedi).

## Sanat ajanı kararları (2 Aralık 2026, DALGA3-4 B; durum `art/SANAT-DURUM.md`, kanıt `orkestra/kanit02/AW29-sanat.jpg`)
- **Disk merkezi (640,96), çap 285; tepe disk çemberinin içinde temizlendi.** Diskin görünen kısmı %53,7, şart ≥ %50.
  karar: ajan (hücre 74 kalırken diski tam göstermek mümkün olmadı; çekirdek orta sütunların arkasında yarım kalıyor).
- **Halkalar dıştan içe yanar:** halka5 = ×2 … halka1 = ×100, çekirdek (`gobek`) seviye 6–9. karar: ajan (en dış halka en büyük ve ilk ışık
  ekranda en çok görünen yerde olsun diye).
- **Maskot DESIGN_K 0,18, dinlenme pozu `comelme`:** sağ taraçada, 6. sütunun yanında çömelir (ayak 960,318); kazanan yolda basamaklarda
  zıplar (`sicrama`), diske kalp atar (`firlatma`). karar: ajan (0,25'te kafa ekranın üstünden kesiliyordu).
- **Kalp sembolünün çatlağı dinlenmede de görünür.** Kazançta yarılar ayrılır. karar: ajan (tema: heartbreak; çatlaksız ikinci sembol çizdirmek bütçe harcardı).
- **Piramidin bir taş sırası çoğaltıldı, yan şeritler 1280'e kadar döşendi.** Hücreler kare kalsın, oymalar esnemesin, yanlarda boş sahne
  kalmasın diye. Tekrar dikkatli bakınca görünür. karar: ajan.
- **Night of the Jaguar = `piramit_duz` + kısa makaraların üstünde taş bloklar (`basamak1/2/5/6`).** Bloklar gece bonusunda iner, bütün
  makaralar 7 hücre olur. karar: ajan.
- **WILD başı/çenesi 0,74, BONUS taşı 0,82 ölçekli** (parça sayfasında büyük çizilmişlerdi; obsidyen diski ve kurdeleyi kapatıyorlardı). karar: ajan.
- **Feathered Serpent yılanı:** üç parça (gövde / baş / ayrı alt çene); gövde tam 7 hücre boyunda, ~139 px genişlikte, komşu makaraların
  yarım hücresini örter. Kısa makarada uniform ölçek uygulanır. karar: ajan (matematik olayında görünür bir aktör yoktu; 0,043 $).
- **Kapak geçiş rengi `#575314`** (`bg-3x4`'ün alt %30'undan). Izgara anahtarı açılmadı. karar: ajan.

## Şef sanat bakışı (2 Ara, AW29-sanat.jpg) — kabul
- Piramit tahta, taraçada çömelen jaguar, ayrışan maske/kafatası, disk, kapak: kabul. K2 şartları karşılanmış.
- Birleştirmeye notlar: (1) jaguar iş yapar: kazançta kalbi tahtaya fırlatır / basamaktan sıçrar, çarpanda kükrer; poz geçişleri ease'li,
  ≥24 fps, kopuk uzuv yok (`kanit02/AW29-maskot.jpg`, tam boy); (2) tahta dar ve 7 satır: hücre boyunu ölç, ≥ 70 px tasarım pikseli değilse
  tahtayı ölçekle (Y %88'i aşma, bar sınırı); (3) güneş diski halkaları yavaş döner (büyük yavaş hareket), titreme yok; (4) Feathered Serpent
  komşu makaraların yarım hücresini örtüyorsa giriş/çıkışta kısa tut, kazanç sunumunda sembolleri örtmesin.

## Ses paketi (2 Ara, birleştirme ajanının ses alt işi) — karar: ajan
- **Paket:** `game/assets/ses/` (42 olay, 2 müzik + gizli = bonus takma adı), istem `ses/kaynak/istem.json`, ham `ses/kaynak/ham/`. Denetim
  `node tools/ses-denetim.js`: oyun paketi **0 kırmızı / 15 sarı**, arayüz paketi 0 kırmızı / 7 sarı. Döngü hışırtı ölçümü `python tools/ses-dongu.py`
  (Underdog'dan kopya): 14 döngü, 0 kırmızı. Dinleme sayfası `qa/ses/oyun/dinle.html`.
- **Harcama:** defter `tools/ses-harcama.jsonl` toplam **2.881 kredi** (efekt 1.921 + müzik 960) / tavan 4.000. Hesap başta 17.673, sonda 11.002
  (hesap paylaşımlı; aradaki fark başka oturumların).
- **karar: ajan — sivri olaylara `lim` 9** (reel_stop, land_bonus_1, anticipation_end, heart_hit, ring_reset, mult_show, count_tick, skull_clack) ve
  en az sivri reddedilen ham çekimler `ham/ret`'ten geri alındı (Underdog yöntemi; istemde "restored from ham/ret" yazar).
- **karar: ajan — ortam (`amb_jungle`) ham dosyası ffmpeg ile 5 kHz alçak geçiren + sıkıştırıcıdan geçirildi** (filtresiz hali `ham/ret/amb_jungle__ham3-filtresiz.mp3`):
  model iki kez yaprak/ağustos böceği hışırtısı verdi (4 kHz üstü %87, düzlük 0,36 = kırmızı). Şimdi 4 kHz üstü %7, düzlük 0,29 (eşik 0,30'a yakın).
- **karar: ajan — anticipation_2** ilk hali %98 tizdi, tahta davullarla yeniden üretildi.
- **Sarılar (gerekçe):** reel_spin döngüsü hedefin ~5 dB altında (döngüye sınırlayıcı uygulanmaz; makara uğultusu bilerek arkada); birkaç olayda
  çekimler arası 3–4,4 dB fark ve vuruş sayısı farkı (skull_clack, step_sink, bird_call: doğası gereği takırtı/çağrı); core_up_2/3 benzerliği 0,951;
  müzik bonus döngü dikişi spektral fark 1,6 (eşik 1,5). reel_stop 4/5, land_bonus_1 3/4, anticipation_end 3/4 çekim (istenenden az ama ≥3).
- Müzik döngüleri: base 31,2 sn (100 BPM), bonus 23,7 sn (124 BPM).
- **Sesleri kimse dinlemedi.** Yalnız ölçüldü.

## Birleştirme (2 Ara, birleştirme ajanı) — karar: ajan
- **İki tahta:** piramit (5-6-7-7-6-5, alt hizalı) ve düz (7 satır) iki ayrı `Sahne.Tahta`; aynı görünüm merkezinde (640,353). Gece bonusunda
  çerçeve `piramit` → `piramit_duz`, `basamak1/2/5/6` blokları `step_sink` ile iner; çıkışta tersi. karar: ajan.
- **Ödeme tablosu `ozellik` bloklarıyla:** kitin `odeme` bloğu `M.payout(bet, pm100)` ile 1/100 tam sayı ister; bizim ödemeler 1/1000
  (0,004×–0,300× yol başına) olduğundan her sembol 6/5/4/3 değerlerini ×bahis yazısıyla gösterir. karar: ajan.
- **Yılan yerleşimi:** gövde hedef makaranın yanında dikey kayar (makara 1–3'te baş sola, 4–6'da aynalı), ağız hedef hücreye vurur, hücre WILD
  olur, kazanç gösterilmeden önce piramide geri batar (`sayac.yilanKazancta` = 0 testte). Ağız noktası tahmini (baş görselinin %10/%62'si);
  karelerde hedef hücreye denk geliyor (`qa/kare/yilan-*.jpg`). karar: ajan.
- **KUTU bloğu {404,0,746,632,4}:** tahta + disk + maskot tek blok olarak serbest alana ölçeklenir, logo sol üstte (dikeyde üstte ortalı). Alt sınır çerçevenin ayağı (618 değil 632,4): ilk tam koşuda çerçeve barın 6–20 px içine giriyordu (`checks boyut`).
  karar: ajan.
- **Disk halka sırası:** dış halka ilk yanar (×2), içe doğru ×5, ×10, ×25, ×100; 6–9. seviyelerde çekirdek ısınır (×200–×500). Halkalar
  zamanın saf fonksiyonu olarak döner (`rotation = yön × hız × t`), titreme olamaz. karar: ajan.
- **Maskot hareketi (şef notu 2 Ara, "yalnız yüz değişiyor"):** nefes katmanı büyütüldü (baş ±4,5 px, taç 9,6 px, kol 14 px, kuyruk 20 px
  boşta); fırlatma/kükreme klibine gövde dalışı ve tahtaya doğru hamle eklendi (gövde 13×23 px, kalp 80 px, sıçrama 85–180 px). Ölçüm
  `node tools/maskot-olc.js` → `qa/maskot-olcum.json`. Klip denetimi 0 ihlal. karar: ajan.
- **Barın üstüne taşan parçalar (400×225):** ikinci tam koşuda çerçevenin ayağı 2 px ile barın yükselen parçasına değdi (kitin serbest alanı
  yalnız bar kutusunu sayıyor). Sahne artık `[data-ui^="bar-"]` parçalarının bar kutusundan ne kadar yükseldiğini ölçüp serbest alandan
  düşer (`barTasma()`). 1280×720 değişmedi: tahta + çerçeve %83,6 Y, hücre 70,4 px; 400×225'te hücre 65,7 tasarım px (yükseklik sınırı,
  daha büyüğü bara girer). karar: ajan.
