# Measures the raw takes the master rejected as "too faint": peak, noise floor (10th percentile of 10 ms RMS after the
# role's low cut), and the range between them. A take whose range is wide is a clean but quiet recording, not "nothing".
# python ses/kaynak/_sessiz.py [--al 35]  (--al N: copy takes with range >= N dB back to ham/ with +12 dB pre-gain)
import json, os, sys, subprocess
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); HAM = os.path.join(HERE, 'ham'); RET = os.path.join(HAM, 'ret')
meta = json.load(open(os.path.join(HERE, 'master-meta.json'), encoding='utf8'))
al = float(sys.argv[sys.argv.index('--al') + 1]) if '--al' in sys.argv else None
last = {}
for r in meta.get('rejected', []): last[r.get('raw')] = r
def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'quiet', '-i', p, '-af', 'highpass=f=60', '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32)
for raw, r in sorted(last.items()):
    if 'faint' not in r.get('why', ''): continue
    src = os.path.join(RET, r.get('moved') or raw)
    if not os.path.exists(src): continue
    x = load(src); w = 480; n = len(x) // w
    rms = np.sqrt(np.mean(x[:n * w].reshape(n, w) ** 2, axis=1)) + 1e-9
    pk = 20 * np.log10(np.max(np.abs(x)) + 1e-9); fl = 20 * np.log10(np.percentile(rms, 10)); top = 20 * np.log10(np.max(rms))
    rng = top - fl
    ok = al is not None and rng >= al and pk > -35
    print('%-26s peak %6.1f  loudest10ms %6.1f  floor %6.1f  range %5.1f  %s' % (raw, pk, top, fl, rng, 'BACK +12 dB' if ok else ''))
    if ok and not os.path.exists(os.path.join(HAM, raw)):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-af', 'volume=12dB,alimiter=limit=0.89', '-c:a', 'libmp3lame', '-q:a', '2', os.path.join(HAM, raw)], check=True)
