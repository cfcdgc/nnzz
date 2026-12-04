"""Seance Scrawl (4 Dec 2026, stage B): the shared ElevenLabs account fell under its 500-credit reserve after the first run, so the
frequent events the master rejected get DERIVED raw takes: each layers an approved take with another approved take of THIS game,
changes attack/tail/EQ and moves the pitch a little. Helpers copied from AsteraBurst/Moonskip ses_turev.py (read only).
Writes only into this game's ses/kaynak/ham/. Then: python <kits>/ses/araclar/ses-master.py --istem istem.json --cikti ../../game/assets/ses"""
import os, sys, shutil, subprocess
import numpy as np
from scipy import signal
sys.path.insert(0, r'C:\Users\cifci\Desktop\fizzlab\studio-kit\kits\ses\araclar')
import ses_ortak as so
SR = so.SR

def pitch(x, semis):
    if not semis: return x
    r = 2 ** (semis / 12); n = int(round(len(x) / r))
    return signal.resample(x, n, axis=0)

def biquad(x, kind, f, db=0.0, q=0.707):
    A = 10 ** (db / 40); w = 2 * np.pi * f / SR; c, s = np.cos(w), np.sin(w); al = s / (2 * q)
    if kind == 'lp': b = [(1 - c) / 2, 1 - c, (1 - c) / 2]; a = [1 + al, -2 * c, 1 - al]
    elif kind == 'hp': b = [(1 + c) / 2, -(1 + c), (1 + c) / 2]; a = [1 + al, -2 * c, 1 - al]
    elif kind == 'peak': b = [1 + al * A, -2 * c, 1 - al * A]; a = [1 + al / A, -2 * c, 1 - al / A]
    elif kind == 'lowshelf':
        sq = 2 * np.sqrt(A) * al
        b = [A * ((A + 1) - (A - 1) * c + sq), 2 * A * ((A - 1) - (A + 1) * c), A * ((A + 1) - (A - 1) * c - sq)]
        a = [(A + 1) + (A - 1) * c + sq, -2 * ((A - 1) + (A + 1) * c), (A + 1) + (A - 1) * c - sq]
    elif kind == 'highshelf':
        sq = 2 * np.sqrt(A) * al
        b = [A * ((A + 1) + (A - 1) * c + sq), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - sq)]
        b = [A * ((A + 1) + (A - 1) * c + sq), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - sq)]
        a = [(A + 1) - (A - 1) * c + sq, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - sq]
    return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x, axis=0)

def envelope(x, attack_ms, tail):
    """attack_ms > 0 softens the start; tail < 1 shortens the decay after the peak, tail > 1 adds a small diffuse tail."""
    n = len(x); pk = int(np.argmax(np.abs(x).sum(axis=1)))
    if attack_ms:
        a = int(SR * attack_ms / 1000); x = x.copy(); x[:a] *= np.linspace(0, 1, a)[:, None] ** 1.5
    if tail < 1:
        t = np.arange(n - pk) / SR; x = x.copy(); x[pk:] *= np.exp(-t * (1 / tail - 1) * 6)[:, None]
    elif tail > 1:
        L = int(SR * 0.25 * (tail - 1)); rng = np.random.default_rng(7)
        ir = rng.standard_normal((L, 2)) * np.exp(-np.arange(L) / (L / 5))[:, None] * 0.02
        wet = np.stack([signal.fftconvolve(x[:, k], ir[:, k])[: n + L] for k in range(2)], axis=1); L = len(wet) - n
        x = np.vstack([x, np.zeros((L, 2))]) + wet * 0.5
    return x

def mix(main, layer, gain_db, delay_ms):
    d = int(SR * abs(delay_ms) / 1000); g = 10 ** (gain_db / 20)
    if delay_ms < 0: main = np.vstack([np.zeros((d, 2)), main]); d = 0
    n = max(len(main), d + len(layer)); out = np.zeros((n, 2)); out[:len(main)] += main; out[d:d + len(layer)] += layer * g
    return out

def save_mp3(x, path):
    x = x / max(1e-9, np.abs(x).max()) * 0.89
    tmp = path[:-4] + '.tmp.wav'; so.write_wav(tmp, x)
    subprocess.run([so.FFMPEG, '-v', 'error', '-y', '-i', tmp, '-c:a', 'libmp3lame', '-b:a', '256k', path], check=True); os.remove(tmp)

def derive(ham, out, main, layer, ps, lg, ld, att, tail, eqs, lps=0, leq=()):
    m = pitch(so.decode(os.path.join(ham, main)), ps); l = pitch(so.decode(os.path.join(ham, layer)), lps)
    for e in leq: l = biquad(l, *e)
    y = mix(m, l, lg, ld)
    for e in eqs: y = biquad(y, *e)
    y = envelope(y, att, tail); save_mp3(y, os.path.join(ham, out)); print('derived', out, '<-', main, '+', layer)

def compress(ham, name, thr_db=-24, ratio=3.0, win_ms=12):
    p = os.path.join(ham, name); keep = os.path.join(ham, 'orig'); os.makedirs(keep, exist_ok=True)
    src = os.path.join(keep, name)
    if not os.path.exists(src): shutil.copyfile(p, src)
    x = so.decode(src); w = int(SR * win_ms / 1000)
    rms = np.sqrt(signal.fftconvolve((x ** 2).mean(axis=1), np.ones(w) / w, mode='same').clip(1e-12))
    lvl = 20 * np.log10(rms); over = np.maximum(0, lvl - thr_db); g = 10 ** (-(over - over / ratio) / 20)
    g = signal.filtfilt(*signal.butter(1, 30 / (SR / 2)), g)
    y = x * g[:, None]; save_mp3(y, p); print('compressed', name, 'max reduction %.1f dB' % (20 * np.log10(1 / max(g.min(), 1e-6))))


H = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ham')
assert os.path.basename(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))) == 'SeanceScrawl'
# ask: knock + breath swirl / + trembling chatter
derive(H, 'ask_2.mp3', 'ask.mp3', 'select_2.mp3', -1.5, -6, 40, 0, 1.3, [('lp', 5000), ('lowshelf', 250, 2)])
derive(H, 'ask_3.mp3', 'ask.mp3', 'tremble_2.mp3', 1.5, -12, 60, 4, 0.8, [('peak', 900, 3, 1.0), ('highshelf', 5000, -4)], leq=[('lp', 3000)])
# land: wood knocks
derive(H, 'land.mp3', 'land_2.mp3', 'moon.mp3', -2.0, -12, 6, 0, 0.6, [('lp', 5000), ('peak', 380, 3, 1.0)], lps=-3)
derive(H, 'land_3.mp3', 'land_2.mp3', 'ask.mp3', 2.0, -14, -10, 0, 0.5, [('peak', 1500, 3, 1.2), ('hp', 140)], leq=[('lp', 2500)])
derive(H, 'land_4.mp3', 'moon_2.mp3', 'land_2.mp3', -1.0, -4, 0, 0, 0.45, [('lp', 4200), ('lowshelf', 300, 2.5)])
# chalk: the one kept take with a woody tap under it and the top end tamed
derive(H, 'chalk.mp3', 'chalk_4.mp3', 'land_2.mp3', -1.0, -8, -4, 0, 0.7, [('lp', 5200), ('highshelf', 4500, -5), ('peak', 700, 3, 1.0)], lps=4)
derive(H, 'chalk_2.mp3', 'chalk_4.mp3', 'moon.mp3', 1.5, -10, -6, 2, 0.6, [('lp', 4600), ('highshelf', 4000, -6), ('peak', 1100, 3, 1.0)], lps=6)
derive(H, 'chalk_3.mp3', 'chalk_4.mp3', 'land_2.mp3', 3.0, -6, -2, 0, 0.5, [('lp', 4000), ('highshelf', 3500, -6), ('lowshelf', 300, 2)], lps=7)
# slide: wood glides
derive(H, 'slide.mp3', 'slide_3.mp3', 'slide_2.mp3', -1.5, -9, 30, 10, 0.9, [('lp', 3800), ('lowshelf', 250, 2)], lps=2)
derive(H, 'slide_4.mp3', 'slide_2.mp3', 'tremble_3.mp3', 1.5, -16, 20, 0, 0.8, [('lp', 3600), ('peak', 600, 2, 1.0)], leq=[('lp', 2500)])
# moon: knock + airy sigh
derive(H, 'moon_3.mp3', 'moon_2.mp3', 'select_3.mp3', 1.0, -9, 30, 0, 1.2, [('lp', 5000), ('lowshelf', 300, 2)])
# select: breath + creak
derive(H, 'select.mp3', 'select_3.mp3', 'select_2.mp3', -2.0, -8, 60, 8, 1.2, [('lp', 4500), ('lowshelf', 250, 2)], lps=3)
# rub: the glide pitched down and tightened, a chalk scratch on top (wiping the slate)
derive(H, 'rub.mp3', 'slide_2.mp3', 'chalk_4.mp3', -3.0, -10, 40, 6, 0.8, [('lp', 4500), ('highshelf', 4000, -5)], lps=-2, leq=[('lp', 5000)])
derive(H, 'rub_2.mp3', 'slide_3.mp3', 'chalk_4.mp3', -4.5, -12, 20, 10, 0.7, [('lp', 4000), ('highshelf', 3500, -6)], lps=-4, leq=[('lp', 4500)])
derive(H, 'rub_3.mp3', 'slide_2.mp3', 'slide_3.mp3', -6.0, -6, 50, 4, 0.7, [('lp', 3600), ('peak', 500, 3, 1.0)], lps=-5)
# return_small: a small bell
derive(H, 'return_small.mp3', 'return_small_3.mp3', 'yes_2.mp3', 2.0, -10, 0, 0, 0.6, [('lp', 5000), ('lowshelf', 300, 2)], lps=5)
derive(H, 'return_small_2.mp3', 'return_small_3.mp3', 'land_2.mp3', -2.0, -6, -20, 0, 0.8, [('lp', 4800), ('peak', 600, 2, 1.0)])
# round 2: rub's third take with the low end cut; second/third takes for YES, SEAL and the count end (rare, but heard every win)
derive(H, 'rub_3.mp3', 'slide_2.mp3', 'slide_3.mp3', -5.0, -6, 50, 4, 0.7, [('hp', 220), ('lp', 3600), ('peak', 700, 3, 1.0)], lps=-4)
derive(H, 'yes.mp3', 'yes_2.mp3', 'return_small_3.mp3', -2.0, -8, 0, 0, 1.2, [('lp', 5200), ('lowshelf', 300, 2)], lps=3)
derive(H, 'yes_3.mp3', 'yes_2.mp3', 'tier_up.mp3', 2.0, -12, 20, 3, 0.9, [('lp', 5000), ('peak', 900, 2, 1.0)])
derive(H, 'seal_2.mp3', 'seal.mp3', 'stamp.mp3', -1.5, -6, 0, 0, 1.0, [('lp', 5000), ('peak', 600, 3, 1.0)], lps=-2)
derive(H, 'seal_3.mp3', 'seal.mp3', 'yes_2.mp3', 1.5, -10, 60, 0, 1.3, [('lp', 5200), ('lowshelf', 250, 2)], lps=-5)

# count_loop: the raw loop is peak bound; compress it so the master can reach the role level (original kept in ham/orig/)
compress(H, 'count_loop.mp3', thr_db=-30, ratio=4.0)
derive(H, 'stamp_2.mp3', 'stamp_3.mp3', 'land_2.mp3', -1.5, -6, 0, 0, 0.6, [('lp', 5000), ('lowshelf', 220, 2)], lps=-3)
