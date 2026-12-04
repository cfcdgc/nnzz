# Porcelain Panic (AsteraBurst) — tasarım taslağı v0 (1 Aralık 2026)

Durum: **sahip onayı bekliyor.** Matematiğe ve sanata, stil karesi onaylanmadan başlanmayacak. Araştırma:
`studio-kit/arastirma/burst-derin/ARASTIRMA.md`. Stil karesi: `art/raw/k2-stil.jpg` (0,03 $).

## Bir cümle
Antika porselen dükkânına giren bir boğayı salarsın; boğa koridor boyunca koşup rafları parçalar, kırılan her şeyden çıkan çarpan
**başının üstündeki sayıyı** büyütür (ya da küçültür). Dükkân sahibi teyze süpürgesiyle durdurana ya da boğa duvara çakılana kadar sürer.

## Oyuncu ne yapar
1. **Boğanın öfkesini seçer:** Calm / Angry / Raging (üç mod, hepsi 1×). Calm uzun ve sakin koşar, küçük çarpanlar; Raging kısa koşar,
   sık durur ama büyük çarpan rafları kırar. Barın solunda üç boğa yüzü (stil karesindeki gibi).
2. **CHARGE**'a basar. Kamera boğayı yandan takip eder (yan kaydırmalı koridor).
3. İzler: tur 4–12 sn. Hızlandırma ve atlatma var.

## Turun içinde neler olur (her biri olay kitabında bir olay)
| Olay | Ekranda | Etkisi |
|---|---|---|
| Raf kırma | Fincanlar, tabaklar patlar, parçalar uçar | Sayıya +×0,1…×2 eklenir (toplanır) |
| Altın vazo | Parlayan vazo parçalanır | Sayı **çarpılır** ×2 / ×3 / ×5 |
| Kırık tabak (düşük) | Boğa ucuz tabağa takılır | ×0,5 (sayı iner, Skelly'deki iksir gibi) |
| Muz kabuğu | Boğa kayar, öbür sıraya geçer | Yeni sıra, tur sürer |
| Teyze + süpürge | Teyze yolu keser | Durma şansı: geçerse boğa onu da devirir (+gerilim), geçemezse tur biter |
| Bölüm kapısı | Teacups → Plates → Vases → **Imperial Hall** | Her bölümde raflar daha değerli; ilerleme çubuğu üstte |
| Imperial Hall | Altın taht odası, dev Ming vazosu | Doğal büyük kazanç; tavan 10.000× |

Derinlik buradan geliyor: sayı turun içinde iniyor, çıkıyor; her bölüm kapısı ve her teyze bir "geçecek mi" anı.

## Modlar (4; Golden Horns ante 1 Aralık'ta sahibin kararıyla kaldırıldı)
| Mod | Maliyet | Ne |
|---|---|---|
| calm / angry / raging | 1× | Öfke seçimi (risk) |
| stampede | 100× | Alım: kırmızı pelerin, boğanın üç canı var; sayı sıfırlanmaz |

RTP her modda %96,15–96,30 (AW kuralı), maks. 10.000× doğal. Fiyatlar ve oranlar matematikten çıkar, sahibe sorulur.

## Matematik v0 (1 Aralık 2026 gecesi, `math/report.json`, kitapsız derleme, bütün kontroller geçti)
Kurallar `engine.js` başında. Bölüm başına 6 adım, 24 adımda taht. Teyze durdurma oranı adım başına (bölüm bölüm):
Calm 0,10/0,14/0,20/0,30 · Angry 0,15/0,18/0,21/0,24 · Raging 0,20/0,22/0,24/0,26. Büyük Ming vazosu ×3/×5/×10/×100/×500.
Stampede tek koşu, **üç can** (teyze üç kez durdurmalı), çay fincanı bölümünde teyze yok, vazo ×2/×3/×5/×10/×50.

| Mod | Bedel | std/bedel | Kazanma | Ortanca | ≥ bedel | 100×+ | Taht | Maks. 10.000× |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Calm | 1 | 12,3 | %88 | ×0,45 | %25 | 1/3.941 | 1/151 | 1/8,3 M |
| Angry | 1 | 18,3 | %80 | ×0,34 | %20 | 1/2.696 | 1/186 | 1/1,5 M |
| Raging | 1 | 26,1 | %71 | ×0,25 | %17 | 1/2.254 | 1/535 | 1/357 k |
| Stampede | 100 | 2,2 | %100 | ×49,6 | %23 | 1/4 | 1/4,5 | 1/18 k |
RTP her modda %96,22, eğme |λ| ≤ 0,009. Taht, RTP'nin %24–30'unu (Stampede %61) getiriyor; gerisi koşunun kendisinden.
Bölümlere varış (Angry): tabaklar 1/2,7 · vazolar 1/8,7 · Imperial Hall 1/36 · taht 1/186.

## Teknik not
Fizik sunucuda değil: her tur bir **olay listesidir** (raf, vazo, kayma, teyze, duvar). Ön yüz boğanın yolunu bu olaylardan
sahneler; kırılma parçaları kodla (PixiJS) uçar. Kitaplar küçük kalır, cihazlar arası fizik farkı sorunu olmaz.

## Sanat yönü
Çizgi film, boyanmış ışık, kalın okunur siluet (Rolly/Skelly kalitesi). Yeşil duvar, sıcak ahşap, kobalt porselen, altın.
Boğa ve teyze **tek parça boyanmış pozlar + kodla ikincil hareket** (kopuk uzuv kuklası yok; Matryoshka'daki kopuk kol dersi).
Kırılma parçaları, toz, sikke: kodla parçacık. Kalıcı tek ekran: koridor sonsuz kayar, bölümler renk ve rafla değişir.
