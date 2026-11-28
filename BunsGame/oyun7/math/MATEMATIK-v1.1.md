# Roll Model (BG7) — matematik v1.1: Studio oynaklığı Medium → Low

Amaç: Studio "Volatility" etiketi **Low** olsun. Ölçüt (şef doğruladı): taban modun `publish/lookUpTable_base_0.csv` tablosundaki
ödemenin (×bahis) ağırlıklı standart sapması; hedef **≤ 7,5**. v1.0: **10,435** (Studio "Medium 10,43").
v1.1: **7,162**. RTP her modda %96,69, maks. 5.000× her modda doğal turla, bonus fiyatları ve mod seti aynı.

Sayıların kaynağı: `math/report.json` (tam derleme, `fullBuild: true`), `math/oynaklik.json` (`node math/oynaklik.js`, yayın tablolarından),
`math/verify.log` (`node math/verify.js`). Motor özeti `engine.js` = `game/engine.js` SHA-256 `33cb57df13562d2d…`.

## 1. Neden 10,4'tü (ölçüm, v1.0 yayın tablosu)
Taban modun E[x²]'si (std² + ort²) ≈ 109. Payların kaynağı:

| Parça | Sıklık | E[x²] payı |
|---|---|---|
| bonussuz spinler | %99,89 | %10,7 |
| Night Drive (taban içinde) | 1.018 spinde bir | %46,8 |
| High Roller Suite | 9.982 spinde bir | %36,3 |
| Golden Mile | 183.667 spinde bir | %6,2 |

Ödeme kovasına göre: 500× ve üstü kazançlar (16.400 spinde bir) E[x²]'nin %80'i. Yani oynaklık ana oyun spinlerinin top/zincir
kuyruğundan **değil**, bonusların içindeki çok çarpık dağılımdan geliyordu (Night Drive ortanca 29× / ortalama 94×, top ×1'den ×500'e
kadar 9 spinde büyüyordu). Bonus ortalamaları fiyatlara bağlı (Night 100×, Suite 300×), değişemez; değişebilecek olan bonusun
**dağınıklığı** ve tabandaki **sıklığı**.

## 2. Ne değişti (yalnızca `engine.js` `T` bloğu; kural kodu, olay adları, sembol kimlikleri ve sayısı aynı)

| Ayar | v1.0 | v1.1 |
|---|---|---|
| `T.steps` (topun büyüme eşikleri) | 0, 8, 14, 20, 28, 36, 46, 58, 72, 88, 108, 130 | 0, 24, 48, 72, 98, 126, 156, 188, 222, 258, 296, 336 |
| Night Drive | 9 spin, top ×1'den | **12 spin, top ×20'den** |
| High Roller Suite | 8 spin, top ×2'den, Steamroller 4/7/10 | 8 spin, **top ×60'tan**, Steamroller 4/7/10 |
| Golden Mile (gizli) | 10 spin, top ×20'den, her kazançlı adım +1 boy | **3 spin, top ×2'den**, her kazançlı adım +1 boy (kural aynı) |
| Yığın eğilimi `clump` base / roll / night / suite / mile | 0,30 hepsi | 0,385 / 0,449 / 0,2311 / 0,2348 / 0,6371 |
| WILD ağırlığı base / roll / night / suite / mile | 17 / 22 / 20,5 / 17,5 / 17 | 50 / 40 / 20 / 15 / 17 |
| Külçe ağırlığı base / roll / night / suite / mile | 4 / 8 / 8 / 8 / 8 | 4 / 8 / **1 / 1 / 2** |
| Tabanda bonus sıklığı (Night / Suite / Mile) | 1.018 / 9.982 / 183.667 spinde bir | **900 / 30.000 / 150.031** spinde bir |
| Fast Lane'de bonus sıklığı | 132 / 879 / 26.161 | **87,5 / 25.000 / 200.072** |
| `T.mults` (×1 … ×500), ödeme tablosu `T.pay`, One Big Roll başlangıç boyları/payları, Mystery payları %50/30/20, fiyatlar, ek spin tablosu | — | **aynı** |

`math/run.js`: yalnızca Night Drive'ın kuyruk araması 3 M → 8 M tur (Night Drive'da 5.000× artık ~760 binde bir; doğal maks. kazanç
turlarının tabloya girmesi için). `math/oynaklik.js` yeni (oynaklık ölçümü). `math/EVENTS.md`: eşik satırı ve örnek tur v1.1'e göre.

## 3. Öncesi / sonrası

### 3.1 Oynaklık tablosu (`math/oynaklik.json`; std ×bahis, "/fiyat" = std ÷ mod fiyatı)

| Mod | std v1.0 | std v1.1 | std/fiyat v1.0 → v1.1 | İsabet v1.0 → v1.1 | RTP v1.1 | %99 v1.1 | %99,9 v1.1 |
|---|---|---|---|---|---|---|---|
| **base** | **10,435** | **7,162** | 10,44 → 7,16 | %54,26 → **%73,67** | %96,69 | 8× | 36,9× |
| ante (Fast Lane, 2×) | 30,704 | 16,386 | 15,35 → 8,19 | %54,12 → %73,35 | %96,69 | 28,15× | 205,4× |
| roll (One Big Roll, 100×) | 204,818 | 233,635 | 2,05 → 2,34 | %100 → %100 | %96,69 | 1.175× | 2.600× |
| night (Night Drive, 100×) | 211,934 | 111,574 | 2,12 → 1,12 | %99,95 → %99,97 | %96,69 | 544,4× | 1.204,6× |
| suite (High Roller Suite, 300×) | 557,819 | 412,760 | 1,86 → 1,38 | %99,96 → %99,80 | %96,69 | 2.064× | 3.888,8× |
| mystery (Mystery Ride, 330×) | 544,162 | 686,152 | 1,65 → 2,08 | %99,97 → %99,93 | %96,6899 | 3.899,75× | 5.000× |

v1.0 sütunları aynı betikle v1.0 yayın tablolarından ölçüldü (v1.0'da base %99 12×, %99,9 47,4×).

### 3.2 Maks. kazanç (5.000×, `report.json` → `maxWinOneIn`, doğal tur sayısı)

| Mod | v1.0 | v1.1 |
|---|---|---|
| base | 6.154.599 spinde bir | 6.362.338 spinde bir (3.403 doğal tur; sınır 10 milyon) |
| ante | 586.624 | 8.395.849 (3.275) |
| roll | 28.099 | 11.335 (534) |
| night | 58.633 | 758.350 (11) |
| suite | 799 | 2.969 (522) |
| mystery | 2.049 | 216 (5.759) |

### 3.3 Oyuncunun gördüğü (taban, `report.json`)
- Bonussuz spin: ödeme 0,844× (v1.0 0,841×), kazanan spinin ortancası 0,55× (0,50×), %90'lık dilimi 2,8× (3,5×).
  Kazançların %78,4'ü ×1, %18,7'si ×2, %2,6'sı ×3 topla (v1.0: %45 / %31 / %14,5; ×5+ %10). **Ana oyunda top daha az büyür.**
- Top görülme sıklığı (taban, tur başına): ×20+ 868, ×100+ 4.081, ×250+ 16.072, ×500 77.751 spinde bir
  (v1.0: 569 / 3.782 / 6.883 / 13.808). Fast Lane'de ×250+ 2.006 spinde bir (v1.0 795).
- 100×+ kazançta çarpanın payı %98,3 (v1.0 %98,7): büyük kazanç hâlâ "küçük küme × büyük top".
- Oturum (20.000 sanal oturum × 1.000 spin): 100 bahisle 1.000. spinde ortanca bakiye 0,85 (0,75), bitme %60,6 (%72,3),
  ortanca oturum **781** spin (562); 200 bahisle ortanca 116,4 (79,4), bitme %11,2 (%30,0).

### 3.4 Bonuslar (alım; `report.json` → `bonuses`)

| Bonus | ortalama | %10 | ortanca | %90 | %99 | fiyatı çıkaran alım | top ×250+ görülür |
|---|---|---|---|---|---|---|---|
| Night Drive v1.0 | 96,3× | 4,35× | 29,7× | 224,3× | 1.091× | %20,7 | 8,4 alımda bir |
| Night Drive v1.1 | 96,3× | **21,5×** | **66,75×** | 190,75× | 543,75× | **%31,1** | 23,3 alımda bir |
| High Roller Suite v1.0 | 289,8× | 8,35× | 73,55× | 860,65× | 2.738× | %23,0 | 3,7 |
| High Roller Suite v1.1 | 289,8× | **39×** | **148×** | 676× | 2.064× | %27,2 | 2,9 |
| Golden Mile v1.0 (Mystery içinde) | 913,7× | 205× | 796× | 1.750× | 2.952× | — | maks. kazanç 1.963'te bir |
| Golden Mile v1.1 (Mystery içinde) | 920,4× | 16,75× | 250× | 2.813× | 5.000× | — | **maks. kazanç 44'te bir** |
| One Big Roll v1.0 | 96,7× | 3,5× | 24× | 275× | 975× | %22,3 | 4,2 |
| One Big Roll v1.1 | 96,7× | 5,25× | 29,75× | 210× | 1.175× | %20,6 | 8,6 |

Risk (yerel taklit, `report.json` → `riskClasses`): hepsi sıkı sınırın içinde. P(≥5.000×) en çok **%0,46 (mystery; v1.0 %0,05)**, sınır %1.
Eğme λ en çok |0,0141| (suite); doğal RTP %96,44–97,51.

## 4. Gerekçe (karar: ajan)
- **karar: ajan — kuyruğun yeri.** Brif "ana oyunda büyük çarpanlı top / uzun zinciri incelt" diyordu; ölçüm oynaklığın %89'unun tabanda
  tetiklenen bonuslardan geldiğini gösterdi (§1). Bu yüzden asıl iş bonusların dağınıklığını azaltmak oldu; ana oyun spinleri de
  incelti (top eşikleri 3 kat geniş, ×5+ top payı %10 → %0,3) ve kütle küçük-orta kazançlara geçti (isabet %54 → %74).
- **karar: ajan — top eşikleri geniş, bonus topu büyük başlar.** Bonus değerinin dağınıklığı topun ×1'den ×500'e uzanan büyümesinden
  geliyordu (sabit çarpanla Night Drive'ın değişim katsayısı 0,5, v1.0'da 2,2). Eşikler genişleyince top bonusta 3–5 boy büyür; ortalamayı
  korumak için Night ×20'den, Suite ×60'tan başlar. Night Drive'ın değişim katsayısı 2,2 → 1,16, Suite 1,9 → 1,42. ×250 ve ×500 ekranda
  hâlâ görülür (Suite'te 2,9 alımda bir ×250+, Mystery'de 4,5, One Big Roll'da 8,6).
- **karar: ajan — külçe bonuslarda seyrek** (ağırlık 8 → 1–2): her külçe topu bir tam boy büyütür, bonus dağınıklığının en büyük ikinci
  kaynağıydı. Külçe hâlâ her bonusta düşebilir (Night/Suite hücrede ~%0,1, Golden Mile ~%0,2, taban %0,3 civarı).
- **karar: ajan — Golden Mile maks. kazanç yolu.** Tabanda 5.000×'in 10 milyonda birden sık olması (marka/verify kuralı) en ucuz,
  az spinli ve patlayıcı bir gizli bonusla tutuyor: 3 spin, top ×2'den, her kazançlı adım +1 boy, yüksek yığın (0,637) → uzun zincirde
  top hızla ×500'e çıkar. Golden Mile'ın %2,3'ü maks. kazançla biter (Mystery içinde 44'te bir) ama ortancası 250× (v1.0 796×).
  Bedeli: Mystery Ride daha oynak (std/fiyat 1,65 → 2,08, P(≥5.000×) %0,05 → %0,46, sınır %1). v1.0'ın uzun Golden Mile'ı (10 spin, ×20)
  aynı maks. kazanç sıklığı için tabanda ~13 kat daha çok oynaklık ekliyordu (ara ölçüm, 3–5 bin tur: tabanda 1e-7 maks. kazanç başına
  E[x²] maliyeti v1.0 düzeninde ~125, v1.1 düzeninde ~9,5; 2 spin ×20'den başlayan ara düzen ~21).
- **karar: ajan — tabanda Suite seyrek (10 bin → 30 bin), Night biraz sık (1.018 → 900).** Suite bir RTP puanı başına Night'ın ~3
  katı oynaklık getiriyor; payı Night'a ve bonussuz spinlere kaydı. Tabanda bonus 1.018 → **869 spinde bir** (herhangi biri).
- **karar: ajan — Fast Lane yalnızca BONUS sıklığıyla** (marka kuralı "scatter daha sık"); Night Drive 87,5 spinde bir (tabanın ~10
  katı; herhangi bir bonus 87,4'te bir, tabanın 9,94 katı). Fast Lane std 30,7 → 16,4 (fiyat başına 15,4 → 8,2). **7,5'in altına inmedi:**
  Fast Lane'in fazladan 1×'i bonus olarak ödenir; Night Drive'ın kendi dağınıklığıyla bunun alt sınırı ~fiyat başına 8. Daha aşağısı için
  ya Night Drive daha da düzleşmeli ya da Fast Lane taban spinlerini de zenginleştirmeli (motor kodu değişikliği; yapılmadı).
- **karar: ajan — WILD ve yığın ile kalibrasyon.** Mod başına ortalama, yığın eğilimiyle (`clump`) doğal RTP'ye oturtuldu (bisection,
  120 bin Night, 80 bin Suite, 200 bin One Big Roll, 1,5 M taban turu); kalan fark eğmeyle (|λ| ≤ 0,0141) kapandı. Tabanda WILD 17 → 50
  (hücrelerin ~%4'ü) ve yığın 0,385: isabet %74.
- Night Drive'da 5.000× çok seyrek (≈760 binde bir alım; tam tabloda 11 doğal tur). Kural "her modda doğal turla ulaşılabilir" tutuyor;
  ama nadir. Gerekirse Night'ın son spinlerinde daha çok ek spin ya da külçe ile açılabilir (oynaklığı az artırır).

## 5. Oyunda güncellenmesi gereken metinler (sanat ajanı / şef; bu ajan `game/oyun.js`'e dokunmadı)
Ödeme tablosu (`T.pay`) ve çarpan listesi (`T.mults`) **değişmedi**; paytable ekranı aynı kalır. `oyun.js`'in `T`'den okuduğu metinler
(spin sayıları, başlangıç topları, eşik listesi, Mystery payları, One Big Roll boyları) kendiliğinden doğru yazılır. Elle değişmesi gerekenler:
1. `game/oyun.js` satır 35, Fast Lane kartı: "the free spins start about **8** times as often" → **"about 10 times as often"** (ölçüm 9,94).
2. `game/oyun.js` menü `oynaklik` puanları (1–5 gösterge, öneri): night 4 → **3**, suite 5 → **4** (std/fiyat 2,12 → 1,12 ve 1,86 → 1,38);
   roll 5, mystery 5, ante 2 aynı kalabilir.
3. `game/oyun.js` satır 50 "Ball up to ×500" ve satır 36 One Big Roll "from ×20 to ×500": doğru, değişmez.
4. Satır 93–95 (Night/Suite/Golden Mile kuralları) `T`'den yazılıyor: yeni metin "Night Drive 12 free spins, ball starts at ×20";
   "High Roller Suite … starts at ×60"; "Golden Mile … 3 free spins, the ball starts at ×2 and every winning tumble grows it one whole size".
   Golden Mile cümlesi "starts at ×2" ile "gizli en üst bonus" algısı zayıf okunabilir: öneri, kurala "a short, explosive ride" gibi bir
   ifade eklemek (karar şef/sanat).
5. Satır 85 eşik listesi `T.steps`'ten: "It grows one size when the stuck symbols reach 24, 48, 72, …, 336".
6. `TASARIM.md` §1 karar tablosu (satır 38–46), §5.4 mod tablosu (226–232), §5.x bonus tablosu (237–240), top tablosu (198–212) ve
   `NOTLAR.md` "Matematik" bölümü v1.0 sayılarını taşıyor: bu belgeden güncellenmeli.
7. Sahne: `sahne-oyun.js` eşikleri (`E.T.steps`) ve One Big Roll boylarını motordan okuyor; değişiklik gerekmiyor. Halka gösterge
   artık daha yavaş dolar (ilk eşik 24 sembol). Bonus girişinde top ×20 / ×60 / ×2 ile başlar (`fsTrigger.size`).
8. `math/ornek-turlar.json` v1.1 tablolarından yeniden üretildi (`node math/ornekler.js`); kimlikleri kullanan testler (`tools/checks.js`
   vb.) yeni kimliklerle yeniden koşulmalı (bu ajan koşmadı).

## 6. Doğrulanan / doğrulanmayan
- Doğrulandı: `node math/run.js --workers 3` tam derleme (`math/build-full.log`, `report.checks` hepsi true); `node math/verify.js`
  (`math/verify.log`); `node math/oynaklik.js` (`math/oynaklik.json`, base std 7,162 ≤ 7,5); `engine.js` = `game/engine.js` (SHA-256 aynı);
  `game/demo-pack.js` run.js tarafından yeniden yazıldı.
- Doğrulanmadı: Studio'nun kendi hesapladığı etiket (yükleme yok); oyunun tarayıcıda yeni motorla oynatılması, sahne/test betikleri
  (`tools/checks.js`), oturum davranışının gerçek oyuncu karışımıyla ölçülmesi.

DURUM: bitti
