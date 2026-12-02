# BG32 Rat Knotwork — şef notları

## K2 (2 Aralık 2026, K2 ajanı)
Teslim `art/k2/`: `k2-kare.png` (stil hedefi), `k2-dizilim.png` (kodla dizilen ölçüm karesi, `dizilim.py`), `semboller.png`,
`semboller-tahta.png` (88 px hücre + 60 px şerit), `sembol-kesim/*.png` (11 kesik sembol), `maskot-tam.png` + `maskot-plan.md`,
`kapak-taslak.png` + `kapak-izgara.jpg`, `K2-DENETIM.md`. Kontrol sayfası `<kök>/orkestra/kanit02/BG32-k2.jpg`. Harcama 0,338 $.

Kararlar:
- karar: ajan (ölçüm) — K2 ölçümü `k2-dizilim.png` üzerinde; model çerçeveyi %11 kalın çizdiği için 9 dilimle inceltildi (hücre 69 → 88 px).
- karar: ajan (tek ton) — arka plan turuncu tuğla yerine soğuk turkuaz tünel + sarı sodyum ışık havuzları: tek ton %57 → %39 (dizilim), %29 (k2-kare v2).
- karar: ajan (koyu pay) — tahta zemini #262a33, saf siyah değil: koyu piksel %24,7 → %6,7.
- karar: ajan (maskot yeri) — kral sağ direğin arkasında, pençesi köşeden içeri; çarpan = sağ alttaki kuyruk düğümü + pirinç künye.
  Logo-tahta-sağda maskot kalıbına benzer görünür; fark: maskot direğe tutunur, hücreden sembol çeker ve çarpanı kendi kuyruğu taşır.
- karar: ajan (kapak) — yarı gerçekçi, sikkeyi altın dişleriyle ısıran kral (K1 kancası "çaldığı sikkeye sırıtıyor" biraz sertleştirildi).
  Kapak tek resim (arka plan dahil) taslaktır; `fg-3x4.png` / `fg-16x9.png` ayrı katmanları kapak aşamasında üretilecek.

Riskler (şef bilsin):
- "RAT KINGS FEAST" (Neurogames) listede var: ad farklı, ama "fare kral" maskotu konuca yakın.
- Kemirgen = Gearwhisker türü (ortam ve çizim farklı; tüylü, tehditkâr, oyuncak parçası yok).
- Düğümde 4–8 farenin montajı ağır (her kuyruk ucu düğümün altında; `maskot-plan.md` §3).
- Kral gövdesinin bir kısmı direğin arkasında kalıyor; tam boy oyunda bir kez görülmeli (Badger dersi).

## Şef K2 kabulü (2 Aralık 2026; sahip "kararlar sizde", karar: şef)
Kabul. `orkestra/kanit02/BG32-k2.jpg` gözle görüldü: tahta = dökme demir ızgara nesnesi, fare kral çerçeveye tutunup iş yapıyor, kuyruk
düğümü + künye çarpanı ekrandan okunuyor; Buns cel; kapak tehditkâr/tavırlı (sevimli değil).
Oyunda dikkat: düşük harfler tahtayı baskılamasın diye yüksek semboller (yüzük, kumbara, peynir, çuval) harflerden biraz büyük ve parlak;
peynir harflerle aynı sarı tona düşmesin (A kırmızı kalsın). Düğüm fareleri 4–8: ayrı kesme kukla, kuyruk düğüme girdiği yerde örtülü.
Arka plan ayrıntısını azalt (tahtadan sakin). Kapak ön planı ayrı katman (fg-3x4, fg-16x9).

## Matematik (2 Aralık 2026, matematik ajanı; ayrıntı `math/DURUM.md`, olaylar `math/OLAYLAR.md`)
- karar: ajan (çarpan anı) — düğüm çarpanı spin sonunda değil **her kazançlı adımda** o anki düğümle uygulanır; adımdan sonra fare
  katılır (1. adım ×1, 2. ×2 …). Küçük küme × görünen çarpan; tabanda spin sonu dağılır, bonuslarda kalır.
- karar: ajan (merdiven) — fare sayısı → çarpan: 1,2,3,5,8,12,20,30,45,65,100,150,250,350,500,750,1000 (17+ fare ×1000). K1 dizisinin
  devamı; ×1000 basamağı Rat Race'te maks. kazancın doğal yolunu açmak için (yoksa 5.000× bu alımda ~10⁻⁹).
  Künye gerçek çarpanı yazar; düğümde 4–8 kesme fare yeter (bonuslarda 8–30 fare olur; sanat/birleştirme: kalabalık düğüm ya da "+N").
- karar: ajan (Rat Race) — K1'in "10 spin, düğüm 1'den" yerine **8 spin, düğüm 8 fareden (×30)**: düğüm 1'den başlayınca bonusun
  dağınıklığı (std/ort ≈ 1,9) taban std'sini 7,5'in üstüne itiyordu; yüksek başlangıç + az spin std/ort'u ~1,48'e indirdi.
- karar: ajan (Sewer Court kural farkı) — ×5'ten (4 fare) başlar ve **her bedava spinden önce bir fare katılır** (kazanmasa da).
- karar: ajan (King of the Drains) — K1'in "tahta 8×7 açılır" kuralı **yok**: sanat ve sahne 7×6 kuruldu, değişken tahta birleştirmeye
  büyük yük. Yerine: her tumble **+2 fare**, düğüm ×30'dan, her bedava spinin açılışında küme garanti, bonus **en az 300×** (Mystery
  fiyatı; `floor` olayı, kurallarda yazılmalı). Ölçümde ortanca ~2.900×, %10'luk dilim ~1.400×; taban neredeyse hiç devreye girmiyor.
- karar: ajan (fiyatlar) — Gutter Run 2× · Big Squeak 100× · Rat Race 100× · Sewer Court 300× · Mystery Grate 300×
  (3/4/5 BONUS = %68,4 / %26,8 / %4,8; boş yok). Gizli bonusun Mystery payı küçük (%4,8) çünkü tek başına ortalaması ~3.000×:
  pay büyürse Mystery'de P(≥5.000×) %1 sınırını aşar.
- karar: ajan (bonus sıklığı) — tabanda Rat Race ~1/1.400, Sewer Court ~1/40.000, King ~1/770.000 spin; Gutter Run'da Rat Race ~1/100.
  Std bütçesi: taban std'nin çoğu tabanda tetiklenen bonuslardan (Roll Model dersi), bonuslar seyrek tutuldu.
- Rat Race / Sewer Court alımlarında ödemeyen alım ~%0,5 (8–10 spinin hiçbiri kazanmazsa); Big Squeak her alımda öder.

## Sanat (2 Aralık 2026, sanat ajanı) — `art/SANAT-DURUM.md` DURUM: bitti
Kontrol sayfası `orkestra/kanit02/BG32-sanat.jpg`. Harcama bu aşama 0,611 $, oyun toplamı 0,949 $ / 1,85 $.
- karar: ajan (harfler) — 10 J Q K A K2'nin high/şeffaf kesiminden; yeniden üretmek para harcar, stil zaten kilitli.
- karar: ajan (yüksekler) — 4 yüksek + WILD + BONUS hikâye parçalarıyla yeniden üretildi (kumbara/peynir/çuval sikkeyle, WILD taç ayrı,
  BONUS delik + gözler + kapak); yükseklere %4 parlaklık %8 doygunluk, doluluk %89 (harf %85).
- karar: ajan (kral pozu) — üretilen baş profil; kalkık ön kol başın arkasından çıkar (z 7,8 < baş 8), yüz açık. Kral 0,38 ölçekte
  direğin sağında, pençe köşe yerine direğin üstüne takılı: köşeye hizalanınca kulaklar ekran dışına çıkıyordu.
- karar: ajan (tahta, logo) — K2 `tahta_v1` (9 dilim, 2×) ve `logo_v1` olduğu gibi; tek çerçeve 7×6 ve gizli 8×7'ye yeter.
- karar: ajan (yürüme yolu) — yakın katman %66 parlaklıkta (V 77): bar koyu sakin zemine otursun.
- karar: ajan (kapak gradyanı) — `#0F5B5C`; otomatik ton zeytin yeşili verdi.

## Şef sanat bakışı (2 Aralık 2026)
`orkestra/kanit02/BG32-sanat.jpg` görüldü: semboller net (yüksekler harflerden iri ve parlak), kral kesme kukla temiz, kapak katmanları tamam.
Birleştirmeye not: taslakta kral tahtanın sağında **duruyor**; oyunda kral sağ direğe tutunur/asılır ve **iş yapar** (kazanan kümeyi pençesiyle
ızgaradan çeker, sikkeyi ısırır, tumble'da kuyruğu düğüme fare çeker). Düğüm en çok 6 fare görünür olsun (8 kalabalık); fazlası künyedeki
sayıda. Boşta bara yakın kanaldaki kayıkçı fare ve borudan akan su büyük-yavaş hareket olarak iyi; titreşim ekleme.

## Ses (2 Aralık 2026, ses ajanı) — paket `game/assets/ses/` hazır, **sesleri kimse kulakla dinlemedi**
Hat: `art/ses/build-istem.js` (+ `r2.js` yeniden istemler) → `art/ses/istem.json` → kit `ses-uret.js` → `ses-master.py` → `node tools/ses-denetim.js`.
Ham çekimler `art/ses/ham/` (reddedilenler `ham/ret/`), master günlükleri `art/ses/master-*.out`, üretim `art/ses/uret-*.log`, defter `tools/ses-harcama.jsonl`.
- Paket: 52 olay + 3 müzik (`base`, `bonus`, `hidden` = `Ses.muzik('gizli')`), 128 çekim, mp3 2.159 KB + webm 1.728 KB. Şablonun `alias`/`ui_*` satırı kalmadı.
- Denetim (`qa/ses/oyun/ses-denetim.md`, dinleme `qa/ses/oyun/dinle.html`): **kırmızı 0, sarı 19**; arayüz paketi (kit) sarı, kırmızı 0.
- Döngüler (`python tools/ses-dongu.py` → `qa/ses/dongu.json`, `python tools/hisirti.py`): antic_loop / base / bonus / hidden düzlük ≤ 0,003,
  4 kHz üstü enerji (bütün dosya) %0,00 / %0,57 / %0,31 / %0,44; hışırtı yatağı 0. Sürekli ortam döngüsü yok (kayık/su tek çekim).
- Harcama: 2.963 / 4.000 kredi (efekt 2.003 gerçek ücret, müzik 960 tahmin: müzik API'si ücret başlığı döndürmüyor). 5 üretim turu, 167 efekt üretimi.
- karar: ajan (ses) — 2 çekim istenen `scatter_land_1/2/3`, `slam_stop`, `antic_miss`, `tag_up_1/2/3` 3 çekime çıktı: kit denetimi land/reel'de
  3'ün altını kırmızı sayıyor; ek çekim ~5–15 kredi, kapıda istisna açmaktan ucuz.
- karar: ajan (ses) — madeni para istemleri 8–10 kHz merkezle geldi (marka kapısı reddetti); `win_piggy`, `win_sack`, düşük kazançlar ahşap jeton,
  tahıl çuvalı, domino, deri kese ile yeniden istendi. Para "şıngırtısı" bu yüzden az; kumbara/çuval sesi gövdeli tıkırtı + homurtu/thump.
- karar: ajan (ses) — `win_low_1`, `win_low_2`, `mult_hit` hedefi −15 dB + `peaky` (tahta tıkırtısı tavanda hedefe çıkamıyor; "too peaky" diye
  reddedilen, parası ödenmiş 4 çekim `ham/ret`'ten geri alındı). Kulakla ayarlanmadı.
- karar: ajan (ses) — `hidden` (King of the Drains) müziği üretilmedi: ham bonus parçası ffmpeg ile +2 yarım ton / %12 hızlı + bas/tiz (0 kredi,
  Roll Model yöntemi, `ham/muzik/music_hidden.json`). Müzikler master öncesi ffmpeg `alimiter` ile 3–5 dB tepe kısıldı (yoksa hedefin 4–6 dB altında kalıyordu);
  orijinaller `ham/muzik-orj/`. Bonus döngüsü 10 ölçü (18 sn), hidden 16 sn: kısa, tekrar duyulabilir.
- karar: ajan (ses) — ilk `antic_loop` enerjisinin %84'ü 150 Hz altındaydı (telefonda duyulmaz); tremolo/pizzicato kemanla yeniden üretildi
  (eski `ham/eski/antic_loop_v1.mp3`). Yenisi tepe sınırlı, rol hedefinin 4,5 dB altında (sarı); sahne gerekirse `vol` ile açar.
- Sarılar (bilerek bırakıldı): vuruş sayısı farkı (`spin_start`, `pop`, `antic_miss`, `boat_paddle`), süre farkı (`col_stop`, `win_ring`), çekimler
  arası 3,0–3,4 dB (`win_ring`, `win_cheese`, `mult_hit`), `cluster_mark` 1. ve `slam_stop` 1. çekim tek frekans (dökme demir "tıngı"),
  `count_tick_3` −4,1 dB, `antic_loop` seviyesi, `squeak_tie`/`retrigger` 2 ve `floor_up` 1 çekim (seyrek olaylar, brif sayısı).
- Sahne/kabuk için: `col_stop`'a sütun başına `semis`; `count_tick` seri (gam 0,2,4,7,9); `Kabuk.ses` eşlemesi `count_end`, `bigwin_1..3`, `bigwin_max`,
  `total_screen`, `mystery_open`; `rat_join` art arda çağrıda `semis` ile yükseltilebilir (seri değil). Kral sesleri `voice` rolü: aynı anda tek ağız.
- Doğrulanmayan: kulakla dinleme (kralın gerçekten kelimesiz olduğu, istemle örtüşme), tarayıcıda çözme/çalma, sahne olay adları eşlemesi.

## Animasyon (2 Ara 2026, anim ajanı)
- karar: ajan (anim) — pençe sabitleme: kral pençesi (clawTip) direğe kancalı olduğundan her durum klibinde gövdeye (torso x/y) 60 Hz'lik
  telafi izi yazıldı; pençe dinlenme yerinden en çok ~2,6 birim (≈1 px, 0,38 ölçekte) oynar. Asılı sallanma = pençe çevresinde dönme;
  "sıçra" (react_big/bonus) = sol dirsek bükülerek direğe tutunup yükselme. Pozu elle değiştiren `qa/anim/uretec/` üreticisini yeniden çalıştırmalı.
- karar: ajan (anim) — `carpan`: sağ el kalçaya dek kıvrılamıyor (dirsek kopar görünürdü); kuyruk çekişi kalça silkmesi + sağ kol çekişiyle
  yapıldı, `kuyruk` olayı 0,34 sn'de tailRoot'ta. `bite`: sikkeyi tutan el çenenin altına gelir (önkol z 6,5 başın arkasında), yüz örtülmez.
- karar: ajan (anim) — göz kapakları (lidN/lidF) `hide` yerine `visible:false` + üst pivot + dinlenme sy 0,25: kırpma katmanı onları
  görünür yapıp aşağı kaydırır (`hide` parçada çarpımsal alfa 0 kaldığından kırpma görünmezdi). Ağız takası yalnız jaw↔jaw_laugh, 0,04 sn örtüşmeli.
- karar: ajan (anim) — klip adlarına ek: maskot fidget klipleri `fiske` (fx `fiske` + kivilcim, coinSlot) ve `koklama`; S'ye `trigger` klibi.
  Sahne `fiske` olayını tanımıyorsa yok sayabilir (yalnız sikke sprite'ını çevirmek için).

## Birleştirme (2 Ara 2026, birleştirme ajanı)
- Kit: `kit-kur.js buns oyun11 --tam --ikinci yok` → ui-core 0.3.0 + buns 3.2.2; kit-kur `game/ui-buns`'u yine de bıraktı, elle silindi
  (kit kopyasına yazılmadı). `game/index.html` yalnız `ui/` yükler.
- karar: ajan — yatayda K2 dizilimi aynen: logo sol üst | ızgara (296–984) | sağda Kral + düğüm; bütün kompozisyon serbest alana alttan
  hizalı sığdırılır. Tahta + çerçeve 1280×720'de ekran yüksekliğinin %81,7'si. Dikeyde ızgara tam genişlik, logo ve Kral üst kirişte.
- karar: ajan — Kral ölçeği 0,38 → 0,34, pençe direğin üstünden 102 px aşağıda: 0,38'de tacı ekranın 40 px dışındaydı. Düğüm ölçeği
  0,42 → 0,36, (1112, 500): künye bara giriyordu.
- karar: ajan — şef notu (maskotta yalnız yüz değişmesin): Kral bütün klipler üstünde pençesinin çevresinde yavaş sallanır (yatay ±0,022 rad,
  dikeyde ayakları üstünde ±0,014), tepkiler ağırlığını tahtaya doğru atıp sönümlü geri salınır (`kralSalla`, `ITME`); çerçeve ters
  döndürülür, ızgara kıpırdamaz. Ölçüm `tools/maskot-hareket.js` → `qa/kanit/maskot-hareket.md`.
- karar: ajan — künyedeki ondalık nokta, virgül ve artı glifleri sanatta yoktu; boyalı rakamlarla aynı görünüşte (krem dolgu, mürekkep
  kontur) tuvalde çizildi (`glifKur`), ek görsel harcaması yok.
- karar: ajan — Kral'ın "sürükleme"si: her kazanan adımda `grab` klibi oynar, sahne klibin `cek` olayını (en çok 1,3 sn) bekler, sonra
  pençe izi + patlama + damga ("küme × düğüm"). Turboda bekleme yok.
- karar: ajan — `checks.js` oyun7 Roll Model'den kopyalandı ve bu oyuna uyarlandı (top/tabela yerine düğüm/künye); `tools/ses-adlar.js`,
  `tools/kanit02.js`, `tools/maskot-hareket.js` bu oyuna yazıldı.
- karar: ajan — checks `sayim`: kit (0.2.4+) her kazanç adımının oturan toplamını tam ondalıkla yazar ($2.045 gibi), yalnız akan sayım
  2 ondalıktır. oyun7'den gelen test her ara değeri 2 ondalık istiyordu; test, kitapta yazan adım toplamlarına izin verecek şekilde
  düzeltildi (oyun ve kit değişmedi; Stake kuralı "kazançlar tam" ile uyumlu).
- karar: ajan — dikeyde kompozisyon kutusu genişliğin %99'una değil tamamına ölçeklenir: tahta genişliğin %89,6'sıydı, checks %90 ister
  (720×1280 ve 390×844); şimdi ~%90,5. Kutunun sol 10, sağ 62 tasarım px'i Kral/düğüm payı olarak kaldı.
- karar: ajan — `fsTrigger`/`retrigger` olayındaki `bonus` hücreleri açılış düşüşündeki yerlerdir; BONUS tumble'larla aşağı düştüğü için
  kazançlı spinde sayım etiketi ("3") boş bir hücreye yazılıyordu (kanıt şeridinde görüldü). Motor değiştirilmedi: sahne BONUS'ları
  o anki tahtasında bulur (`bonusHucre`), sayı tutmazsa olaydaki hücreleri kullanır. Matematik notu: OLAYLAR.md bu alanın zamanını yazmıyor.
