// Builds istem.json for Alligator Distillery (BunsGame game 15, BG45). Kept next to the prompt file so the list can be re-read and
// edited as code.   node art/ses/build-istem.js   (writes art/ses/istem.json; no network, no key)
// Model: BunsGame/oyun11/art/ses/build-istem.js (Rat Knotwork). Event names are fixed: the game code calls exactly these.
// Wording rules learnt on Roll Model and Rat Knotwork: no "chip / click / ping / crisp / bright / soft / deep / dull" words (they come
// back as hiss, spikes, rumble or nothing); coins and thin glass clinks come back above 8 kHz (off brand), so glass is always a
// THICK jar, full of liquid, set down on wood; name an object with a body and ask for a close, loud recording.
// World rule (owner): no continuous hissing or noise. Steam is a short puff or a whistle TONE; the anticipation loop is tonal.
'use strict';
const fs = require('fs'), path = require('path');
const E = {};
const ev = (name, role, p, s, t, extra) => { E[name] = Object.assign({ role, p, s, n: t.length, t }, extra || {}); };

// ---------------------------------------------------------------- drop / columns / tumble (every spin)
ev('spin_start', 'reel', 1, 1.0, [
  'A big copper pot still giving one quick round bubbling burble, then a heavy wooden lever pulled down with a solid clunk, close-up, lively.',
  'A heavy wooden lever thrown with a firm knock, followed by a short glugging bubble from a copper kettle, close-up, punchy.',
  'A copper boiler gurgling once with a fat bubble pop, then a wooden handle slammed into place with a round clunk, close-up, full.'
], { maxDur: 0.9, cap: 1 });
ev('col_stop', 'land', 1, 0.5, [
  'A heavy thick glass mason jar full of liquid set down firmly on a wooden table: one full, round thunk, close-up, loud.',
  'A stoneware moonshine jug set down hard on a wooden plank: one short round knock with body, close-up, loud.',
  'A thick glass jar of pickles placed down on a wooden counter: one full, round knock with a short low ring, close-up, loud.',
  'A heavy full glass bottle set down upright on a wooden barrel top: one round, full thunk, close-up, loud.',
  'A clay crock full of water set down on a wooden floor: one short, round, heavy knock, close-up, loud.'
], { maxDur: 0.45, cap: 6, gap: 0.03, db: -19, peaky: true });
ev('land_high', 'land', 1, 0.5, [
  'A heavy stoneware jug set down hard on a wooden table with a short round ring of its hollow body, close-up, loud.',
  'A thick glass jar of liquid knocked down on a wooden bar counter with one full, ringing tunk, close-up, loud.',
  'A heavy copper mug set down on a wooden barrel: one full knock with a short warm ring, close-up, loud.'
], { maxDur: 0.5, cap: 3, gap: 0.05, db: -19, peaky: true });
ev('tumble_fall', 'reel', 1, 1.0, [
  'Several heavy glass jars full of liquid sliding down a short wooden ramp and stacking against each other with round knocks, close-up.',
  'A few stoneware jugs and wooden corks tumbling onto a wooden shelf, a quick knocking cascade with thumps, close-up.',
  'Wooden crates of bottles shifting and settling on a wooden floor, a quick rattling cascade with a final thump, close-up.'
], { maxDur: 0.8, cap: 2 });
ev('cluster_mark', 'land', 1, 0.5, [
  'A wooden mallet striking a big copper pot once: one short round bong with body, close-up, loud.',
  'A wooden spoon knocking once on the side of a copper kettle: one short hollow round tong, close-up, loud.',
  'A rubber mallet tapping a large copper boiler once: one warm round bong, close-up, loud.'
], { maxDur: 0.45, cap: 2, gap: 0.06, db: -19, peaky: true });
ev('pop', 'reel', 1, 1.0, [
  'Thick foam boiling up in a copper pot and bursting in a quick run of fat wet bubble bloops, close-up, cartoon style.',
  'A pot of thick bubbling mash popping a handful of big round wet bubbles one after another, a quick bloop-bloop-bloop, close-up.',
  'Big gooey bubbles bursting on the surface of a boiling swamp pot, a short cascade of round wet plops, close-up, funny.'
], { maxDur: 1.0, cap: 2 });
ev('count_tick', 'win', 1, 0.5, [
  'One single plucked banjo string, a short round warm note, close-up, dry.',
  'One plucked banjo note on a low string, short and round, close-up, dry.',
  'A single fingerpicked banjo note, short, warm and round, close-up, dry.'
], { maxDur: 0.3, cap: 4, gap: 0.03, body: 0, onset: -14, db: -18, peaky: true, tonal: true, series: { scale: [0, 2, 4, 7, 9], max: 24, reset: 0.7 } });
ev('count_end', 'win', 2, 1.0, [
  'A banjo strummed once in a full happy major chord with a washboard scrape and a cork popping out of a jug, close-up.',
  'A cheerful final banjo and upright bass chord stab ending with one stoneware jug blow, short, satisfying.',
  'A wooden cash drawer slammed shut with a full knock, then one warm plucked banjo chord, close-up, satisfying.'
], { maxDur: 1.0, body: 0.4, cap: 1, db: -15, peaky: true });

// ---------------------------------------------------------------- wins (banjo + washboard, symbol stingers)
ev('win_low_1', 'win', 1, 1.0, [
  'A quick happy two-note banjo pluck with one washboard scrape, short, cheerful bluegrass, close-up.',
  'A short bouncy banjo lick of three notes with a thimble tap on a washboard, cheerful, close-up.',
  'A banjo and upright bass playing a short happy "ta-dum", with a washboard rattle, close-up.'
], { maxDur: 0.9, body: 0.25, db: -15, peaky: true, tonal: true });
ev('win_low_2', 'win', 2, 1.0, [
  'A lively banjo roll of five rising notes with a washboard rhythm scrape, short, happy bluegrass, close-up.',
  'A cheerful banjo and fiddle double stop riff, short and bouncy, with a washboard rattle, close-up.',
  'A quick bluegrass banjo run up the neck ending on a happy chord, with spoons and washboard, close-up.'
], { maxDur: 1.1, body: 0.35, db: -15, peaky: true, tonal: true });
ev('win_low_3', 'win', 2, 1.2, [
  'A rich happy bluegrass banjo and fiddle flourish rising to a big strummed chord, washboard and upright bass under it, short.',
  'A rollicking jug band hit: fast banjo roll, a jug "hoo" bass note and a washboard rattle, ending on a full chord, short.',
  'A lively banjo and harmonica phrase climbing to a big happy chord with washboard and upright bass, short, joyful.'
], { maxDur: 1.3, body: 0.45, tonal: true });
ev('win_jug', 'win', 2, 1.0, [
  'A cork pulled out of a stoneware moonshine jug with a fat pop, then a round blown jug bass note "hoo", close-up, funny.',
  'A big wooden cork popping out of a clay jug, then someone blowing across the jug mouth for a warm low "hoom" note, close-up.',
  'A cork pop from a heavy jug followed by two bouncy blown jug bass notes "hoo-hoo", jug band style, close-up.'
], { maxDur: 1.1, tonal: true });
ev('win_cap', 'win', 2, 1.0, [
  'A brass police badge struck once with a wooden pencil, one warm ringing ding, then a short two-note police whistle chirp, close-up.',
  'A brass star badge tapped on a wooden desk with a warm ring, followed by a quick cheerful tin whistle trill, close-up.',
  'A small brass bell rung once with a warm round tone and a short referee whistle chirp after it, close-up, cartoon style.'
], { maxDur: 1.1, tonal: true });
ev('win_jar', 'win', 2, 1.0, [
  'A warm magical shimmer of a celesta and glockenspiel rising in three notes, like fireflies glowing in a jar, mid-range, short.',
  'A glass jar tapped with a wooden spoon in three rising round notes, a warm glassy marimba-like shimmer, close-up.',
  'A short twinkling vibraphone and celesta phrase rising up, magical firefly glow, warm and round, mid-range.'
], { maxDur: 1.1, tonal: true });
ev('win_pipe', 'win', 2, 1.0, [
  'A thick copper pipe struck once with a wooden mallet: one warm full gong-like clang that rings out, close-up.',
  'A copper tube chime hit once with a rubber mallet, a round ringing bong with body, close-up.',
  'A big copper pipe knocked with a heavy wrench, a warm resonant clang ringing briefly, close-up.'
], { maxDur: 1.1, tonal: true });
ev('win_corn', 'win', 2, 1.0, [
  'Popcorn kernels popping fast in a hot iron pot, a quick lively burst of round pops with a lid rattle, close-up.',
  'A handful of popcorn bursting in a covered kettle, a short busy rattle of pops against the lid, close-up, cheerful.',
  'Corn popping in a cast iron pan, a quick cluster of round pops and a shake of the pan, close-up.'
], { maxDur: 1.1 });
ev('win_wild', 'win', 2, 1.2, [
  'A big cartoon alligator jaw snapping shut with a wooden clack, then one short low brass and tuba stab, punchy.',
  'Huge cartoon jaws chomping shut with a hollow wooden clap, followed by a punchy tuba and trombone hit, funny.',
  'A cartoon crocodile snapping its jaws twice with a round clack, then a bold brass "bwah" stab, punchy.'
], { maxDur: 1.3, tonal: true });

// ---------------------------------------------------------------- pressure gauge, valve, lid (the signature mechanic)
ev('mult_hit', 'multiplier', 2, 1.0, [
  'A heavy brass stamp slammed onto a wooden counter: one full thunk, then a short warm brass bell ring, close-up, punchy.',
  'A big brass weight dropped onto a wooden crate with a full knock and a short ringing tone, close-up, punchy.',
  'A heavy iron rubber-stamp press thumped down on thick paper on a wooden desk, then one warm bell ding, close-up, punchy.'
], { maxDur: 1.0, cap: 2, gap: 0.08, body: 0.5, db: -15, peaky: true });
ev('valve_turn', 'reel', 1, 1.0, [
  'A big iron valve wheel turned a quarter turn with a short rusty squeak and a solid metal clunk as it stops, close-up.',
  'A heavy cast iron handwheel cranked a quarter turn, a creaky squeal and a firm clank, close-up.',
  'An old iron pipe valve forced around a quarter turn, a squeaky groan ending in a round clunk, close-up.'
], { maxDur: 0.9, cap: 1 });
ev('gauge_tick', 'land', 1, 0.5, [
  'A brass pressure gauge needle snapping one notch forward: one short metallic tick with a small round knock, close-up, loud.',
  'A heavy brass dial clicking one notch on a wooden panel: one short round tock, close-up, loud.',
  'A ratchet on a brass gauge advancing one tooth: one short firm tick with body, close-up, loud.'
], { maxDur: 0.3, cap: 3, gap: 0.04, body: 0, onset: -14, db: -18, peaky: true, series: { scale: [0, 2, 4, 5, 7, 9, 11, 12], max: 24, reset: 1.2 } });
ev('lid_lift', 'big', 2, 1.2, [
  'A heavy copper lid lifted on an iron hinge with a creak and a big clank, then one short cheerful brass steam whistle toot.',
  'A riveted copper hatch swinging open with a heavy metal clank, followed by a single quick steam whistle toot, punchy.',
  'An iron hinge groaning as a heavy copper lid flips up and lands with a round clang, then a short whistle toot, punchy.'
], { maxDur: 1.3, cap: 1, body: 0.4 });
ev('press_lo', 'multiplier', 2, 1.0, [
  'A punchy washboard scrape and a strummed banjo chord hit together, short, bluegrass, close-up.',
  'A banjo chord stab with a washboard rattle and an upright bass slap, short and punchy.'
], { maxDur: 1.0, cap: 1, tonal: true, body: 0.4 });
ev('press_mid', 'multiplier', 3, 1.5, [
  'A big jug band hit: banjo chord, washboard crash, a blown jug bass note and a short brass blast, punchy, exciting.',
  'A bold brass and banjo stab with a jug "hoo" and a washboard roll, rising, exciting, short.'
], { maxDur: 1.5, cap: 1, tonal: true, body: 0.6, duck: [1.0, 0.7] });
ev('press_hi', 'big', 3, 2.0, [
  'A huge jug band climax hit: banjo, fiddle, harmonica, washboard crash, a booming blown jug and a brass section all together on one big chord, triumphant.'
], { maxDur: 2.1, tonal: true, duck: [2.0, 0.5] });

// ---------------------------------------------------------------- the alligator moonshiner (wordless; one mouth at a time)
ev('gator_chuckle', 'voice', 2, 1.0, [
  'A big cartoon alligator chuckling a throaty, gravelly "heh-heh-heh", wordless, friendly and sly.',
  'A good-natured cartoon swamp alligator giving a short raspy chuckle through his teeth, wordless, funny.',
  'A cartoon gator moonshiner chortling a quick rumbly "huh-huh-huh", gravelly mid-range voice, wordless.'
], { maxDur: 1.0 });
ev('gator_laugh', 'voice', 2, 1.5, [
  'A big jolly cartoon alligator laughing a hearty gravelly belly laugh "haw-haw-haw", wordless, happy.',
  'A cartoon swamp gator slapping his knee and guffawing with a raspy wheeze, wordless, joyful and funny.',
  'A cheerful cartoon alligator moonshiner bursting into a rumbly booming laugh with a snort, wordless, gravelly mid-range voice.'
], { maxDur: 1.7 });
ev('gator_hmm', 'voice', 2, 1.0, [
  'A cartoon alligator humming a curious rising "hmm?" with a gravelly throat, wordless, funny.',
  'A cartoon swamp gator going "mm-hmm" thoughtfully with a raspy rumble, wordless, curious.'
], { maxDur: 1.0 });
ev('gator_growl', 'voice', 2, 1.0, [
  'A cartoon alligator giving a short playful gravelly growl "grrr" with a hiss of breath at the end, wordless, funny not scary.',
  'A big cartoon gator rumbling a cheeky low growl and a snort, wordless, playful, gravelly mid-range voice.',
  'A cartoon swamp alligator letting out a short raspy "rrrah" growl, playful and silly, wordless.'
], { maxDur: 1.0, turbo: false });
ev('frog_croak', 'voice', 2, 1.0, [
  'One big bullfrog croaking twice "rribbit-rribbit" up close at the edge of a pond, clear, close-up.',
  'A single fat bullfrog giving one deep round "brrum" croak, close-up, clear.',
  'Two bullfrog croaks one after the other, a round throaty "gunk-gunk", close-up, clear.'
], { maxDur: 1.0, cap: 1, turbo: false, db: -20 });

// ---------------------------------------------------------------- scatter (brass steam whistle), anticipation
ev('scatter_land_1', 'land', 2, 1.0, [
  'A brass steam whistle giving one short low warm toot, a round train whistle note, close-up, punchy.',
  'A short low brass steam whistle blast, one round whistle tone, then a wooden thunk, punchy.',
  'One short low toot of a riverboat steam whistle, warm and round, close-up, punchy.'
], { maxDur: 1.0, cap: 2, tonal: true, send: 0.25 });
ev('scatter_land_2', 'land', 2, 1.0, [
  'A brass steam whistle giving one short mid-pitched toot, then a quick plucked banjo note, punchy, exciting.',
  'A short two-tone brass steam whistle toot rising in pitch, warm and round, punchy.',
  'One short toot of a brass steam whistle in a middle pitch with a washboard scrape, exciting, punchy.'
], { maxDur: 1.1, cap: 2, tonal: true, send: 0.28 });
ev('scatter_land_3', 'land', 2, 1.2, [
  'A brass steam whistle giving one short high cheerful toot, then a sparkling rising glockenspiel and banjo run, triumphant.',
  'A high bright brass steam whistle toot with a quick rising three-note banjo and celesta sparkle, exciting.',
  'A high triumphant steam whistle toot followed by a short magical glockenspiel sparkle and a banjo chord, exciting.'
], { maxDur: 1.2, cap: 1, tonal: true, send: 0.32, db: -13 });
ev('antic_loop', 'reel', 2, 4.0, [
  'A tense steady loop of a harmonica drone and a fast banjo tremolo on one chord, with a bowed saw note slowly rising, suspenseful swamp mood, mid-range, tonal.'
], { loop: true, cap: 1 });
ev('antic_miss', 'land', 2, 1.0, [
  'A slide whistle sliding down in a short sad deflating "wheeoo", then a small thud on wood, cartoon style.',
  'A banjo string bent down in pitch with a sad "bwoing", then a soft wooden knock, comic.',
  'A cartoon jug blown in a sad falling "hooo-ooh", then a cork plop, funny.'
], { maxDur: 0.9, cap: 1, onset: -24 });
ev('slam_stop', 'land', 2, 0.5, [
  'Two heavy stoneware jugs set down hard on a wooden table one right after the other: a fast full double knock, close-up, loud.',
  'A heavy wooden barrel lid slammed down twice fast: a quick full double thud, close-up, loud.',
  'Two thick glass jars of liquid banged down on a wooden bar together: one full, round double knock, close-up, loud.'
], { maxDur: 0.5, cap: 1, db: -18, peaky: true });

// ---------------------------------------------------------------- bonus, signatures, heat (rare: decoded on first need)
ev('bonus_trigger', 'big', 3, 2.5, [
  'Three brass steam whistles tooting one after another rising in pitch, bursting into a fast punchy banjo, fiddle and washboard bluegrass fanfare.',
  'A copper lid flung open with a clang and a big steam whistle toot, then a triumphant jug band intro hit with banjo roll and washboard.'
], { maxDur: 2.6, duck: [2.5, 0.5], tonal: true });
ev('bonus_wipe', 'big', 2, 2.0, [
  'A big rising whoosh of swamp wind past the listener with a burst of excited banjo strumming and a final round thump.',
  'A fast rising rush of air and a fiddle glissando sweeping upward, ending in a full thump and a cork pop.'
], { maxDur: 2.0, duck: [1.6, 0.5], db: -12, character: { centroid: [150, 6500], maxHigh: 0.45, maxSub: 0.6 } });
ev('bonus_exit', 'big', 3, 1.5, [
  'A reversed whoosh fading away with a falling slide whistle and a final round cork plop.',
  'A big jug blown in a falling "hoooom" with a quick downward banjo strum and a wooden thump.'
], { maxDur: 1.4, body: 0.3, duck: [1.0, 0.6], db: -13 });
ev('sig_boil', 'big', 3, 2.5, [
  'A big copper pot coming to a rolling boil with fat bubbling bloops, then a punchy banjo and washboard bluegrass sting ending on a steam whistle toot.'
], { maxDur: 2.6, tonal: true });
ev('sig_bayou', 'big', 3, 2.5, [
  'A slow mysterious swamp sting: bullfrog croak, a bowed saw swelling and a harmonica and banjo phrase rising into a warm chord.'
], { maxDur: 2.6, tonal: true });
ev('sig_hundred', 'big', 3, 2.5, [
  'An explosive jug band climax sting: a cork blasting out of a jug, fast banjo rolls, fiddle, washboard crash and a huge brass chord, very intense and exciting.'
], { maxDur: 2.6, tonal: true });
ev('sig_mystery', 'big', 3, 2.5, [
  'A heavy copper lid creaking open slowly, then a mysterious harmonica and vibraphone question phrase ending on a warm bell note.'
], { maxDur: 2.6, tonal: true });
ev('mystery_open', 'big', 3, 2.5, [
  'A slow magical swirl of bubbling liquid rising into a warm vibraphone, celesta and banjo chord, with an upright bass note under it.'
], { maxDur: 2.6, body: 0.4, tonal: true });
ev('heat_tick', 'multiplier', 3, 1.0, [
  'A glass thermometer rising: a quick upward glassy marimba and celesta glissando ending on one warm ringing note, close-up.',
  'A short rising glassy blip run on a vibraphone, three quick notes going up, warm and round.',
  'A thick glass tube tapped in a quick rising three-note run with a warm round tone, close-up.'
], { maxDur: 1.0, cap: 2, tonal: true, body: 0.3 });
ev('heat_cool', 'win', 3, 1.2, [
  'A gentle falling run of round wet bubbles in cool water with a descending warm vibraphone phrase, calm.',
  'A pot cooling down: a few lazy round bubble plops slowing down with a falling harmonica note, calm and warm.'
], { maxDur: 1.3, cap: 1, tonal: true });
ev('retrigger', 'win', 3, 1.2, [
  'A brass steam whistle toot, then a quick rising three-note banjo and glockenspiel run, punchy, exciting.',
  'A cork pop and a quick rising banjo roll ending on a fiddle double stop, punchy.'
], { maxDur: 1.2, tonal: true, cap: 1 });
ev('jug_open', 'win', 3, 1.0, [
  'A big cork yanked out of a heavy stoneware jug with a fat pop and a round airy "fwoomp" from the jug mouth, close-up.',
  'A huge cork popping out of a clay jug with a loud round pop and a deep blown "fwoomp", close-up, funny.'
], { maxDur: 1.0, cap: 1 });
ev('topup', 'win', 3, 1.2, [
  'Liquid glugging fast into a thick glass jar, filling up with rising gurgle, then a warm bell ding when it is full, close-up.',
  'A jar being filled to the brim with rising glug-glug-glug notes, a thick glass knock and a happy desk bell ding, close-up.'
], { maxDur: 1.3, cap: 1, body: 0.4 });

// ---------------------------------------------------------------- totals and big wins
ev('total_screen', 'big', 3, 2.5, [
  'A final rousing bluegrass chord with banjo, fiddle, harmonica and upright bass ringing out, with a happy steam whistle toot.',
  'A triumphant closing jug band hit with a strummed banjo chord, washboard roll, jug bass and a brass chord ringing out.'
], { maxDur: 2.8, tonal: true });
ev('bigwin_1', 'big', 3, 3.0, [
  'A short punchy bluegrass fanfare: fast banjo roll, fiddle and washboard hitting three bold chords, cheerful and fun.'
], { maxDur: 3.2, tonal: true, duck: [3, 0.5] });
ev('bigwin_2', 'big', 3, 3.0, [
  'A bigger jug band fanfare rising in pitch with banjo, fiddle, harmonica, blown jug and a brass section, exciting.'
], { maxDur: 3.2, tonal: true, duck: [3, 0.45], body: 1.0 });
ev('bigwin_3', 'big', 3, 4.0, [
  'A huge triumphant hoedown fanfare with racing banjo rolls, a screaming fiddle, washboard crash, booming jug, brass section and a steam whistle, grand.'
], { maxDur: 4.2, tonal: true, duck: [4, 0.4], body: 1.2 });
ev('bigwin_max', 'big', 3, 4.5, [
  'The ultimate jackpot celebration: a massive jug band and brass fanfare climbing to a giant final chord, with banjo, fiddle, harmonica, steam whistles blowing and corks popping.'
], { maxDur: 4.7, tonal: true, duck: [4.5, 0.35], body: 1.4 });

const P = {
  meta: {
    note: 'Alligator Distillery (BunsGame game 15, BG45) game sound pack. World: night swamp moonshine distillery, riveted copper pot still with pressure gauge and lifting lid, straw-hat alligator moonshiner (wordless), jug-band bluegrass, frogs, fireflies, glass jars, cork, brass steam whistle. No continuous hiss. Tools: studio-kit/kits/ses/araclar (ses-uret.js -> ses-master.py -> ses-denetim.py). Generated by build-istem.js; edit that file, not this one. UI events (ui_*) come from the BunsGame kit (game/ui/ses) and are not listed here.',
    pack: 'alligator-distillery', brand: 'buns', model: 'eleven_text_to_sound_v2', pi: 0.6, formats: ['webm', 'mp3'],
    mix: { buses: { music: 0.69 } },
    suffix: {
      reel: 'Real foley recording, clear and present, close microphone, dry, no reverb, no music, no voice, no hiss, no background noise.',
      land: 'Real foley recording, clear and present, close microphone, very short, dry, no reverb, no music, no voice, no hiss, no background noise.',
      win: 'Clear and full close-up recording, punchy, short, dry, no reverb, no speech, no hiss, no background noise.',
      multiplier: 'Clear and full close-up recording, punchy, short, dry, no reverb, no speech, no hiss, no background noise.',
      voice: 'Wordless cartoon creature voice, no words, no speech, clear, close microphone, dry, no music, no background noise.',
      big: 'Punchy and full, clear mix, tight ending, no vocals, no speech, no hiss.',
      loop: 'Seamless loop, steady level from start to end, no fade in, no fade out, no hiss, no noise.'
    },
    character: {
      reel: { centroid: [150, 6000], maxHigh: 0.45, maxSub: 0.6 },
      land: { centroid: [180, 6000], maxHigh: 0.45, maxSub: 0.5 },
      win: { centroid: [200, 6500], maxHigh: 0.5, maxSub: 0.5 },
      multiplier: { centroid: [180, 6000], maxHigh: 0.45, maxSub: 0.55 },
      voice: { centroid: [150, 5000], maxHigh: 0.3, maxSub: 0.4 },
      big: { centroid: [150, 6000], maxHigh: 0.4, maxSub: 0.6 }
    }
  },
  events: E,
  music: {
    // 96 BPM: one 4/4 bar = 2.5 s, 12 bars = 30 s. 138 BPM: one bar = 1.739 s, 14 bars = 24.35 s.
    base: { t: 'Slow warm swamp bluegrass instrumental at 96 BPM in G major: fingerpicked banjo, washboard rhythm, walking upright bass and a lazy harmonica melody, relaxed back-porch night on the bayou, cheerful and cosy. Steady groove from the first beat to the last, no intro, no outro, no breakdown, the same instrumentation throughout so it loops seamlessly.', ms: 32000, bpm: 96, beats: 4, maxLoop: 30.5, db: -18 },
    bonus: { t: 'Fast driving jug band bluegrass instrumental at 138 BPM in G major: rolling three-finger banjo, a wild fiddle, washboard and spoons, a bouncing blown jug bass and upright bass, hoedown energy, exciting and joyful. Steady groove from the first beat to the last, no intro, no outro, no breakdown, the same instrumentation throughout so it loops seamlessly.', ms: 26000, bpm: 138, beats: 4, maxLoop: 24.5, db: -18 },
    // the hidden bonus plays the bonus track (Ses.muzik('gizli') -> 'hidden' -> alias 'bonus'); never generated
    hidden: { alias: 'bonus' }
  }
};

// ---------------------------------------------------------------- round 2 (4 Dec 2026): new wording for the 21 takes the master rejected
// in round 1 (art/ses/master-1.out). Knocks "set down" came back faint (peak -38..-51 dBFS): now "banged / slammed / struck hard,
// loud". Blown jug notes came back under 150 Hz: the jug is now a cork pop + a middle-pitch toot. Brass gauge ticks came back at
// 6-9 kHz: now wooden ratchet / gear knocks. Popcorn is spiky by nature: win_corn is marked peaky (the two rejected takes were 3.7 dB
// short of the level after limiting, the gate is 3.5 dB) and its raw takes were moved back from ham/ret instead of paying again.
const R2 = {
  col_stop: {
    1: 'A heavy stoneware jug banged down hard on a thick wooden table: one loud, full, round knock, close-up.',
    2: 'A thick glass jar full of moonshine slammed down on a wooden bar counter: one loud round thunk with a short glassy ring, close-up.',
    4: 'A wooden mallet striking the top of a thick wooden barrel once: one loud, full, round knock, close-up.',
    5: 'A full clay crock dropped from a short height onto wooden planks: one loud, round, hollow knock, close-up.'
  },
  land_high: { 2: 'A heavy glass jug of moonshine banged down on a wooden table: one loud full knock with a warm ringing tail, close-up.' },
  cluster_mark: {
    2: 'A wooden mallet hitting a copper cooking pot hard: one loud round bong that rings briefly, close-up.',
    3: 'A big metal ladle struck once hard against a copper kettle: one loud, warm, ringing tong, close-up.'
  },
  count_end: { 2: 'A cheerful banjo chord strummed hard once, ending with a warm hand bell ding, close-up, satisfying.' },
  win_low_1: { 3: 'A quick happy three-note banjo pluck going up, with a spoon tap on a washboard, mid-range, close-up.' },
  win_jug: {
    2: 'A cork popping out of a jug with a loud pop, then a cheerful kazoo-like toot in a middle pitch, close-up, funny.',
    3: 'A loud cork pop and a quick glug-glug as moonshine is poured into a tin cup, close-up, cheerful.'
  },
  win_pipe: {
    2: 'A heavy copper pipe hit hard with a steel hammer: one loud, warm, ringing clang, close-up.',
    3: 'A big copper pipe chime struck hard with a wooden mallet: one loud round ringing gong tone, close-up.'
  },
  mult_hit: { 1: 'A heavy brass stamp slammed onto a wooden counter with a loud full knock, followed by a warm brass bell ding, close-up, punchy, mid-range.' },
  gauge_tick: {
    1: 'A wooden ratchet turned by one notch: one short round wooden clack, close-up, loud.',
    2: 'A heavy wooden gear wheel clacking forward by one tooth: one short full knock, close-up, loud.',
    3: 'A brass dial knob on a wooden panel turned one step with a solid round clunk, close-up, loud.'
  },
  slam_stop: { 3: 'Two thick glass jars of moonshine knocked down on a wooden bar one right after the other: a fast loud double knock with a short glassy ring, close-up.' },
  jug_open: {
    1: 'A big cork yanked out of a stoneware jug with a loud wet pop, then a cheerful rising "whoop" blown on the jug, close-up, funny.',
    2: 'A huge cork popping out of a bottle with a loud round pop and a short happy slide whistle going up, close-up.'
  },
  topup: { 2: 'Water poured fast into a big glass jar, the glugging rising in pitch as it fills, then a loud hand bell ding, close-up.' }
};
for (const [name, takes] of Object.entries(R2))
  for (const [k, text] of Object.entries(takes)) {
    const e = E[name];
    if (!e || +k > e.n) throw new Error('round 2: no take ' + name + ' #' + k);
    e.t[+k - 1] = text;
  }
E.win_corn.peaky = true;

// ---------------------------------------------------------------- round 3 (4 Dec 2026): the takes still missing after round 2
// (art/ses/master-2.out). Short knocks keep coming back near silent, so the events that still lack takes get extra candidates
// (README section 3.4: n raised for spare candidates); the wording copies the takes that did pass (mallet on a copper pot, jar on wood).
const R3 = {
  cluster_mark: {
    2: 'A wooden mallet striking a big copper cooking pot once: one loud round bong with body, close-up.',
    3: 'A rubber mallet hitting a thick copper boiler hard: one loud, warm, round bong, close-up.',
    4: 'A wooden spoon banging once on a big copper kettle: one loud hollow round tong, close-up.',
    5: 'A heavy copper pot lid struck once with a wooden mallet: one loud, round, ringing bong, close-up.'
  },
  land_high: {
    2: 'A heavy thick glass jar full of liquid slammed down on a wooden counter: one loud full knock with a warm ringing tail, close-up.',
    4: 'A big stoneware crock slammed down on a wooden floor: one loud, full, hollow knock with a short ring, close-up.'
  },
  gauge_tick: {
    1: 'A heavy wooden ratchet wheel clacking forward by one notch: one short loud round knock, close-up.',
    4: 'A thick wooden peg snapped into a wooden board: one short loud round tock, close-up.'
  },
  mult_hit: { 1: 'A heavy rubber stamp thumped down hard on a wooden desk, then a warm brass hand bell ding, close-up, punchy, mid-range.' },
  win_jug: {
    2: 'A cork popping out of a stoneware jug with a loud pop, then a short cheerful harmonica chord, close-up, funny.',
    3: 'A loud cork pop from a moonshine jug, then a quick happy banjo pluck of two notes, close-up.'
  },
  win_pipe: { 2: 'A copper pipe struck hard with a steel wrench: one loud warm ringing clang, close-up, mid-range.' }
};
for (const [name, takes] of Object.entries(R3))
  for (const [k, text] of Object.entries(takes)) {
    const e = E[name];
    if (+k > e.n) { while (e.t.length < +k) e.t.push(text); e.n = e.t.length; }
    e.t[+k - 1] = text;
  }

// ---------------------------------------------------------------- round 4 (4 Dec 2026): cluster_mark still had 1 take (8 of 9 candidates
// came back near silent, peak -31..-49 dBFS). The last 40 credits of the 2,700 cap buy 8 more candidates (takes 2-9) with louder,
// more resonant objects (bell, gong, steel drum, cast iron pan) instead of a plain tap on a copper pot.
E.cluster_mark.t = [E.cluster_mark.t[0],
  'A large copper bell struck once with a wooden mallet: one loud, warm, round bong, close-up.',
  'A big brass gong tapped once with a padded mallet: one loud short round bong, close-up.',
  'A cast iron frying pan hit once with a wooden spoon: one loud round bong, close-up.',
  'A thick copper bowl struck hard with a wooden stick: one loud warm ringing tong, close-up.',
  'A steel drum note hit once hard: one loud round warm bong, close-up.',
  'A wooden mallet hitting a large copper still once, hard: one loud round metallic bong with body, close-up.',
  'A big brass bell rung once with a hard strike: one loud, round, warm ding-bong, close-up.',
  'A heavy copper kettle struck with an iron ladle: one loud ringing round clang, close-up.'];
E.cluster_mark.n = E.cluster_mark.t.length;

// ---------------------------------------------------------------- audit fixes (4 Dec 2026, no credits left: levels only, nothing generated)
// col_stop: take 3 (raw col_stop_5) cannot get louder than -24.8 dB (peak bound after 6 dB of limiting) and the takes differed 5.3 dB
// (red). The column stop plays up to 7 times a spin, so the whole event goes to -22 dB instead of losing a take.
// win_corn (popcorn, peaky) and mult_hit: two takes peak-bound at -17.3 / -19.3 dB, so the event levels come down to -15 / -17 dB.
// cluster_mark raw take 2 (copper bell) measured as a pure tone (beep): moved to ham/ret, the event keeps 4 takes.
Object.assign(E.col_stop, { db: -22 });
Object.assign(E.win_corn, { db: -15 });
Object.assign(E.mult_hit, { db: -17 });

fs.writeFileSync(path.join(__dirname, 'istem.json'), JSON.stringify(P, null, 1) + '\n');
const takes = Object.values(E).reduce((a, e) => a + e.n, 0), secs = Object.values(E).reduce((a, e) => a + e.n * e.s, 0);
console.log(Object.keys(E).length + ' events, ' + takes + ' takes, ' + secs.toFixed(1) + ' s (~' + Math.round(secs * 10) + ' credits)');
