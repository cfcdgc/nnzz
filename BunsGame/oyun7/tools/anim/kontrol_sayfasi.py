# Joins the klip-serit.js strips (qa/serit/*.png, real textures, headless browser) into the proof pages:
#   python tools/anim/kontrol_sayfasi.py  -> <orkestra>/kanit/BG7-klipler.jpg (one row per symbol: 10 frames of `win`, <= 1800 px wide)
#                                            <orkestra>/kanit/BG7-maskot-durumlar.jpg (8 frames per state, in-game size, no downscale)
import os, glob
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SER = os.path.join(ROOT, 'qa', 'serit')
KANIT = os.path.normpath(os.path.join(ROOT, '..', '..', '..', 'orkestra', 'kanit'))
MASKOT = 'bosta_0,spin_0,yakala_0,buyu_0,gec_1,it_1,kayip_0,kayip_b_0,bekle_0,kazanc_0,buyuk_1,bonus_0,gece_1,suite_1,altin_1,yenile_1,dokun_0,iterek_1'.split(',')
TOP = 'buyu,kulce,yapis_U,don,carp,patla,dogus,geri'.split(',')
TABELA = ['carp', 'bitis']
IDS = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1', 'W', 'S', 'N']


def stack(rows, width=None, bg=(24, 26, 34)):
    if width:
        rows = [r.resize((width, round(r.height * width / r.width)), Image.LANCZOS) if r.width != width else r for r in rows]
    W = max(r.width for r in rows)
    cv = Image.new('RGB', (W, sum(r.height for r in rows)), bg)
    y = 0
    for r in rows:
        cv.paste(r.convert('RGB'), (0, y)); y += r.height
    return cv


def head(text, w, h=26):
    im = Image.new('RGB', (w, h), (60, 46, 90))
    ImageDraw.Draw(im).text((8, 7), text, fill=(255, 236, 140))
    return im


if __name__ == '__main__':
    rows = [Image.open(os.path.join(SER, s + '-win.png')) for s in IDS]
    w = min(1800, rows[0].width)
    page = stack([head('BG7 Roll Model - win clip of every symbol, 10 frames, klip-serit.js (real atlas textures), cell 150 px shown at %d%%' % round(w / rows[0].width * 100), w)] + rows, width=w)
    page.save(os.path.join(KANIT, 'BG7-klipler.jpg'), quality=88)
    print('BG7-klipler.jpg', page.size)
    order = ['maskot-' + c for c in MASKOT] + ['top-' + c for c in TOP] + ['tabela-' + c for c in TABELA]
    parts = [Image.open(os.path.join(SER, f + '.png')) for f in order]
    W = max(p.width for p in parts)
    page = stack([head('BG7 beetle (maskot.json) states, 8 frames each at in-game size (box 235 px = 620 units x 0.3785); then ball (maskot_top, ball 97 px = size 6; plate number is scene code) and sign (maskot_tabela, 158 px)', W)] + parts)
    page.save(os.path.join(KANIT, 'BG7-maskot-durumlar.jpg'), quality=88)
    print('BG7-maskot-durumlar.jpg', page.size)
