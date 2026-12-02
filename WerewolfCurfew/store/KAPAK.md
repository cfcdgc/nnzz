# AW27 Werewolf Curfew — kapak katmanları (Studio Media Editor)

| Dosya | Boyut | İçerik |
|---|---|---|
| `bg-3x4.png` | 1224×1632 | Arka plan: dolunaylı parlak köy meydanı, içten kırılmış han kapısı, turuncu kapı ışığı. Yazı, ızgara, tahta, koyu kenar yok. |
| `bg-16x9.png` | 1920×1080 | Aynı dünya geniş: ay sol üstte, kuyu, kırık kapı sağda. |
| `fg-3x4.png` | 1224×1632, şeffaf | Kurt adam (kapak dili: yarı gerçekçi, dokulu, sinematik ışık; oyundaki aynı hancı kurt: çizgili gece takkesi, yırtık ekose gömlek, tek sarı göz, yara izi). Tuvali tam doldurur, başın üstü ~%1, yüz üst %45'te, elinde çivili kırık barikat tahtası; alt %20 yumuşak sönümlü. |
| `fg-16x9.png` | 1920×1080, şeffaf | Ayrı üretim: kurt sağ yarıda, boyu tam dolduran, pençesi sola uzanır, kıymıklar uçuşur. |

- **Gradyan önerisi: `#1F2A5A`** (gece mavisi; `grad.py` alt banttan mor #522550 önerdi, palete uymadığı için gece mavisi seçildi — karar: ajan).
- Yerleşim "full fit": ön plan kutucuğu tam kaplar; başlığı editör yazar (önizlemedeki Impact yazı yalnız deneme).
- Önizlemeler: `onizleme-3x4.jpg`, `onizleme-16x9.jpg` (`studio-kit/orkestra/araclar/kapak/birlestir.py` ile, başlık band dahil).
- Kanca (150 px): tavırlı, kükreyen tehditkâr kurt adam yüzü + kırık barikat; sevimli maskot değil (kapak-tiklanma §2).
- Izgara testi: `kapak-izgara.jpg` (anahtar `kapak-izgara.jpg.anahtar.txt`, sahip cevap vermeden açılmaz).
- Kaynak istemler: `art/gen/istem/k3_fg34.txt`, `k4_fg169.txt`, `k5_bg34.txt`, `k6_bg169.txt` (ref `art/gen/raw/kapak_v1.png`).
