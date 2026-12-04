DURUM: bitti

# BG32 Rat Knotwork — matematik durumu (2 Aralık 2026, matematik ajanı)

Kaynaklar: `math/report.json` (tam derleme, `simsScale` 1), `math/oynaklik.json`, `math/validation.json`, `math/build.log`
(run + verify çıktısı: **"All checks passed."**), `math/mystery-taban.txt` (`studio-kit/orkestra/araclar/mystery-taban.js publish 300`).
Motor `engine.js` = `game/engine.js` (SHA-256 `6a316edf9dc72c5f…`, bayt bayt aynı). Olaylar: `math/OLAYLAR.md`. Kararlar: `SEF-NOTLARI.md` "Matematik".
`publish/` 249 MB (6 mod; en büyük `books_base` 61 MB). Harcama 0 $.

## Mod tablosu (yayın tablolarından; std = lookup ağırlıklı ödeme std'si ×bahis)
| Mod (index.json adı) | Ad | Fiyat | RTP | İsabet | Std (std/fiyat) | Maks. 5.000× | P(≥5.000×) | Eğme λ | Doğal RTP |
|---|---|---|---|---|---|---|---|---|---|
| `base` | Base game | 1× | %96,69 | %76,76 | **6,520** (≤ 7,5) | 5.623.673'te bir | 1,8e-7 | −0,008 | %97,38 |
| `ante` | Gutter Run | 2× | %96,69 | %76,68 | 20,95 (10,48) | 906.104'te bir | 1,1e-6 | −0,003 | %96,98 |
| `squeak` | Big Squeak (tek spin) | 100× | %96,69 | %100 | 220,4 (2,20) | 10.465'te bir | 9,6e-5 | 0,017 | %95,09 |
| `race` | Rat Race (3 BONUS) | 100× | %96,69 | %99,45 | 144,5 (1,44) | 299.999'da bir | 3,3e-6 | −0,013 | %97,46 |
| `court` | Sewer Court (4 BONUS) | 300× | %96,69 | %99,33 | 335,2 (1,12) | 18.182'de bir | 5,5e-5 | 0,008 | %96,32 |
| `mystery` | Mystery Grate | 300× | %96,69 | %99,50 | 716,1 (2,39) | 145'te bir | %0,69 (sınır %1) | −0,007 | %96,88 |
Maks. kazanç her modda yalnız doğal turla (tabanda King of the Drains'ten; Rat Race'te 3 milyon turluk kuyruk aramasında 10 doğal tur).
Taban: Rat Race 1/1.401, Sewer Court 1/40.030, King 1/774.477 spin; Gutter Run'da Rat Race 1/99,7 (tabanın ~14 katı).

## Mystery Grate (boş yok, kart yok; payı = satın alma spininde düşen BONUS sayısı)
| Sonuç | Pay (tabloda birebir) | Ortalama | En az | p10 | Ortanca | Fiyat (300×) altı |
|---|---|---|---|---|---|---|
| 3 BONUS → Rat Race | %68,4 | 97,0× | 0 | 11,3× | 53,6× | %94,1 |
| 4 BONUS → Sewer Court | %26,8 | 290,1× | 0 | 16,5× | 178,3× | %66,0 |
| 5 BONUS → King of the Drains (gizli) | %4,8 | 3.041,7× | **300×** | **1.382,8×** (≥ 450 hedef) | 2.910,3× | **%0** |
2 Ara: Mystery spininde 1. ve 2. sütunda hep BONUS (sahip kuralı); tablo yalnız Mystery için yeniden üretildi (`math/MYSTERY-2SUTUN.md`).
Gizli bonus doğal tetiklemede de aynı: tabanda en az 323,6×, p10 1.396×, fiyat altı %0. Taban kuralı ("the King never leaves with
less than 300×", `floor` olayı) çok seyrek devreye giriyor (Mystery'de %0,008, Gutter Run'da %0,010; `bonuses.king.floorShare`).

## Küçük taban × büyük çarpan (`report.json` → `bigWins`, `knotSeen`)
- 100×+ kazançlarda düğümün payı %99,1–99,6 (her modda); büyük kazanç = küçük küme × düğüm.
- Tabanda düğüm ×100 görülür 2.290 spinde bir, ×250 6.091'de, ×500 20.874'te, ×1000 63.573'te bir (hepsi bonuslarla).
  Rat Race'te ×250 her 5 alımda, ×500 22'de, ×1000 132'de bir; Sewer Court'ta ×1000 2,6 alımda bir; Big Squeak ×500 14,5'te bir.
- Taban oyuncu tarafı: isabet %76,8, ödemesiz spin %23,2; 100×+ kazanç 4.344 spinde bir.

## Yeniden derleme
`node <kök>/orkestra/sira.js BG32-math -- node math/run.js` (~8 dk; Rat Race kuyruk araması 3 M tur) sonra
`node <kök>/orkestra/sira.js BG32-verify -- node math/verify.js`. Hızlı doğal tarama: `node math/tara.js <mod> [N]`.
Ayarlar `math/ayar.json` (tur sayıları, kuyruk araması `arama`, sınırlar). Motor değişirse her şey yeniden derlenir.

## Doğrulandı
- `math/verify.js`: bütün kitaplar baştan oynatıldı (tahta her tumble'da yeniden kuruldu, kümeler bağımsız değerlendiriciyle yeniden
  bulunup fiyatlandı, düğüm/fare sayısı, BONUS katmanı, Mystery sonucu = BONUS sayısı, King tabanı, toplamlar), CSV ↔ kitap eşleşmesi,
  tam sayı RTP, katman payları, taban std ≤ 7,5, motorla bayt bayt yeniden üretim örnekleri → "All checks passed.".
- `report.json` checks hepsi true (Mystery üst sonuç tabanı ve p10 dahil). `game/demo-pack.js` yazıldı (`window.OYUN_PAKET`,
  `report.mystery` payları dahil), `game/engine.js` kopyalandı.

## Doğrulanmadı
- Studio'nun kendi "Volatility" etiketi (yükleme yok; yerel 6,520 → beklenen "Low").
- Oyun içinde oynatma: sahne/kabuk henüz bu motora bağlı değil (birleştirme ajanının işi); `game/oyun.js` şablon kuralları taşıyor.
- Engine'in resmi risk formülleri (yerel taklit: ETL, CVaR, P(≥5.000×) hepsi sınır içinde).
- Rat Race'te maks. kazanç sıklığı yalnız 10 doğal turdan kestirildi (gerçek oran 1/300 bin civarı, belirsizliği yüksek).
- Oturum benzetimi (bakiyenin ne kadar dayandığı) yapılmadı.

## Birleştirme ajanı için
- Kurallar ekranına yazılacaklar: düğüm merdiveni (`E.LADDER`), bonus kuralları (OLAYLAR.md "Bonuslar"), Mystery payları
  %68,4 / %26,8 / %4,8 (`OYUN_PAKET.report.mystery`), King tabanı 300×, Big Squeak'in başlangıç düğümü ×30–×1000.
- `TASARIM.md` §2 hâlâ K1 önerisini yazıyor (Rat Race 10 spin/düğüm 1'den, King 8×7 tahta): güncel kural `math/OLAYLAR.md` + `SEF-NOTLARI.md`.
- Düğümde bonuslarda 8–30 fare olur; künye gerçek çarpanı yazar, kukla 4–8 fareyle sınırlı kalabilir.

Mystery 2 sütun: bitti (2 Ara 2026; Mystery spininde 1.–2. sütunda hep BONUS, 3/4/5 korunuyor; RTP %96,69, King min 300× p10 1.383×; ayrıntı `math/MYSTERY-2SUTUN.md`; diğer modların dosyaları SHA ile aynı)
