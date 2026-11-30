# Eye Owe You — olay sözleşmesi (sahne ajanı için)

Kaynak: `engine.js` (tek kural kaynağı; `game/engine.js` bayt bayt aynı). Tarayıcıda `window.EyeOweEngine`, Node'da `require('./engine.js')`.
`playRound(mode, id)` → `{ id, payoutMultiplier, events }`. Aynı (mod, id) hep aynı kitabı verir; RGS'in döndürdüğü kitap da budur.
`payoutMultiplier` ve olaylardaki bütün tutarlar **bahsin 1/100'ü** cinsinden tam sayıdır (88 = 0,88×; 500000 = 5.000×). Tutarlar mod
fiyatına değil **taban bahse** göredir. Kuruş altı tutarlar yuvarlanmaz (0,10 bahiste 145 → 0,145).

## Modlar
| mod | fiyat | ne |
|---|---:|---|
| `base` | 1× | normal spin |
| `ante` | 2× | Extra Tickets: BONUS fişi daha sık (aynı olaylar) |
| `offer` | 100× | Final Offer: tek spin, 2. ve 3. makara tam WILD, mercek 1–3. makaraları kaplar |
| `iou` | 50× | I.O.U. Spins alımı (açılış spininde 3 fiş) |
| `tag` | 150× | Tag Sale alımı (açılış spininde 4 fiş) |
| `mystery` | 200× | Mystery Ticket: açılışta 1. ve 2. makarada fiş kesin, 3–5. makaralarda 1 / 2 / 3 fiş daha → I.O.U. / Tag Sale / Paid in Full |

`E.MODES[mod] = { cost, label }`. Paid in Full'un modu yoktur (satılmaz): yalnızca `base`/`ante`'de 5 fiş ya da `mystery` ile gelir.

## Tahta
- 5 makara × 4 satır. `board` 20 karakterlik dizgi, **makara makara**: `board[makara * 4 + satır]`, satır 0 en üst.
- Karakterler: `1`–`9` = `E.REG` sırası (`L1` 10 · `L2` J · `L3` Q · `L4` K · `L5` A · `H4` para tomarı · `H3` cam göz · `H2` altın diş ·
  `H1` pırlanta yüzük), `W` WILD (yalnızca 2–5. makara; Final Offer'da 2. ve 3. makara tam WILD), `S` BONUS fişi (makara başına en çok 1).
- Hatlar: `E.LINES` (40 hat; her biri 5 makara için satır numarası). Hat kazancı soldan sağa, 1. makaradan başlayan 3+ aynı sembol
  (WILD yerine geçer). Her hücreden tam 10 hat geçer. Ödeme tablosu `E.PAYTABLE[sembol] = [3'lü, 4'lü, 5'li]` (bahsin 1/100'ü).

## Olaylar (sırayla)
Bir **spin** = `reveal` → (kazanan hat varsa) `win` → (yalnızca I.O.U. Spins'te) `ledger`.

| type | Alanlar | Not |
|---|---|---|
| `reveal` | `board`, `lens: [makara, satır, genişlik, yükseklik]`, `value`, `scatters`, + `ledger` (I.O.U. / Paid), + `tag` (Tag Sale) | Mercek ve etiket **makaralar durmadan önce** gösterilir (hücre ve değer tahtadan bağımsız çekilir). `lens`: normalde 1×1 (1–3. makara); Paid in Full'da 2×2 (sol üst hücre); Final Offer'da `[0,0,3,4]`. `value`: ×2 … ×500. `scatters`: tahtadaki fiş sayısı |
| `win` | `lines: [{ line, sym, count, pay, mult }]`, `pays`, `win` | `line` = `E.LINES` indeksi, `count` = 3–5, `pay` = hattın taban ödemesi, `mult` = o hatta uygulanan çarpan (1 = mercekten geçmedi). `pays` = taban toplamı, `win` = Σ pay × mult (spinin kazancı). Kazanç yoksa bu olay yoktur |
| `ledger` | `add`, `total` **ya da** `paid`, `total: 0` | Yalnızca I.O.U. Spins, her spinde bir kez. `add`: mercekten kazanç geçmedi, değer deftere yazıldı (`total` yeni toplam). `paid`: mercekten geçen hatlar ×`paid` ödendi (= o spinin değeri + defter), defter sıfırlandı |
| `fsTrigger` | `kind` (`iou` / `tag` / `paid`), `spins`, `pos: [[makara, satır], …]`, + `ledger` (Paid: başlangıç 5), + `tags: [[makara, satır, değer], …]` (Tag Sale: 3 başlangıç etiketi) | Açılış spininden sonra. `pos` = fişlerin yerleri |
| `fsSpin` | `left` | Her bedava spinin başında; `left` = bu spinden sonra kalan |
| `retrigger` | `add` (4), `pos`, `left` | Bedava spinde 3+ fiş: +4 spin (bonus en çok 30 spin) |
| `wincap` | `win: 500000` | Tur maks. kazanca ulaştı ve burada kesildi. Bu spinin `win` olayı tavandan büyük tutar gösterebilir; **ödenen toplam 5.000×**'tir |
| `fsEnd` | `win`, + `unpaid` (I.O.U.: defterde kalan, ödenmeyen borç), + `ledger` (Paid: son defter) | `win` = bonusun toplamı (açılış spini hariç) |
| `finalWin` | `win` | Her kitabın **son** olayı; `win` = `payoutMultiplier` |

### Faza göre çarpan kuralı (sahnede gösterilecek durum)
- **Ana oyun / Extra Tickets:** mercekli hücreden geçen kazanan hat × `value`. Değer bir sonraki spine taşınmaz.
- **Final Offer:** 2. ve 3. makara tam WILD → 40 hattın hepsi kazanır, hepsi mercekten geçer, hepsi × `value` (×5 … ×500). Fiş düşmez.
- **I.O.U. Spins:** `reveal.ledger` = spin başındaki borç. Mercekten kazanç geçerse o hatların `mult`'u = `value + ledger`; geçmezse
  `value` deftere eklenir. Bonus bitince defterde kalan (`fsEnd.unpaid`) ödenmez; sahne bunu açıkça gösterir (kurallarda yazar).
- **Tag Sale:** her spinde mercek hücresine `value` yapışır; `reveal.tag` = o hücredeki yeni toplam. Etiketler bonus boyunca kalır.
  Hattın `mult`'u = kazanan hücrelerindeki etiketlerin **toplamı** (etiket yoksa 1). Tahtadaki etiketler: `fsTrigger.tags` + her
  `reveal`'ın (`lens`, `value`) çifti toplanarak kurulur.
- **Paid in Full:** mercek 2×2; `reveal.ledger` = değer eklendikten sonraki defter (×5'ten başlar, hiç sıfırlanmaz). Mercekten geçen
  her hattın `mult`'u = defterin tamamı.

### Gerilim (yalnızca görünen duruma bağlı)
- Fiş beklentisi: duran makaralarda 2 fiş görünüyor ve duracak makara kaldıysa. Durmamış makaranın içeriğine bakılmaz.
- Mercek beklentisi: merceğin makarası durmamış ve o hücreden geçen bir hat duran makaralarda hâlâ canlıysa (1–2. makarada aynı
  sembol / WILD dizisi merceğin hücresine doğru uzanıyorsa). `value` büyüklüğü gerilimi büyütebilir, sonucu bilmeden.
- ×250 / ×500 etiketi kazanmayan spinde de aynı olasılıkla görünür (tablo); "az kaldı" yazısı ya da kurgusu yok.

## Örnek tur (ana oyun, `playRound('base', 2511)` → 0,88×)
```json
{"id":2511,"payoutMultiplier":88,"events":[
 {"type":"reveal","board":"283412414225S46632W5","lens":[2,2,1,1],"value":10,"scatters":1},
 {"type":"win","lines":[{"line":4,"sym":"L2","count":3,"pay":8,"mult":10},{"line":12,"sym":"L2","count":3,"pay":8,"mult":1}],"pays":16,"win":88},
 {"type":"finalWin","win":88}]}
```
Mercek 3. makara, 3. satırda (`[2,2]`), etiket ×10. Hat 4 (`01210`) J-J-J ile kazanır ve mercekli hücreden geçer: 0,08 × 10. Hat 12
(`01110`) aynı J'lerle kazanır ama mercekten geçmez: 0,08 × 1. Toplam 0,88×.

## Örnek bonus (kısaltılmış, `playRound('iou', 11)` → 10,18×)
```json
{"type":"reveal","board":"232S29211433S1526W1S","lens":[0,1,1,1],"value":2,"scatters":3},
{"type":"fsTrigger","kind":"iou","spins":10,"pos":[[0,3],[3,0],[4,3]]},
{"type":"fsSpin","left":9},
{"type":"reveal","board":"7332246W1W453466633W","lens":[0,2,1,1],"value":5,"scatters":0,"ledger":0},
{"type":"ledger","add":5,"total":5},
{"type":"fsSpin","left":8},
{"type":"reveal","board":"25332W219235W21W2715","lens":[1,3,1,1],"value":2,"scatters":0,"ledger":5},
{"type":"win","lines":[{"line":8,"sym":"L2","count":5,"pay":40,"mult":1}, "…"],"pays":123,"win":123},
{"type":"ledger","add":2,"total":7},
"… 7 spin daha, defter 39'a çıkar …",
{"type":"fsSpin","left":0},
{"type":"reveal","board":"321211514W47531W2233","lens":[0,2,1,1],"value":10,"scatters":0,"ledger":39},
{"type":"win","lines":[{"line":24,"sym":"L1","count":3,"pay":8,"mult":49}],"pays":8,"win":392},
{"type":"ledger","paid":49,"total":0},
{"type":"fsEnd","win":1018,"unpaid":0},
{"type":"finalWin","win":1018}
```
Tag Sale tetik örneği (`playRound('tag', 1)`): `{"type":"fsTrigger","kind":"tag","spins":10,"pos":[[1,3],[2,3],[3,2],[4,2]],"tags":[[0,3,5],[1,1,2],[2,2,2]]}`,
ilk spin `{"type":"reveal",…,"lens":[1,1,1,1],"value":3,"tag":5}` (hücrede ×2 vardı, ×3 eklendi → ×5).
Paid in Full tetik örneği (`playRound('mystery', 20000000)`): `{"type":"fsTrigger","kind":"paid","spins":10,"pos":[…5 fiş…],"ledger":5}`,
ilk spin `{"type":"reveal",…,"lens":[0,1,2,2],"value":10,"ledger":15}`.

## Sunum için notlar
- Bonusa girişten önce açılış spini oynatılır (fişler düşer; mercek ana oyun kuralıyla çalışır, kazancı tura dahildir). Açılış spini tek
  başına maks. kazanca ulaşırsa `wincap` gelir ve bonus başlamaz (çok nadir).
- "Geç" bonusu oynatmadan `fsEnd.win` / `finalWin.win` ile toplam ekranına gider.
- Tek çarpan animasyonu: bir spinde mercekten geçen hatların `mult`'u aynıdır (Tag Sale hariç: orada hat başına etiket toplamı).
  Önce `pay` toplamı, sonra etiket tutara çarpar; `win` son tutardır.
- Örnek tur kimlikleri (her durum için): `math/ornek-turlar.json`. Yayın dağılımından örneklenmiş kimlikler: `game/demo-pack.js`
  (`BUNS_PACK.modes[mod]`).
- Bir hat listesi uzun olabilir (ana oyunda kazanan spinde ortalama ~4 hat, bonuslarda daha çok; Final Offer'da hep 40).
