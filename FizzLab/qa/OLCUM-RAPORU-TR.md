# Fizz Lab — Ölçüm raporu (17 Ekim 2026)

Bu rapor, `exp/stacked-symbols` dalındaki test sürümünün bütün modlarını ölçer. Henüz yayın sürümü değil:
ödeme tablosu ve bazı oranlar geçici, book dosyaları yeniden üretilmedi.

## Yöntem

- **Tablo ölçümü:** her modun yayınlanan lookup tablosundaki 100.006 tur (100.000 normal + 6 max win turu),
  ağırlığıyla birlikte motorla (`engine.js`) yeniden oynatıldı. Spin başına bütün olaylar sayıldı: zincirler,
  semboller, x'ler, M·A·X harfleri, Bonus sembolleri, aşamalar. Bu rakamlar, oyuncunun uzun vadede göreceği
  kesin beklenen değerlerdir.
- **Oturum ölçümü:** turlar, Stake'in RGS'sinin yaptığı gibi tablodan ağırlığına göre rastgele çekildi.
  Oturum boyları ve tekrar sayıları:

  | Oturum (spin) | 10 | 100 | 1.000 | 10.000 | 100.000 | 1.000.000 |
  |---|---|---|---|---|---|---|
  | Tekrar | 20.000 | 5.000 | 1.000 | 200 | 20 | 3 |

- Bahis 1$ kabul edildi. Özelliklerde fiyat ödeniyor: Catalyst 3$, Orb Storm 125$, Lab 100$, Super ve Mystery 500$.
- Bütün modların yayınlanan RTP'si **%96,15**.
- Betikler: `measure.js` (ölçüm) ve `report.js` (tablolar), oturumun scratchpad klasöründe.

---

## 1. Base oyun (1$)

### Kazanç

| | Değer |
|---|---|
| Kazanan spin | **%42,3** (2,4 spinde 1) |
| Sıfır | %57,7 |

Kazanç büyüklüğü (bahsin katı):

| <0,5× | 0,5–1× | 1–2× | 2–5× | 5–20× | 20–100× | 100×+ |
|---|---|---|---|---|---|---|
| %28,9 | %6,4 | %4,2 | %1,9 | %0,64 | %0,24 | %0,07 |

RTP'nin kaynağı:

| Kaynak | RTP puanı |
|---|---|
| Küme kazançları | 20,5 |
| x'lerin katkısı | 34,9 |
| Bonuslar | ~40,8 |

### Zincirler (tumble)

| 1 tumble | 2 | 3 | 4 | 5+ |
|---|---|---|---|---|
| %26,1 | %9,9 | %3,8 | %1,5 | %0,9 |

- İlk kazançtan sonra zincirin devam etmesi: %38
- 3 veya daha uzun zincir: 1/16 spin · 5 veya daha uzun: 1/107 spin
- Aynı anda 2+ küme patlaması: spinlerin %5,1'i
- Küme boyutu: 8–9'lu %77 · 10–11'li %18 · 12+'lı %4,5

### Semboller

| Sembol | Tahtada / spin | Kazanma sıklığı | Küme ödemesindeki pay |
|---|---|---|---|
| L1 şimşek | 4,92 | 1/7,2 | %7,3 |
| L2 damla | 4,91 | 1/7,1 | %8,6 |
| L3 altıgen | 4,52 | 1/8,9 | %9,0 |
| L4 kalp | 4,53 | 1/8,9 | %11,0 |
| L5 yıldız | 4,11 | 1/12 | %9,8 |
| L6 hilal | 4,10 | 1/12 | %12,1 |
| H1 şişe | 2,89 | 1/33 | %12,6 |
| H2 mantar | 2,48 | 1/55 | %11,0 |
| H3 göz | 2,06 | 1/104 | %9,5 |
| H4 atom | 1,66 | 1/208 | %9,1 |

### Çarpanlar (x)

- Tahtada spin başına 0,11 x; spinlerin %10,6'sında en az bir x var.
- **x'ler 20 spinde bir çarpıyor.** Çarptığında ortalama çarpan 15,8×; bunların %94'ünde tahtada tek x var.

| Değer | Görünme | Çarpma | Sönme payı |
|---|---|---|---|
| 2× | 1/21 | 1/43 | %52 |
| 3× | 1/35 | 1/71 | %52 |
| 5× | 1/63 | 1/134 | %53 |
| 10× | 1/114 | 1/248 | %54 |
| 25× | 1/371 | 1/815 | %54 |
| 50× | 1/742 | 1/1.537 | %52 |
| 100× | 1/235 | 1/447 | %47 |
| 250× | 1/737 | 1/1.285 | %43 |
| 500× | 1/2.088 | 1/4.354 | %52 |
| 1000× | 1/8.066 | 1/22.595 | %64 |

### M·A·X harfleri

| En az 1 harf | 2 harf | 3 harf (max win) |
|---|---|---|
| 1/132 spin | 1/24.931 spin | 1/5,4 milyon spin |

### Bonus

Tahtadaki Bonus sembolü sayısı:

| 0 | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| %75,9 | %20,9 | %2,88 | %0,28 | %0,01 |

Bonusa giriş:

| Lab | Super | Hidden |
|---|---|---|
| 1/356 spin | 1/8.295 spin | 1/87.322 spin |

### Bekleme süreleri (1.000.000 spinlik oturumda, spin)

| Olay | Ortalama | Ortanca | %90 | En uzun |
|---|---|---|---|---|
| Herhangi bir bonus | 335 | 235 | 746 | 3.822 |
| ≥1× kazanç | 14 | 10 | 31 | 143 |
| ≥5× kazanç | 81 | 56 | 185 | 836 |
| ≥20× kazanç | 184 | 127 | 434 | 2.071 |
| ≥100× kazanç | 658 | 456 | 1.424 | 5.156 |
| x çarpması | 20 | 14 | 44 | 194 |
| 2 harf birlikte | 18.009 | 14.126 | 40.941 | 85.379 |

### Oturumlar

| Spin | RTP ortanca (%10 – %90) | Kâra geçen | Bonus gören | En dip (ortanca) | En uzun kayıp serisi | İlk bonus (ortanca) |
|---|---|---|---|---|---|---|
| 10 | %20 (%6 – %88) | %8,8 | %2,8 | −8$ | 3 | – |
| 100 | %38 (%19 – %193) | %20,5 | %26 | −66$ | 7 | 47. spin |
| 1.000 | %76 (%44 – %155) | %27,7 | %94,9 | −354$ | 11 | 215. spin |
| 10.000 | %90 (%70 – %127) | %34,5 | %100 | −1.653$ | 15 | 249. spin |
| 100.000 | %97 (%88 – %105) | %30 | %100 | −6.684$ | 19 | 307. spin |
| 1.000.000 | %93 (%93 – %98) | %0 | %100 | −68.247$ | 24 | 134. spin |

---

## 2. Catalyst (3$ / spin)

- Bonusa giriş: Lab 1/87 · Super 1/717 · Hidden 1/8.382 spin
- Base spinlerinin kendisi ~15 RTP puanı getiriyor; **RTP'nin %77'si bonustan.**
- Kazanan spin %41; x'ler 22 spinde bir çarpıyor.
- Max win: 1/121.209 spin
- Bekleme: bonus ortanca 52 spin (en uzun 879), ≥5× ortanca 52, ≥100× ortanca 583

| Spin | RTP ortanca (%10 – %90) | Kâra geçen | Bonus gören | Max win gören |
|---|---|---|---|---|
| 10 | %7 (%2 – %100) | %10 | %12,5 | %0,01 |
| 100 | %32 (%7 – %155) | %16,7 | %72,9 | %0,12 |
| 1.000 | %61 (%31 – %208) | %26,6 | %100 | %0,7 |
| 10.000 | %89 (%59 – %144) | %35,5 | %100 | %8,5 |
| 100.000 | %95 (%85 – %115) | %25 | %100 | %75 |
| 1.000.000 | %96 (%93 – %101) | %33,3 | %100 | %100 |

---

## 3. Bonuslar

### Genel bakış

| | Lab (100×) | Super (500×) | Mystery (500×) | Orb Storm (125×) |
|---|---|---|---|---|
| Ortalama kazanç (bahsin katı) | 96 | 481 | 481 | 120 |
| Bonus başına spin | 10,1 | 9,9 | 6,6 | 6 |
| Kazanan spin | %51 | %60 | %60 | %54 |
| Tahtada x / spin | 0,88 | 1,14 | 1,17 | 4,9 |
| x çarpıyor | 1/2,6 spin | 1/2,1 | 1/2,0 | 1/1,85 |
| Ortalama çarpan | 19,8× | 47,5× | 32,8× | 59,3× |
| RTP payı: x'ler / kümeler | 91 / 5 puan | 94 / 2 | 94 / 1 | 94 / 2 |
| Zincirde devam etme | %23 | %35 | %37 | %31 |
| Max win | 1/59.391 | 1/8.880 | 1/6.764 | 1/86.377 |

### Fiyatına göre sonuç

| | Lab | Super | Mystery | Orb Storm |
|---|---|---|---|---|
| Sıfır | %0,2 | %0,1 | %40,1 | %0,7 |
| Fiyatın yarısından az | %56 | %71 | %42 | %45 |
| Fiyatın yarısı ile fiyatı arası | %22 | %13 | %5 | %26 |
| Fiyatını geçen | %22 | %16 | %13 | %28 |

### Aşamalar

| Bitiş aşaması | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Lab | %58,1 | %37,6 | %3,6 | %0,5 | %0,3 |
| Super | – | %57,4 | %31,4 | %6,2 | %4,9 |
| Hidden (Mystery içinde) | – | %6,8 | %4,3 | %1,6 | %87,4 |

### Mystery

- Sonuçlar: boş %40,0 · Lab %20 · Super %32 · Hidden %8 (Hidden'a giriş 12,5 alımda bir)
- Hidden ortalaması 3.688×; Hidden'ların %58'i 1.000–5.000×, %26'sı 5.000× üstü.

### Bonus x değerleri (görünme / çarpma, spin)

| Değer | Lab | Super | Mystery |
|---|---|---|---|
| 5× | 1/3,5 · 1/4,3 | – | 1/4,2 · 1/5,2 |
| 8× | 1/4,3 · 1/5,1 | 1/3,2 · 1/3,7 | 1/3,4 · 1/4,0 |
| 10× | 1/5,8 · 1/6,9 | 1/3,5 · 1/4,0 | 1/4,0 · 1/4,6 |
| 15× | 1/7,4 · 1/8,8 | 1/7,9 · 1/9,2 | 1/6,4 · 1/7,7 |
| 25× | 1/29 · 1/33 | 1/6,7 · 1/7,6 | 1/12 · 1/14 |
| 50× | 1/130 · 1/136 | 1/10 · 1/11 | 1/19 · 1/20 |
| 100× | 1/450 · 1/467 | 1/30 · 1/31 | 1/54 · 1/56 |
| 250× | 1/3.878 · 1/4.023 | 1/254 · 1/263 | 1/440 · 1/453 |
| 500× | 1/22.854 · 1/25.309 | 1/1.355 · 1/1.400 | 1/2.508 · 1/2.595 |
| 1000× | 1/297.387 | 1/7.834 · 1/8.067 | 1/15.394 · 1/16.132 |

### Bonus oturumları (kâra geçen oran)

| Oturum | Lab | Super | Mystery | Orb Storm |
|---|---|---|---|---|
| 10 alım | %23 | %34 | %38 | %35 |
| 100 alım | %30 | %40 | %40 | %35 |
| 1.000 alım | %35 | %31 | %33 | %18 |
| 10.000 alım | %12,5 | %7,5 | %11,5 | %0 |

### M·A·X harfleri (bonus spinlerinde)

| | Lab | Super | Mystery | Orb Storm |
|---|---|---|---|---|
| En az 1 harf | 1/49 | 1/45 | 1/31 | 1/74 |
| 2 harf | 1/4.402 | 1/4.158 | 1/1.428 | 1/10.678 |

---

## 4. Verinin sınırları

- Base tablosunda Super yalnızca 11, Hidden yalnızca 1 kez geçiyor. Base içindeki Super ve Hidden ortalamaları
  (306× ve 1.636×) bu yüzden güvenilir değil; kendi modlarındaki değerler (Super 481×, Hidden 3.688×) doğrudur.
- 1.000.000 spinlik oturum 3 kez tekrarlandı; "kâra geçen %0" sonucu bu küçük tekrara dayanıyor. Uzun vadede
  beklenen zaten bu.
- Orb Storm'da yapışan x'ler her spinde tahtada yeniden sayıldığı için "tahtada x / spin" değeri şişik görünür.

---

## Ek: Ham çıktı

Ölçüm betiğinin ham çıktısı (İngilizce):

```
################ BASE (price 1x)
RTP 96.15% | round hit 42.41% | max win 1/4,500,572
round result vs price: 0x 57.59% | <0.5x 28.76% | 0.5-1x 6.4% | 1-2x 4.16% | 2-5x 1.86% | 5-20x 0.69% | 20-100x 0.38% | 100+x 0.15%
bonus entries: lab 1/356 (0.28%) | super 1/8,295 (0.01%) | hidden 1/87,322 (0%)
  lab: mean win 123.7x bet | mean spins 10.3 | end stage S1 53.51% S2 40.92% S3 3.94% S4 0.4% S5 1.24% | win <10x 10.29% 10-50 42.65% 50-100 20.37% 100-250 18.71% 250-1000 6.74% 1000-5000 0.82% 5000+ 0.42%
  super: mean win 306.5x bet | mean spins 10.2 | end stage S2 44.64% S3 36.56% S4 18.79% | win <10x 8.62% 10-50 0% 50-100 17.91% 100-250 45.38% 250-1000 18.65% 1000-5000 9.44% 5000+ 0%
  hidden: mean win 1,635.6x bet | mean spins 18 | end stage S5 100% | win <10x 0% 10-50 0% 50-100 0% 100-250 0% 250-1000 0% 1000-5000 100% 5000+ 0%
-- BASE SPINS (1 per round)
  spin hit 42.28% | mean spin win 0.554x | win size: 0 57.72% <0.5 28.85% 0.5-1 6.43% 1-2 4.18% 2-5 1.88% 5-20 0.64% 20-100 0.24% 100+ 0.07%
  chains: 1 tumble 26.12% | 2 9.89% | 3 3.82% | 4 1.52% | 5+ 0.93% | continue after 1st win 38.23% | 3+ chain 1/16 | 5+ chain 1/107 | 2+ clusters at once 5.08% of spins
  cluster size 8-9 77.12% | 10-11 18.36% | 12+ 4.52%
  symbol: on board per spin | wins 1-in-N spins | share of cluster pay
    L1   4.92  1/7.15    7.3%
    L2   4.91  1/7.14    8.55%
    L3   4.52  1/8.86    9.03%
    L4   4.53  1/8.91    11.01%
    L5   4.11  1/12      9.83%
    L6    4.1  1/12      12.05%
    H1   2.89  1/33      12.62%
    H2   2.48  1/55      11%
    H3   2.06  1/104     9.53%
    H4   1.66  1/208     9.07%
  orbs: on board 0.11/spin | spins with an orb 10.63% | orbs multiply 1/20 spins | mean multiplier when they do 15.8x | orbs per multiplied spin 1:94.03% 2:5.67% 3:0.28% 4:0.02% 5:0% 6:0% 7:0%
  RTP split: cluster wins 20.46 pts | orb uplift 34.91 pts
  orb value: seen 1-in-N spins | multiplied 1-in-N | fizzled share
        2x 1/21        1/43        51.53%
        3x 1/35        1/71        51.52%
        5x 1/63        1/134       53.18%
       10x 1/114       1/248       54.03%
       25x 1/371       1/815       54.43%
       50x 1/742       1/1,537     51.74%
      100x 1/235       1/447       47.38%
      250x 1/737       1/1,285     42.62%
      500x 1/2,088     1/4,354     52.03%
     1000x 1/8,066     1/22,595    64.3%
  MAX letters: 1+ 1/132 | 2+ 1/24,931 | all 3 (max win) 1/5,400,686
  Bonus symbols on the grid: 0: 75.93% | 1: 20.9% | 2: 2.88% | 3: 0.28% | 4: 0.01% | 5: 0% | 6+: 0%
-- BONUS SPINS (0.03 per round)
  spin hit 55.02% | mean spin win 13.273x | win size: 0 44.98% <0.5 7.39% 0.5-1 5.42% 1-2 4.7% 2-5 8.73% 5-20 16.89% 20-100 9.35% 100+ 2.54%
  chains: 1 tumble 41.37% | 2 9.33% | 3 3.3% | 4 0.81% | 5+ 0.23% | continue after 1st win 24.82% | 3+ chain 1/23 | 5+ chain 1/444 | 2+ clusters at once 2.37% of spins
  cluster size 8-9 51.07% | 10-11 19.21% | 12+ 29.72%
  symbol: on board per spin | wins 1-in-N spins | share of cluster pay
    L1   3.74  1/11      3.44%
    L2   4.94  1/7.71    5.29%
    L3   4.65  1/9.53    5.49%
    L4   4.86  1/8.43    7.74%
    L5   4.39  1/10      7.79%
    L6   4.57  1/9.8     11.8%
    H1   3.05  1/20      13.98%
    H2   2.62  1/28      14.24%
    H3   2.26  1/34      18.9%
    H4   1.75  1/69      11.33%
  orbs: on board 0.95/spin | spins with an orb 53.47% | orbs multiply 1/2.37 spins | mean multiplier when they do 23.6x | orbs per multiplied spin 1:43.07% 2:31.8% 3:15.7% 4:6.84% 5:1.8% 6:0.7% 7:0.09%
  RTP split: cluster wins 1.68 pts | orb uplift 38.54 pts
  orb value: seen 1-in-N spins | multiplied 1-in-N | fizzled share
        5x 1/3.61      1/4.19      13.84%
        8x 1/4.03      1/4.71      14.39%
       10x 1/5.19      1/6.01      13.6%
       15x 1/7.52      1/8.88      15.34%
       20x 1/113       1/118       4.23%
       25x 1/21        1/23        9.74%
       30x 1/117       1/117       0%
       50x 1/44        1/45        1.67%
       75x 1/295       1/295       0%
      100x 1/187       1/187       0%
      250x 1/875       1/875       0%
  MAX letters: 1+ 1/43 | 2+ 1/409,189 | all 3 (max win) 1/818,378
-- waits in one 1,000,000-play session (plays between events): mean | median | p90 | longest
    win1           13.7       10       31       143   (73,006 times)
    win5           80.5       56      185       836   (12,418 times)
    win20         184.4      127      434     2,071   (5,424 times)
    win100          658      456    1,424     5,156   (1,518 times)
    bonus         334.8      235      746     3,822   (2,987 times)
    lab           350.8      245      793     3,822   (2,851 times)
    super       8,223.4    6,311   18,730    37,314   (121 times)
    hidden     68,289.6   76,066  139,255   185,741   (15 times)
    orbMult        19.7       14       44       194   (50,856 times)
    letters2   18,008.8   14,126   40,941    85,379   (55 times)
-- sessions: plays | repeats | RTP mean / p10 / median / p90 | in profit | saw a bonus | saw max win | best round median (x price) | deepest drop median (x price) | longest losing run median | first bonus median
           10  20000  97.2% / 5.6% / 20.2% / 87.6%  | 8.8% | 2.8% | 0% | 1.01 | -8 | 3 | 6
          100   5000  101.9% / 19.2% / 37.6% / 192.8%  | 20.5% | 26% | 0.02% | 11.2 | -65.8 | 7 | 47
        1,000   1000  95.9% / 44% / 75.5% / 155.1%  | 27.7% | 94.9% | 0% | 192.05 | -353.5 | 11 | 215
       10,000    200  95.5% / 70.3% / 90% / 126.8%  | 34.5% | 100% | 0% | 1,184.31 | -1,653 | 15 | 249
      100,000     20  96.4% / 87.9% / 96.9% / 105.1%  | 30% | 100% | 0% | 5,316.37 | -6,684.4 | 19 | 307
    1,000,000      3  94.6% / 92.6% / 93.4% / 97.9%  | 0% | 100% | 0% | 5,316.37 | -68,247.1 | 24 | 134

################ CATALYST (price 3x)
RTP 96.15% | round hit 41.79% | max win 1/121,209
round result vs price: 0x 58.21% | <0.5x 36.89% | 0.5-1x 2.08% | 1-2x 1% | 2-5x 0.48% | 5-20x 0.72% | 20-100x 0.51% | 100+x 0.12%
bonus entries: lab 1/87 (1.16%) | super 1/717 (0.14%) | hidden 1/8,382 (0.01%)
  lab: mean win 96.8x bet | mean spins 10.1 | end stage S1 57.71% S2 37.89% S3 3.81% S4 0.3% S5 0.29% | win <10x 13.11% 10-50 43.81% 50-100 20.73% 100-250 16.13% 250-1000 5.49% 1000-5000 0.66% 5000+ 0.07%
  super: mean win 682.3x bet | mean spins 10 | end stage S2 58.01% S3 29.35% S4 7.34% S5 5.3% | win <10x 4.2% 10-50 23.68% 50-100 18.5% 100-250 21.38% 250-1000 20.85% 1000-5000 7.9% 5000+ 3.49%
  hidden: mean win 2,975.8x bet | mean spins 16.8 | end stage S2 7.98% S3 7.57% S4 7.53% S5 76.92% | win <10x 0% 10-50 7.98% 50-100 0% 100-250 15.1% 250-1000 7.23% 1000-5000 55.98% 5000+ 13.71%
-- BASE SPINS (1 per round)
  spin hit 41.21% | mean spin win 0.452x | win size: 0 58.79% <0.5 28.95% 0.5-1 6.14% 1-2 3.74% 2-5 1.65% 5-20 0.52% 20-100 0.17% 100+ 0.05%
  chains: 1 tumble 26% | 2 9.53% | 3 3.59% | 4 1.32% | 5+ 0.77% | continue after 1st win 36.9% | 3+ chain 1/18 | 5+ chain 1/130 | 2+ clusters at once 4.53% of spins
  cluster size 8-9 77.21% | 10-11 18.27% | 12+ 4.51%
  symbol: on board per spin | wins 1-in-N spins | share of cluster pay
    L1   4.84  1/7.43    7.53%
    L2   4.85  1/7.45    8.8%
    L3   4.44  1/9.3     9.34%
    L4   4.45  1/9.47    11.11%
    L5   4.05  1/12      9.94%
    L6   4.05  1/12      12.5%
    H1   2.85  1/38      12.17%
    H2   2.44  1/62      10.77%
    H3   2.03  1/118     8.97%
    H4   1.63  1/239     8.87%
  orbs: on board 0.11/spin | spins with an orb 10.23% | orbs multiply 1/22 spins | mean multiplier when they do 13.2x | orbs per multiplied spin 1:94.4% 2:5.5% 3:0.1% 4:0% 5:0% 6:0% 7:0%
  RTP split: cluster wins 6.32 pts | orb uplift 8.76 pts
  orb value: seen 1-in-N spins | multiplied 1-in-N | fizzled share
        2x 1/22        1/47        54.25%
        3x 1/36        1/76        52.73%
        5x 1/62        1/139       55.34%
       10x 1/123       1/269       54.52%
       25x 1/404       1/1,064     62.02%
       50x 1/876       1/1,890     53.62%
      100x 1/251       1/606       58.57%
      250x 1/935       1/2,177     57.05%
      500x 1/2,052     1/4,412     53.5%
     1000x 1/10,283    1/56,396    81.77%
  MAX letters: 1+ 1/118 | 2+ 1/12,453 | all 3 (max win) 1/3,600,169
  Bonus symbols on the grid: 0: 60.89% | 1: 30.26% | 2: 7.54% | 3: 1.16% | 4: 0.14% | 5: 0.01% | 6+: 0%
-- BONUS SPINS (0.13 per round)
  spin hit 52.39% | mean spin win 18.4x | win size: 0 47.61% <0.5 6.92% 0.5-1 4.58% 1-2 5.23% 2-5 8.87% 5-20 14.57% 20-100 9.39% 100+ 2.85%
  chains: 1 tumble 39.12% | 2 9.02% | 3 3.06% | 4 0.88% | 5+ 0.32% | continue after 1st win 25.34% | 3+ chain 1/23 | 5+ chain 1/308 | 2+ clusters at once 2.84% of spins
  cluster size 8-9 51.93% | 10-11 19.13% | 12+ 28.94%
  symbol: on board per spin | wins 1-in-N spins | share of cluster pay
    L1   3.48  1/13      2.7%
    L2   4.85  1/8.29    4.66%
    L3   4.65  1/9.66    5.35%
    L4    4.9  1/8.29    7.85%
    L5   4.43  1/10      7.76%
    L6   4.43  1/11      9.47%
    H1   3.13  1/20      15.31%
    H2   2.68  1/26      15.3%
    H3   2.22  1/39      16.54%
    H4   1.77  1/63      15.06%
  orbs: on board 0.92/spin | spins with an orb 52.59% | orbs multiply 1/2.49 spins | mean multiplier when they do 23.5x | orbs per multiplied spin 1:43.6% 2:31.33% 3:15.84% 4:6.11% 5:2.08% 6:0.6% 7:0.21%
  RTP split: cluster wins 2.53 pts | orb uplift 78.65 pts
  orb value: seen 1-in-N spins | multiplied 1-in-N | fizzled share
        5x 1/3.91      1/4.88      19.94%
        8x 1/4.1       1/4.86      15.58%
       10x 1/5.27      1/6.17      14.61%
       15x 1/7.29      1/8.62      15.5%
       20x 1/80        1/82        2.14%
       25x 1/22        1/25        10.22%
       30x 1/99        1/106       6.64%
       50x 1/52        1/54        4.4%
       75x 1/398       1/456       12.71%
      100x 1/182       1/191       4.54%
      250x 1/1,478     1/1,478     0%
      500x 1/5,461     1/5,461     0%
  MAX letters: 1+ 1/46 | 2+ 1/7,024 | all 3 (max win) 1/2,382,482
-- waits in one 1,000,000-play session (plays between events): mean | median | p90 | longest
    win1           35.1       25       80       398   (28,487 times)
    win5           73.6       52      169       646   (13,594 times)
    win20         158.1      109      366     1,165   (6,327 times)
    win100        863.7      583    2,052     8,450   (1,154 times)
    bonus          74.8       52      172       879   (13,374 times)
    lab            84.3       60      192       947   (11,864 times)
    super         723.9      520    1,639     5,715   (1,382 times)
    hidden      7,713.4    6,042   17,262    37,255   (128 times)
    orbMult        21.5       15       49       232   (46,610 times)
    letters2   12,929.5    7,215   36,713    63,293   (77 times)
    cap       118,447.8  107,501  381,842   381,842   (9 times)
-- sessions: plays | repeats | RTP mean / p10 / median / p90 | in profit | saw a bonus | saw max win | best round median (x price) | deepest drop median (x price) | longest losing run median | first bonus median
           10  20000  97.1% / 1.8% / 6.8% / 99.9%  | 10% | 12.5% | 0.01% | 0.34 | -9.3 | 3 | 5
          100   5000  101% / 7.4% / 31.6% / 154.9%  | 16.7% | 72.9% | 0.12% | 17.05 | -74.4 | 7 | 34
        1,000   1000  98.6% / 31.4% / 60.6% / 207.8%  | 26.6% | 100% | 0.7% | 170.98 | -472 | 11 | 51
       10,000    200  95.3% / 58.9% / 88.9% / 143.9%  | 35.5% | 100% | 8.5% | 1,427.61 | -2,354.2 | 16 | 54
      100,000     20  96.5% / 85.3% / 95.1% / 114.9%  | 25% | 100% | 75% | 8,333.33 | -8,448.1 | 20 | 52
    1,000,000      3  96.6% / 92.5% / 96.1% / 101.3%  | 33.3% | 100% | 100% | 8,333.33 | -54,589.9 | 26 | 33

################ LAB (price 100x)
RTP 96.15% | round hit 99.79% | max win 1/59,391
round result vs price: 0x 0.21% | <0.5x 55.96% | 0.5-1x 21.87% | 1-2x 13.85% | 2-5x 6.4% | 5-20x 1.33% | 20-100x 0.35% | 100+x 0.03%
bonus entries: lab 1/1 (100%)
  lab: mean win 96.2x bet | mean spins 10.1 | end stage S1 58.07% S2 37.57% S3 3.55% S4 0.48% S5 0.32% | win <10x 12.65% 10-50 43.53% 50-100 21.87% 100-250 16.34% 250-1000 4.92% 1000-5000 0.58% 5000+ 0.13%
-- BASE SPINS (1 per round)
  spin hit 0% | mean spin win 0x | win size: 0 100% <0.5 0% 0.5-1 0% 1-2 0% 2-5 0% 5-20 0% 20-100 0% 100+ 0%
  chains: 1 tumble 0% | 2 0% | 3 0% | 4 0% | 5+ 0% | continue after 1st win - | 3+ chain - | 5+ chain - | 2+ clusters at once 0% of spins
  cluster size 8-9 - | 10-11 - | 12+ -
  symbol: on board per spin | wins 1-in-N spins | share of cluster pay
    L1   3.58  -         -
    L2   3.57  -         -
    L3   3.34  -         -
    L4   3.33  -         -
    L5   3.08  -         -
    L6   3.08  -         -
    H1   2.22  -         -
    H2    1.9  -         -
    H3    1.6  -         -
    H4   1.29  -         -
  orbs: on board 0/spin | spins with an orb 0% | orbs multiply - spins | mean multiplier when they do NaNx | orbs per multiplied spin 1:- 2:- 3:- 4:- 5:- 6:- 7:-
  RTP split: cluster wins 0 pts | orb uplift 0 pts
  orb value: seen 1-in-N spins | multiplied 1-in-N | fizzled share
  MAX letters: 1+ - | 2+ - | all 3 (max win) -
  Bonus symbols on the grid: 0: 0% | 1: 0% | 2: 0% | 3: 100% | 4: 0% | 5: 0% | 6+: 0%
-- BONUS SPINS (10.09 per round)
  spin hit 51.12% | mean spin win 9.531x | win size: 0 48.88% <0.5 7.43% 0.5-1 4.54% 1-2 5.56% 2-5 8.68% 5-20 15.19% 20-100 8.28% 100+ 1.44%
  chains: 1 tumble 39.47% | 2 8.42% | 3 2.38% | 4 0.62% | 5+ 0.23% | continue after 1st win 22.78% | 3+ chain 1/31 | 5+ chain 1/444 | 2+ clusters at once 2.06% of spins
  cluster size 8-9 50.97% | 10-11 19.33% | 12+ 29.7%
  symbol: on board per spin | wins 1-in-N spins | share of cluster pay
    L1   3.92  1/12      3.37%
    L2   4.91  1/8.56    5.26%
    L3   4.64  1/9.93    6.24%
    L4   4.68  1/9.68    7.87%
    L5   4.27  1/12      8%
    L6   4.26  1/12      9.92%
    H1   2.99  1/22      15%
    H2   2.56  1/29      15.32%
    H3   2.13  1/43      14.77%
    H4    1.7  1/75      14.25%
  orbs: on board 0.88/spin | spins with an orb 51.16% | orbs multiply 1/2.6 spins | mean multiplier when they do 19.8x | orbs per multiplied spin 1:44.85% 2:31.54% 3:15.1% 4:5.77% 5:1.93% 6:0.57% 7:0.23%
  RTP split: cluster wins 5.05 pts | orb uplift 91.11 pts
  orb value: seen 1-in-N spins | multiplied 1-in-N | fizzled share
        5x 1/3.5       1/4.34      19.29%
        8x 1/4.3       1/5.09      15.66%
       10x 1/5.83      1/6.94      15.94%
       15x 1/7.37      1/8.84      16.72%
       20x 1/166       1/178       6.87%
       25x 1/29        1/33        9.74%
       30x 1/215       1/232       7.23%
       50x 1/130       1/136       4.71%
       75x 1/946       1/969       2.42%
      100x 1/450       1/467       3.58%
      250x 1/3,878     1/4,023     3.6%
      500x 1/22,854    1/25,309    9.7%
     1000x 1/297,387   1/297,387   0%
  MAX letters: 1+ 1/49 | 2+ 1/4,402 | all 3 (max win) 1/12,107,247
-- waits in one 1,000,000-play session (plays between events): mean | median | p90 | longest
    win1            4.6        3       10        54   (219,070 times)
    win5           59.1       41      136       728   (16,925 times)
    win20         268.3      183      622     2,044   (3,727 times)
    win100      4,089.2    2,715   10,005    24,403   (245 times)
    bonus             1        1        1         1   (1,000,000 times)
    lab               1        1        1         1   (1,000,000 times)
    cap        71,172.8   55,695  131,206   181,809   (14 times)
-- sessions: plays | repeats | RTP mean / p10 / median / p90 | in profit | saw a bonus | saw max win | best round median (x price) | deepest drop median (x price) | longest losing run median | first bonus median
           10  20000  95.9% / 40.5% / 69.6% / 139.7%  | 22.7% | 100% | 0.03% | 2.26 | -3.7 | 0 | 1
          100   5000  95.5% / 64.6% / 83.7% / 141.8%  | 29.5% | 100% | 0.1% | 10.21 | -22 | 0 | 1
        1,000   1000  96.6% / 82.2% / 94.2% / 115%  | 35% | 100% | 2.6% | 68.82 | -104.4 | 1 | 1
       10,000    200  95.9% / 91.6% / 95.9% / 100.6%  | 12.5% | 100% | 11.5% | 155.15 | -539.5 | 1 | 1
      100,000     20  96.4% / 95% / 96.3% / 98.9%  | 0% | 100% | 85% | 250 | -3,790.1 | 1 | 1
    1,000,000      3  95.8% / 95.3% / 95.9% / 96.2%  | 0% | 100% | 100% | 250 | -41,280.3 | 2 | 1

################ SUPER (price 500x)
RTP 96.15% | round hit 99.89% | max win 1/8,880
round result vs price: 0x 0.11% | <0.5x 70.61% | 0.5-1x 13.48% | 1-2x 6.63% | 2-5x 4.45% | 5-20x 4.35% | 20-100x 0.37% | 100+x 0%
bonus entries: super 1/1 (100%)
  super: mean win 480.8x bet | mean spins 9.9 | end stage S2 57.43% S3 31.43% S4 6.22% S5 4.92% | win <10x 4.21% 10-50 22.69% 50-100 19.09% 100-250 24.73% 250-1000 20.11% 1000-5000 7.17% 5000+ 2%
-- BASE SPINS (1 per round)
  spin hit 0% | mean spin win 0x | win size: 0 100% <0.5 0% 0.5-1 0% 1-2 0% 2-5 0% 5-20 0% 20-100 0% 100+ 0%
  chains: 1 tumble 0% | 2 0% | 3 0% | 4 0% | 5+ 0% | continue after 1st win - | 3+ chain - | 5+ chain - | 2+ clusters at once 0% of spins
  cluster size 8-9 - | 10-11 - | 12+ -
  symbol: on board per spin | wins 1-in-N spins | share of cluster pay
    L1   3.45  -         -
    L2   3.43  -         -
    L3   3.22  -         -
    L4   3.21  -         -
    L5   2.97  -         -
    L6   2.98  -         -
    H1   2.14  -         -
    H2   1.84  -         -
    H3   1.54  -         -
    H4   1.23  -         -
  orbs: on board 0/spin | spins with an orb 0% | orbs multiply - spins | mean multiplier when they do NaNx | orbs per multiplied spin 1:- 2:- 3:- 4:- 5:- 6:- 7:-
  RTP split: cluster wins 0 pts | orb uplift 0 pts
  orb value: seen 1-in-N spins | multiplied 1-in-N | fizzled share
  MAX letters: 1+ - | 2+ - | all 3 (max win) -
  Bonus symbols on the grid: 0: 0% | 1: 0% | 2: 0% | 3: 0% | 4: 100% | 5: 0% | 6+: 0%
-- BONUS SPINS (9.91 per round)
  spin hit 60.33% | mean spin win 48.525x | win size: 0 39.67% <0.5 5.62% 0.5-1 3.49% 1-2 4.51% 2-5 6.51% 5-20 14.99% 20-100 16.79% 100+ 8.42%
  chains: 1 tumble 39.17% | 2 13.22% | 3 5.06% | 4 1.82% | 5+ 1.07% | continue after 1st win 35.08% | 3+ chain 1/13 | 5+ chain 1/94 | 2+ clusters at once 5.18% of spins
  cluster size 8-9 55.89% | 10-11 17.89% | 12+ 26.22%
  symbol: on board per spin | wins 1-in-N spins | share of cluster pay
    L1      0  -         0%
    L2   4.32  1/7.88    3.04%
    L3   5.32  1/6.47    4.95%
    L4   6.03  1/5.2     7.38%
    L5    5.5  1/6.38    7.49%
    L6   5.49  1/6.41    9.34%
    H1   3.86  1/13      15.55%
    H2   3.31  1/17      16.53%
    H3   2.76  1/24      17.33%
    H4    2.2  1/37      18.39%
  orbs: on board 1.14/spin | spins with an orb 58.38% | orbs multiply 1/2.09 spins | mean multiplier when they do 47.5x | orbs per multiplied spin 1:39.16% 2:30.51% 3:17.22% 4:7.95% 5:3.27% 6:1.22% 7:0.66%
  RTP split: cluster wins 1.76 pts | orb uplift 94.45 pts
  orb value: seen 1-in-N spins | multiplied 1-in-N | fizzled share
        8x 1/3.2       1/3.71      13.79%
       10x 1/3.54      1/3.97      10.73%
       15x 1/7.89      1/9.16      13.81%
       20x 1/16        1/17        6.96%
       25x 1/6.72      1/7.56      11.11%
       30x 1/20        1/21        6.95%
       50x 1/10        1/11        4.81%
       75x 1/64        1/66        3.4%
      100x 1/30        1/31        3.3%
      250x 1/254       1/263       3.35%
      500x 1/1,355     1/1,400     3.17%
     1000x 1/7,834     1/8,067     2.89%
  MAX letters: 1+ 1/45 | 2+ 1/4,158 | all 3 (max win) 1/4,956,448
-- waits in one 1,000,000-play session (plays between events): mean | median | p90 | longest
    win1            6.3        5       14        79   (157,992 times)
    win5           21.1       15       48       214   (47,444 times)
    win20           276      190      635     2,963   (3,623 times)
    bonus             1        1        1         1   (1,000,000 times)
    super             1        1        1         1   (1,000,000 times)
    cap         8,629.7    5,457   20,696    42,498   (115 times)
-- sessions: plays | repeats | RTP mean / p10 / median / p90 | in profit | saw a bonus | saw max win | best round median (x price) | deepest drop median (x price) | longest losing run median | first bonus median
           10  20000  96.7% / 25.8% / 66.5% / 208.1%  | 34.4% | 100% | 0.08% | 3.12 | -4.7 | 0 | 1
          100   5000  96% / 64% / 93.2% / 131.9%  | 40.2% | 100% | 0.98% | 15.88 | -19.3 | 0 | 1
        1,000   1000  96.1% / 85.6% / 96.2% / 107.4%  | 30.9% | 100% | 11.5% | 31.6 | -79 | 1 | 1
       10,000    200  96.3% / 93% / 96.2% / 99.5%  | 7.5% | 100% | 75% | 50 | -452.3 | 1 | 1
      100,000     20  96.3% / 95.3% / 96.2% / 97.7%  | 0% | 100% | 100% | 50 | -4,043.9 | 1 | 1
    1,000,000      3  95.9% / 95.7% / 95.8% / 96.3%  | 0% | 100% | 100% | 50 | -42,162 | 1 | 1

################ MYSTERY (price 500x)
RTP 96.15% | round hit 59.92% | max win 1/6,764
round result vs price: 0x 40.08% | <0.5x 42.07% | 0.5-1x 5.15% | 1-2x 2.69% | 2-5x 3.28% | 5-20x 6.34% | 20-100x 0.4% | 100+x 0%
bonus entries: super 1/3.12 (32%) | lab 1/5 (20%) | hidden 1/12 (8%)
  lab: mean win 99.1x bet | mean spins 10.1 | end stage S1 58.18% S2 37.26% S3 3.75% S4 0.49% S5 0.33% | win <10x 12.4% 10-50 43.18% 50-100 22.19% 100-250 16.5% 250-1000 4.95% 1000-5000 0.64% 5000+ 0.13%
  super: mean win 518.4x bet | mean spins 10 | end stage S2 56.77% S3 31.42% S4 6.32% S5 5.49% | win <10x 4.24% 10-50 22.24% 50-100 19.17% 100-250 24.06% 250-1000 20.54% 1000-5000 7.39% 5000+ 2.36%
  hidden: mean win 3,688.1x bet | mean spins 17.2 | end stage S2 6.75% S3 4.33% S4 1.55% S5 87.36% | win <10x 2.98% 10-50 5.28% 50-100 2.28% 100-250 1.77% 250-1000 3.46% 1000-5000 58.19% 5000+ 26.04%
-- BASE SPINS (1 per round)
  spin hit 0% | mean spin win 0x | win size: 0 100% <0.5 0% 0.5-1 0% 1-2 0% 2-5 0% 5-20 0% 20-100 0% 100+ 0%
  chains: 1 tumble 0% | 2 0% | 3 0% | 4 0% | 5+ 0% | continue after 1st win - | 3+ chain - | 5+ chain - | 2+ clusters at once 0% of spins
  cluster size 8-9 - | 10-11 - | 12+ -
  symbol: on board per spin | wins 1-in-N spins | share of cluster pay
    L1   3.57  -         -
    L2   3.58  -         -
    L3   3.33  -         -
    L4   3.33  -         -
    L5   3.07  -         -
    L6   3.07  -         -
    H1    2.2  -         -
    H2    1.9  -         -
    H3   1.59  -         -
    H4   1.28  -         -
  orbs: on board 0/spin | spins with an orb 0% | orbs multiply - spins | mean multiplier when they do NaNx | orbs per multiplied spin 1:- 2:- 3:- 4:- 5:- 6:- 7:-
  RTP split: cluster wins 0 pts | orb uplift 0 pts
  orb value: seen 1-in-N spins | multiplied 1-in-N | fizzled share
  MAX letters: 1+ - | 2+ - | all 3 (max win) -
  Bonus symbols on the grid: 0: 0% | 1: 0% | 2: 40% | 3: 20% | 4: 32% | 5: 8% | 6+: 0%
-- BONUS SPINS (6.59 per round)
  spin hit 60.03% | mean spin win 72.643x | win size: 0 39.97% <0.5 5.46% 0.5-1 3.46% 1-2 4.47% 2-5 6.77% 5-20 14.15% 20-100 13.91% 100+ 11.8%
  chains: 1 tumble 37.65% | 2 12.63% | 3 5.35% | 4 2.28% | 5+ 2.12% | continue after 1st win 37.27% | 3+ chain 1/10 | 5+ chain 1/47 | 2+ clusters at once 7.21% of spins
  cluster size 8-9 56.57% | 10-11 18.96% | 12+ 24.46%
  symbol: on board per spin | wins 1-in-N spins | share of cluster pay
    L1    1.2  1/37      0.53%
    L2   3.89  1/9.35    2.36%
    L3    4.5  1/8.12    3.64%
    L4   6.19  1/4.6     7.29%
    L5   5.66  1/5.49    7.49%
    L6   5.65  1/5.51    9.38%
    H1   3.97  1/11      15.53%
    H2    3.4  1/14      16.53%
    H3   2.84  1/20      17.72%
    H4   2.27  1/32      19.54%
  orbs: on board 1.17/spin | spins with an orb 60.83% | orbs multiply 1/2.04 spins | mean multiplier when they do 32.8x | orbs per multiplied spin 1:38.49% 2:30.3% 3:16.79% 4:7.5% 5:2.9% 6:1.04% 7:0.5%
  RTP split: cluster wins 1.29 pts | orb uplift 94.49 pts
  orb value: seen 1-in-N spins | multiplied 1-in-N | fizzled share
        5x 1/4.17      1/5.19      19.79%
        8x 1/3.35      1/3.99      15.92%
       10x 1/3.98      1/4.62      13.96%
       15x 1/6.4       1/7.68      16.74%
       20x 1/30        1/32        6.59%
       25x 1/12        1/14        10.49%
       30x 1/38        1/40        6.58%
       50x 1/19        1/20        4.79%
       75x 1/119       1/123       3.12%
      100x 1/54        1/56        3.09%
      250x 1/440       1/453       2.94%
      500x 1/2,508     1/2,595     3.35%
     1000x 1/15,394    1/16,132    4.57%
  MAX letters: 1+ 1/31 | 2+ 1/1,428 | all 3 (max win) 1/73,362
-- waits in one 1,000,000-play session (plays between events): mean | median | p90 | longest
    win1            7.9        6       17        87   (127,345 times)
    win5           14.8       10       33       173   (67,348 times)
    win20         250.1      175      563     2,417   (3,997 times)
    bonus           1.7        1        3        15   (600,279 times)
    lab               5        4       11        56   (200,423 times)
    super           3.1        2        6        32   (319,801 times)
    hidden         12.5        9       28       183   (80,055 times)
    cap         7,111.8    4,978   16,234    33,703   (136 times)
-- sessions: plays | repeats | RTP mean / p10 / median / p90 | in profit | saw a bonus | saw max win | best round median (x price) | deepest drop median (x price) | longest losing run median | first bonus median
           10  20000  96.5% / 8.8% / 69.1% / 225.9%  | 38.1% | 100% | 0.17% | 5.04 | -5.7 | 2 | 1
          100   5000  95.1% / 59.9% / 92.4% / 133.8%  | 39.5% | 100% | 1.22% | 17.12 | -21.8 | 4 | 1
        1,000   1000  95.4% / 83% / 95% / 107.6%  | 32.6% | 100% | 13.4% | 28.92 | -92.2 | 7 | 1
       10,000    200  96.3% / 92.5% / 96.1% / 100.2%  | 11.5% | 100% | 78.5% | 50 | -472.6 | 10 | 1
      100,000     20  96.4% / 95.8% / 96.3% / 97.8%  | 0% | 100% | 100% | 50 | -3,854.8 | 12 | 1
    1,000,000      3  96.2% / 95.9% / 96.2% / 96.5%  | 0% | 100% | 100% | 50 | -38,119.2 | 14 | 1

################ STORM (price 125x)
RTP 96.15% | round hit 99.28% | max win 1/86,377
round result vs price: 0x 0.72% | <0.5x 44.54% | 0.5-1x 26.49% | 1-2x 17.86% | 2-5x 8.59% | 5-20x 1.73% | 20-100x 0.07% | 100+x 0%
bonus entries: storm 1/1 (100%)
-- BONUS SPINS (6 per round)
  spin hit 54.05% | mean spin win 19.983x | win size: 0 45.95% <0.5 0.16% 0.5-1 0.65% 1-2 2.44% 2-5 8.83% 5-20 21.06% 20-100 16.94% 100+ 3.97%
  chains: 1 tumble 37.28% | 2 10.85% | 3 3.67% | 4 1.4% | 5+ 0.86% | continue after 1st win 31.04% | 3+ chain 1/17 | 5+ chain 1/116 | 2+ clusters at once 4.71% of spins
  cluster size 8-9 59.58% | 10-11 23.87% | 12+ 16.55%
  symbol: on board per spin | wins 1-in-N spins | share of cluster pay
    L1   4.53  1/7.02    5.06%
    L2   4.53  1/7.02    6.07%
    L3   4.17  1/8.23    6.76%
    L4   4.16  1/8.21    8.44%
    L5   3.79  1/9.83    8.1%
    L6    3.8  1/9.73    10.25%
    H1   2.66  1/20      13.88%
    H2   2.28  1/29      13.69%
    H3    1.9  1/45      13.59%
    H4   1.53  1/80      14.15%
  orbs: on board 4.91/spin | spins with an orb 100% | orbs multiply 1/1.85 spins | mean multiplier when they do 59.3x | orbs per multiplied spin 1:9.27% 2:16.43% 3:17.9% 4:15.86% 5:12.56% 6:9.02% 7:18.97%
  RTP split: cluster wins 2.09 pts | orb uplift 93.82 pts
  orb value: seen 1-in-N spins | multiplied 1-in-N | fizzled share
        5x 1/0.51      1/1.03      50.02%
        8x 1/1.02      1/2.03      49.89%
       10x 1/1.27      1/2.54      50.05%
       15x 1/1.45      1/2.9       50.01%
       25x 1/6.66      1/20        66.85%
       50x 1/6.67      1/20        66.44%
      100x 1/8         1/24        66.79%
      250x 1/13        1/40        66.6%
  MAX letters: 1+ 1/74 | 2+ 1/10,678 | all 3 (max win) 1/518,257
-- waits in one 1,000,000-play session (plays between events): mean | median | p90 | longest
    win1            3.5        3        7        49   (282,325 times)
    win5           55.6       39      128       543   (17,987 times)
    win20       1,407.7      897    3,345     9,098   (710 times)
    win100     63,982.9   65,328  122,228   140,200   (13 times)
    cap        63,982.9   65,328  122,228   140,200   (13 times)
-- sessions: plays | repeats | RTP mean / p10 / median / p90 | in profit | saw a bonus | saw max win | best round median (x price) | deepest drop median (x price) | longest losing run median | first bonus median
           10  20000  96.2% / 53.2% / 85.5% / 148.8%  | 34.7% | 100% | 0.01% | 2.56 | -2.4 | 0 | 1
          100   5000  96.5% / 78.6% / 94.2% / 116.4%  | 35% | 100% | 0.14% | 7.81 | -11.3 | 1 | 1
        1,000   1000  95.7% / 89.7% / 95.4% / 102%  | 17.5% | 100% | 0.6% | 20.62 | -62.2 | 1 | 1
       10,000    200  96% / 93.9% / 95.9% / 98.3%  | 0% | 100% | 12% | 41.01 | -436.6 | 1 | 1
      100,000     20  96.2% / 95.4% / 96.2% / 97%  | 0% | 100% | 80% | 200 | -3,799.2 | 2 | 1
    1,000,000      3  96.2% / 96.1% / 96.2% / 96.4%  | 0% | 100% | 100% | 200 | -38,450.4 | 2 | 1
```
