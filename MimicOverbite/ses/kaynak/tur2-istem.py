"""Round 2 (27 Nov): the rejected take slots of ses/kaynak/istem.json get new prompts (run after yaz-istem.py).
Master verdicts: too peaky = a bare spike; off brand = too bright; too faint. Rule: loud and close, the object's body after
the hit, wood / leather / bone / clay, no glass chimes, no metal ticks."""
import json, os
H = os.path.dirname(__file__)
R2 = {
 'drop_in': [None, None,
   'A wooden box packed with gemstones dropped on a wooden floor, loud and close: a firm woody thump and a rattle lasting half a second.',
   'A heavy leather bag of pebbles thrown onto an oak table, loud and close: a full thud with the pebbles rattling for half a second.',
   'A small wooden crate set down hard on wooden planks, loud and close: a solid knock and its contents rattling briefly.'],
 'tumble_fall': [
   'Wooden blocks tumbling down a short wooden chute into a box, loud and close: a rolling woody rumble for half a second.',
   'A handful of wooden checkers poured into a wooden box, loud and close: a full woody clatter for half a second.',
   'Clay marbles rolling and dropping into a wooden tray, loud and close: a rolling clatter with a firm knock at the end.',
   'Small wooden toys falling into a toy chest, loud and close: a full woody tumble for half a second.'],
 'lock_land_1': [None, None, 'A heavy padlock dropped on a wooden chest lid, loud and close: a full woody thud and its shackle rattling for half a second.'],
 'lock_land_2': [None, 'A padlock knocked hard on a wooden chest, loud and close: a firm knock, the shackle rattling and a short rising hum of bowed strings.',
   'An old padlock thrown onto a wooden trunk, loud and close: a solid thud, a key click and a short rising string swell.'],
 'cluster_win': ['A warm harp glissando over a firm wooden knock, close and clear, with a short swell of bowed strings.', None, None, None],
 'pop': ['A thick bubble of porridge popping in a pot, loud and close: a wet plop with a short splash.', 'A wet sponge squeezed hard into a bucket, loud and close: a juicy squelch.', None,
   'A ripe tomato squashed in a fist, loud and close: a juicy wet squelch.'],
 'bite_chomp': ['A heavy wooden chest lid slammed shut on its frame, loud and close: a full woody slam with a rattle of the latch for half a second.',
   'A big dog biting a thick bone, loud and close: a crunching bite and a firm woody knock.',
   'A heavy oak trunk lid dropped shut, loud and close: one big woody clap with the planks rattling briefly.', None, None],
 'tooth_up': [None, 'A short plucked harp note with a wooden knock under it, close and clear, ringing for half a second.', None],
 'tooth_gold': [None, 'A rising swell of bowed cellos and a warm harp sweep, close and clear, one second.',
   'Molten gold sizzling in a clay mould with a warm brass horn note swelling, close and clear.'],
 'crown_drop': ['A heavy brass crown set down on a wooden table, loud and close: a full knock and a warm ringing hum.',
   'A golden goblet placed hard on an oak table, loud and close: a solid knock with a short warm ring.',
   'A heavy crown dropped on a velvet cushion on a wooden chest, loud and close: a firm thump and a short warm harp chord.'],
 'sum_flow': [None, 'A quick rising swell of bowed strings with a harp run, close and clear, under one second.', None],
 'sum_stamp': [None, 'A heavy wooden stamp slammed onto a thick ledger, loud and close: a full woody thump and a short warm bell hum.',
   'A big wooden mallet hitting a wooden block, loud and close: a firm knock with a short wooden rattle and a warm hum.'],
 'count_tick': ['A wooden abacus bead flicked against the next one, close-up: one firm woody click with a tiny rattle.',
   'A wooden game piece placed down on a wooden board, close-up: one firm woody click.',
   'A small wooden bead dropped into a wooden bowl, close-up: one firm woody click with a short rattle.'],
 'count_end': ['A wooden treasure chest lid slammed shut full of jewels, loud and close: a full woody slam and a rattle for half a second.',
   'A heavy lid shut hard on a wooden chest, loud and close: a firm woody thud with jewels settling inside for half a second.', None],
 'sym_potion': [None, 'A cork popped from a big clay jug with liquid gurgling out, loud and close.', 'A thick glass bottle uncorked with a firm pop and a short glug of liquid, loud and close.'],
 'sym_skull': [None, None, 'A wooden skull puppet jaw clacking open and shut six times, loud and close: hollow woody clacks.'],
 'sym_goblet': [None, 'Thick wine poured quickly into a wooden cup and the cup set down with a knock, loud and close.', None],
 'sym_wild': ['Wind-up toy chattering teeth clacking fast on a wooden table, loud and close: hollow plastic clacks and a wooden knock.',
   'Wooden castanets clicking fast like chattering teeth, loud and close: hollow woody clacks.',
   'A wooden puppet mouth snapping open and shut quickly, loud and close: hollow wooden clacks.'],
 'sym_lock': ['A big old door lock unlocking: a heavy key turning with two wooden clunks and the bolt sliding, loud and close.',
   'A heavy padlock on a wooden chest springing open: a key turning, a firm clunk and the chain rattling on the wood, loud and close.',
   'A wooden chest latch unbolted: a heavy clunk, a creak of the lid and a short rattle, loud and close.'],
 'sym_low': ['A rubber ball bounced hard on a wooden floor, loud and close: a springy thump.', None, 'A soft jelly sweet squashed on a wooden table, loud and close: a chewy squelch.'],
 'tongue_lick': [None, 'A dog slurping water loudly from a bowl, close-up, wet and juicy, no words.', None],
 'chest_gulp': ['A big cartoon gulp of a creature swallowing, loud and close-up, wet, no words.', None, None],
 'chain_creak': ['A heavy wooden door creaking slowly in a stone cellar with a short echo.', None, 'A wooden beam creaking under weight in a stone vault with a short echo.'],
 'bonus_trigger': [None, 'Heavy padlocks clunking open on a wooden chest one after another, then a big swelling orchestral string chord.',
   'Chains dropping onto a wooden floor, a heavy lock clunking open and a rising orchestral swell with drums.'],
 'bonus_intro': ['A huge wooden chest lid flung open with a long creak, a playful creature roar without words and a big orchestral chord.', None, None],
 'jaw_open': [None, None, 'Thick wooden planks bending and creaking as a huge chest stretches open, then a hungry growl without words.'],
 'fs_spin': ['A wooden toggle lever pulled with a firm woody clunk, loud and close.', 'A wooden drawer shut hard, loud and close: a firm woody clunk.', 'A heavy wooden cog turning one notch, loud and close: a firm woody clunk.'],
 'mystery_card': ['A big drum hit and a swelling orchestral reveal chord with harp, short and triumphant.', None, 'A heavy chest lid flung open with a bright orchestral reveal chord swelling.'],
 'total_card': ['A triumphant orchestral chord with brass and timpani and a shower of jewels into a wooden chest.', None],
 'tier_up': [None, 'A rising brass and string orchestral stab with a timpani hit, short.'],
}
p = os.path.join(H, 'istem.json')
ist = json.load(open(p, encoding='utf8'))
for k, lst in R2.items():
    t = ist['events'][k]['t']
    for i, v in enumerate(lst):
        if v: t[i] = v
json.dump(ist, open(p, 'w', encoding='utf8'), indent=1, ensure_ascii=False)
print('round 2 prompts written:', len(R2), 'events')
