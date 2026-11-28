/* Ses — the studio kit's shared WebAudio engine (kits/ses/ses.js, 25 Nov 2026). One standalone file, no library.
   Generalised from UndertakersToll/game/audio.js (takes, caps, loops, music, duck) and BunsGame/oyun4/game/audio.js
   (code-made room, body under the wins). Brand independent: both brands copy it as game/ses/ses.js and never edit it.
   Manifest schema, production recipe and the audit gate: kits/ses/README.md.

   Ses.kur(opts) / Ses.init(opts)        opts { packs: [{ base: 'assets/kit/ses/' }, { base: 'assets/ses/' }], key: 'game-slug',
                                           brand: 'aw' | 'buns', room: {...}, context: AudioContext (tests, offline render) }
                                         A pack is a folder with manifest.json + files; later packs override earlier ones
                                         (brand UI set first, the game's own set second). A pack may carry its manifest and
                                         files inline: { base, manifest: {...}, files: { 'tik_1.mp3': base64 | ArrayBuffer } }.
                                         Nothing is awaited by the game: the first load is the priority-1 events only.
   Ses.hazir / Ses.ready                 Promise<boolean>: the manifests are read (false: none could be). Never rejects.
   Ses.ilk / Ses.first                   Promise: the priority-1 files are fetched (what the loader may wait for; it is small).
   Ses.cal(name, opts) -> handle         opts { vol = 1, semis = 0, rate = 1, pan = 0 (-1..1), delay = 0 (s), dur (loop events:
     = Ses.play                          seconds), tier (0..4: how big the win is; scales the body), step (series events: which
                                         rung), body (0..1.6, overrides the event's), send (room send, overrides) }
                                         handle { name, take (1-based; 0 = nothing played), rate, vol, when, stop(fade) }
                                         The stage hook:  Sahne.sfx = Ses.cal  (also Ses.cal.loop / Ses.cal.stop / Ses.cal.play).
   Ses.dongu(name, opts) / Ses.loop      one loop per name; handle.stop(fade), handle.set({ vol, semis, rate }, seconds)
   Ses.dur(name, fade) / Ses.stop        every voice and the loop of that name
   Ses.ortam(name | null, fade)          the ambience bed: one at a time, cross-faded     (= Ses.ambience)
   Ses.muzik(layer, fade) / Ses.music    'base' | 'bonus' | 'hidden' ('gizli') | null; gapless loop between the manifest's loop
                                         points, cross-fade (default 1.2 s); a missing layer falls back by its "alias"
   Ses.kis(seconds, k) / Ses.duck        takes k (0..1) off the music (half of it off the ambience) for `seconds`; events with
                                         "duck" (role big by default) do it by themselves
   Ses.sayim(name, opts) / Ses.counter   a rising series for count-up ticks: c.tik(vol) plays the next rung, c.bitir() resets.
                                         Events with "series" in the manifest also climb by themselves when called in a row.
   Ses.sustur(on) / Ses.hush             skip hook: while on, nothing but role ui plays; running stage voices fade out.
                                         Also on by itself while Sahne.saat.skipping is true.
   Ses.turbo(on)                         turbo hook: events marked "turbo": false are dropped, reel/land gaps widen.
                                         Also on by itself while Sahne.saat.speed > 1.5 or Sahne.saat.slamming.
   Ses.isit(names) / Ses.warm            fetch + decode these events (or 'music:bonus') now, before they are needed
   Ses.seviye({ sfx, music }) / Ses.setVolume     0..1 each, kept in localStorage      Ses.sessiz(bool) / Ses.setMuted  (kept)
   Ses.getVolume(), Ses.isMuted(), Ses.kilitAc() / Ses.unlock(), Ses._debug()

   Takes         shuffled bag per event: every take plays once before any repeats, and the first of a new bag is never the
                 take that just played. Each play drifts: pitch +-3..6 % (role), level +-1.5 dB; tonal and series events never.
   Limits        per event: cap (voices at once) and gap (least seconds between two starts), cool (cooldown); per group; overall.
   Buses         ui, sfx, big, ambience, music -> mix -> safety limiter -> master. One code-made room (convolver); every role
                 sends its own share; the brand sets how wet and how dark the room is (BRAND_ROOM, or manifest "room").
   Body          wins get a synthesised low layer under the take: a 90 -> 60 Hz thump and a 290 -> 170 Hz overtone a phone
                 speaker can still play (as much energy as the thump), sized by the event's "body" and the call's tier;
                 big ones add a low rumble. Bursts do not stack: 70 ms apart at least, one rumble at a time.
   Lazy          priority 1 is fetched at once and decoded on the first gesture; priority 2 is fetched after it and decoded in
                 small idle steps; priority 3+ is fetched last and decoded on first need or by Ses.isit().
   Never         no call throws; a missing manifest, file or undecoded take is silence. Sounds asked for while the tab is
                 hidden are dropped; the context is suspended while hidden. ?mute=1 starts muted and fetches nothing.
   Tests only    opts.take (1-based) plays that take with no cooldown/gap, opts.exact turns the drift off.            */
(function (root) {
  'use strict';
  const doc = root.document;
  const ROLES = {
    ui:         { bus: 'ui',       pitch: 0.03, spreadDb: 1.0, cap: 2, gap: 0.03, cool: 0,   prio: 3, send: 0.03, body: 0,    late: 0.12 },
    reel:       { bus: 'sfx',      pitch: 0.04, spreadDb: 1.5, cap: 3, gap: 0.03, cool: 0,   prio: 1, send: 0.08, body: 0,    late: 0.12 },
    land:       { bus: 'sfx',      pitch: 0.05, spreadDb: 1.5, cap: 4, gap: 0.02, cool: 0,   prio: 1, send: 0.14, body: 0,    late: 0.12 },
    win:        { bus: 'sfx',      pitch: 0.04, spreadDb: 1.5, cap: 3, gap: 0.04, cool: 0,   prio: 2, send: 0.32, body: 0.3,  late: 0.15 },
    multiplier: { bus: 'sfx',      pitch: 0.03, spreadDb: 1.0, cap: 3, gap: 0.04, cool: 0,   prio: 2, send: 0.28, body: 0.35, late: 0.15 },
    big:        { bus: 'big',      pitch: 0,    spreadDb: 0,   cap: 1, gap: 0.2,  cool: 0.5, prio: 4, send: 0.42, body: 0.85, late: 0.5, duck: [2, 0.6] },
    voice:      { bus: 'sfx',      pitch: 0.03, spreadDb: 1.0, cap: 1, gap: 0.1,  cool: 0.4, prio: 3, send: 0.22, body: 0,    late: 0.3, group: 'voice' },
    ambience:   { bus: 'ambience', pitch: 0,    spreadDb: 0,   cap: 1, gap: 0,    cool: 0,   prio: 0, send: 0.05, body: 0,    late: 2 },
    music:      { bus: 'music',    pitch: 0,    spreadDb: 0,   cap: 1, gap: 0,    cool: 0,   prio: 5, send: 0,    body: 0,    late: 2 },
  };
  // the brand's room: AW a dark stone hall (long, dark, wet); Buns a small padded room (short, bright, drier)
  const BRAND_ROOM = {
    aw:   { secs: 2.4, dark: 3400, lowcut: 140, level: 0.9,  sendScale: 1.0,  musicSend: 0.08, low: [180, 3], high: [7000, -2] },
    buns: { secs: 0.9, dark: 6500, lowcut: 200, level: 0.75, sendScale: 0.6,  musicSend: 0.04, low: [200, 2], high: [9000, -1] },
    none: { secs: 1.5, dark: 4500, lowcut: 160, level: 0.85, sendScale: 0.8,  musicSend: 0.06, low: [180, 2], high: [8000, -1] },
  };
  const DEF_MIX = { sfx: 0.8, music: 0.5, maxVoices: 24, buses: { ui: 1, sfx: 1, big: 1, ambience: 0.6, music: 0.55 } };
  const BUSES = ['ui', 'sfx', 'big', 'ambience', 'music'];
  const TIER = [0.6, 1, 1.5, 2.1, 2.8];                 // win tier 0..4 -> how much bigger the body is
  const LIM = { threshold: -3, knee: 0, ratio: 20, attack: 0.002, release: 0.15 };
  const POST = Math.pow(10, 0.6 * LIM.threshold * (1 - 1 / LIM.ratio) / 20);   // takes off the compressor's own make-up gain
  const MIME = { webm: 'audio/webm; codecs="opus"', ogg: 'audio/ogg; codecs="opus"', mp3: 'audio/mpeg', m4a: 'audio/mp4; codecs="mp4a.40.2"', wav: 'audio/wav' };
  const FETCHES = 4, DECODES = 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
  const later = (fn, ms) => { try { return root.setTimeout(fn, ms); } catch (e) { return 0; } };

  let ctx = null, N = null, offline = false, givenCtx = null;
  let ok = false, inited = false, armed = false, gesture = false;
  let mix = JSON.parse(JSON.stringify(DEF_MIX)), room = Object.assign({}, BRAND_ROOM.none), brand = 'none', groups = {};
  const vol = { sfx: DEF_MIX.sfx, music: DEF_MIX.music };
  let muted = false, volTouched = false, waking = 0, hold = false, hushOn = false, turboOn = false;
  let STORE = null;
  const EV = {}, MUS = {};
  let order = [];
  const live = [];                         // one-shot voices, oldest first
  const loops = {};                        // name -> loop record
  const ducks = [];
  const mus = { want: null, fade: 1.2, cur: null, token: 0 };
  let amb = null;
  let fetching = 0, decoding = 0, idleTimer = 0, noise = null;
  const fetchQ = [], decodeQ = [], lazyQ = [];
  let readyDone, firstDone, firstLeft = 0, firstOpen = true;
  const ready = new Promise(res => { readyDone = res; });
  const first = new Promise(res => { firstDone = res; });

  const dead = name => ({ name: name || null, take: 0, rate: 1, vol: 0, when: 0, stop() {}, set() {} });
  const now = () => (ctx ? ctx.currentTime : 0);
  const clock = () => Date.now();
  const running = () => !!ctx && (offline || (!(doc && doc.hidden) && (ctx.state === 'running' || clock() < waking)));
  const saat = () => (root.Sahne && root.Sahne.saat) || null;
  const hushed = () => { const s = saat(); return hushOn || !!(s && s.skipping); };
  const fast = () => { const s = saat(); return turboOn || !!(s && (s.slamming || s.speed > 1.5)); };

  function store(k, v) { try { if (STORE) root.localStorage.setItem(STORE[k], String(v)); } catch (e) { /* private window: not kept */ } }
  function restore(key) {
    STORE = { sfx: key + '.sfxVol', music: key + '.musicVol', muted: key + '.muted' };
    try {                                                              // the player's last setting wins over the manifest's mix
      const ls = root.localStorage, a = parseFloat(ls.getItem(STORE.sfx)), b = parseFloat(ls.getItem(STORE.music));
      if (a >= 0 && a <= 1) { vol.sfx = a; volTouched = true; }
      if (b >= 0 && b <= 1) { vol.music = b; volTouched = true; }
      muted = ls.getItem(STORE.muted) === '1';
    } catch (e) { /* no storage: defaults */ }
    // ?mute=1 (tests, films): muted for this page, nothing stored, no audio fetched until setMuted(false)
    try { if (/[?&]mute=(1|true)\b/.test(String(root.location && root.location.search))) { muted = true; hold = true; } } catch (e) { /* no location */ }
  }

  // ---------------------------------------------------------------- loading
  function b64(s) { const bin = root.atob(String(s).replace(/^data:[^,]*,/, '')), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a.buffer; }
  function getBytes(pack, file) {
    try {
      if (pack.files) { const d = pack.files[file]; return Promise.resolve(d ? (typeof d === 'string' ? b64(d) : d.slice(0)) : null); }
      if (!root.fetch) return Promise.resolve(null);
      return root.fetch(pack.base + file).then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
    } catch (e) { return Promise.resolve(null); }
  }
  function getManifest(pack) {
    try {
      if (pack.manifest && typeof pack.manifest === 'object') return Promise.resolve(pack.manifest);
      if (!root.fetch) return Promise.resolve(null);
      return root.fetch(pack.base + (typeof pack.manifest === 'string' ? pack.manifest : 'manifest.json'), { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).catch(() => null);
    } catch (e) { return Promise.resolve(null); }
  }
  // the formats a pack ships, best first, kept to those this browser says it can play (decode failure falls to the next)
  function usableFormats(list) {
    const all = Array.isArray(list) && list.length ? list.slice() : [];
    if (!all.length) return [''];
    let probe = null;
    try { probe = doc && doc.createElement ? doc.createElement('audio') : null; } catch (e) { probe = null; }
    if (!probe || !probe.canPlayType) return all;
    const can = all.filter(f => !MIME[f] || probe.canPlayType(MIME[f]) !== '');
    return can.length ? can : all;
  }
  const fileOf = (rec, k) => { const f = rec.files[k], x = rec.fmts[rec.fi[k]]; return /\.[a-z0-9]{2,4}$/i.test(f) || !x ? f : f + '.' + x; };
  function decode(bytes) {
    return new Promise(res => {
      try { const p = ctx.decodeAudioData(bytes, b => res(b), () => res(null)); if (p && p.then) p.then(res, () => res(null)); }
      catch (e) { res(null); }
    });
  }
  function adopt(pack, m) {
    if (m.brand && BRAND_ROOM[m.brand] && brand === 'none') { brand = m.brand; room = Object.assign({}, BRAND_ROOM[brand], room.own || {}); }
    if (m.room) room = Object.assign(room, m.room);
    if (m.mix) { const b = Object.assign({}, mix.buses, m.mix.buses || {}); mix = Object.assign(mix, m.mix, { buses: b }); }
    for (const g in (m.groups || {})) groups[g] = Object.assign({ cap: 1, fade: 0.06 }, m.groups[g]);
    const roles = m.roles || {}, fmts = usableFormats(m.formats);
    let i = Object.keys(EV).length;
    for (const name in (m.events || {})) {
      const e = m.events[name], r = Object.assign({}, ROLES[e.role] || ROLES.win, roles[e.role] || {}), files = Array.isArray(e.files) ? e.files : [];
      const pick = k => (has(e, k) ? e[k] : r[k]);
      const tonal = !!e.tonal || !!e.series;
      EV[name] = {
        name, role: e.role, bus: BUSES.includes(r.bus) ? r.bus : 'sfx', tonal, files, n: files.length, pack, fmts, loop: Array.isArray(e.loop) ? e.loop : null,
        alias: e.alias || null, vol: num(e.vol, 1), cap: Math.max(1, num(pick('cap'), 3)), gap: num(pick('gap'), 0.02), cool: num(pick('cool'), 0),
        prio: num(pick('prio'), 2), group: pick('group') || null, pitch: tonal ? 0 : clamp(num(pick('pitch'), 0.04), 0, 0.12), spreadDb: num(pick('spreadDb'), tonal ? 0.5 : 1.5),
        send: num(pick('send'), 0.1), body: num(pick('body'), 0), late: num(pick('late'), 0.15), duck: Array.isArray(pick('duck')) ? pick('duck') : null,
        turbo: e.turbo !== false, series: e.series ? Object.assign({ step: 1, max: 12, reset: 0.7, scale: null }, e.series) : null, sn: -1, sAt: -1e9,
        p: num(e.p, 2), idx: i++, bag: [], last: -1, lastRate: 1, times: [], coolUntil: 0,
        buf: files.map(() => null), bytes: files.map(() => null), st: files.map(() => 0), fi: files.map(() => 0),   // st: 0 new, 1 fetching, 2 bytes, 3 decoding, 4 ready, -1 gone
        waiters: files.map(() => []), wanted: files.map(() => false),
      };
    }
    for (const t in (m.music || {})) {
      const v = m.music[t];
      MUS[t] = { name: t, alias: v.alias || null, files: v.file ? [v.file] : [], fmts, fi: [0], pack, loop: Array.isArray(v.loop) ? v.loop : null, gain: num(v.gain, 1), bytes: null, buf: null, pending: null, decoding: null };
    }
  }
  function settle() {
    order = Object.keys(EV).sort((a, b) => EV[a].p - EV[b].p || EV[a].idx - EV[b].idx);
    if (!volTouched) { vol.sfx = num(mix.sfx, vol.sfx); vol.music = num(mix.music, vol.music); }
    applyVolume();
    fetchQ.length = 0; firstLeft = 0;
    for (const name of order) for (let k = 0; k < EV[name].n; k++) if (EV[name].st[k] === 0) { fetchQ.push([name, k]); if (EV[name].p <= 1) firstLeft++; }
    if (!firstLeft) closeFirst();
    pump();
  }
  function closeFirst() { if (firstOpen) { firstOpen = false; firstDone(true); } }
  function pump() {
    if (hold) return;
    while (fetching < FETCHES && fetchQ.length) {
      const job = fetchQ.shift(), e = EV[job[0]], k = job[1];
      if (!e || e.st[k] !== 0) continue;
      e.st[k] = 1; fetching++;
      getBytes(e.pack, fileOf(e, k)).then(b => {
        fetching--;
        if (e.p <= 1 && firstOpen && e.fi[k] === 0 && --firstLeft <= 0) closeFirst();
        if (b) { e.bytes[k] = b; e.st[k] = 2; if (ctx) queueDecode(e, k); }
        else if (e.fi[k] + 1 < e.fmts.length) { e.fi[k]++; e.st[k] = 0; fetchQ.unshift([e.name, k]); }
        else { e.st[k] = -1; flush(e, k); }
        pump();
      });
    }
    while (ctx && decoding < DECODES && decodeQ.length) {
      const job = decodeQ.shift(), e = EV[job[0]], k = job[1];
      if (!e || e.st[k] !== 2) continue;
      e.st[k] = 3; decoding++;
      const bytes = e.bytes[k]; e.bytes[k] = null;
      decode(bytes).then(buf => {
        decoding--;
        if (buf) { e.buf[k] = buf; e.st[k] = 4; flush(e, k); }
        else if (e.fi[k] + 1 < e.fmts.length) { e.fi[k]++; e.st[k] = 0; fetchQ.unshift([e.name, k]); }   // this browser cannot decode the format: the next one
        else { e.st[k] = -1; flush(e, k); }
        pump();
      });
    }
    if (ctx && !decodeQ.length && !decoding && lazyQ.length && !idleTimer) idleTimer = later(() => { idleTimer = 0; const j = lazyQ.shift(); if (j) { decodeQ.push(j); pump(); } }, 60);
  }
  // priority 1 (and anything a caller waits for) decodes at once; priority 2 in idle steps; the rest on first need
  function queueDecode(e, k) {
    if (e.st[k] !== 2) return;
    if (e.p <= 1 || e.wanted[k]) decodeQ.push([e.name, k]);
    else if (e.p === 2) lazyQ.push([e.name, k]);
  }
  function flush(e, k) {
    const w = e.waiters[k]; e.waiters[k] = [];
    for (const f of w) { try { f(e.buf[k]); } catch (err) { /* a late start that failed is silence */ } }
    if (e.st[k] === 4) kickLoops();
  }
  function want(e, k, cb) {
    if (e.st[k] === 4) return cb && cb(e.buf[k]);
    if (e.st[k] === -1) return cb && cb(null);
    if (cb) e.waiters[k].push(cb);
    e.wanted[k] = true;
    if (e.st[k] === 0) { fetchQ.unshift([e.name, k]); }
    else if (e.st[k] === 2 && ctx) decodeQ.unshift([e.name, k]);
    pump();
  }
  function warm(names) {
    try {
      for (const n of [].concat(names || [])) {
        if (/^music:/.test(n)) { const t = trackOf(n.slice(6)); if (t) (ctx ? musicBuffer(t) : musicBytes(t)); continue; }
        const r = resolve(n); if (r) for (let k = 0; k < r.e.n; k++) want(r.e, k, null);
      }
    } catch (e) { /* silent */ }
  }

  // ---------------------------------------------------------------- context, buses, room
  // a stereo impulse made in code: decaying noise that darkens as it dies, plus a few early reflections
  function impulse(c, secs) {
    const sr = c.sampleRate, n = Math.max(64, Math.floor(sr * secs)), b = c.createBuffer(2, n, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let lp = 0;
      for (let i = 0; i < n; i++) {
        const t = i / sr, env = Math.pow(1 - i / n, 2.2) * Math.exp(-t * 3.2 / secs), k = 0.25 + 0.7 * Math.exp(-t * 6 / secs);
        lp += k * ((Math.random() * 2 - 1) - lp); d[i] = lp * env * (t < 0.012 ? t / 0.012 : 1);
      }
      for (let r = 0; r < 7; r++) { const i = Math.floor(sr * (0.011 + r * 0.013 + ch * 0.004 + Math.random() * 0.006)); if (i < n) d[i] += (Math.random() < 0.5 ? -1 : 1) * 0.5 * Math.pow(0.8, r); }
    }
    return b;
  }
  function makeContext() {
    if (ctx) return true;
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!givenCtx && !AC) return false;
    try {
      ctx = givenCtx || new AC();
      offline = !!givenCtx && typeof ctx.startRendering === 'function';
      N = { mix: ctx.createGain(), post: ctx.createGain(), master: ctx.createGain(), fx: ctx.createGain(), duck: ctx.createGain(), ambDuck: ctx.createGain(), bus: {}, limiter: null, room: null, roomOut: null };
      for (const b of BUSES) { N.bus[b] = ctx.createGain(); N.bus[b].gain.value = num(mix.buses[b], 1); }
      N.fx.gain.value = vol.sfx; N.duck.gain.value = 1; N.ambDuck.gain.value = 1; N.master.gain.value = muted ? 0 : 1;
      N.music = ctx.createGain(); N.music.gain.value = vol.music;
      // sfx and big: the brand's tone (a little warmth down low, the hiss off the top); ui and ambience go straight
      let tone = N.fx;
      if (ctx.createBiquadFilter && (room.low || room.high)) {
        const lo = ctx.createBiquadFilter(), hi = ctx.createBiquadFilter();
        lo.type = 'lowshelf'; lo.frequency.value = (room.low || [180, 0])[0]; lo.gain.value = (room.low || [180, 0])[1];
        hi.type = 'highshelf'; hi.frequency.value = (room.high || [8000, 0])[0]; hi.gain.value = (room.high || [8000, 0])[1];
        lo.connect(hi); hi.connect(N.fx); tone = lo;
      }
      N.bus.sfx.connect(tone); N.bus.big.connect(tone); N.bus.ui.connect(N.fx);
      N.bus.ambience.connect(N.ambDuck); N.ambDuck.connect(N.fx);
      N.fx.connect(N.mix);
      N.bus.music.connect(N.duck); N.duck.connect(N.music); N.music.connect(N.mix);
      if (ctx.createConvolver && ctx.createBiquadFilter && room.level > 0) {
        try {
          N.room = ctx.createGain(); N.room.gain.value = 1;
          const cv = ctx.createConvolver(), dark = ctx.createBiquadFilter(), low = ctx.createBiquadFilter(), out = N.roomOut = ctx.createGain();
          cv.buffer = impulse(ctx, room.secs); dark.type = 'lowpass'; dark.frequency.value = room.dark; low.type = 'highpass'; low.frequency.value = room.lowcut;
          out.gain.value = room.level * vol.sfx;
          N.room.connect(cv); cv.connect(dark); dark.connect(low); low.connect(out); out.connect(N.mix);
          if (room.musicSend > 0) { const ms = ctx.createGain(); ms.gain.value = room.musicSend; N.music.connect(ms); ms.connect(N.room); }
        } catch (e) { N.room = null; }
      }
      if (ctx.createDynamicsCompressor) {
        const c = N.limiter = ctx.createDynamicsCompressor();
        c.threshold.value = LIM.threshold; c.knee.value = LIM.knee; c.ratio.value = LIM.ratio; c.attack.value = LIM.attack; c.release.value = LIM.release;
        N.post.gain.value = POST; N.mix.connect(c); c.connect(N.post);
      } else { N.post.gain.value = 1; N.mix.connect(N.post); }
      N.post.connect(N.master); N.master.connect(ctx.destination);
      if (!offline) ctx.onstatechange = () => { if (ctx.state === 'running') { kick(); disarm(); } else arm(); };
    } catch (e) { ctx = null; N = null; return false; }
    for (const name of order) { const e = EV[name]; for (let k = 0; k < e.n; k++) queueDecode(e, k); }
    pump();
    return true;
  }
  function resume() { if (!ctx || offline) return; try { if (ctx.state !== 'running' && !(doc && doc.hidden)) { waking = clock() + 600; const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } } catch (e) { /* waits for the next gesture */ } }
  function onGesture() { gesture = true; if (makeContext()) { resume(); kick(); if (ctx.state === 'running') disarm(); } }
  const GEST = ['pointerdown', 'pointerup', 'touchend', 'mousedown', 'keydown', 'click'];
  function arm() { if (armed || !root.addEventListener) return; armed = true; for (const t of GEST) root.addEventListener(t, onGesture, true); }
  function disarm() { if (!armed) return; armed = false; for (const t of GEST) root.removeEventListener(t, onGesture, true); }
  function kick() { if (!ctx) return; kickLoops(); applyMusic(); }
  function onVisibility() {
    if (!ctx || offline) return;
    try { if (doc.hidden) { const p = ctx.suspend(); if (p && p.catch) p.catch(() => {}); } else resume(); } catch (e) { /* nothing to do */ }
  }
  function init(opts) {
    if (inited) return api;
    inited = true;
    try {
      const o = opts || {};
      const packs = (Array.isArray(o.packs) && o.packs.length ? o.packs : [{ base: typeof o.base === 'string' ? o.base : 'assets/ses/' }])
        .map(p => Object.assign({}, p, { base: String(p.base || '').replace(/\/?$/, '/') }));
      restore(String(o.key || 'ses'));
      if (o.brand && BRAND_ROOM[o.brand]) { brand = o.brand; room = Object.assign({}, BRAND_ROOM[brand]); }
      if (o.room) { room = Object.assign(room, o.room); room.own = o.room; }
      if (o.context) givenCtx = o.context;
      arm();
      if (doc && doc.addEventListener) doc.addEventListener('visibilitychange', onVisibility);
      const ua = root.navigator && root.navigator.userActivation;
      Promise.all(packs.map(getManifest)).then(ms => {
        try { ms.forEach((m, i) => { if (m && m.events) { adopt(packs[i], m); ok = true; } }); if (ok) settle(); } catch (e) { ok = false; }
        if (!ok) closeFirst();
        readyDone(ok);
        if (givenCtx || (ua && ua.hasBeenActive)) onGesture();          // a given context, or the page was clicked before init() ran
        kick();
      }, () => { closeFirst(); readyDone(false); });
    } catch (e) { closeFirst(); readyDone(false); }
    return api;
  }

  // ---------------------------------------------------------------- body: the low layer under a win
  function noiseBuffer() {
    if (noise) return noise;
    const n = Math.floor(ctx.sampleRate * 2.6); noise = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return noise;
  }
  // Measured in a real browser (test/tarayici-test.js): the overtone has to carry about as much energy as the thump, or a
  // phone speaker plays nothing of the body; and a burst of wins must not stack bodies into mud: bodies closer than 70 ms
  // are skipped, closer than 250 ms are smaller, and only one rumble runs at a time.
  let bodyAt = -1, rumbleUntil = -1;
  function body(size, when, bus) {
    if (!ctx || !N || size <= 0.02 || !ctx.createOscillator || !ctx.createBiquadFilter) return 0;
    const t = Math.max(when, ctx.currentTime);
    if (t - bodyAt < 0.07) return 0;
    if (t - bodyAt < 0.25) size *= 0.6;
    bodyAt = t;
    const out = N.bus[bus] || N.bus.sfx, len = 0.26 + size * 0.6, peak = Math.min(0.5, 0.15 + size * 0.22);
    let made = 0;
    const osc = (type, f0, f1, glide, lvl, dur) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type;
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + glide);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(lvl, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05); made++;
      o.onended = () => { try { o.disconnect(); g.disconnect(); } catch (e) { /* gone */ } };
    };
    osc('sine', 90, 60, len * 0.7, peak, len);                                          // the thump: 90 -> 60 Hz
    osc('triangle', 290, 170, len * 0.6, Math.min(0.7, peak * 1.5), len);               // what a phone speaker plays: stays inside 150-300 Hz
    const nz = (dur, f, lvl) => {
      const s = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuffer(); lp.type = 'lowpass'; lp.frequency.value = f; lp.Q.value = 0.7;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(lvl, t + Math.min(0.01, dur * 0.1)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(lp); lp.connect(g); g.connect(out); if (N.room) { const w = ctx.createGain(); w.gain.value = 0.3 * room.sendScale; g.connect(w); w.connect(N.room); }
      s.start(t, Math.random() * 0.4, dur + 0.05); made++;
      s.onended = () => { try { s.disconnect(); lp.disconnect(); g.disconnect(); } catch (e) { /* gone */ } };
    };
    nz(0.09, 320, 0.3 + size * 0.25);                                                   // the thump's attack
    if (size >= 0.75 && t >= rumbleUntil - 0.3) {                                        // the rumble under a big win, one at a time
      const dur = Math.min(2.4, 1 + size * 1.0); rumbleUntil = t + dur;
      nz(dur, 110, Math.min(0.5, 0.18 + size * 0.18));
    }
    return made;
  }

  // ---------------------------------------------------------------- one-shots
  const usable = e => !!e && e.n > 0 && e.st.some(x => x !== -1);
  function resolve(name) {
    let e = EV[name], semis = 0, v = 1, hops = 0;
    while (e && !usable(e) && e.alias && hops++ < 4) { semis += num(e.alias.semis, 0); v *= num(e.alias.vol, 1); e = EV[e.alias.of]; }
    return usable(e) ? { e, semis, v } : null;
  }
  // shuffled bag: every take once before any repeats; a new bag never opens with the take that just played
  function pickTake(e, forced) {
    if (forced >= 1 && forced <= e.n) return forced - 1;
    if (e.n === 1) return 0;
    const good = e.st.filter(s => s !== -1).length;
    for (let guard = 0; guard < 3 * e.n + 3; guard++) {
      if (!e.bag.length) {
        const b = []; for (let k = 0; k < e.n; k++) if (e.st[k] !== -1) b.push(k);
        for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)), x = b[i]; b[i] = b[j]; b[j] = x; }
        if (b.length > 1 && b[0] === e.last) { const j = 1 + Math.floor(Math.random() * (b.length - 1)), x = b[0]; b[0] = b[j]; b[j] = x; }
        e.bag = b;
        if (!b.length) return Math.max(0, e.last);
      }
      const k = e.bag.shift();
      if (e.st[k] === -1) continue;
      if (k === e.last && good > 1) { if (e.bag.length) e.bag.push(k); continue; }   // an auditioned take moved `last`: not twice in a row
      return k;
    }
    return Math.max(0, e.last);
  }
  function alive(pred) { let c = 0; for (const v of live) if (!v.dying && pred(v)) c++; return c; }
  function oldest(pred) { for (const v of live) if (!v.dying && pred(v)) return v; return null; }
  function drop(v) {
    const i = live.indexOf(v); if (i >= 0) live.splice(i, 1);
    try { v.src.onended = null; v.src.disconnect(); v.g.disconnect(); if (v.pan) v.pan.disconnect(); if (v.sg) v.sg.disconnect(); } catch (e) { /* already gone */ }
  }
  function kill(v, fade) {
    if (!v || v.dying) return; v.dying = true;
    if (v.cancel) { v.cancel(); return; }
    try {
      const t = now(), f = Math.max(0.005, fade || 0.015);
      if (v.t0 > t) { v.src.stop(t); drop(v); return; }
      v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0, t + f);
      v.src.stop(t + f + 0.01);
    } catch (e) { drop(v); }
  }
  function makeRoom(e) {
    while (alive(v => v.e === e) >= e.cap) kill(oldest(v => v.e === e), 0.015);
    const g = e.group && groups[e.group];
    if (e.group) { const cap = g ? g.cap : 1, f = g ? g.fade : 0.06; while (alive(v => v.e.group === e.group) >= cap) kill(oldest(v => v.e.group === e.group), f); }
    while (alive(() => true) >= mix.maxVoices) {
      let victim = null;
      for (const v of live) if (!v.dying && v.e.prio <= e.prio && (!victim || v.e.prio < victim.e.prio)) victim = v;
      if (!victim) return false;
      kill(victim, 0.02);
    }
    return true;
  }
  // the least gap between two starts of one event: a start that lands too close is pushed a little later, or dropped
  function slot(e, when) {
    const T = e.times, t = now(), gap = e.gap * (fast() && (e.role === 'reel' || e.role === 'land') ? 1.5 : 1);
    while (T.length && T[0] < t - 0.5) T.shift();
    if (gap <= 0) return when;
    let w = when;
    for (let i = 0; i < 6; i++) { let hit = false; for (const x of T) if (Math.abs(w - x) < gap - 1e-6) { w = x + gap; hit = true; } if (!hit) break; }
    if (w - when > 0.08) return -1;
    for (const x of T) if (Math.abs(w - x) < gap - 1e-6) return -1;
    T.push(w); T.sort((a, b) => a - b);
    return w;
  }
  function ladder(s, step) {
    const i = Math.max(0, step | 0);
    const semis = Array.isArray(s.scale) && s.scale.length ? Math.floor(i / s.scale.length) * 12 + s.scale[i % s.scale.length] : i * num(s.step, 1);
    return Math.min(num(s.max, 12), semis);
  }
  function start(e, k, buf, when, h, o) {
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = buf; src.playbackRate.value = h.rate; g.gain.value = h.vol;
    let out = g, pn = null, sg = null;
    if (o.pan && ctx.createStereoPanner) { pn = ctx.createStereoPanner(); pn.pan.value = clamp(o.pan, -1, 1); g.connect(pn); out = pn; }
    src.connect(g); out.connect(N.bus[e.bus]);
    const send = num(o.send, e.send) * room.sendScale;
    if (N.room && send > 0) { sg = ctx.createGain(); sg.gain.value = send; out.connect(sg); sg.connect(N.room); }
    const v = { e, as: h.name, src, g, pan: pn, sg, t0: when, dying: false };
    src.onended = () => drop(v);
    live.push(v);
    if (e.loop) {
      // a loop event played once: it loops between its points for `dur` seconds (default one pass) and fades out
      const a = e.loop[0], z = Math.min(buf.duration, e.loop[1]), len = Math.max(0.05, z - a);
      src.loop = true; src.loopStart = a; src.loopEnd = z;
      const keep = Math.max(0.1, num(o.dur, len / h.rate)), f = Math.min(0.15, keep / 3);
      g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(h.vol, when + 0.02);
      g.gain.setValueAtTime(h.vol, when + keep - f); g.gain.linearRampToValueAtTime(0, when + keep);
      src.start(when, a); src.stop(when + keep + 0.02);
    } else src.start(when);
    return v;
  }
  function play(name, opts) {
    try {
      const o = opts || {}, r = resolve(name);
      if (!r || !running() || muted || vol.sfx <= 0) return dead(name);
      const e = r.e;
      if (e.role !== 'ui' && hushed()) return dead(name);
      if (!e.turbo && fast()) return dead(name);
      const t = now(), delay = Math.max(0, num(o.delay, 0));
      let when = t + delay;
      const audition = (o.take | 0) > 0;
      if (!audition && e.cool > 0 && when < e.coolUntil) return dead(name);
      const k = pickTake(e, o.take | 0);
      if (e.st[k] === -1) return dead(name);
      if (!audition) { when = slot(e, when); if (when < 0) return dead(name); }
      if (!makeRoom(e)) return dead(name);
      let drift = 1, levelDb = 0, rung = 0;
      if (!o.exact) {
        if (e.pitch) { drift = 1 + rnd(-e.pitch, e.pitch); if (Math.abs(drift - e.lastRate) < e.pitch * 0.2) drift += drift < 1 ? e.pitch * 0.3 : -e.pitch * 0.3; }
        if (e.spreadDb) levelDb = rnd(-e.spreadDb, e.spreadDb);
      }
      if (e.series) {                                                          // count-up ticks: each call in a row is one rung higher
        let step;
        if (typeof o.step === 'number') step = o.step;
        else { e.sn = (t - e.sAt <= e.series.reset) ? e.sn + 1 : 0; step = e.sn; }
        e.sAt = t; rung = ladder(e.series, step);
      }
      const others = alive(v => v.e === e);                                   // a pile of one sound: from the third voice, each a little softer
      const many = others < 2 ? 1 : Math.max(0.6, Math.sqrt(2 / (others + 1)));
      const h = dead(name);
      h.take = k + 1; h.when = when;
      h.rate = clamp(Math.pow(2, (num(o.semis, 0) + r.semis + rung) / 12) * drift * Math.max(0.05, num(o.rate, 1)), 0.25, 4);
      h.vol = Math.max(0, num(o.vol, 1)) * e.vol * r.v * Math.pow(10, levelDb / 20) * many;
      e.last = k; e.lastRate = drift; e.coolUntil = Math.max(e.coolUntil, when + e.cool);
      if (e.duck && !audition && o.duck !== false) duck(Math.max(e.duck[0], num(o.dur, 0)), e.duck[1]);   // big moments push the music down
      const size = Math.min(1.6, num(o.body, e.body) * (typeof o.tier === 'number' ? TIER[clamp(o.tier | 0, 0, 4)] : clamp(h.vol, 0.5, 1.2)));
      if (e.st[k] === 4) {
        const v = start(e, k, e.buf[k], when, h, o); h.stop = f => kill(v, f);
        if (size > 0.02 && o.body !== 0) h.body = body(size, when, e.bus);
        return h;
      }
      const pend = { e, as: name, dying: false, t0: when, cancel() { pend.gone = true; const i = live.indexOf(pend); if (i >= 0) live.splice(i, 1); } };
      live.push(pend); h.stop = () => kill(pend);
      want(e, k, buf => {
        const i = live.indexOf(pend); if (i >= 0) live.splice(i, 1);
        if (pend.gone || !buf || !running() || now() > when + e.late) return;
        const at = Math.max(when, now()), v = start(e, k, buf, at, h, o); h.stop = f => kill(v, f);
        if (size > 0.02 && o.body !== 0) h.body = body(size, at, e.bus);
      });
      return h;
    } catch (err) { return dead(name); }
  }
  function stop(name, fade) {
    try {
      for (const v of live.slice()) if (v.as === name || (v.e && v.e.name === name)) kill(v, num(fade, 0.05));
      if (loops[name]) loops[name].handle.stop(fade);
    } catch (e) { /* silent */ }
  }
  // a rising series driven by the caller: c.tik() plays the next rung, c.bitir() starts over
  function counter(name, opts) {
    const o = opts || {}; let i = 0;
    const s = Object.assign({ step: 1, max: 12, scale: null }, (EV[name] && EV[name].series) || {}, o);
    return {
      tik(v) { const h = play(name, { step: -1, semis: ladder(s, i), vol: num(v, 1), pan: o.pan }); i++; return h; },
      bitir() { i = 0; }, get step() { return i; },
    };
  }

  // ---------------------------------------------------------------- loops
  function loop(name, opts) {
    try {
      const o = opts || {}, r = ok ? resolve(name) : null;
      if (ok && !r) return dead(name);
      let L = loops[name];
      if (L && !L.stopping) { L.handle.set(o, 0.1); return L.handle; }
      // asked for before the manifest is loaded: kept, and started as soon as it can
      L = loops[name] = { name, e: r ? r.e : null, vol: Math.max(0, num(o.vol, 1)), av: r ? r.v : 1, semis: num(o.semis, 0) + (r ? r.semis : 0), rate: Math.max(0.05, num(o.rate, 1)), pan: num(o.pan, 0), fade: Math.max(0.005, num(o.fade, 0.12)), part: null, started: false, stopping: false, asked: false };
      const h = L.handle = dead(name);
      h.take = 1; h.vol = L.vol * L.av; h.rate = Math.pow(2, L.semis / 12) * L.rate;
      h.stop = fade => stopLoop(L, fade);
      h.set = (s, sec) => setLoop(L, s || {}, sec);
      kickLoops();
      return h;
    } catch (err) { return dead(name); }
  }
  function kickLoops() {
    if (!ctx || !ok || !running()) return;
    for (const name in loops) {
      const L = loops[name];
      if (L.started || L.stopping) continue;
      if (!L.e) { const r = resolve(name); if (!r) { L.stopping = true; delete loops[name]; continue; } L.e = r.e; L.av = r.v; L.semis += r.semis; }
      const e = L.e;
      if (e.role !== 'ambience' && hushed()) continue;
      // a loop uses one take for its whole life; it is a different take from the last time it ran
      if (L.k === undefined) { L.k = pickTake(e, 0); e.last = L.k; }
      if (e.st[L.k] === 4) startLoop(L);
      else if (e.st[L.k] === -1) { L.stopping = true; delete loops[name]; }
      else if (!L.asked) { L.asked = true; want(e, L.k, () => kickLoops()); }
    }
  }
  function startLoop(L) {
    const e = L.e, buf = e.buf[L.k], t = now();
    const a = e.loop ? e.loop[0] : 0, z = e.loop ? Math.min(buf.duration, e.loop[1]) : buf.duration;
    L.started = true;
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = buf; src.loop = true; src.loopStart = a; src.loopEnd = z;
    src.playbackRate.value = Math.pow(2, L.semis / 12) * L.rate;
    g.gain.value = 0; g.gain.setTargetAtTime(L.vol * L.av * e.vol, t, L.fade / 3);
    let out = g, pn = null, sg = null;
    if (L.pan && ctx.createStereoPanner) { pn = ctx.createStereoPanner(); pn.pan.value = clamp(L.pan, -1, 1); g.connect(pn); out = pn; }
    src.connect(g); out.connect(N.bus[e.bus]);
    if (N.room && e.send > 0) { sg = ctx.createGain(); sg.gain.value = e.send * room.sendScale; out.connect(sg); sg.connect(N.room); }
    src.start(t, a + Math.random() * Math.max(0, z - a) * 0.9);         // a different place in the loop every time
    L.part = { src, g, pn, sg };
    if (e.duck) duck(e.duck[0], e.duck[1]);
  }
  function setLoop(L, s, sec) {
    try {
      if (typeof s.vol === 'number') L.vol = Math.max(0, s.vol);
      if (typeof s.semis === 'number') L.semis = s.semis;
      if (typeof s.rate === 'number') L.rate = Math.max(0.05, s.rate);
      if (!L.started || L.stopping || !L.part) return;
      const t = now(), tc = Math.max(0.005, num(sec, 0.1)) / 3;
      L.part.g.gain.setTargetAtTime(L.vol * L.av * L.e.vol, t, tc);
      L.part.src.playbackRate.setTargetAtTime(clamp(Math.pow(2, L.semis / 12) * L.rate, 0.25, 4), t, tc);
    } catch (e) { /* silent */ }
  }
  function stopLoop(L, fade) {
    if (L.stopping) return; L.stopping = true;
    if (loops[L.name] === L) delete loops[L.name];
    if (!L.started || !ctx || !L.part) return;
    try {
      const p = L.part, t = now(), f = Math.max(0.005, num(fade, 0.15));
      p.g.gain.cancelScheduledValues(t); p.g.gain.setValueAtTime(p.g.gain.value, t); p.g.gain.linearRampToValueAtTime(0, t + f);
      p.src.onended = () => { try { p.src.disconnect(); p.g.disconnect(); if (p.pn) p.pn.disconnect(); if (p.sg) p.sg.disconnect(); } catch (e) { /* gone */ } };
      p.src.stop(t + f + 0.02);
    } catch (e) { /* silent */ }
  }
  function ambience(name, fade) {
    try {
      const f = Math.max(0.05, num(fade, 1.5));
      if (amb && amb.name === name) return amb.handle;
      if (amb) { amb.handle.stop(f); amb = null; }
      if (!name) return dead(null);
      const h = loop(name, { fade: f });
      amb = { name, handle: h };
      return h;
    } catch (e) { return dead(name); }
  }

  // ---------------------------------------------------------------- music layers
  function trackOf(t) { if (t === 'gizli') t = 'hidden'; let m = MUS[t], hops = 0; while (m && !m.files.length && m.alias && hops++ < 3) { t = m.alias; m = MUS[t]; } return m && m.files.length ? t : null; }
  function musicBytes(t) {
    const m = MUS[t];
    if (m.bytes) return Promise.resolve(m.bytes);
    if (!m.pending) m.pending = (function next() {
      return getBytes(m.pack, fileOf(m, 0)).then(b => {
        if (!b && m.fi[0] + 1 < m.fmts.length) { m.fi[0]++; return next(); }
        m.bytes = b; m.pending = null; return b;
      });
    })();
    return m.pending;
  }
  function musicBuffer(t) {
    const m = MUS[t];
    if (m.buf) return Promise.resolve(m.buf);
    if (m.decoding) return m.decoding;
    return (m.decoding = musicBytes(t).then(b => {
      if (!b || !ctx) { m.decoding = null; return null; }
      return decode(b.slice(0)).then(buf => {                           // a copy: decoding empties its input
        m.decoding = null;
        if (buf) { m.buf = buf; m.bytes = null; return buf; }
        if (m.fi[0] + 1 < m.fmts.length) { m.fi[0]++; m.bytes = null; return musicBuffer(t); }
        return null;
      });
    }));
  }
  function fadeOutMusic(fade) {
    const c = mus.cur; if (!c) return; mus.cur = null;
    try {
      const t = now();
      c.g.gain.cancelScheduledValues(t); c.g.gain.setTargetAtTime(0, t, Math.max(0.01, fade) / 3);
      c.src.onended = () => { try { c.src.disconnect(); c.g.disconnect(); } catch (e) { /* gone */ } };
      c.src.stop(t + Math.max(0.05, fade) * 1.6 + 0.05);
    } catch (e) { /* silent */ }
  }
  function applyMusic() {
    if (!ctx || !ok || hold) return;
    try {
      const t = mus.want ? trackOf(mus.want) : null, fade = mus.fade;
      if (!t) { fadeOutMusic(fade); return; }
      if (mus.cur && mus.cur.name === t) return;
      const token = mus.token;
      musicBuffer(t).then(buf => {
        if (token !== mus.token || !buf || !ctx || (mus.cur && mus.cur.name === t)) return;
        fadeOutMusic(fade);
        const m = MUS[t], src = ctx.createBufferSource(), g = ctx.createGain(), at = now();
        const a = m.loop ? m.loop[0] : 0, z = m.loop ? Math.min(buf.duration, m.loop[1]) : buf.duration;
        src.buffer = buf; src.loop = true; src.loopStart = a; src.loopEnd = z;
        g.gain.value = 0; g.gain.setTargetAtTime(m.gain, at, Math.max(0.01, fade) / 3);
        src.connect(g); g.connect(N.bus.music); src.start(at, a);
        mus.cur = { name: t, src, g };
      });
    } catch (e) { /* silent */ }
  }
  function music(track, fade) {
    try { mus.want = track || null; mus.fade = Math.max(0.02, num(fade, 1.2)); mus.token++; applyMusic(); } catch (e) { /* silent */ }
  }
  // every request stays on a list until it runs out; the music sits at the level of the deepest one (written onto the
  // gain's own timeline, so no timer is needed). The ambience bed takes half of the same dip.
  function duck(seconds, k) {
    try {
      if (!ctx || !N) return;
      const t = now(), level = 1 - clamp(num(k, 0.6), 0, 1);
      ducks.push({ until: t + Math.max(0.05, num(seconds, 1.5)), level });
      for (let i = ducks.length - 1; i >= 0; i--) if (ducks[i].until <= t) ducks.splice(i, 1);
      const low = at => ducks.reduce((m, d) => (d.until > at ? Math.min(m, d.level) : m), 1);
      const write = (g, half) => {
        const lv = x => (half ? 1 - (1 - x) / 2 : x);
        g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
        let cur = low(t); g.setTargetAtTime(lv(cur), t, 0.05);
        for (const d of ducks.slice().sort((x, y) => x.until - y.until)) { const next = low(d.until); if (next !== cur) { g.setTargetAtTime(lv(next), d.until, 0.3); cur = next; } }
      };
      write(N.duck.gain, false); write(N.ambDuck.gain, true);
    } catch (e) { /* silent */ }
  }

  // ---------------------------------------------------------------- volume, mute, skip and turbo
  function applyVolume() {
    if (!N) return;
    try {
      N.fx.gain.setTargetAtTime(vol.sfx, now(), 0.015); N.music.gain.setTargetAtTime(vol.music, now(), 0.015);
      if (N.roomOut) N.roomOut.gain.setTargetAtTime(room.level * vol.sfx, now(), 0.015);
      for (const b of BUSES) N.bus[b].gain.setTargetAtTime(num(mix.buses[b], 1), now(), 0.015);
    } catch (e) { /* silent */ }
  }
  function setVolume(v) {
    try {
      if (!v) return;
      if (typeof v.sfx === 'number' && isFinite(v.sfx)) { vol.sfx = clamp(v.sfx, 0, 1); volTouched = true; store('sfx', vol.sfx); }
      if (typeof v.music === 'number' && isFinite(v.music)) { vol.music = clamp(v.music, 0, 1); volTouched = true; store('music', vol.music); }
      applyVolume();
    } catch (e) { /* silent */ }
  }
  function setMuted(m) {
    try {
      muted = !!m; store('muted', muted ? '1' : '0');
      if (N) N.master.gain.setTargetAtTime(muted ? 0 : 1, now(), 0.015);
      if (muted) for (const v of live.slice()) kill(v, 0.03);
      else if (hold) { hold = false; pump(); kick(); }                 // ?mute=1 page unmuted by the player: load now
    } catch (e) { /* silent */ }
  }
  function hush(on) {
    try {
      hushOn = on !== false;
      if (!hushOn) { kickLoops(); return; }
      for (const v of live.slice()) if (v.e && v.e.role !== 'ui') kill(v, 0.06);
      for (const n in loops) if (loops[n].e && loops[n].e.role !== 'ambience') loops[n].handle.stop(0.06);
    } catch (e) { /* silent */ }
  }
  function turbo(on) { turboOn = on !== false; }
  function getVolume() { return { sfx: vol.sfx, music: vol.music }; }
  function isMuted() { return muted; }
  function unlock() { try { onGesture(); } catch (e) { /* waits for the next gesture */ } }

  function debug() {
    const ev = {};
    for (const n in EV) { const e = EV[n]; ev[n] = { takes: e.n, ready: e.st.filter(s => s === 4).length, fetched: e.st.filter(s => s >= 2).length, failed: e.st.filter(s => s === -1).length, last: e.last + 1, role: e.role, bus: e.bus, p: e.p, tonal: e.tonal, loop: !!e.loop, alias: e.alias ? e.alias.of : null, send: e.send, body: e.body }; }
    return { context: ctx ? ctx.state : 'none', gesture, manifest: ok, brand, room: Object.assign({}, room), voices: live.filter(v => !v.dying).length, loops: Object.keys(loops), ambience: amb ? amb.name : null,
      music: { want: mus.want, playing: mus.cur ? mus.cur.name : null, decoded: Object.keys(MUS).filter(t => MUS[t].buf) }, ducks: ducks.length, volume: { sfx: vol.sfx, music: vol.music }, muted, hushed: hushed(), turbo: fast(), events: ev };
  }

  play.play = play; play.loop = loop; play.stop = stop;                // Sahne.sfx = Ses.cal keeps .loop and .stop
  const api = {
    kur: init, init, hazir: ready, ready, ilk: first, first, cal: play, play, dongu: loop, loop, dur: stop, stop, ortam: ambience, ambience,
    muzik: music, music, kis: duck, duck, sayim: counter, counter, sustur: hush, hush, turbo, isit: warm, warm,
    seviye: setVolume, setVolume, sessiz: setMuted, setMuted, getVolume, isMuted, kilitAc: unlock, unlock, _debug: debug,
    ROLES, BRAND_ROOM, version: '1.0.0',
  };
  root.Ses = api;
})(typeof window !== 'undefined' ? window : globalThis);
