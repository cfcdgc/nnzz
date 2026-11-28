# Shared helpers of the Roll Model animation generators (tools/anim/semboller.py, maskot.py, top.py).
# The generators are the SOURCE of game/anim/**/*.json: edit the tables here and re-run, or edit the JSON by hand afterwards
# (then do not re-run the generator for that file).
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ANIM = os.path.join(ROOT, 'game', 'anim')
PARCA = json.load(open(os.path.join(ROOT, 'art', 'parcalar.json'), encoding='utf-8'))


def r3(v):
    return round(v + 0.0, 3)


def keys(*pairs):
    """keys((t, v), (t, v, ease), ...) -> list of keys with rounded times."""
    return [[r3(k[0]), k[1]] + ([k[2]] if len(k) > 2 else []) for k in pairs]


def shift(ks, dt):
    return [[r3(k[0] + dt)] + list(k[1:]) for k in ks]


def _inline(o):
    return json.dumps(o, ensure_ascii=False, separators=(', ', ': '))


def dump(defn, path):
    """Readable JSON: one part per line, one track per line."""
    L = ['{']
    head = [k for k in defn if k not in ('parts', 'clips', 'layers', 'states')]
    for k in head:
        L.append(' %s: %s,' % (json.dumps(k), _inline(defn[k])))
    L.append(' "parts": [')
    L += ['  ' + _inline(p) + (',' if i < len(defn['parts']) - 1 else '') for i, p in enumerate(defn['parts'])]
    L.append(' ],')
    for k in ('layers', 'states'):
        if k in defn:
            L.append(' %s: {' % json.dumps(k))
            items = list(defn[k].items())
            L += ['  %s: %s%s' % (json.dumps(n), _inline(v), ',' if i < len(items) - 1 else '') for i, (n, v) in enumerate(items)]
            L.append(' },')
    L.append(' "clips": {')
    cl = list(defn['clips'].items())
    for ci, (cn, c) in enumerate(cl):
        L.append('  %s: {' % json.dumps(cn))
        rows = []
        for k in c:
            if k == 'tracks':
                tr = list(c['tracks'].items())
                t = ['   "tracks": {']
                t += ['    %s: %s%s' % (json.dumps(pn), _inline(ch), ',' if i < len(tr) - 1 else '') for i, (pn, ch) in enumerate(tr)]
                t.append('   }')
                rows.append('\n'.join(t))
            elif k in ('build', 'events'):
                t = ['   %s: [' % json.dumps(k)]
                t += ['    ' + _inline(b) + (',' if i < len(c[k]) - 1 else '') for i, b in enumerate(c[k])]
                t.append('   ]')
                rows.append('\n'.join(t))
            else:
                rows.append('   %s: %s' % (json.dumps(k), _inline(c[k])))
        L.append(',\n'.join(rows))
        L.append('  }' + (',' if ci < len(cl) - 1 else ''))
    L.append(' }')
    L.append('}')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    txt = '\n'.join(L) + '\n'
    json.loads(txt)                                                           # must stay valid JSON
    open(path, 'w', encoding='utf-8', newline='\n').write(txt)
    return path
