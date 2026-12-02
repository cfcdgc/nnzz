# Mimic Overbite — olay sözlüğü (kitap = `{ id, payoutMultiplier, events }`)

Motor `engine.js` (tarayıcıda `window.Motor`). Tutarlar **yüzde birlik × bahis** (100 = 1×, 1.000.000 = 10.000× = maks.).
Tahta `board[c][r]`: 7 sütun, `r = 0` en üst satır; satır sayısı `rows` (6; Open Wide 7–8). Hücre `[c, r]`.
Sembol kimlikleri: `L1 L2 L3 L4 L5` (10 J Q K A), `H4 H3 H2 H1` (kadeh, iksir, safir, kristal kafatası; H1 en değerli),
`W` (altın takma diş, Wild), `S` (asma kilit, BONUS). Diş merdiveni: `x1 x2 x3 x5 x10 x25 x50 x100 x250 x500`.

Olaylar kitapta yazıldıkları sırayla oynatılır; **`finalWin` her zaman son olay.**

| Olay | Alanlar | Ne zaman / sahne ne yapar |
|---|---|---|
| `mystery` | `kind` (`none` `feed` `gold` `open`), `index`, `shares` [0,25 0,33 0,34 0,08] | Yalnız Mystery Chest modunda, ilk olay. **v0.2.0: kart yok** (`hooks.mystery` çağrılmaz, sahne `kind`'a bakmaz): sonucu satın alma spininin `reveal` kilitleri gösterir (3/4/5 = Feeding Time / Gold Fillings / Open Wide). `none` = tek spin, tam 2 kilit. **v0.5.0 (sahip, 2 Ara):** her Mystery satın alma spininde 1. ve 2. sütunda birer kilit (motor `pickColsMystery`); diğer kilitler 3–7. sütunlardan |
| `crown` | `teeth[7]` (her biri x5…x500) | Yalnız Gold Crown modunda, ilk olay. Yedi dişe altın taç oturur (spin başlamadan) |
| `reveal` | `gameType` (`basegame`/`freegame`), `rows`, `board`, `locks` [[c,r]…], `teeth[7]` | Her spinin açılış düşüşü. `locks` = tahtadaki asma kilitler (sütun başına en çok bir). `teeth` = bu spinin başındaki dişler (tabanda hep x1) |
| `clusterWin` | `step`, `clusters` [{ `sym`, `size`, `cells` [[c,r]…], `cols` [c…], `base`, `mult`, `win` }], `stepWin`, `spinWin` | Bir düşüşün bütün kazanan kümeleri (aynı anda öder). `base` = ödeme tablosu (yüzde birlik), `mult` = `cols` üstündeki dişlerin **toplamı** (dişler ısırıktan **önceki** hâliyle), `win = base × mult`. `spinWin` = spinin birikmiş kazancı |
| `bite` | `step`, `ups` [{ `col`, `from`, `to` }], `teeth[7]` | `clusterWin`'den hemen sonra: kapak kapanır, kazanan kümelerin dokunduğu her sütunun dişi basamak çıkar (Feeding Time / taban / Gold Crown 1, Gold Fillings / Open Wide 2; en çok x500; `from === to` = zaten tepede). Maks. kazançta gelmez |
| `tumble` | `step`, `removed` [[c,r]…], `drop` [sütun başına yeni semboller, üstten alta] | Kazananlar kalkar, kalanlar (kilitler dahil) sırasını koruyarak düşer, yeniler üstten girer. Yeni tahta: `Motor.tumbleBoard(eskiTahta, removed, drop)` (her sütun = `drop[c]` + kalanlar) |
| `spinEnd` | `win`, `steps`, `teeth[7]` | Kazançlı spinin sonu (kazançsız spinde yok). `win` = spinin ödediği (maks. kazançta kırpılmış) |
| `fsTrigger` | `kind` (`feed` `gold` `open`), `name`, `spins`, `locks`, `teeth[7]` (başlangıç), `step`, `rows` | Bonus girişi (kitin giriş kartı). Feeding Time 10 spin x1; Gold Fillings 6 spin x5; Open Wide 10 spin x10 |
| `jawOpen` | `from`, `to` (satır), `reason` (`start` / `retrigger`) | Yalnız Open Wide: girişte 6→7, her yeniden tetiklemede +1 satır (en çok 8). Sonraki `reveal` yeni satır sayısıyla gelir; büyüme **spinler arasında**, spin ortasında hiç |
| `fsSpin` | `n` (1'den), `left` (kalan), `rows` | Her bedava spinin başı (ardından `reveal` `gameType: 'freegame'`) |
| `retrigger` | `add` (+5; 30 spin sınırında 0 olabilir), `locks`, `left` | Bedava spinde 3+ kilit. Open Wide'da ardından `jawOpen` gelebilir |
| `overtime` | `total` (turun o ana kadarki toplamı), `floor` (30.000 = 300×), `extra` (1'den) | **v0.5.0, yalnız Mystery Chest → Open Wide:** spinler bittiğinde tur toplamı 300×'in altındaysa bir ek spin (ardından `fsSpin` `left: 0`). Toplam 300×'e varana dek tekrar eder. Sahne: sandık hırlar ve ısırır, kilit parlar, ağzın üstünde boyalı "300×" Open Wide ışığında nabız atar, dişler parlar; kit `hooks.retrigger({ added: 1 })` ile "+1 free spins" der |
| `floorTopUp` | `add`, `total` (30.000) | Yalnız 100 ek spinden sonra hâlâ 300× altındaysa fark eklenir (yayın kitaplarında hiç yok; kuralda yazılı) |
| `fsEnd` | `kind`, `spins`, `win` (bonusun toplamı), `teeth[7]`, `rows` | Bonus bitti (kitin toplam kartı). Mystery → Open Wide'da ayrıca `extra` (ek spin sayısı, çoğu zaman 0) |
| `wincap` | `win` (1.000.000) | 10.000×'e ulaşıldı: tur orada biter (bonus içindeyse ardından `fsEnd`) |
| `finalWin` | `win` (= `payoutMultiplier`) | Her kitabın son olayı |

Sıra örnekleri:
- Taban kazançlı spin: `reveal → clusterWin → bite → tumble → clusterWin → bite → tumble → spinEnd → finalWin`.
- Bonuslu taban: `reveal (locks 3) → [kazanç olayları] → fsTrigger → (jawOpen) → fsSpin → reveal → … → retrigger (→ jawOpen) → … → fsEnd → finalWin`.
- Satın alınan Feeding Time / Gold Fillings: önce kilitleri (3 / 4) gösteren düz bir taban spini (kendi kazancını öder), sonra bonus.
- Gold Crown: `crown → reveal (en az bir küme garanti) → clusterWin → bite → … → finalWin`.
- Mystery: `mystery → reveal (kilit 2 / 3 / 4 / 5; ilk ikisi hep 1. ve 2. sütunda) → … → (fsTrigger …) → finalWin`.
- Mystery → Open Wide, 300× altında (v0.5.0): `… → fsSpin (left 0) → reveal → … → overtime → fsSpin (left 0) → reveal → … → fsEnd (extra) → finalWin`.

Notlar (sahne için):
- **Ekrandaki büyük çarpan** `clusterWin.clusters[].mult`: dişlerin toplamıdır (ör. x100 + x100 + x50 = x250). Dişler ve toplam her an okunur olmalı.
- Gerilim yalnız görünen duruma bağlı: kilit sayısı, dişler. Yapay "az kaldı" yok.
- Kurallar sayfasındaki ödeme tablosu `Motor.T.pay` + `Motor.T.sizeFrom` (8 boy aralığı: 5, 6, 7, 8–9, 10–12, 13–16, 17–20, 21+).
