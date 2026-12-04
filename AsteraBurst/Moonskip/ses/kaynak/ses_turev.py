"""Round 4 (3 Dec 2026, orchestrator: no more credits). Derived raw takes for the frequent land sounds that have < 3 approved takes
(Moonskip skip/lily, Snow Shaker window): each derivative layers the approved take with ANOTHER approved take of the same game,
changes attack and tail, uses its own EQ and a small pitch move, so it is a different take rather than a pitched copy.
Also compresses the raw count_loop (both) and Snow Shaker amb so the master's plain gain can reach the role level (they were
peak bound 4-7 dB under). Originals of compressed files are kept in ham/orig-3dec/. Output: raw mp3 in ham/ (then ses-master)."""
import os, sys, shutil, subprocess
import numpy as np
from scipy import signal
sys.path.insert(0, r'C:\Users\cifci\Desktop\fizzlab\studio-kit\kits\ses\araclar')
import ses_ortak as so
SR = so.SR
AB = r'C:\Users\cifci\Desktop\fizzlab\asteraworks\AsteraBurst'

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
    p = os.path.join(ham, name); keep = os.path.join(ham, 'orig-3dec'); os.makedirs(keep, exist_ok=True)
    src = os.path.join(keep, name)
    if not os.path.exists(src): shutil.copyfile(p, src)
    x = so.decode(src); w = int(SR * win_ms / 1000)
    rms = np.sqrt(signal.fftconvolve((x ** 2).mean(axis=1), np.ones(w) / w, mode='same').clip(1e-12))
    lvl = 20 * np.log10(rms); over = np.maximum(0, lvl - thr_db); g = 10 ** (-(over - over / ratio) / 20)
    g = signal.filtfilt(*signal.butter(1, 30 / (SR / 2)), g)
    y = x * g[:, None]; save_mp3(y, p); print('compressed', name, 'max reduction %.1f dB' % (20 * np.log10(1 / max(g.min(), 1e-6))))

M = os.path.join(AB, 'Moonskip', 'ses', 'kaynak', 'ham'); S = os.path.join(AB, 'SnowShaker', 'ses', 'kaynak', 'ham')
# Moonskip skip: deep plunk layer, darker, quick tail
derive(M, 'skip_3.mp3', 'skip_2.mp3', 'sink.mp3', 1.0, -11, 8, 0, 0.55, [('lp', 6500), ('peak', 420, 3, 1.0)], lps=4)
# Moonskip lily: (2) wet splash layer from skip, soft start, airy tail; (3) leaf tap under a short throw flick, mid push, short
derive(M, 'lily_2.mp3', 'lily.mp3', 'skip.mp3', -1.5, -8, 14, 6, 1.6, [('highshelf', 5000, -5), ('lowshelf', 250, 2)], lps=-3)
derive(M, 'lily_3.mp3', 'lily.mp3', 'throw_2.mp3', 2.0, -14, -45, 0, 0.6, [('peak', 1800, 4, 1.2), ('hp', 160)], leq=[('lp', 3000)])
# Snow window: (1) bell tail from the tower chime, dark and long; (3) shimmer from the gold flake, mid peak, short and bright-ish
derive(S, 'window.mp3', 'window_2.mp3', 'chime.mp3', -2.0, -14, 20, 5, 1.5, [('lp', 5200), ('lowshelf', 300, 2.5)], lps=5)
derive(S, 'window_3.mp3', 'window_2.mp3', 'gold_flake.mp3', 3.0, -12, -30, 0, 0.6, [('peak', 1200, 3, 1.0), ('highshelf', 6000, -4)], leq=[('lp', 4500)])
for ham in (M, S): compress(ham, 'count_loop.mp3', thr_db=-26, ratio=3.5)
compress(S, 'amb.mp3', thr_db=-46, ratio=6.0, win_ms=1)
