# Hyena Overdue (BG38): kitap olayları

Kaynak: `engine.js` (tek kural kaynağı; `game/engine.js` bayt bayt kopyası, tarayıcıda `window.Motor`). Kitap
`{ id, payoutMultiplier, events }`; bütün tutarlar **bahsin 1/100'ü** (1150 = 11,5×). Son olay her zaman `finalWin`.
Tahta `board[c][r]`: c = makara 0..5 (soldan), r = satır 0..4 (0 = üst). Hücre `[c, r]`.

## Sembol kimlikleri
| Kimlik | Ne | Not |
|---|---|---|
| `L1` `L2` `L3` `L4` `L5` | 10 · J · Q · K · A (araba boyası harfler) | haciz merdiveninin alt beş basamağı |
| `H5` `H4` `H3` `H2` `H1` | küvet · gramofon · avize · altın plak · pırlanta tasma (H1 en değerli) | merdivenin üst beş basamağı |
| `WILD` | LATE FEE damgası; makara 2–6, makara başına en çok 1 | `wilds` listesinde çarpanıyla: `[c, r, m, stuck]` |
| `BONUS` | çekici tepe lambası; makara başına en çok 1 | ödemez; açılış spininde sayısı bonusu seçer |
| `TAG` | SEIZED etiketi; yalnız bedava dönüşte, makara başına en çok 1 | ödemez, toplanır |

Haciz merdiveni (`E.REG`, artan değer): `L1 L2 L3 L4 L5 H5 H4 H3 H2 H1`. Seviye L = merdivenin en alttaki L sembolü
makaralardan çekilmiş (o sembol artık düşmez). `reveal.level` o spinde geçerli seviye.

Ödeme (yol başına, 1/100 bahis; 3/4/5/6'lı): L1 20/25/30/40 · L2 20/25/30/40 · L3 20/25/35/45 · L4 25/30/40/50 · L5 25/30/45/55 ·
H5 30/45/55/75 · H4 40/50/70/95 · H3 45/65/80/115 · H2 50/70/100/140 · H1 65/90/125/175.
Yol kazancı `win = pay × waysX`; `waysX` = makaralar boyunca (o makaradaki sembol sayısı + o makaradaki damganın çarpanı) çarpımı.
`ways` çarpansız düz yol sayısı. Spin kazancı `spinWin = raw × rate` (`raw` = yolların toplamı, `rate` = Overdue oranı; ana oyunda 1).

## Olaylar (sırayla)
| type | Alanlar | Ne zaman |
|---|---|---|
| `notice` | `level` (2), `reels` [3 makara, 1..5] | yalnız Final Notice, ilk olay: 10 ve J çekilmiş, bu makaralara damga iner |
| `reveal` | `gameType` basegame/freegame, `board`, `wilds` [[c,r,m,stuck]], `lamps[6]` (0/1), `level`, `mystery` (Mystery Lot açılışında true) | her spinin başı |
| `win` | `paths` [{sym,n,ways,waysX,pay,win,cells}], `raw`, `rate`, `spinWin` | yol varsa, reveal'den hemen sonra |
| `trigger` | `cells`, `count`, `kind` (tow/impound/repo) | açılış spininde 3+ BONUS |
| `fsTrigger` | `kind`, `name`, `cells`, `spins`, `level`, `need` (seviye başına etiket), `maxLevel`, `rate` | bonus başlar |
| `fsSpin` | `n`, `left` | her bedava dönüşün başı |
| `interest` | `stamps` [[c,r,m]] | Impound / Repo King, 2. dönüşten itibaren: yapışkan damgalar +1 büyür (Impound en çok ×3, Repo King ×4) |
| `stick` | `stamps` [[c,r,m]] | Impound / Repo King: o spinde inen yeni damgalar yerine yapışır |
| `seize` | `cells` (TAG hücreleri), `got` (biriken etiket), `need` | spinde SEIZED etiketi indi |
| `seized` | `sym` (çekilen sembol), `level` (yeni seviye), `got` (kalan etiket), `rate` (yeni Overdue oranı) | **ek bonus**: etiketler `need`e ulaştı, en düşük sembol makaralardan çekildi; sonraki spinden geçerli |
| `addSpins` | `cells`, `add` (3 ya da 30 sınırına kadar), `left` | Tow Night / Impound dönüşünde 2+ BONUS |
| `topUp` | `kind` (repo/notice), `from`, `to`, `add` | Repo King toplamı 450×'in, Final Notice 15×'in altında kaldı: fark eklenir |
| `wincap` | `win` 500000 | 5.000×'e ulaşıldı, tur burada biter |
| `fsEnd` | `kind`, `spins`, `win` (bonusun kazancı), `level` (ulaşılan seviye) | bonus biter |
| `finalWin` | `win` | her kitabın son olayı |

Bir bedava dönüşte sıra: `fsSpin` → (`interest`) → `reveal` → (`win`) → (`stick`) → (`seize` → `seized`×k) → (`addSpins`).
Seviye ve oran değişikliği `seized` olayında görünür; o spinin kazancı eski oranla ödenmiştir.

## Bonuslar
| kind | BONUS | Dönüş | Başlangıç seviyesi → en çok | Etiket/seviye | Overdue oranı (seviyeye göre) | Damga |
|---|---|---|---|---|---|---|
| `tow` Tow Night | 3 | 10 | 0 → 3 (10, J, Q çekilir) | 3 | ×5, ×6, ×9, ×13 | ×2/×3, yapışmaz |
| `impound` Impound | 4 | 12 | 0 → 4 (A dışında bütün harfler) | 2 | ×6, ×9, ×14, ×20, ×28 | ×2'den yapışır, her dönüş +1, en çok ×3 |
| `repo` Repo King (gizli) | 5–6 | 10 | 5 (harf yok) → 6 (küvet de çekilir) | 3 | ×6, ×9 | ×2'den yapışır, +1, en çok ×4; en az 450× |

Tow Night ve Impound'da 2+ BONUS +3 dönüş (en çok 30). Repo King'de BONUS yok.

## Modlar
`base` 1× · `latenotice` 2× (Ante) · `finalnotice` 75× (tek spin, en az 15×) · `townight` 100× · `impound` 300× · `mysterylot` 260×
(Mystery: tek spin, makara 1–2 her zaman BONUS, BONUS sayısı sonucu seçer: 3 Tow Night %60 / 4 Impound %32 / 5 Repo King %8; boş yok).
Katmanlı kimlikler: `id = katman × 10.000.000 + n`; `E.katmanlar(mod)`.
