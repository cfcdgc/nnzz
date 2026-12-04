#!/usr/bin/env node
/* Grey-box prototype capture (B2 / G0 evidence). Port 8961 (static server), browser through studio-kit cdp.js (queued, muted).
   node tools/proto-kayit.js
   1. manual clock: six chosen rounds, a frame every 0.4 s (--yalniz-kare: only this part, into qa/proto/kare-v2) -> qa/proto/kare/<round>-<t>.jpg
   2. real clock: 60 rounds played through the page (wall time vs schedule) -> qa/proto/sureler.json
   3. input check: clicks on the tray, the letter selector, the bet, Space -> qa/proto/girdi.json                    */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'qa', 'proto');
const TMP = path.join(ROOT, 'qa', 'tmp-' + process.pid); fs.mkdirSync(TMP, { recursive: true }); process.env.TMP = process.env.TEMP = TMP;
process.env.CDP_PREFIX = 'foldwing';
const { open } = require(path.join(ROOT, '..', '..', 'studio-kit', 'kits', 'tools', 'cdp.js'));
const E = require(path.join(ROOT, 'engine.js'));
const PORT = 8961, ONLY_FRAMES = process.argv.includes('--yalniz-kare'), STEP = 0.4, KARE = ONLY_FRAMES ? 'kare-v2' : 'kare';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const srv = http.createServer((req, res) => { const p = path.join(ROOT, 'game', decodeURIComponent(req.url.split('?')[0])); if (!p.startsWith(path.join(ROOT, 'game'))) { res.writeHead(403); return res.end(); }
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(d); }); });

// find example ids with the engine (no random play loops)
function find(mode, layerTier, pred) { const L = E.katmanlar(mode).find(l => l.tier === layerTier); for (let n = 1; n < 20000; n++) { const b = E.playRound(mode, L.taban + n); if (pred(b)) return b.id; } throw new Error('no example ' + mode); }
const letters = b => b.events.filter(e => e.type === 'letter');
const ROUNDS = [
  ['a-glider-kilpayi', 'glider', find('glider', 3, b => { const e = letters(b)[0]; return e.near && E.wallOf(e.fold)[e.near[0]][e.near[1]] > e.deger * 2 && e.gust; })],
  ['b-glider-sepet', 'glider', find('glider', 0, b => letters(b)[0].where === 'basket')],
  ['c-stunt-cerceve', 'stunt', find('stunt', 0, b => { const e = letters(b)[0]; return e.where === 'frame' && e.r === 0 && e.loop; })],
  ['d-dart5', 'dart5', find('dart5', 3, b => letters(b).filter(e => e.end === 'miss').length === 1)],
  ['e-express', 'express', find('express', 5, () => true)],
  ['f-glider-airmail', 'glider', find('glider', 6, () => true)],
];

(async () => {
  await new Promise(r => srv.listen(PORT, '127.0.0.1', r));
  fs.mkdirSync(path.join(OUT, KARE), { recursive: true });
  const p = await open({ width: 1280, height: 720 });
  const res = { rounds: {}, errors: [] };
  try {
    // 1. manual clock frames
    await p.goto(`http://127.0.0.1:${PORT}/proto.html?clock=manual`);
    await p.until('!!window.__proto');
    await p.shot(path.join(OUT, KARE, '0-bos-glider.jpg'));
    for (const f of ['dart', 'stunt']) { await p.eval(`__proto.press('fold-${f}'); __proto.step(0.12); 1`); await p.shot(path.join(OUT, KARE, `0-cevir-${f}.jpg`)); await p.eval(`__proto.step(0.3); 1`); await p.shot(path.join(OUT, KARE, `0-bos-${f}.jpg`)); }
    await p.eval(`__proto.press('fold-glider'); __proto.step(0.4); 1`);
    for (const [name, mode, id] of ROUNDS) {
      await p.eval(`__proto.st.round=null; __proto.play('${mode}', ${id}).then(r => window.__last = r); 1`);
      let t = 0, k = 0, frames = [];
      while (await p.eval('!!__proto.st.round')) {
        await p.eval('__proto.step(1/30); 1'); t += 1 / 30;
        if (t >= k * STEP - 1e-6) { const f = `${name}-${String(Math.round(k * STEP * 10)).padStart(2, '0')}.jpg`; await p.shot(path.join(OUT, KARE, f)); frames.push(f); k++; }
        if (t > 12) { res.errors.push('round did not end ' + name); break; }
      }
      await p.eval('__proto.step(1/30); 1'); const f = `${name}-son.jpg`; await p.shot(path.join(OUT, KARE, f)); frames.push(f);
      res.rounds[name] = { mode, id, simSeconds: +t.toFixed(2), frames, rec: await p.eval('window.__last') };
    }
    if (ONLY_FRAMES) throw 'frames-only';
    // 3. input on the real page (real clock)
    await p.goto(`http://127.0.0.1:${PORT}/proto.html`);
    await p.until('!!window.__proto');
    const inp = {};
    await p.click(55 + 30 + 220, 515 + 40); inp.trayStunt = await p.eval('__proto.st.fold');          // third fold on the tray
    await p.click(320 + 142 + 44 + 20, 648 + 22); inp.letters3 = await p.eval('__proto.st.letters');    // selector "3"
    await p.click(320 + 410, 648 + 29); inp.betUp = await p.eval('__proto.st.bet');                    // bet +
    await p.click(320 + 306, 648 + 29); inp.betDown = await p.eval('__proto.st.bet');
    await p.click(370 + 50, 515 + 40); inp.expressCard = await p.eval('__proto.st.confirm');           // Express Post tag opens the card
    await p.key('Escape'); inp.cardClosed = !(await p.eval('__proto.st.confirm'));
    await p.click(320 + 142 + 20, 648 + 22); inp.letters1 = await p.eval('__proto.st.letters');
    await p.click(55 + 110, 515 + 40); inp.trayGlider = await p.eval('__proto.st.fold');
    const bal0 = await p.eval('__proto.st.bal');
    await p.key('Space'); await p.wait(150); inp.spaceStarts = await p.eval('!!__proto.st.round'); inp.balanceDropped = bal0 - await p.eval('__proto.st.bal');
    await p.until('!__proto.st.round', 20000);
    await p.eval(`__proto.st.bal = 0.5; 1`); await p.key('Space'); await p.wait(100); inp.lowBalanceNoRound = !(await p.eval('!!__proto.st.round'));
    await p.eval(`__proto.st.bal = 1000; 1`);
    res.input = inp;
    // 2. real clock: 60 rounds (40 glider, 10 stunt, 10 glider3), wall time against the schedule
    const real = [];
    for (const [mode, n] of [['glider', 40], ['stunt', 10], ['glider3', 10]]) for (let i = 0; i < n; i++) real.push(await p.eval(`__proto.play('${mode}')`));
    res.real = real;
    // turbo: 10 glider rounds
    await p.eval(`__proto.st.turbo = true; 1`);
    const turbo = []; for (let i = 0; i < 10; i++) turbo.push(await p.eval(`__proto.play('glider')`));
    res.turbo = turbo;
    res.pageErrors = p.errors;
  } catch (e) { if (e !== 'frames-only') res.errors.push(String(e && e.stack || e)); }
  finally { await p.close(); srv.close(); try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {} }
  fs.writeFileSync(path.join(OUT, ONLY_FRAMES ? 'kayit-kare.json' : 'kayit.json'), JSON.stringify(res, null, 1));
  const q = (a, f) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(f * s.length))]; };
  const w = (res.real || []).filter(Boolean).map(r => r.wall), sc = (res.real || []).filter(Boolean).map(r => r.sched), tw = (res.turbo || []).filter(Boolean).map(r => r.wall);
  if (w.length) console.log('real rounds', w.length, 'median wall', q(w, 0.5), 'p90', q(w, 0.9), 'max', Math.max(...w), '| median schedule', q(sc, 0.5), '| turbo median', q(tw, 0.5));
  console.log('input', JSON.stringify(res.input), 'errors', res.errors.length, res.errors.slice(0, 3), 'pageErrors', (res.pageErrors || []).slice(0, 3));
})();
