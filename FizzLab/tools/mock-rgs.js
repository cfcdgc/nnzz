#!/usr/bin/env node
/* Local stand-in for the Engine RGS, for testing the live, resume and replay paths of the game.
   Serves the game from game/ and answers the wallet API the same way the Engine docs describe:
     POST /wallet/authenticate  /wallet/play  /wallet/end-round  /wallet/balance  /bet/event
     GET  /bet/replay/{game}/{version}/{mode}/{event}
   Rounds are drawn by weight from publish/lookUpTable_<mode>_0.csv and rebuilt with engine.js.

   Usage:  node tools/mock-rgs.js [--port 8787]
   Then open:
     live     http://localhost:8787/?sessionID=demo&rgs_url=localhost:8787&currency=USD&lang=en
     replay   http://localhost:8787/?replay=true&game=fizzlab&version=1&mode=base&event=42&rgs_url=localhost:8787&amount=1000000
   Test switches: POST /mock/config with a JSON body (POST /mock/reset clears all sessions):
     { balance, currency, betLevels, minBet, maxBet, stepBet, defaultBetLevel, jurisdiction:{...},
       failPlay: "ERR_IPB" | "PAUSED" | "ERR_ACT" | null, holdEndRound: true }                    */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const E = require('../engine.js');

const ROOT = path.join(__dirname, '..');
const GAME = path.join(ROOT, 'game');
const PUB = path.join(ROOT, 'publish');
const args = process.argv.slice(2);
const PORT = +(args[args.indexOf('--port') + 1] || 0) || 8787;
const S = 1000000;

// ---------- lookup tables: weighted draw per mode ----------
const tables = {};
for (const mode of Object.keys(E.MODES)) {
  const file = path.join(PUB, `lookUpTable_${mode}_0.csv`);
  if (!fs.existsSync(file)) continue;
  const rows = fs.readFileSync(file, 'utf8').trim().split('\n').map(l => l.split(',').map(Number));
  const cum = new Float64Array(rows.length); let t = 0;
  rows.forEach((r, i) => { t += r[1]; cum[i] = t; });
  tables[mode] = { rows, cum, total: t };
}
function draw(mode) {
  const tb = tables[mode]; const x = Math.random() * tb.total;
  let lo = 0, hi = tb.cum.length - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (tb.cum[m] < x) lo = m + 1; else hi = m; }
  return tb.rows[lo][0];
}

// ---------- test configuration and sessions ----------
let cfg = {
  balance: 1000 * S, currency: 'USD',
  minBet: 0.1 * S, maxBet: 1000 * S, stepBet: 0.1 * S, defaultBetLevel: 1 * S,
  betLevels: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].map(v => Math.round(v * S)),
  jurisdiction: {}, failPlay: null, holdEndRound: false,
};
const sessions = new Map();
const session = id => {
  if (!sessions.has(id)) sessions.set(id, { auth: false, balance: cfg.balance, round: null, event: null });
  return sessions.get(id);
};

function send(res, status, body) {
  const h = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Cache-Control': 'no-store' };
  if (body === undefined) { res.writeHead(status, h); return res.end(); }
  if (typeof body === 'string') { res.writeHead(status, Object.assign(h, { 'Content-Type': 'text/plain' })); return res.end(body); }
  res.writeHead(status, Object.assign(h, { 'Content-Type': 'application/json' })); res.end(JSON.stringify(body));
}
const err = (res, code, message, status = 400) => send(res, status, { error: code, message });
const bal = s => ({ amount: s.balance, currency: cfg.currency });
const validBet = a => Number.isSafeInteger(a) && a >= cfg.minBet && a <= cfg.maxBet && a % cfg.stepBet === 0;

function wallet(p, body, res) {
  const s = session(String(body.sessionID || ''));
  if (!body.sessionID) return send(res, 400, 'Bad Request');
  if (p === '/wallet/authenticate') {
    s.auth = true;
    const out = {
      balance: bal(s),
      config: {
        minBet: cfg.minBet, maxBet: cfg.maxBet, stepBet: cfg.stepBet, defaultBetLevel: cfg.defaultBetLevel, betLevels: cfg.betLevels,
        gameModes: Object.entries(E.MODES).map(([mode, m]) => ({ mode, costMultiplier: m.cost, maxBet: cfg.maxBet })),
        user: { id: 'mock-user' }, jurisdiction: cfg.jurisdiction,
      },
    };
    if (s.round && s.round.active) out.round = Object.assign({}, s.round, { event: s.event || undefined });
    return send(res, 200, out);
  }
  if (!s.auth) return err(res, 'ERR_VAL', 'session not authenticated');
  if (p === '/wallet/balance') return send(res, 200, { balance: bal(s) });
  if (p === '/wallet/play') {
    if (cfg.failPlay === 'PAUSED') return send(res, 423);
    if (cfg.failPlay) return err(res, cfg.failPlay, 'mock failure', cfg.failPlay === 'ERR_ACT' ? 429 : 400);
    const mode = String(body.mode || ''), amount = body.amount;
    if (!E.MODES[mode] || !tables[mode]) return err(res, 'ERR_VAL', 'unknown mode');
    if (!validBet(amount)) return err(res, 'ERR_VAL', 'invalid amount');
    if (s.round && s.round.active) return err(res, 'ERR_VAL', 'round already active');
    const price = amount * E.MODES[mode].cost;
    if (s.balance < price) return err(res, 'ERR_IPB', 'insufficient balance');
    const id = draw(mode), book = E.playRound(mode, id);
    const payout = Math.floor(amount * book.payoutMultiplier / 100);
    s.balance -= price; s.event = null;
    s.round = { betID: Date.now() % 1e9, amount, payout, payoutMultiplier: book.payoutMultiplier / 100, active: payout > 0, mode, state: book.events, simId: id };
    const r = Object.assign({}, s.round); delete r.simId;
    return send(res, 200, { balance: bal(s), round: r });
  }
  if (p === '/wallet/end-round') {
    if (!s.round || !s.round.active) return err(res, 'ERR_VAL', 'no active round');
    if (cfg.holdEndRound) return send(res, 500, { error: 'ERR_GEN', message: 'held by mock' });
    s.balance += s.round.payout; s.round.active = false; s.event = null;
    return send(res, 200, { balance: bal(s) });
  }
  if (p === '/bet/event') {
    const ev = String(body.event || '');
    if (!ev || Buffer.byteLength(ev) > 32) return err(res, 'ERR_VAL', 'invalid event');
    if (s.round && s.round.active) s.event = ev;
    return send(res, 200, { event: ev });
  }
  return send(res, 404);
}

function replay(parts, res) {
  const [, , , , , mode, event] = parts; // ["", "bet", "replay", game, version, mode, event]
  const id = Number(event);
  if (!E.MODES[mode] || !Number.isSafeInteger(id) || id < 1) return send(res, 404);
  const book = E.playRound(mode, id);
  return send(res, 200, { payoutMultiplier: book.payoutMultiplier / 100, costMultiplier: E.MODES[mode].cost, state: book.events });
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.woff2': 'font/woff2', '.txt': 'text/plain', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg' };
function serveFile(urlPath, res) {
  const rel = decodeURIComponent(urlPath === '/' ? '/index.html' : urlPath);
  const file = path.normalize(path.join(GAME, rel));
  if (!file.startsWith(GAME) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return send(res, 404, 'Not found');
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(file).pipe(res);
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'OPTIONS') return send(res, 204);
  if (req.method === 'GET' && url.pathname.startsWith('/bet/replay/')) return replay(url.pathname.split('/'), res);
  if (req.method === 'POST') {
    let raw = '';
    req.on('data', c => { raw += c; if (raw.length > 1e5) req.destroy(); });
    req.on('end', () => {
      let body;
      try { body = JSON.parse(raw || '{}'); } catch (e) { return send(res, 400, 'Bad Request'); }
      if (url.pathname === '/mock/config') { cfg = Object.assign(cfg, body); if ('balance' in body) sessions.clear(); return send(res, 200, cfg); }
      if (url.pathname === '/mock/reset') { sessions.clear(); return send(res, 200, { ok: true }); }
      return wallet(url.pathname, body, res);
    });
    return;
  }
  if (req.method === 'GET') return serveFile(url.pathname, res);
  send(res, 405);
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Mock RGS on http://localhost:${PORT}`);
  console.log(`  live:   http://localhost:${PORT}/?sessionID=demo&rgs_url=localhost:${PORT}&currency=USD&lang=en`);
  console.log(`  replay: http://localhost:${PORT}/?replay=true&game=fizzlab&version=1&mode=base&event=42&rgs_url=localhost:${PORT}&amount=1000000`);
});
