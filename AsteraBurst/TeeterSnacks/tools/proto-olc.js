#!/usr/bin/env node
/* Plays the grey-box prototype in a headless browser (through the machine-wide cdp.js queue, muted) and measures it.
   node tools/proto-olc.js [--kareler]       --kareler also writes the frame strips (qa/proto/<round>-<ms>.jpg)
   Writes qa/proto/sure.json (round length / approach window / near-miss per mode, from the prototype's own timeline over
   natural rounds) and, with --kareler, one frame every 150 ms of showcase rounds whose ids are found with the engine.     */
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'qa', 'proto');
const tmp = path.join(ROOT, 'qa', 'tmp-' + process.pid); fs.mkdirSync(tmp, { recursive: true });
process.env.TMP = process.env.TEMP = tmp; process.env.CDP_PREFIX = 'teeter';
const { open } = require(path.join(ROOT, '..', '..', '..', 'studio-kit', 'kits', 'tools', 'cdp.js'));
const E = require(path.join(ROOT, 'engine.js'));
const KARE = process.argv.includes('--kareler');
fs.mkdirSync(OUT, { recursive: true });
const url = 'file:///' + path.join(ROOT, 'game', 'proto.html').replace(/\\/g, '/');

// ids of showcase rounds, found with the engine (no random loops in the browser)
function findId(mode, layer, pred) { const L = E.katmanlar(mode).find(l => l.ad === layer); for (let i = 1; i < 200000; i++) { const b = E.playRound(mode, L.taban + i); if (pred(b)) return b.id; } throw new Error('no round for ' + mode); }
const kinds = b => b.events.filter(e => ['stuck', 'drop', 'kick', 'dump', 'ticket'].includes(e.type)).map(e => e.type);
const SHOW = [
  ['a-soda1-drop', 'soda1', () => findId('soda1', 'plain', b => kinds(b).join() === 'drop')],
  ['b-soda1-stuck', 'soda1', () => findId('soda1', 'plain', b => kinds(b).join() === 'stuck')],
  ['c-soda1-kick', 'soda1', () => findId('soda1', 'plain', b => kinds(b).join() === 'stuck,kick')],
  ['d-soda1-dump', 'soda1', () => findId('soda1', 'plain', b => kinds(b).join() === 'dump')],
  ['e-soda1-ticket', 'soda1', () => findId('soda1', 'ticket', b => true)],
  ['f-candy5', 'candy5', () => findId('candy5', 'plain', b => kinds(b).includes('drop') && kinds(b).includes('stuck'))],
  ['g-shake', 'shake', () => findId('shake', 'plain', b => true)],
  ['h-goldrow1-night', 'goldrow1', () => findId('goldrow1', 'night', b => true)],
];

(async () => {
  const p = await open({ width: 1280, height: 720 });
  try {
    await p.goto(url + '?clock=manual');
    await p.until('!!window.__T', 15000);
    // timeline statistics over natural rounds
    const modes = Object.keys(E.MODES), res = {};
    for (const m of modes) for (const turbo of [false, true]) {
      if (turbo && !/1$/.test(m) && m !== 'soda5') continue;
      const n = m === 'shake' ? 300 : 2000;
      const s = await p.eval(`__T.stats(${JSON.stringify(m)}, ${n}, ${turbo})`);
      const d = s.map(x => x.dur).sort((a, b) => a - b), q = f => +d[Math.min(d.length - 1, Math.floor(f * d.length))].toFixed(2);
      res[m + (turbo ? '-turbo' : '')] = { n, median: q(0.5), p90: q(0.9), max: +d[d.length - 1].toFixed(2), windowOk: +(s.filter(x => x.window >= 0.5).length / n * 100).toFixed(1), near: +(s.filter(x => x.near).length / n * 100).toFixed(1) };
    }
    console.table(res);
    fs.writeFileSync(path.join(OUT, 'sure.json'), JSON.stringify({ olculdu: new Date().toISOString(), not: 'seconds from VEND to the round end, from the prototype timeline over natural rounds (stand-in RGS draws layers by their exact probability); windowOk = % rounds whose readable approach (spiral starts -> outcome certain) is >= 0.5 s; near = % rounds with a visible near miss (snack hangs after leaning > 30 deg, or the roof box rocks)', modlar: res }, null, 2));
    // first screen, and the same screen after tapping another shelf (the choice changes the printed values)
    await p.eval('__T.step(400)'); await p.shot(path.join(OUT, '00-ilk-ekran.jpg'));
    await p.eval('__T.tap(250, 150); __T.step(100)'); await p.shot(path.join(OUT, '01-goldrow-secili.jpg'));
    await p.eval('__T.tap(250, 330); __T.step(100)');   // back to SODA
    if (KARE) for (const [name, mode, idf] of SHOW) {
      const id = idf();
      await p.eval(`__T.st.turbo=false; __T.play({mode:${JSON.stringify(mode)}, id:${id}})`);
      let ms = 0;
      while (await p.eval('__T.busy()') && ms < 12000) { await p.shot(path.join(OUT, `${name}-${String(ms).padStart(5, '0')}.jpg`)); await p.eval('__T.step(150)'); ms += 150; }
      await p.eval('__T.step(300)');
      console.log(name, mode, id, 'frames', ms / 150);
    }
    // K2 layout reference: shapes only (no text, no bar), a soda can hanging on the edge and the sneaker swinging in
    if (process.argv.includes('--yerlesim')) {
      await p.goto(url + '?clock=manual&yerlesim=1'); await p.until('!!window.__T', 15000);
      const id = SHOW[2][2]();
      await p.eval(`__T.play({mode:'soda1', id:${id}}); 0`);
      const tk = await p.eval(`(() => { const R = __T.st; return null; })()`);
      const tKick = await p.eval(`__T.timeline(__T.E.playRound('soda1', ${id}), false).coins[0].tKick`);
      await p.eval(`__T.step(${Math.round((tKick - 0.06) * 1000)})`);
      fs.mkdirSync(path.join(ROOT, 'art', 'k2'), { recursive: true });
      await p.shot(path.join(ROOT, 'art', 'k2', 'yerlesim.png'));
      console.log('layout reference written at', tKick - 0.06, 's');
    }
    // keyboard: Space starts a round (real clock)
    await p.goto(url);
    await p.until('!!window.__T', 15000);
    const t0 = Date.now(); await p.key('Space');
    const started = await p.until('__T.busy()', 3000);
    await p.until('!__T.busy()', 15000);
    const log = await p.eval('__T.LOG.slice(-1)[0]');
    console.log('space round', started, 'timeline', log && log.dur, 's, wall', ((Date.now() - t0) / 1000).toFixed(2), 's');
    console.log('page errors', p.errors.length ? p.errors : 0);
  } finally { await p.close(); try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) {} }
})().catch(e => { console.error(e); process.exitCode = 1; });
