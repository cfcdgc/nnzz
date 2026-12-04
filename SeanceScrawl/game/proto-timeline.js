/* Seance Scrawl grey-box prototype: board layout + the round timeline (pure; Node and browser).
   build(book, mode, speed) turns a book into planchette keyframes and timed effects:
     moves   [{ t, t0, t1, from:{x,y}, to:{x,y}, kind:'glide'|'probe'|'veer' }]
     fx      [{ t, at, kind:'land'|'write'|'rub'|'yes'|'seal'|'goodbye'|'stamp', text, x }]
   plus total (s), approach (s: length of the last, readable glide onto GOODBYE), near (visible near-miss kinds).
   The layout is the one the scene in stage B keeps (1280x720 logical; the bar pill sits at y 648-706, nothing above it
   below y 608).                                                                                                    */
(function (root) {
  'use strict';
  const BOARD = { x: 250, y: 62, w: 780, h: 542 };
  const SLATE = { x: 360, y: 78, w: 560, h: 96 };
  // digits along a smile-shaped arc, 1..9 then 0 (as on a talking board)
  const DIGITS = {};
  '1234567890'.split('').forEach((d, i) => { const u = i / 9; DIGITS[d] = { x: 330 + u * 620, y: 318 + Math.sin(u * Math.PI) * 34 }; });
  function marks(mode) {
    const m = Object.assign({}, DIGITS);
    m.yes = { x: 330, y: 222 }; m.no = { x: 950, y: 222 }; m.seal = { x: 640, y: 222 };
    m.moons = mode === 'granny' ? [{ x: 460, y: 468 }, { x: 640, y: 480 }, { x: 820, y: 468 }] : [{ x: 640, y: 476 }];
    m.goodbyes = mode === 'poltergeist' ? [{ x: 440, y: 556 }, { x: 840, y: 556 }] : [{ x: 640, y: 556 }];
    m.rest = mode === 'twins' ? [{ x: 540, y: 410 }, { x: 740, y: 410 }] : [{ x: 640, y: 410 }];
    return m;
  }
  const near = (list, p) => list.reduce((b, q) => (Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? q : b), list[0]);
  function posOf(M, mark, from) {
    if (mark === '.') return near(M.moons, from);
    if (mark === 'goodbye') return near(M.goodbyes, from);
    return M[mark];
  }
  const T = { start: 0.28, glideBase: 0.30, perPx: 1 / 1400, probe: 0.7, wobble: 0.30, dwell: 0.10, rub: 0.22, yes: 0.30, seal: 0.80, byeMin: 0.55, candles: 0.18, stamp: 0.45, quiet: 0.25 };
  function build(book, mode, speed) {
    const k = 1 / (speed || 1), M = marks(mode), moves = [], fx = [], nearKinds = new Set();
    let holds = 0, drifts = 0, landed = 0;
    const tracks = {};
    for (const e of book.events) if (e.type === 'step') (tracks[e.t] || (tracks[e.t] = [])).push(e);
    const ends = [];
    let approach = 0, win = 0;
    for (const e of book.events) if (e.type === 'finalWin') win = e.win;
    for (const tk of Object.keys(tracks)) {
      const t = +tk; let p = M.rest[t] || M.rest[0], time = T.start * k, prevText = '';
      for (const s of tracks[tk]) {
        const target = posOf(M, s.to, p);
        const glide = (a, b, min) => Math.max(min || 0, T.glideBase + Math.hypot(b.x - a.x, b.y - a.y) * T.perPx) * k;
        if (s.near) { drifts++; if (s.near === s.to) landed++;
          // drift toward the near mark, stop short, wobble, veer off to the real mark
          const n = posOf(M, s.near, p), mid = { x: p.x + (n.x - p.x) * T.probe, y: p.y + (n.y - p.y) * T.probe };
          const d1 = glide(p, mid); moves.push({ t, t0: time, t1: time + d1, from: p, to: mid, kind: 'probe', near: s.near }); time += d1;
          moves.push({ t, t0: time, t1: time + T.wobble * k, from: mid, to: mid, kind: 'wobble', near: s.near }); time += T.wobble * k;
          p = mid;
          if (s.near !== s.to) nearKinds.add(s.near === 'goodbye' ? 'goodbye' : s.near === 'seal' ? 'seal' : s.near === 'no' ? 'no' : s.near === 'yes' ? 'yes' : 'digit');
          else holds++;
        }
        const isBye = s.to === 'goodbye';
        const seed = (book.id * 2654435761 + t * 97) >>> 0;
        // the opening wander also comes before many answering sittings (about 45%), so it does not announce a silent one
        const opening = s === tracks[tk][0] && !s.near && (isBye ? tracks[tk].length === 1 : mode !== 'midnight' && (seed >>> 10) % 100 < 45);
        if (opening) {
          // a silent sitting still wanders: the planchette circles over the digits before it slides to GOODBYE (no mark is touched)
          const u = (seed % 1000) / 1000, w = { x: 400 + u * 480, y: 400 };
          const d0 = glide(p, w); moves.push({ t, t0: time, t1: time + d0, from: p, to: w, kind: 'wander' }); time += d0; p = w;
        }
        const d = glide(p, target, isBye ? T.byeMin : 0);
        moves.push({ t, t0: time, t1: time + d, from: p, to: target, kind: s.near ? 'veer' : 'glide' });
        if (isBye && t === 0) approach = d / k;
        time += d; p = target;
        fx.push({ t: time, at: t, kind: 'land', mark: s.to, x: s.x });
        if (s.to === 'no') { nearKinds.add('rub'); fx.push({ t: time, at: t, kind: 'rub', text: s.text, x: s.x, was: prevText }); time += T.rub * k; }
        else if (s.to === 'yes') { fx.push({ t: time, at: t, kind: 'yes', text: s.text, x: s.x }); time += T.yes * k; }
        else if (s.to === 'seal') { fx.push({ t: time, at: t, kind: 'seal', text: s.text, x: s.x }); time += T.seal * k; }
        else if (isBye) { fx.push({ t: time, at: t, kind: 'goodbye', text: s.text, x: s.x }); time += T.candles * k; }
        else { fx.push({ t: time, at: t, kind: 'write', text: s.text, x: s.x }); time += T.dwell * k; }
        prevText = s.text;
      }
      ends.push(time);
    }
    let end = Math.max(...ends);
    if (win > 0) { fx.push({ t: end, at: 0, kind: 'stamp', x: win }); end += T.stamp * k; } else end += T.quiet * k;
    fx.sort((a, b) => a.t - b.t);
    // a visible near miss: a drift toward GOODBYE / another digit / the seal, or a digit that NO rubs out
    return { moves, fx, total: end, approach, near: [...nearKinds], holds, drifts, landed, win, marks: M };
  }
  // planchette position of track t at time s
  function at(tl, t, s) {
    let p = tl.marks.rest[t] || tl.marks.rest[0], wob = 0;
    for (const m of tl.moves) {
      if (m.t !== t) continue;
      if (s >= m.t1) { p = m.to; continue; }
      if (s >= m.t0) {
        const u = (s - m.t0) / Math.max(1e-6, m.t1 - m.t0), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        if (m.kind === 'wobble') { wob = Math.sin(u * Math.PI * 5) * 9 * (1 - u); return { x: m.from.x + wob, y: m.from.y + Math.cos(u * Math.PI * 4) * 4, moving: true, wobble: true }; }
        return { x: m.from.x + (m.to.x - m.from.x) * e, y: m.from.y + (m.to.y - m.from.y) * e, moving: true };
      }
      break;
    }
    return { x: p.x, y: p.y, moving: false };
  }
  const API = { BOARD, SLATE, DIGITS, marks, build, at, T };
  root.ProtoTimeline = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
