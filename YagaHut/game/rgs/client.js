/* AsteraWorks RGS layer — clients (copied from Wheelie Hamster / Yodel Yeti, 23 Nov 2026; preview takes opts.force)
   Three clients with one shape, so the game code never cares which one it talks to:
     live(launch)      real Engine RGS wallet: authenticate / play / endRound / balance / saveEvent
     preview(opts)     local stand-in for play.bat: same calls, answered from engine.js + demo-pack.js
     replay(launch)    GET /bet/replay only; it has no wallet methods and no session
   Rules from the Engine docs: amounts are atomic integers, a bet request is never retried,
   and the balance shown always comes from an RGS response, never from a local guess.      */
(function (root) {
  'use strict';
  const money = root.AW && root.AW.money || (typeof require === 'function' ? require('./money.js') : null);

  class RgsError extends Error {
    // code: ERR_* from the RGS, or PAUSED / RATE_LIMIT / BAD_REQUEST / NOT_FOUND / HTTP /
    // NETWORK / TIMEOUT / BAD_RESPONSE when the response carried no ERR_* body
    constructor(code, status, detail) {
      super(code);
      this.name = 'RgsError'; this.code = code; this.status = status || 0; this.detail = detail || '';
    }
  }

  const TIMEOUT_MS = 15000;

  async function request(base, path, body) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    let res, text;
    try {
      // no Content-Type header: same simple request as the Engine docs example (no CORS preflight)
      res = await fetch(base + path, {
        method: body ? 'POST' : 'GET',
        body: body ? JSON.stringify(body) : undefined,
        signal: ctrl.signal, credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', cache: 'no-store',
      });
      text = await res.text();
    } catch (e) {
      throw new RgsError(ctrl.signal.aborted ? 'TIMEOUT' : 'NETWORK');
    } finally {
      clearTimeout(timer);
    }
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
    if (!res.ok) {
      const err = data && typeof data.error === 'string' && /^ERR_[A-Z_]+$/.test(data.error) ? data.error : null;
      const code = err || (res.status === 423 ? 'PAUSED' : res.status === 429 ? 'RATE_LIMIT' : res.status === 404 ? 'NOT_FOUND' : res.status === 400 ? 'BAD_REQUEST' : 'HTTP');
      throw new RgsError(code, res.status, data && typeof data.message === 'string' ? data.message : '');
    }
    if (!data || typeof data !== 'object') throw new RgsError('BAD_RESPONSE', res.status);
    return data;
  }

  // ---------- response checks (only what the game relies on) ----------
  const bad = what => { throw new RgsError('BAD_RESPONSE', 0, what); };
  const atomic = (v, what) => (Number.isSafeInteger(v) && v >= 0 ? v : bad(what));
  const positive = (v, what) => (Number.isSafeInteger(v) && v > 0 ? v : bad(what));

  function parseBalance(b) {
    if (!b || typeof b !== 'object' || typeof b.currency !== 'string' || !b.currency) bad('balance');
    return { amount: atomic(b.amount, 'balance.amount'), currency: b.currency };
  }

  const JURISDICTION = {
    socialCasino: false, disabledFullscreen: false, disabledTurbo: false, disabledSuperTurbo: false,
    disabledAutoplay: false, disabledSlamstop: false, disabledSpacebar: false, disabledBuyFeature: false,
    displayNetPosition: false, displayRTP: false, displaySessionTimer: false, minimumRoundDuration: 0,
  };

  function parseConfig(c) {
    if (!c || typeof c !== 'object') bad('config');
    const cfg = {
      minBet: positive(c.minBet, 'minBet'), maxBet: positive(c.maxBet, 'maxBet'), stepBet: positive(c.stepBet, 'stepBet'),
      defaultBetLevel: positive(c.defaultBetLevel, 'defaultBetLevel'),
      betLevels: Array.isArray(c.betLevels) ? c.betLevels.filter(v => Number.isSafeInteger(v) && v > 0) : [],
      gameModes: Array.isArray(c.gameModes) ? c.gameModes.filter(m => m && typeof m.mode === 'string' && m.costMultiplier > 0)
        .map(m => ({ mode: m.mode, costMultiplier: m.costMultiplier, maxBet: Number.isSafeInteger(m.maxBet) && m.maxBet > 0 ? m.maxBet : null })) : [],
      user: c.user && typeof c.user.id === 'string' ? { id: c.user.id } : null,
      jurisdiction: Object.assign({}, JURISDICTION),
    };
    if (cfg.maxBet < cfg.minBet) bad('maxBet < minBet');
    const ladder = money.levels(cfg);
    if (!ladder.length || !ladder.includes(cfg.defaultBetLevel)) bad('defaultBetLevel is not an allowed bet level');
    const j = c.jurisdiction && typeof c.jurisdiction === 'object' ? c.jurisdiction : {};
    for (const k of Object.keys(JURISDICTION)) {
      if (k === 'minimumRoundDuration') { if (Number.isFinite(j[k]) && j[k] > 0) cfg.jurisdiction[k] = j[k]; }
      else if (typeof j[k] === 'boolean') cfg.jurisdiction[k] = j[k];
    }
    return cfg;
  }

  function parseRound(r) {
    if (r === undefined || r === null) return null;
    if (typeof r !== 'object' || typeof r.active !== 'boolean' || !Array.isArray(r.state)) bad('round');
    return {
      betID: r.betID, amount: atomic(r.amount, 'round.amount'),
      payout: Number.isSafeInteger(r.payout) ? r.payout : null,
      payoutMultiplier: Number.isFinite(r.payoutMultiplier) ? r.payoutMultiplier : null,
      active: r.active, mode: typeof r.mode === 'string' ? r.mode : '', state: r.state,
      event: typeof r.event === 'string' ? r.event : null,
    };
  }

  // the book's own payoutMultiplier (hundredths) is the finalWin event; fall back to the RGS float
  function toBook(round) {
    const last = round.state[round.state.length - 1];
    const pm = last && last.type === 'finalWin' && Number.isSafeInteger(last.win) ? last.win : Math.round((round.payoutMultiplier || 0) * 100);
    return { id: round.betID, payoutMultiplier: pm, events: round.state };
  }

  // ---------- live ----------
  function live(launch) {
    const base = launch.rgsBase, sessionID = launch.sessionID;
    const post = (path, body) => request(base, path, Object.assign({ sessionID }, body || {}));
    return {
      kind: 'live',
      async authenticate() {
        const d = await post('/wallet/authenticate');
        return { balance: parseBalance(d.balance), config: parseConfig(d.config), round: parseRound(d.round) };
      },
      async play(amount, mode) {
        const d = await post('/wallet/play', { amount, mode });
        const round = parseRound(d.round);
        if (!round) bad('round');
        return { balance: parseBalance(d.balance), round };
      },
      async endRound() { return { balance: parseBalance((await post('/wallet/end-round')).balance) }; },
      async balance() { return { balance: parseBalance((await post('/wallet/balance')).balance) }; },
      // progress marker for resuming a round: non-empty, at most 32 bytes
      async saveEvent(event) {
        const s = String(event);
        if (!s || new TextEncoder().encode(s).length > 32) throw new RgsError('BAD_REQUEST', 0, 'event must be 1-32 bytes');
        return (await post('/bet/event', { event: s })).event;
      },
    };
  }

  // ---------- replay ----------
  function replay(launch) {
    return {
      kind: 'replay',
      async load() {
        const path = '/bet/replay/' + [launch.game, launch.version, launch.mode, launch.event].map(encodeURIComponent).join('/');
        const d = await request(launch.rgsBase, path);
        if (!Number.isFinite(d.payoutMultiplier) || !Number.isFinite(d.costMultiplier) || d.costMultiplier <= 0) bad('replay');
        const state = Array.isArray(d.state) ? d.state : [];
        return {
          payoutMultiplier: d.payoutMultiplier, costMultiplier: d.costMultiplier,
          book: toBook({ betID: launch.event, payoutMultiplier: d.payoutMultiplier, state }),
        };
      },
    };
  }

  // ---------- preview (local stand-in) ----------
  // Picks a simulation id from the published lookup tables (sampled into demo-pack.js) and
  // rebuilds its book with engine.js. Answers in exactly the shapes live() returns.
  function preview(opts) {
    const E = opts.engine, pack = opts.pack;
    const currency = opts.currency || 'USD';
    const levels = (opts.levels || [0.2, 0.4, 1, 2, 5, 10, 20]).map(v => money.fromUnits(String(v)));
    let balance = opts.balance === undefined ? money.fromUnits('1000') : opts.balance;
    let open = null;      // an active (winning) round waiting for endRound
    const ok = () => Promise.resolve();
    const config = {
      minBet: levels[0], maxBet: levels[levels.length - 1], stepBet: 100000,
      defaultBetLevel: money.fromUnits(String(opts.defaultBet || 1)), betLevels: levels,
      gameModes: Object.keys(E.MODES).map(m => ({ mode: m, costMultiplier: E.MODES[m].cost, maxBet: null })),
      user: null, jurisdiction: Object.assign({}, JURISDICTION, opts.jurisdiction || {}),
    };
    const bal = () => ({ amount: balance, currency });
    return {
      kind: 'preview',
      async authenticate() { await ok(); return { balance: bal(), config, round: null }; },
      async play(amount, mode) {
        await ok();
        if (!E.MODES[mode] || !money.validBet(amount, config)) throw new RgsError('ERR_VAL', 400);
        if (open) throw new RgsError('ERR_VAL', 400, 'round already active');
        const price = money.cost(amount, E.MODES[mode].cost);
        if (balance < price) throw new RgsError('ERR_IPB', 400);
        // opts.force { mode: id }: that recorded round every time (development links such as ?mode=fever&id=123)
        const ids = pack.modes[mode], id = opts.force && opts.force[mode] ? opts.force[mode] : ids[Math.floor(Math.random() * ids.length)];
        const book = E.playRound(mode, id);
        const win = money.payout(amount, book.payoutMultiplier);
        balance -= price;
        const round = { betID: id, amount, payout: win, payoutMultiplier: book.payoutMultiplier / 100, active: win > 0, mode, state: book.events, event: null };
        if (round.active) open = round;
        return { balance: bal(), round };
      },
      async endRound() {
        await ok();
        if (!open) throw new RgsError('ERR_VAL', 400, 'no active round');
        balance += open.payout; open = null;
        return { balance: bal() };
      },
      async balance() { await ok(); return { balance: bal() }; },
      async saveEvent(event) { await ok(); if (open) open.event = String(event); return String(event); },
      // demo only: top the play-money balance back up
      refill(amount) { balance = amount; return bal(); },
    };
  }

  const API = { RgsError, request, live, replay, preview, toBook, parseBalance, parseConfig, parseRound, JURISDICTION };
  const AW = root.AW || (root.AW = {});
  AW.rgs = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
