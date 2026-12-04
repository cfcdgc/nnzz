"""Mock of the landscape composition (1280 x 720 design px) for previews: background, dark board floor, the hamper frame pieces,
the lid tag and the logo. Geometry = game/sahne-oyun.js (CER)."""
import os
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); CUT = os.path.join(HERE, 'cut')
CER = dict(x0=290, x1=990, top=30, rimH=93, gx=332, gy=118, cell=77, cols=8, rows=6, wallW=50, botH=48)
def L(sheet, n): return Image.open(os.path.join(CUT, sheet, n + '.png')).convert('RGBA')
def fit(im, w, h): return im.resize((max(1, int(w)), max(1, int(h))), Image.LANCZOS)
def zemin():
    bg = Image.open(os.path.join(HERE, 'gen', 'raw', 'son_arkaplan.png')).convert('RGBA').resize((1280, 720), Image.LANCZOS)
    c = CER; gw, gh = c['cols'] * c['cell'], c['rows'] * c['cell']
    floor = Image.new('RGBA', (gw + 20, gh + 10), (26, 16, 18, 255)); bg.alpha_composite(floor, (c['gx'] - 10, c['gy']))
    return bg
def cerceve(can):
    c = CER; gh = c['rows'] * c['cell']; gy1 = c['gy'] + gh
    W = c['x1'] - c['x0']
    for side, x in (('wallL', c['x0']), ('wallR', c['x1'] - c['wallW'])):
        can.alpha_composite(fit(L('son_cerceve', side), c['wallW'], gy1 - c['top'] - 40), (x, c['top'] + 40))
    can.alpha_composite(fit(L('son_cerceve', 'bottom'), W, c['botH']), (c['x0'], gy1 - 4))
    rim = L('son_cerceve', 'rim'); can.alpha_composite(fit(rim, W, c['rimH']), (c['x0'], c['top']))
    for side, x in (('cornerL', c['x0'] - 14), ('cornerR', c['x1'] - 62)):
        can.alpha_composite(fit(L('son_cerceve', side), 76, 70), (x, c['top'] + 8))
    tag = L('son_cerceve', 'tag'); can.alpha_composite(fit(tag, 150, 150 * tag.height / tag.width), (640 - 75, c['top'] - 12))
    logo = L('son_cerceve', 'logo'); can.alpha_composite(fit(logo, 256, 256 * logo.height / logo.width), (16, 14))
    return can
