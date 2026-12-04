# Salvage step (4 Dec, credits ran out): raw jewel/glass takes rejected by the brand gate only for being too bright
# (centroid above the role range or too much energy above 8 kHz) get a treble cut and go back to ham/ for the master.
# Reads ses/kaynak/master-meta.json "rejected"; writes ham/<file> (the original stays in ham/ret/ as <file>.orig.mp3).
# python ses/kaynak/_tiz.py [--g -12]   (a second pass with --g -20 re-cuts, from the original, the takes still too bright)
import json, os, subprocess, sys, shutil
HERE = os.path.dirname(os.path.abspath(__file__)); HAM = os.path.join(HERE, 'ham'); RET = os.path.join(HAM, 'ret')
g = float(sys.argv[sys.argv.index('--g') + 1]) if '--g' in sys.argv else -12.0
meta = json.load(open(os.path.join(HERE, 'master-meta.json'), encoding='utf8'))
done = 0
last = {}
for r in meta.get('rejected', []): last[r.get('raw')] = r          # the newest verdict per raw take
for r in last.values():
    why = str(r.get('why') or r.get('reason') or r)
    f = r.get('raw'); moved = r.get('moved') or f
    if not f or 'off brand' not in why or not ('centroid' in why or 'above 8 kHz' in why): continue
    if 'centroid' in why:
        try:
            hz = float(why.split('centroid ')[1].split(' Hz')[0]); lo = float(why.split('outside ')[1].split('-')[0])
            if hz < lo: continue                                  # too dark, not too bright
        except Exception: pass
    src = os.path.join(RET, moved); orig = os.path.join(RET, f[:-4] + '.orig.mp3')
    if not os.path.exists(orig):
        if not os.path.exists(src): continue
        shutil.move(src, orig)
    dst = os.path.join(HAM, f)
    if os.path.exists(dst): continue                              # accepted (or waiting): leave it alone
    af = f'treble=g={g}:f=5500:t=s:w=0.6,lowpass=f=11000'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', orig, '-af', af, '-c:a', 'libmp3lame', '-q:a', '2', dst], check=True)
    done += 1; print('treble cut', f, '<-', why[:70])
print(done, 'files back in ham/')
