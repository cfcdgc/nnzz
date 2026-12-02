# BG30 Octopus Underhand — kapak katmanları (Studio Media Editor)

| Dosya | Boyut | Ne |
|---|---|---|
| `bg-3x4.png` | 1224×1632 | arka plan: parlak nehir gemisi salonu (avizeler, deniz yeşili duvar, bordo perde, gün batımı penceresi), yumuşak odak; ızgara, yazı, karakter, koyu kenar yok |
| `bg-16x9.png` | 1920×1080 | aynı dünya, geniş (pencere sırası, merdiven); ayrı üretim |
| `fg-3x4.png` | 1224×1632 | şeffaf ön plan: yarı gerçekçi ahtapot krupiye göğüsten yukarı; baş üstte %3,6 pay, yüz üst %45'te izleyiciye bakıyor; kollar genişliği dolduruyor; alt %20 yumuşak sönümlü |
| `fg-16x9.png` | 1920×1080 | şeffaf ön plan, ayrı üretim: krupiye sağda tam yükseklik, kolları sola uzanıyor (as yelpazesi, yenden kayan as, fiş, zar) |

- Yerleşim: **full fit** (ön plan kutucuğu tam kaplar; başlık ve gradyan karakterin alt yarısına biner).
- Gradyan önerisi: **3:4 `#661317`** (koyu bordo, arka planın alt %30'undan `grad.py`), 16:9 için `#66361B` (sıcak kahve; 16:9 başlık taşımaz).
- Başlığı editör yazar (OCTOPUS / UNDERHAND, 2 satır önerisi). Görselde yazı, sayı, çarpan yok.
- Kaynaklar: `art/gen/raw/kapak_*.png`, istemler `art/gen/istem/kapak_*.txt`; işleme `art/build.py` `cover()`.
