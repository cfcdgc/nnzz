# Roll Model — olay sözleşmesi (sahne ajanı için)

Kaynak: `engine.js` (kökte ve `game/engine.js`, bayt bayt aynı; tarayıcıda `RollModelEngine`). Bir tur (book):

```js
E.playRound(mode, id) → { id, payoutMultiplier, events }
```

- `mode`: `base` · `ante` (Fast Lane) · `roll` (One Big Roll) · `night` (Night Drive) · `suite` (High Roller Suite) · `mystery` (Mystery Ride).
  Golden Mile'ın modu yok: yalnızca 5+ BONUS ya da Mystery Ride ile gelir (`fsTrigger.kind === 'mile'`).
- `payoutMultiplier` ve olaylardaki bütün tutarlar (**`pay`, `pays`, `win`**) bahsin **1/100'ü** cinsinden tam sayıdır (1150 = 11,5×).
  Para = bahis × değer / 100. Kuruş altı tutarlar tam gösterilir (bahis 0,10 × 145/100 = 0,145).
- Aynı `(mode, id)` her zaman aynı turu verir. `events` dizisi sırayla oynatılır; son olay her zaman `finalWin`.

## Tahta
- 6 sütun × 5 satır. Hücre numarası `i = sütun × 5 + satır`, **satır 0 en üst** (0–4 birinci sütun, 5–9 ikinci, …, 25–29 altıncı).
- Tahta dizgisi 30 karakter, hücre sırasıyla. Karakterler:

| Karakter | Sembol | `sym` |
|---|---|---|
| `1` `2` `3` `4` `5` | 10 · J · Q · K · A | `L1` … `L5` |
| `6` `7` `8` `9` | Zar · Kokteyl · Para rulosu · Elmas | `H4` `H3` `H2` `H1` |
| `W` | WILD | — |
| `S` | BONUS (scatter) | — |
| `N` | Gold Nugget (külçe) | — |

## Top (her yerde aynı alanlar)
- `count`: topa o ana kadar yapışan sembol sayısı (ana oyunda spin başı 0; bonusta spinler arasında **korunur**).
- `size`: 1–12, `mult`: `T.mults[size-1]` = ×1 ×2 ×3 ×5 ×8 ×12 ×20 ×35 ×60 ×100 ×250 ×500.
- Boy kuralı (Golden Mile dışı): `count` şu eşiklere ulaştıkça bir boy: `T.steps` = 0, 24, 48, 72, 98, 126, 156, 188, 222, 258, 296, 336 (v1.1; v1.0: 0, 8, 14 … 130);
  buna başlangıç boyu (`start − 1`) ve yapışan her külçe için +1 eklenir; en çok 12.
  Halka gösterge: `(count − eşik[k]) / (eşik[k+1] − eşik[k])`, `k` = eşiklerden gelen boy (külçe ve başlangıç payı hariç). Sahte ilerleme yok.
- **Golden Mile'da** boy = başlangıç boyu + kazançlı adım sayısı + külçe sayısı (sembol sayısı boyu etkilemez; `count` yine artar, çıkartma için kullanılır).

## Olaylar

| type | Alanlar | Ne zaman / ne gösterilir |
|---|---|---|
| `bigRoll` | `size`, `mult` | Yalnızca `roll` modunda, ilk olay: böcek gizemli boydaki topu getirir (×20 … ×500). Ardından `reveal`. |
| `reveal` | `board` (30 karakter), `scatters` (tahtadaki BONUS sayısı), `count`, `size`, `mult` (spin başındaki top) | Her spinin açılış düşüşü. BONUS yalnızca burada düşer (sütun başına en çok 1); beklenti sahnesi yalnızca görünen BONUS sayısına bağlanır. |
| `win` | `clusters: [{ sym, cells: [i…], pay }]`, `nuggets: [i…]`, `stuck`, `count`, `size`, `mult`, `pays` | Her kazançlı adım. `cells` kümenin hücreleri (WILD'lar dahil, artan sırada). `nuggets` o anda tahtadaki külçe hücreleri: hepsi topa yapışır (her biri +1 boy). `stuck` bu adımda yapışan sembol sayısı (kümelerin tekil hücreleri; külçeler sayılmaz). `count` / `size` / `mult` adımdan **sonraki** top. `pays` bu spinin o ana kadarki küme ödemeleri toplamı (çarpansız). |
| `tumble` | `drop: [6 dizgi]` | Kazanan hücreler ve külçeler kalkar, kalanlar düşer (BONUS dahil), her sütuna yukarıdan `drop[sütun]` gelir (**yukarıdan aşağı**; boş dizgi = o sütuna yeni sembol yok). Yeni tahta: sütun = `drop[sütun]` + kalanlar. |
| `spinEnd` | `pays`, `mult`, `win` | Zincir bitti ve kazanç var: `win = pays × mult`. Top yuvarlanıp tabelaya çarpar; ekranda "pays × ×mult" görünür. Kazançsız spinde bu olay yok. Maks. kazançla biten spinde de yok (`wincap` gelir). |
| `fsTrigger` | `kind` (`night` / `suite` / `mile`), `spins`, `pos: [[sütun, satır]…]`, `size`, `mult` (bonusun başlangıç topu) | Açılış spininden sonra, 3 / 4 / 5+ BONUS varsa. Satın alınan bonusta ve Mystery'de de önce açılış spini oynar. |
| `fsSpin` | `n` (kaçıncı bedava spin), `left` (bu spinden sonra kalan) | Her bedava spinin başı. |
| `steamroll` | `sym` (`L1`, `L2`, `L3`) | Yalnızca High Roller Suite: `fsSpin`'den hemen sonra, `reveal`'dan önce. O sembol bonusun sonuna kadar makaralardan kalkar (4. spinden sonra 10, 7. spinden sonra J, 10. spinden sonra Q; üçüncüsü yalnızca ek spin kazanılmışsa). |
| `retrigger` | `add` (+3), `pos`, `left` (yeni kalan) | Bedava spinde 3+ BONUS: spin bittikten sonra. Toplam spin 30'u geçmez. |
| `wincap` | `win` (500000) | Tur maks. kazanca (5.000×) ulaştı; tur burada biter (bonustaysa ardından `fsEnd`, sonra `finalWin`). |
| `fsEnd` | `win` (bonusun toplam kazancı), `size`, `mult` (bonusun bittiği top) | Bonus bitti. Toplam ekranı: `win` + "EN BÜYÜK TOP ×mult". |
| `finalWin` | `win` | Her turun son olayı; `payoutMultiplier` ile aynı. |

Notlar:
- Bir adımda aynı WILD iki farklı sembolün kümesinde olabilir; topa bir kez yapışır (`stuck` tekil hücre sayar).
- Külçe kazançsız spinde hiçbir şey yapmaz (tahtada görünür, olay yok). Kazanç olursa `win.nuggets` içinde gelir; sonradan düşen külçe de sonraki kazançlı adımda yapışır.
- `roll` modunda açılış düşüşünde her zaman en az bir küme vardır (kural; kartta yazar), yani `reveal`'dan sonra hep `win` gelir.
- Mystery Ride'da ilk iki BONUS her zaman 1. ve 2. sütundadır; sonuç (3 / 4 / 5 BONUS) kalan sütunlar düşerken görülür. Ara ekran yok.
- Ana oyunda (`base`, `ante`) top her spinde ×1'den başlar: `reveal.size === 1`. Bonusta `reveal.size` bir önceki spinin bittiği boydur.
- Sütun başına düşen yeni semboller yığınlıdır (aynı sembol üst üste gelme eğilimi); sahne için özel bir alan yok, `board` / `drop` yeterli.

## Tabloların okunacağı yer (`E.T`)
`T.pay` (küme ödemeleri; sütunlar 5 · 6 · 7 · 8–9 · 10–12 · 13–16 · 17+ = `T.sizeFrom`), `T.mults`, `T.steps`, `T.fs` (bonus başına spin, +spin,
başlangıç boyu, Steamroller takvimi), `T.roll` (One Big Roll başlangıç boyları ve payları), `T.mystery.p` (Mystery payları), `T.cost` (fiyatlar),
`T.need` (3 / 4 / 5 BONUS). Kurallar ve kart metinleri bu tablolardan yazılır; sayı elle kopyalanmaz. `E.MODES[mode] = { cost, label }`.

## Örnek tur: `E.playRound('suite', 247)` (High Roller Suite, motor v1.1, 358,15×)
Kısaltılmış; tam hali motorla üretilir. Burada açılış spini kazanır, top ×60'tan başlar, bir külçe, ek spin ve üç Steamroller adımı var.

```json
{"type":"reveal","board":"3642SW7S11222S42W91W555S622216","scatters":4,"count":0,"size":1,"mult":1}
{"type":"win","clusters":[{"sym":"L2","cells":[5,10,11,12,15,16],"pay":15}],"nuggets":[],"stuck":6,"count":6,"size":1,"mult":1,"pays":15}
{"type":"tumble","drop":["","7","W81","99","",""]}
{"type":"spinEnd","pays":15,"mult":1,"win":15}
{"type":"fsTrigger","kind":"suite","spins":8,"pos":[[0,4],[1,2],[2,3],[4,3]],"size":9,"mult":60}
{"type":"fsSpin","n":1,"left":7}
{"type":"reveal","board":"79265425W21151366S858S22256725","scatters":2,"count":0,"size":9,"mult":60}
{"type":"fsSpin","n":2,"left":6}
{"type":"reveal","board":"733332325955561261145813339263","scatters":0,"count":0,"size":9,"mult":60}
{"type":"win","clusters":[{"sym":"L3","cells":[1,2,3,4,6],"pay":10}],"nuggets":[],"stuck":5,"count":5,"size":9,"mult":60,"pays":10}
{"type":"tumble","drop":["3877","2","","","",""]}
{"type":"spinEnd","pays":10,"mult":60,"win":600}
 … (3–7. spinler: 5. spinden önce "steamroll L1"; 6. spinde külçe topu ×60 → ×100 yapar) …
{"type":"fsSpin","n":8,"left":0}
{"type":"steamroll","sym":"L2"}
{"type":"reveal","board":"43354687777355S33S4453S4554444","scatters":3,"count":16,"size":10,"mult":100}
{"type":"win","clusters":[{"sym":"L4","cells":[18,19,23,26,27,28,29],"pay":30}],"nuggets":[],"stuck":7,"count":23,"size":10,"mult":100,"pays":30}
{"type":"tumble","drop":["","","","67","6","3454"]}
{"type":"spinEnd","pays":30,"mult":100,"win":3000}
{"type":"retrigger","add":3,"pos":[[2,4],[3,2],[4,2]],"left":3}
{"type":"fsSpin","n":9,"left":2}
{"type":"reveal","board":"355S375694S8666653935545575555","scatters":2,"count":23,"size":10,"mult":100}
{"type":"win","clusters":[{"sym":"L5","cells":[16,20,21,23,24,26,27,28,29],"pay":65}],"nuggets":[],"stuck":9,"count":32,"size":11,"mult":250,"pays":65}
{"type":"tumble","drop":["","","","6","8664","W458"]}
{"type":"spinEnd","pays":65,"mult":250,"win":16250}
 … (10–11. spinler ×250 ile; 11. spinden önce "steamroll L3") …
{"type":"fsEnd","win":35800,"size":11,"mult":250}
{"type":"finalWin","win":35815}
```
9. spinin okunuşu: 9 A'lık (L5) küme 0,65× öder; 9 sembol yapışır (23 → 32, eşik 24 geçildi: ×100 → ×250; başlangıç boyu 9 ve 6. spindeki külçe dahil).
Zincir biter: **0,65 × ×250 = 162,5×**.

## Test ve kanıt için tur kimlikleri
`math/ornek-turlar.json` (yayın tablolarındaki kimlikler; sahte RGS'te `force` ile ya da replay ile oynatılır): sıfır kazanç, küçük ve kuruş altı
kazançlar, 20× / 50× / 150×, her bonusun tetiklenmesi, Golden Mile, Mystery'nin üç sonucu, her modda maks. kazanç, One Big Roll'un altı başlangıç
boyu, en uzun zincir ve en çok külçe. Dosyayı `node math/ornekler.js` yeniden üretir.
