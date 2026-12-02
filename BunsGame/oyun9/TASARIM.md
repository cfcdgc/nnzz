# Genie Loophole (BG28, BunsGame oyun9): tasarım

Durum (2 Aralık 2026): **K2 teslim edildi, şef onayı bekleniyor.** Matematik, motor ve sahne kodu başlamadı (önce görsel).
Klasör şablondan (`studio-kit/kits/sablon-oyun`, `publish/ release/ qa/` hariç) kopyalandı; kit-kur yapılmadı (birleştirme ajanının işi).
`tools/ayar.json`: ad "Genie Loophole", slug `genie-loophole`, sürüm 0.1.0, marka `buns`, port 8830 (aralık 8830–8839).
Şablondan gelen `engine.js`, `math/`, `game/` hâlâ şablonun 5×4 örneği: bu oyunun kuralları değil.

## 1. Tek cümlelik fikir
Tahta, dev pirinç yağ lambasının kesiti açılmış gövdesidir (içi koyu mor kadife); avukat cin lambanın ağzından dumandan
kuyruğuyla yükselip lambanın sağ kenarına yaslanır, kazanan yolu parmağından çıkan turkuaz duman şeridiyle bağlar, ve lambanın
kulpundaki üç dilek mührü (×2 · ×5 · ×10) bir bir yanar.

## 2. Şef K1 kararları (`orkestra/k1-2aralik/K1.md` §1, §5 BG28-A; şef kararı 2 Aralık)
| Konu | Karar |
|---|---|
| Ad | Genie Loophole ("Genie" 3 canlı oyunda: Genie Swap, GENIE'S BAZAAR, Genie Tale; "Loophole" 0; `stake-adlar-2aralik.txt` ile yeniden bakıldı, 0) |
| Mekanik ailesi | **Yol** (son-3 kuralı: Eye Owe You Hat, Roll Model Küme, Vampire Teller Özel), 6×6, 46.656 yol |
| Çarpan | kulptaki 3 dilek mührü ×2/×5/×10 (bonusta ×25/×50/×100); kazanan yol bir mührü yakar, yananlar çarpılır (en çok ×500 ekranda) |
| Bonuslar | ante Rub the Lamp · tek spinlik One Wish · 3-scatter Three Wishes (10 spin, mühürler kalır) · 4-scatter Master Wish (12 spin) · Mystery Lamp · gizli 5-scatter **Unbottled** (cin lambadan çıkar, 6×6 → 6×7, mühürler her spin ×2) |
| Mystery | lamba (BONUS) sembolleri sütun sütun iner, 2 lamba görününce duman koyulaşır, kalan sütunlar yavaşlar; kart/rulet yok |
| Marka | Buns: kalın konturlu cel, düz doygun renk, tek sert gölge, para + kara mizah; RTP %96,69, taban std ≤ 7,5, maks. 5.000× |
| Palet | turkuaz + macenta + pirinç sarısı |
| Riskler (K1) | Aladdin çağrışımı (mavi dev cin yok), Ishtar's Gate bölge yakınlığı (çarşı/kubbe/saray yok), duman şeridi büyük yavaş şerit olmalı |

## 3. K2 ajanı kararları (karar: ajan)
| Karar | Gerekçe |
|---|---|
| Cin: yetişkin, çekici kadın; karamel ten, uzun macenta at kuyruğu pirinç halkadan geçer, yarım ay altın okuma gözlüğü, kulağın arkasında beyaz tüy kalem, turkuaz kısa bolero + göğsü tam örten krem sargı üst, pirinç bilezikler; belden aşağısı turkuaz duman kuyruğu | "avukat-cin" mizahı gözlük + tüy kalem + sözleşme tomarıyla okunur; mavi ten yok (Aladdin); kapakta yetişkin cazibesi (kapak-tiklanma §2), çıplaklık yok |
| Düşük semboller: **düğmeli kadife yastık** harfler (10 mavi, J yeşil, Q mor, K kırmızı, A turuncu), altın biye + tek püskül | temanın malzemesi (lambanın içindeki kadife salon); Eye Owe You'nun mineli kolye harflerinden farklı |
| Yüksek semboller: imzalı sözleşme tomarı (fildişi + macenta mühür), turkuaz kum saati, altın sikke kesesi, macenta mürekkep şişesi + tüy kalem | "dileğin bedeli" esprisi (sözleşme, süre, para, imza); 4 ayrı ana renk ve siluet |
| WILD: pirinç oval çerçevede göz kırpan cin yüzü + macenta "WILD" kurdelesi; BONUS: küçük pirinç lamba + turkuaz duman + kırmızı "BONUS" kurdelesi | WILD/BONUS rozetli; lamba = scatter (K1 Mystery anlatımı) |
| Lambanın yerleşimi: gövde ortada, kulp solda (mühürler kulpta, dikey), ağız sağda; cin sağdan, ağızdan yükselir, sol eliyle tahtayı işaret eder, sağ elinde sözleşme | kulp = çarpan göstergesi tahtanın bir parçası; logo sol üstte kulpun üstüne biner |
| Arka plan: cinin kadife salonu, düz turkuaz duvar (ton ton baklava deseni), iki yanda bağlı macenta perdeler, iki küçük fener, soluk duman kıvrımları; alt %13 koyu mor yastık + koyu ahşap kaide (bar zemini) | sakin, tahtadan parlak; çarşı/saray/kubbe yok |
| Duman şeridi kodla çizilir (yarı saydam, kalın, yavaş; parmaktan tahtaya incelip kalınlaşan şerit) | ORTAK §2.5: titreşen parçacık değil, büyük yavaş hareket |
| Oyunda lambanın ağzı K2 sayfasındakinden daha aşağıya taşınır (sağ alt), cinin kuyruğu ağızdan çıkar | kaynak sayfada ağız sağ üstteydi; tam yükseklikte tahtada cin ekrandan taşardı (`art/k2/tools/dizilim.py`) |
| Lambanın kapak topuzu ekranın üst kenarında kesilir | tahta + çerçeve ≥ %80 Y ve bar zemini için alt %12 boş kalsın diye |

## 4. Ölçüler ve teslim
Hepsi `art/k2/`: `k2-kare.png`, `k2-dizilim.png` (+ `dizilim.json`, `olcum-*.json`), `semboller.png`, `semboller-tahta.png`,
`maskot-tam.png`, `maskot-plan.md`, `kapak-taslak.png`, `kapak-izgara.jpg`, `K2-DENETIM.md`. Kontrol sayfası `orkestra/kanit02/BG28-k2.jpg`.
Kod tarafına geçerken: hücre **84 px**, açıklık 504×504 (x 388–892, y 66–570), çerçeve alt kenarı y 621 (%86,2), bar y ≥ 633.

## 5. Kurallar, modlar, matematik (geçerli kaynak: `math/DURUM.md`, `math/report.json`, `SEF-NOTLARI.md`)
K1'in eski ×2·×5·×10 taban mühürleri **geçersiz** (matematik ajanının kararı, `SEF-NOTLARI.md` 2 Aralık).
- **Tahta:** 6×6, 46.656 yol, 3–6'lı soldan. WILD makara 2–6 (makara başına ≤ 1), BONUS makara başına ≤ 1, her yerde sayılır.
- **Dilek mühürleri** (kulpta üç mühür): her kazanan yol (bir sembolün bütün yolları) sıradaki sönük mührü yakar, en büyük yol önce.
  Spin kazancı = yolların toplamı × yanan mühürlerin çarpımı. Değerler **olaydan** (`seals[].v`) yazılır, sanatta sabit değer yok.
  Taban ×2·×3·×5 (en çok ×30, her spinde söner) · One Wish ×5·×10·×10 yanık (×500) · Three Wishes ×2·×5·×10 (yanan yanık kalır) ·
  Master Wish ×5·×5·×10 · Unbottled ×2·×5·×10 yanık başlar, her spinden önce biri ×2 (mühür en çok ×20, çarpım ×3200'e kadar).
  Three/Master'da 3+ BONUS: +3 spin (en çok 30) ve bütün mühürler ×2.
- **Bonuslar:** 3 BONUS Three Wishes (10 spin) · 4 BONUS Master Wish (12 spin) · 5–6 BONUS gizli **Unbottled** (6×7 tahta,
  117.649 yol, 5 spin, cinin sözleşmesi en az 450× öder; eksikse `contractFloor`).
- **Modlar** (RTP her modda %96,69, maks. 5.000×): Base 1× · Rub the Lamp 2× (`rubthelamp`, aç/kapa ante, bonuslar ~13 kat sık) ·
  One Wish 100× (`onewish`, aç/kapa) · Three Wishes 100× (`threewishes`, alım) · Master Wish 300× (`masterwish`, alım) ·
  Mystery Lamp 300× (`mysterylamp`, aç/kapa): tek satın alma spini, düşen BONUS sayısı sonuç: 3 → Three Wishes %60, 4 → Master Wish
  %32, 5 → Unbottled %8; boş sonuç yok; kart/rulet yok, ortada kazanç levhası yok, ekranda 2 BONUS görünce kalan makaralar yavaşlar.
- **Oynaklık:** Studio taban std 5,858 (≤ 7,5, düşük). Ayrıntılı tablo `math/DURUM.md`.

## 6. Sahne (birleştirme, 2 Aralık 2026)
- Kod: `game/oyun.js` (kabuk nesnesi, kurallar normal + social), `game/sahne-oyun.js` (sahne, olay oynatıcı). Olay → sahne eşlemesi
  `math/OLAYLAR.md` sırasıyla: `wish` mühürler yanar · `reveal` makaralar (lamba sayısı `lamps[]` ile gerilim) · `win` cin parmağından
  her yola duman kurdelesi çizer (sağdan sola), kurdele yaktığı mühre gider, yol toplamı + "×N" damgası sayıma çarpar · `trigger`
  lambalar parlar (Mystery'de tahtada 1, 2, 3… sayılır) · `fsTrigger` kabuğun bonus kartı + emzikten duman perdesi geçişi ·
  `sealUp`/`addSpins` mühür ikiye katlanır · `contractFloor` cin sözleşmeyi imzalar · `fsEnd` toplam kartı arkasında kutlama.
- Unbottled: ikinci tahta (6×7, yalnız bonus sürerken var), lamba dikeyde 7/6 uzar, cin `cikis` oynar.
- Yaşam: perdeler ve fener salınır, iki duman bulutu süzülür, duvarda gezen ışık bandı, lambada pirinç parıltısı, 7–12 sn'de bir
  halıda uyuyan kedi geçer; cin sürekli süzülür (±7 px) ve 4–9 sn'de bir gözlük/sözleşme hareketi yapar.

