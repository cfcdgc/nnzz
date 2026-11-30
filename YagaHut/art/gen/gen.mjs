// node gen.mjs <name> <model> <promptFile> [key=value ...]   keys: aspect, resolution, quality, background, format, refs (comma separated file paths), n
// Calls OpenRouter POST /api/v1/images. The key is read from a private file outside every repo and never printed.
// Writes raw/<name>.<ext>, appends one line per call (model, cost, seconds) to spend.jsonl, refuses to run past CAP (USD, env).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), LOG = path.join(HERE, 'spend.jsonl'), CAP = Number(process.env.CAP || 3);
const KEYFILE = 'C:/Users/cifci/.asteraworks/openrouter.env';
const KEY = (fs.readFileSync(KEYFILE, 'utf8').match(/^OPENROUTER_API_KEY=(.+)$/m) || [])[1];
if (!KEY) { console.error('no key in the key file'); process.exit(2); }
const [name, model, promptFile, ...kv] = process.argv.slice(2);
const o = Object.fromEntries(kv.map(s => { const i = s.indexOf('='); return [s.slice(0, i), s.slice(i + 1)]; }));
const spent = fs.existsSync(LOG) ? fs.readFileSync(LOG, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)).reduce((a, r) => a + (r.cost || 0), 0) : 0;
if (spent >= CAP) { console.error(`cap reached: ${spent.toFixed(3)} >= ${CAP}`); process.exit(3); }
const body = { model, prompt: fs.readFileSync(promptFile, 'utf8').trim(), n: Number(o.n || 1) };
if (o.aspect) body.aspect_ratio = o.aspect; if (o.resolution) body.resolution = o.resolution; if (o.quality) body.quality = o.quality;
if (o.background) body.background = o.background; if (o.format) body.output_format = o.format;
if (o.refs) body.input_references = o.refs.split(',').map(f => ({ type: 'image_url', image_url: { url: 'data:image/' + (/\.jpe?g$/i.test(f) ? 'jpeg' : /\.webp$/i.test(f) ? 'webp' : 'png') + ';base64,' + fs.readFileSync(f).toString('base64') } }));
const t0 = Date.now();
const r = await fetch('https://openrouter.ai/api/v1/images', { method: 'POST', headers: { Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const txt = await r.text(); let j; try { j = JSON.parse(txt); } catch { j = null; }
const secs = +((Date.now() - t0) / 1000).toFixed(1);
if (!r.ok || !j || !j.data) { console.error(name, 'HTTP', r.status, (txt || '').slice(0, 500)); fs.appendFileSync(LOG, JSON.stringify({ name, model, cost: 0, err: r.status, secs }) + '\n'); process.exit(1); }
const cost = j.usage && j.usage.cost != null ? j.usage.cost : null;
j.data.forEach((d, i) => {
  const mt = d.media_type || (o.format === 'svg' ? 'image/svg+xml' : 'image/png');
  const ext = mt.split('/')[1].replace('svg+xml', 'svg').replace('jpeg', 'jpg');
  const f = path.join(HERE, 'raw', name + (i ? '_' + i : '') + '.' + ext);
  if (d.b64_json) fs.writeFileSync(f, Buffer.from(d.b64_json, 'base64')); else if (d.url) fs.writeFileSync(f + '.url.txt', d.url);
  console.log('wrote', path.basename(f), fs.existsSync(f) ? fs.statSync(f).size : 0, 'bytes');
});
fs.appendFileSync(LOG, JSON.stringify({ name, model, opts: Object.assign({}, o, { refs: o.refs ? o.refs.split(',').map(f => path.basename(f)) : undefined }), cost, usage: j.usage, secs }) + '\n');
console.log(name, model, 'cost', cost, 'total', (spent + (cost || 0)).toFixed(3), 'secs', secs);
