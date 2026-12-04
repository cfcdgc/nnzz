# AW29 Jaguar Heartbreak — Mystery 2 sütun (2 Aralık 2026, kurallar.md §6)

İş tanımı: `orkestra/k2-2aralik/MYSTERY-2SUTUN.md`. Commit yok, Studio yok, 0 $.

## Ne değişti
- `engine.js` (= `game/engine.js`, bayt bayt): yalnız Mystery yolu. `katmanlar('mystery')` boş sonuç `{ v: [2] }` (eskiden 0–2 doğal);
  `playRound` Mystery'de `scatterReels` yerine yeni `mysteryReels`: makara 1 ve 2 her zaman BONUS, kalan `k − 2` BONUS makara 3–6'dan
  eşit olasılıkla. Ortak işlevlere ve diğer modların RNG sırasına dokunulmadı. `reveal.bonusReels` ve `mystery.bonus` alan adları aynı.
- `math/run.js`: `--modes <m> --merge` bayrağı. Yalnız o modu yeniden üretir; `report.json` (bütün modlar, kontroller yeniden) ve
  `game/demo-pack.js` (yalnız o modun kimlikleri ve özeti) birleştirilir; `index.json` ve diğer mod dosyaları yazılmaz.
- `math/verify.js`: Mystery alım spininde makara 1–2'de 2 BONUS ve boş sonuçta toplam tam 2 kontrolü.
- Derleme: `node orkestra/sira.js AW29-mystery -- node math/run.js --modes mystery --merge` (`math/build-mystery.log`, 158 sn).

## Kontrol
1. **Makara 1–2'de ≥ 2 BONUS:** 120.038 Mystery kitabının **120.038'i (%100)** (`node math/mystery-2sutun.js . aw` → `math/mystery-2sutun.txt`).
2. **BONUS sayısı dağılımı (alım spini, toplam):** boş 30.000 kitap hepsi **2** · Fifth Sun 30.025 hepsi 3 · Feathered Serpent 30.013 hepsi 4 ·
   Night 30.000 hepsi 5. Her sonuçta makara 1–2'deki en düşük sayı 2.
3. **Paylar (yayın ağırlıkları):** boş %25,000 · Fifth %33,000 · Serpent %34,000 · Night %8,000 (`report.json` `mysterySharesExact` true,
   verify katman payı kontrolü geçti).
4. `node math/verify.js` → **"All checks passed."** (`math/verify.log`, 6 mod, engine örnekleri her modda byte byte; publish 258,1 MB).
   `report.json` `checks` **17/17 true**.
5. `node studio-kit/orkestra/araclar/mystery-taban.js publish 300` (`math/mystery-taban.txt`):

| sonuç | pay | ort. | min | p10 | medyan | fiyat altı |
|---|---:|---:|---:|---:|---:|---:|
| boş (2 BONUS) | %25 | 0,4× | 0 | 0 | 0 | %100 |
| Fifth Sun (3) | %33 | 97,7× | 0 | 1,8× | 29,7× | %92,7 |
| Feathered Serpent (4) | %34 | 289,7× | 0 | 6,3× | 97,3× | %75,9 |
| **Night (5, en üst)** | %8 | 1.973,1× | **300×** | **540× (1,8× fiyat)** | 1.474,5× | **%0** |

6. **SHA-256 (`math/sha-once.json` ile):** AYNI: `books_base`, `books_ante`, `books_strike`, `books_fifth`, `books_serpent`,
   `lookUpTable_base_0`, `lookUpTable_ante_0`, `lookUpTable_strike_0`, `lookUpTable_fifth_0`, `lookUpTable_serpent_0`, `index.json`.
   DEĞİŞTİ: yalnız `books_mystery.jsonl.zst`, `lookUpTable_mystery_0.csv`.
7. **Mystery RTP = Σw·p / Σw / fiyat = %96,2200** (lookup'tan, fiyat 300×; bant %96,15–96,30). Eğme λ 0,0051, doğal %95,91.
   Mystery: isabet 1/1,20, std 800,5×, maks. 10.000× 1/1.116 (yalnız doğal turlar), P(≥5.000×) %0,58.

Örnek kimlikler (`validation.json`): mystery kayıp 1, Fifth 10000001, Serpent 20000001, Night 30000001, maks. 10139695.
Sahne notu: makara 1–2 her Mystery'de BONUS gösterdiği için "2 BONUS görününce kalan makaralar yavaşlar" her Mystery spininde makara 3–6'da çalışır.
