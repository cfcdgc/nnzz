# Medusa Statuary — yerleşim ve kare hızı ölçümü (2 Aralık 2026)

Kaynak: `node tools/olcum-fps.js` → `qa/kanit/olcum-fps.json`. Ortam: AMD Ryzen 7 260 (Radeon 780M), 16 çekirdek, başsız Edge
(`kits/tools/cdp.js`), **yazılım çizimi (GPU kapalı)**, gerçek saat, ses kapalı. Gerçek Chrome/GPU ve telefon ölçülmedi.

## Tahta + çerçeve (iş tanımı C.4: ≥ %74 Y, çerçeve bara girmez)
| Pencere | Düzen | Tahta + çerçeve / pencere yüksekliği | Çerçeve alt kenarı | Bar üstü | Bara girer mi | Hücre |
|---|---|---|---|---|---|---|
| 1280×720 | yatay | **%79,3** | 603 px | 603 px | hayır | 83,7 px |
| 1920×1080 | yatay | **%79,3** | 905 | 905 | hayır | 125,6 |
| 1024×576 | yatay | **%79,3** | 483 | 483 | hayır | 67,0 |
| 800×450 | yatay kısa | **%79,2** | 377 | 377 | hayır | 52,3 |
| 720×1280 | dikey | %51,7 (genişlik sınırlı: çerçeve genişliğin ~%96'sı, Medusa üstte) | 1065 | 1065 | hayır | 97,1 |
| 390×844 | dikey | %42,5 (genişlik sınırlı) | 683 | 683 | hayır | 52,6 |
Yatayda ölçüt sağlanıyor. Dikeyde tahta genişliğe dayalı; yükseklik oranı ölçütün anlamlı olduğu yatay düzen için yazıldı.
Logo sol üstte (1280×720: x 44, y 8). Çerçeve bara değiyor ama girmiyor (alt kenar = bar üstü).

## Kare hızı (`Sahne.istatistik()`, 1280×720)
| An | Kare | Ortalama kare süresi | fps | p95 | En kötü |
|---|---|---|---|---|---|
| Boşta (4 sn) | 548 | 16,86 ms | 59,3 | 18,6 ms | 87,8 ms |
| Büyük kazanç kutlaması (3 sn, base id 259) | 600 | 16,84 ms | 59,4 | 19,0 ms | 49,2 ms |
