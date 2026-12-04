# Foldwing Airmail kapak katmanları (Studio medya editörü)

| Dosya | Boyut | Ne |
|---|---|---|
| `bg-3x4.png` | 1224×1632 | parlak arka plan: ay ışıklı posta salonu, cam tavan, açık yeşil duvar (ortalama parlaklık 153/255) |
| `fg-3x4.png` | 1224×1632, saydam | Mr. Quill (kuzgun posta müdürü) damgasıyla + uçan kâğıt uçaklar; gölgeler kaldırıldı (gama 0,6) |
| `bg-16x9.png` | 1920×1080 | aynı salon, geniş |
| `fg-16x9.png` | 1920×1080, saydam | aynı ön plan, geniş düzen |
| `qa/kapak/onizleme-*.jpg` | | yalnız bizim önizlememiz (başlık şeridi bizim çizimimiz; pakette yok) |

- Görsellerde yazı yok; başlığı editör ekler. Başlık şeridi için öneri: koyu deniz yeşili → saydam geçiş (önizlemedeki `#225e5c`).
- Şef notu 2 (4 Ara): kapak ızgaradaki gerçek kapaklardan koyuydu. Arka plan ×1,16 parlatıldı, ön plan gölgeleri açıldı. Önizlemenin
  ortalama parlaklığı 81 → 110 (gerçek kapaklar 112–171, ortanca ~140). Kuzgun doğası gereği siyah; daha fazla açmak onu griye çevirir
  (karar: ajan).
- Kör tıklama ızgarası `qa/kapak/kapak-izgara.jpg` (`studio-kit/kits/tools/kapak-izgara.py izgara`); cevap anahtarı yanındaki `.anahtar.txt`,
  ızgaraya bakmadan açma.
- Üretim: `art/gen/istem/c1..c4-*.txt` → `art/gen/raw/` → `python art/kapak.py`.
