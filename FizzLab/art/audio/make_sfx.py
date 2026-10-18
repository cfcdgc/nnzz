"""Fizz Lab sound effects, synthesized from code (no samples, no AI, fully owned).
Runs in Blender's Python (numpy + Blender's audio library write the MP3s):
    blender --background --factory-startup --python make_sfx.py -- <outdir> [names...]
Every sound starts on its first sample, peaks at -1 dBFS at most and sits in a loudness band for its role."""
import sys, os, math
import numpy as np

SR = 44100
rng = np.random.default_rng(7)
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'sfx')
ONLY = argv[1:]
os.makedirs(OUT, exist_ok=True)


# ---------------------------------------------------------------- building blocks
def t_axis(dur):
    return np.arange(int(dur * SR)) / SR


def note(name):
    """'C5' -> Hz."""
    names = {'C': -9, 'C#': -8, 'D': -7, 'D#': -6, 'E': -5, 'F': -4, 'F#': -3, 'G': -2, 'G#': -1, 'A': 0, 'A#': 1, 'B': 2}
    k, o = (name[:2], name[2:]) if name[1] == '#' else (name[:1], name[1:])
    return 440.0 * 2 ** ((names[k] + 12 * (int(o) - 4)) / 12)


def adsr(n, a=0.002, d=0.1, s=0.0, r=0.05, curve=4.0):
    """Attack (linear), exponential decay to sustain level s, release at the end."""
    t = np.arange(n) / SR
    e = np.where(t < a, t / max(a, 1e-6), s + (1 - s) * np.exp(-(t - a) / max(d, 1e-6) * curve / 4))
    rel = int(r * SR)
    if rel and rel < n:
        e[-rel:] *= np.linspace(1, 0, rel) ** 2
    return e


def expdec(n, tau):
    return np.exp(-np.arange(n) / SR / tau)


def sine(f, dur, phase=0.0):
    t = t_axis(dur)
    if callable(f):
        ph = 2 * np.pi * np.cumsum(f(t)) / SR
    else:
        ph = 2 * np.pi * f * t
    return np.sin(ph + phase)


def sweep(f0, f1, dur, shape=1.0):
    """Frequency glide f0 -> f1 (shape > 1 = slow start)."""
    return lambda t: f0 + (f1 - f0) * (t / dur) ** shape


def marimba(f, dur, bright=1.0):
    """Candy-like mallet tone: fundamental + 4x and 9.9x partials that die fast."""
    n = int(dur * SR)
    y = sine(f, dur) * expdec(n, 0.35 * (440 / f) ** 0.3)
    y += 0.35 * bright * sine(f * 4.0, dur) * expdec(n, 0.06)
    y += 0.12 * bright * sine(f * 9.9, dur) * expdec(n, 0.02)
    return y * adsr(n, a=0.001, d=10, s=1.0, r=0.02)


def bell(f, dur, ratio=3.5, index=3.0, tau=0.6):
    """FM bell: a bright attack that mellows as the modulation index decays."""
    t = t_axis(dur); n = len(t)
    idx = index * np.exp(-t / (tau * 0.4))
    y = np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * f * ratio * t))
    y += 0.25 * np.sin(2 * np.pi * f * 2.76 * t) * expdec(n, tau * 0.35)
    return y * expdec(n, tau) * adsr(n, a=0.001, d=10, s=1.0, r=0.03)


def glass(f, dur, tau=0.8):
    """Wine-glass ping: pure partials, slightly detuned for shimmer."""
    t = t_axis(dur); n = len(t)
    y = np.sin(2 * np.pi * f * t) + 0.6 * np.sin(2 * np.pi * f * 1.003 * t) + 0.25 * np.sin(2 * np.pi * f * 2.0 * t)
    return y * expdec(n, tau) * adsr(n, a=0.003, d=10, s=1.0, r=0.03) / 1.6


def noise(dur):
    return rng.standard_normal(int(dur * SR))


def band(x, lo, hi, soft=0.3):
    """Static band-pass in the frequency domain (smooth edges)."""
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    m = 1 / (1 + np.exp(-(np.log(f + 1) - np.log(lo)) / soft)) * 1 / (1 + np.exp((np.log(f + 1) - np.log(hi)) / soft))
    return np.fft.irfft(X * m, len(x))


def swept_band(x, fc, q=1.2):
    """Band-pass whose centre follows fc(t) (Hz), via short overlapping FFT frames."""
    N, H = 1024, 256
    win = np.hanning(N)
    pad = np.concatenate([np.zeros(N), x, np.zeros(N)])
    out = np.zeros_like(pad); norm = np.zeros_like(pad)
    freqs = np.fft.rfftfreq(N, 1 / SR)
    for start in range(0, len(pad) - N, H):
        tc = max(0.0, (start - N + N / 2) / SR)
        c = fc(min(tc, len(x) / SR))
        g = np.exp(-0.5 * ((np.log(freqs + 1) - np.log(c)) / (0.35 / q)) ** 2)
        seg = np.fft.irfft(np.fft.rfft(pad[start:start + N] * win) * g, N)
        out[start:start + N] += seg * win; norm[start:start + N] += win ** 2
    return (out / np.maximum(norm, 1e-6))[N:N + len(x)]


def lowpass(x, fc):
    return band(x, 10, fc, soft=0.25)


def place(dst, src, at, gain=1.0):
    i = int(at * SR)
    if i >= len(dst):
        return dst
    m = min(len(src), len(dst) - i)
    dst[i:i + m] += src[:m] * gain
    return dst


def mix(dur, *parts):
    """parts: (signal, start_seconds, gain)"""
    out = np.zeros(int(dur * SR))
    for sig, at, g in parts:
        place(out, sig, at, g)
    return out


def reverb(x, size=0.6, wet=0.22, bright=6000):
    """Stereo convolution reverb with a synthetic decaying-noise impulse; returns (n, 2)."""
    n = int(size * SR)
    t = np.arange(n) / SR
    out = []
    for seed in (11, 23):
        r = np.random.default_rng(seed).standard_normal(n) * np.exp(-t / (size / 5))
        r = lowpass(r, bright); r[: int(0.012 * SR)] = 0       # a little pre-delay
        r /= np.sqrt((r ** 2).sum()) + 1e-9
        L = len(x) + n
        y = np.fft.irfft(np.fft.rfft(x, L) * np.fft.rfft(r, L), L)[: len(x) + n]
        out.append(y)
    dry = np.concatenate([x, np.zeros(n)])
    st = np.stack([dry + wet * out[0] * 3, dry + wet * out[1] * 3], axis=1)
    return st


def stereo(x, width=0.0):
    if x.ndim == 2:
        return x
    if width <= 0:
        return np.stack([x, x], axis=1)
    d = int(0.0007 * SR)
    l = x; r = np.concatenate([np.zeros(d), x[:-d]])
    return np.stack([l * (1 + width * 0.2), r * (1 - width * 0.2)], axis=1)


def finish(x, rms_db, tail=0.03):
    """Trim silence after the tail, fade out, set loudness, keep peaks below -1 dBFS (soft limiter)."""
    x = stereo(x)
    mag = np.abs(x).max(axis=1)
    last = np.nonzero(mag > mag.max() * 10 ** (-60 / 20))[0]
    end = min(len(x), (last[-1] if len(last) else len(x)) + int(tail * SR))
    x = x[:end]
    fade = int(0.012 * SR)
    x[-fade:] *= np.linspace(1, 0, fade)[:, None]
    x[: int(0.0015 * SR)] *= np.linspace(0, 1, int(0.0015 * SR))[:, None]   # no click on the first sample
    # loudness of the loudest 0.3 s (build-ups start quiet; long tails should not drag the level down)
    p = (x ** 2).mean(axis=1)
    w = min(len(p), int(0.3 * SR))
    c = np.concatenate([[0], np.cumsum(p)])
    rms = np.sqrt(((c[w:] - c[:-w]) / w).max()) + 1e-9
    x = x * (10 ** (rms_db / 20) / rms)
    ceil = 10 ** (-1 / 20)
    x = np.tanh(x / ceil) * ceil if np.abs(x).max() > ceil * 0.8 else x
    return x.astype(np.float32)


# ---------------------------------------------------------------- the sounds (names match game/assets/sfx/*.mp3)
LEVEL = {'ui': -22, 'tick': -24, 'hit': -19, 'event': -17, 'big': -15}
S = {}


def snd(level):
    def deco(fn):
        S[fn.__name__] = (fn, LEVEL[level])
        return fn
    return deco


@snd('ui')
def ui_click():
    n = noise(0.05); click = band(n, 1800, 6000) * expdec(len(n), 0.006)
    pop = sine(sweep(900, 1500, 0.05), 0.05) * expdec(int(0.05 * SR), 0.012)
    return mix(0.06, (click, 0, 0.6), (pop, 0, 0.8))


@snd('hit')
def land():
    # gummy thump: a pitch-dropping body and a soft tap on top
    body = sine(sweep(170, 70, 0.14, 0.6), 0.14) * expdec(int(0.14 * SR), 0.045)
    tap = band(noise(0.04), 800, 3500) * expdec(int(0.04 * SR), 0.008)
    squish = sine(sweep(420, 260, 0.06), 0.06) * expdec(int(0.06 * SR), 0.02)
    return mix(0.16, (body, 0, 1.0), (tap, 0, 0.35), (squish, 0.004, 0.25))


@snd('hit')
def heavy_land():
    body = sine(sweep(120, 42, 0.45, 0.5), 0.45) * expdec(int(0.45 * SR), 0.12)
    crack = band(noise(0.12), 200, 2500) * expdec(int(0.12 * SR), 0.03)
    ring = glass(note('E5'), 0.5, tau=0.25)
    return reverb(mix(0.5, (body, 0, 1.0), (crack, 0, 0.5), (ring, 0.01, 0.12)), size=0.5, wet=0.15)


@snd('hit')
def burst():
    # juicy candy pop: a fast rising blip, a wet splat and a sparkle
    blip = sine(sweep(380, 1500, 0.045, 0.7), 0.045) * adsr(int(0.045 * SR), a=0.001, d=0.03)
    splat = swept_band(noise(0.16), lambda t: 2600 - 9000 * t, q=0.9) * expdec(int(0.16 * SR), 0.035)
    spark = glass(note('E7'), 0.25, tau=0.07)
    return mix(0.25, (blip, 0, 0.9), (splat, 0.008, 0.55), (spark, 0.02, 0.18))


@snd('event')
def win_chime():
    notes = ['C6', 'E6', 'G6', 'C7']
    parts = [(marimba(note(k), 0.9), i * 0.055, 0.8 - i * 0.1) for i, k in enumerate(notes)]
    parts += [(glass(note('G7'), 0.9, tau=0.4), 0.17, 0.2)]
    return reverb(mix(1.0, *parts), size=0.8, wet=0.2)


@snd('event')
def orb_fly():
    wh = swept_band(noise(0.55), lambda t: 500 + 5000 * (t / 0.55) ** 1.5, q=1.4) * adsr(int(0.55 * SR), a=0.12, d=0.4, s=0.0, r=0.05)
    zing = sine(sweep(600, 1900, 0.5, 1.3), 0.5) * adsr(int(0.5 * SR), a=0.08, d=0.35) * 0.25
    return stereo(mix(0.6, (wh, 0, 0.8), (zing, 0, 1.0)), width=1.0)


@snd('event')
def mult_hit():
    hit = bell(note('A5'), 0.6, ratio=3.5, index=4.0, tau=0.35)
    thump = sine(sweep(160, 60, 0.12), 0.12) * expdec(int(0.12 * SR), 0.04)
    return reverb(mix(0.6, (hit, 0, 0.7), (thump, 0, 0.7)), size=0.6, wet=0.18)


@snd('tick')
def coin_tick():
    return mix(0.08, (bell(note('E7'), 0.08, ratio=2.0, index=1.5, tau=0.03), 0, 1.0),
               (band(noise(0.02), 4000, 9000) * expdec(int(0.02 * SR), 0.004), 0, 0.3))


@snd('event')
def scatter():
    # a Bonus symbol lands: magic chime (the game raises its pitch for every Bonus)
    parts = [(bell(note('C6'), 0.8, ratio=1.4, index=2.5, tau=0.5), 0, 0.8), (bell(note('G6'), 0.7, ratio=1.4, index=2.0, tau=0.45), 0.06, 0.5)]
    sh = swept_band(noise(0.7), lambda t: 6000 + 4000 * t, q=2.0) * adsr(int(0.7 * SR), a=0.05, d=0.4) * 0.15
    thump = sine(sweep(140, 60, 0.15), 0.15) * expdec(int(0.15 * SR), 0.05)
    return reverb(mix(0.8, *parts, (sh, 0.02, 1.0), (thump, 0, 0.6)), size=1.0, wet=0.25)


@snd('event')
def antic():
    # anticipation: a rising, tightening tension that starts immediately
    d = 1.9
    rise = sum(sine(sweep(f, f * 2.0, d, 1.6), d) for f in (110, 110 * 1.5, 220.7)) / 3
    rise *= adsr(int(d * SR), a=0.06, d=10, s=1.0, r=0.15)
    trem = 0.75 + 0.25 * np.sin(2 * np.pi * np.cumsum(4 + 10 * t_axis(d) / d) / SR)
    hiss = swept_band(noise(d), lambda t: 800 + 4000 * (t / d) ** 2, q=1.0) * adsr(int(d * SR), a=0.2, d=10, s=1.0, r=0.15) * 0.4
    return stereo(mix(d, (rise * trem, 0, 0.9), (hiss, 0, 1.0)), width=0.8)


def fanfare(chord, arp, dur, sparkle=True):
    parts = []
    for i, k in enumerate(chord):
        f = note(k)
        tone = sum(np.sin(2 * np.pi * f * h * t_axis(dur)) / h ** 1.3 for h in (1, 2, 3, 4)) * adsr(int(dur * SR), a=0.02, d=0.9, s=0.35, r=0.4)
        parts.append((tone, 0.0 + i * 0.01, 0.35))
    for i, k in enumerate(arp):
        parts.append((marimba(note(k), 0.7), 0.05 + i * 0.07, 0.7))
    if sparkle:
        for i in range(10):
            parts.append((glass(note('C7') * 2 ** (rng.integers(0, 12) / 12), 0.5, tau=0.15), 0.1 + i * 0.09, 0.12))
    return reverb(mix(dur, *parts), size=1.4, wet=0.28)


@snd('big')
def bonus_trigger():
    return fanfare(['C4', 'E4', 'G4', 'C5'], ['C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7'], 2.3)


@snd('big')
def bonus_total():
    return fanfare(['F4', 'A4', 'C5', 'F5'], ['C6', 'A5', 'F5', 'C6', 'F6'], 2.3)


@snd('big')
def big_win():
    a = fanfare(['C4', 'G4', 'C5', 'E5'], ['C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7', 'E7'], 2.2)
    b = fanfare(['F4', 'A4', 'C5', 'F5'], ['F5', 'A5', 'C6', 'F6'], 1.6, sparkle=False)
    out = np.zeros((int(3.6 * SR), 2)); place(out, a, 0); place(out, b, 1.1, 0.8)
    return out


@snd('big')
def stage_up():
    d = 1.4
    rise = swept_band(noise(0.6), lambda t: 400 + 7000 * (t / 0.6) ** 2, q=1.3) * adsr(int(0.6 * SR), a=0.4, d=0.2, s=0.0, r=0.02)
    chord = fanfare(['G4', 'B4', 'D5'], ['G5', 'B5', 'D6', 'G6'], d - 0.5, sparkle=True)
    out = np.zeros((int(d * SR), 2)); place(out, stereo(rise), 0, 0.7); place(out, chord, 0.5)
    return out


@snd('event')
def spins_add():
    return reverb(mix(0.7, *[(marimba(note(k), 0.5), i * 0.065, 0.8) for i, k in enumerate(['G5', 'C6', 'E6', 'G6'])]), size=0.7, wet=0.2)


@snd('event')
def chain():
    # tumble chain step (the game raises the pitch with every step)
    return reverb(mix(0.45, (marimba(note('D6'), 0.4), 0, 0.8), (glass(note('A6'), 0.35, tau=0.12), 0.03, 0.25)), size=0.5, wet=0.15)


@snd('event')
def fizzle():
    # a big orb or a MAX letter goes out: a deflating fizz
    d = 0.85
    fz = swept_band(noise(d), lambda t: 5000 * np.exp(-t * 3.2) + 300, q=1.1) * adsr(int(d * SR), a=0.01, d=0.5)
    down = sine(sweep(700, 160, d, 0.7), d) * adsr(int(d * SR), a=0.01, d=0.45) * 0.4
    return mix(d, (fz, 0, 0.9), (down, 0, 1.0))


def max_letter_of(root):
    boom = sine(sweep(110, 45, 0.6, 0.5), 0.6) * expdec(int(0.6 * SR), 0.18)
    gold = bell(root, 1.1, ratio=2.0, index=3.5, tau=0.55) + 0.5 * bell(root * 1.5, 1.1, ratio=2.0, index=2.0, tau=0.45)
    crack = band(noise(0.08), 300, 4000) * expdec(int(0.08 * SR), 0.015)
    return reverb(mix(1.1, (boom, 0, 0.9), (gold, 0.005, 0.5), (crack, 0, 0.4)), size=1.0, wet=0.25)


@snd('event')
def max_letter():
    return max_letter_of(note('C5'))


@snd('event')
def max_letter_m():
    return max_letter_of(note('C5'))


@snd('event')
def max_letter_a():
    return max_letter_of(note('E5'))


@snd('event')
def max_letter_x():
    return max_letter_of(note('G5'))


@snd('big')
def max_ignite():
    d = 3.0
    boom = sine(sweep(90, 35, 1.2, 0.5), 1.2) * expdec(int(1.2 * SR), 0.4)
    rise = swept_band(noise(0.9), lambda t: 300 + 9000 * (t / 0.9) ** 2, q=1.2) * adsr(int(0.9 * SR), a=0.7, d=0.2, s=0, r=0.02)
    out = np.zeros((int(d * SR), 2))
    place(out, stereo(rise, 0.8), 0, 0.6)
    place(out, stereo(boom), 0.85, 1.0)
    place(out, fanfare(['C4', 'G4', 'C5', 'E5', 'G5'], ['C6', 'E6', 'G6', 'C7', 'E7', 'G7'], 2.1), 0.85, 0.9)
    return out


@snd('big')
def storm_surge():
    d = 1.5
    zap = sine(lambda t: 800 + 400 * np.sin(2 * np.pi * 37 * t) + 1500 * t, d) * adsr(int(d * SR), a=0.01, d=0.25) * 0.4
    crackle = band(noise(d), 1500, 9000) * (rng.random(int(d * SR)) > 0.985) * 3
    rumble = lowpass(noise(d), 180) * adsr(int(d * SR), a=0.05, d=0.7) * 3
    wh = swept_band(noise(d), lambda t: 3000 * np.exp(-t * 2) + 300, q=1.0) * adsr(int(d * SR), a=0.02, d=0.6)
    return reverb(mix(d, (zap, 0, 1.0), (crackle * expdec(int(d * SR), 0.4), 0, 0.5), (rumble, 0, 0.8), (wh, 0, 0.7)), size=1.2, wet=0.25)


@snd('ui')
def panel():
    d = 0.32
    wh = swept_band(noise(d), lambda t: 900 + 3500 * (t / d), q=1.5) * adsr(int(d * SR), a=0.06, d=0.15)
    pop = sine(sweep(500, 900, 0.06), 0.06) * expdec(int(0.06 * SR), 0.02)
    return mix(d, (wh, 0, 0.8), (pop, 0.05, 0.4))


@snd('ui')
def spin_start():
    d = 0.42
    wh = swept_band(noise(d), lambda t: 1600 - 1100 * (t / d), q=1.3) * adsr(int(d * SR), a=0.02, d=0.25)
    clack = band(noise(0.03), 1200, 5000) * expdec(int(0.03 * SR), 0.006)
    bub = sine(sweep(300, 700, 0.08), 0.08) * expdec(int(0.08 * SR), 0.025)
    return mix(d, (clack, 0, 0.6), (bub, 0.005, 0.6), (wh, 0.01, 0.6))


@snd('big')
def studio_sting():
    # AsteraWorks: a celestial chime and a warm pad
    d = 2.8
    pad = sum(sine(note(k), d) for k in ('C4', 'G4', 'E5')) / 3 * adsr(int(d * SR), a=0.5, d=10, s=1.0, r=1.2) * 0.5
    parts = [(pad, 0, 1.0)]
    for i, k in enumerate(['G5', 'C6', 'E6', 'G6', 'C7']):
        parts.append((glass(note(k), 1.8, tau=0.7), 0.25 + i * 0.16, 0.45))
    return reverb(mix(d, *parts), size=1.8, wet=0.35)


# ---------------------------------------------------------------- write
def write_mp3(path, x):
    import aud
    s = aud.Sound.buffer(np.ascontiguousarray(x, dtype=np.float32), SR)
    s.write(path, rate=SR, channels=aud.CHANNELS_STEREO, format=aud.FORMAT_FLOAT32,
            container=aud.CONTAINER_MP3, codec=aud.CODEC_MP3, bitrate=160000)


for name, (fn, level) in S.items():
    if ONLY and name not in ONLY:
        continue
    x = finish(fn(), level)
    write_mp3(os.path.join(OUT, name + '.mp3'), x)
    print('SFX', name, round(len(x) / SR, 2), 's')
