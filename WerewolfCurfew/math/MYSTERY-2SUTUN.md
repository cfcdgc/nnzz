# AW27 Werewolf Curfew: Mystery 2 sütun (2 Aralık 2026)

Kural (sahip, `orkestra/k2-2aralik/MYSTERY-2SUTUN.md`): Mystery Moon satın alma spininde 1. ve 2. makarada her zaman birer BONUS.
Sonucu 3–6. makaralara düşen BONUS belirler: boş 0 (toplam 2) · Curfew Bell 1 (3) · Full Moon 2 (4) · Unhinged 3 (5).

## Değişen
- `engine.js` (+ `game/engine.js`, bayt bayt aynı): `playSpin`'de yalnız `S.firstTwo` (yalnız Mystery açılış spini) dalı:
  BONUS makaraları `[0, 1]` + 3–6. makaralardan `nBonus - 2` tane. Boş sonuç artık doğal 0–2 çekmiyor, tam 2.
  Diğer modlarda RNG çağrı sırası aynı (dal kapalıyken eski `pickCols` çağrısı birebir).
- `math/run.js`: `mysteryFirstTwo` raporu + `mysteryFirstTwoReels` kontrolü. `math/verify.js`: eski "boş = doğal 0–2" kontrolü yerine
  "her Mystery kitabında 1.–2. makarada 2 BONUS, boşta toplam 2". `math/mystery-2sutun.js` (bu sayfanın sayıları, `mystery-2sutun.json`).
- Yalnız Mystery yeniden üretildi: `node orkestra/sira.js AW27-mystery -- node math/run.js --modes mystery --merge` (140 sn).
  `index.json` yazılmadı; `report.json` ve `game/demo-pack.js` diğer modları eski derlemeden alarak tam yazıldı.
- `math/OLAYLAR.md` Mystery satırı güncellendi. `bonusCols` / `bonus` alan adları aynı.

## Kontroller
1. **İlk `reveal`'da 1.–2. makarada ≥ 2 BONUS: 70.106 / 70.106 kitap (%100)**, hatalı kimlik yok (bütün kitaplar akışla tarandı).
2. Sonuç başına açılış spininin BONUS sayısı: boş **2** (20.000 kitabın hepsi) · Curfew Bell 3 (15.574) · Full Moon 4 (18.648) · Unhinged 5 (15.884).
3. Paylar (yayın ağırlıkları): boş %25,000 · Bell %33,000 · Full %34,000 · Unhinged %8,000 (fark < 1e-8; `mysterySharesExact` true).
4. `node math/verify.js` → **All checks passed.** (6 mod); `report.json` kontrolleri 17/17 true (yeni `mysteryFirstTwoReels` dahil).
5. `mystery-taban.js publish 300`:

| Sonuç | pay | ort. | min | p10 | medyan | fiyat altı |
|---|---:|---:|---:|---:|---:|---:|
| boş | %25 | 0,3× | 0 | 0 | 0 | %100 |
| Curfew Bell | %33 | 95,0× | 0 | 22,0× | 70,5× | %96,9 |
| Full Moon | %34 | 296,7× | 0 | 15,0× | 93,5× | %76,1 |
| **Unhinged** | %8 | 1.954× | **300×** | **776×** (≥ 450) | 1.604× | **%0** |

6. SHA-256 (`math/sha-once.json` ile): aynı: `books_base`, `books_ante`, `books_night`, `books_bell`, `books_full`,
   `lookUpTable_base_0`, `lookUpTable_ante_0`, `lookUpTable_night_0`, `lookUpTable_bell_0`, `lookUpTable_full_0`, `index.json`.
   Değişen yalnız: `books_mystery.jsonl.zst`, `lookUpTable_mystery_0.csv` (ve `engine.js`).
7. Mystery RTP (lookup'tan, Σw·p / Σw / 300): **%96,2200** (bant %96,15–96,30). Eğme 0,0118; doğal %95,59; P(≥5.000×) %0,43; maks. 1/1.335.
