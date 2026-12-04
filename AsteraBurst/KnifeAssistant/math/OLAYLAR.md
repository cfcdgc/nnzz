# Knife Assistant — olay sözleşmesi (matematik → sahne)

Kaynak: `engine.js` (tek kural kaynağı; tarayıcıda `window.Motor`). Kitap = `{ id, payoutMultiplier, events }`.
**Bütün tutarlar bahsin 1/100'ü** (`deger: 50` = ×0,5; `win: 123450` = ×1.234,5). `finalWin` her kitabın son olayıdır ve
`payoutMultiplier`'a eşittir. Kitap tam bir **tur**dur (round); bedava dönüş / spin yoktur: perdeler (act) aynı turun içindeki kısa atış dizileridir.

## Çark (sabit, `Motor.CARK`)
Halka başına dilim değerleri (1/100). Dilim `i`, `n` dilimli halkada çarkın sıfır işaretinden **saat yönünde** `[i, i+1) × 360/n` derece aralığıdır.
Değerler dilimlere kodla/atlasla boyanır; sahne sayıları `Motor.CARK`'tan okur, elle yazmaz.

| Halka | Dilim | Değerler (×) |
|---|---|---|
| `dis` (dış) | 16 | 0 · 0,2 · 0 · 0,5 · 0 · 0,3 · 0 · 1 · 0 · 0,4 · 0 · 0,6 · 0 · 0,2 · 0 · 0,8 |
| `orta` | 12 | 1 · 2,5 · 1,5 · 3 · 1,5 · 5 · 2 · 5 · 1,5 · 4 · 2 · 10 |
| `ic` (Kıl Payı) | 8 | 25 · 100 · 50 · 1000 · 75 · 250 · 40 · 500 |

Perdelerde (act) **0 dilimleri örtülür** (bıçak yalnız değerli dilime saplanır: `Motor.ACIK`); Fire Wheel'de dış halka değerleri ×2
(`actBasla.disCarpan`), Death Wheel'de dış halkaya bıçak gelmez.

## Olaylar (sırayla)

### Bıçak modları (`base`, `x5`, `x10`, `base_ante`, `x5_ante`, `x10_ante`)
1. `tur` — `{ bicakSayisi: 1|5|10, ante: bool (Gold Knives), yon: 1|-1 }` (`yon`: çarkın dönüş yönü, saat yönü = 1).
2. `bicak` × `bicakSayisi` — atış sırasıyla (`sira` 1..n). Alanlar aşağıda.
3. `carkDur` — `{ aci }` çarkın turun sonunda durduğu açı (0–359,9 derece; sıfır işaretinin konumu).
4. `turKazanc` — `{ win }` bıçakların toplamı (0 olabilir).
5. `actTetik` (yalnız altın bıçak varsa) — `{ acts: [{ kind, sira, halka }] }`: her altın bıçak bir perde açar, **oynanma sırasıyla**
   (önce en içteki halka: `death` → `fire` → `blindfold`; aynı halkada atış sırası). `sira` = perdeyi açan altın bıçağın atış sırası.
6. Her perde için perde bloğu (aşağıda).
7. `finalWin` — `{ win }`.

### Satılan perde modları (`blindfold` 100×, `firewheel` 300×)
Tur bıçağı yok: doğrudan perde bloğu (`satin: true`), sonra `finalWin`.

### Perde bloğu
1. `actBasla` — `{ kind: 'blindfold'|'fire'|'death', sira (bu turda kaçıncı perde), actSayisi, satin, atis, alkisBas, alkisArtis, disCarpan, taban }`.
   Blindfold: 10 atış, alkış ×1, +1. Fire: 10 atış, alkış ×3, +2, dış ×2. Death: 8 atış (asistan atar), alkış ×10, +5, `taban: 30000` (en az ×300).
   Perde temiz çarkla başlar (turun bıçakları çekilir; katlama sayacı sıfırdan).
2. `bicak` × `atis` — `act: kind`, `alkis` = `alkisBas + alkisArtis × (sira − 1)`, `kalan` = kalan atış.
3. `carkDur` — `{ aci }`.
4. `taban` (yalnız Death Wheel toplamı ×300'ün altında kaldıysa) — `{ kind, onceki, yeni: 30000 }`: perde toplamı ×300'e tamamlanır, ekranda gösterilir.
5. `actSon` — `{ kind, atis (oynanan), win (bu perdenin toplamı), kalanAct (sonra gelecek perde sayısı) }`.

### `wincap`
`{ win: 1000000 }` — toplam ×10.000'e ulaştığı **bıçaktan hemen sonra** gelir. Tur orada durur: o perdenin kalan atışları atılmaz
(`carkDur`, `actSon` yine gelir, `actSon.atis` < `atis`), sonraki perdeler oynanmaz.

## `bicak` alanları
| Alan | Anlam |
|---|---|
| `sira` | atış sırası (turda 1..n; perdede 1..atis) |
| `act` | `null` (tur bıçağı) ya da perde türü |
| `altin` | altın bıçak (yalnız tur bıçağında; perdede hep `false`) |
| `sekme` | bıçak jantta sekip düştü (0 öder; `halka: null`, `dilim: -1`); altın bıçak sekmez |
| `halka`, `dilim` | saplandığı halka (`dis`/`orta`/`ic`) ve dilim numarası |
| `deger` | dilimin ödenen değeri (1/100; Fire Wheel'de dış ×2 uygulanmış) |
| `katSayisi` | katlama: bu turda/perdede o dilime giren k. bıçak 2^(k−1) (1, 2, 4, 8 …); sekmede 0 |
| `alkis` | alkış çarpanı (tur bıçağında 1) |
| `kazanc` | `deger × katSayisi × alkis` |
| `dilimToplam` | o dilimin bu turda/perdede ödediği toplam (ekranda büyüyen dilim toplamı) |
| `toplam` | turun o ana kadarki toplamı (≤ 1000000; ekrandaki canlı toplam çarpan) |
| `kalan` | (yalnız perdede) kalan atış |
| `sapma` | dilim içinde açısal sapma, −0,8..0,8 × yarım dilim genişliği (sekmede: jantta çarpma noktası tohumu) |
| `yaricap` | halka bandı içinde radyal konum, 0,25..0,75 (0 = iç kenar) |
| `tohum` | 0..65535, görsel çeşitlilik (bıçak eğimi, titreşim, kıvılcım) |

## Örnek kitaplar
Kimlikler `game/demo-pack.js` → `window.OYUN_PAKET.ornek[mod]` (alanlar: `blindfold`, `fire`, `death`, `ikiAct`, `taban`, `kayip`,
`kucuk`, `buyuk1000`, `maks`, `kilpayi`). `Motor.playRound(mod, id)` aynı kitabı üretir. Aşağıdaki liste son derlemeden (`math/run.js`).

<!-- ornekler -->
| Mod | kayip | kucuk | kilpayi | blindfold | fire | death | ikiAct | taban | buyuk1000 | maks |
|---|---|---|---|---|---|---|---|---|---|---|
| `base` | 1 | 3 | 10000001 | 20000001 | 30000001 | 40000001 | — | — | 10000008 | 20032663 |
| `x5` | 11 | 1 | 10000001 | 20000001 | 30000001 | 40000001 | 30000044 | — | 10000004 | 20002059 |
| `x10` | 299 | 1 | 55930 | 20000001 | 30000001 | 40000001 | 30000007 | — | 10000006 | 20014948 |
| `base_ante` | 1 | 6 | 10000001 | 20000001 | 30000001 | 40000001 | — | — | 10000011 | 20024186 |
| `x5_ante` | 37 | 1 | 167331 | 20000001 | 30000001 | 40000001 | 30000018 | — | 10000002 | 20020041 |
| `x10_ante` | 911 | 1 | 92977 | 20000001 | 30000001 | 40000001 | 30000016 | — | 10000002 | 30000230 |
| `blindfold` | — | 1 | — | 1 | — | — | — | — | 2273 | 10000024 |
| `firewheel` | — | 1 | — | — | 1 | — | — | — | 162 | 10000015 |

**base, düz tur (1 bıçak)** — `base` id `3`, payoutMultiplier 80 (×0.8)
```json
{ "id": 3, "payoutMultiplier": 80, "events": [
  {"type":"tur","bicakSayisi":1,"ante":false,"yon":1},
  {"type":"bicak","sira":1,"act":null,"altin":false,"sekme":false,"halka":"dis","dilim":15,"deger":80,"katSayisi":1,"alkis":1,"kazanc":80,"dilimToplam":80,"toplam":80,"sapma":-0.151,"yaricap":0.71,"tohum":32923},
  {"type":"carkDur","aci":83.1},
  {"type":"turKazanc","win":80},
  {"type":"finalWin","win":80}
] }
```

**base, altın bıçak dış halkada → Blindfold Act** — `base` id `20000001`, payoutMultiplier 6880 (×68.8)
```json
{ "id": 20000001, "payoutMultiplier": 6880, "events": [
  {"type":"tur","bicakSayisi":1,"ante":false,"yon":-1},
  {"type":"bicak","sira":1,"act":null,"altin":true,"sekme":false,"halka":"dis","dilim":8,"deger":0,"katSayisi":1,"alkis":1,"kazanc":0,"dilimToplam":0,"toplam":0,"sapma":-0.51,"yaricap":0.287,"tohum":2978},
  {"type":"carkDur","aci":201},
  {"type":"turKazanc","win":0},
  {"type":"actTetik","acts":[{"kind":"blindfold","sira":1,"halka":"dis"}]},
  {"type":"actBasla","kind":"blindfold","sira":1,"actSayisi":1,"satin":false,"atis":10,"alkisBas":1,"alkisArtis":1,"disCarpan":1,"taban":0},
  {"type":"bicak","sira":1,"act":"blindfold","altin":false,"sekme":false,"halka":"dis","dilim":9,"deger":40,"katSayisi":1,"alkis":1,"kazanc":40,"dilimToplam":40,"toplam":40,"kalan":9,"sapma":-0.732,"yaricap":0.544,"tohum":12007},
  {"type":"bicak","sira":2,"act":"blindfold","altin":false,"sekme":false,"halka":"dis","dilim":1,"deger":20,"katSayisi":1,"alkis":2,"kazanc":40,"dilimToplam":40,"toplam":80,"kalan":8,"sapma":-0.651,"yaricap":0.566,"tohum":43585},
  {"type":"bicak","sira":3,"act":"blindfold","altin":false,"sekme":false,"halka":"dis","dilim":5,"deger":30,"katSayisi":1,"alkis":3,"kazanc":90,"dilimToplam":90,"toplam":170,"kalan":7,"sapma":-0.181,"yaricap":0.576,"tohum":12157},
  {"type":"bicak","sira":4,"act":"blindfold","altin":false,"sekme":false,"halka":"dis","dilim":9,"deger":40,"katSayisi":2,"alkis":4,"kazanc":320,"dilimToplam":360,"toplam":490,"kalan":6,"sapma":0.038,"yaricap":0.303,"tohum":19600},
  {"type":"bicak","sira":5,"act":"blindfold","altin":false,"sekme":false,"halka":"dis","dilim":13,"deger":20,"katSayisi":1,"alkis":5,"kazanc":100,"dilimToplam":100,"toplam":590,"kalan":5,"sapma":0.613,"yaricap":0.278,"tohum":5420},
  {"type":"bicak","sira":6,"act":"blindfold","altin":false,"sekme":false,"halka":"dis","dilim":5,"deger":30,"katSayisi":2,"alkis":6,"kazanc":360,"dilimToplam":450,"toplam":950,"kalan":4,"sapma":-0.622,"yaricap":0.564,"tohum":53884},
  {"type":"bicak","sira":7,"act":"blindfold","altin":false,"sekme":false,"halka":"orta","dilim":8,"deger":150,"katSayisi":1,"alkis":7,"kazanc":1050,"dilimToplam":1050,"toplam":2000,"kalan":3,"sapma":0.739,"yaricap":0.359,"tohum":38295},
  {"type":"bicak","sira":8,"act":"blindfold","altin":false,"sekme":false,"halka":"dis","dilim":7,"deger":100,"katSayisi":1,"alkis":8,"kazanc":800,"dilimToplam":800,"toplam":2800,"kalan":2,"sapma":-0.729,"yaricap":0.265,"tohum":63512},
  {"type":"bicak","sira":9,"act":"blindfold","altin":false,"sekme":false,"halka":"dis","dilim":5,"deger":30,"katSayisi":4,"alkis":9,"kazanc":1080,"dilimToplam":1530,"toplam":3880,"kalan":1,"sapma":0.685,"yaricap":0.723,"tohum":26652},
  {"type":"bicak","sira":10,"act":"blindfold","altin":false,"sekme":false,"halka":"orta","dilim":8,"deger":150,"katSayisi":2,"alkis":10,"kazanc":3000,"dilimToplam":4050,"toplam":6880,"kalan":0,"sapma":0.212,"yaricap":0.626,"tohum":6800},
  {"type":"carkDur","aci":332.6},
  {"type":"actSon","kind":"blindfold","atis":10,"win":6880,"kalanAct":0},
  {"type":"finalWin","win":6880}
] }
```

**x10, 10 bıçak, katlama ve perde** — `x10` id `30000001`, payoutMultiplier 21490 (×214.9)
```json
{ "id": 30000001, "payoutMultiplier": 21490, "events": [
  {"type":"tur","bicakSayisi":10,"ante":false,"yon":1},
  {"type":"bicak","sira":1,"act":null,"altin":false,"sekme":false,"halka":"dis","dilim":13,"deger":20,"katSayisi":1,"alkis":1,"kazanc":20,"dilimToplam":20,"toplam":20,"sapma":-0.227,"yaricap":0.28,"tohum":15470},
  {"type":"bicak","sira":2,"act":null,"altin":false,"sekme":false,"halka":"dis","dilim":2,"deger":0,"katSayisi":1,"alkis":1,"kazanc":0,"dilimToplam":0,"toplam":20,"sapma":-0.627,"yaricap":0.643,"tohum":17316},
  {"type":"bicak","sira":3,"act":null,"altin":false,"sekme":true,"halka":null,"dilim":-1,"deger":0,"katSayisi":0,"alkis":1,"kazanc":0,"dilimToplam":0,"toplam":20,"sapma":-0.09,"yaricap":0.57,"tohum":10744},
  {"type":"bicak","sira":4,"act":null,"altin":false,"sekme":false,"halka":"dis","dilim":4,"deger":0,"katSayisi":1,"alkis":1,"kazanc":0,"dilimToplam":0,"toplam":20,"sapma":0.769,"yaricap":0.711,"tohum":2859},
  {"type":"bicak","sira":5,"act":null,"altin":false,"sekme":false,"halka":"dis","dilim":2,"deger":0,"katSayisi":2,"alkis":1,"kazanc":0,"dilimToplam":0,"toplam":20,"sapma":0.615,"yaricap":0.253,"tohum":28861},
  {"type":"bicak","sira":6,"act":null,"altin":false,"sekme":true,"halka":null,"dilim":-1,"deger":0,"katSayisi":0,"alkis":1,"kazanc":0,"dilimToplam":0,"toplam":20,"sapma":0.727,"yaricap":0.363,"tohum":49582},
  {"type":"bicak","sira":7,"act":null,"altin":false,"sekme":true,"halka":null,"dilim":-1,"deger":0,"katSayisi":0,"alkis":1,"kazanc":0,"dilimToplam":0,"toplam":20,"sapma":-0.663,"yaricap":0.322,"tohum":65261},
  {"type":"bicak","sira":8,"act":null,"altin":true,"sekme":false,"halka":"orta","dilim":9,"deger":400,"katSayisi":1,"alkis":1,"kazanc":400,"dilimToplam":400,"toplam":420,"sapma":0.752,"yaricap":0.645,"tohum":8982},
  {"type":"bicak","sira":9,"act":null,"altin":false,"sekme":true,"halka":null,"dilim":-1,"deger":0,"katSayisi":0,"alkis":1,"kazanc":0,"dilimToplam":0,"toplam":420,"sapma":-0.612,"yaricap":0.42,"tohum":13540},
  {"type":"bicak","sira":10,"act":null,"altin":false,"sekme":false,"halka":"dis","dilim":3,"deger":50,"katSayisi":1,"alkis":1,"kazanc":50,"dilimToplam":50,"toplam":470,"sapma":-0.352,"yaricap":0.421,"tohum":56045},
  {"type":"carkDur","aci":20.6},
  {"type":"turKazanc","win":470},
  {"type":"actTetik","acts":[{"kind":"fire","sira":8,"halka":"orta"}]},
  {"type":"actBasla","kind":"fire","sira":1,"actSayisi":1,"satin":false,"atis":10,"alkisBas":3,"alkisArtis":2,"disCarpan":2,"taban":0},
  {"type":"bicak","sira":1,"act":"fire","altin":false,"sekme":false,"halka":"orta","dilim":2,"deger":150,"katSayisi":1,"alkis":3,"kazanc":450,"dilimToplam":450,"toplam":920,"kalan":9,"sapma":0.702,"yaricap":0.304,"tohum":33845},
  {"type":"bicak","sira":2,"act":"fire","altin":false,"sekme":false,"halka":"dis","dilim":9,"deger":80,"katSayisi":1,"alkis":5,"kazanc":400,"dilimToplam":400,"toplam":1320,"kalan":8,"sapma":0.143,"yaricap":0.309,"tohum":61971},
  {"type":"bicak","sira":3,"act":"fire","altin":false,"sekme":false,"halka":"dis","dilim":11,"deger":120,"katSayisi":1,"alkis":7,"kazanc":840,"dilimToplam":840,"toplam":2160,"kalan":7,"sapma":0.468,"yaricap":0.716,"tohum":59994},
  {"type":"bicak","sira":4,"act":"fire","altin":false,"sekme":false,"halka":"orta","dilim":1,"deger":250,"katSayisi":1,"alkis":9,"kazanc":2250,"dilimToplam":2250,"toplam":4410,"kalan":6,"sapma":-0.585,"yaricap":0.719,"tohum":45738},
  {"type":"bicak","sira":5,"act":"fire","altin":false,"sekme":false,"halka":"orta","dilim":6,"deger":200,"katSayisi":1,"alkis":11,"kazanc":2200,"dilimToplam":2200,"toplam":6610,"kalan":5,"sapma":-0.052,"yaricap":0.68,"tohum":29162},
  {"type":"bicak","sira":6,"act":"fire","altin":false,"sekme":false,"halka":"dis","dilim":13,"deger":40,"katSayisi":1,"alkis":13,"kazanc":520,"dilimToplam":520,"toplam":7130,"kalan":4,"sapma":0.503,"yaricap":0.498,"tohum":13546},
  {"type":"bicak","sira":7,"act":"fire","altin":false,"sekme":false,"halka":"dis","dilim":1,"deger":40,"katSayisi":1,"alkis":15,"kazanc":600,"dilimToplam":600,"toplam":7730,"kalan":3,"sapma":-0.552,"yaricap":0.333,"tohum":59758},
  {"type":"bicak","sira":8,"act":"fire","altin":false,"sekme":false,"halka":"dis","dilim":13,"deger":40,"katSayisi":2,"alkis":17,"kazanc":1360,"dilimToplam":1880,"toplam":9090,"kalan":2,"sapma":-0.064,"yaricap":0.461,"tohum":32857},
  {"type":"bicak","sira":9,"act":"fire","altin":false,"sekme":false,"halka":"dis","dilim":3,"deger":100,"katSayisi":1,"alkis":19,"kazanc":1900,"dilimToplam":1900,"toplam":10990,"kalan":1,"sapma":0.453,"yaricap":0.255,"tohum":9826},
  {"type":"bicak","sira":10,"act":"fire","altin":false,"sekme":false,"halka":"orta","dilim":7,"deger":500,"katSayisi":1,"alkis":21,"kazanc":10500,"dilimToplam":10500,"toplam":21490,"kalan":0,"sapma":0.733,"yaricap":0.289,"tohum":3329},
  {"type":"carkDur","aci":30},
  {"type":"actSon","kind":"fire","atis":10,"win":21020,"kalanAct":0},
  {"type":"finalWin","win":21490}
] }
```

**blindfold (satılan perde, 100×)** — `blindfold` id `1`, payoutMultiplier 7520 (×75.2)
```json
{ "id": 1, "payoutMultiplier": 7520, "events": [
  {"type":"actBasla","kind":"blindfold","sira":1,"actSayisi":1,"satin":true,"atis":10,"alkisBas":1,"alkisArtis":1,"disCarpan":1,"taban":0},
  {"type":"bicak","sira":1,"act":"blindfold","altin":false,"sekme":false,"halka":"dis","dilim":3,"deger":50,"katSayisi":1,"alkis":1,"kazanc":50,"dilimToplam":50,"toplam":50,"kalan":9,"sapma":-0.099,"yaricap":0.389,"tohum":3299},
  {"type":"bicak","sira":2,"act":"blindfold","altin":false,"sekme":false,"halka":"dis","dilim":3,"deger":50,"katSayisi":2,"alkis":2,"kazanc":200,"dilimToplam":250,"toplam":250,"kalan":8,"sapma":0.022,"yaricap":0.3,"tohum":39910},
  {"type":"bicak","sira":3,"act":"blindfold","altin":false,"sekme":false,"halka":"orta","dilim":9,"deger":400,"katSayisi":1,"alkis":3,"kazanc":1200,"dilimToplam":1200,"toplam":1450,"kalan":7,"sapma":-0.6,"yaricap":0.677,"tohum":36510},
  {"type":"bicak","sira":4,"act":"blindfold","altin":false,"sekme":false,"halka":"orta","dilim":10,"deger":200,"katSayisi":1,"alkis":4,"kazanc":800,"dilimToplam":800,"toplam":2250,"kalan":6,"sapma":0.262,"yaricap":0.698,"tohum":18291},
  {"type":"bicak","sira":5,"act":"blindfold","altin":false,"sekme":false,"halka":"orta","dilim":8,"deger":150,"katSayisi":1,"alkis":5,"kazanc":750,"dilimToplam":750,"toplam":3000,"kalan":5,"sapma":0.216,"yaricap":0.371,"tohum":51515},
  {"type":"bicak","sira":6,"act":"blindfold","altin":false,"sekme":false,"halka":"dis","dilim":11,"deger":60,"katSayisi":1,"alkis":6,"kazanc":360,"dilimToplam":360,"toplam":3360,"kalan":4,"sapma":0.123,"yaricap":0.412,"tohum":37009},
  {"type":"bicak","sira":7,"act":"blindfold","altin":false,"sekme":false,"halka":"dis","dilim":15,"deger":80,"katSayisi":1,"alkis":7,"kazanc":560,"dilimToplam":560,"toplam":3920,"kalan":3,"sapma":-0.486,"yaricap":0.689,"tohum":33476},
  {"type":"bicak","sira":8,"act":"blindfold","altin":false,"sekme":false,"halka":"dis","dilim":1,"deger":20,"katSayisi":1,"alkis":8,"kazanc":160,"dilimToplam":160,"toplam":4080,"kalan":2,"sapma":0.653,"yaricap":0.476,"tohum":64988},
  {"type":"bicak","sira":9,"act":"blindfold","altin":false,"sekme":false,"halka":"dis","dilim":15,"deger":80,"katSayisi":2,"alkis":9,"kazanc":1440,"dilimToplam":2000,"toplam":5520,"kalan":1,"sapma":0.392,"yaricap":0.565,"tohum":51468},
  {"type":"bicak","sira":10,"act":"blindfold","altin":false,"sekme":false,"halka":"dis","dilim":3,"deger":50,"katSayisi":4,"alkis":10,"kazanc":2000,"dilimToplam":2250,"toplam":7520,"kalan":0,"sapma":0.374,"yaricap":0.643,"tohum":59171},
  {"type":"carkDur","aci":289.3},
  {"type":"actSon","kind":"blindfold","atis":10,"win":7520,"kalanAct":0},
  {"type":"finalWin","win":7520}
] }
```

**x10, Death Wheel (doğal en üst olay)** — `x10` id `40000001`, payoutMultiplier 267700 (×2677)
```json
{ "id": 40000001, "payoutMultiplier": 267700, "events": [
  {"type":"tur","bicakSayisi":10,"ante":false,"yon":1},
  {"type":"bicak","sira":1,"act":null,"altin":false,"sekme":false,"halka":"dis","dilim":14,"deger":0,"katSayisi":1,"alkis":1,"kazanc":0,"dilimToplam":0,"toplam":0,"sapma":-0.341,"yaricap":0.277,"tohum":20441},
  {"type":"bicak","sira":2,"act":null,"altin":false,"sekme":false,"halka":"orta","dilim":8,"deger":150,"katSayisi":1,"alkis":1,"kazanc":150,"dilimToplam":150,"toplam":150,"sapma":0.369,"yaricap":0.686,"tohum":43622},
  {"type":"bicak","sira":3,"act":null,"altin":false,"sekme":false,"halka":"dis","dilim":15,"deger":80,"katSayisi":1,"alkis":1,"kazanc":80,"dilimToplam":80,"toplam":230,"sapma":0.539,"yaricap":0.461,"tohum":10096},
  {"type":"bicak","sira":4,"act":null,"altin":false,"sekme":false,"halka":"dis","dilim":15,"deger":80,"katSayisi":2,"alkis":1,"kazanc":160,"dilimToplam":240,"toplam":390,"sapma":0.454,"yaricap":0.346,"tohum":24394},
  {"type":"bicak","sira":5,"act":null,"altin":true,"sekme":false,"halka":"ic","dilim":3,"deger":100000,"katSayisi":1,"alkis":1,"kazanc":100000,"dilimToplam":100000,"toplam":100390,"sapma":0.799,"yaricap":0.728,"tohum":6862},
  {"type":"bicak","sira":6,"act":null,"altin":false,"sekme":false,"halka":"dis","dilim":1,"deger":20,"katSayisi":1,"alkis":1,"kazanc":20,"dilimToplam":20,"toplam":100410,"sapma":0.475,"yaricap":0.259,"tohum":18572},
  {"type":"bicak","sira":7,"act":null,"altin":false,"sekme":false,"halka":"orta","dilim":11,"deger":1000,"katSayisi":1,"alkis":1,"kazanc":1000,"dilimToplam":1000,"toplam":101410,"sapma":-0.498,"yaricap":0.423,"tohum":17064},
  {"type":"bicak","sira":8,"act":null,"altin":false,"sekme":false,"halka":"dis","dilim":9,"deger":40,"katSayisi":1,"alkis":1,"kazanc":40,"dilimToplam":40,"toplam":101450,"sapma":-0.123,"yaricap":0.419,"tohum":4288},
  {"type":"bicak","sira":9,"act":null,"altin":false,"sekme":true,"halka":null,"dilim":-1,"deger":0,"katSayisi":0,"alkis":1,"kazanc":0,"dilimToplam":0,"toplam":101450,"sapma":0.12,"yaricap":0.494,"tohum":12643},
  {"type":"bicak","sira":10,"act":null,"altin":false,"sekme":true,"halka":null,"dilim":-1,"deger":0,"katSayisi":0,"alkis":1,"kazanc":0,"dilimToplam":0,"toplam":101450,"sapma":0.709,"yaricap":0.515,"tohum":11881},
  {"type":"carkDur","aci":178.4},
  {"type":"turKazanc","win":101450},
  {"type":"actTetik","acts":[{"kind":"death","sira":5,"halka":"ic"}]},
  {"type":"actBasla","kind":"death","sira":1,"actSayisi":1,"satin":false,"atis":8,"alkisBas":10,"alkisArtis":5,"disCarpan":1,"taban":30000},
  {"type":"bicak","sira":1,"act":"death","altin":false,"sekme":false,"halka":"orta","dilim":11,"deger":1000,"katSayisi":1,"alkis":10,"kazanc":10000,"dilimToplam":10000,"toplam":111450,"kalan":7,"sapma":-0.068,"yaricap":0.322,"tohum":39357},
  {"type":"bicak","sira":2,"act":"death","altin":false,"sekme":false,"halka":"orta","dilim":4,"deger":150,"katSayisi":1,"alkis":15,"kazanc":2250,"dilimToplam":2250,"toplam":113700,"kalan":6,"sapma":0.351,"yaricap":0.683,"tohum":63826},
  {"type":"bicak","sira":3,"act":"death","altin":false,"sekme":false,"halka":"orta","dilim":8,"deger":150,"katSayisi":1,"alkis":20,"kazanc":3000,"dilimToplam":3000,"toplam":116700,"kalan":5,"sapma":0.679,"yaricap":0.369,"tohum":14889},
  {"type":"bicak","sira":4,"act":"death","altin":false,"sekme":false,"halka":"orta","dilim":7,"deger":500,"katSayisi":1,"alkis":25,"kazanc":12500,"dilimToplam":12500,"toplam":129200,"kalan":4,"sapma":-0.203,"yaricap":0.732,"tohum":24299},
  {"type":"bicak","sira":5,"act":"death","altin":false,"sekme":false,"halka":"orta","dilim":7,"deger":500,"katSayisi":2,"alkis":30,"kazanc":30000,"dilimToplam":42500,"toplam":159200,"kalan":3,"sapma":-0.247,"yaricap":0.594,"tohum":9439},
  {"type":"bicak","sira":6,"act":"death","altin":false,"sekme":false,"halka":"orta","dilim":8,"deger":150,"katSayisi":2,"alkis":35,"kazanc":10500,"dilimToplam":13500,"toplam":169700,"kalan":2,"sapma":0.712,"yaricap":0.461,"tohum":54071},
  {"type":"bicak","sira":7,"act":"death","altin":false,"sekme":false,"halka":"orta","dilim":6,"deger":200,"katSayisi":1,"alkis":40,"kazanc":8000,"dilimToplam":8000,"toplam":177700,"kalan":1,"sapma":0.579,"yaricap":0.476,"tohum":61455},
  {"type":"bicak","sira":8,"act":"death","altin":false,"sekme":false,"halka":"orta","dilim":7,"deger":500,"katSayisi":4,"alkis":45,"kazanc":90000,"dilimToplam":132500,"toplam":267700,"kalan":0,"sapma":0.708,"yaricap":0.418,"tohum":16043},
  {"type":"carkDur","aci":24.6},
  {"type":"actSon","kind":"death","atis":8,"win":166250,"kalanAct":0},
  {"type":"finalWin","win":267700}
] }
```
