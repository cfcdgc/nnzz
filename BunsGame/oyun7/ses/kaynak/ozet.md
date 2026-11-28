[sira] BG7-ses-ozet: running
| Ölçü | Değer |
|---|---|
| Denetim sonucu | **sari**: kırmızı 0, sarı 9 |
| Olay sayısı | 62 oyun olayı + 3 müzik katmanı (2 dosyalı, kalanı takma ad) |
| Çekim sayısı | 163 (tek atış 160, döngü 3: antic_loop, drum_roll, amb_desert) |
| Olay başına çekim dağılımı | 1 çekim: 10 olay · 2 çekim: 8 olay · 3 çekim: 39 olay · 4 çekim: 5 olay |
| En benzer 5 çekim çifti, **aynı olay içinde** (tekrar riski; eşik sarı 0,95, kırmızı 0,97) | slam_stop_2 / slam_stop_3 0.906 · col_stop_2 / col_stop_4 0.898 · land_nugget / land_nugget_2 0.889 · sign_tick_2 / sign_tick_3 0.886 · neon_ping / neon_ping_4 0.880 |
| En benzer 5 çekim çifti, **farklı olaylar arasında** | col_stop_3 / land_nugget_3 0.932 · sign_tick_3 / slam_stop_2 0.920 · col_stop_2 / pebble_kick_3 0.909 · count_end / slam_stop_2 0.905 · col_stop_2 / slam_stop_2 0.904 |
| Aynı olay içi benzerlik (bütün 155 çift) | ortanca 0.446, en yüksek 0.906; 0,90 üstü 1 çift |
| Gerçek tepe (bütün dosyalar, iki biçim) | -13.77 … -2.00 dBFS (tavan −2) |
| Seviye, tek atışlar (K-ağırlıklı, en yüksek 0,2 sn; LUFS benzeri) | -22.9 … -10.9 dB; olay hedefleri -19 … -11 |
| Seviye, döngü ve müzik (K-ağırlıklı ortalama) | amb_desert -24.0 · amb_desert -24.3 · antic_loop -16.0 · antic_loop -16.1 · drum_roll -18.2 · drum_roll -18.3 · music:base -18.0 · music:base -18.4 · music:bonus -19.8 |
| Toplam paket boyutu | mp3 2.61 MB + webm 2.19 MB (tarayıcı yalnızca birini indirir) |
| Harcanan kredi (defter) | 4095 / 5.000: ses efekti 2970 (256 üretim, API'nin bildirdiği gerçek ücret) + müzik 1125 (2 parça, **tahmin**: API müzikte ücret başlığı döndürmedi) |
| Üretim → paket | 256 üretimden 163 çekim pakette; master 109 ham çekimi reddetti |
