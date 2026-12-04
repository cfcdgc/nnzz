# Alligator Distillery (BG45) — kitap olayları

Kaynak `engine.js` (tek kaynak; `game/engine.js` bayt bayt kopya). Kitap = `{ id, payoutMultiplier, events }`, tutarlar bahsin
1/100'ü (1150 = 11,5×). `math/verify.js` her kitabı bu listeye göre bağımsız kodla yeniden oynatır.

**Koordinat:** `[c, r]`, `c` 0–6 sütun, `r` **8 satırlık pencerenin** satırı (0 = en üst, kapağın altı). Açık satırlar `8 - rows .. 7`.
7×6'da açık satırlar 2–7, 7×7'de 1–7, 7×8'de 0–7. `board[c]` yalnız açık satırları üstten alta verir (`board[c][0]` = satır `8 - rows`).
Jetonlar: `L1`…`L5` (10 J Q K A), `H5` mısır, `H4` bakır boru, `H3` ateşböceği kavanozu, `H2` gelirci kasketi, `H1` XXX testi,
`W` WILD (timsah rozeti), `S` BONUS (buhar düdüğü).

| Olay | Alanlar | Ne zaman / ekranda |
|---|---|---|
| `mystery` | `kind` (boil/bayou/hundred), `name`, `bonusCount` (3/4/5) | Mystery Jug turunun ilk olayı. Ön yüz sonucu **göstermez**; sonuç düşen BONUS sayısıyla görünür. |
| `jug` | `pressure`, `proof`, `rows` (8) | One Jug turunun ilk olayı: kapak zaten açık, pencere 7×8, gösterge ×3. |
| `reveal` | `gameType` (basegame/freegame), `rows`, `board`, `bonus` [[c,r]], `bonusCols` [7×0/1], `pressure`, `proof`, `heat` (null ya da sayı) | Her spinin açılış düşüşü. BONUS yalnız açılışta, sütun başına en çok bir. |
| `win` | `step`, `clusters` [{sym, n, cells, pay}], `pays` (ham), `proof`, `heat`, `mult` (= proof × (heat ‖ 1)), `win` (= pays × mult), `spinWin` | Her kazanan adım. Küme 5+ yan/üst-alt komşu; W her kümeye katılır. |
| `heat` | `add` (kümeler), `heat` | Yalnız Bayou Proof ve Hundred Proof: kazanan her küme termometreye +1. `win`'den hemen sonra. |
| `tumble` | `n` (spinin kaçıncı düşüşü), `drop` [7 sütun: yeni jetonlar üstten alta] | Kazananlar kaynayıp gider, kalan düşer, yenileri iner. Düşüşte BONUS yok. |
| `boil` | `pressure`, `proof`, `rows`, `newRow` (7 jeton ya da null) | **Pressure Boil** (ek bonus): her `T.per[faz]`. düşüşte basınç bir çentik. Pencere dolu değilse kapak bir sıra kalkar, `newRow` en üste yeni açılan sıradır (sütun sırasıyla). Dolu pencerede yalnız gösterge (proof) yükselir. `tumble`'dan hemen sonra. |
| `spinEnd` | `steps`, `win`, `pressure`, `proof`, `heat`, `rows` | Tahtada küme kalmayınca. Max win'e ulaşılan spinde yok. |
| `fsTrigger` | `kind`, `name`, `spins`, `bonus`, `pressure`, `proof`, `rows`, `heat` | Bonus girişi (3 Full Boil · 4 Bayou Proof · 5+ Hundred Proof). |
| `fsSpin` | `n`, `left`, `pressure`, `proof`, `rows`, `heat` | Her bedava spinden önce. Bayou Proof'ta burada pencere 7×6 / ×1'e soğur (`pressure` 0); termometre (`heat`) kalır. |
| `retrigger` | `add` (3), `bonus`, `left` | Bedava spinde 2+ BONUS: +3 spin (toplam en çok 30). |
| `topUp` | `from`, `to`, `add` | One Jug fiyatın %20'sinin altında kaldıysa 12×'e, Hundred Proof 405×'in altında kaldıysa 405×'e tamamlar (kurallarda yazılı, ekranda "the jug tops it up"). |
| `wincap` | `win` (500000) | 5.000×'e ulaşıldı; tur burada biter. |
| `fsEnd` | `kind`, `spins`, `win`, `pressure`, `proof`, `heat` | Bonus sonu (`win` = bonusun kendi toplamı, tamamlama dahil). |
| `finalWin` | `win` | Her kitabın son olayı (= `payoutMultiplier`). |

Sıra örneği (ana oyun, iki düşüşlü spin): `reveal → win → tumble(n1) → win → tumble(n2) → boil(pressure 1, rows 7, newRow) → win? … → spinEnd → finalWin`.
Bayou Proof örneği: `fsSpin → reveal → win → heat → tumble → … → spinEnd`.
