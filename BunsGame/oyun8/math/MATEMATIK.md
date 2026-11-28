# Vampire Teller (BG22) — matematik

Tarih: 27 Kasım 2026 (yerel saatle 26 Kasım gecesi derlendi). Kaynaklar: `engine.js` (kural), `math/run.js` (derleme),
`math/verify.js` (bağımsız denetim), `math/report.json`, `math/oynaklik.json`, `math/validation.json`, `math/build.log`,
`math/verify.log`. Olay sözlüğü `math/OLAYLAR.md`. Hızlı ayar aracı `math/tara.js` (kitap yazmaz; yayın sayısı değildir).
Bütün sayılar `report.json` / `oynaklik.json`'dan; RTP'ler `verify.js`'in CSV'den tam sayı aritmetiğiyle yeniden hesabıdır.

## 1. Kurallar (kısa)
5×4 tahta; hücre: kan sikkesi (değer), altın kadeh (göbeğe +n), BONUS ay (scatter, makara başına ≤1), boş nesne (sarımsak, kazık,
kutsal su, ayna). Yarasa tahtadaki bütün sikkeleri içer: **ödeme = Σ sikke × göbek**. 1–2 sikke de öder. **3+ sikke → tut-ve-çevir**:
sikke ve kadehler kilitlenir, açık hücreler yeniden döner, sayaç 3; yeni sikke sayacı 3'e döndürür, gelmezse 1 düşer; sayaç 0'da ya
da tahta dolunca biter. **Tahta dolarsa göbek ×2.** Tabanda göbek her tur ×1'den başlar. 3/4/5 ay → 10 bedava spin (yeniden tetikleme yok):
- **Night Shift** (3 ay): göbek bonus boyunca sıfırlanmaz (kadehler biriktirir, dolu tahta ikiye katlar); spinlerde tut-ve-çevir var.
- **Compound Interest** (4 ay): sikkeler bütün bonusta yapışkan, her spin hepsi yeniden içilir; göbek her spin ×1 (+ o spinin kadehleri).
- **Blood Moon** (5 ay, gizli, satılmaz): yapışkan sikkeler + ×5'ten başlayan, sıfırlanmayan göbek.
Her bedava spin en az bir sikke gösterir. Maks. kazanç 5.000×; ulaşınca tur kesilir. Hiçbir tur kurgulanmaz, maks. kazanç yalnız doğal turlardan.

## 2. Mod tablosu
| Mod (Stake adı) | Ad | Fiyat | RTP | İsabet | std (× bahis) | std / fiyat | Ortalama | %99 | %99,9 | Maks. 5.000× sıklığı | P(≥5.000×) | Doğal RTP | Eğme λ |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `base` | Base game | 1× | %96,69 | %43,08 (1/2,32) | **6,774** | 6,774 | 0,967× | 12× | 47,7× | 1 / 6.681.210 | 1,5e-7 | %96,76 | −0,0005 |
| `ante` | Night Rate | 2× | %96,69 | %43,52 | 24,465 | 12,232 | 1,934× | 24× | 251,2× | 1 / 496.011 | 2,0e-6 | %96,61 | +0,0007 |
| `snack` | Midnight Snack | 100× | %96,69 | %100 | 166,0 | 1,660 | 96,69× | 832,3× | 1.944× | 1 / 20.000 | %0,005 | %97,51 | −0,0142 |
| `shift` | Night Shift | 100× | %96,69 | %100 | 180,7 | 1,807 | 96,69× | 874,5× | 1.937× | 1 / 33.333 | %0,003 | %98,92 | −0,0284 |
| `compound` | Compound Interest | 250× | %96,69 | %100 | 261,6 | 1,046 | 241,7× | 1.277,5× | 2.902,9× | 1 / 5.357 | %0,019 | %98,40 | −0,0520 |
| `mystery` | Mystery Donor | 250× | %96,69 | %100 | 509,7 | 2,039 | 241,7× | 2.752,1× | 5.000× | 1 / 333 | %0,300 | %96,67 | +0,0006 |

- **Her bonus alımı öder:** Midnight Snack, Night Shift, Compound Interest, Mystery Donor'da sıfır ödeme payı **%0** (`zeroPayShare`, verify her kitapta denetler).
- Taban bonus sıklıkları (yayın ağırlıklarında): Night Shift 1/3.004 (ort. 98,1×), Compound Interest 1/12.042 (245,4×), Blood Moon 1/350.551 (1.457×).
  Night Rate: 1/142 · 1/851 · 1/28.392.
- **Mystery Donor payları (kesin, yayın ağırlığında):** Night Shift **%60** · Compound Interest **%33** · Blood Moon **%7**; boş yok.
  Ortalamalar 97,7× / 246,0× / 1.446,6×.
- Göbek: tabanda büyük kazançların (≥100×) %80,3'ü göbekten gelir (`bellyShareOfWin`). Göbek ×50+ görülen tur: Night Shift alımında
  1/12, Compound Interest 1/10,5, Mystery 1/10,4, Snack 1/53; tabanda 1/26.889 tur. ("küçük toplam × büyük göbek")
- Risk (yerel tahmin): P(≥10.000×) her modda 0 (tavan 5.000×); ETL>40× en çok 0,447 (ante); CVaR %1 / fiyat en çok 57,7 (ante).

## 3. Sikke, kadeh ve ay dağılımları (`engine.js` `T`)
Hücre olasılıkları (her açık hücre bağımsız; gerisi dört boş nesneden biri, eşit):
| Faz | Sikke | Kadeh | Sikke tablosu | Kadeh tablosu |
|---|---:|---:|---|---|
| Taban / Night Rate / alım açılışı | %2,81 | %0,80 | küçük | taban |
| Tabanda tut-ve-çevir | %3,40 | %0,50 | küçük | taban |
| Midnight Snack açılışı | 6/7/8 sikke (%60/28/12) | %2,00 | snack | büyük |
| Midnight Snack tut-ve-çevir | %2,80 | %1,10 | snack | büyük |
| Night Shift spini | %3,50 | %1,80 | ufak | büyük |
| Night Shift tut-ve-çevir | %7,50 | %2,00 | ufak | büyük |
| Compound Interest spini | %10,0 | %4,0 | mevduat | büyük |
| Blood Moon spini | %6,0 | %5,0 | mevduat | büyük |

Sikke değerleri (× bahis, olasılık):
- **küçük** (ort. 1,141×): 0,2× %16,3 · 0,3× %16,3 · 0,5× %16,3 · 0,8× %13,2 · 1× %12,2 · 1,5× %9,2 · 2× %7,1 · 3× %5,1 · 5× %3,1 · 10× %1,0 · 25× %0,254
- **ufak** (Night Shift, ort. 0,639×): 0,1× %20,2 · 0,2× %20,2 · 0,3× %16,2 · 0,5× %14,1 · 0,8× %10,1 · 1× %8,1 · 1,5× %5,1 · 2× %4,0 · 5× %1,5 · 10× %0,404 · 25× %0,101
- **snack** (ort. 1,812×): 0,2× %16,2 · 0,5× %20,3 · 1× %20,3 · 1,5× %14,2 · 2× %11,2 · 3× %8,1 · 5× %6,1 · 10× %3,0 · 25× %0,507 · 50× %0,081 · 100× %0,020
- **mevduat** (Compound / Blood, ort. 1,198×): küçük tablo + 25× %0,305 · 50× %0,061 · 100× %0,015
Kadeh değerleri: **taban** +1 %85 · +2 %15 (ort. 1,15) · **büyük** +1 %59,4 · +2 %24,8 · +5 %7,9 · +10 %4,0 · +25 %2,0 · +50 %2,0 (ort. 3,37).
Ay sayısı (açılış başına): taban 0 ay 1/1,3 · 1 ay 1/5,0 · 2 ay 1/32,5 · **3 ay 1/3.004 · 4 ay 1/12.042 · 5 ay 1/350.551**;
Night Rate 1/1,4 · 1/4,6 · 1/22,9 · **1/141,9 · 1/851,2 · 1/28.392**.

## 4. Std hesabı (Studio "Volatility")
std = √(Σw·p² / Σw − ort²), p = `lookUpTable_base_0.csv` ödemesi / 100 (× bahis), w = tablo ağırlığı (ORTAK.md ders 1; Eye Owe You
7,696 → Studio Low 7,70). Taban: **6,774** (hedef ≤ 7,5; pay 0,73). Varyansın katmanlara dağılımı (`tara.js`, doğal örnek, yaklaşık):
bonussuz turlar ~10,5 · Night Shift ~14,4 · Compound Interest ~11,0 · Blood Moon ~10,3 (toplam E[p²] ≈ 46,2, ort² ≈ 0,93 → std ≈ 6,73).
Std'yi tutan kaldıraçlar: bonus sıklıkları (3 ay 1/3.004), küçük taban sikkeleri, tabanda küçük kadehler (+1/+2), büyük kuyruğun yalnız
bonuslarda (dev kadehler) olması. **Night Rate std'si 24,47 (fiyata bölünmüş 12,23): ≤ 7,5 tutulamaz** — 2× fiyatın kalan ~0,97 bahsi kuralı
gereği daha sık aydan (bonustan) gelir; bonusların E[X²]/ortalama oranı ~430–2.500 olduğundan bu ek varyans ~560 eder. Studio etiketi
yalnız taban moddan okunur. Diğer modların std'si tabloda.

## 5. Derleme
- Katmanlı kimlikler: taban/ante 4 katman (0–2 ay `dogal` 600.000 tur, 3 ay 60.000, 4 ay 60.000, 5 ay 40.000), Mystery 3 katman
  (100.000 / 60.000 / 40.000), Snack 300.000, Night Shift 300.000, Compound Interest 150.000. Her katman tabloya kuralın kesin
  olasılığıyla girer (verify katman paylarını denetler). Eğme katman içinde; |λ| ≤ 0,052. Maks. kazanç turları eğilmez.
- Maks. kazanç bütün modlarda doğal turlarda görüldü (taban: 5 ay 1.691, 4 ay 17, 3 ay 1 tur; Snack 15; Night Shift 9; Compound 28;
  Mystery 1.687). Taban maks. sıklığı 1/6,68 M (sınır 1/10 M).
- `publish/` 549 MB (kitaplar 61–133 MB/mod, zstd 12). Yük: `node <kök>/orkestra/sira.js bg22-math -- node math/run.js` (~6 dk).

## 6. Kararlar (hepsi karar: ajan; gerekçe)
| Karar | Gerekçe |
|---|---|
| 1–2 sikke de öder, 3+ sikke tut-ve-çevir | İsabet %43 (hedef %35–45) bonussuz turların küçük ödemeleriyle |
| Tahta dolunca göbek ×2 (Night Shift'te kalıcı) | Tahta doldurma anına ödül; Night Shift kuyruğunu dürüst bir kuralla kalınlaştırıp 5.000×'i doğal yapar |
| Bonuslarda dev kadeh (+10/+25/+50) | "Küçük toplam × büyük göbek": büyük kazançların %80–95'i göbekten; ×50+ göbek bonusların ~1/10'unda |
| Her bedava spin ≥1 sikke | Her bonus alımı bir şey öder kuralı; "yarasa aç kalmaz" |
| Compound Interest / Blood Moon'da tut-ve-çevir yok | Yapışkanlık zaten onların tutması; kural olarak Night Shift'ten ayrı |
| Night Shift'te sikke değerleri daha küçük (ufak tablo) | Göbek büyük olduğu için; ortalamayı ~97×'te tutar |
| Mystery %60/33/7, fiyat 250× | Ortalama 241,7× = 250 × %96,69 doğal olarak (λ ≈ 0); gizli Blood Moon %7 (AW'nin %8'ine yakın, P(≥5.000×) %0,30 ≤ %1) |
| Fiyatlar 2× / 100× / 100× / 250× / 250× | Doğal ortalamalar fiyatın %96,4–98,9'u; eğme ≤ 0,052 |
| Night Rate 2× (TASARIM taslağı) korunur, std hedefi tutulamaz | Kural "ay daha sık"; ölçüldü ve raporlandı (§4) |
| Ay sayısı ağırlıkla, makaralar eşit | Katman olasılıkları kesin (5 ay 1/350.551) |
| RTP bandı %96,68–96,70, hedef %96,69 | BunsGame kuralı; Stake bandı %96,0–96,7 |

## 7. Doğrulama
- `node math/verify.js` → `math/verify.log`: **All checks passed.** (2.470.000 kitabın hepsi bağımsız kodla yeniden oynatıldı,
  8.065 kitap motorla bayt bayt yeniden üretildi; CSV'den RTP: base 96,690000 · ante 96,690001 · snack 96,690007 · shift 96,690006 ·
  compound 96,689998 · mystery 96,689981). `engine.js` == `game/engine.js`; `node tools/checks.js kurulum` 11/11.
- `math/report.json` `checks`: 16/16 true (RTP marka/Stake bandı, mod farkı, taban isabeti ≥ 1/3, taban std ≤ 7,5, her alım öder, bonusta
  ×50 göbek, maks. kazanç ulaşılabilir ve ≤ 1/10 M, eğme ≤ 0,1, P(≥5.000×) ≤ %1, ETL, CVaR, en yüksek fiyat).

DURUM: bitti
