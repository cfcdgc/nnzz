DURUM: bitti

# BG28 Genie Loophole: matematik durumu (2 Aralık 2026, matematik ajanı)

Kaynaklar: `math/report.json` (run.js, tam derleme), `math/validation.json` + `math/verify.log` (verify.js), `math/oynaklik.json`,
`math/mystery-taban.log` (orkestra aracı). Olaylar ve alanlar: `math/OLAYLAR.md`. Harcama 0 $.

## Kurallar (özet; ayrıntı `engine.js` başı)
Yol 6×6 (46.656 yol), 3–6'lı soldan; WILD makara 2–6 (makara başına ≤ 1), BONUS makara başına ≤ 1. Kazanan yol = bir sembolün
bütün yolları; cin duman şeridiyle bağlar. Kulpta üç dilek mührü: her kazanan yol sıradaki sönük mührü yakar, spin kazancı =
yolların toplamı × yanan mühürlerin çarpımı. Ana oyun ×2·×3·×5 (en çok ×30, her spinde söner) · One Wish ×5·×10·×10 yanık (×500) ·
Three Wishes (3 BONUS, 10 spin) ×2·×5·×10 yanık kalır (×100) · Master Wish (4 BONUS, 12 spin) ×5·×5·×10 (×250) · Unbottled
(5–6 BONUS, gizli) tahta 6×7, 5 spin, üç mühür yanık başlar ve her spinden önce biri ikiye katlanır (×200→×3200), en az 450× öder.
Three/Master'da 3+ BONUS: +3 spin ve bütün mühürler ×2.

## Mod tablosu (report.json; RTP her modda %96,69)
| Mod (kimlik) | Fiyat | RTP | İsabet | Std (×bahis) | Maks. 5.000× sıklığı | P(≥5.000×) | Doğal RTP / eğme |
|---|---:|---:|---:|---:|---|---:|---|
| Base game (`base`) | 1× | %96,69 | %77,69 (1/1,29) | **5,858** | 1 / 7.683.924 (821 doğal tur) | 1,3e-7 | %96,00 / 0,005 |
| Rub the Lamp (`rubthelamp`) | 2× | %96,69 | %77,50 | 17,073 | 1 / 880.999 | 1,1e-6 | %95,61 / 0,016 |
| One Wish (`onewish`) | 100× | %96,69 | %100 | 158,3 | 1 / 35.809 (77) | 2,8e-5 | %95,13 / 0,025 |
| Three Wishes (`threewishes`) | 100× | %96,69 | %100 | 79,7 | 1 / 149.792 (11) | 6,7e-6 | %97,27 / −0,029 |
| Master Wish (`masterwish`) | 300× | %96,69 | %100 | 217,0 | 1 / 6.159 (80) | 1,6e-4 | %96,58 / 0,007 |
| Mystery Lamp (`mysterylamp`) | 300× | %96,69 | %100 | 578,8 | 1 / 240 (1.086) | 4,2e-3 | %97,07 / −0,015 |
Studio oynaklığı (taban tablosu ağırlıklı std): **5,858 ≤ 7,5** (`math/oynaklik.json`). Base'de bonus sıklığı: Three Wishes 1/1.287,
Master Wish 1/42.221, Unbottled 1/450.361; Rub the Lamp'te 1/101 · 1/4.003 · 1/50.177 (layers). Bonussuz spin: ödeme 0,881×,
kazananın medyanı 0,24×, %90'ı 2,76×. Mühür çarpımı ödeyen tur (base): ×30 her 13,7 turda bir, ×100+ 1/1.245, ×500+ 1/191.427.
≥100× kazançlarda çarpanın payı %98,8 (küçük taban × büyük çarpan). `publish/` 206 MB (≤ 300).

## Mystery Lamp (300×): paylar ve en üst sonuç tabanı
| Sonuç | BONUS | Pay | Ortalama | Min | p10 | Medyan | Fiyat altı |
|---|---:|---:|---:|---:|---:|---:|---:|
| Three Wishes | 3 | %60 | 96,7× | 0,32× | 37,4× | 80,1× | %98,3 |
| Master Wish | 4 | %32 | 289,8× | 17,75× | 123,8× | 244,1× | %65,2 |
| **Unbottled (gizli)** | 5 | %8 | 1.741,8× | **450×** | **494,3×** (≥ 450 = 1,5× fiyat) | 1.354,5× | **%0** |
Boş sonuç yok. Ölçüm hem `report.json` → `modes.mysterylamp.mysteryOutcomes` hem `mystery-taban.js` (`math/mystery-taban.log`;
araç dosya adını `mystery` beklediği için yayın dosyaları geçici kopyada yeniden adlandırılıp ölçüldü). Doğal Unbottled (base) de
en az 450× öder (min 450×, p10 496×; turların %8'i taban tamamlamasıyla).

## Komutlar
`node <kök>/orkestra/sira.js BG28-math -- node math/run.js` (~8,5 dk) · `node math/verify.js` · `node math/oynaklik.js` ·
`node math/olc.js [modlar] [N]` (hızlı doğal ölçüm). `math/ayar.json`: hedef %96,69, bant 96,685–96,695, örnek planı, sınırlar.

## Doğrulanmadı
- Studio'nun gerçek oynaklık etiketi ve risk sınıfları (yerel taklit; Studio'ya yükleme şefin).
- Sahne/kit tarafı (olayların oynatılması birleştirme ajanının işi); `game/demo-pack.js` genel adı `OYUN_PAKET`.

Mystery 2 sütun: bitti (2 Aralık 2026; ayrıntı `math/MYSTERY-2SUTUN.md`; her Mystery spininde 1.–2. makarada birer BONUS; verify "All checks passed.", Mystery RTP %96,69, diğer modların tabloları bayt bayt aynı. Yukarıdaki Mystery tablosu eski derlemenin.)
