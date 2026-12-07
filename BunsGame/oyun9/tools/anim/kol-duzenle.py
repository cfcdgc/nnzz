# -*- coding: utf-8 -*-
"""kol-duzenle.py (6 Dec 2026, owner: "sen bana sürükle bırak gibi bir şey yapamıyor musun"): a one-file drag-and-drop page
   where the owner moves and turns the genie's arms, hands and scroll himself (phone or desktop) and copies the numbers back.
   python tools/anim/kol-duzenle.py  ->  qa/kol-duzenle.html   (parts embedded as data URIs; same world transform as poz-bak.py)"""
import base64, json, os
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ART = os.path.join(ROOT, 'game', 'assets', 'art')
P = json.load(open(os.path.join(ART, 'maskot', 'parcalar.json'), encoding='utf-8'))['parts']
parts = []
for p in P:
    if p.get('aux'): continue
    b = base64.b64encode(open(os.path.join(ART, p['file']), 'rb').read()).decode()
    parts.append({k: p.get(k, 0) for k in ('name', 'parent', 'x', 'y', 'rot', 'z', 'pivot', 'size')} | {'src': 'data:image/webp;base64,' + b})
html = open(os.path.join(os.path.dirname(__file__), 'kol-duzenle.sablon.html'), encoding='utf-8').read()
html = html.replace('/*PARTS*/[]', json.dumps(parts))
out = os.path.join(ROOT, 'qa', 'kol-duzenle.html')
open(out, 'w', encoding='utf-8').write(html); print(out, round(len(html) / 1024), 'KB')
