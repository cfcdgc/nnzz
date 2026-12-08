# Peaky raw takes (a click with almost no body) cannot reach the role level under the master's 6 dB limiter: this puts
# them through a fast limiter with pre-gain first (dynamics only, no pitch/time change), so the master can level them.
# python ses/kaynak/_sikistir.py <raw.mp3> ...   (takes the newest copy: ham/<raw> or the newest one in ham/ret/)
import json, os, shutil, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); HAM = os.path.join(HERE, 'ham'); RET = os.path.join(HAM, 'ret')
meta = json.load(open(os.path.join(HERE, 'master-meta.json'), encoding='utf8'))
last = {}
for r in meta.get('rejected', []): last[r.get('raw')] = r
LIM = sys.argv[sys.argv.index('--limit') + 1] if '--limit' in sys.argv else '0.35'
for raw in [a for a in sys.argv[1:] if a.endswith('.mp3')]:
    dst = os.path.join(HAM, raw); keep = os.path.join(RET, raw[:-4] + '.prelim.mp3')
    if os.path.exists(keep): src = keep
    elif os.path.exists(dst): shutil.copy2(dst, keep); src = keep
    else: src = os.path.join(RET, last[raw]['moved']); shutil.copy2(src, keep); src = keep
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-af', 'volume=12dB,alimiter=limit=' + LIM + ':attack=0.3:release=25:level=disabled',
                    '-c:a', 'libmp3lame', '-q:a', '2', dst], check=True)
    print('limited', raw)
