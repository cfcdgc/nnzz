# AW31 Medusa Statuary — Mystery 2 sütun kontrolü (2 Aralık 2026)

İş: `orkestra/k2-2aralik/MYSTERY-2SUTUN.md` (sahip kuralı, kurallar.md §6). Her Mystery Stare spininde 1. ve 2. sütunda birer BONUS;
boş = tam 2 BONUS, Stone Garden 3, Gorgon Glare 4, Unveiled 5 (fazlası 3.–6. sütunlarda, eşit olasılıkla).

Değişen: `engine.js` (yalnız Mystery dalı: `mysteryCols`, `T.mystery.emptyBonus: 2`; ortak işlevlerin RNG sırası aynı, diğer modların
kitapları motorla bayt bayt aynı üretiliyor), `game/engine.js` (bayt bayt kopya), `math/run.js` (`--merge` bayrağı: `--modes mystery --merge`
yalnız Mystery'yi yeniden üretip `report.json`/`index.json`/`demo-pack.js`'e işler, kontroller bütün modlarda yeniden), `math/verify.js`
(Mystery 2 sütun kontrolü eklendi), `math/OLAYLAR.md`. Koşu: `node orkestra/sira.js AW31-mystery -- node math/run.js --modes mystery --merge`
(505 s, `math/build-mystery.log`), sonra `AW31-verify` (`math/verify.log`).

1. **İlk iki sütunda ≥2 BONUS:** 78.062 / 78.062 kitap (%100), bütün kitaplar akışla tarandı (ilk `reveal`, `bonusPerCol[0] + bonusPerCol[1]`).
2. **Sonuç başına BONUS sayısı:** none 2 → 20.000 kitap (hepsi tam 2) · garden 3 → 21.450 · glare 4 → 21.515 · unveiled 5 → 15.097.
3. **Paylar (lookup ağırlıkları):** none %25,000000 · garden %32,999999 · glare %33,999999 · unveiled %7,999999 (tam sayı yuvarlaması; `mysterySharesExact` true).
4. `node math/verify.js` → **"All checks passed."** (6 mod, her biri ok). `report.json` → 17 kontrolün hepsi true.
5. `mystery-taban.js publish 300` (`math/mystery-taban.log`):
   | Sonuç | Pay | Ort. | Min | p10 | Medyan | Fiyat altı |
   |---|---|---|---|---|---|---|
   | none (2 BONUS) | %25 | 0,3× | 0 | 0 | 0 | %100 |
   | Stone Garden (3) | %33 | 96,9× | 0 | 11,3× | 51,8× | %95,1 |
   | Gorgon Glare (4) | %34 | 287,5× | 0 | 34,3× | 148,8× | %73,8 |
   | **Unveiled (5)** | %8 | 1985,4× | **300×** | **960,0×** (≥ 450 hedef) | 1786,3× | **%0** |
6. **SHA-256 (`math/sha-once.json` ile):** aynı → `books_base`, `books_hiss`, `books_glance`, `books_garden`, `books_glare` (.jsonl.zst),
   `lookUpTable_base/hiss/glance/garden/glare_0.csv`, `index.json`. Değişen yalnız `books_mystery.jsonl.zst`, `lookUpTable_mystery_0.csv`.
7. **Mystery RTP (Σw·p / Σw / 300):** %96,219999 (bant %96,15–96,30). Doğal %95,764, eğme λ 0,01201 (önce 0,01422).
   Diğer: isabet 1/1,168, std 676,6, maks. 10.000× 1/2.895 (371 doğal tur), `publish/` 298,9 MB.

Ön yüz için: alan adları değişmedi (`bonus`, `bonusPerCol`); boş sonuçta artık 1.–2. sütunda iki BONUS görünür, üçüncü gelmez.
Kurallar sayfasında "0–2 BONUS" geçen yer varsa "2 BONUS" olmalı (oyun dosyalarına dokunulmadı).
