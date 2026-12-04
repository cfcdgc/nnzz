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

## 2 Aralık 2026 gece: düzeltme turu (v0.2.0, ön yüz v2, matematik değişmedi)
İş emri: `orkestra/k2-2aralik/DUZELTME-2aralik-gece.md`. Kit ui-core 0.3.1'e çıktı (`node tools/kit-kur.js`).

- **Bonus girişleri:** kitin kartı yerine her bonus için oyunun kendi tam ekran sahnesi var (`game/sahne-oyun.js` bölüm 5, `SAHNE.fifth/serpent/night`).
  - Her sahnede boyanmış bir sahne levhası, boyanmış başlık ve boyanmış rakamlarla spin sayısı var. Başlıklar ve rakamlar `art/build_giris.py` ile, görsel model 5 çağrı 0,177 $.
  - Jaguar her sahnede ikinci bir kukla olarak rol alıyor.
  - **Fifth Sun:** alacakaranlık. Jaguar zirvede sıçrar, kalbinin ateşi doğan güneşe uçar, güneş tutuşur (ışınlar, flaş, kıvılcım).
  - **Feathered Serpent:** yeşim fırtına. Şimşek çakar, yılan ormandan yükselip vurur, jaguar ona kükrer.
  - **Night of the Jaguar:** karanlıkta iki altın göz. Ay çıkınca jaguar görünür, sıçrar ve kükrer, mangallar parlar.
  - Süreler 2,6–3,0 sn (sayım dahil), sonra son kare tutulur. Dokunuş son kareye atlar, `hizli` hemen biter.
  - Çıkış 0,75 sn: kamera tahtaya dalar, sahne söner, bonus görünümü altta hazırdır.
  - karar: ajan (iş emri sahneyi istiyor; anlatım üç bonusun kendi efsanesinden, bonus tahtasının görünümüyle uyumlu).
- **Kazanç hatları:** önce bütün yollar birlikte 0,5 sn (turbo ve otomatikte 0,4 sn) görünür. Sonra en fazla bir tur tek tek gösterilir (yol başına 0,3 sn, ancak toplam 1,45 sn'ye sığarsa).
  - Ardından karartma, çerçeve ve iz kalkar; ortam saatiyle ~2 sn.
  - Yeni spin bu gösterimi iptal eder. Bonus spinlerinde de aynı kural geçerli.
  - karar: ajan (sahibin "hatlar ekranda kalıyor" kırmızı bayrağı; ölçüm `AW29-hat.jpg` ve checks "win marks fade").
- **Maskot anatomisi:** ayrıntı `qa/kanit/anatomi.md`.
  - Boşta ön kol aşağı sarkıyordu; artık dirsekten bükülü ve eli tahta kenarında (`comelme`: `kol_on_ust 25°`, `kol_on_alt 130°`). Böylece alttaki iki pençe ayak olarak okunuyor.
  - Sad pozunda yakutlu kol başın arkasında kalıyordu; artık yana iniyor.
  - Yeni sanat yok, yalnız poz verisi değişti. karar: ajan.
- **Mystery karartması:** `karartRenk 0xb8b8c0` (yaklaşık %30 karartma; şef kararı: en koyu sütun spin öncesinin %65'inin altına inmez). Gerilim uzaması 0,7 sn (turbo 0,35). karar: iş emri.
- **Ölçümler** (`qa/kanit03/olcum.json`, `orkestra/kanit03/`):
  - **Hat (spin 68, 3 yol):** spin bitiminden 1,5 sn sonra karartma, çerçeve ve iz 0. 3 sn'de tahta, elle temizlenmiş haliyle aynı parlaklıkta (%100).
  - **Mystery (alım 10000001):**
    - En koyu sütun, kare kare spin öncesine göre en az %68,8 (hedef ≥ %68); tahta geneli en az %88,3. Gerilimle yavaşlayan sütun karartılmaz.
    - Gerilim uzaması sütun başına 0,7 sn.
    - Yeni matematikte makara 1–2 her alımda BONUS (ayrı matematik ajanı).
  - **Bonus girişleri (1280×720):**
    - Fifth ~2,7 sn, Serpent ~2,6 sn, Night ~3,0 sn (12 spinin sayımı dahil; gerçek zamanlı hesap). Sayım kitin gerçek zamanlı sayacı, ölçüm adımlı saatle ±0,3 sn.
    - Sahne sonrası "Tap to continue" ipucu sayının altında, örtüşmüyor.
- **Testler:**
  - `checks.js` 135/0 FAIL;
  - `ui-olcum aw` 820/0;
  - `kanit.js` hepsi ok (0 kırmızı bayrak);
  - `ses-denetim` 0 kırmızı (oyun 15, ui 7 sarı);
  - paket `release/v0.2.0/`.
- **Ses:** bu turda yeni ElevenLabs kredisi harcanmadı (0 / 300). Sahneler mevcut sesleri kullanıyor.
- **Dikey (390×844) Serpent girişi:** levha odağı jaguarla yılanın arasına alındı (`odak 500`); jaguar ekran kenarında kesilmiyor. karar: ajan.
- **Test aracı dersi:** `Sahne.step` bir çağrıda yalnız bir bekleme halkasını ilerletiyor; zincirli sahnelerin kareleri yanlış ana düşüyordu. Kanıt araçları artık `Sahne.test.ilerlet` kullanıyor.
- **Kit:** 3 Aralık turunda tek kayıt: mod toast'u tahtanın alt sırasına oturuyor (`orkestra/istekler-kit.md`); oyunda spin başında kapatılıyor.
- **Görsel denetim çekimleri:** `orkestra/kanit03/AW29-kirpim/` (1920x990 + 390x844, `tools/kirpim.js`, liste `LISTE.txt`). İlk set (denetimden kalan) `AW29-kirpim-v1/`.

## 3 Aralık 2026: bağımsız görsel denetim düzeltmesi (12 kırmızı, `orkestra/kanit03/AW29/denetim/DENETIM.md`)
- **Maskot anatomisi:** jaguar artık her yer pozunda iki tabanı taşta duruyor (dinlenme `durus`, tabanlar gövde pivotunun 148,5 px altında; `tools/kukla-poz.py` sayıyor). Kalpli kol (gövdenin arkasında) -20…-155° arasında, başın arkasına hiç girmiyor: react_small / anticipate'te boş kol bandı ve tüylerin arasından çıkan yakut kalktı. react_big'deki beyaz leke iniş tozunun bacak ortasında doğmasıydı; toz artık tabanlarda. Kalça diskleri ayakta pozlarda peştamal kenarının altında kalıyor. Sayım `qa/kanit/anatomi.md`. karar: ajan.
- **Havada maskot:** tahtanın sağındaki taş basamakta duruyor (yatay x 1090, tabanlar y 318); dikeyde logonun yanında, solda, aynalı ve tahtanın dışında. Sıçrama yalnız react_big ve bonus_trigger içinde kısa. sad için yeni boyalı üzgün baş (`bas_uzgun.webp`, ağız kapalı, 1 görsel), çene gizli. karar: ajan.
- **Bonus girişleri:** her bonusun kendi duruşu: Fifth iki kol V ile güneşe, Serpent geniş savaş duruşu, Night başı geride aya kükreme. Jaguar levhada tabanlarıyla duruyor; dikeyde küçük (0,78 / 0,6) ve ekrandan taşmıyor.
- **Yılan girişi:** gövde ekranın sağ kenarının dışından çapraz uzanıyor, bara girmiyor; baş gövdenin kesik üst ucunu örtecek kadar kaydırıldı (tahtadaki yılanda da).
- **Night bonus tahtası:** giriş sahnesinden sonra basamak taşları anında gizleniyor (tahtanın üstüne inmiyor).
- **Bonus tahtası çekimi:** giriş çıkışı bitip makara dönmeden alınıyor; ilk bedava spin 0,15/0,3/0,45 sn karelerle maske kontrolü.
- **Monstera / sarmaşık:** sarmaşık kaldırıldı; monstera çerçevenin arkasında, sapları piramit taşının arkasından çıkıyor. Dikeyde heykel, mangal, monstera gizli (13 px taş şeridi kalktı).
- **Disk:** pasif halde siyah plak yerine soluk yeşim-taş güneş taşı (`disk_tas.webp`, `art/build_disk_tas.py`, API yok); tepesi ekranda.
- **Toast:** "Mystery Sun on" spin başlarken kapanıyor. Büyük kazanç kartında tahta %62 karartılıyor, "Tap to continue" okunuyor.
- **Harcama:** görsel toplam 1,228 $ (tavan 1,85 $), ElevenLabs 0.

## 3 Aralık 2026: 2. denetim turu (8 kırmızı, `orkestra/kanit03/AW29/denetim2/DENETIM.md`)
Kural `orkestra/k2-2aralik/DENETIM-DONGUSU.md`: kök düzeltme; uç noktalar kodla ölçülür (`tools/kirpim.js` → `UC-OLCUM.txt`).
1. **Kuyruk iki uçlu:** kök, `kuyruk3` sanatının koyu ucu üstte boyanmış ve pivot o uçtaydı. Parça artık ince ucundan asılı (pivot 0,31 / 0,965, dinlenme +180°). Kuyruk tek parça okunuyor, tek ucu var. sad ve çömelme pozlarında kuyruk ucu zeminin üstünde. karar: ajan.
2. **react_big lekesi:** kök, iniş tozu. Kaldırıldı; yalnız sarsıntı kaldı.
3. **Yılanın iki boynu:** kök, boyalı başın arkasında kendi yeşil boyun parçası vardı; gövde de başa ayrıca giriyordu. Baştaki parça silindi (`art/build_yilan_boyun.py`, API yok, asıl `art/gen/raw/yilan_bas_orijinal.webp`). Tahta yılanı ve giriş yılanı aynı dokuyu kullanıyor.
4. **Telefonda yılan:** yılan küçültüldü (0,5), bütünüyle görünüyor. Tapınağın sağında ormanın içinden yükseliyor (orman çizgisinde maske, bardan çıkmıyor). Jaguar 0,5 ölçekle tapınak tepesinde.
5. **Night tahtası:** Night ilk kareden tek 6×7 dikdörtgen. Basamak taşları hücrelerin üstüne hiç gelmiyor. Tahta her an maskeli (`maske: 'hep'`). Bütün dikdörtgeni altın kenar çerçeveliyor (`cerceve.geceKenar`). Giriş sahnesiz açılışta kenar bir kez parlıyor.
6. **Telefonda Night maskotu:** Night'ta jaguar tahtanın üst kenarına, diskin soluna çıkıyor (`MASKOT_YER.portGece`). Hücrelere değmiyor. Taban oyununda telefonda x 426 (sol kenarda kesilmesin diye).
7. **Disk:** pasif hâl için tek görsel üretildi: yeşim güneş taşı, ortada güneş yüzü, Nahui Ollin, 20 gün glifi (`disk_gunes_tasi_v1`, 0,050 $). Altın kenar ve dikenlerin içine oturtuldu (`art/build_disk_tas.py`). Disk 0,8 ölçek ve y 68: yüz tahtanın üstünde kalıyor. Pasif hâlde göbek gizli.
8. **Big win dikdörtgeni:** karartma artık yalnız oyundaki tahtanın hücreleri (basamaklı ya da Night dikdörtgeni); gökyüzü ve disk kesilmiyor. Kart / bar tutarsızlığının kökü kitte (ui-core 0.3.2); oyunda kendi para sayacı yok.
- **Sarılar:** Fifth girişindeki zıplama yerine iki kol V duruşu, Night girişindeki sıçrama yerine kükreme; ikisinde de jaguar taşta kalıyor, tepesi pencerede.
- **Görsel harcama:** 1,278 $ / 1,85 $.
- **Kit 0.3.2** (`kit-kur aw … --tam --ikinci yok`): kart sayarken barın WIN/TOTAL alanı boş; `buyuk-kazanc-sayim` ve `bonus-toplam-sayim` kareleri bunu gösteriyor.
- **Klip denetimi:** react_big sıçramasında gövde eğimi -17° → -6° (yanal kayma %8 → %5 altı); kuyruk havada çömelme eğrisini koruyor. Giriş jaguarı (Fifth / Night, yatay) 0,74 ölçek: tepe pencerede.
- **Sonuçlar (3 Ara):** checks 135/0 FAIL; kanit hepsi ok; ui-olcum aw 820/0; ses-denetim 0 kırmızı; anatomi `qa/kanit/anatomi/`. Mystery: karartma 0xb8b8c0 (%28), en koyu sütun en az %68,6, tahta en az %88,5. Uç noktalar `orkestra/kanit03/AW29-kirpim-v3/UC-OLCUM.txt`: maskot ve giriş jaguarı her karede pencerede. Yılan kutusu "sağ, bar" yazıyor; bunun sebebi ekran dışından giriş (yatayda gövde sağ kenarın ötesine bağlı, dikeyde orman çizgisinde maskeli).
- **Çekimler** `orkestra/kanit03/AW29-kirpim-v3/` (önceki setler `-v1`, `-v2`). Paket `release/v0.2.0/`.

## 3 Aralık 2026: 3. denetim turu (`orkestra/kanit03/AW29/denetim3/DENETIM.md`)
1. **Kuyruk dizli / üçüncü bacak:** kök üç sert parçaydı. Kuyruk artık tek boyalı parça (`maskot_kuyruk_v1`, 0,050 $, `art/build_kuyruk.py` → `kuyruk_tek.webp`). Kökü kalçanın altında, tek yumuşak kanca, koyu uç. kuyruk2/3 kemikleri çizilmiyor. Dinlenme açısı 40°: uç kalça hizasında, her pozda zeminin üstünde. Klip denetimi 0 ihlal.
2. **Yılanın ikinci boynu:** başın boyalı boyun parçasından sonra gövdenin kendi tepesindeki yuvarlak, düz kesik ucu da silindi (`art/build_yilan_boyun.py`, asıl `art/gen/raw/yilan_govde_orijinal.webp`). Yay başın yanağının altında bitiyor.
3. **Telefonda yılan bardan çıkıyor:** giriş artık aşağıdan değil, sağ pencere kenarından yatay kayarak (yatayda 640, dikeyde 320 tasarım px).
4. **Telefonda big win maskotu örtüyor:** kart açıkken telefonda jaguar tahtanın tabanına, kartın altına iniyor (`MASKOT_YER.portKutla`); kart kapanınca basamağına döner.
- **Bonus HUD sayacı (sarı):** kök, girişin çıkışı (`gecisOrta`) ilk bedava spin geri saydıktan sonra çalışıp toplamı yeniden yazıyordu. HUD artık son "kalan" değerini tutuyor (`hudKalan`), bar ile aynı.
- **Kırmızı 5, bonus toplam kartı (kit 0.3.3, `orkestra/k2-2aralik/TOPLAM-SAHNESI-GOREVI.md`):** kit 0.3.3 kuruldu (`kit-kur aw . --tam --ikinci yok`). Toplam artık oyunun kendi sahnesi (`oyun.sayimSahnesi`, `sahne-oyun.js` bölüm 5b). O bonusun giriş levhası, set parçası (güneş, yılan, ay) ve jaguar ışıklı duruş karesinde. Jaguar iki kolu havada (`giris_gunes`). Üstte bonusun malzemesinde boyalı "TOTAL WIN" başlığı var (`toplam_adlar_v1`, 0,048 $, `art/build_giris.py` → `giris/toplam_<kind>.webp`). Tutarı kit yazıyor; satırın yeri `ctx.yer` ile veriliyor (girişteki spin sayısının yeri). Satırın arkasında yumuşak koyu gölge var. Kazanç sınırında bizim başlığımız yok (kitin MAX WIN'i orada); jaguarın arkasında altın ışınlar dönüyor, levha parlıyor. Giriş ≤ 1,1 sn (otomatikte 0,8 sn). Dokunuş ya da `hizli` duruş karesine atlar. Çıkış (`sayimSahnesiBitti`) taban görünümünü sahnenin altına kuruyor, sonra sahne 0,7 sn'de soluyor. Eski "kart arkasında kutlama" (kutla) toplamda artık çalışmıyor. karar: ajan. Tutar satırı girişteki spin sayısının yerinde duruyor; panel "Tap to continue" ipucunun altına inecekse yukarı alınıyor. Yer sabit sayıyla değil, kitin katmanından ölçülüyor: panelin `offsetHeight`'ı ve ipucunun üstü okunuyor. Kazanç sınırında kart sınırı gösteriyor ($10.000,00, bar ile aynı). Bonus payını ($9.999,92) göstermiyor. Feathered Serpent sahnesinde kolları havada jaguar daha uzun; toplamda 0,52 / 0,42 ölçekte: yatayda tepe, dikeyde sol kenar pencerede. Kontrol: `checks bonus` grubunda yeni satır (sahne bir kez oynadı ve ekrandan çıktı); `tools/kirpim.js` `toplam` durumu dört sahneyi çekiyor (fifth, serpent, night, max), her birinde giriş, sayım ortası ve duruş.
- Görsel harcama 1,376 $ / 1,85 $.

## 3 Aralık 2026: 4. denetim turu (`orkestra/kanit03/AW29/denetim4/DENETIM.md`)
- **Y1 / Y2, 1920'de jaguarın bacakları başlığın arkasında** (toplam sahnesinde Fifth ve Night; Fifth girişinin dokun karesi): kök, başlık yeri yalnız alttaki satıra göre seçiliyordu, figür hesaba katılmıyordu. Artık iki sahnede de başlık bir bandın içinde duruyor. Bandın üstü jaguarın en alt noktası: tutulan zoom'da (1,05), kutusundan ölçülüyor. Altı spin sayısı ya da kitin paneli. Başlık bu banda sığana kadar küçülüyor. `tools/kirpim.js` dokun, sayım ve duruş karelerinde figür kutusu ∩ başlık kutusu alanını LISTE'ye yazıyor (hedef 0). karar: ajan.
- **Sarı (a):** toplam sahnesi ilk kareden opak. Eski ekran soluk görünmüyor; kesmeyi bonusun ışığında 0,3 sn'lik bir parlama örtüyor.
- **Sarı (b):** MAX sahnesindeki bulanık ışın halkası kaldırıldı. Yerine oyunun kendi diski geldi: bütün halkaları yanan güneş diski (`disk_acik`), jaguarın arkasında, hafif nabızla.
- **Kit 0.3.4** (`kit-kur aw . --tam --ikinci yok`): sahne ekranda durdukça bar boş kalıyor; kazanç sınırında kart turun toplamını gösteriyor. Oyun da sınırda `bonusEnd.win` olarak turun toplamını veriyor (aynı sayı).
- MAX sahnesinin diski tutulan zoom'da pencereye sığdırılıyor (yarıçap ve merkez görünen alana göre). v5'te 1920'de diskin üst dikeni pencerenin tepesine değiyordu; dar telefonda disk pencereden genişti.
- Sürüm 0.3.0, kit ui-core 0.3.6. Çekimler `orkestra/kanit03/AW29-kirpim-v5/` (MAX kareleri disk düzeltmesinden sonra yeniden çekildi). checks 136/0, ui-olcum aw 820/0, kanit ok. Paket `release/v0.3.0/`; math klasörü v0.2.0 ile bayt bayt aynı.

## 3 Aralık 2026: 5. denetim turu (`orkestra/kanit03/AW29/denetim5/DENETIM.md`), v0.3.1
- **Y3, MAX toplam sahnesinde jaguar havada:** kök, jaguarın arkasındaki güneş diskiydi. Disk tapınağın tepesini örtüyordu; jaguar tepede durduğu halde gökte asılı gibi görünüyordu. Disk kaldırıldı. Jaguar diğer üç toplam sahnesindeki gibi tapınak tepesinde (Serpent yerleşimi, ayaklar tepe çizgisinde). Kazanç sınırını şunlar gösteriyor: yumuşak altın hale (taşı aydınlatır, örtmez), sıcak levha tonu, altın kıvılcımlar, girişte parlama ve köz patlaması. karar: ajan.
- **Y4, telefonda büyük kazanç ipucu 8 px:** v5'teki büyük kazanç kareleri kit 0.3.5'ten önce çekilmişti. `--durum buyuk` ile yeniden çekildi ve v5'e kondu.
- **S18, toplam ekranında SPINS rozeti 7 / 11:** gerçek oyunda da oluyor, ama yalnız oyuncu bonusu atlarsa. Atlanmayan bonusta son `fsSpin` `left: 0` (motorda doğrulandı). Kök kitte: atlama sürerken `fsSpin` barı güncellemiyor, `bonusEnd` de rozete dokunmuyor. Oyun sahte bir `fsSpin` çağıramıyor. `orkestra/istekler-kit.md`'ye yazıldı (AW31'in "erken biten bonus" maddesiyle aynı kök).
- Sürüm 0.3.1. Yalnız ön yüz değişti. Paket `release/v0.3.1/`.

## 3 Aralık 2026: 6. denetim turu (`orkestra/kanit03/AW29/denetim6/DENETIM.md`), v0.3.2
- **S13 (şef kırmızısı), telefonda büyük kazançta jaguar tahtanın üstünde:** `MASKOT_YER.portKutla` (tahtanın tabanı) kalktı. Kart açıkken `kutlaIzle` kitin kartını ölçüyor: başlık levhasının yerleşim kutusu (`offsetLeft/Top`, dönüşüm yok sayılıyor, levhanın damga girişi jaguarı oynatmıyor). Telefonda jaguar levhanın sol üst kenarında duruyor. Tabanı levhanın çerçevesinin arkasında (temas). Ölçeği başı pencerede kalacak kadar (en çok 0,75). Sıçramada kutusu sol kenardan 6 px içeride; bu itme yalnız büyüyor. Jaguar logonun üstüne gelirse logo kart kapanana kadar soluyor. Kart kapanınca jaguar basamağına soluyarak dönüyor.
  - Kitin anı karartması (`.ui-moment`, %50) bütün kanvası eşit örttüğü için kanvastaki hiçbir şey onun önüne çıkamaz. "Tam ışık" burada tahta perdesinin altında olmamak demek. Jaguar artık hiçbir hücrenin üstünde değil. karar: ajan.
- **Yakut konfeti gövdede leke:** kalp çeşmesi ve közler artık jaguarın hemen arkasındaki katmanda (`arkaFx`, komp içinde, efekt katmanıyla aynı uzay). Konfeti jaguarın önünden geçmiyor.
- **S2, carpan / bonus_trigger parlaması yüzü yıkıyor:** `kukre` halkası çeneden (yüzün üstü) başın ortasına ve jaguarın arkasına alındı (`arkaFx`). Yüz önde ve temiz, hale başın çevresinde.
- **S21, MAX ve Serpent toplamında ayak:** tabanlar 4,5 levha px aşağıda (1920'de ≈ 7 px, `GIRIS.serpent.toplam.ayak` 277,5). Ayak altında yumuşak koyu temas gölgesi var (`temas`, jaguarın hemen arkasında).
- **S22, 1920 büyük kazanç sayımında bacak levhanın önünde:** yatayda jaguar levhanın sağ ucundan, sıçrayan bacağı dahil, en az 10 px sağda duruyor (her karede kutu ölçülüyor, kayma yalnız büyüyor, pencereyi aşmıyor).
- **Ölçüm:** `tools/kirpim.js` `buyuk` durumunda her adımda jaguar kutusu ∩ levha ve jaguar kutusu ∩ tahta alanını LISTE'ye yazıyor. `--poz carpan,bonus_trigger` yalnız bu pozları çekiyor.
- Sürüm 0.3.2. Yalnız ön yüz değişti. Çekimler `orkestra/kanit03/AW29-kirpim-v6/`. Paket `release/v0.3.2/`.

## 3 Aralık 2026: 7. denetim turu (`orkestra/kanit03/AW29/denetim7/DENETIM.md`), v0.3.3
- **K1, Serpent ve MAX toplamında sağ ayak tepe bloğunun dışında, gölge siste:**
  - Kök: `giris_gunes` duruşunun ayakları tepe bloğunun üst yüzünden (levhada x 366–435) genişti. Jaguar da bloğun ortasının 26 px sağındaydı.
  - Yeni toplam duruşu `toplam_dur`: aynı iki kol havada, bacaklar neredeyse düz. Hem `game/assets/maskot.json`'da hem `tools/anim-uret.js`'de var.
  - Her karede `ayakSigdir` iki alt bacağın (baldır + pençe) kutusunu levha px'inde ölçüyor. Kutu blok yüzünden geniş kalırsa (yanlarda 4 px pay) jaguar bir kez küçülüyor, sonra iki ayağın ortası bloğun ortasına konuyor.
  - Temas gölgesi bloğun ortasında ve blok yüzüne kırpılı (maske); siste koyu leke kalmadı.
  - `tools/kirpim.js` duruş karesinde iki ayağın x'ini ve blok kenarlarını LISTE'ye yazıyor ("IKI AYAK BLOKTA" / "TASIYOR"). Fifth ve Night toplamında da ayak x'i ölçülüyor; orada zemin geniş teras ya da tepe.
- **S23, telefonda kartta sıçrama:** telefonda kart levhasının üstündeki jaguar artık sıçramıyor, yerinde kükrüyor. Ayağı levhanın %16'sında, güneş tacının ucundan uzak.
- **S22, 1920'de parmaklar levhanın siyah çerçevesinde:** levhanın koyu dış çerçevesi kutusunun dışına boyanmış. Pay 10 px'ten 24 px'e çıktı.
- **Kırpım:** büyük kazanç duruş karesi artık kart açıkken çekiliyor; kart kapanmışsa araç hata veriyor.
- Sürüm 0.3.3. Yalnız ön yüz değişti. Çekimler `orkestra/kanit03/AW29-kirpim-v7/`. Paket `release/v0.3.3/`.

## 3 Aralık 2026: 8. denetim turu (`orkestra/kanit03/AW29/denetim8/DENETIM.md`), v0.3.4
- **K2, telefonda Serpent/MAX toplamında yılan kuyruğu sağ kenarda kesik, bar köşesine sıkışık:**
  - Kök: 7. turda jaguarın kuyruğu için toplam sahnesinin odağı sağa kaydı (`odakP` 476). Bu, yılanın altın uçlu kuyruğunu da pencere kenarına ve barın köşesine itti.
  - Artık her karede `kuyrukSigdir` iki kuyruk ucunu CSS px'te ölçüyor:
    - yılanın kuyruğu: gövde dokusunun alt %10'u, u 0,21–0,77;
    - jaguarın kuyruğu: `kuyruk1`.
  - Telefonda yılan, kuyruk ucu sağ kenardan 12 px, bardan 10 px içeride kalana kadar sola ve yukarı kayıyor. Kayma yalnız büyüyor.
  - Yatayda yılanın gövdesi bilerek sağ kenarın ötesine bağlı; orada yalnız ölçülüyor.
  - `tools/kirpim.js` toplamın üç karesinde de iki kuyruk ucunun sol kenara, sağ kenara ve bara uzaklığını LISTE'ye yazıyor (negatif değer taşma demek).
- **S22:** Asıl kök ölçümdeydi. Levhanın kutusu `offsetLeft` zinciriyle okunuyordu ve bu, bir atanın dönüşümü yüzünden 1920'de boyalı levhanın 77 px solunu (ve 29 px üstünü) veriyordu. Jaguar levhaya değil bu yanlış kutuya göre konuyordu. Artık boyalı kutu okunuyor (`getBoundingClientRect`); levha ya da ataları sonlu bir animasyonla hareket etmiyorken boyalı kutu ile yerleşim kutusu arasındaki fark saklanıyor. Damga girişi sürerken yerleşim kutusu + saklı fark kullanılıyor. Pay 40 px, kayma tavanı 160 tasarım px. 1920'de jaguar kutusu artık x 1419'dan başlıyor, levhanın sağ ucu 1354'te. Telefonda da yer boyalı levhaya göre.
- Kırpım ölçüsü: telefonda jaguar kutusunun levhanın arkasında kalan kısmı (taban, kuyruk) tahta kesişimine sayılmıyor; LISTE "levhanın örtmediği tahta kesişimi"ni yazıyor.
- **S25 (yakutun arkasındaki koyu yarım daire):** pençenin boyalı koyu pençe/tırnak bölgesi yakutun arkasında kalıyor. Düzeltmesi pençe ya da yakut sanatını yeniden boyamak demek, ucuz değil. Bu turda yapılmadı. karar: ajan.
- Sürüm 0.3.4. Yalnız ön yüz değişti. Çekimler `orkestra/kanit03/AW29-kirpim-v8/`. Paket `release/v0.3.4/`.

## 3 Aralık 2026: 9. denetim turu (`orkestra/kanit03/AW29/denetim9/DENETIM.md`), v0.3.5
- **K3, telefonda büyük kazançta ayaklar levhanın arkasında:**
  - Kök: tabanlar levhanın çerçevesinin arkasına bilerek oturtulmuştu (levha yüksekliğinin %5'i, "temas" için). Telefonda bu, bilek bandından aşağısının görünmemesi demekti.
  - Artık iki alt bacağın (baldır + pençe) çizilen kutusu her karede ölçülüyor. Jaguar, tabanın alt kenarı levhanın üst kenarına oturacak kadar kaldırılıyor ya da indiriliyor.
  - `tools/kirpim.js` sayım ve duruş karelerinde taban alt y'sini, levha üst y'sini ve levhanın arkasında kalan ayak alanını yazıyor (hedef 0).
  - Toplam sahnelerinde ayağın önünde hiçbir şey yok. Başlık bandı tabanın altından başlıyor (LISTE "figür alt < başlık üst").
- **S26, telefonda Serpent toplamında başlığın sağ ucu yılan gövdesinde:** `adYilanSigdir`, gövde dokusunun sol kenarını 24 bantta (`YILAN_SOL`) başlığın yüksekliğinde ölçüyor. Başlık yılanın 8 px soluna, gerekirse 12 px sol kenara kadar kayıyor, ancak o zaman küçülüyor.
  - MAX'taki "MAX WIN" kitin HTML başlığı; oyun onu taşıyamaz, orada değişiklik yok.
- Sürüm 0.3.5. Yalnız ön yüz değişti. Çekimler `orkestra/kanit03/AW29-kirpim-v9/`. Paket `release/v0.3.5/`.
