"""The wall plates and the near props a little more saturated in the game than in art/out (no new generation).
   python tools/sahne_doygun.py
Why (karar: ajan, 27 Nov): on the game screen one hue (blood red: coins, the vault's gasket, wings, logo) took 53 % of the
vivid pixels (rule <= 40 %) and vivid pixels were 10.3 % (>= 12 %). The cyan tiles were pale (wall saturation 25; the Paperclip
references 60). Measured in the game (orkestra/referans/bizim-fark-olcum.py on the idle frame): x2.0 -> 47 %; x3.2 -> 40-41 %;
x3.8 -> one-hue share 38 %, vivid 17.3 %, wall saturation 45.6, wall still brighter than the board (V 79 / 36).
The red gasket (the art's identity, K2 accepted) is kept."""
from pathlib import Path
from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parent.parent
SRC, DST = ROOT / 'art' / 'out' / 'sahne', ROOT / 'game' / 'assets' / 'art' / 'sahne'
for name, k in [('bg_land', 3.8), ('bg_port', 3.8), ('door', 2.4), ('teller_window', 2.0)]:
    im = Image.open(SRC / (name + '.webp')).convert('RGBA')
    rgb = ImageEnhance.Color(im.convert('RGB')).enhance(k).convert('RGBA'); rgb.putalpha(im.getchannel('A'))
    rgb.save(DST / (name + '.webp'), quality=86, method=6)
    print(name, k, rgb.size)
