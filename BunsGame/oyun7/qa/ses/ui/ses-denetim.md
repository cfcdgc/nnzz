# Ses denetimi: ses

**Sonuç: SARI** · 11 olay, 0 müzik, 74 dosya · kırmızı 0, sarı 7 · mp3 109 KB, webm 102 KB

> Bu rapor **ölçümdür**; sesin güzel olup olmadığını söyleyemez. **Bu dosyaları kimse kulakla dinlemedi.** Dinlemek için aynı klasördeki `dinle.html`.

## Kırmızı (paketlenemez): 0
- yok

## Sarı (bak, gerekçesini yaz): 7
- `ui_stop / ui_stop_3.webm` · seviye -22.3 dB, rol hedefi -18 (-4.3 dB)
- `ui_stop` · çekimlerin vuruş sayısı farklı: 3/1/2 (tek vuruş ile takırtı aynı olay gibi durmaz)
- `ui_stop` · çekimler arası seviye farkı 4.3 dB
- `ui_menu_close` · çekim süreleri çok farklı: 0.10 - 0.39 sn (aynı olay gibi durmayabilir)
- `ui_error` · çekimlerin vuruş sayısı farklı: 3/2/1 (tek vuruş ile takırtı aynı olay gibi durmaz)
- `ui_stamp` · çekimlerin vuruş sayısı farklı: 3/1/1 (tek vuruş ile takırtı aynı olay gibi durmaz)
- `ui_stamp` · çekimler arası seviye farkı 3.4 dB

## Olaylar
| Olay | Rol | Çekim | Süre sn | Seviye dB (hedef) | Çekim farkı dB | En benzer iki çekim | <150 Hz | 150-300 Hz | 2 kHz üstü | Merkez Hz |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| ui_click | ui | 5 | 0.22 | -20.8 (-20.0) | 2.48 | 0.872 | %5.3 | %32.6 | %0.5 | 733 |
| ui_toggle | ui | 4 | 0.2 | -20.5 (-20.0) | 1.52 | 0.789 | %1.5 | %9.9 | %3.6 | 683 |
| ui_bet_up | ui | 3 | 0.2 | -20.1 (-20.0) | 0.27 | 0.663 | %0.2 | %0.2 | %0.3 | 988 |
| ui_bet_down | ui | 3 | 0.29 | -20.2 (-20.0) | 0.66 | 0.156 | %0.5 | %34.9 | %1.8 | 805 |
| ui_spin | ui | 4 | 0.23 | -18.9 (-18) | 2.2 | 0.916 | %21.2 | %53.1 | %1.2 | 368 |
| ui_stop | ui | 3 | 0.31 | -20.0 (-18) | 4.31 | 0.472 | %23.3 | %31.9 | %17.3 | 1087 |
| ui_menu_open | ui | 3 | 0.38 | -20.8 (-20.0) | 0.99 | 0.718 | %3.9 | %2.9 | %34.2 | 2745 |
| ui_menu_close | ui | 3 | 0.27 | -20.4 (-20.0) | 1.26 | 0.734 | %10.1 | %6.8 | %4.5 | 785 |
| ui_buy_confirm | ui | 3 | 0.53 | -17.4 (-17) | 1.55 | 0.307 | %0.1 | %0.2 | %7.6 | 1333 |
| ui_error | ui | 3 | 0.32 | -20.4 (-20.0) | 0.19 | 0.911 | %6.5 | %25.4 | %0.1 | 422 |
| ui_stamp | ui | 3 | 0.65 | -17.0 (-15) | 3.36 | 0.415 | %13.5 | %62.7 | %8.6 | 601 |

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
