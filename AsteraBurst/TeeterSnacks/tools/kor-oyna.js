#!/usr/bin/env node
/* Blind-play driver for the grey-box prototype: opens game/proto.html (1280x720, headless, muted, real clock) through the
   machine-wide cdp.js queue and runs a list of commands, one per line, from a text file:
     shot <file.jpg>                 screenshot (path relative to qa/kor/)
     click <x> <y>                   mouse click in page pixels (1280x720)
     key <Space|Escape|Enter>        key press
     wait <ms>                       wait in real time
     strip <n> <ms> <prefix>         n screenshots, one every <ms> (prefix-00.jpg ...)
     untilidle <ms>                  wait until no round is playing (at most <ms>)
     log                             print the rounds played so far (length in seconds, win, outcome kinds)
   node tools/kor-oyna.js <commands.txt>                                                                                  */
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'qa', 'kor');
const tmp = path.join(ROOT, 'qa', 'tmp-' + process.pid); fs.mkdirSync(tmp, { recursive: true });
process.env.TMP = process.env.TEMP = tmp; process.env.CDP_PREFIX = 'teeterkor';
const { open } = require(path.join(ROOT, '..', '..', '..', 'studio-kit', 'kits', 'tools', 'cdp.js'));
fs.mkdirSync(OUT, { recursive: true });
const lines = fs.readFileSync(process.argv[2], 'utf8').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'));
(async () => {
  const p = await open({ width: 1280, height: 720 });
  try {
    await p.goto('file:///' + path.join(ROOT, 'game', 'proto.html').replace(/\\/g, '/'));
    await p.until('!!window.__T', 15000); await p.wait(500);
    for (const l of lines) {
      const [c, a, b, d] = l.split(/\s+/);
      if (c === 'shot') await p.shot(path.join(OUT, a));
      else if (c === 'click') await p.click(+a, +b);
      else if (c === 'key') await p.key(a);
      else if (c === 'wait') await p.wait(+a);
      else if (c === 'strip') { for (let i = 0; i < +a; i++) { const t0 = Date.now(); await p.shot(path.join(OUT, `${d}-${String(i).padStart(2, '0')}.jpg`)); await p.wait(Math.max(0, +b - (Date.now() - t0))); } }
      else if (c === 'untilidle') await p.until('!__T.busy()', +a || 15000);
      else if (c === 'log') { const L = await p.eval('__T.LOG.map(r => ({ mode: r.mode, seconds: r.dur, win: r.win, kinds: r.kinds.join("+") }))'); console.log(JSON.stringify(L)); }
      else console.log('unknown command', l);
    }
    console.log('page errors', p.errors.length ? p.errors : 0);
  } finally { await p.close(); try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) {} }
})().catch(e => { console.error(e); process.exitCode = 1; });
