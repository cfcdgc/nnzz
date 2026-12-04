# Banshee Keening — matematik durumu (4 Aralık 2026, Aşama A)

Derleme: `node orkestra/sira.js bk-math -- node math/run.js` (tam, `--scale` yok; `math/build.log`), doğrulama `node math/verify.js`
(`math/verify.log`, `math/validation.json`). Plan ve sınırlar `math/ayar.json`. Olaylar `math/OLAYLAR.md`. `publish/` **285 MB**.
`report.json` checks **18/18 true**.

## Modlar
| Mod | Ad | Fiyat | RTP | Doğal RTP | Eğme λ | İsabet | Std (× bahis) | Maks. 25.000× | P(≥5.000×) | P(≥10.000×) |
|---|---|---:|---:|---:|---:|---:|---:|---|---:|---:|
| `base` | Base game | 1× | %96,220 | %95,85 | 0,0024 | 1/2,26 | **33,22** | 1/3,27 M (914 bulundu) | %0,0006 | %0,0002 |
| `omen` | Omen (ante) | 3× | %96,220 | %96,20 | 0,0002 | 1/2,22 | 61,27 | 1/1,12 M | %0,0018 | %0,0005 |
| `scream` | One Scream | 100× | %96,220 | %100,74 | −0,0284 | 1/1 | 422,6 | 1/27,5 k | %0,110 | %0,028 |
| `wake` | Wake | 100× | %96,220 | %96,18 | 0,0005 | 1/1,00 | 191,7 | 1/7,98 M (**1** bulundu, 8 M arama) | %0,0076 | %0,0010 |
| `storm` | Storm of Wails | 300× | %96,220 | %94,89 | 0,0330 | 1/1 | 382,9 | 1/3,52 M (**1** bulundu, 4 M arama) | %0,052 | %0,0024 |
| `mystery` | Mystery Omen | 300× | %96,220 | %95,30 | 0,0185 | 1/1,17 | 881,6 | 1/4.106 | %0,475 | %0,124 |

Risk sınırları (ayar.json): P(≥5.000×) ≤ %1, P(≥10.000×) ≤ %0,2, ETL>40× ≤ 0,8 (en çok 0,66 Omen), CVaR/fiyat ≤ 700 (en çok 77,9),
taban std ≥ 15 (33,22). Studio Volatility = taban tablosunun std'si = 33,22 (AW: yalnız raporlanır, "High" beklenir).

## Bonuslar (tabanda)
| Bonus | Sıklık (base) | Sıklık (Omen) | Ort. kazanç | Ort. spin | Yeniden tetik | Gül başı → ort. sonu | Gül ≥ ×50 | Ort. inen banshee |
|---|---|---|---:|---:|---:|---|---:|---:|
| Wake | 1/449,9 | 1/64,6 | 96,2× | 10,47 | %8,5 | ×1 → ×13,2 | %0,7 | 4,18 |
| Storm of Wails | 1/7.007 | 1/908 | 285,0× | 10,22 | %4,2 | ×4 → ×16,4 | %3,6 | 9,11 |
| The Last Keen | 1/10.040 | 1/3.413 | 1.980× | 12,92 | %14,9 | ×10 → ×53,4 | %26 | — |
Tabanda herhangi bir bonus ~1/411 spin.

## Ek bonus "The Keen" (imza olay)
Açılış spininde banshee iner ve yürür: tabanda **%9,56 (1/10,46 spin)** (hedef ≥ %8), ortalama 3,28 yeniden dönüş, iki banshee birden %0,52.
One Scream'de her tur (iki banshee, ort. 4,27 yeniden dönüş, kazançsız tur %0). Kazanç kademeleri (base): ≥20× 1/208, ≥100× 1/1.134,
≥1.000× 1/11.120.

## Mystery Omen
Paylar birebir 25/33/34/8 (`mysterySharesExact`); 67.547 kitabın hepsinde 1. ve 2. sütunda BONUS; sonuç BONUS sayısı birebir (2/3/4/5).
`node studio-kit/orkestra/araclar/mystery-taban.js publish 300`:

| Sonuç | Pay | Ort. | En az | p10 | Medyan | Fiyat altı |
|---|---:|---:|---:|---:|---:|---:|
| The Last Keen | %8 | 1.987× | **300,01×** | **642,6×** | 1.415× | **%0** |
| Storm | %34 | 287,2× | 0 | 85,5× | 199,6× | %72 |
| Wake | %33 | 96,6× | 0 | 3,3× | 37,0× | %93 |
| Boş | %25 | 0,5× | 0 | 0 | 0 | %100 |
En üst sonuç her turda ≥ fiyat (300×) ve p10 ≥ 1,5× fiyat (450×): geçti.

## Ayar notları
- Ayar araçları: `math/probe.js` (katman başına doğal ortalama), `math/tune.js` (T üstüne JSON yaması, dosya yazmaz), `math/kuyruk.js`
  (kuyruk sayımı; ağır koşu `sira.js` ile).
- Storm'da ikinci banshee seyrek (`land.storm [0,1000,100]`): daha çok banshee ortalamayı **düşürüyor** (sütunları kapatıp gerçek sembolü
  azaltıyor), daha az banshee yükseltiyor.
- The Last Keen yeniden tetik gülü ×3: ×2 ile P(kap | Last Keen) 8,7e-4 ve tabanda kap 1/11,5 M (sınır 1/10 M) kalıyordu; ×3 ve gül ×10 ile
  2,8e-3, tabanda 1/3,27 M, ortalama aynı (~1.980×).
- Wake ve Storm alım modlarında kap tek kitaba dayanıyor (8 M / 4 M arama). Motor değişirse aramayı büyütmek gerekebilir.
