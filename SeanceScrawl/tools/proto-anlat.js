#!/usr/bin/env node
/* Writes what a player SEES in 50 prototype rounds (no rules, no design notes): for the blind player check of the fun gate.
   node tools/proto-anlat.js  ->  qa/proto/kor-tur-kaydi.txt                                                              */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const E = require(path.join(ROOT, 'engine.js')), P = require(path.join(ROOT, 'game', 'proto-timeline.js'));
let a = 4049;
const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function pick(mode) { const B = E.design(mode).books; let s = 0; const c = B.map(b => (s += b.w * b.k)); const x = rnd() * s; let lo = 0, hi = c.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (c[m] < x) lo = m + 1; else hi = m; } return B[lo].first + Math.floor(rnd() * B[lo].k); }
const name = m => ({ '.': 'MOON', no: 'NO', yes: 'YES', seal: 'SEAL', goodbye: 'GOODBYE' }[m] || "'" + m + "'");
const lines = ['What the screen shows in 50 rounds of a grey-box prototype (normal speed, bet $1). Times are seconds after the player pressed the big button.', ''];
const order = []; for (let i = 0; i < 50; i++) order.push(i < 6 ? 'granny' : ['granny', 'twins', 'poltergeist'][Math.floor(rnd() * 3)]);
order.splice(20, 0, 'midnight');
order.forEach((mode, i) => {
  const b = E.playRound(mode, pick(mode)), tl = P.build(b, mode, 1), out = [];
  for (const m of tl.moves) {
    const who = mode === 'twins' ? (m.t ? 'right pointer' : 'left pointer') : 'pointer';
    if (m.kind === 'probe') out.push(`${m.t0.toFixed(1)}s ${who} drifts toward ${name(m.near)}`);
    if (m.kind === 'wobble') out.push(`${m.t0.toFixed(1)}s ${who} hesitates, trembling`);
    if (m.kind === 'wander') out.push(`${m.t0.toFixed(1)}s ${who} circles slowly over the digits without touching one`);
  }
  for (const f of tl.fx) {
    const who = mode === 'twins' ? (f.at ? 'right' : 'left') : '';
    if (f.kind === 'write') out.push(`${f.t.toFixed(1)}s lands on ${f.text.slice(-1) === '.' ? 'MOON' : "'" + f.text.slice(-1) + "'"}; ${who} slate shows "${f.text}"`);
    if (f.kind === 'rub') out.push(`${f.t.toFixed(1)}s lands on NO; ${who} slate "${f.was}" rubbed back to "${f.text || '(empty)'}"`);
    if (f.kind === 'yes') out.push(`${f.t.toFixed(1)}s lands on YES; ${who} slate shows "${f.text}" x2`);
    if (f.kind === 'seal') out.push(`${f.t.toFixed(1)}s lands on the SEAL: board flips over, ${who} answer x10`);
    if (f.kind === 'goodbye') out.push(`${f.t.toFixed(1)}s ${who} pointer lands on GOODBYE, candles go out`);
    if (f.kind === 'stamp') { const c = E.MODES[mode].cost * 100; out.push(f.x < c ? `${f.t.toFixed(1)}s no stamp; under the slate in small grey: "${c > 100 ? 'returns $' + (f.x / 100).toFixed(2) + ' of the $' + (c / 100) + ' paid' : 'returns x' + (f.x / 100).toString()}"` : `${f.t.toFixed(1)}s Madame presses a ${f.x >= 10 * c ? 'big GOLD' : 'red'} stamp on the board edge: "x${(f.x / 100).toString()}"`); }
  }
  out.sort((x, y) => parseFloat(x) - parseFloat(y));
  const label = mode === 'midnight' ? 'MIDNIGHT 80x (bought from the clock)' : mode.toUpperCase() + ' portrait selected';
  lines.push(`Round ${i + 1} [${label}] ends at ${tl.total.toFixed(1)}s, win ${b.payoutMultiplier ? '$' + (b.payoutMultiplier / 100 * (mode === 'midnight' ? 1 : 1)).toFixed(2) : '$0'}`);
  for (const o of out) lines.push('   ' + o);
});
fs.writeFileSync(path.join(ROOT, 'qa', 'proto', 'kor-tur-kaydi.txt'), lines.join('\n') + '\n');
console.log(lines.length, 'lines');
