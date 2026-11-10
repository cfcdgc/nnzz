"""Master raw sound effects (e.g. from tools/make-sfx.js) for the game: start on the first audible sample,
trim the tail, set loudness by role with plain gain (no limiter), keep peaks at -2 dBFS, write 160 kbps MP3.
Runs in Blender's Python (its audio library decodes and encodes MP3):
    blender --background --factory-startup --python master_sfx.py -- <raw_dir> <out_dir> [names...]"""
import sys, os, glob
import numpy as np
import aud

SR = 44100
argv = sys.argv[sys.argv.index('--') + 1:]
RAW, OUT, ONLY = os.path.abspath(argv[0]), os.path.abspath(argv[1]), argv[2:]
os.makedirs(OUT, exist_ok=True)

# loudest-0.3 s RMS target per role (dBFS); the game's own per-sound volumes sit on top of this
LEVEL = {'ui': -20, 'tick': -19, 'hit': -14, 'event': -13, 'big': -11}
ROLE = {
    'ui_click': 'ui', 'panel': 'ui', 'spin_start': 'ui',
    'coin_tick': 'tick', 'coins_count': 'event', 'payout_end': 'big', 'scatter': 'big', 'antic': 'big',
    'land': 'hit', 'heavy_land': 'hit', 'burst': 'hit', 'orb_absorb': 'hit',
    'mult_stamp': 'big', 'bonus_trigger': 'big', 'bonus_total': 'big', 'big_win': 'big', 'max_ignite': 'big',
    'stage_up': 'big', 'studio_sting': 'big',
}


def load(path):
    s = aud.Sound(path).resample(SR, False)
    x = np.asarray(s.data(), dtype=np.float64)
    if x.ndim == 1:
        x = x[:, None]
    if x.shape[1] == 1:
        x = np.repeat(x, 2, axis=1)
    return x[:, :2]


def master(x, rms_db):
    mag = np.abs(x).max(axis=1)
    peak = mag.max() + 1e-12
    # start: first sample above -40 dB of the peak, minus 3 ms
    on = np.nonzero(mag > peak * 10 ** (-40 / 20))[0]
    start = max(0, (on[0] if len(on) else 0) - int(0.003 * SR))
    # end: last sample above -60 dB of the peak, plus 30 ms
    end = min(len(x), (on[-1] if len(on) else len(x)) + int(0.03 * SR))
    lst = np.nonzero(mag > peak * 10 ** (-60 / 20))[0]
    if len(lst):
        end = min(len(x), lst[-1] + int(0.03 * SR))
    x = x[start:end].copy()
    fi, fo = int(0.002 * SR), int(0.015 * SR)
    x[:fi] *= np.linspace(0, 1, fi)[:, None]
    x[-fo:] *= np.linspace(1, 0, fo)[:, None]
    p = (x ** 2).mean(axis=1)
    w = min(len(p), int(0.3 * SR))
    c = np.concatenate([[0], np.cumsum(p)])
    rms = np.sqrt(((c[w:] - c[:-w]) / w).max()) + 1e-12
    ceil = 10 ** (-2 / 20)        # -2 dBFS: MP3 encoding can overshoot a -1 dB limit
    x *= 10 ** (rms_db / 20) / rms
    # look-ahead peak limiter: the gain dips smoothly around a peak instead of bending the wave (no tanh, no
    # clipping), and never by more than 8 dB; a sound that would need more simply stays a little quieter.
    need = np.minimum(1.0, ceil / (np.abs(x).max(axis=1) + 1e-12))
    need = np.maximum(need, 10 ** (-8 / 20))
    la = int(0.004 * SR)
    pad = np.pad(need, la, mode='edge')
    env = np.lib.stride_tricks.sliding_window_view(pad, 2 * la + 1).min(axis=1)
    k = np.hanning(2 * la + 1); k /= k.sum()
    env = np.convolve(np.pad(env, la, mode='edge'), k, mode='valid')
    x *= env[:, None]
    x *= min(1.0, ceil / (np.abs(x).max() + 1e-12))
    return x.astype(np.float32), start / SR


for f in sorted(glob.glob(os.path.join(RAW, '*.mp3'))):
    name = os.path.splitext(os.path.basename(f))[0]
    if ONLY and name not in ONLY:
        continue
    x, cut = master(load(f), LEVEL[ROLE.get(name, 'event')])
    snd = aud.Sound.buffer(np.ascontiguousarray(x), SR)
    snd.write(os.path.join(OUT, name + '.mp3'), rate=SR, channels=aud.CHANNELS_STEREO, format=aud.FORMAT_FLOAT32,
              container=aud.CONTAINER_MP3, codec=aud.CODEC_MP3, bitrate=160000)
    print('MASTERED', name, f'{len(x) / SR:.2f}s', f'trimmed-start {cut * 1000:.0f}ms')
