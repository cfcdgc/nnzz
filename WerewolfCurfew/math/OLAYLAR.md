# Werewolf Curfew — olay sözlüğü (kitap = `{ id, payoutMultiplier, events }`)

Motor `engine.js` (tarayıcıda `window.Motor`; `game/engine.js` bayt bayt aynı). Tutarlar **yüzde birlik × taban bahis**
(100 = 1×, 1.000.000 = 10.000× = maks.); tutar her zaman taban bahse göredir, mod fiyatına göre değil.
Tahta `board[c][r]`: 6 sütun (makara), `r = 0` en üst satır; satır sayısı `rows` (5; Unhinged 6). Hücre `[c, r]`.

Sembol kimlikleri: `L1 L2 L3 L4 L5` (10 J Q K A), `H5 H4 H3 H2 H1` (kurtboğan, meşale, kuzu, kırmızı başlık, gümüş kurşun;
**H1 en değerli**), `W` (pençe, WILD; yalnız 2–6. makarada), `S` (dolunay, BONUS; makara başına en çok bir, ödemez; pençenin altına düşmez:
Full Moon'da bir makara tamamen yapışkan pençeyle dolarsa o makaraya BONUS gelmez).
Hatlar: `Motor.LINES[line]` = 6 makaradaki satır (`[r0..r5]`); 0–39 kapıda (6×5), 40–49 yalnız Unhinged'de (6×6, 6. satıra değer).
Ödeme `Motor.T.pay[sym][n - 3]` (3, 4, 5, 6'lı). Ay evreleri `Motor.PHASES` / `Motor.MOON`:

| evre (`moon`) | 0 dark | 1 new | 2 crescent | 3 half | 4 gibbous | 5 full | 6 blood |
|---|---|---|---|---|---|---|---|
| çarpan (`moonMult`) | ×1 | ×1 | ×2 | ×5 | ×10 | ×25 | ×100 (yalnız Unhinged) |

`dark` = pencerede ay yok (tabanda her spinin başı). Her kazanan hat ayı **bir evre** ilerletir; spinin hat toplamı ayın vardığı
evreyle çarpılır. Tabanda 1 hat ×1, 2 hat ×2, 3 hat ×5, 4 hat ×10, 5+ hat ×25. Curfew Bell'de ay sıfırlanmaz (dolunaya kadar dolar);
Full Moon'da hep ×25; Unhinged'de ×25'ten başlar, ilk kazanan hatla kanlı ay ×100 olur ve kalır.

Olaylar kitapta yazıldıkları sırayla oynatılır; **`finalWin` her zaman son olay.**

| Olay | Alanlar | Ne zaman / sahne ne yapar |
|---|---|---|
| `mystery` | `kind` (`none` `bell` `full` `unh`), `index`, `shares` [0,25 0,33 0,34 0,08] | Yalnız Mystery Moon, ilk olay. **Kart yok**, `hooks.mystery` çağrılmaz, sahne `kind`'a bakmaz: sonucu satın alma spininin `reveal.bonus` sayısı gösterir (2 = boş · 3/4/5 = Curfew Bell / Full Moon / Unhinged). **1. ve 2. makarada her zaman birer BONUS** (`bonusCols[0] = bonusCols[1] = 1`, boş dahil); sonucu 3–6. makaralara düşen BONUS belirler (boşta hiç gelmez) |
| `reveal` | `gameType` (`basegame`/`freegame`), `rows`, `board`, `claws` [{`c`,`r`,`mult`}], `sticky` [{`c`,`r`,`mult`}], `bonus` [[c,r]…], `bonusCols` [6 × 0/1], `moon`, `moonMult` | Her spinin açılışı. `claws` = kurt adamın **bu spin** kapıya geçirdiği pençeler (hücreleri `board`'da `W`; değer ×2/×3/×5, Curfew Bell'de nadiren ×10). `sticky` = Full Moon'da önceki spinlerden kalan pençeler (yerinde, değeriyle; `board`'da `W`). `bonusCols[c]` = c. makarada BONUS var mı: **sahne "2 BONUS görününce kalan makaralar yavaşlar"ı yalnız buna göre yapar** (makaralar soldan durur; 2. BONUS'u gösteren makaradan sonrakiler yavaş). `moon` = spin başındaki evre |
| `lines` | `lines` [{ `line`, `sym`, `n`, `cells` [[c,r]…], `pay`, `claw`, `win`, `moon` }], `sum` | Spinin kazanan hatları (hat sırası = kazıma sırası). `pay` = ödeme tablosu, `claw` = hattaki pençelerin **çarpımı** (×1 = pençesiz), `win = pay × claw`. `moon` = bu hat kazındıktan **sonraki** evre: pençe her hattı kapıya kazırken pencerede ay bir evre dolar. `sum` = hatların toplamı (ay çarpanı öncesi) |
| `moonWin` | `sum`, `moon`, `moonMult`, `win`, `paid` | `lines`'tan hemen sonra: ay penceresi hat toplamını çarpar. `win = sum × moonMult`; `paid` = maks. kazançla kırpılmış hali. Ekrandaki büyük çarpan: `moonMult` (ve hattaki `claw`) |
| `fsTrigger` | `kind` (`bell` `full` `unh`), `name`, `spins`, `bonus` [[c,r]…], `moon`, `moonMult`, `sticky` (true/false), `rows`, `lines` | Bonus girişi (kitin giriş kartı). Curfew Bell 12 spin, ay karanlık; Full Moon 12 spin, ay dolunay ×25, pençeler yapışkan; Unhinged 15 spin, ay ×25 |
| `unhinge` | `from` 5, `to` 6, `lines` 50 | Yalnız Unhinged, `fsTrigger`'dan hemen sonra: kurt adam kapıyı menteşesinden söker, tahta 6×6 olur, 50 hat. Sonraki `reveal` 6 satırla gelir |
| `fsSpin` | `n` (1'den), `left` (kalan), `rows`, `moon` | Her bedava spinin başı (ardından `reveal` `gameType: 'freegame'`). `moon` = taşınan evre |
| `retrigger` | `add` (+5; 30 spin sınırında 0 olabilir), `left` | Bedava spinde 3+ BONUS |
| `overtime` | `total`, `floor` (30000 = 300×), `extra` | Yalnız Unhinged: spinler bitti ama bonus toplamı 300×'in altında: **gece bitmedi**, bir spin daha (sonra `fsSpin`). Kuralda yazılı taban: Unhinged her zaman en az 300× öder |
| `floorTopUp` | `add`, `total` | Unhinged'de 200 ek spinden sonra hâlâ 300× altıysa fark eklenir (kuralda yazılı; yayındaki kitaplarda hiç yok, yalnız güvenlik) |
| `fsEnd` | `kind`, `spins`, `extra` (taban için oynanan ek spin), `win` (bonusun toplamı), `moon`, `rows` | Bonus bitti (kitin toplam kartı) |
| `wincap` | `win` (1.000.000) | 10.000×'e ulaşıldı: tur orada biter (bonus içindeyse ardından `fsEnd`) |
| `finalWin` | `win` (= `payoutMultiplier`) | Her kitabın son olayı |

Sıra örnekleri:
- Taban kazançlı spin: `reveal → lines → moonWin → finalWin` (kazançsız: `reveal → finalWin`).
- Bonuslu taban: `reveal (bonus 3) → (lines → moonWin) → fsTrigger → fsSpin → reveal → (lines → moonWin) → … → (retrigger) → … → fsEnd → finalWin`.
- Unhinged: `… fsTrigger → unhinge → fsSpin → reveal (rows 6) … → (overtime → fsSpin → reveal …) → fsEnd → finalWin`.
- Satın alınan Curfew Bell / Full Moon: önce 3 / 4 BONUS gösteren düz bir taban spini (kendi kazancını öder), sonra bonus.
- One Bad Night: `reveal` (BONUS yok, **tam 3 pençe** ×3/×5, ay **×25 dolunay**, en az bir kazanan hat garanti) `→ lines → moonWin → finalWin`.
- Mystery Moon: `mystery → reveal (1.–2. makarada 2 BONUS + 3–6. makarada 0 / 1 / 2 / 3 = boş / Bell / Full / Unhinged) → … → (fsTrigger …) → finalWin`.

Sahne notları:
- **Ekrandaki büyük çarpan** hat başına `claw × moonMult`: ör. ×5×5 pençe × dolunay ×25 = ×625 tek hatta. `report.json` → `bigWins` büyük
  kazançların ne kadarının ≥ ×250 hat çarpanıyla geldiğini yazar.
- Gerilim yalnız görünen duruma bağlı: BONUS sayısı (`bonusCols`), ay evresi, pençeler. Yapay "az kaldı" yok.
- Kurallar sayfası: ödeme tablosu `Motor.T.pay`; hatlar `Motor.LINES` (ilk 40; Unhinged 50); ay `Motor.MOON`; pençe değerleri
  `Motor.T.claws.<base|bell|full|unh|night>.v`; Mystery payları `Motor.T.mystery`; Unhinged tabanı `Motor.T.fs.unh.floor / 100` ×.
- Mod adları (oyun, replay, `index.json` aynı): `base` Base game · `ante` Howl (3×) · `night` One Bad Night (100×) · `bell` Curfew Bell (100×) ·
  `full` Full Moon (300×) · `mystery` Mystery Moon (300×). Gizli bonus `unh` Unhinged satılmaz.
