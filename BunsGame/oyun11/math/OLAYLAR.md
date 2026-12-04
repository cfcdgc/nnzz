# Rat Knotwork — olay sözlüğü (kitap = `{ id, payoutMultiplier, events }`)

Kaynak: `engine.js` (`game/engine.js` bayt bayt aynı; tarayıcıda `window.Motor` = `window.RatKnotworkEngine`). Bütün tutarlar
**bahsin 1/100'ü** cinsinden tam sayı (`150` = 1,5×). Bağımsız denetimi `math/verify.js` `replay()` yapar (her kitap baştan, her
tumble'la birlikte tahta yeniden kurulup kümeler yeniden bulunur). Olaylar sahnenin oynatacağı sırayla gelir; **`finalWin` her zaman
son olaydır** ve `win === payoutMultiplier`.

## Tahta ve jetonlar
- `board[c][r]`: **7 sütun × 6 satır**, `c = 0` en sol, `r = 0` en üst. Her hücre dolu.
- Jetonlar: `L1` 10 · `L2` J · `L3` Q · `L4` K · `L5` A (düşükler, düşükten yükseğe) · `H4` ganimet çuvalı · `H3` peynir ·
  `H2` kumbara · `H1` yakut yüzük (en değerli) · `W` WILD (kralın tacı; her kümeye katılır, kendi başına ödemez) ·
  `S` BONUS (sarı gözlü logar kapağı; yalnız açılışta düşer, sütun başına en çok bir, ödemez, tumble'da diğerleri gibi aşağı kayar).
- Küme: aynı sembolden **5+ hücre yatay/dikey komşu** (WILD dahil). Ödeme `E.T.pay[sym][k]`, `k` = boy sütunu
  (5, 6, 7, 8–9, 10–12, 13–16, 17+; `E.T.sizeFrom`). Ödeme tablosu ekranı için `E.PAYTABLE`, `E.payOf(sym, n)`.
- **Düğüm (kuyruk düğümü):** içindeki fare sayısı `rats`; çarpan `mult = E.multOf(rats)` = `E.LADDER[rats-1]`
  (1 fare ×1, 2 ×2, 3 ×3, 4 ×5, 5 ×8, 6 ×12, 7 ×20, 8 ×30, 9 ×45, 10 ×65, 11 ×100, 12 ×150, 13 ×250, 14 ×350, 15 ×500, 16 ×750,
  17+ ×1000). Künye `mult`'u yazar; düğümde görünen fare kuklası sayısı sahnenin kararı (4–8 kesme fare yeter, künye gerçek sayıdır).

## Olaylar

| type | Alanlar | Ne zaman / sahne ne yapar |
|---|---|---|
| `mystery` | `kind` (`race`/`court`/`king`), `name`, `bonusCount` (3/4/5) | Yalnız Mystery Grate, **ilk olay**. **Kart yok**: sahne buna bakmaz (`hooks.mystery` çağrılmaz); sonucu ardından gelen satın alma spininin `reveal`'ı gösterir (o spinde düşen BONUS sayısı). Ölçüm araçları için duruyor. |
| `squeak` | `rats`, `mult` | Yalnız Big Squeak, **ilk olay**: kral düğüme `rats` fare bağlar (×20 … ×1000), künye bu çarpanla başlar. Ardından tek spin. |
| `reveal` | `gameType` (`basegame`/`freegame`), `board`, `bonus` `[[c,r]]` (BONUS hücreleri), `bonusCols[7]` (0/1: o sütunda BONUS var mı), `rats`, `mult` (bu açılıştaki düğüm) | Her spinin açılış düşüşü (taban, Gutter Run, satın alma açılışı, Mystery satın alma spini, her bedava spin). Sütunlar soldan sağa iner; **ekranda 2 BONUS göründükten sonra kalan sütunlar yavaşlar** (yalnız `bonusCols`'ta önceki sütunlarda gerçekten 2+ BONUS varsa). |
| `win` | `step` (1'den), `clusters` `[{ sym, n, cells: [[c,r]], pay }]`, `pays` (kümelerin toplamı), `rats`, `mult`, `win` (= `pays × mult`), `spinWin` (bu spinde birikmiş) | Her kazançlı adım. Kümeler parlar, kral pençesiyle kümeleri ızgaradan aşağı sürükler; künye `mult`'u damgalar ("0,25 × 65"). Çarpan **her adımda** o anki düğümle uygulanır. |
| `tumble` | `add` (1; King of the Drains'te 2), `rats` (eklendikten sonra), `mult` (yeni), `drop[7]` (sütun başına yeni jetonlar, **üstten alta**) | Her `win`'den hemen sonra: kazanan hücreler kalkar, **`add` fare düğüme katılır** (fare tırmanıp kuyruğa bağlanır, künye yeni çarpana döner), kalanlar aşağı düşer, `drop` üstten dolar. `drop[c].length` = o sütundan kalkan hücre sayısı. Yeni jetonlarda BONUS (`S`) yoktur. |
| `spinEnd` | `steps`, `win` (spinin toplamı), `rats`, `mult` | Spin bitti (tahtada küme kalmadı). Tabanda düğüm burada dağılır (sonraki spin 1 fareyle başlar); bonuslarda kalır. Maks. kazançla kesilen spinde yok. |
| `fsTrigger` | `kind` (`race`/`court`/`king`), `name`, `spins` (8 / 10 / 6), `bonus` `[[c,r]]`, `rats`, `mult` (bonusun başlangıç düğümü) | 3/4/5+ BONUS'lu açılış spini bittikten sonra. Bonus giriş kartı (kit); her bonusun kendi açılış resmi. |
| `fsSpin` | `n` (1'den), `left` (bundan sonra kalan), `add` (Sewer Court'ta 1, diğerlerinde 0), `rats`, `mult` | Her bedava spinden önce. Sewer Court'ta **her spinden önce bir fare düğüme katılır** (`add` 1; künye bir basamak çıkar). |
| `retrigger` | `add` (Rat Race / Sewer Court +3, King +2; tavan 30 spin), `bonus` `[[c,r]]`, `left` | Bedava spinde 3+ BONUS; `+N SPINS` sayaca uçar. |
| `floor` | `from` (bonusun kendi kazancı), `to` (300×'e tamamlanmış kazanç) | Yalnız King of the Drains, bonus bitince kazanç tabanın altındaysa: "the King never leaves with less than 300×" (kurallarda yazılı; ölçümde çok seyrek, `report.json` → `bonuses.king.floorShare`). |
| `wincap` | `win` (500000) | Toplam 5.000×'e ulaştı; tur orada kesilir (ardından bonus içindeyse yalnız `fsEnd`, sonra `finalWin`). |
| `fsEnd` | `kind`, `spins` (oynanan), `win` (bonusun kazancı; taban ya da maks. kazanç kesmesi dahil), `rats`, `mult` (son düğüm) | Bonus bitti. Toplam ekranı. |
| `finalWin` | `win` | Her kitabın son olayı. |

## Tur akışları
- **Taban / Gutter Run (ante):** `reveal` → (`win` → `tumble`)… → `win`? → `spinEnd` → [3+ BONUS: `fsTrigger` → bonus] → `finalWin`.
  Düğüm her spin 1 fareyle (×1) başlar: 1. adım ×1, 2. adım ×2, 3. ×3, 4. ×5 …
- **Big Squeak (tek spin):** `squeak` → `reveal` (BONUS yok; açılışta **en az bir küme garanti**) → (`win` → `tumble`)… → `spinEnd` → `finalWin`.
  Her alım öder.
- **Rat Race / Sewer Court alımı:** açılış `reveal` tam 3 / 4 BONUS'la (taban gibi öder) → `spinEnd` → `fsTrigger` → bonus.
- **Mystery Grate:** `mystery` → satın alma spini `reveal` (3, 4 ya da 5 BONUS; kart yok; **1. ve 2. sütunda hep birer BONUS**,
  `bonusCols[0]` = `bonusCols[1]` = 1, kalanlar 3.–7. sütunlarda; sahip kuralı 2 Ara 2026) → `spinEnd` → `fsTrigger` (`kind` = BONUS sayısı) → bonus.
- **Bedava spin:** `fsSpin` → `reveal` → (`win` → `tumble`)… → `spinEnd` → `retrigger`? . Bonus sonunda (`floor`?) → `fsEnd`.

## Bonuslar (kural farkı)
| Bonus | Giriş | Spin | Düğüm başlangıcı | Kural |
|---|---|---|---|---|
| **Rat Race** | 3 BONUS / alım 100× | 8 (+3) | 8 fare, ×30 | Düğüm bonus boyunca dağılmaz; her tumble +1 fare. |
| **Sewer Court** | 4 BONUS / alım 300× | 10 (+3) | 4 fare, ×5 | Her bedava spinden **önce** +1 fare (kazanmasa da), her tumble +1 fare. |
| **King of the Drains** (gizli, satılmaz) | 5+ BONUS / Mystery | 6 (+2) | 8 fare, ×30 | Her tumble **+2 fare**; her bedava spinin açılışında en az bir küme; bonus en az 300× öder. |
| **Big Squeak** | alım 100× | tek spin | gizli: 8–17 fare (×30 … ×1000) | Açılışta küme garanti; zincir boyunca her tumble +1 fare. |
| **Mystery Grate** | alım 300× | — | — | 3 / 4 / 5 BONUS = Rat Race %68,4 / Sewer Court %26,8 / King of the Drains %4,8 (boş yok; paylar `E.T.mystery`, yayın tablosunda birebir). |

Sayılar (RTP, sıklık, ortalama) yalnız `math/report.json`'dan; kurallar ekranı `game/demo-pack.js` → `window.OYUN_PAKET.report`'u okur.
