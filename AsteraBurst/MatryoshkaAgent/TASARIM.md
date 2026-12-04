# AB3 Matryoshka Agent — tasarım (AsteraBurst, kutu açma)

**Tek cümle:** Tahta, Moskova güvenli evindeki yeşil çuhalı sorgu masasında dizili iç içe bebeklerdir; casus kadın her turda 1/5/10
bebeği iki eliyle katman katman açar, her katman bebeğin önündeki levhaya çarpan ekler, en içten kırmızı mikrofilm çıkabilir.

## Karar tablosu

| Tarih | Konu | Karar | Kim (gerekçe) |
|---|---|---|---|
| 1 Ara 2026 | Konsept, ad, kalıp | Matryoshka Agent, kutu açma, Soğuk Savaş güvenli evi | şef (K1.md) |
| 1 Ara 2026 | Baskın renk | buz mavisi-beyaz + kırmızı lake; K2 ölçümü sıcak (10–50°) %14,9, kırmızı dahil %36,5 | şef; ölçüm ajan |
| 1 Ara 2026 | K2 karesi | k2_v3 (sunburst, high) seçildi; v1 gerçek kişi benzerliği riski (bıyıklı general, sarışın casus) yüzünden atıldı | ajan (K2-BRIF.md) |
| 1 Ara 2026 | Bebek yüzleri (katman sırası) | dış → iç: monokllu kadın general, taçlı balerin, gözlüklü şifre çözücü, kozmonot; ayrıca siyah çift ajan, altın bebek (gizli bonus); siyasi sembol, Kiril, yıldız yok | ajan (siyasi sembol ve benzerlik riski) |
| 1 Ara 2026 | Çarpan gösterimi | değer basamağı levha malzemesinde (mavi emaye / mor emaye / altın); rakam atlasla bebeğin üstünde ≥ 28 px (60 px bebekte levha rakamı okunmadı) | ajan (`qa/k2/nesne-tahtada.jpg`) |
| 1 Ara 2026 | Casus | aynı kişi oyunda karikatür, kapakta yarı gerçekçi; siyah küt saç, buz gri göz, kırmızı ruj, kürk yakalı palto, siyah eldiven; kukla parçaları (gövde, 2 baş, 2 kol) | ajan (`kapak-tiklanma.md` §4, `API-kukla.md`) |
| 1 Ara 2026 | Kapak | sunburst taslağı seçildi (flare yedek); ızgara testi sahibe gösterilecek, anahtar açılmadı | ajan |
| 1 Ara 2026 | Matematik, mod adları, maks. kazanç, katman olasılıkları | 8 mod, RTP %96,22, maks. 10.000× doğal, taban std 14,17 (aşağıda "Matematik") | ajan (şef kuralları) |

## Matematik (1 Ara 2026, matematik ajanı; şef kuralları: `BURST-YOL-HARITASI.md` §4–5, `ORTAK-1aralik-burst.md`)

Not: önce Mystery'li slot düzeniyle başlanmıştı. Şef "DUR" dedi (Burst araştırması), sonra yeni kurallarla "DEVAM" dedi. Mystery motordan
silindi. Aşağıdaki her şey yeni kurallarla yapılan **tam koşunun** sonucudur (`math/build.log`, `math/verify.log` "All checks passed.").

### Kurallar (motor `engine.js`, tek kaynak; ayrıntı `math/KURALLAR-TASLAK.md`, olaylar `math/OLAYLAR.md`)
- Fiil **OPEN**. Masada 1/5/10 bebek; her bebek 1–6 katman, her katman bir levha (boş ya da ×0,1–×10; altın ×0,5–×25). Derin katman daha az boş.
  Bebek = levha toplamı × bebek çarpanı (sıradan ×1, siyah çift ajan ×2/×3/×5).
- Mikrofilm en içten çıkar; kaynağın katman sayısı özel turu seçer: 1–4 → Safehouse, 5–6 → Deep Cover, altın + 6 → Red Square (en güçlüsü oynanır).
- Özel tur = tek tur, 8 bebek; DOSYA çarpanı her katmanda +1, bebek = toplam × çift ajan × DOSYA; boş levha yok.
  Safehouse DOSYA ×1'den; Deep Cover ×3'ten, katman ≥ 4, levha ×100'e kadar; Red Square ×3'ten, 8 altın × 6 katman, levha ≥ ×0,5 (×250'ye kadar).
- Safehouse/Deep Cover içinde 6 katmanlı altın bebek mikrofilm verirse ardından Red Square gelir (zincir).

### Kararlar
| Konu | Karar | Kim (gerekçe) |
|---|---|---|
| Modlar | `base` 1, `x5` 5, `x10` 10, `base_ante` 1,5, `x5_ante` 7,5, `x10_ante` 15, `safehouse` 100, `deepcover` 300 (8 mod) | şef |
| Yüz | yalnız görsel (yüz başına değer farkı yok) | ajan (okunurluk: 60 px'te yüz seçilmiyor; değer kuralı katman + siyah + altından gelir) |
| Derin katman daha az boş (%80 → %30) | tek kat (1 katman) çoğu kez boş, 5–6 kat neredeyse hep öder | ajan ("kaç kat açılacak" gerilimi dürüst bir ödüle bağlanır; taban isabet %49'da kalır) |
| Ante "Double Agents" | siyah bebek payı %8 → %43; siyah bebek mikrofilmi sıradan bebekten ~3 kat sık saklar (her iki modda aynı kural); değer tabloları aynı | ajan (şefin "tetik nesnesi daha sık, ödüller aynı" kuralının bu oyundaki hali: tetiği siyah bebek taşır) |
| Birden çok mikrofilm | en güçlü özel tur, turda bir tane | ajan (sade kural, x10'da da okunur) |
| 10.000× kaynağı | Red Square (masadan + Safehouse/Deep Cover içinden zincir) ve Deep Cover'ın ×100 levha kuyruğu; Safehouse'ta ×100 levha yok | şef + ajan (taban orta kuyruğunu şişirmeden std 10–16 içinde kalmak) |
| Red Square tabanı | kuralla en az 720× (her levha ≥ ×0,5, DOSYA 3'ten 6'şar artar); ölçülen en düşük 745,5× | ajan ("her tur ≥ 300×" taban garantisi ek kural olmadan kuralın kendisinden) |
| Katmanlı kimlikler | masa / safehouse / safehouse_rs / deepcover / deepcover_rs / redsquare; alım modlarında 2 katman (tur / tur_rs) | ajan (nadir zincirler kesin doğal olasılıkla, bol örnek) |
| Hedef RTP | %96,22 her modda (eğme |λ| ≤ 0,122) | ajan (hedef 96,20–96,25 ortası) |
| Taban isabet | %49,15 (bant %30–50, üst kenar) | ajan (Burst'te kısa oturum: oyuncu sık kazanç görsün; çoğu kazanç bedelin altında) |
| Özel tur sıklığı | tabanda 1/206 bebek (Safehouse 1/211) | ajan (bant 1/150–1/400 ortası) |

### Ölçülen (`math/report.json`, `math/oynaklik.json`)
| Mod | Bedel | RTP | İsabet | std (lookup) | Maks. 10.000× sıklığı (doğal tur sayısı örnekte) | Özel tur / bebek |
|---|---:|---:|---:|---:|---|---|
| base | 1 | %96,22 | %49,15 | **14,173** | 1/4.903.566 (524) | 1/206 |
| x5 | 5 | %96,22 | %96,61 | 31,965 | 1/1.057.681 (469) | 1/208 |
| x10 | 10 | %96,22 | %99,89 | 45,016 | 1/463.250 (548) | 1/211 |
| base_ante | 1,5 | %96,22 | %49,15 | 17,009 | 1/3.671.632 (515) | 1/128 |
| x5_ante | 7,5 | %96,22 | %96,71 | 38,194 | 1/811.410 (531) | 1/131 |
| x10_ante | 15 | %96,22 | %99,91 | 54,201 | 1/369.310 (508) | 1/133 |
| safehouse | 100 | %96,22 | %100 | 125,006 | 1/70.499 (241) | — |
| deepcover | 300 | %96,22 | %100 | 443,474 | 1/3.434 (315) | — |

- Özel turlar (base): Safehouse 1/211 bebek, ort. 96,06×; Deep Cover 1/8.997, ort. 294,15×; Red Square 1/94.039, ort. 2.005,94×.
- Red Square (bütün modlarda, maks. kazançla kesilmeyen turlar): en düşük 745,5×, p10 ~1.023×, medyan ~1.354×, 300× altı %0.
- Alımlar: Safehouse en düşük 4,7×, p10 26,3×, medyan 63×, ort. 96,22×, fiyat altı %70,5; Deep Cover en düşük 71,3×, p10 121,4×,
  medyan 195,2×, ort. 288,66×, fiyat altı %76,1. Ödemeyen alım %0. (Alımların çoğu fiyatın altında öder; değer kuyrukta: Red Square zinciri ve ×100 levha.)
- Küçük taban × büyük çarpan (≥ 100× kazançlar, base): ödemenin %94,2'si çarpandan (çift ajan × DOSYA), %5,8'i levha değeri;
  %91,5'ini çarpanı ×10 ve üstü olan bebekler kazandırdı.
- Risk (yerel tahmin): P(≥5.000×) en çok %0,139 (deepcover), P(≥10.000×) en çok %0,029; ETL>40× en çok 0,48; CVaR %1/bedel en çok 58,6.
- Paket: `publish/` 177 MB (en büyük kitap dosyası x10_ante 26,9 MB).

## Birleştirme (1 Ara 2026, birleştirme ajanı)
| Konu | Karar | Kim (gerekçe) |
|---|---|---|
| Kit | AsteraBurst kiti `kits/tools/kit-kur.js burst --tam` (ui-core 0.3.0, görünüm burst 1.0.0); `secim` DOLLS 1/5/10, `eylem` OPEN, `canli` + `enIyi` | şef (KIT-HAZIR.md) |
| Özel tur sunumu | kitin bonus giriş/toplam kartları **kullanılmaz** (`bonusStart`/`bonusEnd` çağrılmaz): mikrofilm ortaya uçar → iris geçişi (ışık rengi) → sahnede başlık bandı (amblem + ad + tek satır) → 8 bebek, FILE sayacı → kapanışta sahnede ad + özel turun kazancı (boyanmış altın rakam) → ışık geri | şef (sahip 1 Ara: "slot gibi oluyor") |
| Casus kuklası | kesme parçalar (`art/parca/casus`), Sahne.Kukla yerine elle yazılmış iki kemikli IK kollar: eller kalkan kapağı izler (1 bebek), birden çok bebekte en yakın el açılan bebeğe dokunur; durumlar bosta / ongerilim / kucuk / buyuk / hayal / saskin / ozel (bonus_poz çapraz soldurma) | ajan (eller hedefe uzanmalı; klip izleri hedef bilmez) |
| Bebek açılışı | hazırlık (çömel + kapak bastır) → kalkış (kapak yükselir, yana kayar, ±4–7° döner, temas gölgesi) + içteki bebek yükselir + levha çıkar → temizleme (kabuklar söner, içteki bebek masaya iner, 0,82 → 0,93 büyür: masa boşalmaz). Son kabuk: içten tek parça küçük bebek masaya iner ya da mikrofilm parlayarak beşikte kalır | ajan (küçülme 0,82^5 ile ×10'da bebekler 100 px'e iniyordu) |
| Düzen | ×1 tek dev bebek (515 px), ×5 tek sıra (425 px), ×10 iki sıra (345 / 268 px), özel tur 4 arka (ortada boşluk, casus orada) + 4 ön (aralarda); casus masanın arkasında, yüzü bebek başlarının arasında kalacak şekilde ×1/×5/×10'da hafif sağda | ajan (yüz bebeğin arkasında kalıyordu; canlı TOTAL şeridi üst ortada) |
| Büyük kazanç eşikleri | kit 1.0.1 kademeyi turun bedeline göre ölçüyor: oyun kendi `esikler`ini kaldırdı (kit 20 / 50 / 100 × bedel); sahne kutlaması da bedele göre. Özel tur `hooks.ozelTur` / `ozelTurBitti` ile kabuğa bildirilir (otomatik oyunun "özel turda dur" seçeneği) | şef (kit 1.0.1) |
| Mağaza 3:4 ön plan | `tools/magaza.py`: ×0,92 ölçek + yukarı kaydırma; el/bebek çizgisi %72 → %64,5, figür eni ~%86; kaynak `art/magaza/fg-3x4-orijinal.png` | şef (yeni görsel yok) |
