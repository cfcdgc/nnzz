"""Round 3 (27 Nov): the events still short of takes after two rounds (ses-denetim red) get new prompts; lock_land_2 becomes
an alias of lock_land_1 three semitones up (the second padlock is the first one's sound, higher: the escalation stays).
Run after yaz-istem.py and tur2-istem.py."""
import json, os, shutil, glob
H = os.path.dirname(__file__)
p = os.path.join(H, 'istem.json')
ist = json.load(open(p, encoding='utf8')); E = ist['events']
R3 = {
 'lock_land_1': [None, None, 'A heavy iron padlock dropped onto a pile of wooden planks, loud and close: a firm thud with the shackle rattling for half a second.'],
 'pop': ['A wet squelch of a boot stepping into thick mud, loud and close, half a second.', 'A thick custard bubble bursting in a pot, loud and close, with a short gloopy splash.', None, 'A big juicy bite into a ripe peach, loud and close: a wet crunch and a slurp.'],
 'sum_stamp': [None, 'A heavy wooden door knocked once with a fist, loud and close, the wood resonating for half a second.', 'A wooden barrel struck once with a mallet, loud and close: a full hollow knock ringing briefly.'],
 'count_tick': ['A single wooden domino set down on a wooden table, close-up: one firm click.', None, None],
 'sym_wild': ['Big wooden false teeth chomping three times on a wooden table, loud and close: hollow woody clacks with a thump.',
              'A wooden nutcracker snapping shut three times, loud and close: hollow woody clacks.',
              'A wooden puppet jaw clacking with a thick hollow knock each time, loud and close.'],
 'sym_low': [None, None, 'A water balloon bouncing on a wooden floor, loud and close: a springy wobbly thump.'],
 'fs_spin': ['A heavy wooden lever pulled down, loud and close: a firm woody clunk with a short creak.', None, None],
 'ambience': ['A large stone vault at night: a steady, even, clearly audible hollow wind through a stone hall and a constant trickle of water in the distance, no sudden sounds, the same level from start to end.'],
}
for k, lst in R3.items():
    t = E[k]['t']
    for i, v in enumerate(lst):
        if v: t[i] = v
E['lock_land_2'] = {'role': 'land', 's': 0.7, 'p': 2, 'n': 0, 't': [], 'cap': 1, 'body': 0.6, 'send': 0.34, 'alias': {'of': 'lock_land_1', 'semis': 3}}
json.dump(ist, open(p, 'w', encoding='utf8'), indent=1, ensure_ascii=False)
ham = os.path.join(H, 'ham'); ret = os.path.join(ham, 'ret'); os.makedirs(ret, exist_ok=True)
for f in glob.glob(os.path.join(ham, 'lock_land_2*.mp3')): shutil.move(f, os.path.join(ret, os.path.basename(f)))
# the ambience: the quiet take is replaced
for f in glob.glob(os.path.join(ham, 'ambience.mp3')): shutil.move(f, os.path.join(ret, 'ambience-tur2.mp3'))
print('round 3 prompts written')
