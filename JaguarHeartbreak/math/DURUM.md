DURUM: bitti

# AW29 Jaguar Heartbreak — matematik durumu (2 Aralık 2026)

Motor `engine.js` (= `game/engine.js`, bayt bayt aynı), derleme `node math/run.js` (sira.js ile, ~6 dk), doğrulama `node math/verify.js`
→ **"All checks passed."** (`math/verify.log`, `math/validation.json`). `report.json` checks 17/17 true. `publish/` **258,2 MB** (≤ 300).
Olaylar ve alanlar: `math/OLAYLAR.md`. Kararlar: `SEF-NOTLARI.md` "Matematik ajanı kararları". 0 $ harcama.

## Mekanik (özet)
Yol, piramit makaralar 5-6-7-7-6-5 (44.100 yol), WILD makara 2–5, BONUS makara başına ≤ 1. Kazanan her sembol bir **kalp**; her kalp güneş
diskini bir seviye yükseltir: ×2 ×5 ×10 ×25 ×100 (beş halka), sonra çekirdek ×200 ×300 ×400 ×500. Spinin bütün kazancı disk değeriyle çarpılır.
Taban oyunda disk her spin söner; bonuslarda sönmez. Ödemeler 1/1000 bahis (0,004×–0,30×/yol), spin kazancı 0,01×'e aşağı yuvarlanır.

## Modlar (`report.json`, ağırlıklı yayın tablosundan)
| mod (etiket) | fiyat | RTP | isabet | std (×bahis) | maks. 10.000× | P(≥5.000×) | not |
|---|---:|---:|---:|---:|---:|---:|---|
| base (Base game) | 1× | %96,22 | 1/2,81 | 19,70 | 1/3.843.630 | %0,00016 | Fifth Sun 1/264 · Serpent 1/5.392 · Night 1/204.562 |
| ante (War Drums) | 3× | %96,22 | 1/2,74 | 50,19 | 1/452.536 | %0,0013 | Fifth 1/55,8 · Serpent 1/614 · Night 1/12.408 (bonus ~4,9× sık) |
| strike (Obsidian Strike) | 100× | %96,22 | 1/1 (her alım öder) | 388,1 | 1/2.985 | %0,12 | medyan 15×, p10 1,5× |
| fifth (Fifth Sun) | 100× | %96,22 | 1/1,00 | 236,4 | 1/45.229 | %0,021 | 8 spin, ort. 95,9×, medyan 29,5×, p10 1,9×, ödemeyen %0,07 |
| serpent (Feathered Serpent) | 300× | %96,22 | 1/1,00 | 634,4 | 1/2.000 | %0,34 | 8 spin, ort. 288,4×, medyan 97,8×, p10 6,3×, ödemeyen %0,04 |
| mystery (Mystery Sun) | 300× | %96,22 | 1/1,20 | 800,5 | 1/1.116 | %0,58 | P(10.000×) %0,090 · 2 Ara 2 sütun derlemesi |
Eğme |λ| ≤ 0,011 (sınır 0,05); doğal RTP %95,9–97,6. Modlar arası fark 0. ETL>40× en çok 0,65 (ante), CVaR/maliyet en çok 78 (ante).
Büyük kazançlarda (≥100×) ödenen yol kazancının **%95,8'i** (base) – %99,6'sı (mystery) diskten gelir; base'de ≥100× turların %66'sı ×250+ disk görür.
Disk ×500: base 1/1.620 spin, ante 1/312.

## Mystery Sun (kartsız; sonuç = alım spininde düşen BONUS sayısı; 2 Aralık: makara 1–2'de her zaman 2 BONUS)
Paylar yayın ağırlıklarında **tam**: boş %25 (tam 2 BONUS, makara 1–2) · Fifth Sun %33 (3) · Feathered Serpent %34 (4) · Night of the Jaguar %8 (5).
| sonuç | pay | ort. | min | p10 | medyan | fiyat (300×) altı |
|---|---:|---:|---:|---:|---:|---:|
| boş | %25 | 0,4× | 0 | 0 | 0 | %100 |
| Fifth Sun | %33 | 97,7× | 0 | 1,8× | 29,7× | %92,7 |
| Feathered Serpent | %34 | 289,7× | 0 | 6,3× | 97,3× | %75,9 |
| **Night (en üst)** | %8 | 1.973,1× | **300×** | **540×** | 1.474,5× | **%0** |
Ölçüm: `node studio-kit/orkestra/araclar/mystery-taban.js publish 300` (aynı sayılar `report.json` → `modes.mystery.outcomes`).
Taban doğal gizli bonusta da: base Night min 300×, p10 542,9×; ante min 300×, p10 529× (`hiddenBonusFloor`). Taban kuralı ("Night of the
Jaguar always pays at least 300×") Night turlarının ~%2,5'inde çalışır (100.000 Mystery Night turunda 2.480), `nightFloor` olayı.

## Örnek kimlikler (`validation.json` → examples)
base: kayıp 4, kazanç 1, Fifth 10000001, Serpent 20000001, Night 30000001, maks. 10113578 · mystery: kayıp 1, Fifth 10000001, Serpent 20000001,
Night 30000001, maks. 10139695 · strike maks. 14956 · fifth maks. 14367, ödemeyen 652 · serpent maks. 4341, ödemeyen 2185.

## Doğrulanmadı / riskler
- Studio'nun kendi risk formülleri (yerel tahmin; tümü sınır içinde) ve Studio "Volatility" etiketi (taban std 19,7 → High beklenir).
- Fifth Sun ve Feathered Serpent alımlarında hiç ödemeyen tur var (Fifth %0,07, Serpent %0,04; kural yalnız Strike için %0 istiyor). Fifth medyanı
  fiyatın ~%30'u, Serpent'in ~%33'ü (yüksek oynaklık; hakem/oyuncu algısı denenmedi).
- War Drums bonus sıklığı ~4,9× (kural "yaklaşık 5–7"); Fifth tek başına 4,7×.
- Oyun içi kurallar metni (1/1000 ödeme, 0,01× aşağı yuvarlama, Strike yeniden dönüşü, Night tabanı) birleştirme ajanının işi.
- Sahne: güneş çekirdeği seviyeleri (×200–×500) için sanat yok; kodla ısınan çekirdek önerildi (SEF-NOTLARI).
Araçlar: `math/tune.js` (katmanlı ham ölçüm, T üzerine JSON), `math/capsearch.js` (katmanda doğal maks. kazanç sıklığı).

Mystery 2 sütun: bitti (2 Aralık 2026; ayrıntı `math/MYSTERY-2SUTUN.md`, yalnız Mystery yeniden derlendi: `node math/run.js --modes mystery --merge`).
