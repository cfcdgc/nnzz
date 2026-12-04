# Porcelain Panic — olay sözleşmesi (matematik → sahne)

Kaynak: `engine.js` (kökte; `game/engine.js` bayt bayt kopyası, `math/run.js` yazar). Kitap `{ id, payoutMultiplier, events }`.
**Bütün tutarlar taban bahsin 1/100'ü** (`150` = ×1,5). Olaylar **oynanacak sırayla** gelir; sahne sırayı değiştirmez, ileriye bakıp
"az kaldı" göstermez (gerilim yalnız o ana kadar oynanmış olaylara bağlı). Son olay her zaman `finalWin`.

## Modlar (4)
| Mod | Bedel | Ne |
|---|---:|---|
| `calm` | 1 | sakin boğa: teyze seyrek, koşu uzun |
| `angry` | 1 | orta (taban mod) |
| `raging` | 1 | teyze sık, koşu kısa, altın vazo ve kırık tabak daha sık |
| `stampede` | 100 | satın alma: tek koşu, **3 can** (teyze üç kez durdurmalı), fincan bölümünde teyze yok, raflar değerli |

## Dünya
Koridor 4 bölüm × 6 adım = 24 adım, sonra taht. Bölümler (`s`): 0 `teacups`, 1 `plates`, 2 `vases`, 3 `imperial`. `k` = 0..23 genel adım.
Üç şerit (`serit` 0/1/2: arka, orta, ön); boğa ortada (1) başlar, yalnız muz kabuğuyla şerit değiştirir.

## Olaylar
| Olay | Alanlar | Ne gösterilir |
|---|---|---|
| `kosu` | `can`, `x` (0) | koşu başlar: kapı açılır, boğa dükkâna dalar. `can` = durmak için gereken teyze sayısı (taban 1, Stampede 3) |
| `bolum` | `s`, `ad` | yeni bölüme giriş: kapı/kemer, tabela, renk değişimi, üstteki ilerleme çubuğunda simge yanar |
| `adim` `tur:'raf'` | `s`, `k`, `serit`, `deger`, `x` | boğa bir rafı parçalar; `deger` sayıya **eklenir** (bölüme göre fincan/tabak/vazo/imparatorluk porseleni). `x` yeni toplam |
| `adim` `tur:'vazo'` | `deger` (×2/×3/×5), `x` | altın vazo kırılır: toplam **katlanır** (büyük patlama, "×3" damgası sayıya uçar) |
| `adim` `tur:'catlak'` | `x` | boğa ucuz kırık tabağa basıp kayar: toplam **yarıya** iner (sayı aşağı sarsılır) |
| `adim` `tur:'muz'` | `serit`, `x` | muz kabuğu: boğa kayarak yeni şeride geçer, toplam değişmez |
| `adim` `tur:'teyze'` | `x` | teyze süpürgeyle yolu keser **ama boğa geçer** (teyze savrulur/eğilip kaçar, komik); toplam değişmez |
| `dur` | `s`, `k`, `can`, `x` | teyze boğayı durdurur. `can` = kalan can. `can === 0` ise koşu biter (boğa sersemler, yıldızlar); `can > 0` (yalnız Stampede): kırmızı pelerin, boğa kalkıp koşmaya devam eder |
| `taht` | `carpan`, `once`, `x` | 24 adımı geçen boğa tahta ulaşır, **Büyük Ming Vazosu**'nu kırar: `once` × `carpan` = `x`. Taban: ×3/×5/×10/×100/×500; Stampede ×2/×3/×5/×10/×50 |
| `wincap` | `win` (1.000.000) | 10.000×'e ulaşıldı; tur burada biter (kalan adım yok) |
| `finalWin` | `win` | turun kazancı = son toplam |

Notlar
- `x` her olayda **o anki** toplamdır (tavanla sınırlı). Ekrandaki canlı sayı her olayda bu değere animasyonla gider.
- Teyze yalnız durdurabileceği yerde görünür (Stampede'de fincan bölümünde hiç yok).
- Koşu `dur` (can 0) ya da `taht` ya da `wincap` ile biter. `taht` gelmediyse boğa tahta ulaşmamıştır.
- Ortalama adım sayısı: calm ~7,9 · angry ~6,1 · raging ~4,9 · Stampede ~20. Uzunluk 1–24 adım; sahne hızı buna göre (tur 2–6 sn,
  Stampede ≤ ~12 sn; hızlı modda ≤ 2 sn).

## Örnek kimlikler
`math/report.json` → her mod için `examples` yok; `game/demo-pack.js` `ornekler[mod]` (kayip, kucuk, kazanc, teyzeGecti, ikiVazo,
imperialDurdu, taht_x3/x5/x10/x100/x500, ikiDurus, x1000, maks). Sahne denemesi bunlarla yapılır.
