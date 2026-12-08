# Banshee Keening — olay sözlüğü (kitap = `{ id, payoutMultiplier, events }`)

Motor `engine.js` (`game/engine.js` bayt bayt aynı). Tutarlar **yüzde birlik × taban bahis** (100 = 1×, 2.500.000 = 25.000× = maks.);
tutar her zaman taban bahse göredir, mod fiyatına göre değil. Yol tutarları (`ways.wins[].win`, `milli`) **binde birlik** bahistir
(1000 = 1×); spin toplamı gül penceresiyle çarpılıp **aşağı yuvarlanarak** yüzde birliğe iner: `win = floor(milli × rose / 10)`.

Tahta `board[c][r]`: 6 sütun, `r = 0` en üst hücre. Sütun boyları `rows`: pencere `[5,6,6,6,6,5]` (32.400 yol), The Last Keen'de
`[6,7,7,7,7,6]` (86.436 yol). Hücre `[c, r]`.

Sembol kimlikleri: `L1 L2 L3 L4 L5` (10 J Q K A), `H4 H3 H2 H1` (çan, fener, arp, broş; **H1 en değerli**), `W` (banshee = WILD; sütunu
boydan boya kaplar, o sütunun bütün hücreleri `W`), `S` (gümüş tarak = BONUS; sütun başına en çok bir, ödemez, banshee'li sütuna düşmez).
Ödeme `T.pay[sym][n-3]` (3, 4, 5, 6 sütun, soldan, yol başına, binde birlik).

**Yol kuralı:** banshee'li sütun 1 hücre sayılır; yoldaki banshee çarpanları **toplanır** (×2 + ×3 = ×5); yolda en az bir gerçek
sembol olmalı. **Yürüyüş (The Keen):** her spinden sonra her banshee bir sütun sola gider, çarpanı +1 (en çok ×20). Pencerenin
kenarında Storm of Wails ve The Last Keen'de bir kez seker (yönü döner). Pencereden çıkan banshee bedava spinlerde çarpanını
**gül penceresine** ekler. Bedava spinde yeniden tetikleme: +5 spin (toplam 40) ve gül ×2 (The Last Keen'de ×3, en çok ×1000).

Olaylar kitapta yazıldıkları sırayla oynatılır; **`finalWin` her zaman son olay.**
- Taban turu: `reveal` → (`ways` → `spinWin`) → [`walk` → `reveal{respin:true}` → (`ways` → `spinWin`)]… (son banshee çıkana dek) →
  (`fsTrigger` → (`expand`) → bonus spinleri) → `finalWin`.
- Bonus spini: `fsSpin` → (`walk`, 2. spinden itibaren, pencerede banshee varsa) → `reveal` → (`ways` → `spinWin`) → (`retrigger`).
- Bonus sonu: (`overtime` → `fsSpin` …)* / `floorTopUp` → `fsEnd`. Maks. kazançta: `wincap` → (`fsEnd`) → `finalWin`.

| Olay | Alanlar | Ne zaman / sahne ne yapar |
|---|---|---|
| `mystery` | `kind` (`none` `wake` `storm` `lastkeen`), `index`, `shares` [0,25 0,33 0,34 0,08] | Yalnız Mystery Omen, ilk olay. **Kart yok**: sahne sonucu satın alma spininin `reveal.bonus` sayısıyla gösterir (2 = boş · 3 Wake · 4 Storm · 5 Last Keen). 1. ve 2. sütunda her zaman birer BONUS; 3–6. sütunlar gerilimle yavaş durur |
| `roseJump` | `rose` (2, 3, 5, 10, 25, 50, 100) | Yalnız One Scream, ilk olay: gül penceresi bu seviyeye sıçrar, turun her kazancını çarpar, tur boyunca değişmez |
| `reveal` | `gameType` (`basegame`/`freegame`), `respin`, `rows`, `board`, `bonus` [[c,r]…], `bonusCols` [6 × 0/1], `landed` [{`c`,`r`,`mult`}], `walkers` [{`c`,`mult`,`dir`}], `rose` | Her spinin açılışı. `landed` = bu spinde **inen** banshee'ler (`r` = çığlık attığı hücre, inişin başladığı yer; sütunun tamamı `W` olur, ×2). `walkers` = iniş sonrası pencerede duran bütün banshee'ler (yürüyerek gelenler dahil). `respin` = taban Keen yeniden dönüşü (BONUS yok). `rose` = spin başındaki gül (taban oyunda 1) |
| `ways` | `wins` [{`sym`,`n`,`ways`,`pay`,`mult`,`win`}], `milli` | Spin kazandıysa. `mult` = yoldaki banshee çarpanlarının toplamı (banshee yoksa 1); `win = pay × ways × mult` (binde birlik); `milli` = toplam |
| `spinWin` | `milli`, `rose`, `win`, `paid` | `win = floor(milli × rose / 10)` yüzde birlik; `paid` = maks. kazançla kesilmiş hali. Sahne `milli/1000 × rose` gösterir, gül patlaması burada |
| `walk` | `steps` [{`from`,`to`,`mult`,`dir`,`bounced`} ya da {`from`,`to:null`,`mult`,`dir`,`rose`}], `walkers`, `rose` | Banshee'ler yürür. `to:null` = pencereden çıktı; `rose` > 0 ise çarpanı güle uçar (bedava spin). `bounced` = kenarda seki. Sonda `walkers` ve yeni `rose` |
| `fsTrigger` | `kind` (`wake`/`storm`/`lastkeen`), `name`, `spins`, `bonus` [[c,r]…], `rose`, `bounces`, `rows`, `ways` | Bonus girişi; pencerede kalan banshee'ler temizlenir (bonus boş pencereyle başlar) |
| `expand` | `from`, `to`, `ways` | Yalnız The Last Keen: kemer açılır, her sütuna bir hücre eklenir (86.436 yol) |
| `fsSpin` | `n`, `left`, `rose` | Her bedava spinin başında (`n` sıra, `left` bundan sonra kalan) |
| `retrigger` | `add`, `left`, `rose`, `roseFrom` | Bedava spinde 3+ BONUS: +5 spin (40'ı geçmez), gül `roseFrom` → `rose` |
| `overtime` | `total`, `floor` (30.000 = 300×), `extra` | Yalnız The Last Keen: spinler bitti ama toplam < 300×; bir spin daha |
| `floorTopUp` | `add`, `total` | 200 ek spinden sonra fark eklenir (kitaplarda hiç olmaz) |
| `wincap` | `win` (2.500.000) | Maks. kazanç; tur kesilir |
| `fsEnd` | `kind`, `spins`, `extra`, `win`, `rose` | Bonus bitti: bonus toplamı ekranı |
| `finalWin` | `win` | Her kitabın son olayı = `payoutMultiplier` |

Mod adları: `base` Base game · `omen` Omen (3×, ante) · `scream` One Scream (100×) · `wake` Wake (100×) · `storm` Storm of Wails (300×)
· `mystery` Mystery Omen (300×). The Last Keen satılmaz.
