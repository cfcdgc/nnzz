// Tail check after the RTP scale: node math/kuyruk.js <mode> [n0]  ->  P(>= 5000x), P(>= 10000x) of the base bet, max-win frequency
const E = require('../engine.js'); const mode = process.argv[2], n0 = +(process.argv[3] || 30000), M = E.MODES[mode], L = E.katmanlar(mode), xs = [], ws = [];
L.forEach(Ly => { const n = Ly.tier === 0 ? n0 : Math.round(n0 / 4); for (let i = 1; i <= n; i++) { xs.push(E.playRound(mode, Ly.taban + i).payoutMultiplier / 100); ws.push(Ly.olasilik / n); } });
let m1 = 0; xs.forEach((x, i) => { m1 += x * ws[i]; }); const k = 0.9622 * M.cost / m1;
const p = t => xs.reduce((a, x, i) => a + (Math.min(x * k, 25000) >= t ? ws[i] : 0), 0);
console.log(mode, 'scale*', k.toFixed(4), 'p5000', p(5000).toExponential(3), 'p10000', p(10000).toExponential(3), 'cap 1/' + Math.round(1 / p(25000)));
