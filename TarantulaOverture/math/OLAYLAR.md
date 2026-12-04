# Tarantula Overture — olay sözlüğü (kitap = `{ id, payoutMultiplier, events }`)

Motor `engine.js` (tarayıcıda `window.Motor`; Aşama B `game/engine.js`'i bayt bayt kopyalar). Tutarlar **yüzde birlik × taban bahis**
(100 = 1×, 2.500.000 = 25.000× = maks.); tutar her zaman taban bahse göredir, mod fiyatına göre değil.
Tahta `board[c][r]`: 7 sütun, 6 satır, `r = 0` en üst satır. Hücre `[c, r]`.

Sembol kimlikleri: `L1 L2 L3 L4 L5` (10 J Q K A, ipek sargılı mücevher harfler), `H5 H4 H3 H2 H1` (lorgnette gözlük, kırmızı gül,
zehir şişesi, opera maskesi, avize; **H1 en değerli**), `W` (örümcekli ağ madalyonu, WILD; yalnız 2–7. sütun, kozanın yerine düşmez),
`S` (koza, BONUS; sütun başına en çok bir, ödemez).

**İpek yolu:** 1. sütunda görünen her sembol, aynı sembol ya da WILD taşıyan komşu hücrelerden (yukarı/aşağı/sol/sağ) bir yol örer; yol
vardığı en uzak sütuna göre öder: 4, 5, 6, 7 (`Motor.T.pay[sym][reach - 4]`). Sembol başına tek yol. Opening Night'ta aynı kural 7. sütundan
sola doğru da okunur (`from: 'R'`, `reach` = sağdan sayılan sütun sayısı).

**Çiy damlaları:** ağın 30 iç düğümü `[i, j]`, `i = 1..5` (i-1 ile i. satır arası), `j = 1..6` (j-1 ile j. sütun arası). Damla, çevresindeki
4 hücreden en az 2'si yolun üstündeyse o yola **katılır**. Ekranda düğüm `x = sütun j'nin sol kenarı`, `y = satır i'nin üst kenarı`.
- Taban oyunu: Kraliçe bazı spinlerde ağı çeker (`pluck`); katılan damlalar **o yolun** kazancını çarpar (×10 ve ×25 = ×250).
- Bedava spin ve One Bite: **Kraliçe Damlası** (`queen`, kemerin ortasındaki tek büyük çarpan) hiç sıfırlanmaz. Katılan her damla önce ona
  **eklenir** (`collect`), sonra spinin bütün yolları × Kraliçe Damlası öder. Yapışkan perdelerde toplanmayan damlalar kalır; büyüyen
  perdelerde her spinden sonra taban değeri kadar büyür (`grow`).

Olaylar kitapta yazıldıkları sırayla oynatılır; **`finalWin` her zaman son olay.**

| Olay | Alanlar | Ne zaman / sahne ne yapar |
|---|---|---|
| `mystery` | `kind` (`none` `duet` `black` `hidden`), `index`, `shares` [0,25 0,33 0,34 0,08] | Yalnız Mystery Cocoon, ilk olay. **Kart yok**, sahne `kind`'a bakmaz: sonucu satın alma spininin `reveal.bonus` sayısı gösterir (2 = boş · 3/4/5 = Duet / Black Opera / Opening Night). **1. ve 2. sütunda her zaman birer koza**; sonucu 3–7. sütunlar belirler |
| `reveal` | `gameType` (`basegame` / `freegame`), `board[c][r]`, `bonus` [[c,r]…], `wilds` [[c,r]…], `drops` [{i,j,v,new}], `pluck`, `queen` | Her spinin başı. Sütunlar soldan sağa iner. `pluck: true` (yalnız taban): Kraliçe ipi çeker, yeni damlalar (`new: true`) ağdan düşüp düğümlere oturur. Bedava spinde `new: false` damlalar önceki spinden kalan yapışkanlar; `queen` o anki Kraliçe Damlası (taban: `null`) |
| `paths` | `paths` [{sym, from 'L'/'R', reach, cells [[c,r]…], pay, drops [[i,j,v]…], mult, win}], `sum` | Kazanç varsa. Her yol için ipek 1. sütundan (ya da 7.den) hücre hücre parlar; katılan damlalar yola akar. Tabanda `mult` = damlaların çarpımı, `win = pay × mult`; bedava spinde `mult = 1` (çarpan Kraliçe'de) |
| `collect` | `drops` [[i,j,v]…], `from`, `queen` | Bedava spin / One Bite, `paths`'ten hemen sonra: katılan damlalar Kraliçe Damlası'na uçar, sayaç `from` → `queen` sayarak büyür (boş liste: sayaç aynı kalır) |
| `spinWin` | `sum`, `queen`, `win`, `paid` | Spinin kazancı: `win = sum × queen` (taban `queen = 1`). `paid` maks. kazançla kesilmiş tutar |
| `grow` | `drops` [[i,j,v]…] | Yalnız Black Opera ve Opening Night, spinin sonunda: ağda kalan her damla taban değeri kadar şişer (yeni değerler) |
| `fsTrigger` | `kind` (`aria` `duet` `finale` `black` `hidden`), `name`, `spins`, `bonus` [[c,r]…], `queen` (başlangıç), `sticky`, `grow`, `both` | Bonus girişi: perde açılır, Kraliçe Damlası `queen` ile yanar. `both`: ipek iki yönden okunur (Opening Night) |
| `fsSpin` | `n`, `left`, `queen` | Her bedava spinin başı (sayaç) |
| `retrigger` | `add` (0–5), `left` | Bedava spinde 3+ koza: +5 spin (toplam en çok 30; `add = 0` sınırda) |
| `overtime` | `total`, `floor` (30.000 = 300×), `extra` | Yalnız Opening Night: spinler bitti ama toplam 300×'in altında; bir spin daha |
| `floorTopUp` | `add`, `total` | Yalnız Opening Night, 200 ek spinden sonra fark eklenir (kurallar için; kitaplarda görülmez) |
| `fsEnd` | `kind`, `spins`, `extra`, `win`, `queen` | Bonus bitişi: toplam ve son Kraliçe Damlası |
| `wincap` | `win` (2.500.000) | 25.000×'e ulaşıldı, tur orada biter |
| `finalWin` | `win` | Turun toplamı = `payoutMultiplier` |

Mod akışları:
- `base` (1×), `ante` (Silk Thread, 3×): bir spin; 3/4/5+ koza → `fsTrigger` duet / black / hidden. Ante yalnız koza sıklığını artırır.
- `bite` (One Bite, 100×): bir spin, koza yok, `queen` 20'den başlar, ağın tamamı çekilir (5–7 damla), en az bir yol her zaman var.
- `aria` / `duet` / `finale` (Three Acts, 100×): 3 kozalı açılış spini (taban kuralı) + o perde. `black` (300×): 4 kozalı açılış + Black Opera.
- `mystery` (300×): `mystery` olayı + açılış spini (2/3/4/5 koza) + varsa bonus.
