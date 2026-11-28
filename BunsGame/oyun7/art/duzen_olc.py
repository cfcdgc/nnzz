# Rebuilds only the layout proof (orkestra/kanit/BG7-duzen.jpg) with the current backgrounds and measures it.
#   python art/duzen_olc.py [bg name]     (bg, bg_night, bg_suite, bg_gold; default bg -> BG7-duzen.jpg, others -> qa/tmp)
import os, sys, json, subprocess
name = sys.argv[1] if len(sys.argv) > 1 else 'bg'
sys.argv = ['kanit.py']
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kanit, assemble as A
gl, met, _ = A.glyph_set(120)
if name == 'bg':
    out = 'BG7-duzen.jpg'
    info = kanit.layout(gl, met)
    path = os.path.join(kanit.KANIT, out)
else:
    keep = kanit.KANIT
    kanit.KANIT = kanit.TMP
    info = kanit.layout(gl, met, bg_name=name, out='duzen-' + name + '.jpg')
    path = os.path.join(kanit.TMP, 'duzen-' + name + '.jpg')
    kanit.KANIT = keep
o, i = info['outer'], info['inner']
olc = os.path.normpath(os.path.join(A.ROOT, '..', '..', '..', 'orkestra', 'referans', 'bizim-fark-olcum.py'))
r = subprocess.run([sys.executable, olc, path] + [str(x) for x in o + i] + ['6', '5'], capture_output=True, text=True)
d = json.loads(r.stdout)
board_v = max(A.BOARD) / 255 * 100
d['tahta_zemin_V'] = round(board_v, 1)
d['zemin_V_bolu_tahta_zemin_V'] = round(d['zemin_V'] / board_v, 2)
print(name, json.dumps({k: d[k] for k in ('koyu_V10_pct', 'canli_pct', 'en_buyuk_ton_pay', 'ton_kutusu_5pct', 'zemin_V', 'zemin_S', 'tahta_zemin_V', 'zemin_V_bolu_tahta_zemin_V', 'V_ort', 'S_ort', 'sicak_10_50_pay')}))
if name == 'bg':
    json.dump(d, open(os.path.join(A.ART, 'kanit-olcum.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
