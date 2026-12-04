"""Izgara vekil ölçüsü (sahip sorulmadığında): 16 hücrede kenar yoğunluğu + kontrast (kapak-tiklanma §2, AUC 0,71/0,70) sırası.
Adayı piksel eşleşmesiyle bulur; anahtar dosyasını açmaz. python izgara_vekil.py kapak-izgara.jpg izgara-aday.png"""
import sys, numpy as np
from PIL import Image, ImageFilter
W, H, g = 150, 200, 8
grid = Image.open(sys.argv[1]).convert('RGB'); ad = np.asarray(Image.open(sys.argv[2]).convert('RGB').resize((W, H), Image.LANCZOS)).astype(float)
rows = []
for i in range(16):
    x, y = g + (i % 4) * (W + g), g + (i // 4) * (H + g); c = grid.crop((x + 6, y + 6, x + W - 6, y + H - 6))
    L = np.asarray(c.convert('L')).astype(float); E = np.asarray(c.convert('L').filter(ImageFilter.FIND_EDGES)).astype(float)
    d = np.abs(np.asarray(grid.crop((x, y, x + W, y + H))).astype(float) - ad)[10:-10, 10:-10].mean()
    rows.append((i + 1, (E > 40).mean(), L.std(), d))
e = np.argsort(np.argsort([-r[1] for r in rows])); k = np.argsort(np.argsort([-r[2] for r in rows]))
skor = [(e[j] + k[j]) / 2 for j in range(16)]; me = int(np.argmin([r[3] for r in rows]))
sira = 1 + sum(1 for j in range(16) if skor[j] < skor[me])
print(f"aday hücre {rows[me][0]} (eşleşme farkı {rows[me][3]:.1f}); kenar yoğunluğu sırası {e[me]+1}/16, kontrast sırası {k[me]+1}/16, birleşik sıra {sira}/16")
print('GEÇTİ (vekil: birleşik sıra ilk 3)' if sira <= 3 else 'KALDI (vekil: birleşik sıra ilk 3 dışında)')
