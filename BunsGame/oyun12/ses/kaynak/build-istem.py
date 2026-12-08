# Builds ses/kaynak/istem.json for Chameleon Showcase (BG36, BunsGame). Run: python ses/kaynak/build-istem.py
# Pattern copied from oyun10 (Octopus Underhand). Event names are the contract with game/sahne-oyun.js.
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
CHAR = json.load(open(os.path.join(HERE, '_char.json'), encoding='utf8'))

meta = {
  "note": "Chameleon Showcase (BG36, BunsGame) game sound pack. World: a jeweller's shop window at night; a chameleon thief in a tailcoat, burglar mask and red bow tie robs a 7x5 velvet showcase under glass lids. Velvet, cut gemstones, pearls, glass, brass alarm bells, a red laser, a cartoon heist. Money and dark humour, cartoon energy; Buns room: bright, dry, short. UI sounds are NOT here (brand set ui_* comes from kits/bunsgame-ui/ses). Tools: kits/ses/araclar (ses-uret.js -> ses-master.py -> ses-denetim.py). t = prompt per take, s = seconds, n = takes.",
  "pack": "chameleon-showcase", "brand": "buns", "model": "eleven_text_to_sound_v2", "pi": 0.6,
  "formats": ["webm", "mp3"],
  "groups": {"voice": {"cap": 1, "fade": 0.06}, "eye": {"cap": 1, "fade": 0.04}},
  "suffix": {
    "reel": "Real foley recording, close microphone, clear, very short, dry, no reverb, no echo, no music, no voice, no background noise.",
    "land": "Real foley recording, close microphone, clear, very short, dry, no reverb, no echo, no music, no voice, no background noise.",
    "win": "Real foley recording, close microphone, clear and full, short, dry, no reverb, no music, no voice, no background noise.",
    "multiplier": "Real foley recording, close microphone, clear and full, starts instantly on the hit, dry, no reverb, no voice, no background noise.",
    "big": "Punchy cartoon comedy film sound design, clear and full, starts instantly, no voice, no speech, no singing, no crowd.",
    "voice": "One single cartoon character voice, close microphone, clear, dry, no words, no speech, no music, no background noise.",
  },
  "character": CHAR,
}
L = lambda *a: list(a)
ev = {}
def E(name, role, s, n, t, **k):
    ev[name] = dict(role=role, s=s, n=n, t=t, **k)

# ---- reels
E('spin_start', 'reel', 0.5, 3, L(
  "A steel safe combination dial spun fast with a quick ratcheting whirr and one firm click, close-up.",
  "A small brass vault lock turned quickly: a short clicky ratchet and a firm clunk, close-up.",
  "A jeweller's display case key turned in its lock: one quick double click and a short slide, close-up."), p=1, cap=1, gap=0.08)
E('reel_stop', 'land', 0.5, 5, L(
  "A polished gemstone set down on a thick velvet cushion: one short padded tock, close-up.",
  "A small glass jewel placed into a velvet-lined tray: one firm padded tap, close-up.",
  "A heavy cut crystal set on a velvet pad: one short warm knock, close-up.",
  "A jewel box lid closed on velvet: one short round padded thud, close-up.",
  "A ring box snapped shut firmly: one short padded clack, close-up."), p=1, cap=2, gap=0.05)
E('anticipation', 'reel', 4, 2, L(
  "Tense cartoon heist suspense: a plucked double bass pulsing on one low note like a heartbeat and a ticking clock, tightening, steady loop, no hiss.",
  "Tense cartoon heist suspense: a taut wire string plucked in a nervous pulsing rhythm with a soft kick drum heartbeat, steady loop, no hiss."),
  p=2, loop=True, cap=1, db=-25, duck=[3, 0.7])
E('anticipation_end', 'reel', 0.5, 3, L(
  "A heavy safe door latch thrown shut: one firm metallic clunk with a short body, close-up.",
  "A heavy wooden drawer of a jewellery cabinet slammed shut: one firm hollow thunk, close-up.",
  "A big brass padlock snapped closed: one firm clack and thud, close-up."), p=2, cap=1)

# ---- landings
E('siren_land', 'land', 0.6, 3, L(
  "A small hand-cranked mechanical alarm siren gives one short rising whoop with a rattle, close-up.",
  "A cartoon toy police siren goes 'wup' once, short and bright with a plastic rattle, close-up.",
  "A small brass alarm bell hammer rattles once briefly with a short rising buzz, close-up.",
  "A tin cartoon alarm horn gives one short punchy 'whoop' blip, close-up."), p=2, cap=2, gap=0.12)
E('diamond_land', 'land', 0.5, 4, L(
  "A big cut glass crystal set down on a velvet pad with a short bright glassy ting, close-up.",
  "A diamond dropped into a crystal dish: one short clear glassy ting with a little body, close-up.",
  "A heavy glass prism placed on a glass shelf: one short bright chime and a tap, close-up.",
  "A crystal glass tapped once with a jewel: one short sparkling ting, full, close-up.",
  "A large faceted glass bead dropped on a glass tray: one bright clicky ting, close-up."), p=1, cap=3, gap=0.06)
E('letter_land', 'land', 0.5, 3, L(
  "A small polished stone placed on a velvet cushion: one short padded tap, close-up.",
  "A carved gemstone letter set into a velvet tray: one short round knock, close-up.",
  "A smooth agate pebble set down on felt: one short warm tock, close-up.",
  "A small jade tile placed on a cloth-covered table: one short padded click, close-up."), p=1, cap=3, gap=0.04, db=-18)
E('jewel_land', 'land', 0.5, 3, L(
  "A pearl necklace dropped on velvet: a short bright rattle of beads, close-up.",
  "A heavy gold bracelet with charms set on a velvet tray: a short jingly clatter, close-up.",
  "A jewelled brooch dropped into a velvet box: one short bright jangle and tap, close-up.",
  "A string of glass beads set down on a cushion: one short rattling jingle, close-up."), p=2, cap=2, gap=0.06, db=-17)
E('finger_tap', 'land', 0.5, 3, L(
  "A fingernail tapping once on a brass plate: one short bright tick, close-up.",
  "A finger tapping twice quickly on a brass rail: two short tocks, close-up.",
  "A fingertip drumming once on a brass counter: one short ringing tap, close-up."), p=2, cap=1, gap=0.1)

# ---- chameleon (eye, tongue, voice)
E('eye_swivel', 'voice', 0.5, 3, L(
  "A cartoon eyeball swivelling in its socket: a short rubbery squeak and a tiny whirr, close-up.",
  "A cartoon eye rolling around fast: a quick squeaky twisting whine, close-up.",
  "A toy camera lens turning: a short small motor whirr and a squeak, close-up."), p=2, group='eye', cool=0.5, turbo=False)
E('tongue_out', 'multiplier', 0.5, 3, L(
  "A cartoon frog tongue shooting out: one quick wet 'thwip', close-up.",
  "A long elastic rubber band snapped forward: one fast springy 'thwip', close-up.",
  "A party blower whipping out fast: one quick slick whoosh with a pop, close-up."), p=2, cap=1, gap=0.1, body=0.15)
E('tongue_lick', 'multiplier', 0.5, 3, L(
  "A sticky wet tongue slapping onto glass: one short squelchy smack, close-up.",
  "A wet suction cup slapped onto a jewel: one short sticky 'shlap', close-up.",
  "A cartoon tongue licking a lollipop: one short wet sticky slurp, close-up."), p=2, cap=1, gap=0.1, body=0.15)
E('tongue_back', 'multiplier', 0.5, 3, L(
  "A tape measure zipping back into its case: one fast 'zzzip' and a click, close-up.",
  "A cartoon tongue retracting fast: a quick wet slurpy zip, close-up.",
  "A retractable keychain cord snapping back: a quick whirring zip and a tap, close-up."), p=2, cap=1, gap=0.1, body=0.15)
E('wild_transform', 'multiplier', 0.8, 3, L(
  "A magic sparkle: a bright rising glassy shimmer ending in a clear chime, cartoon, close-up.",
  "A gemstone changing colour with a bright magical twinkle and a round bell ping, cartoon, close-up.",
  "A quick harp glissando up and a bright crystal ping, magical, cartoon, close-up."), p=2, cap=2, gap=0.08, body=0.3)
E('chameleon_snicker', 'voice', 0.8, 3, L(
  "A sly cartoon thief's sneaky snicker through the nose: a short hee-hee-hee, no words.",
  "A cartoon lizard villain's smug quiet chuckle: a short hissy heh-heh, no words.",
  "A cheeky cartoon burglar giggling into his hand: a short sneaky tee-hee, no words."), p=2, cool=1.5, turbo=False, group='voice')
E('chameleon_gasp', 'voice', 0.7, 3, L(
  "A cartoon character gasps in greedy delight: a short sharp ooh, no words.",
  "A cartoon thief's quick amazed intake of breath and a little whistle, no words.",
  "A cartoon character's short excited 'oh!' of surprise, no words."), p=2, cool=1.5, turbo=False, group='voice')
E('chameleon_grumble', 'voice', 0.7, 3, L(
  "A cartoon character grumbles in disappointment: a short low hmph, no words.",
  "A cartoon thief tuts and sighs with annoyance: a short tsk and huff, no words.",
  "A cartoon character mutters a short annoyed 'mm-mm' through closed lips, no words."), p=3, cool=3, turbo=False, group='voice')

# ---- wins
E('win_small', 'win', 0.7, 3, L(
  "A few gemstones poured into a velvet pouch: a short bright clatter, close-up.",
  "A small handful of glass jewels dropped into a wooden tray: a short pleasant rattle, close-up.",
  "A pearl bracelet slid across a glass counter and picked up: a short bright jingle, close-up."), p=1, cap=2, gap=0.08)
E('win_mid', 'win', 0.8, 3, L(
  "An old brass cash register rings once and the drawer slides open: ka-ching, close-up.",
  "A big handful of jewels poured into a velvet sack with a little bell ding, close-up.",
  "A jewellery drawer pulled open full of rattling jewels and a bright bell ding, close-up."), p=2, cap=2, gap=0.1, body=0.45)
E('win_big', 'win', 1.2, 3, L(
  "A cascade of jewels and gold coins pouring into a velvet sack with a bright cash register bell, close-up.",
  "A heavy tray of gemstones tipped into a bag: a big bright clattering pour and a bell ding, close-up.",
  "Gold chains and pearls spilling onto a glass counter with a cheerful bell, close-up."), p=2, cap=1, gap=0.2, body=0.7)
E('mult_x2', 'multiplier', 0.7, 3, L(
  "A heavy brass seal stamped onto a wooden desk: one full thump with a bright ring, close-up.",
  "A brass token slammed onto a brass plate: one bright punchy ding, close-up.",
  "A heavy gold medallion slapped onto a velvet pad on wood: one full thud with a warm ringing clink, close-up."), p=2, cap=2, gap=0.08, body=0.35, tonal=True)
E('count_tick', 'win', 0.5, 3, L(
  "One small gemstone dropped into a glass jar: one tiny bright tick, close-up.",
  "One pearl dropped onto a stack of pearls in a dish: one tiny click, close-up.",
  "One glass bead set on a wooden abacus: one tiny clack, close-up."), p=1, body=0, db=-18, series={"scale": [0, 2, 4, 7, 9], "max": 24, "reset": 0.7})
E('count_end', 'win', 0.8, 3, L(
  "A brass cash register drawer slammed shut with one bright bell ding, close-up.",
  "A velvet jewel case snapped shut with a firm clack and one bright bell ding, close-up.",
  "A heavy loot sack dropped on a table with a firm thump and one bright ding, close-up."), p=2, cap=1, body=0.4, db=-14)
E('sym_letter', 'win', 0.7, 4, L(
  "A cut gemstone catching the light: a short bright glassy sparkle and a little ping, close-up.",
  "A polished jewel turned on a velvet pad with a short crystal shimmer, close-up.",
  "A short twinkling glass chime as a gem glints, close-up.",
  "A jewel tapped with a fingernail: one short bright ring with a sparkle, close-up."), p=2, cap=2, gap=0.08, body=0.25)
E('sym_crown', 'win', 0.8, 2, L(
  "A heavy jewelled golden crown set down on a velvet cushion with a regal bright chime, close-up.",
  "A gold crown lifted with a jingle of hanging jewels and a short bright fanfare ding, close-up."), p=2, cap=1, gap=0.15, body=0.3)
E('sym_heart', 'win', 0.9, 2, L(
  "A heavy ruby pendant swinging on a gold chain with a slow warm double thump like a heartbeat and a glassy shimmer, close-up.",
  "A pendulum ticking once and a deep heartbeat thump-thump under a bright crystal ring, close-up."), p=2, cap=1, gap=0.15, body=0.3)
E('sym_scarab', 'win', 0.8, 2, L(
  "A big beetle opening its hard wing cases with a click and a short buzzing flutter, close-up.",
  "A mechanical jewelled beetle spreading its wings: a click and a quick whirring buzz, close-up."), p=2, cap=1, gap=0.15, body=0.25)
E('sym_pearl', 'win', 0.7, 2, L(
  "A string of pearls shaken in the hand: a short bright clicking rattle, close-up.",
  "Pearls rolling across a glass plate and clicking together: a short rattle, close-up."), p=2, cap=1, gap=0.15, body=0.25)

# ---- smash round
E('glass_smash', 'big', 1.2, 2, L(
  "A jewellery shop display case glass smashed with a hammer: a sharp crash and shards tinkling down, cartoon, punchy.",
  "A glass showcase lid shattering in one big crash with a heavy thump and falling glass, cartoon, punchy."), p=3, cap=1, duck=[1.2, 0.5])
E('alarm_wail', 'multiplier', 1.0, 3, L(
  "A cartoon burglar alarm siren: one short rising wail with a bell rattle, close-up.",
  "An old mechanical alarm siren winding up in one short rising howl, close-up.",
  "A shop alarm going off: one short rising electric bell ring and siren whoop, close-up."), p=3, cap=1, gap=0.2, body=0.3, tonal=True)
E('respin_tick', 'reel', 0.5, 3, L(
  "A heavy clock pendulum ticking once: one firm woody tock, close-up.",
  "A brass timer dial clicked one notch: one short firm click, close-up.",
  "A safe tumbler clicking into place once: one short firm tick, close-up."), p=2, cap=1, gap=0.08)
E('diamond_lock', 'land', 0.5, 4, L(
  "A small steel latch snapping shut on a jewel case: one firm 'klak', close-up.",
  "A brass clasp locking with a firm click and a tiny glassy ring, close-up.",
  "A jewel pressed into a metal setting: one firm snap with a bright ting, close-up.",
  "A small padlock clicking shut: one firm metallic clack, close-up."), p=2, cap=4, gap=0.05)
E('counter_reset', 'reel', 0.5, 3, L(
  "A mechanical counter wheel spun back with a quick ratchet and a firm click, close-up.",
  "A clock key wound quickly three clicks and a stop, close-up.",
  "A tally counter reset button pressed: a quick whirring click-clack, close-up."), p=2, cap=1, gap=0.15)
E('collect_tick', 'win', 0.5, 3, L(
  "A diamond dropped into a velvet sack: one short bright clicky ting, close-up.",
  "A gem dropped into a glass jar of gems: one short bright clink, close-up.",
  "A crystal dropped into a metal tin: one short bright tick with a little ring, close-up."), p=2, body=0, db=-17, series={"scale": [0, 2, 4, 7, 9], "max": 24, "reset": 0.7})
E('crown_jewel', 'big', 1.6, 2, L(
  "A giant diamond revealed: a bright magical glassy shimmer swelling into a regal brass fanfare hit, cartoon, full.",
  "A huge gem lifted from velvet with a choir-like crystal shimmer and a punchy bright orchestral stab, cartoon, full."), p=3, cap=1, duck=[2, 0.5])

# ---- bonuses
E('bell_ring', 'multiplier', 0.9, 3, L(
  "A brass alarm bell on a wall rings once briefly with a hammer rattle, close-up.",
  "An old brass fire alarm bell struck once: one bright ringing clang that fades, close-up.",
  "A brass school bell rings in one short burst, close-up."), p=3, cap=1, gap=0.12, body=0.35, tonal=True)
E('lights_out', 'big', 1.5, 2, L(
  "A big electrical breaker switch thrown off: a heavy 'kachunk' and the hum of lights dying away, cartoon.",
  "A shop's main power switch pulled: a loud metallic clunk and a fading electric buzz winding down, cartoon."), p=3, cap=1, duck=[1.8, 0.4])
E('blue_heart_open', 'big', 1.6, 2, L(
  "A velvet jewel box creaking open to reveal a giant blue diamond: a warm magical shimmer swelling into a bright chime chord, cartoon, full.",
  "A heavy locket springing open with a click, then a sweeping glassy harp and celesta shimmer, cartoon, full."), p=3, cap=1, duck=[2, 0.5])
E('retrigger', 'win', 0.9, 2, L(
  "Three quick bright alarm bell dings and a cash register ka-ching, close-up.",
  "A rattle of jewels and a bright brass bell ringing twice, close-up."), p=3, cap=1, body=0.4)
E('floor_topup', 'win', 0.7, 2, L(
  "A stack of gold coins set down on velvet with a firm clack and a bright ding, close-up.",
  "A gem slotted into a setting with a click and a short bright chime rising, close-up."), p=3, cap=1, body=0.3)
E('bonus_enter', 'big', 2.0, 2, L(
  "A glass cutter squeaks round a circle and pops the glass out, then a sneaky jazzy saxophone and brass sting with a cymbal crash: full, punchy, cartoon.",
  "A vault door swings open with a heavy clunk, then a bright jazzy big band heist fanfare hit with a cymbal crash: full, punchy, cartoon."), p=3, cap=1, duck=[2.5, 0.45])
E('bonus_exit', 'win', 1.5, 2, L(
  "A loot sack pulled shut with a rope and a short descending jazzy brass sting: full, punchy, cartoon.",
  "A window slammed shut and a short sly saxophone and brass closing chord: full, punchy, cartoon."), p=3, cap=1, duck=[2, 0.6], body=0.4)
E('bonus_card', 'win', 0.9, 2, L(
  "A quick whoosh and a bright jazzy brass sting as a card flips into view: full, punchy.",
  "A jewel case snapped open with a swish and a bright vibraphone and brass sting: full, punchy."), p=3, cap=1, body=0.3, duck=[1, 0.7], db=-14)
E('total_card', 'win', 1.2, 2, L(
  "A cash register ka-ching with a heavy drawer slam and a short brass sting: full, punchy.",
  "A heavy loot sack thumped onto a table, jewels jingling, and a short triumphant brass sting: full, punchy."), p=3, cap=1, duck=[1.5, 0.6], body=0.5, db=-13)

# ---- big win tiers (shell)
E('bigwin_1', 'big', 2.5, 1, L(
  "A cash register ka-ching, a cascade of jewels into a velvet sack and a cheerful jazzy brass sting with saxophone: full and bright."), p=3, cap=1, duck=[3, 0.45])
E('bigwin_2', 'big', 3.0, 1, L(
  "A cartoon jazz big band with saxophones, brass and walking bass playing a rising swinging heist fanfare over pouring jewels and coins: full, bright, triumphant."), p=3, cap=1, duck=[4, 0.4], body=1.0)
E('bigwin_3', 'big', 3.5, 1, L(
  "Alarm bells ringing, a full jazz big band brass fanfare with timpani rolls and a waterfall of jewels and gold coins: massive, bright, triumphant, cartoon."), p=3, cap=1, duck=[5, 0.35], body=1.2)
E('bigwin_max', 'big', 4.0, 1, L(
  "The biggest heist ever: a giant jazz big band with saxophones and brass in a triumphant swinging finale, a roaring cascade of diamonds and gold coins and alarm bells ringing: massive, bright, cartoon."), p=3, cap=1, duck=[5.5, 0.3], body=1.4)

# ticks and clicks are short spikes by nature: the master keeps them below the level instead of rejecting them (4 Dec, no credits left)
for k in ('counter_reset', 'reel_stop', 'diamond_land', 'letter_land', 'spin_start', 'anticipation_end', 'respin_tick', 'diamond_lock', 'count_tick', 'collect_tick', 'finger_tap', 'tongue_lick', 'tongue_out', 'win_small', 'sym_pearl'):
    ev[k]['peaky'] = True

r2 = os.path.join(HERE, '_r2.py')
if os.path.exists(r2):
    exec(open(r2, encoding='utf8').read())

music = {
  "base": {"t": "Sneaky cartoon heist jazz instrumental, a chameleon cat-burglar tiptoeing past a jeweller's night window: plucked upright double bass walking line, brushed snare and soft ride cymbal, finger snaps, a sly breathy tenor saxophone melody, vibraphone accents, muted trumpet answers. Sly, humorous, tiptoeing caper groove. 100 BPM, 4/4, D minor. Steady energy from the very first bar, no intro, no build-up, no breakdown, no outro, no fade out; a seamless loop.",
           "ms": 28000, "bpm": 100, "beats": 4, "maxLoop": 26},
  "bonus": {"t": "Fast exciting cartoon heist jazz instrumental, the chameleon thief grabbing every jewel while alarm lights flash: driving walking upright bass, swinging drums with punchy snare hits, bright brass stabs, a fast saxophone lead, sparkling vibraphone and glockenspiel runs. Bold, bright and playful caper chase. 138 BPM, 4/4, F minor. Full energy from the very first bar, no intro, no build-up, no breakdown, no outro, no fade out; a seamless loop.",
            "ms": 24000, "bpm": 138, "beats": 4, "maxLoop": 22},
}
json.dump({"meta": meta, "events": ev, "music": music}, open(os.path.join(HERE, 'istem.json'), 'w', encoding='utf8'), indent=1, ensure_ascii=False)
print(len(ev), 'events', sum(e['n'] for e in ev.values()), 'takes', round(sum(e['n'] * e['s'] for e in ev.values()), 1), 's')
