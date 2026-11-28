"""Writes ses/kaynak/istem.json (Mimic Overbite sound pack prompts). python ses/kaynak/yaz-istem.py
World: a moonlit dungeon vault; the board is the mouth of a purple wooden treasure-chest monster with ivory teeth that turn gold.
Prompt rules (kits/ses/README section 7): describe the object; never deep/dull/muffled/low/boom/dark, never coin/clink/metal,
never soft/gentle/quiet; one sentence per take so takes differ."""
import json, os
H = os.path.dirname(__file__)
ref = json.load(open(os.path.join(H, '_meta_ref.json'), encoding='utf8'))

E = {}
def ev(name, role, s, p, t, **kw):
    d = {'role': role, 's': s, 'n': len(t), 'p': p, 't': t}; d.update(kw); E[name] = d

# ---- board: drops, tumbles, padlocks
ev('drop_in', 'land', 0.5, 1, [
    'A handful of polished gemstones dropped into a wooden drawer, loud and close: a firm woody knock with a short rattle.',
    'A small wooden box dropped flat onto a wooden chest lid, loud and close: one firm woody clack.',
    'Wooden game pieces poured onto a wooden board at once, loud and close: a short firm clatter.',
    'A glass bottle and a wooden cup set down hard together on an oak table, loud and close: a firm knock and a glassy tap.',
    'A heavy leather pouch of pebbles dropped on a wooden floor, loud and close: a firm thump with a short rattle.'], cap=3, gap=0.03)
ev('drop_out', 'reel', 0.6, 1, [
    'Wooden blocks sliding off a tilted wooden tray all at once, loud and close: a quick woody rumble and rattle.',
    'A pile of wooden chips swept off a table into a box, loud and close: a fast woody rattle.',
    'Many small wooden pieces tipped out of a crate, loud and close: a fast rolling woody clatter.'], cap=1)
ev('tumble_fall', 'land', 0.5, 1, [
    'Wooden checkers dropping into a wooden box one after another, loud and close: a quick tumbling knock-knock.',
    'Pebbles dropping onto a wooden plank, loud and close: a short firm patter.',
    'Glass marbles and wooden beads landing in a wooden bowl, loud and close: a short bright tumble.',
    'A stack of wooden coasters toppling onto a table, loud and close: a short woody clatter.'], cap=2, gap=0.04)
ev('lock_land_1', 'land', 0.7, 2, [
    'A heavy iron padlock dropped onto a wooden chest, loud and close: a firm thud and a short rattle of its shackle.',
    'A big old padlock slapped down on an oak table, loud and close: a solid knock and the shackle rattling.',
    'An iron padlock hitting a wooden lid, loud and close: one solid knock and a short chain rattle.'], cap=1, body=0.5, send=0.3)
ev('lock_land_2', 'land', 0.8, 2, [
    'A heavy padlock dropped on a wooden chest, loud and close: a solid thud, the shackle rattling, then a short airy magical shimmer.',
    'An old iron padlock thrown onto a wooden lid, loud and close: a firm knock and a rising glassy shimmer.',
    'A padlock banged on a chest with a key turning halfway in it, loud and close: a knock, a click and a short bright shimmer.'], cap=1, body=0.6, send=0.34)
ev('lock_land_3', 'land', 0.9, 2, [
    'A heavy padlock slammed onto a treasure chest, loud and close: a big knock, a key clicking and a bright magical shimmer swelling up.',
    'A big iron lock dropped on an oak chest: one hard knock, the shackle springing with a click and a bright rising sparkle.',
    'A chained padlock crashing onto a wooden chest, loud and close: a heavy knock, rattling chain and a swelling magical chime.'], cap=1, body=0.8, send=0.4)
ev('anticipation', 'reel', 3.0, 2, [
    'A tense steady rattle of a chained wooden chest shaking on its own with a held eerie string tremolo underneath, constant and even.'], loop=True, cap=1, db=-17)
# ---- wins: cluster, bite, teeth
ev('cluster_win', 'win', 0.8, 1, [
    'A bright magical shimmer of glass wind chimes over a firm wooden knock, close and clear.',
    'A short rising sparkle of glass bells and a wooden mallet tap, close and clear.',
    'A crisp harp glissando of four notes with a wooden knock under it, close and clear.',
    'A bright sparkling glass chime rising quickly with a firm woody thud, close and clear.'], cap=2, gap=0.05, body=0.3)
ev('pop', 'land', 0.5, 1, [
    'A bubble of thick syrup popping loudly, close-up: a wet pop with a small splash.',
    'A wet cork popped out of a jar, close-up: a firm wet pop.',
    'A crunchy apple bitten loudly, close-up: one juicy crunch.',
    'A grape squeezed and popping, close-up: a short wet burst.'], cap=3, gap=0.03)
ev('bite_lift', 'reel', 0.6, 1, [
    'A heavy wooden chest lid creaking open quickly, loud and close: a short tense hinge creak.',
    'An old trunk lid lifted fast on stiff hinges, loud and close: a sharp wooden creak.',
    'A heavy oak lid hinge groaning briefly as it lifts, loud and close: a short creak and a small breath of air.'], cap=1)
ev('bite_chomp', 'land', 0.6, 1, [
    'A heavy wooden chest lid slammed shut, loud and close: one big woody clack with a snap of teeth.',
    'Big teeth chomping hard on something crunchy, loud and close: a crunching bite and a woody knock.',
    'A heavy trunk lid snapping shut with a crunchy bite, loud and close: a hard wooden clap.',
    'A wooden chest closing hard, loud and close: a firm woody slam and a rattle of the latch.',
    'Animal jaws snapping shut on a bone, loud and close: a hard crunch and a woody knock.'], cap=1, body=0.5, send=0.25)
ev('tooth_up', 'multiplier', 0.7, 1, [
    'A ceramic tile tapped with a small hammer then a bright crystal ping rising, close and clear.',
    'A short bright chime of a glass bell struck once with a crackle of enamel, close and clear.',
    'A small bright music-box note with a short crackle of hardening varnish, close and clear.'], cap=3, gap=0.05, body=0.35, series={'step': 1, 'max': 9, 'reset': 1.2})
ev('tooth_gold', 'multiplier', 1.0, 2, [
    'A bright golden shimmer swelling up with a crisp harp sweep and a sparkling crackle, close and clear.',
    'Liquid gold poured into a mould with a sizzle and a ringing bell tone, close and clear.',
    'A bright magical transformation: a rising shimmer of chimes and a crisp glassy shine, close and clear.'], cap=2, body=0.4)
ev('crown_drop', 'multiplier', 0.8, 2, [
    'A small heavy crown set down on a stone, loud and close: a firm knock and a bright ringing shimmer.',
    'A golden crown dropped on a velvet cushion on wood, loud and close: a solid knock with a bright chime.',
    'A royal crown placed down hard on a wooden table, loud and close: a knock and a short regal chime.'], cap=2, body=0.5)
ev('sum_flow', 'multiplier', 0.8, 1, [
    'A quick magical whoosh rising upward with sparkling chimes, close and clear.',
    'A bright stream of glittering sparkles swirling upward, a short rising whoosh, close and clear.',
    'A fast rising magical swirl of glass chimes and air, close and clear.'], cap=2, body=0.2)
ev('sum_stamp', 'multiplier', 0.6, 1, [
    'A heavy wooden stamp slammed onto a ledger with a bright bell ding, loud and close.',
    'A big wooden gavel hitting a block once with a ringing chime after it, loud and close.',
    'A wax seal pressed hard with a wooden handle and a bright ding, loud and close.'], cap=1, body=0.6)
ev('count_tick', 'win', 0.5, 1, [
    'A single gemstone tapped on a glass, close-up: one short bright tick.',
    'A small wooden bead dropped on a glass plate, close-up: one short bright tick.',
    'A fingernail flicking a crystal glass, close-up: one short bright ping.'], cap=4, gap=0.04, body=0, db=-18,
    series={'scale': [0, 2, 4, 7, 9], 'max': 20, 'reset': 0.5}, peaky=True)
ev('count_loop', 'win', 3.0, 2, [
    'Gemstones and small gold rings pouring steadily into a wooden chest: a continuous even bright rattle.'], loop=True, cap=1, db=-17)
ev('count_end', 'win', 0.8, 2, [
    'A wooden treasure chest lid slammed shut once with gemstones rattling inside, loud and close.',
    'A heavy lid shut hard on a chest full of jewels, loud and close, a short bright rattle inside.',
    'A handful of jewels dumped into a wooden chest ending with one firm knock, loud and close.'], cap=1, body=0.7, send=0.36)
ev('win_small', 'win', 1.0, 1, [
    'A short cheerful pluck of a harp and a bright glass chime, close and clear.',
    'Two bright marimba notes and a sparkle, close and clear.',
    'A short bright harpsichord flourish of three notes, close and clear.'], cap=1, body=0.3)
ev('win_mid', 'win', 1.3, 2, [
    'A bright rising harp and celesta flourish with a sparkling shimmer, close and clear.',
    'A short triumphant pizzicato string run ending on a bright chime, close and clear.',
    'A bright music-box melody of five rising notes with a sparkle, close and clear.'], cap=1, body=0.5)
ev('win_big', 'win', 1.6, 2, [
    'A bright brass and harp fanfare of four notes with a crash of shimmering chimes, close and clear.',
    'A short triumphant orchestral sting with plucked strings and a bright cymbal swell, close and clear.',
    'A rising celesta and string fanfare ending on a ringing major chord, close and clear.'], cap=1, body=0.8)
# ---- symbol stories
ev('sym_potion', 'win', 0.8, 2, [
    'A cork popping out of a glass potion bottle with fizzing bubbles, loud and close.',
    'A champagne-like cork pop and bubbling liquid in a glass flask, loud and close.',
    'A glass vial uncorked with a firm pop and a short fizz, loud and close.'], cap=1)
ev('sym_skull', 'win', 0.8, 2, [
    'A ceramic skull jaw chattering fast, five quick hollow clacks, loud and close.',
    'Wooden teeth clattering rapidly like a chattering toy skull, loud and close.',
    'A hollow bone jaw clacking open and shut quickly, loud and close.'], cap=1)
ev('sym_gem', 'win', 0.8, 2, [
    'A large crystal gem struck with a glass rod, a pure bright ring with a sparkle, close and clear.',
    'A bright crystal bowl tone with a shimmering sparkle, close and clear.',
    'A crystal glass rim rung once with a glittering shine, close and clear.'], cap=1, body=0.3)
ev('sym_goblet', 'win', 0.8, 2, [
    'Red wine poured fast into a goblet then a bright tap on its rim, loud and close.',
    'Liquid splashing into a goblet with a ringing tap of the cup, loud and close.',
    'A goblet filled with a quick gurgle and set down with a firm knock, loud and close.'], cap=1)
ev('sym_wild', 'win', 0.8, 2, [
    'Wind-up chattering false teeth clacking fast on a wooden table, loud and close.',
    'A toy set of dentures snapping rapidly, crisp clacks, loud and close.',
    'Porcelain teeth clicking together fast, then one firm clack, loud and close.'], cap=1)
ev('sym_lock', 'win', 0.9, 2, [
    'An old iron key turning in a padlock and the shackle springing open, loud and close: clicks and a snap.',
    'A heavy padlock unlocking with two clicks and a springy clank, loud and close.',
    'A rusty lock opening: a key scraping, a click, and the shackle popping up, loud and close.'], cap=1, body=0.3)
ev('sym_low', 'land', 0.6, 2, [
    'A rubbery squeak and a chewy squish, like squeezing a jelly sweet, close-up.',
    'A chewy gummy bite with a small squelch, close-up.',
    'A wooden letter block bounced on a rubber mat, close-up: a springy boing.'], cap=2)
# ---- the mimic
ev('tongue_lick', 'voice', 1.0, 2, [
    'A big wet slurping lick of a long tongue, loud and close, no words.',
    'A creature licking its lips with a long wet slurp, loud and close, no words.',
    'A long tongue sliding over a wooden surface with a wet smack at the end, loud and close.'], group='voice')
ev('chest_growl', 'voice', 1.0, 2, [
    'A small mischievous creature growling playfully, a short throaty rumble, close-up, no words.',
    'A greedy little monster grunting with pleasure, short, close-up, no words.',
    'A short hungry gurgling growl of a cartoon creature, close-up, no words.'], group='voice')
ev('chest_burp', 'voice', 1.2, 3, [
    'A big cartoon creature burp, loud and close, comic, no words.',
    'A short comic burp followed by a satisfied grunt, loud and close, no words.',
    'A long gurgling cartoon burp, loud and close, no words.'], group='voice')
ev('chest_gulp', 'voice', 0.8, 2, [
    'A creature gulping a big mouthful loudly, close-up, no words.',
    'A loud cartoon swallow with a wet gulp, close-up, no words.',
    'A big gulp and a smack of lips, close-up, no words.'], group='voice')
ev('chest_chuckle', 'voice', 1.4, 3, [
    'A wicked little creature chuckling greedily, raspy, close-up, no words.',
    'A sly cartoon monster giggle, short and raspy, close-up, no words.',
    'A greedy throaty laugh of a small monster, close-up, no words.'], group='voice')
ev('chain_creak', 'land', 1.2, 3, [
    'A hanging iron chain swaying and creaking in a stone vault, a short echoing rattle.',
    'Water dripping twice into a puddle in a stone cellar with a short echo.',
    'A rusty chain clanking once against a stone wall in a big cellar.'], cap=1, db=-24)
ev('ambience', 'ambience', 12.0, 2, [
    'A moonlit stone dungeon vault: steady faint wind through a high window, slow water drips echoing, a far chain creaking now and then.'], loop=True)
# ---- bonus, cards, big wins
ev('bonus_trigger', 'big', 2.0, 3, [
    'A chest of treasure bursting open: a big wooden lid flung open, padlocks springing and a swelling choir of magical chimes.',
    'Three padlocks snapping open one after another followed by a swelling magical shimmer and a wooden thump.',
    'Chains falling off a treasure chest, locks clicking open and a bright rising magical swell.'], duck=[2.5, 0.5])
ev('bonus_intro', 'big', 2.5, 3, [
    'A huge wooden chest lid flung open with a creaky groan, a big comic burp and a shower of jewels pouring out.',
    'A treasure chest monster opening its mouth wide with a creak, roaring playfully, gems spilling and chimes ringing.',
    'A massive wooden lid swinging open with a whoosh and a cascade of jewels and bright chimes.'], duck=[3.0, 0.5])
ev('bonus_outro', 'big', 2.0, 3, [
    'A heavy treasure chest lid slowly closing with a long creak and one firm knock, then a satisfied creature sigh.',
    'A wooden chest closing with a creak and a click of its lock, then gems settling inside.'], duck=[2.5, 0.6])
ev('jaw_open', 'big', 2.0, 3, [
    'A big wooden jaw stretching open wider with a long creak of straining planks and a snap, then a playful roar without words.',
    'Wooden planks groaning and cracking as a chest stretches open, a hinge snapping, a creature yawning without words.',
    'A heavy wooden box being pried wide open with a long creak and a crack, then a hungry growl without words.'], duck=[2.5, 0.5])
ev('fs_spin', 'reel', 0.5, 2, [
    'A wooden ratchet clicking twice, loud and close.',
    'A wooden toggle switch flipped hard, loud and close: a firm double click.',
    'A wooden gear turning one notch, loud and close: a firm clack.'], cap=1)
ev('retrigger', 'win', 1.5, 3, [
    'Padlocks springing open and a bright rising harp run ending on a chime, close and clear.',
    'A bright triumphant chime chord with a key turning in a lock, close and clear.',
    'Three bright bell notes rising with a magical shimmer, close and clear.'], body=0.6)
ev('mystery_card', 'big', 1.5, 3, [
    'A treasure chest lid flipping open with a bright magical reveal chord and sparkles.',
    'A big magical reveal: a harp sweep and a shining choir chord swelling, short.',
    'A drum hit and a bright shimmering reveal chime, short and triumphant.'], duck=[2.0, 0.55])
ev('bonus_card', 'big', 1.6, 3, [
    'A big wooden lid slammed open with a bright brass chord and a sparkle.',
    'A bronze gong hit with a playful creature growl over it, no words.'], duck=[2.0, 0.55])
ev('total_card', 'big', 2.0, 3, [
    'A heavy chest full of gold slammed shut with a triumphant orchestral chord and chimes.',
    'A triumphant brass chord with a shower of jewels pouring into a chest.'], duck=[2.5, 0.55])
ev('tier_up', 'big', 1.4, 3, [
    'A sharp rising orchestral hit with a bright cymbal swell, short.',
    'A triumphant brass stab with a shimmer of chimes, short.'], duck=[1.6, 0.6])
ev('bigwin_big', 'big', 2.5, 3, [
    'A playful triumphant orchestral sting with harp, brass and chimes, a greedy creature chuckle at the end, no words.',
    'A short heroic brass fanfare with bright strings and sparkling chimes.'], duck=[3.0, 0.5])
ev('bigwin_mega', 'big', 2.5, 3, [
    'A bigger triumphant orchestral fanfare with timpani rolls, brass and a choir shout without words.',
    'A swelling heroic fanfare with a choir chord and cymbal crash.'], duck=[3.0, 0.5])
ev('bigwin_epic', 'big', 3.0, 3, [
    'An epic orchestral victory fanfare with timpani, full choir without words and a huge cymbal crash.',
    'A grand triumphant orchestral climax with brass, choir chord and pouring jewels.'], duck=[3.5, 0.45])
ev('max_win', 'big', 3.5, 3, [
    'A colossal triumphant orchestral finale with choir, brass, timpani and a cascade of jewels, ending on a ringing chord.',
    'An enormous victory fanfare with full orchestra and choir without words, ending with a giant cymbal crash.'], duck=[4.0, 0.4])

meta = {
    'note': 'Mimic Overbite (AW21) game sound pack. A moonlit dungeon vault; the board is the mouth of a purple wooden treasure-chest monster (mimic) whose ivory teeth turn gold. UI sounds come from the AW kit (ui_*). Tools: kits/ses/araclar.',
    'pack': 'mimic-overbite', 'brand': 'aw', 'model': 'eleven_text_to_sound_v2', 'pi': 0.6, 'formats': ['webm', 'mp3'],
    'suffix': ref['suffix'], 'character': ref['character'], 'groups': {'voice': {'cap': 1, 'fade': 0.06}},
}
music = {
    'base': {'t': 'Instrumental dark-comic fantasy theme at 96 BPM in a minor key, 4/4: plucked pizzicato strings and a sly bassoon melody, a harpsichord, soft celesta sparkles, a light frame drum on the beat. Mischievous treasure-vault mood, steady level from the first bar to the last, no intro, no outro, no fade, no vocals.', 'ms': 36000, 'bpm': 96, 'beats': 4, 'maxLoop': 34},
    'bonus': {'t': 'Instrumental fast dark-comic fantasy chase at 128 BPM in a minor key, 4/4: driving staccato strings, stomping drums on every beat, a cheeky clarinet melody, harpsichord runs and bright chimes. Greedy, exciting and playful, steady level from the first bar to the last, no intro, no outro, no fade, no vocals.', 'ms': 30000, 'bpm': 128, 'beats': 4, 'maxLoop': 28},
    'hidden': {'t': 'Instrumental epic dark-comic fantasy theme at 120 BPM in a minor key, 4/4: a wordless male choir chanting, big taiko drums, brass stabs, harpsichord runs and shimmering gold chimes. Grand and greedy, steady level from the first bar to the last, no intro, no outro, no fade, no vocals with words.', 'ms': 30000, 'bpm': 120, 'beats': 4, 'maxLoop': 28},
}
json.dump({'meta': meta, 'events': E, 'music': music}, open(os.path.join(H, 'istem.json'), 'w', encoding='utf8'), indent=1, ensure_ascii=False)
print(len(E), 'events', sum(e['n'] for e in E.values()), 'takes', round(sum(e['n'] * e['s'] for e in E.values()), 1), 's')
