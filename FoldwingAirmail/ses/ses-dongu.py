"""Foldwing Airmail copy of asteraworks/Underdog/tools/ses-dongu.py (v0.4.0) + the MimicOverbite/tools/hisirti.py "noise bed" rule.
Every LOOPING sound of the pack (ambience, loops, music) is measured for broadband noise (Vampire Teller "constant hissing"):
spectral flatness 200 Hz - 8 kHz (0 = tones, 1 = white noise), energy share above 4 kHz, centroid, level steadiness.
RED (Underdog rule) = median flatness > 0.30 AND > 4 kHz share > 0.20.  NOISE BED (Mimic rule, flatness 100 Hz-16 kHz > 0.08 and level SD < 6 dB) is reported too.
    python ses/ses-dongu.py   -> ses/denetim/dongu.json; exit 1 on red."""
import json, os, subprocess, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
D = os.path.join(ROOT, 'game', 'assets', 'ses')
m = json.load(open(os.path.join(D, 'manifest.json'), encoding='utf-8'))


def load(f):
    raw = subprocess.run(['ffmpeg', '-v', 'quiet', '-i', f, '-ac', '1', '-ar', '44100', '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def olc(f):
    x = load(f).astype(np.float64); n = 4096
    fr = np.array([x[i:i + n] * np.hanning(n) for i in range(0, len(x) - n, n // 2)])
    S = np.abs(np.fft.rfft(fr, axis=1)) ** 2 + 1e-14; fq = np.fft.rfftfreq(n, 1 / 44100); b = (fq > 200) & (fq < 8000)
    Sb = S[:, b]; flat = np.exp(np.mean(np.log(Sb), axis=1)) / np.mean(Sb, axis=1)
    bw = (fq >= 100) & (fq <= 16000); Sw = S[:, bw]; flatw = np.exp(np.mean(np.log(Sw), axis=1)) / np.mean(Sw, axis=1)
    lv = 10 * np.log10(S.sum(1)); act = lv > lv.max() - 40
    return {'sn': round(len(x) / 44100, 2), 'duzluk': round(float(np.median(flat)), 3), 'duzluk_p90': round(float(np.percentile(flat, 90)), 3),
            'ust4k': round(float(np.median(S[:, fq > 4000].sum(1) / S.sum(1))), 4), 'ust4k_ort': round(float(S[:, fq > 4000].sum() / S.sum()), 4),
            'merkez_hz': round(float(np.median((S * fq).sum(1) / S.sum(1)))),
            'duzluk_genis': round(float(np.median(flatw[act])), 3), 'seviyeSapma_db': round(float(np.std(lv[act])), 1),
            'rms_db': round(float(20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)), 1)}


out, kirmizi = {}, 0
loops = [(k, e) for k, e in m['events'].items() if e.get('loop') or e.get('role') == 'ambience']
loops += [('music:' + k, {'files': [v['file']]}) for k, v in (m.get('music') or {}).items() if isinstance(v, dict) and v.get('file')]
for ad, e in loops:
    for f in e.get('files', []):
        yol = os.path.join(D, f + '.mp3')
        if not os.path.exists(yol): continue
        r = olc(yol)
        r['kirmizi'] = r['duzluk'] > 0.30 and r['ust4k'] > 0.20
        r['gurultuYatagi'] = r['duzluk_genis'] > 0.08 and r['seviyeSapma_db'] < 6
        kirmizi += r['kirmizi']
        out[ad + ' / ' + os.path.basename(yol)] = r
        print('%-36s %5.1fs flat %.3f (p90 %.3f) wide %.3f  >4k med %.4f mean %.4f  centroid %5d Hz  SD %.1f dB  %s%s' % (
            ad + ' / ' + os.path.basename(yol), r['sn'], r['duzluk'], r['duzluk_p90'], r['duzluk_genis'], r['ust4k'], r['ust4k_ort'],
            r['merkez_hz'], r['seviyeSapma_db'], 'RED' if r['kirmizi'] else 'ok', ' NOISE-BED' if r['gurultuYatagi'] else ''))
os.makedirs(os.path.join(HERE, 'denetim'), exist_ok=True)
json.dump({'kural': 'red = median flatness(200-8k) > 0.30 and median >4 kHz share > 0.20; noise bed = flatness(100-16k) > 0.08 and level SD < 6 dB',
           'kirmizi': kirmizi, 'donguler': out}, open(os.path.join(HERE, 'denetim', 'dongu.json'), 'w', encoding='utf-8'), indent=1)
print('loops measured: %d, red: %d' % (len(out), kirmizi)); sys.exit(1 if kirmizi else 0)
