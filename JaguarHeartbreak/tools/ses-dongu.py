"""Copied from Underdog (AW17) tools/ses-dongu.py for AW29. v0.4.0 (29 Nov, Vampire Teller's "constant hissing sound"): every LOOPING sound of the game's pack (ambience, reel loops,
   music) is measured for broadband noise: spectral flatness 200 Hz - 8 kHz (0 = pure tones, 1 = white noise), the energy share
   above 4 kHz and the spectral centroid. A loop is RED when it is noise-like (median flatness > 0.30) AND bright (> 4 kHz share
   > 0.20): that is what reads as hiss. python tools/ses-dongu.py -> qa/ses/dongu.json; exit 1 on red."""
import json, os, subprocess, sys
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, 'game', 'assets', 'ses')
m = json.load(open(os.path.join(D, 'manifest.json'), encoding='utf-8'))
def load(f):
    raw = subprocess.run(['ffmpeg', '-v', 'quiet', '-i', f, '-ac', '1', '-ar', '44100', '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32)
def olc(f):
    x = load(f); n = 4096
    fr = np.array([x[i:i + n] * np.hanning(n) for i in range(0, len(x) - n, n // 2)])
    S = np.abs(np.fft.rfft(fr, axis=1)) ** 2 + 1e-14; fq = np.fft.rfftfreq(n, 1 / 44100); b = (fq > 200) & (fq < 8000)
    Sb = S[:, b]; flat = np.exp(np.mean(np.log(Sb), axis=1)) / np.mean(Sb, axis=1)
    return {'sn': round(len(x) / 44100, 2), 'duzluk': round(float(np.median(flat)), 3), 'duzluk_p90': round(float(np.percentile(flat, 90)), 3),
            'ust4k': round(float(np.median(S[:, fq > 4000].sum(1) / S.sum(1))), 3), 'merkez_hz': round(float(np.median((S * fq).sum(1) / S.sum(1)))),
            'rms_db': round(float(20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)), 1)}
out, kirmizi = {}, 0
loops = [(k, e) for k, e in m['events'].items() if e.get('loop') or e.get('role') in ('ambience', 'reel')]
loops += [('music:' + k, {'files': [v['file'] if isinstance(v, dict) and 'file' in v else k]}) for k, v in (m.get('music') or {}).items()]
for ad, e in loops:
    for f in e.get('files', []):
        yol = os.path.join(D, f + '.mp3') if not f.endswith('.mp3') else os.path.join(D, f)
        if not os.path.exists(yol): yol = os.path.join(D, 'music_' + f + '.mp3')
        if not os.path.exists(yol): continue
        r = olc(yol); r['kirmizi'] = r['duzluk'] > 0.30 and r['ust4k'] > 0.20; kirmizi += r['kirmizi']
        out[ad + ' / ' + os.path.basename(yol)] = r
        print('%-40s flat %.3f (p90 %.3f)  >4k %.3f  centroid %5d Hz  %s' % (ad + ' / ' + os.path.basename(yol), r['duzluk'], r['duzluk_p90'], r['ust4k'], r['merkez_hz'], 'RED' if r['kirmizi'] else 'ok'))
os.makedirs(os.path.join(ROOT, 'qa', 'ses'), exist_ok=True)
json.dump({'kural': 'red = median flatness(200-8k) > 0.30 and >4 kHz share > 0.20', 'kirmizi': kirmizi, 'donguler': out}, open(os.path.join(ROOT, 'qa', 'ses', 'dongu.json'), 'w'), indent=1)
print('loops measured: %d, red: %d' % (len(out), kirmizi)); sys.exit(1 if kirmizi else 0)
