"""Referans kesitleri (karaktersiz) - python art/gen/hazirla_ref.py"""
import os
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(H, '..', '..')
k2 = Image.open(os.path.join(G, 'K2-stil-karesi.jpg')).convert('RGB')
W, Hh = k2.size
k2.crop((0, 0, 360, 200)).resize((720, 400), Image.LANCZOS).save(os.path.join(H, 'ref', 'logo.png'))
# oda: sol pencere+radyator ve sag kenar (casus ve bebekler yok)
L = k2.crop((330, 0, 560, 270)); R = k2.crop((1010, 0, 1280, 270))
o = Image.new('RGB', (L.width + R.width, L.height)); o.paste(L, (0, 0)); o.paste(R, (L.width, 0)); o.save(os.path.join(H, 'ref', 'oda.png'))
k2.crop((0, 560, 1280, 720)).save(os.path.join(H, 'ref', 'masa.png'))
nb = Image.open(os.path.join(H, 'raw', 'nesne_bebek.png')).convert('RGBA')
bg = Image.new('RGBA', nb.size, (128, 128, 128, 255)); bg.alpha_composite(nb)
bg.convert('RGB').crop((0, 0, 1536, 560)).save(os.path.join(H, 'ref', 'bebek.png'))
bg.convert('RGB').save(os.path.join(H, 'ref', 'bebek_tum.png'))
nc = Image.open(os.path.join(H, 'raw', 'nesne_casus.png')).convert('RGBA')
bg = Image.new('RGBA', nc.size, (128, 128, 128, 255)); bg.alpha_composite(nc); bg.convert('RGB').save(os.path.join(H, 'ref', 'casus.png'))
print('ok')
