# Ses denetimi: ses

**Sonuç: SARI** · 12 olay, 0 müzik, 86 dosya · kırmızı 0, sarı 19 · mp3 172 KB, webm 138 KB

> Bu rapor **ölçümdür**; sesin güzel olup olmadığını söyleyemez. **Bu dosyaları kimse kulakla dinlemedi.** Dinlemek için aynı klasördeki `dinle.html`.

## Kırmızı (paketlenemez): 0
- yok

## Sarı (bak, gerekçesini yaz): 19
- `ui_click / ui_click_2.webm` · sonda 581 ms sessizlik
- `ui_click / ui_click_2.mp3` · sonda 581 ms sessizlik
- `ui_click` · çekim süreleri çok farklı: 0.12 - 0.44 sn (aynı olay gibi durmayabilir)
- `ui_toggle / ui_toggle_2.mp3` · seviye -24.5 dB, rol hedefi -20 (-4.5 dB)
- `ui_toggle` · çekim süreleri çok farklı: 0.07 - 0.46 sn (aynı olay gibi durmayabilir)
- `ui_toggle` · çekimler arası seviye farkı 3.5 dB
- `ui_bet_down` · çekimlerin vuruş sayısı farklı: 4/1/3 (tek vuruş ile takırtı aynı olay gibi durmaz)
- `ui_select` · çekimlerin vuruş sayısı farklı: 2/2/1/4 (tek vuruş ile takırtı aynı olay gibi durmaz)
- `ui_spin` · çekim süreleri çok farklı: 0.09 - 0.53 sn (aynı olay gibi durmayabilir)
- `ui_menu_open` · çekim süreleri çok farklı: 0.10 - 0.69 sn (aynı olay gibi durmayabilir)
- `ui_menu_close` · çekim süreleri çok farklı: 0.14 - 0.68 sn (aynı olay gibi durmayabilir)
- `ui_buy_confirm / ui_buy_confirm.webm` · sonda 381 ms sessizlik
- `ui_buy_confirm / ui_buy_confirm.mp3` · sonda 373 ms sessizlik
- `ui_buy_confirm / ui_buy_confirm_2.webm` · sonda 319 ms sessizlik
- `ui_buy_confirm / ui_buy_confirm_2.mp3` · sonda 319 ms sessizlik
- `ui_error` · çekim süreleri çok farklı: 0.08 - 0.66 sn (aynı olay gibi durmayabilir)
- `ui_error` · çekimlerin vuruş sayısı farklı: 4/1/1 (tek vuruş ile takırtı aynı olay gibi durmaz)
- `ui_error` · çekimler arası seviye farkı 3.2 dB
- `ui_burst` · çekimler arası seviye farkı 3.9 dB

## Olaylar
| Olay | Rol | Çekim | Süre sn | Seviye dB (hedef) | Çekim farkı dB | En benzer iki çekim | <150 Hz | 150-300 Hz | 2 kHz üstü | Merkez Hz |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| ui_click | ui | 3 | 0.45 | -22.6 (-20.0) | 1.62 | 0.902 | %29.0 | %5.7 | %44.5 | 2803 |
| ui_toggle | ui | 5 | 0.26 | -21.3 (-20.0) | 3.48 | 0.874 | %15.7 | %27.9 | %13.0 | 1112 |
| ui_bet_up | ui | 5 | 0.49 | -21.3 (-20.0) | 2.81 | 0.587 | %5.1 | %14.5 | %13.9 | 1284 |
| ui_bet_down | ui | 3 | 0.53 | -21.7 (-20.0) | 1.28 | 0.099 | %8.2 | %21.5 | %15.7 | 1189 |
| ui_select | ui | 4 | 0.58 | -20.9 (-20.0) | 0.92 | 0.494 | %0.6 | %1.7 | %32.0 | 1743 |
| ui_spin | ui | 3 | 0.35 | -21.2 (-20.0) | 1.71 | 0.758 | %17.3 | %17.3 | %25.5 | 2121 |
| ui_stop | ui | 3 | 0.35 | -21.4 (-20.0) | 0.72 | 0.858 | %18.9 | %14.6 | %28.1 | 2179 |
| ui_menu_open | ui | 3 | 0.49 | -21.5 (-20.0) | 2.61 | 0.541 | %4.1 | %20.2 | %29.9 | 2203 |
| ui_menu_close | ui | 3 | 0.45 | -20.9 (-20.0) | 0.22 | 0.734 | %15.3 | %10.5 | %18.0 | 1421 |
| ui_buy_confirm | ui | 3 | 0.53 | -22.0 (-20.0) | 0.59 | 0.806 | %7.3 | %21.1 | %22.9 | 1851 |
| ui_error | ui | 3 | 0.48 | -22.1 (-20.0) | 3.15 | 0.371 | %6.4 | %29.1 | %7.3 | 1213 |
| ui_burst | ui | 5 | 0.5 | -16.8 (-15) | 3.88 | 0.873 | %5.2 | %3.7 | %42.0 | 2678 |

## Eşikler
- Gerçek tepe: sarı > -1.7 dBFS, kırmızı > -1.0 dBFS (master tavanı -2).
- Aynı çekim: log-mel benzerliği > 0.97 kırmızı, > 0.95 sarı. Sık olaylarda en az 3 çekim.
- Gövde (win / big / multiplier): 150-300 Hz payı < %1.5 kırmızı, < %4 sarı.
- Telefon: tek atış bir sesin enerjisinin %90'ından fazlası 150 Hz altındaysa kırmızı, %75'inden fazlası sarı.
- Gecikme: vuruş (zarfın tepeye 12 dB yaklaştığı an) ui'de 30 ms'den sonra sarı, 70 ms'den sonra kırmızı; reel / land / multiplier 60 / 150 ms.
- Seviye: rol hedefinden 4 dB sapma sarı, 8 dB kırmızı; çekimler arası 3 / 5 dB.
- Döngü dikişi (sarı, kırmızı): örnek sıçraması (2.0, 4.0) (yakındaki en büyük örnek adımının katı), seviye basamağı 3 / 6 dB (ve döngünün kendi basamaklarının 1.5 / 2.5 katı), spektral fark (1.5, 2.5).
