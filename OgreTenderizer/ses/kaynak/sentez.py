"""Local synthesis of the four effects the generator could not deliver (the shared ElevenLabs account ran out of credits,
   all generated takes of these events were rejected by ses-master). Writes ham/<event>_s<n>.wav; ses-master masters them
   like any other take. karar: ajan (SEF-NOTLARI.md).
   python ses/kaynak/sentez.py"""
import os, numpy as np, wave

SR = 44100
HAM = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ham')
rng = np.random.default_rng(37)


def t_(d):
    return np.arange(int(SR * d)) / SR


def env(t, a, d):
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)


def bp(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.clip((f - lo * 0.7) / (lo * 0.3 + 1), 0, 1) * np.clip((hi * 1.3 - f) / (hi * 0.3 + 1), 0, 1)
    return np.fft.irfft(X * m, len(x))


def sweep(t, f0, f1, k):
    f = f1 + (f0 - f1) * np.exp(-t / k)
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def write(name, x):
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.7
    fade = int(SR * 0.01); x[-fade:] *= np.linspace(1, 0, fade)
    with wave.open(os.path.join(HAM, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())


def reel_stop(i):
    t = t_(0.32); p = 1 + 0.06 * (i - 2)
    body = sweep(t, 320 * p, 190 * p, 0.03) * env(t, 0.002, 0.06) * 0.6
    wood = bp(rng.standard_normal(len(t)), 500 * p, 1900 * p) * env(t, 0.001, 0.03) * 1.2
    knock = np.sin(2 * np.pi * 560 * p * t) * env(t, 0.001, 0.05) * 0.5
    return body + wood + knock


def cleaver_thunk(i):
    t = t_(0.5); p = 1 + 0.05 * (i - 2)
    thump = sweep(t, 280 * p, 170 * p, 0.04) * env(t, 0.002, 0.09) * 0.6
    bite = bp(rng.standard_normal(len(t)), 700 * p, 2600 * p) * env(t, 0.001, 0.06) * 1.2
    blade = sum(np.sin(2 * np.pi * f * p * t) * a for f, a in ((980, .25), (1730, .16), (2410, .08))) * env(t, 0.003, 0.16)
    return thump + bite + blade


def cleaver_ring(i):
    t = t_(1.1); p = 1 + 0.07 * (i - 2)
    parts = ((560, 1.0, 0.55), (1310, .7, 0.42), (2190, .45, 0.3), (3260, .25, 0.2), (4480, .12, 0.12))
    ring = sum(np.sin(2 * np.pi * f * p * t + rng.uniform(0, 6)) * a * np.exp(-t / d) for f, a, d in parts)
    ring *= 1 + 0.15 * np.sin(2 * np.pi * 5.5 * t)
    hit = bp(rng.standard_normal(len(t)), 900, 3000) * env(t, 0.001, 0.02) * 0.8
    return ring * np.minimum(1, t / 0.004) + hit


def prime_cut(i):
    t = t_(0.55); p = 2 ** ((i - 2) * 2 / 12)
    pin = bp(rng.standard_normal(len(t)), 1200, 3200) * env(t, 0.001, 0.012) * 0.6
    bell = sum(np.sin(2 * np.pi * f * p * t) * a * np.exp(-t / d) for f, a, d in ((523, 1, .22), (1046, .45, .16), (1568, .3, .1), (262, .5, .12)))
    tap = sweep(t, 260 * p, 150 * p, 0.03) * env(t, 0.002, 0.05) * 0.5
    return pin + bell * np.minimum(1, t / 0.003) + tap


import sys
ONLY = sys.argv[1:]
for ev, fn, n in (('reel_stop', reel_stop, 4), ('cleaver_thunk', cleaver_thunk, 3), ('cleaver_ring', cleaver_ring, 3), ('prime_cut', prime_cut, 3)):
    if ONLY and ev not in ONLY: continue
    for i in range(n):
        write(f'{ev}_{11 + i}', fn(i))
print('ok')
