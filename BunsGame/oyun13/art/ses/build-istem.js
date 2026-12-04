// Builds art/ses/istem.json for Hyena Overdue (BG38) sound pack. Edit this file, then: node art/ses/build-istem.js
// World: a bright daytime tow yard; the board is the bed of a red tow truck; a cackling hyena repo man in a hazard vest
// slams SEIZED stamps, pulls the lever, chains and hooks drop from the header rail and haul symbols away.
// Rule 30 (4 Dec): at most 2,700 credits; kit sounds and code synthesis first, ElevenLabs only for identity events (mascot,
// the extra-bonus tow, bonus entry, big wins, ambience) and the two music layers. No take is borrowed from another game.
// Palette of sounds: steel chain rattle, tow hook clank, winch ratchet, rubber stamp slam on paper, cardboard tag flap,
// car keys, diesel truck, coins. Buns: cartoon warmth, bright, dry, short room.
'use strict';
const fs = require('fs'), path = require('path');
const E = {};
// t = null: no ElevenLabs prompt; the takes are synthesized in code (art/ses/sentez.py -> ham/<event>[_k].wav) or the event is an alias
const ev = (name, role, p, s, n, t, extra) => { E[name] = Object.assign({ role, p, s, n }, t ? { t } : {}, extra || {}); };

ev('spin_start', 'reel', 1, 1, 3, null, Object.assign({ maxDur: 0.9, cap: 1, onset: -24 }, { sentez: true }));

ev('reel_stop', 'land', 1, 0.5, 5, null, Object.assign({ maxDur: 0.45, cap: 6, gap: 0.03, db: -19, peaky: true }, { sentez: true }));

ev('land_high', 'land', 1, 0.5, 3, null, Object.assign({ maxDur: 0.6, cap: 3, gap: 0.05, db: -18, peaky: true }, { sentez: true }));

ev('land_wild', 'land', 2, 0, 0, null, { alias: { of: 'stamp_slam', semis: -2, vol: 1 } });

ev('bonus_land', 'land', 2, 1, 4, null, Object.assign({ maxDur: 1.1, cap: 2, tonal: true, send: 0.25 }, { sentez: true }));

ev('anticipation', 'big', 2, 3, 3, null, Object.assign({ maxDur: 3.0, cap: 1, onset: -40, turbo: false, tonal: true, body: 0, db: -15 }, { sentez: true }));

ev('anticipation_end', 'land', 2, 1, 3, null, Object.assign({ maxDur: 0.8, cap: 1, onset: -24 }, { sentez: true }));

ev('win_small', 'win', 1, 1, 3, null, Object.assign({ maxDur: 0.9, body: 0.25, tonal: true }, { sentez: true }));

ev('win_mid', 'win', 2, 1.5, 3, null, Object.assign({ maxDur: 1.5, body: 0.4, tonal: true }, { sentez: true }));

ev('win_big', 'win', 2, 2, 3, [
  'A big cheerful cartoon brass fanfare of four rising notes with coins pouring into a metal tray, punchy, celebratory.',
  'A funky horn section hit climbing up with a cash register ka-ching and a cymbal splash, celebratory.',
  'A bright surf rock guitar riff rising, with a big coin shower and a car horn honk at the end, celebratory.'
], { maxDur: 2, body: 0.6, tonal: true });

ev('stamp_slam', 'land', 1, 0.5, 4, [
  'A heavy wooden gavel-like stamp handle slammed down on a thick wooden desk: one loud full thump, close-up, loud.',
  'A heavy rubber stamp pressed down hard on a cardboard tag: one punchy thud with a papery snap, close-up.',
  'A rubber stamp hitting an ink pad then paper very fast: one firm thump, close-up, loud.',
  'An office rubber stamp slammed on a thick paper notice on a metal clipboard: one hard knock, close-up.'
], { maxDur: 0.5, cap: 3, gap: 0.05, db: -17, peaky: true });

ev('tag_land', 'land', 2, 0.5, 3, null, Object.assign({ maxDur: 0.5, cap: 3, gap: 0.05 }, { sentez: true }));

ev('tag_fly', 'reel', 2, 1, 3, null, Object.assign({ maxDur: 0.7, cap: 3, gap: 0.05, onset: -30 }, { sentez: true }));

ev('tag_count', 'land', 2, 0.5, 3, null, Object.assign({ maxDur: 0.4, cap: 2, gap: 0.04, series: { step: 2, max: 12, reset: 0.9 } }, { sentez: true }));

ev('lever_pull', 'reel', 2, 1, 3, [
  'A heavy steel lever on a tow truck pulled hard: a metal ratchet clack, then a hydraulic hiss stop, close-up, punchy.',
  'A big metal hand brake lever yanked up: three fast ratchet clicks and a firm clunk, close-up.',
  'A rusty iron lever thrown with a creak and a loud metal clank at the end, close-up.'
], { maxDur: 1.0, cap: 1, onset: -26 , character: { centroid: [150, 11500], maxHigh: 0.7 } });

ev('chain_drop', 'reel', 2, 1, 3, [
  'A thick heavy iron tow chain with big links dropped onto a wooden truck bed: a short heavy clunking rattle with body, close-up.',
  'A tow chain unspooling fast off a winch drum: a rushing metal rattle with a stop, close-up.',
  'A heavy chain hoist lowering fast with a chunky ratchet and thick iron links clunking, close-up, full.'
], { maxDur: 1.0, cap: 2, gap: 0.06, onset: -28 , character: { centroid: [150, 11500], maxHigh: 0.7 } });

ev('hook_lift', 'reel', 2, 1, 3, [
  'A steel tow hook catching a box and yanking it up: one metal clank then a quick rising winch whirr, close-up.',
  'A winch hauling a load up fast: a ratcheting whirr rising in pitch with a chain rattle, close-up, cartoon.',
  'A crane hook snapping onto a crate and lifting it: a clank and a fast whoosh upward with chain jingle, close-up.'
], { maxDur: 1.0, cap: 2, gap: 0.06, onset: -28 , character: { centroid: [150, 11500], maxHigh: 0.7 } });

ev('refill_thud', 'land', 2, 0.5, 3, null, Object.assign({ maxDur: 0.5, cap: 3, gap: 0.05, peaky: true }, { sentez: true }));

ev('rate_up', 'multiplier', 2, 1, 3, null, Object.assign({ maxDur: 1.0, cap: 2, gap: 0.08, body: 0.4 }, { sentez: true }));

ev('hyena_cackle', 'voice', 2, 1.5, 3, [
  'A spotted hyena cackling laugh, a fast high giggling whoop repeated, cartoonish and mischievous, close-up, dry.',
  'A cartoon hyena character laughing a quick wheezing giggle, cheeky and gleeful, close-up, dry.',
  'A hyena giggling cackle, short bursts of high laughing barks, playful, close-up, dry.'
], { maxDur: 1.6, cap: 1, turbo: false, group: 'voice' });

ev('hyena_giggle', 'voice', 3, 1, 3, [
  'A single short hyena chuckle, two quick high giggles, cartoon, close-up, dry.',
  'A quick cheeky snicker of a cartoon hyena, very short, close-up, dry.',
  'A short wheezy hyena snort-laugh, one burst, cartoon, close-up, dry.'
], { maxDur: 1.0, cap: 1, turbo: false, group: 'voice', db: -16 });

ev('keys_jingle', 'reel', 3, 1, 3, null, { maxDur: 0.8, cap: 1, onset: -26, db: -20, sentez: true });

ev('truck_engine', 'big', 3, 2, 2, [
  'A cartoon tow truck diesel engine starting with a cough and revving up twice, a short honk at the end, punchy.',
  'A big pickup truck engine roaring to life and revving, with an air brake hiss, punchy, short.'
], { maxDur: 2.0, cap: 1, turbo: false, duck: [1.6, 0.6] });

ev('topup_cash', 'win', 3, 1, 3, null, Object.assign({ maxDur: 1.1, body: 0.3, cap: 1 }, { sentez: true }));


ev('count_loop', 'reel', 2, 4, 1, null, Object.assign({ loop: true, cap: 1, db: -19 }, { sentez: true }));

ev('count_end', 'win', 2, 1, 3, null, Object.assign({ maxDur: 1, body: 0.4, cap: 1, db: -15, peaky: true }, { sentez: true }));

ev('tier_up', 'big', 3, 2, 2, [
  'A cheerful cartoon brass fanfare hit climbing one step higher, with a car horn honk and a cymbal crash, punchy.',
  'A funky horn section stab rising up with a big snare hit and coins, punchy, celebratory.',
  'A surf rock guitar slide up and a big brass hit, celebratory, punchy.'
], { maxDur: 2.2, duck: [2, 0.55], tonal: true });

ev('max_win', 'big', 3, 4, 2, [
  'A huge celebratory cartoon brass and funk band fanfare with a cymbal roll, cash register bells and a long car horn honk, triumphant ending.',
  'A big triumphant surf rock and horn section finale with coins pouring and a final cymbal crash, celebratory.'
], { maxDur: 4.2, duck: [4, 0.4], tonal: true, body: 1.4 });

ev('bonus_trigger', 'big', 3, 2.5, 2, [
  'A tow truck siren whoop and a heavy rubber stamp slam, then a short cheerful brass hit, punchy, cartoon.',
  'Three fast rubber stamp slams on paper, then a bright cartoon horn fanfare hit, punchy.'
], { maxDur: 2.6, duck: [2.5, 0.5] });

ev('bonus_card', 'big', 3, 2, 2, [
  'A cheerful cartoon brass and funk guitar fanfare announcing something, short, punchy, tight ending.',
  'A bright surf guitar and horn flourish, playful and announcing, short, tight ending.'
], { maxDur: 2.2, tonal: true });

ev('total_card', 'big', 3, 2.5, 2, [
  'A cheerful cartoon brass fanfare finishing with a cash register ka-ching and a rubber stamp slam, celebratory.',
  'A funky horn section chord and a big rubber stamp slam on a wooden desk, warm and celebratory, tight ending.'
], { maxDur: 2.6, tonal: true });

ev('transition_in', 'big', 3, 2, 2, [
  'A tow truck roaring past from left to right with a whoosh and a chain rattle, short, punchy.',
  'A big cartoon whoosh of dust with a steel chain clatter and a metal gate slamming, punchy.'
], { maxDur: 2, duck: [1.6, 0.5] });

ev('transition_out', 'big', 3, 1.5, 2, [
  'A chain-link yard gate rolling shut on its wheels with a bright metal clank at the end, punchy.',
  'A quick reverse whoosh with a truck air brake hiss and a clunk, punchy.'
], { maxDur: 1.5, body: 0.3, duck: [1, 0.6] });

ev('retrigger', 'win', 3, 1, 3, null, Object.assign({ maxDur: 1.2, tonal: true, cap: 1 }, { sentez: true }));

ev('amb_yard', 'ambience', 2, 15, 1, [
  'Close recording of a calm sunny outdoor parking yard in the afternoon: a far away tow truck idling, occasional distant car passing, a few small birds chirping, a far metal clank now and then. Present and clearly audible, mellow, no hiss, no wind, no music, no voices.'
], { loop: true });

const out = {
  meta: {
    note: 'Hyena Overdue (BunsGame game 13, BG38) game sound pack. World: a bright tow yard, a red tow truck bed, a cackling hyena repo man, SEIZED stamps, chains and hooks. Tools: studio-kit/kits/ses/araclar. Generated by build-istem.js; edit that file, not this one. UI events (ui_*) come from the BunsGame kit and are not listed here.',
    pack: 'hyena-overdue',
    brand: 'buns',
    model: 'eleven_text_to_sound_v2',
    pi: 0.6,
    formats: ['webm', 'mp3'],
    mix: { buses: { music: 0.69 } },
    groups: { voice: { cap: 1, fade: 0.06 } },
    suffix: {
      reel: 'Real foley recording, clear and present, close microphone, dry, no reverb, no music, no voice, no background noise.',
      land: 'Real foley recording, clear and present, close microphone, very short, dry, no reverb, no music, no voice, no background noise.',
      win: 'Clear and full close-up recording, punchy, short, dry, no reverb, no speech, no background noise.',
      multiplier: 'Clear and full close-up recording, punchy, short, dry, no reverb, no speech, no background noise.',
      voice: 'Clear close-up recording, dry, no reverb, no music, no words, no background noise.',
      big: 'Punchy and full, clear mix, tight ending, no vocals, no speech.',
      loop: 'Seamless loop, steady level from start to end, no fade in, no fade out.'
    },
    character: {
      reel: { centroid: [150, 6000], maxHigh: 0.45, maxSub: 0.6 },
      land: { centroid: [180, 6500], maxHigh: 0.5, maxSub: 0.5 },
      win: { centroid: [200, 6500], maxHigh: 0.5, maxSub: 0.5 },
      multiplier: { centroid: [180, 6000], maxHigh: 0.45, maxSub: 0.55 },
      voice: { centroid: [250, 6500], maxHigh: 0.5, maxSub: 0.4 },
      big: { centroid: [150, 6000], maxHigh: 0.4, maxSub: 0.6 }
    }
  },
  events: E,
  music: {
    base: {
      t: 'Cheeky cartoon funk instrumental at 98 BPM in E minor: slap bass groove, wah-wah clavinet, tight funky drums with a cowbell, a twangy surf guitar answering with short licks, a little bari sax riff. Sunny, mischievous, sly repo-man swagger. Steady groove from the first beat to the last, no intro, no outro, no breakdown, the same instrumentation throughout so it loops seamlessly. No vocals.',
      ms: 30000, bpm: 98, beats: 4, maxLoop: 28, db: -18
    },
    bonus: {
      t: 'Fast exciting cartoon surf rock and funk instrumental at 126 BPM in E minor: driving surf guitar with spring twang, punchy horn section stabs, fast slap bass, energetic drums with tambourine, a car horn honk as an accent. Chase energy, cheeky and celebratory. Steady groove from the first beat to the last, no intro, no outro, no breakdown, the same instrumentation throughout so it loops seamlessly. No vocals.',
      ms: 24000, bpm: 126, beats: 4, maxLoop: 22, db: -18
    },
    hidden: { alias: 'bonus' }
  }
};
fs.writeFileSync(path.join(__dirname, 'istem.json'), JSON.stringify(out, null, 1) + '\n');
console.log('events', Object.keys(E).length, 'takes', Object.values(E).reduce((n, e) => n + e.n, 0));
