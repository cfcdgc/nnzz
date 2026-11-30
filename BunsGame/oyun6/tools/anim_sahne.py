"""BG6 Eye Owe You: small puppets for the living background (TASARIM 6d). Same convention as the mascot: every definition is
1280 x 720 in design-scene coordinates, (0, 0) = scene centre, so each view sits at (640, 360) at scale 1.
Texture keys = file names in game/assets/art/sahne/ (and ui/logo.webp) without the extension."""
import json, math, os

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
PJ = json.load(open(os.path.join(ROOT, 'art', 'parcalar.json'), encoding='utf-8'))
SC = {p['ad']: p for p in PJ['sahne']}
CX, CY = 640.0, 360.0
OV = [0.32, 0, 0.25, 1.35]


def r(v, n=2):
    return round(v, n)


def part(ad, **kw):
    p = SC[ad]
    d = {'name': ad, 'x': r(p['konum'][0] + p['pivot'][0] - CX), 'y': r(p['konum'][1] + p['pivot'][1] - CY), 'size': [r(p['boyut'][0], 1), r(p['boyut'][1], 1)],
         'pivot': [r(p['pivot_oran'][0], 4), r(p['pivot_oran'][1], 4)], 'z': p['z'], 'tex': ad}
    d.update(kw)
    return d


def puppet(name, parts, clips, states):
    return {'name': name, 'size': [1280, 720], 'base': [0, 360], 'fade': 0.2, 'parts': parts, 'clips': clips, 'initial': 'idle', 'states': states}


def still(p, d=4.0):
    return {'dur': d, 'loop': True, 'tracks': {p: {'alpha': [[0, 1], [d, 1]]}}}


def lamba():
    # the hanging lamp swings <= 2 degrees from its cord; a big win knocks it (decaying swing)
    idle = {'dur': 6.0, 'loop': True, 'tracks': {'lamba': {'rot': [[0, -1.6], [3.0, 1.6, 'sine'], [6.0, -1.6, 'sine']]}}}
    sars = {'dur': 1.6, 'tracks': {'lamba': {'rot': [[0, 0], [0.12, 2, 'out'], [0.42, -1.8, 'sine'], [0.74, 1.3, 'sine'], [1.06, -0.8, 'sine'], [1.36, 0.3, 'sine'], [1.6, 0, 'sine']]}}}
    return puppet('lamba', [part('lamba')], {'idle': idle, 'sars': sars}, {'idle': {}, 'sars': {'priority': 2}})


def neon():
    # the three-ball neon breathes; now and then a tube stutters (fidget); on the bonus it flashes twice
    idle = {'dur': 4.8, 'loop': True, 'tracks': {'neon': {'alpha': [[0, 1], [2.4, 0.84, 'sine'], [4.8, 1, 'sine']]}}}
    bozuk = {'dur': 0.5, 'tracks': {'neon': {'alpha': [[0, 1], [0.04, 0.35], [0.09, 1], [0.16, 1], [0.19, 0.25], [0.26, 0.9], [0.36, 0.6], [0.5, 1]]}}}
    parla = {'dur': 0.9, 'tracks': {'neon': {'sx': [[0, 1], [0.1, 1.04, 'out'], [0.3, 1], [0.45, 1.03, 'out'], [0.65, 1]], 'sy': [[0, 1], [0.1, 1.04, 'out'], [0.3, 1], [0.45, 1.03, 'out'], [0.65, 1]],
                                         'alpha': [[0, 1], [0.08, 0.3], [0.14, 1], [0.38, 0.4], [0.45, 1], [0.9, 1]]}}}
    return puppet('neon', [part('neon')], {'idle': idle, 'bozuk': bozuk, 'parla': parla},
                  {'idle': {'fidgets': [{'clip': 'bozuk', 'every': [4, 8]}]}, 'parla': {'priority': 2}})


def pervane():
    # a moth circles under the lamp on a tilted ellipse, wings beating (sy), the path is a closed loop
    p = SC['pervane']; px, py = p['konum'][0] + p['pivot'][0], p['konum'][1] + p['pivot'][1]
    cx, cy, rx, ry = 0, -16, 46, 20                        # circles under the shade, in the light cone (centred on its rest x)
    d = 3.6; n = 16; xs, ys, ws = [], [], []
    for i in range(n + 1):
        a = 2 * math.pi * i / n; t = r(d * i / n, 3)
        xs.append([t, r(cx + rx * math.cos(a)), 'lin']); ys.append([t, r(cy + ry * math.sin(a) - 6 * math.sin(2 * a)), 'lin'])
    for i in range(37):
        ws.append([r(d * i / 36, 3), 1.0 if i % 2 == 0 else 0.45, 'lin'])
    xs[0] = xs[0][:2]; ys[0] = ys[0][:2]; ws[0] = ws[0][:2]
    idle = {'dur': d, 'loop': True, 'tracks': {'pervane': {'x': xs, 'y': ys, 'sy': ws}}}
    return puppet('pervane', [part('pervane')], {'idle': idle}, {'idle': {}})


def logo():
    # the sign hangs on its chains: slow swing <= 0.8 deg; a big win jolts it
    idle = {'dur': 7.0, 'loop': True, 'tracks': {'logo': {'rot': [[0, -0.8], [3.5, 0.8, 'sine'], [7.0, -0.8, 'sine']]}}}
    sars = {'dur': 1.4, 'tracks': {'logo': {'rot': [[0, 0], [0.1, 1.6, 'out'], [0.4, -1.3, 'sine'], [0.7, 0.8, 'sine'], [1.0, -0.4, 'sine'], [1.4, 0, 'sine']],
                                            'y': [[0, 0], [0.1, -4, 'out'], [0.3, 1], [0.5, 0]]}}}
    return puppet('logo', [part('logo')], {'idle': idle, 'sars': sars}, {'idle': {}, 'sars': {'priority': 2}})


def kasa():
    # the steel safe: its door flexes 4 px on a win (bulging), harder on a big win
    idle = still('kasa_kapali')
    esne = {'dur': 0.6, 'tracks': {'kasa_kapali': {'sx': [[0, 1], [0.08, 1.025, 'out'], [0.2, 0.99], [0.34, 1.008], [0.6, 1]], 'sy': [[0, 1], [0.08, 0.985, 'out'], [0.2, 1.006], [0.6, 1]]}}}
    zorla = {'dur': 1.0, 'tracks': {'kasa_kapali': {'sx': [[0, 1], [0.06, 0.98], [0.16, 1.035, 'out'], [0.3, 0.985], [0.44, 1.015], [0.6, 0.995], [1.0, 1]],
                                                    'sy': [[0, 1], [0.06, 1.02], [0.16, 0.975, 'out'], [0.3, 1.01], [0.44, 0.995], [1.0, 1]],
                                                    'y': [[0, 0], [0.16, -3, 'out'], [0.3, 0], [0.44, -1], [0.6, 0]]}}}
    return puppet('kasa', [part('kasa_kapali')], {'idle': idle, 'esne': esne, 'zorla': zorla}, {'idle': {}, 'esne': {'priority': 2}, 'zorla': {'priority': 3}})


def yazarkasa():
    # the cash register hops when money moves; on a big win it kicks twice (the drawer flies out in the scene)
    idle = still('yazarkasa')
    zil = {'dur': 0.7, 'tracks': {'yazarkasa': {'sy': [[0, 1], [0.08, 0.94, 'out'], [0.22, 1.06, OV], [0.36, 0.98], [0.5, 1.01], [0.7, 1]],
                                                'sx': [[0, 1], [0.08, 1.04, 'out'], [0.22, 0.97, OV], [0.36, 1.01], [0.7, 1]],
                                                'y': [[0.08, 0], [0.24, -7, 'out'], [0.36, 0, 'quadIn']]}}}
    cekmece = {'dur': 1.2, 'tracks': {'yazarkasa': {'sy': [[0, 1], [0.08, 0.92, 'out'], [0.2, 1.08, OV], [0.32, 0.95], [0.44, 1.06, 'out'], [0.6, 0.98], [0.8, 1.01], [1.2, 1]],
                                                    'sx': [[0, 1], [0.08, 1.05, 'out'], [0.2, 0.96, OV], [0.32, 1.03], [0.44, 0.97], [0.6, 1.01], [1.2, 1]],
                                                    'y': [[0.08, 0], [0.22, -10, 'out'], [0.32, 0, 'quadIn'], [0.46, -6, 'out'], [0.56, 0, 'quadIn']]}},
               'events': [[0.2, 'fx', 'cekmece', {'parca': 'yazarkasa'}]]}
    return puppet('yazarkasa', [part('yazarkasa')], {'idle': idle, 'zil': zil, 'cekmece': cekmece}, {'idle': {}, 'zil': {'priority': 2}, 'cekmece': {'priority': 3}})


def fis_mili():
    # the receipt spike: the papers flutter in the fan's wind; when an I.O.U. slip is spiked it gives a little
    idle = {'dur': 2.2, 'loop': True, 'tracks': {'fis_mili': {'sx': [[0, 1], [0.5, 0.985, 'sine'], [1.1, 1.005, 'sine'], [1.6, 0.99, 'sine'], [2.2, 1, 'sine']]}}}
    saplan = {'dur': 0.45, 'tracks': {'fis_mili': {'sy': [[0, 1], [0.05, 0.9, 'out'], [0.16, 1.04], [0.28, 0.99], [0.45, 1]], 'sx': [[0, 1], [0.05, 1.06, 'out'], [0.16, 0.98], [0.45, 1]]}}}
    return puppet('fis_mili', [part('fis_mili')], {'idle': idle, 'saplan': saplan}, {'idle': {}, 'saplan': {'priority': 2}})


def build():
    return {'lamba': lamba(), 'neon': neon(), 'pervane': pervane(), 'logo': logo(), 'kasa': kasa(), 'yazarkasa': yazarkasa(), 'fis_mili': fis_mili()}
