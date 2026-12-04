#!/usr/bin/env node
/* Plays the grey-box prototype in a headless browser (muted; the studio-kit cdp.js queue).
   1) Real clock: N rounds per spirit started with the Space key (spirit chosen by clicking its portrait), wall-clock length
      of every round against the timeline plan.  2) Manual clock: a frame strip (choice screens + one round every 150 ms).
   node tools/proto-oyna.js [rounds per spirit, default 20]  ->  qa/proto/oyna.json, qa/proto/kare-*.jpg               */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), KOK = path.join(ROOT, '..', '..');
const { open } = require(path.join(KOK, 'studio-kit', 'kits', 'tools', 'cdp.js'));
const N = +(process.argv[2] || 20), OUT = path.join(ROOT, 'qa', 'proto');
const URL = 'file:///' + path.join(ROOT, 'game', 'proto.html').replace(/\\/g, '/');
const PORTRAIT = { granny: [130, 202], twins: [130, 362], poltergeist: [130, 522] };
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const p = await open({ width: 1280, height: 720 });
  const res = { url: URL, rounds: {}, errors: [] };
  try {
    // ---- 1) real clock ----
    await p.goto(URL + '?seed=11');
    await p.until('!!window.__proto', 10000);
    for (const mode of ['granny', 'twins', 'poltergeist']) {
      await p.click(...PORTRAIT[mode]);
      const chosen = await p.eval('__proto.S.mode');
      if (chosen !== mode) res.errors.push('portrait click did not call ' + mode + ' (got ' + chosen + ')');
      for (let i = 0; i < N; i++) {
        await p.key('Space', ' ');
        await p.until('__proto.busy()', 3000);
        await p.until('!__proto.busy()', 20000);
        await p.wait(150);
      }
    }
    const log = await p.eval('__proto.log()');
    for (const r of log) (res.rounds[r.mode] || (res.rounds[r.mode] = [])).push(r);
    res.summary = Object.fromEntries(Object.entries(res.rounds).map(([m, L]) => {
      const w = L.map(r => r.wall).sort((a, b) => a - b), d = L.map(r => r.wall - r.planned);
      return [m, { n: L.length, wallMedian: w[Math.floor(w.length / 2)], wallMax: w[w.length - 1], meanLag: +(d.reduce((a, b) => a + b, 0) / d.length).toFixed(3), wins: L.filter(r => r.win > 0).length, nearMiss: L.filter(r => r.near.length).length }];
    }));
    // ---- 2) frame strip with the manual clock ----
    await p.goto(URL + '?clock=manual&seed=3');
    await p.until('!!window.__proto', 10000);
    const shot = async name => { await p.shot(path.join(OUT, 'kare-' + name + '.jpg')); };
    for (const m of ['granny', 'twins', 'poltergeist']) { await p.eval(`__proto.setMode('${m}'); __proto.draw(); 1`); await shot('0-' + m); }
    await p.eval(`__proto.onTap(1160, 90); __proto.draw(); 1`); await shot('0-midnight-card');
    await p.eval(`__proto.onTap(735, 392); __proto.setMode('granny'); __proto.draw(); 1`);
    // one granny round: "1", "10", "100", NO rubs it to "10", drifts to GOODBYE, veers to the moon, "10.8", nearly YES, GOODBYE
    const play = async (mode, id, tag, every) => {
      await p.eval(`__proto.setMode('${mode}'); __proto.ask('${mode}', ${id}); 1`);
      let k = 0;
      while (await p.eval('__proto.busy()')) {
        await shot(tag + '-' + String(k).padStart(2, '0')); k++;
        await p.eval(`__proto.tick(${every}); 1`);
        if (k > 80) break;
      }
      await p.eval('__proto.tick(0.01); 1'); await shot(tag + '-' + String(k).padStart(2, '0') + '-son');
      return k;
    };
    res.strip = { granny7290: await play('granny', 7290, '1-granny', 0.3), twins5086: await play('twins', 5086, '2-twins', 0.5), poltergeist12642: await play('poltergeist', 12642, '3-polter', 0.5) };
    res.errors.push(...(p.errors || []).map(String));
  } finally { await p.close(); }
  fs.writeFileSync(path.join(OUT, 'oyna.json'), JSON.stringify(res, null, 2));
  console.log(JSON.stringify(res.summary, null, 1), 'strip', JSON.stringify(res.strip), 'errors', res.errors.length ? res.errors : 0);
})().catch(e => { console.error(e); process.exitCode = 1; });
