#!/usr/bin/env node
/* Pose dump, no browser: plays clips of a definition on a view-less Kukla (springs simulated at 120 Hz, life layers off) and
   writes the world matrix, alpha, tint, visibility and texture key of every part at N sample times.
     node tools/anim/poz.js <definition.json> <clip[,clip...]|*> <out.json> [--n 8] [--t0 0] [--t1 s]
   tools/anim/cizim.py draws these poses with the real textures (fast look while authoring; the proofs use the kit tools). */
'use strict';
const fs = require('fs'), path = require('path');
const KIT = process.env.SAHNE_KIT || path.resolve(__dirname, '..', '..', '..', '..', '..', 'studio-kit', 'kits', 'sahne');
require(path.join(KIT, 'saat.js'));
const S = require(path.join(KIT, 'kukla.js'));
const args = process.argv.slice(2), opt = {}, pos = [];
for (let i = 0; i < args.length; i++) { if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : true; else pos.push(args[i]); }
let def = JSON.parse(fs.readFileSync(pos[0], 'utf8'));
if (!def.states) def = S.Sembol.tanimla(def.name, def);
const rig = S.Kukla.derle(def), n = +opt.n || 8;
const clips = pos[1] === '*' ? Object.keys(rig.clips) : pos[1].split(',');
const out = { name: rig.name, size: rig.size, warnings: rig.warnings, order: rig.order.map(i => rig.parts[i].name), parts: {}, clips: {} };
for (const p of rig.parts.slice(1)) out.parts[p.name] = { w: p.w, h: p.h, px: p.px, py: p.py, tex: p.tex, type: p.type, blend: p.blend, aux: p.aux };
S.sfx = null;
for (const cn of clips) {
  const clip = rig.clips[cn]; if (!clip) { console.error('no clip ' + cn); continue; }
  const k = S.Kukla.olustur(def, { gorunum: false, elle: true, canli: false, otomatik: false, tohum: 1 });
  const t0 = +opt.t0 || 0, t1 = opt.t1 != null ? +opt.t1 : clip.dur, frames = [];
  k.oyna(cn, { gecis: 0, loop: !!clip.loop }); let t = 0; const h = 1 / 120;
  for (let i = 0; i < n; i++) {
    const ti = t0 + (t1 - t0) * (n > 1 ? i / (n - 1) : 0); while (t < ti - 1e-9) { const d = Math.min(h, ti - t); k.guncelle(d, d); t += d; }
    const f = { t: Math.round(ti * 1000) / 1000, p: {} };
    rig.parts.forEach((p, pi) => { if (!pi) return; const o = pi * 6; if (!k.wv[pi] || k.wa[pi] < 0.01) return;
      f.p[p.name] = { m: Array.from(k.W.slice(o, o + 6)).map(v => Math.round(v * 1000) / 1000), a: Math.round(k.wa[pi] * 100) / 100, tint: k.wt[pi], tex: k.wtex[pi] }; });
    frames.push(f);
  }
  out.clips[cn] = { dur: clip.dur, loop: clip.loop, frames };
  k.yokEt();
}
fs.writeFileSync(pos[2], JSON.stringify(out));
if (rig.warnings.length) console.error('WARNINGS: ' + rig.warnings.join(' | '));
