// Builds istem.json for Rat Knotwork (BG32). Kept next to the prompt file so the list can be re-read and edited as code.
// node art/ses/build-istem.js   (writes art/ses/istem.json; no network, no key)
// Wording rules learnt on Roll Model (BG7, ses/kaynak/build-istem.js rounds 2-3): no "chip / click / ping / crisp / bright / soft /
// deep / dull" words (they come back as hiss, spikes, rumble or nothing); name an object with a body and ask for a close, loud recording.
'use strict';
const fs = require('fs'), path = require('path');
const E = {};
const ev = (name, role, p, s, t, extra) => { E[name] = Object.assign({ role, p, s, n: t.length, t }, extra || {}); };

// ---------------------------------------------------------------- drop / columns / tumble (every spin)
ev('spin_start', 'reel', 1, 1.0, [
  'A heavy cast iron sewer grate lifted and rattled once in its frame, then a quick airy whoosh, close-up, lively.',
  'A quick whoosh followed by an iron drain grate rattling as it is dropped back into its frame, close-up, punchy.',
  'A cast iron grate slid fast across a stone floor with a rattle, ending in a short whoosh, close-up, full.'
], { maxDur: 0.9, cap: 1 });
ev('col_stop', 'land', 1, 0.5, [
  'A heavy cast iron skillet set down flat on a thick wooden table: one full, round thunk, close-up, loud.',
  'A rubber mallet striking a cast iron manhole cover once: one short round tunk with a little ring, close-up, loud.',
  'A cast iron weight dropped onto a wooden crate: one full knock with body, close-up, loud.',
  'A thick iron pipe cap tapped once with a wooden mallet: one short hollow tunk, close-up, loud.',
  'A cast iron pot lid set down hard on a wooden counter: one round, full knock, close-up, loud.'
], { maxDur: 0.45, cap: 6, gap: 0.03, db: -19, peaky: true });
ev('tumble_fall', 'reel', 1, 1.0, [
  'A handful of wooden blocks tumbling down a short iron chute onto a wooden floor, a quick cascade, close-up.',
  'Several small wooden boxes sliding down and stacking with a quick rattle and thump, close-up.',
  'A few rubber balls and wooden pieces dropped together bouncing on a wooden floor, a quick bouncy cascade, close-up.'
], { maxDur: 0.8, cap: 2 });
ev('cluster_mark', 'land', 1, 0.5, [
  'A heavy brass key struck once against an iron pipe: one short round tang with body, close-up, loud.',
  'A wooden spoon tapping a cast iron kettle once: one short hollow tong, close-up, loud.',
  'A small iron bell clapper knocked once against a thick brass bell: one short round ding with body, close-up.'
], { maxDur: 0.45, cap: 2, gap: 0.06, db: -19, peaky: true });
ev('pop', 'reel', 1, 1.0, [
  'A garden rake dragged across an iron drain grate with a rattling scrape, then something dropping down the drain with a hollow plunk.',
  'Claws scraping across a cast iron grate in one fast pull, followed by objects falling into a hollow pipe, close-up.',
  'An iron rake pulled over a sewer grate with a quick rattle, then a muffled splash far down the drain, close-up.'
], { maxDur: 1.0, cap: 2 });
ev('land_high', 'land', 1, 0.5, [
  'A heavy ceramic piggy bank set down on a wooden table: one full, round knock, close-up, loud.',
  'A full cloth sack of coins dropped on a wooden floor: one heavy, full thump with a short jingle, close-up, loud.',
  'A big wheel of cheese dropped on a wooden board: one full, round thud, close-up, loud.'
], { maxDur: 0.5, cap: 3, gap: 0.05, db: -19, peaky: true });
ev('count_tick', 'win', 1, 0.5, [
  'One small brass tag dropped onto a wooden counter: one short round tock, close-up, loud.',
  'A wooden bead dropped onto a wooden abacus rod: one short round tock, close-up, loud.',
  'A marble dropped into a wooden tray: one short round tock with body, close-up, loud.'
], { maxDur: 0.3, cap: 4, gap: 0.03, body: 0, onset: -14, db: -18, peaky: true, series: { scale: [0, 2, 4, 7, 9], max: 24, reset: 0.7 } });
ev('rat_join', 'multiplier', 1, 1.0, [
  'A cartoon rat squeaking a quick happy "squeak-squeak" like a rubber toy, then a thick rope pulled tight with a creak, close-up.',
  'A little cartoon rat giving one cheeky squeak, followed by a rope knot cinched tight with a short stretchy creak, close-up.',
  'A rubber squeak toy squeezed twice fast, then a heavy rope tugged taut with a creak and a thump, close-up, cartoon style.',
  'A small cartoon rat chirping a short excited squeak and a hemp rope snapping tight with a creak, close-up, funny.'
], { maxDur: 1.0, cap: 2, gap: 0.08, body: 0.15, character: { centroid: [200, 7000], maxHigh: 0.45, maxSub: 0.55 } });

// ---------------------------------------------------------------- wins
ev('win_low_1', 'win', 1, 1.0, [
  'A small cloth pouch of old copper coins dropped on a wooden table, a short happy rattle with a thud, close-up.',
  'Three wooden game pieces knocked together in the hand, a cheerful round rattle, close-up.',
  'A handful of wooden beads poured into a wooden bowl, a short warm rattle, close-up.'
], { maxDur: 0.9, body: 0.25 });
ev('win_low_2', 'win', 2, 1.0, [
  'A leather purse of old coins shaken twice and dropped on a wooden table, a full lively rattle, close-up.',
  'A good handful of wooden tokens dropped into a wooden tray, a full lively cascade, close-up.',
  'A ceramic jar of buttons tipped over onto a wooden table, a full rattling spill, close-up.'
], { maxDur: 1.1, body: 0.35 });
ev('win_low_3', 'win', 2, 1.5, [
  'A big leather bag of old coins emptied onto a wooden table, a long rich rattling cascade ending in a pile, close-up.',
  'A wooden crate of tokens poured out onto wooden boards, a heavy rich cascade, close-up.',
  'Lots of copper coins tumbling out of a cloth sack into a wooden barrel, a big full cascade, close-up.'
], { maxDur: 1.6, body: 0.45 });
ev('win_ring', 'win', 2, 1.0, [
  'A thick gold ring dropped into a brass bowl, spinning with a warm ringing hum, then one round bell chime, close-up.',
  'A heavy gold ring spun on a wooden table, wobbling down with a warm rattle, ending in a round glockenspiel note.',
  'A small brass hand bell rung once with a warm round tone and a sparkle of a music box over it, mid-range, clean.'
], { maxDur: 1.1, tonal: true, character: { centroid: [200, 8000], maxHigh: 0.6 } });
ev('win_piggy', 'win', 2, 1.0, [
  'A heavy ceramic piggy bank shaken hard, coins rattling inside its hollow belly, then a cartoon pig oink, close-up, full.',
  'Coins dropped one after another into a ceramic piggy bank, hollow round plunks filling up, then a happy cartoon snort.',
  'A full ceramic piggy bank rattled twice, coins jangling in its hollow body, close-up, warm and full.'
], { maxDur: 1.1 });
ev('win_cheese', 'win', 2, 1.0, [
  'A cartoon character taking one big chomp out of a wheel of cheese, a juicy crunch, then a few coins dropping on wood, close-up.',
  'A big hungry cartoon bite into a block of cheese with a satisfied "mmm" chew, then a short coin jingle on a wooden table.',
  'A loud munching chomp into hard cheese, then a little leather pouch of coins dropped on wood, close-up, funny.'
], { maxDur: 1.1 });
ev('win_sack', 'win', 2, 1.0, [
  'A heavy burlap sack of coins dropped on a wooden floor, splitting open with a full rattling spill, close-up.',
  'A cloth sack tipped over and coins pouring out onto wooden boards in a rich full cascade, close-up.',
  'A fat sack of coins thumped down on a wooden table, then coins sliding out with a warm rattle, close-up.'
], { maxDur: 1.1 });
ev('win_wild', 'win', 2, 1.2, [
  'A short cheeky royal fanfare on a tuba and muted trumpet, three punchy notes ending on a cymbal tap, cartoon style.',
  'A pompous little brass flourish with a tuba oompah and a snare hit, short, funny, cartoon king.',
  'A quick comic tuba and trombone "ta-da" with a brass bell ring, short and punchy.'
], { maxDur: 1.3, tonal: true });
ev('count_end', 'win', 2, 1.0, [
  'A wooden drawer slammed shut with one warm low bell ring, close-up, satisfying.',
  'An old cash register drawer shooting open with a warm bell ding and a rattle of coins, close-up.',
  'A heavy ledger book slammed shut on a wooden desk followed by a warm desk bell tone, close-up, satisfying.'
], { maxDur: 1.0, body: 0.4, cap: 1, db: -15, peaky: true });

// ---------------------------------------------------------------- the knot: brass tag multiplier
ev('tag_up_1', 'multiplier', 2, 1.0, [
  'A small brass bell struck once with a wooden mallet: one short warm ding with body, close-up.',
  'A brass name tag flicked against a thick brass bell: one short warm ring, close-up.'
], { maxDur: 0.9, cap: 2, tonal: true, body: 0.2 });
ev('tag_up_2', 'multiplier', 2, 1.0, [
  'A medium brass bell struck twice fast, a warm rising two-note ring with body, close-up.',
  'A brass tag clanged against a big brass bell with a warm rising two-tone ring, close-up, punchy.'
], { maxDur: 1.0, cap: 1, tonal: true, body: 0.35 });
ev('tag_up_3', 'multiplier', 2, 1.5, [
  'A big brass ship bell rung hard three times, a warm rich rising ring with a tuba blast under it, punchy.',
  'A large brass bell struck with a heavy mallet and a short triumphant tuba and trombone hit, rich and full.'
], { maxDur: 1.5, cap: 1, tonal: true, body: 0.6, duck: [1.0, 0.7] });
ev('mult_hit', 'multiplier', 2, 1.0, [
  'A heavy brass stamp slammed onto a wooden counter, then one warm bell ding, close-up, punchy.',
  'A brass tag hammered onto a wooden board with one full knock and a short warm ring, close-up.',
  'A rubber stamp thumped hard on a ledger with a cash register bell ring, close-up, punchy.'
], { maxDur: 1.0, cap: 2, gap: 0.08, body: 0.5 });
ev('squeak_tie', 'multiplier', 3, 1.0, [
  'A big rubber squeak toy squeezed once, then a thick rope tied into a tight knot with a stretchy creak and a thump, cartoon style.',
  'A cartoon rat squeak and a heavy rope knot yanked tight with a creak, close-up, funny.'
], { maxDur: 1.0, cap: 1, body: 0.3, character: { centroid: [200, 7000], maxHigh: 0.45, maxSub: 0.55 } });

// ---------------------------------------------------------------- the Rat King (wordless; one mouth at a time)
ev('king_grab', 'reel', 2, 1.0, [
  'Big claws scraping across a cast iron grate in one long greedy pull, with a rattle of iron, close-up.',
  'Sharp fingernails dragged slowly over a rusty iron plate, then a quick grab with a thump, close-up.',
  'A heavy paw sweeping things across an iron grate with a scraping rattle and a short drag, close-up.'
], { maxDur: 1.0, cap: 1 });
ev('king_laugh', 'voice', 2, 2.0, [
  'A fat greedy cartoon rat king laughing a gravelly wicked belly laugh "hah-hah-hah", wordless, villainous and funny.',
  'A rough, wheezy cartoon villain rat cackling with glee, a nasty gravelly laugh, wordless, comic.',
  'A big crude cartoon rat boss guffawing loudly with a snort in the middle, gravelly, wordless, funny.'
], { maxDur: 2.2 });
ev('king_snicker', 'voice', 2, 1.0, [
  'A fat cartoon rat king giving a short sly snicker "heh-heh-heh" through his teeth, gravelly, wordless.',
  'A greedy cartoon villain rat giggling a quick nasty "hee-hee" with a snort, wordless, funny.',
  'A rough cartoon rat boss chuckling smugly under his breath, a short gravelly "hm-hm-hm", wordless.'
], { maxDur: 1.0 });
ev('king_grumble', 'voice', 2, 1.0, [
  'A fat cartoon rat king grumbling an annoyed low growl "hrrmph", gravelly, wordless, funny.',
  'A grumpy cartoon villain rat snorting and muttering an unhappy "grr-hmph", wordless, comic.',
  'A crude cartoon rat boss letting out a disgusted gravelly grunt and a short sniff, wordless.'
], { maxDur: 1.0, turbo: false });
ev('king_ooh', 'voice', 2, 1.5, [
  'A fat greedy cartoon rat king going "ooooh" with rising gravelly excitement, wordless, funny.',
  'A crude cartoon villain rat gasping a long greedy "ooo-ooh?" that rises at the end, gravelly, wordless.'
], { maxDur: 1.5 });
ev('king_bite', 'land', 2, 0.5, [
  'Teeth biting down hard on a thick gold coin: one short hard tick with a little crunch, close-up, loud.',
  'A cartoon character chomping on a coin to test it: one quick crunchy bite, close-up, loud.',
  'Big front teeth clamping onto a brass token: one short tight crack, close-up, loud.'
], { maxDur: 0.5, cap: 1, db: -19, peaky: true, turbo: false });

// ---------------------------------------------------------------- scatter (manhole cover), anticipation
ev('scatter_land_1', 'land', 2, 1.0, [
  'A heavy cast iron manhole cover dropped into its frame with one round clang, then one warm tuba note, punchy.',
  'An iron manhole lid slammed down with a full clank and a single pizzicato double bass note, punchy, mid-range.'
], { maxDur: 1.0, cap: 2, tonal: true, send: 0.25 });
ev('scatter_land_2', 'land', 2, 1.0, [
  'A heavy manhole cover dropping into its frame with a round clang, then a rising two-note tuba and brass bell phrase, punchy.',
  'An iron lid clanking down twice, then a rising two-note pizzicato and vibraphone chord, warm, exciting, mid-range.'
], { maxDur: 1.1, cap: 2, tonal: true, send: 0.28 });
ev('scatter_land_3', 'land', 2, 1.2, [
  'A heavy manhole cover slammed down with a big clang, then a bright rising three-note brass and bell stab, triumphant.',
  'An iron lid crashing into its frame, then a big rising three-note tuba, trumpet and glockenspiel hit, exciting.'
], { maxDur: 1.2, cap: 1, tonal: true, send: 0.32, db: -13 });
ev('antic_loop', 'reel', 2, 4.0, [
  'A tense steady pizzicato double bass ostinato with a low tuba pulse and a ticking wood block, suspenseful cartoon heist mood, tonal.'
], { loop: true, cap: 1 });
ev('antic_miss', 'land', 2, 1.0, [
  'A comic tuba playing a short sad "wah-wah" falling note, then a soft thud on wood, cartoon style.',
  'A cartoon rubber squeak sliding down in pitch, then a short cardboard thud, close-up.'
], { maxDur: 0.9, cap: 1, onset: -24 });
ev('slam_stop', 'land', 2, 0.5, [
  'Two heavy cast iron weights slapped down on a wooden table one right after the other: a fast double knock, close-up, loud.',
  'A quick double slam of an iron grate dropping into its frame twice, close-up, loud.'
], { maxDur: 0.5, cap: 1, db: -18, peaky: true });

// ---------------------------------------------------------------- world one-shots (now and then; no ambience loop)
ev('boat_paddle', 'reel', 2, 1.5, [
  'One slow wooden oar stroke pulling through calm water in a stone tunnel, a round watery swirl and drip, close-up.',
  'A wooden rowing boat oar dipping into water and pulling once, a gentle slosh and a wooden creak of the oarlock, close-up.',
  'A small wooden boat paddle sweeping through still water once, a round gurgle and a knock on the hull, close-up.'
], { maxDur: 1.6, cap: 1, turbo: false, db: -22 });
ev('water_splash', 'land', 2, 1.0, [
  'A single big water drop falling into a puddle in a stone tunnel: one round plop with a short echoey drip after, close-up.',
  'A small stone dropped into a shallow sewer puddle: one round plunk and a little splash, close-up.',
  'Water from a pipe spilling into a puddle in one short gush and plop, close-up.'
], { maxDur: 1.0, cap: 1, turbo: false, db: -22 });

// ---------------------------------------------------------------- bonus, signatures, big wins (rare: decoded on first need)
ev('bonus_trigger', 'big', 3, 2.5, [
  'Three heavy manhole covers popping open one after another with iron clangs, bursting into a punchy swing tuba and brass fanfare with drums.',
  'An iron sewer grate flung open with a clang and a gush of water, then a triumphant hot-jazz brass and tuba intro hit with a drum fill.'
], { maxDur: 2.6, duck: [2.5, 0.5] });
ev('bonus_wipe', 'big', 3, 2.0, [
  'A big wave of water rushing through a large pipe toward the listener, a full low rush ending in a big whoosh passing by.',
  'A crowd of cartoon rats scurrying past on wooden boards with squeaks, a rising rush and a whoosh, close.'
], { maxDur: 2.0, duck: [1.6, 0.5], db: -12, character: { centroid: [150, 6500], maxHigh: 0.45, maxSub: 0.6 } });
ev('bonus_exit', 'big', 3, 1.5, [
  'A big reversed whoosh sucking away down a drain pipe, ending in a short hollow plop.',
  'A fast swoosh of water draining away down a pipe with a gurgle and a final glug.'
], { maxDur: 1.4, body: 0.3, duck: [1.0, 0.6], db: -13 });
ev('sig_race', 'big', 3, 2.5, [
  'A cartoon rat race start: a starting bell, then a frantic ragtime piano and tuba gallop with a snare roll, fast and funny.'
], { maxDur: 2.6, tonal: true });
ev('sig_court', 'big', 3, 2.5, [
  'A wooden judge gavel struck three times, then a pompous tuba and trombone fanfare, comic courtroom sting.'
], { maxDur: 2.6, tonal: true });
ev('sig_king', 'big', 3, 2.5, [
  'A grand greedy villain fanfare: a big gong, low tuba and brass chords swelling into a sinister comic royal hit with timpani.'
], { maxDur: 2.6, tonal: true });
ev('sig_squeak', 'big', 3, 2.5, [
  'A giant rubber squeak toy squeezed loudly, then a bouncy tuba and pizzicato strings sting ending on a cymbal hit, cartoon style.'
], { maxDur: 2.6, tonal: true });
ev('sig_mystery', 'big', 3, 2.5, [
  'A heavy iron sewer grate creaking open slowly, then a mysterious vibraphone and pizzicato question phrase ending on a warm bell.'
], { maxDur: 2.6, tonal: true });
ev('mystery_open', 'big', 3, 2.5, [
  'A mysterious low swirl of dripping water in a tunnel rising into a warm magical vibraphone and harp chord, with a tuba note under it.'
], { maxDur: 2.6, body: 0.4, tonal: true });
ev('retrigger', 'win', 3, 1.2, [
  'A brass ship bell struck once, then a quick rising three-note tuba and glockenspiel run, punchy.',
  'A warm desk bell tone followed by a quick rising three-note marimba and pizzicato run, punchy.'
], { maxDur: 1.2, tonal: true, cap: 1 });
ev('floor_up', 'win', 3, 1.5, [
  'A heavy sack of coins thumped onto a wooden table, then a warm rising brass chord with a bell ring, satisfying.'
], { maxDur: 1.5, cap: 1, body: 0.5 });
ev('total_screen', 'big', 3, 2.5, [
  'A final swing big band chord hit with tuba and brass that rings out, with a cheering crowd of squeaky cartoon rats.',
  'A triumphant closing hot-jazz brass and tuba chord with a cymbal swell and a rattling cascade of coins.'
], { maxDur: 2.8, tonal: true });
ev('bigwin_1', 'big', 3, 3.0, [
  'A short punchy swing brass fanfare, three bold horn hits with an oompah tuba and drums, cheeky and fun.'
], { maxDur: 3.2, tonal: true, duck: [3, 0.5] });
ev('bigwin_2', 'big', 3, 3.0, [
  'A bigger hot-jazz brass fanfare rising in pitch with trumpets, clarinet, tuba, drums and a cascade of coins, exciting.'
], { maxDur: 3.2, tonal: true, duck: [3, 0.45], body: 1.0 });
ev('bigwin_3', 'big', 3, 4.0, [
  'A huge triumphant swing big band fanfare with screaming trumpets, a booming tuba, crashing cymbals, ringing bells and a pouring cascade of coins, grand.'
], { maxDur: 4.2, tonal: true, duck: [4, 0.4], body: 1.2 });
ev('bigwin_max', 'big', 3, 4.5, [
  'The ultimate jackpot celebration: a massive brass and tuba big band fanfare climbing to a giant final chord, with a gong, bells ringing and a huge cascade of coins.'
], { maxDur: 4.7, tonal: true, duck: [4.5, 0.35], body: 1.4 });

const P = {
  meta: {
    note: 'Rat Knotwork (BunsGame game 11, BG32) game sound pack. World: sewer grate, cast iron, brass tags, the Rat King (wordless), gang rats, water, a boat. Tools: studio-kit/kits/ses/araclar (ses-uret.js -> ses-master.py -> ses-denetim.py). Generated by build-istem.js; edit that file, not this one. UI events (ui_*) come from the BunsGame kit (game/ui/ses) and are not listed here.',
    pack: 'rat-knotwork', brand: 'buns', model: 'eleven_text_to_sound_v2', pi: 0.6, formats: ['webm', 'mp3'],
    mix: { buses: { music: 0.69 } },
    suffix: {
      reel: 'Real foley recording, clear and present, close microphone, dry, no reverb, no music, no voice, no background noise.',
      land: 'Real foley recording, clear and present, close microphone, very short, dry, no reverb, no music, no voice, no background noise.',
      win: 'Clear and full close-up recording, punchy, short, dry, no reverb, no speech, no background noise.',
      multiplier: 'Clear and full close-up recording, punchy, short, dry, no reverb, no speech, no background noise.',
      voice: 'Wordless cartoon creature voice, no words, no speech, clear, close microphone, dry, no music, no background noise.',
      big: 'Punchy and full, clear mix, tight ending, no vocals, no speech.',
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
    base: { t: 'Sly sewer cabaret swing instrumental at 112 BPM in D minor: oompah tuba bass line, pizzicato strings, brushed snare and a tin can and wood block percussion, a cheeky muted trumpet and clarinet phrase now and then. Villainous, comic, dark-humoured fun. Steady groove from the first beat to the last, no intro, no outro, no breakdown, the same instrumentation throughout so it loops seamlessly.', ms: 36000, bpm: 112, beats: 4, maxLoop: 34.5, db: -18 },
    bonus: { t: 'Fast hot-jazz swing instrumental at 132 BPM in D minor: driving tuba bass, banjo, pizzicato strings, clattering tin can and wood block percussion, a wild clarinet and a punchy brass section. Frantic cartoon rat chase energy, exciting and funny. Steady groove from the first beat to the last, no intro, no outro, no breakdown, the same instrumentation throughout so it loops seamlessly.', ms: 28000, bpm: 132, beats: 4, maxLoop: 25.5, db: -18 }
    // hidden (King of the Drains): derived from the raw bonus track with ffmpeg (art/ses/ham/muzik/music_hidden.json); never generated
  }
};

// ---------------------------------------------------------------- round 2 (2 Dec 2026): a third take where the audit wants one
// kits/ses audit: a reel / land event with fewer than 3 takes is red, a frequent multiplier event yellow. The brief asked for 2 takes of
// these; a third costs ~5-15 credits each, cheaper than an exception in the gate (karar: ajan, SEF-NOTLARI.md).
const T3 = {
  scatter_land_1: 'A cast iron manhole lid dropped into its frame: one full round clank, then one warm marimba and tuba note together, punchy, mid-range.',
  scatter_land_2: 'A heavy iron lid clanking into place, then a rising two-note tuba and marimba phrase, warm, exciting, mid-range.',
  scatter_land_3: 'A manhole cover slammed shut with a big round clang, then a rising three-note brass, tuba and bell fanfare stab, exciting.',
  slam_stop: 'Two heavy wooden crates slammed down on a stone floor one right after the other: a fast full double thud, close-up, loud.',
  antic_miss: 'A cartoon trombone sliding down in a short sad "womp", then a small thud on wood, comic.',
  tag_up_1: 'A brass tag tapped once on a thick brass bowl: one short warm round ring with body, close-up.',
  tag_up_2: 'A brass bell rung twice quickly, a warm round rising two-note ring, close-up, punchy.',
  tag_up_3: 'A big brass bell struck hard with a tuba blast and a crash cymbal under it, triumphant and full.'
};
for (const [name, text] of Object.entries(T3)) { E[name].t.push(text); E[name].n = E[name].t.length; }
const R = require('./r2.js'); const R4 = R.r4; delete R.r4;
for (const [name, takes] of Object.entries(R).concat(Object.entries(R4)))
  for (const [k, text] of Object.entries(takes)) {
    const e = E[name];
    if (!e || +k > e.n) throw new Error('round 3: no take ' + name + ' #' + k);
    e.t[+k - 1] = text;
  }
Object.assign(E.win_low_1, { db: -15, peaky: true }); Object.assign(E.mult_hit, { db: -15, peaky: true }); Object.assign(E.win_low_2, { db: -15, peaky: true });
// round 4: the first antic_loop was 84 % under 150 Hz (centroid 118 Hz: a phone plays next to nothing); asked again with mid-range strings
E.antic_loop.t = ['A tense steady loop of tremolo violins and plucked pizzicato violins over a ticking wood block and a muted tuba pulse, suspenseful cartoon heist mood, mid-range, tonal.'];
fs.writeFileSync(path.join(__dirname, 'istem.json'), JSON.stringify(P, null, 1) + '\n');
const takes = Object.values(E).reduce((a, e) => a + e.n, 0), secs = Object.values(E).reduce((a, e) => a + e.n * e.s, 0);
console.log(Object.keys(E).length + ' events, ' + takes + ' takes, ' + secs.toFixed(1) + ' s');
