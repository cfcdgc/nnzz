/* Teeter Snacks engine (AsteraBurst, Burst game, verb VEND) — the ONE source of the rules.
   - Node (math/run.js) simulates every round and writes the Stake Engine publish files.
   - The browser (game/proto.html now, the real stage later) uses it as the local stand-in RGS: given (mode, simulation id)
     it rebuilds the exact book.
   Book = { id, payoutMultiplier, events }; every amount is in 1/100 of the base bet (150 = x1.5).

   Rules
     An old snack machine at a night gas station. It has 4 shelves of 5 spirals; every spiral holds a row of the same snack
     and the front snack wears its PRICE TAG (x the base bet), printed on the glass and never hidden:
       A  GOLD ROW  x5  x8  x10 x20 x50     snacks stick almost always
       B  CANDY     x1  x2  x3  x5  x10
       C  SODA      x0.5 x1 x1.5 x2 x5
       D  CHIPS     x0.2 x0.5 x0.8 x1 x2     snacks stick rarely
     The player picks a SHELF and drops 1, 3 or 5 COINS (one base bet each). Every coin keys one spiral of that shelf
     (the keypad lights the code, e.g. C3; several coins key different spirals). The spiral turns, the snack slides to the
     edge, teeters, and then one thing happens:
       STUCK     the snack hangs behind the glass: nothing.
       DROP      it falls into the tray: the tag is paid.
       KICK      it sticks, then a sneaker kicks the machine: the snack AND the one behind it fall: 2 x the tag.
       DUMP      the spiral jams on and empties itself: 3 to 6 snacks fall: that many x the tag.
       TICKET    it falls and a GOLDEN TICKET is inside: the tag x10, x20 or x50.
     Every kick rocks the machine and the NIGHT SHIFT box on its roof teeters. Rarely it falls: the whole machine empties
     and pays x1,000, x2,000 or x5,000 the base bet. The box can fall only once in a round (after that a kick is a kick).
     The win of a round is the sum. Max win 5,000x the base bet; reaching it ends the round.
   SHAKE (special round, 60x the base bet): the sneaker kicks the machine over and over: every one of the 20 front snacks
     teeters at once; each one may fall, one spiral always dumps, and the Night Shift box may fall. Every Shake wins.
   Shelves and coin counts are separate bet modes with the same RTP; the shelf changes the values and how often snacks stick.

   Layered ids: id = layer * KATMAN_BOYU + n. Layer = what the round contains:
     0 'plain'  no Night Shift, no golden ticket
     1 'ticket' no Night Shift, at least one golden ticket          (base modes only)
     2 'night'  the Night Shift box falls
   Each layer enters the table with its EXACT natural probability; a round of a layer is an ordinary round drawn from the
   same rules, given that layer. Nothing is boosted.

   Events (contract: math/OLAYLAR.md)
     { type:'insert', shelf, coins }                         coins go in (base modes)
     { type:'key', c, shelf, slot, code, tag }               coin c keys a spiral (tag = front snack's value)
     { type:'stuck', c, shelf, slot }                        the snack hangs
     { type:'drop', c, shelf, slot, n:1, win, x }            the snack falls
     { type:'kick', c, shelf, slot, n:2, win, box, x }       sneaker kick after a stuck: two snacks fall; box = 'wobble'|'fall'
     { type:'dump', c, shelf, slot, n, win, x }              the spiral empties (n snacks)
     { type:'ticket', c, shelf, slot, g, win, x }            the snack falls with a golden ticket (win = tag * g)
     { type:'nightShift', c, pay, x }                        the roof box falls: the machine empties
     { type:'shake' }                                        Shake starts (c = -1 in its drop/dump/nightShift events)
     { type:'wincap', win }                                  max win reached (the round ends)
     { type:'finalWin', win }
   x is always the running round total after the event.                                                                   */
(function (root) {
  'use strict';

  // ---------------- tuning ----------------
  const SHELVES = {
    goldrow: { row: 0, code: 'A', label: 'GOLD ROW', tags: [500, 800, 1000, 2000, 5000], p: { drop: 0.0280, kick: 0.0060, dump: 0.0015, ticket: 0.00028 } },
    candy:   { row: 1, code: 'B', label: 'CANDY',    tags: [100, 200, 300, 500, 1000],  p: { drop: 0.1400, kick: 0.0250, dump: 0.0060, ticket: 0.00050 } },
    soda:    { row: 2, code: 'C', label: 'SODA',     tags: [50, 100, 150, 200, 500],    p: { drop: 0.3100, kick: 0.0450, dump: 0.0100, ticket: 0.00170 } },
    chips:   { row: 3, code: 'D', label: 'CHIPS',    tags: [20, 50, 80, 100, 200],      p: { drop: 0.6200, kick: 0.1200, dump: 0.0300, ticket: 0.00360 } },
  };
  const SHELF_ORDER = ['goldrow', 'candy', 'soda', 'chips'];
  const DUMP_N = { v: [3, 4, 5, 6], p: [0.40, 0.30, 0.20, 0.10] };
  const TICKET_G = { v: [10, 20, 50], p: [0.70, 0.25, 0.05] };
  const NIGHT = { v: [100000, 200000, 500000], p: [0.60, 0.30, 0.10] };   // Night Shift pays (1/100 bet)
  const Q_NIGHT = 1 / 50000;                     // per coin: the kick that knocks the roof box down
  // Shake: every front snack falls with SHAKE_FALL[shelf]; one spiral always dumps; the box falls with Q_SHAKE_NIGHT
  const SHAKE_FALL = { goldrow: 0.26, candy: 0.26, soda: 0.26, chips: 0.26 };
  const Q_SHAKE_NIGHT = 1 / 4000;

  // ---------------- configuration ----------------
  const MODES = {};
  for (const s of SHELF_ORDER) for (const k of [1, 3, 5]) MODES[s + k] = { cost: k, label: SHELVES[s].label + ' x' + k, shelf: s, coins: k };
  MODES.shake = { cost: 60, label: 'Shake The Machine', shake: true, ozel: true };
  const WINCAP = 500000;                 // 5,000x, in 1/100 of the base bet
  const KATMAN_BOYU = 10000000;

  // ---------------- deterministic random numbers ----------------
  function seedOf(mode, id) { let h = 2166136261 >>> 0; const s = 'teeter:' + mode + ':' + id; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function prng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const pickIdx = (rnd, p) => { let s = 0; for (const x of p) s += x; let x = rnd() * s, i = 0; while (i < p.length - 1 && (x >= p[i] || p[i] === 0)) { x -= p[i]; i++; } return i; };
  const pick = (rnd, D) => D.v[pickIdx(rnd, D.p)];

  // ---------------- one coin: outcome classes ----------------
  // 'night' = stuck + kick + the box falls (probability Q_NIGHT); 'kick' = stuck + kick, box wobbles
  const CLASSES = ['stuck', 'drop', 'kick', 'dump', 'ticket', 'night'];
  function coinDist(shelf) {
    const p = SHELVES[shelf].p, kick = p.kick - Q_NIGHT;
    if (kick < 0) throw new Error('kick below the Night Shift chance on ' + shelf);
    const out = { drop: p.drop, kick, dump: p.dump, ticket: p.ticket, night: Q_NIGHT };
    out.stuck = 1 - out.drop - out.kick - out.dump - out.ticket - out.night;
    return out;
  }
  // draw a class from the distribution with some classes removed (renormalised) or remapped
  function drawClass(rnd, D, without, mapNight) {
    const keys = CLASSES.filter(k => !without.includes(k)), w = keys.map(k => D[k] + (mapNight && k === 'kick' ? D.night : 0) * 1);
    if (mapNight) { const i = keys.indexOf('night'); if (i >= 0) w[i] = 0; }
    return keys[pickIdx(rnd, w)];
  }

  // ---------------- layers ----------------
  const LAYERS = {};
  function katmanlar(mode) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    if (LAYERS[mode]) return LAYERS[mode];
    const M = MODES[mode];
    let list;
    if (M.shake) list = [{ ad: 'plain', olasilik: 1 - Q_SHAKE_NIGHT }, { ad: 'night', olasilik: Q_SHAKE_NIGHT }];
    else {
      const D = coinDist(M.shelf), k = M.coins, noNight = Math.pow(1 - D.night, k);
      const pt = D.ticket / (1 - D.night);                       // ticket chance per coin given no Night Shift
      const noTicket = Math.pow(1 - pt, k);
      list = [{ ad: 'plain', olasilik: noNight * noTicket }, { ad: 'ticket', olasilik: noNight * (1 - noTicket) }, { ad: 'night', olasilik: 1 - noNight }];
    }
    list.forEach((L, i) => { L.tier = i; L.taban = i * KATMAN_BOYU; });
    return (LAYERS[mode] = list);
  }
  const katmanOf = (mode, id) => { const k = Math.floor((id - 1) / KATMAN_BOYU), L = katmanlar(mode)[k]; if (!L || !(id >= 1) || !Number.isSafeInteger(id)) throw new Error('invalid simulation id ' + id + ' for mode ' + mode); return L; };

  // index of the first coin that carries the layer's event: P(j) ∝ (1-p)^j p, j = 0..k-1
  function firstIndex(rnd, p, k) { const w = []; for (let j = 0; j < k; j++) w.push(Math.pow(1 - p, j) * p); return pickIdx(rnd, w); }
  function shuffle(rnd, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // ---------------- one round ----------------
  function playRound(mode, id) {
    const L = katmanOf(mode, id), M = MODES[mode], rnd = prng(seedOf(mode, id)), events = [];
    let x = 0, capped = false;
    const add = (e, win) => { if (capped) return; x = Math.min(WINCAP, x + win); e.x = x; events.push(e); if (x >= WINCAP) { capped = true; events.push({ type: 'wincap', win: WINCAP }); } };
    if (M.shake) {
      events.push({ type: 'shake' });
      const all = []; for (const s of SHELF_ORDER) for (let slot = 0; slot < 5; slot++) all.push([s, slot]);
      const dumpAt = Math.floor(rnd() * all.length);
      all.forEach(([s, slot], i) => {
        if (capped) return;
        const tag = SHELVES[s].tags[slot];
        if (i === dumpAt) { const n = pick(rnd, DUMP_N); add({ type: 'dump', c: -1, shelf: s, slot, n, win: n * tag }, n * tag); }
        else if (rnd() < SHAKE_FALL[s]) add({ type: 'drop', c: -1, shelf: s, slot, n: 1, win: tag }, tag);
      });
      if (L.ad === 'night' && !capped) { const pay = pick(rnd, NIGHT); add({ type: 'nightShift', c: -1, pay }, pay); }
    } else {
      const S = SHELVES[M.shelf], D = coinDist(M.shelf), k = M.coins;
      events.push({ type: 'insert', shelf: M.shelf, coins: k });
      const slots = shuffle(rnd, [0, 1, 2, 3, 4]).slice(0, k);
      // classes per coin, given the layer
      const cls = new Array(k);
      if (L.ad === 'plain') for (let c = 0; c < k; c++) cls[c] = drawClass(rnd, D, ['night', 'ticket'], false);
      else if (L.ad === 'ticket') {
        const pt = D.ticket / (1 - D.night), j = firstIndex(rnd, pt, k);
        for (let c = 0; c < k; c++) cls[c] = c < j ? drawClass(rnd, D, ['night', 'ticket'], false) : c === j ? 'ticket' : drawClass(rnd, D, ['night'], false);
      } else {
        const j = firstIndex(rnd, D.night, k);
        for (let c = 0; c < k; c++) cls[c] = c < j ? drawClass(rnd, D, ['night'], false) : c === j ? 'night' : drawClass(rnd, D, [], true);
      }
      for (let c = 0; c < k && !capped; c++) {
        const slot = slots[c], tag = S.tags[slot], base = { c, shelf: M.shelf, slot };
        events.push({ type: 'key', c, shelf: M.shelf, slot, code: S.code + (slot + 1), tag });
        const C = cls[c];
        if (C === 'stuck') events.push(Object.assign({ type: 'stuck' }, base));
        else if (C === 'drop') add(Object.assign({ type: 'drop' }, base, { n: 1, win: tag }), tag);
        else if (C === 'kick' || C === 'night') {
          events.push(Object.assign({ type: 'stuck' }, base));
          add(Object.assign({ type: 'kick' }, base, { n: 2, win: 2 * tag, box: C === 'night' ? 'fall' : 'wobble' }), 2 * tag);
          if (C === 'night' && !capped) { const pay = pick(rnd, NIGHT); add({ type: 'nightShift', c, pay }, pay); }
        } else if (C === 'dump') { const n = pick(rnd, DUMP_N); add(Object.assign({ type: 'dump' }, base, { n, win: n * tag }), n * tag); }
        else if (C === 'ticket') { const g = pick(rnd, TICKET_G); add(Object.assign({ type: 'ticket' }, base, { g, win: tag * g }), tag * g); }
      }
    }
    events.push({ type: 'finalWin', win: x });
    return { id, payoutMultiplier: x, events };
  }

  const API = { SHELVES, SHELF_ORDER, DUMP_N, TICKET_G, NIGHT, Q_NIGHT, SHAKE_FALL, Q_SHAKE_NIGHT, MODES, WINCAP, KATMAN_BOYU, CLASSES, coinDist, katmanlar, katmanOf, playRound };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.TeeterEngine = API;
})(typeof self !== 'undefined' ? self : this);
