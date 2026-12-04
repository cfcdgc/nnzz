# Ogre Tenderizer — olay sözlüğü (kitap = `{ id, payoutMultiplier, events }`)

Motor `engine.js` (tarayıcıda `window.Motor`; `game/engine.js` bayt bayt aynı, `math/run.js` kopyalar). Tutarlar **yüzde birlik × taban
bahis** (100 = 1×, 2.500.000 = 25.000× = maks.); tutar her zaman taban bahse göredir, mod fiyatına göre değil.
Tahta `board[c][r]`: 6 sütun (et rayının 6 askı zinciri), `r = 0` en üst satır; satır sayısı `rows` (5; Ogre's Banquet 6). Hücre `[c, r]`.

Sembol kimlikleri: `L1 L2 L3 L4 L5` (10 J Q K A), `H4 H3 H2 H1` (tütsü fıçısı, tütsülenmiş kaz, sosis kangalı, jambon; **H1 en değerli**),
`W` (satır = CLEAVER, WILD; yalnız 2–6. sütunda, değeri ×2/×3/×5/×10, Banquet'te ×25 de), `S` (pirinç terazi ağırlığı = BONUS; sütun başına
en çok bir, ödemez, satırın altına düşmez). **PRIME CUT** ayrı sembol değildir: bedava spinde ödeyen bir sembolün üstüne binen işarettir
(`reveal.cuts`), `W`/`S` üstüne düşmez. Tabanda ve One Chop'ta prime cut yok.
Hatlar: `Motor.LINES[line]` = 6 sütundaki satır; 0–29 rayda (6×5), 30–39 yalnız Ogre's Banquet'te (6×6, 6. satıra değer).
Ödeme `Motor.T.pay[sym][n - 3]` (3, 4, 5, 6'lı, soldan). Terazi seviyeleri `Motor.LEVELS`:

| seviye (`level`) | 0 Scraps | 1 Light | 2 Heavy | 3 Monster | 4 Banquet | 5 Feast |
|---|---|---|---|---|---|---|
| çarpan (`levelMult`) | ×1 | ×2 | ×3 | ×5 | ×10 | ×25 |
| gereken ağırlık (`need`) | 0 | 4 | 9 | 15 | 22 | 30 |
| raydan kalkan harf (`removes`) | — | 10 (`L1`) | J (`L2`) | Q (`L3`) | K (`L4`) | — |

Her seviye: +3 bedava spin (toplam 40'ı geçmez), spinin hat toplamı seviyeyle çarpılır, en düşük harf bonusun sonuna kadar raydan kalkar.
Seviye hiç düşmez. Bonuslar: Market Day Scraps'ten (ağırlık 0), Butcher's Dozen Heavy'den (ağırlık 9; 10 ve J yok), Ogre's Banquet
Banquet'ten (ağırlık 22; 10 J Q K yok). Feast ×25 her bonusta 30 ağırlıkta açılır.

Olaylar kitapta yazıldıkları sırayla oynatılır; **`finalWin` her zaman son olay.** Bir spinin sırası:
`fsSpin` (bonusta) → `reveal` → (`scaleJump`, yalnız One Chop) → (`weighIn` → `levelUp`…) → (`lines` → `spinWin`) → (`retrigger`).

| Olay | Alanlar | Ne zaman / sahne ne yapar |
|---|---|---|
| `mystery` | `kind` (`none` `market` `dozen` `banquet`), `index`, `shares` [0,25 0,33 0,34 0,08] | Yalnız Mystery Cut, ilk olay. **Kart yok**: sahne `kind`'a bakmaz, sonucu satın alma spininin `reveal.bonus` sayısı gösterir (2 = boş · 3/4/5 = Market Day / Butcher's Dozen / Ogre's Banquet). **1. ve 2. sütunda her zaman birer BONUS** (boş dahil); sonucu 3–6. sütuna düşen BONUS belirler |
| `reveal` | `gameType` (`basegame`/`freegame`), `rows`, `board`, `cleavers` [{`c`,`r`,`mult`}], `sticky` [{`c`,`r`,`mult`}], `bonus` [[c,r]…], `bonusCols` [6 × 0/1], `cuts` [[c,r]…], `level`, `levelMult` | Her spinin açılışı. `cleavers` = ogrenin **bu spin** kancalara sapladığı satırlar (`board`'da `W`). `sticky` = Butcher's Dozen'da önceki spinlerden kalan satırlar (yerinde, değeriyle; en çok 4). `cuts` = prime cut işaretli hücreler (sıralı). `bonusCols[c]`: sahne "2 BONUS görününce kalan sütunlar yavaşlar"ı yalnız buna göre yapar. `level` = spin başındaki terazi seviyesi; tahtadaki harfler bu seviyenin kalan harfleridir |
| `scaleJump` | `level` (1–5), `name`, `mult` | Yalnız One Chop, `reveal`'dan hemen sonra: ogre tek atışta teraziye vurur, ibre seviyeye fırlar (Light %20 · Heavy %30 · Monster %30 · Banquet %15 · Feast %5, doğal oran; yayında eğme ile az oynar). Spinin hat toplamı bu çarpanla çarpılır |
| `weighIn` | `cuts`, `weight`, `level` | Bonusta prime cut varsa, hatlardan **önce**: ogre işaretli parçaları kesip teraziye atar; `weight` = yeni toplam ağırlık, `level` = atıştan önceki seviye. İbre `weight`'e kadar döner |
| `levelUp` | `level`, `name`, `mult`, `add`, `removed`, `weight` | Ağırlığın geçtiği her eşik için bir tane (bir atışta iki seviye olabilir). `add` = eklenen spin (3; 40 sınırına gelince 0–2), `removed` = raydan kalkan harf (`L1`…`L4`, Feast'te `null`): o harf sonraki spinlerde gelmez. Sahne: terazi kefesi iner, seviye tabelası değişir, harf kancadan düşer, "+3 SPINS" sayaca uçar |
| `lines` | `lines` [{ `line`, `sym`, `n`, `cells` [[c,r]…], `pay`, `cleaver`, `win` }], `sum` | Spinin kazanan hatları (hat numarası sırasıyla). `cleaver` = hattaki satırların **çarpımı** (×1 = satırsız), `win = pay × cleaver`. `sum` = hatların toplamı (terazi çarpanı öncesi). Sahne: ogre kazanan hattı satırla boydan boya keser |
| `spinWin` | `sum`, `level`, `levelMult`, `win`, `paid` | `lines`'tan hemen sonra: terazi hat toplamını çarpar. `win = sum × levelMult`; `paid` = maks. kazançla kırpılmış hali. Ekrandaki büyük çarpan: `levelMult` (ve hattaki `cleaver`). Kazançsız spinde `lines`/`spinWin` yok |
| `fsTrigger` | `kind` (`market` `dozen` `banquet`), `name`, `spins`, `bonus` [[c,r]…], `level`, `levelName`, `levelMult`, `weight`, `top` (5), `removed` [harfler], `sticky` (true/false), `rows`, `lines` | Bonus girişi. Market Day 10 spin Scraps · Butcher's Dozen 13 spin Heavy, satırlar yapışkan · Ogre's Banquet 15 spin Banquet. `removed` = baştan rayda olmayan harfler |
| `expand` | `from` 5, `to` 6, `lines` 40 | Yalnız Ogre's Banquet, `fsTrigger`'dan hemen sonra: raya altıncı kanca sırası iner, 6×6, 40 hat. Sonraki `reveal` 6 satırla gelir |
| `fsSpin` | `n`, `left`, `rows`, `level`, `weight` | Her bedava spinin başı (`n` = kaçıncı, `left` = bundan sonra kalan) |
| `retrigger` | `add`, `left` | Bedava spinde 3+ BONUS: +5 spin (40 sınırına kadar; `add` 0 olabilir) |
| `overtime` | `total`, `floor` 30000, `extra` | Yalnız Ogre's Banquet: spinler bitti, toplam 300×'in altında → bir spin daha (`extra` = kaçıncı ek spin) |
| `floorTopUp` | `add`, `total` | 200 ek spinden sonra fark eklenir (kural; kitaplarda hiç olmaz) |
| `wincap` | `win` 2500000 | 25.000×'e ulaşıldı; tur burada biter |
| `fsEnd` | `kind`, `spins`, `extra`, `win`, `level`, `weight`, `rows` | Bonus sonu (toplam kartı). `win` = bonusun toplamı |
| `finalWin` | `win` | Her kitabın son olayı = `payoutMultiplier` |

Notlar:
- Satın alma (Market Day / Butcher's Dozen) ve Mystery'nin açılış spini `basegame` spinidir: o spinin hatları da öder.
- One Chop tek `basegame` spinidir: BONUS yok, tam 3 satır, her zaman en az bir kazanan hat (`lines` hep var).
- Maks. kazanç bonusun ortasında gelirse `spinWin.paid` kırpılır, ardından `wincap`, sonra `fsEnd` (`win` = kırpılmış toplam) ve `finalWin`.
