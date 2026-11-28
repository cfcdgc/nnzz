# K6 side-by-side (3yildiz-oyun-kitabi.md): our idle + drink frames next to two 3-star Paperclip references
# (Deal with the Devil 5x5, Kraken Slayer 6x5), with the numbers of orkestra/referans/bizim-fark-olcum.py.
#   python tools/k6-kiyas.py  -> <root>/orkestra/kanit27/BG22-k6-kiyas.jpg + qa/kanit/k6-olcum.json
# Boxes in 1280x720 px come from SahneOyun.kutu() (qa/kanit/k6-kutu.json, written by the evidence run).
import json, os, sys
from PIL import Image, ImageDraw
import importlib.util

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
KOK = os.path.normpath(os.path.join(ROOT, '..', '..', '..'))
KANIT = os.path.join(KOK, 'orkestra', 'kanit27')
OLC = os.path.join(KOK, 'orkestra', 'referans', 'bizim-fark-olcum.py')
REF = os.path.join(KOK, 'referans-gorseller')
spec = importlib.util.spec_from_file_location('bfo', OLC); bfo = importlib.util.module_from_spec(spec); spec.loader.exec_module(bfo)

k = json.load(open(os.path.join(ROOT, 'qa', 'kanit', 'k6-kutu.json')))
c, t = k['cerceve'], k['tahta']
o = [round(c['x']), round(c['y']), round(c['x'] + c['w']), round(c['y'] + c['h'])]
i = [round(t['x']), round(t['y']), round(t['x'] + t['w']), round(t['y'] + t['h'])]
kareler = [('BG22 bosta', os.path.join(KANIT, 'BG22-bosta.jpg'), o, i, 5, 4),
           ('BG22 icme', os.path.join(KANIT, 'BG22-icme.jpg'), o, i, 5, 4),
           ('Paperclip Deal with the Devil', os.path.join(REF, 'paperclip-deal-with-the-devil.jpg'), (333, 40, 919, 614), (379, 62, 899, 608), 5, 5),
           ('Paperclip Kraken Slayer', os.path.join(REF, 'paperclip-kraken-slayer.jpg'), (331, 35, 947, 604), (348, 109, 930, 598), 6, 5)]
sonuc = {}
for ad, f, oo, ii, cc, rr in kareler:
    sonuc[ad] = bfo.measure(bfo.load(f), oo, ii, cc, rr)
json.dump(sonuc, open(os.path.join(ROOT, 'qa', 'kanit', 'k6-olcum.json'), 'w'), indent=1)

W = 500; H = round(W * 9 / 16); PAD = 150
cv = Image.new('RGB', (W * 4, H + PAD), (24, 20, 30)); d = ImageDraw.Draw(cv)
for n, (ad, f, *_) in enumerate(kareler):
    cv.paste(Image.open(f).convert('RGB').resize((W, H), Image.LANCZOS), (n * W, 0))
    m = sonuc[ad]
    satir = [ad, 'tahta yuk %s%%  gen %s%%  hucre %s' % (m['tahta_yuk'], m['tahta_gen'], m['hucre_px']),
             'koyu %s%%  canli %s%%  tek ton %s%%' % (m['koyu_V10_pct'], m['canli_pct'], m['en_buyuk_ton_pay']),
             'zemin V %s / tahta V %s  ayrinti %s' % (m['zemin_V'], m['tahta_V'], m.get('ayrinti_orani', m.get('zemin_ayrinti_orani', '-')))]
    for j, s in enumerate(satir):
        d.text((n * W + 8, H + 8 + j * 30), s, fill=(255, 240, 200) if j == 0 else (210, 210, 220))
out = os.path.join(KANIT, 'BG22-k6-kiyas.jpg'); cv.save(out, quality=85)
print(out)
print(json.dumps({a: {kk: v.get(kk) for kk in ('tahta_yuk', 'tahta_gen', 'hucre_px', 'koyu_V10_pct', 'canli_pct', 'en_buyuk_ton_pay', 'ton_kutusu_5pct', 'zemin_V', 'tahta_V')} for a, v in sonuc.items()}, indent=0))
