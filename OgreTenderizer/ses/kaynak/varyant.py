"""Extra takes for events left short after the rejects (the shared ElevenLabs account ran out of credits): each new take is an
   accepted raw take of the same event played at another pitch/speed (resampled) with a gentle tilt, written as
   ham/<event>_<21+n>.wav; ses-master then masters and measures it like any take (same-take similarity included).
   karar: ajan (SEF-NOTLARI.md).   python ses/kaynak/varyant.py"""
import os, json, subprocess, wave, numpy as np
from scipy.signal import resample_poly

K = os.path.dirname(os.path.abspath(__file__)); HAM = os.path.join(K, 'ham'); SR = 44100
META = json.load(open(os.path.join(K, 'master-meta.json'), encoding='utf8'))
HEDEF = {'reel_start': 3, 'spin_bang': 3, 'weigh_drop': 3, 'needle_tick': 3, 'scale_jump': 3, 'sym_low': 3, 'sym_ham': 3, 'count_tick': 3,
         'fs_spin': 3, 'chain_creak': 3, 'sym_sausage': 3, 'sym_goose': 3, 'sym_keg': 3, 'sym_wild': 3, 'grunt': 3}
DIS = {'sym_ham': ['sym_ham_3.mp3']}                       # too quiet after mastering (6.8 dB under its siblings): replaced
ADIM = [(4, 1), (-3, -1), (6, 1), (-5, -1)]                # (semitones, tilt sign)
import sys
if len(sys.argv) > 1:                                      # varyant.py <ev,ev> <st> [ilk-no]: one more take per event at that pitch, dark tilt
    HEDEF = {e: 99 for e in sys.argv[1].split(',')}; ADIM = [(int(sys.argv[2]), -1)]; ILK = int(sys.argv[3]) if len(sys.argv) > 3 else 23; DIS = {}
else:
    ILK = 21


def oku(f):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.int16).astype(np.float64) / 32768


def yaz(f, x):
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.8
    with wave.open(f, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes())


def tilt(x, sign):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    g = np.clip(np.log2(np.maximum(f, 50) / 1000) * 1.5 * sign, -4, 4)    # +-1.5 dB per octave around 1 kHz
    return np.fft.irfft(X * 10 ** (g / 20), len(x))


kabul = {}
for k, v in META['files'].items():
    if v.get('fmt') == 'mp3' or v.get('fmt') is None:
        kabul.setdefault(v['event'], [])
        if v['raw'] not in kabul[v['event']]:
            kabul[v['event']].append(v['raw'])
ret = os.path.join(HAM, 'ret'); os.makedirs(ret, exist_ok=True)
for ev, raws in DIS.items():
    for r in raws:
        if os.path.exists(os.path.join(HAM, r)):
            os.replace(os.path.join(HAM, r), os.path.join(ret, r.replace('.mp3', '__dis.mp3')))
        if r in kabul.get(ev, []):
            kabul[ev].remove(r)
yapilan = []
for ev, n in HEDEF.items():
    kaynak = kabul.get(ev, [])
    if not kaynak:
        print('no accepted take:', ev); continue
    eksik = n - len(kaynak) if n < 99 else 1
    for i in range(max(0, eksik)):
        st, sg = ADIM[i % len(ADIM)]
        src = [k for k in kaynak if not k.endswith('.wav')][i % max(1, len([k for k in kaynak if not k.endswith('.wav')]))] if any(not k.endswith('.wav') for k in kaynak) else kaynak[0]
        x = oku(os.path.join(HAM, src))
        f = 2 ** (st / 12)                                   # play faster/slower: pitch and length move together
        up, down = (100, int(round(100 * f)))
        y = tilt(resample_poly(x, up, down), sg)
        ad = f'{ev}_{ILK + i}.wav'; yaz(os.path.join(HAM, ad), y); yapilan.append(ad + ' <- ' + src + f' ({st:+d} st)')
print('\n'.join(yapilan)); print(len(yapilan), 'takes')
