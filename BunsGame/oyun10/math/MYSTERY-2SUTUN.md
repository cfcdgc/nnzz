# BG30 Octopus Underhand — Mystery 2 sütun (2 Aralık 2026, kurallar.md §6)

İş tanımı: `orkestra/k2-2aralik/MYSTERY-2SUTUN.md`. Commit yok, Studio yok, 0 $.

## Ne değişti
- `engine.js` (= `game/engine.js`, bayt bayt): yalnız `playRound`'un Mystery dalı. Eskiden `pickCols(rng, ALL_COLS, need)`; şimdi
  `[0, 1].concat(pickCols(rng, MYSTERY_REST, need − 2))`: 1. ve 2. makarada her zaman zar, kalanlar 3–7. makaradan eşit olasılıkla.
  Ortak işlevler (`pickCols`, `playSpin`, `drawScat`) ve diğer modların RNG sırası aynı. `reveal.bonus`, `scatters`, `anticipation` alan
  adları aynı; `anticipation` her Mystery'de `[0,0,1,1,1,1,1]` (ekranda 2 zar görünür görünmez 3–7 yavaşlar).
- `math/run.js`: `--modes <m> --merge` bayrağı. Yalnız o modu yeniden üretir; `report.json` (bütün modlar, `engineSha256`, kontroller
  yeniden, `fullBuild` true) ve `game/demo-pack.js` (yalnız o modun kimlikleri) birleştirilir; `index.json` ve diğer modlar yazılmaz.
- `math/verify.js`: Mystery alım spininde 1–2. makarada 2 zar kontrolü.
- Derleme: `node orkestra/sira.js BG30-mystery -- node math/run.js --modes mystery --merge` (`math/build-mystery.log`, 362 sn).

## Kontrol
1. **1–2. makarada ≥ 2 zar:** 87.741 Mystery kitabının **87.741'i (%100)** (`node math/mystery-2sutun.js . buns` → `math/mystery-2sutun.txt`).
2. **Zar sayısı dağılımı (alım spini):** Riverboat Night 30.599 kitap hepsi 3 · All Eight Arms 26.444 hepsi 4 · Stacked Deck 30.698 hepsi 5;
   her sonuçta 1–2. makaradaki en düşük sayı 2. Boş sonuç yok (Buns kuralı).
3. **Paylar (yayın ağırlıkları):** %50,00000 / %35,00000 / %15,00000 (`report.json` `mysteryShares` true, verify katman payı geçti).
4. `node math/verify.js` → **"All checks passed."** (`math/verify.log`, 6 mod, tam doğrulama). `report.json` `checks` **16/16 true**.
   (`notes.tiltWithinDesignTarget0_03` false eskiden de öyleydi: aceup −0,045, arms −0,0455; Mystery −0,0157.)
5. `node studio-kit/orkestra/araclar/mystery-taban.js publish 175` (`math/mystery-taban.txt`):

| sonuç (zar) | pay | ort. | min | p10 | medyan | fiyat altı |
|---|---:|---:|---:|---:|---:|---:|
| Riverboat Night (3) | %50 | 30,8× | 0 | 2,8× | 14,1× | %97,9 |
| All Eight Arms (4) | %35 | 141,6× | 7,75× | 52,5× | 109,4× | %78,1 |
| **Stacked Deck (5, en üst)** | %15 | 695,1× | **253×** | **332,2× (1,90× fiyat)** | 453,3× | **%0** |

6. **SHA-256 (`math/sha-once.json` ile):** AYNI: `books_base`, `books_ante`, `books_aceup`, `books_river`, `books_arms`,
   `lookUpTable_base_0`, `lookUpTable_ante_0`, `lookUpTable_aceup_0`, `lookUpTable_river_0`, `lookUpTable_arms_0`, `index.json`.
   DEĞİŞTİ: yalnız `books_mystery.jsonl.zst`, `lookUpTable_mystery_0.csv`.
7. **Mystery RTP = Σw·p / Σw / fiyat = %96,6899** (lookup'tan, fiyat 175×). Eğme λ −0,0157, doğal %97,27. Mystery isabet %99,95,
   std 367,6×, maks. 5.000× 1/655 (2.106 doğal tur), P(≥5.000×) %0,153. Stacked Deck tabanı (`floor`) hiç devreye girmedi.

Örnek kimlikler (`validation.json`): mystery River 1, kayıp 2011, maks. 5428, Arms 10000000, Stacked 20000000.
