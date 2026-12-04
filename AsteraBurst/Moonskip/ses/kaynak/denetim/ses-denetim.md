# Ses denetimi: ses

**Sonuç: SARI** · 25 olay, 0 müzik, 66 dosya · kırmızı 0, sarı 9 · mp3 290 KB, webm 284 KB

> Bu rapor **ölçümdür**; sesin güzel olup olmadığını söyleyemez. **Bu dosyaları kimse kulakla dinlemedi.** Dinlemek için aynı klasördeki `dinle.html`.

## Kırmızı (paketlenemez): 0
- yok

## Sarı (bak, gerekçesini yaz): 9
- `skip / skip_2.webm` · seviye -19.0 dB, rol hedefi -15 (-4.0 dB)
- `skip` · çekimlerin vuruş sayısı farklı: 1/2/3 (tek vuruş ile takırtı aynı olay gibi durmaz)
- `skip` · çekimler arası seviye farkı 3.8 dB
- `gold_lily` · 1 çekim var, en az 3 gerekir (sık çalan ses tekrar eder)
- `wave` · 1 çekim var, en az 3 gerekir (sık çalan ses tekrar eder)
- `sink` · 1 çekim var, en az 3 gerekir (sık çalan ses tekrar eder)
- `bell_run` · 1 çekim var, en az 3 gerekir (sık çalan ses tekrar eder)
- `stamp` · 1 çekim var, en az 3 gerekir (sık çalan ses tekrar eder)
- `count_end` · 2 çekim var, en az 3 gerekir (sık çalan ses tekrar eder)

## Olaylar
| Olay | Rol | Çekim | Süre sn | Seviye dB (hedef) | Çekim farkı dB | En benzer iki çekim | <150 Hz | 150-300 Hz | 2 kHz üstü | Merkez Hz |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| throw | reel | 3 | 0.27 | -17.1 (-16.0) | 1.89 | 0.797 | %21.0 | %35.1 | %0.8 | 382 |
| skip | land | 3 | 0.48 | -17.5 (-15.0) | 3.82 | 0.469 | %3.1 | %22.7 | %15.0 | 1697 |
| lily | land | 3 | 0.26 | -15.4 (-15.0) | 0.49 | 0.88 | %27.9 | %55.7 | %0.4 | 305 |
| gold_lily | multiplier | 1 | 0.68 | -13.2 (-13.0) |  |  | %8.9 | %7.8 | %52.7 | 3692 |
| reeds | win | 0 | | | | | | | | takma ad: throw |
| wave | win | 1 | 0.66 | -13.0 (-13.0) |  |  | %8.8 | %7.7 | %9.6 | 996 |
| rock | win | 0 | | | | | | | | takma ad: skip |
| sink | win | 1 | 0.8 | -13.5 (-13.0) |  |  | %34.3 | %50.5 | %0.0 | 233 |
| lantern | multiplier | 0 | | | | | | | | takma ad: gold_lily |
| bell_run | win | 1 | 0.68 | -13.4 (-13.0) |  |  | %11.2 | %6.6 | %19.7 | 1009 |
| bell | big | 1 | 1.29 | -11.4 (-11.0) |  |  | %6.8 | %7.2 | %0.5 | 576 |
| stretch | win | 0 | | | | | | | | takma ad: lily |
| stamp | multiplier | 1 | 0.41 | -13.9 (-13.0) |  |  | %0.4 | %5.8 | %6.1 | 1339 |
| count_up | multiplier | 3 | 0.48 | -13.2 (-13.0) | 0.3 | 0.662 | %0.9 | %39.2 | %0.0 | 376 |
| count_loop | win | 1 | 2.75 | -15.2 (-13.0) |  |  | %0.0 | %27.5 | %2.3 | 542 |
| count_end | win | 2 | 0.72 | -13.8 (-13.0) | 0.16 | 0.799 | %0.1 | %43.4 | %0.3 | 450 |
| tier_up | big | 2 | 0.72 | -13.3 (-11.0) | 1.83 | 0.601 | %22.8 | %11.7 | %30.8 | 1446 |
| win_small | win | 3 | 0.65 | -13.2 (-13.0) | 0.47 | 0.436 | %7.9 | %7.1 | %12.4 | 1243 |
| win_mid | win | 3 | 0.88 | -13.0 (-13.0) | 0.06 | 0.741 | %2.2 | %25.4 | %15.9 | 1339 |
| total | big | 1 | 1.25 | -13.4 (-11.0) |  |  | %7.0 | %6.1 | %0.0 | 733 |
| max_win | big | 1 | 0.96 | -11.4 (-11.0) |  |  | %5.8 | %6.8 | %32.0 | 1810 |
| moon_path | big | 1 | 0.78 | -11.0 (-11.0) |  |  | %3.8 | %5.8 | %19.7 | 1445 |
| lantern_night | big | 0 | | | | | | | | takma ad: moon_path |
| select_stone | win | 0 | | | | | | | | takma ad: skip |
| amb | ambience | 1 | 3.11 | -24.0 (-24.0) |  |  | %0.0 | %0.0 | %100.0 | 3410 |

## Eşikler
- Gerçek tepe: sarı > -1.7 dBFS, kırmızı > -1.0 dBFS (master tavanı -2).
- Aynı çekim: log-mel benzerliği > 0.97 kırmızı, > 0.95 sarı. Sık olaylarda en az 3 çekim.
- Gövde (win / big / multiplier): 150-300 Hz payı < %1.5 kırmızı, < %4 sarı.
- Telefon: tek atış bir sesin enerjisinin %90'ından fazlası 150 Hz altındaysa kırmızı, %75'inden fazlası sarı.
- Gecikme: vuruş (zarfın tepeye 12 dB yaklaştığı an) ui'de 30 ms'den sonra sarı, 70 ms'den sonra kırmızı; reel / land / multiplier 60 / 150 ms.
- Seviye: rol hedefinden 4 dB sapma sarı, 8 dB kırmızı; çekimler arası 3 / 5 dB.
- Döngü dikişi (sarı, kırmızı): örnek sıçraması (2.0, 4.0) (yakındaki en büyük örnek adımının katı), seviye basamağı 3 / 6 dB (ve döngünün kendi basamaklarının 1.5 / 2.5 katı), spektral fark (1.5, 2.5).
