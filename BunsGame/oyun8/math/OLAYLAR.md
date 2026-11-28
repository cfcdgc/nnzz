# Vampire Teller — olay sözlüğü (kitap = `{ id, payoutMultiplier, events }`)

Kaynak: `engine.js` (`game/engine.js` bayt bayt aynı). Bütün tutarlar **bahsin 1/100'ü** cinsinden tam sayı (`150` = 1,5×).
Bağımsız denetimi `math/verify.js` `replay()` yapar (her kitap baştan oynatılır). Olaylar sahnenin oynatacağı sırayla gelir;
**`finalWin` her zaman son olaydır** ve `win === payoutMultiplier`.

## Tahta ve hücre jetonları
- `board[c][r]`: 5 sütun × 4 satır, `r = 0` en üst. Her hücre dolu.
- `C<v>` **kan sikkesi**, değeri `v` (1/100 bahis; `C50` = 0,5×). Değerler: `engine.js` `T.coinV` (0,1×–100×).
- `G<n>` **altın kadeh**: göbeğe `+n` (`G1`, `G2`, `G5`, `G10`, `G25`, `G50`).
- `M` **BONUS ay** (scatter): yalnız taban türü açılışta, makara başına en çok bir tane.
- Boş nesneler (ödemez, yarasa tiksinir): `GAR` sarımsak, `STK` tahta kazık, `HOL` kutsal su, `MIR` yansımasız ayna.
- Sahne sembol tanımı adları: `E.symbolOf(jeton)` → `COIN | GOBLET | MOON | GAR | STK | HOL | MIR`; değer `E.valueOf(jeton)`.

## Olaylar

| type | Alanlar | Ne zaman / sahne ne yapar |
|---|---|---|
| `mystery` | `pick` (`shift`/`compound`/`blood`), `name` | Yalnız Mystery Donor modunda, **ilk olay**. Kit kartı (`oyun.mystery.sonuclar`) bu sonuçta durur. |
| `reveal` | `gameType` (`basegame`/`freegame`), `board`, `belly` (bu açılıştan önceki göbek), `anticipation[5]` (yalnız taban türü: önceki makaralarda 2+ ay varsa 1), `sticky` (yalnız Compound Interest / Blood Moon: önceki spinden kalan yapışkan sikke hücreleri `[[c,r]]`; bunlar yeniden düşmez) | Her açılış (taban spin, satın alımın açılış spini, her bedava spin). |
| `gobletAdd` | `c`, `r`, `add`, `belly` (ekledikten sonra) | Açılışta ya da yeniden dönüşte düşen her kadeh için, sütun sütun. Kadeh devrilir, akış göbeğe gider, etiket `belly`'yi damgalar. |
| `holdStart` | `coins` `[{c,r,v}]`, `belly`, `lives` (3) | Açılışta 3+ sikke varsa (taban, Night Rate, satın alım açılışı, Midnight Snack, Night Shift spinleri). Sikkeler buz halkasıyla kilitlenir, 3 kan damlası lambası yanar. |
| `respin` | `n` (1'den), `cells` `[{c,r,s}]` (yalnız açık hücreler ve yeni jetonları), `lives` (bu dönüşten **sonra**) | Kilitsiz hücreler (sikke, kadeh, ay olmayan) yeniden döner. Yeni sikke geldiyse `lives` 3'e döner, gelmediyse 1 azalır. |
| `lock` | `cells` `[{c,r,v}]`, `lives` (3) | `respin`'den hemen sonra, yeni sikke düştüyse: buz halkası "çıt", lambalar yeniden yanar. |
| `fullBoard` | `from`, `belly` (= `from` × 2) | Tut-ve-çevir tahtayı doldurdu (boş hücre kalmadı): **göbek ikiye katlanır**. Night Shift'te katlanan göbek bonus boyunca kalır. |
| `holdEnd` | `respins`, `full`, `coins` (sayı), `belly` | Sayaç 0'a indi ya da tahta doldu. |
| `drink` | `coins` `[{c,r,v}]` (tahtadaki **bütün** sikkeler), `sum`, `belly`, `win` (= `sum × belly`) | Spin başına en çok bir kez, ödeme anı: yarasa pipeti sikkeden sikkeye uzatır, `sum` göbeğe akar, göbek `belly` ile çarpar. Sikke yoksa olay yok. |
| `fsTrigger` | `kind` (`shift`/`compound`/`blood`), `name`, `spins` (10), `moons` `[[c,r]]` | 3/4/5 ay; taban spininin içmesinden sonra. Bonus giriş kartı (kit). |
| `fsSpin` | `n`, `left`, `belly` (bu spinin başlangıç göbeği) | Her bedava spinden önce. Compound Interest'te göbek her spinde ×1'e döner (`belly` 1), Night Shift ve Blood Moon'da sürer. |
| `wincap` | `win` (500000) | Toplam 5.000×'e ulaştı; tur orada kesilir (ardından yalnız `fsEnd` ve `finalWin`). |
| `fsEnd` | `kind`, `spins` (oynanan), `win` (bonusun kazancı), `belly` (son göbek) | Bonus bitti (10 spin ya da maks. kazanç). |
| `finalWin` | `win` | Her kitabın son olayı. |

## Tur akışları
- **Taban / Night Rate:** `reveal` → (`gobletAdd`…) → [3+ sikke: `holdStart` → (`respin` → `lock`? → `gobletAdd`…)… → `fullBoard`? → `holdEnd`] →
  `drink` (sikke varsa) → [3+ ay: `fsTrigger` → bonus] → `finalWin`. Göbek her turda ×1'den başlar.
- **Midnight Snack:** `reveal` (6–8 sikke, ay yok, `belly` 3) → `gobletAdd`… → hold → `drink` → `finalWin`. Her alım öder.
- **Night Shift / Compound Interest satın alımı:** açılış `reveal` tam 3 / 4 ayla (sikkeleri taban gibi öder) → `fsTrigger` → bonus.
- **Mystery Donor:** `mystery` → açılış `reveal` (3/4/5 ay) → `fsTrigger` → bonus.
- **Night Shift spini:** `fsSpin` → `reveal` → `gobletAdd`… → [3+ sikke: hold] → `drink`.
- **Compound Interest / Blood Moon spini:** `fsSpin` → `reveal` (`sticky` hücreler yerinde) → `gobletAdd`… → `drink` (bütün sikkeler; hold yok).
  Kadehler spin sonunda boşalır ve kaybolur; sikkeler kalır.
- Her bedava spin en az bir sikke gösterir (açılışta hiç sikke yoksa açık hücrelerden biri sikkeye döner: "yarasa aç kalmaz").
