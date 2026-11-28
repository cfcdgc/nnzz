# Roll Model (BG7): the two scene props that act with the beetle, as kukla.js puppets.
#   python tools/anim/sahne_kukla.py   -> game/anim/maskot_top.json (the coin ball), game/anim/maskot_tabela.json (the marquee win sign)
# Named maskot_* so the required audit glob (game/anim/maskot*.json) checks them with the beetle.
#
# The ball (agent decisions):
#   - the scene owns the ball's SIZE (diameter per size 1..12, see OKU.md); every growth clip starts at 0.93 of the new size
#     (= about the old size, the ladder grows ~8 % a step) and overshoots, so the scene switches to the new size at the clip start;
#   - body = the painted coin ball, the only part that turns (rolling, impact nudges); stuck symbol stickers are children the scene
#     adds to k.parca('body') so they turn with it; shade crescent, highlight and the plate never turn (that is what reads as a sphere);
#   - the plate's number is written by the scene with efekt.js' painted-digit counter on k.parca('plate') (glyph atlas g_*);
#   - Golden Mile: the scene sets k.parca('body').texture to 'ball_gold' once (kukla only re-applies a texture when a clip changes it).
import os
from ortak import ANIM, keys, dump

K = keys
BEZ = [0.32, 0, 0.25, 1.35]


def sq(*pairs):
    """(t, s) pairs -> volume-keeping squash: sy = s, sx = 1 + (1 - s) * 0.7"""
    sy = [(p[0], p[1]) + tuple(p[2:]) for p in pairs]
    sx = [(p[0], round(1 + (1 - p[1]) * 0.7, 3)) + tuple(p[2:]) for p in pairs]
    return dict(sx=K(*sx), sy=K(*sy))


def grow(t0, lo, peak, scale=1.0):
    """growth from 0.93 of the new size: squash (lo) -> stretch past 1 (peak) -> two settling bounces"""
    a = lambda v: round(1 + (v - 1) * scale, 3)
    sy = K((t0, 0.93), (t0 + 0.07, lo, 'out'), (t0 + 0.2, peak, 'out'), (t0 + 0.31, a(0.96)), (t0 + 0.41, a(1.025)), (t0 + 0.5, 1))
    sx = K((t0, 0.93), (t0 + 0.07, round(0.93 + (0.93 - lo) * 0.5, 3), 'out'), (t0 + 0.2, round(peak - 0.04, 3), 'out'), (t0 + 0.31, a(0.975)),
           (t0 + 0.41, a(1.015)), (t0 + 0.5, 1))
    return dict(sx=sx, sy=sy)


R = 140                                   # ball radius in design units (box 300 x 300, ball 280)
BALL_PARTS = [
    dict(name='golge', x=0, y=R + 4, size=[250, 28], pivot=[0.5, 0.5], z=0, tex='m_shadow', alpha=0.8),
    dict(name='body', x=0, y=0, size=[280, 280], pivot=[0.5, 0.5], z=2, tex='ball'),
    dict(name='shade', x=0, y=0, size=[280, 280], pivot=[0.5, 0.5], z=5, tex='ball_shade'),
    dict(name='hi', x=0, y=0, size=[280, 280], pivot=[0.5, 0.5], z=6, tex='ball_hi'),
    dict(name='plate', x=0, y=6, size=[124, 124], pivot=[0.5, 0.5], z=7, tex='plate'),
    dict(name='pshine', type='shimmer', over='plate', parent='plate', x=0, y=0, rot=22, size=[30, 150], z=8),
    dict(name='yapisL', x=-104, y=-90, size=[66, 64], pivot=[0.5, 0.5], z=9, tex='pow', aux=True, hide=True, tint='#fff1c0'),
    dict(name='yapisU', x=0, y=-136, size=[66, 64], pivot=[0.5, 0.5], z=9, tex='pow', aux=True, hide=True, tint='#fff1c0'),
    dict(name='yapisR', x=104, y=-90, size=[66, 64], pivot=[0.5, 0.5], z=9, tex='pow', aux=True, hide=True, tint='#fff1c0'),
    dict(name='carpPow', x=132, y=-20, size=[96, 92], pivot=[0.5, 0.5], z=9, tex='pow', aux=True, hide=True),
    dict(name='pirilti', x=58, y=-74, size=[46, 50], pivot=[0.5, 0.5], z=10, tex='sparkle_gold', aux=True, hide=True, blend='add'),
    dict(name='pirilti2', x=-70, y=30, size=[38, 42], pivot=[0.5, 0.5], z=10, tex='sparkle', aux=True, hide=True, blend='add'),
]

def stick(side):
    """a symbol hits the ball from the upper left (L), the top (U) or the upper right (R)"""
    dx = {'L': 3, 'U': 0, 'R': -3}[side]
    tr = {'$root': dict(**({'x': K((0, 0), (0.05, dx, 'out'), (0.2, 0))} if dx else {}),
                        sy=K((0, 1), (0.05, 0.955 if side == 'U' else 0.975, 'out'), (0.14, 1.02), (0.24, 0.995), (0.36, 1)),
                        sx=K((0, 1), (0.05, 1.03 if side == 'U' else 0.965, 'out'), (0.14, 0.985), (0.24, 1.004), (0.36, 1))),
          'body': dict(rot=K((0, 0), (0.05, {'L': 3, 'U': 1, 'R': -3}[side], 'out'), (0.3, 0))),
          'yapis' + side: dict(alpha=K((0, 0), (0.03, 1, 'out'), (0.18, 0.8), (0.34, 0)), sx=K((0, 0.5), (0.08, 1.1, 'out'), (0.34, 0.85)), sy=K((0, 0.5), (0.08, 1.1, 'out'), (0.34, 0.85))),
          'plate': dict(y=K((0, 0), (0.05, 2, 'out'), (0.16, -1), (0.3, 0)))}
    return dict(dur=0.36, tracks=tr, events=[[0, 'fx', 'yapis', {'part': 'yapis' + side, 'not': 'scene: add the sticker to k.parca("body") at this point; Ses.cal("stick")'}]])


BALL_CLIPS = {
    'idle': dict(dur=3.2, loop=True, tracks={'hi': dict(alpha=K((0, 1), (1.6, 0.86), (3.2, 1))), 'pirilti': dict(alpha=K((0, 0), (0.6, 0), (0.72, 0.9, 'out'), (0.98, 0))),
                                               'body': dict(rot=K((0, 0), (1.5, 1.2), (3.2, 0)))},
                 build=[['shimmerSweep', dict(part='pshine', at=1.9, dur=0.55, peak=0.6)], ['glint', dict(part='pirilti2', at=2.6, dur=0.36, scale=1.0, spin=50)]]),
    'yapis_L': stick('L'), 'yapis_U': stick('U'), 'yapis_R': stick('R'),
    'buyu': dict(dur=0.5, tracks={'$root': grow(0, 0.87, 1.15), 'plate': dict(sx=K((0.08, 1), (0.2, 1.18, 'out'), (0.32, 0.96), (0.44, 1)), sy=K((0.08, 1), (0.2, 1.18, 'out'), (0.32, 0.96), (0.44, 1))),
                                  'hi': dict(alpha=K((0, 1), (0.2, 0.7), (0.4, 1)))},
                 build=[['glint', dict(part='pirilti', at=0.18, dur=0.32, scale=1.2, spin=60)]],
                 events=[[0, 'fx', 'boy_uygula', {'not': 'scene: set the new diameter now; Ses.cal(size_up_1|2|3 by size)'}], [0.06, 'fx', 'rakam_dondur', {'part': 'plate'}], [0.07, 'fx', 'toz', {'part': '$root', 'x': 0, 'y': R}]]),
    'buyu_buyuk': dict(dur=0.62, tracks={'$root': grow(0, 0.8, 1.2, 1.3), 'body': dict(tint=K((0.06, None), (0.12, '#fff3c0', 'out'), (0.3, None)), rot=K((0, 0), (0.1, -4, 'out'), (0.3, 3), (0.5, 0))),
                                         'plate': dict(sx=K((0.08, 1), (0.22, 1.24, 'out'), (0.36, 0.95), (0.5, 1)), sy=K((0.08, 1), (0.22, 1.24, 'out'), (0.36, 0.95), (0.5, 1)))},
                       build=[['glint', dict(part='pirilti', at=0.18, dur=0.36, scale=1.4, spin=70)], ['glint', dict(part='pirilti2', at=0.26, dur=0.34, scale=1.3, spin=-60)]],
                       events=[[0, 'fx', 'boy_uygula'], [0.06, 'fx', 'rakam_dondur', {'part': 'plate'}], [0.07, 'fx', 'toz', {'part': '$root', 'x': 0, 'y': R, 'adet': 12}],
                               [0.2, 'fx', 'sarsinti', {'amp': 3, 'not': 'size >= 7 (x20+); size >= 10: sky flash + city lights'}]]),
    'kulce': dict(dur=0.72, tracks={'$root': dict(sy=K((0, 0.93), (0.05, 0.8, 'out'), (0.14, 0.96), (0.22, 0.9), (0.3, 0.88, 'out'), (0.42, 1.14, 'out'), (0.53, 0.97), (0.63, 1.02), (0.72, 1)),
                                                  sx=K((0, 0.93), (0.05, 1.03, 'out'), (0.14, 0.92), (0.22, 0.95), (0.3, 0.97, 'out'), (0.42, 1.1, 'out'), (0.53, 0.985), (0.63, 1.01), (0.72, 1))),
                                    'body': dict(tint=K((0, '#ffd86a'), (0.08, '#ffe9a0'), (0.36, None)), rot=K((0, 0), (0.05, 2), (0.1, -2), (0.15, 1.5), (0.2, -1), (0.3, 0)))},
                  build=[['glint', dict(part='pirilti', at=0.34, dur=0.34, scale=1.3, spin=60)]],
                  events=[[0, 'fx', 'boy_uygula'], [0, 'sfx', 'nugget_stick', {'tier': 2}], [0.02, 'fx', 'toz', {'part': '$root', 'x': 0, 'y': R, 'adet': 8}], [0.3, 'fx', 'rakam_dondur', {'part': 'plate'}]]),
    'don': dict(dur=0.6, loop=True, tracks={'body': dict(rot=K((0, 0), (0.6, 360, 'lin'))), '$root': dict(y=K((0, 0), (0.15, -2), (0.3, 0), (0.45, -2.5), (0.6, 0)))},
                events=[[0.0, 'fx', 'kiris_cizgi', {'not': 'scene: the yellow dashes of the beam slide; ball view moves x; hiz = (v / r) / (2 pi / 0.6)'}]]),
    'geri': dict(dur=0.7, tracks={'$root': dict(x=K((0, 0), (0.18, -13, 'out'), (0.42, -11), (0.7, 0, 'inOut'))), 'body': dict(rot=K((0, 0), (0.18, -6, 'out'), (0.42, -5), (0.7, 0, 'inOut')))}),
    'carp': dict(dur=0.45, tracks={'$root': dict(sx=K((0, 1), (0.05, 0.86, 'out'), (0.15, 1.06), (0.26, 0.97), (0.36, 1.01), (0.45, 1)),
                                                 sy=K((0, 1), (0.05, 1.08, 'out'), (0.15, 0.95), (0.26, 1.02), (0.45, 1)), x=K((0, 0), (0.05, 4), (0.22, 0))),
                                   'carpPow': dict(alpha=K((0, 0), (0.03, 1, 'out'), (0.16, 0.9), (0.3, 0)), sx=K((0, 0.6), (0.08, 1.15, 'out'), (0.3, 0.9)), sy=K((0, 0.6), (0.08, 1.15, 'out'), (0.3, 0.9))),
                                   'body': dict(rot=K((0, 0), (0.05, -8, 'out'), (0.3, -2), (0.45, 0)))},
                 events=[[0, 'fx', 'tabela_carp', {'not': 'scene: tabela.tepki("carp"); Ses.cal("ball_hit", {tier})'}]]),
    'patla': dict(dur=0.5, tracks={'$root': dict(sx=K((0, 1), (0.12, 0.9), (0.24, 1.14, 'out'), (0.3, 1.18)), sy=K((0, 1), (0.12, 0.88), (0.24, 1.16, 'out'), (0.3, 1.2))),
                                   **{p: dict(alpha=K((0, 1), (0.24, 1), (0.32, 0, 'quadIn'), (0.5, 0))) for p in ('body', 'shade', 'hi', 'plate', 'golge')},
                                   'pirilti': dict(alpha=K((0.2, 0), (0.24, 1), (0.4, 0))), 'pirilti2': dict(alpha=K((0.22, 0), (0.26, 1), (0.42, 0)))},
                  events=[[0.24, 'fx', 'para_cesmesi', {'part': '$root', 'x': 0, 'y': 0, 'adet': 24}], [0.24, 'sfx', 'ball_burst']]),
    'dogus': dict(dur=0.62, tracks={'$root': dict(sx=K((0, 0.3), (0.22, 1.12, 'out'), (0.34, 0.94), (0.46, 1.03), (0.62, 1)), sy=K((0, 0.3), (0.22, 1.16, 'out'), (0.34, 0.92), (0.46, 1.03), (0.62, 1))),
                                    **{p: dict(alpha=K((0, 0), (0.06, 1))) for p in ('body', 'shade', 'hi', 'plate', 'golge')}},
                  build=[['glint', dict(part='pirilti', at=0.2, dur=0.34, scale=1.2, spin=60)]]),
    'bekle': dict(dur=0.6, loop=True, tracks={'$root': dict(y=K((0, 0), (0.075, -1.5), (0.15, 0), (0.225, -1.5), (0.3, 0), (0.375, -1.5), (0.45, 0), (0.525, -1.5), (0.6, 0))),
                                              'hi': dict(alpha=K((0, 1), (0.3, 0.7), (0.6, 1))), 'plate': dict(sx=K((0, 1), (0.3, 1.04), (0.6, 1)), sy=K((0, 1), (0.3, 1.04), (0.6, 1)))}),
}
BALL_STATES = {'idle': {}, 'yapis_L': dict(priority=1), 'yapis_U': dict(priority=1), 'yapis_R': dict(priority=1), 'buyu': dict(priority=2), 'buyu_buyuk': dict(priority=2),
               'kulce': dict(priority=2), 'don': dict(loop=True, priority=2), 'geri': {}, 'carp': dict(priority=2, next='idle'), 'patla': dict(loop=True, priority=3),
               'dogus': dict(priority=3), 'bekle': dict(loop=True, priority=1)}
BALL = dict(name='maskot_top', size=[300, 300], base=[0, R], fade=0.1, initial='idle', parts=BALL_PARTS, states=BALL_STATES, clips=BALL_CLIPS)

# ------------------------------------------------------------------------------------------------ the marquee win sign
# One painted sign (sahne#marquee). The win number is written by the scene inside the panel (efekt.js counter on k.parca('sign')).
SIGN_PARTS = [
    dict(name='sign', x=0, y=180, size=[380, 360], pivot=[0.5, 1.0], z=1, tex='marquee'),
    dict(name='shine', type='shimmer', over='sign', parent='sign', x=0, y=-190, rot=24, size=[60, 420], z=2),
    # bulb flashes = the sign itself brightening + small painted glints on the bulb rows (no big glow sprites: the efekt atlas
    # 'bulb_glow' is a painted bulb, not a soft light)
    dict(name='gl1', parent='sign', x=-150, y=-318, size=[44, 48], pivot=[0.5, 0.5], z=3, tex='sparkle_gold', aux=True, hide=True, blend='add'),
    dict(name='gl2', parent='sign', x=110, y=-322, size=[44, 48], pivot=[0.5, 0.5], z=3, tex='sparkle_gold', aux=True, hide=True, blend='add'),
    dict(name='gl3', parent='sign', x=-60, y=-150, size=[40, 44], pivot=[0.5, 0.5], z=3, tex='sparkle', aux=True, hide=True, blend='add'),
    dict(name='gl4', parent='sign', x=150, y=-190, size=[40, 44], pivot=[0.5, 0.5], z=3, tex='sparkle', aux=True, hide=True, blend='add'),
]
BRIGHT = '#fff4cc'
blink = lambda ts, d=0.08: K(*([(0, None)] + [x for t in ts for x in ((t, None), (t + 0.02, BRIGHT, 'out'), (t + d, None))]))
gl = lambda part, at, sc=1.1: ['glint', dict(part=part, at=at, dur=0.3, scale=sc, spin=60)]
SIGN_CLIPS = {
    'idle': dict(dur=2.4, loop=True, tracks={'sign': dict(tint=K((0, None), (1.2, '#fff6e4'), (2.4, None)))}, build=[['shimmerSweep', dict(part='shine', at=1.4, dur=0.6, peak=0.45)]]),
    'carp': dict(dur=0.62, tracks={'sign': dict(sx=K((0, 1), (0.05, 0.88, 'out'), (0.16, 1.05), (0.28, 0.98), (0.4, 1.01), (0.52, 1)),
                                                sy=K((0, 1), (0.05, 1.06, 'out'), (0.16, 0.96), (0.28, 1.015), (0.52, 1)),
                                                x=K((0, 0), (0.05, 6, 'out'), (0.2, -2), (0.36, 0)), tint=blink([0.02, 0.18, 0.34]))},
                 build=[gl('gl1', 0.02), gl('gl2', 0.1), gl('gl3', 0.18), gl('gl4', 0.26), ['shimmerSweep', dict(part='shine', at=0.3, dur=0.3, peak=0.8)]],
                 events=[[0.02, 'fx', 'ampul_cak', {'not': 'scene: show "pays x xmult" over the panel, then count'}]]),
    'say': dict(dur=0.4, loop=True, tracks={'sign': dict(sy=K((0, 1), (0.1, 1.012), (0.2, 1), (0.3, 1.012), (0.4, 1)), tint=K((0, None), (0.2, '#fff8e0'), (0.4, None)))}),
    'bitis': dict(dur=0.5, tracks={'sign': dict(sy=K((0, 1), (0.06, 0.95, 'out'), (0.18, 1.06, 'out'), (0.32, 0.99), (0.5, 1)), sx=K((0, 1), (0.06, 1.03, 'out'), (0.18, 0.97, 'out'), (0.32, 1.005), (0.5, 1)),
                                                 tint=blink([0.06], 0.3))},
                  build=[gl('gl1', 0.06, 1.3), gl('gl2', 0.08, 1.3), gl('gl4', 0.12)],
                  events=[[0.06, 'fx', 'para', {'part': 'sign', 'x': 0, 'y': -200, 'adet': 8}]]),
    'buyuk': dict(dur=0.96, loop=True, tracks={'sign': dict(sy=K((0, 1), (0.24, 1.02), (0.48, 1), (0.72, 1.02), (0.96, 1)), tint=blink([0.0, 0.48], 0.2))},
                  build=[gl('gl1', 0.0), gl('gl4', 0.24), gl('gl2', 0.48), gl('gl3', 0.62)]),
}
SIGN_STATES = {'idle': {}, 'carp': dict(priority=2, next='say'), 'say': dict(loop=True, priority=1), 'bitis': dict(priority=2), 'buyuk': dict(loop=True, priority=2)}
SIGN = dict(name='maskot_tabela', size=[400, 380], base=[0, 180], fade=0.1, initial='idle', parts=SIGN_PARTS, states=SIGN_STATES, clips=SIGN_CLIPS)

if __name__ == '__main__':
    print(dump(BALL, os.path.join(ANIM, 'maskot_top.json')))
    print(dump(SIGN, os.path.join(ANIM, 'maskot_tabela.json')))
