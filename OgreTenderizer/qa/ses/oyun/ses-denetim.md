# Ses denetimi: ses

**Sonuç: SARI** · 50 olay, 3 müzik, 240 dosya · kırmızı 0, sarı 22 · mp3 2095 KB, webm 1757 KB

> Bu rapor **ölçümdür**; sesin güzel olup olmadığını söyleyemez. **Bu dosyaları kimse kulakla dinlemedi.** Dinlemek için aynı klasördeki `dinle.html`.

## Kırmızı (paketlenemez): 0
- yok

## Sarı (bak, gerekçesini yaz): 22
- `reel_stop` · reel_stop_2 ve reel_stop_3 çok benzer (benzerlik 0.965)
- `sym_ham / sym_ham.webm` · seviye -17.0 dB, rol hedefi -13 (-4.0 dB)
- `sym_ham / sym_ham.webm` · gövde zayıf: 150-300 Hz payı %2.8 (hedef >= %4)
- `sym_ham / sym_ham.mp3` · seviye -17.5 dB, rol hedefi -13 (-4.5 dB)
- `sym_ham / sym_ham.mp3` · gövde zayıf: 150-300 Hz payı %3.1 (hedef >= %4)
- `sym_ham / sym_ham_2.webm` · seviye -19.3 dB, rol hedefi -13 (-6.3 dB)
- `sym_ham / sym_ham_2.mp3` · seviye -19.8 dB, rol hedefi -13 (-6.8 dB)
- `sym_ham / sym_ham_3.webm` · seviye -18.1 dB, rol hedefi -13 (-5.1 dB)
- `sym_ham / sym_ham_3.mp3` · seviye -18.4 dB, rol hedefi -13 (-5.4 dB)
- `sym_ham` · çekim süreleri çok farklı: 0.17 - 0.59 sn (aynı olay gibi durmayabilir)
- `sym_sausage / sym_sausage_2.webm` · seviye -18.6 dB, rol hedefi -13 (-5.6 dB)
- `sym_sausage / sym_sausage_2.mp3` · seviye -18.9 dB, rol hedefi -13 (-5.9 dB)
- `sym_sausage` · 2 çekim var, en az 3 gerekir (sık çalan ses tekrar eder)
- `sym_sausage` · çekimler arası seviye farkı 4.7 dB
- `sym_keg` · 2 çekim var, en az 3 gerekir (sık çalan ses tekrar eder)
- `count_tick / count_tick.webm` · seviye -22.3 dB, rol hedefi -18 (-4.3 dB)
- `count_tick / count_tick.mp3` · seviye -22.4 dB, rol hedefi -18 (-4.4 dB)
- `count_tick / count_tick_3.mp3` · seviye -22.2 dB, rol hedefi -18 (-4.2 dB)
- `count_tick` · çekim süreleri çok farklı: 0.12 - 0.39 sn (aynı olay gibi durmayabilir)
- `chain_creak` · çekimlerin vuruş sayısı farklı: 1/3/2 (tek vuruş ile takırtı aynı olay gibi durmaz)
- `music:hidden / music_hidden.webm` · döngü dikişi şüpheli: spektral fark 2.4 (eşik 1.5)
- `music:hidden / music_hidden.mp3` · döngü dikişi şüpheli: spektral fark 2.5 (eşik 1.5)

## Olaylar
| Olay | Rol | Çekim | Süre sn | Seviye dB (hedef) | Çekim farkı dB | En benzer iki çekim | <150 Hz | 150-300 Hz | 2 kHz üstü | Merkez Hz |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| reel_start | reel | 3 | 0.3 | -16.8 (-16.0) | 0.93 | 0.93 | %4.6 | %8.9 | %5.6 | 873 |
| reel_stop | land | 3 | 0.29 | -15.5 (-15.0) | 0.1 | 0.965 | %0.1 | %67.2 | %0.1 | 332 |
| bonus_land_1 | land | 3 | 0.47 | -15.4 (-15.0) | 0.53 | 0.917 | %2.8 | %20.5 | %5.2 | 897 |
| bonus_land_2 | land | 0 | | | | | | | | takma ad: bonus_land_1 |
| bonus_land_3 | land | 0 | | | | | | | | takma ad: bonus_land_1 |
| anticipation | reel | 1 | 4.5 | -17.0 (-17) |  |  | %0.1 | %59.4 | %5.0 | 500 |
| cleaver_thunk | multiplier | 3 | 0.5 | -13.5 (-13.0) | 0.63 | 0.946 | %0.2 | %48.6 | %7.6 | 779 |
| cleaver_ring | multiplier | 3 | 1.1 | -13.0 (-13.0) | 0.03 | 0.731 | %0.4 | %9.2 | %5.3 | 776 |
| cleaver_whoosh | land | 3 | 0.26 | -15.2 (-15.0) | 0.66 | 0.797 | %20.4 | %24.1 | %2.9 | 570 |
| line_slice | win | 3 | 0.27 | -14.8 (-13.0) | 0.62 | 0.885 | %25.1 | %6.7 | %20.1 | 1890 |
| spin_bang | reel | 3 | 0.22 | -17.2 (-16.0) | 0.09 | 0.753 | %0.9 | %0.9 | %25.3 | 2047 |
| weigh_drop | land | 3 | 0.25 | -17.2 (-15.0) | 2.34 | 0.887 | %28.5 | %3.1 | %24.2 | 1534 |
| needle_tick | win | 3 | 0.35 | -18.5 (-18) | 1.55 | 0.829 | %0.7 | %9.2 | %46.0 | 3500 |
| level_up | multiplier | 3 | 0.6 | -13.4 (-13.0) | 0.92 | 0.833 | %7.2 | %14.2 | %25.0 | 1506 |
| feast_gong | big | 1 | 1.97 | -11.0 (-11.0) |  |  | %13.9 | %5.9 | %2.9 | 694 |
| letter_drop | land | 3 | 0.28 | -17.1 (-15.0) | 2.4 | 0.777 | %1.4 | %2.0 | %19.6 | 1417 |
| scale_jump | multiplier | 3 | 0.92 | -13.4 (-13.0) | 0.82 | 0.881 | %1.4 | %10.7 | %45.3 | 2671 |
| prime_cut | land | 3 | 0.55 | -15.0 (-15.0) | 0.05 | 0.724 | %0.6 | %8.6 | %0.0 | 513 |
| win_small | win | 3 | 0.52 | -13.2 (-13.0) | 0.68 | 0.687 | %0.4 | %30.3 | %1.9 | 577 |
| win_mid | win | 3 | 0.98 | -13.2 (-13.0) | 0.49 | 0.546 | %5.9 | %7.0 | %4.5 | 866 |
| win_big | win | 3 | 1.13 | -12.9 (-13.0) | 0.06 | 0.923 | %1.3 | %5.8 | %8.0 | 1107 |
| sym_low | win | 3 | 0.38 | -14.1 (-13.0) | 1.07 | 0.766 | %6.3 | %10.1 | %0.1 | 576 |
| sym_ham | win | 3 | 0.33 | -18.1 (-13.0) | 2.29 | 0.864 | %27.7 | %25.9 | %12.7 | 941 |
| sym_sausage | win | 2 | 0.26 | -16.2 (-13.0) | 4.69 | 0.807 | %0.4 | %54.6 | %26.6 | 1360 |
| sym_goose | win | 3 | 0.43 | -13.6 (-13.0) | 0.7 | 0.516 | %9.2 | %7.0 | %9.2 | 1646 |
| sym_keg | win | 2 | 0.21 | -15.9 (-13.0) | 0.65 | 0.828 | %1.7 | %86.3 | %0.3 | 284 |
| sym_wild | win | 3 | 0.41 | -13.0 (-13.0) | 0.05 | 0.892 | %6.9 | %5.8 | %59.7 | 2720 |
| count_tick | win | 3 | 0.27 | -21.5 (-18) | 1.84 | 0.669 | %4.0 | %18.1 | %46.7 | 1887 |
| count_loop | win | 1 | 3.5 | -19.8 (-17) |  |  | %0.7 | %0.1 | %94.8 | 8508 |
| count_end | win | 3 | 0.53 | -14.3 (-13.0) | 2.54 | 0.831 | %15.7 | %9.8 | %49.4 | 2735 |
| bigwin_big | big | 2 | 2.33 | -11.2 (-11.0) | 0.29 | 0.343 | %11.0 | %10.0 | %7.4 | 888 |
| bigwin_mega | big | 2 | 1.96 | -11.3 (-11.0) | 0.53 | 0.934 | %8.7 | %14.4 | %11.6 | 1120 |
| bigwin_epic | big | 2 | 1.67 | -11.0 (-11.0) | 0.09 | 0.915 | %6.7 | %13.7 | %11.1 | 1064 |
| max_win | big | 1 | 2.67 | -11.1 (-11.0) |  |  | %17.2 | %22.6 | %5.9 | 848 |
| bonus_trigger | big | 2 | 1.66 | -11.0 (-11.0) | 0.02 | 0.948 | %24.3 | %16.3 | %6.0 | 615 |
| bonus_intro | big | 2 | 2.14 | -11.1 (-11.0) | 0.06 | 0.203 | %18.7 | %28.1 | %0.4 | 402 |
| bonus_outro | big | 1 | 1.83 | -11.0 (-11.0) |  |  | %37.5 | %18.2 | %3.2 | 591 |
| total_card | win | 2 | 1.45 | -13.0 (-13.0) | 0.02 | 0.488 | %1.8 | %8.3 | %24.7 | 1812 |
| mystery_card | win | 1 | 1.4 | -12.9 (-13.0) |  |  | %0.1 | %24.8 | %1.6 | 506 |
| bonus_card | win | 2 | 1.41 | -13.0 (-13.0) | 0.06 | 0.378 | %8.0 | %7.9 | %31.8 | 2258 |
| fs_spin | reel | 3 | 0.33 | -16.2 (-16.0) | 0.45 | 0.941 | %14.2 | %77.9 | %0.5 | 255 |
| retrigger | win | 2 | 1.06 | -13.3 (-13.0) | 0.46 | 0.527 | %2.4 | %11.1 | %3.3 | 754 |
| expand | big | 1 | 2.48 | -11.3 (-11.0) |  |  | %60.8 | %8.1 | %30.1 | 1860 |
| laugh | voice | 3 | 1.39 | -14.1 (-14.0) | 0.2 | 0.431 | %9.1 | %13.5 | %2.3 | 656 |
| grunt | voice | 3 | 0.78 | -14.1 (-14.0) | 0.37 | 0.815 | %17.6 | %24.5 | %1.9 | 606 |
| chuckle | voice | 3 | 1.05 | -14.1 (-14.0) | 0.13 | 0.379 | %1.3 | %26.5 | %1.6 | 691 |
| sniff | voice | 2 | 0.61 | -15.7 (-14.0) | 0.05 | 0.839 | %0.3 | %15.6 | %50.8 | 3336 |
| huff | voice | 2 | 0.56 | -14.1 (-14.0) | 0.29 | 0.667 | %37.8 | %45.1 | %3.3 | 432 |
| roar | voice | 2 | 1.38 | -14.0 (-14.0) | 0.01 | 0.697 | %1.3 | %21.3 | %0.4 | 538 |
| chain_creak | land | 3 | 0.52 | -22.7 (-22) | 0.05 | 0.661 | %0.4 | %0.3 | %58.1 | 2432 |
| music:base | music | 1 | 36.93 | -17.7 (-16.0) |  |  | %85.3 | %5.1 | %1.0 | 198 |
| music:bonus | music | 1 | 24.5 | -17.4 (-16.0) |  |  | %65.0 | %12.9 | %6.8 | 490 |
| music:hidden | music | 1 | 12.17 | -16.0 (-16.0) |  |  | %31.1 | %14.4 | %10.0 | 756 |

## Eşikler
- Gerçek tepe: sarı > -1.7 dBFS, kırmızı > -1.0 dBFS (master tavanı -2).
- Aynı çekim: log-mel benzerliği > 0.97 kırmızı, > 0.95 sarı. Sık olaylarda en az 3 çekim.
- Gövde (win / big / multiplier): 150-300 Hz payı < %1.5 kırmızı, < %4 sarı.
- Telefon: tek atış bir sesin enerjisinin %90'ından fazlası 150 Hz altındaysa kırmızı, %75'inden fazlası sarı.
- Gecikme: vuruş (zarfın tepeye 12 dB yaklaştığı an) ui'de 30 ms'den sonra sarı, 70 ms'den sonra kırmızı; reel / land / multiplier 60 / 150 ms.
- Seviye: rol hedefinden 4 dB sapma sarı, 8 dB kırmızı; çekimler arası 3 / 5 dB.
- Döngü dikişi (sarı, kırmızı): örnek sıçraması (2.0, 4.0) (yakındaki en büyük örnek adımının katı), seviye basamağı 3 / 6 dB (ve döngünün kendi basamaklarının 1.5 / 2.5 katı), spektral fark (1.5, 2.5).
