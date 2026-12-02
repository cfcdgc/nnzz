# Builds ses/kaynak/istem.json for Octopus Underhand (BG30). Run: python ses/kaynak/build-istem.py
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
CHAR = json.load(open(os.path.join(HERE, '_char.json'), encoding='utf8'))

meta = {
  "note": "Octopus Underhand (BG30, BunsGame) game sound pack. World: the gambling saloon of a paddle-wheel riverboat at sunset; an octopus card dealer with a monocle and a cigar slips aces out of his shirt sleeve. Felt table, playing cards, clay poker chips, red dice, brass, wood, river water. Money and dark humour, cartoon. UI sounds are NOT here (brand set ui_* comes from kits/bunsgame-ui/ses). Tools: kits/ses/araclar (ses-uret.js -> ses-master.py -> ses-denetim.py). t = prompt per take, s = seconds, n = takes. Event names are the contract with game/sahne-oyun.js (SESLER list) and the symbol clips.",
  "pack": "octopus-underhand", "brand": "buns", "model": "eleven_text_to_sound_v2", "pi": 0.6,
  "formats": ["webm", "mp3"],
  "groups": {"voice": {"cap": 1, "fade": 0.06}},
  "suffix": {
    "reel": "Real foley recording, close microphone, clear, very short, dry, no reverb, no echo, no music, no voice, no background noise.",
    "land": "Real foley recording, close microphone, clear, very short, dry, no reverb, no echo, no music, no voice, no background noise.",
    "win": "Real foley recording, close microphone, clear and full, short, dry, no reverb, no music, no voice, no background noise.",
    "multiplier": "Real foley recording, close microphone, clear and full, starts instantly on the hit, dry, no reverb, no voice, no background noise.",
    "big": "Punchy comedy film sound design, clear and full, starts instantly, no voice, no speech, no singing, no crowd.",
    "voice": "One single cartoon character voice, close microphone, clear, dry, no words, no speech, no music, no background noise.",
    "ambience": "Seamless loop, steady and even, soft and low, no music, no voice, no sudden events, no hiss, no wind.",
  },
  "character": CHAR,
}
L = lambda *a: list(a)
ev = {}
def E(name, role, s, n, t, **k):
    ev[name] = dict(role=role, s=s, n=n, t=t, **k)

E('spin_start', 'reel', 0.5, 3, L(
  "A deck of playing cards riffled fast with the thumb once: a short crisp flutter, close-up.",
  "A dealer bridges a deck of playing cards quickly: one short papery riffle and a soft tap, close-up.",
  "Playing cards shuffled once with a quick riffle on a felt table: a short brisk flutter, close-up."), p=1, cap=1, gap=0.08)
E('reel_stop', 'reel', 0.5, 5, L(
  "One playing card slapped face down on a green felt table: a firm soft papery thump, close-up.",
  "A stiff playing card snapped down on a wooden card table: one dry flat tap, close-up.",
  "A small stack of clay poker chips set down on felt: one muffled clack, close-up.",
  "One playing card flicked onto a felt table: a quick flap and a soft thud, close-up.",
  "A wooden card shoe tapped on a felt table: one dull woody knock, close-up."), p=1, cap=3, gap=0.05)
E('anticipation', 'reel', 4, 2, L(
  "Tense cartoon suspense: a fast trembling pizzicato double bass ostinato and a quiet snare roll building slowly, steady loop.",
  "Tense cartoon suspense: low tremolo strings and a ticking pocket watch, building nervous energy, steady loop."),
  p=2, loop=True, cap=1, db=-25, duck=[3, 0.7])
E('anticipation_end', 'land', 0.7, 3, L(
  "A heavy brass dice cup slammed upside down on a wooden table: one firm hollow thunk, close-up.",
  "A heavy wooden gavel struck once on a wooden block: one firm thock, close-up.",
  "A heavy brass bell lid closed hard: one firm clank, close-up."), p=2, cap=1)
E('land_letter', 'land', 0.5, 4, L(
  "A single clay poker chip dropped flat on green felt: one soft round clack, close-up.",
  "Two clay poker chips tapped together once: one short click, close-up.",
  "A ceramic poker chip set down on a wooden table edge: one small dry tock, close-up.",
  "A clay poker chip flipped and caught on felt: one short soft clack, close-up."), p=1, cap=3, gap=0.04, db=-18)
E('land_clam', 'land', 0.5, 3, L(
  "A big seashell set down hard on a wooden table: one hollow shelly clack, close-up.",
  "Two halves of a clam shell snapping shut: one sharp shelly click, close-up.",
  "A porcelain dish set down on wood: one bright hollow clack, close-up."), p=2, cap=2, gap=0.06, db=-17)
E('land_chips', 'land', 0.5, 3, L(
  "A tall stack of clay poker chips plonked down on felt: a quick rattling clatter settling, close-up.",
  "A handful of poker chips dropped into a neat stack: a short rattle and click, close-up.",
  "A stack of heavy casino chips set on a wooden table: one firm clacky thump, close-up."), p=2, cap=2, gap=0.06, db=-17)
E('land_pistol', 'land', 0.5, 3, L(
  "A small antique pocket pistol hammer cocked: one crisp metallic click-clack, close-up.",
  "A small metal revolver cylinder spun and clicked into place, close-up.",
  "A small brass pistol set down on a wooden table: one hard metallic clunk, close-up."), p=2, cap=2, gap=0.06, db=-18)
E('land_cash', 'land', 0.5, 3, L(
  "A thick bundle of paper banknotes slapped down on a wooden table: one firm papery thwack, close-up.",
  "A fat roll of paper money dropped on felt: one soft heavy papery thud, close-up.",
  "A wad of banknotes snapped with a rubber band: one short papery slap, close-up."), p=2, cap=2, gap=0.06, db=-17)
E('dice_land', 'land', 0.6, 4, L(
  "Two red plastic dice thrown onto a wooden table: a short bright rattle and stop, close-up.",
  "Two dice tumbling across green felt and knocking together: a quick soft clatter, close-up.",
  "Two dice dropped into a wooden tray: a short clicky bounce and stop, close-up.",
  "Two bone dice clicking together in a closed hand and dropped on wood: a short rattle, close-up."), p=1, cap=2, gap=0.06)
E('sleeve_slide', 'land', 0.6, 4, L(
  "A playing card sliding out of a cotton shirt sleeve: a quick soft fabric swish and papery slip, close-up.",
  "A card slid fast across a felt table: a short smooth swish ending in a soft tap, close-up.",
  "A magician pulling a playing card from his cuff: a quick cloth whisk and paper flick, close-up.",
  "A playing card pushed across green felt by a finger: a short soft sliding whoosh, close-up."), p=1, cap=3, gap=0.05)
E('card_flip', 'land', 0.5, 4, L(
  "A stiff playing card flipped face up with a snap: one crisp papery flick, close-up.",
  "A playing card turned over quickly on felt: one short snappy flap, close-up.",
  "A new playing card snapped between two fingers and flipped: one crisp pop, close-up.",
  "A playing card flicked over with the thumb: one bright paper snap, close-up."), p=1, cap=3, gap=0.04)
E('arm_stretch', 'land', 0.7, 3, L(
  "A wet rubbery octopus tentacle stretching and sliding over a wooden table: a short squelchy slither, close-up.",
  "A slimy rubber hose dragged quickly across a wooden table: a short wet squeak and slither, close-up.",
  "A long wet rubber band stretched slowly: a short squeaky gooey stretch, close-up."), p=1, cap=2, gap=0.08, db=-19)
E('arm_suck', 'land', 0.5, 3, L(
  "A rubber suction cup pulled off a wooden table: one wet pop, close-up.",
  "A small suction cup pressed onto glass and released: one squelchy smack, close-up.",
  "A wet plunger popped off a smooth surface: one short juicy pop, close-up."), p=2, cap=2, gap=0.06, db=-19)
E('mult_stamp', 'multiplier', 0.7, 3, L(
  "A heavy gold coin slammed down on a wooden table with a bright ring: one punchy clink, close-up.",
  "A brass casino token struck on a brass plate: one bright punchy ding, close-up.",
  "A heavy brass seal stamped onto a wooden table: one full thump with a bright metallic ring, close-up."), p=1, cap=2, gap=0.08, body=0.35)
E('mult_big', 'multiplier', 1.0, 3, L(
  "A punchy orchestral brass hit with a bright gong shimmer: full, triumphant, close-up.",
  "A big brass band stab with a cymbal crash: full and bright, close-up.",
  "A heavy steamboat bell struck once with a punchy orchestral hit: full, close-up."), p=2, cap=1, gap=0.15, body=0.6)
E('win_small', 'win', 0.7, 3, L(
  "A few clay poker chips pushed across felt and stacked: a short pleasant clatter, close-up.",
  "A handful of poker chips dropped into a wooden tray: a short bright rattle, close-up.",
  "A small pile of casino chips slid together on felt: a short clacky rattle, close-up."), p=1, cap=2, gap=0.08)
E('win_mid', 'win', 1.0, 3, L(
  "An old brass cash register rings once and the drawer slides open with coins rattling: ka-ching, close-up.",
  "A big handful of poker chips poured into a wooden tray with a little bell ding, close-up.",
  "A croupier rake pulling a pile of chips across felt, ending with a bright bell ding, close-up."), p=2, cap=2, gap=0.1, body=0.45)
E('win_big', 'win', 1.4, 3, L(
  "A cascade of heavy poker chips and coins pouring into a wooden tray with a bright cash register bell, close-up.",
  "A big pile of casino chips knocked over and spilling across a table with a bell ding, close-up.",
  "Gold coins pouring out of a sack onto a wooden table with a cheerful bell, close-up."), p=2, cap=1, gap=0.2, body=0.7)
E('count_tick', 'win', 0.5, 3, L(
  "One single clay poker chip clicked onto a stack: one tiny bright click, close-up.",
  "One brass coin dropped onto a stack of coins: one tiny clink, close-up.",
  "A single casino chip tapped on another: one tiny clack, close-up."), p=1, body=0, db=-18, series={"scale": [0, 2, 4, 7, 9], "max": 24, "reset": 0.7})
E('count_end', 'win', 1.0, 3, L(
  "A brass cash register drawer slammed shut with one bright bell ding, close-up.",
  "A tall stack of poker chips squared up with a firm clack and one bright bell ding, close-up.",
  "A heavy coin purse dropped on a table with a firm thump and one bright ding, close-up."), p=2, cap=1, body=0.4, db=-14)
E('sym_clam', 'win', 0.8, 3, L(
  "A big seashell creaking open and a pearl rolling out with a bright glassy chime, close-up.",
  "A clam shell opening with a wet crack and a sparkly little chime, close-up.",
  "A wooden jewel box lid flipping open with a soft creak and a bright tinkle, close-up."), p=2, cap=1, gap=0.15, body=0.3)
E('sym_chips', 'win', 0.8, 3, L(
  "A stack of poker chips knocked over and tumbling across felt: a quick bright clattering cascade, close-up.",
  "Casino chips tossed into the air and landing in a pile: a short bright clatter, close-up.",
  "A tall chip stack toppling over onto a wooden table: a quick rattly spill, close-up."), p=2, cap=1, gap=0.15, body=0.3)
E('sym_pistol', 'win', 0.7, 3, L(
  "A tiny toy cap gun firing once: one sharp small pop and a little puff, close-up.",
  "A small cork popgun shot: one bright pop, close-up.",
  "A tiny antique derringer cap firing: one snappy pop with a short ricochet ping, close-up."), p=2, cap=1, gap=0.15, body=0.25)
E('sym_cash', 'win', 0.8, 3, L(
  "A fat wad of banknotes fanned out quickly with the thumb: a crisp papery flutter, close-up.",
  "Paper money counted fast through a hand: a short crisp riffle of bills, close-up.",
  "A rubber band snapped off a roll of banknotes and the bills fanned out: a crisp flutter, close-up."), p=2, cap=1, gap=0.15, body=0.25)
E('octo_laugh', 'voice', 0.9, 3, L(
  "A sly cartoon gangster chuckle through a cigar: a short low heh-heh-heh, no words.",
  "A cartoon villain's smug low snicker: a short nasal heh-heh, no words.",
  "A cheeky cartoon card sharp laughs a short bubbly gurgling chuckle, no words."), p=2, cool=1.5, turbo=False, group='voice')
E('octo_gasp', 'voice', 0.7, 3, L(
  "A cartoon character gasps in delighted surprise: a short sharp ooh, no words.",
  "A cartoon character's quick excited whoop of surprise, no words.",
  "A cartoon character's short greedy gasp of delight, no words."), p=2, cool=1.5, turbo=False, group='voice')
E('octo_grumble', 'voice', 0.8, 2, L(
  "A cartoon character grumbles in disappointment: a short low hmph, no words.",
  "A cartoon character sighs with annoyance: a short low tsk and huff, no words."), p=3, cool=3, turbo=False, group='voice')
E('retrigger', 'multiplier', 1.0, 2, L(
  "Two dice rattled hard in a leather cup and slammed down with a bright bell ding, close-up.",
  "A rattle of dice and a bright brass bell ring twice, close-up."), p=3, cap=1, body=0.4)
E('riverboat_horn', 'big', 2.0, 2, L(
  "A paddle steamer's deep steam whistle blowing once with a puff of steam, short and full.",
  "An old riverboat steam horn sounding one cheerful long hoot over splashing paddle wheel water."), p=3, cap=1, duck=[2, 0.6], body=0.4)
E('bonus_enter', 'big', 2.5, 2, L(
  "A deck of cards fanned out fast with a whoosh, then a big brass and banjo fanfare sting with a cymbal crash: full, punchy.",
  "A riverboat bell rings twice, then a big brassy ragtime fanfare hit with a cymbal crash: full, punchy."), p=3, cap=1, duck=[2.5, 0.45])
E('bonus_exit', 'big', 2.0, 2, L(
  "A deck of cards squared up with a tap and a short brass sting descending: full, punchy.",
  "A steam whistle short hoot and a brass band closing chord: full, punchy."), p=3, cap=1, duck=[2, 0.6], body=0.4)
E('bonus_card', 'big', 1.0, 2, L(
  "A quick whoosh and a bright brass sting as a card flips into view: full, punchy.",
  "A card flicked onto a table with a swish and a bright banjo-and-brass sting: full, punchy."), p=3, cap=1, body=0.3, duck=[1, 0.7], db=-14)
E('total_card', 'big', 1.5, 2, L(
  "A cash register ka-ching with a heavy drawer slam and a short brass sting: full, punchy.",
  "A croupier rake sweeping a big pile of chips and a short triumphant brass sting: full, punchy."), p=3, cap=1, duck=[1.5, 0.6], body=0.5, db=-13)
E('bigwin_1', 'big', 3.0, 2, L(
  "A cash register ka-ching, a cascade of poker chips into a tray and a cheerful ragtime brass sting: full and bright.",
  "A slot of coins pouring, a riverboat bell ringing and a quick brass band flourish: full and bright."), p=3, cap=1, duck=[3, 0.45])
E('bigwin_2', 'big', 4.0, 1, L(
  "A cartoon ragtime big band with banjo, honky-tonk piano and brass playing a rising swinging fanfare over pouring coins and chips: full, bright, triumphant."), p=3, cap=1, duck=[4, 0.4], body=1.0)
E('bigwin_3', 'big', 5.0, 1, L(
  "A huge riverboat steam whistle, a full brass band fanfare with timpani rolls and a waterfall of coins and chips: massive, bright, triumphant."), p=3, cap=1, duck=[5, 0.35], body=1.2)
E('bigwin_max', 'big', 5.5, 1, L(
  "The biggest jackpot: a giant brass band with banjo and piano in a triumphant ragtime finale, a roaring cascade of gold coins and chips, bells ringing and a steam whistle: massive, bright."), p=3, cap=1, duck=[5.5, 0.3], body=1.4)
E('amb_river', 'ambience', 14, 1, L(
  "Inside the wooden saloon of an old paddle steamer: a soft steady low rumble of the steam engine and a slow gentle creak of wooden beams, warm and low, no water hiss."), p=2, loop=True, db=-30)

exec(open(os.path.join(HERE, '_r2.py'), encoding='utf8').read())

music = {
  "base": {"t": "Sly cartoon ragtime-swing instrumental in the gambling saloon of a paddle-wheel riverboat at sunset, an octopus card dealer cheating with a grin: honky-tonk upright piano, banjo, tuba bass line, brushed drums, a sneaky muted trumpet and a clarinet melody, finger snaps. Sneaky, humorous, relaxed groove. 104 BPM, 4/4, F major with bluesy notes. Steady energy from the very first bar, no intro, no build-up, no breakdown, no outro, no fade out; a seamless loop.",
           "ms": 38000, "bpm": 104, "beats": 4, "maxLoop": 34},
  "bonus": {"t": "Up-tempo cartoon ragtime-swing instrumental, cheeky and exciting, a riverboat casino at night when the octopus deals every ace: driving tuba and banjo, stride piano, punchy brass stabs, clarinet runs, swinging drums with ride cymbal, glockenspiel accents. Bold and playful. 132 BPM, 4/4, B flat major. Full energy from the very first bar, no intro, no build-up, no breakdown, no outro, no fade out; a seamless loop.",
            "ms": 32000, "bpm": 132, "beats": 4, "maxLoop": 29},
}
json.dump({"meta": meta, "events": ev, "music": music}, open(os.path.join(HERE, 'istem.json'), 'w', encoding='utf8'), indent=1, ensure_ascii=False)
print(len(ev), 'events', sum(e['n'] for e in ev.values()), 'takes', round(sum(e['n'] * e['s'] for e in ev.values()), 1), 's')
