// Builds istem.json for Krampus Hamper (AW35). Kept next to the prompt file so the list can be re-read and edited as code.
// node art/ses/build-istem.js   (writes art/ses/istem.json; no network, no key)
// Event names are the contract with the scene (sahne-oyun.js calls them as they are written here).
// Wording rules (kits/ses README §7, Rat Knotwork / Roll Model rounds): no "soft / gentle / quiet / deep / dull / muffled / boom /
// coin / clink / crisp / bright" (they come back faint, as sub rumble or above 8 kHz); name an object with a body, ask for a close,
// loud recording. Coal, ember and smoke sounds: "no hiss, no sizzle, dry, short" and a strict brand gate (maxHigh) so a hissing take
// is rejected by the master (Vampire Teller "constant hissing" rejection).
'use strict';
const fs = require('fs'), path = require('path');
const E = {};
const ev = (name, role, p, s, t, extra) => { E[name] = Object.assign({ role, p, s, n: t.length, t }, extra || {}); };
const NOHISS = { centroid: [90, 2800], maxHigh: 0.12, maxSub: 0.8 };       // coal / ember / smoke: anything hissy is rejected
const ICE = { centroid: [120, 5200], maxHigh: 0.35, maxSub: 0.75 };         // ice is the theme: a little more top than AW's default

// ---------------------------------------------------------------- every spin: wicker basket, snow, ice
ev('spin_start', 'reel', 1, 1.0, [
  'A big wicker basket lifted and shaken once with a loud creak of woven willow, then a short rattle of a heavy iron chain, close-up.',
  'A heavy iron chain dragged a short way over a wooden board, then a big wicker hamper creaking as it is hoisted, close-up.',
  'A large wicker basket lid creaking open on its hinge with a quick jangle of a heavy chain against wood, close-up.'
], { maxDur: 0.9, cap: 1 });
ev('col_stop', 'land', 1, 0.5, [
  'A heavy wooden block dropped onto hard packed snow: one firm, round thump, close-up, loud.',
  'A thick slab of ice set down hard on a wooden table: one full, round knock, close-up, loud.',
  'A heavy boot stomping once on hard packed snow: one short, firm crunch-thump with body, close-up, loud.',
  'A wooden mallet striking a frozen log once: one short, full, solid knock, close-up, loud.',
  'A heavy wicker hamper set down on a frozen wooden floor: one full, round thump, close-up, loud.'
], { maxDur: 0.45, cap: 6, gap: 0.03, db: -19, peaky: true });
ev('tumble_fall', 'reel', 1, 1.0, [
  'A handful of ice chunks and wooden blocks tumbling down onto hard packed snow, a quick rattling cascade with thumps, close-up.',
  'Several small wicker baskets and wooden toys sliding down and stacking on a wooden floor with a quick rattle and thump, close-up.',
  'A pile of frozen wooden blocks toppling over onto a wooden table, a quick rolling cascade with thumps, close-up, loud.'
], { maxDur: 0.8, cap: 2, character: ICE });
ev('cluster_mark', 'land', 1, 0.5, [
  'A wooden mallet striking a thick block of ice once: one short, round, glassy tonk with body, close-up, loud.',
  'A wooden spoon tapping a thick frozen glass bottle once: one short, round, glassy tong, close-up, loud.',
  'A small brass cow bell knocked once with a wooden stick: one short, round, warm tonk, close-up, loud.'
], { maxDur: 0.45, cap: 2, gap: 0.06, db: -19, peaky: true, character: ICE });
ev('pop_ice', 'reel', 1, 1.0, [
  'A thick sheet of ice cracking with a loud snap and breaking apart into chunks that drop onto packed snow, close-up.',
  'A frozen block of ice split with one hard crack, pieces falling and rattling on a wooden floor, close-up.',
  'An ice-covered wooden board snapped in two with a crunchy crack and a short tumble of ice chunks, close-up.'
], { maxDur: 0.8, cap: 2, character: ICE });

// ---------------------------------------------------------------- cluster wins: low (letters, frozen) and the five high symbols
ev('win_low_1', 'win', 1, 1.0, [
  'One small brass cow bell rung once with a warm round ring over a short rattle of ice cubes in a wooden bowl, close-up.',
  'A wooden mallet striking a block of ice once with a warm round glassy tone, then a few ice pieces dropping on wood, close-up.',
  'A small hand bell rung once with a warm round tone and a short rattle of frozen wooden beads, close-up.'
], { maxDur: 0.9, body: 0.25 });
ev('win_low_2', 'win', 1, 1.2, [
  'Two brass cow bells rung one after the other, a warm rising ring, over a rattling handful of ice cubes poured into a wooden bowl, close-up.',
  'A wooden mallet striking two blocks of ice in a rising two-note glassy phrase, then ice chunks tumbling on wood, close-up.',
  'A rising two-note ring of small hand bells with a full rattle of frozen wooden beads in a box, close-up.'
], { maxDur: 1.1, body: 0.35 });
ev('win_low_3', 'win', 2, 1.4, [
  'Three brass cow bells rung in a quick rising run, warm and full, over a big cascade of ice chunks tumbling onto wooden boards, close-up.',
  'A rising three-note glassy phrase struck on thick blocks of ice with a wooden mallet, ending in a rich tumbling cascade of ice, close-up.',
  'A quick rising run of hand bells and a cow bell with a big rattling cascade of frozen wooden beads poured into a crate, close-up.'
], { maxDur: 1.5, body: 0.45 });
ev('win_birch', 'win', 2, 0.8, [
  'A bundle of birch twigs whipped once through the air and slapped hard on a leather cushion: a sharp swish and a full slap, close-up.',
  'A switch of thin birch branches lashed twice on a wooden table: two quick swishing slaps with a rattle of twigs, close-up.',
  'A birch rod bundle swung and cracked on a leather saddle: one whoosh and a full snapping slap, close-up.'
], { maxDur: 0.8, character: { centroid: [150, 4500], maxHigh: 0.3, maxSub: 0.75 } });
ev('win_ginger', 'win', 2, 0.8, [
  'A big crunchy gingerbread cookie snapped in half with a loud crack and crumbs falling on a wooden plate, close-up.',
  'Biting into a hard gingerbread man with a loud crunch and a short chew, close-up, funny.',
  'A thick gingerbread biscuit broken into pieces with two crunchy snaps on a wooden board, close-up.'
], { maxDur: 0.8 });
ev('win_stocking', 'win', 2, 0.8, [
  'A thick wool stocking stuffed full and puffing up with a round cloth "pof", then a few wooden toys rattling inside, close-up.',
  'A felt stocking filled with a whoosh of air and a round cushion-like "pof", close-up, cartoon style.',
  'A big wool sock stuffed with walnuts and shaken once: a round cloth thump and a short nutty rattle, close-up.'
], { maxDur: 0.8 });
ev('win_gift', 'win', 2, 0.8, [
  'A satin ribbon pulled loose with a quick zip, then a cardboard gift box lid lifted off with a hollow pop, close-up.',
  'A wrapped present unboxed: a ribbon tugged free and a thick paper wrapping torn open in one rip, close-up.',
  'A cardboard gift box shaken once and its lid popped off with a round hollow thump and a paper rustle, close-up.'
], { maxDur: 0.8 });
ev('win_soldier', 'win', 2, 0.8, [
  'A wooden nutcracker soldier clacking its jaw twice "tak-tak", then its little wooden arm dropping on a table with a knock, close-up.',
  'A wooden toy soldier doing a quick salute: two wooden clacks and a wooden arm falling with a hollow knock, close-up, funny.',
  'Two wooden blocks clapped in a crisp march rhythm "tak-tak", then a small wooden piece clattering onto a table, close-up.'
], { maxDur: 0.8, character: { centroid: [150, 4500], maxHigh: 0.3, maxSub: 0.75 } });

// ---------------------------------------------------------------- coal, hamper, bell (landings)
ev('coal_land', 'land', 1, 0.5, [
  'A lump of charcoal dropped onto a wooden board: one short, dry, solid tock, close-up, loud. No hiss, no sizzle.',
  'A small black stone set down hard on a wooden table: one short, dry, round knock, close-up, loud. No hiss, no sizzle.',
  'A piece of coal dropped into a wooden bowl: one short, dry, hollow tock, close-up, loud. No hiss, no sizzle.'
], { maxDur: 0.4, cap: 3, gap: 0.05, db: -19, peaky: true, character: NOHISS });
ev('hamper_land', 'land', 1, 0.5, [
  'A small wicker basket dropped on a wooden floor: one short, round, hollow wicker thump with a quick paper rustle, close-up, loud.',
  'A little woven willow hamper set down hard on a table: one full creaky thump and a short crinkle of paper, close-up, loud.',
  'A small wicker picnic basket plonked on wooden boards: one round thump with a little creak, close-up, loud.'
], { maxDur: 0.5, cap: 2, db: -18, peaky: true });
ev('bell_land_1', 'land', 2, 1.0, [
  'One big brass cow bell struck once with a wooden stick: a full, warm, round clong that rings out, close-up, loud.',
  'A heavy Alpine cow bell swung once: one full, warm, round clank-ring with body, close-up, loud.',
  'A large brass bell on a leather strap knocked once: one warm, round, ringing tone, close-up, loud.'
], { maxDur: 1.0, cap: 2, tonal: true, send: 0.3 });

// ---------------------------------------------------------------- anticipation (2 bells on screen)
ev('antic_loop', 'reel', 2, 4.0, [
  'A tense steady loop of tremolo cellos and violas holding a minor chord, a slow distant brass cow bell toll on every second beat and a low tuba pulse, suspense, mid-range, tonal.'
], { loop: true, cap: 1, db: -17 });
ev('antic_miss', 'reel', 2, 0.8, [
  'A tuba playing a short sad falling two-note "wah-wah", then a small thud on wood, comic.',
  'A pizzicato cello sliding down in pitch to a low plucked note, then a cow bell tapped once, comic and disappointed.',
  'A trombone slide falling in a short sad "womp", then a wooden knock, comic.'
], { maxDur: 0.9, cap: 1 });
ev('slam_stop', 'reel', 2, 0.5, [
  'Two thick slabs of ice slapped down on a wooden table one right after the other: a fast full double knock, close-up, loud.',
  'A heavy wooden board slammed down hard on packed snow twice fast: a quick full double thump, close-up, loud.',
  'A big wicker basket lid slammed shut once: one full, sharp, creaky slam, close-up, loud.'
], { maxDur: 0.5, cap: 1, db: -18, peaky: true });

// ---------------------------------------------------------------- the Hamper collect (claw sweeps the coals into the basket)
ev('collect_swipe', 'reel', 2, 0.8, [
  'A heavy fur cloak swung fast through the air in one full whoosh, close-up.',
  'A big furry arm sweeping across a wooden table in one fast whoosh with a short scrape of claws on wood, close-up.',
  'A thick wool blanket flung through the air in one quick, full swoosh, close-up.'
], { maxDur: 0.7, cap: 1 });
ev('coal_fly', 'multiplier', 2, 0.5, [
  'A small wooden peg flicked off a table with a quick plucky "fft": one tiny dry flick, close-up, short. No hiss, no sizzle.',
  'One pizzicato violin string plucked once with a quick flick: one short, dry, plucky note, close-up. No hiss, no sizzle.',
  'A little pebble flicked through the air with one quick, short, dry whip, close-up. No hiss, no sizzle.',
  'A pinch of dry wood shavings tossed into a wooden bowl: one tiny dry flick and tick, close-up, short. No hiss, no sizzle.'
], { maxDur: 0.4, cap: 3, gap: 0.06, body: 0.1, series: { step: 1, max: 12, reset: 0.6 }, character: { centroid: [100, 3600], maxHigh: 0.15, maxSub: 0.8 } });
ev('hamper_thud', 'multiplier', 2, 0.5, [
  'A lump of coal dropped into a big wicker basket: one full, round, hollow wicker thump, close-up, loud.',
  'A heavy stone tossed into a woven willow hamper: one full creaky thump with body, close-up, loud.',
  'A small sack of walnuts dropped into a large wicker basket: one round, full thump with a short creak, close-up, loud.'
], { maxDur: 0.5, cap: 2, gap: 0.05, body: 0.35, db: -15, peaky: true });
ev('collect_total', 'multiplier', 2, 1.0, [
  'A heavy wooden stamp slammed onto parchment on a wooden table, then a big wood fire flaring up with one round whoomp, close-up, punchy. No hiss.',
  'A wooden gavel struck once hard on a thick block, then a log fire bursting into flame with one full whoomp, punchy. No hiss.',
  'A big iron stamp pressed onto a wax seal with a full thump, then a warm brass cow bell ring and a whoomp of a fireplace flaring, punchy. No hiss.'
], { maxDur: 1.1, cap: 1, body: 0.6, character: { centroid: [100, 3600], maxHigh: 0.18, maxSub: 0.8 } });
ev('tag_up', 'multiplier', 2, 0.8, [
  'A thick parchment label snapped taut on a string, then one warm brass bell tone rings out, close-up, punchy.',
  'A sheet of old parchment flicked with a finger, then one warm glockenspiel note with a little ring, close-up.',
  'A paper tag tugged on a cord with a short rustle, then one warm round vibraphone note, close-up, punchy.'
], { maxDur: 0.8, cap: 2, gap: 0.06, tonal: true, body: 0.2, series: { scale: [0, 2, 4, 5, 7, 9, 11], max: 24, reset: 8 } });
ev('tag_tier', 'multiplier', 2, 1.0, [
  'A big brass cow bell struck hard with a wooden mallet and a short warm brass stab, bright and full, punchy.',
  'A heavy brass bell rung twice with a warm rising ring and a tuba hit under it, punchy and full.',
  'A large wax seal stamped onto parchment with a full thump, then a warm rising brass chord, punchy.'
], { maxDur: 1.1, cap: 1, body: 0.5, send: 0.34 });
ev('coal_fizzle', 'land', 1, 0.5, [
  'A small cloth bag of flour dropped on a wooden table: one short, round, dusty puff, close-up, loud. No hiss, no sizzle.',
  'A candle blown out with one short breath "puh", close-up, loud. No hiss, no sizzle.',
  'A small pillow patted once: one short, round, papery puff of air, close-up, loud. No hiss, no sizzle.'
], { maxDur: 0.4, cap: 3, gap: 0.05, db: -20, character: NOHISS });

// ---------------------------------------------------------------- Krampus (wordless; one mouth at a time)
ev('krampus_chuckle', 'voice', 2, 1.0, [
  'A big hairy goat-horned monster chuckling a sly, gravelly "heh-heh-heh" through his teeth, wordless, villainous and funny.',
  'A grumpy old troll giggling a short nasty "hee-hee" with a snort, gravelly, wordless, comic.',
  'A large horned creature snickering smugly under his breath, a short raspy "hm-hm-hm", wordless.',
  'A mischievous furry monster chuckling with a goat-like bleat at the end, short, gravelly, wordless, funny.'
], { maxDur: 1.1, group: 'voice' });
ev('krampus_laugh', 'voice', 2, 2.0, [
  'A huge horned winter monster bellowing a wicked gravelly belly laugh "hah-hah-hah", wordless, villainous and funny.',
  'A big hairy goat-demon cackling with glee, a rough rasping laugh that ends in a goat-like bleat, wordless, comic.',
  'A giant furry troll guffawing loudly with a snort in the middle, gravelly, wordless, funny.'
], { maxDur: 2.2, group: 'voice' });
ev('krampus_growl', 'voice', 2, 1.0, [
  'A big hairy horned monster letting out an annoyed gravelly growl "grrrmph" with a snort, wordless, funny.',
  'A grumpy goat-demon grumbling a disgusted raspy grunt and a short sniff, wordless, comic.',
  'A large furry creature snarling a short displeased growl through his teeth, gravelly, wordless.'
], { maxDur: 1.1, group: 'voice' });
ev('krampus_tongue', 'voice', 2, 0.5, [
  'A big creature clicking his long wet tongue twice against his teeth "tlok-tlok", close-up, cartoon, wordless.',
  'A loud wet cartoon tongue click and a short slurp, close-up, funny, wordless.',
  'A monster smacking his lips with a wet tongue flick and a short smack, close-up, cartoon, wordless.'
], { maxDur: 0.6, group: 'voice' });
ev('krampus_ooh', 'voice', 2, 1.5, [
  'A big hairy horned monster drawing in a long greedy breath "ooooh" that rises with excitement, gravelly, wordless, funny.',
  'A large goat-demon sniffing the air and going "hmmm-ooh?" with rising curiosity, raspy, wordless.',
  'A furry troll gasping a long eager "ooo-ooh" that rises at the end, gravelly, wordless, comic.'
], { maxDur: 1.5, group: 'voice' });

// ---------------------------------------------------------------- bonus, signatures, big wins (rare: decoded on first need)
ev('bonus_trigger', 'big', 3, 2.5, [
  'A giant brass cow bell rung hard three times, then a wordless male choir shouting one big "hah!" over a booming bass drum and tuba hit.',
  'A huge church bell struck once with a heavy iron clang, then a big wordless choir "hah!" and a frame drum and brass stab, dark Alpine.'
], { maxDur: 2.6, duck: [2.5, 0.5] });
ev('bonus_wipe', 'big', 3, 2.0, [
  'A heavy fur cloak swirling past the listener with a full rush of air, a big cow bell ringing and a short frame drum roll.',
  'A big gust sweeping through a mountain cave with a whoosh of heavy fur and a cow bell clanging as it passes by, full and close.'
], { maxDur: 2.0, duck: [1.6, 0.5], db: -12 });
ev('bonus_exit', 'big', 3, 1.5, [
  'A big reversed whoosh of heavy fur, ending in one warm cow bell ring and a wooden knock.',
  'A wicker basket lid slammed shut with a full creaky thump, then a short falling tuba and cello phrase, comic.'
], { maxDur: 1.4, body: 0.3, duck: [1.0, 0.6], db: -13 });
ev('sig_night', 'big', 3, 2.5, [
  'A great bronze bell tolling twice in a frozen cave, ice dust trickling down from the ceiling, then a low tuba and cello swell, dark Alpine folk tale.'
], { maxDur: 2.6, duck: [2.5, 0.5] });
ev('sig_sleigh', 'big', 3, 2.5, [
  'A dark sleigh rushing past with heavy sleigh bells jangling, a long horse whip cracking once, and a punchy tuba and frame drum hit.'
], { maxDur: 2.6, duck: [2.5, 0.5] });
ev('sig_long', 'big', 3, 2.5, [
  'A slow ominous wordless male choir chanting "ahh" with a huge gong struck once and a low tuba drone, dark Alpine night.'
], { maxDur: 2.6, duck: [2.5, 0.5], tonal: true });
ev('sig_lash', 'big', 2, 1.0, [
  'A bundle of birch branches whipped hard through the air with a sharp swish and a loud cracking lash on leather, close-up, punchy.'
], { maxDur: 1.0, character: { centroid: [120, 4800], maxHigh: 0.3, maxSub: 0.75 } });
ev('sig_mystery', 'reel', 2, 1.5, [
  'A big old wicker hamper lid creaking open slowly on a stiff hinge, then a mysterious pizzicato and glockenspiel question phrase.'
], { maxDur: 1.5, need: 1, cap: 1 });
ev('retrigger', 'big', 3, 1.2, [
  'Two big brass cow bells rung one right after the other, a warm rising two-note ring with a frame drum hit, punchy.',
  'A pair of heavy Alpine bells clanging twice in a rising pair, with a tuba stab under them, punchy and full.'
], { maxDur: 1.3, tonal: true });
ev('overtime', 'big', 3, 2.0, [
  'A huge old clock striking once with a deep bronze gong tone, a slow wooden tick-tock and a wordless choir hum swelling under it.'
], { maxDur: 2.2, duck: [2.0, 0.5] });
ev('count_tick', 'win', 1, 0.5, [
  'One small wooden bead dropped onto a wooden counter: one short round tock, close-up, loud.',
  'A walnut dropped into a wooden bowl: one short, round tock with body, close-up, loud.',
  'A small brass cow bell tapped once with a wooden stick: one short round tock, close-up, loud.'
], { maxDur: 0.3, cap: 4, gap: 0.03, body: 0, onset: -14, db: -18, peaky: true, series: { scale: [0, 2, 4, 7, 9], max: 24, reset: 0.7 } });
ev('count_end', 'win', 2, 0.8, [
  'A heavy wicker basket lid slammed shut with a full thump and one warm cow bell ring, close-up, satisfying.',
  'A thick ledger book slammed shut on a wooden desk, then one warm brass bell tone, close-up, satisfying.',
  'A wooden chest closed with a full knock and one warm round cow bell clang, close-up, satisfying.'
], { maxDur: 1.0, body: 0.5, cap: 1, db: -15, peaky: true });
ev('count_loop', 'win', 2, 3.0, [
  'A steady loop of fast plucked zither and pizzicato strings running up and down over a tuba oompah pulse, with cow bells ringing on every beat, festive and tense, mid-range, tonal.'
], { loop: true, cap: 1, db: -17 });
ev('tier_up', 'big', 3, 1.5, [
  'A big brass cow bell struck hard with a rising brass stab and a crash on a frame drum, punchy.',
  'A heavy Alpine bell clang with a rising tuba and trumpet chord hit, punchy and full.',
  'A rising wordless choir "hah!" with a cow bell and a bass drum hit, punchy, dark Alpine.'
], { maxDur: 1.6, cap: 1 });
ev('max_win', 'big', 3, 4.0, [
  'The ultimate triumph: a huge church bell, a wordless male choir and a full brass band with tuba climbing to a giant final chord, cow bells ringing and a goat-demon laugh at the end.'
], { maxDur: 4.2, tonal: true, duck: [4.5, 0.35], body: 1.4 });
ev('total_screen', 'big', 3, 2.5, [
  'A final big Alpine brass band chord with tuba and cow bells that rings out, with a crash on a frame drum, triumphant and dark-humoured.',
  'A triumphant closing chord of a wordless choir, tuba and accordion with a big church bell ring, warm and full.'
], { maxDur: 2.8, tonal: true });
ev('bigwin_1', 'big', 3, 3.0, [
  'A short punchy dark Alpine folk fanfare: three bold tuba and trumpet hits with an oompah and a frame drum, cow bells ringing, cheeky.'
], { maxDur: 3.2, tonal: true, duck: [3, 0.5] });
ev('bigwin_2', 'big', 3, 3.0, [
  'A bigger rising Alpine brass fanfare with trumpets, accordion, tuba, a driving frame drum and ringing cow bells, exciting and wicked.'
], { maxDur: 3.2, tonal: true, duck: [3, 0.45], body: 1.0 });
ev('bigwin_3', 'big', 3, 4.0, [
  'A huge triumphant dark Alpine fanfare with a wordless male choir, booming tuba, trumpets, a big church bell and crashing frame drums, grand.'
], { maxDur: 4.2, tonal: true, duck: [4, 0.4], body: 1.2 });

const P = {
  meta: {
    note: 'Krampus Hamper (AsteraWorks AW35) game sound pack. World: Krampus\'s ice cave, a giant blood-red wicker hamper, glowing coals, a parchment "naughty" tag, stolen presents, cow bells, birch switch. Krampus is wordless (chuckles, laughs, growls, tongue clicks). Tools: studio-kit/kits/ses/araclar (ses-uret.js -> ses-master.py -> ses-denetim.py). Generated by build-istem.js; edit that file, not this one. UI events (ui_*) come from the AW kit (game/ui/ses) and are not listed here.',
    pack: 'krampus-hamper', brand: 'aw', model: 'eleven_text_to_sound_v2', pi: 0.6, formats: ['webm', 'mp3'],
    suffix: {
      reel: 'Real foley recording, clear and present, close microphone, dry, no reverb, no music, no voice, no background noise.',
      land: 'Real foley recording, clear and present, close microphone, very short, dry, no reverb, no music, no voice, no background noise.',
      win: 'Clear and full close-up recording, punchy, short, dry, no reverb, no speech, no background noise.',
      multiplier: 'Clear and full close-up recording, punchy, short, dry, no reverb, no speech, no background noise.',
      voice: 'Wordless creature voice, no words, no speech, clear, close microphone, dry, no music, no background noise.',
      big: 'Clear and full, no spoken words, no background noise, ends cleanly.',
      loop: 'Seamless loop, steady level from start to end, no fade in, no fade out, no hiss, no wind, no noise, no spoken words.'
    },
    character: {
      reel: { centroid: [100, 3600], maxHigh: 0.25, maxSub: 0.75, maxTone: 0.9 },
      land: { centroid: [100, 3600], maxHigh: 0.25, maxSub: 0.75, maxTone: 0.9 },
      win: { centroid: [150, 4800], maxHigh: 0.3, maxSub: 0.75 },
      multiplier: { centroid: [120, 5000], maxHigh: 0.3, maxSub: 0.75 },
      big: { centroid: [120, 4200], maxHigh: 0.25, maxSub: 0.75 },
      voice: { centroid: [150, 4800], maxHigh: 0.25, maxSub: 0.6 }
    },
    groups: { voice: { cap: 1, fade: 0.06 } }
  },
  events: E,
  music: {
    base: { t: 'Instrumental sneaky dark Alpine folk tale at 92 BPM in 4/4, D minor: a slow oompah tuba bass on every beat, a plucked zither melody, a creaky accordion countermelody, warm cow bells and a sleigh bell shake on the off-beats, a light frame drum. Krampus creeping through a snowy mountain village at night, mischievous and calm, steady level from the first bar to the last, no intro, no outro, no fade, no vocals.', ms: 40000, bpm: 92, beats: 4, maxLoop: 38 },
    bonus: { t: 'Instrumental fast wild dark Alpine folk chase at 144 BPM in 4/4, D minor: driving tuba and double bass, pounding toms and a big frame drum on every beat, fast zither and fiddle runs, accordion stabs, cow bells and sleigh bells ringing. Krampus running through the snowy village, exciting and dark-humoured, steady level from the first bar to the last, no intro, no outro, no fade, no vocals.', ms: 30000, bpm: 144, beats: 4, maxLoop: 28 },
    hidden: { t: 'Instrumental heavy ominous dark Alpine night theme at 84 BPM in 4/4, D minor: a wordless deep male choir chanting "ahh", slow pounding big drums, a church bell on the first beat of every bar, low tuba and cellos, a tense zither tremolo. The longest night of winter, grand and menacing, steady level from the first bar to the last, no intro, no outro, no fade, no words.', ms: 30000, bpm: 84, beats: 4, maxLoop: 28 }
  }
};

// bell_land_2 / bell_land_3: the same three cow bell takes a major third and a fifth higher (tonal: never detuned at random),
// so the 2nd and 3rd bell climb exactly and every bell landing still draws from three takes (karar: ajan, SES-NOTLARI.md).
const BELL2 = { role: 'land', p: 2, files: [], alias: { of: 'bell_land_1', semis: 4, vol: 1.05 }, cap: 2, tonal: true, send: 0.34, n: 0 };
const BELL3 = { role: 'land', p: 2, files: [], alias: { of: 'bell_land_1', semis: 7, vol: 1.12 }, cap: 1, tonal: true, send: 0.4, n: 0 };
E.bell_land_2 = BELL2; E.bell_land_3 = BELL3;
// shell sounds the template's oyun.js maps (Kabuk.ses.bagla): bonus card, total card, mystery card, end of the big-win count
E.bonus_card = { role: 'big', p: 3, files: [], alias: { of: 'tag_tier', vol: 0.9 }, n: 0 };
E.total_card = { role: 'big', p: 3, files: [], alias: { of: 'count_end', vol: 1.0 }, n: 0 };
E.mystery_card = { role: 'reel', p: 3, files: [], alias: { of: 'sig_mystery', vol: 0.9 }, n: 0 };
E.ui_count_end = { role: 'win', p: 2, files: [], alias: { of: 'count_end', vol: 1.0 }, n: 0 };

const R = fs.existsSync(path.join(__dirname, 'r2.js')) ? require('./r2.js') : {};
for (const [name, takes] of Object.entries(R)) {
  if (name === '_patch') continue;
  for (const [k, text] of Object.entries(takes)) {
    const e = E[name];
    if (!e || +k > e.n + 1) throw new Error('round 2: no take ' + name + ' #' + k);
    if (+k === e.n + 1) { e.t.push(text); e.n++; } else e.t[+k - 1] = text;
  }
}
if (R._patch) for (const [name, o] of Object.entries(R._patch)) Object.assign(E[name], o);

fs.writeFileSync(path.join(__dirname, 'istem.json'), JSON.stringify(P, null, 1) + '\n');
const real = Object.values(E).filter(e => e.t);
const takes = real.reduce((a, e) => a + e.n, 0), secs = real.reduce((a, e) => a + e.n * e.s, 0);
const ms = Object.values(P.music).reduce((a, m) => a + m.ms / 1000, 0);
console.log(Object.keys(E).length + ' events (' + real.length + ' generated), ' + takes + ' takes, ' + secs.toFixed(1) + ' s sfx (~' + Math.round(secs * 10) + ' credits), music ' + ms + ' s (~' + Math.round(ms * 15) + ' credits)');
