# Chameleon Showcase — olay sözlüğü (kitap = `{ id, payoutMultiplier, events }`)

Kaynak `engine.js`. `game/engine.js` bu dosyayla bayt bayt aynıdır, çünkü `math/run.js` her derlemede kopyalar.
- Bütün tutarlar bahsin 1/100'ü cinsinden tam sayıdır (`150` = 1,5×).
- Bağımsız denetimi `math/verify_rules.js` içindeki `replayRound()` yapar: her kitap kendi olaylarından yeniden oynatılır.
- Olaylar sahnenin oynatacağı sırayla gelir.
- `finalWin` her zaman son olaydır ve `win === payoutMultiplier`.
- Tarayıcıda motor `window.Motor` (`E`), örnek kimlikler `window.OYUN_PAKET` (`game/demo-pack.js`).

## Tahta
- Vitrin 7 sütun × 5 satırdır. Hücre `i = c * 5 + r` (`c` 0–6, `r` 0–4, `r = 0` en üst).
- **Koşu (run):** bir **satırda** (3–7) ya da bir **sütunda** (3–5) yan yana 3+ aynı mücevher.
  - Her koşu ayrı öder; bir hücre hem satır hem sütun koşusunda olabilir.
  - Koşu, en az bir o mücevheri içeren en uzun {mücevher, WILD} dizisidir.
  - Yalnız WILD'lardan oluşan 3+ dizi Crown gibi öder. İki ucuna mücevher değmemelidir.
- `board`: 35 karakterlik dize, **sütun sütun** (`board[c * 5 + r]`). Karakterler (`E.CH`):

  | Kar. | Sembol | Not |
  |---|---|---|
  | `T` `J` `Q` `K` `A` | 10 · J · Q · K · A (yontulmuş taş harfler) | düşükler |
  | `P` | inci kolye | yüksek 4 |
  | `S` | zümrüt bok böceği (scarab) | yüksek 3 |
  | `H` | yakut kalp | yüksek 2 |
  | `C` | taç | yüksek 1, en değerli |
  | `W` | **WILD** (bukalemun başı) | yalnız dilden gelir; düşen sembol olarak yok |
  | `B` | **BONUS sireni** (scatter) | sütun başına en çok 1, koşuya girmez |
  | `D` | **elmas** (üstünde değer) | yalnız base / Inside Job / One Smash açılışında, koşuya girmez |

- Ödeme (`T.pay`, 3/4/5/6/7'li):

  | Sembol | 3'lü | 4'lü | 5'li | 6'lı | 7'li |
  |---|---|---|---|---|---|
  | 10, J | 0,45 | 1,10 | 2,65 | 6,60 | 16,50 |
  | Q | 0,45 | 1,30 | 3,10 | 7,70 | 19,80 |
  | K, A | 0,65 | 1,55 | 3,50 | 8,80 | 22 |
  | P | 1,10 | 2,65 | 6,60 | 17,60 | 44 |
  | S | 1,30 | 3,30 | 8,80 | 22 | 55 |
  | H | 1,75 | 4,40 | 11 | 26,40 | 66 |
  | C | 2,20 | 5,50 | 13,20 | 33 | 88 |

  Koşudaki her WILD koşuyu ×2 yapar; çarpımlar birbiriyle çarpılır. Bonusta zil (bell) her kazancı ayrıca çarpar.

## Olaylar
| type | Alanlar | Ne zaman / sahne |
|---|---|---|
| `reveal` | `gameType` (`basegame`/`freegame`), `board`, `bonus` [[c,r]], `scatters`, `diamonds`? [[c,r,değer]], `anticipation`? [7] (yalnız açılış spini), `held`? [[c,r]] (yapışkan WILD'lar) | Her spinin başı. `anticipation[c] = 1`: o sütundan önce ekranda 2+ siren var, sütun yavaşlar. |
| `tongue` | `wilds` [[c,r]] (hücre sırasıyla), `bell`? `{from,to}` | Taşlar indikten sonra bukalemun 1–3 mücevheri yalar, WILD olur. Lights Out ve Blue Heart'ta WILD yapışır. Crown Room ve Blue Heart'ta her yeni WILD zili bir basamak çalar. |
| `win` | `runs` [{dir:'row'/'col', idx, from, len, sym, pay, wilds, mult, win}], `pays`, `win`, `bell`? | Koşular. Hücreler `E.runCells(run)` → [[c,r]]. `mult = 2^wilds × bell`. |
| `smashStart` | `diamonds` [[c,r,değer]], `left` (3), `level`, `mult` | 6+ elmas: cam kırılır, elmaslar kilitlenir, gerisi boşalır. |
| `smashSpin` | `n`, `add` [[c,r,değer]], `left`, `level`?, `mult`? | Her yeniden dönüş. Yeni elmas sayacı 3'e çeker. Dolan sütun alarmı bir basamak çıkarır (×1,2,3,5,10,15,25,50). |
| `smashEnd` | `count`, `sum`, `level`, `mult`, `win`, `jewel`? | Tur biter, `win = (sum + jewel) × mult`. 35 elmasta Crown Jewel (+1.000×) eklenir. |
| `fsTrigger` | `kind` (`lights`/`crown`/`blue`), `name`, `spins`, `bonus` [[c,r]], `bell`? (crown/blue), `wilds`? + `prize`? (blue) | Bonus açılışı. Blue Heart: 100× ödül, 3 yapışkan WILD, zil ×2. |
| `fsSpin` | `n`, `left` | Her bedava spinin başı. |
| `retrigger` | `add`, `left`, `bonus` | Bedava spinde 2+ siren: +3 spin (toplam en çok 25). |
| `floor` | `from`, `to` | Blue Heart Mystery fiyatının altında kaldıysa fark gösterilerek tamamlanır. |
| `wincap` | `win` (500000) | 5.000× tavanı; tur burada kesilir. |
| `fsEnd` | `kind`, `spins`, `win` | Bonus toplamı (Blue Heart ödülü ve taban dahil). |
| `finalWin` | `win` | Her kitabın son olayı. |

## Sıra
1. Açılış `reveal`.
2. `tongue`? → `win`? → (tavan ise `wincap`).
3. 6+ elmas varsa Smash Round: `smashStart` → `smashSpin`… → `smashEnd` → `wincap`?
4. 3+ siren varsa ve tavan yoksa: `fsTrigger` → [`fsSpin` → `reveal` → `tongue`? → `win`? → `retrigger`?]… → `wincap`? / `floor`? → `fsEnd`.
5. `finalWin`.

Smash Round ile bonus aynı turda olabilir. Önce Smash, sonra bonus oynar.

## Modlar
| mod | fiyat | açılış |
|---|---|---|
| `base` | 1× | normal spin |
| `ante` (Inside Job) | 2× | sirenler daha sık (bonus base 1/170 → ante 1/25, ~6,8× sık) |
| `onesmash` (One Smash) | 70× | 10 elmas, alarm ×2'den başlar, dil yok |
| `lights` (Lights Out) | 29× | 3 siren, elmassız |
| `crown` (Crown Room) | 93× | 4 siren, elmassız |
| `mystery` (Mystery Case) | 109× | 1. ve 2. sütunda siren her zaman; 3/4/5 siren %57/%35/%8 |
