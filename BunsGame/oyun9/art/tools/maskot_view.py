import sys, os
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import maskot as M
parts = M.load_parts()
H = 560
def onbg(im, col=(70, 70, 82, 255)):
    im = im.resize((round(im.width * H / im.height), H), Image.LANCZOS); bg = Image.new('RGBA', im.size, col); bg.alpha_composite(im); return bg
ref = Image.open(os.path.join(M.ART, 'gen', 'raw', 'maskot_v1.png')).convert('RGBA'); ref = ref.crop(ref.getbbox())
panels = [onbg(ref), onbg(M.render(parts)[0]),
          onbg(M.render(parts, pose={'armL': -25, 'handL': 12, 'armR': 18, 'handR': -10, 'head': -9, 'tail1': 6, 'tail2': -10, 'tail3': 14, 'torso': -6, 'ponytail': -12})[0]),
          onbg(M.render(parts, show_aux=('lidL', 'lidR', 'mouth_laugh'), pose={'armL': -60, 'armR': -25, 'head': 7})[0], (235, 235, 240, 255))]
W = sum(p.width for p in panels) + 10 * 3
s = Image.new('RGB', (W, H), (20, 20, 20)); x = 0
for p in panels: s.paste(p.convert('RGB'), (x, 0)); x += p.width + 10
s.save(sys.argv[1], quality=85); print(s.size)
