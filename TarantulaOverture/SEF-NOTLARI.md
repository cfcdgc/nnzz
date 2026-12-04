# AW44 Tarantula Overture — şef notları (Aşama A, 4 Aralık 2026)

Konsept: `orkestra/k1-4aralik/K1-SLOT.md` AW44-A. Brif: `SLOT-ASAMA-A.md`. Klasör `asteraworks/TarantulaOverture` (şablondan), port **8990**
(`tools/ayar.json`; 8990 boştu, karar: ajan). Commit/push, Studio, ses yok.

Bakılacak: `art/k2/tabaka.jpg` (stil karesi · sembol dizilimi · bonus girişi · Three Acts anı · kapak) · öz puan `art/k2/K2-PUAN.md` ·
tasarım `TASARIM.md` · olaylar `math/OLAYLAR.md` · sayılar `math/report.json`, `math/build.log`, `math/verify.log`.

## Matematik (ölçülen)
`math/build.log` (4 Ara, tam koşu, `sira.js`): bütün kontroller true; `publish/` **178 MB**. Maks. kazanç her modda 25.000× doğal turla bulundu.

| Mod | Fiyat | RTP | Doğal RTP | tilt | std (× bahis) | İsabet | 25.000× sıklığı | P ≥ 5.000× |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| base | 1× | %96,22 | %95,28 | 0,0045 | 30,1 | 1/2,52 | 1/7,09 M | %0,0006 |
| ante Silk Thread | 3× | %96,22 | %95,74 | 0,0038 | 51,3 | 1/2,47 | 1/1,24 M | %0,0014 |
| bite One Bite | 100× | %96,22 | %95,14 | 0,0094 | 348 | 1/1 | 1/19.262 | %0,061 |
| aria | 100× | %96,22 | %96,11 | 0,0023 | 188 | 1/1 | 1/131.813 | %0,012 |
| duet | 100× | %96,22 | %96,61 | −0,0070 | 213 | 1/1 | 1/103.526 | %0,023 |
| finale | 100× | %96,22 | %95,07 | 0,0108 | 330 | 1/1,002 | 1/27.055 | %0,069 |
| black Black Opera | 300× | %96,22 | %95,70 | 0,0083 | 512 | 1/1 | 1/26.409 | %0,131 |
| mystery Mystery Cocoon | 300× | %96,22 | %96,83 | −0,0115 | 808 | 1/1,21 | 1/54.294 | %0,544 |

- Taban tetikleme: Duet 1/294, Black Opera 1/7.891, Opening Night 1/76.504; ante: Duet 1/48,8, Black 1/1.326, Opening Night 1/16.925.
- **Ek bonus (Three Acts)** yalnız alımda (her alımda 1/1); doğal ve Mystery'de perde Duet. Ortalama: Aria 95,8× · Duet 95,8× · Finale 95,9×;
  std Aria 188 < Duet 213 < Finale 330 (oynaklık sırası tuttu). Ortalama son Kraliçe Damlası: Aria ×10,7, Duet ×10,3, Finale ×24,4,
  Black ×51,2, Opening Night ×124,6. Yeniden tetikleme %4–10.
- İmza olay Pluck: taban spinlerinin **%12,06**'sı (1/8,3); %3,1'i ≥ 10× kazanç.
- Mystery en üst sonuç tabanı (`mystery-taban.js publish 300`): Opening Night pay %8,0, ort. 2.004×, **min 300× (fiyat), p10 559,5×**
  (≥ 450), fiyat altı %0,0. Duet %33, Black %34, boş %25 (kesin).
- Studio volatilitesi = taban std 30,1 (AW "High", ≥ ~15), `math/oynaklik.json`.
- `math/verify.js` (bağımsız kural kopyası, kitap yeniden oynatma, motor örnekleri): **"All checks passed."** (`math/verify.log`, `validation.json`).
- `game/` hâlâ şablon yer tutucusu (Aşama B kurar); tarayıcı bu aşamada açılmadı.

## Kararlar (hepsi karar: ajan)
1. **Mod sayısı 8, alım kartı 7; Three Acts üç ayrı mod olarak kaldı.** Modlar: base, ante (Silk Thread 3×), bite (One Bite 100×), aria /
   duet / finale (100×), black (Black Opera 300×), mystery (Mystery Cocoon 300×). Gerekçe: (a) durumsuz model (`SURUKLEYICILIK` §3.0)
   gereği ödemeyi değiştiren seçim yalnız turdan önce mod olarak yapılabilir; bonusun içinde tek modda "seç" ekranı koyarsak seçim sonucu
   değiştiremez (kitap seçimden önce bellidir), oyuncuya sahte seçim olur ve ek bonusun anlamı kalmaz; (b) AW düzeni 6 mod idi, Three Acts +2
   ile 8: şefin "makul" sınırını aşmıyor, çünkü Aria/Duet/Finale aynı fiyatta tek kart ailesi gibi duruyor (`etiket` rozeti); (c) ui-core
   0.4.0 alım düzeni 7 kartı taşıyor, Aşama B popout ve dar ekranda ölçecek. Diğer seçenek (3 perdeyi tek "Three Acts" kartında birleştirip
   perdeyi rastgele vermek) ek bonus türünü "turdan önce seçim"den çıkarırdı; yapılmadı.
   Doğal tetikleme (3 koza) ve Mystery'nin normal sonucu **Duet** oynar (konseptteki gibi, kurallarda yazılı).
2. **Bonusta çarpan tek sayaçta: Kraliçe Damlası.** Konseptte yalnız Black Opera'da vardı; her bonusta "büyüyen tek öğe" kuralı
   (`SURUKLEYICILIK` §2.2) için bütün perdelere yayıldı. Bonusta katılan damla sayaca **eklenir**, sonra bütün yollar × sayaç; tabanda
   damlalar yolu **çarpar** (küçük taban × büyük çarpan). Bonusta çarpımsal damla denendi: ortalama ve kuyruk patladı (One Bite ortalaması
   680×, %1,2'si tavanda), toplamsal sayaç hem okunur hem ayarlanır.
3. **Perdelerin farkı oynaklıkta**, konseptteki sayılar uyarlandı: Aria 15 spin ×1'den çok küçük damla; Duet 10 spin ×2'den orta damla (konseptteki
   "iki ağ katmanı" yerine; tek ağ, okunurluk); Finale 6 spin ×5'ten az ama iri **yapışkan** damla. Black Opera 10 spin ×5'ten, damlalar yapışkan
   ve her spin taban değeri kadar büyür (konsept "+1 katlanır").
4. **Opening Night 7×6 kaldı** (konsept 8×6'ya genişleme diyordu): genişleme yerine yollar **iki yönden** öder. Gerekçe: tahta, çerçeve ve
   sekiz bacak düzeni tek ölçüde kalır (kukla ve sahne işi yarı), kural ekranda okunur; ≥ 300× tabanı korunur (kısa kalırsa "encore" spin).
5. **Damla değerleri** konseptteki ×2–×50 yerine tabanda ×2–×100; perdelerde ×250 ve ×1.000 çok nadir değerler var. Gerekçe: 25.000× maks.
   kazanç **doğal turla** her modda ulaşılabilir olmalı (brif); bunlarsız bonuslarda tavan ölçülemiyordu.
6. **One Bite** Kraliçe Damlası ×20'den başlar, 5–7 damla, 1–3 WILD, her zaman en az bir yol (alım 0 ödemez).
7. **Tavan 25.000×** (AW hedefi tutuldu, 15.000× yedeği gerekmedi).
8. **İmza olay Pluck** (kraliçe ipi çeker, damla düşer): taban spinlerinin ~%12'si (≥ %8 kuralı).
9. **Görsel:** opera divası tavrı, mor + kırmızı sahne ışığı, bordo-altın proscenium, beyaz ipek; soluk yeşil ve hayalet tonu istemlerde yasak
   (AW42 Banshee'den ayrışma). Kapak yarı gerçekçi diva, alnında altı yakut göz, örümcek bacağı taç, gül. Sembol eşlemesi: 10 J Q K A
   mücevher harf; GLASSES < ROSE < VIAL < MASK < CHANDELIER.
10. **Sembol sayfası kodla dizildi** (`art/gen/k2_dizilim.py`): model stil karesinde sembolleri seyrek çizdi (%73), kod dizilimi %88.

## Riskler / Aşama B
- 7 alım kartının ekrana sığması (Silk Thread anahtarı dahil) ölçülmedi.
- Kapak zemini koyu: parlak arka plan katmanı Aşama B'de.
- CHANDELIER 60 px'te en zayıf okunan sembol.
- Sekiz bacak + kalkık kol eklemleri yalnız küçük ölçekte görüldü.
- "İpek yolu" yeni kural: kurallar ekranında çizimli örnek şart.

## Aşama B sanat
Ölçüler ve dosya listesi: `art/SANAT-DURUM.md`; bütün yerleşim sayıları `art/out/layout.json` (`sym`, `frame`, `grid`, `backdrop`,
`background`, `logo`, `bonus`, `giris`, `fx`, `maskot`, `olcum`). Üretim: `art/tools/build.py` (sanat), `art/tools/maskot.py` (kukla).
- karar: ajan (Kraliçe çerçevenin ÖNÜNDE) — kilit taşı yenilenen çerçevede bile y≈43'e çıkıyor; kraliçenin gövdesi (z5) çerçeveden
  (frameZ 1.0) önde çizilir, kilit taşı onun arkasında kalır. Karın (z0) ve dört sütun bacağı (z0.5) çerçevenin arkasında, yakın
  bacaklar/yaka/baş/kollar önde. Kurulum: `k.boyut(800, 628)`, `k.view.position.set(640, 314)` → tanım birimi = sahne pikseli;
  çerçeve `k.araya(frameSprite, 1.0)`, sprite view uzayında (frame.x − 640, frame.y − 314).
- karar: ajan (Kraliçe Damlası sayacı korsede) — kilit taşı görünmediği için sayaç `pendant` slot parçasına (sahne 640,112) asılır:
  `k.tak('pendant', obj)`, obj koordinatları parçanın pivotuna göre. Kraliçeyle birlikte nefes alır/sallanır.
- karar: ajan (çerçeve yeniden üretildi + parçalı doğrusal eşleme) — ilk çerçevenin kilit taşı ve bandı yüzü kapatacaktı (0,066 $ ek).
  Açıklık 368–912 × 148–616 tam oturtuldu; sütunlar ~56 px, opak dış kutu x 302–978, y 43–628. Perde saçağı açıklığa %1,2 sarkıyor.
- karar: ajan (tahta zemini kodla boyandı) — `board/backdrop.webp` mor kadife, ortalama V 35,8; hücre kutusu yok, ipek iplikler kodda.
- karar: ajan (arka plan ×0,80 karartıldı + 1,6 px bulanık) — çerçeve dışı V 194'ten 155'e; bg / sembollü tahta 1,65 (K2 1,69).
- karar: ajan (dikey arka plan ayrı üretildi) — `bg/far_port.webp` 1080×1920; perde/avize/ışık katmanları ayrı (`layout.background`).
- karar: ajan (yaka ayrı parça) — dantel yaka (`collar`, z2.9) başın arkasında; böylece yaka çene/ağzı kapatmıyor.
- karar: ajan (baş ölçeği 0,17, gövde 0,15) — 1280×720'de yüz okunsun diye baş %13 büyük; montajda ek yeri yaka altında.
- karar: ajan (ağız ve göz kapağı yamaları ten rengine eşlendi) — tepki/üzüntü kliplerinde `mouth`/`lid` alfa ile açılır.
- karar: ajan (dekolte olduğu gibi bırakıldı) — küçük ve kostüm içinde; yama gerekmedi.
- karar: ajan (sembol parçaları) — W (madalyon + örümcek), S (koza + kalp), H3 (şişe + kuru kafa tıpa), H4 (sap + gül), H2 (tüy +
  maske), H1 (gövde + `H1_flames` toplamalı ışık) `sym/c/` altında; pivot/konum/z `layout.sym`. Klip JSON'ları şefte.
- karar: ajan (avize ve dürbün sembolü kalın çizildi) — K2 riskindeki "CHANDELIER 60 px'te zayıf" için kalın gövde + büyük kristal.
- karar: ajan (kollarda içe hazırlık yok) — eklem denetimi ilk koşuda 1 kırmızı verdi (torso>armUpL, react_big@0,2 s: −8° hazırlık
  kolu gövdeye yatırıyordu). react_big/bonus hazırlığı +4°, pluck çekiş sonu +4° yapıldı; hazırlık hissi gövde çömelmesinde.
- Eklem denetimi (yalıtılmış sayfa `qa/kukla-deneme/`, kanıt `qa/eklem/eklem.txt`, `eklem-tabaka.jpg`): **0 kırmızı, 4 sarı**, sarılar bir kez
  bakıldı, kabul: (1) armUpR>handOpen dirsek — diva eli yukarı kıvrık, dirsek fırfırı eki örtüyor; (2) torso>legNearR1 — bacak açılırken
  etek altından çıkış açısı 20° düşüyor, etek kenarı örtüyor; (3–4) torso/abdomen kesik kenar (bonus@0,5 s) — karnın alt kenarı
  y≈140'ta, oyunda çerçeve bandının (y 90–148, frameZ 1 > karın z0) arkasında kalıyor; denetim sayfası çerçevesiz ölçüyor.
  Şefin sahnesi kraliçeyi yükleyince denetim gerçek oyunda bir kez daha koşulmalı.

## Aşama B kapak
Dosyalar ve ölçüler: `store/KAPAK.md`. Harcama 0,2256 $ (4 çağrı; defter toplamı 1,161 $).
- karar: ajan (arka plan oyunun kendi opera salonundan) — `b4_uzak_dikey`/`b3_uzak` ref verilerek parlak sahne yeniden boyandı (mor sol + kırmızı sağ spot, avize, bordo perde); kapak oyunun dünyasını yansıtır. Yeşil/hayalet tonu %0 (Banshee ile karışmaz).
- karar: ajan (ön plan yeniden üretildi, taslak kesilmedi) — taslağın koyu zemininde siyah saç/dantel renk anahtarıyla temiz ayrılmıyordu; taslak ref verilip `background=transparent` ile aynı kraliçe çizildi.
- karar: ajan (yaka kapatıldı) — K2 notundaki belirgin dekolte yerine yüksek dantel yaka + dantel göğüs; cazibe yüz ifadesi, kırmızı dudak ve gülde kalıyor; Stake kapak denetiminde risk yok.
- karar: ajan (3:4 ön plan %3 aşağı kaydırıldı) — tacın tepesine pay; çene ≈ %44, yüz üst %45 içinde. Alt %20 alfa sönümlü.
- karar: ajan (16:9 ön planda tacın tepesi kesik bırakıldı) — yeniden üretim (~0,05 $) yerine; kenar kesiği göze batmıyor.
- karar: ajan (gradyan `#661B3A`) — grad.py `#661B1E` önerdi; perdenin bordo-mor tonuna uysun diye morlaştırıldı.
- karar: ajan (ızgara testi vekil ölçüyle) — sahibe sorulmadı; `art/gen/izgara_vekil.py` kenar + kontrast sırası: birleşik 1/16 → geçti (vekil). Anahtar açılmadı; sahip isterse `store/kapak-izgara.jpg` ile gözle test eder.

## Aşama B ses
Paket `game/assets/ses/` (manifest biçim 2, `tarantula-overture`, marka aw): **49 olay, 129 çekim** (webm + mp3) + 3 müzik döngüsü
(`base` 28,1 sn, `bonus` 20,4 sn, `hidden` 14,3 sn). Kaynak `ses/kaynak/istem.json`, sentez `ses/sentez.py`, araç kopyaları `ses/araclar/`,
ham `ses/kaynak/ham/` (reddedilenler `ham/ret/`, perde ham asılları `ham-orijinal/`), koşu çıktıları `ses/kaynak/*.out`. Yer tutucu alias yok.
ElevenLabs: defter `tools/ses-harcama.jsonl` **2.144 / 2.700** (efekt 884 gerçek, müzik 1.260 tahmin; hesap düşüşü müzikte 1.050).
Bakiye başta 17.473, sonda 15.419 (hesap ortak; aradaki fark başka oturumları da içerir). **Kimse kulakla dinlemedi.**
Dinleme sayfası `qa/ses/oyun/dinle.html`, denetim `qa/ses/oyun/ses-denetim.md`.
- karar: ajan (kodla sentez, 32 olay) — kural 30: kimlik dışı her şey `ses/sentez.py` ile (Karplus-Strong arp/pizzicato/klavsen,
  toplamalı cam ve çan, bant sınırlı yaylı, org). Sentez: reel_start, reel_stop, wild_land, cocoon_land_1/2/3, anticipation, drop_land,
  path_glow, drop_join, win_small/mid/big, sym_* (8), collect_fly, queen_tick, grow, retrigger, fs_spin, count_tick, count_loop,
  count_end, bonus_card, total_card, mystery_card. ElevenLabs (17): pluck, queen_inhale, diva_high_note, queen_laugh, queen_sigh,
  cocoon_burst, curtain_swish, playbill_drop, fs_end_applause, encore, bigwin_big/mega/epic, max_win, bonus_trigger/intro/outro + müzik.
- karar: ajan (koza kalp atışı sentez) — ElevenLabs'in 8 kalp atışı çekiminden 6'sı enerjinin %96–100'ü 150 Hz altında geldi (telefonda
  sessiz; master reddetti). Üç seviye kodla: 1 / 2 / 3 vuruş, 230–270 Hz vuruş + seyrek ipek çıtırtısı (sürekli gürültü değil) + seviyeyle
  yükselen cam çınlaması (D5 → F5 → A5, 3. seviyede çınlama basamağı). Kabul edilen 2 EL çekimi tutarlılık için `ham/ret/`'e alındı.
- karar: ajan (pluck istemi yeniden) — "low/bass/deep" yazan ilk 3 çekim uğultu geldi (README §7 dersi); orta yazmaçlı istemle yeniden.
- karar: ajan (perde hışırtısı 3,2 kHz alçak geçiren) — üç çekimin 4 kHz üstü payı %31–48'di, `ses-dongu.py` `reel` rolünü döngü
  sayıp birini kırmızı verdi; kadife perde koyu olmalı. Ham asıllar `ham-orijinal/`. Tek atım, sürekli değil.
- karar: ajan (bonus müziğinde sözsüz soprano) — araç kopyasında tek değişiklik: iz `"instrumental": false` verebilir (kitte hep enstrümantal).
  İstem "vocalise only, no lyrics"; **söz çıkmadığı doğrulanmadı** (kimse dinlemedi). Söz duyulursa `hidden` gibi enstrümantal yeniden üret (~420 kr).
- karar: ajan (`hidden` döngüsü en az 14 sn) — master'ın döngü arayıcısı 8,2 sn (4 ölçü) seçmişti; 12 spinlik turda çok tekrar eder.
  Master kopyasına `minLoop` eklendi (kitte yok), 7 ölçü 14,3 sn. Dikiş benzerliği 0,841 (en iyisi 0,846).
- karar: ajan (döngüler tam periyotlu) — anticipation (4 sn, D minör yaylı tremolo + küçük ikili sürtünme + yarım saniyede pizzicato
  nabız) ve count_loop (2 sn) tam sayı devirli frekanslarla / sarılan nota kuyruklarıyla kuruldu; master'ın alçak geçireni başta
  sıçrama yapıp döngüyü 3,75 sn'ye kısalttığı için bu iki olayda `hp: 0`. Hışırtı ölçümü (`tools/ses-dongu.py`, `tools/hisirti.py`):
  bütün döngüler ve müzikler düzlük ≤ 0,035, 4 kHz üstü ≤ %1,7 → ses yatağı / tıslama yok. Ortam döngüsü yok.
- karar: ajan (collect_fly cam ping dizisi) — ilk sürüm (saf cam kayışı) Opus'ta 11 dB kısık çözülüyordu (mp3 −16, webm −30);
  yükselen cam ping dizisi + yumuşak kayış olarak yeniden kuruldu, iki biçim −16.
- **Baş ajana bağlama notları** (sahne-oyun.js'e dokunmadım):
  - `reel_stop` `tonal`; "her sütun farklı perde" sahnede: `Ses.cal('reel_stop', { semis: [0, 2, 3, 5, 7, 8, 10][c] })`.
  - `path_glow` (`series` +2 yarım ton, reset 1,2 sn) yol hücre hücre parlarken art arda çağrılınca kendiliğinden yükselir;
    `queen_tick` (gam, reset 1 sn) sayaç her büyüdüğünde; `count_tick` (seri) / `count_loop` (döngü) + `count_end`.
  - `cocoon_land_N` = o spinde inen N. koza (3+ için `cocoon_land_3`); `queen_sigh` 10 kayıp; `queen_laugh` react_small;
    `diva_high_note` react_big ve bonus girişi 2,8 sn (grup `voice`, tek ağız; `queen_inhale` 0,6 sn).
  - `anticipation` döngü: `Ses.dongu` / `Ses.dur('anticipation', 0.08)` reveal sonu + slam + skip (kural 28).
  - Müzik: `Ses.muzik('base' | 'bonus' | 'hidden')`; p3 olaylar için bonus öncesi `Ses.isit(['bonus_intro','bonus_trigger','music:bonus'])`.
  - Üç kart olayı (`bonus_card`, `total_card`, `mystery_card`) ve `playbill_drop`, `curtain_swish`, `cocoon_burst` §3a sırasıyla.
- **Ses denetimi** (`node tools/ses-denetim.js`, 4 Ara): oyun paketi **SARI, 0 kırmızı, 7 sarı** (`qa/ses/oyun/ses-denetim.md`); arayüz
  paketi kitin kendi 7 sarısı. Sarılar bilerek bırakıldı: reel_start 1–2 benzerlik 0,966 (eşik 0,97 altı, perde/vuruş farklı);
  pluck 3,2 dB, drop_land 3,5 dB, encore 3,3 dB çekimler arası seviye farkı (motor her çalışta ±1,5 dB oynatıyor; 5 dB altı);
  cocoon_burst 1. çekim sivri yırtılma, hedefin 4,2 dB altı (`peaky`, tepe sınırlı). Hışırtı: `ses-dongu.py` 0 kırmızı, `hisirti.py` 0 ses yatağı.
  Paket boyutu mp3 2,5 MB, webm 2,3 MB (biçim başına < 3 MB).

## Aşama B sahne, kit, birleştirme (4 Aralık, ajan)
- karar: ajan (Pluck ilk 30 sn'de kesin) — oyun açıldıktan ~3 sn sonra kraliçenin ilk boşta hareketi **damlasız bir pluck**
  (ip çekilir, ağ titrer, ses); sonra her 7–12 sn'de bir boşta hareket, üçte biri yine pluck. `checks acilis` 6 sn içinde ölçer.
- karar: ajan (damla renk eşikleri) — <×5 açık çiy, ×5–×24 mor, ≥×25 kırmızı (K2 paletindeki üç damla); etiket değer kadar büyür.
- karar: ajan (bonus giriş ve toplam sahnesi aynı sahne düzeni) — ikinci bir kraliçe kuklası, perde 0–0,7 sn açılır, 0,7'de tiz nota,
  1,15'te afiş ipek iplerle iner (perde adı), boyalı sayı + "FREE SPINS"; toplamda afiş yukarıda, kitin tutarı karanlık sahnede,
  sayım bitince kraliçe şarkı söyler, alkış, yaprak. Çerçeve ikinci kuklada da `araya` ile girer (direk bacakları çerçevenin arkasında).
- karar: ajan (alım kartı rozetleri) — ONE BITE "1 SPIN", Aria "15 SPINS · SOFT", Duet "10 SPINS", Finale "6 SPINS · WILD",
  Black Opera "10 SPINS · GROW"; Silk Thread ve Mystery rozetsiz (kitin aç/kapa ve "?" amblemi yeterli).
- karar: ajan (karşılama kartları) — 1) Three Acts (imza ek bonus: Aria/Duet/Finale amblemleri katman katman), 2) bonus sayısı,
  3) maks. kazanç (Queen's Drop resmi). Kart arka planı gerçek oyun karesi (`assets/art/giris/arka.webp`, 1080p boştaki oyundan,
  logo dışarıda kalacak biçimde kırpıldı).
- karar: ajan (checks uyarlamaları) — şablon `checks.js` bu oyunun olaylarına göre yeniden yazıldı (gruplar `yer pluck toplama gizli
  mystery bite para` eklendi; `marka`/`ornek` çıktı). İki aşırı katı ölçü gevşetildi: (1) açılışta kraliçe `idle` ya da ilk boşta
  `pluck` durumunda olabilir (pluck 3. sn'de başlıyor, ölçü ona denk geliyordu); (2) çerçeve altı = bar üstü, kayan nokta farkı
  −0,0 px (çakışma yok) → eşik −0,5 px. `temizlik`: ortam tozu (sürekli ~15 zerre) bulunduğu için "parçacık 0" yerine "açılıştaki ortam
  sayısının en çok 1,6 katı, ek efekt tutamacı yok".
- karar: ajan (social kural metni) — "pay table" social'da "symbol table".
- karar: ajan (temizlik +1 tutamaç) — bonustan sonra kitin ortak renk katmanı (`renkKatmani`, tek tutamaç) açık kalıyor; sızıntı
  değil (tur başına çoğalmıyor). Ölçü "ortam + en çok 1 tutamaç".
- karar: ajan (büyük kazanç çeşmesi) — kitin `paraCesmesi` varsayılan madeni para kenarı gri leke gibi görünüyordu; çeşme kırmızı
  çiy damlası (`sym/DROP_RED`) atar, dönme yok, boyut 0,26–0,42.
- karar: ajan (boşta hareket) — harf ve şişe sembollerine nefes (sx 1,022 / sy 1,034, sinüs); arka plan 15 sn'lik elips kayması
  (16/8 px), plaka ve çerçevede mum ışığı titremesi (tint 0,92±0,065), ağ sürekli 1,3 px salınır (titreşimde devralınır).
- karar: ajan (ses çakışması) — makara durması en çok 3 ses (eskisi hızla kesilir), aynı ad 100 ms'de en çok 2 kez (sembol klipleri
  aynı anda iner), anticipation makaralar arasında söndürülmez (0,4 sn içinde yeni makara isterse sürer, reveal/slam/skip'te 0,08 sn'de
  kapanır), kraliçenin nefesi 0,5 sn kuyruklanmaz, oyun saatiyle beklenir.
- Şef düzeltmesi (koordinatör, 4 Ara): karşılama orta kartı kitin `bonuslar` tipi yerine `ozellik` tipi, kartı dolduran tek büyük COCOON
  (`sym/S.webp`, var olan sanat, `nabiz`), başlık "5 Bonuses", metin "Aria, Duet, Finale, Black Opera and the hidden Opening Night."
  1280×720'de resim 188×195 px (sanat alanı 219×227). Kareler `qa/giris/` (`tools/giris-kare.js`, Chameleon'dan): 1280×720, 390×844,
  400×225. 400×225'te kit kartları yalnız başlık + 14 px şerit gösteriyor (üç kart aynı, kitin popout düzeni; kite dokunulmadı).
