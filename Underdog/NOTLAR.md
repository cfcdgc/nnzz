# UNDERDOG — çalışma notları (AW17)

## Matematik (matematik ajanı, 25 Kasım 2026)

Durum: **motor, yayın tabloları ve doğrulama tamam.** `node math/verify.js` → "All checks passed." (`math/verify.log`,
`math/validation.json`). Commit yok, Studio'ya yükleme yok. Sahibe soru sorulmadı; kararlar `TASARIM.md` §1 ("Çarpanın uygulanışı" satırı ve son 17 satır) ve §5.

### Dosyalar
| Dosya | Ne |
|---|---|
| `engine.js` = `game/engine.js` (bayt bayt aynı; `run.js` kopyalar, `verify.js` karşılaştırır) | Tek kural kaynağı, UMD (`UnderdogEngine`), deterministik `playRound(mode, id)`. Bütün ayar sayıları baştaki `T` bloğunda |
| `math/run.js` | Katmanlı kimliklerle simülasyon, küçük üstel eğme, `publish/` yazımı, `math/report.json`, `game/demo-pack.js` |
| `math/verify.js` | Studio kontrollerinin yerel taklidi; kitapları **kendi kural kopyasıyla** yeniden oynatır |
| `math/report.json` | Yayın tablolarından sayılar (RTP, isabet, maks. kazanç, bonuslar, risk, büyük kazançta çarpan payı) |
| `math/EVENTS.md` | Sahne ajanı için olay sözleşmesi + örnek tur |
| `math/ornek-turlar.json` (`math/ornek.js` üretir) | Test ve kanıt için tur kimlikleri (hepsi yayın tablolarında var) |
| `math/olcum.json` (`math/olcum.js` üretir) | Toplam / çarpım karşılaştırması ve eşik sıklıkları (doğal motor, eğmesiz) |
| `math/scan.js`, `probe.js`, `tune.js`, `sweep.js` | Ayar yardımcıları (hiçbir şey yazmazlar) |
| `publish/` (304 MB) | `index.json`, 6 × `lookUpTable_<mod>_0.csv`, 6 × `books_<mod>.jsonl.zst`. Elle düzenlenmez |

Komutlar (klasörün içinden; 1 dakikadan uzun olanlar `node <kök>/orkestra/sira.js AW17-mat -- ...` ile):
`node math/run.js` (tam derleme, bu makinede yük altında ~14 dk) · `node math/run.js --dry --scale 0.3` (yazmadan hızlı
deneme, ~1 dk) · `node math/verify.js` (~8 dk) · `node math/ornek.js` · `node math/scan.js all 100000` · `node math/olcum.js`.
**Motor değişirse hepsi yeniden derlenir** (`run.js` → `verify.js` → `ornek.js`); `--modes` ile kısmi derleme `index.json`,
`report.json` ve `demo-pack.js` yazmaz.

### Nasıl kuruldu
- Kimlik = katman × 10.000.000 + sıra. Katman, kuralın **ilk** çektiği şeyi sabitler: ana oyun / ante için açılış spininde
  BONUS'lu makara sayısı (0–2, 3, 4, 5), Mystery için sonuç (boş / Dinner Bell / Feeding Frenzy / Off the Leash). Her katman
  kendi tur sayısıyla örneklenir ve tablodaki payı tam doğal olasılığıdır (binom; Mystery'de yazılı paylar). Başka hiçbir şey
  koşullanmaz; kurgulanmış ya da güçlendirilmiş tur yok.
- Tur sayıları: ana oyun ve ante 500.000 + 60.000 + 25.000 + 15.000; One Big Bite 200.000; Dinner Bell 100.000;
  Feeding Frenzy 100.000; Mystery 20.000 + 30.000 + 30.000 + 40.000. Toplam 1.720.073 kitap.
- Maks. kazanç turları katman içinde ayrı gruptur; olasılığı o katmanda bakılan bütün kimliklerdeki doğal sıklıktır. Seyrek
  olduğu katmanlarda (Dinner Bell) yalnız maks. kazanç turlarını tutan genişletilmiş arama yapılır (20 tur bulunana kadar).
- RTP: mod başına tek üstel eğme (log-ödeme üstünde), katman payları sabit. Doğal RTP → eğme: ana oyun %97,90 → −0,0081 ·
  ante %96,10 → 0,0007 · One Big Bite %96,68 → −0,0053 · Dinner Bell %95,76 → 0,0042 · Feeding Frenzy %95,98 → 0,0032 ·
  Mystery %95,91 → 0,0052. Yayın RTP'si altı modda %96,22.

### Ne ölçüldü (kanıt dosyası)
- Altı modun RTP'si, isabeti, maks. kazanç sıklığı, P(≥ 5.000×), P(≥ 10.000×), bonus ortalamaları, Mystery payları:
  `math/report.json`; bağımsız tam sayı hesabıyla yeniden: `math/verify.log`, `math/validation.json`.
- `verify.js` 1.720.073 kitabın **her birini** olaylarından yeniden oynattı: kemikler ve künyeler, her yol kazancı kaba kuvvetle
  yeniden sayıldı (motorun çarpım formülünden bağımsız), çarpanlar (toplam / çarpım), spin sayaçları, +4 spin, 10.000× tavanı,
  tur toplamı; katmanın sabitlediği olgu; katman paylarının doğal olasılığa eşitliği; One Big Bite'ta sıfır ödeme olmadığı;
  4.258 kitap (her 500'üncü ve bütün maks. kazanç turları) motorla bayt bayt karşılaştırıldı.
- Denetleyicinin gerçekten yakaladığı küçük derlemede denendi: bozulmuş CSV satırı, denetleyicide değiştirilmiş çarpan kuralı,
  değiştirilmiş ödeme ve değiştirilmiş "yalnız WILD yol" kuralı dördü de "Some checks failed." verdi (kalıcı test dosyası
  yazılmadı; bu oturumda elle yapıldı).
- Toplam mı çarpım mı: `math/olcum.json` (2.000.000 ana oyun spini, 200.000'er bonus; doğal motor). Karar ve sayılar
  `TASARIM.md` §1.
- Dürüstlük ölçümleri: kemikli spinlerin %74'ü kazanıyor (ana oyun); kemik / BONUS / WILD tahtadan bağımsız çekiliyor
  (motor kodu); ana oyunda tek çarpan (200.000 spinde iki farklı çarpan 0 kez).
- Büyük kazançta çarpan payı (`report.json` `bigWins`): ≥ 100× turlarda kazancın künyeden gelen payı ana oyun %98,0 ·
  ante %97,9 · One Big Bite %95,9 · Dinner Bell %97,8 · Feeding Frenzy %97,8 · Mystery %98,7.

### Ne ölçülmedi / denenmedi
- **Studio'nun kendi kontrolleri ve risk formülleri.** `verify.js` yerel bir taklittir (ETL / CVaR formülleri tahmin). Studio'ya
  hiçbir şey yüklenmedi.
- **Başka ızgara / yol sayısı.** Şefin kararı (5×4, 1.024 yol) ölçüldü ve korundu; 5 satır, sabit hat ya da 243 yol gibi
  seçenekler denenmedi. Ödeme tablosunun başka sürümleri de denenmedi (taslak hedefi tuttuğu için değiştirilmedi).
- **Oturum hissi:** bakiye ömrü, kayıp serisi uzunluğu, "N spinde bir şey oldu mu" ölçümleri yapılmadı. Yüksek isabet (%52,8)
  küçük kazançlardan gelir; spinlerin yarısı 0,05× ya da altında öder.
- **Bonus ortancaları fiyatın altında** (Dinner Bell ~35× / 100×, One Big Bite ~43× / 100×, Feeding Frenzy ~134× / 300×).
  Sahibin "az ama dev çarpan" tercihine göre bilinçli; sahibe gösterilmedi.
- Doğal RTP örnekleme gürültüsü taşır (ana oyunda 500.000 spinle ±%1–2: nadir ×250/×500 kemikler). Yayın tablosunun RTP'si
  kesindir; motorun "sonsuz örnek" RTP'si ayrıca hesaplanmadı (kapalı çözüm yok).
- Ana oyunun maks. kazanç sıklığı (4,85 milyonda bir) katman başına 20–102 doğal turdan tahmin: ±%20–25 belirsiz. 10 milyonda
  bir sınırının ~2 katı içinde; payı büyütmek istenirse Dinner Bell tablosunda ×250/×500 biraz artırılır (yeniden derleme).
- Ön yüzle uçtan uca oyun, replay, kuruş altı tutarın ekranda gösterimi: sahne/kabuk ajanlarının işi, burada denenmedi.
- `publish/` 304 MB: örnek oyunlardan (235–277 MB) büyük. Küçültmek için ana oyun / ante bonus katmanlarının tur sayısı
  azaltılabilir (maks. kazanç tahmini kabalaşır).

### Sahne ajanına notlar
- Olaylar ve alanlar: `math/EVENTS.md`. Tutarlar bahsin yüzde biri (200 = 2×); 0,10 bahiste 145 = 0,145 (tam gösterilir).
- Örnek turlar `math/ornek-turlar.json`: sıfır / küçük / kuruş altı kazanç, 20× / 50× / 150× / 500×+, her bonusun tetiklenmesi
  ve +4 spin, Mystery'nin dört sonucu, maks. kazanç (her mod), One Big Bite (tipik, en düşük, ×250+ kemik, kemik dolu makara),
  en çok kemikli spin, en uzun bonus, en büyük künyeler, pati tokadı, yalnız WILD'den yol, boşa giden künye, 2 BONUS ama bonus yok.
- Ana oyunda spin başına tek çarpan; bonuslarda `win.parts` iki satır olabilir (3'lüler ve 4/5'liler).
- Off the Leash'te kemik "+N", künyeler çarpılır; diğer her yerde kemik "×N", künyeler toplanır.

## Ses (ses tasarımcısı ajan, 25–26 Kasım 2026)

**Sesleri kimse dinlemedi.** Yalnızca ölçüldü. Dinleme sayfası `game/assets/ses/denetim/dinle.html`, rapor `game/assets/ses/denetim/ses-denetim.md`,
kanıt `orkestra/kanit/AW17-ses-denetim.md` (+ `-1..4.png`). Bağlama listesi `ses/OLAYLAR.md` (`ses/kaynak/olaylar_yaz.py` manifestten üretir).

- Hat: `ses/kaynak/istem.json` → `kits/ses/araclar/ses-uret.js` (tavan 5.000) → `ses-master.py` → `game/assets/ses` → `ses-denetim.py`.
  Denetim **sarı: 0 kırmızı, 14 sarı**; 68 olay (60 dosyalı, 8 takma ad), 162 efekt çekimi + 2 müzik döngüsü, paket 3,64 MB (mp3 + webm).
- Harcama: ElevenLabs defteri (`ses/kaynak/ses-harcama.jsonl`) **3.651 / 5.000 kredi** (müzik dahil). İlk tur (önceki ajan) 2.728; bu tur 923
  (51 + 26 + 14 + 25 + 3 + 2 + 1 çekimlik yedi ek üretim).
- Müziğin `master` sonrası manifestten düşme hatası (kit): tam efekt master'ı `tracks`'i siliyor; her tam koşudan sonra `--muzik` koşulmalı
  (`orkestra/istekler-kit.md`).
- `istem.json`'da bazı olayların `n` değeri çekim sayısı değil **aday sayısıdır** (`land_bone` 10, `anticipation_end` 8, `paw_swat` 8,
  `land_high` 5, `win_helmet` 5, `win_low_1` 4): master eleme kapısından geçen bütün ham çekimleri pakete alır, manifestteki `missing.takes`
  bu yüzden "6/10" gibi görünür. **ses-uret.js'i bu olaylarda yeniden koşma** (eksik sandığı adayları yeniden üretip kredi harcar).
- karar: ajan — `land_bone`, `land_high` `"lim": 9`, `win_low_1` `"lim": 6` (master'ın sınırlayıcı payı; varsayılan 6 / 4): kemik vuruşu doğası
  gereği sivri. Ret klasöründen geri alınan "en az sivri" üç kemik, iki miğfer ve bir düşük kazanç çekimi 9 dB'de de geçmedi (yeniden ret);
  pakete girmedi. Etkisi: bu olayların geçen çekimleri 6–9 dB sınırlandı (vuruşun ucu biraz körelir; kulakla bakılmadı).
- Kontrol sayfasına bir kez bakıldı (4 sayfa tek küçük sayfada): boş ya da düz bip yok; `win_lyre_2`'nin ikinci üretimi tek, düz bir 200 Hz
  sönümü gibi göründüğü için yeniden üretildi. Bonus imzaları (`bonus_frenzy`, `bonus_leash`, `bonus_bite`, `bonus_dinner`), `bigwin_epic`,
  `bigwin_max` ve ortam yatağı tek çekim (nadir olay; tekrar riski düşük).

### Sarılar ve gerekçeleri (bilerek bırakıldı)
| Sarı | Gerekçe |
|---|---|
| `spin_start` vuruş sayıları 2/3/2/1 | zincir gerilmesi / taş sürtünmesi doğası gereği değişken; tek atışlık çekim farklı ama aynı karakter (zincir+taş). Yeniden üretim kredisi ret oranı yüzünden değmez. |
| `reel_spin_2` seviye −20,3 / −20,5 dB (hedef −16) | döngü sınırlayıcıdan geçmez; tepe −2 dBFS'e dayanıyor (peak bound). Oyunda `vol: 0,7` ile zaten kısık çalınıyor. |
| `reel_stop` ↔ `reel_stop_4` benzerlik 0,958 | ikisi de "ahşap kapı sürgüsü / sandık kapağı" tok vuruşu; kırmızı eşiği (0,97) altında, motor her çalışta perde ±%4 ve makara başına `semis` merdiveni verir. 5 çekimden 4'ü pakette. |
| `land_bone` çekimler arası 3,2 dB | sivri vuruşlar hedefe çıkamıyor (2,9 dB'e kadar peak bound); seviye eşitlemek için daha çok sınırlama vuruşu bozar. |
| `bone_grab_snarl` 3,6 dB | sert ısırık çekimleri sivri (peak bound 1,9–2,1 dB); 3. çekim hedefte. |
| `win_helmet` 3,4 dB | metal çınlama çekimlerinden biri peak bound. |
| `win_small` 3,3 dB | fagot çekimleri; biri sınırlayıcıda hedefin altında kaldı. |
| `win_big_3` gövde %4,0 (eşik %4) | eşiğin tam sınırında; motor ayrıca `body: 0,7` gövdesi ekler. |
| `bonus_bite` (webm) gövde %3,8 | mp3'te eşik üstü; Opus kodlaması alçak bandı biraz kısıyor. Motor `body` ekler. |
| `anticipation` seviye −21,2 / −23,5 dB (hedef −16) | üç denemede: kalp atışı davulu ya sivri (8–11 dB eksik) ya da %96–99 150 Hz altı uğultu geldi; şimdiki yaylı tremolo + saat/kemik tıkırtısı alçak banttan temiz (%0,1) ama döngü sınırlayıcısız, peak bound. Müziğin altında yatak olarak çalar ve müziği kendisi kısar (`duck`). |

## Birleştirme (birleştirme ajanı, 26 Kasım 2026)

Şablonun "A. Mevcut oyuna şablonu takmak" yolu izlendi. Oyun **oynanır**: sahte RGS'te ana oyun, Dog Whistle, One Big Bite, Dinner Bell,
Feeding Frenzy, Mystery Bone (dört sonucu) ve gizli Off the Leash uçtan uca oynandı. Motor, `math/`, `publish/`, `game/engine.js`,
`game/demo-pack.js`, sanat, anim tanımları ve ses paketi **değişmedi**. Commit yok. Sahibe soru sorulmadı; kararlar "karar: ajan".

### Ne kuruldu / bağlandı
| Dosya | Ne |
|---|---|
| `tools/` | şablondan kopya; `ayar.json` (Underdog, `underdog`, aw, port 8610, ikinci marka yok). Oyuna uyarlananlar: `ortak.js` (demo paketi `UNDERDOG_PACK`, `kimlikBul` motorun `strata()`/`STRATUM`'u ile), `checks.js` (aşağıda), `kanit.js` + `package-release.py` (tanımlar `game/anim/`, mağaza `store/`), yeni `kanit-anlar.js` (orkestra kanıt kareleri, adımlı saat), yeni `hareket-bar.py` (bar hariç "hiç kıpırdamayan blok") |
| `game/ui, sahne, ses, rgs` | `node tools/kit-kur.js aw --ikinci yok` (kitler 26 Kas 06:49'dan sonra tazelendi; `kukla.araya` geldikten sonra) |
| `game/index.html` | şablonun yükleme sırası, tek marka (`ui/`) |
| `game/oyun.js` | modlar ve fiyatlar motor + `report.json`'dan (RTP, maks. kazanç, Mystery payları elle yazılmadı); kurallar sayfası oyunun gerçek kuralları (yol, kemik/künye, TOPLAM/ÇARPIM, üç bonus + gizli + Mystery + Ante); social modda yasak kelime sözlüğü; 4 giriş paneli; bonus/Mystery kart görselleri boyanmış sanattan; Ses motoru iki paketle |
| `game/sahne-oyun.js` | aşağıdaki sahne |

**Sahne:** arka plan levhası kapla-sığdır + paralaks (uzak levha / orta katman: dikitler, sütun, kaya, kemik kabı), 6 lav/ruh ışığı nabzı, 3 sis şeridi,
iki köz yayıcı, 5 ruh ışığı (havlayınca dağılıp toplanır), **zincir** (Snooze'un tasmasından sütun halkasına; boyanmış halkalarla verlet ip; köpeğin
sert hamlelerinde gerilir; Off the Leash'te sütundan kopar, bonus bitince geri bağlanır). Kapı bloğu: köpek kuklası + çerçeve + tahta tek kapta;
gövde/boyun/kuyruk çerçevenin arkasında, başlar/patiler/künyeler önünde (**`kukla.araya(arada, 0)`**, kitin resmi yöntemi; geçici `fig.addChildAt` yolu
kullanılmadı). Tahta zemininde kayan iki lav yansıması, çerçevenin lav dikişlerinde nabız, logo nefesi + parıltılar.

**Olay işleyicileri (math/EVENTS.md):** `mystery` (sandık düşer, başlar koklar, kabuğun Mystery kartı, sonucun boyanmış resmi), `reveal` (makara döngü
sesi, ana oyunda dolu künyelerin boşalması `tags_clear`), `bones` (kemik `win` → boyanmış kopyası yayla ağıza uçar, başın `grab_*` ısırığı uçuşun
varışına denk; künye rakamı klibin `kunye` olayında, kademe rengi/ışığı + `tag_up_n`; hücre WILD `stamp`; 1./5. makarada pati `tap_L/R` + `paw_swat`),
`win` (yol izleri, `bark2/bark3`, lento ışığı; şerit: taban tutar → künye kopyaları şeride uçar → "×10+×25" → sonuç damgası `mult_stamp` → tutar sayar
`count_tick`/`count_end`; Off the Leash'te "×2×3×2"), `trigger` (`bonus_trigger` uluması, ışık), `fsTrigger` (kart → bonusa göre geçiş: Dinner/Bite perde,
Frenzy silme, Leash zincir kırılır + köpek kadrajdan sıçrayıp iner + mavi-beyaz parlama), `fsSpin` (kemik plakasında kalan spin), `addSpins`, `wincap`,
`fsEnd` (`full` duruşu, toplam kartı, `shake_off` ile çıkış), `finalWin` (BIG+ kutlama: ışınlar, kemik çeşmesi, lav köz patlaması, `react_big/epic`).
Her bonusun kendi levhası, başlığı, müziği (`bonus`; gizlide `gizli` → paketteki `hidden`), tonu ve köpek duruşu (`bonus` / `leash`) var. Uzun boşta (12 sn)
`trick_nudge`/`trick_chew` sırayla; başa dokununca `poke_*`; imleç hareketinde bakış.

**L5 ışık sütunu:** boyalı turuncu sütun × turkuaz tint yeşil çıkıyordu; yüklemede sütunun parlaklık (beyaz) kopyası kodla üretilip L5'in `column`
parçası ona bağlanıyor (`duzelt()`); tanım dosyasına dokunulmadı.

**Ses:** `Sahne.sfx` → `SahneOyun.sesYolla` (döngüler `reel_spin`/`anticipation` `Ses.dongu/dur`; `land_bonus_1` → kaçıncı BONUS ise `_2/_3` + perde;
`birKez` kazanç sesleri sunumda bir kez; `land_high` makara başına, turboda değil; `win`/`transform` takma adları susturuldu); kabuğun boş anları
(`sayim/kademe/maks/bonusKart/toplamKart/mystery`) `bigwin_*`, `bonus_<tür>`, `bonus_total`, `mystery_<sonuç>`'a çevrilir; `amb_cave` + `cave_drip`.
Marka arayüz sesleri kitten (`game/ui/ses`).

**Rakamlar:** sahnedeki her rakam AW kitinin boyalı rakam atlası (`ui/gorunum/boya/rakam`); atlasta `+` olmadığı için `+` boyalı `×`'in 45° döndürülmüşü.

**Dikey (9:16):** logo üstte ortada, kapı bloğu altında serbest alanın kalanına ortalı (720×1280 ve 390×844'te ölçüldü).

**Yerleşim (karar: ajan):** 16:9'da sığdırma kutusu başların üstüne 34 px pay bırakır (`bonus_trigger` ulumasında başlar ekranın üstünden taşıyordu) ve
çerçevenin 15 px'lik eşiği barın altına biner. 1280×720'de kapı bloğu (başlar + çerçeve) y ≈ %0–85; tahta+çerçeve tek başına ≈ %68 Y. TASARIM §1'in
"tahta + başlar tek blok" sapması korunur (tahta+çerçeve tek başına %80 olsa başlar ya bara ya ekran dışına düşüyor). Kazanç şeridi yatayda tahtanın
ortasında (çerçeve altında yer yok, bar hemen altta), dikeyde çerçevenin altında.

### Doğrulanan (sayılarla)
- `node tools/checks.js` (hızlı mod, gerçek sahne): 120 kontrol, 23 grup. Gruplar: kurulum ses acilis tur kemik bonus gizli mystery bite skip slam turbo
  otomatik alim ante replay social buyuk maks boyut dikey maskot hata temizlik. Son tam koşu **120 kontrol, 0 FAIL** (150 sn, `qa/checks/ozet.txt`).
  Yeni "ses" grubu (eksik ad kontrolü): kliplerdeki 28 sfx adı, sahnenin 44 adı (`SahneOyun.SESLER`), her motor olayının ses listesi, tahta kancaları ve
  kabuğun arayüz sesleri pakette; p ≤ 2 tek atış olayların hepsinde ≥ 3 çekim; müzik base/bonus/hidden var.
- Kuruş altı: 0,10 bahiste kazanç tam (`tur` grubu); büyük kazanç kartında `$2.9861` (bahis 1,00) görüldü.
- `node tools/ui-olcum.js`: aw, 10 boyut, 820 kontrol, 0 hata (`qa/ui-olcum/aw/ozet.txt`).
- `node tools/kanit.js denetim maskot gecis hareket`: dördü geçti. Klip denetimi ihlal 0. Boşta hareket (gerçek sanat, 1280×720, 3,9 sn):
  **bar hariç hiç kıpırdamayan blok %4,1** (hedef ≤ %12); bütün ekran (bar dahil, motion.py) %17,9; en kötü 1 sn penceresinde bar dışı duran blok %24,5.
- Maskot oyunda tam boyda bakıldı (22 durum, `qa/kanit/maskot/*.jpg`): kopuk uzuv, yüzü kapatan nesne, çerçeve arkasına düşen ön parça görülmedi;
  `bonus_trigger`'da başlar ekran üstünden taşıyordu → üst pay eklendi. Kuyruk görünür ve sallanıyor (`maskot` grubu: 1,5 sn'de dönme değişiyor).
- Kanıt kareleri `orkestra/kanit/AW17-oyun-{bosta,spin,kazanc,buyuk-kazanc,bonus-giris,bonus,mystery,gizli,dikey,dikey-390,alim-menu,replay}.jpg`,
  tek kontrol sayfası `orkestra/kanit/AW17-oyun.jpg` (1920×1080). Araç: `node tools/kanit-anlar.js [an ...]`.

### Eksik / denenmedi / bilinen hatalar
- **Sesler kulakla dinlenmedi**; tarayıcıda sesli (mute=0) oynatılmadı. "Art arda aynı çekim yok" kitin Ses motoruna bırakıldı (bu turda ölçülmedi).
- `kanit.js serit` (sembol başına ~30 sn tarayıcı) ve `olcum` bu turda koşulmadı; bitirme turunda koşulmalı (paket kapısı ister).
- Bonus giriş perdesi kitin kodla üretilen kumaş dokusu (altın + mor lekeler): jenerik duruyor; boyalı kapı kanadı dokusu yok (yeni görsel üretilmedi).
- Kemik uçuşunda hedef (ağız) uçuş başında alınır; baş o anda dalıyorsa kemik ağzın birkaç px yanına iner.
- Mystery sandığı ve sonuç resmi tahtanın önünde ~1 sn durur; kabuğun kartı açıkken sandık kartın arkasında kalır.
- Dikeyde zincirin sütun ucu ekran dışında; zincir sağ kenardan girer.
- Gerçek telefon, Safari/Firefox, GPU'lu tarayıcıda kare hızı ölçülmedi.
- Paket kurulmadı (bitirme turunun işi); `package-release.py` mağaza klasörü `store/`'a uyarlandı, denenmedi.

### Harcama
Görsel 0 $, ElevenLabs 0 kredi (bu turda yeni üretim yok).

## Bitirme (bitirme ajanı, 26 Kasım 2026)

**Sonuç:** paket `release/v0.1.0/` kuruldu, bütün kapılar yeşil (ön yüz 501 dosya 8,3 MB / zip 6,9 MB; matematik 13 dosya 318 MB / zip 279 MB;
mağaza 6 dosya). Studio'ya yükleme, incelemeye gönderme ve commit yok. Motor, `math/`, `publish/`, `game/engine.js` değişmedi; motorda hata
bulunmadı. Ayrıntılı özet ve K5/K6: `orkestra/kanit/AW17-ozet.md`.

### Yapılanlar
- **Kitler:** `node tools/kit-kur.js aw --ikinci yok`. Oyunun kit kopyalarına elle yazılmamıştı (game/sahne, ses, rgs `KITLER.json` karmalarıyla,
  game/ui kitle bayt bayt aynı); tazeleme bir şey değiştirmedi (kitler zaten son sürümdeydi). Çerçeve zaten resmi `kukla.araya` ile.
  Künye rakamları artık `kukla.donusum` ile tasmaya biniyor (iki `nokta` + atan2 yerine).
- **Birleştirmenin açık listesi:**
  - Kemik uçuşu ağzı her karede yeniden okuyor (baş dalarken kemik ağzın yanına inmiyor). `kemikUcur`, `Efekt.uc` yerine kendi eğrisi + iz.
  - Bonus giriş perdesi: kitin kodla üretilen kumaşı yerine bonusun kendi levhasının sol yarısı (bonus ışığına koyultulmuş) + çerçevenin lav
    dikişli taş direği; sağ kanat aynası, iki direk ortada buluşuyor (`kanatDoku`, yalnız boyalı sanat, yeni görsel üretilmedi).
  - Dikeyde zincirin sütun ucu ekran dışındaydı: dikeyde sütun levhanın görünür sağ kenarına taşınıyor, zincir ucu sütunu izliyor
    (`checks dikey`: iki boyutta uç ekranda).
  - Mystery sandığı kabuğun kartı açıkken kartın arkasında kalıyor: bırakıldı (karar: ajan; kartın karartması zaten üstte, sandık kart
    kapanınca açılıyor).
  - "Art arda aynı çekim yok" artık ölçülüyor (aşağıda). `kanit.js serit` ve `olcum` koşuldu.
- **Bulunan ve düzeltilen hata:** iki satırlı kazançta (3 başlı + 2 başlı yollar) kazanç şeridi son satırın tutarında kalıyordu (0,10 bahiste
  `0.005` yazıyor, kazanç `0.055`). Şerit artık toplamda biter; `checks tur` bunu ölçüyor.
- **Test aracı düzeltmesi:** `checks dikey` 720×1280'de düşüyordu: kitin `cdp.js` uyanık tutma çekimi sürerken verilen boyut, çekim bitince
  eskiye dönüyor. `boyutla()` boyutu verip 4 okumada tuttuğunu görmeden geçmiyor (`boyut` grubu da onu kullanıyor; önceden 1280'de de
  geçtiği için farkı görmüyordu). Kit satırı `orkestra/istekler-kit.md`'de.
- **Yeni kontroller:** `ses`: motorun kendi `pickTake`'i (ses.js'ten kesilip) 53 çok çekimli olayda 400'er kez → art arda tekrar 0.
  `tur`: alt-sent bakiye (kit kuralı) ve şerit toplamı. `dikey`: zincir ucu ekranda.
- `tools/kanit-anlar.js`: yeni an `altsent` (en düşük bahis + motorla bulunan kuruş altı tur), boşta karede kompozisyon kutusu yazılır.
- `tools/package-release.py`: `--kuru`'da kullanılmayan listesinin tamamı basılıyor (önce ilk 40). 109 dosya: atlaslara girmiş tekil
  sprite'lar (`assets/dog`, `sym`, `fx`), anim araçları, ses denetim sayfası, `plaque_bowl.webp`, `KITLER.json`, `ui/SURUM.json`. Hepsi okundu.

### Doğrulanan
- `checks` tam: **125 kontrol, 0 FAIL**; `ui-olcum aw`: 10 boyut 820/0; `kanit.js` 6/6 (klip ihlali 0, 22 maskot durumu, 15 sembol şeridi);
  boşta bar hariç hiç kıpırdamayan blok **%3,1** (bütün ekran %15,8); `ses-denetim` iki paket sarı, kırmızı yok; olcum kırmızı bayrak 0.
- Maskot gerçek oyunda 22 durumda büyük kesitle gözle bakıldı: kopuk uzuv, yüzü kapatan nesne, çerçeve arkasına düşen ön parça, ekran
  dışına taşan kulak görülmedi. Snooze'un künyesi sarkık çenesinin önünde duruyor (tanıma dokunulmadı).
- Gözle: 16:9 boşta, kazanç, büyük kazanç, bonus girişi (yeni kanat), bonus, Mystery, gizli bonus, dikey (720×1280, 390×844), alım menüsü,
  replay kartı, alt-sent karesi, mağaza kapağı ve kutucuğu (`orkestra/kanit/AW17-oyun.jpg`, bir kez).
- Ad: "Gates of", "Bonanza", "&" yok; `stake-adlar.txt`'te "Underdog" adlı oyun yok (yalnız "Underdogs Gaming" adlı bir takım; yakın ad
  yok: Thunder Dog, Wrath of Cerberus farklı).

### Doğrulanmayan
- Bakiye kuruş altı: kit bakiyeyi 2 ondalıkta kesiyor (`$999.95`, gerçek 999,955); görev "bakiye tam" diyor. Kit barı değiştirilmedi.
- Sesler kulakla dinlenmedi; gerçek telefon, Safari/Firefox ve GPU'lu tarayıcıda kare hızı ölçülmedi.
- Mağaza görsellerinde başlık yok (Studio editörü ekler; bilerek yazısız).

### Harcama
Bu tur görsel 0 $, ses 0 kredi. Oyunun toplamı: görsel 1,916 $ (14 çağrı), ses 3.651 kredi.

## Son paket (son paket ajanı, 26 Kasım 2026)

**Sonuç:** `release/v0.1.0/` yeniden kuruldu (eskisi araçla silindi; manifest ve zipler yeni), bütün kapılar yeşil. Ön yüz 501 dosya 8,3 MB /
zip 7.148.633 bayt; matematik 13 dosya (değişmedi) / zip 291.856.076 bayt; mağaza 6 dosya / zip 3.591.539 bayt. Studio'ya yükleme, inceleme,
commit yok; para harcanmadı. Motor, `math/`, `publish/`, `game/engine.js` değişmedi. Özet: `orkestra/kanit/AW17-ozet.md` (en üst bölüm).

- **Kitler:** önce karmalarla denetlendi: `KITLER.json` 10 + `ui/SURUM.json` 101 dosya, fark 0, fazla dosya 0 (elle yazılmamış). Sonra
  `node tools/kit-kur.js aw --ikinci yok`: çekirdek 0.2.2 + AW 3.2.1 (bakiyeyi tam gösteren `money.js`, `kabuk.js` sayım sesi, `kukla.boya goster`,
  `cdp.js` boyut düzeltmesi). Oyun `kukla.boya` kullanmıyor.
- **Bakiye tam (şef kararı 26 Kas):** barda kuruş altı bakiye artık tam (`$999.955`). `checks.js`: `tur` grubundaki "kit kuralı, 2 ondalık kesilir"
  kontrolü "bakiye tam" kontrolüne çevrildi (beklenen değer RGS tamsayısından); `replay` grubuna 0,10 bahiste alt-sent replay (kart toplamı
  oynatmadan önce ve sonra, bar WIN); `buyuk` grubuna 0,10 bahiste kuruş altı ödeyen büyük kazanç (kart `$3.625`, sonra bar WIN ve BAKİYE
  `$1,003.525`). Boyalı rakamlar `aria-label` ile okunuyor (`OKU`).
- **Kabuk sesleri:** yeni `sayimBitti` anı `#sayimBitti` → oyunun `count_end`'i (AW arayüz paketinde `ui_count_end` yok, `checks ses` düşerdi);
  `Kabuk.ses.bagla(..., () => {})`: kabuğun sayım sonu durdurması oyunda boş, çünkü `#sayim` tek atışlık `bigwin_big` (karar: ajan).
- **Snooze künyesi (karar: ajan):** `game/anim/maskot.json`'da `snooze_tag` artık `snooze_collar`'dan sarkıyor (x 0, y 0, z 52,5, ölçek 0,82;
  önce `snooze_jaw`, y 0,35, z 92, 0,87): tasmanın önünde, sarkık çenenin ve başın arkasında. Rakamı `kukla.araya(kap, 52.7)` ile aynı çizim
  sırasında (`sahne-oyun.js`). Tam boy bakıldı: ağız/çene açık, ×5 künyede okunuyor; ısırırken açılan çene künyenin çoğunu bir an örtüyor.
  Klip denetimi PASS (ihlal 0).
- **cdp:** oyunun `boyutla()` yolu yeni `page.size` (true/false döner, kendisi 3 kez dener) ile değiştirilmeden çalışıyor (`boyut`, `dikey` yeşil).

### Doğrulanan
- `checks` tam: **129 kontrol, 0 FAIL** (247 sn). `ui-olcum aw`: 10 boyut **820/0**. `kanit.js denetim maskot`: geçti, kanit.json 6/6.
- `package-release.py --kuru`: kapılar yeşil, 109 kullanılmayan okundu (önceki turla aynı liste: atlas kaynak sprite'ları, anim araçları,
  ses denetim sayfası, `plaque_bowl.webp`, `olcu.json`, klip denetim çıktıları, `KITLER.json`, `ui/SURUM.json`). Paketteki `money.js`,
  `maskot.json`, `sahne-oyun.js`, `oyun.js`, `kabuk.js` oyundakiyle bayt bayt aynı.
- Kareler: `orkestra/kanit/AW17-oyun-altsent.jpg` (BALANCE `$99,999.955`, WIN `$0.055`, BET `$0.10`), `-kazanc.jpg`, `-bonus.jpg` yenilendi.

### Doğrulanmayan
- `serit`, `gecis`, `hareket`, `olcum` yeniden koşulmadı (değişen parça yalnız maskot; kapı yalnız kanit.json tarihini istiyor).
- Isırırken çene altındaki rakam bu anda gözle bakılmadı (çizim sırası gereği örtülür). Sesler kulakla dinlenmedi; `count_end` kartta duyulmadı.
- Şablonun yeni `kurallar` grubu ve `boyut`un "tutmayan boyut FAIL" kuralı oyunun `checks.js`'ine taşınmadı.
- Gerçek telefon, Safari/Firefox, GPU'lu tarayıcıda kare hızı.

### Harcama
Bu tur görsel 0 $, ses 0 kredi.

## v0.2.0 düzeltmesi (düzeltme ajanı AW17, 27 Kasım 2026)

Ret 26 Kasım: **Poor animations, Poor bet UI bar.** Motor, `math/`, `publish/`, `game/engine.js` **değişmedi** (matematik yeniden
derlenmedi; `math/validation.json` motor karmasıyla eşleşiyor). Commit, Studio, sahibe soru yok. Tanılar: `qa/BAR-TANI.md`, `qa/ANIM-TANI.md`.
Ne değişti (özet `TASARIM.md` §11):
- **Kit:** `node tools/kit-kur.js aw --ikinci yok` → ui-core **0.2.3** + AW **3.2.2** (Mystery rulet açılışı, bonus giriş kartında sayan spin
  sayısı). `oyun.js`: `mystery.sonuclar`'da gizli bonus `ust: true`; `SURUM` 0.2.0; `tools/ayar.json` `surum` 0.2.0.
- **Yerleşim / bar zemini** (`sahne-oyun.js` `DOG_K`, `DAIS`, `KUTU`, `diz()`): çerçeve %74,1 Y, eşik barın 8 px üstünde; köpek çerçeve ölçeğinin
  0,76'sı; yeni boyalı bazalt kaide + iki koyu ön plan kaya yığını; kâse kayaların üstünde; direk x 1222; dikeyde blok bara oturur.
  Yeni görsel: `art/gen/prompts/base.txt` → `art/gen/raw/base.png` (0,181 $) → `art/build_ground.py` → `game/assets/props/{dais,rocksL,rocksR}.webp`.
- **Animasyon:** `uret-semboller.js` (kazanç genlikleri büyüdü, her ödeyen sembolde kendi renginde ışık `backRays`/`backGlow`),
  `uret-maskot.js` (kapma beklenti + aşma, havlama itişi, künye salınımı, yeni `meh`, kuyruk `--tail-dx 104`), `sahne-oyun.js`
  (`yollariGoster` yollar sırayla, `yolIzi` ışık izi, takla atan kemik + kırıntı, künye parlaması, `kademeGecis` büyük kazanç kademeleri,
  ölü spinde `meh`, boşta köz 6/sn + kül 3/sn).
- **Araçlar:** `tools/bar-olc.js` + `tools/bar-tani.py` (bar tanısı; başka oyunu yalnız okuyarak da çeker), `tools/film.js` + `film-sheet.py`
  (zorlanmış tur, adımlı saat kare şeridi → `qa/film/`). `checks.js`: `boyut` grubuna "eşik barın üstünde" (4 boyut) ve "≥ %74" (1280×720,
  1920×1080), `kemik` grubuna "çok yollu kazanç: her yol tek tek, sonra hepsi" (yol sayısı + 1 sunum).
### Doğrulanan (v0.2.0, sayılarla)
- `node tools/checks.js` tam koşu: **136 kontrol, 0 FAIL** (175 sn, `qa/checks/checks.json`); yeni kontroller dahil (eşik barın üstünde 4 boyutta,
  1280×720 ve 1920×1080'de çerçeve ≥ %74, 2–4 yollu kazançta yol sayısı + 1 sunum).
- `node tools/ui-olcum.js aw`: **820/820** (10 boyut, 0 hata; kit 0.2.3 + AW 3.2.2 ile).
- `node tools/kanit.js`: **6/6** (denetim, şerit, maskot 23 durum, geçiş, hareket, ölçüm); klip denetimi ihlal 0; olcum kırmızı bayrak 0.
- Boşta 3,9 sn bar hariç hiç kıpırdamayan blok **%8,0** (hedef ≤ %12; `qa/kanit/hareket.txt`). Bütün ekran (bar dahil) %30,2: v0.1.0'da %15,8'di;
  fark kül parçacığının azalması ve koyu kaya/kaide (bilerek).
- `node tools/ses-denetim.js`: oyun ve UI paketi **sarı, kırmızı 0**. Yeni ses üretilmedi.
- Matematik değişmedi: math zip 291.856.076 bayt (v0.1.0 ile aynı), `validation.json` motor karması eşleşiyor (paket kapısı geçti).
- Kuruş altı: `checks tur/replay/buyuk` alt-sent kontrolleri yeşil; büyük kazanç kartı `$6.1502` (kanıt karesi).
- 1280×720: çerçeve 61,6–595,3 px (%74,1), bar üstü 603 → 8 px boşluk. Maskot oyunda tam boy bakıldı (8 durum, `orkestra/kanit27/AW17-maskot.jpg`):
  kopuk uzuv, yüzü örten nesne yok; başlar ekranın içinde.
- Paket: `release/v0.2.0/` (ön yüz 504 dosya / zip 7.236.909 bayt, matematik 13 dosya / 291.856.076 bayt, mağaza 6 dosya / 3.591.539 bayt). v0.1.0'a dokunulmadı.

### Doğrulanmayan
- Hakemin etiketlerinin gerçek nedeni (geri bildirim yok); hakem paneli koşulmadı. Sesler kulakla dinlenmedi. Gerçek telefon/GPU kare hızı yok.
- Kazanç şeridi tahtanın ortasında; sırayla yol gösterirken orta sütunların bir kısmını ~2 sn örtüyor (karar: ajan, bırakıldı).
- Dikeyde başlar küçük (köpek her düzende 0,76; kuyruk kökü bu ölçeğe göre ayarlı).

### Harcama
Görsel **0,181 $** (1 çağrı, `art/gen/spend.jsonl`; oyunun toplamı 2,097 $). Ses **0 kredi**.
## v0.3.0 (düzeltme ajanı AW17, 28 Kasım 2026): sahibin 28 Kasım sözleri

Brif: `orkestra/ORTAK-28kasim-ek.md` (bağlayıcı). Commit, Studio, sahibe soru yok. Özet `TASARIM.md` §12, kanıt özeti `orkestra/kanit27/AW17-v030.md`.

### Ne değişti
- **Taş kazanç levhası kalktı** (`sahne-oyun.js`: `hudKur`, `diz`, `seritOyna`; `frame/plaque_bar` artık yüklenmiyor). Yerine levhasız küçük
  "taban × çarpan" göstergesi: 16:9 logonun altında, 9:16 logo ile başlar arasında; yalnız künyeler çarptığında (karar: ajan). Tutar barın WIN'inde.
  Çarpansız kazançta gösterge yok; `count_end` sesi tutar bara geçince bir kez.
- **Mystery kart dizisi yok:** `OLAY.mystery` yalnız sonucu not eder; `hooks.mystery`, sandık (`sandikDus/sandikAc`), sonuç resmi ve
  `mystery_open` sesi kalktı (ses parlak akorla bitip sonucu önden söylüyordu; karar: ajan). Spin sıradan açılış spini: 2 BONUS ekrandayken
  kalan makaralar `BEKLENTI` ile yavaşlar; bonus adı kitin giriş kartında. Kurallar ve alım kartı metni: "spinin BONUS sayısı karar verir", paylar yazılı.
- **Motor:** `engine.js` `playRound` `mystery`/`none`: `k` artık `scatterPmf(T.scatter.base)`'in 0–2 koşullu dağılımından (ana oyunun s=0
  katmanıyla aynı yol; rng çağrısı yalnız bu dalda). `math/verify.js`: boş Mystery'de açılış BONUS sayısı 0–2 olmalı (önce tam 0).
- **Kit:** `node tools/kit-kur.js aw --ikinci yok` → ui-core **0.2.4** + AW 3.2.2 (sayım ortası 2 ondalık, son değer kuruş altı tam; `rgs/money.js`).
- Sürüm **0.3.0** (`tools/ayar.json`, `oyun.js` `SURUM`, `package.json`).
- Araçlar: `checks.js` (`tur`: levha yok; `kemik`: gösterge metni + tahtayla kesişim 0; `mystery` baştan: kart yok, kanca yok, BONUS sayısı kitapla
  aynı, beklenti, Dinner Bell kartı, Off the Leash; `buyuk`: kart ve bar sayımında ara değerler 2 ondalık, son değer tam), `kanit-anlar.js`
  (yeni anlar `v030-kazanc`, `v030-mystery-spin`, `v030-bonus-toplam` → `orkestra/kanit27/AW17-v030-*.jpg`).

### Matematik (öncesi → sonrası; `qa/v030/report-oncesi.json`, `math/report.json`)
- Mystery RTP **%96,22 → %96,22** (band %96,15–96,30); doğal RTP %95,908 → %95,909; eğme 0,00524 → 0,00522; isabet 1/1,13 → 1/1,13;
  maks. 10.000× 1.026 alımda bir (aynı, doğal); P(≥5.000×) %0,685, P(≥10.000×) %0,0974 (aynı).
- Sonuç ortalamaları: boş 0,58× → 0,60× · Dinner Bell 96,44× · Feeding Frenzy 284,12× → 284,11× · Off the Leash 2.001,10× → 2.001,08× (bonus kitapları
  aynı; küçük fark yeniden eğmeden).
- Boş sonucun BONUS dağılımı: doğal koşullu %67,97 / %27,56 / %4,47 (0/1/2); 20.000 boş kitapta %67,73 / %27,63 / %4,64.
- `node math/run.js` (tam, `orkestra/sira.js` ile) → `verify.js` **"All checks passed."** (`math/verify.log`, `validation.json` motor karması eşleşiyor) → `ornek.js`.
- **Diğer modlar bayt bayt aynı:** 13 yayın dosyasının SHA-256'sı önce/sonra (`qa/v030/publish-oncesi.txt`, `publish-karsilastirma.txt`): yalnız
  `books_mystery.jsonl.zst` ve `lookUpTable_mystery_0.csv` değişti; 5 modun kitapları + tabloları ve `index.json` AYNI. `engine.js` == `game/engine.js`.

### Doğrulanan (v0.3.0, sayılarla)
- `node tools/checks.js` tam: **142 kontrol, 0 FAIL** (`qa/checks/checks.json`, günlük `qa/v030/checks.log`). Yeni: levha yok (`tur`), gösterge "0.60 ×5" ve
  tahtayla kesişim 0 px² (`kemik`), Mystery 7 kontrol (kart açılmıyor, kanca yok, boş sonuçta kitaptaki 2 BONUS ekranda ve beklenti çalıştı,
  Dinner Bell'de 3 BONUS + kartta "Dinner Bell", Off the Leash'te 5 BONUS, toplamlar kitapla aynı), sayım (`buyuk`: kartta 26 ara değer, bar WIN'de
  4 ara değer hepsi 2 ondalık, son değer `$3.625` tam).
- `node tools/ui-olcum.js aw`: **820/820** (kit 0.2.4). `node tools/kanit.js`: **6/6** (klip ihlali 0, ölçüm kırmızı bayrak 0); boşta bar hariç
  hiç kıpırdamayan blok **%7,6** (`qa/kanit/hareket.txt`). `node tools/ses-denetim.js`: iki paket sarı, **kırmızı 0**.
- Kareler: `orkestra/kanit27/AW17-v030-{kazanc,mystery-spin,bonus-toplam}.jpg` (bir kez küçük sayfada bakıldı: gösterge logonun altında okunuyor,
  tahta açık; Mystery karesinde 2 BONUS + beklentideki makara, kart yok; toplam kartı `$68.25`).
- Paket: `package-release.py --kuru` yeşil (110 kullanılmayan: önceki 109 + `frame/plaque_bar.webp`), sonra `release/v0.3.0/` (ön yüz 503 dosya
  8,4 MB / zip 7.226.716 bayt; matematik 13 dosya / zip 291.845.871 bayt; mağaza 6 dosya). v0.1.0 ve v0.2.0'a dokunulmadı.

### Doğrulanmayan
- Dikeyde (720×1280, 390×844) göstergenin kazanç anında yeri gözle bakılmadı (yalnız 16:9 karesi; ölçü kodda logo ile başlar arasına sınırlı).
- Bonus toplam karesi sayım bittikten sonra çekildi; ara değerlerin 2 ondalığı yalnız `checks buyuk` örneklemesiyle doğrulandı.
- Sesler kulakla dinlenmedi; gerçek telefon / GPU kare hızı yok; hakem paneli koşulmadı.

### Harcama
Görsel **0 $**, ses **0 kredi**.

## v0.3.1 (28 Kasım 2026): kit ui-core 0.2.5 (sahibin Mimic Overbite'ta bulduğu iki hata, burada da vardı)
- Hatalar: (1) aç/kapa mod (Dog Whistle 3×, One Big Bite 100×, Mystery Bone 300×) açıkken bar BET taban bahsi yazıyordu; (2) bonus giriş/toplam ve
  büyük kazanç kartında bar şeridi karartılmıyordu. Kök kitte: `node tools/kit-kur.js aw --ikinci yok` → ui-core **0.2.5** + AW 3.2.2.
- Oyun tarafı: BET'i ya da karartmayı ezen kod yok; sahne tek tuvalde kökün altında (`#sahne` z'siz). Bar arkasındaki bazalt kaide sahne zemini, değişmedi.
- `checks.js` yeni gruplar (`tools/checks.js bet kart`, Mimic Overbite v0.2.1 ile aynı kod): `bet` her aç/kapa modda iki taban bahiste (1,00 / 0,20)
  BET = taban × maliyet, spinden sonra aynı, istek taban bahisle, kapatınca taban; `kart` bonus giriş / bonus toplam / büyük kazanç × 1280×720,
  720×1280, 390×844: dondurulmuş sahnede kartlı/kartsız piksel oranı, bar şeridi üst bantla aynı karartılmış, kart dışında daha parlak piksel yok,
  kitin `fx` tuvali açık anın içinde ve kartın altında, kökün üstünde oyun öğesi yok.
- Önce/sonra: kit 0.2.4 ile 27 kontrolde **15 FAIL** (şerit oranı 1,00 / üst 0,39–0,55; BET $1.00) (`qa/v031-once-kart.log`); 0.2.5 ile şerit 0,41–0,56,
  üst 0,39–0,54, açık piksel 0–%0,02, BET $3.00 / $100.00 / $300.00 (0,20'de $0.60 / $20.00 / $60.00).
- Sürüm **0.3.1** (`tools/ayar.json`, `oyun.js` `SURUM`, `package.json`). Motor/matematik dokunulmadı (`engine.js` == `game/engine.js`; paket
  matematiği v0.3.0 ile 13 dosya SHA-256 aynı).
- Testler: `checks.js` tam **169 kontrol, 0 FAIL** (`qa/v031/checks.log`), `ui-olcum aw` **820/820**, `kanit.js` **6/6** (boşta 3,9 sn durağan blok bar
  dışı %8,4), ses oyun + UI sarı, **kırmızı 0**. `package-release.py --kuru` yeşil, sonra `release/v0.3.1/` (ön yüz 503 dosya 8,4 MB; matematik 13 dosya; mağaza 6).
- Kareler: `orkestra/kanit27/AW17-v031-mystery-bet.jpg`, `AW17-v031-bonus-giris.jpg`.
- Doğrulanmayan: gerçek telefon/Studio; kitin `fx` parçacıklarının kartın arkasında kalması yalnız DOM sırasıyla.

## v0.4.0 (AW17 ajanı, 29 Kasım 2026): hareketin anlamı

Brif: `orkestra/ORTAK-29kasim.md` (Mimic Overbite "background too static / symbol win / character animations", Vampire Teller
"not assembled properly / constant hissing"). Ne değişti: `TASARIM.md` §13. Matematik, RGS, kitaplar, mod seti, bar, Mystery akışı,
kit kopyası (`game/ui`, `game/sahne`, `game/ses`, `game/rgs`) **değişmedi**. Commit, Studio, sahibe soru yok.

### Dosyalar
- `game/sahne-oyun.js`: `huzmeKur/huzmeAdim` (4 ışık huzmesi), `canKur/canAdim/canSalla` (sarkan zil), `ruhAlayi`, `lavFiskir`, `ruzgar`
  (`E.ortam.yasam` 6–11 sn), zincire salınım + rüzgâr, köz/kül/logo parıltısı seyreldi, iki hızlı titreyen turkuaz ışık kalktı, `proud` çağrısı,
  `testDurum().arka`. Önceki hâli `qa/sahne-oyun.v031.js`.
- `art/build_bell.py` → `game/assets/props/bell_hang.webp` (mevcut boyalı zilin duvar ayağı kodla kesildi; yeni görsel üretilmedi).
- `game/anim/araclar/uret-semboller.js` + `uret-maskot.js` (yama kayıtları `qa/v040/yama_*.py`; eski hâller `qa/uret-*.v031.js`,
  `qa/semboller.v031/`, `qa/maskot.v031.json`), tanımlar yeniden üretildi. `game/anim/OKU.md` §6.
- Araçlar: `tools/kanit29.js` (önce/sonra kanıt şeritleri), `tools/ses-dongu.py` (döngülerde geniş bant ölçümü), `checks.js` yeni `arka` grubu.
- Sürüm 0.4.0 (`tools/ayar.json`, `oyun.js` `SURUM`, `package.json`).

### Doğrulanan (sayılarla)
- `node tools/checks.js` tam: **176 kontrol, 0 FAIL** (`qa/v040/checks2.log`, `qa/checks/checks.json`). İlk tam koşuda 2 FAIL vardı:
  `kart 720x1280 bigwin` iki kontrolü; nedeni kartlı ekran görüntüsünün boş (5 KB) gelmesi (makine dolu, başka ajanların testleri);
  ikinci tam koşu temiz. Yeni `arka` grubu: zil yatayda görünür ve salınıyor (2,4 sn'de açı aralığı > 4°), dört huzmenin açısı değişiyor,
  zincirin orta halkası kendiliğinden > 3 px oynuyor, 20 sn içinde bir ara olay geldi, çarpanlı kazançta `proud` oynadı, dikeyde zil gizli.
- `node tools/ui-olcum.js`: **820/820** (10 boyut). `node tools/kanit.js`: **6/6** (klip denetimi ihlal 0, 30 sembol şeridi, maskot durumları
  `proud` dahil, geçiş, hareket, ölçüm). Boşta 3,9 sn bar hariç hiç kıpırdamayan blok **%6,1** (v0.3.1 %8,4; `qa/kanit/hareket.txt`).
- Klip denetimi (`qa/v040/klip-denetim.txt`): ihlal 0; kazanç benzerliği en çok 0,78 (BONE2–BONE3, değişmedi), harfler arasında en çok 0,74 (K–A).
- `node tools/ses-denetim.js`: oyun ve UI paketi **sarı, kırmızı 0**. `python tools/ses-dongu.py`: 15 döngü/çekim, kırmızı 0;
  `amb_cave` merkez 71 Hz, düzlük 0,002, 4 kHz üstü 0 (tıslama değil, alçak uğultu).
- Kanıt: `orkestra/kanit29/AW17-bosta-once.jpg` / `AW17-bosta.jpg` (4 sn, 8 kare), `AW17-kazanc-once.jpg` / `AW17-kazanc.jpg` (K yolu + lir yolu,
  2 × 8 kare, 120 ms), `AW17-maskot-once.jpg` / `AW17-maskot.jpg` (1920×1080'de tam boy kesit + `react_big`/`bonus_trigger`/`proud` tepe kareleri +
  spin/havlama/büyük kazanç/uluma şeridi). Maskot tam boyda ve üç tepkinin tepesinde bakıldı: kopuk uzuv, boşluk, kayan pati, yüzü örten
  nesne görülmedi; gövde kalkarken alt kenarı lentonun arkasında kalıyor (gövde y 8–158, lento 102–168, en çok 9 px kalkış).

### Doğrulanmayan
- Hakemin göreceği gerçek etki (Studio/hakem yok). Sesler kulakla dinlenmedi (yeni ses yok). Gerçek telefon / GPU kare hızı ölçülmedi.
- `AW17-maskot-once.jpg`'nin şeridi daha geniş kesitle çekildi (araç sonradan sıkılaştırıldı); tam boy kesit iki dosyada aynı.
- Ruh alayı 4 sn'lik boşta şeridine denk gelmedi (olay 6–11 sn'de bir; `checks arka` geldiğini ölçtü, karesine bakılmadı).
- Işık huzmeleri açık turkuaz zeminde ince duruyor (alfa 0,36–0,5); gözle yalnız küçük şeritte bakıldı.

### Harcama
Görsel **0 $**, ses **0 kredi** (yeni üretim yok).

### Paket
`python tools/package-release.py --kuru` yeşil (110 kullanılmayan: v0.3.1'deki liste), sonra `release/v0.4.0/`: **ön yüz** `release/v0.4.0/frontend/`
(504 dosya, 8,4 MB; zip `Underdog-v0.4.0-frontend.zip` 7.243.280 bayt; yeni dosya `assets/props/bell_hang.webp`), matematik `math/` 13 dosya
(SHA-256'ları v0.3.1 ile aynı; zip 291.845.871 bayt), mağaza 6 dosya. Eski sürüm klasörlerine dokunulmadı. Sunucu kapalı, geçici profil yok.

## v0.5.0 (AW oyun ajanı, 30 Kasım 2026): Engine Support Issue (sosyal mod, para) — kit 0.2.6

Brif: `orkestra/ORTAK-30kasim.md` madde 1 ve 3. Mystery, animasyon, matematik **dokunulmadı** (`engine.js`, `math/`, `publish/` aynı).
- **Sosyal metin:** `oyun.js` `SOSYAL` listesi genişledi: `costs` → "can be played for" (Dog Whistle kuralı "every spin costs 3× the bet" sosyalde
  kalıyordu), büyük harfli `Pays` → "Wins" ("Pays are per way" kalıyordu), "Every purchase" → "Every play", `bet` → "play amount".
- **Kit:** `node tools/kit-kur.js aw --ikinci yok` → ui-core **0.2.5 → 0.2.6** (bakiye/bahis 2 ondalık kesik, kazanç tam; `Kabuk.sosyalTara`).
- **Araçlar:** `tools/checks.js` `social` (XGC; `Kabuk.sosyalTara()` + kabuk uyarısı + `tools/sosyal-tara.js` tam metin taraması + denetim),
  `tur` ve `buyuk`: bakiye 2 ondalık kesik (`kes`), kazanç tam (`tam`). `tools/kanit30.js` (sosyal + para şeritleri). Sürüm **0.5.0**.
- `checks.js` tam: **184 kontrol, 0 FAIL** (`qa/v050/checks-tam.log`). `ui-olcum aw`: **820/820**.

## v0.6.0 (AW17 ajanı, 1 Aralık 2026): ad Hellfetch + sosyal modda ödeme tablosu — Engine Support iki Issue

Brif: şefin 1 Aralık görevi (`orkestra/ORTAK-30kasim.md` + `ORTAK.md`). Ne ve neden: `TASARIM.md` §14, kararlar `SEF-NOTLARI.md`.
Matematik, motor (`engine.js` = `game/engine.js`), `publish/`, mod adları, kit kopyaları **değişmedi**. Commit, Studio, sahibe soru yok.

### Dosyalar
- `game/oyun.js`: `AD = 'Hellfetch'`, `SURUM = '0.6.0'`; `sosyal()` artık yalnız metin değerlerini dönüştürür (anahtar, `tip`, `gorsel` aynı).
  Eski hâli kurallar JSON'unu bütünüyle dönüştürüp kitin `pay` bölüm anahtarını `award` yapıyordu: sosyal modda Symbol Wins boştu.
- `game/assets/logo/logo.webp`: yeni logo 560×354 (HELL / FETCH, ısırık + künye). Üretim `art/gen/prompts/logo_hellfetch.txt` →
  `art/gen/raw/logo_hf2.png`, kesim `python art/build_logo_hf.py`. İlk üretim `logo_hf1.png` kullanılmadı (künye C'yi küçültmüştü).
  Eski logo `qa/v060/logo-underdog.webp`.
- `game/sahne-oyun.js`: logo oranı sabit 554×391 yerine dokunun kendi boyutundan.
- `game/index.html` `<title>Hellfetch</title>`, `tools/ayar.json` `ad`/`surum` (paket adı `Hellfetch-v0.6.0-*.zip`), `package.json` sürüm + açıklama.
- `tools/checks.js`: `kurulum` → ad ve sürüm her yerde aynı (ayar.json, `Oyun.AD/SURUM`, `<title>`, package.json), oyun.js metinlerinde
  "Underdog" yok; kit kopyası denetimi git HEAD'i de kabul eder (aşağıda). `social` → Game Info normal (USD) ↔ sosyal (XGC) karşılaştırması
  (6 kontrol: bölümler ve sıra, aynı bahis, 9 sembol, aynı 9 resim, 27 satır + aynı tutarlar, her bölümde aynı sayımlar).
- `tools/kanit60.js` (`logo`, `sosyal-tablo`): kanıt kareleri.
- Değişmeyen iç adlar: klasör `Underdog`, slug `underdog`, `UnderdogEngine`, `UNDERDOG_PACK`, ses paketi anahtarı `underdog`, ses denetim
  raporundaki yol (oyuncu görmez; motor matematikle bayt bayt aynı kalmalı).

### Kit notu
1 Aralık sabahı başka bir oturum (AsteraBurst kit ajanı) `studio-kit/kits/ui-core`'da commit'siz değişiklik yapıyor (KIT bayrağı yok). Oyuna
kurulmadı; oyundaki kopya yayınlanmış 0.2.6 (git HEAD ile satır sonları hariç aynı). `checks kurulum` buna göre uyarlandı.

### Doğrulanan
- `node tools/checks.js` tam: **192 kontrol, 0 FAIL** (353 sn; `qa/v060/checks-tam.log`, `qa/checks/checks.json`). İlk tam koşuda tek FAIL
  `kart 1280x720 bigwin` (bar şeridi kararması): kartlı ekran görüntüsü boş geldi (4 KB düz koyu kare, `qa/v060/kart-1280-bigwin-a-bos.png`;
  makine dolu, v0.4.0'daki aynı durum), ikinci tam koşuda geçti (`qa/v060/checks-tam1.log` ilk koşu).
- Yeni `social` karşılaştırması: normal ve sosyal Game Info'da bölümler how pay feat modes keys gen; Symbol Wins 9 sembol, 9 resim, 27 satır,
  tutarlar aynı ($2.50 / 2.50 GC ...). `Kabuk.sosyalTara()` temiz, kabuk uyarısı yok, görünür/gizli metinde yasak ifade yok.
- `node tools/ui-olcum.js`: aw **820/820** (10 boyut). `node tools/kanit.js`: **6/6** (denetim, şerit, maskot, geçiş, hareket, ölçüm).
- Kanıt: `orkestra/kanit30/AW17-hellfetch-logo.jpg` (1280×720 + 720×1280 ilk ekran; `<title>` Hellfetch, logo görünür; gözle bakıldı:
  harfler HELL / FETCH doğru, yatayda sol üstte, dikeyde tahtanın üstünde ortalı, künye ve ısırık okunuyor), `AW17-sosyal-tablo.jpg`
  (normal "Paytable" ↔ sosyal "Symbol wins", aynı tablo). Ham kareler `qa/kanit60/`.
- Paket: `python tools/package-release.py --kuru` yeşil, sonra **`release/v0.6.0/`**: `Hellfetch-v0.6.0-frontend.zip` (512 dosya, 8,6 MB;
  v0.5.0'a göre değişen 4 dosya: `assets/logo/logo.webp`, `index.html`, `oyun.js`, `sahne-oyun.js`), `Hellfetch-v0.6.0-math.zip` (13 dosya,
  SHA-256'ları v0.5.0 ile aynı: matematik yeniden yüklenmez), `Hellfetch-v0.6.0-store-art.zip` (19 dosya).

### Doğrulanmayan
- Studio'nun gerçek sosyal modu (stake.us) ve gerçek RGS: yalnız yerel sahte RGS'te XGC ile denendi.
- Logo gerçek telefonda; kapak/kutucuk başlığı (Studio editörü yazar, şefin işi). `store/` görsellerinde yazı yok, değişmedi.
- Logonun espri öğeleri (ısırık, künye) küçük ekranda (400×225) okunuyor mu: yalnız 1280×720 ve 720×1280 karesine bakıldı.

### Harcama
Görsel: OpenRouter `openai/gpt-5.4-image-2`, 2 çağrı, **0,348 $** (0,1737 + 0,1744; tavan 0,60 $; defter `art/gen/spend.jsonl`). Ses 0.