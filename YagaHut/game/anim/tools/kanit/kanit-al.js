#!/usr/bin/env node
/* Renders the mascot proof frames through the machine's single test queue (studio-kit/kits/tools/cdp.js).
     node game/anim/tools/kanit/kanit-al.js [durumlar|sahnede|all] [--port 8621]
   Frames -> game/anim/qa/kare/<job>.png; then python game/anim/tools/kanit/sayfa.py builds the sheets in orkestra/kanit/.
   Browser profile in game/anim/qa/tmp (deleted afterwards); the server stops with the script. */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ANIM = path.join(__dirname, '..', '..'), GAME = path.join(ANIM, '..'), ROOT = path.join(GAME, '..');
const KIT = path.join(ROOT, '..', '..', 'studio-kit', 'kits');
const args = process.argv.slice(2), what = args.find(a => !a.startsWith('--')) || 'all', port = +(args[args.indexOf('--port') + 1]) || 8621;
const OUT = path.join(ANIM, 'qa', 'kare'); fs.mkdirSync(OUT, { recursive: true });

// ---- jobs: [file name, spec]. Hut crop at real size: x 130..1150, the full height
const CROP = [130, 0, 1020, 720], jobs = [];
const strip = (tag, mascot, clip, dur, loop, n, extra) => { n = n || 8; for (let i = 0; i < n; i++) jobs.push(['d_' + tag + '_' + i, Object.assign({ mascot, clip, t: +(dur * i / (loop ? n : n - 1)).toFixed(3), loop, crop: CROP }, extra || {})]); };
const D = f => JSON.parse(fs.readFileSync(path.join(ANIM, f), 'utf8'));
if (what === 'all' || what === 'durumlar') {
  const M = D('maskot.json').clips, MB = D('maskot-bonus.json').clips, MA = D('maskot-atli.json').clips;
  const front = ['idle', 'doze', 'spin_start', 'anticipate', 'win_small', 'stomp', 'win_big', 'mortar_L', 'wall_L', 'lantern_L', 'lose', 'bonus_enter'];
  front.forEach((c, i) => strip(String(i).padStart(2, '0') + '-' + c, 'maskot.json', c, M[c].dur, !!M[c].loop, 8, c === 'bonus_enter' ? { boardHideAt: 1.3 } : null));
  strip('12-bonus_arrive', 'maskot-bonus.json', 'bonus_arrive', MB.bonus_arrive.dur, false, 8, { boardFrom: 0.42 });
  strip('13-bonus_idle', 'maskot-bonus.json', 'idle', MB.idle.dur, true, 8);
  strip('14-mystery_open', 'maskot-bonus.json', 'mystery_open', MB.mystery_open.dur, false, 8);
  strip('15-rider_idle', 'maskot-atli.json', 'idle', MA.idle.dur, true, 8);
  strip('16-bonus_return', 'maskot.json', 'bonus_return', M.bonus_return.dur, false, 8, { boardFrom: 0.42 });
}
if (what === 'all' || what === 'sahnede') {
  jobs.push(['s_idle', { mascot: 'maskot.json', clip: 'idle', t: 3.4, loop: true, scene: true }]);
  jobs.push(['s_winbig', { mascot: 'maskot.json', clip: 'win_big', t: 1.42, scene: true, lanterns: { clip: i => ['flare_25', 'flare_3', 'flare_100', 'flare_10', 'flare_500', 'flare_2'][i], t: 0.36 } }]);
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
const mounts = { '/sahne/': path.join(KIT, 'sahne'), '/anim/': ANIM, '/assets/': path.join(GAME, 'assets'), '/art/': path.join(ROOT, 'art') };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]), m = Object.keys(mounts).find(k => u.startsWith(k));
  if (!m) { res.writeHead(404); res.end(); return; }
  const p = path.normalize(path.join(mounts[m], u.slice(m.length)));
  if (!p.startsWith(mounts[m])) { res.writeHead(403); res.end(); return; }
  fs.readFile(p, (err, data) => { if (err) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(data); });
});
(async () => {
  const tmp = path.join(ANIM, 'qa', 'tmp', 'k-' + process.pid); fs.mkdirSync(tmp, { recursive: true });
  process.env.TMP = process.env.TEMP = tmp; process.env.CDP_PREFIX = 'aw18anim';
  const { open } = require(path.join(KIT, 'tools', 'cdp.js'));
  await new Promise((ok, bad) => { server.once('error', bad); server.listen(port, '127.0.0.1', ok); });
  let page, code = 0;
  try {
    page = await open({ width: 1280, height: 760 });
    await page.goto('http://127.0.0.1:' + port + '/anim/tools/kanit/kanit.html');
    if (!await page.until('window.K && (K.hazir || K.hata)', 60000)) throw new Error('proof page did not get ready');
    const err = await page.eval('K.hata'); if (err) throw new Error(err);
    for (const [name, spec] of jobs) {
      const s = Object.assign({}, spec); let expr;
      if (s.lanterns && typeof s.lanterns.clip === 'function') { const fn = s.lanterns.clip.toString(); delete s.lanterns.clip; expr = 'K.frame(Object.assign(' + JSON.stringify(s) + ',{lanterns:Object.assign(' + JSON.stringify(spec.lanterns) + ',{clip:' + fn + '})}))'; }
      else { if (s.boardFrom != null) { s.board = s.t >= s.boardFrom; delete s.boardFrom; } if (s.boardHideAt != null) { s.board = s.t < s.boardHideAt || s.t > 2.1; delete s.boardHideAt; } expr = 'K.frame(' + JSON.stringify(s) + ')'; }
      const data = await page.eval(expr);
      fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(data.split(',')[1], 'base64'));
    }
    console.log(jobs.length + ' frames -> ' + OUT);
    if (page.errors && page.errors.length) { console.error('page errors:\n' + page.errors.join('\n')); code = 1; }
  } catch (e) { console.error(e.message); code = 1; }
  if (page) await page.close();
  server.close();
  await new Promise(r => setTimeout(r, 800));
  try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 12, retryDelay: 250 }); } catch (e) {}
  process.exit(code);
})();
