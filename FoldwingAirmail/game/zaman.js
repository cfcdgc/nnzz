/* Foldwing Airmail - round timeline and the flight's look (shared by the stage and the Node duration check tools/sure.js).
   schedule(book) -> { letters: [{ i, t0, tRelease, tFlight, tApproach, tResult, tDone, e, look }], dur, approachLead, wind }
   Times in seconds at speed 1. tApproach = the moment the outcome becomes readable on screen (wobble between two cubbies / the
   plane starts to drop / it climbs to the skylight); tResult = the moment it is settled.
   LOOK (chef's note 3, 4 Dec): every flight gets a path style, the book's fan gust and chandelier graze become a push from the fan and
   a ricochet off the chandelier, and now and then a round gets a WIND moment (a draught through the hall). All of it is picked from
   the book itself (a hash of the round id and the letter's own fields), so a replay looks the same, and none of it can change a
   result: the cubby, the miss and the skylight are already in the book when the plane leaves the tray. */
(function (root) {
  'use strict';
  const T = {
    gap: 0.40, expressGap: 0.08, release: 0.25,
    flight: { dart: 1.15, glider: 1.45, stunt: 1.55, express: 1.3 }, loop: 0.2,
    land: { wobble: 0.55, enter: 0.15, stamp: 0.45 },
    miss: { frameWobble: 0.35, frameFall: 0.55, fallFrac: 0.62, fall: 0.6 },
    air: { climb: 0.45, wait: 0.3, pigeon: 1.1, stamp: 0.6 },
    settle: 0.25, TURBO: 2.2, SKIP: 4,
    wind: 0.5,                                   // a WIND round: the draught blows through before the first plane leaves
  };
  // path styles per fold (weights): arc, wave (S-curve), climb (up high then down), low (skims the floor), hook (swings wide right)
  const STYLE = ['arc', 'wave', 'climb', 'low', 'hook'];
  const STYLE_W = { dart: [3, 2, 1, 3, 1], glider: [3, 3, 3, 1, 2], stunt: [2, 3, 2, 1, 3], express: [3, 2, 2, 1, 2] };
  const WIND_ONE_IN = 22;
  function hash(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const u01 = s => hash(s) / 4294967296;
  function pickW(x, w) { let s = 0; for (const v of w) s += v; let t = x * s; for (let i = 0; i < w.length; i++) { t -= w[i]; if (t < 0) return i; } return w.length - 1; }
  function lookOf(book, e) {
    const key = 'fw:' + book.id + ':' + e.i + ':' + e.r + ':' + e.c + ':' + e.where;
    const style = STYLE[pickW(u01(key + ':s'), STYLE_W[e.fold] || STYLE_W.glider)];
    return { style, side: u01(key + ':d') < 0.5 ? -1 : 1, bend: 0.6 + 0.8 * u01(key + ':b'),
      fan: e.gust !== 0, chandelier: !!e.graze, spin: u01(key + ':r') };
  }
  function schedule(book) {
    const fly = book.events.find(e => e.type === 'fly');
    const out = [];
    const wind = !fly.express && u01('fw:wind:' + book.id) < 1 / WIND_ONE_IN;
    const lead = wind ? T.wind : 0;
    let dur = 0;
    for (const e of book.events) {
      if (e.type !== 'letter') continue;
      const t0 = lead + e.i * (fly.express ? T.expressGap : T.gap);
      const tRelease = t0 + T.release;
      const full = T.flight[e.fold] + (e.loop ? T.loop : 0);
      const L = { i: e.i, e, t0, tRelease, full, look: lookOf(book, e) };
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
    return { letters: out, dur, approachLead, wind };
  }
  const API = { T, STYLE, schedule, lookOf, hash };
  root.Zaman = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
