| Ölçü | Bu oyun | 3★ aralığı (%10–%90) | Uppercut+Phantom medyanı | Durum | Not |
|---|---|---|---|---|---|
| tahtanın ekran payı | 0.539 | 0.156–0.543 | 0.244 | aralıkta |  |
| arka plan − tahta parlaklığı | 1.2 | -27.8–23.6 | 16.4 | aralıkta |  |
| arka plan / tahta doygunluğu | 0.939 | 0.68–1.243 | 0.792 | aralıkta |  |
| arka plan / tahta ayrıntısı | 0.612 | 0.464–0.933 | 0.533 | aralıkta |  |
| bar bölgesinde çok parlak piksel payı | 0.039 | 0.003–0.117 | 0.02 | aralıkta |  |
| bar bölgesi parlaklığı | 38.7 | 33.8–135.8 | 76.4 | aralıkta |  |
| boşta hareket eden ekran payı | 0.547 | 0.092–0.541 | 0.035 | iyi (zayıf sinyal) | zayıf sinyal |
| boşta hareket eden arka plan payı | 0.441 | 0.036–0.49 | 0.021 | iyi (zayıf sinyal) | zayıf sinyal |
| renklilik | 74.2 | 38.4–104.5 | 57.6 | aralıkta |  |

Kırmızı bayrak sayısı: 0. Ayırt edici ölçü: yok. Zayıf sinyal: boşta hareket eden ekran payı, boşta hareket eden arka plan payı.
Not: bu ölçüler çizim kalitesini ve kusurları görmez; K4 kusur avı ve K6 sahip onayı yine gerekir.
Uppercut+Phantom (en çok 3★ alan iki stüdyo): boşta neredeyse durağan; arka plan tahtadan parlak, soluk ve sade (oyun kitabı).

## Yerleşim ve kare hızı (birleştirme, 2 Aralık 2026; `node tools/olcum-fps.js` → `qa/kanit/olcum-fps.json`)
Not: `node tools/kanit.js olcum` bu dosyayı baştan yazar; bu bölüm her koşudan sonra yeniden eklenir.
Tahta + çerçeve dikey payı (çerçevenin ekrandaki yüksekliği / pencere yüksekliği), çerçeve barın üstünde biter:

| Boyut | Tahta + çerçeve Y | Çerçeve altı | Bar üstü |
|---|---:|---:|---:|
| 1280×720 | %83,1 | 598 | 603 |
| 1920×1080 | %83,1 | 897 | 905 |
| 1024×576 | %83,1 | 479 | 483 |
| 800×450 | %83,0 | 374 | 377 |
| 720×1280 (dikey) | %42,2 | 896 | 1065 |
| 390×844 (dikey) | %34,7 | 533 | 683 |

16:9'da hedef ≥ %74 sağlandı (%83,1); dikeyde logo üstte, tahta ortada, bar altta (≥ %74 hedefi yatay düzen içindir).
`Sahne.istatistik()` 1280×720 (logo nefesi ve kapı ışıkları dahil): boşta 549 kare ort. 16,85 ms (59,4 fps), p95 18,4 ms,
en kötü kare 72,9 ms; büyük kazanç (base id 137, 52×) 600 kare ort. 17,46 ms (57,3 fps), p95 20,9 ms, en kötü 58 ms. Hedef (ort. ≥ 55 fps, p95 ≤ 25 ms) sağlandı.
Ortam: AMD Ryzen 7 260 (16 iş parçacığı), ekran kartı kapalı (yazılım çizimi), başsız Edge (`kits/tools/cdp.js`), ses kapalı.
Maskot örtmesi (`node tools/kanit02.js tam`): dinlenmede sembol yüzlerinin en çok %1,5'i; pençe darbesinde 433 ms (hedef ≤ 500 ms).
