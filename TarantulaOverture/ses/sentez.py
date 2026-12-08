"""Tarantula Overture (AW44): sounds synthesised in code (no ElevenLabs credits).
Writes raw 48 kHz WAV takes into ses/kaynak/ham/<event>[_k].wav; ses-master.py then masters them like any other raw take.
    python ses/sentez.py [event ...]        (default: every synth event)
Key: D minor (opera). Building blocks: Karplus-Strong harp / pizzicato / harpsichord, additive glass and bells, band-limited
string saw, organ pad. Loops (anticipation, count_loop) are built from integer-cycle frequencies / wrapped note tails, so the
loop is exactly periodic (no seam, no noise bed)."""
import os, sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
HAM = os.path.join(HERE, 'kaynak', 'ham')


def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12.0)


def t_(d):
    return np.arange(int(d * SR)) / SR


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x)


def lp(x, f, order=2):
    return sosfilt(butter(order, f, 'lowpass', fs=SR, output='sos'), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, 'highpass', fs=SR, output='sos'), x)


def place(buf, x, at, gain=1.0, pan=None):
    """Mix x into buf (mono (n,) or stereo (n,2)) at time `at` seconds."""
    i = int(at * SR)
    if i >= len(buf):
        return
    n = min(len(x), len(buf) - i)
    if buf.ndim == 2:
        p = 0.0 if pan is None else pan
        l, r = np.sqrt(0.5 * (1 - p)), np.sqrt(0.5 * (1 + p))
        buf[i:i + n, 0] += x[:n] * gain * l * 1.4142
        buf[i:i + n, 1] += x[:n] * gain * r * 1.4142
    else:
        buf[i:i + n] += x[:n] * gain


def env_ad(n, a, d_tau):
    t = np.arange(n) / SR
    e = np.exp(-t / d_tau)
    na = max(1, int(a * SR))
    e[:na] *= np.linspace(0, 1, na)
    return e


def fade_out(x, f=0.02):
    n = min(len(x), int(f * SR))
    x[-n:] *= np.linspace(1, 0, n)[:, None] if x.ndim == 2 else np.linspace(1, 0, n)
    return x


# ---------- instruments ----------
def ks(f, dur, damp=0.996, bright=0.6, rng=None, pick=0.0):
    """Karplus-Strong plucked string (block-vectorised)."""
    rng = rng or np.random.default_rng(1)
    N = max(2, int(round(SR / f)))
    n = int(dur * SR)
    y = np.zeros(n + N + 1)
    exc = rng.uniform(-1, 1, N)
    k = max(1, int((1 - bright) * 6) + 1)                         # duller pluck: smooth the excitation
    if k > 1:
        exc = np.convolve(exc, np.ones(k) / k, mode='same')
    if pick:
        exc = exc - np.roll(exc, int(pick * N))                    # pluck position comb
    y[1:N + 1] = exc
    i = N + 1
    while i < n + N + 1:
        j = min(i + N, n + N + 1)
        m = j - i
        y[i:j] = damp * 0.5 * (y[i - N:i - N + m] + y[i - N - 1:i - N - 1 + m])
        i = j
    out = y[N + 1:N + 1 + n]
    out -= out.mean()
    return out / (np.abs(out).max() + 1e-9)


def harp(f, dur=1.6, bright=0.55, seed=1):
    rng = np.random.default_rng(seed)
    x = ks(f, dur, damp=0.9985 if f < 400 else 0.997, bright=bright, rng=rng, pick=0.13)
    t = t_(dur)[:len(x)]
    x = x * 0.8 + 0.35 * np.sin(2 * np.pi * f * t) * np.exp(-t / 0.7)   # warm fundamental
    return x * env_ad(len(x), 0.002, 2.5)


def pizz(f, dur=0.5, seed=2):
    x = ks(f, dur, damp=0.985, bright=0.35, rng=np.random.default_rng(seed), pick=0.2)
    return x * env_ad(len(x), 0.003, 0.18)


def harpsi(f, dur=0.7, seed=3):
    rng = np.random.default_rng(seed)
    a = ks(f, dur, damp=0.995, bright=1.0, rng=rng, pick=0.08)
    b = ks(f * 2.003, dur, damp=0.993, bright=1.0, rng=rng, pick=0.08)
    x = a + 0.45 * b
    return hp(x, 120) * env_ad(len(x), 0.001, 0.45)


def glass(f, dur=0.5, decay=0.22, parts=((1, 1, 1), (2.76, .32, .5), (5.4, .12, .3)), chirp=0.0):
    t = t_(dur)
    x = np.zeros_like(t)
    for r, a, dd in parts:
        fr = f * r
        if fr > 9000:
            continue
        ph = 2 * np.pi * fr * t
        if chirp:
            ph = 2 * np.pi * fr * (t + chirp * 0.012 * (np.exp(-t / 0.012) - 1))  # starts a little low, settles
        x += a * np.sin(ph) * np.exp(-t / (decay * dd))
    return x * env_ad(len(x), 0.0015, 10)


def bell(f, dur=1.6, decay=0.9):
    parts = ((0.5, .35, 1.4), (1, 1, 1), (1.19, .45, .8), (1.56, .3, .6), (2, .4, .5), (2.51, .2, .35), (3, .12, .3))
    return glass(f, dur, decay, parts)


def celesta(f, dur=0.6):
    return glass(f, dur, 0.28, ((1, 1, 1), (2, .18, .5), (4, .22, .3), (6.98, .05, .2)))


def click(dur=0.004, lo=1500, hi=4500, seed=4):
    rng = np.random.default_rng(seed)
    n = int(dur * SR)
    x = rng.standard_normal(n) * np.linspace(1, 0, n) ** 2
    return bp(np.concatenate([x, np.zeros(int(0.01 * SR))]), lo, hi)


def tap(fres, seed=5, dur=0.05):
    """chitin tap: a click plus a short wooden/shell resonance."""
    t = t_(dur)
    r = np.sin(2 * np.pi * fres * t) * np.exp(-t / 0.008) + 0.5 * np.sin(2 * np.pi * fres * 2.3 * t) * np.exp(-t / 0.004)
    c = click(0.003, 1200, 3800, seed)
    out = np.zeros(len(t))
    out[:len(c)] += c[:len(t)] * 1.3
    return out + r * 0.7


def saw(f, dur, vib=(5.5, 0.004), fmax=4000, roll=1800, t0=0.0):
    t = t_(dur) + t0
    vr, vd = vib
    x = np.zeros(len(t))
    k = 1
    while f * k < fmax:
        ph = 2 * np.pi * k * (f * t + (f * vd / vr) * np.sin(2 * np.pi * vr * t) / (2 * np.pi) * 2 * np.pi / (2 * np.pi))
        x += np.sin(ph) / k / (1 + (f * k / roll) ** 2)
        k += 1
    return x


def strings(fs, dur, vib=(5.5, 0.004), attack=0.15, release=0.3):
    x = np.zeros(int(dur * SR))
    for i, f in enumerate(fs):
        for dt in (-0.0025, 0.0, 0.0025):
            x += saw(f * (1 + dt), dur, (vib[0] * (1 + 0.07 * i + 9 * dt), vib[1]))
    e = np.ones(len(x))
    na, nr = int(attack * SR), int(release * SR)
    e[:na] = np.linspace(0, 1, na) ** 1.5
    e[-nr:] *= np.linspace(1, 0, nr)
    return x * e


def organ(fs, dur, attack=0.12, release=0.4):
    t = t_(dur)
    x = np.zeros(len(t))
    for f in fs:
        for r, a in ((1, 1), (2, .6), (3, .3), (4, .3), (6, .1)):
            if f * r < 6000:
                x += a * np.sin(2 * np.pi * f * r * t + r)
    x *= 1 + 0.04 * np.sin(2 * np.pi * 6.2 * t)                  # tremulant
    e = np.ones(len(x))
    na, nr = int(attack * SR), int(release * SR)
    e[:na] = np.linspace(0, 1, na)
    e[-nr:] *= np.linspace(1, 0, nr) ** 2
    return x * e


def thump(f0, f1, dur=0.12, harm=0.6):
    t = t_(dur)
    f = f1 + (f0 - f1) * np.exp(-t / 0.03)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + harm * np.sin(2 * ph + 0.3) + 0.35 * harm * np.sin(3 * ph)
    return x * env_ad(len(t), 0.002, dur / 3)


def glide(f0, f1, dur, shape='exp'):
    t = t_(dur)
    u = t / dur
    f = f0 * (f1 / f0) ** u if shape == 'exp' else f0 + (f1 - f0) * u
    return 2 * np.pi * np.cumsum(f) / SR


def norm(x, peak=0.8):
    return x * (peak / (np.abs(x).max() + 1e-9))


def stereo(n):
    return np.zeros((n, 2))


# D minor helpers
DM = [50, 53, 57, 62, 65, 69, 74, 77, 81, 86]                     # D3 F3 A3 D4 F4 A4 D5 F5 A5 D6
SCALE = [0, 2, 3, 5, 7, 8, 10]                                     # natural minor


def scale_run(start, count, step=1):
    out = []
    i = 0
    while len(out) < count:
        o, s = divmod(i, 7)
        out.append(start + 12 * o + SCALE[s])
        i += step
    return out


# ---------- events ----------
def ev_reel_start(k):
    v = [(50, 57, .55), (52, 57, .7), (45, 50, .45)][k]
    d = 0.42
    ph = glide(midi(v[0]), midi(v[1]), d)
    x = sum(np.sin(h * ph) / h / (1 + (h * midi(v[1]) / 1600) ** 2) for h in range(1, 18))
    x = x * env_ad(len(x), 0.02, 0.25)
    out = np.zeros(int(0.5 * SR))
    place(out, x, 0.0, 0.7)
    place(out, tap(320 + 90 * k, seed=10 + k), 0.0, v[2] + 0.4)
    if k == 2:
        place(out, pizz(midi(62), 0.4, 12), 0.0, 0.5)
    return fade_out(out)


def ev_reel_stop(k):
    f = midi(50)                                                    # D3; the scene passes semis per column
    d = 0.55
    out = np.zeros(int(d * SR))
    t = t_(d)
    bend = [1.06, 1.03, 1.08, 1.0, 1.05][k]
    fi = f * (1 + (bend - 1) * np.exp(-t / 0.025))
    ph = 2 * np.pi * np.cumsum(fi) / SR
    nh = [9, 14, 6, 7, 18][k]
    dec = [0.22, 0.16, 0.3, 0.2, 0.12][k]
    tw = sum(np.sin(h * ph + h) * (1 if (k != 3 or h % 2) else 0.15) / h ** [1.0, 0.8, 1.3, 0.9, 0.7][k] * np.exp(-t * h * 0.9 / dec / 6) for h in range(1, nh + 1))
    tw = tw * env_ad(len(t), 0.0015, dec)
    place(out, tw, 0.0, 0.8)
    place(out, thump([210, 180, 240, 160, 200][k], [120, 100, 130, 95, 115][k], 0.11, 0.8), 0.0, [0.7, 0.9, 0.55, 1.0, 0.6][k])
    w = bp(np.random.default_rng(20 + k).standard_normal(int(0.03 * SR)), 300, 1400) * np.linspace(1, 0, int(0.03 * SR)) ** 3
    place(out, w, 0.0, [0.5, 0.8, 0.3, 0.9, 0.4][k])
    if k in (1, 4):
        place(out, glass(midi(86 if k == 1 else 81), 0.3, 0.1), 0.0, 0.08)  # faint silk "zing"
    if k == 3:                                                      # a second, smaller settle of the thread
        place(out, tw[:int(0.25 * SR)] * np.exp(-t_(0.25) / 0.06), 0.075, 0.35)
        place(out, thump(150, 105, 0.08, 1.0), 0.075, 0.45)
    return fade_out(out)


def ev_wild_land(k):
    rng = np.random.default_rng(30 + k)
    out = np.zeros(int(0.55 * SR))
    at = 0.0
    for i in range(5 + k):
        place(out, tap(rng.uniform(650, 1150), seed=int(rng.integers(1e6))), at, (1.0 if i == 0 else rng.uniform(0.45, 0.8)))
        at += rng.uniform(0.032, 0.058)
    t = t_(0.5)
    ph = 2 * np.pi * midi(50 + [0, 3, 7][k]) * t + 0.6 * np.sin(2 * np.pi * 7 * t)
    thr = (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)) * env_ad(len(t), 0.01, 0.18)
    place(out, thr, 0.0, 0.35)
    return fade_out(out)


def ev_drop_land(k):
    f = [1760, 1975, 1568, 2093][k]
    out = np.zeros(int(0.45 * SR))
    parts = ((0.5, .3, .5), (1, 1, 1), (1.41, .35, .6), (2.76, .9, .9), (5.4, .55, .5))
    place(out, glass(f, 0.4, [0.2, 0.15, 0.24, 0.14][k], parts, chirp=1), 0.008, 0.8)
    t = t_(0.06)
    bl = np.sin(glide([520, 600, 480, 650][k], [1250, 1400, 1100, 1500][k], 0.06)) * env_ad(len(t), 0.002, 0.022)
    place(out, bl, 0.0, 0.95)
    place(out, click(0.004, 1500, 5000, 60 + k), 0.0, 0.8)
    place(out, thump(420, 280, 0.05, 0.4), 0.0, 0.45)
    return fade_out(out)


def ev_path_glow(k):
    f = midi(74)                                                    # D5; the scene steps the pitch (series)
    d = 0.7
    t = t_(d)
    trem = 1 + [0.3, 0.22, 0.35][k] * np.sin(2 * np.pi * [17, 22, 13][k] * t)
    rise = 2 * np.pi * np.cumsum(f * 2 ** ((t / d) * [1, 0.5, 1.5][k] / 12)) / SR
    x = np.sin(rise) + 0.25 * np.sin(2 * rise) + 0.18 * np.sin(4.2 * rise)
    if k == 1:
        x += 0.45 * np.sin(1.5 * rise)                              # with the fifth
    if k == 2:
        x += 0.3 * np.sin(0.5 * rise)                               # with the octave below
    x = x * trem * env_ad(len(t), 0.006, 0.28)
    out = np.zeros(int(d * SR))
    place(out, x, 0.0)
    place(out, celesta(f * 2, 0.4), 0.0, 0.25)
    return fade_out(out)


def ev_drop_join(k):
    f = [midi(81), midi(79), midi(84)][k]
    out = stereo(int(0.75 * SR))
    place(out, glass(f, 0.5, 0.3), 0.0, 0.8, -0.3)
    place(out, glass(f * 1.5, 0.5, 0.3), [0.07, 0.06, 0.09][k], 0.75, 0.3)
    place(out, pizz(midi(50 + [0, 3, 7][k]), 0.6, seed=40 + k), 0.0, 0.55)
    return fade_out(out)


def arpeggio(notes, gap, dur, seed=0, pan=True, bright=0.55):
    out = stereo(int(dur * SR))
    for i, m in enumerate(notes):
        place(out, harp(midi(m), min(1.8, dur), bright, seed + i), i * gap, 0.6, (((i % 3) - 1) * 0.35) if pan else 0)
    return out


def ev_win_small(k):
    notes = [[62, 65, 69, 74], [57, 62, 65, 69, 74], [65, 69, 74, 77]][k]
    out = arpeggio(notes, [0.07, 0.06, 0.08][k], 1.0, seed=50 + 10 * k)
    place(out, celesta(midi(notes[-1] + 12), 0.6), (len(notes) - 1) * 0.07, 0.35)
    return fade_out(out)


def ev_win_mid(k):
    notes = [[50, 57, 62, 65, 69, 74, 77], [53, 57, 62, 65, 69, 74], [57, 62, 65, 69, 74, 77, 81]][k]
    g = [0.055, 0.075, 0.05][k]
    out = arpeggio(notes if k != 1 else list(reversed(notes)), g, 1.5, seed=80 + 10 * k, bright=[0.55, 0.8, 0.5][k])
    place(out, pizz(midi(38 + 12), 0.6, seed=90 + k), 0.0, 0.6)
    end = (len(notes) - 1) * g
    for m in (notes[-1], notes[-2]):
        place(out, celesta(midi(m + 12), 0.7), end, 0.3, 0.2)
    return fade_out(out)


def ev_win_big(k):
    start = [50, 53, 57][k]
    notes = scale_run(start, 15, 1) if k < 2 else scale_run(start, 10, 2)
    g = 0.04 if k < 2 else 0.06
    out = arpeggio(notes, g, 2.4, seed=110 + 10 * k, bright=[0.55, 0.55, 0.85][k])
    end = (len(notes) - 1) * g
    chord = [[50, 57, 62, 65, 69], [53, 57, 62, 65, 74], [50, 57, 62, 66, 69]][k]     # 3rd take: D major (picardy)
    pad = organ([midi(m) for m in chord], 1.6, 0.1, 0.7)
    place(out, pad, end, 0.12)
    for i, m in enumerate(chord[2:]):
        place(out, bell(midi(m + 12), 1.6), end + 0.02 * i, 0.22, (i - 1) * 0.4)
    return fade_out(out)


def ev_sym_low(k):
    notes = [[62, 69], [65, 74], [57, 65], [60, 67]][k]
    out = stereo(int(0.75 * SR))
    for i, m in enumerate(notes):
        place(out, harp(midi(m), 0.75, 0.6, 140 + 3 * k + i), i * 0.045, 0.6, -0.25 + 0.5 * i)
    place(out, glass(midi(notes[-1] + 24), 0.35, 0.12), 0.05, 0.22)
    return fade_out(out)


def ev_sym_glasses(k):
    out = np.zeros(int(0.6 * SR))
    for i in range(2):
        t = t_(0.04)
        res = (np.sin(2 * np.pi * [1800, 2100, 1650][k] * (1 + 0.15 * i) * t) + 0.6 * np.sin(2 * np.pi * [3100, 3400, 2900][k] * t)) * np.exp(-t / 0.009)
        at = i * [0.028, 0.022, 0.035][k]
        place(out, res, at, 0.8 - 0.25 * i)
        place(out, click(0.003, 1500, 5000, 150 + i + 5 * k), at, (0.8 - 0.25 * i) * 1.2)
    place(out, glass([2637, 2349, 2794][k], 0.45, 0.25), 0.07, 0.4)
    place(out, thump(300, 220, 0.03, 0.2), 0.0, 0.25)
    return fade_out(out)


def ev_sym_rose(k):
    out = stereo(int(0.9 * SR))
    a, b = [(69, 74), (65, 69), (74, 77)][k]
    place(out, pizz(midi(a), 0.5, 160 + k), 0.0, 0.8, -0.2)
    place(out, pizz(midi(b), 0.6, 170 + k), 0.11, 0.8, 0.2)
    for i in range(4):
        place(out, celesta(midi(b + 24 - [2, 3, 2, 4][i] * i), 0.3), 0.2 + 0.07 * i, 0.18, 0.5 - 0.3 * i)
    return fade_out(out)


def ev_sym_vial(k):
    rng = np.random.default_rng(180 + k)
    out = np.zeros(int(0.8 * SR))
    t = t_(0.035)
    pop = np.sin(glide([950, 800, 1100][k], 300, 0.035)) * env_ad(len(t), 0.001, 0.012)
    place(out, pop, 0.0, 1.0)
    place(out, click(0.006, 400, 2200, 190 + k), 0.0, 0.8)
    at = 0.1
    for i in range(4 + k):
        f = rng.uniform(320, 720)
        d = rng.uniform(0.03, 0.06)
        b = np.sin(glide(f, f * 1.7, d)) * env_ad(int(d * SR), 0.002, d / 2.5)
        place(out, b, at, rng.uniform(0.35, 0.6))
        at += rng.uniform(0.05, 0.11)
    place(out, glass(midi([86, 84, 89][k]), 0.4, 0.15), 0.0, 0.15)
    return fade_out(out)


def ev_sym_mask(k):
    seq = [[74, 73, 74, 81], [77, 76, 77, 74, 81], [69, 70, 69, 74]][k]
    out = stereo(int(0.95 * SR))
    for i, m in enumerate(seq):
        place(out, harpsi(midi(m), 0.6 if i < len(seq) - 1 else 0.8, 200 + 7 * k + i), i * 0.055, 0.6, 0.2 * ((i % 2) * 2 - 1))
    place(out, harpsi(midi(seq[-1] - 12), 0.8, 230 + k), (len(seq) - 1) * 0.055, 0.45)
    return fade_out(out)


def ev_sym_chandelier(k):
    rng = np.random.default_rng(240 + k)
    out = stereo(int(1.3 * SR))
    tones = [86, 89, 93, 98, 101]
    for i in range(12 + 2 * k):
        m = int(rng.choice(tones))
        f = min(midi(m), 3600)
        place(out, glass(f, 0.3, 0.08, ((1, 1, 1), (2.0, .25, .5))), rng.uniform(0, 0.55) * (i / 14 + 0.2), rng.uniform(0.2, 0.45) * (1 - i / 22), rng.uniform(-0.8, 0.8))
    place(out, bell(midi([74, 77, 69][k]), 1.3, 0.8), 0.0, 0.7)
    return fade_out(out)


def ev_sym_wild(k):
    out = np.zeros(int(0.9 * SR))
    t = t_(0.9)
    f = midi([50, 43, 53][k])
    wob = np.exp(-t / 0.35)
    ph = 2 * np.pi * f * t + (f * 0.03 / 7) * wob * np.sin(2 * np.pi * 7 * t)
    x = sum(np.sin(h * ph + h) / h ** 0.9 * np.exp(-t * h / 2.5) for h in range(1, 10)) * env_ad(len(t), 0.002, 0.4)
    place(out, x, 0.0, 0.8)
    rng = np.random.default_rng(260 + k)
    at = 0.12
    for i in range([3, 6, 3][k]):
        place(out, tap(rng.uniform(700, 1100), seed=270 + 3 * k + i), at, 0.5)
        at += rng.uniform(0.05, 0.08)
    return fade_out(out)


def ev_sym_cocoon(k):
    out = np.zeros(int(0.7 * SR))
    for j, (at, g) in enumerate(((0.0, 1.0), (0.17 + 0.02 * k, 0.7))):
        place(out, thump([240, 220, 260][k] - 30 * j, [140, 130, 150][k] - 20 * j, 0.14, 1.2), at, g)
        place(out, bp(np.random.default_rng(280 + k + j).standard_normal(int(0.02 * SR)), 250, 900) * np.linspace(1, 0, int(0.02 * SR)), at, 0.35 * g)
    place(out, glass(midi([86, 88, 84][k]), 0.4, 0.12), 0.02, 0.12)
    return fade_out(out)


def ev_collect_fly(k):
    """the drop flies to the Queen Drop: a rising run of glass pings over a soft glass glide."""
    d = [0.45, 0.5, 0.4][k]
    out = np.zeros(int((d + 0.3) * SR))
    t = t_(d)
    ph = glide([700, 650, 800][k], [1900, 1700, 2100][k], d)
    x = (np.sin(ph) + 0.5 * np.sin(2 * ph + 1) + 0.3 * np.sin(3 * ph + 2) + 0.2 * np.sin(2.76 * ph))
    place(out, x * np.minimum(1, t / 0.02) * np.minimum(1, (d - t) / 0.1), 0.0, 0.35)
    run = scale_run([74, 77, 72][k], 8, [2, 2, 3][k])
    for i, m in enumerate(run):
        place(out, glass(min(midi(m), 3300), 0.25, 0.07, ((1, 1, 1), (2.76, .5, .5), (0.5, .25, .6))), i * d / 8, 0.45 + 0.07 * i)
    return fade_out(out)


def ev_queen_tick(k):
    out = np.zeros(int(0.5 * SR))
    place(out, glass(midi(86), 0.4, [0.2, 0.15, 0.25, 0.18][k], [((1, 1, 1), (2.76, .3, .5)), ((1, 1, 1), (2.0, .3, .5), (5.4, .1, .3)),
                                                                 ((1, 1, 1), (3.0, .25, .4)), ((1, 1, 1), (2.32, .35, .5), (4.25, .15, .3))][k]), 0.0, 0.7)
    place(out, pizz(midi(50), 0.45, 300 + k), 0.0, [0.7, 0.5, 0.8, 0.6][k])
    place(out, click(0.002, 2000, 5000, 310 + k), 0.0, 0.4)
    return fade_out(out)


def ev_grow(k):
    d = 0.7
    t = t_(d)
    f0, f1 = [(300, 620), (260, 560), (340, 700)][k]
    f = f0 * (f1 / f0) ** (t / d) * (1 + 0.025 * np.sin(2 * np.pi * [9, 11, 7][k] * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)) * np.minimum(1, t / 0.06) * np.minimum(1, (d - t) / 0.1) * (0.5 + 0.5 * t / d)
    out = np.zeros(int((d + 0.4) * SR))
    place(out, x, 0.0, 0.8)
    place(out, glass(f1 * 3, 0.4, 0.15), d - 0.05, 0.5)
    return fade_out(out)


def ev_retrigger(k):
    notes = scale_run([50, 53][k], 16, 1)
    out = arpeggio(notes, 0.035, 2.0, seed=320 + 20 * k, bright=0.7)
    end = 15 * 0.035
    for i, m in enumerate([74, 77, 81] if k == 0 else [77, 81, 86]):
        place(out, bell(midi(m), 1.4, 0.8), end + 0.03 * i, 0.3, (i - 1) * 0.5)
    return fade_out(out)


def ev_fs_spin(k):
    v = [(62, 69), (64, 69), (62, 67)][k]
    d = 0.35
    ph = glide(midi(v[0]), midi(v[1]), d)
    x = sum(np.sin(h * ph) / h / (1 + (h * midi(v[1]) / 2200) ** 2) for h in range(1, 12)) * env_ad(int(d * SR), 0.015, 0.2)
    out = np.zeros(int(0.5 * SR))
    place(out, x, 0.0, 0.6)
    place(out, harp(midi(v[1] + 12), 0.5, 0.7, 340 + k), 0.0, 0.6)
    place(out, tap(500 + 80 * k, 350 + k), 0.0, 0.5)
    return fade_out(out)


def ev_count_tick(k):
    out = np.zeros(int(0.2 * SR))
    f = midi(86)
    place(out, glass(f, 0.18, [0.07, 0.05, 0.09][k], [((1, 1, 1), (4, .2, .4)), ((1, 1, 1), (2.76, .25, .5)), ((1, 1, 1), (3, .2, .5))][k]), 0.0, 0.9)
    place(out, click(0.0015, 2500, 6000, 360 + k), 0.0, 0.3)
    return fade_out(out, 0.01)


def ev_count_loop(k):
    L = 2.0
    n = int(L * SR)
    out = np.zeros((n, 2))
    pat = [74, 77, 81, 77, 74, 77, 81, 86, 72, 76, 79, 76, 73, 76, 81, 85]   # Dm Dm C A (dominant) 16ths
    for i, m in enumerate(pat):
        at = i * L / 16
        x = celesta(midi(m), 0.45) * 0.5 + harp(midi(m - 12), 0.45, 0.6, 370 + i) * 0.35
        i0 = int(at * SR)
        idx = (np.arange(len(x)) + i0) % n                         # wrap the tail into the start: exact loop
        p = 0.3 * ((i % 2) * 2 - 1)
        out[idx, 0] += x * np.sqrt(0.5 * (1 - p)) * 1.41
        out[idx, 1] += x * np.sqrt(0.5 * (1 + p)) * 1.41
    return out


def ev_count_end(k):
    out = stereo(int(1.3 * SR))
    chord = [[50, 57, 62, 65, 69], [53, 57, 62, 65, 74], [50, 57, 62, 66, 69, 74]][k]
    for i, m in enumerate(chord):
        place(out, harp(midi(m), 1.3, [0.6, 0.6, 0.85][k], 380 + 7 * k + i), (0.014 * i) if k < 2 else 0.03 * (len(chord) - 1 - i), 0.5, (i / (len(chord) - 1) - 0.5) * 0.8)
    place(out, strings([midi(m) for m in chord[1:4]], 0.9, attack=0.03, release=0.5), 0.0, 0.08)
    place(out, bell(midi(chord[-1] + 12), 1.2), 0.03, 0.35)
    return fade_out(out)


def ev_bonus_card(k):
    notes = list(reversed(scale_run(62, 14, 1))) if k == 0 else scale_run(53, 14, 1)
    out = arpeggio(notes, 0.03, 2.0, seed=400 + 20 * k, bright=0.7)
    end = 13 * 0.03
    chord = [50, 57, 62, 65, 69] if k == 0 else [53, 57, 62, 65, 69]
    place(out, organ([midi(m) for m in chord], 1.5, 0.15, 0.6), end, 0.1)
    place(out, bell(midi(74), 1.5), end, 0.35)
    return fade_out(out)


def ev_total_card(k):
    out = stereo(int(2.2 * SR))
    chord = [50, 57, 62, 66, 69, 74]                                # D major: the opera resolves
    if k == 0:
        place(out, strings([midi(m) for m in chord[1:5]], 2.0, attack=0.35, release=0.8), 0.0, 0.06)
        place(out, organ([midi(m) for m in chord[:4]], 2.0, 0.3, 0.8), 0.0, 0.08)
        for i, m in enumerate(chord):
            place(out, harp(midi(m), 1.6, 0.6, 450 + i), 0.25 + 0.03 * i, 0.45, (i / 5 - 0.5) * 0.8)
        for i, m in enumerate([78, 81, 86]):
            place(out, bell(midi(m), 1.6, 0.8), 0.45 + 0.09 * i, 0.25, 0.4 * ((i % 2) * 2 - 1))
    else:                                                           # harp roll down + pizzicato cadence + celesta, no pad
        for i, m in enumerate(reversed(scale_run(62, 10, 1))):
            place(out, harp(midi(m), 1.2, 0.7, 470 + i), 0.03 * i, 0.4, (i / 9 - 0.5))
        for i, m in enumerate([45, 50]):
            place(out, pizz(midi(m + 12), 0.6, 490 + i), 0.35 + 0.22 * i, 0.8)
        for i, m in enumerate([74, 78, 81, 86, 90]):
            place(out, celesta(midi(m), 0.9), 0.6 + 0.06 * i, 0.35, (i - 2) * 0.3)
        place(out, bell(midi(62), 1.6, 1.0), 0.57, 0.4)
    return fade_out(out)


def ev_mystery_card(k):
    out = stereo(int(1.8 * SR))
    tr = strings([midi(50), midi(56)], 1.7, vib=(6, 0.005), attack=0.5, release=0.5)
    t = t_(1.7)
    tr = tr * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 6 * t)))
    place(out, tr, 0.0, 0.07)
    for i, m in enumerate([62, 65, 68, 71, 74]):                    # diminished climb
        place(out, harp(midi(m), 1.2, 0.6, 480 + i), 0.15 + 0.13 * i, 0.45, (i - 2) * 0.3)
    place(out, bell(midi(74), 1.2), 0.75, 0.3)
    return fade_out(out)


def ev_anticipation(k):
    L = 4.0
    t = np.arange(int(L * SR)) / SR
    q = lambda f: round(f * L) / L                                  # integer cycles per loop
    x = np.zeros(len(t))
    voices = [(q(midi(50)), 1.0), (q(midi(57)), 0.8), (q(midi(62)), 0.7), (q(midi(63)), 0.35), (q(midi(74)), 0.3), (q(midi(75)), 0.18)]
    for j, (f, a) in enumerate(voices):
        for dt in (-1, 0, 1):
            fv = f + dt * 0.25 * (1 + (j % 2))
            vr = [5.5, 5.75, 5.25][dt + 1]
            ph = 2 * np.pi * fv * t + (fv * 0.004 / vr) * np.sin(2 * np.pi * vr * t + j)
            h = 1
            while fv * h < 3800:
                x += a * np.sin(h * ph + 0.7 * h * j) / h / (1 + (fv * h / 1500) ** 2)
                h += 1
    bow = 0.5 + 0.5 * np.cos(2 * np.pi * 12 * t)                    # 12 strokes per second (48 per loop)
    trem = 0.45 + 0.55 * bow ** 1.6
    breath = 0.85 + 0.15 * np.sin(2 * np.pi * 0.5 * t)               # 2 swells per loop
    x = x * trem * breath
    pulse = np.zeros(len(t))                                       # low pizzicato heartbeat on beats (2 per second)
    for i in range(8):
        p = pizz(midi(38 + 12), 0.45, 500 + i) * (1.0 if i % 2 == 0 else 0.6)
        i0 = int(i * 0.5 * SR)
        idx = (np.arange(len(p)) + i0) % len(t)
        pulse[idx] += p
    return x / np.abs(x).max() * 0.75 + pulse * 0.25


def silk_crackle(dur, count, seed):
    """papery silk: a few separate tiny crackles (sparse clicks, not a noise bed)."""
    rng = np.random.default_rng(seed)
    out = np.zeros(int(dur * SR))
    for i in range(count):
        place(out, click(rng.uniform(0.001, 0.003), 900, 3800, int(rng.integers(1e6))), rng.uniform(0, dur * 0.8), rng.uniform(0.2, 0.6))
    return out


def heartbeat(at, out, g, f0, seed):
    place(out, thump(f0, f0 * 0.62, 0.16, 1.3), at, g)
    place(out, bp(np.random.default_rng(seed).standard_normal(int(0.025 * SR)), 220, 1000) * np.linspace(1, 0, int(0.025 * SR)) ** 2, at, 0.45 * g)


def ev_cocoon(level, k):
    """cocoon_land_1/2/3: a heartbeat in silk, one, two, three beats; each level higher and brighter."""
    d = [0.75, 0.9, 1.25][level]
    out = stereo(int(d * SR))
    mono = np.zeros(int(d * SR))
    f0 = [230, 250, 270][level] + [0, 15, -12][k % 3]
    beats = [[(0.0, 1.0)], [(0.0, 1.0), (0.19, 0.75)], [(0.0, 1.0), (0.17, 0.8), (0.34, 1.0)]][level]
    for j, (at, g) in enumerate(beats):
        heartbeat(at + 0.01 * k * j, mono, g, f0 + 12 * j, 600 + 10 * level + k + j)
    place(mono, silk_crackle(d * 0.6, [5, 8, 12][level] + 2 * k, 620 + 10 * level + k), 0.0, 0.5)
    place(out, mono, 0.0, 1.0)
    chime = [[74, 77, 69], [77, 81, 74], [81, 86, 84]][level][k]
    end = beats[-1][0]
    place(out, glass(midi(chime), 0.6, 0.35, ((1, 1, 1), (2.0, .3, .5), (3.0, .15, .3))), end + 0.02, [0.22, 0.3, 0.38][level], 0.3)
    if level == 2:
        for i in range(5):
            place(out, glass(midi(chime + [3, 7, 12, 15, 19][i]), 0.4, 0.15), end + 0.08 + 0.05 * i, 0.15, -0.6 + 0.3 * i)
    return fade_out(out)


def ev_cocoon_land_1(k): return ev_cocoon(0, k)
def ev_cocoon_land_2(k): return ev_cocoon(1, k)
def ev_cocoon_land_3(k): return ev_cocoon(2, k)


EVENTS = {
    'reel_start': (ev_reel_start, 3), 'reel_stop': (ev_reel_stop, 5), 'wild_land': (ev_wild_land, 3), 'drop_land': (ev_drop_land, 4),
    'path_glow': (ev_path_glow, 3), 'drop_join': (ev_drop_join, 3), 'win_small': (ev_win_small, 3), 'win_mid': (ev_win_mid, 3),
    'win_big': (ev_win_big, 3), 'sym_low': (ev_sym_low, 4), 'sym_glasses': (ev_sym_glasses, 3), 'sym_rose': (ev_sym_rose, 3),
    'sym_vial': (ev_sym_vial, 3), 'sym_mask': (ev_sym_mask, 3), 'sym_chandelier': (ev_sym_chandelier, 3), 'sym_wild': (ev_sym_wild, 3),
    'sym_cocoon': (ev_sym_cocoon, 3), 'collect_fly': (ev_collect_fly, 3), 'queen_tick': (ev_queen_tick, 4), 'grow': (ev_grow, 3),
    'retrigger': (ev_retrigger, 2), 'fs_spin': (ev_fs_spin, 3), 'count_tick': (ev_count_tick, 3), 'count_loop': (ev_count_loop, 1),
    'count_end': (ev_count_end, 3), 'bonus_card': (ev_bonus_card, 2), 'total_card': (ev_total_card, 2), 'mystery_card': (ev_mystery_card, 1),
    'anticipation': (ev_anticipation, 1),
    'cocoon_land_1': (ev_cocoon_land_1, 3), 'cocoon_land_2': (ev_cocoon_land_2, 3), 'cocoon_land_3': (ev_cocoon_land_3, 3),
}

if __name__ == '__main__':
    os.makedirs(HAM, exist_ok=True)
    only = sys.argv[1:] or list(EVENTS)
    for name in only:
        fn, n = EVENTS[name]
        for k in range(n):
            y = norm(np.asarray(fn(k), dtype=np.float64), 0.8)
            path = os.path.join(HAM, name + ('' if k == 0 else f'_{k + 1}') + '.wav')
            wavfile.write(path, SR, y.astype(np.float32))
            print(f'{os.path.basename(path):24s} {len(y) / SR:5.2f} s  {"stereo" if y.ndim == 2 else "mono"}')
