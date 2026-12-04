# v0.3.0: is there a steady broadband (hiss-like) loop in the game's sound? (Vampire Teller was rejected 28 Nov 2026 for
# "a constant hissing sound").   python tools/hisirti.py [pack dir ...]   (default game/assets/ses and game/ui/ses)
# For every LOOPING sound (manifest "loop", role ambience, the music tracks) it prints: spectral flatness over 100 Hz-16 kHz
# (1 = white noise, a tonal / musical sound ~0.01-0.1), the share of energy above 4 kHz and how steady the level is.
# A loop is flagged "NOISE BED" when flatness > 0.08 (music here 0.000-0.012, white noise ~0.5) and its level is steady
# (SD < 6 dB): such a loop must not play by itself (v0.3.0: the ambience wind is flagged and is no longer played at all).
import sys, os, json
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, '..', '..', 'studio-kit', 'kits', 'ses', 'araclar'))
from ses_ortak import decode, SR

def olc(path):
    x = decode(path, stereo=False).astype(np.float64)
    if x.ndim > 1: x = x.mean(axis=1)
    n = 4096; hop = 2048; fl = []; hi = []; lv = []
    f = np.fft.rfftfreq(n, 1 / SR); band = (f >= 100) & (f <= 16000); up = f >= 4000
    w = np.hanning(n)
    for i in range(0, max(1, len(x) - n), hop):
        s = np.abs(np.fft.rfft(x[i:i + n] * w)) ** 2 + 1e-20
        b = s[band]; fl.append(np.exp(np.mean(np.log(b))) / np.mean(b)); hi.append(s[up].sum() / s[band].sum()); lv.append(10 * np.log10(s.sum() + 1e-20))
    lv = np.array(lv); act = lv > lv.max() - 40
    return dict(sure=round(len(x) / SR, 2), duzluk=round(float(np.median(np.array(fl)[act])), 3), ust4k=round(float(np.median(np.array(hi)[act])), 3), seviyeSapma=round(float(np.std(lv[act])), 1))

dirs = sys.argv[1:] or [os.path.join(ROOT, 'game', 'assets', 'ses'), os.path.join(ROOT, 'game', 'ui', 'ses')]
satir = []
for d in dirs:
    mf = os.path.join(d, 'manifest.json')
    if not os.path.exists(mf): continue
    m = json.load(open(mf, encoding='utf8')); ev = m.get('events', {})
    for ad, e in ev.items():
        dongu = bool(e.get('loop')) or e.get('role') == 'ambience'
        if not dongu or not e.get('files'): continue
        for fn in e['files'][:1]:
            p = os.path.join(d, fn + '.mp3')
            if os.path.exists(p): satir.append((os.path.basename(d), ad, e.get('role'), olc(p)))
    for ad, t in (m.get('music') or {}).items():
        fn = t.get('file') or t.get('files', [None])[0] if isinstance(t, dict) else None
        for cand in [fn, 'music_' + ad]:
            if not cand: continue
            p = os.path.join(d, cand + ('' if cand.endswith('.mp3') else '.mp3'))
            if os.path.exists(p): satir.append((os.path.basename(d), 'music:' + ad, 'music', olc(p))); break
print('%-8s %-22s %-10s %6s %7s %6s %7s  %s' % ('pack', 'loop', 'role', 'sec', 'flat', '>4k', 'lvlSD', 'verdict'))
kirmizi = 0
for pk, ad, rol, o in satir:
    hiss = o['duzluk'] > 0.08 and o['seviyeSapma'] < 6
    kirmizi += hiss
    print('%-8s %-22s %-10s %6.1f %7.3f %6.3f %7.1f  %s' % (pk, ad, rol, o['sure'], o['duzluk'], o['ust4k'], o['seviyeSapma'], 'NOISE BED' if hiss else 'ok'))
print('noise-bed loops:', kirmizi, '(must not be played: check Ses.durum().ambience / the idle sound log)')

# AW35 Krampus Hamper (4 Dec 2026): coal / ember / smoke one-shots tend to come back from the generator as "sizzle". For every take
# of these events: share of energy above 4 kHz and the HISS TAIL = how long the >4 kHz band stays within 30 dB of its own peak
# after the hit (a dry knock dies in < 0.15 s; a sizzle keeps going). Flagged "HISS" when tail > 0.25 s and >4k share > 0.25.
KOR = ['coal_land', 'coal_fly', 'coal_fizzle', 'hamper_thud', 'collect_total', 'collect_swipe']
def kuyruk(path):
    x = decode(path, stereo=False).astype(np.float64)
    if x.ndim > 1: x = x.mean(axis=1)
    n = 1024; hop = 256; w = np.hanning(n); f = np.fft.rfftfreq(n, 1 / SR); up = f >= 4000; band = (f >= 60) & (f <= 16000)
    hi = []; tot = []
    for i in range(0, max(1, len(x) - n), hop):
        s = np.abs(np.fft.rfft(x[i:i + n] * w)) ** 2 + 1e-20; hi.append(s[up].sum()); tot.append(s[band].sum())
    hi = np.array(hi); tot = np.array(tot); k = int(np.argmax(hi)); thr = hi[k] * 10 ** (-30 / 10)
    j = k
    while j + 1 < len(hi) and hi[j + 1] > thr: j += 1
    return dict(ust4k=round(float(hi.sum() / tot.sum()), 3), kuyruk=round((j - k) * hop / SR, 3), sure=round(len(x) / SR, 2))
kor_kirmizi = 0
d0 = dirs[0]; mf0 = os.path.join(d0, 'manifest.json')
if os.path.exists(mf0):
    ev0 = json.load(open(mf0, encoding='utf8')).get('events', {})
    print('\n%-26s %6s %7s %7s  %s' % ('coal one-shot', 'sec', '>4k', 'tail s', 'verdict'))
    for ad in KOR:
        for fn in (ev0.get(ad) or {}).get('files', []):
            p = os.path.join(d0, fn + '.mp3')
            if not os.path.exists(p): continue
            o = kuyruk(p); bad = o['kuyruk'] > 0.25 and o['ust4k'] > 0.25; kor_kirmizi += bad
            print('%-26s %6.2f %7.3f %7.3f  %s' % (fn, o['sure'], o['ust4k'], o['kuyruk'], 'HISS' if bad else 'ok'))
    print('hissing coal takes:', kor_kirmizi)
sys.exit(1 if (kirmizi or kor_kirmizi) else 0)
