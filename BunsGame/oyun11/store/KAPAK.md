# BG32 Rat Knotwork — kapak katmanları (2 Aralık 2026, sanat ajanı)

Studio Media Editor katmanları (`studio-kit/skills/asteraworks-oyun-uretimi/references/kapak-tiklanma.md`, "Stake'in teknik kapak kuralı"):

| Dosya | Boyut | Ne |
|---|---|---|
| `bg-3x4.png` | 1224×1632 | Parlak sodyum ışıklı kanalizasyon tüneli, altın yığınları, turkuaz su kanalı. Izgara/tahta yok, yazı yok, koyu kenar yok (kenar parlaklığı V %74, ortalama %78). |
| `bg-16x9.png` | 1920×1080 | Aynı dünya, geniş açı (kenar V %81, ortalama %84). |
| `fg-3x4.png` | 1224×1632, şeffaf | Fare Kral göğüsten yukarı, sikkeyi altın dişleriyle ısırıyor, omzunda düğümlü kuyruk + iki çete faresi. Tuvalin %95'i, alta yaslı: baş üstte %5 pay, yanlarda %3; yüz ve sikke üst %45'te; alt %20 yumuşak sönümlü. |
| `fg-16x9.png` | 1920×1080, şeffaf | **Ayrı üretim**: kral sağda belden yukarı, yüksekliği tam doldurur; sol altta kuyruk düğümüne bağlı üç çete faresi ve sikke dökülmesi; sol üçte bir başlığa boş. |

- **Gradyan önerisi: `#0F5B5C`** (koyu su turkuazı). karar: ajan — otomatik ton (grad.py yöntemi) altın + turkuaz karışımından zeytin yeşili `#39660F` verdi; paletteki su turkuazı başlığın arkasında kralın bordo-mor gövdesinden ayrışır.
- Yerleşim "full fit": ön plan %100 ölçekte kutucuğa oturur (3:4 tuvalde üretildi).
- Kapak yarı gerçekçi boyama (sahip izni 30 Kas); oyundaki kral aynı karakterin Buns cel hâli.
- Kaynak: `art/gen/raw/son_kapak_{bg34,bg169,fg34,fg169}.png` (`quality=high`, ön planlar `background=transparent`, referans K2 `kapak_v1`), dönüştürme `art/build.py` `store()`.
- Doğrulanmadı: Studio editörüne yüklenmedi; `kapak-izgara.py izgara` testi K2 taslağıyla yapıldı (`art/k2/kapak-izgara.jpg`), son katmanlarla yeniden koşulmadı.
