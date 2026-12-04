DURUM: bitti

# BG30 Octopus Underhand — matematik durumu (2 Aralık 2026, matematik ajanı)

- Derleme: `node orkestra/sira.js BG30-math -- node math/run.js` (tam ölçek, `math/build.log`), doğrulama `math/verify.js`
  → **"All checks passed."** (`math/verify.log`, `math/validation.json` `passed: true, fullVerification: true`).
  `report.json` `checks` 16/16 true. `publish/` **249 MB** (6 mod, 1.165.502 kitap). `game/engine.js` = `engine.js` (bayt bayt),
  `game/demo-pack.js` yazıldı (`window.OYUN_PAKET`). Harcama 0 $.
- Kurallar `engine.js` başlığı, olaylar `math/OLAYLAR.md`, kararlar `SEF-NOTLARI.md` "Matematik".

## Mod tablosu (`math/report.json`, `math/oynaklik.json`)
| Mod (`index.json`) | Etiket | Fiyat | RTP | İsabet | Std (×bahis) | Maks. | Maks. sıklığı (doğal tur) | Eğme λ | Doğal RTP |
|---|---|---:|---:|---:|---:|---:|---|---:|---:|
| `base` | Base game | 1× | %96,69 | %49,13 | **6,782** | 5.000× | 1 / 5.775.135 (2.174) | −0,0068 | %97,62 |
| `ante` | Marked Cards | 2× | %96,69 | %50,45 | 18,164 | 5.000× | 1 / 559.863 (2.161) | 0,0121 | %95,41 |
| `aceup` | Ace Up (tek spin) | 100× | %96,69 | %100 | 171,6 | 5.000× | 1 / 4.687 (992) | −0,0450 | %98,89 |
| `river` | Riverboat Night | 32× | %96,69 | %99,87 | 69,4 | 5.000× | 1 / 62.137 (63) | 0,0047 | %96,32 |
| `arms` | All Eight Arms | 145× | %96,69 | %100 | 143,6 | 5.000× | 1 / 8.367 (205) | −0,0455 | %97,89 |
| `mystery` | Mystery Deck | 175× | %96,69 | %99,95 | 367,6 | 5.000× | 1 / 655 (2.106) | −0,0157 | %97,27 |
| — | Stacked Deck (gizli) | satılmaz | | | | | tabanda 1 / 100.020, ante 1 / 10.536 | | |

- **Taban std 6,782 ≤ 7,5** (Studio "Volatility" = taban tablosunun ağırlıklı std'si; Eye Owe You 7,70 Low idi).
- Risk (yerel tahmin): P(≥5.000×) en çok Mystery %0,153 (sıkı %1 içinde); 10.000× yok (tavan 5.000×); maks. kazanç her modda doğal turda.
- Bonus sıklığı tabanda: Riverboat Night 1/420, All Eight Arms 1/4.700, Stacked Deck 1/100.020; ante (2×): 1/43, 1/481, 1/10.536.

## Küçük taban × çarpan (`report.json` `spinsWithoutBonus`, `multiplierShare`)
- Bonussuz taban spinlerinde ödemenin %67'si asların eklediği çarpan payı (hat ödemesi 0,28×, as payı 0,58× / spin);
  spinlerin %93'ünde en az bir as; isabetli spinlerin ~2/3'ü as içeren hatla kazanır (%33 / %49).
- Bütün kazançların %68,8'i, 100×+ kazançların **%91,7'si** çarpandan. Tabanda ×250+ hat çarpanı ~1/91.275 turda görülür; büyük
  çarpımlar (×250–×1000) bonuslarda (yapışkan aslar, Stacked Deck katlama, Ace Up'ta ×100–×500 aslar).

## Mystery Deck (175×, kart yok, boş yok; 2 Aralık: 1. ve 2. makarada her zaman zar)
| Sonuç (zar) | Pay | Ort. | En düşük | p10 | Medyan | Fiyat altı |
|---|---:|---:|---:|---:|---:|---:|
| Riverboat Night (3) | %50 | 30,8× | 0× | 2,8× | 14,1× | %97,9 |
| All Eight Arms (4) | %35 | 141,6× | 7,75× | 52,5× | 109,4× | %78,1 |
| **Stacked Deck (5, en üst)** | %15 | 695,1× | **253×** | **332,2× (1,90× fiyat)** | 453,3× | **%0** |
- Ölçüm: `node studio-kit/orkestra/araclar/mystery-taban.js publish 175` → `math/mystery-taban.txt`; aynı sayılar `report.json`
  `modes.mystery.mysteryOutcomes` ve `validation.json` `mysteryTop` (verify kontrol eder: fiyat altı %0, p10 ≥ 1,5× fiyat).
- Stacked Deck kuralı "en az Mystery fiyatı öder" (`floor` olayı); ölçülen derlemede doğal en düşük 253× > 175×, taban hiç
  devreye girmedi (`stackedFloorShare` 0). Doğal tetiklemede de aynı (taban/ante Stacked Deck en düşük 260,8× / 266,4×).
- Ace Up: hiç ödemeyen alım %0, en düşük 20×, medyan 64,1×, p90 148,3×.

## Dosyalar
`engine.js` · `math/run.js` (derleme) · `math/verify.js` + `math/verify_rules.js` (bağımsız yeniden oynatma) · `math/oynaklik.js` →
`oynaklik.json` · `math/olc.js`, `math/olc-gizli.js` (ayar ölçümü, `OLC_PATCH` ile deneme; yayına girmez) · `math/OLAYLAR.md`.

## Doğrulanmadı
- Studio'nun kendi "Volatility" ve risk hesapları (yalnız yerel taklit; 7,70 = Low karşılaştırması 27 Kasım ölçümüne dayanır).
- Sahne/oyun tarafı: olaylar sahnede oynatılmadı (birleştirme ajanının işi); `tools/checks.js`'teki `kimlikBul` sorguları şablonun
  olay adlarına göre yazılı (`addSpins`, `bonus` modu): birleştirmede `retrigger`, `river/arms/stacked` adlarına uyarlanmalı.
- RGS'te gerçek tur, replay ve yükleme denenmedi (bu görevin dışında).

Mystery 2 sütun: bitti (2 Aralık 2026; ayrıntı `math/MYSTERY-2SUTUN.md`, yalnız Mystery yeniden derlendi: `node math/run.js --modes mystery --merge`).
