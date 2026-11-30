#!/usr/bin/env node
/* Analytic mean and standard deviation of a spin without a bonus for a candidate appraisal table.
   The loupe value m is independent of the board, so with A = line pays outside the loupe and w = line pays through it:
   E[X] = E[A] + E[w]E[m],  E[X^2] = E[A^2] + 2E[Aw]E[m] + E[w^2]E[m^2].  Moments come from math/olc.js spin.
   node math/tablo.js '<moments json>' '<weights json>' [scale]      scale multiplies the whole pay table                  */
'use strict';
const M = JSON.parse(process.argv[2]), W = JSON.parse(process.argv[3]), k = +(process.argv[4] || 1);
const V = [2, 3, 5, 10, 25, 50, 100, 250, 500];
const tot = W.reduce((a, b) => a + b, 0); let m1 = 0, m2 = 0; W.forEach((w, i) => { m1 += w / tot * V[i]; m2 += w / tot * V[i] * V[i]; });
const EX = k * (M.EA + M.Ew * m1), EX2 = k * k * (M.EA2 + 2 * M.EAw * m1 + M.Ew2 * m2);
console.log(JSON.stringify({ meanValue: +m1.toFixed(3), meanSq: +m2.toFixed(1), payX: +EX.toFixed(4), rawX: +(k * (M.EA + M.Ew)).toFixed(4), sd: +Math.sqrt(EX2 - EX * EX).toFixed(3),
  seenOneIn: { x25: +(tot / W.slice(4).reduce((a, b) => a + b, 0)).toFixed(0), x100: +(tot / W.slice(6).reduce((a, b) => a + b, 0)).toFixed(0), x250: +(tot / W.slice(7).reduce((a, b) => a + b, 0)).toFixed(0) } }));
