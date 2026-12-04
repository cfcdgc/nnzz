"""AW27 Full Moon plate without the painted tavern sign (3 Dec visual audit 2, Y5: the sign painted on the plate sat behind BUY BONUS /
SPINS / the bar in the Full Moon intro and total; the owner's direction: no sign in the big win, Full Moon and total scenes at all).
The plate's region around the sign went through an edit (art/gen/raw/t5_full_tabelasiz.png, ref ref_full_tabela.png = the plate's
crop 70..582 x 352..864 at 2x); only the sign's own area (where the edit differs, inside the sign box) is laid back on the plate,
feathered, so the rest of the plate stays pixel for pixel.
  the original plate: art/denetim-oncesi/giris/bg_full.webp ; out: game/assets/art/giris/bg_full.webp
python art/tools/full_tabelasiz.py   (preview art/out/full_tabelasiz_onizleme.jpg)
"""
import os, shutil
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
HEDEF = os.path.join(ROOT, 'game', 'assets', 'art', 'giris', 'bg_full.webp')
ASIL = os.path.join(ROOT, 'art', 'denetim-oncesi', 'giris', 'bg_full.webp')
KIRP = (70, 352, 582, 864)
KUTU = (205, 565, 445, 820)    # the bracket, chains and board (plate px), with a margin

def main():
    if not os.path.exists(ASIL): os.makedirs(os.path.dirname(ASIL), exist_ok=True); shutil.copy(HEDEF, ASIL)
    pl = Image.open(ASIL).convert('RGB')
    yeni = Image.open(os.path.join(ROOT, 'art', 'gen', 'raw', 't5_full_tabelasiz.png')).convert('RGB').resize((KIRP[2] - KIRP[0], KIRP[3] - KIRP[1]), Image.LANCZOS)
    tam = pl.copy(); tam.paste(yeni, KIRP[:2])
    a, b = np.array(pl).astype(int), np.array(tam).astype(int)
    fark = np.abs(a - b).sum(2) > 60
    kutu = np.zeros(fark.shape, bool); kutu[KUTU[1]:KUTU[3], KUTU[0]:KUTU[2]] = True
    m = Image.fromarray(((fark & kutu) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(5))
    # close the holes inside the sign (where the edit happened to match): fill the box's changed area's hull row by row
    M = np.array(m) > 0
    for y in range(KUTU[1], KUTU[3]):
        xs = np.nonzero(M[y])[0]
        if len(xs) > 1: M[y, xs.min():xs.max() + 1] = True
    for x in range(KUTU[0], KUTU[2]):
        ys = np.nonzero(M[:, x])[0]
        if len(ys) > 1: M[ys.min():ys.max() + 1, x] = True
    m = Image.fromarray((M * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(4))
    out = Image.composite(tam, pl, m)
    out.save(HEDEF, 'WEBP', quality=90, method=6)
    o = Image.new('RGB', (2 * 512, 512))
    o.paste(pl.crop(KIRP), (0, 0)); o.paste(out.crop(KIRP), (512, 0))
    o.resize((768, 384)).save(os.path.join(ROOT, 'art', 'out', 'full_tabelasiz_onizleme.jpg'), quality=85)
    print('mask px', int((np.array(m) > 128).sum()))

if __name__ == '__main__':
    main()
