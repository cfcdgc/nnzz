# -*- coding: utf-8 -*-
"""poz-bak.py: the genie's rest pose drawn from parcalar.json (rigid parts, z order), full size, on a contrast ground.
   python tools/anim/poz-bak.py [--cikti out.png] [--parca armR:+10,handR:-5] [--sinir]
   --parca  extra rotation (deg, + clockwise) per part, propagated to its children (to look at arm poses)
   --yer    armL:34.5:200 new attach point; --z contract:6.5 new draw order
   --sinir  draws each part's outline in its own colour (where a part ends under another one)"""
import json, math, os, sys
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ART = os.path.join(ROOT, 'game', 'assets', 'art')
_args = __import__('sys').argv[1:]
P = json.load(open(_args[_args.index('--dosya') + 1] if '--dosya' in _args else os.path.join(ART, 'maskot', 'parcalar.json'), encoding='utf-8'))['parts']
by = {p['name']: p for p in P}
args = sys.argv[1:]
out = args[args.index('--cikti') + 1] if '--cikti' in args else os.path.join(ROOT, 'qa', 'poz-bak.png')
extra = {}
if '--parca' in args:
    for kv in args[args.index('--parca') + 1].split(','):
        k, v = kv.split(':'); extra[k] = float(v)

if '--yer' in args:   # --yer armL:34.5:200,contract:59:52  (attach point in the parent texture px)
    for kv in args[args.index('--yer') + 1].split(','):
        k, x, y = kv.split(':'); by[k]['x'] = float(x); by[k]['y'] = float(y)
if '--z' in args:     # --z contract:6.5
    for kv in args[args.index('--z') + 1].split(','):
        k, v = kv.split(':'); by[k]['z'] = float(v)

def world(name):
    """pivot world position and world angle (deg) of a part, built from the parent chain (x,y in parent texture px)."""
    p = by[name]
    if p['parent'] is None:
        return 0.0, 0.0, p['rot'] + extra.get(name, 0)
    px, py, pa = world(p['parent']); par = by[p['parent']]
    dx = p['x'] - par['pivot'][0] * par['size'][0]; dy = p['y'] - par['pivot'][1] * par['size'][1]
    r = math.radians(pa); wx = px + dx * math.cos(r) - dy * math.sin(r); wy = py + dx * math.sin(r) + dy * math.cos(r)
    return wx, wy, pa + p['rot'] + extra.get(name, 0)

W, H = 1100, 1200; O = (620, 700)
img = Image.new('RGBA', (W, H), (70, 190, 190, 255))
cols = {'armL': (255, 0, 0), 'armR': (255, 0, 0), 'handL': (0, 0, 255), 'handR': (0, 0, 255), 'contract': (255, 255, 0), 'torso': (0, 255, 0)}
lines = []
for p in sorted(P, key=lambda q: q['z']):
    if p.get('aux') and p['name'] not in ('lidL', 'lidR'):
        if p['name'] != 'mouth_grin': continue
    if p.get('aux'): continue
    t = Image.open(os.path.join(ART, p['file'])).convert('RGBA')
    wx, wy, wa = world(p['name'])
    pvx, pvy = p['pivot'][0] * t.width, p['pivot'][1] * t.height
    big = Image.new('RGBA', (t.width * 3, t.height * 3)); cx, cy = t.width * 1.5, t.height * 1.5
    big.alpha_composite(t, (int(cx - pvx), int(cy - pvy)))
    rot = big.rotate(-wa, resample=Image.BICUBIC, center=(cx, cy))
    img.alpha_composite(rot, (int(O[0] + wx - cx), int(O[1] + wy - cy)))
    if '--sinir' in args and p['name'] in cols:
        a = rot.split()[3].point(lambda v: 255 if v > 40 else 0); e = a.filter(__import__('PIL.ImageFilter', fromlist=['x']).FIND_EDGES)
        lines.append((e, (int(O[0] + wx - cx), int(O[1] + wy - cy)), cols[p['name']]))
for e, pos, c in lines:
    layer = Image.new('RGBA', e.size, c + (255,)); img.paste(layer, pos, e)
img.convert('RGB').save(out); print(out)
