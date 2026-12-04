# Ses denetimi: ses

**Sonuç: KIRMIZI** · 23 olay, 0 müzik, 20 dosya · kırmızı 16, sarı 8 · mp3 128 KB, webm 127 KB

> Bu rapor **ölçümdür**; sesin güzel olup olmadığını söyleyemez. **Bu dosyaları kimse kulakla dinlemedi.** Dinlemek için aynı klasördeki `dinle.html`.

## Kırmızı (paketlenemez): 16
- `shake` · 2 çekim var, en az 3 gerekir (sık çalan ses tekrar eder)
- `window` · 1 çekim var, en az 3 gerekir (sık çalan ses tekrar eder)
- `gold_flake` · olayın dosyası yok
- `gold_land` · olayın dosyası yok
- `chime` · olayın dosyası yok
- `glass_tink` · olayın dosyası yok
- `star_rise` · olayın dosyası yok
- `star` · olayın dosyası yok
- `wind_key` · olayın dosyası yok
- `select_shake` · olayın dosyası yok
- `stamp` · olayın dosyası yok
- `count_up` · olayın dosyası yok
- `count_end` · olayın dosyası yok
- `tier_up` · olayın dosyası yok
- `win_small` · olayın dosyası yok
- `blizzard` · olayın dosyası yok

## Sarı (bak, gerekçesini yaz): 8
- `shake` · çekim süreleri çok farklı: 0.10 - 0.43 sn (aynı olay gibi durmayabilir)
- `shake` · çekimler arası seviye farkı 3.1 dB
- `gust` · 1 çekim var, en az 3 gerekir (sık çalan ses tekrar eder)
- `count_loop / count_loop.webm` · seviye -18.5 dB, rol hedefi -13 (-5.5 dB)
- `count_loop / count_loop.mp3` · seviye -18.7 dB, rol hedefi -13 (-5.7 dB)
- `win_mid` · 1 çekim var, en az 3 gerekir (sık çalan ses tekrar eder)
- `amb / amb.webm` · seviye -31.3 dB, rol hedefi -24 (-7.3 dB)
- `amb / amb.mp3` · seviye -31.6 dB, rol hedefi -24 (-7.6 dB)

## Olaylar
| Olay | Rol | Çekim | Süre sn | Seviye dB (hedef) | Çekim farkı dB | En benzer iki çekim | <150 Hz | 150-300 Hz | 2 kHz üstü | Merkez Hz |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| shake | reel | 2 | 0.32 | -17.6 (-16.0) | 3.08 | 0.446 | %0.1 | %0.1 | %17.5 | 1874 |
| window | land | 1 | 0.42 | -16.9 (-15.0) |  |  | %51.1 | %12.2 | %3.1 | 554 |
| gold_flake | multiplier | 0 | | | | | | | |  |
| gold_land | multiplier | 0 | | | | | | | |  |
| chime | multiplier | 0 | | | | | | | |  |
| gust | win | 1 | 0.58 | -13.4 (-13.0) |  |  | %6.6 | %7.1 | %31.1 | 3236 |
| glass_tink | win | 0 | | | | | | | |  |
| star_rise | big | 0 | | | | | | | |  |
| star | big | 0 | | | | | | | |  |
| wind_key | win | 0 | | | | | | | |  |
| select_shake | win | 0 | | | | | | | |  |
| stamp | multiplier | 0 | | | | | | | |  |
| count_up | multiplier | 0 | | | | | | | |  |
| count_loop | win | 1 | 2.75 | -18.5 (-13.0) |  |  | %0.1 | %0.1 | %99.8 | 5307 |
| count_end | win | 0 | | | | | | | |  |
| tier_up | big | 0 | | | | | | | |  |
| win_small | win | 0 | | | | | | | |  |
| win_mid | win | 1 | 0.68 | -13.6 (-13.0) |  |  | %5.8 | %5.0 | %68.9 | 4108 |
| total | big | 1 | 1.3 | -12.8 (-11.0) |  |  | %7.6 | %6.6 | %20.9 | 3215 |
| max_win | big | 1 | 1.1 | -11.6 (-11.0) |  |  | %0.3 | %4.4 | %28.3 | 1589 |
| blizzard | big | 0 | | | | | | | |  |
| music_box | big | 1 | 1.44 | -13.0 (-11.0) |  |  | %8.4 | %8.1 | %1.7 | 1168 |
| amb | ambience | 1 | 2.86 | -31.3 (-24.0) |  |  | %48.8 | %8.2 | %41.6 | 4028 |

## Eşikler
- Gerçek tepe: sarı > -1.7 dBFS, kırmızı > -1.0 dBFS (master tavanı -2).
- Aynı çekim: log-mel benzerliği > 0.97 kırmızı, > 0.95 sarı. Sık olaylarda en az 3 çekim.
- Gövde (win / big / multiplier): 150-300 Hz payı < %1.5 kırmızı, < %4 sarı.
- Telefon: tek atış bir sesin enerjisinin %90'ından fazlası 150 Hz altındaysa kırmızı, %75'inden fazlası sarı.
- Gecikme: vuruş (zarfın tepeye 12 dB yaklaştığı an) ui'de 30 ms'den sonra sarı, 70 ms'den sonra kırmızı; reel / land / multiplier 60 / 150 ms.
- Seviye: rol hedefinden 4 dB sapma sarı, 8 dB kırmızı; çekimler arası 3 / 5 dB.
- Döngü dikişi (sarı, kırmızı): örnek sıçraması (2.0, 4.0) (yakındaki en büyük örnek adımının katı), seviye basamağı 3 / 6 dB (ve döngünün kendi basamaklarının 1.5 / 2.5 katı), spektral fark (1.5, 2.5).

## Kontrol sayfaları
![ses-denetim-1.png](ses-denetim-1.png)
