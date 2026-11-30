'use strict';
/* Eye Owe You — the rules written again, independently of engine.js, for math/verify.js.
   A round is replayed from its events only: the board is read from the reveal, every line win is re-found and re-priced
   here, the loupe rule of each phase is applied here (base: value; I.O.U. Spins: value + ledger, then cleared; Tag Sale: sum
   of the tags on the winning cells; Paid in Full: the whole ledger; Final Offer: reels 2-3 wild, loupe over reels 1-3),
   the bonuses are followed spin by spin and the max-win cap is applied here.
   Only the tables (T) are read from the engine: what may be drawn, never how a round is played. */
const E = require('../engine.js');
const T = E.T, COLS = 5, ROWS = 4, CELLS = COLS * ROWS;
const SYMS = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1'], CHARS = '123456789';
// the 40 lines (row on each reel), typed here a second time; verify.js compares them with the engine's
const LINES = [
  '00000', '11111', '22222', '33333', '01210', '32123', '12321', '21012', '00100', '33233',
  '11011', '22322', '01110', '32223', '10001', '23332', '10101', '23232', '10000', '23333',
  '10010', '23323', '11210', '22123', '21100', '12233', '21233', '12100', '00001', '33332',
  '00011', '33322', '00112', '33221', '00121', '33212', '01000', '32333', '01001', '32332',
];
const KIND = n => (n >= T.need[2] ? 'paid' : n >= T.need[1] ? 'tag' : n >= T.need[0] ? 'iou' : 'none');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// which weight table each phase draws from, and where a wild may land
const WT = ph => T.weight[ph === 'paid' ? 'paid' : ph === 'iou' || ph === 'tag' ? 'fs' : 'base'];
const fullWild = (ph, c) => ph === 'offer' && T.offerWild.indexOf(c) >= 0;
const mayLand = (ph, c, ch) => (ch === 'W' ? WT(ph).W[c] > 0 || fullWild(ph, c) : CHARS.indexOf(ch) >= 0 && WT(ph)[SYMS[CHARS.indexOf(ch)]] > 0 && !fullWild(ph, c));
// values the price tag may show in each phase
const valueOk = (ph, v) => { const i = T.values.indexOf(v); return i >= 0 && T.valueW[ph][i] > 0; };

// line wins, left to right from reel 1: [{ line, sym, count, pay, cells }]
function winners(board) {
  const out = [];
  for (let k = 0; k < LINES.length; k++) {
    const ln = LINES[k], first = board[+ln[0]];
    if (first === 'W' || first === 'S') continue;
    let n = 1;
    while (n < COLS) { const ch = board[n * ROWS + +ln[n]]; if (ch !== first && ch !== 'W') break; n++; }
    if (n < 3) continue;
    const sym = SYMS[CHARS.indexOf(first)], cells = [];
    for (let c = 0; c < n; c++) cells.push(c * ROWS + +ln[c]);
    out.push({ line: k, sym, count: n, pay: T.pay[sym][n - 3], cells });
  }
  return out;
}

// one spin from its reveal at ev[i]. o: { phase, st ({ ledger, tags }, changed in place), before }
function replaySpin(ev, i, o, err) {
  const e0 = ev[i], ph = o.phase, st = o.st;
  if (!e0 || e0.type !== 'reveal' || typeof e0.board !== 'string' || e0.board.length !== CELLS) { err('a spin without a proper reveal'); return null; }
  const L = e0.lens;
  if (!Array.isArray(L) || L.length !== 4 || !L.every(Number.isInteger)) { err('a reveal without a loupe'); return null; }
  const [lc, lr, lw, lh] = L;
  if (ph === 'offer') { if (lc !== 0 || lr !== 0 || lw !== T.lensReels || lh !== ROWS) err('Final Offer loupe does not cover reels 1-' + T.lensReels); }
  else if (ph === 'paid') { if (lw !== 2 || lh !== 2 || lc < 0 || lc > T.lensReels - 2 || lr < 0 || lr > ROWS - 2) err('Paid in Full loupe is not a 2x2 block on reels 1-' + T.lensReels); }
  else if (lw !== 1 || lh !== 1 || lc < 0 || lc >= T.lensReels || lr < 0 || lr >= ROWS) err('the loupe is not one cell on reels 1-' + T.lensReels);
  if (!valueOk(ph, e0.value)) err('the price tag shows a value it does not carry in ' + ph + ': ' + e0.value);
  const inLens = new Array(CELLS).fill(false);
  for (let c = lc; c < lc + lw; c++) for (let r = lr; r < lr + lh; r++) if (c >= 0 && c < COLS && r >= 0 && r < ROWS) inLens[c * ROWS + r] = true;
  // the state the reveal carries
  if (ph === 'iou') { if (e0.ledger !== st.ledger) err('the I.O.U. ledger on the reveal differs'); }
  else if (ph === 'paid') { st.ledger += e0.value; if (e0.ledger !== st.ledger) err('the Paid in Full ledger does not add the value'); }
  else if (e0.ledger !== undefined) err('a ledger outside the bonuses that keep one');
  if (ph === 'tag') { const cell = lc * ROWS + lr; st.tags[cell] = (st.tags[cell] || 0) + e0.value; if (e0.tag !== st.tags[cell]) err('the price tag on the loupe cell does not add up'); }
  else if (e0.tag !== undefined) err('a sticky tag outside Tag Sale');
  // the board
  const board = e0.board.split(''), scat = [];
  for (let c = 0; c < COLS; c++) {
    let s = 0;
    for (let r = 0; r < ROWS; r++) {
      const ch = board[c * ROWS + r];
      if (ch === 'S') { s++; scat.push([c, r]); if (ph === 'offer') err('a ticket in a Final Offer spin'); }
      else if (!mayLand(ph, c, ch)) err('a symbol that may not land on reel ' + (c + 1) + ' in ' + ph + ': ' + ch);
    }
    if (s > 1) err('two tickets on one reel');
  }
  if (e0.scatters !== scat.length) err('ticket count differs from the board');
  i++;
  // the lines and their multipliers
  const W = winners(board);
  const mLens = ph === 'iou' ? e0.value + st.ledger : ph === 'paid' ? st.ledger : e0.value;
  let pays = 0, win = 0, through = false;
  const lines = W.map(w => {
    let m = 1;
    if (ph === 'tag') { let sum = 0; for (const c of w.cells) sum += st.tags[c] || 0; if (sum > 0) m = sum; }
    else if (w.cells.some(c => inLens[c])) { m = mLens; through = true; }
    pays += w.pay; win += w.pay * m;
    return { line: w.line, sym: w.sym, count: w.count, pay: w.pay, mult: m };
  });
  if (lines.length) {
    const e = ev[i];
    if (!e || e.type !== 'win') { err('a win the events do not show'); return null; }
    if (!same(e.lines, lines) || e.pays !== pays || e.win !== win) err('win differs from the replayed board');
    i++;
  } else if (ev[i] && ev[i].type === 'win') { err('a win event on a board without a winning line'); return null; }
  if (ph === 'iou') {
    const e = ev[i];
    if (through) { if (!e || e.type !== 'ledger' || e.paid !== mLens || e.total !== 0 || e.add !== undefined) err('the ledger is not cleared after it was paid'); st.ledger = 0; }
    else { st.ledger += e0.value; if (!e || e.type !== 'ledger' || e.add !== e0.value || e.total !== st.ledger || e.paid !== undefined) err('the unpaid value is not written into the ledger'); }
    i++;
  }
  return { next: i, win, pays, through, capped: o.before + win >= T.wincap, scat, value: e0.value, lens: [lc, lr], lines: lines.length };
}

// a whole round; mode 'offer' is one Final Offer spin
function replayRound(b, err, mode) {
  const ev = b.events, CAP = T.wincap, spins = [];
  if (mode === 'offer') {
    const r = replaySpin(ev, 0, { phase: 'offer', st: null, before: 0 }, err); if (!r) return null;
    let i = r.next; const pay = r.capped ? CAP : r.win;
    if (r.capped) { if (!ev[i] || ev[i].type !== 'wincap' || ev[i].win !== CAP) err('max win without wincap'); else i++; }
    if (!ev[i] || ev[i].type !== 'finalWin' || ev[i].win !== pay || i !== ev.length - 1) err('Final Offer ends wrongly');
    if (b.payoutMultiplier !== pay) err('payoutMultiplier differs from the replayed round');
    if (r.lines !== LINES.length) err('Final Offer: not every line wins');
    return { kind: 'none', fsWin: 0, scat: [], open: r, capped: r.capped, openCapped: r.capped, spins };
  }
  const r = replaySpin(ev, 0, { phase: 'base', st: null, before: 0 }, err); if (!r) return null;
  let i = r.next, total = r.win, kind = 'none', fsWin = 0, bonusCapped = false;
  if (r.capped) { total = CAP; if (!ev[i] || ev[i].type !== 'wincap' || ev[i].win !== CAP) err('max win without wincap'); else i++; }
  else if (r.scat.length >= T.need[0]) {
    kind = KIND(r.scat.length); const K = T.fs[kind], tr = ev[i];
    const st = { ledger: 0, tags: {} };
    if (!tr || tr.type !== 'fsTrigger' || tr.kind !== kind || tr.spins !== K.spins || !same(tr.pos, r.scat)) { err('bonus trigger differs from the tickets on the board'); return null; }
    if (kind === 'paid') { st.ledger = K.start; if (tr.ledger !== K.start) err('Paid in Full does not open with the ledger at x' + K.start); }
    else if (tr.ledger !== undefined) err('a starting ledger outside Paid in Full');
    if (kind === 'tag') {
      if (!Array.isArray(tr.tags) || tr.tags.length !== K.tags) { err('Tag Sale does not open with ' + K.tags + ' tags'); return null; }
      for (const t of tr.tags) {
        const [c, rr, v] = t, cell = c * ROWS + rr;
        if (!Number.isInteger(c) || !Number.isInteger(rr) || c < 0 || c >= T.lensReels || rr < 0 || rr >= ROWS || st.tags[cell]) err('a starting tag outside reels 1-' + T.lensReels + ' or twice on one cell');
        if (!valueOk('tag', v)) err('a starting tag with a value Tag Sale does not carry: ' + v);
        st.tags[cell] = v;
      }
    } else if (tr.tags !== undefined) err('starting tags outside Tag Sale');
    i++; let left = K.spins, n = 0;
    while (left > 0) {
      left--; n++;
      if (!ev[i] || ev[i].type !== 'fsSpin' || ev[i].left !== left) err('free spin counter'); i++;
      const s = replaySpin(ev, i, { phase: kind, st, before: total + fsWin }, err); if (!s) return null;
      i = s.next; spins.push(s);
      if (s.capped) { bonusCapped = true; break; }
      fsWin += s.win;
      if (s.scat.length >= T.need[0]) {
        const add = Math.min(K.add, T.maxSpins - n - left);
        if (add > 0) { left += add; const rt = ev[i]; if (!rt || rt.type !== 'retrigger' || rt.add !== add || rt.left !== left || !same(rt.pos, s.scat)) err('retrigger differs'); i++; }
      }
    }
    if (bonusCapped) { fsWin = CAP - total; if (!ev[i] || ev[i].type !== 'wincap' || ev[i].win !== CAP) err('max win without wincap'); else i++; }
    const fe = ev[i];
    if (!fe || fe.type !== 'fsEnd' || fe.win !== fsWin) err('fsEnd differs');
    else if (kind === 'iou' ? fe.unpaid !== st.ledger || fe.ledger !== undefined : kind === 'paid' ? fe.ledger !== st.ledger || fe.unpaid !== undefined : fe.unpaid !== undefined || fe.ledger !== undefined) err('fsEnd carries the wrong ledger');
    i++;
    total += fsWin;
  }
  const pay = Math.min(CAP, total);
  if (!ev[i] || ev[i].type !== 'finalWin' || ev[i].win !== pay || i !== ev.length - 1) err('finalWin differs or is not last');
  if (b.payoutMultiplier !== pay) err('payoutMultiplier differs from the replayed round: ' + b.payoutMultiplier + ' vs ' + pay);
  return { kind, fsWin, scat: r.scat, open: r, capped: r.capped || bonusCapped, openCapped: r.capped, spins };
}

module.exports = { T, KIND, LINES, replayRound, replaySpin, winners, COLS, ROWS };
