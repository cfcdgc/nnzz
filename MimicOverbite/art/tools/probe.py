# Key a raw sheet and print its connected components (for writing the cut tables).
import sys
from PIL import Image
sys.path.insert(0, 'tools')
from keylib import key_green, comps
for n in sys.argv[1:]:
    im = Image.open('gen/raw/%s.png' % n)
    k = key_green(im)
    cs, lab = comps(k, min_area=400, join=3)
    print(n, im.size, len(cs))
    for c in sorted(cs, key=lambda c: (round(c['cy'] / 150), c['cx'])):
        print('  box', c['box'], 'area', c['area'])
