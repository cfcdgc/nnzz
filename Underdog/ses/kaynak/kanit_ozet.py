"""Builds the summary table that heads orkestra/kanit/AW17-ses-denetim.md from the audit JSON, the manifest and the ledger.
    python ses/kaynak/kanit_ozet.py <out.md>      (run from the game folder, after ses-denetim.py)"""
import json, os, sys
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PACK = os.path.join(ROOT, 'game', 'assets', 'ses')
A = json.load(open(os.path.join(PACK, 'denetim', 'ses-denetim.json'), encoding='utf-8'))
M = json.load(open(os.path.join(PACK, 'manifest.json'), encoding='utf-8'))
rows = [json.loads(l) for l in open(os.path.join(ROOT, 'ses', 'kaynak', 'ses-harcama.jsonl'), encoding='utf-8') if l.strip()]
runs = [r for r in rows if r.get('kind') == 'run']
spent = runs[-1]['ledgerTotal'] if runs else None
takes_ok = sum(1 for r in rows if r.get('kind') == 'take' and r.get('result') == 'ok')

ev = M['events']
real = {n: e for n, e in ev.items() if e.get('files')}
alias = [n for n, e in ev.items() if not e.get('files') and e.get('alias')]
dist = Counter(len(e['files']) for e in real.values())
nfiles = sum(len(e['files']) for e in real.values())
music = {k: v for k, v in M.get('music', {}).items() if 'file' in v}

pairs = []
for n, e in A['events'].items():
    if e.get('mostAlike') and e.get('maxSimilarity') is not None:
        pairs.append((e['maxSimilarity'], n, e['mostAlike']))
pairs.sort(reverse=True)

one = [f for f in A['files'].values() if f.get('fmt') == 'mp3' and not f['file'].startswith('music_')]
tps = [f['truePeak'] for f in A['files'].values() if f.get('truePeak') is not None]
louds = [f['loud'] for f in one if f.get('loud') is not None]
size = A.get('sizes', {})

L = ['## Özet tablo (AW17 Underdog ses paketi, `kanit_ozet.py` ile ölçümden yazıldı)', '',
     '| Ölçü | Değer |', '|---|---|',
     f"| Denetim sonucu | **{A['verdict']}** (kırmızı {A['counts']['red']}, sarı {A['counts']['yellow']}) |",
     f"| Olay sayısı | {len(ev)} (dosyalı {len(real)}, takma ad {len(alias)}: {', '.join(alias)}) |",
     f"| Çekim sayısı (efekt) | {nfiles} çekim × 2 biçim (webm + mp3) |",
     f"| Müzik | {len(music)} parça: " + ', '.join(f"`{k}` döngü {v.get('dur', 0):.1f} sn" for k, v in music.items()) + ' |',
     '| Olay başına çekim dağılımı | ' + ' · '.join(f"{k} çekim: {dist[k]} olay" for k in sorted(dist)) + ' |',
     '| En benzer 5 çekim çifti (olay içi, log-mel; kırmızı > 0,97, sarı > 0,95) | ' +
     '<br>'.join(f"{s:.3f} `{n}`: {a} ↔ {b}" for s, n, (a, b) in pairs[:5]) + ' |',
     f"| Gerçek tepe aralığı (bütün dosyalar) | {min(tps):.2f} … {max(tps):.2f} dBFS |",
     f"| Seviye aralığı (K-ağırlıklı, efekt mp3) | {min(louds):.1f} … {max(louds):.1f} dB (hedefler rolüne göre −11 … −24) |",
     '| Toplam paket boyutu | ' + ' + '.join(f"{k} {v / 1024:.0f} KB" for k, v in size.items()) + f" = {sum(size.values()) / 1024 / 1024:.2f} MB |",
     f"| Harcanan ElevenLabs kredisi (defter, müzik dahil) | {spent} / 5.000 tavan; {takes_ok} başarılı API çağrısı |",
     '| Dinlendi mi | **Hayır. Sesleri kimse dinlemedi.** Dinleme sayfası `asteraworks/Underdog/game/assets/ses/denetim/dinle.html` |',
     '']
out = sys.argv[1] if len(sys.argv) > 1 else None
txt = '\n'.join(L) + '\n'
if out:
    body = open(os.path.join(PACK, 'denetim', 'ses-denetim.md'), encoding='utf-8').read()
    with open(out, 'w', encoding='utf-8', newline='\n') as f:
        f.write('# AW17 Underdog — ses denetimi (kanıt)\n\n' + txt + '\n---\n\n' + body)
print(txt)
