/* AsteraWorks RGS layer — money
   Every RGS amount is an integer with six decimal places (1000000 = 1.00). All game money stays
   in these atomic integers; only format() turns it into text. Currency table and display rules
   follow the Engine RGS docs (symbol, default decimals, symbol before/after the amount).     */
(function (root) {
  'use strict';

  const SCALE = 1000000;
  const S = 1000000n;

  // code: [symbol, decimals, symbol after the amount]
  const CURRENCIES = {
    USD: ['$', 2], CAD: ['CA$', 2], JPY: ['¥', 0], EUR: ['€', 2], RUB: ['₽', 2], CNY: ['CN¥', 2],
    PHP: ['₱', 2], INR: ['₹', 2], IDR: ['Rp', 0], KRW: ['₩', 0], BRL: ['R$', 2], MXN: ['MX$', 2],
    DKK: ['kr', 2, true], PLN: ['zł', 2, true], VND: ['₫', 0, true], TRY: ['₺', 2], CLP: ['CLP', 0, true],
    ARS: ['ARS', 2, true], PEN: ['S/', 2], NGN: ['₦', 2], SAR: ['SAR', 2, true], ILS: ['₪', 2],
    AED: ['AED', 2, true], TWD: ['NT$', 2], NOK: ['kr', 2, true], KWD: ['KD', 3], JOD: ['JD', 3],
    CRC: ['₡', 2], TND: ['TND', 3, true], SGD: ['SG$', 2], MYR: ['RM', 2], OMR: ['OMR', 3, true],
    QAR: ['QAR', 2, true], BHD: ['BD', 3], PKR: ['₨', 2], EGP: ['EGP', 2, true], NZD: ['NZ$', 2],
    BOB: ['Bs', 2], GHS: ['GH₵', 2], KES: ['KSh', 2], MAD: ['MAD', 2, true], BAM: ['KM', 2],
    ISK: ['kr', 0, true], TZS: ['TSh', 2], UGX: ['USh', 0], XOF: ['CFA', 0, true],
    XGC: ['GC', 2, true], XSC: ['SC', 2, true], XEC: ['SC', 2, true],
  };

  function meta(code) {
    const c = CURRENCIES[code];
    // unknown codes: show the code after the amount, 2 decimals
    return c ? { symbol: c[0], decimals: c[1], after: !!c[2] } : { symbol: String(code || ''), decimals: 2, after: true };
  }

  const group = s => s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  /* format(amount, currency, {exact})
     exact (default): an amount below the currency's smallest unit, such as a $0.0025 win on a $0.01
     bet, gets as many decimals as it needs (up to 6) so it never shows as $0.00; larger amounts use the
     currency's normal decimals.
     exact:false: cut to the currency's decimals (balance display, numbers mid-animation).
     A non-integer amount (a value mid-tween) is always shown with exact:false.            */
  function format(amount, currency, opts) {
    const m = meta(currency);
    let exact = !opts || opts.exact !== false;
    let n = Number(amount) || 0;
    if (!Number.isInteger(n)) { n = Math.trunc(n); exact = false; }
    const neg = n < 0;
    const a = BigInt(Math.abs(n));
    const whole = group((a / S).toString());
    const frac6 = (a % S).toString().padStart(6, '0');
    // extra decimals only for amounts below the currency's smallest unit (Engine #273); everything else
    // uses the currency's normal decimals so totals never show a third cent digit
    const unit = Math.pow(10, 6 - m.decimals);
    const digits = exact && n !== 0 && Math.abs(n) < unit ? Math.max(m.decimals, frac6.replace(/0+$/, '').length) : m.decimals;
    const num = whole + (digits ? '.' + frac6.slice(0, digits) : '');
    const body = m.after ? num + ' ' + m.symbol : m.symbol + num;
    return (neg ? '-' : '') + body;
  }

  // "1.25" -> 1250000 (exact, no floating point)
  function fromUnits(value) {
    const s = String(value);
    if (!/^\d+(\.\d{1,6})?$/.test(s)) throw new Error('Amount must have at most six decimal places.');
    const [w, f = ''] = s.split('.');
    const v = BigInt(w) * S + BigInt(f.padEnd(6, '0'));
    if (v > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('Amount is too large.');
    return Number(v);
  }

  // amount x payout multiplier in hundredths (the book's payoutMultiplier): exact integer math
  function payout(amount, pm100) {
    return Number(BigInt(amount) * BigInt(pm100) / 100n);
  }

  // amount x mode cost multiplier
  function cost(amount, costMultiplier) {
    return Number.isInteger(costMultiplier) ? amount * costMultiplier : Math.round(amount * costMultiplier);
  }

  function validBet(amount, config) {
    return Number.isSafeInteger(amount) && amount >= config.minBet && amount <= config.maxBet && amount % config.stepBet === 0;
  }

  /* The bet ladder the player steps through, built only from what authenticate returned.
     Uses config.betLevels exclusively when present.
     Without betLevels: a 1-2-5 ladder inside [minBet, maxBet] on the stepBet grid.   */
  function levels(config) {
    const set = new Set();
    if (Array.isArray(config.betLevels) && config.betLevels.length) {
      config.betLevels.forEach(v => { if (validBet(v, config)) set.add(v); });
    } else {
      set.add(config.minBet); set.add(config.maxBet);
      for (let p = 1; p <= config.maxBet; p *= 10) {
        for (const k of [1, 2, 5]) { const v = p * k; if (validBet(v, config)) set.add(v); }
      }
      if (validBet(config.defaultBetLevel, config)) set.add(config.defaultBetLevel);
    }
    return [...set].filter(v => validBet(v, config)).sort((a, b) => a - b);
  }

  // index of the ladder entry to start on: an exact match, else the nearest level below
  function levelIndex(ladder, amount) {
    let best = 0;
    for (let i = 0; i < ladder.length; i++) if (ladder[i] <= amount) best = i;
    return best;
  }

  const API = { SCALE, CURRENCIES, meta, format, fromUnits, payout, cost, validBet, levels, levelIndex };
  const AW = root.AW || (root.AW = {});
  AW.money = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
