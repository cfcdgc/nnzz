#!/usr/bin/env node
// Tarantula Overture copy (4 Dec 2026): one change, a music track may set "instrumental": false (wordless soprano in the bonus aria).
/* ses-uret.js — generates sound effects and music with the ElevenLabs API from a prompt file (kits/ses, 25 Nov 2026).
   Generalised from UndertakersToll/tools/make-sfx.js + make-music.js and BunsGame/oyun4/tools/make-sfx.js.

   The key is read from %USERPROFILE%/.asteraworks/elevenlabs.env (line ELEVENLABS_API_KEY=...) and from nowhere else:
   not from the environment, not from an argument. It is never printed, never written to a file, never put in a prompt.
   Requests carry the key and the prompt only (no referer, no title, no project or owner name).

   node araclar/ses-uret.js --istem <istem.json> --tavan <credits> [options] [event ...]
     --istem <file>   the prompt file (schema below). Raw files go to <istem dir>/ham unless --ham says otherwise.
     --tavan <n>      REQUIRED to generate: the most this prompt file's ledger may ever hold, all runs together
                      (kit 1200, game 5500: orkestra/ORTAK.md). A take that would pass it is not requested.
     --ham <dir>      raw folder (default <istem dir>/ham); music goes to <ham>/muzik/
     --defter <file>  the ledger: one JSON line per API call, per balance reading and per run. Without it the tool uses
                      <istem dir>/ses-harcama.jsonl AND the game's tools/ses-harcama.jsonl (the first folder above the prompt
                      file that has tools/ayar.json, tools/checks.js or tools/ses-harcama.jsonl): spending so far is the sum of
                      both (a line found in both counts once), new lines go to tools/ses-harcama.jsonl when that file exists,
                      else to <istem dir>/ses-harcama.jsonl (orkestra/ORTAK.md: the game's ledger lives in tools/)
     --yedek <n>      credits always left on the account (default 500; the account is shared)
     --oran <n>       credits per generated second used before the first real charge is seen (default 40)
     --kuru           print what this run would request and what it costs; request nothing (no key needed)
     --liste          print every event with the takes it has and still needs (no key needed)
     --kredi          read the credits left on the account, write them to the ledger, stop
     --cekim <k>      at most k takes per event in this run
     --oncelik <p>    only events of priority <= p (1 = heard every spin ... 3 = rare)
     --zorla          request takes again even if their raw files exist (the named events, or all)
     --muzik          generate the music tracks of the prompt file instead of the effects (names = tracks)
   Raw: <ham>/<event>.mp3, <event>_2.mp3, ...   Next: python araclar/ses-master.py --istem <file> --cikti <pack dir>

   Prompt file:
   { "meta":   { "pack": "asteraworks-ui", "brand": "aw", "model": "eleven_text_to_sound_v2", "pi": 0.5,
                 "suffix": { "ui": "text added to every ui prompt", "win": "..." }, "formats": ["webm", "mp3"],
                 "mix": {...}, "room": {...}, "groups": {...} },                  (mix / room / groups go to the manifest)
     "events": { "tik": { "role": "ui", "t": "prompt" | ["take 1 prompt", "take 2 prompt", ...], "s": 0.5, "n": 3,
                          "p": 1, "loop": false, "raw": false, "pi": 0.6, ...engine keys (vol, cap, gap, body, ...) } },
     "music":  { "base": { "t": "prompt", "ms": 60000, "bpm": 100, "beats": 4, "maxLoop": 48 } } }
   t = prompt (a list gives each take its own wording: takes differ more), s = seconds (0.5..30), n = takes.
   An event named <other event>_<number> (run_win_4 next to run_win) is refused before anything starts: its raw file would
   be the other event's take 4 (they overwrite each other and the master moves the wrong one to ret/). Rename it (run_win_four). */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const API = 'https://api.elevenlabs.io/v1';
const KEY_FILE = path.join(os.homedir(), '.asteraworks', 'elevenlabs.env');
const MUSIC_RATE = 15, MUSIC_MODEL = 'music_v1';
const args = process.argv.slice(2);
const flag = n => args.includes('--' + n);
const VALUE = ['istem', 'tavan', 'ham', 'defter', 'yedek', 'oran', 'cekim', 'oncelik'];
const opt = n => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : null; };
const names = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--') && VALUE.includes(args[i - 1].slice(2))));
const sleep = ms => new Promise(r => setTimeout(r, ms));

if (!opt('istem')) { console.error('usage: node ses-uret.js --istem <istem.json> --tavan <credits> [--kuru] [event ...]   (see the top of this file)'); process.exit(1); }
const ISTEM = path.resolve(opt('istem')), SRC = path.dirname(ISTEM);
const P = JSON.parse(fs.readFileSync(ISTEM, 'utf8')), META = P.meta || {}, EV = P.events || {}, MUS = P.music || {};
const OUT = path.resolve(opt('ham') || path.join(SRC, 'ham'));
// the ledger(s): --defter alone, or the prompt file's own and the game's tools/ one (read both, write the game's when it exists)
function gameTools() {
  let d = path.dirname(SRC);
  for (let i = 0; i < 4; i++) {
    const t = path.join(d, 'tools');
    if (['ayar.json', 'checks.js', 'ses-harcama.jsonl'].some(f => fs.existsSync(path.join(t, f)))) return t;
    const up = path.dirname(d); if (up === d) break; d = up;
  }
  return null;
}
const LEDGERS = (() => {
  if (opt('defter')) return [path.resolve(opt('defter'))];
  const own = path.join(SRC, 'ses-harcama.jsonl'), gt = gameTools(), game = gt ? path.join(gt, 'ses-harcama.jsonl') : null;
  if (!game || path.resolve(game) === path.resolve(own)) return [own];
  return fs.existsSync(game) ? [game, own] : [own, game];               // first = where new lines go
})();
const LEDGER = LEDGERS[0];
const LOCK = LEDGER + '.lock';
const CAP = opt('tavan') === null ? null : +opt('tavan');
const RESERVE = +(opt('yedek') || 500);
const RATE0 = +(opt('oran') || 40);
const MUSIC = flag('muzik');

let KEY = null;
// the only place the key comes from; the value never leaves this process except in the request header
function readKey() {
  let txt;
  try { txt = fs.readFileSync(KEY_FILE, 'utf8'); } catch (e) { return null; }
  for (const line of txt.split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?ELEVENLABS_API_KEY\s*=\s*(.*)\s*$/.exec(line);
    if (m) { const v = m[1].trim().replace(/^["']|["']$/g, ''); if (v) return v; }
  }
  return null;
}
const scrub = s => { let t = String(s).replace(/sk_[A-Za-z0-9]+/g, '<key>'); if (KEY) t = t.split(KEY).join('<key>'); return t; };
const ledger = o => { fs.mkdirSync(path.dirname(LEDGER), { recursive: true }); fs.appendFileSync(LEDGER, JSON.stringify(Object.assign({ t: new Date().toISOString() }, o)) + '\n'); };

const secs = e => Math.min(30, Math.max(0.5, +e.s || 1));
const fileOf = (name, k) => path.join(OUT, name + (k > 1 ? '_' + k : '') + '.mp3');
const promptOf = (e, k) => (Array.isArray(e.t) ? e.t[(k - 1) % e.t.length] : e.t);
const textOf = (e, k) => (promptOf(e, k) + ' ' + (e.raw ? '' : ((META.suffix || {})[e.loop ? 'loop' : e.role] || (META.suffix || {})[e.role] || ''))).trim();

{ const clash = Object.keys(EV).filter(n => { const m = /^(.+)_(\d+)$/.exec(n); return m && EV[m[1]]; });
  if (clash.length) { console.error('STOP event names that read as takes of another event (raw files would overwrite each other): ' + clash.map(n => n + ' <-> ' + n.replace(/_\d+$/, '') + ' take ' + n.replace(/^.*_/, '')).join(', ') + '. Rename them (e.g. run_win_four). Nothing was requested.'); process.exit(1); } }
for (const n of names) if (!(MUSIC ? MUS : EV)[n]) { console.error('unknown ' + (MUSIC ? 'track' : 'event') + ': ' + n); process.exit(1); }
for (const [n, e] of Object.entries(EV)) if (e.t && !(e.s >= 0.5 && e.s <= 30)) { console.error('event ' + n + ': s must be 0.5..30'); process.exit(1); }

// what this prompt file has cost so far: the real charge where the API told it, the estimate otherwise
function spentSoFar() {
  let s = 0; const seen = new Set();
  for (const f of LEDGERS) {
    if (!fs.existsSync(f)) continue;
    for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
      const l = line.trim(); if (!l || seen.has(l)) continue; seen.add(l);                    // a line copied into both ledgers counts once
      try { const j = JSON.parse(l); if (j.kind === 'take' && j.result === 'ok') s += (typeof j.charged === 'number' ? j.charged : j.est) || 0; } catch (e) { /* skip */ }
    }
  }
  return s;
}
const ledgerNames = () => LEDGERS.filter(f => fs.existsSync(f) || f === LEDGER).map(f => path.relative(process.cwd(), f) || f).join(' + ');
function allTakes() {
  const out = []; let order = 0;
  for (const [name, e] of Object.entries(EV)) { order++; if (!e.t) continue; for (let k = 1; k <= (e.n || 1); k++) out.push({ name, k, e, order, file: fileOf(name, k), have: fs.existsSync(fileOf(name, k)) }); }
  return out;
}
function plan() {
  const maxP = +(opt('oncelik') || 99), maxK = +(opt('cekim') || 99);
  return allTakes()
    .filter(t => (!names.length || names.includes(t.name)) && (t.e.p || 9) <= maxP && t.k <= maxK && (flag('zorla') || !t.have))
    .sort((a, b) => (a.e.p || 9) - (b.e.p || 9) || a.k - b.k || a.order - b.order);
}
function musicPlan() {
  return Object.entries(MUS).filter(([n, t]) => t.t && (!names.length || names.includes(n)) && (flag('zorla') || !fs.existsSync(path.join(OUT, 'muzik', 'music_' + n + '.mp3'))));
}
function printPlan(todo, rate) {
  const by = {};
  for (const t of todo) (by[t.name] = by[t.name] || []).push(t);
  console.log('event'.padEnd(20), 'p', 'takes', 'sec/take', 'credits'.padStart(8));
  for (const [n, ts] of Object.entries(by)) {
    const e = ts[0].e;
    console.log(n.padEnd(20), String(e.p || 9), (ts.length + '/' + (e.n || 1)).padEnd(5), (secs(e) + ' s' + (e.loop ? ' loop' : '')).padEnd(8), String(Math.ceil(ts.length * secs(e) * rate)).padStart(8));
  }
  const s = todo.reduce((a, t) => a + secs(t.e), 0), est = todo.reduce((a, t) => a + Math.ceil(secs(t.e) * rate), 0);
  console.log(Object.keys(by).length + ' events, ' + todo.length + ' generations, ' + s.toFixed(1) + ' s of audio; estimate ' + est + ' credits at ' + rate + ' credits/s');
  console.log('ledger: ' + spentSoFar() + ' spent so far' + (CAP !== null ? ' of the cap ' + CAP : ' (no --tavan given)') + ' [' + ledgerNames() + ']');
  return est;
}
function list() {
  const by = {};
  for (const t of allTakes()) { const b = by[t.name] = by[t.name] || { need: 0, have: 0, p: t.e.p }; b.need++; if (t.have) b.have++; }
  let files = 0, got = 0;
  for (const [n, b] of Object.entries(by)) { files += b.need; got += b.have; console.log((b.have === b.need ? 'ok  ' : b.have ? 'part' : 'none'), n.padEnd(20), 'p' + (b.p || 9), b.have + '/' + b.need); }
  console.log(Object.keys(by).length + ' events, ' + got + '/' + files + ' raw takes present; ledger ' + spentSoFar() + ' credits');
}
async function account() {
  try {
    const r = await fetch(API + '/user/subscription', { headers: { 'xi-api-key': KEY } });
    if (!r.ok) return null;
    const j = await r.json();
    if (typeof j.character_limit !== 'number') return null;
    return { tier: j.tier, used: j.character_count, limit: j.character_limit, left: j.character_limit - j.character_count };
  } catch (e) { return null; }
}
const chargeOf = r => { const v = r.headers.get('character-cost') || r.headers.get('x-character-count'); const n = v === null ? NaN : parseFloat(v); return isFinite(n) ? n : null; };

async function makeTake(t, est) {
  const e = t.e;
  const body = { text: textOf(e, t.k), duration_seconds: secs(e), prompt_influence: e.pi === undefined ? (META.pi === undefined ? 0.5 : META.pi) : e.pi, model_id: e.model || META.model || 'eleven_text_to_sound_v2' };
  if (e.loop) body.loop = true;
  for (let attempt = 1; attempt <= 4; attempt++) {
    let r;
    try { r = await fetch(API + '/sound-generation?output_format=mp3_44100_128', { method: 'POST', headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); }
    catch (err) { console.error('NET ', t.name, t.k, scrub(err.message || err).slice(0, 120)); await sleep(3000 * attempt); continue; }
    if (r.ok) {
      const buf = Buffer.from(await r.arrayBuffer()), charged = chargeOf(r);
      fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(t.file, buf);
      ledger({ kind: 'take', result: 'ok', file: path.basename(t.file), event: t.name, take: t.k, api: 'sfx', model: body.model_id, s: body.duration_seconds, loop: !!body.loop, est, charged, bytes: buf.length });
      console.log('made', path.basename(t.file).padEnd(26), (body.duration_seconds + 's').padEnd(6), (charged === null ? '~' + est : charged) + ' cr', Math.round(buf.length / 1024) + ' KB');
      return { res: 'ok', charged };
    }
    const txt = scrub((await r.text()).slice(0, 300));
    if (/quota|credit/i.test(txt) && (r.status === 401 || r.status === 402 || r.status === 403)) { console.error('STOP out of credits (HTTP ' + r.status + ')'); return { res: 'quota' }; }
    if (r.status === 401 || r.status === 403 || /invalid_api_key|authentication/i.test(txt)) { console.error('STOP the key was refused (HTTP ' + r.status + '): ' + txt.slice(0, 160)); return { res: 'auth' }; }
    if (r.status === 429 || r.status >= 500) { console.error('WAIT', t.name, t.k, 'HTTP', r.status); await sleep(5000 * attempt); continue; }
    if (body.loop && /loop/i.test(txt)) { console.error('note', t.name, 'loop flag refused, generating without it'); delete body.loop; continue; }
    if (body.model_id !== 'eleven_text_to_sound_v2' && /model/i.test(txt)) { console.error('note', t.name, 'model refused, using eleven_text_to_sound_v2'); body.model_id = 'eleven_text_to_sound_v2'; continue; }
    console.error('FAIL', t.name, t.k, 'HTTP', r.status, txt.slice(0, 200));
    ledger({ kind: 'take', result: 'fail', file: path.basename(t.file), event: t.name, take: t.k, api: 'sfx', http: r.status });
    return { res: 'fail' };
  }
  return { res: 'fail' };
}
async function makeMusic(name, tr, est) {
  const dir = path.join(OUT, 'muzik');
  const body = { prompt: tr.t, music_length_ms: tr.ms, force_instrumental: tr.instrumental !== false, model_id: tr.model || MUSIC_MODEL };
  let r;
  try { r = await fetch(API + '/music?output_format=mp3_44100_128', { method: 'POST', headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); }
  catch (err) { console.error('NET', name, scrub(err.message || err).slice(0, 120)); return { res: 'fail' }; }
  if (!r.ok) {
    const txt = scrub((await r.text()).slice(0, 300));
    console.error('FAIL', name, 'HTTP', r.status, txt);
    ledger({ kind: 'take', result: 'fail', file: 'music_' + name + '.mp3', api: 'music', http: r.status });
    return { res: (r.status === 401 || r.status === 402 || r.status === 403) ? 'auth' : 'fail' };
  }
  const buf = Buffer.from(await r.arrayBuffer()), charged = chargeOf(r);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'music_' + name + '.mp3'), buf);
  fs.writeFileSync(path.join(dir, 'music_' + name + '.json'), JSON.stringify({ track: name, source: 'music', model: body.model_id, bpm: tr.bpm, beats: tr.beats, maxLoop: tr.maxLoop, s: tr.ms / 1000, made: new Date().toISOString() }, null, 1) + '\n');
  ledger({ kind: 'take', result: 'ok', file: 'music_' + name + '.mp3', event: 'music:' + name, api: 'music', model: body.model_id, s: tr.ms / 1000, est, charged, bytes: buf.length });
  console.log('made music', name, tr.ms / 1000 + ' s', (charged === null ? '~' + est : charged) + ' cr', Math.round(buf.length / 1024) + ' KB');
  return { res: 'ok', charged };
}

(async () => {
  if (flag('liste')) return list();
  const dry = flag('kuru');
  const todo = MUSIC ? [] : plan(), mtodo = MUSIC ? musicPlan() : [];
  let est0;
  if (MUSIC) {
    est0 = mtodo.reduce((s, [, t]) => s + Math.ceil(t.ms / 1000 * MUSIC_RATE), 0);
    for (const [n, t] of mtodo) console.log(n.padEnd(10), (t.ms / 1000 + ' s').padEnd(6), ((t.bpm || '?') + ' BPM ' + (t.beats || 4) + '/4').padEnd(12), Math.ceil(t.ms / 1000 * MUSIC_RATE) + ' credits (estimate)');
    console.log(mtodo.length + ' tracks, about ' + est0 + ' credits; ledger ' + spentSoFar() + (CAP !== null ? ' of the cap ' + CAP : ''));
  } else est0 = printPlan(todo, RATE0);
  if (dry) return;
  KEY = readKey();
  if (!KEY) { console.error('No key: ' + KEY_FILE + ' must hold a line ELEVENLABS_API_KEY=...  Nothing was generated.'); process.exit(1); }
  const before = await account();
  // the credits left are read and written down before anything is requested
  ledger({ kind: 'balance', when: 'before', tool: MUSIC ? 'muzik' : 'sfx', left: before ? before.left : null, used: before ? before.used : null, limit: before ? before.limit : null, tier: before ? before.tier : null });
  console.log(before ? 'account: ' + before.tier + ', ' + before.left + ' of ' + before.limit + ' credits left' : 'account: the credit counter could not be read');
  if (flag('kredi')) return;
  if (CAP === null || !(CAP > 0)) { console.error('STOP --tavan <credits> is required to generate (kit 1200, game 5500).'); process.exit(1); }
  if (!before) { console.error('STOP the credits left could not be read; not generating blind.'); process.exit(3); }
  if (fs.existsSync(LOCK) && Date.now() - fs.statSync(LOCK).mtimeMs < 20 * 60000) { console.error('STOP another run holds ' + LOCK); process.exit(3); }
  fs.writeFileSync(LOCK, String(process.pid));
  let spent = spentSoFar(), run = 0, made = 0, skipped = 0, stop = '', rate = RATE0, secsCharged = 0, creditsCharged = 0;
  const room = () => Math.min(CAP - spent, before.left - RESERVE - run);
  console.log('this run may spend at most ' + Math.max(0, Math.floor(room())) + ' credits (cap ' + CAP + ', ledger ' + spent + ', reserve ' + RESERVE + ')');
  try {
    if (MUSIC) {
      for (const [name, tr] of mtodo) {
        const est = Math.ceil(tr.ms / 1000 * MUSIC_RATE);
        if (est > room()) { skipped++; console.log('skip', name, '(' + est + ' credits do not fit)'); continue; }
        const r = await makeMusic(name, tr, est);
        if (r.res === 'ok') { const c = r.charged === null ? est : r.charged; spent += c; run += c; made++; } else if (r.res === 'auth') { stop = r.res; break; }
      }
    } else {
      for (const t of todo) {
        const est = Math.ceil(secs(t.e) * rate);
        if (est > room()) { skipped++; continue; }
        const r = await makeTake(t, est);
        if (r.res === 'ok') {
          const c = r.charged === null ? est : r.charged; spent += c; run += c; made++;
          // once real charges are seen, the estimate follows them (with a quarter on top), so the cap is neither wasted nor passed
          if (r.charged !== null) { secsCharged += secs(t.e); creditsCharged += r.charged; rate = Math.max(1, creditsCharged / secsCharged * 1.25); }
        } else if (r.res === 'quota' || r.res === 'auth') { stop = r.res; break; }
      }
    }
  } finally { try { fs.unlinkSync(LOCK); } catch (e) { /* gone */ } }
  await sleep(4000);
  const after = await account();
  ledger({ kind: 'balance', when: 'after', tool: MUSIC ? 'muzik' : 'sfx', left: after ? after.left : null, used: after ? after.used : null });
  ledger({ kind: 'run', tool: MUSIC ? 'muzik' : 'sfx', takes: made, spent: run, ledgerTotal: spent, cap: CAP, accountDelta: after && before ? after.used - before.used : null, skipped, stop: stop || null, rate: creditsCharged ? +(creditsCharged / secsCharged).toFixed(2) : null });
  console.log('made ' + made + ' ; this run ' + run + ' credits; ledger total ' + spent + ' of ' + CAP + (after ? '; the account shows ' + (after.used - before.used) + ' gone (other sessions share it) and ' + after.left + ' left' : '') + (skipped ? '; ' + skipped + ' did not fit the cap' : '') + (stop ? '; stopped: ' + stop : ''));
  if (stop === 'auth') process.exit(2);
})().catch(e => { try { fs.unlinkSync(LOCK); } catch (x) { /* none */ } console.error('ERROR', scrub(e && e.message || e).slice(0, 200)); process.exit(1); });
