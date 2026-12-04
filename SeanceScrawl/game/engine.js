/* Seance Scrawl engine (AsteraWorks team, Burst game, verb ASK) — the ONE source of the rules.
   - Node (math/run.js) enumerates every book and writes the Stake Engine publish files.
   - The browser uses it as the local stand-in RGS: given (mode, simulation id) it rebuilds the exact book.
   Book = { id, payoutMultiplier, events }; every amount is in 1/100 of the base bet (250 = x2.5).

   Rules (the rules page says the same in plain words)
     A talking board lies on the table. Its face carries the digits 0-9, a MOON (the decimal point), YES, NO, GOODBYE and,
     at the top, the SEAL. The player picks which spirit to call and presses ASK. The planchette glides over the board and
     writes an ANSWER, mark by mark, on the answer slate:
       a digit      the digit is written at the end of the answer (so every new digit before the moon makes it ~10 times bigger)
       the MOON     a decimal point is written (at most one; at most one digit follows it). A moon first writes "0."
       NO           the last written mark is rubbed out
       YES          the answer is doubled (at most once, after the last digit)
       the SEAL     the board flips over: the answer is multiplied by x10 (rare, after the last digit)
       GOODBYE      the sitting ends: the answer is paid, in times the bet. No answer = no win.
     Max win 10,000x the bet; reaching it ends the round.
   Spirits (the player's choice; every spirit costs one bet and returns the same RTP; only the shape differs):
     GRANNY       answers often and softly: many moons (small decimal answers), long answers are rare.
     THE TWINS    two planchettes write two answers at once; the bigger answer is paid.
     POLTERGEIST  answers less often but loves zeros: long answers come more often.
   Midnight Sitting (special round, 80x): the clock strikes twelve, the NO corner is nailed shut and the planchette will not
     say GOODBYE before it has written at least two digits. One round. Every Midnight Sitting wins.

   Every round is decided by its book only. Books are not simulated: every possible answer is enumerated with its exact
   probability (layer probability x digit weights x YES), so the lookup table carries the exact distribution and RTP is exact.
   Each answer gets a few books that tell it differently (hesitations, a rubbed-out digit, a near GOODBYE): those are the
   same answer and share its probability equally.

   Events (contract: math/OLAYLAR.md)
     { type:'ask', spirit, tracks }                         the sitting starts (tracks = planchettes: 1, Twins 2)
     { type:'step', t, to, near, text, x }                  the planchette t moves to mark `to`
                                                            to = '0'..'9' | '.' | 'no' | 'yes' | 'seal' | 'goodbye'
                                                            near = the mark it drifted toward and trembled at first (or null);
                                                            near === to: it committed and landed there, near !== to: it veered off
                                                            text = the answer of planchette t after the step, x = its value
     { type:'wincap', win }                                 max win reached (the round ends)
     { type:'finalWin', win }                                                                                            */
(function (root) {
  'use strict';

  const CAP = 1000000;                         // 10,000x in 1/100 of the bet
  const LAYERS = ['silent', 'whisper', 'one', 'two', 'three', 'four', 'seal'];
  // books per answer, per layer (narrative variants of the same answer)
  const VARIANTS = { silent: 4000, whisper: 60, one: 12, two: 3, three: 1, four: 1, seal: 4 };

  // ---------------- tuning ----------------
  // p: layer probabilities (the `free` layer is solved so the RTP hits the target exactly; silent takes the rest)
  // first: weights of the first digit 1..9; next: weights of later digits 0..9; dec: chance of a decimal in layer one / two;
  // decw: weights of the decimal digit 1..9; whisper: weights of d in "0.d"; yes: chance of YES on a written answer.
  // drama: chances of the visible near misses (they never change the answer):
  //   hover  before a mark, the planchette drifts to GOODBYE and veers off; hold  it drifts toward the mark it then lands on;
  //   tail  at the end it drifts to a digit, then GOODBYE; byeHold  it drifts toward GOODBYE and does end;
  //   erase  after a mark it writes one extra digit that NO rubs out; tease  a silent sitting drifts to a digit/the seal first;
  //   rub    a silent sitting writes a digit that NO rubs out (rubNear: it drifted there and committed first);
  //   open   like hold, for the first mark (the opening drift lands 30-50% of the time); zero: Poltergeist's teased/extra digit is 0.
  const MODES = {
    granny: {
      cost: 1, label: 'Granny', tracks: 1, free: 'one',
      p: { whisper: 0.28, two: 0.0065, three: 0.0002, four: 0.0000025, seal: 0.00004 },
      first: [40, 25, 13, 8, 5, 3, 2, 2, 2], next: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      dec: [0.55, 0.25], decw: [3, 3, 2, 2, 3, 1, 1, 1, 1], whisper: [2, 4, 4, 3, 3, 2, 2, 1, 1], yes: 0.06,
      drama: { hover: 0.12, hold: 0.12, open: 0.17, tail: 0.16, byeHold: 0.20, erase: 0.08, tease: 0.16, rub: 0.10, rubNear: 0.5 },
    },
    twins: {
      cost: 1, label: 'The Twins', tracks: 2, free: 'one',
      p: { whisper: 0.31, two: 0.0055, three: 0.00035, four: 0.000005, seal: 0.00004 },
      first: [42, 24, 12, 8, 5, 3, 2, 2, 2], next: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      dec: [0.45, 0.2], decw: [3, 3, 2, 2, 3, 1, 1, 1, 1], whisper: [2, 4, 4, 3, 3, 2, 2, 1, 1], yes: 0.07,
      drama: { hover: 0.12, hold: 0.14, open: 0.17, tail: 0.14, byeHold: 0.11, erase: 0.06, tease: 0.13, rub: 0.08, rubNear: 0.5 },
    },
    poltergeist: {
      cost: 1, label: 'Poltergeist', tracks: 1, free: 'one', zero: true,   // zero: its extra (rubbed-out) and teased digits are often 0
      p: { whisper: 0.20, two: 0.004, three: 0.0003, four: 0.000027, seal: 0.00005 },
      first: [55, 18, 9, 6, 4, 3, 2, 2, 1], next: [4, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      dec: [0.35, 0.1], decw: [3, 3, 2, 2, 3, 1, 1, 1, 1], whisper: [1, 3, 3, 3, 3, 2, 2, 2, 2], yes: 0.09,
      drama: { hover: 0.14, hold: 0.14, open: 0.13, tail: 0.18, byeHold: 0.22, erase: 0.16, tease: 0.18, rub: 0.18, rubNear: 0.5, zero: 0.9 },
    },
    midnight: {
      cost: 80, label: 'Midnight Sitting', tracks: 1, free: 'three', fill: 'two', ozel: true, noNo: true,
      p: { silent: 0, whisper: 0, one: 0, four: 0.0016, seal: 0.004 },
      first: [30, 20, 14, 10, 8, 6, 5, 4, 3], next: [2, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      dec: [0, 0.2], decw: [3, 3, 2, 2, 3, 1, 1, 1, 1], whisper: [1, 1, 1, 1, 1, 1, 1, 1, 1], yes: 0.12,
      drama: { hover: 0.10, hold: 0.08, open: 0.08, tail: 0.20, byeHold: 0.30, erase: 0, tease: 0, rub: 0, rubNear: 0 },
    },
  };
  const TARGET_RTP = 0.9625;
  const SCALE = 1e15;                          // integer lookup weights = probability x SCALE (total ~1e15 < uint64)

  // ---------------- answers ----------------
  const norm = a => { const s = a.reduce((x, y) => x + y, 0); return a.map(x => x / s); };
  // value of an answer text in 1/100 of the bet
  function valueOf(text) {
    if (!text || text === '0.') return 0;
    const [i, d] = text.split('.');
    return (i ? +i : 0) * 100 + (d ? +d * 10 : 0);
  }
  // every answer of a layer: { text, yes, seal, q } with q = its probability given the layer
  function answersOf(mode, layer) {
    const M = MODES[mode], F = norm(M.first), Nx = norm(M.next), D = norm(M.decw), Wh = norm(M.whisper), out = [];
    const withYes = (text, q) => { if (M.yes > 0) { out.push({ text, yes: false, seal: false, q: q * (1 - M.yes) }); out.push({ text, yes: true, seal: false, q: q * M.yes }); } else out.push({ text, yes: false, seal: false, q }); };
    const ints = n => { let list = [{ s: '', q: 1 }]; for (let k = 0; k < n; k++) { const nx = []; for (const a of list) { const W = k === 0 ? F : Nx; for (let d = k === 0 ? 1 : 0; d <= 9; d++) { const w = k === 0 ? W[d - 1] : W[d]; nx.push({ s: a.s + d, q: a.q * w }); } } list = nx; } return list; };
    if (layer === 'silent') out.push({ text: '', yes: false, seal: false, q: 1 });
    else if (layer === 'whisper') for (let d = 1; d <= 9; d++) withYes('0.' + d, Wh[d - 1]);
    else if (layer === 'one' || layer === 'two') {
      const pd = M.dec[layer === 'one' ? 0 : 1];
      for (const a of ints(layer === 'one' ? 1 : 2)) {
        withYes(a.s, a.q * (1 - pd));
        if (pd > 0) for (let e = 1; e <= 9; e++) withYes(a.s + '.' + e, a.q * pd * D[e - 1]);
      }
    } else if (layer === 'three' || layer === 'four') for (const a of ints(layer === 'three' ? 3 : 4)) withYes(a.s, a.q);
    else if (layer === 'seal') {                // the seal flips a one- or two-digit answer (2 in 3 one digit; Midnight: two digits)
      const one = M.ozel ? 0 : 2 / 3;            // the Midnight Sitting writes two digits before anything else
      if (one) for (const a of ints(1)) out.push({ text: a.s, yes: false, seal: true, q: a.q * one });
      for (const a of ints(2)) out.push({ text: a.s, yes: false, seal: true, q: a.q * (1 - one) });
    }
    return out;
  }
  const payOf = a => Math.min(CAP, valueOf(a.text) * (a.yes ? 2 : 1) * (a.seal ? 10 : 1));

  // ---------------- layer probabilities (exact RTP) ----------------
  const DESIGN = {};
  function design(mode) {
    if (DESIGN[mode]) return DESIGN[mode];
    const M = MODES[mode];
    if (!M) throw new Error('unknown mode ' + mode);
    const mean = {}, list = {};
    for (const L of LAYERS) { list[L] = answersOf(mode, L); mean[L] = list[L].reduce((s, a) => s + a.q * payOf(a), 0); }
    // `free` is solved so the RTP hits the target exactly; `fill` (silent, or for the special round the two-digit layer) takes the rest
    const fill = M.fill || 'silent', p = {};
    let fixed = 0, fixedP = 0;
    for (const L of LAYERS) if (L !== fill && L !== M.free) { p[L] = M.p[L] || 0; fixed += p[L] * mean[L]; fixedP += p[L]; }
    const want = TARGET_RTP * M.cost * 100;
    p[M.free] = (want - fixed - (1 - fixedP) * mean[fill]) / (mean[M.free] - mean[fill]);
    p[fill] = 1 - fixedP - p[M.free];
    if (!(p[M.free] > 0) || !(p[fill] >= 0)) throw new Error(mode + ': no layer probabilities reach the target RTP (' + p[M.free] + ', ' + p[fill] + ')');
    // books: answers x variants in a fixed order; ids 1..n
    const books = []; let id = 0;
    for (const L of LAYERS) {
      if (!(p[L] > 0)) continue;
      const k = VARIANTS[L];
      list[L].forEach((a, ai) => { if (a.q > 0) books.push({ layer: L, ai, a, first: id + 1, k, w: Math.max(1, Math.round(p[L] * a.q / k * SCALE)) }), id += k; });
    }
    return (DESIGN[mode] = { p, mean, list, books, n: id });
  }
  function bookOf(mode, id) {
    const B = design(mode).books;
    if (!Number.isSafeInteger(id) || id < 1) throw new Error('invalid simulation id ' + id + ' for mode ' + mode);
    let lo = 0, hi = B.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (B[m].first <= id) lo = m; else hi = m - 1; }
    const b = B[lo];
    if (id >= b.first + b.k) throw new Error('invalid simulation id ' + id + ' for mode ' + mode);
    return { entry: b, variant: id - b.first };
  }
  const weightOf = (mode, id) => bookOf(mode, id).entry.w;

  // ---------------- deterministic random numbers ----------------
  function seedOf(mode, id) { let h = 2166136261 >>> 0; const s = 'seance:' + mode + ':' + id; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function prng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const digitOther = (rnd, not) => { let d; do d = String(Math.floor(rnd() * 10)); while (d === not); return d; };

  // ---------------- one planchette's path for a given answer ----------------
  // returns the steps of planchette t (without the ask / final events)
  function pathOf(mode, a, t, rnd, silentKind) {
    const M = MODES[mode], Dr = M.drama, steps = [];
    let text = '', mult = 1;
    const val = () => Math.min(CAP, valueOf(text) * mult);
    const step = (to, near) => steps.push({ type: 'step', t, to, near: near || null, text, x: val() });
    const marks = [];                          // the marks that write the answer
    if (a.text.startsWith('0.')) marks.push('.', a.text[2]);
    else for (const ch of a.text) marks.push(ch);
    // a drift is honest: the planchette drifts toward a mark and trembles; sometimes it commits and lands there (near === to),
    // sometimes it veers off to another mark (near !== to). Both happen, so a drift never tells the result in advance.
    const drift = (to, veerTo, pVeer, pHold) => { const r = rnd(); return r < pVeer ? veerTo() : r < pVeer + pHold ? to : null; };
    if (!a.text) {                             // a silent sitting
      const kind = silentKind || 'plain';
      if (kind === 'tease') { step('goodbye', rnd() < 0.04 ? 'seal' : M.zero && rnd() < Dr.zero ? '0' : String(1 + Math.floor(rnd() * 9))); return steps; }
      // rub: the planchette drifts to a digit, commits and writes it (an honest landing), then NO takes it back
      // (Poltergeist: it writes a digit and a 0, then NO rubs both out)
      if (kind === 'rub') { const d = String(1 + Math.floor(rnd() * 9)), z = M.zero && rnd() < Dr.zero; text = d; step(d, rnd() < Dr.rubNear ? d : null); if (z) { text = d + '0'; step('0'); text = d; step('no'); } text = ''; step('no'); step('goodbye', rnd() < Dr.byeHold ? 'goodbye' : null); return steps; }
      step('goodbye', rnd() < Dr.byeHold ? 'goodbye' : null); return steps;
    }
    marks.forEach((m, k) => {
      // the opening drift (first mark) commits more often than later ones: Dr.open (stage B, blind player look 3: 30-50% land)
      const near = drift(m, () => 'goodbye', Dr.hover, k === 0 && m !== '.' ? Dr.open : Dr.hold);
      if (m === '.') { text = text ? text + '.' : '0.'; step('.', near); }
      else { text += m; step(m, near); }
      // a rubbed-out extra digit: the answer jumps, then NO takes it back (only between integer digits, never after the decimal)
      const isLastInt = !text.includes('.');
      if (!M.noNo && isLastInt && rnd() < Dr.erase && text.length < 4) { const d = M.zero && rnd() < Dr.zero ? '0' : digitOther(rnd, ''); text += d; step(d); text = text.slice(0, -1); step('no', rnd() < 0.5 ? 'no' : null); }
    });
    if (a.yes) { mult = 2; step('yes', drift('yes', () => (M.noNo ? 'goodbye' : 'no'), 0.35, 0.35)); }
    if (a.seal) { mult *= 10; step('seal', 'seal'); }
    const canMore = (!text.includes('.') || text.split('.')[1].length === 0) && text.replace('.', '').length < 4;
    // the seal is the rarest mark: a drift toward it is rare too, so it never reads as bait
    const veer = () => (canMore ? (M.zero && rnd() < Dr.zero ? '0' : String(Math.floor(rnd() * 10))) : !a.yes ? (rnd() < 0.9 ? 'yes' : 'seal') : !M.noNo ? 'no' : (rnd() < 0.5 ? 'seal' : 'goodbye'));
    const near = drift('goodbye', veer, Dr.tail, Dr.byeHold);
    step('goodbye', near);
    return steps;
  }

  // ---------------- one round ----------------
  function playRound(mode, id) {
    const M = MODES[mode];
    if (!M) throw new Error('unknown mode ' + mode);
    const { entry, variant } = bookOf(mode, id), a = entry.a, rnd = prng(seedOf(mode, id));
    const events = [{ type: 'ask', spirit: mode, tracks: M.tracks }];
    let silentKind = 'plain';
    if (!a.text) { const r = rnd(); silentKind = r < M.drama.rub ? 'rub' : r < M.drama.rub + M.drama.tease ? 'tease' : 'plain'; }
    const A = pathOf(mode, a, 0, rnd, silentKind);
    let steps = A;
    if (M.tracks === 2) {
      // the second twin writes a smaller (or equal) answer, chosen from the spirit's own short answers
      const want = payOf(a);
      let b = { text: '', yes: false, seal: false };
      if (want > 0) {
        const pool = ['silent', 'whisper', 'one', 'two', 'three'];
        for (let tries = 0; tries < 40; tries++) {
          const L = pool[Math.min(pool.length - 1, Math.floor(rnd() * (1 + Math.min(4, a.text.replace('.', '').length + 1))))];
          const cand = design(mode).list[L], c = cand[Math.floor(rnd() * cand.length)];
          if (!c.yes && !c.seal && payOf(c) <= want) { b = c; break; }
        }
      }
      const B = pathOf(mode, b, 1, rnd, b.text ? null : (rnd() < 0.2 ? 'tease' : 'plain'));
      steps = []; let i = 0, j = 0;            // interleave the two planchettes, the first twin leads
      while (i < A.length || j < B.length) { if (i < A.length) steps.push(A[i++]); if (j < B.length) steps.push(B[j++]); }
    }
    let win = 0;
    for (const s of steps) {
      events.push(s);
      if (s.x >= CAP) { win = CAP; events.push({ type: 'wincap', win: CAP }); break; }
    }
    if (win < CAP) win = payOf(a);
    events.push({ type: 'finalWin', win });
    return { id, payoutMultiplier: win, events };
  }

  const API = { CAP, WINCAP: CAP, LAYERS, VARIANTS, MODES, TARGET_RTP, SCALE, valueOf, answersOf, payOf, design, bookOf, weightOf, playRound };
  root.Motor = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
