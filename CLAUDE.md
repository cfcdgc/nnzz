# CLAUDE.md — AsteraWorks / Fizz Lab devir dosyası

> Bu dosya, claude.ai'deki bir sohbetten Claude Code'a geçiş için yazıldı (16 Ekim 2026).
> Önceki sohbet buraya taşınamıyor, bu yüzden gereken bütün bağlam burada. Önce bu dosyayı
> baştan sona oku, sonra **Bölüm 1**'deki ilk görevi kullanıcıyla birlikte yap.
>
> **Bu dosyayı (`CLAUDE.md`) silme.** Temizlikten sonra da klasörün kökünde kalmalı.

---

## ★ GÜNCEL DURUM — v0.7.0 (16 Ekim 2026) — aşağıdaki eski bölümlerle çelişirse BU geçerli

Bölüm 2, 2.1, 2.2'deki orb/oran değerleri, 4.4, 5.3 ve 10.2'deki sayılar **eskidi**. Güncel kaynaklar:
`FizzLab/engine.js` (T bloğu), `FizzLab/math/report.json`, `FizzLab/PUBLISH.md` (yayın rehberi),
`FizzLab/qa/SON-KONTROLLER-TR.md` (Engine öz-denetim sonucu).

### ★★★ 10 Kasım 2026: boyanmış (görsel modeliyle üretilmiş) sanat — bu bölüm en güncelidir

Kullanıcı kararı: Blender/kod görselleri hâlâ "düşük kaliteli varlık" sayıldığı için görseller **görsel modeliyle**
üretildi (eski "AI görseli yok" kararı kullanıcı tarafından kaldırıldı). Ayrıntı: `FizzLab/art/gen/README.md`.
- Tek stil hedefi (`art/gen/src/style-target.png`, bilim insanı referans verilerek) → semboller (webp, `SYM_EXT`),
  arka plan (`lab-plate.jpg`, telefon `lab-portrait.jpg`, geniş ekran için 3×3 aynalı `lab-wide.jpg` = `#world::before`),
  çerçeve (`slot-frame.webp`, açıklık ızgaraya `build.py` ile oturtulur), tek parça logo (`logo/logo.webp`, `.logoArt`),
  Lab Notes panosu, Gizli Lab kapısı (kapalı/açık iki görsel, çapraz geçiş), ray gövdesi/gösterge/plaka, kazanç tabelası,
  efekt sprite'ları (`assets/fx/`: patlama sıçraması, halka, baloncuk, parıltı, ışınlar; `fxSprite()` renge boyar).
- Üretim: OpenRouter `openai/gpt-image-2.5-sunburst`; anahtar bobrek projesinin Unity editöründe saklı, çağrı
  `C:/Users/cifci/bobrek/tools/sef/mcp_unity.py` köprüsüyle `generate_image` aracından yapıldı (Unity açık olmalı,
  editör yeniden yüklenirse iş düşer, tekrar denenir). Boyut parametresi kabul edilmez; oran prompt'ta yazılır.
- Animasyon: kazanan sembolün arkasında dönen ışınlar (`.sym.win::before`), patlamada boyanmış sıçrama + şok halkası +
  baloncuklar (`popFx`, parçacık türü `spr`), arka planda yükselen baloncuklar, yumuşak sembol gölgesi.
- Eski dosyalar (sym/*.png, logo/fizz|lab.png, door-frame/leaf, lab-decor, lab-wall-tile, notes-*, slot-frame.png,
  rail-bar/gauge/cap.png, plank.png, rail-glass hariç) artık kullanılmıyor; silinmeleri kullanıcı onayı bekliyor.

- **Orb'lar seyrek ve büyük (10 Kasım 2026, kullanıcı: "x sayısı çok fazla, daha az ama daha büyük x"):** `orbBase .004→.002`,
  base ağırlıkları büyüklere kaydı, FS `orbFSReveal .003 / orbFSDrop .019` (eski .01/.09), FS değerleri
  `[[10,15,20,30],[15,20,30,50],[20,40,60,100],[50,100,150,200],[100,150,250,500,1000]]`, `orbW4 [55,30,12,2.5,.5]`,
  Hidden `.014` ve 10–30×, Orb Storm `.012`, orb'ları 6–25×, `stormHotB 3.0` (büyüyen orb'ları dengelemek için).
  Matematik yeniden derlendi: her mod %96,15; `verify`'daki tek FAIL eski "super çoğunlukla aşama atlıyor" tasarım kuralı.
  Oyundaki renk eşiği `tierOf`: <10 yeşil, ≤20 mavi, ≤50 mor, ≤150 kırmızı, üstü altın.
- **Kazanç/bonus ekranları:** boyanmış madalya çerçevesi (`medal-bezel.webp`, defne + taç), altın ışın (`fx/win-rays.webp`),
  madalyanın altında para yığını (`coin-pile.webp`), bonus girişinde boyanmış şişe (`flask-glass.webp`); ortaları delik,
  canlı sıvı ve sayı içinden görünür (`build.py screens`). 400×225 kompakt görünümde bu süsler gizli.
- **Sesler (10 Kasım 2026):** 28 ses yeni, sade prompt'larla yeniden üretildi; mastering'deki tanh sınırlayıcı kaldırıldı
  (yüksek tonları bozuyordu), artık yalnızca düz kazanç. 12 temel sesin iki yedek çekimi `qa/sfx-takes/b|c`, dinleme sayfası
  `qa/sfx-dinle.html`. ElevenLabs anahtarı `C:/Users/cifci/bobrek/tools/elevenlabs/.env.txt` içinden ortam değişkenine okunur.

- **Ses karışımı (10 Kasım 2026, kullanıcı: "müzik, bonus düşme ve heyecan sesi yok gibi, patlama kötü, kazançta para sayma sesi olsun"):**
  sesler çalıyordu ama müziğin altında kalıyordu. Müzik `MUSIC_LEVEL .42` ile kısıldı; `duck(sn, oran)` büyük anlarda
  (gerilim, bonus inişi, tetikleme, büyük kazanç, para sayımı) müziği kısar. Mastering hedefleri ~5 dB yükseldi, temiz
  ileri-bakışlı sınırlayıcı (en fazla 8 dB). Yeni sesler: `coins_count` (kazanç sayarken döngü, `sfx.countOn/countOff`),
  `payout_end` (sayım bitince kasa sesi); `burst`, `scatter`, `antic` yeniden üretildi; her patlayan sembol ses verir.
- **Çarpan animasyonu:** tek orb'da ortadaki ikinci "×N" damgası kaldırıldı (kullanıcı "iki kere giriyor" dedi); damga
  yalnızca birden çok orb ya da taşınan Lab çarpanı varken toplamı gösterir.
- **Fizz Rail (free spin görünümü):** her aşamanın sıvısı kendi renginde (yeşil/mavi/mor/kırmızı/altın, `.sg0..4`), boyanmış
  baloncuklar, büyük etiketler, +FS ödülleri pirinç lomboz; `index.html` stilinin sonundaki blok.

- **v0.8.0 (10 Kasım 2026, ikinci tur):**
  - **Bonuslarda büyük çarpanlar (kullanıcı: "kazanç büyük x'lerle gelsin, 1000× daha sık düşsün"):** FS orb değerleri
    `[[15,30,60,150],[20,50,100,200],[50,100,200,300],[100,200,300,500],[100,250,500,750,1000]]`, `orbW4 [40,30,18,8,4]`,
    Hidden 15–50×; dengelemek için `hotBFS 5.0→4.0` (sembol kazançları küçüldü). Super'de 1000× orb'un ödediği bonus oranı
    %0,19 → ~%0,85, 250×+ %5,5 → ~%13. Her mod %96,15, `verify` "All checks passed". Max win sıklığı arttı: Super 1/2.029,
    Mystery 1/3.209, Lab 1/25.061 (Studio pozlamayı düşürebilir). 5.000×+ payı: Mystery %3,04, Super %2,28.
    `math/dist.js` dağılım şeklini ölçer.
  - **Yalnızca kaybeden spinlerde sık 500×/1000× (yapay near-miss) üçüncü kez istendi, yine yapılmadı.** Orb'lar kazanan ve
    kaybeden spinlere aynı olasılıkla düşer. Kullanıcı isterse kurallarda yazan dürüst bir mekanik (ör. büyük orb'un
    çarpması için 2 tumble şartı) önerildi; karar kullanıcıda.
  - **SKIP:** alt barda hız düğmesinin yanında pembe düğme (`#skipBtn`, yalnızca bonusta). Tek basış, onay yok; `playBook`
    kalan olayları oynatmadan `fsEnd`/`stormEnd`'e atlar ve toplam ekranı açılır.
  - **Müzik:** ElevenLabs müzik API'siyle iki yeni parça (`tools/make-music.js`), `art/audio/loop_music.py` sonunu başına
    3 sn çapraz geçişle bağlar. `MUSIC_LEVEL .55`. Eski Suno parçaları git geçmişinde.
  - **AsteraWorks açılışı siyah-beyaz** (stil bloğunun sonunda). **Mağaza kapakları** yeni sanatla: `build.py store`.
  - `qa/browser-validation.json` yenilendi, `npm run release` → `release/v0.8.0/`.

- **Stake hakem kılavuzu (10 Kasım 2026'da okundu, `studio.engine.io/docs/approval-guidelines/*`; sayfalar JS ile çizilir,
  tarayıcıyla okunur; 51 maddelik asıl liste girişli Studio'da):** 3 hakem 0–3★ (üçte bir adımla), toplam ≥6/9 yayın,
  **yalnızca 3★ New Releases/Slots'a girer**. Düşük puan nedenleri: sığ oynanış, "jenerik AI varlıkları" (standart font,
  gradyan, emoji, kenarlık efekti), tutarsız görsel stil ve kötü animasyon, bonus eksikliği. 3★ ölçütleri: farklı
  cihazlarda düzgün, takılmayan/kaliteli ses, **küçük paket (uzun yükleme kötü)**, temiz ve tutarlı sanat/animasyon.
  Hakemler geri bildirim vermez; ret sonrası konu 3 gün kilitli. Kutucuk kuralları: parlak arka plan, ön plan öznesi
  büyük, **görselde ek yazı/çarpan yok** (başlığı editör ekler). Matematik sayfası: özet istatistikler "yanıltıcı olmamalı".
  - Buna göre yapılanlar: kontrol barı, spin, küçük düğmeler ve Buy Feature rozeti boyandı (`build.py controls`);
    kullanılmayan 38 eski görsel `git rm` ile çıkarıldı, kalan PNG'ler webp, geniş arka plan küçültüldü, müzik 112 kbps,
    telefon arka planı `loading="lazy"`: oyun klasörü 18 MB → 8,4 MB, ilk oturum yükü 7,1 MB → 5,6 MB.
    Kutucuk ön planı yazısız (bilim insanı + semboller). Risk sınırları yerelde hesaplandı, hepsi içinde
    (P≥5.000× en çok %3,04 / sınır %5; P≥10.000× %0,68 / %1; CVaR/bahis en çok 634 / 700; ETL>40× en çok 0,76 / 0,9).

### ★★ 18 Ekim 2026: görsel ve ses yenilemesi (bu bölüm aşağıdakilerden de günceldir)

Stake değerlendirmesi **3,7/9** ile reddetti: "düşük kaliteli varlıklar ×3, kötü animasyonlar ×2". Hakemin notu:
semboller, arka plan, sağdaki ve üstteki parçalar "gerçek sanat" olmalı, sonra SFX. UI ve feature outro'yu beğendi.
- **Semboller:** Blender'da koddan modellenmiş 3D (`art/blender/render_symbols.py` + `fizzkit.py`) →
  `game/assets/sym/*.png`. Eski SVG sembol kodu silindi; `IMG`/`ORB` artık dosya yolu. M·A·X harfleri ayrı görseller.
- **Arka plan:** `art/blender/render_bg.py` → `game/assets/bg/`: `lab-plate.jpg` (yatay; tuğla + ahşap lambri + vana +
  manometre), `lab-portrait.jpg` (telefon, `#bgP`), `lab-wall-tile.jpg` (geniş ekran kenarları, `#world::before`,
  384 px'te tuğla fazıyla tekrar eder), `lab-decor.png` (kitap+mum, FS'de gizlenir), `door-frame/leaf.png` (Gizli Lab
  kapısı; lambalar ve tabela yazısı canlı SVG). Koordinat: 1 Blender birimi = 100 sahne px.
- **Logo** FIZZ/LAB: `render_logo.py` → `assets/logo/`. **Lab Notes panosu** ve **Fizz Rail** (pirinç gövde, lomboz
  gösterge, cam, plaka): `render_ui.py` → `assets/ui/`; yazılar canlı HTML (çeviri çalışır), kenarlıklar şeffaf.
- **Bilim insanı:** kullanıcının verdiği görsel `assets/char/scientist.webp`, yatayda solda (`#doc`), büyük kazanç ve
  bonus tetiklemede zıplar; telefonda gizli. Kaynağı bilinmiyor: ticari kullanım hakkı kullanıcıda olmalı.
- **Animasyonlar:** iniş jöle ezilmesi (`squash`), patlama `popFx` (renkli flaş + mürekkep konturlu "pow" yıldızı +
  şeker damlaları + sembol parçaları), çarpan `collectOrbs`/`flyArc` (orb hücreden kalkar, izli yayla rozete uçar,
  ortada büyük ×TOPLAM damgası). Üst üste binen bulanık glow'lar kaldırıldı; karartma .58.
- **SFX (güncel, 18 Ekim 2026):** kullanıcı ElevenLabs'in ücretli planını aldı. 28 ses `tools/make-sfx.js`
  (`--force --out <ham klasör>`, prompt'lar `tools/sfx-prompts.json`) ile üretilir, sonra `art/audio/master_sfx.py`
  (başı/sonu kırpar, role göre ses seviyesi, en fazla ~4 dB sınırlama, tepe -2 dBFS) ile `game/assets/sfx`'e yazılır.
  API anahtarı dosyaya yazılmaz (ortam değişkeni `ELEVENLABS_API_KEY`). Koddan sentez seti `art/audio/make_sfx.py` yedek.
  Yeni sesler: `orb_absorb` (orb kadrana düşer), `mult_stamp` (ortadaki ×TOPLAM damgası). Kullanıcı Suno'nun da
  ücretli planını aldı; abonelikten önce üretilen müzikler kapsanmayabilir, gerekirse yeniden üretilmeli.
- **Render:** Blender 5.2, `blender --background --factory-startup --python <script> -- <çıktı klasörü> [parçalar]`.
  RTX 5060, GIGABYTE Control Center'da açık olmalı (kapalıyken Windows onu "phantom" görür, Radeon 780M'e düşer).
- **Eksik:** `qa/browser-validation.json` hash'leri eski; release paketinden önce tarayıcı kontrolleri yeniden yapılmalı.

- **Modlar** (`engine.js` MODES): base 1× · catalyst 3× (aç/kapa ante) · storm 150× "Orb Storm" (aç/kapa) ·
  lab 250× "Lab Bonus" · super 500× "Super Lab Bonus" · mystery 750× "Mystery Bonus" (ilk alım onaylı, sonra
  kapatılana kadar seçili kalır). Mystery sonuçları %10 boş / %20 Lab / %35 Super / %35 Hidden.
- **Bonuslar:** Lab 10 FS stage 0 · Super 7 FS stage 1 · Hidden 8 FS stage 1 + **kalıcı Lab çarpanı**
  (kazancı çarpan her orb çarpana eklenir, bonus boyunca kalır; `orbs` event'inde `carry` alanı).
  Hidden satın alınamaz. Düz "×2" gibi çarpan hilesi YOK; kullanıcı bunu "saçma" buldu.
- **Stage'ler:** `stageGoal [50,60,70,80]` (kümülatif 50/110/180/260), ödül `stageSpins [0,2,3,3,4]`.
  FS orb'ları `ORBS [[2,3,5,10],[5,10,15,20],[10,20,30,50],[25,50,75,100],[50,100,250,500,1000]]`.
  Kullanıcı isteği: stage'ler **çoğunlukla geçilmesin**, geçilince ödül büyük olsun. Şu an satın alınan
  Lab'lerin %61'i stage geçmeden bitiyor.
- **Fizz Rail:** üstte yatay, 4 bölme. Her bölmenin sonunda pirinç **"+N FS" madalyonu** var (kazanılınca
  yeşil, sıradaki altın). Hidden'da sağ kapak "LAB MULT ×N" gösterir. Codex'in düz `railHUD` kutusu
  kaldırıldı; tahtayı ve orb toplamını örtüyordu, geri getirme.
- **Orb'lar (17 Ekim 2026, kullanıcı kararı):** fitil YOK; kazanan spinde ekrandaki her orb çarpar. Base büyük orb
  ağırlıkları `[2, 0.6, 0.2, 0.07]` (100/250/500/1000): 1000× ~6.800 spinde bir görünür. Kullanıcı "büyük x ve MAX sık
  gelsin ama yalnızca kaybeden spinlerde" istedi; bu yapay near-miss olduğu için yapılmadı ve kullanıcıya söylendi.
  Görünme sıklıkları doğal. Tekrar isterse aynı gerekçeyle açıkla.
- **(Çözüldü, 17 Ekim 2026: matematik yeniden derlendi; güncel fiyat ve oranlar `engine.js` ve `report.json`'da:
  Mystery 500× ve %40/20/32/8, RTP her modda %96,15.)** Eski not: kullanıcı "matematiği en son yapalım" dedi. Motor değişti ama
  `publish/` yeniden derlenmedi; `verify.js` şu an motorla uyuşmaz, release paketi yeniden üretilmemeli.
  Bekleyenler: (1) Mystery oranları **%40 boş / %20 Lab / %30 Super / %10 Hidden** (kullanıcı kararı; önceki
  10/20/35/35'i ben sormadan koymuştum, kullanıcı itiraz etti). Bu oranlarla Mystery ortalaması ~340× olur,
  750× fiyatla RTP tutmaz: fiyat ya da Hidden büyüklüğü KULLANICIYA SORULMALI. (2) Küçük orb'lar yarıya indi
  (`orbBase 0.004`, küçük ağırlıklar yarım, `orbFS 0.07`); kullanıcı açığın "daha fazla tumble kazancı" ile
  kapanmasını istiyor (ödeme tablosu / hot / tumble ayarı). Sonra `npm run math`, `verify`, `replays`, tarayıcı
  kaydı ve `release`.
- **Kazanç sayacı** yalnızca ≥25× bahis (bigWin); küçük kazançta banner yok. **Slam stop:** spin sırasında oyuna
  dokunmak/Space o spini süper turbo hızında bitirir (`state.slam`, her `reveal`'da sıfırlanır; `disabledSlamstop`
  gelirse kapalı). **SKIP:** bonuslarda sağda düğme → onay (`#skipAsk`) → `state.skip` ile bonus sessizce ~0,02 hızda
  oynar, toplam ekranından önce `endSkip()`. Orb Storm giriş ekranı/yazısı yok.
- **Müzik (17 Ekim 2026):** kullanıcının Suno parçaları `game/assets/audio/music_base.mp3` (175 sn) ve
  `music_bonus.mp3` (179 sn), ~4 MB'lık 2 dosya. `musicSync()` modda (base/fs+storm) parçayı seçer; http'de
  decode edilip kesintisiz döngüde musicGain'den çalar, file:// (play.bat) için Audio öğesine düşer.
- **Ses efektleri (17 Ekim 2026):** 20 efekt ElevenLabs sound-generation API ile üretildi →
  `game/assets/sfx/*.mp3` (~480 KB). Promptlar `tools/sfx-prompts.json`, üretici `tools/make-sfx.js`
  (`ELEVENLABS_API_KEY=... node tools/make-sfx.js [--force] [isim]`; anahtar dosyaya yazılmaz). Oyunda
  Dosyalar sayfa açılınca indirilir; örnek hazır değilse SESSİZ kalır (eski seslerle karışmasın), eski kod sesleri
  (`SYN`) yalnızca örnek yüklenemezse çalar. Stüdyo jingle'ı da örnek (studio_sting). **18 Ekim 2026 düzeltmesi:** eskiden
  file:// (play.bat) açılışında örnekler hiç yüklenmiyor, TÜM efektler kod sesine düşüyordu (kullanıcı "sesler ElevenLabs
  değil gibi" dedi). Artık `play.bat` önce `node tools/pack-sfx.js` ile mp3'leri base64 olarak `FizzLab/play-cache/sfx-disk.js`'e
  yazar (gitignore'da, game/ dışında, yüklemeye girmez); file:// açılışında oyun bu dosyayı `<script>` ile yükleyip aynı
  örnekleri decode eder. Sesler değişince play.bat bunu kendisi yeniler; index.html'i elle açarsan önce pack-sfx.js çalıştır. **18 Ekim 2026: bu ücretsiz
  plan dosyalarının yerine ücretli planla yeniden üretilmiş ve mastering'den geçmiş set geldi (yukarıya bak).**
- **Stage hissi:** stage atlamada riser sesi, rail titremesi, beyaz flaş, aşama renginde çerçeve parıltısı
  (1 yeşil, 2 mavi, 3 mor, 4 altın) ve çerçevede "STAGE N" rozeti (`setStageLook`).
- **Tempo:** normal hızda kazanan küme ~1 sn parlayıp patlar, düşüşler ağır, orb'lar önce birlikte şarj olur
  (0,7 sn) sonra 0,34 sn arayla uçar. Turbo modlar `speed()` ile hızlı kalır.
- **MAX = M·A·X harfleri (17 Ekim 2026, kullanıcı fikri):** M, A, X ayrı altın harf sembolleri (`'M'/'A'/'X'`
  token); patlamaz, ödemez, tumble boyunca kalır; aynı spinde üçü tahtadaysa max win (`goldIgnite`, `pos` 3 hücre).
  Çerçevede M-A-X göstergesi (`#maxHud`), 2 harfte gerilim, spin 2 harfle biterse "SO CLOSE! MAX". Oranlar
  (`goldBase .0005`, `goldFS .001`, `goldHidden .003` = üç harfin toplamı) matematik turunda ayarlanacak. Base ölçüm:
  tek harf ~1/64 spin, iki harf ~1/15.000. Kullanıcı ayrıca "MAX/x sık gelsin ama patlamasın" diye yine ısrar etti;
  gerekçesiyle yapılmadı (yalnızca dürüst, doğal sıklık). Para gösterimi: 1 sentten büyük tutarlar para biriminin
  normal ondalığında (244,875 → $244.87), yalnızca 1 sent altı tam gösterilir (#273).
- **Hidden Lab:** 6 FS stage 1, ray ×2,2 hızlı (`hiddenMeter`), orb oranı 0,03 ve değerleri 2–10×. Orb'lar `labStore`
  ile birikir, 4. aşamada çarpan açılır (`orbs` event'inde `carry`). Hidden'ların ~%66'sı son aşamaya ulaşıyor,
  ortalaması ~1.459×.
- **Orb Storm:** 1 başlangıç orb'u, `stormHotB 3.6`, Final Surge: son spinden önce 3 büyük orb (25–250×), `stormSurge` event.
- **Heyecan katmanı (yalnız sunum):** zincir yazısı ve çerçeve ısınması, çarpacak orb'ların parlaması,
  paralel orb uçuşu, sayan/parlayan kazanç tahtası, "+N SPINS" sayaca uçar, "ALMOST! +N FS",
  gerçek yakın kaçışlar ("1 BONUS AWAY!", "N BURSTS SHORT", "SO CLOSE! 500×"). Tetiklemede scatter'lar
  `trig` sınıfıyla parlar (eski `win` zamanlayıcısı 5. scatter'ı söndürüyordu).
- **Ses:** iki kanal: Müzik (`mvol`, 'fizzlab.music') ve Oyun sesleri (`vol`); Sessiz ikisini kapatır
  ('fizzlab.mute'). Müzik dosyası henüz yok; kullanıcı Suno ile üretip gönderecek (liste konuşmada verildi).
- **Bakiye:** preview artık sessizce para doldurmaz (kullanıcı bunu bug olarak gördü). `canAfford(cost())`
  Spin, Space, autoplay ve alımda play'i önceden engeller (Engine #222).
- **Kazanç ekranları:** sayfanın her yerine dokunmak ya da Space/Enter ile geçilir (`onAnyTap`/`waitTap`).
- **Matematik:** 6 modun hepsi %96,50. Doğal RTP %90–113, eğme |λ| ≤ 0,19. Mystery max win 1/879
  (Hidden üst uç ağır). `run.js` stage oranlarını ZORLAMAZ; yalnızca Mystery grup paylarını sabitler.
- **Codex notu:** Kullanıcı bir ara Codex kullandı. Codex FS orb'larını ×10 yapmış, Hidden'a ×2 eklemiş,
  stage oranlarını ağırlıkla zorlamış ve **mağaza kapaklarını AI görseliyle değiştirmişti**. Hepsi geri
  alındı. AI kapaklar `%LOCALAPPDATA%\Temp\fizzlab-art-codex-ai-20261016` klasöründe. Başka bir araç
  dokunduktan sonra AI görseli ve matematik hilesi var mı diye kontrol et.
- **Test:** headless Edge CDP sürücüsüyle (`scratchpad/cdp.js`) ve `tools/mock-rgs.js` ile.
  Masaüstü uygulamasının tarayıcı paneli gizliyken zamanlayıcılar kısıldığı için güvenilir değil.
- **Paket:** `npm run release` → `release/v0.7.0/`. Bu paket `qa/browser-validation.json` hash'lerini
  ister, yani önyüz değişirse tarayıcı kontrolleri yeniden yapılmalı. `release/v0.6.0` (eski Codex
  paketi) 16 Ekim 2026'da Geri Dönüşüm Kutusu'na gönderildi.

---

## 0. Kullanıcı ve çalışma şekli

- Kullanıcı **AsteraWorks** adlı oyun stüdyosunun sahibi. **Stake Engine** üzerinde yayınlamak için slot oyunları tasarlıyor.
- Kullanıcıyla **Türkçe** konuş. Kod, değişken adları ve kod yorumları İngilizce kalabilir (mevcut kod da öyle).
- Stüdyonun bütün oyunlarında ortak, tanınır bir **AsteraWorks imza stili** olsun istiyor: oyuncu oyunu görünce "bu bir AsteraWorks oyunu" desin. Ayrıntılar Bölüm 6.4'te.
- İşletim sistemi **Windows**. Proje yolu: `C:\Users\cifci\Desktop\asteraworks`
- Silme gibi geri alınamayan işlemlerden önce kullanıcıya listeyi göster ve onay al.
- Klasör artık bir git deposu (17 Ekim 2026): `main` → private `https://github.com/croton438/nnzz.git`.
  `.gitignore` book'ları (`publish/*.jsonl.zst`) ve `release/`'i dışarıda tutar; `.gitattributes` satır sonlarını
  LF'de sabitler (paket kontrolleri dosya hash'lerine bakıyor). Commit/push yalnızca kullanıcı isteyince.

---

## 1. İLK GÖREV: Klasörü yalnızca FizzLab için temizle

> ✅ **TAMAMLANDI (16 Ekim 2026).** Eski proje dosyaları ve `.tools` Geri Dönüşüm Kutusu'na
> gönderildi; kökte yalnızca `FizzLab\` ve `CLAUDE.md` var. Node **v24.19.0 PATH'te kurulu**
> (taşınabilir Node'a gerek yok). `node math\verify.js` → `All checks passed.`; oyun
> tarayıcıda hatasız açılıyor. Aşağısı kayıt için duruyor.

Kullanıcının isteği: **"Bu asteraworks klasörü sadece FizzLab için olacak, onun dışındaki şeyleri sil."**

### 1.1 Klasörün şu anki durumu

```
asteraworks\
├── CLAUDE.md            ← bu dosya — KALACAK
├── FizzLab\             ← asıl oyun — KALACAK (≈168 MB, kendi içinde eksiksiz)
│
│   ── aşağıdakilerin hepsi SİLİNECEK ──
├── .tools\              ← taşınabilir Node 22.23.2 + node.zip (≈123 MB)  ⚠ önce Bölüm 1.2'yi oku
├── node_modules\        ← eski projenin npm paketleri (≈70 MB)
├── dist\                ← eski projenin derlenmiş çıktısı
├── docs\                ← eski projenin dokümanları + ekran görüntüleri
├── frontend\            ← eski React/TS arayüz (RGS kodu Ek A'ya kopyalandı)
├── shared\  game-math\  scripts\  tests\  test-results\
├── .gitignore  index.html  package.json  package-lock.json
└── README.md  tsconfig.json  vite.config.ts  playwright.config.ts
```

FizzLab dışındaki her şey **ayrı ve eski bir proje**: `astera-works-engine-shell` v0.1.0. Bu proje "FORGE OF ASTRA / Dark Celestial Forge" adlı bir React 19 + Vite + TypeScript + Zod iskeletiydi. Matematiği yoktu, oynanamıyordu ve 5×3 geçici bir tahta kullanıyordu. FizzLab bu dosyaların hiçbirini kullanmıyor: `require` ya da `<script src>` ile dışarıya referans yok, `.bat` dosyaları yalnızca `%~dp0` (kendi klasörü) içinde çalışıyor.

Eski projede değerli olan tek şey **gerçek Stake RGS istemci kodu** ve onay gereksinimleri listesiydi. İkisi de bu dosyaya alındı (Bölüm 7 ve Ek A). Silmek güvenli.

### 1.2 ⚠ `.tools` hakkında kullanıcıya sor

- `.tools\node-v22.23.2-win-x64\node.exe` taşınabilir bir Node. Eski README'ye göre bu bilgisayarda **Node PATH'te kurulu değil**.
- `FizzLab\build-math.bat` düz `node` komutunu çağırıyor ve **Node ≥ 22.15** istiyor (zstd için yerleşik `zlib.createZstdCompress` gerekiyor).
- Yani `.tools` silinirse matematik yeniden üretilemez. Oyunu oynamak (`play.bat`) Node olmadan da açılır, ama ses kopyasını (`tools/pack-sfx.js`) yenilemek için Node ister.
- Önce `node -v` ile PATH'te Node olup olmadığını kontrol et. Sonra kullanıcıya şu seçenekleri sun:
  1. **(Önerilen)** Node LTS'i (≥ 22.15) normal şekilde kurmak, ardından `.tools`'u silmek.
  2. Taşınabilir Node'u `FizzLab\.tools\` altına taşımak ve `build-math.bat`'ı onu kullanacak şekilde güncellemek. `node.zip` ve `SHASUMS256.txt` gereksiz, onlar silinebilir.
  3. `.tools`'u olduğu gibi kökte bırakmak.

### 1.3 Silme yöntemi

Tercihen **Geri Dönüşüm Kutusu'na** gönder ki geri alınabilsin. PowerShell örneği:

```powershell
Set-Location "$env:USERPROFILE\Desktop\asteraworks"
Add-Type -AssemblyName Microsoft.VisualBasic
$keep = @('FizzLab', 'CLAUDE.md')          # .tools tutulacaksa buraya ekle
Get-ChildItem -Force | Where-Object { $keep -notcontains $_.Name } | ForEach-Object {
  if ($_.PSIsContainer) {
    [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteDirectory($_.FullName, 'OnlyErrorDialogs', 'SendToRecycleBin')
  } else {
    [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile($_.FullName, 'OnlyErrorDialogs', 'SendToRecycleBin')
  }
}
Get-ChildItem -Force   # kontrol: yalnızca FizzLab ve CLAUDE.md kalmalı
```

`node_modules` binlerce küçük dosyadan oluşuyor. Geri Dönüşüm Kutusu yavaş kalırsa ya da sığmazsa yalnızca o klasör için kullanıcıdan onay alıp kalıcı sil: `Remove-Item -Recurse -Force node_modules`.

### 1.4 Temizlikten sonra kontrol et

- `FizzLab\play.bat`: oyun tarayıcıda açılmalı.
- Node varsa `cd FizzLab` ve ardından `node math\verify.js` çalıştır. Çıktı `All checks passed.` olmalı. Bu komut yalnızca okuma yapar, yaklaşık bir dakika sürer.
- İstersen sonrasında yapılabilecekler (kullanıcıya öner, kendiliğinden yapma):
  - `git init` ile bir depo başlatmak. `publish\*.jsonl.zst` dosyaları büyük (lab ≈ 56 MB, super ≈ 60 MB). Ya `.gitignore`'a eklenmeli ya da Git LFS kullanılmalı.
  - FizzLab içeriğini köke taşıyıp tek seviye yapmak.

---

## 2. Fizz Lab — oyunun özeti

**Fizz Lab by AsteraWorks**: 6 sütun × 5 satır **cluster pays** slotu. `package.json` sürümü 0.5.0. Tema: laboratuvar, gazoz/köpük, jelibon (gummy) semboller.

- Tahtanın herhangi bir yerinde **8 veya daha fazla** aynı sembol varsa kazanç olur. Bitişiklik gerekmez, yani "scatter-pays" tarzı: sembol sayısı ≥ 8 yeterli.
- Kazanan semboller patlar, üstten yenileri düşer (**tumble**). Tur başına en fazla 14 tumble olur.
- **Fizz Orb** (`B<değer>`): spin kazandıysa tumble'lar bittikten sonra tahtadaki bütün orb değerleri **toplanır** ve toplam spin kazancıyla **çarpılır**. Kazanç yoksa orb'lar bir şey ödemez.
- **Bonus** sembolü (`S`, scatter): 3 tane gelirse Lab Bonus, 4 tane Super Lab, 5 veya daha fazlası Hidden Lab free spins başlatır.
- **Fizz Rail / Fizz Meter**: free spins sırasında patlayan her sembol metreyi doldurur. Her 30 sembolde bir **stage** atlanır. Her stage en düşük sembolü havuzdan çıkarır (stage 1–3), orb seviyesini yükseltir ve **+2 spin** ekler. En yüksek stage 4'tür.
- **Retrigger**: free spins sırasında 3 veya daha fazla Bonus gelirse +3 spin.
- **Max win**: bahsin 25.000 katı (`WINCAP = 2500000`, 1/100 birim). Bu sınıra ulaşılınca tur kesilir.
- **Hot symbol**: base'de her spinde %25 ihtimalle bir sembol "sıcak" olur (ağırlık ×2,2); free spins'te %50 (×3,0); Orb Storm'da her zaman (×4,2).
- **Base orb'ları** 2× ile 1000× arası. **100× ve üstü orb'lar "şarjlı"**: 2 ışıklı fitilleri var, aynı spinde 2 tumble olmadan çarpmazlar, olmazsa söner ("SO CLOSE!"). Böylece sık görünüp nadiren patlarlar: 1000× ~1/1.300 spinde görünür, ~1/20.000 spinde öder. Kural ekranda yazılı (dürüst mekanik, yapay near-miss değil).
- **Altın Orb (`G`, MAX yazılı)**: 5 ışıklı fitili var; aynı spindeki her tumble bir ışık yakar. Spin 5 tumble'a ulaştığında tahtada Altın Orb varsa ateşlenir → **max win (25.000×)**. Ulaşmazsa söner (3–4/5'te "SO CLOSE!"). Görünme sıklığı doğal (yapay near-miss YOK): base ~1/1.640 spin, Lab ~1/278 alım, Super ~1/308 alım.

### 2.1 Bahis modları (`engine.js` → `MODES`)

> 16 Ekim 2026'da yeniden tasarlandı (kullanıcı onayıyla). Eski hunt/surge/crit modları ve sonra Golden Hour kaldırıldı.

| Mod (Stake mod adı) | Maliyet | Etiket | Ne yapar |
|---|---|---|---|
| `base` | 1× | Base game | Normal spin |
| `catalyst` | 3× | Catalyst | Ante (aç/kapa). Bonus oranı %0,78→%1,22; free spins ~4 kat sık |
| `mystery` | 750× | Mystery Bonus | Satın alma (en sağda). 2 Bonus garanti; sonuç **tam olarak** %10 boş / %20 Lab / %35 Super / %35 Hidden (750× değerine ulaşmak için kullanıcının 40/20/33/7 oranından değiştirildi) |
| `storm` | 150× | Orb Storm | **Aç/kapa**: açıkken her spin bir storm turu (5 spin, 3 orb ile başlar; düşen her orb yapışır ve her kazancı çarpar) |
| `lab` | 250× | Lab Bonus | Satın alma: 11 spin, stage 0'dan |
| `super` | 500× | Super Lab Bonus | Satın alma: 8 spin, stage 1'den |

Catalyst (3×) ve Orb Storm (150×) açılırken maliyet gösteren onay penceresi çıkar (Stake kuralı [31]); satın almalar da onaylıdır. Hidden Lab (5 Bonus): 9 spin, stage 2'den.

**Hidden Lab satın alınamaz.** Yalnızca 5+ Bonus ile ya da Mystery Spin'den gelir: 8 spin, stage 2'den başlar.

Arayüzde yalnızca `catalyst` aç/kapa (toggle); `storm`, `lab`, `super`, `mystery` onaylı satın alma.

### 2.2 Semboller

| Kod | Tür | Ödeme (bahsin katı) — 8–9 / 10–11 / 12+ | Ağırlık |
|---|---|---|---|
| L1 | düşük (sarı şimşek) | 0,25 / 0,60 / 1,50 | 12 |
| L2 | düşük (mavi damla) | 0,30 / 0,75 / 1,80 | 12 |
| L3 | düşük (yeşil altıgen) | 0,40 / 1,00 / 2,40 | 11 |
| L4 | düşük (pembe kalp) | 0,50 / 1,25 / 3,00 | 11 |
| L5 | düşük (turuncu yıldız) | 0,60 / 1,50 / 3,60 | 10 |
| L6 | düşük (turkuaz hilal) | 0,75 / 1,90 / 4,50 | 10 |
| H1 | yüksek | 1,00 / 2,50 / 6,00 | 7 |
| H2 | yüksek | 1,50 / 3,75 / 9,00 | 6 |
| H3 | yüksek | 2,50 / 6,25 / 15,00 | 5 |
| H4 | yüksek (en değerli) | 5,00 / 12,50 / 30,00 | 4 |
| S | Bonus / scatter | — | oranla (aşağıda) |
| B*n* | Fizz Orb, değeri *n*× | — | oranla |

Sembol görselleri `game/index.html` içinde **kodla üretilmiş inline SVG** (`IMG.L1` … `IMG.H4`, `gummy()` yardımcı fonksiyonu, ~1139–1190. satırlar). Harici resim dosyası yok.

**Orb seviyeleri** (`ORBS`):

| Seviye | Değerler |
|---|---|
| 0 | 2, 3, 4, 5 |
| 1 | 3, 5, 6, 8 |
| 2 | 5, 8, 10, 15 |
| 3 | 10, 15, 20, 25 |
| 4 | 25, 50, 75, 100, 250, 500. Ağırlıklar `ORB_W4 = [40, 30, 18, 10, 1.6, 0.4]`, böylece 250× ve 500× nadir kalır |

Seviye 0–3'te seçim `rng()^1.7` ile küçük değerlere eğilimli yapılır.

**Oranlar** (`RATE`): `scBase` 0,0105 · `scHunt` 0,0155 · `scFS` 0,008 · `orbBase` 0,006 · `orbFS` 0,02 · `hotP` 0,5 · `hotB` 2,6

---

## 3. FizzLab klasör yapısı

```
FizzLab\
├── engine.js            Oyunun TEK kural kaynağı (Node + tarayıcı, UMD). Matematik bunu kullanır.
├── package.json         "fizz-lab" 0.5.0, engines node>=22.15, script'ler: math / verify / scan / test
├── RGS-PLAN.md          Stake RGS entegrasyon planı (resmi dokümandan; fazlar ve durumları)
├── tests\rgs.test.js    game\rgs\*.js testleri (`npm test`)
├── README.md            Türkçe kısa doküman (bir kısmı eski, Bölüm 8'e bak)
├── play.bat             sesleri play-cache\sfx-disk.js'e paketler, game\index.html'i varsayılan tarayıcıda açar
├── build-math.bat       node math\run.js --sims 100000  →  node math\verify.js
├── game\
│   ├── index.html       Bütün arayüz tek dosyada (~139 KB, 1705 satır: CSS + HTML + JS)
│   ├── engine.js        engine.js'in KOPYASI — tarayıcı bunu yükler (şu an byte byte aynı)
│   ├── assets\fonts\    Yerel fontlar: fonts.css + 15 woff2 + OFL lisansları (Google Fonts'tan, CDN yok)
│   ├── rgs\             RGS katmanı (klasik script, window.AW.*): launch, money, strings, client
│   └── demo-pack.js     run.js'in ÜRETTİĞİ dosya: window.FIZZ_PACK (mod başına örnek tur id'leri + rapor)
├── math\
│   ├── run.js           Simülasyon + RTP ayarı + publish dosyalarını yazar
│   ├── verify.js        Stake yükleme kontrollerinin yerel taklidi
│   ├── scan.js          Hızlı ham istatistik: node math\scan.js [modlar] [N]
│   └── report.json      Son derlemenin istatistikleri (run.js üretir)
└── publish\             ← STAKE ENGINE'E YÜKLENECEK MATEMATİK
    ├── index.json
    ├── lookUpTable_<mod>_0.csv     (7 dosya, her biri ~1,6–1,9 MB)
    └── books_<mod>.jsonl.zst       (7 dosya; base/crit/hunt/surge ~4 MB, mystery 23 MB, lab 56 MB, super 60 MB)
```

---

## 4. Motor (`engine.js`) teknik ayrıntıları

### 4.1 Determinizm

- RNG: `mulberry32`. Seed `seedFor(mode, id)` ile hesaplanır: tur id'si ve `MODE_SALT[mode]` hash'lenir.
- **Aynı (mod, id) her zaman aynı book'u üretir.** Bütün sistem bunun üzerine kurulu:
  - Matematik, id = 1…100000 arası her turu simüle eder ve book'ları yazar.
  - Tarayıcı (sahte RGS) lookup tablosundan bir id seçer ve `E.playRound(mode, id)` ile aynı book'u yeniden üretip oynatır.
- **Motorda herhangi bir değişiklik bütün book'ları değiştirir.** Buna `rng()` çağrı sırası, bir sabit ya da bir koşul dahil. Kural değişikliğinden sonra mutlaka `build-math.bat` yeniden çalıştırılmalı. Bu adım `publish\`, `report.json` ve `demo-pack.js` dosyalarını günceller.
- `FORCED_ID = 10000000`: bu değerden büyük ya da eşit id'ler **max-win turlarıdır**. `boost = true` ile oynanırlar: zengin orb oranı, hot symbol ×7, scatter'lar yerleştirilmiş temiz bir tahta. run.js her mod için cap'e ulaşan ilk 6 turu (`CAP_ROUNDS`) bulur ve tabloya ekler.

### 4.2 API

```js
const E = require('./engine.js');   // tarayıcıda: window.FizzEngine
E.playRound(mode, id) → { id, payoutMultiplier, events }
// ayrıca dışa açılanlar: MODES, FS, REG, PAYTABLE, ORBS, STAGE_SIZE, WINCAP, COLS, ROWS, FORCED_ID, RATE
```

**`payoutMultiplier` bahsin 1/100'ü cinsinden tam sayı**: 1150 = 11,5×, 2500000 = 25.000×. Bu değer base bet'e göredir, mod maliyetine göre değil.

### 4.3 Tahta formatı

`board[sütun][satır]`: 6 sütun × 5 satır, `satır 0 = en üst`. Tumble'da yeni semboller sütunun başına eklenir (`fresh.concat(keep)`).
Token'lar: `'L1'…'L6'`, `'H1'…'H4'`, `'S'` (Bonus), `'B<n>'` (orb, örn. `'B25'`).

### 4.4 Event tipleri (book içindeki `events` dizisi, sırayla)

| type | Alanlar | Ne zaman |
|---|---|---|
| `reveal` | `gameType` (`basegame`/`freegame`), `board`, `anticipation[6]` (0/1: önceki sütunlarda 2–4 Bonus varsa 1) | Her spinin başında |
| `clusterWin` | `wins: [{sym, n, win}]`, `spinWin` (spin içinde birikmiş kazanç) | Her kazançlı tumble adımında |
| `meter` | `value`, `added` | Yalnızca free spins'te, patlamalardan sonra |
| `stageUp` | `stage`, `removed` (çıkarılan sembol ya da null), `addSpins: 2`, `orbs` (yeni seviye değerleri) | Metre 30 × (seviye+1) değerini geçtiğinde |
| `tumble` | `drop[sütun] = [yeni semboller]` | Her patlamadan sonra |
| `orbs` | `orbs: [[c, r, değer]]`, `sum`, `spinWin` (çarpılmış hali) | Spin kazandıysa ve tahtada orb varsa |
| `fsTrigger` | `kind` (`lab`/`super`/`hidden`), `spins`, `stage`, `pos` | Free spins başlarken |
| `fsSpin` | `left` | Her free spin başında |
| `retrigger` | `add: 3`, `pos` | Free spin'de 3+ Bonus geldiğinde |
| `wincap` | `win: 2500000` | Max win'e ulaşıldığında (tur burada kesilir) |
| `fsEnd` | `win`, `stage` | Free spins bitince |
| `goldIgnite` | `pos`, `fuse` | Altın Orb ateşlendi (ardından `wincap`) |
| `goldFizzle` | `pos` (liste), `fuse` | Spin bitti, Altın Orb sönüyor |
| `stormStart` / `stormSpin` / `stormEnd` | `spins`,`orbs` / `left` / `win` | Orb Storm; storm'daki `reveal` olayında `sticky: [[c,r]]` yapışan orb hücreleri |
| `finalWin` | `win` | **Her book'un son event'i** |

### 4.5 Ayarlanabilir değerler

- Matematiği şekillendiren bütün sayılar `engine.js` başındaki **`T` (tuning) nesnesinde**: sembol ağırlıkları, ödeme tablosu, hot oranları, Bonus/orb/Altın Orb oranları, `ignite` (5), Orb Storm ve Golden Hour ayarları, Mystery oranları.

- RTP hedefi: `math/run.js` → `TARGET_RTP = 0.965` (Stake critical test: %96,0–96,7)
- Max win: `engine.js` → `WINCAP` (1/100 birim)
- Mod başına max-win olasılığı: `run.js` → `CAP_ODDS`. Değerler: base 1/8M, hunt 1/5M, surge 1/4M, crit 1/1M, mystery 1/400k, lab 1/300k, super 1/150k
- Tarayıcı paketi büyüklüğü: `run.js` → `PACK_SIZE` (mod başına 2500–6000 örnek id)

---

## 5. Matematik hattı

### 5.1 Komutlar (`FizzLab\` içinden)

```bat
build-math.bat                                rem tam derleme + doğrulama (~3,5 dk: lab ~70 sn, super ~86 sn, mystery ~30 sn)
node math\run.js --sims 100000                rem tüm modlar
node math\run.js --modes base,lab --no-books  rem hızlı deneme: book yazmaz (index.json da yazılmaz)
node math\verify.js [--modes base]            rem publish\ doğrulaması
node math\scan.js base,crit 20000             rem ham (ağırlıksız) RTP / isabet / free spin sıklığı
```

> ⚠ `--modes` ile kısmi derleme `index.json` dosyasını **yazmaz**, ama `report.json` ve `demo-pack.js` dosyalarının **üzerine yalnızca o modlarla yazar**. Kısmi denemeden sonra yayına hazırlamadan önce tam derleme yap.

### 5.2 RTP nasıl tutturuluyor

1. Her mod için 100.000 tur doğal olarak simüle edilir (`naturalRtp`, örneğin base %95,45, lab %115,16).
2. **Üstel eğme (exponential tilt)**: her turun ağırlığı `exp(λ · log1p(ödeme/maliyet))` ile belirlenir. λ ikili arama ile seçilir, böylece ağırlıklı RTP %96,5'e oturur ve dağılımın şekli korunur (`optimise()`).
3. Ağırlıklar tam sayıya çevrilir (`toInts()`: en küçük doğal ağırlık yaklaşık 10⁶). Max-win turlarına `CAP_ODDS` olasılığını verecek ağırlık atanır.
4. RTP, isabet oranı ve max-win olasılığı tam sayı tablodan **kesin olarak** yeniden hesaplanır.
5. `demo-pack.js`: lookup tablosundan ağırlığa göre (deterministik seed ile) örneklenmiş id'ler. Tarayıcı böylece yayınlanan dağılımı oynatır.

### 5.3 Son derleme sonuçları (`math/report.json`, 100.000 tur/mod)

| Mod | RTP | İsabet | Max win | Max win olasılığı | Doğal RTP | λ |
|---|---|---|---|---|---|---|
| base | %96,500 | 1/4,95 | 25.000× | 1/4.499.792 | %114,83 | −0,034 |
| catalyst | %96,500 | 1/4,88 | 25.000× | 1/3.000.056 | %90,15 | 0,012 |
| mystery | %96,500 | 1/1,12 | 25.000× | 1/7.830 | %102,73 | −0,104 |
| storm | %96,500 | 1/1,04 | 25.000× | 1/999.981 | %100,64 | −0,159 |
| lab | %96,500 | 1/1,02 | 25.000× | 1/41.511 | %119,06 | −0,130 |
| super | %96,500 | 1/1,02 | 25.000× | 1/15.680 | %111,33 | −0,139 |

Mystery sonuç dağılımı (ağırlıklı): **birebir** boş %10 · Lab %20 · Super %35 · Hidden %35.
Risk notu (yaklaşık hesap, resmi formül yayınlanmadı): Catalyst ETL>40× = 0,82 (2★ limiti 0,8, 3★ 0,9) → yalnızca en yüksek bahis şablonunu etkileyebilir. Diğer bütün limitler içinde.

`report.checks` alanlarının hepsi `true`: RTP %96,0–96,7 aralığında (`rtpRange_96_0_96_7`), modlar arası fark ≤ %0,5, base isabeti 1/20'den sık, max win her modda ulaşılabilir, max win olasılığı 1/10M'den sık.
**Not:** Eski %90–98 kontrolü topluluk kaynaklıydı ve yanlıştı. Resmi critical test: her mod RTP'si **%96,0–96,7** (16 Ekim 2026'da teyit edildi), bu yüzden RTP %97'den %96,5'e indirildi. `verify.js` artık CSV satır sırasını da kontrol ediyor (Stake satırları book'larla sıraya göre eşliyor). Diğer risk limitleri: `FizzLab/RGS-PLAN.md` Bölüm 0.3.

### 5.4 Publish formatı (Stake Engine)

- `index.json` → `{ "modes": [ { "name", "cost", "events", "weights" } ] }`
- `lookUpTable_<mod>_0.csv` → her satırda `id,ağırlık,payoutMultiplier` (hepsi tam sayı, başlık satırı yok)
- `books_<mod>.jsonl.zst` → zstd ile sıkıştırılmış JSON Lines, her satırda `{ id, payoutMultiplier, events }`
- `verify.js` şunları kontrol eder: index alanları, her book satırının şeması, CSV ile book `payoutMultiplier` değerlerinin birebir eşleşmesi, satır sayıları ve RTP'nin CSV'den yeniden hesaplanması.

---

## 6. Arayüz (`game/index.html`)

### 6.1 Genel

- Tek dosya, framework yok. Vanilla JS, kendi kendini çağıran bir fonksiyon (IIFE) içinde. Yükleme sırası: `engine.js` → `demo-pack.js` → inline script.
- Fontlar `<link rel="stylesheet" href="assets/fonts/fonts.css">` ile yerelden gelir. Sabit tasarım koordinatları kullanılıyor (`C = 100` px hücre, tahta `GX = 349`, `GY = 166`), `fit()` ile ekrana ölçekleniyor.
- Ses: WebAudio ile kodla üretilen efektler (`tone()`, `sfx.*`). Ses dosyası yok.
- `prefers-reduced-motion` destekleniyor. Turbo 3 kademe (1 / 0,5 / 0,25 hız), autoplay var.
- **Para birimi atomik tam sayı** (1.000.000 = 1,00), metne yalnızca `AW.money.format` çevirir. Bahis seviyeleri `authenticate` yanıtından gelir (`levels`); oyun `rgs.play()` / `rgs.endRound()` ile oynar. Açılışta `boot()` URL'ye göre istemci seçer: parametresizse preview (demo bakiye 1000, seviyeler .2–20, varsayılan 1, bakiye yetmezse otomatik doldurur; `?currency=JPY`, `?social=true` ile format denenebilir). live/replay Faz 2/4'te gelecek (RGS-PLAN.md).

### 6.2 Kod bölümleri (yaklaşık satırlar)

| Satır | Bölüm |
|---|---|
| 1–1092 | CSS (`:root` AsteraWorks token'ları satır 10–23) + HTML iskeleti |
| 1095–1193 | Sabitler, `FEATURES` listesi, inline SVG sembol ve orb sanatı |
| 1194 | audio · 1217 particles · 1255 helpers |
| 1272 | board rendering (`makeCell`, `dropBoard`, `showClusters`, `refill`, `collectOrbs`) |
| 1360 | plank / bar / Fizz Rail (`updateRail`, `flyToRail`, `setGauge`) |
| 1403 | kazanç kutlamaları (`winBanner`, `bigWin`, `bonusTotal`) |
| 1472 | free spins (`fsTrigger`, `stageUp`, `exitFS`) |
| 1507 | **book oynatıcı** (`playBook`: event'leri RGS'nin döndüreceği sırayla oynatır) |
| 1556 | **sahte RGS** (`rgsPlay`, `round`, `onSpin`, `runAuto`) |
| 1589 | özellik satın alma menüsü · 1635 kurallar ve ödeme tablosu · 1651 olay bağlantıları |
| 1686 | açılış: stüdyo splash → yükleyici ("Lighting the burner…") → intro |

### 6.3 Sahte RGS → gerçek RGS

```js
function rgsPlay(mode){
  const ids = PACK.modes[mode]; const id = ids[Math.floor(Math.random()*ids.length)];
  state.lastRound = {mode, id};
  return E.playRound(mode, id);
}
```

Gerçek RGS'ye bağlanırken bu fonksiyonun yerine `POST /wallet/play` gelecek ve dönen `round.state` / book event'leri `playBook()`'a verilecek. Bakiye, bahis seviyeleri, para birimi ve kapatılan özellikler RGS'den alınmalı. Ayrıntılar Bölüm 7 ve Ek A'da.

### 6.4 AsteraWorks imza stili (bütün oyunlarda ortak olacak)

- **Renk token'ları** (`:root`): `--aw-deep #140b20`, `--aw-navy #22183a`, `--aw-navy-2 #3e2d61`, `--aw-gold #f3cf7e`, `--aw-gold-2 #b98a35`, `--aw-star #fff6dc`, `--aw-mute #b9a8dc`. Oyuna özel vurgu rengi: `--aw-accent` (Fizz Lab'de `#9dff46`).
- **Fontlar**: `--studio-font` Saira Semi Condensed (stüdyo yazıları, geniş harf aralığı, büyük harf), `--aw-font` Baloo 2, oyun başlıkları için Lilita One.
- **Köşesi kesik panel şekli**: `--aw-cut` (14 px köşe kesimli `clip-path`). `.aw`, `.aw-btn` ve `.aw-star` (4 köşeli yıldız) sınıfları.
- **Stüdyo açılışı**: koyu mor radyal arka plan, altın çizgilerle çizilen bir takımyıldız (`#constel`), "ASTERA WORKS" yazısı (`.wm`, "WORKS" ince ve altın renkli), `sfx.astera` sesi. Tıklanınca ya da 3,8 sn sonra yükleyiciye geçer.
- **İmza**: büyük kazanç ve madalya ekranlarında `.aw-sig` (stüdyo imzası).
- Gelecek oyunlar için bu parçalar ortak bir `asteraworks-ui` (CSS + splash) dosyasına ayrılabilir. Kullanıcıya öner.

---

## 7. Stake Engine onayı için eksikler / yapılacaklar

> ⚠ **Güncel ve resmi dokümandan teyitli plan: `FizzLab/RGS-PLAN.md` (16 Ekim 2026).** Bu bölüm
> eski projeden geldi ve kısmen eskidi: `rgs_url` artık şemasız host, hata kodu listesi değişti
> (`ERR_IS`/`ERR_ATE`/`ERR_LOC`/`ERR_MAINTENANCE` yok; `ERR_VAL`, `ERR_ACT`, 423 var), authenticate
> `config.gameModes` ve yeni `jurisdiction` bayrakları döndürüyor. Çelişkide RGS-PLAN.md geçerli.

Eski projenin `docs/READINESS.md` ve `ARCHITECTURE.md` dosyalarından süzülüp FizzLab'e uyarlandı. Eski proje bu kaynakları 19 Eylül 2026'da kontrol etmişti. **Resmi dokümanla yeniden teyit et.**

1. ✅ **Harici kaynak yasağı** (16 Ekim 2026'da çözüldü): fontlar artık `game/assets/fonts/fonts.css` üzerinden yerelden yükleniyor (Lilita One, Baloo 2 variable, Saira Semi Condensed 300/500/700; latin, latin-ext, vietnamese, Baloo için devanagari). OFL lisansları aynı klasörde. `index.html` içinde harici URL kalmadı; yeni harici kaynak ekleme.
2. **Gerçek RGS entegrasyonu** (Ek A'daki kod referans alınabilir):
   - URL parametreleri: `sessionID`, `rgs_url` (yalnızca HTTPS), `lang`, `device`, `social`. Replay için ayrıca `replay=true`, `game`, `version`, `mode`, `event`, `currency`, `amount`.
   - `POST /wallet/authenticate` → bakiye + `config` (`minBet`, `maxBet`, `stepBet`, `minStep`, `defaultBetLevel`, `betLevels`, `jurisdiction.{disabledTurbo, disabledSpacebar, disabledBuyFeature, socialCasino}`) + varsa aktif tur.
   - `POST /wallet/play` `{ amount, mode, sessionID }` → `{ balance, round }`. Ardından gerekiyorsa (`round.active`) `POST /wallet/end-round`. Bakiye için `POST /wallet/balance`.
   - Para birimleri **tam sayı, 6 ondalık ölçek** (`API_SCALE = 1_000_000`). Sabit `BETS` dizisi ve $1000 demo bakiyesi kaldırılmalı.
   - Hata kodları: `ERR_IPB` (bakiye yetersiz), `ERR_IS` (oturum süresi doldu), `ERR_ATE` (kimlik doğrulama başarısız), `ERR_GLE` (oturum limiti), `ERR_LOC` (konum), `ERR_MAINTENANCE` (bakım).
   - Bahis isteği otomatik tekrar denenmemeli. İyimser bakiye güncellemesi yapılmamalı, bakiye yalnızca RGS yanıtından alınmalı.
   - Kesilen aktif turun devamı (`/bet/event` checkpoint) tasarlanmalı.
   - `social=true` ve `XGC`/`XSC` para birimleri (GC/SC gösterimi), sosyal casino terminolojisi.
3. **Replay modu (zorunlu)**: kimlik doğrulamasız `GET /bet/replay/{game}/{version}/{mode}/{event}`. Cüzdan çağrısı yapılmamalı, otomatik yüklenmeli ve Play'e basılınca oynatılmalı. Kayıp, normal, büyük ve max kazanç örnekleri ile her mod için gerçek replay id'leri gerekiyor.
4. `payoutMultiplier` ölçeği (motorda 1/100) ve book şeması Stake'in beklediği formatla resmi dokümandan teyit edilmeli.
5. Kurallar ekranı: tam ödeme tablosu, mod başına RTP / maliyet / max win açıklamaları, **resmi Stake genel feragat metni** (uydurma hukuki metin yazma).
6. Satın almalarda açık onay var (`confirmBuy`). `disabledBuyFeature` geldiğinde buy menüsü gizlenmeli. `disabledTurbo` ve `disabledSpacebar` desteklenmeli.
7. Diller / RTL, erişilebilirlik, gerçek mobil cihazlar, Safari/Firefox, performans.

**Resmi kaynaklar** (eski projenin kontrol ettiği):
- RGS: https://stake-engine.com/docs/rgs ve https://github.com/StakeEngine/math-sdk/blob/main/docs/rgs_docs/RGS.md
- RGS iletişimi onayı: https://stake-engine.com/docs/approval-guidelines/rgs-communication
- Replay gereksinimleri: https://stake-engine.com/docs/approval-guidelines/game-replay-requirements
- Frontend iletişimi onayı: https://stake-engine.com/docs/approval-guidelines/front-end-communication
- Genel feragat metni: https://stake-engine.com/docs/approval-guidelines/general-disclaimer
- Matematik yayın formatı: https://github.com/StakeEngine/math-sdk/blob/main/docs/rgs_docs/data_format.md
- Matematik başlangıç: https://stake-engine.com/docs/math/quick-start

---

## 7b. Stake entegrasyonu — DURUM (16 Ekim 2026, 10. tur)

- **Tamamlandı:** canlı RGS (`AW.rgs.live`), yarım kalan tur devamı, Replay modu, yargı bölgesi bayrakları,
  `minimumRoundDuration`, kurallar (UI rehberi, bütün orb değerleri, feragat metni — kendi cümlelerimizle),
  social mod sözlüğü, **İngilizce + Türkçe** (`game/rgs/strings.js`; `lang=tr`), dikey mobil düzen
  (`body.portrait`, 780×1350 sahne), tam ekran duvar, kaydırma yok, çift dokunma zoom kapalı.
- **Test araçları:** `npm run mock` → `tools/mock-rgs.js` (yerel sahte RGS; `POST /mock/config` ile
  senaryolar), `npm run replays` → `math/replay-ids.json`, `npm test` (12 test).
- **Yayın rehberi:** `FizzLab/PUBLISH.md`.
- **Doğrulanamayan:** gerçek RGS (Studio'da denenecek), `minimumRoundDuration` birimi, Engine risk formülleri.

## 8. Bilinen tuhaflıklar / temizlik adayları (FizzLab içinde)

1. **`engine.js` iki kopya**: `FizzLab\engine.js` (matematik `require('../engine.js')` ile bunu kullanır) ve `FizzLab\game\engine.js` (tarayıcı bunu kullanır). Şu an **byte byte aynılar**. Biri değişip diğeri değişmezse tarayıcı yayınlanandan farklı book'lar oynatır, bu da ciddi bir hatadır. Öneri: `run.js` sonunda kökteki dosyayı `game\`'e kopyalasın, ya da `verify.js` iki dosyayı karşılaştırsın.
2. **README eski**: "`books_lab` ve `books_super` 55–60 MB olduğu için kopyalanmadı" yazıyor, ama ikisi de şu an `publish\` içinde mevcut.
3. `engine.js` başlık yorumunda `math/run.mjs` yazıyor. Doğrusu `math/run.js`.
4. **`index.html` içinde tekrarlanan CSS bloğu**: yaklaşık 464–637 ve 638–811. satırlar neredeyse aynı (Fizz Rail, buy badge, feature switch, win banner, medal ekranları). İkinci blokta "v5: layout with the Fizz Rail on top" farkı var. CSS'te sonra gelen kazandığı için önce görsel karşılaştırma yapmadan silme.
5. Kısmi `--modes` derlemesi `report.json` ve `demo-pack.js` dosyalarını eksik modlarla ezer (Bölüm 5.1).
6. `package.json` script'leri (`npm run math` vb.) çalışır, ama `npm install` gerekmez çünkü bağımlılık yok.

---

## 9. Kurallar (Claude Code için)

- Oyun kuralı değiştiren her işten sonra: iki `engine.js`'i senkronla, `build-math.bat` çalıştır, `verify.js` çıktısının `All checks passed.` olduğunu ve `report.json` kontrollerinin `true` kaldığını gör, oyunu `play.bat` ile aç.
- RTP, max win ya da olasılık uydurma. Sayıları yalnızca `report.json` ve `verify.js` çıktısından al.
- `publish\` dosyalarını elle düzenleme. Her zaman `run.js` ile üret.
- Stake kuralları konusunda emin değilsen resmi dokümana bak (Bölüm 7'deki linkler) ve kullanıcıya belirt.
- Büyük dosyaları (`books_*.jsonl.zst`) okumaya çalışma. Gerekirse `verify.js` ya da küçük bir akış betiği kullan.

---

## 10. Sohbet özeti ve kullanıcının istekleri

Bu bölüm, oyunun claude.ai'deki sohbette (15–16 Ekim 2026) nasıl şekillendiğini anlatır:
kullanıcı ne istedi, neyi beğendi, neyi beğenmedi, hangi kararlar verildi. Yeni bir işe
başlamadan önce **10.3**'teki tercihleri oku. Buradaki kararlar kullanıcıyla verildi, yeniden
sorgulamadan bozma.

### 10.1 Kronolojik akış

1. **Başlangıç sorusu.** Kullanıcı Claude ile Stake Engine üzerinde bir slot oyunu
   yapmanın mantıklı olup olmadığını ve Pro abonelik + Opus ile yapılıp yapılamayacağını
   "objektif ve dürüstçe" sordu. Verilen cevap: matematik ve kod tarafı güçlü, görseller
   zayıf kalabilir, pazar kalabalık, gelir modeli GGR'nin %10'u, Pro limitleriyle
   yapılabilir ama yavaş ilerler. Hukuki ve vergisel yönler için profesyonel danışmanlık
   önerildi.
2. **Ücretsiz görseller.** Kullanıcı görsel kaliteyi ücretsiz nasıl artırabileceklerini
   sordu. Cevap: kodla çizilen vektör görseller ve efektler, CC0 asset'ler, kendi
   bilgisayarında AI görsel üretimi.
3. **İlk prototip.** Kullanıcı referans olarak Nuclear Bombs 2 ekran görüntüleri gönderdi
   ve şunu istedi: *"bu tarzda bir oyun yap, birebir klon olmasın, sağdaki çubuk doldukça
   oyun seviye atlasın ve çarpanlar artsın, istediğin yerden asset çek ama **AI slop**
   istemiyorum."* Ortaya **Fizz Lab** çıktı: laboratuvar teması, kodla çizilmiş jelibon
   semboller, 6×5 cluster/tumble ve orb çarpanları. Hiç AI görseli kullanılmadı.
4. **İkinci tur istekleri:**
   - *"Her sembol pahalı gibi."* Simülasyonla çözüldü. 8 sembollük havuzda free spins
     neredeyse her spin kazanıyordu; 2 düşük sembol eklendi (L5 yıldız, L6 hilal).
   - Bonus buy'da tek seçenek vardı ve *"bir kere tıklanınca iptal edilemiyordu"*. Onaylı
     ve iptal edilebilir bir Buy Features menüsü yapıldı.
   - İstenen buy seçenekleri: bonus şansını artıran bir seçenek, iki riskli tek spin,
     mystery spin, 3, 4 ve 5 scatter'lı bonuslar.
   - **Stüdyo adı AsteraWorks.** Buna uygun açılış animasyonu istendi.
   - *"Sağdaki çubuk yalnızca free spins'te gelsin."*
   - *"Stüdyomuza has bir tarz olsun, kullanıcı girince 'aa bu AsteraWorks oyunu' desin."*
   - *"Alt bar minimal ve çok güzel ama biraz farklılaştır."*
5. **Üçüncü tur, kullanıcının şikayetleri:**
   - *"Alt menünün büyük hali güzel olmadı, önceki daha iyiydi."* Kompakt bara geri
     dönüldü.
   - *"Hidden satın alınamasın."* Hidden Lab yalnızca 5 Bonus ile ya da Mystery'den gelir.
   - *"Bonus alınca oyun direkt başlıyor, önce o bonusa uygun scatter'lar düşsün."* Satın
     alımda önce doğru sayıda scatter'ın düştüğü bir spin oynanır.
   - *"Kazanç ekranları animasyonlu olsun."*
   - *"Hunt ×3 açıkken alt menüde bahis hâlâ $1 yazıyor."* Bet alanı artık gerçek spin
     maliyetini gösterir.
   - *"Yan çubuğun tasarımı ve çarpanların değişimi çok kötü."*
6. **Dördüncü tur:**
   - *"Mystery spin'de ara ekran gelmesin. İlk 2 sütuna 2 scatter düşsün, diğer sütunlar
     yavaş yavaş gelsin."* Anticipation efekti eklendi: sütun parlar, çerçeve titrer,
     gerilim sesi çalar.
   - *"Turbonun yanına süper turbo ekleyelim, bir kere daha basınca süper turbo olsun."*
     Tek buton, 3 kademe.
   - *"Ante bahis veya mystery açılınca hunt ×3 gibi aktif kalsın, tekrar tekrar
     çevirebilelim."* Hunt, surge, crit ve mystery aç/kapa modlara dönüştü.
   - *"Buy features butonunu iyileştir."*
   - **"Genel tasarımdaki AI slop gibi duran lacivert rengi kaldır."** Arayüz mor ve
     mürekkep konturlu çizgi film diline taşındı. Stüdyo imzası yalnızca açılışta, yıldızda
     ve madalyalarda kaldı.
   - *"Hunt ×3'ü kapatmak zor, özellik açıkken bir kapatma tuşu olsun."*
7. **Beşinci tur:**
   - *"Kazanç ekranlarında x bet, stage ve spin sayısı yazmasın, daha güzel olsun."* Yerine
     pirinç madalyon tasarımı geldi.
   - *"O kapatma şeyini beğenmedim, alt menünün soluna yuvarlak buton olarak ekleyelim."*
     Sonuç `#featBtn`.
   - *"Buy feature'ı düzeltelim."* Pirinç halkalı rozet ve kenarda yay şeklinde yazı.
   - *"Feature fiyatları tutarsız."* Düzenli bir sıra kuruldu: 2 / 5 / 25 / 80 / 100 / 300.
   - *"Ara kazançlarda kazanç animasyonları gelsin."* NICE, GREAT ve SWEET şeritleri ile
     cluster etiketleri eklendi.
   - *"Stake gerekliliklerine uygun yap, matematiği de ekleyelim."* Ortaya `engine.js`,
     `run.js`, `verify.js` ve `publish/` çıktı.
   - *"Oyunu masaüstümde bir klasöre taşı."*
   - *"Yan çubuk yine olmadı, onu üste yatay taşı ve baştan tasarla."* Sonuç Fizz Rail.
8. **Eleştiri ve RTP / max win kararı.** Kullanıcı şunu söyledi: *"Oyunun max win'ini ve
   RTP'sini hiç sormadın."* Haklıydı: varsayılan değerler (%96,3 ve 5.000×) ona sorulmadan
   seçilmişti. Kullanıcının kararı **RTP %97, max win 25.000×**. Bu max win'e ulaşılabilsin
   diye son orb seviyesi 25–500× yapıldı (250× ve 500× nadir).
9. **Yerel derleme.** Kullanıcı `build-math.bat`'ı kendi bilgisayarında çalıştırdı. Sonuç:
   bütün modlar %97,000 (sonradan %96,50'ye çekildi, bkz. 10.2) ve **"All checks passed."**. Bu sonuç, bulut ortamında üretilen
   dosyalarla byte byte aynı.
10. Kullanıcı bu sohbetin özetinin bu dosyaya yazılmasını istedi. Bu bölüm o istekle
    eklendi.
11. **Claude Code, 16 Ekim 2026 (6. tur).** İstekler: AsteraWorks açılışını güzelleştir, yüklenirken arkada oyun
    görünmesin, "AN ASTERAWORKS GAME" yazısı kötü, Welcome ve bonus ekranları kötü, Lab Notes kötü, feature'lar
    çok ucuz (referans: Nuclear tarzı 3× / 100× / 250× / 500× / 750×), 1000× ve "ah be" anları, patlayınca max win
    veren sembol, bonusta kalan spin alt barda, üst bar çok hızlı ve karışık, multiplier'lar ilgi çekici olsun,
    oyun çok ödüyor gibi. Yapılanlar: yeni açılış (takımyıldız + yörünge + harf harf yazı), opak yükleyici, ortak
    imza bloğu (`.aw-lockup`), "numune kavanozları" Welcome ekranı, kutusuz bonus ekranları (dev şişe + bilgi
    çipleri), pano/kâğıt Lab Notes, dört hazneli Fizz Rail (yavaş dolum), yıldız şekilli çarpan rozeti, alt barda
    SPINS LEFT, yeni modlar, Altın Orb, yüksek volatilite. Tekrarlanan CSS bloğu silindi.
12. **7. tur (16 Ekim 2026).** "25× yerine 1000× gibi göster, yuvarlak toplar yerine daha cezbedici x'ler" → yıldız
    patlaması çarpanlar, intro'da 500× (oyundaki gerçek en büyük orb). "Oyun tam ekran olmuyor, slot küçük" → tam
    ekran duvar katmanı (`#world`, sahne dışına taşan katmanlar `--ex/--ey`), slot %6 büyük. Orb Storm'da sahnenin
    sağ alta kayması düzeltildi (sallanma artık `translate` özelliği). Golden Hour kaldırıldı, Mystery BUY ve en sağda.
    Buy Feature alt barın soluna, mum alevi sabit, kullanıcının logosu açılış/yükleyici/intro/madalyalarda.
13. **9. tur (16 Ekim 2026), önce görseller.** Orb Storm aç/kapa oldu; ses yüzde kaydırıcı (0% = sessiz, `localStorage`
    'fizzlab.vol'); isimler Super Lab Bonus / Mystery Bonus; çarpanlar değerine göre büyük çiziliyor (500×+ en büyük);
    demo bahis seviyeleri 0,10–1000 (36 seviye) ve bahse tıklayınca hızlı seçim paneli; açılışta "A" takımyıldızı yerine
    dönen yörüngeli altın yıldız amblemi.
    **Bekleyen matematik isteği (kullanıcı "en son matematiği ayarlarız" dedi):** Lab Bonus 250×, Super Lab Bonus 500×,
    Mystery Bonus 750× fiyat ve ödemeler buna göre; büyük çarpanlar (1000× vb.) daha sık görünsün ama nadiren patlasın
    ("ah be" hissi) — yapay near-miss olmadan, kurallarda yazan dürüst bir mekanikle.

### 10.2 Kullanıcının verdiği kararlar (değiştirmeden önce sor)

| Konu | Karar |
|---|---|
| Oyun adı / stüdyo | Fizz Lab / AsteraWorks |
| RTP | **%96,50**, bütün modlarda aynı (16 Ekim 2026: %97 Stake'in %96,0–96,7 critical bandının dışında kaldığı için düşürüldü) |
| Volatilite | **Yüksek** (16 Ekim 2026): base kazanma ~1/5, base orb'ları 2–500× |
| Feature dizilimi | Catalyst 3× (aç/kapa) · Orb Storm 150× · Lab 100× · Super 300× · Mystery Flask 200× en sağda, BUY (Golden Hour 7. turda kaldırıldı) |
| Yerleşim | Tam ekran duvar (siyah boşluk yok), slot %6 büyük, Buy Feature alt barın solunda küçük rozet |
| Çarpanlar | Yuvarlak top yerine köpüren yıldız patlaması + büyük rakam (her seviyede daha çok sivri uç). Base'de en büyük orb **1000×** (çok nadir; 8. tur kararı) |
| Logo | Kullanıcının ASTERAWORKS logosu (Λ'lı A'lar) vektör olarak yeniden çizildi (`awLogo()`); orijinal SVG gelirse onunla değiştir |
| Mystery oranları | %40 boş · %20 Lab · %33 Super · %7 Hidden (kullanıcının istediği) |
| Max win sembolü | Altın Orb, üzerinde MAX; 5 tumble ile ateşlenir. Yapay near-miss yok, oranlar doğal |
| Diller | Şimdilik yalnızca İngilizce |
| Max win | **25.000×** |
| Kuyruk olasılığı (Studio risk kontrolü, 17 Ekim 2026) | 5.000×+ tur oranı Mystery %2,86, Super %2,00 → 2★ sınırı (%1) geçilmiyor, 3★ (%5) geçiyor. Studio 2★ maksimum pozlamayı 15M → 10M indiriyor. **Kullanıcı olduğu gibi bıraktı**, fiyat/matematik değişmeyecek |
| Hidden Lab | Satın alınamaz |
| Catalyst / Mystery | Aç/kapa modlar; kapatma tuşu alt barın solunda yuvarlak buton |
| Turbo | Tek buton: normal, turbo, süper turbo |
| Free spins metresi | Ekranın üstünde yatay **Fizz Rail** (sağda dikey çubuk istenmiyor) |
| Görseller | 10 Kasım 2026: görsel modeliyle boyanmış sanat (kullanıcı kararı; önceki "AI görseli yok" kararı kalktı) |

### 10.3 Kullanıcının tercihleri ve hassasiyetleri

- **"AI slop" görünümünden hoşlanmıyor.** Lacivert ve altın "cam panel" estetiği, jenerik
  gradyanlar ve klişe UI kalıpları bu kapsamda. Oyunun kendi çizgi film dili tercih
  ediliyor: kalın mürekkep konturlar, mor paneller, pirinç detaylar, Lilita One başlıklar.
- Bir şeyi beğenmezse açıkça söyler ve önceki hâli isteyebilir. Beğenilen bir parçayı
  (örneğin kompakt alt bar) büyütüp bozma.
- **Önemli kararları ona sor.** RTP, max win, fiyat ve mekanik gibi konularda kendi
  başına varsayım yapıp ilerleme. Bu konuda açıkça eleştirdi.
- Yapılamayan bir şey varsa (dosya boyutu sınırı, ortam kısıtı vb.) baştan ve açıkça
  söyle, sonradan sürpriz yapma.
- Referans oyunlardan mekanik ilham alınabilir, ama **birebir klon olmamalı**.
- Ekran görüntüleriyle geri bildirim veriyor. Görsel değişikliklerden sonra mümkünse
  ekran görüntüsüyle kontrol et.
- Oyun içi metinler İngilizce, kullanıcıyla konuşma Türkçe.

### 10.4 Henüz yapılmamış, konuşulmuş işler

- **Gerçek Stake RGS entegrasyonu.** Önerildi, kullanıcı henüz onaylamadı. Ayrıntılar
  Bölüm 7 ve Ek A'da.
- ~~Google Fonts'u yerel dosyalara almak~~ → yapıldı (16 Ekim 2026), `game/assets/fonts/`.
- AsteraWorks ortak UI dosyası (`asteraworks-ui`): gelecekteki oyunlar için önerildi.
- Sembollere boştayken oynayan animasyonlar (göz kırpma, şişe fokurdaması gibi) ve bir
  wild mekaniği önerildi, karar verilmedi.

---

## Ek A — Eski projeden kurtarılan Stake RGS istemci kodu (referans)

Bu dosyalar silinen `frontend\engine\` klasöründen birebir kopyalandı. TypeScript + Zod ile yazılmışlar. FizzLab vanilla JS olduğu için doğrudan kullanılamazlar, ama gerçek RGS entegrasyonu için doğru endpoint'leri, şemaları, tam sayı para hesabını ve launch parametresi doğrulamasını gösteriyorlar. JS'e uyarlanırken Zod yerine elle doğrulama yapılabilir.

### `frontend/engine/contracts.ts`

```ts
import { z } from "zod";
const atomic = z.number().int().nonnegative().safe();
export const balanceSchema = z.object({
  amount: atomic,
  currency: z.string().min(1).max(16),
});
export const configSchema = z
  .object({
    minBet: atomic.positive(),
    maxBet: atomic.positive(),
    stepBet: atomic.positive(),
    minStep: atomic.positive().optional(),
    defaultBetLevel: atomic.positive(),
    betLevels: z.array(atomic.positive()).optional(),
    jurisdiction: z
      .object({
        disabledTurbo: z.boolean().optional(),
        disabledSpacebar: z.boolean().optional(),
        disabledBuyFeature: z.boolean().optional(),
        socialCasino: z.boolean().optional(),
      })
      .passthrough()
      .optional(),
  })
  .superRefine((c, ctx) => {
    const valid = (n: number) =>
      n >= c.minBet &&
      n <= c.maxBet &&
      n % c.stepBet === 0 &&
      (!c.minStep || n % c.minStep === 0);
    if (
      c.maxBet < c.minBet ||
      !valid(c.minBet) ||
      !valid(c.maxBet) ||
      !valid(c.defaultBetLevel) ||
      c.betLevels?.some((n) => !valid(n))
    )
      ctx.addIssue({
        code: "custom",
        message: "Invalid authenticated bet configuration.",
      });
  });
export const authSchema = z.object({
  balance: balanceSchema,
  config: configSchema,
  round: z.unknown().optional(),
});
export const roundSchema = z
  .object({
    active: z.boolean(),
    state: z.unknown(),
    event: z.union([z.string(), z.number()]).optional(),
  })
  .passthrough();
export const playSchema = z.object({
  balance: balanceSchema,
  round: roundSchema,
});
export const balanceResponseSchema = z.object({ balance: balanceSchema });
export const replaySchema = z.object({
  payoutMultiplier: z.number().finite().nonnegative(),
  costMultiplier: z.number().finite().positive(),
  state: z.unknown(),
});
export type BetConfig = z.infer<typeof configSchema>;
export type Balance = z.infer<typeof balanceSchema>;
export function validBet(amount: number, config: BetConfig): boolean {
  return (
    Number.isSafeInteger(amount) &&
    amount >= config.minBet &&
    amount <= config.maxBet &&
    amount % config.stepBet === 0 &&
    (!config.minStep || amount % config.minStep === 0)
  );
}
export function nextBet(
  current: number,
  direction: -1 | 1,
  config: BetConfig,
): number {
  if (config.betLevels?.length) {
    const levels = [
      ...new Set([config.minBet, ...config.betLevels, config.maxBet]),
    ].sort((a, b) => a - b);
    return (
      (direction === 1
        ? levels.find((n) => n > current)
        : levels.reverse().find((n) => n < current)) ?? current
    );
  }
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const step = config.minStep
    ? (config.stepBet / gcd(config.stepBet, config.minStep)) * config.minStep
    : config.stepBet;
  const next = current + direction * step;
  return validBet(next, config) ? next : current;
}
```

### `frontend/engine/launch.ts`

```ts
export type Launch = {
  lang: string;
  device: string;
  social: boolean;
} & (
  | { kind: "preview" }
  | { kind: "invalid"; message: string; replay: boolean }
  | { kind: "live"; rgsUrl: string; sessionID: string }
  | {
      kind: "replay";
      rgsUrl: string;
      game: string;
      version: string;
      mode: string;
      event: string;
      currency: string | null;
      amount: string | null;
    }
);

export function normalizeRgsUrl(raw: string): string {
  const url = new URL(raw.includes("://") ? raw : `https://${raw}`);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw new Error("Invalid RGS address. An HTTPS endpoint is required.");
  return url.href.replace(/\/$/, "");
}
export function parseLaunch(search: string): Launch {
  const q = new URLSearchParams(search);
  const common = {
    lang: q.get("lang") || "en",
    device: q.get("device") || "desktop",
    social: q.get("social") === "true",
  };
  const replay = q.get("replay") === "true";
  const required = (key: string) => {
    const value = q.get(key);
    if (!value) throw new Error(`Missing launch parameter: ${key}.`);
    return value;
  };
  try {
    if (replay) {
      const amount = q.get("amount");
      if (amount !== null && !/^\d+(\.\d{1,6})?$/.test(amount))
        throw new Error("Invalid replay amount.");
      return {
        ...common,
        kind: "replay",
        rgsUrl: normalizeRgsUrl(required("rgs_url")),
        game: required("game"),
        version: required("version"),
        mode: required("mode"),
        event: required("event"),
        currency: q.get("currency"),
        amount,
      };
    }
    if (!q.has("sessionID") && !q.has("rgs_url"))
      return { ...common, kind: "preview" };
    return {
      ...common,
      kind: "live",
      rgsUrl: normalizeRgsUrl(required("rgs_url")),
      sessionID: required("sessionID"),
    };
  } catch (error) {
    return {
      ...common,
      kind: "invalid",
      replay,
      message: error instanceof Error ? error.message : "Invalid launch.",
    };
  }
}
```

### `frontend/engine/money.ts`

```ts
export const API_SCALE = 1_000_000;
export function unitsToAtomic(value: string): number {
  if (!/^\d+(\.\d{1,6})?$/.test(value))
    throw new Error("Amount must have at most six decimal places.");
  const [whole, fraction = ""] = value.split(".");
  const amount = BigInt(whole) * 1_000_000n + BigInt(fraction.padEnd(6, "0"));
  if (amount > BigInt(Number.MAX_SAFE_INTEGER))
    throw new Error("Amount exceeds supported precision.");
  return Number(amount);
}
export function multiplyAtomic(amount: number, multiplier: string): number {
  const scaled = BigInt(amount) * BigInt(unitsToAtomic(multiplier));
  if (scaled % 1_000_000n)
    throw new Error("Payout is below supported precision.");
  const result = scaled / 1_000_000n;
  if (result > BigInt(Number.MAX_SAFE_INTEGER))
    throw new Error("Payout exceeds supported precision.");
  return Number(result);
}
export function formatMoney(
  amount: number | null,
  currency: string | null,
  lang: string,
): string {
  if (amount === null) return "—";
  let locale = lang;
  try {
    new Intl.NumberFormat(locale);
  } catch {
    locale = "en";
  }
  // Exact six-decimal integer formatting, including non-ISO/social currencies.
  const whole = BigInt(amount) / 1_000_000n;
  const fraction = String(amount % API_SCALE)
    .padStart(6, "0")
    .replace(/0+$/, "")
    .padEnd(2, "0");
  const decimal =
    new Intl.NumberFormat(locale)
      .formatToParts(1.1)
      .find((p) => p.type === "decimal")?.value || ".";
  const code =
    currency === "XGC" ? "GC" : currency === "XSC" ? "SC" : currency || "";
  return `${new Intl.NumberFormat(locale).format(whole)}${decimal}${fraction}${code ? ` ${code}` : ""}`;
}
```

### `frontend/engine/rgs.ts`

```ts
import {
  authSchema,
  balanceResponseSchema,
  playSchema,
  replaySchema,
} from "./contracts";
import type { Launch } from "./launch";

type LiveLaunch = Extract<Launch, { kind: "live" }>;
type ReplayLaunch = Extract<Launch, { kind: "replay" }>;
const messages: Record<string, string> = {
  ERR_IPB: "The available balance is too low.",
  ERR_IS: "This session has expired. Reopen the game.",
  ERR_ATE: "Session authentication failed. Reopen the game.",
  ERR_GLE: "A session limit has been reached.",
  ERR_LOC: "Play is unavailable in this location.",
  ERR_MAINTENANCE: "The game service is under maintenance.",
};
async function request(
  base: string,
  path: string,
  body?: object,
  signal?: AbortSignal,
): Promise<unknown> {
  const timeout = AbortSignal.timeout(15_000);
  const response = await fetch(`${base}${path}`, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    credentials: "omit",
    redirect: "error",
    referrerPolicy: "no-referrer",
  });
  const data: unknown = await response.json();
  if (!response.ok) {
    const code =
      data && typeof data === "object" && "error" in data
        ? String(data.error)
        : "";
    throw new Error(
      messages[code] || "The game service could not complete the request.",
    );
  }
  return data;
}
// Separate capabilities: a replay client has no wallet methods or session token.
export function createReplayClient(launch: ReplayLaunch) {
  return {
    load: async (signal?: AbortSignal) =>
      replaySchema.parse(
        await request(
          launch.rgsUrl,
          `/bet/replay/${[launch.game, launch.version, launch.mode, launch.event].map(encodeURIComponent).join("/")}`,
          undefined,
          signal,
        ),
      ),
  };
}
export function createLiveClient(launch: LiveLaunch) {
  const post = (path: string, body: object = {}, signal?: AbortSignal) =>
    request(
      launch.rgsUrl,
      path,
      { ...body, sessionID: launch.sessionID },
      signal,
    );
  return {
    authenticate: async (signal?: AbortSignal) =>
      authSchema.parse(await post("/wallet/authenticate", {}, signal)),
    play: async (amount: number, mode: string) =>
      playSchema.parse(await post("/wallet/play", { amount, mode })),
    endRound: async () =>
      balanceResponseSchema.parse(await post("/wallet/end-round")),
    balance: async () =>
      balanceResponseSchema.parse(await post("/wallet/balance")),
  };
}
```

## 10 Kasım 2026 (2): ikinci ret (5,3/9) ve v0.8.1

- İkinci inceleme 5,3/9 (eşik 6). Kalan tek etiket "Low quality assets": "generic or AI art, standard fonts, emoji icons or gradient fills". "Poor animations" etiketi kalktı.
- v0.8.1: font + CSS gradyanı olan parçalar boyanmış sanata çevrildi (`art/gen/build.py lettering`):
  başlıklar (`assets/title`, `setLw` İngilizce sabit metinler için resim koyar, diğer dillerde canlı metin kalır),
  kazanç/orb/plank rakamları (`assets/num`, `gtext()`), pencereler (`ui/panel.webp`, border-image), düğmeler (`ui/pill-*.webp`).
- Küçük pencerede (400x225) kazanç ve replay katmanlarındaki kaydırma çubukları kaldırıldı (`compact.css`).
- Matematik değişmedi; yalnızca ön yüz yeniden yüklenecek (153 dosya). Kapak hâlâ eski (kullanıcı öyle istedi).

## 11 Kasım 2026: v0.9.0, ekranlar baştan tasarlandı

- Kullanıcı "aynı tasarımı süsleme, baştan tasarla" dedi. Önce tam ekran taslak çizdirip onay aldım (`art/gen/src/mock_*.png`), sonra kurdum.
- Giriş: bilim insanı + logo solda, sağda üç özellik paneli (`#intro.i2`, `FEATS`, `intro.f1..3` metinleri). Kavanozlar kalktı.
- Kazanç ve bonus toplamı: plaka + dolan tüp + BIG/MEGA/EPIC madalyaları, zıplayan bilim insanı, altın yığını (`.medal.w2`).
- Bonus başlangıcı: taşan kazan, 5 aşamalı yol, kol çeken bilim insanı (`#fsIntro.b2`, `#fsTrack`).
- Katmanlar sahneden büyük olduğu için karakter ve yığın sahne ortasından konumlanır (`--hw`, `--hh`).
- Çarpan animasyonu tek sefer: ortadaki "×N" damgası tamamen kalktı.
- Hidden Lab: kalıcı Lab çarpanı rozeti (`#labBadge`, `setLab`) plankın solunda bonus boyunca durur; 5. aşamadan önce "STORED", sonra "STAYS · EVERY WIN". Rail başlığı artık hep max win gösterir.
- Kullanıcı parlaklığı sevmiyor: pirinç tonları `grade()` ile kısık, ışınlar %42.
- Artık kullanılmayan ama repoda duran dosyalar: `ui/jar-front*.webp`, `ui/intro-shelf.webp`, `ui/tag-paper*.webp`, `ui/flask-glass.webp`, `ui/medal-bezel.webp`, `ui/coin-pile.webp` (silmek için kullanıcı onayı gerek).

## 11 Kasım 2026 (2): v0.9.2, tam ekran denetimi

- Kullanıcı kazanç ekranını bozuk buldu: madalyalar kırpıktı (eski `.stars3 i.on{background:…}` kısaltması boyutu sıfırlıyordu), altın yığını dikdörtgen duruyordu ve geniş ekranda altında boşluk kalıyordu, giriş ekranında logo kafayı kapatıyordu.
- Katmanlar (`.ov`) ekrandan çok büyük (`--ex`, `--ey`). Ekran kenarına oturan parçalar için `fit()` görünür kenarları sahne pikseli olarak verir: `--vl`, `--vr`, `--vb`. Altın yığını ve karakterler bunlarla konumlanır.
- Giriş ekranı artık herhangi bir yere dokununca kapanır.
- Ders: bir ekranı değiştirdikten sonra mutlaka gözle bak (kırık görsel sayacı kırpılmış görseli yakalamaz) ve kullanıcının ekran oranında (1920x990) da dene.
- Denetim betiği oturum dışı (`scratchpad/audit.sh`): 8 senaryo × 33 ekran, her boyutta. Kabuk tırnakları bozulursa adımlar beklemeden akar ve sahte "takılma" görüntüsü verir.
