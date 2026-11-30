#!/usr/bin/env node
/* Proof that the replay in math/verify_rules.js catches damaged books: natural rounds are played with engine.js, damaged on
   purpose in one place and replayed; every damage must be reported, every clean round must pass.   node math/bozuk-test.js */
'use strict';
const E = require('../engine.js');
const { replayRound } = require('./verify_rules.js');
const clone = b => JSON.parse(JSON.stringify(b));
const errs = (b, mode) => { const e = []; replayRound(b, m => e.push(m), mode); return e; };
const find = (mode, from, test) => { for (let id = from; id < from + 20000; id++) { const b = clone(E.playRound(mode, id)); if (test(b)) return b; } throw new Error('no round for ' + mode); };
const has = (b, t) => b.events.some(e => e.type === t);
const first = (b, t) => b.events.find(e => e.type === t);
const flip = ch => (ch === '1' ? '2' : '1');
const cases = [
  ['base', 1, b => has(b, 'win'), 'a line multiplier changed', b => { first(b, 'win').lines[0].mult += 1; }],
  ['base', 1, b => has(b, 'win'), 'a line pay changed', b => { first(b, 'win').lines[0].pay += 1; }],
  ['base', 1, b => has(b, 'win'), 'the spin win changed', b => { first(b, 'win').win += 1; }],
  ['base', 1, b => has(b, 'win'), 'a winning line removed', b => { first(b, 'win').lines.pop(); }],
  ['base', 1, b => has(b, 'win'), 'a board symbol changed on reel 1', b => { const r = b.events[0]; r.board = flip(r.board[0]) + r.board.slice(1); }],
  ['base', 1, b => !has(b, 'win'), 'a win added to a losing board', b => { b.events.splice(1, 0, { type: 'win', lines: [{ line: 0, sym: 'L1', count: 3, pay: 8, mult: 1 }], pays: 8, win: 8 }); }],
  ['base', 1, b => has(b, 'win'), 'the price tag value replaced by one the table does not carry', b => { b.events[0].value = 7; }],
  ['base', 1, b => true, 'the loupe moved to reel 5', b => { b.events[0].lens = [4, 0, 1, 1]; }],
  ['base', 1, b => true, 'a wild put on reel 1', b => { const r = b.events[0]; r.board = 'W' + r.board.slice(1); }],
  ['base', 1, b => true, 'payoutMultiplier changed', b => { b.payoutMultiplier += 1; }],
  ['base', 1, b => true, 'finalWin changed', b => { b.events.at(-1).win += 1; }],
  ['base', 10000000, b => true, 'the bonus trigger removed', b => { b.events = b.events.filter(e => e.type !== 'fsTrigger'); }],
  ['iou', 1, b => has(b, 'ledger'), 'an I.O.U. ledger entry changed', b => { const e = b.events.find(x => x.type === 'ledger' && x.add); e.total += 1; }],
  ['iou', 1, b => b.events.some(x => x.type === 'ledger' && x.paid), 'the ledger not cleared after it was paid', b => { b.events.find(x => x.type === 'ledger' && x.paid).total = 3; }],
  ['iou', 1, b => true, 'a free spin dropped', b => { const i = b.events.findIndex(e => e.type === 'fsSpin'); let j = i + 1; while (b.events[j].type !== 'fsSpin') j++; b.events.splice(i, j - i); }],
  ['iou', 1, b => true, 'the bonus total changed', b => { first(b, 'fsEnd').win += 1; }],
  ['tag', 1, b => true, 'a starting tag value changed', b => { first(b, 'fsTrigger').tags[0][2] = 500; }],
  ['tag', 1, b => true, 'a sticky tag total changed', b => { b.events.find(e => e.type === 'reveal' && e.tag !== undefined).tag += 1; }],
  ['mystery', 20000000, b => true, 'the Paid in Full ledger changed', b => { b.events.find(e => e.type === 'reveal' && e.ledger !== undefined).ledger += 1; }],
  ['mystery', 20000000, b => true, 'the Paid in Full loupe shrunk to one cell', b => { const e = b.events.find(x => x.type === 'reveal' && x.lens[2] === 2); e.lens = [e.lens[0], e.lens[1], 1, 1]; }],
  ['offer', 1, b => true, 'a Final Offer wild replaced', b => { const r = b.events[0]; r.board = r.board.slice(0, 4) + '1' + r.board.slice(5); }],
  ['offer', 1, b => true, 'a ticket put into a Final Offer spin', b => { const r = b.events[0]; r.board = r.board.slice(0, 16) + 'S' + r.board.slice(17); r.scatters = 1; }],
];
let bad = 0, clean = 0;
for (const mode of Object.keys(E.MODES)) for (const from of E.strataFor(mode).map(s => s.from)) for (let id = from; id < from + 300; id++) { clean++; if (errs(clone(E.playRound(mode, id)), mode).length) { bad++; console.log('FAIL clean round reported: ' + mode + ' ' + id); } }
for (const [mode, from, pick, name, damage] of cases) {
  const b = find(mode, from, pick); damage(b);
  const e = errs(b, mode);
  if (!e.length) { bad++; console.log('FAIL not caught: ' + name); } else console.log('caught  ' + name.padEnd(62) + ' -> ' + e[0]);
}
console.log(clean + ' clean rounds pass, ' + (cases.length) + ' damaged books, ' + bad + ' failures');
console.log(bad ? 'Some checks failed.' : 'All damaged books were caught.');
process.exitCode = bad ? 1 : 0;
