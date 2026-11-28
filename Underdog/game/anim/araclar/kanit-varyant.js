#!/usr/bin/env node
/* QA only: makes proof copies of game/anim/maskot.json that carry the real background and the real frame + board as two extra
   parts (z -100 and z 0), so klip-serit.js draws the dog exactly as it sits in the game (behind-frame parts behind, the rest in
   front). The $root motion is moved onto body + tail so the background does not hop with the dog.
     node kanit-varyant.js <out dir>      -> <out>/maskot-kanit.json (box 700x300 around the heads, centre (640,110))
                                             <out>/maskot-sahne.json (the whole 1280x720 screen)
   Textures kanit_back / kanit_frame / kanit_fback / kanit_fframe are made by sayfa.py katman. */
'use strict';
const fs = require('fs'), path = require('path');
const out = path.resolve(process.argv[2] || '.');
const src = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'maskot.json'), 'utf8'));
function variant(size, dy, back, front) {
  const d = JSON.parse(JSON.stringify(src));
  d.size = size; d.base = [d.base[0], d.base[1] + dy];
  for (const p of d.parts) if (!p.parent) p.y = +(p.y + dy).toFixed(2);
  d.parts.unshift({ name: 'kanit_back', tex: back, size, pivot: [0.5, 0.5], x: 0, y: 0, z: -100 });
  d.parts.push({ name: 'kanit_frame', tex: front, size, pivot: [0.5, 0.5], x: 0, y: 0, z: 0 });
  for (const c of Object.values(d.clips)) { const r = c.tracks.$root; if (!r) continue; delete c.tracks.$root;
    for (const pn of ['body', 'tail']) { c.tracks[pn] = c.tracks[pn] || {};
      for (const [ch, k] of Object.entries(r)) { const cur = c.tracks[pn][ch]; c.tracks[pn][ch] = cur ? { layers: [...(cur.layers || [cur]), k] } : k; } } }
  return d;
}
fs.writeFileSync(path.join(out, 'maskot-kanit.json'), JSON.stringify(variant([700, 300], 130, 'kanit_back', 'kanit_frame')));
fs.writeFileSync(path.join(out, 'maskot-sahne.json'), JSON.stringify(variant([1280, 720], -120, 'kanit_fback', 'kanit_fframe')));
console.log('ok ' + out);
