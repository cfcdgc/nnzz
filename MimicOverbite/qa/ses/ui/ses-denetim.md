# Ses denetimi: ses

**Sonuç: SARI** · 11 olay, 0 müzik, 70 dosya · kırmızı 0, sarı 7 · mp3 95 KB, webm 81 KB

> Bu rapor **ölçümdür**; sesin güzel olup olmadığını söyleyemez. **Bu dosyaları kimse kulakla dinlemedi.** Dinlemek için aynı klasördeki `dinle.html`.

## Kırmızı (paketlenemez): 0
- yok

## Sarı (bak, gerekçesini yaz): 7
- `ui_click / ui_click.webm` · alçak ağırlıklı: enerjinin %81'i 150 Hz altında (telefonda zayıf kalır)
- `ui_click / ui_click.mp3` · alçak ağırlıklı: enerjinin %81'i 150 Hz altında (telefonda zayıf kalır)
- `ui_click` · çekim süreleri çok farklı: 0.09 - 0.39 sn (aynı olay gibi durmayabilir)
- `ui_bet_up` · çekim süreleri çok farklı: 0.13 - 0.42 sn (aynı olay gibi durmayabilir)
- `ui_spin / ui_spin_3.webm` · vuruş dosyanın 46. ms'sinde
- `ui_spin / ui_spin_3.mp3` · vuruş dosyanın 48. ms'sinde
- `ui_menu_open` · çekimlerin vuruş sayısı farklı: 3/2/1 (tek vuruş ile takırtı aynı olay gibi durmaz)

## Olaylar
| Olay | Rol | Çekim | Süre sn | Seviye dB (hedef) | Çekim farkı dB | En benzer iki çekim | <150 Hz | 150-300 Hz | 2 kHz üstü | Merkez Hz |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| ui_click | ui | 3 | 0.27 | -20.8 (-20.0) | 1.96 | 0.799 | %69.6 | %26.7 | %0.0 | 142 |
| ui_toggle | ui | 3 | 0.24 | -21.7 (-20.0) | 2.21 | 0.777 | %3.6 | %17.6 | %17.8 | 1529 |
| ui_bet_up | ui | 4 | 0.26 | -20.8 (-20.0) | 1.02 | 0.915 | %1.8 | %36.1 | %4.3 | 703 |
| ui_bet_down | ui | 3 | 0.25 | -20.9 (-20.0) | 0.83 | 0.731 | %2.9 | %28.2 | %11.4 | 1215 |
| ui_spin | ui | 3 | 0.39 | -18.5 (-18) | 0.8 | 0.931 | %17.4 | %31.3 | %3.4 | 601 |
| ui_stop | ui | 4 | 0.28 | -19.4 (-18) | 1.97 | 0.84 | %15.9 | %5.1 | %2.7 | 948 |
| ui_menu_open | ui | 3 | 0.32 | -20.3 (-20.0) | 0.79 | 0.741 | %15.7 | %48.1 | %9.1 | 860 |
| ui_menu_close | ui | 3 | 0.29 | -20.2 (-20.0) | 0.36 | 0.827 | %52.1 | %44.1 | %0.3 | 166 |
| ui_buy_confirm | ui | 3 | 0.25 | -17.5 (-17) | 0.85 | 0.751 | %7.6 | %30.0 | %0.5 | 359 |
| ui_error | ui | 3 | 0.29 | -20.6 (-20.0) | 0.57 | 0.942 | %13.4 | %39.3 | %1.3 | 494 |
| ui_stamp | ui | 3 | 0.32 | -15.8 (-15) | 0.6 | 0.933 | %23.7 | %25.8 | %3.8 | 607 |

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
