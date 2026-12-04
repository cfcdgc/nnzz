// dev: part boxes (neck-relative units) of the ogre at rest and at clip moments; and how far each sleeve end sits under the fur
const M = require('../../game/anim/uret-maskot.js');
function box(poz) { const W = M.dunya(poz), o = {}; for (const p of W) { const a = p.rot * Math.PI / 180, w = p.size[0], h = p.size[1];
  const cs = [[0, 0], [w, 0], [0, h], [w, h]].map(([u, v]) => { const lx = u - p.pivot[0] * w, ly = v - p.pivot[1] * h; return [p.x - 640 + lx * Math.cos(a) - ly * Math.sin(a), p.y - 164 + lx * Math.sin(a) + ly * Math.cos(a)]; });
  const xs = cs.map(c => c[0]), ys = cs.map(c => c[1]); o[p.name] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)].map(Math.round); } return o; }
const all = o => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [k, b] of Object.entries(o)) { if (/lid/.test(k)) continue; x0 = Math.min(x0, b[0]); x1 = Math.max(x1, b[1]); y0 = Math.min(y0, b[2]); y1 = Math.max(y1, b[3]); } return [x0, x1, y0, y1]; };
const r = box({}); console.log('rest all', all(r)); for (const k of ['armR', 'handR', 'armL', 'handL', 'cap']) console.log(' ', k, r[k]);
for (const [c, t] of (process.argv[2] || 'chop@0.46,chop@0.25,bonus@0.8,levelUp@0.5,weigh@0.6,sniff@0.8,react_big@0.6,tap@0.4').split(',').map(x => x.split('@'))) {
  const b = box(M.pozAt(c, +t)); console.log(c + '@' + t, 'all', all(b), 'handR', b.handR, 'handL', b.handL); }
