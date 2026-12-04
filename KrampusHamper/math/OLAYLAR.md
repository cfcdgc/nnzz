# Krampus Hamper — kitap olayları (engine.js; sahne `game/sahne-oyun.js` `OLAY` tablosu bunları oynatır)

Tutarlar 1/100 bahis (`150` = 1,5×). Tahta `board[c][r]`, `c` 0–7 soldan, `r` 0 üst satır; 6 satır (The Long Night 7).
Hücre jetonları: `L1..L5` (10 J Q K A), `H5..H1` (BIRCH, GINGER, STOCKING, GIFT, SOLDIER; H1 en değerli), `S` (BELL = bonus),
`C<v>` (kömür, değeri v; ör. `C50` = 0,5×), `X<t>` (sepet sembolü, etiketi ×t; ör. `X10`).
Hücre listeleri `[c, r]`; kömür/sepet listeleri `[c, r, değer]`, sütun sütun yukarıdan aşağı sırada.

| Olay | Alanlar | Ne zaman / sahnede |
|---|---|---|
| `lash` | `coals: 8, hampers: 1` | One Lash turunun ilk olayı (Krampus kamçıyı şaklatır, sepet + 8 kömür garantili) |
| `mystery` | `kind` (`none`/`night`/`sleigh`/`long`), `index`, `shares` | Mystery Hamper turunun ilk olayı (oyun sonucu göstermez; çanlar iner) |
| `reveal` | `gameType` (`basegame`/`freegame`), `rows`, `board`, `bells: [[c,r]]`, `lid` (yalnız bedava spinde: `[M]` ya da `[M1, M2]`) | Her spinin açılış düşüşü |
| `clusterWin` | `step`, `clusters: [{ sym, size, cells, win }]`, `stepWin`, `spinWin` | Her kazançlı adım (5+ komşu aynı sembol) |
| `tumble` | `step`, `removed: [[c,r]]`, `drop[c] = [jeton...]` (sütunun en üstüne gelen yeniler) | Kazananlar gider; kalanlar (çan, kömür, sepet dahil) düşer, yeniler iner |
| `tagUp` | `hampers: [[c,r,t]]`, `from`, `to` | Yalnız bedava spinde: tahtadaki sepetler etiketlerini kapaktaki büyük etikete ekler (Long Night: sol yarı M1'e, sağ yarı M2'ye) |
| `collect` | `coals: [[c,r,v]]`, `hampers` (taban: `[[c,r,t]]`; bedava: `[]`), `coalSum`, `mult`, `win`, `spinWin`; bedava spinde ayrıca `lidFrom`, `lidTo` | **The Hamper**: Krampus bütün kömürleri sepete atar. Taban/One Lash: `mult` = sepet etiketlerinin toplamı; bedava: `mult` = kapak etiketi (Long Night M1×M2), sonra kapak +1 |
| `spinEnd` | `win`, `steps` | Spin bir şey ödediyse, spinin sonu |
| `fsTrigger` | `kind`, `name`, `spins`, `bells`, `lid`, `rows` | Bonus girişi (Krampusnacht 10 / Black Sleigh 8 / The Long Night 10 spin, 8×7) |
| `fsSpin` | `n`, `left`, `rows`, `lid` | Her bedava spinin başı |
| `retrigger` | `add` (5; 30 spin sınırında daha az), `bells`, `left` | Bedava spinde 3+ çan |
| `overtime` | `total`, `floor` (30000), `extra` | Long Night spinleri bitti, tur toplamı 300×'in altında: bir spin daha |
| `floorTopUp` | `add`, `total` | 100 ek spinden sonra fark eklenir (ölçümde hiç olmadı; bkz. `validation.json` `overtime`) |
| `fsEnd` | `kind`, `spins`, `win`, `lid`, (`extra` yalnız Long Night) | Bonus sonu |
| `wincap` | `win: 2500000` | 25.000× tavanı: tur burada biter |
| `finalWin` | `win` | Her kitabın son olayı |

Sıra (bir spin): `reveal` → (`clusterWin` → `tumble`)* → [`tagUp`] → [`collect`] → [`spinEnd`].
Bonus: `fsTrigger` → (`fsSpin` → spin → [`retrigger`])* → [`overtime` → `fsSpin` → spin]* → [`wincap`] → `fsEnd`.
