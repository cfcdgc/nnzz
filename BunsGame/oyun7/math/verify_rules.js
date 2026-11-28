'use strict';
/* Roll Model — the rules written again, independently of engine.js, for math/verify.js.
   A round is replayed from its events only: the board is rebuilt from the reveal and the tumble drops, every cluster is
   re-found and re-priced here, the ball is re-counted here (stuck symbols, nuggets, steps), gravity is applied here, the
   spin win is pays x ball multiplier, the bonuses are followed spin by spin (Steamroller schedule, extra spins) and the
   max-win cap is applied here. Only the tables (T) are read from the engine: what may be drawn, never how a round is played. */
const E = require('../engine.js');
const T = E.T, COLS = 6, ROWS = 5, CELLS = COLS * ROWS, MINC = 5;
const SYMS = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1'], CHARS = '123456789';
const KIND = n => (n >= T.need[2] ? 'mile' : n >= T.need[1] ? 'suite' : n >= T.need[0] ? 'night' : 'none');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// may this character land in this phase, with these low symbols rolled off?
function mayLand(ph, ch, off) {
  const W = T.weight[ph];
  if (ch === 'W') return W.W > 0;
  if (ch === 'N') return W.N > 0;
  const k = CHARS.indexOf(ch);
  return k >= 0 && W[SYMS[k]] > 0 && off.indexOf(SYMS[k]) < 0;
}
function payFor(sym, n) { const f = T.sizeFrom; let k = 0; for (let j = 0; j < f.length; j++) if (n >= f[j]) k = j; return T.pay[sym][k]; }
// size of the ball from its history
function ballSize(ball) {
  let k;
  if (ball.perStep) k = ball.start + ball.steps + ball.nug;
  else { k = 0; for (const t of T.steps) if (ball.count >= t) k++; k += ball.start - 1 + ball.nug; }
  return Math.min(T.mults.length, k);
}
// clusters on a board given as 30 characters (column by column, top to bottom): side-by-side or up-and-down neighbours,
// a wild joins every paying symbol, a cluster needs 5 cells and at least one real symbol
function clusters(g) {
  const out = [];
  SYMS.forEach((sym, k) => {
    const ch = CHARS[k], done = new Set();
    for (let i0 = 0; i0 < CELLS; i0++) {
      if (g[i0] !== ch || done.has(i0)) continue;
      const comp = [], todo = [i0]; done.add(i0);
      while (todo.length) {
        const i = todo.shift(); comp.push(i);
        const c = Math.floor(i / ROWS), r = i % ROWS;
        for (const [dc, dr] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
          const cc = c + dc, rr = r + dr; if (cc < 0 || cc >= COLS || rr < 0 || rr >= ROWS) continue;
          const j = cc * ROWS + rr; if (done.has(j)) continue;
          if (g[j] === ch || g[j] === 'W') { done.add(j); todo.push(j); }
        }
      }
      if (comp.length >= MINC) { comp.sort((a, b) => a - b); out.push({ sym, cells: comp, pay: payFor(sym, comp.length) }); }
    }
  });
  return out;
}
const norm = list => list.map(w => ({ sym: w.sym, cells: w.cells.slice().sort((a, b) => a - b), pay: w.pay })).sort((a, b) => SYMS.indexOf(a.sym) - SYMS.indexOf(b.sym) || a.cells[0] - b.cells[0]);

// one spin from its reveal at ev[i]. o: { phase, ball (changed in place), before, off (symbols rolled off), sure }
function replaySpin(ev, i, o, err) {
  const e0 = ev[i];
  if (!e0 || e0.type !== 'reveal' || typeof e0.board !== 'string' || e0.board.length !== CELLS) { err('a spin without a proper reveal'); return null; }
  const g = e0.board.split(''), scat = [];
  for (let c = 0; c < COLS; c++) {
    let s = 0;
    for (let r = 0; r < ROWS; r++) {
      const ch = g[c * ROWS + r];
      if (ch === 'S') { s++; scat.push([c, r]); }
      else if (!mayLand(o.phase, ch, o.off)) err('a symbol that may not land in ' + o.phase + ': ' + ch);
    }
    if (s > 1) err('two BONUS symbols in one column');
  }
  if (e0.scatters !== scat.length) err('scatter count differs from the board');
  const s0 = ballSize(o.ball);
  if (e0.count !== o.ball.count || e0.size !== s0 || e0.mult !== T.mults[s0 - 1]) err('the ball at the reveal differs from its history');
  let pays = 0, steps = 0, capped = false, mult = T.mults[s0 - 1], stuckAll = 0, nugAll = 0; i++;
  const nugAtOpen = g.indexOf('N') >= 0;
  for (;;) {
    const W = clusters(g), e = ev[i];
    if (!steps && o.sure && !W.length) err('an opening drop without a cluster where one is promised');
    if (!W.length) break;
    if (!e || e.type !== 'win' || !Array.isArray(e.clusters) || !Array.isArray(e.nuggets)) { err('a win the events do not show'); return null; }
    steps++;
    const hit = new Set(); for (const w of W) for (const c of w.cells) hit.add(c);
    const nug = []; for (let c = 0; c < CELLS; c++) if (g[c] === 'N') nug.push(c);
    o.ball.count += hit.size; o.ball.nug += nug.length; o.ball.steps++;
    stuckAll += hit.size; nugAll += nug.length;
    pays += W.reduce((a, w) => a + w.pay, 0);
    const size = ballSize(o.ball); mult = T.mults[size - 1];
    if (!same(norm(e.clusters), norm(W))) err('clusters differ from the replayed board');
    if (!same(e.nuggets, nug) || e.stuck !== hit.size || e.count !== o.ball.count || e.size !== size || e.mult !== mult || e.pays !== pays) err('the ball or the pays of a win differ from the replay');
    i++;
    if (o.before + pays * mult >= T.wincap) { capped = true; break; }
    if (steps >= T.maxSteps) break;
    const te = ev[i];
    if (!te || te.type !== 'tumble' || !Array.isArray(te.drop) || te.drop.length !== COLS) { err('no tumble after a win'); return null; }
    for (let c = 0; c < COLS; c++) {
      const keep = []; for (let r = 0; r < ROWS; r++) { const k = c * ROWS + r; if (!hit.has(k) && g[k] !== 'N') keep.push(g[k]); }
      const s = te.drop[c];
      if (typeof s !== 'string' || s.length !== ROWS - keep.length) { err('the drop does not fit the column'); return null; }
      for (const ch of s) if (!mayLand(o.phase, ch, o.off)) err('a dropped symbol that may not land (BONUS never drops in): ' + ch);
      const col = s.split('').concat(keep);
      for (let r = 0; r < ROWS; r++) g[c * ROWS + r] = col[r];
    }
    i++;
  }
  const win = steps ? pays * mult : 0;
  if (steps && !capped) {
    const se = ev[i];
    if (!se || se.type !== 'spinEnd' || se.pays !== pays || se.mult !== mult || se.win !== win) err('spinEnd differs from pays x ball multiplier');
    i++;
  }
  return { next: i, win, pays, mult, steps, capped, scat, stuck: stuckAll, nuggets: nugAll, nugAtOpen, size: ballSize(o.ball) };
}

// a whole round
function replayRound(b, err, mode) {
  const ev = b.events, CAP = T.wincap;
  if (mode === 'roll') {
    const e0 = ev[0], k = e0 && e0.type === 'bigRoll' ? T.roll.sizes.indexOf(e0.size) : -1;
    if (k < 0 || !(T.roll.w[k] > 0) || e0.mult !== T.mults[e0.size - 1]) { err('One Big Roll does not start at a size from its table'); return null; }
    const ball = { count: 0, start: e0.size, nug: 0, steps: 0, perStep: false };
    const r = replaySpin(ev, 1, { phase: 'roll', ball, before: 0, off: [], sure: true }, err); if (!r) return null;
    if (r.scat.length) err('a BONUS symbol in One Big Roll');
    let i = r.next; const pay = r.capped ? CAP : Math.min(CAP, r.win);
    if (r.capped) { if (!ev[i] || ev[i].type !== 'wincap' || ev[i].win !== CAP) err('max win without wincap'); else i++; }
    if (!ev[i] || ev[i].type !== 'finalWin' || ev[i].win !== pay || i !== ev.length - 1) err('One Big Roll ends wrongly');
    if (b.payoutMultiplier !== pay) err('payoutMultiplier differs from the replayed round');
    return { kind: 'none', fsWin: 0, scat: [], capped: r.capped, openCapped: r.capped, startSize: e0.size, open: r, spins: [], topSize: r.size };
  }
  const ball0 = { count: 0, start: 1, nug: 0, steps: 0, perStep: false };
  const r = replaySpin(ev, 0, { phase: 'base', ball: ball0, before: 0, off: [], sure: false }, err); if (!r) return null;
  let i = r.next, total = r.win, kind = 'none', fsWin = 0, bonusCapped = false, topSize = r.size, spinsPlayed = 0, rolled = 0;
  if (r.capped) { total = CAP; if (!ev[i] || ev[i].type !== 'wincap' || ev[i].win !== CAP) err('max win without wincap'); else i++; }
  else if (r.scat.length >= T.need[0]) {
    kind = KIND(r.scat.length); const K = T.fs[kind], tr = ev[i];
    if (!tr || tr.type !== 'fsTrigger' || tr.kind !== kind || tr.spins !== K.spins || !same(tr.pos, r.scat) || tr.size !== K.start || tr.mult !== T.mults[K.start - 1]) { err('bonus trigger differs from the BONUS symbols on the board or from the rule'); return null; }
    const ball = { count: 0, start: K.start, nug: 0, steps: 0, perStep: !!K.perStep }, off = [];
    i++; let left = K.spins, n = 0;
    while (left > 0) {
      left--; n++;
      if (!ev[i] || ev[i].type !== 'fsSpin' || ev[i].left !== left || ev[i].n !== n) err('free spin counter'); i++;
      // the Steamroller follows its schedule and nothing else
      if (K.roller) while (off.length < K.roller.length && n > K.roller[off.length]) {
        const sr = ev[i], want = SYMS[off.length];
        if (!sr || sr.type !== 'steamroll' || sr.sym !== want) err('the Steamroller did not take ' + want + ' after free spin ' + K.roller[off.length]); else i++;
        off.push(want); rolled++;
      }
      if (ev[i] && ev[i].type === 'steamroll') err('a Steamroller step outside its schedule');
      const s = replaySpin(ev, i, { phase: kind, ball, before: total + fsWin, off, sure: false }, err); if (!s) return null;
      i = s.next; spinsPlayed++; if (s.size > topSize) topSize = s.size;
      if (s.capped) { bonusCapped = true; break; }
      fsWin += s.win;
      if (s.scat.length >= T.need[0]) {
        const add = Math.min(K.add, T.maxSpins - n - left);
        if (add > 0) { left += add; const rt = ev[i]; if (!rt || rt.type !== 'retrigger' || rt.add !== add || rt.left !== left || !same(rt.pos, s.scat)) err('extra spins differ'); i++; }
      }
    }
    if (bonusCapped) { fsWin = CAP - total; if (!ev[i] || ev[i].type !== 'wincap' || ev[i].win !== CAP) err('max win without wincap'); else i++; }
    const fe = ev[i], zs = ballSize(ball);
    if (!fe || fe.type !== 'fsEnd' || fe.win !== fsWin || fe.size !== zs || fe.mult !== T.mults[zs - 1]) err('fsEnd differs'); i++;
    total += fsWin;
  }
  const pay = Math.min(CAP, total);
  if (!ev[i] || ev[i].type !== 'finalWin' || ev[i].win !== pay || i !== ev.length - 1) err('finalWin differs or is not last');
  if (b.payoutMultiplier !== pay) err('payoutMultiplier differs from the replayed round');
  return { kind, fsWin, scat: r.scat, capped: r.capped || bonusCapped, openCapped: r.capped, open: r, topSize, spinsPlayed, rolled };
}

module.exports = { T, KIND, SYMS, CHARS, clusters, ballSize, replaySpin, replayRound };
