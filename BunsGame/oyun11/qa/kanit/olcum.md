| Ölçü | Bu oyun | 3★ aralığı (%10–%90) | Uppercut+Phantom medyanı | Durum | Not |
|---|---|---|---|---|---|
| tahtanın ekran payı | 0.398 | 0.156–0.543 | 0.244 | aralıkta |  |
| arka plan − tahta parlaklığı | 5.7 | -27.8–23.6 | 16.4 | aralıkta |  |
| arka plan / tahta doygunluğu | 0.876 | 0.68–1.243 | 0.792 | aralıkta |  |
| arka plan / tahta ayrıntısı | 0.516 | 0.464–0.933 | 0.533 | aralıkta |  |
| bar bölgesinde çok parlak piksel payı | 0.051 | 0.003–0.117 | 0.02 | aralıkta |  |
| bar bölgesi parlaklığı | 73.0 | 33.8–135.8 | 76.4 | aralıkta |  |
| boşta hareket eden ekran payı | 0.373 | 0.092–0.541 | 0.035 | iyi (zayıf sinyal) | zayıf sinyal |
| boşta hareket eden arka plan payı | 0.38 | 0.036–0.49 | 0.021 | iyi (zayıf sinyal) | zayıf sinyal |
| renklilik | 92.4 | 38.4–104.5 | 57.6 | aralıkta |  |

Kırmızı bayrak sayısı: 0. Ayırt edici ölçü: yok. Zayıf sinyal: boşta hareket eden ekran payı, boşta hareket eden arka plan payı.
Not: bu ölçüler çizim kalitesini ve kusurları görmez; K4 kusur avı ve K6 sahip onayı yine gerekir.
Uppercut+Phantom (en çok 3★ alan iki stüdyo): boşta neredeyse durağan; arka plan tahtadan parlak, soluk ve sade (oyun kitabı).

## Tahta + çerçeve yüksekliği ve kare hızı (birleştirme, 2 Aralık 2026)
- 1280×720 (yatay): tahta + çerçeve 588,6 / 720 px = **ekran yüksekliğinin %81,7'si** (kompozisyon ölçeği 0,952; hedef ≥ %74).
  Bar koyu sakin zeminde, çerçeve barın üstünde biter; logo sol üstte. Dikey (720×1280, 390×844): tahta genişliğin ~%90,5'i.
- `Sahne.istatistik()` (`tools/fps-olc.js` → `qa/kanit/fps.json`), son 600 kare:
  boşta 60 fps, ort 16,66 ms, p95 18,2, en kötü 23 ms; büyük kazanç (kimlik 7899) 60 fps, p95 18,1, en kötü 20,8 ms.
  Ortam: başsız Edge (kits/tools/cdp.js), --disable-gpu (yazılım çizimi), AMD Ryzen 7 260 (16 çekirdek), 34 GB RAM, paylaşımlı makine.
  Gerçek ekran kartında ve görünür pencerede ölçülmedi.
- Fare Kral parça hareketi: `qa/kanit/maskot-hareket.md` (boşta gövde/baş 21,8 tasarım px tepe-tepe; react_big uzuv yolu 108,
  grab tahtaya doğru 134, bite 91 px; hareketli kare 23–30/sn adımlı 30 fps saatte).
