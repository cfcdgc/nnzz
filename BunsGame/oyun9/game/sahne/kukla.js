/* Sahne.Kukla / Sahne.Sembol / Sahne.Klip / Sahne.Denetim — the studio's cutout-puppet animation system ("instead of Spine").
   Rigid painted parts in a parent tree, played with AUTHORED keyframe clips. No mesh bending, ever.

   Layout of this file:
     1. math + easing          (pure)
     2. Sahne.Klip             clip building blocks: each returns plain track data, a symbol combines them with ITS OWN timing
     3. compile (derle)        definition JSON -> rig (parts in parent-first order, compiled clips)
     4. Kukla                  the player: clips, crossfade, events, overlays, additive layers (breath, blink, look),
                               spring-damped secondary motion, state machine. Every frame the pose is rebuilt from REST.
     5. Pixi view              flat list of display objects sorted by z; transforms come from the solver's own matrices
     6. Sahne.Sembol           symbol actors (a small Kukla) + standard clip slots land, idle, win, anticipate, dim, pop
     7. Sahne.Denetim          analytic audit of a clip (lateral drift, rotation, energy, phases, similarity); runs in Node too

   Sections 1-4 and 7 never touch PIXI: `require('./saat.js'); require('./kukla.js')` works in Node (kanit/klip-denetim.js).
   Channel semantics (the reason nothing can drift): x, y, rot are OFFSETS from the part's rest value; sx, sy, alpha MULTIPLY it.
   Units: x, y in definition units (the same units as `size`); rot in degrees (positive = clockwise on screen); time in seconds.

   v1.1.0, 4 Dec 2026 (Banshee Keening RET: "Keyframe transitions between idle, anticipation, and win celebration states require
   refined easing curves, crossfades and secondary motion"). Three defaults, all switchable off in the definition; key values,
   key times and explicit eases of every clip stay exactly as written:
     egri: 'akici' (default) | 'sine'   a key with the default ease that the motion passes THROUGH (prev < v < next) is no longer a
                                       dead stop: monotone cubic (Fritsch-Butland) tangents, never overshooting a key. Segments whose
                                       both ends have zero tangent (turnarounds, first/last key) keep the old sine curve bit for bit.
     gecis: { min: 0.22 } | false        a state change (tepki, return to idle, queue) crossfades at least `min` s (a state's own
                                       `fade` is kept); the weight is smootherstep; an INTERRUPTED clip keeps playing (silently)
                                       under the fade instead of freezing, so a cut never stops the figure dead; a far pose fades
                                       longer (no part faster than ~400 deg/s in the blend, at most 0.45 s).
     ikincil: true | { stiffness, damping, gain, rotGain, max } | false
                                       mascots (definitions with states): every part with a two-sided safe `arc` (min < 0 < max;
                                       a jaw or lid resting on its stop is left alone) and no `spring` of its own gets a soft
                                       lagging spring (follow-through, max 4 deg, still clamped to its arc).
                                       `spring: false` on a part opts it out. Symbols are never touched. */
(function (root) {
  'use strict';
  const S = root.Sahne = root.Sahne || {};
  const DEG = Math.PI / 180;
  const NUM = ['x', 'y', 'rot', 'sx', 'sy', 'alpha'], CH = { x: 0, y: 1, rot: 2, sx: 3, sy: 4, alpha: 5 };
  const SLOTS = ['land', 'idle', 'win', 'anticipate', 'dim', 'pop'];

  // ------------------------------------------------------------------ 1. math + easing
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const r3 = v => Math.round(v * 1000) / 1000;
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function color(c) { if (typeof c === 'number') return c >>> 0; if (typeof c === 'string') { let s = c.replace('#', '').replace(/^0x/i, ''); if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2]; const n = parseInt(s, 16); return isNaN(n) ? 0xffffff : n; } return 0xffffff; }
  function lerpColor(a, b, k) { const ar = a >> 16 & 255, ag = a >> 8 & 255, ab = a & 255; return (Math.round(ar + ((b >> 16 & 255) - ar) * k) << 16) | (Math.round(ag + ((b >> 8 & 255) - ag) * k) << 8) | Math.round(ab + ((b & 255) - ab) * k); }
  function mulColor(a, b) { if (b === 0xffffff) return a; if (a === 0xffffff) return b; return (Math.round((a >> 16 & 255) * (b >> 16 & 255) / 255) << 16) | (Math.round((a >> 8 & 255) * (b >> 8 & 255) / 255) << 8) | Math.round((a & 255) * (b & 255) / 255); }

  /* CSS-style cubic bezier easing: [x1, y1, x2, y2] */
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const fx = t => ((ax * t + bx) * t + cx) * t, fy = t => ((ay * t + by) * t + cy) * t, dfx = t => (3 * ax * t + 2 * bx) * t + cx;
    return x => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 6; i++) { const e = fx(t) - x; if (Math.abs(e) < 1e-5) return fy(t); const d = dfx(t); if (Math.abs(d) < 1e-6) break; t -= e / d; }
      let lo = 0, hi = 1; t = x;
      for (let i = 0; i < 30; i++) { const e = fx(t) - x; if (Math.abs(e) < 1e-5) break; if (e > 0) hi = t; else lo = t; t = (lo + hi) / 2; }
      return fy(t);
    };
  }
  const HOLD = () => 0;                                              // "stay on the previous key, jump at this one"
  const FLOW = t => 0.5 - 0.5 * Math.cos(Math.PI * t);               // default ease under egri 'akici': Hermite with the keys' tangents
  const fallbackEase = t => 0.5 - 0.5 * Math.cos(Math.PI * t);
  function easeOf(e, warn) {
    const E = S.ease || {};
    if (e == null) return E.sine || fallbackEase;                    // default between two keys: smooth in and out
    if (typeof e === 'function') return e;
    if (Array.isArray(e) && e.length === 4) return bezier(e[0], e[1], e[2], e[3]);
    if (e === 'hold' || e === 'step') return HOLD;
    if (typeof E[e] === 'function') return E[e];
    if (warn) warn('unknown ease "' + e + '" (using sine)');
    return E.sine || fallbackEase;
  }

  // ------------------------------------------------------------------ 2. Sahne.Klip: clip building blocks
  /* Each block returns { partName: { channel: keys } }. A clip lists blocks in `build: [[name, opts], ...]`; blocks on the
     same part and channel are LAYERED (offsets add, scales multiply), so a hop and a settle wobble can overlap.
     Every block starts and ends at the neutral value unless its text says otherwise. `at` = start time in seconds.
     These are raw material, not finished clips: a symbol's win clip is these plus hand-written tracks, with its own timing. */
  const Klip = {};
  /* impact squash for a landing symbol; pivot is the figure base, so it squashes onto the floor */
  Klip.squashLand = o => {
    const { part = '$root', at = 0, dur = 0.34, amount = 0.16, stretch = 0.05, rebound = 0.45 } = o, t = k => r3(at + dur * k), s0 = at > 0 ? 0 : stretch;
    return { [part]: {
      sy: [[t(0), 1 + s0], [t(0.22), 1 - amount, 'out'], [t(0.58), 1 + amount * rebound, 'sine'], [t(0.82), 1 - amount * rebound * 0.3, 'sine'], [t(1), 1, 'sine']],
      sx: [[t(0), 1 - s0 * 0.6], [t(0.22), 1 + amount * 0.75, 'out'], [t(0.58), 1 - amount * rebound * 0.6, 'sine'], [t(0.82), 1 + amount * rebound * 0.2, 'sine'], [t(1), 1, 'sine']] } };
  };
  /* crouch (anticipation) -> jump with stretch -> land with squash -> settle */
  Klip.hop = o => {
    const { part = '$root', at = 0, dur = 0.55, height = 16, squash = 0.12, anticip = 0.28, land = 0.24 } = o;
    const tA = at + dur * anticip, air = dur * (1 - anticip - land), tUp = tA + air * 0.5, tDn = tA + air, tE = at + dur, L = dur * land, q = squash;
    return { [part]: {
      y: [[at, 0], [r3(tA), 0], [r3(tUp), -height, 'quadOut'], [r3(tDn), 0, 'quadIn'], [r3(tE), 0]],
      sy: [[at, 1], [r3(tA), 1 - q, 'sine'], [r3(tA + air * 0.36), 1 + q * 0.9, 'quadOut'], [r3(tUp), 1 + q * 0.2, 'sine'], [r3(tDn), 1 + q * 0.55, 'quadIn'], [r3(tDn + L * 0.32), 1 - q * 0.8, 'out'], [r3(tDn + L * 0.7), 1 + q * 0.22, 'sine'], [r3(tE), 1, 'sine']],
      sx: [[at, 1], [r3(tA), 1 + q * 0.7, 'sine'], [r3(tA + air * 0.36), 1 - q * 0.55, 'quadOut'], [r3(tUp), 1 - q * 0.1, 'sine'], [r3(tDn), 1 - q * 0.35, 'quadIn'], [r3(tDn + L * 0.32), 1 + q * 0.6, 'out'], [r3(tDn + L * 0.7), 1 - q * 0.12, 'sine'], [r3(tE), 1, 'sine']] } };
  };
  /* grow and come back, `count` times (never the only thing a win clip does) */
  Klip.pulse = o => {
    const { part = '$root', at = 0, dur = 0.4, scale = 1.12, count = 1, up = 0.4 } = o, k = [[at, 1]], d = dur / count;
    for (let i = 0; i < count; i++) k.push([r3(at + d * (i + up)), scale, 'out'], [r3(at + d * (i + 1)), 1, 'sine']);
    return { [part]: { sx: k, sy: k.map(a => a.slice()) } };
  };
  /* a hanging or hinged PART swings and dies out inside its safe arc (part.arc). Never for the whole symbol. */
  Klip.partSwing = (o, ctx) => {
    const { part, at = 0, dur = 0.8, angle = 14, swings = 3, decay = 0.55, lead = 0.25 } = o;
    if (!part || part === '$root') throw new Error('partSwing moves a part, never the whole symbol ($root)');
    const p = ctx && ctx.part(part), lim = v => (p && p.arc ? clamp(v, p.arc[0], p.arc[1]) : v);
    const k = [[at, 0]]; if (lead) k.push([r3(at + dur * 0.14), lim(-angle * lead), 'sine']);
    const t0 = lead ? 0.14 : 0;
    for (let i = 0; i < swings; i++) k.push([r3(at + dur * (t0 + (1 - t0) * (i + 1) / (swings + 1))), lim(angle * Math.pow(decay, i) * (i % 2 ? -1 : 1)), 'sine']);
    k.push([r3(at + dur), 0, 'sine']);
    return { [part]: { rot: k } };
  };
  /* hinged lid: press down (anticipation) -> fly open with overshoot -> bounce while open -> shut with a small rebound.
     close: 0 leaves it open (the clip then ends away from rest). */
  Klip.lidOpen = o => {
    const { part = 'lid', at = 0, angle = -60, press = 5, pressDur = 0.1, open = 0.26, hold = 0.4, close = 0.22, bounce = 0.1, ease = [0.32, 0, 0.25, 1.35] } = o, s = Math.sign(angle) || -1;
    const t1 = at + pressDur, t2 = t1 + open, t3 = t2 + hold, t4 = t3 + close, k = [[at, 0], [r3(t1), -s * press, 'sine'], [r3(t2), angle, ease]];
    if (hold > 0) k.push([r3(t2 + hold * 0.45), angle * (1 - bounce), 'sine'], [r3(t3), angle, 'sine']);
    if (close > 0) k.push([r3(t4), 0, 'quadIn'], [r3(t4 + 0.07), angle * 0.07, 'out'], [r3(t4 + 0.17), 0, 'sine']);
    return { [part]: { rot: k } };
  };
  /* flame (pivot at its base): pulled down (anticipation) -> shoots up, narrow -> flickers out to normal */
  Klip.flameRise = o => {
    const { part = 'flame', at = 0, dur = 0.9, rise = 0.6, suck = 0.3, flickers = 4, narrow = 0.3 } = o, t1 = at + dur * 0.2, t2 = at + dur * 0.42;
    const sy = [[at, 1], [r3(t1), 1 - suck, 'sine'], [r3(t2), 1 + rise, 'out']], sx = [[at, 1], [r3(t1), 1 + suck * 0.6, 'sine'], [r3(t2), 1 - rise * narrow, 'out']];
    for (let i = 1; i <= flickers; i++) { const tt = r3(t2 + dur * 0.58 * i / flickers), a = rise * 0.38 * (1 - i / flickers), g = i % 2 ? -1 : 1; sy.push([tt, 1 + g * a, 'sine']); sx.push([tt, 1 - g * a * 0.45, 'sine']); }
    return { [part]: { sx, sy } };
  };
  /* loopable flicker for an idle flame or glow: ends on the value it starts with */
  Klip.flicker = o => {
    const { part = 'flame', at = 0, dur = 1.2, amp = 0.07, freq = 6, seed = 1, sxK = 0.5 } = o, n = Math.max(2, Math.round(dur * freq)), R = rng(seed * 7919 + 13), sy = [[at, 1]], sx = [[at, 1]];
    for (let i = 1; i < n; i++) { const u = (R() * 2 - 1) * amp, tt = r3(at + dur * (i + (R() - 0.5) * 0.4) / n); sy.push([tt, 1 + u, 'sine']); sx.push([tt, 1 - u * sxK, 'sine']); }
    sy.push([r3(at + dur), 1, 'sine']); sx.push([r3(at + dur), 1, 'sine']);
    return { [part]: { sx, sy } };
  };
  /* eyelid or eye part: shut fast, open slower (sy) */
  Klip.blink = o => {
    const { part = 'eyes', at = 0, dur = 0.14, closed = 0.08 } = o;
    return { [part]: { sy: [[at, 1], [r3(at + dur * 0.3), closed, 'quadOut'], [r3(at + dur * 0.5), closed], [r3(at + dur), 1, 'sine']] } };
  };
  /* light band travelling over a part's own silhouette (a `type: "shimmer"` part, hidden at rest) */
  Klip.shimmerSweep = (o, ctx) => {
    const { part = 'shimmer', at = 0, dur = 0.45, peak = 0.9, dir = 1 } = o; let span = o.span;
    if (span == null) { const p = ctx && ctx.part(part), ov = p && ctx.part(p.over || p.parent); span = ov ? ov.w * 0.5 + (p ? p.w : 20) * 0.6 : 70; }
    return { [part]: {
      x: [[at, -span * dir], [r3(at + dur), span * dir, 'inOut']],
      alpha: [[at, 0], [r3(at + dur * 0.2), peak, 'out'], [r3(at + dur * 0.75), peak], [r3(at + dur), 0, 'sine']] } };
  };
  /* short dying shake. On $root keep amp tiny on x (lateral drift limit is 5 % of the cell); prefer y or a part */
  Klip.shake = o => {
    const { part = '$root', at = 0, dur = 0.3, amp = 2, freq = 28, axis = 'y', decay = true } = o, n = Math.max(2, Math.round(dur * freq)), k = [[at, 0]];
    for (let i = 1; i < n; i++) k.push([r3(at + dur * i / n), amp * (i % 2 ? -1 : 1) * (decay ? 1 - i / n : 1), 'sine']);
    k.push([r3(at + dur), 0, 'sine']);
    return { [part]: { [axis]: k } };
  };
  /* helper sprite (smoke, dust, coin): appears, rises/drifts, grows, fades. The part must be `hide: true`. */
  Klip.puff = o => {
    const { part, at = 0, dur = 0.5, rise = 18, drift = 0, from = 0.4, to = 1.2, peak = 0.9, spin = 0 } = o, e = r3(at + dur);
    const tr = { alpha: [[at, 0], [r3(at + dur * 0.2), peak, 'out'], [r3(at + dur * 0.6), peak * 0.8], [e, 0, 'sine']], y: [[at, 0], [e, -rise, 'out']],
      sx: [[at, from], [e, to, 'out']], sy: [[at, from], [e, to, 'out']] };
    if (drift) tr.x = [[at, 0], [e, drift, 'quadOut']]; if (spin) tr.rot = [[at, 0], [e, spin, 'out']];
    return { [part]: tr };
  };
  /* helper sparkle: pops in with overshoot while turning, shrinks away. The part must be `hide: true`. */
  Klip.glint = o => {
    const { part, at = 0, dur = 0.36, scale = 1.3, spin = 60 } = o, e = r3(at + dur);
    return { [part]: { sx: [[at, 0], [r3(at + dur * 0.45), scale, 'back'], [e, 0, 'in']], sy: [[at, 0], [r3(at + dur * 0.45), scale, 'back'], [e, 0, 'in']],
      rot: [[at, -spin / 2], [e, spin / 2, 'lin']], alpha: [[at, 0], [r3(at + dur * 0.12), 1, 'out'], [r3(at + dur * 0.85), 1], [e, 0, 'sine']] } };
  };
  /* colour flash and back (tint null = the part's rest tint) */
  Klip.tintFlash = o => {
    const { part = '$root', at = 0, dur = 0.3, color: c = '#fff0a8', up = 0.3 } = o;
    return { [part]: { tint: [[at, null], [r3(at + dur * up), c, 'out'], [r3(at + dur), null, 'sine']] } };
  };
  /* small damped squash wobble: the "settle" phase after an action */
  Klip.settle = o => {
    const { part = '$root', at = 0, dur = 0.3, amount = 0.05 } = o, t = k => r3(at + dur * k), a = amount;
    return { [part]: { sy: [[t(0), 1], [t(0.25), 1 - a, 'out'], [t(0.55), 1 + a * 0.5, 'sine'], [t(0.8), 1 - a * 0.2, 'sine'], [t(1), 1, 'sine']],
      sx: [[t(0), 1], [t(0.25), 1 + a * 0.8, 'out'], [t(0.55), 1 - a * 0.4, 'sine'], [t(0.8), 1 + a * 0.15, 'sine'], [t(1), 1, 'sine']] } };
  };
  /* jelly wobble: sx and sy trade places `waves` times, dying out */
  Klip.jiggle = o => {
    const { part = '$root', at = 0, dur = 0.5, amount = 0.08, waves = 3 } = o, sx = [[at, 1]], sy = [[at, 1]], n = waves * 2;
    for (let i = 1; i < n; i++) { const a = amount * (1 - i / n) * (i % 2 ? 1 : -1), tt = r3(at + dur * i / n); sx.push([tt, 1 + a, 'sine']); sy.push([tt, 1 - a, 'sine']); }
    sx.push([r3(at + dur), 1, 'sine']); sy.push([r3(at + dur), 1, 'sine']);
    return { [part]: { sx, sy } };
  };
  /* head-like part: pull back (anticipation) -> nod -> small overshoot -> rest */
  Klip.nod = o => {
    const { part = 'head', at = 0, dur = 0.5, angle = 10, back = 0.3 } = o;
    return { [part]: { rot: [[at, 0], [r3(at + dur * 0.25), -angle * back, 'sine'], [r3(at + dur * 0.55), angle, 'out'], [r3(at + dur * 0.8), -angle * 0.12, 'sine'], [r3(at + dur), 0, 'sine']] } };
  };
  /* part goes somewhere on one channel and comes back: [at .. at+dur], peak at `up` */
  Klip.bob = o => {
    const { part, ch = 'y', at = 0, dur = 0.4, by = -6, up = 0.4, hold = 0, ease = 'out', back = 'sine' } = o, n = ch === 'sx' || ch === 'sy' || ch === 'alpha' ? 1 : 0;
    const k = [[at, n], [r3(at + dur * up), n + by, ease]]; if (hold) k.push([r3(at + dur * up + hold), n + by]);
    k.push([r3(at + dur + hold), n, back]);
    return { [part]: { [ch]: k } };
  };
  /* standard `dim` slot: darken and shrink a little; the clip HOLDS its last frame until another clip or dur() */
  Klip.dim = o => {
    const { part = '$root', at = 0, dur = 0.18, tint = '#55556a', scale = 0.95 } = o, e = r3(at + dur);
    return { [part]: { tint: [[at, null], [e, tint, 'out']], sx: [[at, 1], [e, scale, 'out']], sy: [[at, 1], [e, scale, 'out']] } };
  };
  /* standard `pop` slot (tumble removal): squash (anticipation) -> swell -> vanish; holds invisible */
  Klip.pop = o => {
    const { part = '$root', at = 0, dur = 0.32, swell = 1.22 } = o, t = k => r3(at + dur * k);
    return { [part]: { sx: [[t(0), 1], [t(0.25), 1.1, 'sine'], [t(0.6), swell, 'quadOut'], [t(1), 0.35, 'quadIn']], sy: [[t(0), 1], [t(0.25), 0.86, 'sine'], [t(0.6), swell, 'quadOut'], [t(1), 0.35, 'quadIn']],
      alpha: [[t(0), 1], [t(0.6), 1], [t(0.92), 0, 'lin']] } };
  };

  // ------------------------------------------------------------------ 3. compile: definition -> rig
  const RIGS = new WeakMap();
  const isKeys = v => Array.isArray(v) && (v.length === 0 || Array.isArray(v[0]) || (v[0] && typeof v[0] === 'object'));
  function rawLayers(v) { if (v == null) return []; if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') return [[[0, v]]]; if (v.layers) return v.layers.slice(); if (isKeys(v)) return [v]; return []; }
  function compileKeys(raw, kind, rest, warn, flow) {
    const keys = raw.map(k => (Array.isArray(k) ? { t: +k[0], v: k[1], e: k[2] } : { t: +k.t, v: k.v, e: k.e }))
      .map(k => ({ t: k.t, v: kind === 'color' ? (k.v == null ? rest : color(k.v)) : kind === 'num' ? +k.v : k.v, e: kind === 'step' ? HOLD : kind === 'num' && k.e == null && flow ? FLOW : easeOf(k.e, warn), m: 0 }));
    keys.sort((a, b) => a.t - b.t);
    if (kind === 'num' && keys.some(k => !isFinite(k.v) || !isFinite(k.t))) warn('a key is not a number');
    return keys;
  }
  /* egri 'akici': slopes (value per second) at keys the motion passes through. Only where BOTH neighbouring segments use the default
     ease; a turnaround (local max/min) keeps slope 0, so no key is ever overshot. cyc: a loop whose last key equals its first. */
  function flowTangents(keys, cyc) {
    const n = keys.length; if (n < 3 && !cyc) return;
    const sl = (a, b) => (b.v - a.v) / ((b.t - a.t) || 1e-9);
    const fb = (h0, d0, h1, d1) => (d0 * d1 <= 0 ? 0 : 3 * (h0 + h1) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1));
    for (let i = 1; i < n - 1; i++) { const a = keys[i - 1], k = keys[i], b = keys[i + 1]; if (k.e !== FLOW || b.e !== FLOW) continue;
      k.m = fb(k.t - a.t, sl(a, k), b.t - k.t, sl(k, b)); }
    if (cyc && n >= 3 && keys[1].e === FLOW && keys[n - 1].e === FLOW) { const a = keys[n - 2], z = keys[n - 1], b = keys[1], f = keys[0];
      const m = fb(z.t - a.t, sl(a, z), b.t - f.t, sl(f, b)); f.m = m; z.m = m; }
  }
  function sampleNum(keys, t) {
    const n = keys.length; if (t <= keys[0].t) return keys[0].v; if (t >= keys[n - 1].t) return keys[n - 1].v;
    let i = 1; while (keys[i].t < t) i++;
    const a = keys[i - 1], b = keys[i], span = b.t - a.t; if (span <= 0) return b.v;
    if (b.e === FLOW && (a.m || b.m)) { const s = (t - a.t) / span, s2 = s * s, s3 = s2 * s;
      return (2 * s3 - 3 * s2 + 1) * a.v + (s3 - 2 * s2 + s) * span * a.m + (3 * s2 - 2 * s3) * b.v + (s3 - s2) * span * b.m; }
    return a.v + (b.v - a.v) * (b.e === HOLD ? 0 : b.e((t - a.t) / span));
  }
  function sampleColor(keys, t) {
    const n = keys.length; if (t <= keys[0].t) return keys[0].v; if (t >= keys[n - 1].t) return keys[n - 1].v;
    let i = 1; while (keys[i].t < t) i++;
    const a = keys[i - 1], b = keys[i], span = b.t - a.t; if (span <= 0) return b.v;
    return lerpColor(a.v, b.v, clamp(b.e === HOLD ? 0 : b.e((t - a.t) / span), 0, 1));
  }
  function sampleStep(keys, t) { let v = keys[0].v; for (let i = 1; i < keys.length && keys[i].t <= t; i++) v = keys[i].v; return v; }

  function compileClip(name, raw, rig, warn) {
    const w = m => warn('clip ' + name + ': ' + m), acc = new Map();                 // partIndex -> { ch: [rawKeys, ...] }
    const add = (tracks, src) => { for (const pn of Object.keys(tracks || {})) { const pi = rig.index[pn]; if (pi == null) { w('unknown part "' + pn + '"' + (src ? ' in ' + src : '')); continue; }
      let a = acc.get(pi); if (!a) acc.set(pi, a = {});
      for (const ch of Object.keys(tracks[pn])) for (const L of rawLayers(tracks[pn][ch])) (a[ch] = a[ch] || []).push(L); } };
    add(raw.tracks);
    for (const step of raw.build || []) { const fn = Klip[step[0]]; if (!fn) { w('unknown block "' + step[0] + '"'); continue; } try { add(fn(step[1] || {}, rig.ctx), step[0]); } catch (e) { w(e.message); } }
    const num = [], col = [], stp = []; let maxT = 0;
    for (const [pi, chs] of acc) for (const ch of Object.keys(chs)) {
      const kind = ch in CH ? 'num' : ch === 'tint' ? 'color' : ch === 'visible' || ch === 'tex' ? 'step' : null;
      if (!kind) { w('unknown channel "' + ch + '" on ' + rig.parts[pi].name); continue; }
      const layers = chs[ch].filter(L => L.length).map(L => compileKeys(L, kind, rig.parts[pi].tint, w, rig.egri === 'akici'));
      if (!layers.length) continue;
      for (const L of layers) maxT = Math.max(maxT, L[L.length - 1].t);
      if (kind === 'num') num.push({ pi, c: CH[ch], add: CH[ch] < 3, layers }); else if (kind === 'color') col.push({ pi, layers }); else stp.push({ pi, kind: ch, layers });
    }
    const dur = raw.dur > 0 ? +raw.dur : Math.max(maxT, 0.001);
    if (rig.egri === 'akici') for (const tr of num) for (const L of tr.layers) { const f = L[0], z = L[L.length - 1];
      flowTangents(L, !!raw.loop && raw.loop !== 'pingpong' && f.t <= 1e-6 && Math.abs(z.t - dur) < 1e-6 && Math.abs(z.v - f.v) < 1e-9); }
    if (raw.dur > 0 && maxT > raw.dur + 1e-6) w('keys run to ' + r3(maxT) + ' s but dur is ' + raw.dur + ' s');
    const events = (raw.events || []).map(e => (Array.isArray(e) ? { t: +e[0], type: e[1], name: e[2], data: e[3] } : e)).sort((a, b) => a.t - b.t);
    const loop = raw.loop === 'pingpong' ? 2 : raw.loop ? 1 : 0, lay = raw.layers || {};
    return { name, dur, loop, fade: raw.fade != null ? +raw.fade : rig.fade, clock: raw.clock || null, events, num, col, stp, auto: !!raw.auto,
      lw: [lay.breath == null ? 1 : +lay.breath, lay.blink == null ? 1 : +lay.blink, lay.look == null ? 1 : +lay.look], raw };
  }

  /* a state's one-shot "enter" events: "sfx_name" | ["sfx", "name", data] | [["sfx", "a"], ["fx", "b", {...}]] | [{ type, name, data }]
     (a leading time is allowed and ignored: they fire once, when the state is entered, whatever its clip does) */
  function enterEvents(v, warn) {
    if (v == null) return null; const one = e => { if (typeof e === 'string') return { t: 0, type: 'sfx', name: e, data: undefined };
      if (Array.isArray(e)) { if (typeof e[0] === 'number') e = e.slice(1); return { t: 0, type: e[0], name: e[1], data: e[2] }; }
      if (e && typeof e === 'object' && e.type) return { t: 0, type: e.type, name: e.name, data: e.data }; warn('enter: bad event ' + JSON.stringify(e)); return null; };
    const list = typeof v === 'string' || (Array.isArray(v) && !Array.isArray(v[0]) && !(v[0] && typeof v[0] === 'object')) ? [v] : Array.isArray(v) ? v : [v];
    const out = list.map(one).filter(Boolean); return out.length ? out : null;
  }
  function derle(def) {
    if (!def || typeof def !== 'object') throw new Error('Kukla.derle: definition is missing');
    let rig = RIGS.get(def); if (rig) return rig;
    const warnings = [], warn = m => warnings.push(m), size = def.size || [200, 200], base = def.base || [0, size[1] / 2];
    const src = def.parts || [], byName = {}; src.forEach(p => { if (byName[p.name]) warn('duplicate part "' + p.name + '"'); byName[p.name] = p; });
    const parts = [{ name: '$root', pi: -1, parent: null, x: base[0], y: base[1], rot: 0, sx: 1, sy: 1, alpha: 1, tint: 0xffffff, visible: true, w: size[0], h: size[1], px: 0.5, py: 1, z: -1e9, aux: true, hide: false, src: {} }];
    const index = { $root: 0 }, pending = src.slice(); let guard = pending.length + 1;
    while (pending.length && guard-- > 0) for (let i = 0; i < pending.length; i++) {              // parents first
      const p = pending[i]; let par = p.parent || '$root';
      if (!(par in index)) { if (byName[par] && par !== p.name) continue; warn('part ' + p.name + ': unknown parent "' + par + '"'); par = '$root'; }
      const pi = index[par], sz = p.size || [40, 40], pv = p.pivot || [0.5, 0.5], sp = p.spring === true ? {} : p.spring;
      index[p.name] = parts.length;
      parts.push({ name: p.name, pi, parent: par, x: (p.x || 0) - (pi === 0 ? base[0] : 0), y: (p.y || 0) - (pi === 0 ? base[1] : 0), rot: p.rot || 0, sx: p.sx == null ? 1 : p.sx, sy: p.sy == null ? 1 : p.sy,
        alpha: p.alpha == null ? 1 : p.alpha, tint: p.tint == null ? 0xffffff : color(p.tint), visible: p.visible !== false, w: sz[0], h: sz[1], px: pv[0], py: pv[1], z: p.z == null ? parts.length : p.z,
        tex: p.slot ? null : p.tex || null, ph: p.ph || null, type: p.slot ? 'slot' : p.type || 'sprite', over: p.over || null, blend: p.blend || null, aux: !!p.aux || p.type === 'shimmer' || !!p.slot, hide: !p.slot && (!!p.hide || p.type === 'shimmer'), slot: !!p.slot,
        arc: p.arc || null, dir: p.dir == null ? 90 : p.dir, len: p.len || Math.max(sz[0], sz[1]),
        spring: sp ? { k: sp.stiffness || 140, c: sp.damping == null ? 9 : sp.damping, gain: sp.gain == null ? 1 : sp.gain, rotGain: sp.rotGain == null ? 1 : sp.rotGain, max: sp.max || 28 } : null, src: p });
      pending.splice(i, 1); i--;
    }
    for (const p of pending) warn('part ' + p.name + ': parent loop, part dropped');
    rig = { def, name: def.name || 'kukla', size, base, parts, index, n: parts.length, warnings, fade: def.fade == null ? 0.12 : +def.fade, clips: {}, states: null, initial: null, layers: null, springs: [],
      egri: def.egri === 'sine' ? 'sine' : 'akici', gecisMin: def.gecis === false ? 0 : def.gecis && def.gecis.min != null ? +def.gecis.min : 0.22 };
    if (def.states && def.ikincil !== false) {                                 // mascots: soft follow-through on every hinged part
      const ik = def.ikincil && typeof def.ikincil === 'object' ? def.ikincil : {};
      for (const p of parts) if (p.arc && p.arc[0] < 0 && p.arc[1] > 0 && !p.spring && p.src.spring !== false && !p.aux)   // a hinge resting on its stop (jaw, lid) is left alone
        p.spring = { k: ik.stiffness || 90, c: ik.damping == null ? 12 : ik.damping, gain: ik.gain == null ? 0.35 : ik.gain, rotGain: ik.rotGain == null ? 0.55 : ik.rotGain, max: ik.max || 4, oto: true };
    }
    rig.ctx = { part: n => (n in index ? parts[index[n]] : null), size };
    parts.forEach((p, i) => { if (p.spring) rig.springs.push(i); if (p.type === 'shimmer' && !p.over) p.over = p.parent; });
    rig.order = parts.map((p, i) => i).slice(1).sort((a, b) => parts[a].z - parts[b].z || a - b);       // draw order
    for (const cn of Object.keys(def.clips || {})) rig.clips[cn] = compileClip(cn, def.clips[cn], rig, warn);
    // additive layers
    const L = def.layers || {}, items = (o, f) => Object.keys(o || {}).map(n => { if (!(n in index)) { warn('layer: unknown part "' + n + '"'); return null; } return f(index[n], o[n]); }).filter(Boolean);
    const lay = {};
    if (L.breath) lay.breath = { period: L.breath.period || 3.4, items: items(L.breath.parts, (pi, a) => ({ pi, lag: a.lag || 0, ch: NUM.filter(c => a[c] != null).map(c => [CH[c], +a[c]]) })) };
    if (L.blink) lay.blink = { every: L.blink.every || [2.4, 5.5], dur: L.blink.dur || 0.15, double: L.blink.double == null ? 0.18 : L.blink.double,
      items: items(L.blink.parts, (pi, a) => ({ pi, visible: a.visible, tex: a.tex, ch: NUM.filter(c => a[c] != null).map(c => [CH[c], +a[c]]) })) };
    if (L.look) lay.look = { origin: L.look.origin in index ? index[L.look.origin] : 0, range: L.look.range || size[0], speed: L.look.speed || 9, wander: L.look.wander === false ? null : Object.assign({ every: [2.5, 6], amount: 0.5, hold: [0.6, 1.6] }, L.look.wander === true ? {} : L.look.wander),
      items: items(L.look.parts, (pi, a) => ({ pi, x: a.x || 0, y: a.y || 0, rot: a.rot || 0 })) };
    if (L.look && L.look.wander == null) lay.look.wander = null;
    if (lay.breath || lay.blink || lay.look) rig.layers = lay;
    // state machine
    if (def.states) {
      rig.states = {}; rig.initial = def.initial || (def.states.idle ? 'idle' : Object.keys(def.states)[0]);
      for (const sn of Object.keys(def.states)) { const s = def.states[sn], clip = s.clip || sn;
        if (!rig.clips[clip]) warn('state ' + sn + ': clip "' + clip + '" is missing');
        const base0 = sn === rig.initial, loopy = s.loop != null ? s.loop : (rig.clips[clip] ? rig.clips[clip].loop > 0 : false);
        rig.states[sn] = { name: sn, clip, loop: loopy, base: base0, hold: !base0 && (s.hold != null ? !!s.hold : !!loopy), priority: s.priority == null ? (base0 ? 0 : 1) : s.priority, next: s.next || null, speed: s.speed || 1, fade: s.fade, fidgets: s.fidgets || null,
          enter: enterEvents(s.enter, m => warn('state ' + sn + ': ' + m)) }; }
      for (const sn of Object.keys(rig.states)) { const nx = rig.states[sn].next; if (nx && !rig.states[nx]) warn('state ' + sn + ': next "' + nx + '" is not a state'); }
    }
    RIGS.set(def, rig);
    return rig;
  }

  // ------------------------------------------------------------------ 4. Kukla: the player
  function newPose(rig) { const n = rig.n, P = { v: new Float64Array(n * 6), tint: new Array(n).fill(null), vis: new Array(n).fill(null), tex: new Array(n).fill(null) }; neutral(rig, P); return P; }
  // a part hidden at rest: the definition's "hide", unless this puppet's boya(..., { goster }) says otherwise (M = per-actor mask)
  const hidden = (ps, i, M) => (M && M[i] != null ? !M[i] : ps[i].hide);
  function neutral(rig, P, M) { const v = P.v, ps = rig.parts; for (let i = 0, o = 0; i < rig.n; i++, o += 6) { v[o] = 0; v[o + 1] = 0; v[o + 2] = 0; v[o + 3] = 1; v[o + 4] = 1; v[o + 5] = hidden(ps, i, M) ? 0 : 1; P.tint[i] = null; P.vis[i] = null; P.tex[i] = null; } }
  function copyPose(a, b) { b.v.set(a.v); for (let i = 0; i < a.tint.length; i++) { b.tint[i] = a.tint[i]; b.vis[i] = a.vis[i]; b.tex[i] = a.tex[i]; } }
  function sampleClip(rig, clip, t, P, M) {
    neutral(rig, P, M); const v = P.v;
    for (const tr of clip.num) { let x = tr.add ? 0 : 1; for (const L of tr.layers) { const s = sampleNum(L, t); x = tr.add ? x + s : x * s; } v[tr.pi * 6 + tr.c] = x; }
    for (const tr of clip.col) P.tint[tr.pi] = sampleColor(tr.layers[tr.layers.length - 1], t);
    for (const tr of clip.stp) { const s = sampleStep(tr.layers[tr.layers.length - 1], t); if (tr.kind === 'visible') P.vis[tr.pi] = !!s; else P.tex[tr.pi] = s; }
  }
  /* out = a + (b - a) * k  (out may be b) */
  function blendPose(rig, a, b, k, out) {
    const av = a.v, bv = b.v, ov = out.v; for (let i = 0; i < ov.length; i++) ov[i] = av[i] + (bv[i] - av[i]) * k;
    for (let i = 0; i < rig.n; i++) {
      const ta = a.tint[i], tb = b.tint[i]; out.tint[i] = ta == null && tb == null ? null : lerpColor(ta == null ? rig.parts[i].tint : ta, tb == null ? rig.parts[i].tint : tb, k);
      out.vis[i] = k >= 0.5 ? b.vis[i] : a.vis[i]; out.tex[i] = k >= 0.5 ? b.tex[i] : a.tex[i];
    }
  }
  const localT = c => { const d = c.clip.dur; if (!c.loop) return Math.min(c.t, d); if (c.loop === 2) { const m = c.t % (2 * d); return m > d ? 2 * d - m : m; } return c.t % d; };
  const smooth = k => k * k * (3 - 2 * k);
  const smoother = k => k * k * k * (k * (k * 6 - 15) + 10);

  const AWAKE = new Set(); let tickerOn = false, lastGame = 0, serial = 0;
  function ensureTicker() {
    if (tickerOn || !S.every) return; tickerOn = true; lastGame = S.saat ? S.saat.game : 0;
    S.every(dtA => { const g = S.saat ? S.saat.game : 0, dtG = Math.max(0, g - lastGame); lastGame = g; if (!AWAKE.size) return;
      for (const k of [...AWAKE]) { try { k.guncelle(dtG / 1000, dtA / 1000); } catch (e) { AWAKE.delete(k); console.error(e); } } });
  }

  class Kukla {
    /* opts: { gorunum: build the Pixi view (default: PIXI is loaded), elle: caller drives guncelle() itself, canli: additive layers on,
               dokular: { key: PIXI.Texture }, tohum: seed for blink/wander timing,
               otomatik: false = no state machine life of its own (does not enter the initial state, does not return to it) } */
    constructor(rig, o) {
      o = o || {}; this.rig = rig; this.ad = rig.name; const n = rig.n;
      this.C = newPose(rig); this.P = newPose(rig); this.T = newPose(rig); this.F = newPose(rig);    // clip pose, final pose, temp, fade source
      this.W = new Float64Array(n * 6); this.wa = new Float64Array(n); this.wv = new Uint8Array(n); this.wt = new Array(n).fill(0xffffff); this.wtex = new Array(n).fill(null);
      this.cur = null; this.fromKind = 0; this.live = null; this.fadeT = 0; this.fadeDur = 0; this.overs = [];
      this.zamanOlcegi = 1; this.canli = o.canli !== false; this.elle = !!o.elle; this.oto = o.otomatik !== false; this.dead = false; this.fit = 1;
      this._on = {}; this._rnd = rng(hash(rig.name) + (o.tohum == null ? ++serial : o.tohum) * 2654435761);
      this.sp = rig.springs.map(i => ({ i, th: 0, om: 0, px: 0, py: 0, pr: 0, has: false }));
      this.lw = [1, 1, 1]; this.bt = this._rnd() * 10; this.bn = 0.8 + this._rnd() * 2.5; this.bk = -1; this.bd = false;
      this.lk = { x: 0, y: 0, tx: 0, ty: 0, on: false, gx: 0, gy: 0, wn: 1 + this._rnd() * 3, wh: 0 };
      this.sreq = null; this.queue = []; this.durum = null; this.fn = 0;
      this.view = null; this._v = null; this.dokular = o.dokular || null; this.bo = null; this.ext = [];
      if (o.gorunum !== false && root.PIXI) buildView(this);
      this._solve(0); this._apply();
      if (rig.initial && this.oto) this._enter({ name: rig.initial, st: rig.states[rig.initial], pr: 0, res: null }, 0);
      else this._wake();
    }

    // ---- public API
    /* oyna(clip, { loop, hiz, gecis (crossfade s), faz (start phase 0..1), ek (additive overlay), saat: 'game'|'ambient' }) -> Promise<boolean>
       resolves true when the clip ends (a loop: after its first cycle), false when it is replaced or stopped. Unknown clip: resolves false at once.
       A finished non-loop clip HOLDS its last frame (so `dim` stays dark) until another clip, dur() or sifirla(). */
    oyna(name, o) {
      o = o || {}; const clip = this.rig.clips[name];
      if (!clip || this.dead) return Promise.resolve(false);
      if (o.ek) return new Promise(res => { this.overs.push(this._player(clip, o, res)); this._events0(this.overs[this.overs.length - 1]); this._wake(); });
      if (this.sreq) { const r = this.sreq; this.sreq = null; this.durum = null; if (r.res) r.res(false); }
      return new Promise(res => this._start(clip, o, res));
    }
    /* dur(gecis = 0.12): stop the clip and ease back to the rest pose */
    dur(fade) { if (this.dead) return; this._dropState(); this._begin(null, fade == null ? this.rig.fade : fade); this.overs.length = 0; this._wake(); }
    /* sifirla(): rest pose NOW; clips, queue, springs cleared; a puppet with states re-enters its initial state */
    sifirla() {
      if (this.dead) return; this._dropState(); this._endCur(false); this.cur = null; this.fromKind = 0; this.live = null; this.overs.length = 0;
      for (const s of this.sp) { s.th = 0; s.om = 0; s.has = false; }
      this.lk.x = this.lk.y = 0; this.bk = -1;
      neutral(this.rig, this.C, this._goster()); copyPose(this.C, this.P); this._solve(0); this._apply();
      if (this.rig.initial && this.oto) this._enter({ name: this.rig.initial, st: this.rig.states[this.rig.initial], pr: 0, res: null }, 0); else this._wake();
    }
    yokEt() { if (this.dead) return; this._dropState(); this._endCur(false); this.dead = true; AWAKE.delete(this); for (const e of this.ext.slice()) this.ayir(e.nesne); if (this.view) { this.view.destroy({ children: true }); this.view = null; this._v = null; } }
    /* tepki(state, { oncelik }) -> Promise<boolean>: queue a reaction; when it ends the puppet returns to its initial state.
       A higher priority interrupts the running reaction; equal or lower waits in a queue of 3 (the oldest is dropped). */
    tepki(name, o) {
      const R = this.rig; if (this.dead) return Promise.resolve(false);
      if (!R.states || !R.states[name]) return R.clips[name] ? this.oyna(name, o) : Promise.resolve(false);
      const st = R.states[name], pr = o && o.oncelik != null ? o.oncelik : st.priority;
      return new Promise(res => {
        const req = { name, st, pr, res }, c = this.sreq;
        if (!c || c.st.base || c.st.hold || pr > c.pr || !this.cur || this.cur.done) this._enter(req);
        else { if (this.queue.length >= 3) { const d = this.queue.shift(); if (d.res) d.res(false); } this.queue.push(req); }
      });
    }
    /* birak(): leave a held state (anticipate...) -> next queued reaction or the initial state */
    birak() { if (this.sreq && !this.sreq.st.base) { const r = this.sreq; this.sreq = null; if (r.res) r.res(true); this._next(r, true); } }
    /* bak(x, y): gaze target in the coordinate space kukla.view sits in (its parent's); bak(null) releases it */
    bak(x, y) { const l = this.lk; if (x == null) { l.on = false; } else { l.on = true; l.gx = x; l.gy = y; } this._wake(); }
    kirp() { if (this.bk < 0) { this.bk = 0; this._wake(); } }
    /* durt(part, degPerSec): kick a spring part (a hit, a landing next to it) */
    durt(name, v) { const i = this.rig.index[name]; for (const s of this.sp) if (s.i === i) { s.om += v; s.has = s.has || false; } this._wake(); }
    /* boyut(w, h): fit the definition's `size` box into w x h (contain), times def.fill */
    boyut(w, h) { const R = this.rig; this.fit = Math.min(w / R.size[0], h / R.size[1]) * (R.def.fill || 1); if (this._v) { this._v.fig.scale.set(this.fit); for (const e of this.ext) if (e.view) e.d.scale.set(1 / this.fit); } return this; }
    on(type, fn) { (this._on[type] = this._on[type] || []).push(fn); return this; }
    klipVar(name) { return !!this.rig.clips[name]; }
    klipSuresi(name) { const c = this.rig.clips[name]; return c ? c.dur : 0; }
    /* parca(name): the part's display object (to hang an effect on); nokta(name, lx, ly): a part-local point in view coordinates */
    parca(name) { const V = this._v; if (!V) return null; const nd = V.byIndex[this.rig.index[name]]; return nd ? nd.d : null; }
    nokta(name, lx, ly) { const i = this.rig.index[name]; if (i == null) return null; const o = i * 6, W = this.W; lx = lx || 0; ly = ly || 0; return { x: (W[o] * lx + W[o + 2] * ly + W[o + 4]) * this.fit, y: (W[o + 1] * lx + W[o + 3] * ly + W[o + 5]) * this.fit }; }
    /* donusum(name): the part's current world matrix in view coordinates (the space nokta() answers in), as
       { a, b, c, d, tx, ty } (part-local definition units -> view) + rot (deg), sx, sy for convenience. A text or sprite
       that should ride on the part: obj.setFromMatrix(new PIXI.Matrix(m.a, m.b, m.c, m.d, m.tx, m.ty)) inside k.view. */
    donusum(name) {
      const i = this.rig.index[name == null ? '$root' : name]; if (i == null) return null; const o = i * 6, W = this.W, f = this.fit;
      const a = W[o] * f, b = W[o + 1] * f, c = W[o + 2] * f, d = W[o + 3] * f;
      return { a, b, c, d, tx: W[o + 4] * f, ty: W[o + 5] * f, rot: Math.atan2(b, a) / DEG, sx: Math.hypot(a, b), sy: (a * d - b * c) / (Math.hypot(a, b) || 1) };
    }
    /* boya(name, { tint, tex, sx, sy, alpha, goster }): change the part's REST look on this puppet only (other actors of the same
       definition keep theirs). sx / sy / alpha replace the rest values (clips still multiply them); tint replaces the rest colour;
       tex replaces the rest texture (a key or a PIXI.Texture; a placeholder part becomes a sprite once the texture resolves).
       goster: true shows a part the definition hides ("hide": true) at rest, false hides a shown one, null gives the
       definition's choice back. An alpha above 0 on a hidden part shows it too (goster: true implied; alpha 0 or null takes the
       implied show back), so boya('eye', { alpha: 1 }) opens a "hide" eye. Clips still animate a shown part (its tracks multiply).
       null puts the definition's value back; a key left out is not touched. A clip's own tint / tex track still wins while it plays. */
    boya(name, o) {
      const R = this.rig, i = R.index[name]; if (i == null || !o) return this;
      const B = this.bo || (this.bo = { tint: new Array(R.n).fill(null), tex: new Array(R.n).fill(null), sx: new Array(R.n).fill(null), sy: new Array(R.n).fill(null), alpha: new Array(R.n).fill(null), show: new Array(R.n).fill(null), auto: new Array(R.n).fill(false) });
      if ('tint' in o) B.tint[i] = o.tint == null ? null : color(o.tint);
      for (const k of ['sx', 'sy', 'alpha']) if (k in o) B[k][i] = o[k] == null || !isFinite(+o[k]) ? null : +o[k];
      if ('tex' in o) { B.tex[i] = o.tex == null ? null : o.tex; if (this._v && o.tex != null) spriteFor(this, i, o.tex); }
      const was = hidden(R.parts, i, B.show);
      if ('goster' in o) { B.show[i] = o.goster == null ? null : !!o.goster; B.auto[i] = false; }
      else if ('alpha' in o && R.parts[i].hide && (B.show[i] == null || B.auto[i])) { const on = B.alpha[i] != null && B.alpha[i] > 0; B.show[i] = on ? true : null; B.auto[i] = on; }
      const now = hidden(R.parts, i, B.show);
      // a sleeping puppet does not compose again: put the new rest alpha straight into its pose (an awake one recomposes next frame)
      if (was !== now && !AWAKE.has(this)) { const o5 = i * 6 + 5; for (const P of [this.C, this.P]) if (P) P.v[o5] = now ? 0 : 1; }
      this._solve(0); this._apply(); return this;
    }
    _goster() { return this.bo ? this.bo.show : null; }
    /* araya(obj, z, { uzay: 'view' | 'tanim' }): put a scene object of the game (a frame, the board, a sign) BETWEEN the parts:
       drawn after every part whose z <= z and before the parts with a bigger z (frame behind the heads, in front of the body).
       uzay 'view' (default): obj's coordinates are k.view's own (the space nokta() and donusum() answer in);
       'tanim': definition units (the figure's own, scaled by boyut()). A string z = a slot part's name: same as tak(z, obj).
       Returns obj. The puppet never destroys it (yokEt() takes it out first); ayir(obj) takes it out. */
    araya(obj, z, o) {
      if (typeof z === 'string') return this.tak(z, obj);
      const V = this._v; if (!V || !obj) return null; this.ayir(obj);
      const view = !(o && o.uzay === 'tanim'), PIXI = root.PIXI, d = view ? new PIXI.Container() : obj;
      if (view) { d.label = 'araya:' + (obj.label || ''); d.scale.set(1 / this.fit); d.addChild(obj); }
      const e = { nesne: obj, d, z: +z || 0, view }; this.ext.push(e); placeExt(this, e); return obj;
    }
    /* tak(slot, obj): hang obj on a slot part ({ "name": "plate", "slot": true, "z": 3, ... } in the definition): it follows that
       part's transform, alpha and visibility; obj's coordinates are the part's local definition units (0,0 = the part's pivot). */
    tak(slot, obj) {
      const V = this._v, i = this.rig.index[slot]; if (!V || !obj || i == null || !this.rig.parts[i].slot) return null;
      this.ayir(obj); V.byIndex[i].d.addChild(obj); this.ext.push({ nesne: obj, d: obj, slot: i }); return obj;
    }
    /* ayir(obj): take an object put in with araya() or tak() out again (it is not destroyed) */
    ayir(obj) {
      const j = this.ext.findIndex(e => e.nesne === obj); if (j < 0) return false; const e = this.ext[j]; this.ext.splice(j, 1);
      if (obj.parent) obj.parent.removeChild(obj); if (e.d !== obj && e.d.parent) { e.d.parent.removeChild(e.d); e.d.destroy(); }
      return true;
    }
    /* poz(clip, t): show the clip's pose at time t, statically (preview scrubbing, audits); springs are not simulated */
    poz(name, t) {
      const clip = name ? this.rig.clips[name] : null; this._dropState(); this._endCur(false); this.cur = null; this.fromKind = 0; this.overs.length = 0;
      for (const s of this.sp) { s.th = 0; s.om = 0; s.has = false; }
      if (clip) sampleClip(this.rig, clip, localT({ clip, t: t || 0, loop: clip.loop }), this.C, this._goster()); else neutral(this.rig, this.C, this._goster());
      copyPose(this.C, this.P); this._solve(0); this._apply(); AWAKE.delete(this);
    }
    get uyanik() { return AWAKE.has(this); }
    get klip() { return this.cur ? this.cur.clip.name : null; }
    get zaman() { return this.cur ? localT(this.cur) : 0; }

    // ---- internals
    /* a player = one running clip. Loops live on the ambient clock unless told otherwise (turbo does not speed up idle life). */
    _player(clip, o, res) { const loop = o.loop == null ? clip.loop : (o.loop === 'pingpong' ? 2 : o.loop ? 1 : 0); return { clip, t: (o.faz || 0) * clip.dur, speed: o.hiz == null ? (o.speed == null ? 1 : o.speed) : o.hiz, loop, done: false, res, once: false, clock: o.saat || clip.clock || (loop ? 'ambient' : 'game') }; }
    _start(clip, o, res) { const pl = this._player(clip, o, res); let fade = o.gecis != null ? o.gecis : (o.fade != null ? o.fade : clip.fade);
      if (fade > 0 && this.rig.gecisMin > 0 && this.cur && !o.ek) fade = this._uzak(pl, fade);
      this._begin(pl, fade); this._events0(this.cur); this._compose(0); this._solve(0); this._apply(); this._wake(); }
    _begin(player, fade) {
      const old = this.cur;
      if (fade > 0) {
        if (this.fromKind === 0 && old && !old.done && (old.loop || this.rig.gecisMin > 0)) { this.fromKind = 2; this.live = old; old.quiet = true; }  // the old clip keeps moving (silently) while it fades out
        else { copyPose(this.C, this.F); this.fromKind = 1; this.live = null; }
        this.fadeT = 0; this.fadeDur = fade;
      } else { this.fromKind = 0; this.live = null; }
      this._endCur(false); this.cur = player;
    }
    /* v1.1: a far pose gets a longer crossfade, so no part turns faster than ~400 deg/s or travels faster than 1.2 heights/s
       under the smootherstep peak (x1.875); never more than 0.45 s */
    _uzak(pl, fade) {
      const R = this.rig, T = this.T, cv = this.C.v; sampleClip(R, pl.clip, localT(pl), T, this._goster()); const tv = T.v; let dr = 0, dp = 0;
      for (let i = 1, o = 6; i < R.n; i++, o += 6) { if (R.parts[i].aux) continue; dr = Math.max(dr, Math.abs(tv[o + 2] - cv[o + 2])); dp = Math.max(dp, Math.hypot(tv[o] - cv[o], tv[o + 1] - cv[o + 1])); }
      return Math.max(fade, Math.min(0.45, Math.max(1.875 * dr / 400, 1.875 * dp / (1.2 * R.size[1]))));
    }
    _endCur(ok) { const c = this.cur; if (c && c.res) { const r = c.res; c.res = null; r(ok); } }
    _dropState() { const r = this.sreq; this.sreq = null; this.durum = null; if (r && r.res) r.res(false); for (const q of this.queue) if (q.res) q.res(false); this.queue.length = 0; }
    _enter(req, fade) {
      const old = this.sreq; this.sreq = req; this.durum = req.name; if (old && old.res) { const r = old.res; old.res = null; r(false); }
      const clip = this.rig.clips[req.st.clip];
      if (!clip) { if (req.res) req.res(false); this.sreq = null; return; }
      if (req.st.fidgets) this.fn = this._fidgetWait(req.st);
      let g = fade != null ? fade : req.st.fade; if (fade == null && req.st.fade == null) g = Math.max(clip.fade, this.rig.gecisMin);   // v1.1: state changes crossfade >= gecis.min
      this._start(clip, { loop: req.st.loop, hiz: req.st.speed, gecis: g }, null);
      if (req.st.enter && this.sreq === req) { const c = { clip }; for (const e of req.st.enter) this._emit(c, e); }        // once per entry, never per loop cycle
    }
    _fidgetWait(st) { const f = st.fidgets[0], e = (f && f.every) || [5, 10]; return e[0] + this._rnd() * (e[1] - e[0]); }
    /* released (birak): a held state the chain would land in next is skipped too, so birak() during an entry clip
       (anticipate -> anticipate_hold) leaves the whole chain instead of falling into the hold */
    _next(done, released) {
      if (this.queue.length) return this._enter(this.queue.shift());
      const R = this.rig; let nx = (done && done.st.next) || R.initial;
      if (released) for (let g = 8; g > 0 && nx && R.states[nx] && R.states[nx].hold; g--) nx = R.states[nx].next || R.initial;
      if (nx && R.states[nx]) this._enter({ name: nx, st: R.states[nx], pr: R.states[nx].priority, res: null });
    }
    _wake() { if (this.dead || this.elle) return; AWAKE.add(this); ensureTicker(); }
    _emit(c, e) {
      const ev = { t: e.t, type: e.type, name: e.name, data: e.data, klip: c.clip.name, durum: this.durum, kukla: this };
      if (e.type === 'sfx' && typeof S.sfx === 'function') { try { S.sfx(e.name, e.data); } catch (x) { console.error(x); } }
      for (const fn of (this._on[e.type] || []).concat(this._on['*'] || [])) { try { fn(ev); } catch (x) { console.error(x); } }
    }
    _events0(c) { for (const e of c.clip.events) if (e.t <= 0) this._emit(c, e); }
    _events(c, a, b) {                                                      // fire events with a < time <= b on the unfolded timeline
      const ev = c.clip.events; if (!ev.length || c.quiet) return;
      if (!c.loop) { for (const e of ev) if (e.t > a && e.t <= b) this._emit(c, e); return; }
      const per = c.clip.dur * (c.loop === 2 ? 2 : 1);
      for (let n = Math.floor(a / per); n <= Math.floor(b / per) && n < Math.floor(a / per) + 4; n++) for (const e of ev) { const te = e.t + n * per; if (te > a && te <= b && (e.t > 0 || n > 0)) this._emit(c, e); }
    }
    _adv(c, dtG, dtA) {                                                     // returns true when a non-loop clip just ended
      if (c.done) return false;
      const t0 = c.t; c.t += (c.clock === 'ambient' ? dtA : dtG) * c.speed;
      this._events(c, t0, c.t);
      if (!c.loop) { if (c.t >= c.clip.dur) { c.t = c.clip.dur; c.done = true; return true; } }
      else if (!c.once && c.t >= c.clip.dur * (c.loop === 2 ? 2 : 1)) { c.once = true; if (c.res) { const r = c.res; c.res = null; r(true); } }
      return false;
    }
    /* guncelle(dtGame, dtAmbient) in seconds. Called by the shared ticker (Sahne.every); call it yourself only with { elle: true }. */
    guncelle(dtG, dtA) {
      if (this.dead) return; const z = this.zamanOlcegi; dtG *= z; dtA *= z;
      const c = this.cur;
      if (c && this._adv(c, dtG, dtA) && this.cur === c) {
        if (c.res) { const r = c.res; c.res = null; r(true); }
        const q = this.sreq;
        if (q) { if (!q.st.hold) { this.sreq = null; if (q.res) q.res(true); this._next(q); } }
        else if (this.oto && this.rig.initial && this.cur === c) this._next(null);       // a directly played clip on a puppet with states: back to idle
      }
      if (this.live) this._adv(this.live, dtG, dtA);
      if (this.fromKind) { const cc = this.cur; this.fadeT += cc && cc.clock === 'game' ? dtG : dtA; if (this.fadeT >= this.fadeDur) { this.fromKind = 0; this.live = null; } }
      for (let i = this.overs.length - 1; i >= 0; i--) { const ov = this.overs[i]; if (this._adv(ov, dtG, dtA)) { this.overs.splice(i, 1); if (ov.res) ov.res(true); } }
      const q = this.sreq;                                                   // idle fidgets: small overlay clips at random moments
      if (q && q.st.fidgets && !this.overs.length && (this.fn -= dtA) <= 0) { const f = q.st.fidgets[Math.floor(this._rnd() * q.st.fidgets.length)]; this.fn = this._fidgetWait(q.st); const fc = this.rig.clips[f.clip || f]; if (fc) { const pl = this._player(fc, { saat: 'ambient' }, null); this.overs.push(pl); this._events0(pl); } }
      this._compose(dtA); this._solve(dtA); this._apply();
      if (!this.elle && this._canSleep()) AWAKE.delete(this);
    }
    _canSleep() {
      if ((this.cur && !this.cur.done) || this.fromKind || this.overs.length) return false;
      if (this.canli && this.rig.layers) return false;
      for (const s of this.sp) if (Math.abs(s.th) > 0.02 || Math.abs(s.om) > 0.5) return false;
      return true;
    }
    _compose(dt) {
      const R = this.rig, C = this.C, P = this.P, c = this.cur, M = this._goster();
      if (c) sampleClip(R, c.clip, localT(c), C, M); else neutral(R, C, M);
      if (this.fromKind) { const k = (R.gecisMin > 0 ? smoother : smooth)(clamp(this.fadeT / this.fadeDur, 0, 1)); let srcP = this.F; if (this.fromKind === 2) { sampleClip(R, this.live.clip, localT(this.live), this.T, M); srcP = this.T; } blendPose(R, srcP, C, k, C); }
      copyPose(C, P);
      for (const ov of this.overs) { sampleClip(R, ov.clip, localT(ov), this.T, M); const tv = this.T.v, pv = P.v;
        for (let i = 0, o = 0; i < R.n; i++, o += 6) { pv[o] += tv[o]; pv[o + 1] += tv[o + 1]; pv[o + 2] += tv[o + 2]; pv[o + 3] *= tv[o + 3]; pv[o + 4] *= tv[o + 4]; if (!hidden(R.parts, i, M)) pv[o + 5] *= tv[o + 5]; else pv[o + 5] = Math.max(pv[o + 5], tv[o + 5]);
          if (this.T.tint[i] != null) P.tint[i] = this.T.tint[i]; if (this.T.vis[i] != null) P.vis[i] = this.T.vis[i]; if (this.T.tex[i] != null) P.tex[i] = this.T.tex[i]; } }
      if (this.canli && R.layers) this._layers(dt, c ? c.clip.lw : [1, 1, 1]);
    }
    _layers(dt, target) {
      const L = this.rig.layers, v = this.P.v, lw = this.lw, kk = dt > 0 ? 1 - Math.exp(-dt / 0.15) : 0;
      for (let i = 0; i < 3; i++) lw[i] += (target[i] - lw[i]) * kk;
      const put = (pi, ch, amt) => { for (const [c, a] of ch) { const o = pi * 6 + c; if (c < 3) v[o] += a * amt; else v[o] *= 1 + a * amt; } };
      if (L.breath) { this.bt += dt; for (const it of L.breath.items) put(it.pi, it.ch, (0.5 - 0.5 * Math.cos(2 * Math.PI * (this.bt / L.breath.period - it.lag))) * lw[0]); }
      if (L.blink) { const B = L.blink;
        if (this.bk < 0) { if (lw[1] > 0.5 && (this.bn -= dt) <= 0) this.bk = 0; }
        if (this.bk >= 0) { this.bk += dt / B.dur;
          if (this.bk >= 1) { this.bk = -1; const dbl = !this.bd && this._rnd() < B.double; this.bd = dbl; this.bn = dbl ? 0.09 : B.every[0] + this._rnd() * (B.every[1] - B.every[0]); }
          else { const b = this.bk, env = (b < 0.3 ? smooth(b / 0.3) : b < 0.45 ? 1 : 1 - smooth((b - 0.45) / 0.55)) * Math.min(1, lw[1] * 2);
            for (const it of B.items) { put(it.pi, it.ch, env); if (env > 0.04 && it.visible != null) this.P.vis[it.pi] = !!it.visible; if (env > 0.5 && it.tex) this.P.tex[it.pi] = it.tex; } } } }
      if (L.look) { const K = L.look, l = this.lk; let tx = 0, ty = 0;
        if (l.on) { let fx = l.gx, fy = l.gy; if (this.view) { fx = (fx - this.view.x) / ((this.view.scale.x || 1) * this.fit); fy = (fy - this.view.y) / ((this.view.scale.y || 1) * this.fit); }
          const o = K.origin * 6, dx = fx - this.W[o + 4], dy = fy - this.W[o + 5], d = Math.hypot(dx, dy) || 1, m = Math.min(1, d / K.range); tx = dx / d * m; ty = dy / d * m; }
        else if (K.wander) { const w = K.wander;                               // eyes drift to a random spot now and then, then come back
          if (l.wh > 0) { l.wh -= dt; tx = l.tx; ty = l.ty; if (l.wh <= 0) l.wn = w.every[0] + this._rnd() * (w.every[1] - w.every[0]); }
          else if ((l.wn -= dt) <= 0) { const a = this._rnd() * Math.PI * 2; l.tx = tx = Math.cos(a) * w.amount; l.ty = ty = Math.sin(a) * w.amount * 0.6; l.wh = w.hold[0] + this._rnd() * (w.hold[1] - w.hold[0]); } }
        const f = dt > 0 ? 1 - Math.exp(-K.speed * dt) : 0; l.x += (tx - l.x) * f; l.y += (ty - l.y) * f;
        for (const it of K.items) { const o = it.pi * 6; v[o] += it.x * l.x * lw[2]; v[o + 1] += it.y * l.y * lw[2]; v[o + 2] += it.rot * l.x * lw[2]; } }
    }
    /* world matrices (a, b, c, d, tx, ty per part, in definition units, root included), built from REST + pose every time */
    _solve(dt) {
      const R = this.rig, ps = R.parts, W = this.W, P = this.P, v = P.v, B = this.bo; let si = 0;
      const rootTint = P.tint[0] == null ? (B && B.tint[0] != null ? B.tint[0] : 0xffffff) : P.tint[0];
      for (let i = 0, o = 0; i < R.n; i++, o += 6) {
        const p = ps[i], q = p.pi * 6; let pa = 1, pb = 0, pc = 0, pd = 1, px = 0, py = 0;
        if (p.pi >= 0) { pa = W[q]; pb = W[q + 1]; pc = W[q + 2]; pd = W[q + 3]; px = W[q + 4]; py = W[q + 5]; }
        const x = p.x + v[o], y = p.y + v[o + 1]; let r = v[o + 2];
        if (p.spring) { let d = this._spring(p, this.sp[si++], pa, pb, pc, pd, px, py, x, y, r, dt);
          if (p.spring.oto && p.arc) { const room = d > 0 ? p.arc[1] - r : r - p.arc[0]; d = room > 0 ? Math.sign(d) * room * Math.tanh(Math.abs(d) / room) : 0; }   // v1.1: an automatic spring eases into the arc, never hits it
          r += d; }
        if (p.arc) r = clamp(r, p.arc[0], p.arc[1]);
        const sx = (B && B.sx[i] != null ? B.sx[i] : p.sx) * v[o + 3], sy = (B && B.sy[i] != null ? B.sy[i] : p.sy) * v[o + 4], a = (p.rot + r) * DEG, cs = Math.cos(a), sn = Math.sin(a), la = cs * sx, lb = sn * sx, lc = -sn * sy, ld = cs * sy;
        W[o] = pa * la + pc * lb; W[o + 1] = pb * la + pd * lb; W[o + 2] = pa * lc + pc * ld; W[o + 3] = pb * lc + pd * ld; W[o + 4] = pa * x + pc * y + px; W[o + 5] = pb * x + pd * y + py;
        this.wa[i] = clamp((B && B.alpha[i] != null ? B.alpha[i] : p.alpha) * v[o + 5], 0, 1) * (p.pi >= 0 ? this.wa[p.pi] : 1);
        this.wv[i] = (P.vis[i] == null ? p.visible : P.vis[i]) && (p.pi >= 0 ? this.wv[p.pi] : 1) ? 1 : 0;
        this.wt[i] = i === 0 ? rootTint : mulColor(P.tint[i] == null ? (B && B.tint[i] != null ? B.tint[i] : p.tint) : P.tint[i], rootTint);
        this.wtex[i] = P.tex[i] == null ? (B && B.tex[i] != null ? B.tex[i] : p.tex) : P.tex[i];
      }
    }
    /* secondary motion: the part's angle is a damped spring that is dragged by its pivot's velocity and by its parent's turning,
       so it lags behind, overshoots and settles. Returns the deflection in degrees (added to the authored rotation). */
    _spring(p, s, pa, pb, pc, pd, px, py, x, y, r, dt) {
      const wx = pa * x + pc * y + px, wy = pb * x + pd * y + py, pr = Math.atan2(pb, pa);
      if (!s.has || dt <= 0) { s.px = wx; s.py = wy; s.pr = pr; if (dt > 0) s.has = true; return s.th; }
      const sp = p.spring, vx = (wx - s.px) / dt, vy = (wy - s.py) / dt; let wr = pr - s.pr; if (wr > Math.PI) wr -= 2 * Math.PI; else if (wr < -Math.PI) wr += 2 * Math.PI; wr /= dt;
      s.px = wx; s.py = wy; s.pr = pr;
      const ang = pr + (p.rot + r + p.dir) * DEG, rk = Math.sqrt(sp.k);
      const drive = (-(sp.gain * (vx * -Math.sin(ang) + vy * Math.cos(ang)) / p.len) - sp.rotGain * wr) * rk;      // rad / s^2
      let th = s.th * DEG, om = s.om * DEG; const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
      for (let i = 0; i < n; i++) { om += (drive - sp.k * th - sp.c * om) * h; th += om * h; }
      const mx = sp.max * DEG; if (th > mx) { th = mx; if (om > 0) om *= -0.25; } else if (th < -mx) { th = -mx; if (om < 0) om *= -0.25; }
      s.th = th / DEG; s.om = om / DEG; return s.th;
    }
    _apply() { if (this._v) applyView(this); }
  }

  // ------------------------------------------------------------------ 5. Pixi view
  let bandTex = null;
  function band() {                                                          // soft light band: transparent -> white -> transparent
    if (bandTex) return bandTex; const c = document.createElement('canvas'); c.width = 64; c.height = 4; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 64, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 4);
    return (bandTex = root.PIXI.Texture.from(c));
  }
  function resolveTex(k, key) {
    if (!key) return null; if (typeof key !== 'string') return key;
    if (k.dokular && k.dokular[key]) return k.dokular[key];
    try { return KuklaAPI.dokuCoz(key) || null; } catch (e) { return null; }
  }
  /* placeholder art for the grey-box stage: ph = { shape, color, stroke, sw, r, box: [x, y, w, h] (0..1 of the part box), pts } or a list of them */
  function drawPh(g, p, ph) {
    const list = Array.isArray(ph) ? ph : [ph || { shape: 'round', color: '#' + (0x404040 + (hash(p.name) & 0x7f7f7f)).toString(16).padStart(6, '0'), stroke: '#1a1a22' }];
    const ox = -p.px * p.w, oy = -p.py * p.h;
    for (const s of list) {
      const b = s.box || [0, 0, 1, 1], x = ox + b[0] * p.w, y = oy + b[1] * p.h, w = b[2] * p.w, h = b[3] * p.h;
      switch (s.shape) {
        case 'ellipse': g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2); break;
        case 'tri': g.poly([x + w / 2, y, x + w, y + h, x, y + h], true); break;
        case 'poly': g.poly(s.pts.map((q, i) => (i % 2 ? y + q * h : x + q * w)), true); break;
        case 'star': g.star(x + w / 2, y + h / 2, s.points || 4, Math.min(w, h) / 2, Math.min(w, h) / 2 * (s.inner || 0.35)); break;
        case 'rect': g.rect(x, y, w, h); break;
        default: g.roundRect(x, y, w, h, s.r == null ? Math.min(w, h) * 0.18 : s.r);
      }
      g.fill({ color: color(s.color || '#888888'), alpha: s.alpha == null ? 1 : s.alpha });
      if (s.stroke) g.stroke({ width: s.sw || 3, color: color(s.stroke), alignment: 1 });
    }
    return g;
  }
  function makeNode(k, p, i) {
    const PIXI = root.PIXI, nd = { i, p, d: null, kx: 1, ky: 1, tk: p.tex, mask: null, over: -1, sprite: false };
    if (p.slot) { nd.d = new PIXI.Container(); nd.slot = true; }                  // a slot: the game hangs its own objects here (tak)
    else if (p.type === 'shimmer') { const s = new PIXI.Sprite(band()); s.anchor.set(0.5); nd.d = s; nd.kx = p.w / 64; nd.ky = p.h / 4; s.blendMode = p.blend || 'add'; nd.over = k.rig.index[p.over]; }
    else { const t = resolveTex(k, p.tex);
      if (t) { const s = new PIXI.Sprite(t); s.anchor.set(p.px, p.py); nd.d = s; nd.sprite = true; if (p.src.size) { nd.kx = p.w / t.width; nd.ky = p.h / t.height; } }
      else nd.d = drawPh(new PIXI.Graphics(), p, p.ph);
      if (p.blend) nd.d.blendMode = p.blend; }
    nd.d.label = p.name;
    return nd;
  }
  function buildView(k) {
    const PIXI = root.PIXI, R = k.rig, view = new PIXI.Container(), fig = new PIXI.Container(); view.addChild(fig); view.label = 'kukla:' + R.name;
    const V = k._v = { fig, nodes: [], byIndex: [], m: new PIXI.Matrix() };
    for (const i of R.order) { const nd = makeNode(k, R.parts[i], i); V.nodes.push(nd); V.byIndex[i] = nd; }
    for (const nd of V.nodes) {
      if (nd.over >= 0) {                                                     // shimmer: masked by a copy of the part it runs over
        const ov = V.byIndex[nd.over], op = R.parts[nd.over];
        if (ov) { const m = ov.sprite ? new PIXI.Sprite(ov.d.texture) : drawPh(new PIXI.Graphics(), op, op.ph); if (ov.sprite) m.anchor.set(op.px, op.py); nd.mask = m; fig.addChild(m); nd.d.mask = m; }
      }
      fig.addChild(nd.d);
    }
    k.view = view; fig.scale.set(k.fit);
  }
  function applyView(k) {
    const V = k._v, W = k.W, m = V.m;
    for (const nd of V.nodes) {
      const i = nd.i, o = i * 6, vis = !!k.wv[i] && k.wa[i] > 0.004;
      if (nd.d.visible !== vis) nd.d.visible = vis; if (!vis) continue;
      const tk = k.wtex[i];
      if (tk !== nd.tk && nd.sprite) { const t = resolveTex(k, tk); if (t) { nd.d.texture = t; if (nd.p.src.size) { nd.kx = nd.p.w / t.width; nd.ky = nd.p.h / t.height; } } nd.tk = tk; }
      m.set(W[o] * nd.kx, W[o + 1] * nd.kx, W[o + 2] * nd.ky, W[o + 3] * nd.ky, W[o + 4], W[o + 5]); nd.d.setFromMatrix(m);
      nd.d.alpha = k.wa[i]; if (!nd.slot) nd.d.tint = k.wt[i];
      if (nd.mask) { const q = nd.over * 6, ov = V.byIndex[nd.over]; if (ov.sprite && nd.mask.texture && nd.mask.texture !== ov.d.texture) nd.mask.texture = ov.d.texture; m.set(W[q] * ov.kx, W[q + 1] * ov.kx, W[q + 2] * ov.ky, W[q + 3] * ov.ky, W[q + 4], W[q + 5]); nd.mask.setFromMatrix(m); }
    }
  }

  /* boya(..., { tex }) on a part that was drawn as a placeholder: replace its Graphics with a Sprite in the same draw slot
     (and the sprite mask of a light band that runs over it) once the texture resolves */
  function spriteFor(k, i, key) {
    const V = k._v, nd = V.byIndex[i], p = k.rig.parts[i]; if (!nd || nd.sprite || nd.slot || p.type === 'shimmer') return;
    const t = resolveTex(k, key); if (!t) return; const PIXI = root.PIXI, s = new PIXI.Sprite(t); s.anchor.set(p.px, p.py); s.label = p.name; if (p.blend) s.blendMode = p.blend;
    const fig = V.fig, at = fig.getChildIndex(nd.d); fig.addChildAt(s, at); const old = nd.d; fig.removeChild(old); old.destroy();
    nd.d = s; nd.sprite = true; nd.tk = key; nd.kx = p.src.size ? p.w / t.width : 1; nd.ky = p.src.size ? p.h / t.height : 1;
    for (const m of V.nodes) if (m.over === i && m.mask && !m.mask.texture) {
      const ms = new PIXI.Sprite(t); ms.anchor.set(p.px, p.py); fig.addChildAt(ms, fig.getChildIndex(m.mask)); fig.removeChild(m.mask); m.mask.destroy(); m.mask = ms; m.d.mask = ms; }
  }
  /* araya(): the object goes before the first child of the figure that draws above z (a part, a light band's mask or an earlier
     external object with a bigger z); equal z draws after the parts and after earlier objects of the same z */
  function placeExt(k, e) {
    const V = k._v, fig = V.fig, zOf = new Map();
    for (const nd of V.nodes) { zOf.set(nd.d, nd.p.z); if (nd.mask) zOf.set(nd.mask, nd.p.z); }
    for (const x of k.ext) if (x !== e && x.slot == null) zOf.set(x.d, x.z);
    let at = fig.children.length; for (let j = 0; j < fig.children.length; j++) { const z = zOf.get(fig.children[j]); if (z != null && z > e.z) { at = j; break; } }
    fig.addChildAt(e.d, at);
  }

  const KuklaAPI = {
    /* olustur(definition, opts) -> Kukla. Same definition object -> the compiled rig is shared. */
    olustur(def, o) { return new Kukla(derle(def), o); },
    derle,
    /* texture lookup for string keys; the game may replace it. Default: cekirdek's store (Sahne.doku.var/al), then the PIXI.Assets cache.
       A key that is not loaded gives null -> the part draws its placeholder (`ph`). */
    dokuCoz(key) { const D = S.doku; if (D && typeof D.var === 'function' && D.var(key)) return D.al(key); const A = root.PIXI && root.PIXI.Assets; return A && A.cache && A.cache.has(key) ? A.cache.get(key) : null; },
    uyanikSayisi: () => AWAKE.size,
    bezier, Sinif: Kukla, surum: '1.1.0',
  };

  // ------------------------------------------------------------------ 6. Sahne.Sembol
  const SYM = new Map();
  /* A symbol with no art yet: a coloured box with its own letter-less shape, so the board can be built before the art exists. */
  function placeholderDef(id) {
    const h = hash(String(id)), col = '#' + (0x303030 + (h & 0x8f8f8f)).toString(16).padStart(6, '0'), shapes = ['round', 'ellipse', 'tri', 'star', 'rect'];
    return { name: String(id), size: [200, 200], auto: true, parts: [{ name: 'body', x: 0, y: 80, size: [160, 160], pivot: [0.5, 1], ph: { shape: shapes[h % 5], color: col, stroke: '#15151c', points: 5, inner: 0.5 } }],
      clips: { win: { auto: true, build: [['hop', { dur: 0.6 + (h % 5) * 0.05, height: 14 + (h % 4) * 3 }], ['settle', { at: 0.62 + (h % 5) * 0.05, dur: 0.3 }]] }, idle: { auto: true, loop: true, dur: 2.4, tracks: { body: { sy: [[0, 1], [1.2, 1.02], [2.4, 1]] } } } } };
  }
  const Sembol = {
    KLIPLER: SLOTS,
    /* tanimla(id, definition): register a symbol. Missing `land`, `dim`, `pop` get plain versions (flagged auto: the audit reports them);
       `win`, `idle`, `anticipate` are never invented: every symbol writes its own. */
    tanimla(id, def) {
      def = Object.assign({}, def, { name: def.name || String(id), clips: Object.assign({}, def.clips) });
      if (def.varsayilan !== false) {
        if (!def.clips.land) def.clips.land = { auto: true, build: [['squashLand', {}]] };
        if (!def.clips.dim) def.clips.dim = { auto: true, build: [['dim', {}]] };
        if (!def.clips.pop) def.clips.pop = { auto: true, build: [['pop', {}]] };
      }
      if (def.clips.land && def.clips.land.fade == null) def.clips.land = Object.assign({}, def.clips.land, { fade: 0 });      // an impact starts on its first frame, no blend-in
      SYM.set(String(id), def); const rig = derle(def);
      if (rig.warnings.length && typeof console !== 'undefined') console.warn('[Sembol ' + id + '] ' + rig.warnings.join('; '));
      return def;
    },
    tanimli: id => SYM.has(String(id)),
    tanim: id => SYM.get(String(id)) || null,
    liste: () => [...SYM.keys()],
    /* olustur(id, opts) -> actor { view, boyut(cellW, cellH), oyna(clip, {loop, hiz}), dur(), sifirla(), yokEt() } (a Kukla).
       view's origin is the cell centre. An id that was never defined gets a placeholder box. */
    olustur(id, o) {
      id = String(id); if (!SYM.has(id)) Sembol.tanimla(id, placeholderDef(id));
      const k = new Kukla(derle(SYM.get(id)), o); k.id = id; return k;
    },
    yerTutucu: placeholderDef,
  };

  // ------------------------------------------------------------------ 7. Sahne.Denetim: analytic audit (pure math; Node or browser)
  const KURAL = { yanKacis: 5, kokDonme: 3, govdeDonme: 6, kazancSure: [0.9, 1.4], benzerlik: 0.85, atlama: 18, sonPoz: 1.5 };
  const corner = (W, o, lx, ly, out, j) => { out[j] = W[o] * lx + W[o + 2] * ly + W[o + 4]; out[j + 1] = W[o + 1] * lx + W[o + 3] * ly + W[o + 5]; };
  function snapshot(k, ids, relRoot) {                                       // 4 corners per part (8 numbers), + rotation, + visible
    const R = k.rig, W = k.W, pts = new Float64Array(ids.length * 8), rot = new Float64Array(ids.length), vis = new Uint8Array(ids.length), al = new Float64Array(ids.length), rel = relRoot ? new Float64Array(ids.length * 8) : null;
    const a = W[0], b = W[1], c = W[2], d = W[3], tx = W[4], ty = W[5], det = a * d - b * c || 1e-9;
    ids.forEach((i, n) => { const p = R.parts[i], o = i * 6, x0 = -p.px * p.w, y0 = -p.py * p.h, x1 = x0 + p.w, y1 = y0 + p.h;
      corner(W, o, x0, y0, pts, n * 8); corner(W, o, x1, y0, pts, n * 8 + 2); corner(W, o, x1, y1, pts, n * 8 + 4); corner(W, o, x0, y1, pts, n * 8 + 6);
      rot[n] = Math.atan2(W[o + 1], W[o]) / DEG; vis[n] = k.wv[i] && k.wa[i] > 0.02 ? 1 : 0; al[n] = k.wv[i] ? k.wa[i] : 0;
      if (rel) for (let j = 0; j < 8; j += 2) { const X = pts[n * 8 + j] - tx, Y = pts[n * 8 + j + 1] - ty; rel[n * 8 + j] = (d * X - c * Y) / det; rel[n * 8 + j + 1] = (-b * X + a * Y) / det; } });
    return { pts, rot, vis, al, rel, rootRot: Math.atan2(b, a) / DEG, rootSx: Math.hypot(a, b), rootSy: Math.hypot(c, d), rootY: ty };
  }
  /* ornekle(def, clip, { fps = 60 }): play the clip on a view-less puppet with a private clock and record every frame */
  function ornekle(def, klip, o) {
    o = o || {}; const rig = derle(def), clip = rig.clips[klip]; if (!clip) return null;
    const fps = o.fps || 60, dt = 1 / fps, k = new Kukla(rig, { gorunum: false, elle: true, canli: false, otomatik: false, tohum: 1 });
    const ids = rig.parts.map((p, i) => i).filter(i => i > 0), main = ids.map(i => (rig.parts[i].aux || rig.parts[i].hide ? 0 : 1));
    const rest = snapshot(k, ids, true), events = []; k.on('*', e => events.push({ t: r3(e.t), type: e.type, name: e.name }));
    const sfx = S.sfx; S.sfx = null;                                          // an audit must not make a sound
    k.oyna(klip, { gecis: 0, loop: false });
    const span = clip.dur * (clip.loop === 2 ? 2 : 1), tail = clip.loop ? 0 : (rig.springs.length ? 0.3 : 0), N = Math.round((span + tail) * fps), frames = [snapshot(k, ids, true)];
    if (clip.loop) k.cur.loop = clip.loop;
    for (let f = 1; f <= N; f++) { k.guncelle(dt, dt); frames.push(snapshot(k, ids, true)); }
    let ends = null;                                                          // a plain loop must close: pose at t = 0 against pose at t = dur
    if (clip.loop === 1) { k.poz(klip, 0); const a = snapshot(k, ids, false); sampleClip(rig, clip, clip.dur, k.C); copyPose(k.C, k.P); k._solve(0); ends = [a, snapshot(k, ids, false)]; }
    S.sfx = sfx; k.yokEt();
    return { rig, clip, fps, dt, ids, main, rest, frames, events, span, tail, ends };
  }
  function boxOf(fr, main, restVis) { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let n = 0; n < main.length; n++) { if (!main[n] || !(restVis ? restVis[n] : fr.vis[n])) continue; for (let j = 0; j < 8; j += 2) { const x = fr.pts[n * 8 + j], y = fr.pts[n * 8 + j + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    return x0 === Infinity ? [0, 0, 0, 0] : [x0, y0, x1, y1]; }
  /* olc(def, clip) -> metrics. Percentages are of the cell (the definition's `size`). */
  function olc(def, klip, o) {
    const s = ornekle(def, klip, o); if (!s) return null;
    const { rig, clip, frames, rest, main, ids, dt } = s, CW = rig.size[0], CHh = rig.size[1], diag = Math.hypot(CW, CHh), n = ids.length;
    const area = ids.map((i, j) => (main[j] && rest.vis[j] ? rig.parts[i].w * rig.parts[i].h * Math.abs(rig.parts[i].sx * rig.parts[i].sy) : 0)), areaSum = area.reduce((a, b) => a + b, 0) || 1;
    const cen = fr => { let x = 0, y = 0; for (let j = 0; j < n; j++) { if (!area[j]) continue; let px = 0, py = 0; for (let q = 0; q < 8; q += 2) { px += fr.pts[j * 8 + q]; py += fr.pts[j * 8 + q + 1]; } x += px / 4 * area[j]; y += py / 4 * area[j]; } return [x / areaSum, y / areaSum]; };
    const c0 = cen(rest), b0 = boxOf(rest, main, rest.vis), w0 = (b0[2] - b0[0]) || 1, h0 = (b0[3] - b0[1]) || 1;
    const midX = (fr, j) => (fr.pts[j * 8] + fr.pts[j * 8 + 2] + fr.pts[j * 8 + 4] + fr.pts[j * 8 + 6]) / 4;
    const relBox = fr => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (let j = 0; j < n; j++) { if (!area[j]) continue; for (let q = 0; q < 8; q += 2) { const x = fr.rel[j * 8 + q], y = fr.rel[j * 8 + q + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } } return [x0, y0, x1, y1]; };
    const r0 = relBox(rest), rw0 = (r0[2] - r0[0]) || 1, rh0 = (r0[3] - r0[1]) || 1;
    let drift = 0, cenDrift = 0, boxDrift = 0, rootRot = 0, massRot = 0, energy = 0, inner = 0, jump = 0, jumpAt = 0, overX = 0, overTop = 0, overBot = 0, uni = 0, rootMove = 0;
    const partRot = new Float64Array(n), partE = new Float64Array(n), partIn = new Float64Array(n), speed = new Float64Array(frames.length), F = { ry: [], rsx: [], rsy: [], iw: [], ih: [], itop: [], sp: [], inn: [] };
    const D = [], dim = n * 8;
    for (let f = 0; f < frames.length; f++) {
      const fr = frames[f], c = cen(fr), b = boxOf(fr, main, rest.vis);
      { const xs = []; for (let j = 0; j < n; j++) if (area[j]) xs.push([Math.abs(midX(fr, j) - midX(rest, j)), area[j]]); xs.sort((p, q) => p[0] - q[0]); let acc = 0; for (const e of xs) { acc += e[1]; if (acc >= areaSum / 2) { drift = Math.max(drift, e[0] / CW * 100); break; } } }
      cenDrift = Math.max(cenDrift, Math.abs(c[0] - c0[0]) / CW * 100); boxDrift = Math.max(boxDrift, Math.abs((b[0] + b[2]) / 2 - (b0[0] + b0[2]) / 2) / CW * 100);
      overX = Math.max(overX, (-CW / 2 - b[0]) / CW * 100, (b[2] - CW / 2) / CW * 100); overTop = Math.max(overTop, (-CHh / 2 - b[1]) / CHh * 100); overBot = Math.max(overBot, (b[3] - CHh / 2) / CHh * 100);
      rootRot = Math.max(rootRot, Math.abs(fr.rootRot)); uni = Math.max(uni, Math.abs(fr.rootSx - fr.rootSy)); rootMove = Math.max(rootMove, Math.abs(fr.rootY - rest.rootY) / CHh);
      const rs = []; for (let j = 0; j < n; j++) { let dr = fr.rot[j] - rest.rot[j]; while (dr > 180) dr -= 360; while (dr < -180) dr += 360; if (main[j]) partRot[j] = Math.max(partRot[j], Math.abs(dr)); if (area[j]) rs.push([Math.abs(dr), area[j]]); }
      rs.sort((p, q) => p[0] - q[0]); let acc = 0, med = 0; for (const e of rs) { acc += e[1]; if (acc >= areaSum / 2) { med = e[0]; break; } }
      massRot = Math.max(massRot, med);
      const d = new Float64Array(dim); for (let j = 0; j < n; j++) if (area[j]) for (let q = 0; q < 8; q++) d[j * 8 + q] = fr.pts[j * 8 + q] - rest.pts[j * 8 + q]; D.push(d);
      let e = 0, ei = 0;
      if (f > 0) { const pr = frames[f - 1];
        for (let j = 0; j < n; j++) { if (!main[j] || !rest.vis[j]) continue; let pe = 0, pi = 0;
          for (let q = 0; q < 8; q += 2) { const dd = Math.hypot(fr.pts[j * 8 + q] - pr.pts[j * 8 + q], fr.pts[j * 8 + q + 1] - pr.pts[j * 8 + q + 1]); pe += dd; if (dd / CW * 100 > jump && fr.al[j] > 0.35 && pr.al[j] > 0.35) { jump = dd / CW * 100; jumpAt = f * dt; }
            pi += Math.hypot(fr.rel[j * 8 + q] - pr.rel[j * 8 + q], fr.rel[j * 8 + q + 1] - pr.rel[j * 8 + q + 1]); }
          partE[j] += pe / 4 / diag; partIn[j] += pi / 4 / diag; e += pe / 4; ei += pi / 4; } }
      energy += e / diag; inner += ei / diag; speed[f] = e / diag / dt;
      const rb = relBox(fr); F.ry.push((fr.rootY - rest.rootY) / CHh); F.rsx.push(fr.rootSx - 1); F.rsy.push(fr.rootSy - 1);
      F.iw.push((rb[2] - rb[0]) / rw0 - 1); F.ih.push((rb[3] - rb[1]) / rh0 - 1); F.itop.push((rb[1] - r0[1]) / CHh); F.sp.push(speed[f] * 0.02); F.inn.push(ei / diag / dt * 0.04);
    }
    // phases: project the displacement from rest on the direction of the biggest pose ("the action")
    let peakF = 0, peakD = 0; const mag = D.map(d => Math.sqrt(d.reduce((a, x) => a + x * x, 0)));
    mag.forEach((m, f) => { if (m > peakD) { peakD = m; peakF = f; } });
    const u = D[peakF], proj = D.map(d => { let a = 0; for (let i = 0; i < dim; i++) a += d[i] * u[i]; return peakD ? a / peakD : 0; });
    const corners = Math.max(1, area.filter(Boolean).length * 4), rms = m => m / Math.sqrt(corners) / CW * 100;       // per-corner RMS, % of cell width
    let minBefore = 0, minAt = 0; for (let f = 0; f < peakF; f++) if (proj[f] < minBefore) { minBefore = proj[f]; minAt = f; }
    const last = frames.length - 1, endP = proj[last]; let under = 0; for (let f = peakF; f <= last; f++) under = Math.min(under, proj[f] - endP);
    let spPeak = 0, spAt = 0; speed.forEach((v, f) => { if (v > spPeak) { spPeak = v; spAt = f; } });
    let lobes = 0; for (let f = peakF + 2; f < last; f++) if (speed[f] > speed[f - 1] && speed[f] >= speed[f + 1] && speed[f] > spPeak * 0.06) lobes++;
    const tailN = Math.max(2, Math.round(0.08 / dt)); let tailSp = 0; for (let f = last - tailN + 1; f <= last; f++) tailSp += speed[f] / tailN;
    const anticip = peakD > 0 && minBefore <= -0.05 * peakD, action = rms(peakD) >= 1.5, calm = spPeak > 0 && tailSp <= spPeak * 0.1, settle = action && calm && (under <= -0.03 * (peakD - endP) || lobes >= 2);
    // short swaps (a texture or visibility flip that lasts under 4 frames)
    let swaps = 0; for (const tr of clip.stp) { const L = tr.layers[tr.layers.length - 1]; for (let i = 1; i < L.length - 1; i++) if (L[i + 1].t - L[i].t < 4 / 60 - 1e-6 && L[i + 1].v !== L[i].v) swaps++; }
    let endMag = mag[last];
    if (clip.loop === 2) endMag = 0; else if (s.ends) { let q = 0; for (let j = 0; j < n; j++) if (area[j]) for (let i = 0; i < 8; i++) { const dd = s.ends[1].pts[j * 8 + i] - s.ends[0].pts[j * 8 + i]; q += dd * dd; } endMag = Math.sqrt(q); }
    const movers = []; for (let j = 0; j < n; j++) if (partIn[j] > 0.02) movers.push(rig.parts[ids[j]].name);
    const maxPartRot = Math.max(0, ...partRot);
    const m = { ad: rig.name, klip, kukla: !!rig.states, anaParca: main.filter(Boolean).length, sure: r3(clip.dur), dongu: clip.loop ? (clip.loop === 2 ? 'pingpong' : true) : false, auto: clip.auto,
      yanKacis: r3(drift), agirlikKacis: r3(cenDrift), kutuKacis: r3(boxDrift), tasma: { yan: r3(Math.max(0, overX)), ust: r3(Math.max(0, overTop)), alt: r3(Math.max(0, overBot)) },
      kokDonme: r3(rootRot), govdeDonme: r3(massRot), parcaDonme: r3(maxPartRot), enerji: r3(energy), icEnerji: r3(inner), icPay: r3(energy ? inner / energy : 0), hareketliParca: movers,
      hizTepe: r3(spPeak), hizTepeT: r3(spAt * dt), atlama: r3(jump), atlamaT: r3(jumpAt), kisaTakas: swaps,
      evre: { beklenti: anticip, beklentiT: r3(minAt * dt), beklentiOran: r3(peakD ? -minBefore / peakD : 0), eylem: action, eylemT: r3(peakF * dt), eylemBoy: r3(rms(peakD)), oturma: settle, oturmaLob: lobes, sonHiz: r3(spPeak ? tailSp / spPeak : 0) },
      sonPoz: r3(rms(endMag)), yalnizOlcek: energy > 0 && inner / energy < 0.04 && uni < 0.02 && rootMove < 0.01 && rootRot < 0.5 && drift < 0.5, olaylar: s.events, uyarilar: rig.warnings.filter(w => w.indexOf('clip ' + klip + ':') === 0), _f: F };
    m.ihlal = ihlaller(m); m.uyari = [];
    if (tekUcan(m) && m.yanKacis > KURAL.yanKacis) m.uyari.push('lateral drift ' + m.yanKacis + ' % (a one-part puppet: it may fly an orbit, so a warning, not a violation)');
    if (m.auto && klip !== 'win') m.uyari.push('placeholder clip (auto): write this symbol' + String.fromCharCode(39) + 's own ' + klip);
    if (m.kutuKacis > 8) m.uyari.push('bounding box leans ' + m.kutuKacis + ' % to one side (a part reaches out)');
    if (m.tasma.yan > 12) m.uyari.push('reaches ' + m.tasma.yan + ' % into the neighbour cell');
    return m;
  }
  /* rule check of one clip's metrics -> list of violation strings (empty = pass). Slot rules follow SOZLESME.md. */
  /* a puppet (it has states) with a single non-aux part is a flying prop (a propeller on an orbit): moving sideways is its job */
  const tekUcan = m => m.kukla && m.anaParca === 1;
  function ihlaller(m) {
    const v = [], K = KURAL, moving = m.klip !== 'dim' && m.klip !== 'pop';
    if (m.yanKacis > K.yanKacis && !tekUcan(m)) v.push('lateral drift ' + m.yanKacis + ' % > ' + K.yanKacis + ' %');
    if (m.kokDonme > K.kokDonme) v.push('whole symbol rotates ' + m.kokDonme + ' deg (limit ' + K.kokDonme + ')');
    if (m.govdeDonme > K.govdeDonme && !m.kukla) v.push('half of the picture or more rotates ' + m.govdeDonme + ' deg (limit ' + K.govdeDonme + '): reads as a pendulum');
    if (m.atlama > K.atlama) v.push('jump of ' + m.atlama + ' % of the cell in one frame at ' + m.atlamaT + ' s (pose-to-pose pop)');
    if (m.kisaTakas) v.push(m.kisaTakas + ' swap(s) shorter than 4 frames');
    if (m.uyarilar.length) v.push('definition warnings: ' + m.uyarilar.join(' | '));
    if (m.klip === 'win') {
      if (m.auto) v.push('win clip is a placeholder (auto)');
      if (m.sure < K.kazancSure[0] || m.sure > K.kazancSure[1]) v.push('win lasts ' + m.sure + ' s (must be ' + K.kazancSure[0] + '-' + K.kazancSure[1] + ')');
      if (!m.evre.beklenti) v.push('no anticipation (no counter-move before the action)');
      if (!m.evre.eylem) v.push('no action (peak pose is only ' + m.evre.eylemBoy + ' % of the cell)');
      if (!m.evre.oturma) v.push('no settle (no overshoot/decay after the action, or the clip ends while still moving)');
      if (m.yalnizOlcek) v.push('only a uniform grow/shrink: not an animation');
      if (m.sonPoz > K.sonPoz) v.push('does not return to rest (off by ' + m.sonPoz + ' %)');
    }
    if (m.klip === 'land' && moving && m.sonPoz > K.sonPoz) v.push('land does not return to rest (off by ' + m.sonPoz + ' %)');
    if (m.dongu && m.sonPoz > K.sonPoz) v.push('loop does not close (last frame off by ' + m.sonPoz + ' %)');
    return v;
  }
  /* similarity of two clips, 0..1: correlation of their normalised motion traces, each resampled to 48 steps of normalised time:
     whole-figure channels (hop height, squash x, squash y), part-against-body channels (width, height and top edge of the picture
     measured inside the figure, rate of part motion) and the speed profile. 1 = the same motion on a different picture. */
  function trace(m) { const M = 48, keys = ['ry', 'rsx', 'rsy', 'iw', 'ih', 'itop', 'sp', 'inn'], out = [];
    for (const kx of keys) { const a = m._f[kx], n = a.length, r = new Float64Array(M); let mean = 0;
      for (let i = 0; i < M; i++) { const x = i / (M - 1) * (n - 1), j = Math.min(n - 2, Math.floor(x)), f = x - j; r[i] = n > 1 ? a[j] + (a[j + 1] - a[j]) * f : a[0]; mean += r[i] / M; }
      for (let i = 0; i < M; i++) r[i] -= mean; out.push(r); }
    return out; }
  function benzerlik(ma, mb) {
    if (!ma || !mb) return 0; const A = trace(ma), B = trace(mb), M = A[0].length; let aa = 0, bb = 0, best = 0;
    for (let f = 0; f < A.length; f++) for (let i = 0; i < M; i++) { aa += A[f][i] * A[f][i]; bb += B[f][i] * B[f][i]; }
    if (aa < 1e-9 && bb < 1e-9) return 1; if (aa < 1e-9 || bb < 1e-9) return 0;
    for (let sh = -4; sh <= 4; sh++) {                                        // the same motion started a few frames earlier or later is still the same motion
      let ab = 0; for (let f = 0; f < A.length; f++) for (let i = 0; i < M; i++) ab += A[f][i] * B[f][clamp(i + sh, 0, M - 1)];
      best = Math.max(best, ab / Math.sqrt(aa * bb)); }
    return r3(clamp(best, 0, 1));
  }
  /* tablo({ id: def }, 'win') -> { ids, m (metrics per id), matris, yakin: [[a, b, sim]] over the limit } */
  function tablo(defs, klip) {
    klip = klip || 'win'; const ids = Object.keys(defs).filter(id => derle(defs[id]).clips[klip]), m = {}; ids.forEach(id => { m[id] = olc(defs[id], klip); });
    const matris = ids.map(a => ids.map(b => (a === b ? 1 : benzerlik(m[a], m[b])))), yakin = [];
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (matris[i][j] > KURAL.benzerlik) yakin.push([ids[i], ids[j], matris[i][j]]);
    return { klip, ids, m, matris, yakin };
  }
  /* rapor({ id: def }, { klipler }) -> full audit: every clip of every definition + similarity tables for win and land */
  function rapor(defs, o) {
    o = o || {}; const out = { tanimlar: {}, benzerlik: {}, ihlal: [], uyari: [] };
    for (const id of Object.keys(defs)) { const rig = derle(defs[id]), R = out.tanimlar[id] = { klipler: {}, uyarilar: rig.warnings.slice(), eksik: [] };
      for (const cn of Object.keys(rig.clips)) { const m = olc(defs[id], cn); R.klipler[cn] = m; for (const x of m.ihlal) out.ihlal.push(id + '.' + cn + ': ' + x); for (const x of m.uyari) out.uyari.push(id + '.' + cn + ': ' + x); }
      if (!rig.states && o.sembol !== false) for (const sl of ['land', 'win']) if (!rig.clips[sl]) { R.eksik.push(sl); out.ihlal.push(id + ': clip "' + sl + '" is missing'); } }
    for (const cn of o.benzerlik || ['win', 'land']) { const t = tablo(defs, cn); if (t.ids.length > 1) { out.benzerlik[cn] = { ids: t.ids, matris: t.matris, yakin: t.yakin }; for (const y of t.yakin) (cn === 'win' ? out.ihlal : out.uyari).push(cn + ': ' + y[0] + ' and ' + y[1] + ' move alike (' + y[2] + ' > ' + KURAL.benzerlik + ')'); } }
    for (const id of Object.keys(out.tanimlar)) for (const cn of Object.keys(out.tanimlar[id].klipler)) delete out.tanimlar[id].klipler[cn]._f;
    out.gecti = out.ihlal.length === 0;
    return out;
  }
  /* metin(rapor) -> fixed-width text table */
  function metin(R) {
    const pad = (s, n) => (String(s) + ' '.repeat(n)).slice(0, n), L = [];
    L.push(pad('symbol.clip', 24) + pad('dur', 6) + pad('drift%', 8) + pad('rootRot', 8) + pad('massRot', 8) + pad('partRot', 8) + pad('energy', 8) + pad('inner%', 7) + pad('jump%', 7) + pad('ant', 4) + pad('act', 4) + pad('set', 4) + pad('end%', 6) + 'moving parts');
    for (const id of Object.keys(R.tanimlar)) for (const cn of Object.keys(R.tanimlar[id].klipler)) { const m = R.tanimlar[id].klipler[cn], yn = b => (b ? 'yes' : '-');
      L.push(pad(id + '.' + cn + (m.auto ? '*' : ''), 24) + pad(m.sure, 6) + pad(m.yanKacis, 8) + pad(m.kokDonme, 8) + pad(m.govdeDonme, 8) + pad(m.parcaDonme, 8) + pad(m.enerji, 8) + pad(Math.round(m.icPay * 100), 7) + pad(m.atlama, 7) + pad(yn(m.evre.beklenti), 4) + pad(yn(m.evre.eylem), 4) + pad(yn(m.evre.oturma), 4) + pad(m.sonPoz, 6) + m.hareketliParca.join(',')); }
    L.push('(* = auto placeholder clip; drift/jump/end in % of the cell; energy in cell diagonals; ant/act/set = anticipation/action/settle)');
    for (const cn of Object.keys(R.benzerlik)) { const B = R.benzerlik[cn]; L.push('', 'similarity of "' + cn + '" clips (1 = same motion; limit ' + KURAL.benzerlik + ')', pad('', 12) + B.ids.map(i => pad(i, 10)).join(''));
      B.ids.forEach((id, i) => L.push(pad(id, 12) + B.matris[i].map(x => pad(x.toFixed(2), 10)).join(''))); }
    L.push('', R.ihlal.length ? 'VIOLATIONS (' + R.ihlal.length + '):' : 'PASS: no violations');
    for (const x of R.ihlal) L.push('  - ' + x);
    if (R.uyari.length) { L.push('', 'warnings (' + R.uyari.length + '):'); for (const x of R.uyari) L.push('  - ' + x); }
    return L.join('\n');
  }

  S.Kukla = KuklaAPI; S.Sembol = Sembol; S.Klip = Klip;
  S.Denetim = { KURAL, ornekle, olc, ihlaller, benzerlik, tablo, rapor, metin };
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof window !== 'undefined' ? window : globalThis);
