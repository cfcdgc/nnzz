# Hyena Overdue: kapak katmanları (Aşama B ajanı, 4 Aralık 2026)

| Dosya | Boy | Ne |
|---|---|---|
| `bg-3x4.png` | 1224×1632 | arka plan: parlak gündüz hurda/çekici otoparkı, asfalt mavisi gökyüzü, turuncu ikaz lambaları; ızgara/tahta/yazı yok (ort. parlaklık L 161, koyu < 50 %0,5) |
| `bg-16x9.png` | 1920×1080 | aynı dünya, geniş üretim (ayrı çağrı) |
| `fg-3x4.png` | 1224×1632, şeffaf | sırıtan sırtlan haciz memuru belden yukarı, tuvali doldurur; kep üst kenardan ~%4, gözler ~%24; sağ elinde zincirli çekici kancası, sol elinde kırmızı damga; alt %20 sönümlü (alfa 1 → 0,5) |
| `fg-16x9.png` | 1920×1080, şeffaf | ayrı üretim: sırtlan sağ yarıda yüksekliği doldurur |

- Stil: K2'deki Buns kalın konturlu çizgi; oyundaki maskotla aynı yüz ve kıyafet.
- Kanca: kahkaha atan, altın dişli sırtlan; kanca + "SEIZED" damgası = oyunun imza özelliği (haciz çekme).
- **Gradyan önerisi: `#8A1E1A`** (koyu çekici kırmızısı; beyaz başlığı okutur). İkinci seçenek `#2C3A55` (koyu asfalt mavisi).
- Yerleşim "full fit": 3:4'te ön plan kutucuğu doldurur (%100 ölçek); 16:9'da yüksekliği doldurur. 16:9 yazı taşımaz.
- Önizleme (editör benzeri, başlık Impact ile yalnız deneme): `onizleme-3x4.jpg`, `onizleme-16x9.jpg`.
- Izgara testi: `kapak-izgara.jpg` (`kits/tools/kapak-izgara.py izgara`), anahtar `kapak-izgara.jpg.anahtar.txt` sahip cevap vermeden açılmaz.
- Üretim: `art/tools/kapak.py` (ham: `art/gen/raw/kapak_*_v1.png`, istemler `art/gen/istem/kapak_*_v1.txt`).
