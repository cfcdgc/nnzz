# K6 side-by-side (3yildiz-oyun-kitabi.md): our idle + big-win frames next to two 3-star references of the same family
# (cluster / tumble: Paperclip Kraken Slayer 6x5, Paperclip Midas Squares 7x7), with the bizim-fark-olcum.py numbers.
#   python tools/k6-kiyas.py   -> <root>/orkestra/kanit/BG7-k6-kiyas.jpg (2000 px wide) + qa/kanit/k6-olcum.json
import json, os, subprocess, sys
from PIL import Image, ImageDraw

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
KOK = os.path.normpath(os.path.join(ROOT, '..', '..', '..'))
KANIT = os.path.join(KOK, 'orkestra', 'kanit')
OLC = os.path.join(KOK, 'orkestra', 'referans', 'bizim-fark-olcum.py')
REF = os.path.join(KOK, 'referans-gorseller')
sys.path.insert(0, os.path.dirname(OLC))
import importlib.util
spec = importlib.util.spec_from_file_location('bfo', OLC); bfo = importlib.util.module_from_spec(spec); spec.loader.exec_module(bfo)

# boxes in 1280x720 px: outer = billboard frame (tahta), inner = the symbol grid (izgara); from SahneOyun.kutu() at 1280x720
kutu = json.load(open(os.path.join(ROOT, 'qa', 'kanit', 'k6-kutu.json')))
o = [round(kutu['tahta'][k]) for k in ('x0', 'y0', 'x1', 'y1')]
i = [round(kutu['izgara'][k]) for k in ('x0', 'y0', 'x1', 'y1')]
kareler = [('BG7 bosta', os.path.join(KANIT, 'BG7-oyun-bosta.jpg'), o, i, 6, 5),
           ('BG7 buyuk kazanc', os.path.join(KANIT, 'BG7-oyun-buyuk-kazanc.jpg'), o, i, 6, 5),
           ('Paperclip Kraken Slayer', os.path.join(REF, 'paperclip-kraken-slayer.jpg'), (331, 35, 947, 604), (348, 109, 930, 598), 6, 5),
           ('Paperclip Midas Squares', os.path.join(REF, 'paperclip-midas-squares.jpg'), (363, 65, 914, 620), (386, 91, 891, 581), 7, 7)]
sonuc = {}
for ad, f, oo, ii, c, r in kareler:
    sonuc[ad] = bfo.measure(bfo.load(f), oo, ii, c, r)
json.dump(sonuc, open(os.path.join(ROOT, 'qa', 'kanit', 'k6-olcum.json'), 'w'), indent=1)

W = 500; H = round(W * 9 / 16); PAD = 150
cv = Image.new('RGB', (W * 4, H + PAD), (24, 20, 30)); d = ImageDraw.Draw(cv)
for n, (ad, f, *_ ) in enumerate(kareler):
    cv.paste(Image.open(f).convert('RGB').resize((W, H), Image.LANCZOS), (n * W, 0))
    m = sonuc[ad]
    satir = [ad, 'tahta yuk %s%%  gen %s%%  hucre %s' % (m['tahta_yuk'], m['tahta_gen'], m['hucre_px']),
             'koyu %s%%  canli %s%%  tek ton %s%%' % (m['koyu_V10_pct'], m['canli_pct'], m['en_buyuk_ton_pay']),
             'zemin V %s / tahta V %s' % (m['zemin_V'], m['tahta_V'])]
    for k, s in enumerate(satir):
        d.text((n * W + 8, H + 8 + k * 30), s, fill=(255, 240, 200) if k == 0 else (210, 210, 220))
out = os.path.join(KANIT, 'BG7-k6-kiyas.jpg'); cv.save(out, quality=85)
print(out); print(json.dumps({k: {kk: v[kk] for kk in ('tahta_yuk', 'tahta_gen', 'hucre_px', 'koyu_V10_pct', 'canli_pct', 'en_buyuk_ton_pay', 'zemin_V', 'tahta_V')} for k, v in sonuc.items()}, indent=0))
