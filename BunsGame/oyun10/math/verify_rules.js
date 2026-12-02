'use strict';
/* Octopus Underhand — the rules written again, independently of engine.js, for math/verify.js.
   A round is replayed from its events only: the board is read from the reveal, the aces from the sleeve (where they may land,
   which values they may carry, the Stacked Deck doubling), every line win is re-found and re-priced here (product of the aces
   in the run), sticky aces are carried from spin to spin, the bonuses are followed spin by spin, the floor and the max-win
   cap are applied here. Only the tables (T) are read from the engine: what may be drawn, never how a round is played. */
const E = require('../engine.js');
const T = E.T, COLS = 7, ROWS = 5, CELLS = COLS * ROWS;
const SYMS = ['T', 'J', 'Q', 'K', 'A', 'C', 'G', 'R', 'P'];
// the 25 lines (row on each reel), typed here a second time; verify.js compares them with the engine's
const LINES = [
  '2222222', '1111111', '3333333', '0000000', '4444444', '0123210', '4321234', '1234321', '3210123', '2101012',
  '2343432', '0011100', '4433344', '1122211', '3322233', '2211122', '2233322', '0101010', '4343434', '1212121',
  '3232323', '1001001', '3443443', '2123212', '2321232',
];
const ROW_LINE = [3, 1, 0, 2, 4];
const KIND = n => (n >= 5 ? 'stacked' : n === 4 ? 'arms' : n === 3 ? 'river' : 'none');
const SPINS = { river: 10, arms: 8, stacked: 10 }, ADD = 3, MAX_SPINS = 20, ARMS = 8, UP_REELS = [1, 2], SLEEVE_REELS = [1, 2, 3, 4, 5], ACE_TOP = 8;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const VKEY = { base: 'base', up: 'up', river: 'river', arms: 'arms', stacked: 'stacked' };
const valueOk = (ph, v) => { const i = T.values.indexOf(v); return i >= 0 && T.valueW[VKEY[ph]][i] > 0; };
const slipMax = ph => { const w = T.slip[ph]; let m = 0; for (let k = 0; k < w.length; k++) if (w[k] > 0) m = k; return m; };

// line wins on a board (array of chars, 'W' = ace) with the ace multipliers (cell -> value)
function winners(board, mult) {
  const out = [];
  for (let k = 0; k < LINES.length; k++) {
    const ln = LINES[k], first = board[+ln[0]];
    if (first === 'W' || first === 'S') continue;
    let n = 1;
    while (n < COLS) { const ch = board[n * ROWS + +ln[n]]; if (ch !== first && ch !== 'W') break; n++; }
    if (n < 3) continue;
    let m = 1; const aces = [];
    for (let c = 1; c < n; c++) { const cell = c * ROWS + +ln[c]; if (board[cell] === 'W') { m *= mult[cell]; aces.push([c, +ln[c]]); } }
    const pay = T.pay[first][n - 3];
    out.push({ line: k, sym: first, count: n, pay, mult: m, win: pay * m, aces });
  }
  return out;
}

// one spin from its reveal at ev[i]. o: { phase, open, mult (sticky aces, changed in place), before }
function replaySpin(ev, i, o, err) {
  const e0 = ev[i], ph = o.phase, mult = o.mult, sticky = ph === 'river' || ph === 'stacked';
  if (!e0 || e0.type !== 'reveal' || typeof e0.board !== 'string' || e0.board.length !== CELLS) { err('a spin without a proper reveal'); return null; }
  if (!sticky) mult.fill(0);
  if (e0.gameType !== (o.open ? 'basegame' : 'freegame')) err('gameType differs');
  // aces already on the table
  const held = []; for (let c = 0; c < CELLS; c++) if (mult[c]) held.push([(c / ROWS) | 0, c % ROWS, mult[c]]);
  if (held.length ? !same(e0.held, held) : e0.held !== undefined) err('the aces on the table differ from the ones that stayed');
  const board = e0.board.split(''), scat = [];
  for (let c = 0; c < COLS; c++) {
    let s = 0;
    for (let r = 0; r < ROWS; r++) {
      const cell = c * ROWS + r, ch = board[cell];
      if (mult[cell]) { if (ch !== 'W') err('a cell with an ace that stayed does not show it'); continue; }
      if (ch === 'S') { s++; scat.push([c, r]); if (ph === 'up') err('a die in an Ace Up spin'); }
      else if (SYMS.indexOf(ch) < 0) err('a symbol that may not land: ' + ch);
    }
    if (s > 1) err('two dice on one reel');
  }
  if (!same(e0.bonus, scat) || e0.scatters !== scat.length) err('dice differ from the board');
  if (o.open) {
    const ant = []; let seen = 0;
    for (let c = 0; c < COLS; c++) { ant.push(seen >= 2 ? 1 : 0); if (scat.some(x => x[0] === c)) seen++; }
    if (!same(e0.anticipation, ant)) err('anticipation does not follow the dice on screen');
  } else if (e0.anticipation !== undefined) err('anticipation in a free spin');
  i++;
  // the sleeve
  let aces = [];
  if (ev[i] && ev[i].type === 'sleeve') { aces = ev[i].aces; i++; if (!Array.isArray(aces) || !aces.length) { err('an empty sleeve'); return null; } }
  const want = ph === 'up' ? UP_REELS.length * ROWS : ph === 'arms' ? ARMS : null;
  if (want !== null && aces.length !== want) err('wrong number of aces in ' + ph);
  if (want === null && aces.length > slipMax(ph === 'base' ? 'base' : ph)) err('more aces than the sleeve holds in ' + ph);
  const placed = new Set();
  for (const a of aces) {
    const cell = a.c * ROWS + a.r;
    if (!Number.isInteger(a.c) || !Number.isInteger(a.r) || a.r < 0 || a.r >= ROWS) { err('an ace off the table'); return null; }
    if (ph === 'up' ? UP_REELS.indexOf(a.c) < 0 : SLEEVE_REELS.indexOf(a.c) < 0) err('an ace on a reel the sleeve does not reach: ' + (a.c + 1));
    if (board[cell] === 'S' || mult[cell] || placed.has(cell)) err('an ace on a die or on another ace');
    if (!valueOk(ph, a.mult)) err('an ace with a value ' + ph + ' does not carry: ' + a.mult);
    placed.add(cell);
    if (ph === 'stacked') {
      const nb = [];
      if (a.r > 0) nb.push(cell - 1); if (a.r < ROWS - 1) nb.push(cell + 1); if (a.c > 1) nb.push(cell - ROWS); if (a.c < COLS - 1) nb.push(cell + ROWS);
      const d = [];
      for (const j of nb) if (mult[j]) { mult[j] = Math.min(ACE_TOP, mult[j] * 2); d.push([(j / ROWS) | 0, j % ROWS, mult[j]]); }
      if (d.length ? !same(a.doubles, d) : a.doubles !== undefined) err('Stacked Deck doubling differs');
    } else if (a.doubles !== undefined) err('doubling outside Stacked Deck');
    mult[cell] = a.mult; board[cell] = 'W';
  }
  if (ph === 'up') for (const c of UP_REELS) for (let r = 0; r < ROWS; r++) if (!placed.has(c * ROWS + r)) err('Ace Up: reels 2-3 are not full of aces');
  // the lines
  const W = winners(board, mult);
  let pays = 0, win = 0; for (const w of W) { pays += w.pay; win += w.win; }
  for (const a of aces) {
    let best = -1, bw = -1;
    for (const w of W) if (w.win > bw && w.aces.some(x => x[0] === a.c && x[1] === a.r)) { bw = w.win; best = w.line; }
    if (a.line !== (best >= 0 ? best : ROW_LINE[a.r]) || a.wins !== best >= 0) err('the arm does not follow the best line through its ace');
  }
  if (W.length) {
    const e = ev[i];
    if (!e || e.type !== 'win') { err('a win the events do not show'); return null; }
    if (!same(e.lines, W) || e.pays !== pays || e.win !== win) err('win differs from the replayed board');
    i++;
  } else if (ev[i] && ev[i].type === 'win') { err('a win event on a board without a winning line'); return null; }
  return { next: i, win, pays, capped: o.before + win >= T.wincap, scat, aces: aces.length, lines: W.length, maxMult: W.reduce((m, w) => Math.max(m, w.mult), 1) };
}

// a whole round; mode 'aceup' is one Ace Up spin
function replayRound(b, err, mode) {
  const ev = b.events, CAP = T.wincap, spins = [], mult = new Int32Array(CELLS);
  if (mode === 'aceup') {
    const r = replaySpin(ev, 0, { phase: 'up', open: true, mult, before: 0 }, err); if (!r) return null;
    let i = r.next; const pay = r.capped ? CAP : r.win;
    if (r.capped) { if (!ev[i] || ev[i].type !== 'wincap' || ev[i].win !== CAP) err('max win without wincap'); else i++; }
    if (!ev[i] || ev[i].type !== 'finalWin' || ev[i].win !== pay || i !== ev.length - 1) err('Ace Up ends wrongly');
    if (b.payoutMultiplier !== pay) err('payoutMultiplier differs from the replayed round');
    if (r.lines !== LINES.length) err('Ace Up: not every line wins');
    return { kind: 'none', fsWin: 0, scat: [], open: r, capped: r.capped, openCapped: r.capped, spins };
  }
  const r = replaySpin(ev, 0, { phase: 'base', open: true, mult, before: 0 }, err); if (!r) return null;
  let i = r.next, total = r.win, kind = 'none', fsWin = 0, bonusCapped = false, floored = false;
  if (r.capped) { total = CAP; if (!ev[i] || ev[i].type !== 'wincap' || ev[i].win !== CAP) err('max win without wincap'); else i++; }
  else if (r.scat.length >= 3) {
    kind = KIND(r.scat.length);
    const tr = ev[i];
    if (!tr || tr.type !== 'fsTrigger' || tr.kind !== kind || tr.spins !== SPINS[kind] || !same(tr.bonus, r.scat)) { err('bonus trigger differs from the dice on the board'); return null; }
    mult.fill(0);
    if (kind === 'stacked') {
      if (!Array.isArray(tr.aces) || tr.aces.length !== UP_REELS.length * ROWS) { err('Stacked Deck does not open with reels 2-3 full of aces'); return null; }
      let k = 0;
      for (const c of UP_REELS) for (let rr = 0; rr < ROWS; rr++) {
        const a = tr.aces[k++];
        if (!a || a[0] !== c || a[1] !== rr || !valueOk('stacked', a[2])) err('a Stacked Deck opening ace differs');
        else mult[c * ROWS + rr] = a[2];
      }
    } else if (tr.aces !== undefined) err('opening aces outside Stacked Deck');
    i++; let left = SPINS[kind], n = 0;
    while (left > 0) {
      left--; n++;
      if (!ev[i] || ev[i].type !== 'fsSpin' || ev[i].left !== left || ev[i].n !== n) err('free spin counter'); i++;
      const s = replaySpin(ev, i, { phase: kind, open: false, mult, before: total + fsWin }, err); if (!s) return null;
      i = s.next; spins.push(s);
      if (s.capped) { bonusCapped = true; break; }
      fsWin += s.win;
      if (s.scat.length >= 3) {
        const add = Math.min(ADD, MAX_SPINS - n - left);
        if (add > 0) { left += add; const rt = ev[i]; if (!rt || rt.type !== 'retrigger' || rt.add !== add || rt.left !== left || !same(rt.bonus, s.scat)) err('retrigger differs'); i++; }
      }
    }
    if (bonusCapped) { fsWin = CAP - total; if (!ev[i] || ev[i].type !== 'wincap' || ev[i].win !== CAP) err('max win without wincap'); else i++; }
    else if (kind === 'stacked' && fsWin < T.cost.mystery * 100) {
      const to = Math.min(T.cost.mystery * 100, CAP - total), f = ev[i];
      if (!f || f.type !== 'floor' || f.from !== fsWin || f.to !== to) err('Stacked Deck pays below its floor');
      else { i++; fsWin = to; floored = true; }
    }
    if (ev[i] && ev[i].type === 'floor') err('a floor where none is due');
    const fe = ev[i];
    if (!fe || fe.type !== 'fsEnd' || fe.win !== fsWin || fe.kind !== kind || fe.spins !== n) err('fsEnd differs');
    i++;
    total += fsWin;
  }
  const pay = Math.min(CAP, total);
  if (!ev[i] || ev[i].type !== 'finalWin' || ev[i].win !== pay || i !== ev.length - 1) err('finalWin differs or is not last');
  if (b.payoutMultiplier !== pay) err('payoutMultiplier differs from the replayed round: ' + b.payoutMultiplier + ' vs ' + pay);
  return { kind, fsWin, scat: r.scat, open: r, capped: r.capped || bonusCapped, openCapped: r.capped, floored, spins };
}

module.exports = { T, KIND, LINES, replayRound, replaySpin, winners, COLS, ROWS };
