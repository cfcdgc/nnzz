# Foldwing Airmail: kitap olay sözleşmesi (engine.js ile aynı)

Tutarlar taban bahsin 1/100'ü (150 = ×1,5). Her kitap `{ id, payoutMultiplier, events }`, son olay her zaman `finalWin`.

| Olay | Alanlar | Ne zaman |
|---|---|---|
| `fly` | `fold` (dart/glider/stunt/express), `letters` (1/3/5), `express` | turun başı |
| `letter` | `i`, `fold`, `sinif` (miss/low/mid/high/top/gold/air/airmax), `end` (land/miss/airmail), `r`,`c` (inilen göz ya da ıskada hedeflenen göz), `deger`, `near` (iniş: yalpaladığı komşu göz), `where` (ıska: floor/basket/frame), `gust` (−1/0/1 vantilatör), `graze` (avize), `loop` (takla), `total` (bu mektuptan sonra tur toplamı, tavanlı) | her mektup, sırayla |
| `wincap` | `win` = 1.000.000 | toplam 10.000×'e ulaştı; tur biter, kalan mektuplar oynanmaz |
| `finalWin` | `win` | son olay |

- `gust`, `graze`, `loop`, `near`, ıskada `r`,`c` ve `where` yalnız görüntüdür; ödemeyi değiştirmez.
- Katman = turun en iyi mektubunun sınıfı (`tier` 0–7); `math/verify.js` her kitabı bağımsız kodla yeniden oynar.
- Express Post: 5 mektup aynı anda, hiçbiri ıska değil, en az biri `top` ya da üstü.
