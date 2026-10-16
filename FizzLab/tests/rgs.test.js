// Unit tests for game/rgs/*.js. Run: node --test tests   (Node 22+, no dependencies)
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const launch = require('../game/rgs/launch.js');
const money = require('../game/rgs/money.js');
const strings = require('../game/rgs/strings.js');
const rgs = require('../game/rgs/client.js');
const E = require('../engine.js');

test('launch: preview, live, replay, invalid', () => {
  assert.equal(launch.parse('').kind, 'preview');
  assert.equal(launch.parse('?currency=jpy').currency, 'JPY');
  const l = launch.parse('?sessionID=abc&rgs_url=rgs2.engine.io&lang=tr&device=mobile&social=true');
  assert.equal(l.kind, 'live');
  assert.equal(l.rgsBase, 'https://rgs2.engine.io');
  assert.equal(l.lang, 'tr');
  assert.equal(l.device, 'mobile');
  assert.equal(l.social, true);
  assert.equal(launch.parse('?sessionID=abc').kind, 'invalid');
  assert.equal(launch.parse('?rgs_url=rgs2.engine.io').kind, 'invalid');
  assert.equal(launch.parse('?sessionID=a&rgs_url=http://evil.example').kind, 'invalid');
  assert.equal(launch.parse('?lang=zz').lang, 'en');
  assert.equal(launch.parse('?device=fridge').device, 'desktop');
  const r = launch.parse('?replay=true&game=g1&version=2&mode=super&event=55&rgs_url=rgsd.engine.io&amount=1000000');
  assert.equal(r.kind, 'replay');
  assert.equal(r.amount, 1000000);
  assert.equal(launch.parse('?replay=true&game=g&version=1&mode=base&event=1&rgs_url=x.io&amount=1.5').amount, null);
  assert.equal(launch.parse('?replay=true&game=g&version=1&mode=base&rgs_url=x.io').kind, 'invalid');
});

test('launch: rgs_url host rules', () => {
  assert.equal(launch.rgsBase('rgs2.engine.io'), 'https://rgs2.engine.io');
  assert.equal(launch.rgsBase('https://rgs2.engine.io/'), 'https://rgs2.engine.io');
  assert.equal(launch.rgsBase('example.com'), 'https://example.com');      // reviewers' bad host: valid syntax, fails on connect
  assert.equal(launch.rgsBase('localhost:8787'), 'http://localhost:8787');  // local mock RGS
  assert.equal(launch.rgsBase('127.0.0.1:8787'), 'http://127.0.0.1:8787');
  assert.throws(() => launch.rgsBase('http://rgs2.engine.io'));
  assert.throws(() => launch.rgsBase('rgs2.engine.io/path'));
  assert.throws(() => launch.rgsBase('rgs2.engine.io?x=1'));
  assert.throws(() => launch.rgsBase(''));
});

test('money: currency formats from the Engine table', () => {
  assert.equal(money.format(10000000, 'USD'), '$10.00');
  assert.equal(money.format(10000000, 'EUR'), '€10.00');
  assert.equal(money.format(10000000, 'CAD'), 'CA$10.00');
  assert.equal(money.format(10000000, 'MXN'), 'MX$10.00');
  assert.equal(money.format(10000000, 'JPY'), '¥10');
  assert.equal(money.format(10000000, 'KWD'), 'KD10.000');
  assert.equal(money.format(10000000, 'PLN'), '10.00 zł');
  assert.equal(money.format(10000000, 'XSC'), '10.00 SC');
  assert.equal(money.format(10000000, 'XGC'), '10.00 GC');
  assert.equal(money.format(10000000, 'ZZZ'), '10.00 ZZZ');           // unknown code: after the amount
  assert.equal(money.format(1234567890000, 'USD'), '$1,234,567.89');
  assert.equal(money.format(0, 'USD'), '$0.00');
  assert.equal(money.format(-2500000, 'USD'), '-$2.50');
});

test('money: sub-cent amounts keep their precision', () => {
  assert.equal(money.format(2500, 'USD'), '$0.0025');                  // 0.25x on a $0.01 bet
  assert.equal(money.format(1000, 'USD'), '$0.001');
  assert.equal(money.format(1, 'USD'), '$0.000001');
  assert.equal(money.format(200000, 'JPY'), '¥0.2');
  assert.equal(money.format(2500, 'USD', { exact: false }), '$0.00');  // balance display may cut
  assert.equal(money.format(1234567.8, 'USD'), '$1.23');              // mid-tween value: never shows 6 decimals
});

test('money: exact arithmetic', () => {
  assert.equal(money.fromUnits('1'), 1000000);
  assert.equal(money.fromUnits('0.01'), 10000);
  assert.equal(money.fromUnits('20.123456'), 20123456);
  assert.throws(() => money.fromUnits('0.1234567'));
  assert.throws(() => money.fromUnits('-1'));
  assert.equal(money.payout(10000, 25), 2500);                        // $0.01 x 0.25x
  assert.equal(money.payout(1000000, 2500000), 25000000000);          // $1 x 25,000x
  assert.equal(money.cost(1000000, 300), 300000000);
});

test('money: bet ladder only from authenticate values', () => {
  const cfg = { minBet: 100000, maxBet: 1000000000, stepBet: 100000, defaultBetLevel: 1000000, betLevels: [100000, 200000, 400000, 1000000, 333333, 5000000000] };
  const L = money.levels(cfg);
  assert.deepEqual(L, [100000, 200000, 400000, 1000000]);  // no extra bounds are added
  assert.equal(L[money.levelIndex(L, cfg.defaultBetLevel)], 1000000);
  // reviewers' rewritten levels: 1.00-2.00 in 4 steps, default in the middle
  const rv = { minBet: 1000000, maxBet: 2000000, stepBet: 250000, defaultBetLevel: 1500000, betLevels: [1000000, 1250000, 1500000, 1750000, 2000000] };
  const R = money.levels(rv);
  assert.deepEqual(R, rv.betLevels);
  assert.equal(R[money.levelIndex(R, rv.defaultBetLevel)], 1500000);
  assert.deepEqual(money.levels({ ...rv, betLevels: [1250000, 1500000, 1750000] }), [1250000, 1500000, 1750000]);
  assert.throws(() => rgs.parseConfig({ ...rv, betLevels: [1250000, 1750000] }), e => e.code === 'BAD_RESPONSE');
  // no betLevels: 1-2-5 ladder on the stepBet grid, min and max included
  assert.deepEqual(money.levels({ minBet: 10000, maxBet: 1000000, stepBet: 10000, defaultBetLevel: 100000 }),
    [10000, 20000, 50000, 100000, 200000, 500000, 1000000]);
});

test('strings: fallback, vars, social overlay', () => {
  const t = strings.create({ lang: 'zz' });
  assert.equal(t.lang, 'en');
  assert.equal(t('missing.key'), '');                                   // never a raw key on screen
  assert.equal(t('demo.refill', { amount: '$1,000.00' }), 'Demo balance spent. It has been reset to $1,000.00.');
  assert.equal(t.error(new rgs.RgsError('ERR_IPB', 400)), 'Your balance is too low for this bet.');
  assert.equal(t.error(new rgs.RgsError('ERR_WHATEVER', 400)), strings.DICTS.en['err.unknown']);
  const s = strings.create({ lang: 'en', social: true });
  assert.equal(s.error(new rgs.RgsError('ERR_IPB', 400)), 'Your balance is too low for this play.');
});

test('strings: restricted phrase finder', () => {
  assert.deepEqual(strings.findRestricted('Buy Features'), ['buy']);
  assert.deepEqual(strings.findRestricted('Total Bet: $1'), ['total bet']);
  assert.deepEqual(strings.findRestricted('Bonus Hunt, Orb Surge, Critical Mass, Mystery Spin, Lab Bonus, Super Lab'), []);
  assert.deepEqual(strings.findRestricted('Alphabet betting'), ['betting']);
  assert.deepEqual(strings.findRestricted("prize paid out"), ['paid out']);
  assert.deepEqual(strings.findRestricted('Rules and paytable / PAY TABLE'), ['paytable', 'pay table']);
});

test('strings: every social-mode string is clean', () => {
  const s = strings.create({ lang: 'en', social: true });
  for (const key of Object.keys(strings.DICTS.en)) {
    assert.deepEqual(strings.findRestricted(s(key, { name: 'X', cost: '1.00 SC', amount: '1.00 SC' })), [], key);
  }
});

test('client: preview plays like the RGS (debit, open round, end-round)', async () => {
  const pack = { modes: { base: Array.from({ length: 60 }, (_, i) => i + 1), lab: [1, 2, 3] } };
  const c = rgs.preview({ engine: E, pack });
  const a = await c.authenticate();
  assert.equal(a.balance.amount, 1000000000);
  assert.equal(a.config.defaultBetLevel, 1000000);
  assert.ok(a.config.gameModes.some(m => m.mode === 'super' && m.costMultiplier === E.MODES.super.cost));
  let bal = a.balance.amount, sawWin = false, sawLoss = false;
  for (let i = 0; i < 120; i++) {
    const p = await c.play(1000000, 'base');
    assert.equal(p.balance.amount, bal - 1000000);
    const book = rgs.toBook(p.round);
    assert.equal(book.events[book.events.length - 1].type, 'finalWin');
    assert.equal(p.round.payout, money.payout(1000000, book.payoutMultiplier));
    assert.equal(p.round.active, book.payoutMultiplier > 0);
    bal = p.balance.amount;
    if (p.round.active) {
      sawWin = true;
      await assert.rejects(c.play(1000000, 'base'), e => e.code === 'ERR_VAL');   // one active round only
      bal = (await c.endRound()).balance.amount;
    } else sawLoss = true;
  }
  assert.ok(sawWin && sawLoss);
  await assert.rejects(c.endRound(), e => e.code === 'ERR_VAL');
  await assert.rejects(c.play(123, 'base'), e => e.code === 'ERR_VAL');            // not a bet level
  c.refill(1000000);
  await assert.rejects(c.play(1000000, 'lab'), e => e.code === 'ERR_IPB');         // 250x cost
});

test('client: parses authenticate and maps errors', async () => {
  const cfg = rgs.parseConfig({ minBet: 100000, maxBet: 1000000000, stepBet: 100000, defaultBetLevel: 1000000, jurisdiction: { disabledTurbo: true, minimumRoundDuration: 2500, extra: 1 } });
  assert.equal(cfg.jurisdiction.disabledTurbo, true);
  assert.equal(cfg.jurisdiction.disabledAutoplay, false);
  assert.equal(cfg.jurisdiction.minimumRoundDuration, 2500);
  assert.throws(() => rgs.parseConfig({ minBet: 0, maxBet: 1, stepBet: 1, defaultBetLevel: 1 }), e => e.code === 'BAD_RESPONSE');
  assert.throws(() => rgs.parseBalance({ amount: 1.5, currency: 'USD' }), e => e.code === 'BAD_RESPONSE');

  const realFetch = global.fetch;
  const reply = (status, body) => { global.fetch = async () => ({ ok: status < 400, status, text: async () => body }); };
  try {
    const c = rgs.live({ rgsBase: 'https://rgs.test', sessionID: 's' });
    reply(400, '{"error":"ERR_IPB","message":"insufficient"}');
    await assert.rejects(c.play(1, 'base'), e => e.code === 'ERR_IPB' && e.status === 400);
    reply(423, '');
    await assert.rejects(c.play(1, 'base'), e => e.code === 'PAUSED');
    reply(429, '');
    await assert.rejects(c.play(1, 'base'), e => e.code === 'RATE_LIMIT');
    reply(400, 'Bad Request');
    await assert.rejects(c.play(1, 'base'), e => e.code === 'BAD_REQUEST');
    reply(200, 'not json');
    await assert.rejects(c.balance(), e => e.code === 'BAD_RESPONSE');
    global.fetch = async () => { throw new TypeError('fetch failed'); };
    await assert.rejects(c.authenticate(), e => e.code === 'NETWORK');
    // the request carries sessionID, amount and mode, as POST JSON to <rgsBase>/wallet/play
    let seen;
    global.fetch = async (url, init) => { seen = { url, init }; return { ok: true, status: 200, text: async () => JSON.stringify({ balance: { amount: 5, currency: 'USD' }, round: { betID: 9, amount: 1, payout: 0, payoutMultiplier: 0, active: false, mode: 'base', state: [{ type: 'finalWin', win: 0 }] } }) }; };
    const p = await c.play(1000000, 'base');
    assert.equal(seen.url, 'https://rgs.test/wallet/play');
    assert.equal(seen.init.method, 'POST');
    assert.deepEqual(JSON.parse(seen.init.body), { sessionID: 's', amount: 1000000, mode: 'base' });
    assert.equal(p.round.active, false);
    await assert.rejects(c.saveEvent('x'.repeat(33)), e => e.code === 'BAD_REQUEST');
  } finally { global.fetch = realFetch; }
});

test('strings: every English text has a Turkish one, with the same placeholders', () => {
  const vars = s => (s.match(/\{\w+\}/g) || []).sort().join(',');
  for (const [k, v] of Object.entries(strings.DICTS.en)) {
    assert.ok(Object.prototype.hasOwnProperty.call(strings.DICTS.tr, k), 'missing tr: ' + k);
    assert.equal(vars(strings.DICTS.tr[k]), vars(v), 'placeholders differ: ' + k);
  }
  const t = strings.create({ lang: 'tr', social: true });
  assert.equal(t.lang, 'en');                               // social mode is English only
  const jurisdiction = strings.create({ lang: 'tr', jurisdiction: { socialCasino: true } });
  assert.equal(jurisdiction.lang, 'en');
  assert.equal(jurisdiction('bar.bet'), 'PLAY');
  assert.equal(jurisdiction('aria.menu'), 'Rules and symbol wins');
});
