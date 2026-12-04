"""Hyena Overdue (BG38): the sound events built in code (0 credits; ORTAK-4aralik rule 30: synthesis first, ElevenLabs only for
identity events). Writes art/ses/ham/<event>.wav, <event>_2.wav ... (48 kHz stereo 16 bit) for every event of istem.json marked
"sentez": true; ses-master.py then trims, levels and encodes them like any raw take.
World: a steel tow-truck bed, chains, ratchets, rubber tags, a brass bell on the rail. Buns: bright, dry, short.
    python art/ses/sentez.py [event ...]"""
import os, sys, json, wave
import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
HAM = os.path.join(HERE, 'ham')
rng = np.random.default_rng(3811)


def t_(sec):
    return np.arange(int(SR * sec)) / SR


def bp(x, lo, hi, order=2):
    sos = butter(order, [lo / (SR / 2), min(hi, SR / 2 - 100) / (SR / 2)], btype='band', output='sos')
    return sosfilt(sos, x)


def hp(x, f):
    return sosfilt(butter(2, f / (SR / 2), btype='high', output='sos'), x)


def lp(x, f):
    return sosfilt(butter(2, f / (SR / 2), btype='low', output='sos'), x)


def env(n, a, d, shape=1.0):
    """attack a s (linear), exponential decay with time constant d s"""
    tt = np.arange(n) / SR
    e = np.exp(-np.maximum(tt - a, 0) / d) ** shape
    if a > 0:
        e = np.where(tt < a, tt / a, e)
    return e


def noise(sec):
    return rng.standard_normal(int(SR * sec))


def sine(f, sec, ph=0.0):
    tt = t_(sec)
    if callable(f):
        return np.sin(2 * np.pi * np.cumsum(f(tt)) / SR + ph)
    return np.sin(2 * np.pi * f * tt + ph)


def place(dst, src, at):
    i = int(at * SR)
    j = min(len(dst), i + len(src))
    if i < len(dst):
        dst[i:j] += src[:j - i]
    return dst


def metal(f0, ratios, dec, sec, amps=None):
    """struck metal: inharmonic partials, the high ones die faster"""
    out = np.zeros(int(SR * sec))
    for k, r in enumerate(ratios):
        a = (amps[k] if amps else 1.0 / (1 + k * 0.6))
        out += a * sine(f0 * r * (1 + rng.uniform(-0.004, 0.004)), sec, rng.uniform(0, 6.28)) * env(len(out), 0.0008, dec / (1 + 0.35 * k))
    return out


def knock(f, sec, dec=0.05, drop=0.25):
    """a body knock: pitch falling fast, plus a short noise click"""
    s = sine(lambda tt: f * (1 + drop * np.exp(-tt / 0.012)), sec) * env(int(SR * sec), 0.0005, dec)
    c = bp(noise(sec), 1500, 6000) * env(int(SR * sec), 0.0002, 0.004) * 0.5
    return s + c


def bell(f0, sec, dec=0.6):
    return metal(f0, [1, 2.0, 2.76, 4.07, 5.4], dec, sec, [1, 0.45, 0.5, 0.22, 0.15])


def marimba(f, sec, dec=0.25):
    x = sine(f, sec) + 0.35 * sine(f * 4.0, sec) * env(int(SR * sec), 0.0005, dec / 4) + 0.15 * sine(f * 10, sec) * env(int(SR * sec), 0.0003, 0.01)
    return x * env(int(SR * sec), 0.001, dec)


def note(semi, base=523.25):
    return base * 2 ** (semi / 12)


def ratchet(sec, rate0, rate1, f=1800):
    """ratchet clicks whose rate glides from rate0 to rate1 per second"""
    out = np.zeros(int(SR * sec)); tt = 0.0
    while tt < sec - 0.02:
        r = rate0 + (rate1 - rate0) * (tt / sec)
        c = bp(noise(0.02), f * 0.6, f * 1.6) * env(int(SR * 0.02), 0.0003, 0.003) + 0.6 * knock(f * 0.25, 0.02, 0.004, 0.1)
        place(out, c * rng.uniform(0.75, 1.0), tt)
        tt += 1.0 / r
    return out


def whoosh(sec, lo=300, hi=2500, peak=0.6):
    n = noise(sec); e = np.sin(np.pi * np.clip(t_(sec) / sec, 0, 1) ** (peak / (1 - peak + 1e-6) * 0.5 + 0.5)) ** 2
    return bp(n, lo, hi) * e


def norm(x, pk=0.8):
    m = np.abs(x).max()
    return x * (pk / m) if m > 0 else x


def stereo(x, width=0.12, pan=0.0):
    d = int(SR * 0.0007)
    l = x.copy(); r = np.concatenate([np.zeros(d), x[:-d]]) if d else x.copy()
    r = (1 - width) * x + width * r
    gl, gr = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    return np.stack([l * gl * 1.41, r * gr * 1.41], 1)


def fade(x, a=0.002, b=0.02):
    n = len(x); e = np.ones(n)
    na, nb = int(a * SR), int(b * SR)
    if na: e[:na] = np.linspace(0, 1, na)
    if nb: e[-nb:] = np.minimum(e[-nb:], np.linspace(1, 0, nb))
    return x * e


# ---------- the events (each returns a list of takes, mono or stereo) ----------
def spin_start():
    out = []
    for k, (r0, r1, f) in enumerate([(18, 40, 1700), (24, 46, 2100), (14, 34, 1500)]):
        x = np.zeros(int(SR * 0.6)); place(x, ratchet(0.32, r0, r1, f), 0.0); place(x, whoosh(0.45, 350, 2600) * 0.9, 0.08)
        place(x, knock(220 + 30 * k, 0.12, 0.04) * 0.8, 0.0)
        out.append(x)
    return out


def reel_stop():
    out = []
    for k in range(5):
        f = [165, 182, 150, 196, 174][k]
        x = knock(f, 0.35, 0.07, 0.35) * 1.0 + 0.45 * metal(f * 3.1, [1, 1.62, 2.43, 3.3], 0.06, 0.35) + 0.25 * lp(noise(0.35), 900) * env(int(SR * 0.35), 0.0005, 0.03)
        out.append(x)
    return out


def land_high():
    out = []
    for k, f in enumerate([610, 540, 690]):
        x = 0.8 * knock(190 + 20 * k, 0.6, 0.05) + metal(f, [1, 1.47, 2.09, 2.73, 3.6], 0.22, 0.6)
        out.append(x)
    return out


def bonus_land():
    out = []
    for k, f in enumerate([880, 988, 784, 1047]):
        x = bell(f, 1.0, 0.55) + 0.5 * knock(200, 1.0, 0.04) + 0.3 * bell(f * 1.5, 1.0, 0.3)
        out.append(x)
    return out


def anticipation():
    out = []
    for k, (f0, f1) in enumerate([(300, 620), (260, 560), (340, 700)]):
        sec = 2.8; tt = t_(sec)
        tone = sine(lambda q: f0 + (f1 - f0) * (q / sec) ** 1.3, sec) * (0.55 + 0.45 * np.sin(2 * np.pi * (6 + 10 * tt / sec) * tt)) * 0.35
        tone += 0.15 * sine(lambda q: 2 * (f0 + (f1 - f0) * (q / sec) ** 1.3), sec)
        x = tone * np.clip(tt / sec * 1.3, 0.25, 1) + 0.7 * ratchet(sec, 7 + 2 * k, 26 + 3 * k, 1500 + 200 * k) * np.clip(tt / sec + 0.3, 0, 1)
        out.append(x)
    return out


def anticipation_end():
    return [knock(230, 0.5, 0.06) + 0.6 * metal(720, [1, 1.5, 2.2], 0.12, 0.5),
            knock(200, 0.5, 0.05) + 0.5 * bp(noise(0.5), 800, 3500) * env(int(SR * 0.5), 0.0003, 0.012) + 0.4 * metal(560, [1, 1.33, 2.6], 0.1, 0.5),
            place(np.zeros(int(SR * 0.6)), sine(lambda q: 1400 - 1800 * q, 0.25) * env(int(SR * 0.25), 0.005, 0.2) * 0.4, 0) + place(np.zeros(int(SR * 0.6)), knock(210, 0.35, 0.05) + 0.4 * metal(650, [1, 1.6], 0.1, 0.35), 0.22)]


def arp(semis, step, dec, sec, base=523.25, ding=None):
    x = np.zeros(int(SR * sec))
    for i, s in enumerate(semis):
        place(x, marimba(note(s, base), 0.6, dec) * (0.8 + 0.1 * i), i * step)
    if ding:
        place(x, bell(ding[0], sec - ding[1], 0.4) * 0.6, ding[1])
    return x


def win_small():
    return [arp([0, 4, 7], 0.075, 0.22, 0.9), arp([2, 7, 11], 0.07, 0.22, 0.9, base=493.88), arp([0, 5, 9], 0.08, 0.22, 0.9, base=587.33)]


def win_mid():
    return [arp([0, 4, 7, 12], 0.07, 0.26, 1.3, ding=(2093, 0.3)), arp([0, 5, 9, 12], 0.065, 0.26, 1.3, base=493.88, ding=(1976, 0.28)),
            arp([0, 3, 7, 10, 12], 0.06, 0.24, 1.3, base=587.33, ding=(2349, 0.32))]


def tag_land():
    out = []
    for k in range(3):
        sec = 0.3
        x = 1.3 * bp(noise(sec), 700 + 250 * k, 3800 - 300 * k) * env(int(SR * sec), 0.002, 0.03 + 0.01 * k) + 0.5 * knock(260 + 45 * k, sec, 0.04, 0.2) + 0.3 * bp(noise(sec), 300, 900) * env(int(SR * sec), 0.002, 0.05)
        if k == 0: x += 0.25 * metal(3100, [1, 1.3], 0.05, sec)
        out.append(x)
    return out


def tag_fly():
    out = []
    for k, fl in enumerate([28, 34, 22]):
        sec = 0.5; tt = t_(sec)
        flap = 0.5 + 0.5 * np.sign(np.sin(2 * np.pi * fl * tt)) * 0.6
        out.append(whoosh(sec, 500, 3800, 0.55) * flap)
    return out


def tag_count():
    out = []
    for k, f in enumerate([1320, 1180, 1480]):
        sec = 0.3
        out.append(0.8 * marimba(f, sec, 0.07) + 0.6 * knock(300, sec, 0.02) + 0.25 * bp(noise(sec), 2000, 6000) * env(int(SR * sec), 0.0002, 0.004))
    return out


def refill_thud():
    out = []
    for k in range(3):
        sec = 0.45
        out.append(0.7 * knock(170 + 15 * k, sec, 0.08, 0.4) + 0.8 * knock(360 + 25 * k, sec, 0.05) + 0.5 * bp(noise(sec), 400, 2400) * env(int(SR * sec), 0.0005, 0.05) + 0.25 * metal(900 + 80 * k, [1, 1.5], 0.05, sec))
    return out


def rate_up():
    out = []
    for k, (a, b) in enumerate([(420, 1260), (380, 1140), (460, 1380)]):
        sec = 1.0; x = np.zeros(int(SR * sec))
        z = sine(lambda q: a + (b - a) * np.clip(q / 0.35, 0, 1) ** 1.5 + 18 * np.sin(2 * np.pi * 14 * q), 0.4) * env(int(SR * 0.4), 0.01, 0.5) * 0.45
        place(x, z, 0); place(x, bell(b * 1.0, 0.65, 0.35), 0.33); place(x, knock(230, 0.3, 0.04) * 0.6, 0.33)
        out.append(x)
    return out


def topup_cash():
    out = []
    for k in range(3):
        sec = 1.0; x = np.zeros(int(SR * sec))
        for i in range(7 + k):
            place(x, metal(rng.uniform(2200, 3600), [1, 1.41, 2.1], 0.06, 0.25) * rng.uniform(0.35, 0.7), 0.04 + i * rng.uniform(0.035, 0.06))
        place(x, bell(1568 + 100 * k, 0.6, 0.35) * 0.7, 0.45); place(x, knock(220, 0.4, 0.05), 0.45)
        out.append(x)
    return out


def keys_jingle():
    out = []
    for k in range(3):
        sec = 0.7; x = np.zeros(int(SR * sec))
        for i in range(5 + k):
            place(x, metal(rng.uniform(1700, 3400), [1, 1.37, 2.02], 0.05, 0.2) * rng.uniform(0.4, 0.8), 0.01 + i * rng.uniform(0.03, 0.055))
        place(x, knock(330 + 40 * k, 0.3, 0.035) * 0.9, 0.0)
        out.append(x)
    return out


def count_loop():
    sec = 4.0; x = np.zeros(int(SR * sec)); i = 0
    while i * (1 / 14) < sec - 0.03:
        c = 0.6 * knock(900 + (i % 3) * 60, 0.03, 0.006, 0.1) + 0.4 * bp(noise(0.03), 2500, 6500) * env(int(SR * 0.03), 0.0002, 0.003)
        place(x, c, i / 14); i += 1
    return [x]


def count_end():
    return [bell(1568, 1.0, 0.45) + knock(200, 1.0, 0.06) * 0.9, bell(1760, 1.0, 0.4) * 0.8 + knock(180, 1.0, 0.07) + 0.3 * bell(2637, 1.0, 0.25),
            arp([7, 12], 0.06, 0.3, 1.0, ding=(2093, 0.12)) + knock(210, 1.0, 0.06) * 0.8]


def retrigger():
    out = []
    for k, b in enumerate([523.25, 587.33, 493.88]):
        x = arp([0, 4, 7, 12], 0.06, 0.2, 1.2, base=b)
        place(x, bell(b * 4, 0.8, 0.35) * 0.6, 0.3); place(x, bell(b * 4 * 1.26, 0.6, 0.3) * 0.5, 0.45)
        out.append(x)
    return out


SYN = {f.__name__: f for f in [spin_start, reel_stop, land_high, bonus_land, anticipation, anticipation_end, win_small, win_mid, tag_land,
                               tag_fly, tag_count, refill_thud, rate_up, topup_cash, keys_jingle, count_loop, count_end, retrigger]}


def write(path, x):
    if x.ndim == 1:
        x = stereo(x)
    x = np.clip(x, -1, 1)
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype('<i2').tobytes())


def main():
    ist = json.load(open(os.path.join(HERE, 'istem.json'), encoding='utf-8'))['events']
    want = sys.argv[1:] or [k for k, v in ist.items() if v.get('sentez')]
    os.makedirs(HAM, exist_ok=True)
    for name in want:
        takes = SYN[name]()
        loop = bool(ist[name].get('loop'))
        for i, x in enumerate(takes):
            x = norm(hp(x, 60), 0.7)
            x = x if loop else fade(x, 0.0015, 0.03)
            write(os.path.join(HAM, name + ('' if i == 0 else '_%d' % (i + 1)) + '.wav'), x)
        print(name, len(takes), 'takes')


if __name__ == '__main__':
    main()
