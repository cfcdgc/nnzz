/* Shared helpers of the Bonelegs animation generator (tools/uret.js). Source of truth for the clips: the JSON files in
   game/anim are written by this generator and are not edited by hand. */
'use strict';
const fs = require('fs'), path = require('path');
const ANIM = path.join(__dirname, '..');
const GAME = path.join(ANIM, '..');
const KIT = path.join(GAME, '..', '..', '..', 'studio-kit', 'kits', 'sahne');
const PARCA = JSON.parse(fs.readFileSync(path.join(GAME, '..', 'art', 'parcalar.json'), 'utf8'));

/* part of art/parcalar.json -> kukla.js part (only the fields the runtime reads) */
function part(p, extra) {
  const o = { name: p.name };
  if (p.parent) o.parent = p.parent;
  o.x = p.x; o.y = p.y;
  if (p.rot) o.rot = p.rot;
  if (p.sx != null && p.sx !== 1) o.sx = p.sx;
  o.size = p.size; o.pivot = p.pivot; o.z = p.z; o.tex = p.tex;
  if (p.hide) o.hide = true; if (p.aux) o.aux = true; if (p.blend) o.blend = p.blend;
  return Object.assign(o, extra || {});
}
const partsOf = (group, names) => { const L = group.parts; return (names ? names.map(n => L.find(p => p.name === n)) : L).map(p => part(p)); };
/* helper sprite from the fx atlas: hidden at rest, not part of the body */
const fx = (name, tex, size, x, y, o) => Object.assign({ name, x, y, size, pivot: [0.5, 0.5], z: 9, tex: 'fx/' + tex, hide: true, aux: true, blend: 'add' }, o || {});
/* soft light band masked by a part's own silhouette */
const shine = (over, w, len, o) => Object.assign({ name: 'shine', type: 'shimmer', over, parent: over, x: 0, y: 0, size: [w, len], z: 8 }, o || {});

/* compact but readable JSON: one line per part, per clip track group */
function fmt(def) {
  const J = v => JSON.stringify(v), L = ['{'];
  const head = Object.keys(def).filter(k => !['parts', 'clips', 'states', 'layers'].includes(k));
  for (const k of head) L.push(' ' + J(k) + ': ' + J(def[k]) + ',');
  L.push(' "parts": ['); def.parts.forEach((p, i) => L.push('  ' + J(p) + (i < def.parts.length - 1 ? ',' : ''))); L.push(' ],');
  if (def.layers) L.push(' "layers": ' + J(def.layers) + ',');
  if (def.states) { L.push(' "states": {'); const ks = Object.keys(def.states); ks.forEach((k, i) => L.push('  ' + J(k) + ': ' + J(def.states[k]) + (i < ks.length - 1 ? ',' : ''))); L.push(' },'); }
  L.push(' "clips": {'); const cs = Object.keys(def.clips);
  cs.forEach((cn, ci) => { const c = def.clips[cn], rest = Object.keys(c).filter(k => k !== 'tracks');
    L.push('  ' + J(cn) + ': {' + rest.map(k => J(k) + ': ' + J(c[k])).join(', ') + (c.tracks ? (rest.length ? ', ' : '') + '"tracks": {' : ''));
    if (c.tracks) { const ts = Object.keys(c.tracks); ts.forEach((tn, ti) => L.push('    ' + J(tn) + ': ' + J(c.tracks[tn]) + (ti < ts.length - 1 ? ',' : ''))); L.push('  }}' + (ci < cs.length - 1 ? ',' : '')); }
    else L[L.length - 1] += '}' + (ci < cs.length - 1 ? ',' : ''); });
  L.push(' }', '}');
  return L.join('\n') + '\n';
}
function write(rel, def) { const f = path.join(ANIM, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); const s = fmt(def); JSON.parse(s); fs.writeFileSync(f, s); return s.length; }

/* ---- sampled curves (the hut is authored as functions of time and baked to keys) */
require(path.join(KIT, 'saat.js'));
const S = require(path.join(KIT, 'kukla.js'));
const EASE = e => (e == null ? S.ease.sine : Array.isArray(e) ? S.Kukla.bezier(e[0], e[1], e[2], e[3]) : S.ease[e] || S.ease.sine);
/* tr([[t, v, ease], ...]) -> f(t); a number -> constant */
function tr(keys) {
  if (typeof keys === 'function') return keys; if (typeof keys === 'number') return () => keys;
  const K = keys.map(k => ({ t: k[0], v: k[1], e: EASE(k[2]) }));
  return t => { if (t <= K[0].t) return K[0].v; const n = K.length; if (t >= K[n - 1].t) return K[n - 1].v; let i = 1; while (K[i].t < t) i++; const a = K[i - 1], b = K[i]; return a.v + (b.v - a.v) * b.e((t - a.t) / (b.t - a.t)); };
}
/* Ramer-Douglas-Peucker on [t, v] samples -> the few keys that reproduce the curve with linear segments */
function simplify(pts, tol) {
  if (pts.length < 3) return pts.slice();
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]];
  while (st.length) { const [a, b] = st.pop(); let worst = 0, wi = -1; const ta = pts[a][0], va = pts[a][1], tb = pts[b][0], vb = pts[b][1];
    for (let i = a + 1; i < b; i++) { const v = va + (vb - va) * (pts[i][0] - ta) / (tb - ta), d = Math.abs(pts[i][1] - v); if (d > worst) { worst = d; wi = i; } }
    if (worst > tol) { keep[wi] = 1; st.push([a, wi], [wi, b]); } }
  return pts.filter((p, i) => keep[i]);
}
const r = (v, n) => { const k = Math.pow(10, n == null ? 2 : n); return Math.round(v * k) / k; };
/* samples -> track keys with linear easing, or null when the channel never leaves `neutral` */
function keysOf(samples, tol, neutral, digits) {
  if (samples.every(p => Math.abs(p[1] - neutral) < tol * 0.6)) return null;
  return simplify(samples, tol).map(p => [r(p[0], 3), r(p[1], digits), 'lin']);
}
module.exports = { fs, path, ANIM, GAME, KIT, PARCA, S, part, partsOf, fx, shine, fmt, write, tr, simplify, keysOf, r };
