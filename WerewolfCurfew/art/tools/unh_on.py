"""AW27 Unhinged plate: the inn's front as its own layer, so the blood moon rises BEHIND the house (3 Dec, visual audit 2 Y2: the
moon sprite was drawn over the plate and covered the eaves, the sign's bracket, the upper window and the arch stones).
No new painting: the front layer is the plate's own pixels inside the house's silhouette (the roof line traced on the plate) plus
the iron bracket, its chains and the sign (keyed out of the red sky by colour inside their box). The game draws
plate -> glow -> moon -> this layer -> werewolf / door pieces.
  game/assets/art/giris/bg_unh.webp -> game/assets/art/giris/unh_on.webp + unh_on.json ({ "px": 1.2, "x": .., "y": .. } plate px)
python art/tools/unh_on.py      (preview: art/out/unh_on_onizleme.jpg, the moon at its 16:9 and 9:16 places)
"""
import json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
GIR = os.path.join(ROOT, 'game', 'assets', 'art', 'giris')
PX = 1.2
# the roof line of the inn (plate px, 1536 x 864), left eave -> gable -> chimney -> right eave, then down to the bottom
EV = [(196, 226), (222, 200), (300, 172), (400, 132), (480, 112), (575, 92), (590, 78), (775, -6), (975, 70), (1070, 104),
      (1268, 104), (1270, 20), (1392, 16), (1394, 110), (1456, 170), (1488, 236), (1536, 240), (1536, 864), (196, 864)]
KUTU = (36, 228, 246, 500)   # the bracket, the chains and the sign hang inside this box (left of the house wall)

def main():
    pl = Image.open(os.path.join(GIR, 'bg_unh.webp')).convert('RGBA'); W, H = pl.size
    a = np.array(pl.convert('RGB')).astype(int)
    m = Image.new('L', (W, H)); ImageDraw.Draw(m).polygon(EV, fill=255)
    ev = np.array(m) > 0
    # along the roof line (a 10 px band) the sky is taken back pixel by pixel: the bright red sky with almost no green
    band = np.array(m.filter(ImageFilter.MaxFilter(21))) > 0
    band &= ~(np.array(m.filter(ImageFilter.MinFilter(21))) > 0)
    gok = (a[:, :, 0] >= 92) & (a[:, :, 1] <= 6)
    ev &= ~(band & gok)
    ev |= band & ~gok & (np.array(m.filter(ImageFilter.MaxFilter(9))) > 0)
    # the bracket, chains and sign: everything in their box that is not that sky
    x0, y0, x1, y1 = KUTU; kutu = np.zeros((H, W), bool); kutu[y0:y1, x0:x1] = True
    tabela = kutu & ~gok
    on = ev | tabela
    on = np.array(Image.fromarray((on * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(0.8)))
    A = np.array(pl); A[:, :, 3] = np.minimum(A[:, :, 3], on)
    im = Image.fromarray(A); bb = im.getchannel('A').getbbox()
    im = im.crop(bb); im.save(os.path.join(GIR, 'unh_on.webp'), 'WEBP', quality=90, method=6)
    json.dump({'px': PX, 'x': bb[0], 'y': bb[1]}, open(os.path.join(GIR, 'unh_on.json'), 'w'))
    # preview: the moon (fx/moon_p5_blood, 200 design wide) at its 16:9 place (220, 118) and 9:16 place (569, 118), risen and rising
    ay = Image.open(os.path.join(ROOT, 'game', 'assets', 'art', 'fx', 'moon_p5_blood.webp')).convert('RGBA')
    ay = ay.resize((240, round(ay.height * 240 / ay.width)))
    kare = []
    for mx in (220, 569):
        for dy in (0, 90):
            p = pl.copy(); p.alpha_composite(ay, (round(mx * PX - ay.width / 2), round((118 + dy) * PX - ay.height / 2)))
            p.alpha_composite(im, bb[:2]); kare.append(p.convert('RGB').crop((0, 0, 1000, 620)).resize((500, 310)))
    s = Image.new('RGB', (1000, 620))
    for i, k in enumerate(kare): s.paste(k, ((i % 2) * 500, (i // 2) * 310))
    s.save(os.path.join(ROOT, 'art', 'out', 'unh_on_onizleme.jpg'), quality=85)
    print('unh_on', bb, im.size)

if __name__ == '__main__':
    main()
