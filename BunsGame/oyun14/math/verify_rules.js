'use strict';
/* Peacock Limelight — an independent copy of the rules, used by math/verify.js to replay every published book from its own
   events. It never calls the engine's evaluators: the board, the feathers, the Limelight, every line and every total are
   re-derived here from the rule text (engine.js header / math/OLAYLAR.md).                                              */
const E = require('../engine.js');
const T = E.T;                                   // the tuning numbers (tables), not the code
const SYMS = 'TJQKACGNM', WILD = 'W', SCAT = 'S';
const COLS = 6, ROWS = 5, CELLS = 30, CAP = 500000;
const LINES = [
  [1, 1, 1, 1, 1, 1], [0, 0, 0, 0, 0, 0], [2, 2, 2, 2, 2, 2], [3, 3, 3, 3, 3, 3], [4, 4, 4, 4, 4, 4],
  [0, 1, 2, 2, 1, 0], [4, 3, 2, 2, 3, 4], [1, 2, 3, 3, 2, 1], [3, 2, 1, 1, 2, 3], [0, 0, 1, 1, 0, 0],
  [4, 4, 3, 3, 4, 4], [1, 0, 0, 0, 0, 1], [3, 4, 4, 4, 4, 3], [2, 1, 0, 0, 1, 2], [2, 3, 4, 4, 3, 2],
  [0, 1, 0, 1, 0, 1], [4, 3, 4, 3, 4, 3], [1, 2, 1, 2, 1, 2], [3, 2, 3, 2, 3, 2], [2, 1, 2, 1, 2, 1],
  [2, 3, 2, 3, 2, 3], [1, 1, 0, 0, 1, 1], [3, 3, 4, 4, 3, 3], [0, 1, 1, 1, 1, 0], [4, 3, 3, 3, 3, 4],
];
const KIND = n => (n >= 5 ? 'plume' : n === 4 ? 'revue' : n === 3 ? 'dance' : 'none');
const SPINS = { dance: 10, revue: 10, plume: 10 };
const LIME0 = { revue: 1, plume: 1 };
const cell = (c, r) => c * ROWS + r;

// every winning line of a board: wm[i] = multiplier of the wild in cell i; lime multiplies every win
function winners(board, wm, lime) {
  const out = [];
  LINES.forEach((L, li) => {
    const sy = L.map((r, c) => board[cell(c, r)]);
    let lead = 0; while (lead < COLS && sy[lead] === WILD) lead++;
    const cands = [];
    if (lead < COLS && SYMS.includes(sy[lead])) {
      const s = sy[lead]; let n = lead; while (n < COLS && (sy[n] === s || sy[n] === WILD)) n++;
      if (n >= 3) cands.push({ s, n });
    }
    if (lead >= 3) cands.push({ s: 'M', n: lead });
    let best = null;
    for (const k of cands) {
      let wild = 1; for (let c = 0; c < k.n; c++) if (sy[c] === WILD) wild *= wm[cell(c, L[c])];
      const pay = T.pay[k.s][k.n - 3], win = pay * wild * lime;
      if (!best || win > best.win) best = { line: li, sym: k.s, n: k.n, pay, wild, mult: wild * lime, win };
    }
    if (best) out.push(best);
  });
  return out;
}

// one spin, from its reveal to the event before the next spin; returns the spin's win (or null on a broken book)
function replaySpin(ev, i, st, fail, phase, open) {
  const rev = ev[i];
  if (!rev || rev.type !== 'reveal') { fail('reveal expected at event ' + i); return null; }
  const board = rev.board.split('');
  if (board.length !== CELLS || board.some(x => !(SYMS + 'WS').includes(x))) { fail('invalid board'); return null; }
  if (rev.gameType !== (open ? 'basegame' : 'freegame')) fail('gameType');
  const wm = new Array(CELLS).fill(0);
  // the held wilds come back with their multipliers
  const heldList = [];
  for (let k = 0; k < CELLS; k++) if (st.held[k]) { if (board[k] !== WILD) fail('a held wild is gone'); wm[k] = st.held[k]; heldList.push([(k / ROWS) | 0, k % ROWS, st.held[k]]); }
  if (JSON.stringify(rev.held || []) !== JSON.stringify(heldList)) fail('held list differs');
  // spotlights: one per column at most, listed in column order
  const sc = []; for (let k = 0; k < CELLS; k++) if (board[k] === SCAT) sc.push([(k / ROWS) | 0, k % ROWS]);
  const perCol = new Set(sc.map(x => x[0])); if (perCol.size !== sc.length) fail('two spotlights in one column');
  if (JSON.stringify(sc) !== JSON.stringify(rev.bonus) || rev.scatters !== sc.length) fail('spotlight list differs');
  // a landed wild never shows in column 1 (unless it is held), and is x1
  for (let k = 0; k < CELLS; k++) if (board[k] === WILD && !st.held[k]) { if (k < ROWS) fail('landed wild in column 1'); wm[k] = 1; }
  if (open) {
    const ant = []; let seen = 0;
    for (let c = 0; c < COLS; c++) { ant.push(seen >= 2 ? 1 : 0); if (perCol.has(c)) seen++; }
    if (JSON.stringify(ant) !== JSON.stringify(rev.anticipation)) fail('anticipation differs');
  } else if (rev.anticipation) fail('anticipation in a free spin');
  // a wild that lands in Fan Dance or Full Plumage stays
  if (phase === 'dance' || phase === 'plume') for (let k = 0; k < CELLS; k++) if (board[k] === WILD && !st.held[k]) st.held[k] = 1;
  let j = i + 1;
  const out = { fan: [], bow: null, win: 0 };
  if (ev[j] && ev[j].type === 'bow') {
    if (phase !== 'bow') fail('bow outside Final Bow');
    const e = ev[j++]; out.bow = e;
    if (!Array.isArray(e.cols) || e.cols.length !== 2 || e.cols[0][0] !== 1 || e.cols[1][0] !== 2) fail('Final Bow columns');
    if (e.cols[0][1] < 2) fail('Final Bow column 2 below x2');
    for (const [c, m] of e.cols) { if (!(m >= 1)) fail('bow multiplier'); for (let r = 0; r < ROWS; r++) { board[cell(c, r)] = WILD; wm[cell(c, r)] = m; } }
    if (e.feathers.length !== T.bowExtra) fail('Final Bow extra feathers');
    for (const [c, r, m] of e.feathers) {
      if (c < 3 || board[cell(c, r)] === WILD || board[cell(c, r)] === SCAT) fail('Final Bow feather on a wrong cell');
      if (!T.bowFeather.v.includes(m)) fail('Final Bow feather multiplier not in its table');
      board[cell(c, r)] = WILD; wm[cell(c, r)] = m;
    }
  } else if (phase === 'bow') fail('Final Bow without its bow');
  if (ev[j] && ev[j].type === 'fan') {
    const e = ev[j++]; out.fan = e.feathers;
    if (phase === 'bow') { fail('Fan Spread in Final Bow'); return null; }
    if (!e.feathers.length) fail('empty Fan Spread');
    const from = st.lime;
    for (const [c, r, m] of e.feathers) {
      const k = cell(c, r);
      if (board[k] === WILD || board[k] === SCAT) fail('a feather on a wild or a spotlight');
      if (!T.feather[phase === 'ante' ? 'base' : phase].v.includes(m)) fail('feather multiplier not in its table');
      board[k] = WILD; wm[k] = m;
      if (phase === 'dance' || phase === 'plume') st.held[k] = m;
      if (phase === 'revue' || phase === 'plume') st.lime += m;
    }
    if (phase === 'revue' || phase === 'plume') { if (!e.limelight || e.limelight.from !== from || e.limelight.to !== st.lime) fail('Limelight step differs'); }
    else if (e.limelight) fail('Limelight outside its bonus');
  }
  const lime = phase === 'revue' || phase === 'plume' ? st.lime : 1;
  const want = winners(board, wm, lime);
  if (ev[j] && ev[j].type === 'win') {
    const e = ev[j++];
    let pays = 0, win = 0; for (const w of want) { pays += w.pay; win += w.win; }
    if (JSON.stringify(e.lines) !== JSON.stringify(want)) fail('lines differ');
    if (e.pays !== pays || e.win !== win) fail('spin win differs');
    if ((lime > 1) !== (e.limelight !== undefined) || (lime > 1 && e.limelight !== lime)) fail('win Limelight differs');
    out.win = win;
  } else if (want.length) fail('a winning board without its win event');
  out.next = j; out.scat = sc;
  return out;
}

// the whole round; returns { scat, kind, fsWin, capped, fan, bow, win0, lime } (the opening spin's spotlights and feathers)
function replayRound(b, fail, mode) {
  const ev = b.events, st = { held: new Array(CELLS).fill(0), lime: 1 };
  const phase = mode === 'base' || mode === 'ante' ? mode : mode === 'bow' ? 'bow' : 'base';
  const s0 = replaySpin(ev, 0, st, fail, phase, true);
  if (!s0) return null;
  let j = s0.next, total = s0.win, capped = false, kind = 'none', fsWin = 0, limeEnd = 0;
  const need = KIND(s0.scat.length);
  if (mode === 'bow' && s0.scat.length) fail('spotlight in Final Bow');
  if (total >= CAP) {
    if (!ev[j] || ev[j].type !== 'wincap' || ev[j].win !== CAP) fail('wincap missing'); else j++;
    total = CAP; capped = true;
  } else if (need !== 'none') {
    const t = ev[j++];
    if (!t || t.type !== 'fsTrigger' || t.kind !== need || t.spins !== SPINS[need] || JSON.stringify(t.bonus) !== JSON.stringify(s0.scat)) { fail('fsTrigger differs'); return null; }
    kind = need;
    st.held.fill(0); st.lime = LIME0[kind] || 1;
    if ((kind !== 'dance') !== (t.limelight !== undefined) || (t.limelight !== undefined && t.limelight !== st.lime)) fail('opening Limelight differs');
    fsWin = 0;
    if (kind === 'plume') {
      if (!Array.isArray(t.feathers) || t.feathers.length !== COLS * T.plumeStart || t.prize !== T.plumePrize) fail('Full Plumage opening differs');
      const cols = new Set();
      for (const [c, r, m] of t.feathers || []) { if (m !== 1 || st.held[cell(c, r)]) fail('Full Plumage feather'); st.held[cell(c, r)] = 1; cols.add(c); }
      if (cols.size !== COLS) fail('Full Plumage: not one feather in every column');
      fsWin = T.plumePrize;
    } else if (t.feathers || t.prize) fail('opening feathers outside Full Plumage');
    let left = SPINS[kind], n = 0;
    while (left > 0) {
      left--; n++;
      const f = ev[j++];
      if (!f || f.type !== 'fsSpin' || f.n !== n || f.left !== left) { fail('fsSpin differs'); return null; }
      const sp = replaySpin(ev, j, st, fail, kind, false);
      if (!sp) return null;
      j = sp.next;
      if (total + fsWin + sp.win >= CAP) {
        if (!ev[j] || ev[j].type !== 'wincap') fail('wincap missing in the bonus'); else j++;
        fsWin = CAP - total; capped = true; break;
      }
      fsWin += sp.win;
      if (sp.scat.length >= 2) {
        const add = Math.min(3, 30 - n - left);
        if (add > 0) {
          const r = ev[j++];
          if (!r || r.type !== 'retrigger' || r.add !== add || r.left !== left + add || JSON.stringify(r.bonus) !== JSON.stringify(sp.scat)) fail('retrigger differs');
          left += add;
        }
      }
    }
    if (!capped && kind === 'plume' && fsWin < E.T.cost.mystery * 100) {
      const to = Math.min(E.T.cost.mystery * 100, CAP - total), f = ev[j++];
      if (!f || f.type !== 'floor' || f.from !== fsWin || f.to !== to) fail('floor differs');
      fsWin = to;
    }
    const e = ev[j++];
    if (!e || e.type !== 'fsEnd' || e.kind !== kind || e.spins !== n || e.win !== fsWin) fail('fsEnd differs');
    total += fsWin; limeEnd = kind === 'dance' ? 0 : st.lime;
  }
  const fw = ev[j++];
  if (!fw || fw.type !== 'finalWin' || fw.win !== Math.min(CAP, total) || b.payoutMultiplier !== fw.win) fail('finalWin differs');
  if (j !== ev.length) fail('events after finalWin');
  return { scat: s0.scat, kind, fsWin, capped, fan: s0.fan, bow: s0.bow, win0: s0.win, lime: limeEnd };
}

module.exports = { T, KIND, SYMBOLS: SYMS, LINES, replayRound, replaySpin, winners };
