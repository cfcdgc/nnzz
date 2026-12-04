/* Shared by every tool of this game: where the kits are, the game's settings (tools/ayar.json), arguments, the private temp
   folder of the test browser, the local mock RGS and small page helpers. A copied game needs no change here.          */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), GAME = path.join(ROOT, 'game'), QA = path.join(ROOT, 'qa');
const AYAR = JSON.parse(fs.readFileSync(path.join(__dirname, 'ayar.json'), 'utf8'));

// The kits stay in the studio-kit repository (the game only holds copies of what ships). Found by walking up from the
// game folder: <dir>/kits (the template itself lives inside kits/) or <dir>/studio-kit/kits. KITS_KOK overrides.
function kitsBul() {
  const ok = d => fs.existsSync(path.join(d, 'tools', 'cdp.js')) && fs.existsSync(path.join(d, 'ui-core', 'kabuk.js'));
  if (process.env.KITS_KOK) { if (!ok(process.env.KITS_KOK)) throw new Error('KITS_KOK does not point to studio-kit/kits: ' + process.env.KITS_KOK); return path.resolve(process.env.KITS_KOK); }
  for (let d = ROOT, i = 0; i < 8; i++, d = path.dirname(d)) {
    for (const c of [d, path.join(d, 'kits'), path.join(d, 'studio-kit', 'kits')]) if (ok(c)) return c;
    if (path.dirname(d) === d) break;
  }
  throw new Error('studio-kit/kits not found above ' + ROOT + ' (set KITS_KOK)');
}
const KITS = kitsBul();

// --name value pairs and bare flags; the rest in args._
function args(argv) {
  const o = { _: [] }, a = (argv || process.argv).slice(2);
  for (let i = 0; i < a.length; i++) { if (a[i].startsWith('--')) { const k = a[i].slice(2); o[k] = a[i + 1] !== undefined && !a[i + 1].startsWith('--') ? a[++i] : true; } else o._.push(a[i]); }
  return o;
}

// The test browser's profile and temp files go to qa/tmp-<pid> (machine rule: the system disk is nearly full) and are
// removed at the end. Every run first removes the folders of runs that are gone.
const TMP = path.join(QA, 'tmp-' + process.pid);
const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
function tmpSupur() { let list = []; try { list = fs.readdirSync(QA); } catch (e) {} for (const d of list) { const m = d.match(/^tmp-(\d+)$/); if (m && +m[1] !== process.pid && !alive(+m[1])) { try { fs.rmSync(path.join(QA, d), { recursive: true, force: true }); } catch (e) {} } } }
function tmpOn() { tmpSupur(); fs.mkdirSync(TMP, { recursive: true }); process.env.TMP = process.env.TEMP = process.env.TMPDIR = TMP; process.env.CDP_PREFIX = process.env.CDP_PREFIX || AYAR.slug.replace(/[^a-z0-9]/gi, '').slice(0, 12); }
function tmpOff() { try { fs.rmSync(TMP, { recursive: true, force: true, maxRetries: 6, retryDelay: 300 }); } catch (e) { console.error('[tools] ' + TMP + ' is still held by the closing browser (' + e.code + '); the next run removes it'); } }
// the one headless browser of the machine (kits/tools/cdp.js keeps the test queue); never start a browser any other way
const cdp = () => require(path.join(KITS, 'tools', 'cdp.js'));

// ids the mock RGS draws from: the demo pack sampled out of the published lookup tables (game/demo-pack.js). The global's
// name is tools/ayar.json "paketAdi" (a math agent may write window.BUNS_PACK), default OYUN_PAKET.
function paket() {
  const f = path.join(GAME, 'demo-pack.js'); if (!fs.existsSync(f)) return null;
  const w = {}; try { new Function('window', fs.readFileSync(f, 'utf8'))(w); } catch (e) { return null; }
  return w[AYAR.paketAdi || 'OYUN_PAKET'] || w.OYUN_PAKET || null;
}
/* mockBaslat({ port }) -> the kit's mock RGS serving game/ with this game's engine; rounds are drawn from the demo pack
   (so a base spin can start a bonus exactly as often as the published table says). */
async function mockBaslat(o) {
  const pk = paket(), E = require(path.join(ROOT, 'engine.js'));
  const kimlik = pk ? mode => { const l = pk.modes[mode]; return l && l.length ? l[Math.floor(Math.random() * l.length)] : 1 + Math.floor(Math.random() * 1000); } : null;
  const m = await require(path.join(KITS, 'ui-core', 'tools', 'mock-rgs.js')).baslat({ port: (o && o.port) || AYAR.port, motor: path.join(ROOT, 'engine.js'), kok: (o && o.kok) || GAME, kimlik });
  m.motor = E; m.paket = pk;
  m.url = (q) => 'http://127.0.0.1:' + m.port + '/index.html?' + Object.entries(Object.assign({ sessionID: 'test' + Date.now() % 1e6, rgs_url: '127.0.0.1:' + m.port, currency: 'USD', lang: 'en' }, q)).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
  return m;
}
// first id of a mode's demo pack (or of ids 1..limit of each layer) whose book satisfies `test`
function kimlikBul(mode, test, limit) {
  const E = require(path.join(ROOT, 'engine.js'));
  if (E.katmanlar) { for (const L of E.katmanlar(mode)) for (let i = 1; i <= (limit || 4000); i++) { const b = E.playRound(mode, L.taban + i); if (test(b)) return b.id; } return null; }
  // Seance Scrawl: ids 1..n of the mode's book list (E.design(mode).n); the demo pack's ids first (they are what players see)
  const pk = paket(), seen = new Set(), n = E.design(mode).n;
  for (const id of ((pk && pk.modes[mode]) || []).concat(Array.from({ length: Math.min(n, limit || 40000) }, (_, i) => i + 1))) {
    if (seen.has(id)) continue; seen.add(id); const b = E.playRound(mode, id); if (test(b)) return b.id; }
  return null;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const yaz = (file, data) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data, null, 1) + '\n'); };
const BOYUTLAR = ['305x560', '320x568', '360x640', '375x667', '390x844', '400x225', '480x270', '800x450', '1280x720', '1920x1080'];
module.exports = { ROOT, GAME, QA, KITS, AYAR, args, tmpOn, tmpOff, cdp, paket, mockBaslat, kimlikBul, sleep, yaz, BOYUTLAR };
