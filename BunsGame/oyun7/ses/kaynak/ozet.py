"""ozet.py — summary table for the evidence file of the Roll Model sound pack (measured, nobody listened).
    python ses/kaynak/ozet.py game/assets/ses ses/kaynak/ses-harcama.jsonl > table.md
Reads manifest.json and denetim/ses-denetim.json of the pack, decodes the main-format takes once more and compares
every pair of one-shot takes (the kit's log-mel similarity; the audit only keeps the worst pair per event)."""
import sys, os, json, itertools, collections
import numpy as np

KIT = 'C:/Users/cifci/Desktop/fizzlab/studio-kit/kits/ses/araclar'
sys.path.insert(0, KIT)
import ses_ortak as so  # noqa: E402

pack, ledger = sys.argv[1], sys.argv[2]
sys.stdout.reconfigure(encoding='utf-8')
man = json.load(open(os.path.join(pack, 'manifest.json'), encoding='utf-8'))
rep = json.load(open(os.path.join(pack, 'denetim', 'ses-denetim.json'), encoding='utf-8'))
fmt = man['formats'][0]
ev = man['events']
takes = [(n, f) for n, e in ev.items() for f in e['files']]
dist = collections.Counter(len(e['files']) for e in ev.values())
loops = [n for n, e in ev.items() if e.get('loop')]

paths = {f: os.path.join(pack, f + '.' + fmt) for _, f in takes}
dec = so.decode_many(list(paths.values()))
mel = {}
for n, f in takes:
    if n in loops:
        continue
    x = dec[paths[f]]
    mel[f] = so.logmel(x.mean(axis=1))
owner = {f: n for n, f in takes}
same, cross = [], []
for a, b in itertools.combinations(sorted(mel), 2):
    s = so.similarity(mel[a], mel[b])
    (same if owner[a] == owner[b] else cross).append((s, a, b))
same.sort(reverse=True); cross.sort(reverse=True)

files = rep['files']
one = [r for r in files.values() if not r.get('empty') and r['role'] not in ('music', 'ambience') and not ev.get(r['event'], {}).get('loop')]
beds = [r for r in files.values() if not r.get('empty') and (r['role'] in ('music', 'ambience') or ev.get(r['event'], {}).get('loop'))]
tp = [r['truePeak'] for r in files.values() if not r.get('empty')]
spent_sfx = spent_mus = gens = 0
for line in open(ledger, encoding='utf-8'):
    try:
        j = json.loads(line)
    except Exception:
        continue
    if j.get('kind') == 'take' and j.get('result') == 'ok':
        c = j['charged'] if isinstance(j.get('charged'), (int, float)) else j.get('est', 0)
        if j.get('api') == 'music':
            spent_mus += c
        else:
            spent_sfx += c; gens += 1
rej = len(json.load(open(os.path.join(os.path.dirname(ledger), 'master-meta.json'), encoding='utf-8')).get('rejected', []))
c = rep['counts']
L = []
L.append('| Ölçü | Değer |')
L.append('|---|---|')
L.append(f"| Denetim sonucu | **{rep['verdict']}**: kırmızı {c['red']}, sarı {c['yellow']} |")
L.append(f"| Olay sayısı | {len(ev)} oyun olayı + {len(man.get('music', {}))} müzik katmanı ({sum(1 for v in man.get('music', {}).values() if v.get('file'))} dosyalı, kalanı takma ad) |")
L.append(f"| Çekim sayısı | {len(takes)} (tek atış {len(takes) - len(loops)}, döngü {len(loops)}: {', '.join(loops)}) |")
L.append('| Olay başına çekim dağılımı | ' + ' · '.join(f'{k} çekim: {v} olay' for k, v in sorted(dist.items())) + ' |')
L.append('| En benzer 5 çekim çifti, **aynı olay içinde** (tekrar riski; eşik sarı 0,95, kırmızı 0,97) | ' + ' · '.join(f'{a} / {b} {s:.3f}' for s, a, b in same[:5]) + ' |')
L.append('| En benzer 5 çekim çifti, **farklı olaylar arasında** | ' + ' · '.join(f'{a} / {b} {s:.3f}' for s, a, b in cross[:5]) + ' |')
L.append(f"| Aynı olay içi benzerlik (bütün {len(same)} çift) | ortanca {np.median([s for s, _, _ in same]):.3f}, en yüksek {same[0][0]:.3f}; 0,90 üstü {sum(1 for s, _, _ in same if s > 0.9)} çift |")
L.append(f"| Gerçek tepe (bütün dosyalar, iki biçim) | {min(tp):.2f} … {max(tp):.2f} dBFS (tavan −2) |")
L.append(f"| Seviye, tek atışlar (K-ağırlıklı, en yüksek 0,2 sn; LUFS benzeri) | {min(r['loud'] for r in one):.1f} … {max(r['loud'] for r in one):.1f} dB; olay hedefleri {min(e.get('db', 0) for e in ev.values() if not e.get('loop')):.0f} … {max(e.get('db', -99) for e in ev.values()):.0f} |")
L.append('| Seviye, döngü ve müzik (K-ağırlıklı ortalama) | ' + ' · '.join(sorted({f"{r['event']} {r['loud']:.1f}" for r in beds})) + ' |')
L.append('| Toplam paket boyutu | ' + ' + '.join(f'{k} {v / 1048576:.2f} MB' for k, v in rep['sizes'].items()) + ' (tarayıcı yalnızca birini indirir) |')
L.append(f"| Harcanan kredi (defter) | {spent_sfx + spent_mus:.0f} / 5.000: ses efekti {spent_sfx:.0f} ({gens} üretim, API'nin bildirdiği gerçek ücret) + müzik {spent_mus:.0f} (2 parça, **tahmin**: API müzikte ücret başlığı döndürmedi) |")
L.append(f"| Üretim → paket | {gens} üretimden {len(takes)} çekim pakette; master {rej} ham çekimi reddetti |")
print('\n'.join(L))
