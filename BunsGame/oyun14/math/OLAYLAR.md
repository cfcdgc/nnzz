# Peacock Limelight — olay sözlüğü (engine.js ile aynı; ön yüz yalnız bunları oynatır)

Kitap: `{ id, payoutMultiplier, events }`. Bütün tutarlar bahsin 1/100'ü (1150 = 11,5×). Hücre = `c * 5 + r`, `r = 0` üst satır.
`board`: 30 karakter, sütun sütun; `T J Q K A` (10 J Q K A), `C` şampanya kadehi, `G` opera eldiveni, `N` gerdanlık, `M` mikrofon,
`W` WILD tüy, `S` BONUS spotu. Sıra her spinde aynı: `reveal` → (`bow` | `fan`) → `win` (kazanç varsa).

| Olay | Alanlar | Ekranda |
|---|---|---|
| `reveal` | `gameType` (basegame / freegame), `board`, `bonus` [[c,r]...] spotlar, `scatters`, `anticipation` [6] (yalnız açılış spini: 1 = o sütun yavaş durur), `held` [[c,r,mult]...] (kalan WILD'lar, varsa) | Makaralar durur. `held` hücreleri dönmez, yerinde parlar. |
| `bow` | `cols` [[1,m2],[2,m3]] (2. ve 3. sütunun WILD sütunu çarpanı), `feathers` [[c,r,m]×2] (4–6. sütun) | Final Bow: şov kızı reverans yapar, kuyruğu 2–3. sütunu süpürür, iki tüy daha uçar. |
| `fan` | `feathers` [[c,r,m]...], `limelight` {from,to} (yalnız Grand Revue ve Full Plumage) | Fan Spread: kuyruk açılır, tüyler hücrelere saplanır, WILD olur. Limelight sayacı `from` → `to`. |
| `win` | `lines` [{line, sym, n, pay, wild, mult, win}], `pays` (çarpansız toplam), `win`, `limelight` (>1 ise) | Hatlar tek tek; `wild` = hattaki WILD çarpanlarının çarpımı, `mult` = wild × Limelight. Hücreler: `LINES[line][0..n-1]`. |
| `fsTrigger` | `kind` (dance / revue / plume), `name`, `spins` 10, `bonus` [[c,r]...], `limelight` (revue/plume), `feathers` [[c,r,1]×6] ve `prize` 15000 (yalnız plume) | Bonus girişi. Full Plumage'da 150× perde ödülü hemen yazılır, her sütuna bir kalıcı tüy. |
| `fsSpin` | `n` (kaçıncı), `left` (kalan) | Sayaç. |
| `retrigger` | `add` (+3, 30 spin sınırı), `left`, `bonus` | 2+ spot: +3 spin. |
| `wincap` | `win` 500000 | 5.000× tavanı: tur burada biter. |
| `floor` | `from`, `to` | Full Plumage Mystery fiyatının (116×) altında kaldıysa fark açıkça eklenir. |
| `fsEnd` | `kind`, `spins`, `win` | Bonus toplamı. |
| `finalWin` | `win` (= payoutMultiplier) | Her kitabın son olayı. |

Modlar: `base` (1×), `ante` Front Row (2×, spot 2,5 kat sık), `bow` Final Bow (66×), `dance` Fan Dance alımı (28×, 3 spot),
`revue` Grand Revue alımı (121×, 4 spot), `mystery` Mystery Curtain (116×; 3/4/5 spot = %60/%32/%8, 1. ve 2. sütunda her zaman spot).
Full Plumage (5+ spot) satılmaz.
