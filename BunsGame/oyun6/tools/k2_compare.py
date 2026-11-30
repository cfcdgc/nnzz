"""Build the K2 style frame JPEG and the comparison sheet.
usage: python k2_compare.py <raw_k2.png>
Top: our K2 at 1280 wide. Bottom: two reference screens side by side at the same total width."""
import sys, os
from PIL import Image

ROOT = 'C:/Users/cifci/Desktop/fizzlab'
GAME = ROOT + '/asteraworks/BunsGame/oyun6'
REFS = [ROOT + '/referans-gorseller/paperclip-deal-with-the-devil.jpg',
        ROOT + '/referans-gorseller/paperclip-midas-squares.jpg']
OUT = ROOT + '/orkestra/k2/BG6-karsilastirma.jpg'

k2 = Image.open(sys.argv[1]).convert('RGB').resize((1280, 720), Image.LANCZOS)
k2.save(GAME + '/K2-stil-karesi.jpg', quality=92)
half = 640
refs = []
for f in REFS:
    im = Image.open(f).convert('RGB')
    refs.append(im.resize((half, round(im.height * half / im.width)), Image.LANCZOS))
h2 = max(r.height for r in refs)
sheet = Image.new('RGB', (1280, 720 + h2), (20, 20, 20))
sheet.paste(k2, (0, 0))
for i, r in enumerate(refs):
    sheet.paste(r, (i * half, 720))
os.makedirs(os.path.dirname(OUT), exist_ok=True)
sheet.save(OUT, quality=90)
print(OUT, sheet.size)
