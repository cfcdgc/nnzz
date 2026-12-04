# Synthesised raw takes for the frequent small events of Peacock Limelight (BG43). ORTAK-4aralik rule 30: code synthesis first,
# ElevenLabs only for the identity events. Writes 48 kHz mono WAV into ses/kaynak/ham/ as <event>.wav, <event>_2.wav ...;
# ses-master.py masters them like any raw take. These events have no prompt ("t") in istem.json, so ses-uret.js never
# requests them from the API.   Run: python ses/kaynak/sentez.py
import os, wave
import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
HAM = os.path.join(HERE, 'ham')
os.makedirs(HAM, exist_ok=True)
rng = np.random.default_rng(4343)


def t_(d):
    return np.arange(int(d * SR)) / SR


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], btype='band', fs=SR, output='sos'), x)


def lp(x, f, order=2):
    return sosfilt(butter(order, f, btype='low', fs=SR, output='sos'), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, btype='high', fs=SR, output='sos'), x)


def env(n, a, d):                       # attack seconds, exponential decay time constant
    t = np.arange(n) / SR
    e = np.exp(-t / d)
    na = max(1, int(a * SR))
    e[:na] *= np.linspace(0, 1, na)
    return e


def thump(f0, f1, dur, dec, amp=1.0):    # pitched body that falls from f0 to f1
    t = t_(dur)
    f = f1 + (f0 - f1) * np.exp(-t / 0.04)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return amp * np.sin(ph) * env(len(t), 0.002, dec)


def noise_hit(dur, lo, hi, dec, amp=1.0, a=0.001):
    n = int(dur * SR)
    return amp * bp(rng.standard_normal(n), lo, hi) * env(n, a, dec)


def partials(fs, dur, dec, amps=None):
    t = t_(dur)
    out = np.zeros(len(t))
    for i, f in enumerate(fs):
        a = 1.0 if amps is None else amps[i]
        out += a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28)) * np.exp(-t / (dec * (1 - 0.12 * i)))
    return out * env(len(t), 0.001, 10)


def mix(dur, *parts):
    out = np.zeros(int(dur * SR))
    for off, x in parts:
        i = max(0, int(off * SR))
        n = min(len(x), len(out) - i)
        if n > 0:
            out[i:i + n] += x[:n]
    return out


import sys
ONLY = set(sys.argv[1:])


def save(name, k, x):
    if ONLY and name not in ONLY:
        return
    x = x - np.mean(x)
    x = x / (np.abs(x).max() + 1e-9) * 0.7
    fade = int(0.004 * SR)
    x[-fade:] *= np.linspace(1, 0, fade)
    fn = os.path.join(HAM, name + ('' if k == 1 else '_' + str(k)) + '.wav')
    with wave.open(fn, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
    print(os.path.basename(fn), round(len(x) / SR, 3), 's')


def sequins(dur, count, lo=2500, hi=6500, spread=0.07, amp=0.25):
    parts = []
    for _ in range(count):
        parts.append((rng.uniform(0, spread), noise_hit(0.03, lo, hi, 0.006, amp * rng.uniform(0.5, 1))))
    return mix(dur, *parts)


# spin_start: a velvet curtain swish, band sweeping up, ending on a small sequin tick
for k, (f0, f1, d) in enumerate([(350, 2600, 0.32), (300, 2200, 0.38), (420, 3000, 0.28)], 1):
    n = int(d * SR); t = np.arange(n) / SR
    x = rng.standard_normal(n)
    # time-varying band: process in short blocks
    out = np.zeros(n); blk = 480
    for i in range(0, n, blk):
        c = f0 + (f1 - f0) * (i / n) ** 0.8
        seg = bp(x[max(0, i - 2000):i + blk], c * 0.6, min(c * 1.6, 20000))[-min(blk, n - i):]
        out[i:i + len(seg)] = seg
    e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.4
    out *= e
    save('spin_start', k, mix(d + 0.06, (0, out), (d - 0.04, sequins(0.08, 3, amp=0.35)), (0, thump(220, 150, 0.12, 0.03, 0.25))))

# reel_stop: a padded velvet thud with a short sequin rattle (5 takes, each a different body)
for k, (f0, f1, dec, nb, flo, fhi) in enumerate([(380, 250, 0.05, 4, 300, 2200), (340, 220, 0.06, 3, 500, 3000), (420, 280, 0.045, 5, 200, 1600),
                                                (500, 310, 0.035, 7, 700, 3800), (450, 300, 0.04, 4, 1200, 5000)], 1):
    body = thump(f0, f1, 0.3, dec, 0.8)
    felt = noise_hit(0.12, flo, fhi, 0.03, 0.8)
    extra = [(0.004, partials([880, 1370], 0.12, 0.03, [0.6, 0.35]))] if k == 5 else []     # take 5: a wooden heel-tap on top
    save('reel_stop', k, mix(0.32, (0, body), (0, felt), (0.01, sequins(0.1, nb, amp=0.22)), *extra))

# anticipation: a steady snare-brush roll with a soft tom pulse on every beat (loop, 4 s at 120 BPM = 8 beats)
for k, (rate, tom) in enumerate([(15.0, 98), (17.0, 110)], 1):
    D = 4.0; parts = []
    for i in range(int(D * rate)):
        parts.append((i / rate + rng.uniform(-0.004, 0.004), noise_hit(0.08, 1200, 5200, 0.022, rng.uniform(0.35, 0.5), a=0.003)))
    for b in range(8):
        parts.append((b * 0.5, thump(tom * 1.3, tom, 0.35, 0.11, 0.9 if b % 2 == 0 else 0.6)))
        parts.append((b * 0.5, noise_hit(0.1, 200, 900, 0.03, 0.3)))
    save('anticipation', k, mix(D, *parts))

# anticipation_end: a hand-damped cymbal hit with a kick (the roll is cut on the hit)
for k, (lo, dec) in enumerate([(2200, 0.18), (1800, 0.22), (2600, 0.15)], 1):
    cym = noise_hit(0.5, lo, 7000, dec, 0.7)
    save('anticipation_end', k, mix(0.5, (0, thump(240, 150, 0.4, 0.08, 0.7)), (0, cym), (0, noise_hit(0.05, 400, 2000, 0.01, 0.5))))

# land_letter: a playing-card-like flick on velvet (soft, short)
for k, (lo, hi, f) in enumerate([(1200, 4000, 420), (1500, 4500, 380), (800, 2800, 620), (2400, 7000, 540)], 1):
    extra = [(0.05, noise_hit(0.06, lo * 1.6, hi * 1.4, 0.008, 0.45))] if k == 2 else []     # take 2: a double flick (card snapped twice)
    save('land_letter', k, mix(0.2, (0, noise_hit(0.08, lo, hi, 0.012, 0.8)), (0, thump(f, f * 0.8, 0.12, 0.02, 0.35)), (0.005, noise_hit(0.08, 300, 1200, 0.02, 0.3)), *extra))

# land_high: a jewel set down on a glass tray: an inharmonic clink over a small soft knock
for k, fs in enumerate([(2150, 3370, 5210), (1890, 3010, 4730), (2420, 3650, 5600)], 1):
    cl = partials(fs, 0.35, 0.07, (0.6, 0.45, 0.3))
    save('land_high', k, mix(0.36, (0, cl), (0, noise_hit(0.05, 900, 4000, 0.008, 0.7)), (0, thump(300, 220, 0.12, 0.025, 0.4))))

# spot_land: a theatre spotlight switched on: a heavy switch clack and a short metal hood ring
for k, (f, fs) in enumerate([(230, (610, 1460, 2330)), (210, (560, 1390, 2210)), (250, (650, 1520, 2480))], 1):
    clack = noise_hit(0.04, 1500, 5000, 0.006, 0.9)
    save('spot_land', k, mix(0.45, (0, clack), (0.006, thump(f * 1.4, f, 0.4, 0.06, 0.6)), (0.006, partials(fs, 0.4, 0.09, (0.35, 0.25, 0.15)))))

# count_tick: one tiny sequin-and-coin tick (a series: the engine raises its pitch step by step)
for k, fs in enumerate([(1760, 2790), (1980, 3110), (1640, 2600), (2090, 3320)], 1):
    save('count_tick', k, mix(0.22, (0, partials(fs, 0.2, 0.035, (0.5, 0.3))), (0, noise_hit(0.03, 1500, 5000, 0.004, 0.6)), (0, thump(500, 380, 0.08, 0.015, 0.3))))


# ---- round 2 (after master-2): ElevenLabs gave only hiss (> 8 kHz) or sub for the jewellery and the microphone; these
# are built here from metal partials in the 1-5 kHz band with a small knock under them (win role: tonal is fine)
def vib(f, dur, dec, trem=5.5, amp=1.0):           # vibraphone-like bar: fundamental + 4th partial, motor tremolo
    t = t_(dur)
    x = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * f * 3.98 * t) * np.exp(-t / (dec * 0.3))
    return amp * x * np.exp(-t / dec) * (1 - 0.25 * (0.5 + 0.5 * np.sin(2 * np.pi * trem * t))) * env(len(t), 0.002, 10)


# sym_glove: a gold bangle spun on the wrist: clinks speeding up, then caught (last clink + glove pat)
for k, (base, nclk) in enumerate([(2150, 6), (1900, 7), (2400, 5)], 1):
    parts, tt = [], 0.0
    for i in range(nclk):
        g = 0.11 * (0.78 ** i)
        parts.append((tt, partials((base * rng.uniform(0.97, 1.03), base * 1.57, base * 2.43), 0.12, 0.03, (0.5, 0.35, 0.2)) * (0.5 + 0.05 * i)))
        tt += g
    parts.append((tt + 0.02, partials((base * 0.9, base * 1.42, base * 2.31), 0.5, 0.12, (0.7, 0.4, 0.25))))
    parts.append((tt + 0.02, noise_hit(0.08, 300, 1500, 0.02, 0.5)))
    parts.append((tt + 0.02, thump(260, 190, 0.2, 0.04, 0.35)))
    save('sym_glove', k, mix(tt + 0.6, *parts))

# sym_necklace: a string of pearls poured into a glass dish: a cascade of tiny clicks and a soft glass ring
for k, (n, ring) in enumerate([(26, (1480, 2350, 3610)), (22, (1320, 2110, 3280))], 1):          # take 3 is ElevenLabs
    parts = []
    for i in range(n):
        tt = 0.5 * (i / n) ** 1.3 + rng.uniform(0, 0.015)
        parts.append((tt, noise_hit(0.03, 1800, 4800, 0.005, rng.uniform(0.25, 0.5) * (1 - 0.5 * i / n))))
        if i % 4 == 0:
            parts.append((tt, partials((rng.uniform(2200, 3400),), 0.06, 0.015, (0.25,))))
    parts.append((0.0, partials(ring, 0.8, 0.2, (0.35, 0.25, 0.15))))
    parts.append((0.0, thump(330, 250, 0.15, 0.03, 0.3)))
    save('sym_necklace', k, mix(0.85, *parts))

# sym_mic: two finger taps on a chrome microphone and a short warm vibraphone chord (the singer's cue)
for k, ch in enumerate([(523.3, 659.3, 784.0), (587.3, 740.0, 880.0), (493.9, 622.3, 740.0)], 1):
    taps = [(0.0, noise_hit(0.04, 1500, 4500, 0.006, 0.7)), (0.0, thump(240, 170, 0.12, 0.03, 0.5)),
            (0.13, noise_hit(0.04, 1500, 4500, 0.006, 0.6)), (0.13, thump(240, 170, 0.12, 0.03, 0.45))]
    chord = [(0.24 + 0.03 * i, vib(f, 0.7, 0.35, amp=0.45)) for i, f in enumerate(ch)]
    save('sym_mic', k, mix(0.95, *(taps + chord)))

# win_small (take 2): two quick vibraphone notes over a light glass clink
save('win_small', 2, mix(0.7, (0, vib(784.0, 0.5, 0.25, amp=0.5)), (0.11, vib(1046.5, 0.55, 0.3, amp=0.5)), (0, partials((2630, 4110), 0.2, 0.05, (0.3, 0.15)))))

# limelight_up (takes 2-3): a stage lamp switched on: a heavy clack and a hum that rises into a bright vibraphone shimmer
for k, (f0, f1) in enumerate([(110, 220), (98, 196)], 2):
    t = t_(1.0); f = f0 + (f1 - f0) * np.clip(t / 0.7, 0, 1) ** 1.5
    hum = sum(np.sin(2 * np.pi * np.cumsum(f * h) / SR) / h for h in (1, 2, 3, 4, 5)) * np.minimum(1, t / 0.15) * np.exp(-np.maximum(0, t - 0.7) / 0.12) * 0.35
    save('limelight_up', k, mix(1.0, (0, noise_hit(0.05, 1500, 5000, 0.007, 0.8)), (0, thump(300, 180, 0.2, 0.04, 0.6)), (0, hum),
                                (0.55, vib(f1 * 4, 0.45, 0.25, amp=0.35)), (0.6, vib(f1 * 5, 0.4, 0.22, amp=0.3))))
