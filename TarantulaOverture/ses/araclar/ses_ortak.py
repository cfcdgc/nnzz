"""Shared audio helpers of kits/ses/araclar (ses-master.py and ses-denetim.py import this file; copy the folder whole).
Decoding/encoding goes through ffmpeg when it is on the PATH; without it only WAV is read and written (scipy), so the
tools still run but ship no webm/mp3. Needs numpy and scipy; PIL only for the audit's contact sheet."""
import os, json, shutil, hashlib, subprocess, datetime
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000                      # one sample rate for everything that ships (Opus is 48 kHz anyway)
FFMPEG = shutil.which('ffmpeg')
CEIL_DB = -2.0                  # true-peak ceiling of every shipped file
BANDS = [('<150', 0, 150), ('150-300', 150, 300), ('300-2k', 300, 2000), ('2k-8k', 2000, 8000), ('>8k', 8000, 1e9)]
EXT_AUDIO = ('.webm', '.ogg', '.mp3', '.wav', '.m4a')
# role -> mastering target. db: K-weighted loudness (loudest 0.2 s for one-shots, mean for loops/music); hp: low cut (Hz);
# ch: channels when the take really is stereo; kbps: [opus, mp3]; maxDur: one-shot cut; frequent: needs >= 3 takes
ROLES = {
    'ui':         dict(db=-20.0, hp=70, ch=1, kbps=[48, 64],  maxDur=0.7, frequent=True),
    'reel':       dict(db=-16.0, hp=50, ch=1, kbps=[48, 64],  maxDur=3.0, frequent=True),
    'land':       dict(db=-15.0, hp=40, ch=1, kbps=[48, 64],  maxDur=1.2, frequent=True),
    'win':        dict(db=-13.0, hp=35, ch=2, kbps=[64, 96],  maxDur=3.5, frequent=True),
    'multiplier': dict(db=-13.0, hp=35, ch=2, kbps=[64, 96],  maxDur=3.5, frequent=True),
    'big':        dict(db=-11.0, hp=28, ch=2, kbps=[80, 112], maxDur=12.0, frequent=False),
    'voice':      dict(db=-14.0, hp=80, ch=1, kbps=[48, 64],  maxDur=4.0, frequent=False),
    'ambience':   dict(db=-24.0, hp=30, ch=2, kbps=[64, 96],  maxDur=30.0, frequent=False),
    'music':      dict(db=-16.0, hp=25, ch=2, kbps=[80, 112], maxDur=600.0, frequent=False),
}
BODY_ROLES = ('win', 'big', 'multiplier')     # roles whose files must carry a 150-300 Hz body
# where a one-shot starts: the first moment its 1 ms envelope is within this many dB of its peak. Sounds that answer a
# press or a landing start ON the hit (whatever the generator put before it is cut); wins and voices keep their swell.
ONSET_DB = {'ui': -12.0, 'reel': -12.0, 'land': -12.0, 'multiplier': -14.0, 'win': -30.0, 'big': -40.0, 'voice': -40.0}
TIGHT_ROLES = ('ui', 'reel', 'land', 'multiplier')


def lin(d):
    return 10 ** (d / 20)


def db(v):
    return 20 * np.log10(max(float(v), 1e-12))


def load_json(path, default=None):
    if not os.path.exists(path):
        return default
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def save_json(path, obj, indent=1):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    tmp = path + '.tmp'                                                   # written aside, then swapped in: a run killed mid-write never leaves half a file
    with open(tmp, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(obj, f, ensure_ascii=False, indent=indent)
        f.write('\n')
    os.replace(tmp, path)


def sha256(path):
    with open(path, 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()


def now():
    return datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')


# ---------------------------------------------------------------- audio in / out
def _wav_bytes(data, what):
    if data[:4] != b'RIFF' or data[8:12] != b'WAVE':
        raise RuntimeError('not a WAV: ' + what)
    i, ch = 12, 0
    while i + 8 <= len(data):
        tag, size = data[i:i + 4], int.from_bytes(data[i + 4:i + 8], 'little')
        if tag == b'fmt ':
            ch = int.from_bytes(data[i + 10:i + 12], 'little')
        if tag == b'data':
            body = data[i + 8:] if size in (0, 0xFFFFFFFF) or i + 8 + size > len(data) else data[i + 8:i + 8 + size]
            body = body[:len(body) - len(body) % (4 * ch)]
            return np.frombuffer(body, dtype='<f4').reshape(-1, ch).astype(np.float64)
        i += 8 + size + (size & 1)
    raise RuntimeError('no audio in ' + what)


def _read_wav(path, sr):
    rate, d = wavfile.read(path)
    x = d.astype(np.float64) / (np.iinfo(d.dtype).max + 1.0) if np.issubdtype(d.dtype, np.integer) else d.astype(np.float64)
    if x.ndim == 1:
        x = x[:, None]
    if rate != sr:
        g = np.gcd(int(rate), int(sr)); x = signal.resample_poly(x, sr // g, rate // g, axis=0)
    return x


def decode(path, sr=SR, stereo=True):
    """-> float64 array (n, 2) at `sr` (mono files are doubled). Float decode: values above 1.0 survive (lossy overshoot).
    WAV is read directly (starting ffmpeg costs about a second per file on a busy Windows machine)."""
    x = None
    if path.lower().endswith('.wav'):
        try:
            x = _read_wav(path, sr)
        except Exception:
            x = None
    if x is None:
        if not FFMPEG:
            raise RuntimeError('ffmpeg is not on the PATH: only .wav can be read (' + path + ')')
        r = subprocess.run([FFMPEG, '-v', 'error', '-i', path, '-f', 'wav', '-c:a', 'pcm_f32le', '-ar', str(sr), '-'], capture_output=True)
        if r.returncode != 0 or not r.stdout:
            raise RuntimeError('cannot decode ' + path + ': ' + r.stderr.decode('utf-8', 'replace')[:200])
        x = _wav_bytes(r.stdout, path)
    if not stereo:
        return x
    return np.repeat(x, 2, axis=1) if x.shape[1] == 1 else x[:, :2]


def decode_many(paths, limit_bytes=700000, workers=4):
    """Decodes the small files of a pack a few at a time -> {path: array or Exception}; big ones are left for decode()."""
    from concurrent.futures import ThreadPoolExecutor
    small = [p for p in paths if os.path.exists(p) and os.path.getsize(p) <= limit_bytes]

    def one(p):
        try:
            return decode(p)
        except Exception as err:
            return err
    with ThreadPoolExecutor(workers) as ex:
        return dict(zip(small, ex.map(one, small)))


def write_wav(path, x, sr=SR):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    wavfile.write(path, sr, np.asarray(x, dtype=np.float32))


def encode(x, path, kbps, ch, sr=SR):
    """Writes x as .webm (Opus), .ogg (Opus), .mp3 or .wav by the extension of `path`."""
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1:
        x = x[:, None]
    if ch == 1 and x.shape[1] == 2:
        x = x.mean(axis=1, keepdims=True)
    if ch == 2 and x.shape[1] == 1:
        x = np.repeat(x, 2, axis=1)
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    ext = os.path.splitext(path)[1].lower()
    if ext == '.wav' or not FFMPEG:
        write_wav(os.path.splitext(path)[0] + '.wav', x, sr); return
    head = [FFMPEG, '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', str(ch), '-i', '-']
    clean = ['-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact']
    if ext == '.mp3':
        cmd = head + ['-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-ac', str(ch), '-ar', str(sr), '-id3v2_version', '0', '-write_id3v1', '0'] + clean + [path]
    elif ext in ('.webm', '.ogg'):
        cmd = head + ['-c:a', 'libopus', '-b:a', f'{kbps}k', '-vbr', 'on', '-application', 'audio', '-ac', str(ch)] + clean + ['-f', 'webm' if ext == '.webm' else 'ogg', path]
    else:
        raise RuntimeError('unknown output format: ' + path)
    r = subprocess.run(cmd, input=x.astype('<f4').tobytes(), capture_output=True)
    if r.returncode != 0:
        raise RuntimeError('cannot encode ' + path + ': ' + r.stderr.decode('utf-8', 'replace')[:200])


# ---------------------------------------------------------------- filters and measures
def highpass(x, hz, sr=SR):
    if len(x) <= 64 or hz <= 0:
        return x
    sos = signal.butter(2, hz, 'highpass', fs=sr, output='sos')
    return signal.sosfiltfilt(sos, x, axis=0)


def k_weight(x, sr=SR):
    """ITU-R BS.1770 K-weighting: a +4 dB shelf above 1.5 kHz and a 38 Hz high-pass."""
    def shelf(fc, gain, q):
        a = 10 ** (gain / 40); w = 2 * np.pi * fc / sr; al = np.sin(w) / (2 * q); c = np.cos(w); s = 2 * np.sqrt(a) * al
        b = [a * ((a + 1) + (a - 1) * c + s), -2 * a * ((a - 1) + (a + 1) * c), a * ((a + 1) + (a - 1) * c - s)]
        d = [(a + 1) - (a - 1) * c + s, 2 * ((a - 1) - (a + 1) * c), (a + 1) - (a - 1) * c - s]
        return np.array(b) / d[0], np.array(d) / d[0]

    def hp(fc, q):
        w = 2 * np.pi * fc / sr; al = np.sin(w) / (2 * q); c = np.cos(w)
        b = [(1 + c) / 2, -(1 + c), (1 + c) / 2]; d = [1 + al, -2 * c, 1 - al]
        return np.array(b) / d[0], np.array(d) / d[0]
    b1, a1 = shelf(1500.0, 4.0, 1 / np.sqrt(2)); b2, a2 = hp(38.0, 0.5)
    return signal.lfilter(b2, a2, signal.lfilter(b1, a1, x, axis=0), axis=0)


def loud_window(x, win=0.2, sr=SR):
    """K-weighted loudness of the loudest `win` seconds (dB): what a one-shot is levelled to."""
    pad = np.zeros((int(0.05 * sr), x.shape[1]))
    p = (k_weight(np.concatenate([x, pad]), sr) ** 2).mean(axis=1)
    w = int(win * sr)
    if len(p) <= w:
        return 10 * np.log10(max(p.sum() / w, 1e-20))
    c = np.concatenate([[0.0], np.cumsum(p)])
    return 10 * np.log10(max(((c[w:] - c[:-w]) / w).max(), 1e-20))


def loud_mean(x, sr=SR):
    return 10 * np.log10(max((k_weight(x, sr) ** 2).mean(), 1e-20))


def true_peak_db(x):
    """4x oversampled peak (dBFS). Long files go through in pieces so a music track never needs hundreds of MB."""
    if len(x) < 8:
        return db(np.abs(x).max()) if len(x) else -120.0
    step, pk = 1 << 18, 0.0
    for a in range(0, len(x), step):
        seg = x[max(0, a - 64):a + step + 64]
        pk = max(pk, float(np.abs(signal.resample_poly(seg, 4, 1, axis=0)).max()))
    return db(pk)


def envelope(x, block=0.005, sr=SR):
    n = max(1, int(block * sr)); m = len(x) // n
    if m == 0:
        return np.array([np.sqrt((x ** 2).mean())]) if len(x) else np.array([0.0])
    return np.sqrt((x[:m * n] ** 2).mean(axis=1).reshape(m, n).mean(axis=1))


def attack_time(x, sr=SR):
    """Seconds from the start of the file until the 2 ms envelope first is within 12 dB of its peak: how late the hit is."""
    env = envelope(x if x.ndim == 2 else x[:, None], 0.002, sr)
    if not len(env) or env.max() <= 0:
        return 0.0
    return float(np.nonzero(env >= env.max() * 0.25)[0][0] * 0.002)


def onsets(y, most=12, sr=SR):
    """Start times (s) and strengths (0..1) of the hits in a take: the first one, then wherever the 5 ms envelope jumps
    to more than 2.5 times what it was 20 ms before (and is at least 30 % of the peak), 140 ms apart or more."""
    env = envelope(y if y.ndim == 2 else y[:, None], 0.005, sr); pk = env.max() + 1e-12
    out, last = [(0.0, 1.0)], 0.0
    for i in range(4, len(env)):
        t = i * 0.005
        if t - last < 0.14 or env[i] < pk * 0.3:
            continue
        if env[i] > 2.5 * (env[i - 4] + pk * 0.02):
            out.append((t, float(min(1.0, env[i] / pk)))); last = t
    return out[:most]


def fade(x, t_in=0.0, t_out=0.0, sr=SR):
    x = x.copy(); a, b = int(t_in * sr), int(t_out * sr)
    if 0 < a < len(x):
        x[:a] *= (0.5 - 0.5 * np.cos(np.linspace(0, np.pi, a)))[:, None]
    if 0 < b < len(x):
        x[-b:] *= (0.5 + 0.5 * np.cos(np.linspace(0, np.pi, b)))[:, None]
    return x


def side_db(x):
    if x.shape[1] < 2:
        return -120.0
    m = (x[:, 0] + x[:, 1]) / 2; s = (x[:, 0] - x[:, 1]) / 2
    return 10 * np.log10(((s ** 2).mean() + 1e-20) / ((m ** 2).mean() + 1e-20))


def edges(m, thr_db=-50.0, sr=SR):
    """Silence at the start and at the end (seconds), against the file's own peak."""
    mag = np.abs(m); pk = mag.max() if len(mag) else 0
    if pk <= 0:
        return len(m) / sr, len(m) / sr
    idx = np.nonzero(mag > pk * lin(thr_db))[0]
    return idx[0] / sr, (len(m) - 1 - idx[-1]) / sr


def band_shares(m, sr=SR):
    """Share of the energy in each band of BANDS (sums to 1) and the spectral centroid (Hz)."""
    if len(m) < 32:
        return [0.0] * len(BANDS), 0.0
    n = int(min(len(m), 8192)); n = max(256, n)
    f, p = signal.welch(m, fs=sr, nperseg=min(n, len(m)), nfft=max(8192, n), scaling='spectrum')
    tot = p.sum() + 1e-30
    return [float(p[(f >= lo) & (f < hi)].sum() / tot) for _, lo, hi in BANDS], float((f * p).sum() / tot)


def tone_share(m, sr=SR):
    """Share of the energy within +-6 % of the strongest frequency (1.0 = a pure sine: a beep, not a recorded object)."""
    if len(m) < 256:
        return 0.0
    spec = np.abs(np.fft.rfft(m * np.hanning(len(m)))) ** 2
    f = np.fft.rfftfreq(len(m), 1 / sr)
    spec[f < 40] = 0
    tot = spec.sum()
    if tot <= 0:
        return 0.0
    f0 = f[int(np.argmax(spec))]
    return float(spec[(f >= f0 * 0.94) & (f <= f0 * 1.06)].sum() / tot)


def clip_stats(m):
    """full: share of samples at full scale; flat: runs of >= 3 equal samples at the file's own peak (a clipped take that was
    turned down later still shows them); pile: samples in the top 1 dB against those 1-3 dB under the peak, and the share of
    samples in the top 1 dB (a clipped wave piles up at its ceiling; it survives a lossy encode, flat runs do not)."""
    a = np.abs(m); pk = a.max() if len(a) else 0
    if pk <= 1e-6:
        return dict(full=0.0, flat=0, pile=0.0, top=0.0)
    full = float((a >= 0.999).mean())
    near = a >= pk * 0.985
    same = near[1:] & near[:-1] & (np.abs(np.diff(m)) < pk * 2e-4)
    d = np.diff(np.concatenate([[0], same.astype(np.int8), [0]]))
    runs = int(((np.nonzero(d == -1)[0] - np.nonzero(d == 1)[0]) >= 2).sum())
    top = float((a >= pk * lin(-1)).mean()); mid = float(((a >= pk * lin(-3)) & (a < pk * lin(-1))).mean())
    return dict(full=full, flat=int(runs), pile=float(top / (mid + 1e-9)), top=top)


def _mel_bank(n_fft, sr, n_mels=48, fmin=60.0, fmax=10000.0):
    mel = lambda f: 2595 * np.log10(1 + f / 700.0)
    inv = lambda m: 700 * (10 ** (m / 2595.0) - 1)
    pts = inv(np.linspace(mel(fmin), mel(min(fmax, sr / 2)), n_mels + 2))
    freqs = np.fft.rfftfreq(n_fft, 1 / sr)
    bank = np.zeros((n_mels, len(freqs)))
    for i in range(n_mels):
        a, b, c = pts[i], pts[i + 1], pts[i + 2]
        bank[i] = np.clip(np.minimum((freqs - a) / (b - a + 1e-9), (c - freqs) / (c - b + 1e-9)), 0, None)
    return bank


_BANK = {}


def logmel(m, sr=SR, n_fft=2048, hop=512, floor_db=-60.0):
    """Log-mel spectrogram (frames x 48, dB under the file's own maximum, floored), starting at the first audible sample."""
    mag = np.abs(m); pk = mag.max() if len(mag) else 0
    if pk <= 0:
        return np.zeros((1, 48)) + floor_db
    on = np.nonzero(mag > pk * lin(-40))[0]
    m = m[max(0, on[0] - 64):]
    if len(m) < n_fft:
        m = np.concatenate([m, np.zeros(n_fft - len(m))])
    cnt = 1 + (len(m) - n_fft) // hop
    idx = np.arange(n_fft)[None, :] + hop * np.arange(cnt)[:, None]
    spec = np.abs(np.fft.rfft(m[idx] * np.hanning(n_fft), axis=1)) ** 2
    key = (n_fft, sr)
    if key not in _BANK:
        _BANK[key] = _mel_bank(n_fft, sr)
    e = spec @ _BANK[key].T
    d = 10 * np.log10(e + 1e-20)
    return np.maximum(d - d.max(), floor_db)


def similarity(A, B):
    """Correlation of two log-mel spectrograms over the frames either of them is audible in, best of small time shifts.
    1.0 = the same recording; different takes of one sound usually sit at 0.6-0.9."""
    best = -1.0
    for sh in range(-3, 4):
        a, b = (A[sh:], B) if sh >= 0 else (A, B[-sh:])
        n = max(len(a), len(b))
        if n < 1:
            continue
        pad = lambda z: np.concatenate([z, np.full((n - len(z), z.shape[1]), z.min())]) if len(z) < n else z
        a, b = pad(a), pad(b)
        keep = (a.max(axis=1) > -45) | (b.max(axis=1) > -45)
        if keep.sum() < 1:
            continue
        u, v = a[keep].ravel(), b[keep].ravel()
        u = u - u.mean(); v = v - v.mean()
        den = np.sqrt((u ** 2).sum() * (v ** 2).sum())
        if den > 0:
            best = max(best, float((u * v).sum() / den))
    return best


def seam_measure(body, sr=SR):
    """How well the end of a loop body runs into its start. Each number is the jump ACROSS the seam against what the loop
    does anyway between neighbouring moments (a drum hit on the downbeat is not a broken seam).
    step:  the sample jump from the last sample to the first / the largest sample-to-sample move within 10 ms of the seam
    level: loudness of the first 0.1 s minus the last 0.1 s (dB); levelRef: the 95th percentile of the same step between
           neighbouring 0.1 s windows inside the loop
    spec:  spectral distance across the seam / the 90th percentile of the distance between neighbouring 0.15 s windows"""
    m = body.mean(axis=1) if body.ndim == 2 else body
    w = int(0.01 * sr)
    if len(m) < 8 * w:
        return dict(step=0.0, level=0.0, levelRef=0.0, spec=0.0)
    near = np.abs(np.concatenate([np.diff(m[-w:]), np.diff(m[:w])]))
    step = float(abs(m[0] - m[-1]) / (near.max() + 1e-9))
    k = int(0.1 * sr)
    n = len(m) // k
    lv = 10 * np.log10((m[:n * k].reshape(n, k) ** 2).mean(axis=1) + 1e-12)
    level = float(lv[0] - 10 * np.log10((m[-k:] ** 2).mean() + 1e-12))
    level_ref = float(np.percentile(np.abs(np.diff(lv)), 95)) if n > 4 else 0.0
    q = int(0.15 * sr)
    if len(m) < 8 * q:
        return dict(step=step, level=level, levelRef=level_ref, spec=0.0)
    key = (4096, sr)
    if key not in _BANK:
        _BANK[key] = _mel_bank(4096, sr)

    def vec(seg):
        f, p = signal.welch(seg, fs=sr, nperseg=min(2048, len(seg)), nfft=4096)
        return 10 * np.log10(_BANK[key] @ p + 1e-12)
    across = np.abs(vec(m[-q:]) - vec(m[:q])).mean()
    pos = np.linspace(q, len(m) - 2 * q, min(60, max(8, len(m) // q - 2))).astype(int)
    inside = np.percentile([np.abs(vec(m[p - q:p]) - vec(m[p:p + q])).mean() for p in pos], 90)
    return dict(step=step, level=level, levelRef=level_ref, spec=float(across / max(inside, 1.0)))
