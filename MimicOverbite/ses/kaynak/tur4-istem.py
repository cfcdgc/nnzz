"""Round 4 (27 Nov): the last red events (pop, sum_stamp, sym_wild, sym_low) get warmer prompts for their empty slots."""
import json, os
H = os.path.dirname(__file__); p = os.path.join(H, 'istem.json')
ist = json.load(open(p, encoding='utf8')); E = ist['events']
R4 = {
 'pop': ['A thick wet slap of bread dough thrown onto a wooden table, loud and close.', None, None, 'A juicy squelch of a wet sponge full of jam squeezed hard, loud and close.'],
 'sum_stamp': [None, 'A heavy wooden chest lid slammed once, loud and close: one big woody clap and a short rattle.', 'A thick leather-bound book slammed shut on a wooden desk, loud and close: a full flat thump.'],
 'sym_wild': ['A heavy wooden box lid clapping shut three times quickly, loud and close: hollow woody claps.', 'A big wooden spoon knocking three times on a wooden bowl, loud and close: hollow woody knocks.', None],
 'sym_low': [None, None, 'A rubber ball bounced twice on a wooden table, loud and close: two springy thumps.'],
}
for k, lst in R4.items():
    for i, v in enumerate(lst):
        if v: E[k]['t'][i] = v
json.dump(ist, open(p, 'w', encoding='utf8'), indent=1, ensure_ascii=False)
print('round 4 prompts written')
