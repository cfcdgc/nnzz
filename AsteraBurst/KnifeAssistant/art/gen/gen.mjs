// Image generation for one game (26 Nov 2026; OpenAI direct added 1 Dec 2026). Default CAP 2.60 USD = the per-game ceiling.
// node gen.mjs <name> <model> <promptFile> [key=value ...]
//   keys: aspect, resolution, quality (low|medium|high), background, format (png|webp|jpeg), refs (comma separated file paths), n,
//         size (OpenAI direct only, e.g. 1536x1024; otherwise derived from aspect), saglayici (openrouter|openai: forces the provider)
// Provider: a model id with a vendor prefix ("openai/gpt-5.4-image-2") goes to OpenRouter POST /api/v1/images;
//           a bare id ("gpt-image-2.6-sunburst", "gpt-image-2") goes straight to OpenAI (/v1/images/generations, or /v1/images/edits
//           when refs are given). The key is read from a private file outside every repo and never printed:
//           ~/.asteraworks/openrouter.env (OPENROUTER_API_KEY=) or ~/.asteraworks/openai.env (OPENAI_API_KEY=).
// Writes raw/<name>.<ext>, appends one line per call (provider, model, cost, usage, seconds) to spend.jsonl and refuses to run past
// CAP (USD, env). Both providers share the same log and the same cap. OpenRouter reports the billed cost; OpenAI reports tokens only,
// so the cost is computed from PRICES below (per 1M tokens) and marked "costEst": true. Unknown models use the dearest row.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), LOG = path.join(HERE, 'spend.jsonl'), CAP = Number(process.env.CAP || 2.6);

// USD per 1M tokens. Sunburst 2.6 rates are the ones OpenRouter billed us (Buns kit, 26 Nov: prompt 7.49, image out 30.0).
// The others are not published to us: set high on purpose so the cap errs on the safe side; correct them from the OpenAI bill.
const PRICES = {
  'gpt-image-2.6-sunburst': { textIn: 5, imageIn: 10, out: 30 },
  'gpt-image-2.5-sunburst': { textIn: 5, imageIn: 10, out: 30 },
  'gpt-image-2.6-flare':    { textIn: 5, imageIn: 10, out: 40 },
  'gpt-image-2.5-flare':    { textIn: 5, imageIn: 10, out: 40 },
  'gpt-image-2':            { textIn: 8, imageIn: 10, out: 40 },
  'gpt-image-1.5':          { textIn: 5, imageIn: 10, out: 40 },
  'gpt-image-1-mini':       { textIn: 2, imageIn: 2.5, out: 8 },
};
const DEAREST = { textIn: 10, imageIn: 10, out: 40 };

const [name, model, promptFile, ...kv] = process.argv.slice(2);
if (!name || !model || !promptFile) { console.error('usage: node gen.mjs <name> <model> <promptFile> [key=value ...]'); process.exit(2); }
const o = Object.fromEntries(kv.map(s => { const i = s.indexOf('='); return [s.slice(0, i), s.slice(i + 1)]; }));
const provider = o.saglayici || (model.includes('/') ? 'openrouter' : 'openai');
const readKey = (file, re) => { try { return ((fs.readFileSync(path.join(os.homedir(), '.asteraworks', file), 'utf8').match(re) || [])[1] || '').trim(); } catch { return ''; } };
const KEY = provider === 'openai' ? readKey('openai.env', /^OPENAI_API_KEY=(.+)$/m) : readKey('openrouter.env', /^OPENROUTER_API_KEY=(.+)$/m);
if (!KEY) { console.error('no key in the key file for', provider); process.exit(2); }

const spent = fs.existsSync(LOG) ? fs.readFileSync(LOG, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)).reduce((a, r) => a + (r.cost || 0), 0) : 0;
if (spent >= CAP) { console.error(`cap reached: ${spent.toFixed(3)} >= ${CAP}`); process.exit(3); }
const prompt = fs.readFileSync(promptFile, 'utf8').trim();
const refs = o.refs ? o.refs.split(',') : [];
const mimeOf = f => /\.jpe?g$/i.test(f) ? 'image/jpeg' : /\.webp$/i.test(f) ? 'image/webp' : 'image/png';
fs.mkdirSync(path.join(HERE, 'raw'), { recursive: true });

// aspect -> OpenAI size. gpt-image-2.x takes free sizes (1536x864 tried 1 Dec 2026, sides multiples of 16); pass size= to override.
const SIZES = { '16:9': '1536x864', '9:16': '864x1536', '3:4': '1152x1536', '4:3': '1536x1152', '3:2': '1536x1024', '2:3': '1024x1536', '1:1': '1024x1024', '2:1': '1536x768', '1:2': '768x1536' };
function sizeFor(aspect) {
  if (!aspect) return 'auto';
  if (SIZES[aspect]) return SIZES[aspect];
  const [w, h] = aspect.split(':').map(Number);
  if (!w || !h) return 'auto';
  return w / h > 1.15 ? '1536x1024' : h / w > 1.15 ? '1024x1536' : '1024x1024';
}

const t0 = Date.now();
let r, txt, j, cost = null, costEst = false, usage = null;
if (provider === 'openai') {
  const base = { model, prompt, n: Number(o.n || 1), size: o.size || sizeFor(o.aspect) };
  if (o.quality) base.quality = o.quality; if (o.background) base.background = o.background;
  if (o.format) base.output_format = o.format === 'jpg' ? 'jpeg' : o.format;
  if (refs.length) {
    const fd = new FormData();
    for (const [k, v] of Object.entries(base)) fd.append(k, String(v));
    for (const f of refs) fd.append('image[]', new Blob([fs.readFileSync(f)], { type: mimeOf(f) }), path.basename(f));
    r = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { Authorization: 'Bearer ' + KEY }, body: fd });
  } else {
    r = await fetch('https://api.openai.com/v1/images/generations', { method: 'POST', headers: { Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(base) });
  }
  txt = await r.text(); try { j = JSON.parse(txt); } catch { j = null; }
  if (j && j.usage) {
    usage = j.usage;
    const p = PRICES[model] || PRICES[model.replace(/-\d{4}-\d{2}-\d{2}$/, '')] || DEAREST;
    const d = usage.input_tokens_details || {};
    const textIn = d.text_tokens != null ? d.text_tokens : (usage.input_tokens || 0) - (d.image_tokens || 0);
    const imageIn = d.image_tokens || 0, out = usage.output_tokens || 0;
    cost = +((textIn * p.textIn + imageIn * p.imageIn + out * p.out) / 1e6).toFixed(5); costEst = true;
  }
} else {
  const body = { model, prompt, n: Number(o.n || 1) };
  if (o.aspect) body.aspect_ratio = o.aspect; if (o.resolution) body.resolution = o.resolution; if (o.quality) body.quality = o.quality;
  if (o.background) body.background = o.background; if (o.format) body.output_format = o.format;
  if (refs.length) body.input_references = refs.map(f => ({ type: 'image_url', image_url: { url: 'data:' + mimeOf(f) + ';base64,' + fs.readFileSync(f).toString('base64') } }));
  r = await fetch('https://openrouter.ai/api/v1/images', { method: 'POST', headers: { Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  txt = await r.text(); try { j = JSON.parse(txt); } catch { j = null; }
  if (j && j.usage) { usage = j.usage; cost = j.usage.cost != null ? j.usage.cost : null; }
}
const secs = +((Date.now() - t0) / 1000).toFixed(1);
if (!r.ok || !j || !j.data) {
  console.error(name, provider, 'HTTP', r.status, (txt || '').slice(0, 500));
  fs.appendFileSync(LOG, JSON.stringify({ name, provider, model, cost: 0, err: r.status, secs }) + '\n'); process.exit(1);
}
j.data.forEach((d, i) => {
  const fmt = provider === 'openai' ? (j.output_format || o.format || 'png') : null;
  const mt = d.media_type || (fmt ? 'image/' + fmt : (o.format === 'svg' ? 'image/svg+xml' : 'image/png'));
  const ext = mt.split('/')[1].replace('svg+xml', 'svg').replace('jpeg', 'jpg');
  const f = path.join(HERE, 'raw', name + (i ? '_' + i : '') + '.' + ext);
  if (d.b64_json) fs.writeFileSync(f, Buffer.from(d.b64_json, 'base64')); else if (d.url) fs.writeFileSync(f + '.url.txt', d.url);
  console.log('wrote', path.basename(f), fs.existsSync(f) ? fs.statSync(f).size : 0, 'bytes');
});
fs.appendFileSync(LOG, JSON.stringify({ name, provider, model, opts: Object.assign({}, o, { refs: refs.length ? refs.map(f => path.basename(f)) : undefined }), cost, costEst: costEst || undefined, usage, secs }) + '\n');
console.log(name, provider, model, 'cost', cost, costEst ? '(est)' : '', 'total', (spent + (cost || 0)).toFixed(3), 'secs', secs);
