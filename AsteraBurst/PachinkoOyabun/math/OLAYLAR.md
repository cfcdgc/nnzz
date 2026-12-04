# Pachinko Oyabun — olay sözleşmesi (matematik → sahne)

Kaynak: `engine.js` (tek kural kaynağı; `game/engine.js` bayt bayt aynı kopya). Kitap = `{ id, payoutMultiplier, events }`.
Bütün tutarlar **taban bahsin 1/100'ü** cinsinden tam sayı (`1150` = 11,5×). Son olay her zaman `finalWin`, `win === payoutMultiplier`.
Kitabı kurmak için: `Motor.playRound(mod, id)` (tarayıcıda `window.Motor`), örnek kimlikler `game/demo-pack.js` → `OYUN_PAKET.ornek`.

## Modlar (8)
| Mod | Bedel | Ne |
|---|---:|---|
| `low`, `medium`, `high` | 1 | Bir DROP: 5 gümüş top. Risk = cep değer tablosu |
| `low_ante`, `medium_ante`, `high_ante` | 1,5 | Aynı DROP, **Wide Tulip**: Start lalesine giriş daha sık (değerler aynı) |
| `fever` | 100 | Satılan Fever: kitap doğrudan `bonusStart` (from `'buy'`) ile başlar, `drop` yok |
| `kakuhen` | 300 | Satılan Kakuhen: aynı biçim |

## Tahta (sahnenin bilmesi gerekenler)
- **9 cep**, soldan sağa `cep` = 0…8, değerler simetrik (0 ve 8 en dış). Değer tabloları (topun payının katı; ekrana `×` ile yazılır):

  | Risk | 0 / 8 | 1 / 7 | 2 / 6 | 3 / 5 | 4 (orta) |
  |---|---:|---:|---:|---:|---:|
  | Low | ×6 | ×4 | ×1.7 | ×0.8 | ×0.45 |
  | Medium | ×50 | ×8 | ×2 | ×0.4 | ×0 |
  | High | ×250 | ×6 | ×1.2 | ×0.2 | ×0 |

  Özel turların cep tablosu `bonusStart.tablo` alanındadır: Low ve Medium DROP'larında `'medium'`, High DROP'larında `'high'`,
  satılan Fever/Kakuhen `'medium'`. Risk özel turların sıklığını da değiştirir (Low seyrek, Medium en sık, High seyrek ama High
  tablosunda dev). Cep üstündeki rakam o turda `taban × cepKat` olarak gösterilebilir: Medium tablosunda Fever/Kakuhen ×2 →
  ×100, ×16, ×4, ×0.8, ×0; Jackpot ×30 → ×1500, ×240, ×60, ×12, ×0. High tablosunda Fever/Kakuhen ×500, ×12, ×2.4, ×0.4, ×0;
  Jackpot ×7500, ×180, ×36, ×6, ×0 (en uzun yazı `x7500`).
  Cep malzemesi önerisi (K2): değer < 1 çelik, 1–9 camgöbeği emaye, ≥ 10 magenta neon + altın kenar.
- **Start lalesi** tahtanın ortasında; `lale: true` olan top laleye girer, üstündeki 3 ışıklık ekran döner, top sonra yine bir cebe düşer.
  DROP'taki altın top (gizli tetik) laleye hiç girmez; Jackpot'un 15 altın topu ise girebilir (her zaman `lale` alanına bak).
- **Işıklar** (`makara`, 3 değer, soldan sağa): `'C'` camgöbeği, `'M'` magenta, `'Y'` limon yeşili, `'A'` altın. Sonuç kitapta
  bellidir; ekran yalnız gösterir. Önerilen durma sırası **sol, sağ, orta**: Reach kitaplarında çift her zaman sol ve sağdadır
  (`makara[0] === makara[2] !== makara[1]`), "yok" kitaplarında üçü de farklıdır. Böylece sol = sağ olduğunda gösterilen gerilim
  yalnız ekrandaki duruma bağlıdır (Reach de, Fever de bu durumdan geçer; yapay "az kaldı" yok).
- **Yol tohumu** `tohum` (uint32): sahne çivi alanında bu tohumdan, topun `cep`'ine giden inandırıcı bir yolu deterministik hesaplar
  (ör. tohumdan beslenen kendi PRNG'si ile sol/sağ sekme dizisi kurup son satırlarda cebe zorlamak). `lale: true` ise yol Start
  lalesinden geçer, lale altından tekrar çivilere düşer. Topun nereye düşeceği kitapta bellidir; fizik yalnız görüntüdür.
  Alt çivi alanı ortadaki laleden en dış cebe (0/8) gidebilecek kadar geniş olmalı (Fever'da laleye giren top da dış cebe düşebilir).

## Top nesnesi (`Ball`)
```
{ i, altin, lale, makara: ['C','M','A'] | null, sonuc, cep, taban, cepKat, makaraKat, carpan, deger, tohum }
```
| Alan | Anlam |
|---|---|
| `i` | topun sırası (0'dan; DROP'ta 0–4, özel turda 0–19 / 0–14) |
| `altin` | altın top mu (DROP'ta: Oyabun's Jackpot'u açan gizli tetik; Jackpot'ta: 15 topun hepsi) |
| `lale` | Start lalesine girdi mi (`makara` yalnız o zaman dolu) |
| `makara` | 3 ışık ya da `null` |
| `sonuc` | DROP: `'yok'` · `'reach'` (×5) · `'fever'` · `'kakuhen'` · `'jackpot'` (altın top). Fever: `'yok'` · `'reach'` · `'uc'` (×10) · `'kakuhen'` (×10 + ardından Kakuhen; Fever başına bir kez, sonraki üç altın `'uc'`). Kakuhen: `'yok'` (+1) · `'reach'` (+1, top ×5) · `'uc'` (+5) · `'altin'` (+1 sonra ×3). Jackpot: `'yok'` · `'reach'` · `'uc'` |
| `cep` | 0–8 |
| `taban` | cebin basılı değeri, 1/100 (ör. `5000` = ×50) |
| `cepKat` | DROP 1 · Fever/Kakuhen 2 · Jackpot 30 |
| `makaraKat` | 1 · Reach 5 · üç aynı (Fever/Jackpot) 10 |
| `carpan` | Kakuhen'de bu top öderken geçerli biriken çarpan (giriş varsa güncellenmiş hali), başka yerde 1 |
| `deger` | topun kazancı, taban bahsin 1/100'ü: `taban × cepKat × makaraKat × carpan / 5` (her top oyun bedelinin beşte biri) |
| `tohum` | yol tohumu (uint32) |

## Olaylar (sırası)
1. `{ type: 'drop', risk: 'low'|'medium'|'high', ante: bool, balls: [Ball × 5], win }` — yalnız DROP modlarında, ilk olay. 5 top
   birlikte (kısa arayla) bırakılır; `win` 5 topun `deger` toplamı. Ekrandaki **canlı toplam çarpan** = biriken `deger` / 100.
2. Tetiklenen her özel tur için, top sırasıyla (önce bütün DROP topları iner, sonra özel turlar):
   - `{ type: 'bonusStart', kind: 'fever'|'kakuhen'|'jackpot', from, ball, tablo, balls, carpan }`
     `from`: `'ball'` (DROP'taki `ball` numaralı top açtı) · `'buy'` (satın alındı) · `'fever'` (Fever'daki üç altından sonra gelen
     Kakuhen). `tablo` bu turun cep tablosu (`'medium'` ya da `'high'`; bir turdaki bütün özel turlar aynı tabloda). `balls` topu sayısı (20 / 20 / 15), `carpan` başlangıç çarpanı (Kakuhen 1, diğerleri 1).
   - `{ type: 'bonusBall', kind, n, left, ball, carpan, win }` × `balls` — `n` 1'den, `left` kalan, `carpan` bu toptan sonraki
     Kakuhen çarpanı, `win` bu özel turun o ana kadarki toplamı.
   - (maks. kazanca ulaşılırsa) `{ type: 'wincap', win: 1000000 }` — tur orada durur, kalan toplar ve kalan özel turlar oynanmaz.
   - `{ type: 'bonusEnd', kind, balls, win, tamamlama }` — `balls` oynanan top, `win` özel turun toplamı (tamamlama dahil).
     `tamamlama` yalnız Jackpot'ta: 15 top 300×'ın altında kaldıysa oyabunun eklediği fark (kurallarda yazılı "en az 300×").
3. `{ type: 'finalWin', win }` — turun toplamı (= `payoutMultiplier`).

Bir DROP'ta birden çok özel tur olabilir (ör. iki top Fever açtı); Fever içindeki üç altın bir Kakuhen'i hemen o Fever'ın arkasına
ekler. Sıra her zaman kitaptaki olay sırasıdır.

## Katmanlı kimlikler
`id = katman × 10.000.000 + n`. DROP modları: `dogal` (özel tur yok) 1… · `fever` 10.000.001… · `kakuhen` 20.000.001… ·
`kakuhenUst` 30.000.001… · `jackpot` 40.000.001…. `fever` modu: `fever`, `yukselme` (Fever içinde üç altın → Kakuhen),
`yukselmeUst`. `kakuhen` modu: `kakuhen`, `kakuhenUst`. Sahne için kimliğin anlamı yok; yalnız örnek bulmayı kolaylaştırır.

## Örnek kitaplar
<!-- ORNEKLER -->
| Mod | kayip | kucuk | kazanc | reach | fever | kakuhen | feverKakuhen | jackpot | jackpotTamamlama | ustu1000x | maks |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `low` | — | 1 (0.77×) | 7 (1.02×) | 24 (0.81×) | 10000001 (254.28×) | 10000001 (254.28×) | 10000001 (254.28×) | 40000001 (1417.3×) | 40000003 (300.52×) | 10000720 (1132.29×) | 30000012 (10000×) |
| `medium` | 1 (0×) | 2 (0.16×) | 12 (2×) | 12 (2×) | 10000001 (69.04×) | 10000032 (251.92×) | 10000032 (251.92×) | 40000001 (958.24×) | 40000009 (300.4×) | 10000287 (1152.56×) | 30000176 (10000×) |
| `high` | 25 (0×) | 1 (0.36×) | 11 (1.2×) | 14 (2.48×) | 10000001 (118.32×) | 10000069 (1156.04×) | 10000069 (1156.04×) | 40000001 (3168.12×) | 40000033 (300.12×) | 10000005 (1011.36×) | 10013227 (10000×) |
| `low_ante` | — | 1 (0.59×) | 15 (1.84×) | 4 (1.06×) | 10000001 (60.04×) | 10000034 (177.86×) | 10000034 (177.86×) | 40000001 (344.08×) | 40000005 (300.59×) | 10000586 (1024.22×) | 30000120 (10000×) |
| `medium_ante` | 2 (0×) | 1 (0.64×) | 22 (2×) | 12 (0.96×) | 10000001 (65.76×) | 10000078 (716.08×) | 10000078 (716.08×) | 40000001 (950.48×) | 40000013 (300×) | 10000240 (1124.32×) | 30000026 (10000×) |
| `high_ante` | 18 (0×) | 1 (0.28×) | 19 (2.44×) | 2 (0.2×) | 10000001 (132.32×) | 10000021 (894.32×) | 10000021 (894.32×) | 40000001 (10000×) | 40000004 (300.36×) | 10000003 (1205.4×) | 10000810 (10000×) |
| `fever` | — | — | — | — | 1 (57.28×) | 10000001 (303.36×) | 10000001 (303.36×) | — | — | 10000016 (1372.96×) | 20000016 (10000×) |
| `kakuhen` | — | — | — | — | — | 1 (648.96×) | — | — | — | 62 (1244.96×) | 10000021 (10000×) |

Sütunlar: `kayip` 0 ödeyen · `kucuk` bedelin altında · `kazanc` özel tursuz, bedel ve üstü · `reach` özel tursuz, Reach'li top var · `fever`/`kakuhen`/`jackpot` o özel turu içeren ilk kitap · `feverKakuhen` Fever içinde üç altın → Kakuhen · `jackpotTamamlama` Jackpot 300×'e tamamlandı · `ustu1000x` 1.000× ve üstü (maks. altı) · `maks` 10.000×. Kitap: `Motor.playRound(mod, id)`.

### DROP, Reach: `medium` 12
```json
{ "id": 12, "payoutMultiplier": 200, "events": [
  { "type": "drop", "risk": "medium", "ante": false, "balls": [
    { "i": 0, "altin": false, "lale": true, "makara": [ "Y", "A", "Y" ], "sonuc": "reach", "cep": 2, "taban": 200, "cepKat": 1, "makaraKat": 5, "carpan": 1, "deger": 200, "tohum": 1464642554 },
    { "i": 1, "altin": false, "lale": false, "makara": null, "sonuc": "yok", "cep": 4, "taban": 0, "cepKat": 1, "makaraKat": 1, "carpan": 1, "deger": 0, "tohum": 903044647 },
    { "i": 2, "altin": false, "lale": true, "makara": [ "C", "A", "M" ], "sonuc": "yok", "cep": 4, "taban": 0, "cepKat": 1, "makaraKat": 1, "carpan": 1, "deger": 0, "tohum": 1423978018 },
    { "i": 3, "altin": false, "lale": false, "makara": null, "sonuc": "yok", "cep": 4, "taban": 0, "cepKat": 1, "makaraKat": 1, "carpan": 1, "deger": 0, "tohum": 3943009914 },
    { "i": 4, "altin": false, "lale": false, "makara": null, "sonuc": "yok", "cep": 4, "taban": 0, "cepKat": 1, "makaraKat": 1, "carpan": 1, "deger": 0, "tohum": 1474884100 } ], "win": 200 },
  { "type": "finalWin", "win": 200 } ]
}
```

### DROP → Fever (ilk 2 Fever topu): `medium` 10000001
```json
{ "id": 10000001, "payoutMultiplier": 6904, "events": [
  { "type": "drop", "risk": "medium", "ante": false, "balls": [
    { "i": 0, "altin": false, "lale": false, "makara": null, "sonuc": "yok", "cep": 4, "taban": 0, "cepKat": 1, "makaraKat": 1, "carpan": 1, "deger": 0, "tohum": 2709928774 },
    { "i": 1, "altin": false, "lale": false, "makara": null, "sonuc": "yok", "cep": 4, "taban": 0, "cepKat": 1, "makaraKat": 1, "carpan": 1, "deger": 0, "tohum": 1628126044 },
    { "i": 2, "altin": false, "lale": true, "makara": [ "M", "M", "M" ], "sonuc": "fever", "cep": 4, "taban": 0, "cepKat": 1, "makaraKat": 1, "carpan": 1, "deger": 0, "tohum": 3266995574 },
    { "i": 3, "altin": false, "lale": false, "makara": null, "sonuc": "yok", "cep": 4, "taban": 0, "cepKat": 1, "makaraKat": 1, "carpan": 1, "deger": 0, "tohum": 2500267319 },
    { "i": 4, "altin": false, "lale": false, "makara": null, "sonuc": "yok", "cep": 5, "taban": 40, "cepKat": 1, "makaraKat": 1, "carpan": 1, "deger": 8, "tohum": 1510158868 } ], "win": 8 },
  { "type": "bonusStart", "kind": "fever", "from": "ball", "ball": 2, "tablo": "medium", "balls": 20, "carpan": 1 },
  { "type": "bonusBall", "kind": "fever", "n": 1, "left": 19, "ball": { "i": 0, "altin": false, "lale": true, "makara": [ "Y", "M", "Y" ], "sonuc": "reach", "cep": 1, "taban": 800, "cepKat": 2, "makaraKat": 5, "carpan": 1, "deger": 1600, "tohum": 4056765229 }, "carpan": 1, "win": 1600 },
  { "type": "bonusBall", "kind": "fever", "n": 2, "left": 18, "ball": { "i": 1, "altin": false, "lale": false, "makara": null, "sonuc": "yok", "cep": 6, "taban": 200, "cepKat": 2, "makaraKat": 1, "carpan": 1, "deger": 80, "tohum": 640633486 }, "carpan": 1, "win": 1680 }, "…",
  { "type": "bonusEnd", "kind": "fever", "balls": 20, "win": 6896, "tamamlama": 0 },
  { "type": "finalWin", "win": 6904 } ]
}
```

### Satılan Kakuhen (ilk 3 top): `kakuhen` 1
```json
{ "id": 1, "payoutMultiplier": 64896, "events": [
  { "type": "bonusStart", "kind": "kakuhen", "from": "buy", "ball": null, "tablo": "medium", "balls": 20, "carpan": 1 },
  { "type": "bonusBall", "kind": "kakuhen", "n": 1, "left": 19, "ball": { "i": 0, "altin": false, "lale": false, "makara": null, "sonuc": "yok", "cep": 4, "taban": 0, "cepKat": 2, "makaraKat": 1, "carpan": 1, "deger": 0, "tohum": 529332279 }, "carpan": 1, "win": 0 },
  { "type": "bonusBall", "kind": "kakuhen", "n": 2, "left": 18, "ball": { "i": 1, "altin": false, "lale": true, "makara": [ "A", "C", "M" ], "sonuc": "yok", "cep": 6, "taban": 200, "cepKat": 2, "makaraKat": 1, "carpan": 2, "deger": 160, "tohum": 2007169993 }, "carpan": 2, "win": 160 },
  { "type": "bonusBall", "kind": "kakuhen", "n": 3, "left": 17, "ball": { "i": 2, "altin": false, "lale": false, "makara": null, "sonuc": "yok", "cep": 6, "taban": 200, "cepKat": 2, "makaraKat": 1, "carpan": 2, "deger": 160, "tohum": 288499860 }, "carpan": 2, "win": 320 }, "…",
  { "type": "bonusEnd", "kind": "kakuhen", "balls": 20, "win": 64896, "tamamlama": 0 },
  { "type": "finalWin", "win": 64896 } ]
}
```

### DROP → Oyabun's Jackpot (ilk 2 top): `medium` 40000001
```json
{ "id": 40000001, "payoutMultiplier": 95824, "events": [
  { "type": "drop", "risk": "medium", "ante": false, "balls": [
    { "i": 0, "altin": false, "lale": false, "makara": null, "sonuc": "yok", "cep": 4, "taban": 0, "cepKat": 1, "makaraKat": 1, "carpan": 1, "deger": 0, "tohum": 3143658481 },
    { "i": 1, "altin": true, "lale": false, "makara": null, "sonuc": "jackpot", "cep": 2, "taban": 200, "cepKat": 1, "makaraKat": 1, "carpan": 1, "deger": 40, "tohum": 3244405271 },
    { "i": 2, "altin": false, "lale": false, "makara": null, "sonuc": "yok", "cep": 5, "taban": 40, "cepKat": 1, "makaraKat": 1, "carpan": 1, "deger": 8, "tohum": 3627994036 },
    { "i": 3, "altin": false, "lale": false, "makara": null, "sonuc": "yok", "cep": 3, "taban": 40, "cepKat": 1, "makaraKat": 1, "carpan": 1, "deger": 8, "tohum": 33343452 },
    { "i": 4, "altin": false, "lale": false, "makara": null, "sonuc": "yok", "cep": 3, "taban": 40, "cepKat": 1, "makaraKat": 1, "carpan": 1, "deger": 8, "tohum": 851067759 } ], "win": 64 },
  { "type": "bonusStart", "kind": "jackpot", "from": "ball", "ball": 1, "tablo": "medium", "balls": 15, "carpan": 1 },
  { "type": "bonusBall", "kind": "jackpot", "n": 1, "left": 14, "ball": { "i": 0, "altin": true, "lale": true, "makara": [ "A", "C", "M" ], "sonuc": "yok", "cep": 2, "taban": 200, "cepKat": 30, "makaraKat": 1, "carpan": 1, "deger": 1200, "tohum": 4004475040 }, "carpan": 1, "win": 1200 },
  { "type": "bonusBall", "kind": "jackpot", "n": 2, "left": 13, "ball": { "i": 1, "altin": true, "lale": true, "makara": [ "C", "A", "M" ], "sonuc": "yok", "cep": 1, "taban": 800, "cepKat": 30, "makaraKat": 1, "carpan": 1, "deger": 4800, "tohum": 4238554804 }, "carpan": 1, "win": 6000 }, "…",
  { "type": "bonusEnd", "kind": "jackpot", "balls": 15, "win": 95760, "tamamlama": 0 },
  { "type": "finalWin", "win": 95824 } ]
}
```

### Maks. kazanç, satılan Kakuhen (ilk 1 top): `kakuhen` 10000021
```json
{ "id": 10000021, "payoutMultiplier": 1000000, "events": [
  { "type": "bonusStart", "kind": "kakuhen", "from": "buy", "ball": null, "tablo": "medium", "balls": 20, "carpan": 1 },
  { "type": "bonusBall", "kind": "kakuhen", "n": 1, "left": 19, "ball": { "i": 0, "altin": false, "lale": true, "makara": [ "A", "A", "A" ], "sonuc": "altin", "cep": 2, "taban": 200, "cepKat": 2, "makaraKat": 1, "carpan": 6, "deger": 480, "tohum": 1397091358 }, "carpan": 6, "win": 480 }, "…",
  { "type": "wincap", "win": 1000000 },
  { "type": "bonusEnd", "kind": "kakuhen", "balls": 18, "win": 1000000, "tamamlama": 0 },
  { "type": "finalWin", "win": 1000000 } ]
}
```
