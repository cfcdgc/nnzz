/* The mascot: the hut itself (the board is its front wall). Three puppets with the SAME state names:
     maskot.json        front face (roof with the dormer eyes), base game
     maskot-bonus.json  back face (oven roof), bonus stance: taller, marching on the spot
     maskot-atli.json   back face, Black Rider's Hour stance: crouched low, wary
   The body (floor + frame + roof) is rigid. The legs are authored as "where is the body, where are the feet" and baked to
   thigh / shin / foot angles with two-bone IK, so the feet stay planted while the hut shifts its weight. Units: scene px (1280 x 720). */
'use strict';
const { PARCA, part, fx, tr, keysOf } = require('./lib.js');
const K = PARCA.kulube, BN = PARCA.bonus, DEG = Math.PI / 180;
const P = n => K.parts.find(p => p.name === n), PB = n => BN.parts.find(p => p.name === n);
const B0 = [640, 614];                                             // body pivot: bottom centre of the board floor
const HIP = { L: P('thighL').abs, R: P('thighR').abs }, ANK = { L: P('footL').abs, R: P('footR').abs };
const L1 = Math.hypot(P('shinL').x, P('shinL').y), L2 = Math.hypot(P('footL').x, P('footL').y);
const TIP = 8, SIDE = 343, SQ = 0.3, FK = 0.2;                               // tiptoe lift px; how far a foot travels inward for the side view; body width in the side view
const report = { over: 0, thigh: 0, clips: {} };

function ik(side, hip, ank) {
  const s = side === 'L' ? 1 : -1; let dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = Math.hypot(dx, dy), over = 0;
  const max = L1 + L2 - 0.4; if (d > max) { over = d - max; dx *= max / d; dy *= max / d; d = max; }
  const th = Math.atan2(-dx, dy), A = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)))), t1 = th + s * A;
  const kx = hip[0] - Math.sin(t1) * L1, ky = hip[1] + Math.cos(t1) * L1, t2 = Math.atan2(-(hip[0] + dx - kx), hip[1] + dy - ky);
  return { t1: t1 / DEG, t2: t2 / DEG, over };
}
const REST = { L: ik('L', HIP.L, ANK.L), R: ik('R', HIP.R, ANK.R) };

/* ---- parts */
function parts(face) {
  const out = [], leg = n => part(P(n));
  for (const n of ['shinL', 'shinR', 'thighL', 'thighR', 'footL', 'footR']) out.push(leg(n));
  out.push({ name: 'tuftL', x: -344, y: 66, size: [62, 60], pivot: [0.5, 0.5], z: 3.5, tex: 'kulube/tuft', hide: true, aux: true },
           { name: 'tuftR', x: 344, y: 66, sx: -1, size: [62, 60], pivot: [0.5, 0.5], z: 3.5, tex: 'kulube/tuft', hide: true, aux: true });
  out.push(fx('dustL', 'dust', [176, 94], -398, 352, { pivot: [0.5, 1], z: 5.5, blend: null }), fx('dustR', 'dust', [176, 94], 398, 352, { pivot: [0.5, 1], z: 5.5, blend: null, sx: -1 }));
  out.push({ name: 'floor', x: 0, y: B0[1] - 360, size: [580, 548], pivot: [0.5, 1], z: 6, ph: { shape: 'rect', color: K.board.floor } });
  out.push(part(P('frame'), { parent: 'floor', x: P('frame').abs[0] - B0[0], y: P('frame').abs[1] - B0[1] }));
  const spring = { stiffness: 110, damping: 7, gain: 0.8, rotGain: 1, max: 9 }, crowSp = { stiffness: 170, damping: 8, gain: 0.5, rotGain: 0.8, max: 9 };
  if (face === 'on') {
    out.push(part(P('roof'), { parent: 'floor', x: P('roof').abs[0] - B0[0], y: P('roof').abs[1] - B0[1] }));
    out.push(part(P('chimney'), { spring, dir: -90, len: 92 }), part(P('eyes')));
    out.push({ name: 'crow', parent: 'roof', x: 962 - P('roof').abs[0], y: 110.5 - P('roof').abs[1], size: [58, 53], pivot: [0.5, 1], z: 14, tex: 'sahne/sahne_crow', spring: crowSp, dir: -90, len: 53 });
  } else {
    const rb = PB('roof_back');
    out.push(part(rb, { parent: 'floor', x: rb.abs[0] - B0[0], y: rb.abs[1] - B0[1], hide: false }));
    out.push(part(P('chimney'), { parent: 'roof_back', x: 426 - rb.abs[0], y: 88.2 - rb.abs[1], sx: -1, spring, dir: -90, len: 92 }));
    out.push(part(PB('door')));
    out.push({ name: 'card', parent: 'roof_back', x: 640 - rb.abs[0], y: 52 - rb.abs[1], size: [150, 331], pivot: [0.5, 0.05], z: 15, tex: 'bonus/bonus_card', hide: true });
    out.push({ name: 'crow', parent: 'roof_back', x: 962 - rb.abs[0], y: 116 - rb.abs[1], size: [58, 53], pivot: [0.5, 1], z: 14, tex: 'sahne/sahne_crow', spring: crowSp, dir: -90, len: 53 });
  }
  for (let i = 1; i <= 3; i++) out.push(fx('puff' + i, 'smoke', [58, 61], 0, -90, { parent: 'chimney', z: 11.6, blend: null }));
  out.push(fx('cspark1', 'spark', [40, 40], -4, -96, { parent: 'chimney', z: 14.5 }), fx('cspark2', 'spark', [30, 30], 6, -96, { parent: 'chimney', z: 14.5 }));
  out.push({ name: 'side', x: PB('side').x, y: PB('side').y, size: PB('side').size, pivot: [0.5, 1], z: 13.6, tex: 'bonus/bonus_side', hide: true });
  return out;
}

/* ---- small track helpers for the hand-keyed helper parts (all times in seconds) */
const cat = (T, name, tracks) => { const o = T[name] = T[name] || {}; for (const c of Object.keys(tracks)) o[c] = (o[c] || []).concat(tracks[c]); };
function puff(T, i, t0, d, o) {
  const { rise = 74, drift = 20, a = 0.72, s0 = 0.45, s1 = 1.6 } = o || {}, e = +(t0 + d).toFixed(3);
  cat(T, 'puff' + i, { alpha: [[t0, 0], [+(t0 + d * 0.15).toFixed(3), a, 'out'], [+(t0 + d * 0.55).toFixed(3), a * 0.75], [e, 0]], y: [[t0, 0], [e, -rise, 'out']], x: [[t0, 0], [e, drift, 'quadOut']], sx: [[t0, s0], [e, s1, 'out']], sy: [[t0, s0], [e, s1, 'out']] });
}
function dust(T, side, t, k, xoff) {
  const e = +(t + 0.46).toFixed(3), tr0 = { alpha: [[t, 0], [+(t + 0.05).toFixed(3), 0.85 * Math.min(1, k), 'out'], [e, 0]], sx: [[t, 0.45], [e, 1.25 * k, 'out']], sy: [[t, 0.4], [e, 0.95 * k, 'out']] };
  if (xoff) tr0.x = [[t, xoff], [e, xoff]];
  cat(T, 'dust' + side, tr0);
}
function tuft(T, side, t) {
  const s = side === 'L' ? -1 : 1, e = +(t + 0.85).toFixed(3);
  cat(T, 'tuft' + side, { alpha: [[t, 0], [+(t + 0.05).toFixed(3), 1], [+(t + 0.65).toFixed(3), 1], [e, 0]], y: [[t, 0], [+(t + 0.14).toFixed(3), -22, 'out'], [e, 150, 'quadIn']],
    x: [[t, 0], [+(t + 0.3).toFixed(3), s * 34, 'out'], [+(t + 0.6).toFixed(3), s * 22], [e, s * 40]], rot: [[t, 0], [+(t + 0.3).toFixed(3), s * 50], [+(t + 0.6).toFixed(3), -s * 20], [e, s * 40]] });
}
const crowHop = (T, t, h) => cat(T, 'crow', { y: [[t, 0], [+(t + 0.1).toFixed(3), -h, 'out'], [+(t + 0.27).toFixed(3), 0, 'quadIn']], sy: [[t, 1], [+(t + 0.05).toFixed(3), 1.14, 'out'], [+(t + 0.27).toFixed(3), 0.88, 'quadIn'], [+(t + 0.4).toFixed(3), 1]] });
function spark(T, i, t, rise, drift) {
  const e = +(t + 0.5).toFixed(3);
  cat(T, 'cspark' + i, { alpha: [[t, 0], [+(t + 0.05).toFixed(3), 1, 'out'], [+(t + 0.35).toFixed(3), 0.8], [e, 0]], y: [[t, 0], [e, -rise, 'out']], x: [[t, 0], [e, drift, 'quadOut']], sx: [[t, 0.4], [+(t + 0.15).toFixed(3), 1.3, 'out'], [e, 0.5]], sy: [[t, 0.4], [+(t + 0.15).toFixed(3), 1.3, 'out'], [e, 0.5]] });
}

/* ---- bake: channels (functions of time) -> tracks. Channels: bx, by (body offset), br (body tilt, deg), bsx (body width: the turn),
   tip (0..1 up on its claws), Lx Ly Lr / Rx Ry Rr (foot offset from its planted place, world px; r = toe droop in degrees, outward positive),
   ry rr (extra roof offset / tilt on top of the automatic roof bounce). */
function bake(name, spec, from, to) {
  const ch = {}; for (const c of ['bx', 'by', 'br', 'tip', 'Lx', 'Ly', 'Lr', 'Rx', 'Ry', 'Rr', 'ry', 'rr']) ch[c] = tr(spec.ch && spec.ch[c] != null ? spec.ch[c] : 0);
  ch.bsx = tr(spec.ch && spec.ch.bsx != null ? spec.ch.bsx : 1); ch.fold = tr(spec.ch && spec.ch.fold != null ? spec.ch.fold : 1);
  const D = spec.dur, N = Math.round(D * 60), dt = D / N, h = 1 / 240;
  // the roof sits loosely on the walls: a damped spring driven by the body's vertical acceleration (follow-through on every stomp)
  const roof = new Float64Array(N + 1); { let rr = 0, rv = 0; const cyc = spec.loop ? 3 : 1;
    for (let c = 0; c < cyc; c++) for (let i = 0; i <= N; i++) { if (c === cyc - 1) roof[i] = rr; if (i === N) break;
      for (let s = 0; s < 4; s++) { const t = (i + s / 4) * dt, w = u => ch.by(spec.loop ? ((u % D) + D) % D : u), acc = (w(t + h) - 2 * w(t) + w(t - h)) / (h * h);
        rv += (-520 * rr - 13 * rv - 0.5 * acc) * (dt / 4); rr += rv * (dt / 4); if (rr > 2.5) { rr = 2.5; if (rv > 0) rv *= -0.3; } if (rr < -12) { rr = -12; if (rv < 0) rv = 0; } } } }
  const S = {}, put = (p, c, t, v) => { ((S[p] = S[p] || {})[c] = S[p][c] || []).push([t, v]); };
  let over = 0, thigh = 0;
  for (let i = 0; i <= N; i++) {
    const t = i * dt, bx = ch.bx(t), by = ch.by(t), br = ch.br(t), bsx = ch.bsx(t), tip = ch.tip(t), cs = Math.cos(br * DEG), sn = Math.sin(br * DEG);
    put('floor', 'x', t, bx); put('floor', 'y', t, by); put('floor', 'rot', t, br); put('floor', 'sx', t, bsx * ch.fold(t));   // fold: the hut body folds further in behind the side-view art; the hips follow bsx only
    put('ROOF', 'y', t, roof[i] + ch.ry(t)); put('ROOF', 'rot', t, ch.rr(t));
    put('side', 'x', t, bx); put('side', 'y', t, by);
    for (const s of ['L', 'R']) {
      const hx = (HIP[s][0] - B0[0]) * bsx, hy = HIP[s][1] - B0[1], hip = [B0[0] + bx + hx * cs - hy * sn, B0[1] + by + hx * sn + hy * cs];
      const ank = [ANK[s][0] + ch[s + 'x'](t), ANK[s][1] + ch[s + 'y'](t) - TIP * tip], k = ik(s, hip, ank), R0 = REST[s], phi = (s === 'L' ? 1 : -1) * ch[s + 'r'](t);
      over = Math.max(over, k.over); thigh = Math.max(thigh, Math.abs(k.t1 - R0.t1));
      put('thigh' + s, 'x', t, hip[0] - HIP[s][0]); put('thigh' + s, 'y', t, hip[1] - HIP[s][1]); put('thigh' + s, 'rot', t, k.t1 - R0.t1);
      put('shin' + s, 'rot', t, s === 'L' ? (k.t2 - k.t1) - (R0.t2 - R0.t1) : (k.t1 - k.t2) - (R0.t1 - R0.t2));
      put('foot' + s, 'rot', t, s === 'L' ? phi - (k.t2 - R0.t2) : (k.t2 - R0.t2) - phi); put('foot' + s, 'sy', t, 1 + 0.06 * tip);
    }
  }
  report.over = Math.max(report.over, over); report.thigh = Math.max(report.thigh, thigh); report.clips[name] = { over: +over.toFixed(2), thigh: +thigh.toFixed(1) };
  const a = from == null ? 0 : from, b = to == null ? D : to, tracks = {};
  for (const p of Object.keys(S)) for (const c of Object.keys(S[p])) {
    const sm = S[p][c].filter(q => q[0] >= a - 1e-6 && q[0] <= b + 1e-6).map(q => [q[0] - a, q[1]]);
    const scale = c === 'sx' || c === 'sy', k = keysOf(sm, scale ? 0.0025 : c === 'rot' ? 0.1 : 0.22, scale ? 1 : 0, scale ? 4 : 2);
    if (k) (tracks[p] = tracks[p] || {})[c] = k;
  }
  // hand-keyed extra tracks: shifted into the slice
  for (const p of Object.keys(spec.extra || {})) for (const c of Object.keys(spec.extra[p])) {
    const ks = spec.extra[p][c].filter(q => q[0] >= a - 1e-6 && q[0] <= b + 1e-6).map(q => [+(q[0] - a).toFixed(3)].concat(q.slice(1)));
    if (ks.length) (tracks[p] = tracks[p] || {})[c] = ks;
  }
  const clip = { dur: +(b - a).toFixed(3) }; if (spec.loop) clip.loop = true; if (spec.fade != null) clip.fade = spec.fade; if (spec.layers) clip.layers = spec.layers;
  const ev = (spec.events || []).filter(e => e[0] >= a - 1e-6 && e[0] < b).map(e => [+(e[0] - a).toFixed(3)].concat(e.slice(1))); if (ev.length) clip.events = ev;
  clip.tracks = tracks; return clip;
}
/* left <-> right mirror of a spec */
function mirror(spec) {
  const neg = k => (typeof k === 'number' ? -k : k.map(q => [q[0], -q[1]].concat(q.slice(2)))), c = spec.ch || {}, m = {};
  for (const n of Object.keys(c)) { const v = c[n];
    if (n === 'bx' || n === 'br' || n === 'rr') m[n] = neg(v); else if (n === 'Lx') m.Rx = neg(v); else if (n === 'Rx') m.Lx = neg(v);
    else if (n[0] === 'L') m['R' + n.slice(1)] = v; else if (n[0] === 'R' && n !== 'ry' && n !== 'rr') m['L' + n.slice(1)] = v; else m[n] = v; }
  const ex = {}; for (const p of Object.keys(spec.extra || {})) { const q = /[LR]$/.test(p) && p !== 'ROOF' ? p.slice(0, -1) + (p.slice(-1) === 'L' ? 'R' : 'L') : p, o = ex[q] = {};
    for (const cn of Object.keys(spec.extra[p])) o[cn] = (cn === 'x' && (p === 'eyes' || /^tuft/.test(p))) || (cn === 'rot' && /^tuft/.test(p)) ? neg(spec.extra[p][cn]) : spec.extra[p][cn]; }
  const ev = (spec.events || []).map(e => (e[3] && e[3].side ? [e[0], e[1], e[2], Object.assign({}, e[3], { side: e[3].side === 'L' ? 'R' : e[3].side === 'R' ? 'L' : e[3].side })] : e));
  return Object.assign({}, spec, { ch: m, extra: ex, events: ev });
}

/* ---- the clips (authored once; the three faces share them) */
const SP = {}, X = () => ({});
{ // idle: 8 s. Weight goes from one leg to the other and back; the free left foot scratches the ground, the free right foot taps twice
  const T = X(); puff(T, 1, 0.4, 2.6); puff(T, 2, 3.0, 2.6, { drift: 26 }); puff(T, 3, 5.4, 2.5, { drift: 14 });
  SP.idle = { dur: 8, loop: true, ch: {
    bx: [[0, -7], [4, 7], [8, -7]], by: [[0, 2.6], [2, 0], [4, 2.6], [6, 0], [8, 2.6]], br: [[0, -0.35], [4, 0.35], [8, -0.35]],
    Ly: [[2.9, 0], [3.25, -12, 'out'], [3.5, -9], [3.75, -12], [4.0, -9], [4.25, -12], [4.6, 0, 'quadIn']],
    Lx: [[2.9, 0], [3.25, -10], [3.5, 12], [3.75, -10], [4.0, 12], [4.25, -6], [4.6, 0]], Lr: [[2.9, 0], [3.25, 10], [3.5, -8], [3.75, 10], [4.0, -8], [4.25, 6], [4.6, 0]],
    Ry: [[6.9, 0], [7.05, -7, 'out'], [7.2, 0, 'quadIn'], [7.3, 0], [7.45, -6, 'out'], [7.6, 0, 'quadIn']], Rr: [[6.9, 0], [7.05, 6], [7.2, 0], [7.3, 0], [7.45, 5], [7.6, 0]] },
    extra: T, events: [[1.0, 'sfx', 'hut_idle_creak', { chance: 0.35 }], [3.25, 'fx', 'claw_scratch', { side: 'L' }], [7.2, 'fx', 'foot_tap', { side: 'R', soft: true }]] };
}
{ // doze: sunk on its knees, slow breathing, eyes almost shut, lazy smoke
  const T = X(); puff(T, 1, 2.4, 3.4, { rise: 52, drift: 8, a: 0.6, s1: 1.9 });
  T.eyes = { sy: [[0, 0.3], [6, 0.3]], y: [[0, 1.5], [6, 1.5]] };
  SP.doze = { dur: 6, loop: true, fade: 0.6, layers: { blink: 0, look: 0, breath: 1 }, ch: { by: [[0, 5], [3, 7.5], [6, 5]], bx: [[0, -2], [3, 2], [6, -2]], ry: [[0, 0.5], [3, 2.5], [6, 0.5]] }, extra: T };
}
{ // spin start: a quick dip of the knees and a puff out of the chimney
  const T = X(); puff(T, 1, 0.08, 0.42, { rise: 46, drift: 10, a: 0.85, s1: 1.4 });
  SP.spin_start = { dur: 0.5, fade: 0.05, ch: { by: [[0, 0], [0.12, 8, 'out'], [0.3, -2.5], [0.42, 0.8], [0.5, 0]] }, extra: T, events: [[0, 'sfx', 'spin_start'], [0.1, 'fx', 'chimney_puff']] };
}
{ // anticipation (2 BONUS in view, a reel still to stop): up on its claws, trembling, eyes wide
  const by = [], rr = []; for (let i = 0; i <= 12; i++) { by.push([i * 0.05, i === 0 || i === 12 ? -10 : -10 + (i % 2 ? -1 : 0.9) * (0.8 + (i % 3) * 0.1)]); }
  for (let i = 0; i <= 4; i++) rr.push([i * 0.15, i % 2 ? -0.3 : 0.3]);
  SP.anticipate = { dur: 0.6, loop: true, fade: 0.22, layers: { blink: 0, look: 1, breath: 0 }, ch: { tip: 1, by, rr }, extra: { eyes: { sx: [[0, 1.15], [0.6, 1.15]], sy: [[0, 1.42], [0.6, 1.42]] } } };
}
{ // small win: a happy tap with the right foot
  const T = X(); dust(T, 'R', 0.5, 0.7); T.eyes = { sy: [[0, 1], [0.2, 1.25], [0.7, 1.25], [0.95, 1]] };
  SP.win_small = { dur: 1.0, ch: { bx: [[0, 0], [0.22, -8, 'out'], [0.5, -4], [0.8, 0]], by: [[0, 0], [0.2, 2], [0.38, -3], [0.5, -1], [0.57, 5, 'out'], [0.72, -2], [0.86, 0.6], [1, 0]],
    br: [[0, 0], [0.3, -0.6], [0.5, 0], [0.6, 0.3], [0.8, 0]], Ry: [[0.12, 0], [0.36, -24, 'out'], [0.5, 0, 'quadIn']], Rr: [[0.12, 0], [0.36, 10], [0.5, 0]], Rx: [[0.12, 0], [0.36, 6], [0.5, 0]] },
    extra: T, events: [[0.5, 'fx', 'foot_tap', { side: 'R' }]] };
}
{ // STOMP: rears onto the right leg, the left foot comes up high and slams the ground
  const T = X(); dust(T, 'L', 0.7, 1.15); tuft(T, 'L', 0.72); crowHop(T, 0.72, 13); puff(T, 1, 0.72, 0.5, { rise: 40, a: 0.8, s1: 1.3 });
  T.eyes = { sy: [[0, 1], [0.3, 1.35], [0.66, 1.35], [0.74, 0.5], [0.95, 1]], sx: [[0, 1], [0.3, 1.1], [0.95, 1]] };
  SP.stomp = { dur: 1.3, layers: { blink: 0, look: 1, breath: 0 }, ch: {
    bx: [[0, 0], [0.3, 10, 'out'], [0.62, 9], [0.78, 3], [1.1, 0]], by: [[0, 0], [0.14, 4], [0.4, -3, 'out'], [0.62, -4], [0.7, 9, 'out'], [0.86, -3], [1.02, 1.2], [1.2, 0]],
    br: [[0, 0], [0.4, 1.1, 'out'], [0.62, 1.2], [0.7, -0.5], [0.9, 0.25], [1.1, 0]],
    Ly: [[0.14, 0], [0.46, -42, 'out'], [0.6, -44], [0.7, 0, 'quadIn']], Lx: [[0.14, 0], [0.46, -12], [0.6, -12], [0.7, 0, 'quadIn']], Lr: [[0.14, 0], [0.46, 14], [0.62, 10], [0.7, 0]] },
    extra: T, events: [[0.7, 'sfx', 'stomp'], [0.7, 'fx', 'stomp_impact', { side: 'L' }], [0.7, 'fx', 'board_shake', { amp: 5 }]] };
}
{ // big win: left, right, left, then a two-footed jump; sparks out of the chimney
  const T = X(); dust(T, 'L', 0.3, 0.8); dust(T, 'R', 0.62, 0.8); dust(T, 'L', 0.94, 0.9); dust(T, 'L', 1.6, 1.2); dust(T, 'R', 1.6, 1.2);
  tuft(T, 'L', 0.95); tuft(T, 'R', 1.62); crowHop(T, 0.32, 8); crowHop(T, 0.96, 10); crowHop(T, 1.62, 16);
  spark(T, 1, 0.3, 46, -12); spark(T, 2, 0.62, 52, 14); spark(T, 1, 0.94, 50, 10); spark(T, 2, 1.6, 70, -16); spark(T, 1, 1.62, 60, 20);
  T.eyes = { sy: [[0, 1], [0.2, 1.38], [1.75, 1.38], [2.0, 1]], sx: [[0, 1], [0.2, 1.12], [1.75, 1.12], [2.0, 1]] };
  SP.win_big = { dur: 2.1, layers: { blink: 0, look: 0, breath: 0 }, ch: {
    Ly: [[0.06, 0], [0.2, -26, 'out'], [0.3, 0, 'quadIn'], [0.72, 0], [0.85, -26, 'out'], [0.94, 0, 'quadIn'], [1.22, 0], [1.42, -34, 'out'], [1.6, 0, 'quadIn']],
    Ry: [[0.38, 0], [0.52, -26, 'out'], [0.62, 0, 'quadIn'], [1.22, 0], [1.42, -34, 'out'], [1.6, 0, 'quadIn']],
    Lr: [[0.06, 0], [0.2, 10], [0.3, 0], [0.72, 0], [0.85, 10], [0.94, 0], [1.22, 0], [1.42, 12], [1.6, 0]], Rr: [[0.38, 0], [0.52, 10], [0.62, 0], [1.22, 0], [1.42, 12], [1.6, 0]],
    bx: [[0, 0], [0.18, 7], [0.42, -7], [0.74, 7], [0.98, 0]], br: [[0, 0], [0.2, 0.7], [0.3, 0], [0.52, -0.7], [0.62, 0], [0.85, 0.7], [0.94, 0]],
    by: [[0, 0], [0.2, -2], [0.3, -1], [0.36, 5, 'out'], [0.52, -2], [0.62, -1], [0.68, 5, 'out'], [0.85, -2], [0.94, -1], [1.0, 6, 'out'], [1.14, 12], [1.25, -4, 'out'], [1.42, -30, 'out'], [1.6, -3, 'quadIn'], [1.68, 12, 'out'], [1.84, -3], [1.98, 1], [2.1, 0]] },
    extra: T, events: [[0.3, 'sfx', 'stomp', { vol: 0.6 }], [0.62, 'sfx', 'stomp', { vol: 0.6 }], [0.94, 'sfx', 'stomp', { vol: 0.7 }], [1.6, 'sfx', 'stomp'],
      [0.3, 'fx', 'stomp_impact', { side: 'L' }], [0.62, 'fx', 'stomp_impact', { side: 'R' }], [0.94, 'fx', 'stomp_impact', { side: 'L' }], [1.6, 'fx', 'stomp_impact', { side: 'B' }],
      [1.6, 'fx', 'board_shake', { amp: 6 }], [0.3, 'fx', 'chimney_sparks'], [1.6, 'fx', 'chimney_sparks', { big: true }]] };
}
// mortar flight: the hut leans against the flight (held), then jolts when the mortar bursts through the wall
SP.mortar_L = { dur: 0.8, loop: true, fade: 0.16, ch: { bx: [[0, 6], [0.4, 7.2], [0.8, 6]], by: [[0, 1.5], [0.2, 2.3], [0.4, 1.5], [0.6, 2.3], [0.8, 1.5]], br: 0.5 }, extra: { eyes: { x: [[0, -3.5], [0.8, -3.5]], sx: [[0, 1.1], [0.8, 1.1]], sy: [[0, 1.2], [0.8, 1.2]] } }, layers: { blink: 0, look: 0, breath: 0 } };
SP.mortar_R = mirror(SP.mortar_L);
SP.mortar_B = { dur: 0.8, loop: true, fade: 0.16, ch: { by: [[0, 5], [0.2, 6], [0.4, 5], [0.6, 6], [0.8, 5]] }, extra: { eyes: { sx: [[0, 1.12], [0.8, 1.12]], sy: [[0, 1.3], [0.8, 1.3]] } }, layers: { blink: 0, look: 0, breath: 0 } };
{ const T = X(); crowHop(T, 0.04, 7);
  SP.wall_L = { dur: 0.5, fade: 0.03, ch: { bx: [[0, 6], [0.06, -9, 'out'], [0.2, 3], [0.34, -1], [0.5, 0]], by: [[0, 1.5], [0.06, -2, 'out'], [0.2, 2], [0.5, 0]], br: [[0, 0.5], [0.06, -1, 'out'], [0.2, 0.4], [0.5, 0]],
    Ly: [[0.02, 0], [0.1, -8, 'out'], [0.22, 0, 'quadIn']] }, extra: T, events: [[0.02, 'sfx', 'wall_burst'], [0.02, 'fx', 'wall_burst', { side: 'L' }]] };
  SP.wall_R = mirror(SP.wall_L);
  const T2 = X(); crowHop(T2, 0.04, 9);
  SP.wall_B = { dur: 0.5, fade: 0.03, ch: { by: [[0, 5], [0.06, -3, 'out'], [0.2, 3], [0.36, -0.8], [0.5, 0]] }, extra: T2, events: [[0.02, 'sfx', 'wall_burst'], [0.02, 'fx', 'wall_burst', { side: 'B' }]] };
}
// a lantern catches fire: flinches away from that side, the near foot jerks up, eyes dart to it
SP.lantern_L = { dur: 0.6, fade: 0.05, ch: { bx: [[0, 0], [0.1, 5, 'out'], [0.3, 3.5], [0.6, 0]], br: [[0, 0], [0.1, 0.5, 'out'], [0.6, 0]], by: [[0, 0], [0.1, -1.5, 'out'], [0.25, 1], [0.6, 0]],
  Ly: [[0.02, 0], [0.12, -9, 'out'], [0.26, 0, 'quadIn']], Lr: [[0.02, 0], [0.12, 7], [0.26, 0]] },
  extra: { eyes: { x: [[0, 0], [0.1, -3.5, 'out'], [0.42, -3.5], [0.6, 0]], sx: [[0, 1], [0.1, 1.12], [0.6, 1]], sy: [[0, 1], [0.1, 1.3], [0.6, 1]] } }, layers: { blink: 0, look: 0, breath: 1 } };
SP.lantern_R = mirror(SP.lantern_L);
{ // loss: a small slump and a sigh
  const T = X(); puff(T, 1, 0.42, 0.75, { rise: 34, drift: 6, a: 0.55, s1: 1.5 });
  T.eyes = { sy: [[0, 1], [0.4, 0.5], [0.85, 0.5], [1.2, 1]], y: [[0, 0], [0.4, 2], [0.85, 2], [1.2, 0]] };
  SP.lose = { dur: 1.2, fade: 0.2, layers: { blink: 0, look: 0, breath: 1 }, ch: { by: [[0, 0], [0.45, 6], [0.8, 6.5], [1.2, 0]], ry: [[0, 0], [0.5, 2.5], [0.85, 2.5], [1.2, 0]], rr: [[0, 0], [0.5, -0.5], [0.85, -0.5], [1.2, 0]] }, extra: T };
}
{ // the turn (bonus in / out), one master timeline: stand up on its claws, two stamping steps, hop and turn sideways (side view art),
  // hop again and open into the other face, sit down hard. The front and the back puppet swap at TS, in the side view.
  const TS = 1.8, T = X(), inv = k => k.map(q => [q[0], 1 / q[1]].concat(q.slice(2)));
  const bsx = [[1.3, 1], [1.56, SQ, 'inOut'], [1.96, SQ], [2.22, 1, 'inOut']];
  const sideA = [[1.4, 0], [1.5, 1], [2.0, 1], [2.06, 0]], sideS = [[1.4, 1.5], [1.56, 1], [1.98, 1], [2.14, 1.5]];
  T.side = { alpha: sideA, sx: sideS };
  // while the side-view art is fully shown, the squeezed front (frame logs, roof straw) folds further in behind it so nothing peeks out
  const fold = [[1.5, 1], [1.56, FK, 'inOut'], [1.96, FK], [2.04, 1, 'inOut']], fo = tr(fold);
  const cs = []; for (let t = 1.3; t <= 2.2201; t += 0.02) cs.push([+t.toFixed(3), 1 / (tr(bsx)(t) * fo(t)), 'lin']);   // children of the squeezed roof keep their own width
  T.crow = { sx: cs }; T.chimney = { sx: cs.map(q => q.slice()) }; SP.FOLD = fo;
  T.eyes = { sy: [[0, 1], [0.3, 1.35], [1.3, 1.35]], sx: [[0, 1], [0.3, 1.1], [1.3, 1.1]] };
  dust(T, 'L', 0.76, 0.6); dust(T, 'R', 1.04, 0.6); dust(T, 'L', 1.58, 1.1, SIDE); dust(T, 'R', 1.58, 1.1, -SIDE); dust(T, 'L', 2.26, 1.25); dust(T, 'R', 2.26, 1.25); tuft(T, 'L', 2.28); tuft(T, 'R', 2.3);
  cat(T, 'crow', { y: [[1.34, 0], [1.46, -16, 'out'], [1.62, 0, 'quadIn'], [2.0, 0], [2.12, -16, 'out'], [2.3, 0, 'quadIn']] });
  SP.turn = { dur: 2.85, TS, layers: { blink: 0, look: 0, breath: 0 }, ch: {
    by: [[0, 0], [0.26, 14, 'out'], [0.5, -11, 'out'], [0.72, -9.5], [0.98, -9.5], [1.2, -10], [1.3, 10, 'out'], [1.34, 4], [1.46, -38, 'out'], [1.58, -2, 'quadIn'], [1.66, 11, 'out'], [1.8, 0], [1.86, 0], [1.96, 9, 'out'], [2.0, 3], [2.12, -36, 'out'], [2.26, -2, 'quadIn'], [2.36, 16, 'out'], [2.56, -3], [2.72, 1], [2.85, 0]],
    fold, tip: [[0.26, 0], [0.5, 1, 'out'], [1.18, 1], [1.3, 0]], bx: [[0.45, 0], [0.72, 10], [0.98, -10], [1.2, 0]], br: [[0.45, 0], [0.72, 0.5], [0.98, -0.5], [1.2, 0]], bsx,
    Ly: [[0.52, 0], [0.64, -16, 'out'], [0.76, 0, 'quadIn'], [1.32, 0], [1.46, -44, 'out'], [1.58, 0, 'quadIn'], [1.98, 0], [2.12, -42, 'out'], [2.26, 0, 'quadIn']],
    Ry: [[0.8, 0], [0.92, -16, 'out'], [1.04, 0, 'quadIn'], [1.32, 0], [1.46, -44, 'out'], [1.58, 0, 'quadIn'], [1.98, 0], [2.12, -42, 'out'], [2.26, 0, 'quadIn']],
    Lx: [[1.32, 0], [1.58, SIDE, 'inOut'], [1.98, SIDE], [2.24, 0, 'inOut']], Rx: [[1.32, 0], [1.58, -SIDE, 'inOut'], [1.98, -SIDE], [2.24, 0, 'inOut']],
    Lr: [[1.32, 0], [1.46, 12], [1.58, 0], [1.98, 0], [2.12, 12], [2.26, 0]], Rr: [[1.32, 0], [1.46, 12], [1.58, 0], [1.98, 0], [2.12, 12], [2.26, 0]] },
    extra: T, events: [[0.05, 'sfx', 'hut_stand'], [0.76, 'fx', 'foot_tap', { side: 'L' }], [1.04, 'fx', 'foot_tap', { side: 'R' }], [1.3, 'sfx', 'hut_turn'], [1.3, 'fx', 'board_hide'], [1.58, 'fx', 'turn_dust'], [TS, 'fx', 'face_swap'],
      [2.0, 'fx', 'turn_hop'], [2.22, 'fx', 'board_show'], [2.26, 'sfx', 'hut_sit'], [2.26, 'fx', 'stomp_impact', { side: 'B' }], [2.26, 'fx', 'board_shake', { amp: 6 }]] };
  SP.turned = { dur: 0.8, loop: true, layers: { blink: 0, look: 0, breath: 0 }, ch: { bsx: SQ, fold: FK, Lx: SIDE, Rx: -SIDE, by: [[0, 0], [0.4, 1.6], [0.8, 0]] },
    extra: { side: { alpha: [[0, 1], [0.8, 1]] }, crow: { sx: [[0, 1 / SQ], [0.8, 1 / SQ]] }, chimney: { sx: [[0, 1 / SQ], [0.8, 1 / SQ]] } } };
}
{ // bonus stance (back face): tall on its claws, marching on the spot, busy chimney
  const T = X(); puff(T, 1, 0.1, 1.1, { rise: 60 }); puff(T, 2, 0.9, 1.1, { rise: 66, drift: 28 }); puff(T, 3, 1.25, 1.1, { rise: 56, drift: 10 });
  SP.bonus_idle = { dur: 2.4, loop: true, ch: { tip: 0.6, by: [[0, -7], [0.3, -5], [0.6, -7.5], [1.2, -7], [1.5, -5], [1.8, -7.5], [2.4, -7]], bx: [[0, -5], [1.2, 5], [2.4, -5]], br: [[0, -0.25], [1.2, 0.25], [2.4, -0.25]],
    Ry: [[0, 0], [0.14, -9, 'out'], [0.3, 0, 'quadIn']], Rr: [[0, 0], [0.14, 6], [0.3, 0]], Ly: [[1.2, 0], [1.34, -9, 'out'], [1.5, 0, 'quadIn']], Lr: [[1.2, 0], [1.34, 6], [1.5, 0]] },
    extra: T, events: [[0.3, 'fx', 'foot_tap', { side: 'R', soft: true }], [1.5, 'fx', 'foot_tap', { side: 'L', soft: true }]] };
}
{ // Black Rider's Hour stance: crouched low, slow sway, a shiver now and then, hardly any smoke
  const T = X(); puff(T, 1, 1.0, 2.4, { rise: 40, drift: 6, a: 0.4, s1: 1.2 });
  SP.rider_idle = { dur: 5, loop: true, ch: { by: [[0, 12], [2.5, 14.5], [3.4, 13.4], [3.48, 12.4], [3.56, 14], [3.64, 12.6], [3.72, 14], [3.8, 12.8], [3.9, 13.6], [5, 12]],
    bx: [[0, -3], [2.5, 3], [5, -3]], br: [[0, -0.2], [2.5, 0.2], [5, -0.2]], ry: [[0, 1.5], [5, 1.5]] }, extra: T, events: [[3.4, 'fx', 'shiver']] };
}
// Mystery (back face): the oven door swings open, a bony hand pushes the card out towards the player
SP.mystery_open = { dur: 0.9, ch: { by: [[0, 0], [0.15, 3], [0.4, -2], [0.9, 0]] }, extra: {
  door: { sx: [[0.1, 1], [0.4, 0.1, 'out'], [0.5, 0.17], [0.6, 0.12]] },
  card: { alpha: [[0.3, 0], [0.34, 1], [0.9, 1]], sx: [[0.3, 0.12], [0.7, 1.06, 'out'], [0.82, 0.98], [0.9, 1]], sy: [[0.3, 0.12], [0.7, 1.06, 'out'], [0.82, 0.98], [0.9, 1]], rot: [[0.3, -8], [0.7, 3, 'out'], [0.9, 0]] } },
  events: [[0.1, 'sfx', 'mystery_open'], [0.7, 'fx', 'card_out']] };
SP.mystery_hold = { dur: 2, loop: true, ch: { by: [[0, 0], [1, 1.5], [2, 0]] }, extra: { door: { sx: [[0, 0.12], [2, 0.12]] }, card: { alpha: [[0, 1], [2, 1]], y: [[0, 0], [1, 4], [2, 0]], rot: [[0, 0], [0.5, 1.5], [1.5, -1.5], [2, 0]] } } };
SP.mystery_close = { dur: 0.6, ch: { by: [[0, 0], [0.4, 0], [0.46, 2.5, 'out'], [0.6, 0]] }, extra: {
  card: { alpha: [[0, 1], [0.26, 1], [0.3, 0]], sx: [[0, 1], [0.28, 0.12, 'quadIn']], sy: [[0, 1], [0.28, 0.12, 'quadIn']] },
  door: { sx: [[0, 0.12], [0.2, 0.12], [0.4, 1, 'quadIn'], [0.46, 0.94, 'out'], [0.54, 1]] } }, events: [[0.4, 'fx', 'door_shut']] };
// overlays (played with { ek: true } on top of whatever state runs): no legs, no body
const OVER = {
  reel_stop: { dur: 0.28, tracks: { ROOF: { y: [[0, 0], [0.05, -2.6, 'out'], [0.14, 1, 'quadIn'], [0.21, -0.6], [0.28, 0]] }, crow: { y: [[0.02, 0], [0.08, -2.5, 'out'], [0.18, 0, 'quadIn']] } } },
  crow_fluff: { dur: 0.9, tracks: { crow: { sx: [[0, 1], [0.18, 1.22, 'out'], [0.5, 1.16], [0.9, 1]], sy: [[0, 1], [0.18, 0.9, 'out'], [0.34, 1.1], [0.6, 0.97], [0.9, 1]] } } },
  crow_peek: { dur: 1.5, tracks: { crow: { sy: [[0, 1], [0.25, 1.16, 'out'], [1.05, 1.14], [1.5, 1]], sx: [[0, 1], [0.25, 0.92, 'out'], [1.05, 0.93], [1.5, 1]], rot: [[0.3, 0], [0.55, -8, 'out'], [0.95, -8], [1.25, 0]] } } },
};

/* ---- assemble one face */
function build(name, face, idleSpec) {
  const P_ = parts(face), has = new Set(P_.map(p => p.name)), roofName = face === 'on' ? 'roof' : 'roof_back', clips = {};
  const fit = clip => { const T = {}; for (const p of Object.keys(clip.tracks)) { const q = p === 'ROOF' ? roofName : p; if (has.has(q)) T[q] = clip.tracks[p]; } return Object.assign({}, clip, { tracks: T }); };
  const add = (cn, spec, a, b) => { clips[cn] = fit(bake(cn, spec, a, b)); };
  add('idle', idleSpec);
  for (const cn of ['doze', 'spin_start', 'anticipate', 'win_small', 'stomp', 'win_big', 'mortar_L', 'mortar_R', 'mortar_B', 'wall_L', 'wall_R', 'wall_B', 'lantern_L', 'lantern_R', 'lose', 'turned']) add(cn, SP[cn]);
  const TS = SP.turn.TS;
  // crow and chimney stay where the side-view art has them while the roof folds: shift them out by X (1 / fold - 1)
  const rb = PB('roof_back'), X = face === 'on' ? { crow: 962 - P('roof').abs[0], chimney: P('chimney').x } : { crow: 962 - rb.abs[0], chimney: 426 - rb.abs[0] };
  const turn = Object.assign({}, SP.turn, { extra: Object.assign({}, SP.turn.extra) });
  for (const n of ['crow', 'chimney']) { const xs = []; for (let t = 1.48; t <= 2.0601; t += 0.02) xs.push([+t.toFixed(3), +(X[n] * (1 / SP.FOLD(t) - 1)).toFixed(2), 'lin']);
    turn.extra[n] = Object.assign({}, turn.extra[n], { x: (turn.extra[n].x || []).concat(xs) }); }
  const k2 = (v) => [[0, v], [0.8, v]];
  add('turned', Object.assign({}, SP.turned, { extra: { side: SP.turned.extra.side,
    crow: { sx: k2(+(1 / (SQ * FK)).toFixed(4)), x: k2(+(X.crow * (1 / FK - 1)).toFixed(2)) }, chimney: { sx: k2(+(1 / (SQ * FK)).toFixed(4)), x: k2(+(X.chimney * (1 / FK - 1)).toFixed(2)) } } }));
  if (face === 'on') { add('bonus_enter', turn, 0, TS + 0.1); add('bonus_return', turn, TS, SP.turn.dur); }
  else { add('bonus_exit', turn, 0, TS + 0.1); add('bonus_arrive', turn, TS, SP.turn.dur); for (const cn of ['mystery_open', 'mystery_hold', 'mystery_close']) add(cn, SP[cn]); }
  for (const cn of Object.keys(OVER)) clips[cn] = fit(OVER[cn]);
  const states = { idle: { fidgets: [{ clip: 'crow_fluff', every: [9, 15] }, { clip: 'crow_peek' }] }, doze: { loop: true }, spin_start: { priority: 1 }, anticipate: { loop: true },
    win_small: { priority: 2 }, stomp: { priority: 3 }, win_big: { priority: 3 }, mortar_L: { loop: true }, mortar_R: { loop: true }, mortar_B: { loop: true },
    wall_L: { priority: 2 }, wall_R: { priority: 2 }, wall_B: { priority: 2 }, lantern_L: { priority: 1 }, lantern_R: { priority: 1 }, lose: { priority: 1 }, turned: { loop: true } };
  if (face === 'on') { states.bonus_enter = { priority: 5, next: 'turned' }; states.bonus_return = { priority: 5, fade: 0 }; }
  else { states.bonus_exit = { priority: 5, next: 'turned' }; states.bonus_arrive = { priority: 5, fade: 0 }; states.mystery_open = { priority: 4, next: 'mystery_hold' }; states.mystery_hold = { loop: true }; states.mystery_close = { priority: 4 }; }
  const layers = { breath: { period: 4.4, parts: { floor: { y: 1.2 }, [roofName]: { y: -2.2, lag: 0.12 } } } };
  if (face === 'on') { layers.blink = { every: [2.4, 5.5], dur: 0.17, double: 0.2, parts: { eyes: { sy: -0.92 } } };
    layers.look = { origin: 'eyes', range: 420, speed: 7, wander: { every: [2.5, 6], amount: 0.8, hold: [0.6, 1.6] }, parts: { eyes: { x: 3.5, y: 2.2 } } }; }
  return { name, size: [1280, 720], base: [0, 360], fade: 0.14, parts: P_, layers, initial: 'idle', states, clips };
}
const out = { 'maskot.json': build('maskot', 'on', SP.idle), 'maskot-bonus.json': build('maskot-bonus', 'arka', SP.bonus_idle), 'maskot-atli.json': build('maskot-atli', 'arka', SP.rider_idle) };
Object.defineProperty(out, '_report', { value: report, enumerable: false });
module.exports = out;
if (require.main === module) console.log(JSON.stringify(report, null, 1));
