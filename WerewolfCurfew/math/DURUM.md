DURUM: bitti

# AW27 Werewolf Curfew — matematik durumu (2 Aralık 2026, matematik ajanı)

Kaynak: `engine.js` (kural, `game/engine.js` bayt bayt aynı), `math/run.js` (derleme), `math/verify.js` (bağımsız doğrulama),
`math/ayar.json` (plan), `math/OLAYLAR.md` (olay sözlüğü, sahne için), `math/probe.js` (hızlı doğal ölçüm).
Sayılar `math/report.json`, `math/validation.json`, `math/oynaklik.json`, `math/build.log`, `math/verify.log`'dan.
`node math/verify.js` → **All checks passed.** · `report.json` checks 16/16 true · `publish/` **240 MB** (≤ 300).

## Mod tablosu
| Mod (`index.json`) | Ad | Fiyat | RTP | İsabet | Std (× bahis) | Maks. 10.000× (doğal) | P(≥5.000×) |
|---|---|---:|---:|---:|---:|---|---:|
| `base` | Base game | 1× | %96,22 | %38,55 (1/2,59) | **16,10** | 1/5,69 M | %0,0001 |
| `ante` | Howl | 3× | %96,22 | %39,49 | 34,08 | 1/957 k | %0,0005 |
| `night` | One Bad Night | 100× | %96,22 | %100 (0 ödeyen %0) | 243,8 | 1/272 k | %0,018 |
| `bell` | Curfew Bell | 100× | %96,22 | %100 | 100,1 | 1/966 k | %0,0006 |
| `full` | Full Moon | 300× | %96,22 | %99,9 | 659,2 | 1/1.147 | %0,38 |
| `mystery` | Mystery Moon | 300× | %96,22 | %84,67 | 752,7 | 1/1.292 | %0,43 |
Studio "Volatility" (taban lookup std) = **16,10** → High beklenir (AW hedefi yüksek; ≥ ~15). Eğme |λ| ≤ 0,042; doğal RTP %94,9–98,0.
Tabanda bonus: Curfew Bell 1/298 (ort. 93,8×), Full Moon 1/8.001 (286×), Unhinged 1/76.954 (1.943×). Howl'da 1/47,8 · 1/1.299 · 1/16.656 (~6,2× sık).

## Mystery Moon
Paylar (yayın ağırlıklarında birebir): **boş %25 · Curfew Bell %33 · Full Moon %34 · Unhinged %8** (`mysterySharesExact` true).
**2 Aralık güncel:** her Mystery spininde 1.–2. makarada birer BONUS; boş = tam 2 BONUS (aşağıdaki tablo eski derlemenin; güncel sayılar `math/MYSTERY-2SUTUN.md`).
**En üst sonuç tabanı** (`node studio-kit/orkestra/araclar/mystery-taban.js publish 300`, `report.json` → `modes.mystery.resultFloor`):
| Sonuç | ort. | en düşük | p10 | medyan | fiyat (300×) altı |
|---|---:|---:|---:|---:|---:|
| boş | 0,6× | 0 | 0 | 0 | %100 |
| Curfew Bell | 95,1× | 0,06× | 22,3× | 70,2× | %97,0 |
| Full Moon | 296× | 0 | 15× | 93,5× | %76,2 |
| **Unhinged** | **1.956×** | **300×** | **778×** (≥ 450 ✓) | 1.604× | **%0** ✓ |
Doğal Unhinged (taban/Howl) aynı taban: en düşük 300×, p10 778× / 781×. Kural: Unhinged her zaman en az 300× öder (spinler bitince toplam altta
kalırsa `overtime` ek spinleri; turların %0,36'sı). `mysteryTopFloor` check true.

## Mekanik (özet; ayrıntı `engine.js` başı, `OLAYLAR.md`)
6×5, 40 hat, 3–6'lı soldan. Pençe WILD 2–6. makarada, ×2/×3/×5 (Curfew Bell'de nadiren ×10), hatta çarpılır. Ay penceresi
dark/new ×1 · crescent ×2 · half ×5 · gibbous ×10 · full ×25 (· blood ×100): her kazanan hat +1 evre, spin toplamı × ay.
Curfew Bell 12 spin, ay sıfırlanmaz · Full Moon 12 spin, ay ×25, yapışkan pençe (≤ 8) · Unhinged (gizli, satılmaz) 6×6/50 hat/15 spin,
2–5 pençe, ay ×25 → ×100, ≥ 300× · One Bad Night tek spin, tam 3 pençe, ay ×25, kazanç garanti. Yeniden tetik 3+ BONUS = +5 (≤ 30).
**Küçük taban × büyük çarpan:** tabanda ≥100× kazançların %61,9'u, Howl'da %89,7'si ≥ ×250 hat çarpanıyla (pençe × ay) geldi (`bigWins`).
Ödeme tablosu düşük: en düşük hat 0,04×, H1 6'lı 3×.

## Doğrulanmadı / açık
- Studio'nun kendi risk hesabı ve "Volatility" etiketi (yalnız yerel taklit). Full Moon ve Mystery'de P(≥5.000×) %0,38 / %0,43 (sıkı %1 içinde).
- Full Moon turlarının ~%0,1'i 0 öder (12 spin hatsız); kural ihlali değil, sahne "0" toplam kartını göstermeli.
- Sahne/RGS ile uçtan uca oynatma bu ajanda yapılmadı (birleştirme ajanı). `game/demo-pack.js` yazıldı (mod başına 3.000–6.000 kimlik).

Mystery 2 sütun: bitti (2 Aralık 2026; ayrıntı `math/MYSTERY-2SUTUN.md`; verify "All checks passed.", Mystery RTP %96,22, diğer modların tabloları bayt bayt aynı).
