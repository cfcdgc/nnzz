# Bonelegs — kitap olayları (`engine.js` → `playRound(mode, id)`)

Sahne ajanı için. Tek kural kaynağı `engine.js` (kökte ve `game/engine.js` olarak bayt bayt aynı; tarayıcıda
`window.BonelegsEngine`). Kitap: `{ id, payoutMultiplier, events }`. **Bütün tutarlar bahsin yüzde biri** cinsinden tam
sayıdır (125 = 1,25×; 1.000.000 = 10.000×). Tutar her zaman **taban bahse** göredir (mod fiyatına göre değil).

## Tahta ve simgeler
`board[c][r]`: `c` = sütun 0..4 (soldan sağa), `r` = satır 0..4 (üstten alta). Hücre adresi her yerde `[c, r]`.

| simge | anlam |
|---|---|
| `L1`..`L5` | 10, J, Q, K, A (düşükten yükseğe) |
| `H5` `H4` `H3` `H2` `H1` | kaz, kazan, altın yumurta, matruşka, kedi (H1 en değerli) |
| `W` | havan (WILD): **indiği** hücre. Uçuştan sonra o hücre de `We` olur |
| `We` | kor izi (WILD). `reveal` tahtasında yalnızca Scorched Trail'de (önceki dönüşlerden kalan izler) görünür |
| `S` | BONUS (scatter), sütun başına en çok bir |
| `X` | STOMP, spin başına en çok bir |

Hatlar: `line` 0..4 = satırlar (üstten alta, hücreler soldan sağa), `line` 5..9 = sütunlar (soldan sağa, hücreler üstten
alta). Bir kazanç satırı `{ line, sym, n, start, pay }`: `start` hattaki ilk hücrenin sırası (0..2), `n` uzunluk (3..5).
Hücreleri `engine.lineCells(l)` verir (`[[c, r], ...]`). Yalnızca WILD'dan oluşan dizi `sym: "H1"` olarak gelir.

Fenerler: `lanterns` 6 sayılık dizi. **0, 1, 2 = sol çit (üstten alta), 3, 4, 5 = sağ çit (üstten alta).** 0 = sönük;
yanıkken değeri merdivenden biri: 2, 3, 5, 10, 25, 50, 100, 250, 500. `total` = yanan fenerlerin **toplamı** (hiçbiri
yanmıyorsa 1): spinin bütün kazancını çarpan sayı, çatı penceresinde gösterilir.

## Olaylar (kitaptaki sırayla)

| type | alanlar | ne zaman |
|---|---|---|
| `mystery` | `kind` (`none`/`turn`/`scorch`/`rider`), `index` (0..3) | yalnızca `mystery` modunda, **ilk olay**; v1.1.0'dan beri sahne bunu göstermez (kart yok), sonucu açılış spininin `S` sayısı söyler |
| `reveal` | `gameType` (`basegame`/`freegame`), `board` (5×5, havanlar `W`), `lanterns` (spin **başındaki** durum) | her spinde, makaralar durduğunda. Ana oyunda `lanterns` hep altı sıfırdır (her spinde söner) |
| `mortar` | `c`, `r` (indiği hücre), `dir` (`L` sola, `R` sağa, `B` iki yöne), `cells` (yanan hücreler, **uçuş sırasıyla**: önce indiği hücre, sonra sola doğru, sonra sağa doğru), `exits` (her çıkış yanı için bir kayıt), `lanterns`, `total` (uçuştan **sonraki** durum) | her havan için bir tane; **üst satırdaki önce** |
| `stomp` | `cell` (`X`'in hücresi), `ups` (fener değişiklikleri), `lanterns`, `total` | tahtada `X` varsa, bütün havanlardan **sonra** |
| `win` | `lines`, `base` (çarpansız toplam), `mult` (= o anki `total`), `spinWin` (= `base × mult`) | spin ödüyorsa. Ödemiyorsa bu olay **yoktur** (fener yanmış olsa bile: "×N — no win") |
| `trigger` | `kind` (`turn`/`scorch`/`rider`), `cells` (BONUS hücreleri) | bonus kazanıldı (satın alınan bonusta açılış spininden sonra) |
| `fsTrigger` | `kind` (`turn`/`scorch`/`rider`/`ride`), `spins`, `lanterns` (başlangıç), `total`, `sticky` (izler kalır mı), `both` (çift yön mü) | bonus başlar. `ride` (Wild Ride) modunda **ilk olay** budur, öncesinde `trigger` yok |
| `fsSpin` | `n` (kaçıncı dönüş, 1'den), `left` (bundan sonra kalan) | her bedava dönüşten önce; hemen ardından `reveal` gelir |
| `addSpins` | `add` (0..4), `cells`, `left` | bedava dönüşte 3+ BONUS: +4 dönüş (bonus toplamı en çok 24 dönüş; tavanda `add` 0 olabilir) |
| `wincap` | `win` (1000000) | 10.000× doldu: tur burada biter (ardından varsa `fsEnd`, sonra `finalWin`) |
| `fsEnd` | `kind`, `win` (bonusun toplamı), `spins` (oynanan), `lanterns`, `total` | bonus biter |
| `finalWin` | `win` | **her kitabın son olayı**; `payoutMultiplier` ile aynı |

`exits[i]` ve `ups[i]` kaydı: `{ side? (`L`/`R`), lantern (0..5), action, from, to }`.
`action`: `light` = sönük fener yandı (`from` 0, `to` yeni değer) · `step` = yanan fener bir basamak çıktı ·
`max` = fener zaten ×500'de, değişmedi (alevi bir kez harla, değer aynı).

## Bir spinin sahnelenmesi
1. `reveal`: tahta iner. Ana oyunda fenerler ve izler bu anda sönmüş olmalı.
2. Her `mortar`: havan `[c, r]`'de bekler, `dir` yönünde uçar; `cells` sırasıyla `We` olur. **BONUS ve STOMP yanmaz**
   (havan üstlerinden geçer; o hücreler `cells` içinde yoktur). Scorched Trail'de önceden `We` olan hücreler de `cells`
   içinde yoktur. Çıkışta `exits`'teki fener yanar ya da basamak çıkar; çatı penceresine `total` yazılır.
3. `stomp`: kulübe tepinir; `ups`'taki her fener değişir. Hiç fener yanmıyorsa tek bir fener ×2'de yanar.
4. `win` varsa: diziler çizilir, `base` çarpansız sayılır, sonra **bir kez** `base × mult = spinWin`.
5. Scorched Trail'de (`sticky: true`) spin sonundaki bütün `We` hücreleri sonraki dönüşlerin `reveal` tahtasında `We`
   olarak durur.

Beklenti (gerilim) için motor alan vermez: yalnızca görünen duruma bak (iki sütunda `S` durduysa ve duracak sütun kaldıysa).

## Modlar (`engine.MODES`)
| mod | fiyat | kitabın biçimi |
|---|---:|---|
| `base` | 1× | bir ana oyun spini; 3/4/5 `S` → `trigger` + bonus |
| `ante` | 3× | `base` ile aynı kurallar, `S` daha sık |
| `ride` | 100× | **Wild Ride**: `fsTrigger(kind ride, spins 1)` → `fsSpin` → tek `reveal` (3–5 havan, ayrı satırlarda, her iz ≥ 3 hücre, `S` yok) → `fsEnd` |
| `turn` | 100× | açılış spini (3 `S`; havan ve STOMP yok) → `trigger` → **Turn, Hut, Turn** |
| `scorch` | 300× | açılış spini (4 `S`) → `trigger` → **Scorched Trail** |
| `mystery` | 300× | `mystery` → `none`: tek ana oyun spini, 0–2 `S` ana oyunun doğal olasılığıyla (v1.1.0; önce hiç `S` yoktu) · diğerleri: açılış spini (3/4/5 `S`) → `trigger` → bonus |

Bonuslar: **Turn, Hut, Turn** 8 dönüş, fenerler sönmez · **Scorched Trail** 8 dönüş, iki fener ×5'te yanık başlar
(`lanterns` `[5,0,0,5,0,0]`), fenerler sönmez, izler kalır, ilk dönüşte bir havan kesin · **Black Rider's Hour** (gizli)
10 dönüş, altı fener ×2'de yanık başlar, her dönüşte en az bir havan, havanlar iki yöne uçar (`dir: "B"`, iki `exits`).

Kimlikler katmanlıdır: `engine.STEP` = 10.000.000; `base`/`ante`'de 1.. = bonussuz, 10.000.001.. = 3 `S`,
20.000.001.. = 4 `S`, 30.000.001.. = 5 `S`; `mystery`'de aynı sırayla boş / turn / scorch / rider. Yayınlanan kimlikler
ve ağırlıkları `publish/lookUpTable_<mod>_0.csv` içinde; test için hazır kimlikler `math/ornek-turlar.json`,
tarayıcı örneklemi `game/demo-pack.js` (`window.BONELEGS_PACK`).

## Örnek tur — `playRound('base', 17)` (1,25×)
```json
{"id":17,"payoutMultiplier":125,"events":[
 {"type":"reveal","gameType":"basegame","board":[["L2","L1","L5","H2","L5"],["L1","L4","H2","L1","L5"],["H2","W","L4","L3","L2"],["L2","L1","L4","H5","L2"],["L5","L1","L2","H4","X"]],"lanterns":[0,0,0,0,0,0]},
 {"type":"mortar","c":2,"r":1,"dir":"L","cells":[[2,1],[1,1],[0,1]],"exits":[{"side":"L","lantern":0,"action":"light","from":0,"to":3}],"lanterns":[3,0,0,0,0,0],"total":3},
 {"type":"stomp","cell":[4,4],"ups":[{"lantern":0,"action":"step","from":3,"to":5}],"lanterns":[5,0,0,0,0,0],"total":5},
 {"type":"win","lines":[{"line":1,"sym":"L1","n":5,"start":0,"pay":25}],"base":25,"mult":5,"spinWin":125},
 {"type":"finalWin","win":125}]}
```
Okunuşu: havan 3. sütun 2. satıra iner, sola uçar, üç hücreyi yakar, sol üst feneri ×3'te yakar. Sağ alttaki STOMP
feneri ×5'e çıkarır. 2. satır `We We We L1 L1` = beşli "10" (0,25×) × 5 = 1,25×.
(Bu örnek motor değişirse eskir; güncel örnekler `math/ornek-turlar.json`.)
