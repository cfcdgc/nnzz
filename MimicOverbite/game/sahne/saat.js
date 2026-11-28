/* Sahne.saat — the shared stage clock (PixiJS-independent). Every other kits/sahne module builds on this file.
   Two clocks, both follow REAL elapsed time (never frame counts):
     game clock    : round animation; scaled by speed (turbo), slam (x8) and skip (x50)
     ambient clock : idle life (breathing, background); real time, dt clamped to 50 ms per tick
   ?clock=manual stops both; tests call Sahne.step(ms) to advance and render one frame.
   A timer keeps the clocks going when no frames arrive (hidden tab), so a round always finishes. */
(function (root) {
  'use strict';
  const S = root.Sahne = root.Sahne || {};
  const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams('');
  const MANUAL = Q.get('clock') === 'manual';
  let gnow = 0, anow = 0, speed = 1, slamOn = false, skipping = false, render = null, started = false;
  const gjobs = new Set(), ajobs = new Set();

  function tick(ms) {
    anow += ms;
    const a = Math.min(ms, 50);
    for (const j of [...ajobs]) { try { j(a, anow); } catch (e) { ajobs.delete(j); console.error(e); } }
    const g = ms * speed * (slamOn ? 8 : 1) * (skipping ? 50 : 1);
    gnow += g;
    for (const j of [...gjobs]) { try { j(g, gnow); } catch (e) { gjobs.delete(j); console.error(e); } }   // a broken job never stalls the clock
  }

  const c1 = 1.70158, c3 = c1 + 1;
  const ease = {
    lin: t => t,
    in: t => t * t * t, out: t => 1 - (1 - t) ** 3, inOut: t => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
    quadIn: t => t * t, quadOut: t => 1 - (1 - t) * (1 - t), sine: t => 0.5 - 0.5 * Math.cos(Math.PI * t),
    back: t => 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2,            // overshoot at the end
    backIn: t => c3 * t * t * t - c1 * t * t,                        // anticipation at the start
    elastic: t => (t === 0 || t === 1 ? t : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1),
    bounce: t => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375; return n * (t -= 2.625 / d) * t + .984375; },
    there: t => Math.sin(Math.PI * t),                               // 0 -> 1 -> 0
    step: n => t => Math.floor(t * n) / n,
  };

  /* tween(seconds, fn(eased, raw), ease, {ambient}) -> Promise. fn is called once at k=0 and once at k=1 for certain. */
  function tween(sec, fn, e, o) {
    e = e || ease.out; const amb = o && o.ambient, jobs = amb ? ajobs : gjobs;
    return new Promise(res => {
      const t0 = amb ? anow : gnow, ms = Math.max(1, sec * 1000);
      const j = () => { const k = Math.min(1, ((amb ? anow : gnow) - t0) / ms); fn(e(k), k); if (k >= 1) { jobs.delete(j); res(); } };
      jobs.add(j); j();
    });
  }
  const wait = (sec, o) => new Promise(res => { const amb = o && o.ambient, jobs = amb ? ajobs : gjobs, end = (amb ? anow : gnow) + sec * 1000; const j = () => { if ((amb ? anow : gnow) >= end) { jobs.delete(j); res(); } }; jobs.add(j); });
  /* every(fn(dtMs, nowMs), {ambient}) -> stop(): a per-tick job (ambient by default: idle life never speeds up with turbo). */
  function every(fn, o) { const jobs = o && o.ambient === false ? gjobs : ajobs; jobs.add(fn); return () => jobs.delete(fn); }

  function start(renderFn) {
    render = renderFn || render;
    if (started || MANUAL) return; started = true;
    let last = performance.now(), lastTick = last;
    const frame = t => { const ms = Math.min(1000, Math.max(0, t - last)); last = t; lastTick = t; tick(ms); if (render) render(); requestAnimationFrame(frame); };
    requestAnimationFrame(frame);
    setInterval(() => { const t = performance.now(); if (t - lastTick > 400) { const ms = Math.min(1000, t - last); last = t; tick(ms); } }, 250);
  }

  S.MANUAL = MANUAL; S.ease = ease; S.tween = tween; S.wait = wait; S.every = every;
  S.saat = {
    start,
    get game() { return gnow; }, get ambient() { return anow; },
    get speed() { return speed; }, setSpeed(k) { speed = k; },
    get slamming() { return slamOn; }, slam(on) { slamOn = on !== false; },
    get skipping() { return skipping; }, skip(on) { skipping = on !== false; },
    tick,
  };
  /* tests: advance both clocks by ms (in <= 50 ms slices so eased motion is sampled like real frames), then render once */
  S.step = function (ms) { let left = ms; while (left > 0) { const d = Math.min(50, left); tick(d); left -= d; } if (render) render(); };
})(typeof window !== 'undefined' ? window : globalThis);
