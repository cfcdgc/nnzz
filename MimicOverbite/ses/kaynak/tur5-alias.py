"""Round 5 (27 Nov, no generation): three events that kept failing the master's gate after four rounds become aliases of
a sibling event with three good takes (karar: ajan; the ledger was at 3901 of the 4200 cap):
  sum_stamp -> count_end +2 semitones (a wooden chest slammed shut: the stamp of "base x sum")
  sym_wild  -> sym_skull +4 semitones (the gold denture chatters like the skull's jaw, higher)
  sym_low   -> pop +3 semitones (the chewy squelch of a bitten letter)"""
import json, os, glob, shutil
H = os.path.dirname(__file__); p = os.path.join(H, 'istem.json')
ist = json.load(open(p, encoding='utf8')); E = ist['events']
A = {'sum_stamp': ('count_end', 2), 'sym_wild': ('sym_skull', 4), 'sym_low': ('pop', 3)}
ham = os.path.join(H, 'ham'); ret = os.path.join(ham, 'ret')
for k, (of, semis) in A.items():
    e = E[k]; E[k] = {'role': e['role'], 's': e['s'], 'p': e['p'], 'n': 0, 't': [], 'alias': {'of': of, 'semis': semis}}
    for key in ('cap', 'gap', 'body', 'send', 'group'):
        if key in e: E[k][key] = e[key]
    for f in glob.glob(os.path.join(ham, k + '.mp3')) + glob.glob(os.path.join(ham, k + '_[0-9]*.mp3')):
        shutil.move(f, os.path.join(ret, 'alias-' + os.path.basename(f)))
json.dump(ist, open(p, 'w', encoding='utf8'), indent=1, ensure_ascii=False)
print('aliases written')
