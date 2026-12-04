"""Passive sun disk: carved jade sun stone (3 Dec 2026 audits: first the black ringed disk read as a record / black hole, then the
   recoloured rings read as a blank millstone). The painted sun stone (art/gen/raw/disk_gunes_tasi_v1.png: sun face, Nahui Ollin
   sign, twenty day-sign glyphs, ray ring, feather band) is set inside the gold rim and spikes of the closed disk (disk_kapali).
   Output: game/assets/art/disk/disk_tas.webp (same size as the other disk layers)."""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
K = os.path.dirname(__file__)
D = os.path.join(K, '..', 'game', 'assets', 'art', 'disk')
kapali = Image.open(os.path.join(D, 'disk_kapali.webp')).convert('RGBA')
W, H = kapali.size
TAS_R = 0.785                                   # the stone's radius as a share of the canvas half width (inside the gold rim)
d = int(round(W * TAS_R))
tas = Image.open(os.path.join(K, 'gen', 'raw', 'disk_gunes_tasi_v1.png')).convert('RGBA').resize((d, d), Image.LANCZOS)
tas = ImageEnhance.Brightness(tas).enhance(0.92)            # resting state: a touch dimmer than the lit disk
m = Image.new('L', (d * 4, d * 4), 0); ImageDraw.Draw(m).ellipse([6, 6, d * 4 - 6, d * 4 - 6], fill=255)
m = m.resize((d, d), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.6))
a = tas.split()[3]; tas.putalpha(Image.fromarray(__import__('numpy').minimum(__import__('numpy').array(a), __import__('numpy').array(m))))
out = kapali.copy(); out.alpha_composite(tas, ((W - d) // 2, (H - d) // 2))
out.save(os.path.join(D, 'disk_tas.webp'), quality=92)
print('disk_tas.webp', out.size, 'stone d', d)
