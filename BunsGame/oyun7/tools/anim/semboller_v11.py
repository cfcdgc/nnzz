# Roll Model v1.1.0 (27 Nov 2026): the four new high symbols (gas pump, cowboy cactus, pink Cadillac, ruby scarab).
# Imported by semboller.py (which keeps the letters, WILD, BONUS and the nugget). Same units and helpers.
from ortak import keys


def build_highs(DEFS, part, aux, shimmer, sq, merge, base, BEZ, backlight, burst):
    # -------------------------------------------------------------------------------------------- H4 gas pump: it pumps gold
    # Land: the tall pump lands heavy and rocks on its base. Win: it gulps twice (squash-squash, the anticipation), stretches up
    # and a crown of molten gold bursts out of the nozzle with coins; the globe flashes; the splash falls back, the pump wobbles.
    b = part('H4', 'body', z=2)
    spl = part('H4', 'splash', z=4)
    P = [aux('dustL', 'dust', [84, 74], -70, 110, z=0), aux('dustR', 'dust', [84, 74], 70, 110, z=0), b, spl, shimmer('body', b['size'][1], w=46, rot=20),
         aux('spark', 'sparkle_gold', [62, 68], 0, -104, blend='add'), backlight('#ffb36a', (240, 250))]
    DEFS['H4'] = base('H4', P, {
        'land': dict(dur=0.46, tracks={'$root': sq((0, 1.07), (0.05, 0.82, 'out'), (0.14, 1.09), (0.23, 0.94), (0.31, 1.04), (0.39, 0.985), (0.46, 1), k=0.35)},
                     build=[['puff', dict(part='dustL', at=0.04, dur=0.3, rise=4, drift=-16, **{'from': 0.4, 'to': 1.0}, peak=0.5)],
                            ['puff', dict(part='dustR', at=0.04, dur=0.3, rise=4, drift=16, **{'from': 0.4, 'to': 1.0}, peak=0.5)]],
                     events=[[0, 'fx', 'ses', {'ad': 'land_high', 'not': 'scene: at most once per column'}]]),
        'idle': dict(dur=3.8, loop=True, tracks={'$root': sq((0, 1), (2.2, 1), (2.32, 0.95, 'out'), (2.46, 1.03), (2.6, 0.985), (2.74, 1), (3.8, 1), k=0.6)},
                     build=[['glint', dict(part='spark', at=0.9, dur=0.4, scale=0.9, spin=40)], ['shimmerSweep', dict(at=2.5, dur=0.6, peak=0.45)]]),
        'win': dict(dur=1.24, tracks={
            '$root': merge(sq((0, 1), (0.1, 0.9, 'out'), (0.18, 1.0), (0.26, 0.86, 'out'), (0.42, 1.14, BEZ), (0.58, 1.03), (0.74, 1.06), (0.88, 0.95, 'quadIn'), (1.0, 1.02), (1.12, 1), k=0.6),
                           dict(y=keys((0.26, 0), (0.46, -16, 'quadOut'), (0.7, -10), (0.88, 0, 'quadIn')))),
            'splash': dict(alpha=keys((0.34, 0), (0.38, 1, 'out'), (0.78, 1), (0.96, 0, 'sine')),
                           sx=keys((0.34, 0.3), (0.52, 1.1, BEZ), (0.7, 1.0), (0.96, 0.7, 'quadIn')), sy=keys((0.34, 0.2), (0.52, 1.15, BEZ), (0.7, 1.0), (0.96, 0.5, 'quadIn')),
                           y=keys((0.34, 10), (0.52, -6, 'out'), (0.96, 18, 'quadIn'))),
            'glow': burst(0.42, 0.85, 1.38, 0.46)},
            build=[['tintFlash', dict(part='body', at=0.42, dur=0.3, color='#fff0b0')], ['glint', dict(part='spark', at=0.44, dur=0.34, scale=1.35, spin=70)],
                   ['shimmerSweep', dict(at=0.56, dur=0.36, peak=0.85)], ['jiggle', dict(at=0.88, dur=0.34, amount=0.05, waves=3)]],
            events=[[0.1, 'fx', 'ses', {'ad': 'win_pump', 'not': 'scene: once per cluster at this frame'}], [0.4, 'fx', 'para', {'part': 'body', 'x': 40, 'y': -110, 'adet': 4}],
                    [0.42, 'fx', 'kivilcim', {'part': 'body', 'x': 0, 'y': -200, 'adet': 6}]]),
    })

    # -------------------------------------------------------------------------------------------- H3 cowboy cactus: hat trick
    # Land: the cactus lands, the hat lands a beat later (follow-through). Win: he crouches (flex), springs up, the hat is tossed
    # high, he pumps his arms twice like a strongman (horizontal swell), the hat drops back on his head and squashes.
    bo = part('H3', 'body', z=2)
    ht = part('H3', 'hat', z=4)
    P = [aux('dustL', 'dust', [84, 74], -76, 104, z=0), aux('dustR', 'dust', [84, 74], 76, 104, z=0), bo, ht, shimmer('body', 120, w=46, rot=18, y=-60),
         aux('tooth', 'sparkle', [46, 48], 4, -4, z=6, blend='add'), backlight('#8dffa8', (240, 250))]
    DEFS['H3'] = base('H3', P, {
        'land': dict(dur=0.5, tracks={'body': sq((0, 1.03), (0.07, 0.88, 'out'), (0.2, 1.05), (0.32, 0.98), (0.42, 1)),
                                      'hat': dict(y=keys((0, -22), (0.1, -18), (0.2, 4, 'quadIn'), (0.28, -5, 'out'), (0.38, 0, 'quadIn')),
                                                  sy=keys((0.19, 1), (0.23, 0.86, 'out'), (0.33, 1.04), (0.42, 1)))},
                     events=[[0, 'fx', 'ses', {'ad': 'land_high', 'not': 'scene: at most once per column'}]]),
        'idle': dict(dur=3.2, loop=True, tracks={'hat': dict(y=keys((0, 0), (1.6, 0), (1.76, -9, 'out'), (2.1, -8), (2.26, 0, 'quadIn'), (2.32, 1), (2.4, 0)),
                                                             rot=keys((1.6, 0), (1.76, -7, 'out'), (2.1, -6), (2.26, 0))),
                                                 'body': sq((0, 1), (0.8, 1.015), (1.6, 1), (2.4, 1.015), (3.2, 1), k=0.5)},
                     build=[['glint', dict(part='tooth', at=2.0, dur=0.32, scale=0.8, spin=50)]]),
        'win': dict(dur=1.24, tracks={
            'body': merge(sq((0, 1), (0.18, 0.86), (0.32, 1.12, 'quadOut'), (0.44, 1.0), (0.82, 1.0), (0.9, 0.93, 'out'), (1.0, 1.02), (1.1, 1)),
                          dict(sx=keys((0, 1), (0.18, 1.08), (0.32, 0.93, 'quadOut'), (0.44, 1.0), (0.5, 1.09, 'out'), (0.58, 1.0), (0.64, 1.09, 'out'), (0.72, 1.0), (0.9, 1.05), (1.0, 0.99), (1.1, 1)))),
            'hat': dict(y=keys((0, 0), (0.18, 10), (0.32, -84, 'quadOut'), (0.58, -96, 'sine'), (0.84, 6, 'quadIn'), (0.9, -6, 'out'), (0.98, 0, 'quadIn')),
                        rot=keys((0.18, 0), (0.32, -14), (0.58, 12, 'inOut'), (0.84, -4), (0.98, 0)),
                        sy=keys((0.83, 1), (0.87, 0.84, 'out'), (0.95, 1.05), (1.04, 1))),
            'glow': burst(0.32, 0.8, 1.36, 0.44)},
            build=[['glint', dict(part='tooth', at=0.5, dur=0.34, scale=1.3, spin=70)], ['shimmerSweep', dict(at=0.46, dur=0.36, peak=0.8)],
                   ['puff', dict(part='dustL', at=0.2, dur=0.32, rise=5, drift=-22, **{'from': 0.4, 'to': 1.1}, peak=0.6)],
                   ['puff', dict(part='dustR', at=0.2, dur=0.32, rise=5, drift=22, **{'from': 0.4, 'to': 1.1}, peak=0.6)]],
            events=[[0.18, 'fx', 'ses', {'ad': 'win_cactus', 'not': 'scene: once per cluster at this frame'}], [0.5, 'fx', 'kivilcim', {'part': 'body', 'x': 4, 'y': -80, 'adet': 5}]]),
    })

    # -------------------------------------------------------------------------------------------- H2 pink Cadillac: hydraulics
    # Land: it lands on its springs and bounces twice. Win: it squats low (anticipation), the hydraulics fire it up, a smaller
    # second hop, an exhaust puff pops out at the back each time; it lands, bounces and the chrome flashes.
    ca = part('H2', 'body', z=2)
    pf = part('H2', 'puff')
    P = [aux('dustL', 'dust', [84, 74], -84, 70, z=0), aux('dustR', 'dust', [84, 74], 84, 70, z=0), dict(pf, z=1), dict(pf, name='puff2', x=pf['x'] + 8, y=pf['y'] - 6, z=1), ca,
         shimmer('body', ca['size'][1], w=52, rot=26), aux('spark', 'sparkle', [56, 58], -86, 18, z=6, blend='add'), backlight('#ffa6d8', (250, 230))]

    def pk(at):
        return dict(alpha=keys((at, 0), (at + 0.04, 1, 'out'), (at + 0.3, 0.9), (at + 0.44, 0, 'sine')),
                    x=keys((at, 0), (at + 0.44, 40, 'out')), y=keys((at, 0), (at + 0.44, -26, 'out')),
                    sx=keys((at, 0.4), (at + 0.16, 1.05, 'out'), (at + 0.44, 1.3)), sy=keys((at, 0.4), (at + 0.16, 1.05, 'out'), (at + 0.44, 1.3)))
    DEFS['H2'] = base('H2', P, {
        'land': dict(dur=0.5, tracks={'$root': merge(sq((0, 1.03), (0.06, 0.86, 'out'), (0.16, 1.05), (0.26, 0.93), (0.36, 1.02), (0.44, 0.98), (0.5, 1), k=0.4),
                                                     dict(y=keys((0.06, 0), (0.14, -10, 'quadOut'), (0.22, 0, 'quadIn'), (0.3, -4, 'quadOut'), (0.36, 0, 'quadIn'))))},
                     events=[[0, 'fx', 'ses', {'ad': 'land_high', 'not': 'scene: at most once per column'}]]),
        'idle': dict(dur=3.4, loop=True, tracks={'$root': merge(sq((0, 1), (1.8, 1), (1.9, 0.94, 'out'), (2.04, 1.04), (2.16, 0.98), (2.28, 1), (3.4, 1), k=0.4),
                                                                dict(y=keys((1.9, 0), (2.02, -6, 'quadOut'), (2.14, 0, 'quadIn'))))},
                     build=[['glint', dict(part='spark', at=0.7, dur=0.34, scale=0.9, spin=40)], ['shimmerSweep', dict(at=2.6, dur=0.6, peak=0.45)]]),
        'win': dict(dur=1.3, tracks={
            '$root': merge(sq((0, 1), (0.2, 0.82, 'out'), (0.32, 1.14, BEZ), (0.5, 1.0), (0.6, 0.88, 'out'), (0.7, 1.08), (0.84, 0.97), (0.94, 0.9, 'out'), (1.06, 1.03), (1.18, 1), k=0.4),
                           dict(y=keys((0.2, 0), (0.42, -42, 'quadOut'), (0.6, 0, 'quadIn'), (0.76, -20, 'quadOut'), (0.94, 0, 'quadIn')))),
            'puff': pk(0.22), 'puff2': pk(0.6), 'glow': burst(0.32, 0.8, 1.36, 0.44)},
            build=[['glint', dict(part='spark', at=0.36, dur=0.32, scale=1.3, spin=70)], ['tintFlash', dict(part='body', at=0.96, dur=0.24, color='#ffe0f2')],
                   ['shimmerSweep', dict(at=0.4, dur=0.36, peak=0.85)],
                   ['puff', dict(part='dustL', at=0.6, dur=0.3, rise=4, drift=-24, **{'from': 0.4, 'to': 1.1}, peak=0.6)],
                   ['puff', dict(part='dustR', at=0.94, dur=0.32, rise=4, drift=24, **{'from': 0.4, 'to': 1.1}, peak=0.6)]],
            events=[[0.2, 'fx', 'ses', {'ad': 'win_caddy', 'not': 'scene: once per cluster at this frame'}], [0.94, 'fx', 'toz', {'part': '$root', 'x': 0, 'y': 60, 'adet': 6}]]),
    })

    # -------------------------------------------------------------------------------------------- H1 ruby scarab: it takes off
    # The richest symbol. Land: heavy gem thud and a glint. Win: it presses down (the shell tenses darker), springs up, its golden
    # wings unfold from under the shell and beat three times while it hovers; a shock ring and sparks; the wings fold back as it
    # drops and lands with a squash, the ruby flashing.
    bd = part('H1', 'body', z=2)
    wl = part('H1', 'wingL', z=0)
    wr = part('H1', 'wingR', z=0)
    spk = part('H1', 'sparkle', z=5, blend='add')
    P = [aux('ring', 'ring', [220, 230], 0, 0, z=0, blend='add', tint='#ffb3b3'), wl, wr, bd, shimmer('body', bd['size'][1], w=52, rot=24), spk,
         dict(spk, name='sparkle2', x=-66, y=40, size=[56, 58])]

    def flap(side):
        return dict(alpha=keys((0.26, 0), (0.32, 1, 'out'), (0.84, 1), (0.92, 0, 'lin')),
                    sx=keys((0.26, 0.2), (0.36, 1.0, 'out'), (0.84, 1.0), (0.92, 0.25)),
                    rot=keys(*[(t, side * a) for t, a in [(0.26, 0), (0.36, -42), (0.44, 4), (0.52, -42), (0.6, 4), (0.68, -42), (0.76, 2), (0.84, -30), (0.92, 0)]]))

    def peek(side):
        return dict(alpha=keys((2.2, 0), (2.28, 1), (2.6, 1), (2.7, 0)), sx=keys((2.2, 0.2), (2.3, 0.7, 'out'), (2.6, 0.7), (2.7, 0.2)),
                    rot=keys((2.2, 0), (2.36, side * -18), (2.46, side * -2), (2.56, side * -18), (2.7, 0)))
    DEFS['H1'] = base('H1', P, {
        'land': dict(dur=0.4, tracks={'$root': merge(sq((0, 1.0), (0.04, 0.84, 'quadIn'), (0.2, 0.84), (0.32, 1.03, 'out'), (0.4, 1), k=0.9),
                                                     dict(y=keys((0, -14), (0.04, 0, 'quadIn'))))},
                     build=[['glint', dict(part='sparkle', at=0.12, dur=0.26, scale=1.0, spin=40)]],
                     events=[[0, 'fx', 'ses', {'ad': 'land_high', 'not': 'scene: at most once per column'}]]),
        'idle': dict(dur=3.6, loop=True, tracks={'wingL': peek(-1), 'wingR': peek(1)},
                     build=[['shimmerSweep', dict(at=0.8, dur=0.7, peak=0.6)], ['glint', dict(part='sparkle2', at=1.6, dur=0.4, scale=0.9, spin=50)]]),
        'win': dict(dur=1.3, tracks={
            '$root': merge(sq((0, 1), (0.22, 0.86), (0.38, 1.1, BEZ), (0.52, 1.02), (0.68, 1.05), (0.86, 1.0), (0.96, 0.88, 'out'), (1.08, 1.03), (1.2, 1)),
                           dict(y=keys((0.22, 0), (0.4, -34, 'quadOut'), (0.5, -28), (0.6, -34), (0.7, -28), (0.8, -32), (0.96, 0, 'quadIn')))),
            'body': dict(tint=keys((0, None), (0.2, '#c86a7a', 'out'), (0.3, None), (0.98, None), (1.02, '#ffd6dc', 'out'), (1.14, None))),
            'wingL': flap(-1), 'wingR': flap(1),
            'ring': dict(alpha=keys((0.36, 0), (0.42, 0.85, 'out'), (0.8, 0, 'sine')), sx=keys((0.36, 0.5), (0.8, 1.3, 'out')), sy=keys((0.36, 0.5), (0.8, 1.3, 'out')))},
            build=[['glint', dict(part='sparkle', at=0.44, dur=0.34, scale=1.35, spin=70)], ['glint', dict(part='sparkle2', at=0.6, dur=0.3, scale=1.2, spin=-60)],
                   ['shimmerSweep', dict(at=0.4, dur=0.3, peak=0.95)], ['shimmerSweep', dict(at=0.7, dur=0.3, peak=0.8, dir=-1)]],
            events=[[0.22, 'fx', 'ses', {'ad': 'win_scarab', 'not': 'scene: once per cluster at this frame'}], [0.4, 'fx', 'kivilcim', {'part': 'body', 'x': 0, 'y': -110, 'adet': 10}],
                    [0.4, 'fx', 'halka', {'part': 'body', 'x': 0, 'y': 0}], [0.96, 'fx', 'toz', {'part': '$root', 'x': 0, 'y': 90, 'adet': 6}]]),
    })
