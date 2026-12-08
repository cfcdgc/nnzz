'use strict';
/* Chameleon Showcase — the rules written again, independently of engine.js, for math/verify.js.
   A round is replayed from its events only: the board is read from the reveal, the tongue's wilds are checked against the
   cells they may take, every run is re-found here with regular expressions on the row/column strings (not with the engine's
   loop) and re-priced (pay x 2 per wild x the bell), the Smash Round is followed respin by respin (held diamonds, the
   respin counter, full columns and the alarm), the free spins are followed spin by spin (sticky wilds, the bell, retriggers,
   the Blue Heart prize and floor), and the max-win cap is applied here. Only the tables in T are read from the engine:
   what may be drawn, never how a round is played. */
const E = require('../engine.js');
const T = E.T, COLS = 7, ROWS = 5, CELLS = COLS * ROWS;
const JEWELS = 'TJQKAPSHC';                     // typed here a second time; verify.js compares it with the engine's
const KIND = n => (n >= 5 ? 'blue' : n === 4 ? 'crown' : n === 3 ? 'lights' : 'none');
const SPINS = { lights: 10, crown: 12, blue: 10 }, RETRIG = 2, ADD = 3, MAX_SPINS = 25, NEED = 6, RESPINS = 3, BUY_DIAMONDS = 10;
const BELL = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200, 250];
const ALARM = [1, 2, 3, 5, 10, 15, 25, 50];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isJewel = ch => JEWELS.indexOf(ch) >= 0;
const valueOk = (key, v) => { const i = T.values.indexOf(v); return i >= 0 && T.valueW[key][i] > 0; };
const tongueMax = key => { const w = T.tongue[key]; let m = 0; for (let k = 0; k < w.length; k++) if (w[k] > 0) m = k; return m; };

// line strings of a board (array of chars): 5 rows of 7, then 7 columns of 5
function lines(board) {
  const out = [];
  for (let r = 0; r < ROWS; r++) { let s = ''; for (let c = 0; c < COLS; c++) s += board[c * ROWS + r]; out.push({ dir: 'row', idx: r, s }); }
  for (let c = 0; c < COLS; c++) { let s = ''; for (let r = 0; r < ROWS; r++) s += board[c * ROWS + r]; out.push({ dir: 'col', idx: c, s }); }
  return out;
}
// every run of a board, priced: { dir, idx, from, len, sym, pay, wilds, mult, win }
function winners(board, bell) {
  const out = [];
  for (const L of lines(board)) {
    for (const sym of JEWELS) {
      const re = new RegExp('[' + sym + 'W]+', 'g'); let m;
      while ((m = re.exec(L.s))) {
        const t = m[0];
        if (t.length < 3 || t.indexOf(sym) < 0) continue;
        const w = t.split('').filter(x => x === 'W').length, pay = T.pay[sym][t.length - 3];
        out.push({ dir: L.dir, idx: L.idx, from: m.index, len: t.length, sym, pay, wilds: w, mult: Math.pow(2, w) * bell, win: pay * Math.pow(2, w) * bell });
      }
    }
    // wilds alone: 3+ wilds with no jewel touching either end pay as the Crown
    const re = /W+/g; let m;
    while ((m = re.exec(L.s))) {
      const t = m[0], a = L.s[m.index - 1], z = L.s[m.index + t.length];
      if (t.length < 3 || (a && isJewel(a)) || (z && isJewel(z))) continue;
      const pay = T.pay.C[t.length - 3];
      out.push({ dir: L.dir, idx: L.idx, from: m.index, len: t.length, sym: 'C', pay, wilds: t.length, mult: Math.pow(2, t.length) * bell, win: pay * Math.pow(2, t.length) * bell });
    }
  }
  return out;
}
const key = r => [r.dir, r.idx, r.from, r.len, r.sym, r.pay, r.wilds, r.mult, r.win].join(':');
const sortRuns = a => a.map(key).sort();

// one spin from its reveal at ev[i]. o: { phase, open, sticky (Uint8Array, changed in place), bell (ref), before, mode }
// returns { next, win, scat, diamonds, tongue }
function replaySpin(ev, i, o, err) {
  const e0 = ev[i], ph = o.phase, free = ph === 'lights' || ph === 'crown' || ph === 'blue', sticky = o.sticky;
  if (!e0 || e0.type !== 'reveal' || typeof e0.board !== 'string' || e0.board.length !== CELLS) { err('a spin without a proper reveal'); return null; }
  if (e0.gameType !== (o.open ? 'basegame' : 'freegame')) err('gameType differs');
  const held = []; for (let c = 0; c < CELLS; c++) if (sticky[c]) held.push([(c / ROWS) | 0, c % ROWS]);
  if (held.length ? !same(e0.held, held) : e0.held !== undefined) err('the wilds on the case differ from the ones that stayed');
  const board = e0.board.split(''), scat = [], dia = [];
  for (let c = 0; c < COLS; c++) {
    let s = 0;
    for (let r = 0; r < ROWS; r++) {
      const cell = c * ROWS + r, ch = board[cell];
      if (sticky[cell]) { if (ch !== 'W') err('a cell with a wild that stayed does not show it'); continue; }
      if (ch === 'B') { s++; scat.push([c, r]); }
      else if (ch === 'D') { dia.push(cell); if (free) err('a diamond in a free spin'); }
      else if (!isJewel(ch)) err('a symbol that may not land: ' + ch);
    }
    if (s > 1) err('two sirens in one column');
  }
  if (!same(e0.bonus, scat) || e0.scatters !== scat.length) err('the siren list differs from the board');
  // diamonds: listed in cell order with a value they may carry
  const vKey = ph === 'smash' ? 'buy' : 'base';
  const dl = e0.diamonds || [];
  if (dl.length !== dia.length || dl.some((d, k) => d[0] * ROWS + d[1] !== dia[k] || !valueOk(vKey, d[2]))) err('the diamond list differs from the board');
  if (ph === 'smash' && (dia.length !== BUY_DIAMONDS || scat.length)) err('One Smash does not open with exactly 10 diamonds and no siren');
  if (o.noDia && dia.length) err('a bought bonus opens with diamonds');
  if (o.open) {
    const ant = []; let seen = 0;
    for (let c = 0; c < COLS; c++) { ant.push(seen >= 2 ? 1 : 0); if (scat.some(x => x[0] === c)) seen++; }
    if (!same(e0.anticipation, ant)) err('anticipation differs from the sirens on screen');
  } else if (e0.anticipation !== undefined) err('anticipation in a free spin');
  let j = i + 1, tongue = [];
  // the tongue: 0..max wilds on cells that hold a jewel
  if (ev[j] && ev[j].type === 'tongue') {
    const t = ev[j]; tongue = t.wilds || [];
    const tk = ph === 'ante' ? 'base' : ph;
    if (!tongue.length || tongue.length > tongueMax(tk)) err('the tongue takes more wilds than its table allows');
    const cells = tongue.map(([c, r]) => c * ROWS + r);
    if (cells.some((x, k) => k && x <= cells[k - 1])) err('tongue wilds not in cell order');
    for (const x of cells) { if (!isJewel(board[x])) err('the tongue licked a cell without a jewel'); board[x] = 'W'; if (ph === 'lights' || ph === 'blue') sticky[x] = 1; }
    if (ph === 'crown' || ph === 'blue') {
      const from = o.bell.v; o.bell.v = Math.min(BELL.length - 1, o.bell.v + cells.length);
      if (o.bell.v !== from ? !same(t.bell, { from: BELL[from], to: BELL[o.bell.v] }) : t.bell !== undefined) err('the bell step differs');
    } else if (t.bell !== undefined) err('a bell outside Crown Room / Blue Heart');
    j++;
  }
  const bell = ph === 'crown' || ph === 'blue' ? BELL[o.bell.v] : 1;
  const runs = winners(board, bell);
  let win = 0, pays = 0; for (const r of runs) { win += r.win; pays += r.pay; }
  if (runs.length) {
    const w = ev[j];
    if (!w || w.type !== 'win') err('a spin with runs shows no win');
    else {
      if (!same(sortRuns(w.runs), sortRuns(runs))) err('the runs differ from the board');
      if (w.win !== win || w.pays !== pays) err('the spin win differs');
      if (bell > 1 ? w.bell !== bell : w.bell !== undefined) err('the bell on the win differs');
      j++;
    }
  } else if (ev[j] && ev[j].type === 'win') err('a win without a run');
  return { next: j, win, scat, diamonds: dl, tongue };
}

// Smash Round from smashStart at ev[i]; returns { next, win (before the cap), level, count }
function replaySmash(ev, i, diamonds, vKey, level0, err) {
  const s = ev[i];
  if (!s || s.type !== 'smashStart') { err('6+ diamonds without a Smash Round'); return null; }
  if (!same(s.diamonds, diamonds)) err('the Smash Round does not hold the diamonds of the board');
  const held = new Array(CELLS).fill(0);
  for (const d of diamonds) held[d[0] * ROWS + d[1]] = d[2];
  const full = () => { let n = 0; for (let c = 0; c < COLS; c++) { let f = 1; for (let r = 0; r < ROWS; r++) if (!held[c * ROWS + r]) f = 0; n += f; } return n; };
  let level = Math.min(ALARM.length - 1, level0 + full()), left = RESPINS, count = diamonds.length, n = 0;
  if (s.left !== left || s.level !== level || s.mult !== ALARM[level]) err('the Smash Round starts differently');
  let j = i + 1;
  while (left > 0 && count < CELLS) {
    const e = ev[j];
    if (!e || e.type !== 'smashSpin') { err('the Smash Round stops early'); return null; }
    n++;
    if (e.n !== n) err('respin number differs');
    let prev = -1;
    for (const [c, r, v] of e.add) {
      const cell = c * ROWS + r;
      if (held[cell] || cell <= prev || !valueOk(vKey, v)) err('a respin diamond on a held cell, out of order or with a value it may not carry');
      held[cell] = v; prev = cell;
    }
    count += e.add.length;
    left = e.add.length ? RESPINS : left - 1;
    if (e.left !== left) err('the respin counter differs');
    const lv = Math.min(ALARM.length - 1, level0 + full());
    if (lv !== level ? e.level !== lv || e.mult !== ALARM[lv] : e.level !== undefined) err('the alarm level differs');
    level = lv; j++;
  }
  const end = ev[j];
  let sum = 0; for (const v of held) sum += v;
  const jewel = count === CELLS ? T.jewel : 0, win = (sum + jewel) * ALARM[level];
  if (!end || end.type !== 'smashEnd' || end.count !== count || end.sum !== sum || end.level !== level || end.mult !== ALARM[level] || end.win !== win || (jewel ? end.jewel !== jewel : end.jewel !== undefined)) err('the Smash Round pays differently');
  return { next: j + 1, win, level, count };
}

// a whole round from its events; returns a summary for verify.js
function replayRound(book, err, mode) {
  const ev = book.events, CAP = T.wincap;
  const sticky = new Uint8Array(CELLS), bell = { v: 0 };
  const phase = mode === 'onesmash' ? 'smash' : (mode === 'base' || mode === 'ante') ? mode : 'base';
  const sp = replaySpin(ev, 0, { phase, open: true, sticky, bell, noDia: !(mode === 'base' || mode === 'ante' || mode === 'onesmash') }, err);
  if (!sp) return null;
  let j = sp.next, total = 0, capped = false, kind = 'none', fsWin = 0, smash = null, floor = false;
  const open = { scat: sp.scat, diamonds: sp.diamonds.length, tongue: sp.tongue, openWin: sp.win };
  if (sp.win >= CAP) { capped = true; total = CAP; if (!ev[j] || ev[j].type !== 'wincap') err('max win not marked'); else j++; }
  else {
    total = sp.win;
    if (sp.diamonds.length >= NEED) {
      smash = replaySmash(ev, j, sp.diamonds, mode === 'onesmash' ? 'buy' : 'base', mode === 'onesmash' ? T.buyAlarm : 0, err);
      if (!smash) return null;
      j = smash.next;
      let w = smash.win;
      if (total + w >= CAP) { w = CAP - total; capped = true; if (!ev[j] || ev[j].type !== 'wincap') err('Smash Round max win not marked'); else j++; }
      total += w; smash.paid = w;
    } else if (ev[j] && ev[j].type === 'smashStart') err('a Smash Round without 6 diamonds');
    if (!capped && sp.scat.length >= 3) {
      kind = KIND(sp.scat.length);
      const t = ev[j];
      if (!t || t.type !== 'fsTrigger' || t.kind !== kind || t.spins !== SPINS[kind] || !same(t.bonus, sp.scat)) { err('the bonus does not follow the sirens'); return null; }
      sticky.fill(0); bell.v = T.bellStart[kind] || 0;
      if (kind === 'lights' ? t.bell !== undefined : t.bell !== BELL[bell.v]) err('the bonus bell starts differently');
      if (kind === 'blue') {
        const w = t.wilds || [];
        if (w.length !== T.blueWilds || t.prize !== T.bluePrize) err('Blue Heart opens differently');
        for (const [c, r] of w) sticky[c * ROWS + r] = 1;
        fsWin = T.bluePrize;
      } else if (t.wilds !== undefined || t.prize !== undefined) err('wilds or a prize at the start of ' + kind);
      j++;
      let left = SPINS[kind], n = 0;
      while (left > 0) {
        const f = ev[j];
        left--; n++;
        if (!f || f.type !== 'fsSpin' || f.n !== n || f.left !== left) { err('free spin counter differs'); return null; }
        const r = replaySpin(ev, j + 1, { phase: kind, open: false, sticky, bell }, err);
        if (!r) return null;
        j = r.next;
        if (total + fsWin + r.win >= CAP) { capped = true; break; }
        fsWin += r.win;
        if (r.scat.length >= RETRIG) {
          const add = Math.min(ADD, MAX_SPINS - n - left);
          if (add > 0) { left += add; const e = ev[j]; if (!e || e.type !== 'retrigger' || e.add !== add || e.left !== left || !same(e.bonus, r.scat)) err('retrigger differs'); else j++; }
        }
        if (ev[j] && ev[j].type === 'retrigger') err('a retrigger that should not be');
      }
      if (capped) { fsWin = CAP - total; if (!ev[j] || ev[j].type !== 'wincap') err('max win in the bonus not marked'); else j++; }
      else if (kind === 'blue' && fsWin < T.cost.mystery * 100) {
        const to = Math.min(T.cost.mystery * 100, CAP - total), e = ev[j];
        if (!e || e.type !== 'floor' || e.from !== fsWin || e.to !== to) err('the Blue Heart floor is not shown'); else j++;
        fsWin = to; floor = true;
      }
      const e = ev[j];
      if (!e || e.type !== 'fsEnd' || e.kind !== kind || e.spins !== n || e.win !== fsWin) err('fsEnd differs');
      j++;
      total += fsWin;
    } else if (ev[j] && ev[j].type === 'fsTrigger') err('a bonus without 3 sirens');
  }
  const fin = ev[j];
  if (!fin || fin.type !== 'finalWin' || j !== ev.length - 1) err('events after the round or finalWin missing');
  const pm = Math.min(CAP, total);
  if (!fin || fin.win !== pm || book.payoutMultiplier !== pm) err('the payout differs from the replay: ' + pm);
  return { scat: open.scat, diamonds: open.diamonds, tongue: open.tongue, openWin: open.openWin, kind, fsWin, smash, capped, floor, openCapped: sp.win >= CAP };
}

module.exports = { T, KIND, JEWELS, replayRound, replaySpin, replaySmash, winners };
