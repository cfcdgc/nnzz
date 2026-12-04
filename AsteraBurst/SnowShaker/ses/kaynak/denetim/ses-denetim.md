# Ses denetimi: ses

**Sonuç: SARI** · 23 olay, 0 müzik, 62 dosya · kırmızı 0, sarı 7 · mp3 298 KB, webm 276 KB

> Bu rapor **ölçümdür**; sesin güzel olup olmadığını söyleyemez. **Bu dosyaları kimse kulakla dinlemedi.** Dinlemek için aynı klasördeki `dinle.html`.

## Kırmızı (paketlenemez): 0
- yok

## Sarı (bak, gerekçesini yaz): 7
- `shake` · çekim süreleri çok farklı: 0.10 - 0.43 sn (aynı olay gibi durmayabilir)
- `shake` · çekimler arası seviye farkı 3.1 dB
- `gold_flake` · 1 çekim var, en az 3 gerekir (sık çalan ses tekrar eder)
- `chime` · 1 çekim var, en az 3 gerekir (sık çalan ses tekrar eder)
- `gust` · 1 çekim var, en az 3 gerekir (sık çalan ses tekrar eder)
- `stamp` · 1 çekim var, en az 3 gerekir (sık çalan ses tekrar eder)
- `count_end` · 2 çekim var, en az 3 gerekir (sık çalan ses tekrar eder)

## Olaylar
| Olay | Rol | Çekim | Süre sn | Seviye dB (hedef) | Çekim farkı dB | En benzer iki çekim | <150 Hz | 150-300 Hz | 2 kHz üstü | Merkez Hz |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| shake | reel | 3 | 0.28 | -17.2 (-16.0) | 3.08 | 0.446 | %2.0 | %0.3 | %11.7 | 1367 |
| window | land | 3 | 0.55 | -15.7 (-15.0) | 1.96 | 0.893 | %27.6 | %26.5 | %1.8 | 675 |
| gold_flake | multiplier | 1 | 0.55 | -13.5 (-13.0) |  |  | %4.3 | %88.2 | %6.5 | 815 |
| gold_land | multiplier | 0 | | | | | | | | takma ad: gold_flake |
| chime | multiplier | 1 | 1.0 | -13.0 (-13.0) |  |  | %7.5 | %6.4 | %0.0 | 848 |
| gust | win | 1 | 0.58 | -13.4 (-13.0) |  |  | %6.6 | %7.1 | %31.1 | 3236 |
| glass_tink | win | 0 | | | | | | | | takma ad: window |
| star_rise | big | 1 | 0.92 | -11.9 (-11.0) |  |  | %7.0 | %6.8 | %3.3 | 647 |
| star | big | 1 | 1.02 | -11.0 (-11.0) |  |  | %11.6 | %5.5 | %11.1 | 1009 |
| wind_key | win | 0 | | | | | | | | takma ad: window |
| select_shake | win | 0 | | | | | | | | takma ad: shake |
| stamp | multiplier | 1 | 0.41 | -13.9 (-13.0) |  |  | %0.4 | %5.8 | %6.1 | 1339 |
| count_up | multiplier | 3 | 0.48 | -13.2 (-13.0) | 0.3 | 0.662 | %0.9 | %39.2 | %0.0 | 376 |
| count_loop | win | 1 | 2.75 | -13.9 (-13.0) |  |  | %0.2 | %0.1 | %99.7 | 5953 |
| count_end | win | 2 | 0.72 | -13.8 (-13.0) | 0.16 | 0.799 | %0.1 | %43.4 | %0.3 | 450 |
| tier_up | big | 2 | 0.72 | -13.3 (-11.0) | 1.83 | 0.601 | %22.8 | %11.7 | %30.8 | 1446 |
| win_small | win | 3 | 0.65 | -13.2 (-13.0) | 0.47 | 0.436 | %7.9 | %7.1 | %12.4 | 1243 |
| win_mid | win | 3 | 0.88 | -13.0 (-13.0) | 0.06 | 0.741 | %2.2 | %25.4 | %15.9 | 1339 |
| total | big | 1 | 1.3 | -12.8 (-11.0) |  |  | %7.6 | %6.6 | %20.9 | 3215 |
| max_win | big | 1 | 1.1 | -11.6 (-11.0) |  |  | %0.3 | %4.4 | %28.3 | 1589 |
| blizzard | big | 1 | 1.05 | -11.3 (-11.0) |  |  | %63.2 | %19.9 | %0.0 | 170 |
| music_box | big | 1 | 1.44 | -13.0 (-11.0) |  |  | %8.4 | %8.1 | %1.7 | 1168 |
| amb | ambience | 1 | 3.11 | -24.0 (-24.0) |  |  | %77.1 | %13.7 | %7.8 | 810 |

## Eşikler
- Gerçek tepe: sarı > -1.7 dBFS, kırmızı > -1.0 dBFS (master tavanı -2).
- Aynı çekim: log-mel benzerliği > 0.97 kırmızı, > 0.95 sarı. Sık olaylarda en az 3 çekim.
- Gövde (win / big / multiplier): 150-300 Hz payı < %1.5 kırmızı, < %4 sarı.
- Telefon: tek atış bir sesin enerjisinin %90'ından fazlası 150 Hz altındaysa kırmızı, %75'inden fazlası sarı.
- Gecikme: vuruş (zarfın tepeye 12 dB yaklaştığı an) ui'de 30 ms'den sonra sarı, 70 ms'den sonra kırmızı; reel / land / multiplier 60 / 150 ms.
- Seviye: rol hedefinden 4 dB sapma sarı, 8 dB kırmızı; çekimler arası 3 / 5 dB.
- Döngü dikişi (sarı, kırmızı): örnek sıçraması (2.0, 4.0) (yakındaki en büyük örnek adımının katı), seviye basamağı 3 / 6 dB (ve döngünün kendi basamaklarının 1.5 / 2.5 katı), spektral fark (1.5, 2.5).
