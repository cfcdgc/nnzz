# Vampire Teller (BG22) — çalışma notları

Matematik: `math/MATEMATIK.md` (dokunulmadı). Sanat: `art/out/LISTE.md`, `art/out/OLCUM.md`. Ses: `ses/SES-NOTLARI.md`, `ses/OLAYLAR.md`.
Animasyon tanımları: `tools/anim_uret.py` (aşağıda §2). §0 v0.2.0 (28 Kasım 2026), §1–4 birleştirme turu (27 Kasım 2026).

## 00. v0.2.1 (28 Kasım 2026): kit ui-core 0.2.5 (bar BET + tam ekran karartma)
- Sahibin Mimic Overbite'ta bulduğu iki kit hatası burada da vardı (eski kitte yeni kontroller **50'de 33 FAIL**, `qa/kart/once-kit-0.2.4.log`,
  kareler `qa/kart/once-*.png`): Night Rate/Snack/Mystery açıkken BET $1.00 yazıyordu; kart açıkken bar şeridi kararmıyordu (oran 1,00 / üst 0,43)
  ve kitin `fx` sikkeleri kartın önünden geçiyordu.
- `node tools/kit-kur.js buns --ikinci yok` (ui-core 0.2.5, Buns 3.2.2; elle yazılmadı). Oyunun kendi kodu BET'i ya da karartmayı ezmiyor
  (oyun.js/sahne-oyun.js/index.html'de bar değeri yazan, kökün üstüne/`body`'ye efekt koyan kod yok; `#sahne` z'siz, kökün altında). Oyun
  kodu değişmedi; yalnız sürüm `0.2.1` (`game/oyun.js`, `tools/ayar.json`). Arka planın açık camgöbeği karo zemini kart açıkken ekranın
  geri kalanıyla aynı oranda kararıyor, ayrı bant gibi durmuyor (karede bakıldı): **karar: ajan**, dokunulmadı. Motor/matematik dokunulmadı.
- `tools/checks.js` iki kalıcı grup: `betmod` (Night Rate ×2, Midnight Snack ×100, Mystery ×250: açıkken BET = taban × maliyet ve `is-mode`,
  spin modunda ve taban bahisle gidiyor, bakiye BET kadar düşüyor, $0,10'da $0.20; kapatınca $1.00) ve `kart` (bonus giriş, bonus toplam,
  büyük kazanç × 1280×720, 720×1280, 390×844: bar şeridinin her noktası kartın anına düşüyor, bar altta; hiçbir tuval kartın/karartmanın
  üstünde değil; ekran görüntüsü çifti (kart açık / an gizli, sahne tek karede tutulur, kitin parçacıkları ikisinde de gizli) ile bar
  şeridinin kararma oranı üst şeritle aynı: alt 0,45–0,48 / üst 0,42–0,46, açık hücre 0). Sonra `qa/kart/sonra-kit-0.2.5*.log`.
- Doğrulanan: `checks` tam **175 kontrol, 0 FAIL** (`qa/bak/checks-v021.log`; std 6,774), `ui-olcum buns` **820/820**, `ses-denetim` oyun 122 +
  arayüz 37 sarı, **kırmızı 0**; `kanit.js` koşulmadı (sahne ve anim tanımları v0.2.0 kanıtından sonra değişmedi, kapı yeşil).
  `package-release.py --kuru` yeşil (aynı 12 unused) → `release/v0.2.1/` (ön yüz 438 dosya 7,4 MB, matematik 575 MB, mağaza 3,5 MB).
- Kareler: `orkestra/kanit27/BG22-v021-mystery-bet.jpg` (Mystery kapalı $1.00 | açık $250.00), `BG22-v021-bonus-giris.jpg` (giriş kartı üç
  boyutta, bar dahil bütün ekran kararmış). Doğrulanmayan: gerçek telefon/Safari; kart ve sesler gerçek hızda kulakla/gözle oynanmadı.

## 0. v0.2.0 (28 Kasım 2026, sahibin 28 Kasım sözleri; `orkestra/ORTAK-28kasim-ek.md`)

### Ne yapıldı
- **Mystery Donor kartsız:** `game/sahne-oyun.js` `OLAY.mystery` artık `hooks.mystery` çağırmaz, yalnız turu işaretler. Satın alma
  spininde motorun koyduğu 3/4/5 BONUS ay düşer; 2 ay ekrandayken kalan makaralar kitin beklentisiyle yavaşlar, duran hücreler kararır
  (ay hariç), yarasa `anticipate` (göz bebekleri ×1,3) ile sütuna bakar. Mystery açılışında beklenti süper turboda da oynar (karar: ajan).
  `fsTrigger`'da aylar sütun sırasıyla tek tek sayılır (boyalı rakam 1, 2, 3…, perdesi yükselen `moon_hit`), sonra kitin bonus giriş
  kartı. Kurallar sayfasındaki Mystery metnine "3 / 4 / 5 ay" açıklaması eklendi; paylar menü kartında ve kurallarda duruyor.
  Ayrıntı `TASARIM.md` §3b.
- **Motor ve matematik değişmedi:** `engine.js` = `game/engine.js`; Mystery kitapları zaten 3/4/5 ay koyuyordu (9.000 kitap yerel
  tarama + `checks mystery` 1.200 kitap: sapma 0, hepsinde beklenti makarası var). Yeniden derleme yok.
- **Kit ui-core 0.2.4** (`node tools/kit-kur.js buns --ikinci yok`, elle yazılmadı): sayım ortası para biriminin 2 ondalığı,
  son değer kuruş altı tam.
- `tools/checks.js`: `mystery` grubu yeniden yazıldı (kart hiç açılmıyor, ay sayısı = kitap, sayılan = kitap, beklenti makaraları =
  motorun `anticipation` dizisi, karartma > 0, süper turboda Night Shift, giriş kartında doğru ad); yeni `sayim` grubu (gerçek sayım,
  bahis $0,01, 26,8× → ara değerler `$0.xx`, son değer `$0.268`). Sürüm `0.2.0` (`game/oyun.js`, `tools/ayar.json`).
- Kanıt senaryosu `qa/bak/my020.json` (Compound Interest, 4 ay; `node tools/bak.js qa/bak/my020.json --port 8711`).

### Doğrulanan
- `node tools/checks.js`: **125 kontrol, 0 hata** (24 grup, 881 sn; `qa/checks/checks.json`, günlük `qa/bak/checks-v020.log`);
  `verify` geçti, taban std **6,774**, kit kopyaları bayt bayt.
- `node tools/ui-olcum.js buns`: **820/820**. `node tools/kanit.js`: **6/6**, K5 kırmızı bayrak 0 (`qa/bak/kanit-v020.log`).
- `node tools/ses-denetim.js`: oyun 122 + arayüz 37 dosya sarı, **kırmızı 0**. Yeni ses yok (0 kredi).
- Paket: `python tools/package-release.py --kuru` yeşil (aynı 12 `unused`, bilerek dışarıda), sonra `release/v0.2.0/`: ön yüz
  438 dosya 7,4 MB (zip 6,0 MB), matematik 13 dosya 575 MB (v0.1.0 ile aynı kitaplar), mağaza 6 dosya 3,5 MB.
- Kareler: `orkestra/kanit27/BG22-v020-mystery-spin.jpg` (2 ay ekranda, 3. makara yavaşlıyor, ilk iki sütun karartılmış),
  `BG22-v020-bonus-giris.jpg` (Compound Interest giriş kartı); o turda Mystery kartı açılma sayısı 0, sayılan ay 4.

### Doğrulanmayan
- Ay sayma rakamı ve yükselen `moon_hit` kulakla/gözle tam hızda yalnız tek karede görüldü; sesler dinlenmedi.
- Gerçek telefon, Safari/Firefox, GPU'lu tarayıcıda kare hızı denenmedi.

## 1. Birleştirme (27 Kasım 2026, birleştirme ajanı)

### Ne yapıldı
- **Sanat oyunda:** `art/out/` → `game/assets/art/{sym,maskot,fx,sahne,cerceve,logo,bonus}/`; kart kırpımları ve mağaza
  `python tools/kart_uret.py` (`game/assets/art/kart/b-*.webp`, `p-bat.webp`; `store/cover_16x9.jpg`, `tile_3x4.jpg` + katmanları);
  duvar levhaları oyunda daha doygun `python tools/sahne_doygun.py` (neden: §3). Yeni görsel üretimi yok (0 $).
- **Sahne** `game/sahne-oyun.js` (şablonunki tamamen yeniden yazıldı, motorun olaylarına göre: `mystery, reveal, gobletAdd, holdStart,
  respin, lock, fullBoard, holdEnd, drink, fsTrigger, fsSpin, wincap, fsEnd, finalWin`). Yerleşim, içme döngüsü, kilit, lamba,
  geçişler, büyük kazanç, arka plan yaşamı: kararlar `TASARIM.md` §5 ve §8c.
- **Kabuk** `game/oyun.js`: 6 mod + gizli Blood Moon (menüde yok), kurallar (sikke tablosu ödeme sayfasında, her bonus, Mystery
  %60/%33/%7, ay olasılıkları, mod RTP'leri, maks. 5.000×; bütün sayılar motorun `T` tablosu ve `math/report.json`'dan), 3 giriş paneli,
  `mystery.sonuclar` (Blood Moon `ust: true`), bonus giriş kartı görselleri, social (stake.us) metinleri (stake → spike, deposit → coin...),
  ses bağlantısı (Ses.kur iki paket, `SahneOyun.sesSuz` filtresi: makara başına tek iniş sesi, tahtanın `win`'i yutulur; kabuk anları
  `bigwin_*`, `count_end`, `bonus_card`, `total_card`, `mystery_card`).
- **Animasyon** (animasyon ajanı, bu turun içinde): 7 sembol × `land/idle/win/anticipate` (+ COIN `lock`, `drain`) ve 12 durumlu yarasa
  kuklası; denetim ihlal 0 (§2).
- **Ses** (ses ajanı, bu turun içinde): 44 olay, 122 çekim, 3 müzik; kırmızı 0 (`ses/SES-NOTLARI.md`).
- **Testler** `tools/checks.js` (oyunun kurallarına göre 23 grup, motorla bulunan kimlikler; rastgele spin döngüsü yok), `tools/k6-kiyas.py`,
  geliştirme aracı `tools/bak.js` (senaryo JSON'u: `qa/bak/*.json`; kanıt kareleri `qa/bak/kare.json`).
- `tools/ayar.json`: `pakete` (`assets/art/kart`, `assets/art/sym`: kodun adını birleştirerek kurduğu kurallar/kart resimleri), `magaza: store`.

### Doğrulanan (sayılarla)
- `node tools/checks.js` tam koşu, gerçek sahne: **118 kontrol, 0 hata** (23 grup, 174 sn; `qa/checks/checks.json`). Gruplar: kurulum
  (kit kopyaları, motor = game/engine, `verify` geçti, **taban lookup std 6,774** değişmedi, klip denetimi, her olay tipinin işleyicisi),
  açılış (tahta+çerçeve **%74,9 Y**, yatay merkez, çerçeve ile bar arası ≥ 6 px, 20 sembol idle'da), kurallar (her resim yükleniyor, sikke
  tablosu, %60/33/7, %96,69, 5.000×), tur (içme, kadeh → göbek, tut-ve-çevir: her sikke bir kez kilit, lambalar sonda sönük), altsent,
  bonus, yapışkan (Compound Interest), skip, slam, turbo, otomatik, alım (5 kart, gizli yok), ante, snack (dolu tahta → göbek ×2),
  mystery (kart %60/33/7, Blood Moon en üst, göbek ×5), replay, social, büyük kazanç, maks. (doğal tur), boyut (720×1280, 390×844,
  400×225, 1920×1080, 1280×720), klip, hata, temizlik.
- **Kuruş altı tam:** bahis $0,01, 4,6× tur → bar kazancı **$0.046**, bakiye **$1,000.036** (RGS 1.000.036.000 atomik); kare
  `orkestra/kanit27/BG22-altsent.jpg`, kontrol `checks altsent`.
- `node tools/ui-olcum.js buns`: **820/820** (10 boyut).
- `node tools/kanit.js`: **6/6** (denetim, şerit, maskot 12 durum, geçiş, hareket, ölçüm). Boşta 4 sn'de hiç kıpırdamayan blok **%2,3**
  (≤ %12; ilk ölçüm %69,6 idi: floresan titremesi eklendi). K5 ölçümü (`qa/kanit/olcum.md`) kırmızı bayrak **0**.
- `node tools/ses-denetim.js`: oyun paketi 122 dosya sarı, arayüz 37 dosya sarı, **kırmızı 0**.
- Maskot oyunun içinde tam boy (1:1 kırpım), 12 durum: `orkestra/kanit27/BG22-maskot.jpg` (bakıldı: yüzü örten uzuv, kopuk parça,
  ters kanat yok; eller başlıkta, ayaklar boruda).
- Paket: `python tools/package-release.py --kuru` yeşil, 12 `unused` okundu (ham 0,46 bonus kartları, ses denetim sayfaları, kit
  meta dosyaları: hepsi bilerek dışarıda), sonra `release/v0.1.0/`: ön yüz 438 dosya 7,4 MB (zip 6,2 MB), matematik 13 dosya 575 MB
  (zip 538 MB), mağaza 6 dosya 3,5 MB + `manifest.json`.

### Kararlar (karar: ajan)
- Yerleşim hücre 116 yerine sığan en büyük ölçek (1280×720'de hücre ~96 px), tahta+çerçeve %74,9 Y; yarasa ×1,15.
- Sikke değerleri para olarak (bahis × değer) yazılır; bahis değişince bütün sikkeler yenilenir (`SahneOyun.degerTazele`).
- Kilitli hücre plakası şeridi örter (hold-and-respin'de yalnız açık hücreler döner gibi görünür; motor da yalnız onları değiştirir).
- İçme sayacı çerçevenin alt bandında (tahtanın ortasında sembolleri örtüyordu, ilk bakışta görüldü).
- Arka plan: floresan titremesi tek "olay"; hareket ölçümü (§3) bunu istiyor, sahne yine sakin (oda 0,2 sn %13 kararır).
- Büyük kazançta tek ayakla sallanma sahne kodunda (kuklanın kökü klipte dönmez; kit denetimi kök dönmesini yasaklıyor).
- Uyarı lambasından duvara dönen ışın denendi, başsız tarayıcıda görünmedi (büyük döndürülmüş sprite); çıkarıldı, lamba yalnız nabız atar.

## 2. Animasyon (animasyon ajanı, 27 Kasım 2026)
- `python tools/anim_uret.py [--qa]` → `game/assets/semboller/{COIN,GOBLET,MOON,GAR,STK,HOL,MIR}.json`, `game/assets/maskot.json`.
  Dinlenme pozu `art/out/sym/semboller.json` ve `art/out/maskot/maskot.json`'dan; `--qa` şerit listesi + önizleme dokuları.
- Klip denetimi (`kits/sahne/kanit/klip-denetim.js`): ihlal 0, uyarı 0; kazanç benzerliği en çok 0,79 (sınır 0,85), iniş en çok 0,84.
  Şeritler `qa/anim-serit/` (29 PNG), kontrol sayfası `qa/anim/serit-sayfa.jpg`.
- Semboller: COIN (ağır iniş + damla, `lock` buz halkası "çıt", `drain` kararma), GOBLET (eğilip kanı sol-yukarı taşırır, gövde ≤ 5,9°),
  MOON (yarasa kalkıp konar), GAR (zıplar, ışıltı), STK (çakılır, toz), HOL (mantar fırlar), MIR (parıltı boş camda dolaşır).
  `val` yuvası COIN ve GOBLET'te (sahne boyalı rakamı takar).
- Maskot: `idle` (nefes/kırpma/bakış + `wing_fold`, `ear_flick`), `spin, lick, drink (tutulur), burp, disgust, anticipate (tutulur),
  react_small, react_big, bonus, sad, full_board`, ek `belly_jiggle`. Gövde/kök/ayaklar anahtarlanmaz; eller ±3°.

## 3. Ölçümler (oyun ekranı, 1280×720)
| ölçü (`bizim-fark-olcum.py`) | BG22 boşta | BG22 içme | Paperclip Deal with the Devil | Paperclip Kraken Slayer |
|---|---:|---:|---:|---:|
| tahta+çerçeve Y | %74,9 | %74,9 | %79,7 | %79,0 |
| hücre px | 96 | 96 | 104 | 97 |
| koyu (V<10) | %3,1 | %2,9 | %19,6 | %8,1 |
| canlı piksel | %17,3 | %16,2 | %18,9 | %19,5 |
| **tek ton payı** | **%38** | %40 | %48 | %42 |
| zemin V / tahta V | 79 / 36 | 79 / 42 | 41 / 32 | 44 / 38 |
Tek ton: sanatta %57, oyun ekranında ilk ölçüm %53 (kırmızı: sikke, conta, kanatlar, logo). Duvar levhası doygunluğu ×2,0 → %47,
×3,2 → %40–41, **×3,8 → %38** (karar: ajan, conta korundu). Karşılaştırma sayfası `orkestra/kanit27/BG22-k6-kiyas.jpg`.

## 4. Doğrulanmayan / denenmeyen
- Sesler kulakla dinlenmedi (yalnızca dalga denetimi). Testler `mute=1`; motorun tarayıcıda çaldığı ayrıca ölçülmedi.
- Gerçek telefon, Safari/Firefox, görünür pencerede/GPU'da kare hızı denenmedi (başsız yazılım çizimi).
- Davranış testleri hızlı modda (`hizli=1`, `sahneHiz=6`); tam süre yalnızca `buyuk` grubunda ve kanıt karelerinde.
- Hakem paneli koşulmadı (görevde yok).
