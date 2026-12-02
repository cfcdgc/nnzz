# Genie Loophole: kapak katmanları (sanat ajanı, 2 Aralık 2026)

| Dosya | Boy | Ne |
|---|---|---|
| `bg-3x4.png` | 1224×1632 | arka plan: parlak turkuaz-macenta kadife salon, bulanık fenerler, duman; ızgara/tahta/yazı/koyu kenar yok |
| `bg-16x9.png` | 1920×1080 | aynı dünya, geniş üretim (ayrı çağrı) |
| `fg-3x4.png` | 1224×1632, şeffaf | cin göğüsten yukarı, tuvali doldurur; baş üst kenardan ~%4, gözler ~%22, yüz üst %45'te; alt %20 sönümlü (alfa 1 → 0,5) |
| `fg-16x9.png` | 1920×1080, şeffaf | ayrı üretim: cin sağ yarıda yüksekliği doldurur, sol eliyle lambayı uzatır |

- Stil: kapak yarı gerçekçi boyama (kapak-tiklanma §4 izinli); oyunda aynı karakter cel kukla.
- Kanca: göz kıran, sırıtan, gözlüklü avukat-cin; bir elinde lamba, öbüründe mühürlü sözleşme ("dileğin ince yazısı").
- **Gradyan önerisi: `#6B1747`** (koyu macenta-mürdüm; arka plan paletinde, beyaz başlığı okutur). İkinci seçenek `#0E5F63` (koyu turkuaz).
- Yerleşim "full fit": 3:4'te ön plan kutucuğun genişliğini doldurur (%100 ölçek); 16:9'da yüksekliği doldurur. 16:9 yazı taşımaz.
- Önizleme (editör benzeri, başlık Impact ile yalnız deneme): `onizleme-3x4.jpg`, `onizleme-16x9.jpg`.
- Izgara testi: `kapak-izgara.jpg` (`kits/tools/kapak-izgara.py izgara`), anahtar `kapak-izgara.jpg.anahtar.txt` sahip cevap vermeden açılmaz.
