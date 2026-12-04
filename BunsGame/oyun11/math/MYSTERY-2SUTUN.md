# BG32 Rat Knotwork — Mystery 2 sütun kontrolü (2 Aralık 2026)

İş: `orkestra/k2-2aralik/MYSTERY-2SUTUN.md` (sahip kuralı, kurallar.md §6). Mystery Grate satın alma spininde 1. ve 2. sütunda hep birer
BONUS; 3/4/5 sonucunun kalan 1/2/3 BONUS'u 3.–7. sütunlara eşit olasılıkla düşer. Boş sonuç yok (değişmedi).

Değişen: `engine.js` (yalnız Mystery dalı: `mysteryCols`; ortak işlevlerin RNG sırası aynı, diğer modların kitapları motorla bayt bayt
aynı üretiliyor), `game/engine.js` (bayt bayt kopya), `math/run.js` (`--merge` bayrağı: `--modes mystery --merge` yalnız Mystery'yi yeniden
üretip `report.json`/`index.json`/`oynaklik.json`/`demo-pack.js`'e işler, kontroller bütün modlarda), `math/verify.js` (Mystery 2 sütun
kontrolü), `math/OLAYLAR.md`. Koşu: `node orkestra/sira.js BG32-mystery -- node math/run.js --modes mystery --merge` (`math/build-mystery.log`),
sonra `BG32-verify` (`math/verify.log`).

1. **İlk iki sütunda ≥2 BONUS:** 62.000 / 62.000 kitap (%100), bütün kitaplar akışla tarandı (ilk `reveal`, `bonusCols[0] + bonusCols[1]`).
2. **Sonuç başına BONUS sayısı:** race 3 → 30.000 kitap · court 4 → 20.000 · king 5 → 12.000 (her biri tam kendi sayısı; boş sonuç yok).
3. **Paylar (lookup ağırlıkları):** race %68,400000 · court %26,800000 · king %4,799999 (tam sayı yuvarlaması; verify katman payı ok).
4. `node math/verify.js` → **"All checks passed."** (6 mod ok). `report.json` → 17 kontrolün hepsi true.
5. `mystery-taban.js publish 300` (`math/mystery-taban.txt`):
   | Sonuç | Pay | Ort. | Min | p10 | Medyan | Fiyat altı |
   |---|---|---|---|---|---|---|
   | Rat Race (3) | %68,4 | 97,0× | 0 | 11,3× | 53,6× | %94,1 |
   | Sewer Court (4) | %26,8 | 290,1× | 0 | 16,5× | 178,3× | %66,0 |
   | **King of the Drains (5)** | %4,8 | 3.041,6× | **300×** | **1.382,8×** (≥ 450 hedef) | 2.910,3× | **%0** |
6. **SHA-256 (`math/sha-once.json` ile):** aynı → `books_base`, `books_ante`, `books_squeak`, `books_race`, `books_court` (.jsonl.zst),
   `lookUpTable_base/ante/squeak/race/court_0.csv`, `index.json`. Değişen yalnız `books_mystery.jsonl.zst`, `lookUpTable_mystery_0.csv`.
7. **Mystery RTP (Σw·p / Σw / 300):** %96,689985 (hedef %96,69, bant %96,68–96,70). Doğal %96,881, eğme λ −0,0073.
   Diğer: isabet 1/1,005, std 716,1, maks. 5.000× 1/145, P(≥5.000×) %0,69, `publish/` 260,9 MB.

Ön yüz için: alan adları değişmedi (`bonus`, `bonusCols`, `mystery.bonusCount`).
