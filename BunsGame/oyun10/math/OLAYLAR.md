# Octopus Underhand — olay sözlüğü (kitap = `{ id, payoutMultiplier, events }`)

Kaynak: `engine.js` (`game/engine.js` bayt bayt aynı; `math/run.js` her derlemede kopyalar). Bütün tutarlar **bahsin 1/100'ü**
cinsinden tam sayı (`150` = 1,5×). Bağımsız denetimi `math/verify_rules.js` `replayRound()` yapar (her kitap olaylarından
yeniden oynatılır). Olaylar sahnenin oynatacağı sırayla gelir; **`finalWin` her zaman son olaydır** ve `win === payoutMultiplier`.
Tarayıcıda motor `window.Motor` (`E`), örnek kimlikler `window.OYUN_PAKET` (`game/demo-pack.js`).

## Tahta
- 7 makara × 5 satır, 25 sabit hat, soldan sağa, 1. makaradan 3+ aynı sembol. Hücre `i = c * 5 + r` (`c` 0–6 makara, `r` 0–4,
  `r = 0` en üst).
- `board`: 35 karakterlik dize, **sütun sütun** (`board[c * 5 + r]`). Karakterler (`E.CH`):
  | Kar. | Sembol | Sahne |
  |---|---|---|
  | `T` `J` `Q` `K` `A` | düşükler 10 · J · Q · K · A (lake fiş harfler) | `A` harf sembolüdür, as WILD değil |
  | `C` | fiş kulesi (yüksek 4) | |
  | `G` | gümüş derringer (yüksek 3) | |
  | `R` | para tomarı (yüksek 2) | |
  | `P` | istiridye + inci (yüksek 1, en değerli) | |
  | `W` | **as WILD** (maça ası kartı, üstünde ×N) | yalnız yenden gelir; makarada doğal WILD yok |
  | `S` | **BONUS zarı** (scatter) | makara başına en çok 1, hatları keser |
- Hatlar `E.LINES[k]` (her makaradaki satır). Hattın kazanan koşusu `E.lineCells(line, count)` → `[[c, r], ...]`.
- Ödeme tablosu `E.T.pay[sym]` = 3/4/5/6/7'li ödeme (1/100 bahis, toplam bahsin payı).

## As (yen hilesi) kuralı
Taşlar indikten sonra krupiye 0–3 as kaydırır (Ace Up'ta 10, All Eight Arms'ta 8). Kaç tane, hangi hücre (2–6. makaralarda boş
hücre: zar ve mevcut as değil) ve asın üstündeki çarpan **kendi tablolarından** gelir, tahtaya bakmaz. As her ödeyen sembolün
yerine geçer. Kazanan hat, koşusundaki asların **çarpımı** ile ödenir (`mult`); assız hat ×1.

## Olaylar

| type | Alanlar | Ne zaman / sahne ne yapar |
|---|---|---|
| `reveal` | `gameType` (`basegame` açılış spini / `freegame`), `board` (35 kar.; **asların altındaki sembol**, kalıcı as hücresi `W`), `bonus` `[[c,r]]` (zarlar), `scatters` (zar sayısı), `anticipation[7]` (yalnız açılış spini: önceki makaralarda **ekranda 2+ zar** varsa 1 → o makara yavaşlar), `held` `[[c,r,mult]]` (yalnız Riverboat Night / Stacked Deck: masada kalan aslar) | Her spin. Makaralar durur; `held` aslar yerinde durur, makara onları döndürmez. |
| `sleeve` | `aces` `[{ c, r, mult, line, wins, doubles? }]` | Spin başına en çok bir kez, `reveal`'dan hemen sonra. Ahtapot sağ raydan **`line` hattı boyunca** kol uzatır (kazanan hat yoksa asın kendi satırı; `wins` false), yeninden as kaydırır, kart sırtından çevrilip WILD ×`mult` olur. `doubles` `[[c,r,yeniMult]]`: yalnız Stacked Deck, bu asın komşusu olan aslar ikiye katlanır (en çok ×8). |
| `win` | `lines` `[{ line, sym, count, pay, mult, win, aces: [[c,r]] }]`, `pays` (çarpansız toplam), `win` (spinin kazancı) | Hat kazancı varsa. `win = pay × mult`; `aces` koşudaki as hücreleri (çarpımı veren). Küçük taban × çarpan burada okunur. |
| `fsTrigger` | `kind` (`river` / `arms` / `stacked`), `name` (`Riverboat Night` / `All Eight Arms` / `Stacked Deck`), `spins` (10 / 8 / 10), `bonus` `[[c,r]]`, `aces` (yalnız `stacked`: `[[c,r,mult]]`, 2. ve 3. makara tam as) | Açılış spininde 3 / 4 / 5+ zar. Kitin bonus giriş kartı. |
| `fsSpin` | `n` (1'den), `left` (bu spinden sonra kalan) | Her bedava spinden önce. |
| `retrigger` | `add` (3), `left`, `bonus` `[[c,r]]` | Bedava spinde 3+ zar: +3 spin (en çok 20 spin). |
| `floor` | `from`, `to` | Yalnız Stacked Deck: bonus kazancı Mystery Deck fiyatının (`E.T.floor`) altında kalırsa sonunda tamamlanır ve gösterilir. Ölçülen derlemede doğal en düşük Stacked Deck bile tabanın üstünde (bkz. `DURUM.md`), olay pratikte görülmez ama kural ve sahne işleyicisi gerekir. |
| `wincap` | `win` (500000) | Toplam 5.000×'e ulaştı; tur orada kesilir (ardından yalnız `fsEnd` ve `finalWin`). |
| `fsEnd` | `kind`, `spins` (oynanan), `win` (bonusun kazancı, açılış spini hariç) | Bonus bitti. Kitin toplam kartı. |
| `finalWin` | `win` | Her kitabın son olayı. |

## Tur akışları
- **Taban / Marked Cards (ante):** `reveal` → `sleeve`? → `win`? → [3+ zar: `fsTrigger` → bonus] → `finalWin`.
- **Ace Up (tek spin):** `reveal` (zar yok) → `sleeve` (2. ve 3. makaranın 10 hücresi, hepsi as) → `win` (25 hattın hepsi) → `wincap`? → `finalWin`. Her alım öder.
- **Riverboat Night / All Eight Arms alımı:** açılış `reveal` tam 3 / 4 zarla (hatları taban gibi öder) → `fsTrigger` → bonus.
- **Mystery Deck:** kart yok. Açılış spini (`gameType: basegame`) tam 3, 4 ya da 5 zarla döner; **2 Aralık (kurallar §6): 1. ve 2. makarada
  her zaman birer zar** (`bonus`'ta `c` 0 ve 1), kalan zarlar 3–7. makarada; bu yüzden `anticipation` her Mystery'de `[0,0,1,1,1,1,1]`. Zarların hangi makarada olduğu `bonus`'ta,
  yavaşlama `anticipation`'da (yalnız ekranda görünen 2 zardan sonra). Sonuç = düşen zar sayısı → `fsTrigger` (`river`/`arms`/`stacked`).
  Oyun `hooks.mystery` çağırmaz; kitin bonus giriş kartı açılır.
- **Bedava spin:** `fsSpin` → `reveal` → `sleeve`? → `win`? → `retrigger`?
  - Riverboat Night: düşen her as bonus sonuna kadar yerinde kalır (`held`).
  - All Eight Arms: her spinde 8 kolun hepsi birer as bırakır (`sleeve` 8 as), spin sonunda kalkar.
  - Stacked Deck: 2. ve 3. makara açılışta tam as (`fsTrigger.aces`), bütün aslar kalır, yeni as komşularını ikiye katlar (`doubles`).
- Zar asın üstüne düşmez; tamamen asla dolu makaraya zar gelmez.

## Mod adları (oyun, replay, `index.json` aynı; sosyal güvenli)
| index.json `name` | Etiket | Fiyat |
|---|---|---|
| `base` | Base game | 1× |
| `ante` | Marked Cards | 2× (aç/kapa) |
| `aceup` | Ace Up | 100× (tek spin) |
| `river` | Riverboat Night | 32× |
| `arms` | All Eight Arms | 145× |
| `mystery` | Mystery Deck | 175× |
| (satılmaz) | Stacked Deck | — |
Fiyatlar `E.T.cost`, kesin sayılar `math/report.json`.
