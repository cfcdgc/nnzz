# AW31 Medusa Statuary — kapak katmanları (Studio Media Editor)

| Dosya | Boyut | İçerik |
|---|---|---|
| `bg-3x4.png` | 1200×1600 | Altın saatte heykel bahçesi: şeftali-pembe-leylak gök, ortada güneş parlaması, iki yanda sütun, servi, zakkum ve bulanık taş savaşçı heykelleri. Izgara/tahta, yazı, sayı, koyu kenar yok. |
| `bg-16x9.png` | 1920×1080 | Aynı dünya geniş: solda sütunlu teras ve heykeller, sol üçte güneş ve denizde altın yol, sağ yarı açık ışıklı gök. |
| `fg-3x4.png` | 1224×1632, şeffaf | Yarı gerçekçi Medusa göğüsten yukarı, izleyiciye baştan çıkarıcı-ölümcül bakış, elinde çığlık atan minik taş savaşçı heykeli ("sıradaki sensin"), omzunda taşlaşma çatlağı, altın saat kenar ışığı. Saç tepesi üst kenardan %4,4 aşağıda, genişliğin %96'sı, alt %14 yumuşak sönümlü. |
| `fg-16x9.png` | 1920×1080, şeffaf | Ayrı üretim: aynı Medusa sağdan eğilir, heykeli yüzünün yanında tutar; sol %38 boş, yüksekliğin %0,6–93,8'i. |
| `gradyan.txt` | — | **#4B2160** (koyu menekşe) |

- Yerleşim "full fit": ön plan kutucuğu tam kaplar; başlık ve gradyan karakterin göğüs/chiton bölümüne biner (o bölümde önemli ayrıntı yok).
- karar: ajan (gradyan) — arka planın alt %30'undan ölçülen renk çamurlu kahve (#66402E) çıktı; başlık bandı aynı gökyüzünün ve
  Medusa'nın chiton'unun menekşesiyle yapıldı, oyunun paletiyle aynı.
- Kapaktaki karakter oyundakiyle aynı tasarım (yeşim ten, yarık altın göz, menekşe dudak, altın taç, tunç pul zırh, menekşe chiton,
  yılan saç); oyunda dolgun hacimli stilize, kapakta yarı gerçekçi (kapak-tiklanma §4). Ellerin rengi yüzle aynı yeşim istendi.
- Önizleme `onizleme-3x4.jpg` / `onizleme-16x9.jpg` (başlık yalnız önizlemede; Studio'da editör yazar).
- Izgara testi: `kapak-izgara.jpg` (son 3 günün 15 gerçek kapağı + bizim önizleme, lobi boyutunda). Anahtar `kapak-izgara.jpg.anahtar.txt`
  **açılmadı**; sahip "ilk hangi üçüne tıklardın?" cevabını verdikten sonra açılır.
- Üretim: `art/gen/build_kapak.py`, istemler `art/gen/istem/kapak_*.txt` (ön planlar K2 kapak taslağı referanslı, `background=transparent`).
