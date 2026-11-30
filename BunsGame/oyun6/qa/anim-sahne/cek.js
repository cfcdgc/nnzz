#!/usr/bin/env node
/* BG6 mascot proof frames (QA): node qa/anim-sahne/cek.js [--port 8632] [--only durum|lup|sahne]
   Serves kits/sahne + this game folder on 127.0.0.1, opens qa/anim-sahne/sahne.html through kits/tools/cdp.js (the machine's
   single test queue) and writes PNGs to qa/anim-sahne/out/. The browser profile lives in qa/tmp/cek-<pid> and is deleted. */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const args = process.argv.slice(2), opt = {};
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : true;
const GAME = path.resolve(__dirname, '..', '..'), KITS = path.resolve(GAME, '..', '..', '..', 'studio-kit', 'kits'), OUT = path.join(__dirname, 'out');
const port = +opt.port || 8632;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const mounts = { '/sahne/': path.join(KITS, 'sahne'), '/oyun/': GAME };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]), m = Object.keys(mounts).find(k => u.startsWith(k));
  if (!m) { res.writeHead(404); res.end(); return; }
  const p = path.normalize(path.join(mounts[m], u.slice(m.length)));
  if (!p.startsWith(mounts[m])) { res.writeHead(403); res.end(); return; }
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(d); });
});
const save = (name, url) => { const f = path.join(OUT, name); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); console.log(f); };
(async () => {
  const tmp = path.join(GAME, 'qa', 'tmp', 'cek-' + process.pid); fs.mkdirSync(tmp, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
  process.env.TMP = process.env.TEMP = tmp; process.env.CDP_PREFIX = 'bg6anim';
  const { open } = require(path.join(KITS, 'tools', 'cdp.js'));
  await new Promise((ok, bad) => { server.once('error', bad); server.listen(port, '127.0.0.1', ok); });
  let page, code = 0;
  try {
    page = await open({ width: 1300, height: 760 });
    await page.goto('http://127.0.0.1:' + port + '/oyun/qa/anim-sahne/sahne.html');
    if (!await page.until('window.Cap && (Cap.hazir || Cap.hata)', 60000)) throw new Error('page not ready');
    const err = await page.eval('Cap.hata'); if (err) throw new Error(err);
    console.log('missing textures:', JSON.stringify(await page.eval('Cap.eksik')));
    if (!opt.only || opt.only === 'durum') for (const st of await page.eval('Cap.durumlar()')) save('durum-' + st + '.png', await page.eval('Cap.durum(' + JSON.stringify(st) + ')'));
    if (!opt.only || opt.only === 'lup') {
      for (const [a, b] of [['h21', 'h00'], ['h00', 'h23'], ['h21', 'p02'], ['h21', 'teklif'], ['h03', 'h03_kopar']])
        save('lup-' + a + '-' + b + '.png', await page.eval('Cap.lup(' + JSON.stringify(a) + ',' + JSON.stringify(b) + ')'));
    }
    if (!opt.only || opt.only === 'sahne')
      save('sahne.jpg', await page.eval('Cap.sahne([{ ad: "idle", t: 0 }, { durum: "buyuk_kazanc", t: 1.0, lup: "h03", sahne: [["lamba", "sars"], ["yazarkasa", "cekmece"], ["logo", "sars"]] }])'));
    if (page.errors.length) { console.error('page errors:\n' + page.errors.join('\n')); code = 1; }
  } catch (e) { console.error(e.message); code = 1; }
  if (page) await page.close();
  server.close();
  await new Promise(r => setTimeout(r, 800));
  try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 12, retryDelay: 250 }); } catch (e) {}
  process.exit(code);
})();
