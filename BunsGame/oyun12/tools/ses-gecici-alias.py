"""Temporary stand-ins (4 Dec 2026: the shared ElevenLabs account ran out after the first round, see ses/kaynak/NOTLAR.md).
Every event of ses/kaynak/istem.json that has NO recording in game/assets/ses/manifest.json gets an alias to one of THIS
game's own recorded events (never a ui_* sound), marked "_gecici": true, so the scene's calls are not silent.
When credits return: ses-uret.js (only missing takes) -> ses-master.py (rewrites the manifest) -> run this again: events
that got real takes are left alone, the rest keep their stand-in.   python tools/ses-gecici-alias.py"""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MF = os.path.join(ROOT, 'game', 'assets', 'ses', 'manifest.json')
IS = os.path.join(ROOT, 'ses', 'kaynak', 'istem.json')
# event -> candidates (first one that has recordings wins): (of, semis, vol)
STAND = {
    'chameleon_grumble': [('chameleon_gasp', -5, 0.8)],
    'sym_heart':  [('win_mid', -3, 0.9), ('wild_transform', -5, 0.9)],
    'sym_scarab': [('eye_swivel', 3, 0.9), ('sym_pearl', -4, 0.9)],
    'sym_pearl':  [('jewel_land', 2, 0.9)],
    'sym_crown':  [('win_mid', 2, 0.9)],
    'glass_smash': [('win_big', -3, 1.0)],
    'alarm_wail': [('siren_land', 0, 1.0)],
    'crown_jewel': [('wild_transform', -5, 1.0)],
    'bell_ring':  [('mult_x2', 0, 1.0)],
    'lights_out': [('anticipation_end', -7, 1.0)],
    'blue_heart_open': [('wild_transform', -3, 1.0)],
    'retrigger':  [('win_mid', 3, 1.0)],
    'floor_topup': [('count_end', 2, 1.0)],
    'bonus_enter': [('crown_jewel', -2, 1.0), ('win_big', 0, 1.0)],
    'bonus_exit': [('count_end', -2, 1.0)],
    'bonus_card': [('win_mid', 0, 1.0)],
    'total_card': [('count_end', 0, 1.0)],
    'bigwin_1':   [('win_big', 0, 1.0)],
    'bigwin_2':   [('win_big', 2, 1.0)],
    'bigwin_3':   [('win_big', 4, 1.0)],
    'bigwin_max': [('win_big', 5, 1.0)],
}
m = json.load(open(MF, encoding='utf-8'))
ist = json.load(open(IS, encoding='utf-8'))['events']
ev = m.setdefault('events', {})
has = lambda n: bool(ev.get(n, {}).get('files'))
done, left = [], []
for name, spec in ist.items():
    if has(name): ev.get(name, {}).pop('_gecici', None); continue
    pick = next((c for c in STAND.get(name, []) if has(c[0])), None)
    if not pick: left.append(name); continue
    keep = {k: spec[k] for k in ('p', 'cap', 'gap', 'cool', 'duck', 'turbo', 'tonal', 'group') if k in spec}
    ev[name] = dict(role=spec['role'], files=[], alias={'of': pick[0], 'semis': pick[1], 'vol': pick[2]}, _gecici=True, **keep)
    done.append(f'{name} -> {pick[0]} {pick[1]:+d}')
mus = m.setdefault('music', {})
if mus.get('bonus') and 'smash' not in mus: mus['smash'] = {'alias': 'bonus'}     # Smash Round layer (chef: smash = alias bonus)
m['_gecici'] = 'Events marked _gecici are stand-ins (aliases of this game\'s own takes) until credits return; see tools/ses-gecici-alias.py'
json.dump(m, open(MF, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print(len(done), 'stand-ins:', ', '.join(done))
print('still silent:', ', '.join(left) or 'none')
