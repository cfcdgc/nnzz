# BG28 Genie Loophole: Mystery 2 sütun (2 Aralık 2026)

Kural (sahip, `orkestra/k2-2aralik/MYSTERY-2SUTUN.md`): Mystery Lamp satın alma spininde 1. ve 2. makarada her zaman birer BONUS.
Sonucu 3–6. makaralara düşen BONUS belirler: Three Wishes 1 (toplam 3) · Master Wish 2 (4) · Unbottled 3 (5). Boş sonuç yok.

## Değişen
- `engine.js` (+ `game/engine.js`, bayt bayt aynı): yeni `pickColsMystery` (BONUS makaraları `[0, 1]` + 3–6. makaralardan `n - 2` tane),
  yalnız `mode === 'mysterylamp'` açılış spininde çağrılır. Diğer modlar eski `pickCols`'u aynı sırayla çağırır.
- `math/run.js`: **`--merge` bayrağı eklendi** (`--modes` ile: yalnız o modları yeniden üretir, `report.json` ve `game/demo-pack.js`'i diğer
  modları eski derlemeden alarak tam yazar, `index.json`'a dokunmaz) + `mysteryFirstTwo` raporu. `math/verify.js`: her Mystery kitabında
  1.–2. makarada 2 BONUS kontrolü. `math/mystery-2sutun.js` (bu sayfanın sayıları, `mystery-2sutun.json`). `math/OLAYLAR.md` güncellendi.
- Yalnız Mystery yeniden üretildi: `node orkestra/sira.js BG28-mystery -- node math/run.js --modes mysterylamp --merge` (463 sn).
  `lamps` alan adı aynı.

## Kontroller
1. **İlk `reveal`'da 1.–2. makarada ≥ 2 BONUS: 85.801 / 85.801 kitap (%100)**, hatalı kimlik yok (bütün kitaplar akışla tarandı).
2. Sonuç başına açılış spininin BONUS sayısı: Three Wishes 3 (40.296 kitabın hepsi) · Master Wish 4 (25.505) · Unbottled 5 (20.000). Boş yok.
3. Paylar (yayın ağırlıkları): %60,000 / %32,000 / %8,000 (fark ≤ 1,3e-8; `mysteryShares` true).
4. `node math/verify.js` → **All checks passed.** (6 mod); `report.json` kontrolleri 20/20 true, `fullBuild` true (`mergedFrom` yazılı).
5. `mystery-taban.js <geçici kopya> 300` (araç `mystery` dosya adını beklediği için yayın dosyaları geçici klasöre yeniden adlandırılıp ölçüldü):

| Sonuç | pay | ort. | min | p10 | medyan | fiyat altı |
|---|---:|---:|---:|---:|---:|---:|
| Three Wishes | %60 | 95,9× | 0,04× | 37,6× | 79,4× | %98,4 |
| Master Wish | %32 | 289,4× | 13,87× | 124,4× | 245,1× | %65,3 |
| **Unbottled** | %8 | 1.749× | **450×** | **496×** (≥ 450) | 1.360× | **%0** |

6. SHA-256 (`math/sha-once.json` ile): aynı: `books_base`, `books_rubthelamp`, `books_onewish`, `books_threewishes`, `books_masterwish`,
   `lookUpTable_base_0`, `lookUpTable_rubthelamp_0`, `lookUpTable_onewish_0`, `lookUpTable_threewishes_0`, `lookUpTable_masterwish_0`, `index.json`.
   Değişen yalnız: `books_mysterylamp.jsonl.zst`, `lookUpTable_mysterylamp_0.csv` (ve `engine.js`).
7. Mystery RTP (lookup'tan, Σw·p / Σw / 300): **%96,68997** (bant 96,685–96,695). Eğme −0,0234; doğal %97,30; P(≥5.000×) %0,41; maks. 1/244.
