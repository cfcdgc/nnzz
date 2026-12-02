// Builds art/ses/istem.json for Genie Loophole (BG28) sound pack. Edit this file, then: node art/ses/build-istem.js
// World: inside a giant brass oil lamp (dark purple velvet), a charming "lawyer genie" (glasses, quill, contract),
// turquoise smoke, three wish seals on the handle. Buns: dark comedy + money, cartoon warmth.
// Palette of sounds: brass bell, glass bell, velvet thud, soft magic smoke whoosh, quill scratch, seal stamp.
// No bazaar / Middle Eastern cliche (no oud, no darbuka, no snake-charmer flute).
'use strict';
const fs = require('fs'), path = require('path');
const E = {};
const ev = (name, role, p, s, n, t, extra) => { E[name] = Object.assign({ role, p, s, n, t }, extra || {}); };

ev('spin_start', 'reel', 1, 1, 3, [
  'A quick soft magical smoke whoosh rising out of a brass oil lamp spout with a light brass lid rattle, close-up, lively.',
  'A heavy brass lid lifted with a short metal scrape and a puff of air whooshing upward, close-up, snappy.',
  'A thick velvet curtain swept open fast with a quick swish and a small brass ring sliding on a rod, close-up.'
], { maxDur: 0.9, cap: 1, onset: -24 });

ev('reel_stop', 'land', 1, 0.5, 5, [
  'A wooden chess piece set down firmly on a felt-covered wooden board: one round knock and a tiny brass click, close-up, loud.',
  'A wooden block set down hard on a padded velvet table: one rounded knock with body and a small brass tick, close-up, loud.',
  'A heavy wooden domino set down flat on a thick wooden table: one rounded knock with body and a tiny brass tick, close-up, loud.',
  'A thick cardboard box dropped flat on a rug-covered wooden floor: one full papery thud, close-up, loud.',
  'A wooden drawer pushed shut firmly: one round wooden knock, close-up, loud.'
], { maxDur: 0.45, cap: 6, gap: 0.03, db: -19, peaky: true });

ev('land_high', 'land', 1, 0.5, 3, [
  'A brass candlestick set down hard on a wooden desk: one solid knock and a short bright brass ring, close-up, loud.',
  'A brass desk lamp set down hard on a wooden desk: one solid knock with a short metal ring, close-up, loud.',
  'A brass paperweight dropped on a leather blotter: one firm thump and a brief metallic shimmer, close-up, loud.'
], { maxDur: 0.6, cap: 3, gap: 0.05, db: -18, peaky: true });

ev('land_wild', 'land', 2, 1, 3, [
  'A soft puff of magical smoke followed by a bright brass bell strike, short and cheerful, close-up.',
  'A quick puff of magical smoke followed by a bright brass handbell ring, short and cheerful, close-up.',
  'A short puff of smoke followed by two bright brass bell strikes, cheerful, close-up.'
], { maxDur: 0.9, cap: 2, gap: 0.08, character: { centroid: [180, 8200], maxHigh: 0.6 } });

ev('bonus_land', 'land', 2, 1, 4, [
  'One clear glass bell struck once with a brass bell under it, ringing, bright and magical, close-up.',
  'A large brass bell struck once with a clear warm ringing tone and a glassy shimmer on top, close-up, loud.',
  'A small brass hand bell rung once with a single clear glassy ring, close-up.',
  'A glass chime and a warm brass bowl struck together once: one shimmering note, close-up.'
], { maxDur: 1.1, cap: 2, tonal: true, send: 0.25 });

// a rising swell peaks at its end: role big (the gate's late-hit rule is for answers to a press or landing); tonal, no engine body
ev('anticipation', 'big', 2, 3, 3, [
  'A rising magical tension swell: a bowed brass bowl humming upward in pitch with a slow rising shimmer of glass, building suspense for three seconds.',
  'A slowly rising pitch of a glass harmonica and a tremolo string swell building tension, suspenseful, cartoon, no drums.',
  'A brass singing bowl being rubbed faster and faster, its hum rising in pitch and getting louder, building suspense.'
], { maxDur: 3.0, cap: 1, onset: -40, turbo: false, tonal: true, body: 0, db: -15 });

ev('anticipation_end', 'land', 2, 1, 3, [
  'A single firm wooden knock on a desk with a short brass bell tap, close-up, loud.',
  'A brass lamp lid set down firmly: one clear metallic clunk with a short ring, close-up, loud.',
  'A short cartoon slide whistle going down ending in a wooden knock, close-up, loud.'
], { maxDur: 0.8, cap: 1, onset: -24 });

ev('smoke_ribbon', 'reel', 1, 1, 4, [
  'A single soft magical smoke wisp gliding past, a smooth airy swoop with a faint glass shimmer, short, close-up.',
  'A quick airy swoosh of a silk scarf swung past the microphone with a light shimmer, short, close-up.',
  'A short airy whoosh of turquoise smoke curling through the air with a tiny chime twinkle at the end.',
  'A smooth rising fabric swish like a silk scarf pulled through the air, with a faint magical shimmer.'
], { maxDur: 1.0, cap: 2, gap: 0.08, onset: -30, db: -19 });

ev('win_small', 'win', 1, 1, 3, [
  'A short cheerful brass bell jingle of three rising notes, cartoon, warm, close-up.',
  'Two bright glass bell notes going up with a soft wooden knock under them, playful, close-up.',
  'A quick warm vibraphone and brass bell flourish of three notes, cartoon, cheerful.'
], { maxDur: 0.9, body: 0.25, tonal: true });

ev('win_mid', 'win', 2, 1.5, 3, [
  'A cheerful cartoon fanfare: brass bells and a celesta playing a quick rising arpeggio, warm and bright.',
  'A playful pizzicato string run up ending on a bright brass bell hit, cartoon, cheerful.',
  'A cheerful short xylophone and brass horn flourish going up, cartoon, warm, punchy.'
], { maxDur: 1.5, body: 0.4, tonal: true });

ev('win_big', 'win', 2, 2, 3, [
  'A big cartoon win flourish: brass section stab, rising glass bells and a cymbal swell, triumphant and cheeky.',
  'A jazzy big band brass hit followed by a sparkling celesta run going up, celebratory, cartoon.',
  'A triumphant tuba and trumpet flourish with tubular bells ringing, cheeky cartoon celebration.'
], { maxDur: 2.0, body: 0.6, tonal: true });

ev('seal_light', 'multiplier', 2, 1, 4, [
  'A match striking and a flame flaring up with a full round whoosh and a warm vibraphone note, close-up, loud.',
  'A big candle flame flaring up with a round soft fwoomp and a mellow glass bowl tone, close-up, loud.',
  'A torch catching fire with a round whoomp and a short brass bell note, close-up, punchy.',
  'A torch lighting with a warm fwoomp and a short marimba note, close-up, clear.'
], { maxDur: 1.0, cap: 2, gap: 0.06 });

ev('mult_apply', 'multiplier', 2, 1, 3, [
  'A thick rubber stamp pressed hard onto a stack of paper on a wooden desk: one full, firm thump with body, close-up, loud.',
  'A notary seal press clamped down on thick paper: a solid mechanical crunch and thump, close-up, loud.',
  'A heavy wax seal stamp pressed hard onto a parchment on a wooden table: one full thump and a little brass jingle, close-up, loud.'
], { maxDur: 0.9, cap: 2, gap: 0.08, body: 0.4, peaky: true });

ev('genie_snap', 'land', 2, 1, 3, [
  'A loud finger snap followed by a short warm vibraphone shimmer, close-up.',
  'A finger snap followed by a round warm magic poof of smoke, close-up, loud.',
  'A loud crisp finger snap with a quick bright sparkle shimmer after it, close-up.'
], { maxDur: 0.9, cap: 1, turbo: false, peaky: true, db: -17, character: { centroid: [180, 9000], maxHigh: 0.6 } });

ev('count_loop', 'reel', 2, 4, 1, [
  'A steady, even, quick rhythm of warm wooden marimba and woodblock ticks, like counting a pile of tokens on a velvet desk, with a soft low pizzicato pulse, continuous, mellow.'
], { loop: true, cap: 1, db: -19 });

ev('count_end', 'win', 2, 1, 3, [
  'A wooden cash register drawer slamming shut with a warm brass bell ding, close-up, loud.',
  'A brass desk bell dinged once and a ledger closed with a papery clap, close-up, loud.',
  'A cash register drawer opening with a ring of its brass bell and a wooden knock, close-up, loud.'
], { maxDur: 1.0, body: 0.4, cap: 1, db: -15, peaky: true, character: { centroid: [200, 8000], maxHigh: 0.55 } });

ev('tier_up', 'big', 3, 2, 3, [
  'A big cartoon brass fanfare stab rising up a step, with a crash cymbal and glass bells, triumphant.',
  'A rising orchestral swell ending in a bright brass and tubular bell hit, cheeky, celebratory.',
  'A jazzy big band brass shout chord going up with a timpani roll hit, cartoon, celebratory.'
], { maxDur: 2.2, duck: [2, 0.55], tonal: true });

ev('max_win', 'big', 3, 4, 2, [
  'A huge cartoon orchestral finale: brass fanfare, timpani rolls, crash cymbals and ringing tubular bells, triumphant and cheeky, ending on a big held chord.',
  'An epic jazzy big band finale with a full brass shout, tubular bells and glass chimes cascading, celebratory, ending on a big held chord.'
], { maxDur: 4.2, duck: [4, 0.4], tonal: true, body: 1.4 });

ev('bonus_trigger', 'big', 3, 2.5, 2, [
  'A magical brass lamp rumbling to life: a rising glass shimmer, a big smoke whoosh and a bright brass gong hit, exciting, cartoon.',
  'Three bright glass bell strikes in a row rising in pitch, then a big puff of magic smoke and a brass fanfare stab, exciting.'
], { maxDur: 2.6, duck: [2.5, 0.5] });

ev('bonus_card', 'big', 3, 2, 2, [
  'A parchment scroll unrolling with a paper flutter followed by a playful pizzicato and brass bell flourish, cartoon.',
  'A thick contract slapped down on a desk followed by a cheerful celesta and brass bell arpeggio, cartoon.'
], { maxDur: 2.2, tonal: true });

ev('total_card', 'big', 3, 2.5, 2, [
  'A cheerful cartoon jazz finale: a short brass band chord, a cash register bell and a bright glass chime, satisfied.',
  'A playful pizzicato and muted trumpet ending flourish with a heavy stamp thump and a bell ring, cartoon, satisfied.'
], { maxDur: 2.6, tonal: true });

ev('transition_in', 'big', 3, 2, 2, [
  'A big puff of magical smoke bursting out with a bright airy whoosh, then a brass lamp lid clanging shut, cartoon.',
  'A large velvet curtain swooshing closed with a huge smoke puff and a heavy brass lid thunk, cartoon.'
], { maxDur: 2.0, duck: [1.6, 0.5] });

ev('transition_out', 'big', 3, 1.5, 2, [
  'A brass lamp lid popping open with a cork pop and a long airy swirl of smoke whooshing out, cartoon, full.',
  'A reverse magic smoke whoosh sucked back into a bottle ending in a cork pop, cartoon.'
], { maxDur: 1.5, body: 0.3, duck: [1, 0.6] });

ev('retrigger', 'win', 3, 1, 3, [
  'Three quick marimba notes rising in pitch with a puff of smoke, cheerful, warm.',
  'A bright brass bell jingle and a short magic sparkle swirl going up, cheerful.',
  'A celesta run up ending on a ringing brass bell, cartoon, exciting.'
], { maxDur: 1.2, tonal: true, cap: 1 });

ev('seal_double', 'multiplier', 3, 1, 3, [
  'Two quick wax seal stamps thumped onto paper one after another with a rising glass bell ding, close-up.',
  'A flame flaring up twice with two round whoomps and a warm brass horn note going up, close-up.',
  'A double brass stamp press: two firm thumps and a sparkling chime rising, close-up.'
], { maxDur: 1.0, cap: 1, body: 0.4 });

ev('contract_sign', 'win', 3, 1.5, 3, [
  'A feather quill pen scratching a quick signature on thick paper, then a heavy rubber stamp thump, close-up.',
  'A quill pen scribbling a fast flourish on parchment followed by a wax seal stamp pressed down, close-up.',
  'A fountain pen signing a contract with a quick scratchy flourish and a firm notary stamp, close-up.'
], { maxDur: 1.5, onset: -30, body: 0.2, cap: 1 });

ev('wish_grant', 'big', 3, 2.5, 2, [
  'Three flames igniting one after another with round whoomps, each with a rising glass bell, then a big brass chord swell, magical, triumphant.',
  'Three bright brass bell strikes rising quickly, a burst of magical sparkle and a triumphant cartoon brass chord.'
], { maxDur: 2.6, duck: [2.5, 0.5], tonal: true });

// a distant fly-by fades in: role voice (no late-hit rule, no body layer); nothing else in the pack uses the voice group
ev('carpet_pass', 'voice', 3, 1.5, 3, [
  'A rug flapping in the wind passing by in the distance, a short fabric flutter that fades in and out.',
  'A heavy cloth fluttering past from left to right far away, short airy flapping, fading.',
  'A distant flag flapping briefly as it passes by, short fabric flutter, fading out.'
], { maxDur: 1.5, cap: 1, onset: -40, db: -24, turbo: false });

ev('amb_lamp', 'ambience', 2, 15, 1, [
  'Close-up recording of a small oil lamp flame burning indoors: gentle crackling and small soft pops of a burning wick, with a faint warm room tone underneath. Present and clearly audible, mellow, no hiss, no wind, no music.'
], { loop: true });

const out = {
  meta: {
    note: 'Genie Loophole (BunsGame game 9, BG28) game sound pack. World: inside a giant brass oil lamp, a lawyer genie, turquoise smoke, three wish seals. Tools: studio-kit/kits/ses/araclar. Generated by build-istem.js; edit that file, not this one. UI events (ui_*) come from the BunsGame kit and are not listed here.',
    pack: 'genie-loophole',
    brand: 'buns',
    model: 'eleven_text_to_sound_v2',
    pi: 0.6,
    formats: ['webm', 'mp3'],
    // music is mastered 2 dB under the kit target (-18); the bus gives the 2 dB back (as Roll Model, BG7)
    mix: { buses: { music: 0.69 } },
    suffix: {
      reel: 'Real foley recording, clear and present, close microphone, dry, no reverb, no music, no voice, no background noise.',
      land: 'Real foley recording, clear and present, close microphone, very short, dry, no reverb, no music, no voice, no background noise.',
      win: 'Clear and full close-up recording, punchy, short, dry, no reverb, no speech, no background noise.',
      multiplier: 'Clear and full close-up recording, punchy, short, dry, no reverb, no speech, no background noise.',
      big: 'Punchy and full, clear mix, tight ending, no vocals, no speech.',
      loop: 'Seamless loop, steady level from start to end, no fade in, no fade out.'
    },
    character: {
      reel: { centroid: [150, 6000], maxHigh: 0.45, maxSub: 0.6 },
      land: { centroid: [180, 6500], maxHigh: 0.5, maxSub: 0.5 },
      win: { centroid: [200, 6500], maxHigh: 0.5, maxSub: 0.5 },
      multiplier: { centroid: [180, 6000], maxHigh: 0.45, maxSub: 0.55 },
      big: { centroid: [150, 6000], maxHigh: 0.4, maxSub: 0.6 }
    }
  },
  events: E,
  music: {
    base: {
      t: 'Sly cartoon caper jazz instrumental at 92 BPM in D minor: walking upright bass, brushed drums, pizzicato strings, a sneaky muted trumpet and a celesta, a harpsichord adding a playful legal-paperwork feel. Warm, mischievous, dark-comedy lounge mood. Steady groove from the first beat to the last, no intro, no outro, no breakdown, the same instrumentation throughout so it loops seamlessly. No Middle Eastern scales, no oud, no flute.',
      ms: 40000, bpm: 92, beats: 4, maxLoop: 37, db: -18
    },
    bonus: {
      t: 'Exciting swing big band instrumental at 112 BPM in D minor: punchy brass section riffs, fast walking upright bass, driving swing drums with ride cymbal, glockenspiel and celesta sparkles, cartoon caper energy, cheeky and celebratory. Steady groove from the first beat to the last, no intro, no outro, no breakdown, the same instrumentation throughout so it loops seamlessly. No Middle Eastern scales, no oud, no flute.',
      ms: 30000, bpm: 112, beats: 4, maxLoop: 27, db: -18
    },
    hidden: { from: 'bonus', bpm: 125.72, beats: 4, maxLoop: 24.5, db: -18, note: 'Unbottled (gizli): derived from the raw bonus track with ffmpeg (+2 semitones, 12 % faster, brighter), ham/muzik/music_hidden.json; never generated. Scene calls Ses.muzik("gizli"), the engine maps it to hidden.' }
  }
};
fs.writeFileSync(path.join(__dirname, 'istem.json'), JSON.stringify(out, null, 1) + '\n');
console.log('events', Object.keys(E).length, 'takes', Object.values(E).reduce((n, e) => n + e.n, 0));
