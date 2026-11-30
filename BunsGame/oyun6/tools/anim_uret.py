"""BG6 Eye Owe You: writes the puppet definitions the scene loads.
     python tools/anim_uret.py [semboller] [maskot] [sahne]     (no argument = all)
   -> game/anim/semboller/<id>.json, game/anim/maskot*.json, game/anim/sahne/*.json
   Rest poses are read from art/parcalar.json (rerun this after an art rebuild); clips are authored in anim_semboller.py,
   anim_maskot.py and anim_sahne.py. Then audit:  node <kits>/sahne/kanit/klip-denetim.js game/anim/semboller/*.json game/anim/maskot*.json"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); OUT = os.path.join(ROOT, 'game', 'anim')
sys.path.insert(0, HERE)


def compact(o, ind=0):
    """JSON with one part / one clip per line: readable diffs, still small"""
    sp = ' ' * ind
    if isinstance(o, dict) and ind < 4 and any(isinstance(v, (dict, list)) for v in o.values()):
        rows = []
        for k, v in o.items():
            if k in ('parts',) and isinstance(v, list):
                rows.append(sp + ' ' + json.dumps(k) + ': [\n' + ',\n'.join(sp + '   ' + json.dumps(p, ensure_ascii=False) for p in v) + '\n' + sp + ' ]')
            elif isinstance(v, dict) and k in ('clips', 'layers', 'states', 'tracks'):
                rows.append(sp + ' ' + json.dumps(k) + ': ' + compact(v, ind + 2).lstrip())
            else:
                rows.append(sp + ' ' + json.dumps(k) + ': ' + (compact(v, ind + 2).lstrip() if isinstance(v, dict) and ind < 2 and k not in ('yazi', 'sahne') else json.dumps(v, ensure_ascii=False)))
        return sp + '{\n' + ',\n'.join(rows) + '\n' + sp + '}'
    return sp + json.dumps(o, ensure_ascii=False)


def write(rel, d):
    p = os.path.join(OUT, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    s = compact(d) + '\n'; json.loads(s)
    open(p, 'w', encoding='utf-8', newline='\n').write(s)
    return p


def main():
    what = sys.argv[1:] or ['semboller', 'maskot', 'sahne']
    n = 0
    if 'semboller' in what:
        import anim_semboller as A
        for sid, fn in A.ALL.items():
            write('semboller/%s.json' % sid, fn()); n += 1
    if 'maskot' in what:
        import anim_maskot as M
        for name, d in M.build().items():
            write(name + '.json', d); n += 1
    if 'sahne' in what and os.path.exists(os.path.join(HERE, 'anim_sahne.py')):
        import anim_sahne as Sc
        for name, d in Sc.build().items():
            write('sahne/' + name + '.json', d); n += 1
    print(n, 'definitions ->', OUT)


main()
