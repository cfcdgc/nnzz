"""K4 defect-hunt sheets and the single control page for the chef.

python art/gen/kontrol.py   (from the game folder)
Writes art/qa/k4-sym.png, art/qa/k4-maskot.png, art/qa/k4-sahne.png (every sprite at texture size on a contrast background)
and <root>/orkestra/kanit02/AW31-sanat.jpg (one small page: game frame, cover, symbols + stone twins, mascot parts, scene pieces).
"""
import glob, json, os
from PIL import Image, ImageDraw

A = 'game/assets/art/'
KANIT = os.path.abspath(os.path.join(os.getcwd(), '..', '..', 'orkestra', 'kanit02'))


def pack(files, bg, maxw=1600, pad=8, label=True, cap=None):
    ims = []
    for f in files:
        im = Image.open(f).convert('RGBA')
        if cap and max(im.size) > cap:
            k = cap / max(im.size)
            im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        ims.append((os.path.basename(f), im))
    rows, row, x, rh = [], [], pad, 0
    for nm, im in ims:
        if x + im.width + pad > maxw and row:
            rows.append((row, rh)); row, x, rh = [], pad, 0
        row.append((nm, im, x)); x += im.width + pad; rh = max(rh, im.height + 14)
    if row:
        rows.append((row, rh))
    H = sum(r[1] + pad for r in rows) + pad
    can = Image.new('RGBA', (maxw, H), bg + (255,))
    d = ImageDraw.Draw(can)
    y = pad
    for row, rh in rows:
        for nm, im, x in row:
            can.alpha_composite(im, (x, y + 14))
            if label:
                d.text((x, y), nm[:22], fill=(255, 255, 0))
        y += rh + pad
    return can


def fit(im, w=None, h=None):
    k = min(w / im.width if w else 9e9, h / im.height if h else 9e9)
    return im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)


def main():
    os.makedirs('art/qa', exist_ok=True)
    sym = pack(sorted(glob.glob(A + 'sym/*.webp')), (2, 49, 45))
    sym.convert('RGB').save('art/qa/k4-sym.png')
    msk = pack(sorted(glob.glob(A + 'maskot/*.webp')), (120, 96, 120))
    msk.convert('RGB').save('art/qa/k4-maskot.png')
    sah = pack([A + 'logo.webp'] + sorted(glob.glob(A + 'bonus/*.webp')) + sorted(glob.glob(A + 'bg/*.webp')), (60, 70, 90), cap=420)
    sah.convert('RGB').save('art/qa/k4-sahne.png')

    # ---- control page ----
    W = 1600
    game = fit(Image.open('art/maskot-birlesik.png').convert('RGB'), w=1060)
    c34 = fit(Image.open('store/onizleme-3x4.jpg').convert('RGB'), h=game.height)
    c169 = fit(Image.open('store/onizleme-16x9.jpg').convert('RGB'), w=W - 1060 - c34.width - 24)
    row1h = game.height
    symrow = pack(sorted(glob.glob(A + 'sym/*.webp')), (2, 49, 45), maxw=W, cap=96, label=False)
    mskrow = pack([f for f in sorted(glob.glob(A + 'maskot/*.webp')) if 'Mask' not in f], (120, 96, 120), maxw=W, cap=150, label=False)
    scn = pack([A + 'logo.webp'] + sorted(glob.glob(A + 'bonus/*.webp')) + sorted(glob.glob(A + 'bg/*.webp')) + ['store/fg-3x4.png', 'store/onizleme-16x9.jpg'],
               (60, 70, 90), maxw=W, cap=150, label=False)
    H = row1h + symrow.height + mskrow.height + scn.height + 40
    page = Image.new('RGB', (W, H), (34, 34, 38))
    page.paste(game, (0, 0)); page.paste(c34, (1060 + 8, 0))
    y = row1h + 8
    for part in (symrow, mskrow, scn):
        page.paste(part.convert('RGB'), (0, y)); y += part.height + 8
    d = ImageDraw.Draw(page)
    for txt, (x, yy) in (('AW31 oyun karesi (kodla dizilim, son sanat)', (6, 4)), ('kapak 3:4 (baslik editorde)', (1068, 4)),
                         ('semboller + tas ikizler + parcalar', (6, row1h + 10)), ('maskot kesme parcalari', (6, row1h + symrow.height + 18)),
                         ('logo, bonus amblemleri, arka plan katmanlari, kapak on plani', (6, row1h + symrow.height + mskrow.height + 26))):
        d.rectangle([x - 2, yy - 2, x + 7 * len(txt), yy + 12], fill=(0, 0, 0)); d.text((x, yy), txt, fill=(255, 255, 0))
    os.makedirs(KANIT, exist_ok=True)
    out = os.path.join(KANIT, 'AW31-sanat.jpg')
    page.save(out, quality=82)
    print(out, page.size)


if __name__ == '__main__':
    main()
