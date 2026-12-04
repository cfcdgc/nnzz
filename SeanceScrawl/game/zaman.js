/* zaman.js — Seance Scrawl: the board's face (mark positions) and the round's timeline, pure (Node and browser).
   Coordinates are board-local: the painted board (assets/art/board.webp, 1200 x 800) with (0,0) at its centre.
   build(book, mode, speed) turns a book into planchette keyframes and timed effects:
     moves [{ t, t0, t1, from:{x,y}, to:{x,y}, kind:'wander'|'glide'|'probe'|'wobble'|'veer', near }]
     fx    [{ t, at, kind:'land'|'write'|'rub'|'yes'|'seal'|'goodbye'|'probe', mark, text, prev, x, near }]
   plus total (s, without the payoff), approach (s, the last readable glide onto GOODBYE), near (visible near-miss kinds).
   Timing is the grey-box prototype's (stage A, qa/proto/sure.json), rescaled from screen px to board px.           */
(function (root) {
  'use strict';
  const BOARD = { w: 1200, h: 800 };
  const SLATE = { x: -405, y: -346, w: 810, h: 120 };            // the dark answer slate painted in the board's top
  const REST_Y = 95;
  // the digits along a smile-shaped arc, 1..9 then 0 (as on a talking board)
  const DIGITS = {};
  '1234567890'.split('').forEach((d, i) => { const u = i / 9; DIGITS[d] = { x: -450 + u * 900, y: -42 + Math.sin(u * Math.PI) * 52 }; });
  function marks(mode) {
    const m = Object.assign({}, DIGITS);
    m.yes = { x: -360, y: -152 }; m.no = { x: 360, y: -152 }; m.seal = { x: 0, y: -158 };
    m.moons = mode === 'granny' ? [{ x: -210, y: 168 }, { x: 0, y: 182 }, { x: 210, y: 168 }] : [{ x: 0, y: 178 }];
    m.goodbyes = mode === 'poltergeist' ? [{ x: -250, y: 300 }, { x: 250, y: 300 }] : [{ x: 0, y: 300 }];
    m.rest = mode === 'twins' ? [{ x: -170, y: REST_Y }, { x: 170, y: REST_Y }] : [{ x: 0, y: REST_Y }];
    return m;
  }
  const nearest = (list, p) => list.reduce((b, q) => (Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? q : b), list[0]);
  function posOf(M, mark, from) {
    if (mark === '.') return nearest(M.moons, from);
    if (mark === 'goodbye') return nearest(M.goodbyes, from);
    return M[mark];
  }
  // seconds at speed 1 (perPx: board px; the prototype's 1/1400 screen px x 1.54 board px per screen px)
  const T = { start: 0.28, glideBase: 0.30, perPx: 1 / 2150, probe: 0.7, wobble: 0.30, dwell: 0.10, rub: 0.22, yes: 0.30, seal: 0.80, byeMin: 0.55, candles: 0.18 };
  const kindOf = n => (n === 'goodbye' ? 'goodbye' : n === 'seal' ? 'seal' : n === 'no' ? 'no' : n === 'yes' ? 'yes' : n === '.' ? 'moon' : 'digit');
  function build(book, mode, speed) {
    const k = 1 / (speed || 1), M = marks(mode), moves = [], fx = [], nearKinds = new Set();
    let holds = 0, drifts = 0, landed = 0, approach = 0, win = 0;
    const tracks = {};
    for (const e of book.events) if (e.type === 'step') (tracks[e.t] || (tracks[e.t] = [])).push(e);
    for (const e of book.events) if (e.type === 'finalWin') win = e.win;
    const ends = [];
    for (const tk of Object.keys(tracks)) {
      const t = +tk; let p = M.rest[t] || M.rest[0], time = T.start * k, prevText = '';
      const glide = (a, b, min) => Math.max(min || 0, T.glideBase + Math.hypot(b.x - a.x, b.y - a.y) * T.perPx) * k;
      for (const s of tracks[tk]) {
        const target = posOf(M, s.to, p);
        if (s.near) {
          drifts++; if (s.near === s.to) landed++;
          // drift toward the near mark, stop short, tremble, then land there or veer off to the real mark
          const n = posOf(M, s.near, p), mid = { x: p.x + (n.x - p.x) * T.probe, y: p.y + (n.y - p.y) * T.probe };
          const d1 = glide(p, mid); moves.push({ t, t0: time, t1: time + d1, from: p, to: mid, kind: 'probe', near: s.near });
          fx.push({ t: time, at: t, kind: 'probe', near: s.near, mark: s.to });
          time += d1;
          moves.push({ t, t0: time, t1: time + T.wobble * k, from: mid, to: mid, kind: 'wobble', near: s.near }); time += T.wobble * k;
          p = mid;
          if (s.near !== s.to) nearKinds.add(kindOf(s.near)); else holds++;
        }
        const isBye = s.to === 'goodbye';
        const seed = (book.id * 2654435761 + t * 97) >>> 0;
        // the opening wander also comes before many answering sittings (about 45%), so it does not announce a silent one
        const opening = s === tracks[tk][0] && !s.near && (isBye ? tracks[tk].length === 1 : mode !== 'midnight' && (seed >>> 10) % 100 < 45);
        if (opening) {
          const u = (seed % 1000) / 1000, w = { x: -300 + u * 600, y: 60 };
          const d0 = glide(p, w); moves.push({ t, t0: time, t1: time + d0, from: p, to: w, kind: 'wander' }); time += d0; p = w;
        }
        const d = glide(p, target, isBye ? T.byeMin : 0);
        moves.push({ t, t0: time, t1: time + d, from: p, to: target, kind: s.near ? 'veer' : 'glide', mark: s.to });
        if (isBye && t === 0) approach = d / k;
        time += d; p = target;
        fx.push({ t: time, at: t, kind: 'land', mark: s.to, x: s.x, near: s.near });
        const base = { at: t, text: s.text, prev: prevText, x: s.x, mark: s.to };
        if (s.to === 'no') { nearKinds.add('rub'); fx.push(Object.assign({ t: time, kind: 'rub' }, base)); time += T.rub * k; }
        else if (s.to === 'yes') { fx.push(Object.assign({ t: time, kind: 'yes' }, base)); time += T.yes * k; }
        else if (s.to === 'seal') { fx.push(Object.assign({ t: time, kind: 'seal' }, base)); time += T.seal * k; }
        else if (isBye) { fx.push(Object.assign({ t: time, kind: 'goodbye' }, base)); time += T.candles * k; }
        else { fx.push(Object.assign({ t: time, kind: 'write' }, base)); time += T.dwell * k; }
        prevText = s.text;
      }
      ends.push(time);
    }
    const total = Math.max(0, ...ends);
    fx.sort((a, b) => a.t - b.t || (a.kind === 'land' ? -1 : b.kind === 'land' ? 1 : 0));
    return { moves, fx, total, approach, near: [...nearKinds], holds, drifts, landed, win, marks: M, tracks: Object.keys(tracks).length };
  }
  // planchette position of track t at time s (eased glides; a wobble trembles in place)
  function at(tl, t, s) {
    let p = tl.marks.rest[t] || tl.marks.rest[0];
    for (const m of tl.moves) {
      if (m.t !== t) continue;
      if (s >= m.t1) { p = m.to; continue; }
      if (s >= m.t0) {
        const u = (s - m.t0) / Math.max(1e-6, m.t1 - m.t0), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        if (m.kind === 'wobble') return { x: m.from.x + Math.sin(u * Math.PI * 5) * 12 * (1 - u), y: m.from.y + Math.cos(u * Math.PI * 4) * 5, moving: true, wobble: true, near: m.near };
        return { x: m.from.x + (m.to.x - m.from.x) * e, y: m.from.y + (m.to.y - m.from.y) * e, moving: true, dx: m.to.x - m.from.x, dy: m.to.y - m.from.y, u, kind: m.kind, near: m.near };
      }
      break;
    }
    return { x: p.x, y: p.y, moving: false };
  }
  const API = { BOARD, SLATE, DIGITS, REST_Y, marks, build, at, T };
  root.Zaman = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
