DURUM: bitti

# AW37 Ogre Tenderizer — matematik durumu (4 Aralık 2026, Aşama A ajanı)

Kaynak: `engine.js` (kural, `game/engine.js` bayt bayt aynı), `math/run.js` (derleme), `math/verify.js` (bağımsız doğrulama, kuralları motordan
ayrı yeniden yazar), `math/ayar.json` (plan), `math/OLAYLAR.md` (olay sözlüğü), `math/probe.js` / `math/tune.js` (hızlı doğal ölçüm, yardımcı).
Sayılar `math/report.json`, `math/validation.json`, `math/oynaklik.json`, `math/build.log` (tam derleme), `math/build2.log` (paket küçültme:
base, fresh, market, mystery `--merge` ile yeniden; chop ve dozen tam derlemeden), `math/verify.log`, `math/mystery-taban.log`.
`node math/verify.js` → **All checks passed.** · `report.json` checks 18/18 true · `publish/` **281 MB** (≤ 300; ilk derleme 367 MB'tı,
kuyruk aramasında saklanan tur eşiği yükseltildi).

## Mod tablosu
| Mod | Ad | Fiyat | RTP | İsabet | Std (× bahis) | Maks. 25.000× sıklığı (doğal bulunan) | P(≥5.000×) | P(≥10.000×) | Doğal RTP | Eğme λ |
|---|---|---:|---:|---:|---:|---|---:|---:|---:|---:|
| `base` | Base game | 1× | %96,220 | %34,26 (1/2,92) | **28,90** | 1/5,78 M (703) | %0,0004 | %0,0001 | %96,96 | −0,0059 |
| `fresh` | Fresh Cuts | 3× | %96,220 | %34,86 (1/2,87) | 62,99 | 1/1,17 M (710) | %0,0020 | %0,0005 | %96,33 | −0,0009 |
| `chop` | One Chop | 100× | %96,220 | %100 (0 ödeyen yok) | 383,79 | 1/34,4 k (103) | %0,0887 | %0,0217 | %87,60 | 0,0671 |
| `market` | Market Day | 100× | %96,220 | %99,98 | 187,92 | 1/1,38 M (4) | %0,0065 | %0,0010 | %95,01 | 0,0165 |
| `dozen` | Butcher's Dozen | 300× | %96,220 | %100,00 | 792,60 | 1/6,8 k (139) | %0,4182 | %0,1062 | %94,63 | 0,0157 |
| `mystery` | Mystery Cut | 300× | %96,220 | %81,27 (1/1,23) | 956,26 | 1/3,6 k (533) | %0,5531 | %0,1515 | %91,71 | 0,0635 |

AW bandı %96,15–96,30 her modda ✓ (hedef %96,22). Studio "Volatility" (taban lookup std, `oynaklik.json`) = **28,90** → High beklenir.
Maks. kazanç her modda doğal turla bulundu; en seyreği tabanda 1/5,78 M (sınır 1/10 M). Risk sınırları (P≥5.000× ≤ %1, P≥10.000× ≤ %0,2,
ETL, CVaR) her modda içinde; en yükseği Mystery %0,55 / %0,15.

## İmza olay ve ek bonus
- **İmza olay** (ogre açılış spininde en az bir satır saplar): tabanda spinlerin **%17,98**'i (1/5,56; hedef ≥ %8 ✓).
- **Ek bonus "Weigh-In"** (kademeli, tür 5) her bonusun içinde çalışır; tabanda bir bonus **1/273 spin** (Market Day 1/298,5 · Butcher's
  Dozen 1/4.006 · Ogre's Banquet 1/15.055), Fresh Cuts'ta 1/57 (1/62,3 · 1/851 · 1/3.178).
- Bonus başına (satın alınan Market Day / Dozen; Banquet tabandan): ortalama prime cut 15,6 / 7,7 / 10,2 · seviye atlama 2,43 / 0,71 / 0,68 ·
  ortalama spin 17,9 / 15,7 / 17,6 · yeniden tetik %11,1 / %9,9 / %10,9.

| Seviyeye varma oranı | Light ×2 | Heavy ×3 | Monster ×5 | Banquet ×10 | Feast ×25 |
|---|---:|---:|---:|---:|---:|
| Market Day (satın alma) | %98,0 | %82,7 | %46,6 | %13,8 | %2,25 |
| Butcher's Dozen (satın alma, Heavy'den) | — | %100 | %64,1 | %7,1 | %0,17 |
| Ogre's Banquet (tabandan, Banquet'ten) | — | — | — | %100 | %67,2 |

Kazancın seviyelere dağılımı (Market Day satın alma): Scraps %3,1 · Light %10,1 · Heavy %19,5 · Monster %28,5 · Banquet %26,9 · Feast %11,9.

## Bonuslar (`report.json` → `modes.<mod>.bonuses`)
| Bonus | Ortalama (× bahis) | Not |
|---|---:|---|
| Market Day (satın alma 100×) | 95,9× | isabet %99,98 (12 spin hatsız biterse 0) |
| Butcher's Dozen (satın alma 300×) | 288,3× | ortalama yapışkan satır 2,21 (≤ 4) |
| Ogre's Banquet (tabanda 1/15.055) | 1.826,8× | ek spin turların %0,87'sinde, en az 300× |
| One Chop (100×) | 96,2× | 1.000×+ 1/77,7 alım; 10.000×+ turların %99,9'u ≥ ×250 hat çarpanıyla (satır × terazi) |

## Mystery Cut
Paylar (yayın ağırlıklarında birebir): **boş %25 · Market Day %33 · Butcher's Dozen %34 · Ogre's Banquet %8** (`mysterySharesExact` true).
Her Mystery spininde 1. ve 2. sütunda birer BONUS (70.071 kitabın 70.071'i; `mysteryFirstTwoReels` true); boş = tam 2 BONUS.
**En üst sonuç tabanı** (`node studio-kit/orkestra/araclar/mystery-taban.js publish 300`, `math/mystery-taban.log`):

| Sonuç | ort. | en düşük | p10 | medyan | fiyat (300×) altı |
|---|---:|---:|---:|---:|---:|
| boş | 0,3× | 0 | 0 | 0 | %100 |
| Market Day | 98,1× | 0 | 10,7× | 44,8× | %93,6 |
| Butcher's Dozen | 305,9× | 1,05× | 24,4× | 103,2× | %78,0 |
| **Ogre's Banquet** | **1.902,6×** | **300×** | **568×** (≥ 450 ✓) | 1.330× | **%0** ✓ |

## Küçük taban × büyük çarpan
En düşük hat 0,35×, H1 6'lı 28×. Satır ×2–×10 (Banquet'te ×25) hatta çarpılır, terazi ×1–×25 spinin toplamını çarpar. Tabanda ≥ 100×
kazanç 1/971 spin; 1000×+ 1/12.745 (Fresh Cuts 1/2.648).

## Doğrulanmadı / açık
- Studio'nun kendi risk hesabı ve "Volatility" etiketi (yalnız yerel taklit).
- Market Day ve Butcher's Dozen satın almalarının çok küçük bir kısmı 0 öder (hatsız biten bonus; market 1/~5.000); kural ihlali değil,
  sahne "0" toplam kartını göstermeli. One Chop hiçbir zaman 0 ödemez.
- One Chop doğal RTP %87,6 (eğme 0,067, sınır 0,1 içinde): Aşama B'de istenirse `T.chopLevel` biraz yukarı.
- Sahne/RGS ile uçtan uca oynatma yapılmadı (Aşama B). `game/demo-pack.js` yazıldı (mod başına 3.000–6.000 kimlik).
