"""stack the mascot proof PNGs (qa/anim-sahne/out) into the evidence pages in orkestra/kanit (1:1, no scaling)"""
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out')
KANIT = os.path.join(HERE, '..', '..', '..', '..', '..', 'orkestra', 'kanit')
order = ['idle', 'ekspertiz', 'beklenti', 'beklenti_tut', 'kayip', 'kucuk_kazanc', 'odeme_acisi', 'odeme_acisi_x50', 'acgozluluk', 'buyuk_kazanc', 'cokus',
         'bonus_giris', 'bonus_durus', 'deftere_yaz', 'durtulme', 'uyuklama']
files = ['durum-%s.png' % s for s in order] + sorted(f for f in os.listdir(OUT) if f.startswith('lup-'))
ims = [Image.open(os.path.join(OUT, f)).convert('RGB') for f in files if os.path.exists(os.path.join(OUT, f))]
W = max(i.width for i in ims); H = sum(i.height + 10 for i in ims)
page = Image.new('RGB', (W, H), (14, 11, 24)); y = 0
for i in ims: page.paste(i, (0, y)); y += i.height + 10
page.save(os.path.join(KANIT, 'BG6-maskot-durumlar.jpg'), quality=86)
Image.open(os.path.join(OUT, 'sahne.jpg')).convert('RGB').save(os.path.join(KANIT, 'BG6-maskot-sahnede.jpg'), quality=90)
print(page.size, len(ims))
