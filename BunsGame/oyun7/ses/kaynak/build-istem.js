// Builds istem.json for Roll Model (BG7). Kept next to the prompt file so the list can be re-read and edited as code.
// node ses/kaynak/build-istem.js   (writes ses/kaynak/istem.json; no network, no key)
'use strict';
const fs = require('fs'), path = require('path');
const E = {};
const ev = (name, role, p, s, t, extra) => { E[name] = Object.assign({ role, p, s, n: t.length, t }, extra || {}); };

// ---------------------------------------------------------------- drop / columns (every spin)
ev('spin_start', 'reel', 1, 1.0, [
  'A quick rubbery whoosh followed by a handful of clay poker chips swept off a felt table, close-up, snappy.',
  'A stack of clay casino chips riffled fast once with a short airy swish, close-up.',
  'A short elastic twang and a quick rattle of poker chips sliding across felt, close-up.',
  'A dealer sweeping poker chips across a felt table in one fast stroke, close-up, crisp.'
], { maxDur: 0.9, cap: 1 });
ev('col_stop', 'land', 1, 0.5, [
  'One clay poker chip dropped flat onto a wooden table: a single firm clack, close-up.',
  'A short stack of three poker chips set down on felt-covered wood: one tight thunk, close-up.',
  'A single thick ceramic casino chip slapped down on a card table: one firm tock, close-up.',
  'One wooden checker piece placed firmly on a wooden board: a single clear knock, close-up.',
  'A poker chip stack tapped once on a hard table top: one solid click and thud, close-up.'
], { maxDur: 0.45, cap: 6, gap: 0.03 });
ev('tumble_fall', 'reel', 1, 1.0, [
  'Five poker chips tumbling down onto a pile of chips in a fast cascade, close-up.',
  'A handful of clay chips dropping one after another onto a felt table, a quick cascade, close-up.',
  'Several casino chips sliding down and stacking with a quick rattle, close-up.',
  'A fast trickle of six plastic game tokens falling into a wooden tray, close-up.'
], { maxDur: 0.8, cap: 2 });
ev('land_high', 'land', 1, 0.5, [
  'One casino die landing on a felt table with a single short bounce, close-up.',
  'A cocktail glass set down on a bar top: one clear short glass knock, close-up.',
  'A thick roll of paper banknotes dropped on a table: one short papery thump, close-up.',
  'A glass gemstone tapped once on a marble counter: one bright short tick, close-up.'
], { maxDur: 0.5, cap: 3, gap: 0.05 });
ev('cluster_mark', 'land', 1, 0.5, [
  'A thick marker pen dragged fast across paper in one stroke, ending in a firm tap, close-up.',
  'A paint brush slapped once on a canvas: a quick wet swipe, close-up.',
  'A quick swish of a felt-tip pen drawing one fast line on cardboard, close-up.',
  'A rubber stamp pressed down on paper with a fast swipe before it: one snappy smack, close-up.'
], { maxDur: 0.45, cap: 2, gap: 0.06 });
ev('win_low_1', 'win', 1, 1.0, [
  'Three clay poker chips dropped onto a small stack, a short happy rattle, close-up.',
  'A few casino chips tossed onto a felt table, a short lively scatter, close-up.',
  'Two poker chips clacked together twice in the hand, cheerful and crisp, close-up.',
  'A small handful of game tokens poured into a palm, a short bright rattle, close-up.'
], { maxDur: 0.9, body: 0.25 });
ev('stick', 'multiplier', 1, 0.5, [
  'A wet sticky plop of a suction cup stuck onto glass with one chip click, close-up, short.',
  'A blob of putty slapped onto a ball with one poker chip tick, close-up, short.',
  'A sticky bubble gum pop and a single chip click together, close-up, short and round.',
  'A wet plunger stuck onto a smooth table: one short round plop, close-up.',
  'A ball of dough hit by one tossed poker chip that sticks: a short squishy smack with a tick, close-up.'
], { maxDur: 0.4, cap: 4, gap: 0.035, body: 0.12, series: { step: 1, max: 12, reset: 0.6 } });
ev('count_tick', 'win', 1, 0.5, [
  'A single clay poker chip dropped onto a stack of chips: one crisp click, close-up.',
  'One casino chip flicked onto another chip: a single bright tick, close-up.',
  'A single plastic token dropped into a wooden tray: one short tock, close-up.',
  'One poker chip tapped on the edge of a chip stack: a single clear click, close-up.'
], { maxDur: 0.3, cap: 4, gap: 0.03, body: 0, onset: -14, series: { scale: [0, 2, 4, 7, 9], max: 24, reset: 0.7 } });
ev('bug_snap', 'land', 1, 0.5, [
  'A single crisp finger snap, close-up.',
  'One sharp snap of the fingers, clear and close.',
  'A quick finger snap with a short click of the tongue right after, close-up.'
], { maxDur: 0.35, cap: 1, turbo: false });

// ---------------------------------------------------------------- landings (often)
ev('slam_stop', 'land', 2, 0.5, [
  'Two fast firm knocks of a chip stack on a wooden table, a quick double hit, close-up.',
  'A quick double slap of two stacks of poker chips landing on felt-covered wood, close-up.',
  'A fast flam of two wooden blocks hitting a table almost together, close-up, firm.'
], { maxDur: 0.5, cap: 1 });
ev('land_wild', 'land', 2, 1.0, [
  'A heavy brass casino token dropped on a table, ringing briefly, then a short cheeky cartoon chuckle.',
  'A large chip spun and slapped flat on a table with a short ring, then a mischievous cartoon snicker.',
  'A large brass token spinning down and settling flat on a wooden table, a quick wobble and ring, close-up.'
], { maxDur: 0.9, cap: 2, gap: 0.08 });
ev('land_nugget', 'land', 2, 0.5, [
  'A heavy gold bar dropped onto a wooden table: one weighty solid clunk, close-up.',
  'A fist-sized rock set down hard on a wooden crate: one heavy knock, close-up.',
  'A solid brass paperweight dropped on a leather desk pad: one heavy thud with a short ring, close-up.'
], { maxDur: 0.6, cap: 2, gap: 0.06 });
ev('scatter_land_1', 'land', 2, 1.0, [
  'A neon sign tube flickering on with an electric zap and one bright marimba note, short.',
  'An electric neon buzz snapping on, then a single bright vibraphone note, short and punchy.',
  'A light bulb sign switching on with a spark crackle and one bright bell-like synth note.'
], { maxDur: 1.0, cap: 2, tonal: true, send: 0.25 });
ev('scatter_land_2', 'land', 2, 1.0, [
  'A neon sign zapping on twice with electric crackle and a bright rising two-note marimba chime.',
  'Two quick electric neon flickers then a bright two-note rising vibraphone chord, punchy.',
  'A marquee sign lighting up with a double spark and a rising two-note bell synth, exciting.'
], { maxDur: 1.1, cap: 2, tonal: true, send: 0.28 });
ev('scatter_land_3', 'land', 2, 1.0, [
  'A big neon marquee sign bursting on with a loud electric zap and a bright rising three-note brass and bell stab, triumphant.',
  'Three fast electric neon flashes then a big bright rising major chord hit with bells and horns, exciting.',
  'A casino jackpot sign lighting up: an electric surge, then a bright three-note rising chime with a punchy orchestra stab.'
], { maxDur: 1.2, cap: 1, tonal: true, send: 0.32, db: -13 });

// ---------------------------------------------------------------- wins
ev('win_low_2', 'win', 2, 1.0, [
  'A dozen poker chips pushed into a pile and stacking up with a lively rattle, close-up, satisfying.',
  'A dealer cutting a tall stack of clay chips into two piles with a fast riffle, close-up.',
  'A good handful of casino chips dropped into a wooden tray, a full lively cascade, close-up.'
], { maxDur: 1.1, body: 0.35 });
ev('win_low_3', 'win', 2, 1.5, [
  'A big pile of poker chips raked in across a felt table with both arms, a long rich cascade of chips, close-up.',
  'A full rack of casino chips poured out onto a table, a heavy rich rattling cascade ending in a pile, close-up.',
  'Lots of clay chips tumbling out of a leather pouch onto a wooden table, a big full cascade, close-up.'
], { maxDur: 1.6, body: 0.45 });
// v1.1.0 (27 Nov 2026): the four high symbols are new objects (gas pump, cowboy cactus, pink Cadillac, ruby scarab)
ev('win_pump', 'win', 2, 1.0, [
  'An old metal gas pump handle clicking on, a short gurgling gush of liquid and a few coins clinking out, close-up, lively.',
  'A retro fuel pump bell dinging twice while liquid glugs fast into a metal can, close-up, bright and full.',
  'A thick liquid gushing out of a nozzle in one big splash, followed by a cascade of coins landing in a tin tray, close-up.',
  'A metal gas station bell ringing once, then a bubbling glug of thick liquid and three coins dropping into a tin cup, close-up, full and warm.'
], { maxDur: 1.1 });
ev('win_cactus', 'win', 2, 1.0, [
  'A cartoon cowboy hat whooshing up into the air, then a short twangy jaw harp boing and the hat landing with a soft pat, close-up.',
  'A quick leather whip crack followed by a playful twangy jaw harp riff, cartoon western, close-up.',
  'A short cartoon spring boing, a twangy banjo pluck and a soft felt hat landing with a pat, close-up, cheeky.'
], { maxDur: 1.1 });
ev('win_caddy', 'win', 2, 1.0, [
  'A vintage car horn honking twice and a car hydraulic suspension hopping with a hiss and a bouncy creak, close-up, playful.',
  'An old convertible car bouncing on its springs with two hydraulic pumps hissing, a short exhaust pop at the end, close-up.',
  'A classic 1950s car horn: one cheerful double honk, then a springy suspension bounce, close-up, lively.',
  'A cartoon car horn honk, a springy boing of car suspension and a short engine rev, close-up, playful and full.'
], { maxDur: 1.1 });
ev('win_scarab', 'win', 2, 1.0, [
  'A big beetle taking off with a fast buzzing wing flutter, then a bright crystal gem sparkle and one clear chime, close-up.',
  'A quick insect wing whirr rising, ending in a shimmering glassy sparkle and a bright bell note.',
  'A jeweled music box sparkle with a short fluttering wing buzz under it, rising, magical, bright and clean.',
  'A soft fluttering wing whirr followed by a warm rising glockenspiel sparkle ending on one round bell note, mid-range, clean.'
], { maxDur: 1.2, tonal: true, character: { centroid: [200, 9000], maxHigh: 0.65 } });
ev('win_wild', 'win', 2, 1.0, [
  'A big casino chip flipped in the air with a ringing spin and caught with a slap, close-up, cheeky.',
  'A cartoon slide whistle going up quickly and a bright cash register ding.',
  'A playful springy boing followed by a bright bell ding, cartoon style, short.'
], { maxDur: 1.1 });

// ---------------------------------------------------------------- the ball: stick, grow, roll, hit, burst
ev('nugget_stick', 'multiplier', 2, 1.0, [
  'A heavy gold bar clunking onto a pile of chips followed by one bright cash register bell ding, close-up.',
  'A weighty brass lump dropped into a pile of casino chips with a rich crunch and one shop bell ding.',
  'A solid heavy thunk on a leather sack of tokens, then a clear single desk bell ring, close-up.'
], { maxDur: 1.0, body: 0.6, cap: 2, gap: 0.09 });
ev('size_up_1', 'multiplier', 2, 1.0, [
  'A rubber balloon stretched quickly with a squeak, then a bright cash register ka-ching, short.',
  'A quick rubbery inflating squeak and a bright cash register bell with drawer, punchy and short.',
  'A balloon pumped up in one fast puff with a springy stretch, ending in a bright ding, cartoon style.',
  'A fast elastic stretch boing going up, then a cheerful cash register ka-ching, short.'
], { maxDur: 1.0, body: 0.4, cap: 2, onset: -30 });
ev('size_up_2', 'multiplier', 2, 1.5, [
  'A big rubber balloon stretching tight with a rising creak, then a punchy brass section stab with a cash register ka-ching.',
  'A rising rubbery inflation swell bursting into a bright big band horn hit and a bell, exciting.',
  'A tense rising stretch sound, then a loud funky brass stab with a cymbal crash, punchy.'
], { maxDur: 1.5, body: 0.8, cap: 1, onset: -30, duck: [1.2, 0.7] });
ev('size_up_3', 'multiplier', 3, 1.5, [
  'A huge straining balloon inflation rising fast into a massive triumphant brass fanfare hit with timpani and jackpot bells.',
  'A dramatic rising whoosh into an enormous orchestra hit with horns, cymbals and a shower of jackpot bell rings.',
  'A giant rubbery swell up into a huge big band brass chord blast with crash cymbal and bright bells, epic.'
], { maxDur: 1.8, body: 1.2, cap: 1, onset: -30, duck: [1.8, 0.55], db: -11 });
ev('ball_roll_s', 'reel', 2, 1.0, [
  'A small cloth bag of poker chips rolled quickly across an asphalt road, a light rattling roll, close-up.',
  'A tennis-ball-sized ball of chips rolling fast over gritty concrete, a light crunchy rattle, close-up.',
  'A small rattling ball of plastic tokens rolled quickly across a wooden floor, close-up.'
], { maxDur: 0.9, cap: 1, onset: -24 });
ev('ball_roll_m', 'reel', 2, 1.0, [
  'A heavy sack of casino chips rolled over an asphalt road, a full rolling rattle with gritty crunch, close-up.',
  'A bowling ball covered in chips rolling fast along gritty concrete, a solid roll with chip rattle, close-up.',
  'A big leather medicine ball full of tokens rolled across wooden boards, a weighty rolling rattle, close-up.'
], { maxDur: 1.0, cap: 1, onset: -24, db: -15 });
ev('ball_roll_l', 'reel', 3, 1.0, [
  'A huge boulder covered in casino chips rolling along an asphalt road, a massive thundering roll with rattling chips and gritty crunch, close-up.',
  'A giant heavy barrel full of tokens rolling fast over gravel and asphalt, a powerful thundering roll with clear crunch, close-up.',
  'An enormous stone ball rolling down a wooden bowling lane, a huge powerful rolling thunder with rattles, close-up.'
], { maxDur: 1.1, cap: 1, onset: -24, db: -14 });
ev('ball_hit', 'win', 2, 1.0, [
  'A heavy ball smashing into a hanging sign: a solid gong-like clang, rattling light bulbs and a cash register ding.',
  'A big impact on a marquee sign with a bright gong hit and a jingle of glass bulbs, punchy.',
  'A bowling ball strike into pins mixed with a bright cash register bell, punchy and full.',
  'A solid thud into a wooden signboard with a ringing bell and a quick rattle of chips, punchy.'
], { maxDur: 1.2, body: 0.7, cap: 1, onset: -14 });
ev('count_end', 'win', 2, 1.0, [
  'An old mechanical cash register drawer shooting open with a bell ding, close-up, punchy.',
  'A cash register ka-ching with the drawer sliding out and the tray rattling, close-up.',
  'A shop till drawer slammed shut with a bright bell ring, close-up, satisfying.'
], { maxDur: 1.0, body: 0.4, cap: 1 });
ev('ball_burst', 'win', 2, 1.5, [
  'A big ball of casino chips bursting apart and raining down onto a table, a rich cascade, close-up.',
  'A pinata of tokens popping open with a cascade of chips pouring out onto a wooden floor, close-up.',
  'A slot machine paying out a big rush of tokens into a tray, lively and full, close-up.'
], { maxDur: 1.4, body: 0.3, cap: 1 });
ev('ball_new', 'win', 2, 1.0, [
  'A cork pop followed by a short cheerful two-note whistle, close-up, cartoon style.',
  'A round bubble pop and a quick rising slide whistle, playful, short.',
  'A springy pop of a ball squeezed out of a tube, then a short proud whistle note, cartoon style.'
], { maxDur: 0.9, body: 0.15, cap: 1, turbo: false });

// ---------------------------------------------------------------- anticipation, world
ev('antic_loop', 'reel', 2, 4.0, [
  'A tense electric neon buzz humming steadily with a fast tight snare drum roll underneath, constant suspense.'
], { loop: true, cap: 1 });
ev('antic_miss', 'land', 2, 1.0, [
  'A neon sign fizzling out with a short electric sputter and a quick pfft, close-up.',
  'A light bulb burning out with one quick fizz and a pop, close-up.',
  'An electric buzz winding down quickly into a short deflating hiss, cartoon style, short.'
], { maxDur: 0.8, cap: 1, onset: -24 });
ev('neon_ping', 'land', 2, 0.5, [
  'A single light bulb switching on with a short electric ping, close-up.',
  'One glass light bulb tapped with a fingernail: a short bright ping, close-up.',
  'A marquee bulb popping on with a short tick and a brief buzz, close-up.',
  'A relay click and a short bright electric plink, close-up.'
], { maxDur: 0.4, cap: 3, gap: 0.04, turbo: false, db: -18 });
ev('sign_tick', 'land', 2, 0.5, [
  'A wooden road sign flipped to a new number: one firm wooden clack, close-up.',
  'A split-flap display flipping one card: a single crisp flap, close-up.',
  'A scoreboard number plate slotted into place: one firm clack, close-up.'
], { maxDur: 0.4, cap: 2, gap: 0.05 });
ev('pebble_kick', 'land', 2, 0.5, [
  'A shoe kicking one pebble that skitters across asphalt, short, close-up.',
  'A stone flicked away across a dusty road with two quick bounces, close-up.',
  'One pebble kicked along gravel with a short scuff and skitter, close-up.'
], { maxDur: 0.6, cap: 1, turbo: false, db: -18 });

// ---------------------------------------------------------------- the beetle (wordless; one mouth at a time)
ev('bug_effort', 'voice', 2, 1.0, [
  'A small cartoon creature grunting "hnngh" with effort while pushing something heavy, high-pitched and funny.',
  'A cartoon character straining with a short squeaky "hup", comedic.',
  'A cartoon bug letting out a quick strained "oof" grunt, high-pitched, funny.',
  'A little cartoon creature heaving with a short gritted-teeth "nnngh", funny.'
], { maxDur: 0.9 });
ev('bug_chirp', 'voice', 2, 1.0, [
  'A cute cartoon beetle making a short happy chirping trill, like a cricket mixed with a purr.',
  'A small cartoon insect chittering two quick curious chirps.',
  'A cartoon bug humming a short smug "mm-hm" with a chirp at the end.'
], { maxDur: 1.0, turbo: false, db: -17 });
ev('bug_whistle', 'voice', 2, 1.0, [
  'A short cool two-note wolf whistle by a cartoon character, bright and clear.',
  'A quick jaunty three-note whistled tune by a cartoon character, bright and clear.'
], { maxDur: 1.0, turbo: false, tonal: true });
ev('bug_shrug', 'voice', 2, 1.0, [
  'A small cartoon creature going "meh" with a short descending squeaky sigh.',
  'A cartoon bug making a short unimpressed "hmm" hum, high-pitched.',
  'A cartoon character blowing a short raspberry "pfft", funny.'
], { maxDur: 0.9, turbo: false, db: -17 });
ev('bug_ooh', 'voice', 2, 1.0, [
  'A small cartoon creature going "ooooh" with rising curiosity, high-pitched and excited.',
  'A cartoon bug gasping with a quick excited rising "oooh?", funny.'
], { maxDur: 1.0 });
ev('bug_cheer', 'voice', 2, 1.5, [
  'A small cartoon creature cheering "woo-hoo" with a squeaky happy laugh.',
  'A cartoon bug giggling wildly and squealing "yee-hee" with joy, high-pitched.',
  'A cartoon character bursting into a short triumphant squeaky laugh "ha-haa".'
], { maxDur: 1.5 });
ev('bug_tap', 'voice', 2, 1.0, [
  'A bright tooth-sparkle ting followed by a cheeky cartoon giggle.',
  'A short sparkling ding and a smug cartoon chuckle "heh-heh", high-pitched.',
  'A glassy twinkle ping and a quick squeaky cartoon wink giggle.'
], { maxDur: 1.0, character: { centroid: [250, 7000], maxHigh: 0.45 } });

// ---------------------------------------------------------------- bonus, signatures, big wins (rare: decoded on first need)
ev('bonus_trigger', 'big', 3, 2.5, [
  'A row of neon casino signs switching on one after another with electric zaps, then a punchy funk big band brass intro hit with drums.',
  'Marquee lights powering up in a fast rising sequence, bursting into a triumphant funky horn section fanfare with a drum fill.'
], { maxDur: 2.6, duck: [2.5, 0.5] });
ev('bonus_wipe', 'big', 3, 2.0, [
  'A huge ball rolling toward the listener, a growing roll with rattling chips, ending in a big whoosh passing by.',
  'A rising thunderous roll of a giant ball of tokens rushing past with a powerful airy whoosh.'
], { maxDur: 2.0, duck: [1.6, 0.5], db: -12 });
ev('bonus_exit', 'big', 3, 1.5, [
  'A big reversed whoosh sucking away quickly, ending in a short pop.',
  'A fast airy swoosh passing by with a rattle of chips trailing off.'
], { maxDur: 1.4, body: 0.3, duck: [1.0, 0.6], db: -13 });
ev('sig_night', 'big', 3, 2.5, [
  'A cool night-drive synth funk sting: a car engine rev, then a slick synth bass and electric piano chord hit, neon retro style.'
], { maxDur: 2.6, tonal: true });
ev('sig_suite', 'big', 3, 2.5, [
  'A luxurious big band sting: a champagne cork pop, then a swinging brass and saxophone chord hit with a cymbal.'
], { maxDur: 2.6, tonal: true });
ev('sig_mile', 'big', 3, 2.5, [
  'A golden gospel funk sting: a bright Hammond organ swell, hand claps and a joyful wordless choir "ah" chord, glorious.'
], { maxDur: 2.6, tonal: true });
ev('sig_roll', 'big', 3, 2.5, [
  'A circus snare drum roll building for two seconds, ending in a big timpani and cymbal hit.'
], { maxDur: 2.6 });
ev('mystery_open', 'big', 3, 2.5, [
  'A mysterious shimmering swirl with a spinning roulette wheel rattle, rising into a bright magical reveal chime.',
  'A playful mystery sting: a vibraphone question phrase over a spinning wheel ticking, ending with a sparkling ding.'
], { maxDur: 2.6, body: 0.4, tonal: true });
ev('steamroll', 'win', 3, 1.5, [
  'A heavy steamroller rolling over and flattening a cardboard box with a crunch, then a comic bicycle horn honk.',
  'A big road roller squashing something flat with a squeaky crush, followed by a funny cartoon boop.',
  'A heavy roller rolling over and crushing plastic cups flat, then a short comic slide whistle down.'
], { maxDur: 1.6, body: 0.6, cap: 1 });
ev('retrigger', 'win', 3, 1.0, [
  'A bright boxing ring bell struck once, then three quick rising chime notes.',
  'A hotel desk bell ding followed by a quick bright three-note rising xylophone run.',
  'A clear bell ring and a short cheerful rising three-note glockenspiel flourish.'
], { maxDur: 1.2, tonal: true, cap: 1 });
ev('total_screen', 'big', 3, 2.5, [
  'A final big band funk chord hit that rings out, with a small crowd applauding and cheering.',
  'A triumphant closing brass and organ chord with a cymbal swell and warm audience applause.'
], { maxDur: 2.8, tonal: true });
ev('bigwin_1', 'big', 3, 3.0, [
  'A short funky brass fanfare, three punchy horn hits with slap bass and drums, upbeat and cool.',
  'A punchy funk horn riff with wah guitar and a drum fill, a short celebratory sting.'
], { maxDur: 3.2, tonal: true, duck: [3, 0.5] });
ev('bigwin_2', 'big', 3, 3.0, [
  'A bigger funky big band fanfare rising in pitch with trumpets, saxophones, drums and a cascade of casino chips, exciting.',
  'A rising funk horn section fanfare with driving drums, tambourine and jackpot bells, bigger and brighter.'
], { maxDur: 3.2, tonal: true, duck: [3, 0.45], body: 1.0 });
ev('bigwin_3', 'big', 3, 4.0, [
  'A huge triumphant funk orchestra fanfare with screaming trumpets, full big band, crashing cymbals, jackpot bells and a cheering crowd, grand finale.'
], { maxDur: 4.2, tonal: true, duck: [4, 0.4], body: 1.2 });
ev('bigwin_max', 'big', 3, 4.5, [
  'The ultimate jackpot celebration: a massive brass and gospel organ fanfare climbing to a giant final chord, with fireworks, bells ringing and a roaring crowd.'
], { maxDur: 4.7, tonal: true, duck: [4.5, 0.35], body: 1.4 });
ev('drum_roll', 'reel', 3, 3.0, [
  'A tight continuous snare drum roll at a steady level, circus suspense.'
], { loop: true, cap: 1 });
ev('amb_desert', 'ambience', 2, 18.0, [
  'Night desert ambience by a distant highway: steady crickets chirping, a light breeze, far-away cars passing now and then, the electric hum of a neon sign. Calm and wide, no music.'
], { loop: true });

const P = {
  meta: {
    note: 'Roll Model (BunsGame game 7) game sound pack. World: desert highway + casino glitter, comic. Tools: studio-kit/kits/ses/araclar (ses-uret.js -> ses-master.py -> ses-denetim.py). Generated by build-istem.js; edit that file, not this one. UI events (ui_*) come from the BunsGame kit and are not listed here.',
    pack: 'roll-model', brand: 'buns', model: 'eleven_text_to_sound_v2', pi: 0.6, formats: ['webm', 'mp3'],
    // both music tracks are mastered 2 dB under the kit target (the bonus track is peak bound at about -19.8); the bus gives the 2 dB back
    mix: { buses: { music: 0.69 } },
    suffix: {
      reel: 'Real foley recording, clear and present, close microphone, dry, no reverb, no music, no voice, no background noise.',
      land: 'Real foley recording, clear and present, close microphone, very short, dry, no reverb, no music, no voice, no background noise.',
      win: 'Clear and full close-up recording, punchy, short, dry, no reverb, no speech, no background noise.',
      multiplier: 'Clear and full close-up recording, punchy, short, dry, no reverb, no speech, no background noise.',
      voice: 'Wordless cartoon creature voice, no words, no speech, clear, close microphone, dry, no music, no background noise.',
      big: 'Punchy and full, clear mix, tight ending, no vocals, no speech.',
      loop: 'Seamless loop, steady level from start to end, no fade in, no fade out.'
    },
    character: {
      reel: { centroid: [150, 6000], maxHigh: 0.45, maxSub: 0.6 },
      land: { centroid: [180, 6000], maxHigh: 0.45, maxSub: 0.5 },
      win: { centroid: [200, 6500], maxHigh: 0.5, maxSub: 0.5 },
      multiplier: { centroid: [180, 6000], maxHigh: 0.45, maxSub: 0.55 },
      voice: { centroid: [250, 5000], maxHigh: 0.3, maxSub: 0.3 },
      big: { centroid: [150, 6000], maxHigh: 0.4, maxSub: 0.6 }
    }
  },
  events: E,
  music: {
    base: { t: 'Laid-back desert funk instrumental at 96 BPM in E minor: slap bass groove, wah-wah rhythm guitar, shaker and tight dry drums, an occasional muted trumpet phrase. Cool, cheeky casino road-trip mood. Steady groove from the first beat to the last, no intro, no outro, no breakdown, the same instrumentation throughout so it loops seamlessly.', ms: 44000, bpm: 96, beats: 4, maxLoop: 41, db: -18 },
    bonus: { t: 'Driving synth-funk instrumental at 108 BPM in E minor: pumping synth bass, clavinet, bright big band brass stabs, four-on-the-floor drums with open hi-hats and hand claps. Neon night-drive casino energy, exciting. Steady groove from the first beat to the last, no intro, no outro, no breakdown, the same instrumentation throughout so it loops seamlessly.', ms: 31000, bpm: 108, beats: 4, maxLoop: 27.5, db: -18 },
    hidden: { from: 'bonus', bpm: 121.2, beats: 12, maxLoop: 24.6, db: -18, note: 'Golden Mile: derived from the raw bonus track with ffmpeg (+2 semitones, 12 % faster, brighter), ham/muzik/music_hidden.json; never generated' }
  }
};
// ---------------------------------------------------------------- round 2 (26 Nov 2026): new wording for the takes the master rejected
// Rejections of round 1 (ses/kaynak/master.log): "off brand" = centroid above 6 kHz (chips, clicks, glass pings came back as hiss),
// "too peaky" = one bare spike with no body, "too faint" = next to nothing. So: no chip / click / ping / crisp / bright words, name an
// object with a body (wood, rubber, cardboard, dough, leather), ask for a rounded knock and a clear, loud, close recording (kits/ses README §7).
const R2 = {
  spin_start: { 1: 'A quick rubbery whoosh and a wooden roulette ball rolling once around a wooden bowl, close-up, lively.',
                4: 'A short springy rubber band twang followed by a wooden drawer sliding shut, close-up, snappy.' },
  col_stop: { 1: 'A heavy wooden domino set down flat on a thick wooden table: one rounded knock with body, close-up, loud.',
              2: 'A rubber mallet tapping a wooden crate once: one round, warm thunk, close-up, loud.',
              3: 'A thick cardboard box dropped flat on a wooden floor from a short height: one full thud, close-up.',
              4: 'A wooden checker piece slammed down on a wooden board: one full, round knock with a short low body, close-up, loud.',
              5: 'A closed hardcover book dropped flat on a wooden desk: one short solid thump, close-up.' },
  tumble_fall: { 1: 'A handful of wooden dominoes tumbling down onto a wooden table in a fast cascade, close-up.',
                 2: 'A small pile of wooden building blocks toppling onto a carpet-covered table, a quick rolling cascade, close-up.',
                 3: 'Several rubber balls dropped together bouncing on a wooden floor, a quick bouncy cascade, close-up.' },
  land_high: { 1: 'A big wooden die thrown onto a wooden board: one solid knock and one small bounce, close-up, loud.',
               2: 'A heavy glass tumbler set down hard on a wooden bar top: one full, round knock, close-up, loud.',
               3: 'A thick leather wallet slapped down on a wooden table: one firm, full slap, close-up, loud.',
               4: 'A heavy glass paperweight set down on a wooden desk: one round, full knock, close-up, loud.' },
  cluster_mark: { 1: 'A rubber stamp thumped once onto a stack of paper: one full, round thump, close-up, loud.',
                  3: 'A wet paint roller slapped once onto a wall: one quick wet smack with body, close-up.',
                  4: 'A flat hand slapping a cardboard sign once: one punchy papery smack, close-up, loud.' },
  win_low_1: { 1: 'A small cloth pouch of wooden tokens dropped on a wooden table, a short happy rattle with a thud, close-up.',
               3: 'Three wooden game pieces knocked together in the hand, a cheerful round rattle, close-up.',
               4: 'A handful of wooden beads poured into a wooden bowl, a short warm rattle, close-up.' },
  stick: { 1: 'A ball of wet dough slapped onto a wooden table: one round squishy splat with body, close-up, loud.',
           2: 'A thick blob of putty thrown onto a rubber ball: one fat sticky plop, close-up, loud.',
           3: 'A big bubble gum bubble popping wetly, one fat round pop, close-up, loud.',
           4: 'A rubber plunger pressed onto a wet tabletop: one deep round suction plop, close-up, loud.' },
  count_tick: { 2: 'A wooden bead dropped onto a wooden abacus rod: one short round tock, close-up, loud.',
                3: 'A marble dropped into a wooden tray: one short round tock with body, close-up, loud.',
                4: 'A wooden ruler tapped once on a wooden desk: one short warm knock, close-up, loud.' },
  bug_snap: { 1: 'A cartoon finger snap with a round pop, loud, clear and close.',
              2: 'A loud wet tongue cluck, one round pop, close-up.',
              3: 'A cork popped out of a small bottle: one round, loud pop, close-up.' },
  slam_stop: { 2: 'Two heavy wooden dominoes slapped down on a wooden table one right after the other: a fast double knock, close-up, loud.' },
  land_wild: { 3: 'A big rubber ball bouncing once on a wooden stage and settling with a wobble, close-up, cheeky.' },
  land_nugget: { 2: 'A heavy sandbag dropped on a wooden crate: one full, deep thud with a dusty body, close-up, loud.',
                 3: 'A heavy iron weight set down on a thick wooden workbench: one full knock with a short low ring, close-up, loud.' },
  scatter_land_1: { 2: 'A warm electric hum switching on with a soft thump, then one round marimba note, punchy.' },
  scatter_land_2: { 1: 'Two warm electric hums switching on with thumps, then a rising two-note marimba chord, punchy.',
                    2: 'Two quick neon tube hums with low thumps, then a rising two-note vibraphone chord, warm, punchy.' },
  win_wild: { 1: 'A big wooden token flipped and caught with a full hand slap, followed by a short cheeky boing, close-up.' },
  nugget_stick: { 1: 'A heavy gold bar thudding into a leather sack of tokens, then one warm low bell tone, close-up.',
                  3: 'A heavy wooden mallet striking a sack of tokens, then one round warm gong tone, close-up.' },
  size_up_1: { 3: 'A balloon stretched with a rubbery squeak and a springy boing, cartoon style, ending in a round marimba note.' },
  size_up_3: { 2: 'A rising brass swell into a big orchestra hit with horns and a crash cymbal, triumphant.' },
  ball_roll_s: { 1: 'A small rubber ball rolling quickly across a wooden floor, a light rumbling roll, close-up.',
                 3: 'A wooden ball rolling fast across a wooden table, a short light rumble, close-up.' },
  ball_hit: { 2: 'A heavy ball smacking into a wooden signboard with a big full thud and a ringing gong, punchy, loud.',
              4: 'A heavy sack thrown against a wooden door: a big full thud with a short bell ring after, punchy, loud.' },
  count_end: { 1: 'A wooden drawer slammed shut with one warm low bell ring, close-up, satisfying.',
               3: 'A heavy ledger book slammed shut on a wooden desk followed by a warm desk bell tone, close-up, satisfying.' },
  ball_burst: { 2: 'A big paper pinata bursting open and wooden tokens pouring onto a wooden floor, close-up, lively.' },
  antic_miss: { 1: 'A cartoon balloon deflating in a short rubbery sputter, ending with a low plop, close-up.',
                2: 'A neon tube switching off with a dull thump and a short low electric hum fading away, close-up.',
                3: 'A comic downward slide whistle, short, ending in a soft thud.' },
  neon_ping: { 1: 'A marimba bar struck once: one short round note, close-up, clear.',
               2: 'A wooden xylophone bar struck once with a rubber mallet: one short warm note, close-up.',
               3: 'A small glass bottle tapped with a wooden stick: one short round tone with body, close-up.',
               4: 'A wooden temple block struck once: one short round tok, close-up, clear.' },
  sign_tick: { 3: 'A wooden number plate dropped into a wooden slot: one firm, full knock, close-up, loud.' },
  pebble_kick: { 2: 'A small stone kicked across a dusty wooden porch, two quick knocks, close-up, loud.',
                 3: 'A pebble flicked against a wooden fence: one knock and a short skitter on the ground, close-up, loud.' },
  bonus_wipe: { 2: 'A big rolling rumble of a heavy ball passing close by with a strong airy whoosh and a rattle of tokens, rising.' },
  mystery_open: { 1: 'A mysterious low swirl with a wooden roulette wheel spinning, rising into a warm magical marimba and harp reveal.' },
  steamroll: { 3: 'A heavy roller rumbling over cardboard boxes and squashing them flat, then a comic slide whistle down.' },
  retrigger: { 2: 'A warm desk bell tone followed by a quick rising three-note marimba run, punchy.' },
  amb_desert: { 1: 'Night desert outdoor ambience recorded close to the ground: many crickets chirping loudly and continuously nearby, a steady warm breeze, a faint low hum of a neon sign, a distant truck passing now and then. Present, full and clearly audible, no music.' }
};
for (const [name, takes] of Object.entries(R2))
  for (const [k, text] of Object.entries(takes)) {
    const e = E[name];
    if (!e || !Array.isArray(e.t) || +k > e.n) throw new Error('round 2: no take ' + name + ' #' + k);
    e.t[+k - 1] = text;
  }
E.amb_desert.s = 15;   // round 2: 18 s came back at -30 dBFS; 15 s is enough for a loop under the wind

// ---------------------------------------------------------------- round 3 (26 Nov 2026): level goals for knocks, and the last new wordings
// Round 2 showed the other side: "wooden knock, rounded, loud" came back faint or as a bare spike. A short knock is peak bound by nature;
// it cannot reach the role goal (land -15, win / multiplier -13 K-weighted over 0.2 s) under the -2 dBFS ceiling. These events are ticks
// that play many times per spin, so their goal is set lower (karar: ajan) and "peaky" keeps a knock that still lands up to ~4 dB short;
// the takes the master rejected only as "too peaky" (already paid for) are moved back from ham/ret (see NOTLAR.md, ses).
const KNOCK = { col_stop: -19, land_high: -19, cluster_mark: -19, bug_snap: -19, slam_stop: -18, land_nugget: -18, pebble_kick: -19,
                stick: -18, count_tick: -18, count_end: -15 };
for (const [name, db] of Object.entries(KNOCK)) Object.assign(E[name], { db, peaky: true });
const R3 = {
  col_stop: { 2: 'A cardboard box dropped flat on a carpet: one full papery thud, close-up, loud.',
              5: 'A leather cushion punched once with a fist: one full, short thump, close-up, loud.' },
  land_high: { 2: 'A rocks glass with ice set down hard on a wooden bar: a short ice rattle and one full knock, close-up, loud.',
               4: 'A wooden die rolled out of a hand onto a cardboard game box lid: a short rattling roll and one thud, close-up, loud.' },
  pebble_kick: { 2: 'A shoe scuffing gravel and kicking a small stone that bounces twice on asphalt, close-up, loud.' },
  ball_hit: { 2: 'A bowling ball crashing into a wooden signboard full of light bulbs: a big thud, rattling bulbs and a warm gong, punchy.',
              4: 'A heavy medicine ball slammed into a wooden barn door: a big punchy thud, a rattle of tokens and a bell ring.' },
  nugget_stick: { 1: 'A heavy gold brick dropped onto a pile of wooden tokens with a full crunch, then one warm shop bell ding.' },
  land_wild: { 3: 'A big wooden coin spun on a wooden table, wobbling down and settling, then a short cheeky cartoon chuckle.' },
  scatter_land_1: { 2: 'One warm vibraphone note with a short neon buzz under it, clear and punchy, mid-range.' },
  scatter_land_2: { 1: 'A rising two-note marimba chord with a short electric buzz under it, clear and punchy, mid-range.',
                    2: 'A rising two-note vibraphone and marimba chord with a quick neon flicker, clear, punchy, exciting, mid-range.' },
  antic_miss: { 2: 'A comic rubber squeak sliding down in pitch, then a short cardboard thud, close-up.' },
  neon_ping: { 1: 'A small kalimba tine plucked once: one short warm note, close-up, clear and loud.',
               4: 'A tongue drum struck once with a soft mallet: one short round note, clear and loud.' }
};
for (const [name, takes] of Object.entries(R3))
  for (const [k, text] of Object.entries(takes)) {
    const e = E[name];
    if (!e || !Array.isArray(e.t) || +k > e.n) throw new Error('round 3: no take ' + name + ' #' + k);
    e.t[+k - 1] = text;
  }
// round 4 (audit): pebble_kick take 3 sat 6.3 dB under the others (red: level spread); asked again in the wording of take 1, which landed.
// neon_ping takes are single notes on purpose (bulb "pinks" climbing a scale): tonal, so the engine does not detune them at random.
E.pebble_kick.t[2] = 'A sneaker kicking a small rock that skitters and rolls across dusty asphalt, short, close-up.';
E.neon_ping.tonal = true;
// round 5 (BG7 finish, 26 Nov): bug_whistle (every ball refill) and bug_ooh (every 2-BONUS tension) are frequent: a third take each,
// so the engine never alternates between two (rule: a frequent event has >= 3 takes). Only these two events are generated (named to ses-uret.js).
E.bug_whistle.n = 3; E.bug_whistle.t[2] = 'A cartoon character whistling a short cheeky rising slide, like calling a taxi, bright and clear, close-up.';
E.bug_ooh.n = 3; E.bug_ooh.t[2] = 'A tiny cartoon beetle saying a short amazed "whoa" that rises at the end, high-pitched, funny, close-up.';
fs.writeFileSync(path.join(__dirname, 'istem.json'), JSON.stringify(P, null, 1) + '\n');
const takes = Object.values(E).reduce((a, e) => a + e.n, 0), secs = Object.values(E).reduce((a, e) => a + e.n * e.s, 0);
console.log(Object.keys(E).length + ' events, ' + takes + ' takes, ' + secs.toFixed(1) + ' s');
