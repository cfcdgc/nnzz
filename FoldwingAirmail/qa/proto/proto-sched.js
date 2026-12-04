/* Foldwing Airmail - round timeline (shared by the grey-box prototype and the Node duration check).
   schedule(book) -> { letters: [{ i, t0, tRelease, tFlight, tApproach, tResult, tDone, e }], dur, approachLead }
   Times in seconds at speed 1 (turbo divides by TURBO). tApproach = the moment the outcome becomes readable on screen
   (wobble between two cubbies / the plane starts to drop / it climbs to the skylight); tResult = the moment it is settled. */
(function (root) {
  'use strict';
  const T = {
    gap: 0.40, expressGap: 0.08, release: 0.25,
    flight: { dart: 1.15, glider: 1.45, stunt: 1.55, express: 1.3 }, loop: 0.2,
    land: { wobble: 0.55, enter: 0.15, stamp: 0.45 },
    miss: { frameWobble: 0.35, frameFall: 0.55, fallFrac: 0.62, fall: 0.6 },
    air: { climb: 0.45, wait: 0.3, pigeon: 1.1, stamp: 0.6 },
    settle: 0.25, TURBO: 2.2, SKIP: 4,
  };
  function schedule(book) {
    const fly = book.events.find(e => e.type === 'fly');
    const out = [];
    let dur = 0;
    for (const e of book.events) {
      if (e.type !== 'letter') continue;
      const t0 = e.i * (fly.express ? T.expressGap : T.gap);
      const tRelease = t0 + T.release;
      const full = T.flight[e.fold] + (e.loop ? T.loop : 0);
      const L = { i: e.i, e, t0, tRelease, full };
      if (e.end === 'land') {
        L.tFlight = tRelease + full; L.tApproach = L.tFlight; L.tResult = L.tFlight + T.land.wobble + T.land.enter;
        L.tDone = L.tResult + T.land.stamp;
      } else if (e.end === 'airmail') {
        L.tFlight = tRelease + full * 0.8; L.tApproach = L.tFlight - 0.5; L.tExit = L.tFlight + T.air.climb;
        L.tPigeon = L.tExit + T.air.wait; L.tResult = L.tPigeon + T.air.pigeon; L.tDone = L.tResult + T.air.stamp;
      } else if (e.where === 'frame') {
        L.tFlight = tRelease + full; L.tApproach = L.tFlight; L.tBonk = L.tFlight + T.miss.frameWobble;
        L.tResult = L.tBonk + T.miss.frameFall; L.tDone = L.tResult + 0.1;
      } else {                                   // floor / basket: loses lift part way, drops
        L.tFlight = tRelease + full * T.miss.fallFrac; L.tApproach = L.tFlight; L.tResult = L.tFlight + T.miss.fall; L.tDone = L.tResult + 0.1;
      }
      out.push(L); dur = Math.max(dur, L.tDone);
    }
    dur += T.settle;
    const approachLead = Math.min(...out.map(L => L.tResult - L.tApproach));
    return { letters: out, dur, approachLead };
  }
  const API = { T, schedule };
  root.Sched = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
