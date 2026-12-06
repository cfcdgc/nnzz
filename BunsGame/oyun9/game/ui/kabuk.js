/* ui-core — the shell (kabuk): everything between the RGS, the game's stage and the view (arayuz.js).
   window.Kabuk (= Arayuz.kabuk).  Kabuk.baslat({ host, oyun }) -> Promise<kabuk>.  The contract of the game object is API.md.

   What the shell owns (and no game re-implements):
     launch -> rgs client (live / preview / replay) -> authenticate -> jurisdiction flags -> resume an open round
     bet ladder, balance (only ever from an RGS answer), play request (sent once, never retried), end-round (only for an active round)
     sticky features (on after the first confirmation until switched off with one tap), buy confirmation, autoplay, turbo, slam, skip
     the moments, one at a time and in order: Mystery card, bonus intro, bonus total, BIG / MEGA / EPIC / MAX WIN count, toasts, the fatal card
     settings (sound, music, speed, quick spin, language; kept in localStorage), game info page, replay card, intro and loader
     UI sound hooks (Kabuk.ses.cal) and the particle layer (ui.fxCanvas(), Canvas2D)
   What it never does: draw a symbol, know a rule, format money outside AW.money, invent text outside Arayuz.metin.
   Money is atomic integers everywhere (1,000,000 = 1.00); the view turns it into text (0.2.6: balance and bet in the currency's own
   decimals, cut; wins every decimal). Social mode: every text of the game is checked (oyunMetinleri), Kabuk.sosyalTara() scans the page. */
(function (root) {
  'use strict';
  const A = root.Arayuz || (root.Arayuz = {});
  const doc = root.document;

  // big-win tiers in multiples of the bet; a game may override them in oyun.esikler (never the skin)
  const ESIKLER = { big: 20, mega: 50, epic: 100 };
  const KADEMELER = ['big', 'mega', 'epic', 'max'];
  // autoplay counts offered by the picker (the picker adds "no limit" as the last choice)
  const OTOMATIK = [10, 25, 50, 100, 250, 500, 1000];
  // speed multiplier handed to oyun.hiz() for turbo state 0 / 1 / 2
  const HIZLAR = [1, 2, 4];
  // names of the hooks the shell hands to oyun.playRound(round, hooks, ctx): see API.md §3
  const KANCALAR = ['spinStart', 'win', 'spinEnd', 'bonusStart', 'fsSpin', 'retrigger', 'mystery', 'wincap', 'bonusEnd', 'final', 'ozelTur', 'ozelTurBitti'];      // 0.3.0: + ozelTur, ozelTurBitti (Burst)
  // names of the UI sounds the shell asks for (Kabuk.ses.cal(name)); missing ones are silent
  const SESLER = ['tikla', 'ac', 'kapa', 'red', 'bahisArti', 'bahisEksi', 'spin', 'dur', 'acKapa', 'onay', 'sayim', 'sayimBitti', 'kademe', 'maks', 'bonusKart', 'toplamKart', 'mystery', 'uyari', 'myTik', 'myBos', 'secim'];
  /* the Mystery reveal (v0.2.3): a light runs over the cards like a roulette, fast then slowing, and stops on the outcome the
     RGS already drew. Milliseconds at normal speed; turbo, quick spin and autoplay divide them (and take fewer steps).
     bekle = pause before the light starts, adim = steps, ilk / son = time on the first / last step, egri = how late it slows,
     tut = the light rests on the drawn card this long before it opens. About 2.7 s from the card to the result at speed 1.  */
  const MYSTERY = { bekle: 300, adim: 14, ilk: 60, son: 440, egri: 2.2, tut: 300 };
  // count-up seconds per final tier (a skin may give its own: skin.hareket.sayim); turbo and a tap shorten them
  const SAYIM = { big: 2.4, mega: 3.4, epic: 4.4, max: 6.0, toplam: 2.2 };
  // RGS answers after which only a reload helps (the reload authenticates again and resumes an open round)
  const OLUMCUL = ['ERR_VAL', 'ERR_IS', 'ERR_ATE', 'ERR_LOC', 'BAD_REQUEST', 'NETWORK', 'TIMEOUT', 'BAD_RESPONSE'];
  const OTURUM = ['ERR_IS', 'ERR_ATE'];

  const now = () => (root.performance ? root.performance.now() : Date.now());
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const kademe = (winX, esikler) => { const e = Object.assign({}, ESIKLER, esikler); return winX >= e.epic ? 'epic' : winX >= e.mega ? 'mega' : winX >= e.big ? 'big' : null; };

  /* A number running from -> to in `seconds`: step(value, done) on every tick and once with done = true.
     Timer driven (not requestAnimationFrame): a hidden tab must still finish its count, or the round would never settle.
     Returns { promise, bitir() }; bitir() jumps to the end at once (a tap, slam, skip).                                  */
  function say(from, to, seconds, step) {
    let done = false, timer = 0, res;
    const promise = new Promise(r => { res = r; });
    const bitir = () => { if (done) return; done = true; clearTimeout(timer); step(to, true); res(); };
    if (!(seconds > 0) || !(to > from)) { bitir(); return { promise, bitir }; }
    const t0 = now();
    const tick = () => {
      if (done) return;
      const k = Math.min(1, (now() - t0) / (seconds * 1000));
      if (k >= 1) { bitir(); return; }
      step(from + (to - from) * (1 - Math.pow(1 - k, 2.2)), false);
      timer = setTimeout(tick, 33);
    };
    tick();
    return { promise, bitir };
  }

  /* Kabuk.sayim(ui, { to, bet, esikler, capped, seconds, onTier }) -> { promise, bitir() }
     The tiered big-win count: the title starts at BIG WIN and steps up (MEGA, EPIC) as the running amount passes each
     threshold; MAX WIN only at the very end of a capped round. Tiers are never skipped: onTier(name) fires for each in order. */
  function sayim(ui, o) {
    const e = Object.assign({}, ESIKLER, o.esikler), x = o.to / o.bet;
    const son = o.capped ? 'max' : (kademe(x, e) || 'big'), sonI = KADEMELER.indexOf(son);
    let i = 0;
    const step = (v, done) => {
      const t = done ? sonI : Math.min(sonI, Math.max(0, KADEMELER.indexOf(kademe(v / o.bet, e) || 'big')), 2);
      while (i < t) { i++; if (o.onTier) o.onTier(KADEMELER[i]); }
      ui.update('bigwin', { tier: KADEMELER[i], amount: done ? o.to : Math.round(v), counting: !done, exact: !!done, mult: done ? Math.round(x * 100) / 100 : 0 });
    };
    return say(0, o.to, o.seconds, step);
  }

  /* Kabuk.mysteryPlan(dongu, hedef, h) -> { yol, araliklar, bekle, tut, toplam }
     dongu = card indices in the order the light walks them (a ring, or there and back on one row); hedef = index of the drawn
     card; h = speed (1 normal, 2 turbo, 4 super turbo; more with quick spin / autoplay). The walk is the same for every outcome
     (no extra rounds over the rarest card, no slowing next to it): only its starting card depends on where it has to stop.
     yol[k] = the card lit at step k (the last is hedef); araliklar[k] = ms it stays lit before the next step; toplam = ms from
     the card opening to the result.                                                                                         */
  function mysteryPlan(dongu, hedef, h) {
    const M = MYSTERY, L = dongu.length, s = Math.max(1, +h || 1), j = dongu.indexOf(hedef);
    if (!L || j < 0) return { yol: [], araliklar: [], bekle: 0, tut: 0, toplam: 0 };
    const adim = Math.max(Math.min(L + 2, M.adim), Math.round(M.adim / Math.sqrt(s)));
    const yol = [], araliklar = [];
    for (let k = 0; k < adim; k++) {
      yol.push(dongu[(((j - (adim - 1 - k)) % L) + L) % L]);
      araliklar.push(Math.round((M.ilk + (M.son - M.ilk) * Math.pow(k / Math.max(1, adim - 1), M.egri)) / s));
    }
    const bekle = Math.round(M.bekle / s), tut = Math.round(M.tut / s);
    araliklar[adim - 1] = tut;
    return { yol, araliklar, bekle, tut, toplam: bekle + araliklar.reduce((a, b) => a + b, 0) };
  }
  // the order the light walks the cards, read from where they sit: one row = there and back; rows = a ring (clockwise)
  function mysteryDongu(kartlar) {
    const n = kartlar.length, idx = [...Array(n).keys()];
    if (n < 2) return idx;
    const r = kartlar.map(e => e.getBoundingClientRect()), rows = [];
    for (const i of idx.slice().sort((a, b) => r[a].top - r[b].top || r[a].left - r[b].left)) {
      const row = rows.find(w => Math.abs(r[w[0]].top - r[i].top) < Math.max(4, r[i].height * .25));
      if (row) row.push(i); else rows.push([i]);
    }
    rows.forEach(w => w.sort((a, b) => r[a].left - r[b].left));
    if (!r[0].width) return idx;                          // not laid out (hidden): plain order
    if (rows.length === 1) return idx.length > 2 ? rows[0].concat(rows[0].slice(1, -1).reverse()) : rows[0];
    const mid = rows.slice(1, -1), ring = rows[0].concat(mid.map(w => w[w.length - 1]), rows[rows.length - 1].slice().reverse(), mid.reverse().map(w => w[0]));
    const uniq = [...new Set(ring)];
    return uniq.length === n ? uniq : idx;
  }

  /* Kabuk.modKartlari(oyun, config, bet, balance, stickyId, { social, carpan }) -> items for ui.open('buy', ...).
     Hidden modes and the base game never become a card; the price is bet x the RGS cost multiplier (never typed).        */
  function modKartlari(oyun, config, bet, balance, stickyId, sec) {
    const s = sec || {}, M = root.AW.money, gm = (config && config.gameModes) || [];
    const mult = id => { if (s.carpan) return s.carpan(id); const g = gm.find(m => m.mode === id); return g ? g.costMultiplier : (oyun.motor && oyun.motor.MODES && oyun.motor.MODES[id] ? oyun.motor.MODES[id].cost : 1); };
    const maxBet = id => { const g = gm.find(m => m.mode === id); return g && g.maxBet ? g.maxBet : 0; };
    return (oyun.modlar || []).filter(m => m.tur === 'al' || m.tur === 'acKapa').map(m => {
      const price = M.cost(bet, mult(m.id)), mb = maxBet(m.id);
      return Object.assign({ id: m.id, kind: m.tur === 'acKapa' ? 'toggle' : 'buy', name: (s.social && m.adSocial) || m.ad || m.id, desc: (s.social && m.cumleSocial) || m.cumle || '',
        vol: clamp(Math.round(m.oynaklik || 3), 1, 5), price, art: m.amblem || null, on: stickyId === m.id, low: balance < price, disabled: !!(mb && bet > mb) }, amblemVerisi(oyun, m, s.social));
    });
  }
  /* 0.4.0: what the feature card's living emblem needs (arayuz.js amblem): its kind (mystery: the mode of oyun.mystery or id "mystery";
     ante: ante: true or id "ante"; tek: any other kept-on mode, the one-spin buy; else bonus), the game's own layers (amblemKatman:
     [{ src, hareket }]) or frame strip (amblemKare: { src, w, h, n, fps >= 24 }), the small type badge (etiket <= 10 letters, etiketSocial)
     and, for the Mystery card, the bonus emblems it takes turns with (oyun.bonuslar[*].kart || gorsel; never a hidden mode's). */
  function amblemVerisi(oyun, m, social) {
    const gizli = new Set((oyun.modlar || []).filter(x => x.tur === 'gizli').map(x => x.id));
    const tur = m.amblemTur || ((oyun.mystery && oyun.mystery.mod === m.id) || m.id === 'mystery' ? 'mystery' : m.ante || m.id === 'ante' ? 'ante' : m.tur === 'acKapa' ? 'tek' : 'bonus');
    const et = String((social && m.etiketSocial) || m.etiket || '').trim();
    return { tur, katmanlar: Array.isArray(m.amblemKatman) && m.amblemKatman.length ? m.amblemKatman : null, kare: m.amblemKare && m.amblemKare.src ? m.amblemKare : null, etiket: et || null,
      dongu: tur === 'mystery' ? Object.entries(oyun.bonuslar || {}).filter(([id]) => !gizli.has(id)).map(([, b]) => b && (b.kart || b.gorsel)).filter(Boolean) : null };
  }

  /* Kabuk.kurallar(oyun, config, bet, { social }) -> data for ui.open('rules', ...). Six sections in a fixed order; the game
     writes how / pay / feat (oyun.kurallar, an object or a function of { social, dil }), the kit fills modes, keys and gen. */
  function kurallar(oyun, config, bet, sec) {
    const s = sec || {}, gm = (config && config.gameModes) || [];
    let K = typeof oyun.kurallar === 'function' ? oyun.kurallar(s) : (oyun.kurallar || {});
    if (s.social && K.social) K = Object.assign({}, K, K.social);
    const mult = id => { const g = gm.find(m => m.mode === id); return g ? g.costMultiplier : (oyun.motor && oyun.motor.MODES && oyun.motor.MODES[id] ? oyun.motor.MODES[id].cost : 1); };
    const cap = oyun.motor && oyun.motor.WINCAP ? oyun.motor.WINCAP / 100 : Math.max(0, ...(oyun.modlar || []).map(m => +m.maks || 0));
    // 0.3.0: the ante's own row is named after its option too (s.anteSatir: { ad, adSocial } from the shell), like the ante modes of the other options
    const row = m => ({ name: (m.ante && s.anteSatir ? (s.social && s.anteSatir.adSocial) || s.anteSatir.ad : (s.social && m.adSocial) || m.ad) || m.id, cost: mult(m.id), rtp: m.rtp || '', max: m.maks || cap });
    const modes = [];
    for (const m of (oyun.modlar || []).filter(m => m.tur !== 'gizli' && !(s.alimYok && m.tur !== 'taban'))) {
      modes.push(row(m));
      // 0.3.0: the ante's mode of every choice (oyun.secim[].anteMod) is its own mode of the math: one row each, after the ante's own
      if (m.ante && Array.isArray(s.ekModlar)) for (const e of s.ekModlar) if (e.id !== m.id) modes.push(row(e));
    }
    return { bet, version: oyun.surum || '', maxWin: cap, modes, sections: [
      { id: 'how', blocks: K.how || [] }, { id: 'pay', blocks: K.pay || [] }, { id: 'feat', blocks: K.feat || [] },
      { id: 'modes', blocks: [{ tip: 'modlar' }] }, { id: 'keys', blocks: [{ tip: 'tuslar' }] }, { id: 'gen', blocks: (K.gen || []).concat([{ tip: 'yasal' }]) }] };
  }

  /* Kabuk.oyunMetinleri(oyun, { social }) -> [{ yer, metin }]: every text of the game object a player can read, as the shell
     shows it (social: the …Social twin when there is one): the game's name, mode names and lines (and the mode id, which is
     the mode's name in the math files and the replay link), bonus names and rules, intro panels, the rules page (how / pay /
     feat / gen of oyun.kurallar, its social part in social mode: html, names, symbol names, section titles), the game's own
     dictionary (metin.social over metin.en) and its big-win titles. Pictures and canvas text are the game's own check.     */
  function oyunMetinleri(oyun, sec) {
    const s = sec || {}, out = [], soc = !!s.social;
    const add = (yer, v) => { if (typeof v === 'string' && v.trim()) out.push({ yer, metin: v }); };
    const sv = (o, alan) => (o ? (soc && o[alan + 'Social']) || o[alan] : '');
    add('oyun.ad', oyun.ad);
    for (const m of oyun.modlar || []) {
      add('modlar.' + m.id + '.id', String(m.id).replace(/[_-]+/g, ' '));
      add('modlar.' + m.id + '.ad', sv(m, 'ad')); add('modlar.' + m.id + '.cumle', sv(m, 'cumle')); add('modlar.' + m.id + '.etiket', sv(m, 'etiket'));
    }
    for (const [id, b] of Object.entries(oyun.bonuslar || {})) { add('bonuslar.' + id + '.ad', sv(b, 'ad')); add('bonuslar.' + id + '.kural', sv(b, 'kural')); }
    if (oyun.secim) { add('secim.etiket', sv(oyun.secim, 'etiket')); (oyun.secim.secenekler || []).forEach((x, i) => { add('secim.' + i + '.etiket', sv(x, 'etiket')); add('secim.' + i + '.anteAd', sv(x, 'anteAd')); }); }
    if (typeof oyun.eylem === 'string') add('eylem', oyun.eylem); else if (oyun.eylem && typeof oyun.eylem === 'object') add('eylem', soc ? oyun.eylem.social || oyun.eylem.en : oyun.eylem.en);
    (oyun.paneller || []).forEach((p, i) => { add('paneller.' + i + '.baslik', sv(p, 'baslik')); add('paneller.' + i + '.metin', sv(p, 'metin')); });
    ((oyun.giris && oyun.giris.kartlar) || []).forEach((k, i) => { if (k) { add('giris.kartlar.' + i + '.baslik', sv(k, 'baslik')); add('giris.kartlar.' + i + '.metin', sv(k, 'metin')); } });      // 0.4.0
    let K = {};
    try { K = typeof oyun.kurallar === 'function' ? oyun.kurallar({ social: soc, dil: 'en' }) || {} : (oyun.kurallar || {}); } catch (e) { add('kurallar', 'oyun.kurallar threw: ' + (e && e.message)); }
    if (soc && K.social) K = Object.assign({}, K, K.social);
    for (const sec2 of ['how', 'pay', 'feat', 'gen']) (K[sec2] || []).forEach((b, i) => {
      const y = 'kurallar.' + sec2 + '.' + i;
      if (!b) return;
      add(y + '.baslik', sv(b, 'baslik')); add(y + '.html', sv(b, 'html')); add(y + '.ad', sv(b, 'ad')); add(y + '.metin', sv(b, 'metin'));
      (b.semboller || []).forEach((sy, j) => add(y + '.semboller.' + j + '.ad', sv(sy, 'ad')));
    });
    const M = oyun.metin || {}, dil = Object.assign({}, M.en || {}, soc ? M.social || {} : {});
    for (const k of Object.keys(dil)) add('metin.' + k, dil[k]);
    for (const [k, v] of Object.entries(oyun.basliklar || {})) add('basliklar.' + k, typeof v === 'string' ? (/^data:|\.(webp|png|svg|jpe?g|avif)(\?.*)?$/i.test(v) ? '' : v) : v && v.metin);
    return out;
  }
  // [{ yer, ifade, metin }] for every restricted phrase in a list of { yer, metin }
  function sosyalBul(list) {
    const out = [];
    for (const it of list) for (const w of A.metin.findRestricted(it.metin)) out.push({ yer: it.yer, ifade: w, metin: String(it.metin).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140) });
    return out;
  }

  /* Kabuk.ses: the UI sound hook. The shell only ever calls Kabuk.ses.cal(name, opts) with a name from Kabuk.SESLER.
     Default: plays the skin's own files (skin.sesler[name], 1-4 takes, never the same take twice in a row), silent when
     the skin has none. A game with the shared engine (kits/ses) takes it over:  Kabuk.ses.bagla((n, o) => Ses.cal(n, o))
     (names are mapped through Kabuk.ses.ADLAR to the engine's ui_* events). Every call is kept in Kabuk.ses.gunluk (tests).
     The big-win count (26 Nov): cal('sayim', { sure, dur, tier }) starts it (dur = sure: a loop event of kits/ses plays that
     long; tier = the final tier big|mega|epic|max), cal('kademe', { tier }) / cal('maks', { tier: 'max' }) at each step, and
     when the count ends (also early: tap, skip, turbo) the shell stops the count sound with Kabuk.ses.dur('sayim') and calls
     cal('sayimBitti', { tier }). dur(name, fade) stops the last handle cal(name) returned (handle.stop(fade) of kits/ses, an
     Audio element's pause()); a game with its own engine may pass bagla(fn, adlar, durFn) and is then called durFn(event, fade). */
  const ses = {
    sessiz: false, seviye: 1, gunluk: [], motor: null, durMotor: null, kaynak: null, son_: {}, acik_: {},
    ADLAR: { tikla: 'ui_click', ac: 'ui_menu_open', kapa: 'ui_menu_close', red: 'ui_error', bahisArti: 'ui_bet_up', bahisEksi: 'ui_bet_down', spin: 'ui_spin', dur: 'ui_stop',
      acKapa: 'ui_toggle', onay: 'ui_buy_confirm', sayim: 'ui_count', sayimBitti: 'ui_count_end', kademe: 'ui_tier', maks: 'ui_max', bonusKart: 'ui_bonus_card', toplamKart: 'ui_total_card', mystery: 'ui_mystery', uyari: 'ui_error', myTik: 'ui_click', myBos: 'ui_stop', secim: 'ui_select' },
    // names added after the brand packs were made fall back to a sound every pack has (skin files and engine alike)
    YEDEK: { myTik: 'tikla', myBos: 'dur', secim: 'tikla' },
    bagla(fn, adlar, durFn) { ses.motor = fn; ses.durMotor = typeof durFn === 'function' ? durFn : null; if (adlar) Object.assign(ses.ADLAR, adlar); },
    dur(ad, fade) {
      const h = ses.acik_[ad]; delete ses.acik_[ad]; const f = fade == null ? 0.15 : fade;
      try { if (ses.motor && ses.durMotor) return void ses.durMotor(ses.ADLAR[ad] || ad, f); } catch (e) { return; }
      try { if (h && typeof h.stop === 'function') h.stop(f); else if (h && typeof h.pause === 'function') h.pause(); } catch (e) {}
    },
    cal(ad, opts) {
      const h = ses.cal_(ad, opts); if (h && typeof h === 'object') ses.acik_[ad] = h; return h;
    },
    cal_(ad, opts) {
      ses.gunluk.push(ad); if (ses.gunluk.length > 400) ses.gunluk.shift();
      if (ses.motor) return ses.motor(ses.ADLAR[ad] || ad, opts);
      const skin = ses.kaynak || (A.gorunumler && A.gorunumler[A.gorunum && A.gorunum.son]) || {};
      const list = [].concat((skin.sesler && (skin.sesler[ad] || skin.sesler[ses.YEDEK[ad]])) || []);
      if (ses.sessiz || !list.length || !root.Audio) return null;
      let i = Math.floor(Math.random() * list.length); if (list.length > 1 && i === ses.son_[ad]) i = (i + 1) % list.length;
      ses.son_[ad] = i;
      try { const a = new root.Audio((/^(data:|https?:|\/)/.test(list[i]) ? '' : (skin.taban || '')) + list[i]); a.volume = clamp(ses.seviye * ((opts && opts.vol) || 1), 0, 1); const p = a.play(); if (p && p.catch) p.catch(() => {}); return a; } catch (e) { return null; }
    },
  };

  /* Kabuk.parcacik(ui, skin, tier): a burst on the particle canvas, drawn from the skin's own texture
     (skin.hareket.parcacik: { doku, kareler: [[x, y, w, h]], <tier>: { adet, sure } }). No texture, no particles.           */
  const dokular = new Map();
  function parcacik(ui, skin, tier) {
    const P = skin && skin.hareket && skin.hareket.parcacik, pre = P && P[tier], cv = ui.fxCanvas();
    if (!P || !pre || !P.doku || !P.kareler || !P.kareler.length || !cv || ui.secenek.hareketsiz || !root.requestAnimationFrame) return false;
    const url = (/^(data:|https?:|\/)/.test(P.doku) ? '' : (skin.taban || '')) + P.doku;
    let im = dokular.get(url); if (!im) { im = new root.Image(); im.src = url; dokular.set(url, im); }
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, n = pre.adet || 40, sure = (pre.sure || 1.6) * 1000, t0 = now(), u = ui.u || 7;
    const ps = []; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, v = (40 + Math.random() * 70) * u;
      ps.push({ x: W / 2, y: H * .42, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6.28, w: (Math.random() - .5) * 8, s: (2.2 + Math.random() * 2.6) * u, k: P.kareler[i % P.kareler.length], d: Math.random() * .25 }); }
    const run = cv._run = {};
    const frame = () => {
      if (cv._run !== run) return;
      const t = (now() - t0) / 1000, k = (now() - t0) / sure; g.clearRect(0, 0, W, H);
      if (k >= 1 || !im.complete || !im.naturalWidth) { if (k < 1) root.requestAnimationFrame(frame); return; }
      for (const p of ps) { const tt = Math.max(0, t - p.d); if (!tt) continue;
        g.save(); g.globalAlpha = clamp(1.6 - k * 1.6, 0, 1); g.translate(p.x + p.vx * tt, p.y + p.vy * tt + 60 * u * tt * tt); g.rotate(p.r + p.w * tt);
        g.drawImage(im, p.k[0], p.k[1], p.k[2], p.k[3], -p.s / 2, -p.s / 2, p.s, p.s); g.restore(); }
      root.requestAnimationFrame(frame);
    };
    root.requestAnimationFrame(frame);
    return true;
  }

  /* Kabuk.baslat({ host, oyun, launch?, rgs?, hizli?, giris?, hareketsiz?, yenile? }) -> Promise<kabuk>
       host        element the game lives in (the stage canvas and the UI root are its children)
       oyun        the game object (API.md §2)
       launch      AW.launch.parse(location.search) by default
       rgs         an AW.rgs client, by default chosen from launch (tests pass their own)
       hizli       true: the shell's own waits and counts take no time (behaviour tests); also ?hizli=1
       giris       false: the intro closes by itself when loading is done (tests); also ?giris=0
       hareketsiz  true: the view's transitions are off; also ?hareket=0
     Resolves when the intro has been dismissed and the game is playable (replay: when the card is up; a fatal error: at once).
     The instance is also at Kabuk.son from the first moment.
     kabuk: { ui, oyun, durum(), spin(), dur(), bahis(i), ozellik(id, on), otomatik(n, { stopOnBonus }), eylem(ad, ayrinti), kapat(), test }   */
  function baslat(opts) {
    const o = opts || {}, oyun = o.oyun || {}, host = o.host;
    const AW = root.AW || {}, M = AW.money, RGS = AW.rgs;
    if (!host || !M || !RGS || !AW.launch || !A.kur) throw new Error('Kabuk.baslat: host, rgs/launch.js, money.js, client.js and arayuz.js are required');
    const Q = new root.URLSearchParams(root.location ? root.location.search : '');
    const launch = o.launch || AW.launch.parse(root.location.search);
    const hizli = o.hizli !== undefined ? !!o.hizli : Q.get('hizli') === '1';
    const girisGec = o.giris === false || Q.get('giris') === '0';
    const hareketsiz = o.hareketsiz !== undefined ? !!o.hareketsiz : Q.get('hareket') === '0';
    const skin = (A.gorunumler && A.gorunumler[A.gorunum && A.gorunum.son]) || {};
    const modlar = oyun.modlar || [];
    const TABAN = (modlar.find(m => m.tur === 'taban') || { id: 'base' }).id;
    /* 0.3.0 (Burst). oyun.secim = { tur: 'adet'|'risk', etiket: 'KNIVES', secenekler: [{ etiket: '1', mod: 'base', anteMod: 'base_ante' }, ...] }:
       the player's choice on the bar (count 1 / 5 / 10 with cost = count, or risk LOW / MEDIUM / HIGH all cost 1). The pick is the mode of the
       next round. The ante (one mode in oyun.modlar with tur: 'acKapa', ante: true) while on plays the pick's anteMod; the choice stays in
       use. Any other sticky mode (a kept-on special round) puts the choice out of use while it is on. oyun.coklu = [{ n, mod }] (the first
       0.3.0 draft) is read as secim { tur: 'adet', secenekler: [{ etiket: String(n), mod }] }. Without either nothing changes.           */
    const SECIM = (() => {
      let c = oyun.secim;
      if (!c && Array.isArray(oyun.coklu)) c = { tur: 'adet', etiket: '', secenekler: oyun.coklu.map(x => ({ etiket: String(x && x.n), mod: x && x.mod })) };
      if (!c || !Array.isArray(c.secenekler)) return null;
      const list = c.secenekler.filter(x => x && typeof x.mod === 'string' && String(x.etiket || '').trim());
      return list.length >= 2 ? { tur: c.tur === 'risk' ? 'risk' : 'adet', etiket: c.etiket || '', etiketSocial: c.etiketSocial, list } : null;
    })();
    const ANTE = modlar.find(m => m.tur === 'acKapa' && m.ante) || null;
    // the ante mode of each choice, when the game did not list it in oyun.modlar: named "<ante> · <choice>" for the rules table and the replay card
    const SANAL = [];
    if (SECIM && ANTE) for (const x of SECIM.list) if (x.anteMod && !modlar.some(m => m.id === x.anteMod)) {
      const base = modlar.find(m => m.id === x.mod) || {}, tag = (SECIM.etiket ? SECIM.etiket + ' ' : '') + x.etiket;
      SANAL.push({ id: x.anteMod, tur: 'ante', ad: x.anteAd || (ANTE.ad || ANTE.id) + ' · ' + (base.ad || tag), adSocial: x.anteAdSocial || (ANTE.adSocial || ANTE.ad || ANTE.id) + ' · ' + (base.adSocial || base.ad || tag), rtp: x.anteRtp || ANTE.rtp, maks: ANTE.maks });
    }
    const modOf = id => modlar.find(m => m.id === id) || SANAL.find(m => m.id === id) || null;
    // the ante's own mode (its id is one option's anteMod) gets the same "<ante> · <option>" name in the rules table and on the replay card
    const ANTE_SATIR = (() => {
      if (!SECIM || !ANTE) return null; const x = SECIM.list.find(o => o.anteMod === ANTE.id); if (!x) return null;
      const base = modlar.find(m => m.id === x.mod) || {}, tag = (SECIM.etiket ? SECIM.etiket + ' ' : '') + x.etiket;
      return { ad: x.anteAd || (ANTE.ad || ANTE.id) + ' · ' + (base.ad || tag), adSocial: x.anteAdSocial || (ANTE.adSocial || ANTE.ad || ANTE.id) + ' · ' + (base.adSocial || base.ad || tag) };
    })();
    const BURST = !!(SECIM || oyun.burst);
    const S = { faz: 'yukleme', balance: 0, currency: launch.currency || (launch.social ? 'XGC' : 'USD'), levels: [], betIdx: 0, config: null,
      J: Object.assign({}, RGS.JURISDICTION), social: !!launch.social, mult: {}, maxBet: {}, feature: null, auto: 0, otomatikte: false, autoPick: 0, autoStopBonus: false,
      busy: false, playing: null, slam: false, skip: false, turbo: 0, quick: false, muted: false, music: 70, sfx: 80, lang: launch.lang, start: 0, t0: Date.now(),
      rounds: 0, fatal: null, replay: launch.kind === 'replay', last: null, secimI: 0, enIyi: 0, canli: null };
    if (SECIM) S.secimI = Math.max(0, SECIM.list.findIndex(x => x.mod === TABAN));
    const secili = () => (SECIM ? SECIM.list[S.secimI] : null);
    // the mode a round really plays: the pick (or the base game); with the ante on, the pick's ante mode; with another sticky mode, that mode
    const gercek = id => (ANTE && id === ANTE.id && secili() && secili().anteMod ? secili().anteMod : id);
    const turModu = () => (S.feature ? gercek(S.feature) : SECIM ? secili().mod : TABAN);
    const olaylar = [], uyarilar = [];
    const log = (...a) => { olaylar.push(a); if (olaylar.length > 600) olaylar.shift(); };
    const uyar = m => { uyarilar.push(m); if (root.console) root.console.warn('[Kabuk] ' + m); };
    let ui = null, rgs = o.rgs || null, R = null, RP = null, bekleyen = null, sayac = null, pending = null, jurT = 0, ro = null;
    let markaBitir = null, girisDevam = null, girisHazir = false, myAtla = null, myKilit = 0;

    // ---- settings kept between visits (never the bet, never a feature that is on) ----
    const KEY = 'kabuk:' + String(oyun.ad || 'oyun').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const oku = () => { try { return JSON.parse(root.localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
    const yaz = () => { try { root.localStorage.setItem(KEY, JSON.stringify({ turbo: S.turbo, quick: S.quick, muted: S.muted, music: S.music, sfx: S.sfx, lang: S.langSecildi ? S.lang : undefined })); } catch (e) {} };
    { const k = oku(); if (k.turbo >= 0 && k.turbo <= 2) S.turbo = k.turbo | 0; S.quick = !!k.quick; S.muted = !!k.muted;
      if (k.music >= 0 && k.music <= 100) S.music = +k.music; if (k.sfx >= 0 && k.sfx <= 100) S.sfx = +k.sfx; if (typeof k.lang === 'string') { S.lang = k.lang; S.langSecildi = true; } }

    // ---- small helpers ----
    const T = (k, v) => ui.T(k, v);
    const bekle = ms => new Promise(r => setTimeout(r, hizli ? 0 : ms));
    const gercekBekle = ms => new Promise(r => setTimeout(r, ms));          // jurisdiction waits are real time, never shortened
    const cal = (ad, op) => { try { return A.kabuk.ses.cal(ad, op); } catch (e) { return null; } };
    const bet = () => S.levels[S.betIdx] || 0;
    const carpan = id => (S.mult[id] !== undefined ? S.mult[id] : (oyun.motor && oyun.motor.MODES && oyun.motor.MODES[id] ? oyun.motor.MODES[id].cost : 1));
    const fiyat = id => M.cost(bet(), carpan(gercek(id)));
    const adOf = m => (m ? (S.social && m.adSocial) || m.ad || m.id : '');
    const sos = (obj, alan) => (obj ? (S.social && obj[alan + 'Social']) || obj[alan] || '' : '');
    const hiz = () => HIZLAR[S.turbo] * (S.quick ? 1.5 : 1);
    /* 0.4.0: the intro cards from oyun.giris (API.md §2). 2-3 cards (4+: the first 3; a single card gets the kit's 'maks' card next to it).
       'bonuslar': the kit's title "{n} BONUSES" (n = every bonus of oyun.bonuslar, the hidden one too) unless the game gives one, and up to 5
       bonus emblems; 'maks': the kit's "MAX WIN" and the max win from the one source the rules page uses (Kabuk.kurallar: motor.WINCAP),
       never a number the game types; 'ozellik': the game's title, line and 1-3 picture layers (or a frame strip). Without oyun.giris: null. */
    const girisLogo = () => (oyun.giris && oyun.giris.logo) || oyun.logo || null;
    function girisVeri() {
      const g = oyun.giris; if (!g || typeof g !== 'object' || !Array.isArray(g.kartlar)) return null;
      let list = g.kartlar.filter(k => k && typeof k === 'object').slice(0, 3);
      if (!list.length) return null;
      if (list.length === 1 && list[0].tur !== 'maks') list = list.concat([{ tur: 'maks' }]);
      const B = Object.values(oyun.bonuslar || {});
      return { arka: g.arka || null, blur: g.arkaBulanik, karart: g.arkaKarart, kartlar: list.map(k => k.tur === 'bonuslar'
        ? { tur: 'bonuslar', baslik: sos(k, 'baslik') || (B.length === 1 ? T('intro.bonusOne') : T('intro.bonusCount', { n: B.length })), metin: sos(k, 'metin'), chips: B.map(b => b && (b.kart || b.gorsel)).filter(Boolean).slice(0, 5) }
        : k.tur === 'maks' ? { tur: 'maks', baslik: T('intro.maxWin'), sayi: Number(kurallar(oyun, S.config, bet()).maxWin || 0).toLocaleString('en-US'), gorsel: k.gorsel || null, metin: sos(k, 'metin') }
          : { tur: 'ozellik', baslik: sos(k, 'baslik'), metin: sos(k, 'metin'), katmanlar: Array.isArray(k.katmanlar) && k.katmanlar.length ? k.katmanlar : k.gorsel ? [{ src: k.gorsel, hareket: 'yuzme' }] : null, kare: k.kare && k.kare.src ? k.kare : null }) };
    }
    const oyunCagir = (ad, ...a) => { try { if (typeof oyun[ad] === 'function') return oyun[ad](...a); } catch (e) { root.console && root.console.error(e); } return undefined; };
    const bosta = () => S.faz === 'oyun' && !S.busy && S.auto === 0 && !S.fatal;
    const toast = (text, warn, ms) => ui.toast(text, { kind: warn ? 'warn' : 'info', ms: ms || (warn ? 4000 : 2400) });
    const setBalance = v => { S.balance = v; if (ui) ui.set({ balance: v }); jur(); };
    function bar(p) {
      const f = S.feature && modOf(S.feature);
      ui.set(Object.assign({ balance: S.balance, bet: bet(), spinning: S.busy, auto: S.auto, turbo: S.turbo, muted: S.muted,
        feature: f ? { id: f.id, name: adOf(f), cost: fiyat(f.id), ante: !!f.ante } : null, canBetUp: S.betIdx < S.levels.length - 1, canBetDown: S.betIdx > 0, replay: S.replay },
        SECIM ? { secim: { tur: SECIM.tur, etiket: (S.social && SECIM.etiketSocial) || SECIM.etiket, list: SECIM.list.map(x => ({ etiket: sos(x, 'etiket'), mod: x.mod })), i: S.secimI, cost: fiyat(secili().mod) } } : null,
        SECIM || oyun.eylem ? { eylem: oyun.eylem || true } : null,
        oyun.enIyi ? { best: S.enIyi } : null, oyun.canli ? { canli: S.canli === null ? 0 : S.canli } : null, p));
    }
    const bildir = () => oyunCagir('bosta', S.busy ? (R && R.bonus ? 'bonus' : 'donuyor') : 'bosta');
    const sesAyar = () => { A.kabuk.ses.sessiz = S.muted; A.kabuk.ses.seviye = S.sfx / 100; oyunCagir('sesAyar', { muted: S.muted, music: S.music / 100, sfx: S.sfx / 100 }); };
    const hizAyar = () => oyunCagir('hiz', HIZLAR[S.turbo], S.turbo, S.quick);
    function turboSinir() { const max = S.J.disabledTurbo ? 0 : S.J.disabledSuperTurbo ? 1 : 2; if (S.turbo > max) S.turbo = max; if (S.J.disabledTurbo) S.quick = false; return max; }

    // jurisdiction strip: RTP of the mode in play, session clock, net position (only what the flags ask for)
    function jur() {
      const J = S.J; if (!ui || S.replay || !(J.displayRTP || J.displaySessionTimer || J.displayNetPosition)) return;
      const m = modOf(S.playing || turModu()), t = Math.floor((Date.now() - S.t0) / 1000), p = n => String(n).padStart(2, '0');
      ui.set({ jur: { rtp: J.displayRTP && m ? m.rtp || '' : '', session: J.displaySessionTimer ? p(Math.floor(t / 3600)) + ':' + p(Math.floor(t / 60) % 60) + ':' + p(t % 60) : '',
        net: J.displayNetPosition ? S.balance - S.start : null } });
    }

    // ---- errors ----
    function olumcul(err, text) {
      const code = (err && err.code) || 'unknown';
      S.fatal = code; S.auto = 0; S.otomatikte = false; log('olumcul', code);
      if (bekleyen) { const b = bekleyen; bekleyen = null; b.coz(); }
      ui.closeAll();
      ui.open('error', { title: T(OTURUM.includes(code) ? 'fatal.session' : 'fatal.title'), text: text || ui.metin().error(err), action: T('fatal.reload') });
      ui.set({ locked: true, auto: 0 }); cal('uyari');
      if (girisDevam) girisDevam();
      return false;
    }
    // a play request that failed: it is never sent again. Either a notice (the player may try again) or the fatal card.
    function playHatasi(err) {
      const code = err && err.code; log('hata', 'play', code || String(err));
      if (!code || OLUMCUL.includes(code) || !ui.metin().has('err.' + code)) return olumcul(err);
      S.auto = 0; cal('red'); toast(ui.metin().error(err), true, 5000);
      if (code === 'ERR_IPB' && S.feature) ozellikKapat(true, true);
      return false;
    }

    // ---- moments: one at a time, in the order the game asked for them ----
    function an(of, ms) {      // waits until the player continues (tap, button, Space, Spin) or ms pass (0 = no limit)
      return new Promise(res => {
        let t = 0;
        const coz = () => { if (bekleyen && bekleyen.coz === coz) bekleyen = null; clearTimeout(t); res(); };
        bekleyen = { of, coz };
        if (ms > 0) t = setTimeout(coz, hizli ? 0 : ms);
      });
    }
    async function kartSay(of, c) { bekleyen = { of, coz: c.bitir }; await c.promise; if (bekleyen && bekleyen.coz === c.bitir) bekleyen = null; }
    // the bar's win (or bonus total) field runs up to its new value; mid-count it shows the currency's own decimals
    // (winExact / totalExact false), the final value every decimal (0.2.4). A second call for the same field and the same
    // amount (win() and spinEnd() of one spin, back to back) lets the running count go on instead of jumping to its end.
    function barSay(alan, hedef, sn) {
      if (sayac && sayac.alan === alan && sayac.hedef === hedef && !hizli && !S.skip) return;
      if (sayac) sayac.bitir();
      const from = ui.state[alan] || 0, kesin = alan === 'total' ? 'totalExact' : 'winExact';
      if (hizli || S.skip || !(sn > 0) || !(hedef > from)) { ui.set({ [alan]: hedef, [kesin]: true }); return; }
      const c = sayac = say(from, hedef, sn, (v, done) => { ui.set({ [alan]: done ? hedef : Math.round(v), [kesin]: !!done }); if (done && sayac === c) sayac = null; });
      if (sayac === c) { c.alan = alan; c.hedef = hedef; }
    }
    async function buyukKazanc(total, cap) {
      const sure = Object.assign({}, SAYIM, skin.hareket && skin.hareket.sayim), x = total / R.olcu;
      const son = cap ? 'max' : (kademe(x, oyun.esikler) || 'big');
      log('an', 'bigwin', son);
      // the game's own tier titles (oyun.basliklar: { big, mega, epic, max }: picture path, { src, w, h, metin } or text); none: the kit's
      ui.open('bigwin', { tier: 'big', amount: 0, mult: 0, counting: true, exact: false, basliklar: oyun.basliklar || null }); ui.set({ locked: true });
      const sn = hizli ? 0 : sure[son] / hiz();
      cal('sayim', { sure: sure[son] / hiz(), dur: sn, tier: son }); parcacik(ui, skin, 'big');
      const c = sayim(ui, { to: total, bet: R.olcu, esikler: oyun.esikler, capped: cap, seconds: sn,
        onTier: t => { log('kademe', t); cal(t === 'max' ? 'maks' : 'kademe', { tier: t }); parcacik(ui, skin, t); } });
      // 0.3.2 (2 Dec, "card $15.39, bar $21.20"): while the card counts, the bar's WIN is empty, so the card's running amount is
      // the only amount on screen; the field comes back with the exact total when the count ends (never a second, different
      // number, and the bar never counts backwards)
      if (sayac) sayac.bitir();
      ui.set({ win: total, winExact: true, winGizli: true });
      try { await kartSay('bigwin', c); } finally { ui.set({ winGizli: false }); }
      // the count is over (or was cut short): its sound stops with it
      try { A.kabuk.ses.dur('sayim'); } catch (e) {}
      cal('sayimBitti', { tier: son });
      log('bigwin', son, ui.q('bigwin-amount').getAttribute('aria-label') || ui.q('bigwin-amount').textContent);
      await an('bigwin', S.otomatikte ? 1200 : 4000);
      ui.close('bigwin'); ui.set({ locked: false });
    }

    /* 0.3.1: the game's own bonus intro scene instead of the card. The kit keeps only the tap layer and the spin count:
         oyun.bonusGiris(ctx) plays the scene and resolves when it holds its last frame (painted name + painted count standing);
         ctx = { kind, name, rule, spins, hiz, hizli, otomatik, sosyal, say(cb), atla(fn) }
           say(cb): the kit's count of the free spins, cb(value, done) on every step and once with done = true; resolves at the end
           atla(fn): the game hands its skip; a tap before the held frame calls it (the scene jumps to its last frame)
         then the hint shows and a tap (Space, Spin) starts the bonus (autoplay: after 2.2 s); oyun.bonusGirisBitti({ kind, hizli })
         plays the way out (at most 2.5 s). hizli (tests, reduced motion): the scene should resolve at once.                         */
    const uyu = ms => new Promise(r => setTimeout(r, ms));
    async function bonusSahnesi(i, name, b, n) {
      let atlaFn = null;
      const hz = !!(hizli || ui.secenek.hareketsiz);
      const ctx = { kind: i.kind, name, rule: sos(b, 'kural'), spins: n, hiz: hiz(), hizli: hz, otomatik: !!S.otomatikte, sosyal: !!S.social,
        say(cb) {
          const adim = (v, done) => { const k = done ? n : clamp(Math.round(v), 1, n); ui.update('bonusintro', { spins: k, counting: !done }); try { cb && cb(k, !!done); } catch (e) { root.console && root.console.error(e); } };
          if (hz || n <= 1) { adim(n, true); return Promise.resolve(); }
          return say(1, n, Math.min(1.2, .35 + .04 * n) / hiz(), adim).promise;
        },
        atla(fn) { atlaFn = typeof fn === 'function' ? fn : null; } };
      const p = Promise.resolve(oyunCagir('bonusGiris', ctx)).catch(e => { root.console && root.console.error(e); });
      let tik = an('bonusintro', 0);
      const once = await Promise.race([p.then(() => 0), uyu(hz ? 0 : 12000).then(() => 0), tik.then(() => 1)]);
      if (once) { log('bonusSahneAtla', i.kind); try { if (atlaFn) atlaFn(); } catch (e) { root.console && root.console.error(e); } await Promise.race([p, uyu(1500)]); tik = an('bonusintro', 0); }
      ui.update('bonusintro', { hazir: true });
      await (S.otomatikte ? Promise.race([tik, uyu(hizli ? 0 : 2200)]) : tik);
      if (bekleyen && bekleyen.of === 'bonusintro') bekleyen = null;
    }

    /* 0.3.3: the game's own count scene instead of the total card (owner: the kit card looks amateur). One hook for every count
       screen; in 0.3.3 the kit calls it for the bonus total ('bonustotal'), the big win keeps its card (the hook is open for it):
         oyun.sayimSahnesi(tur, ctx) plays the way in (background, mascot, painted title) and resolves when the scene holds and
         the amount may count; ctx = { tur, kind, name, tutar (atomic), carpan (x bet), capped, hiz, hizli, otomatik, sosyal,
         sayim(cb), atla(fn), yer(y) }
           sayim(cb): cb(amount, done) on every step of the kit's count and once with done = true (the scene may react)
           atla(fn): the game hands its skip; a tap during the way in calls it (the scene jumps to its held frame)
           yer(y): where the kit's amount line stands, 0..1 of the screen height (default .62), so the art can frame it
         The kit counts and shows the amount itself (readable text, the money rules, MAX WIN when capped), the hint shows when the
         count ends, a tap (autoplay: 1.8 s) closes, then oyun.sayimSahnesiBitti(tur, { kind, hizli }) plays the way out (<= 2.5 s).
         hizli (tests, reduced motion): the scene should resolve at once. Without the hook the card shows as before.              */
    async function sayimSahnesiGiris(tur, d, dinle) {
      let atlaFn = null;
      const hz = !!(hizli || ui.secenek.hareketsiz);
      const ctx = Object.assign({ tur }, d, { hiz: hiz(), hizli: hz, otomatik: !!S.otomatikte, sosyal: !!S.social,
        sayim(cb) { if (typeof cb === 'function') dinle.push(cb); },
        atla(fn) { atlaFn = typeof fn === 'function' ? fn : null; },
        yer(y) { y = +y; if (y >= .15 && y <= .9) ui.update(tur, { yer: y }); } });
      const p = Promise.resolve(oyunCagir('sayimSahnesi', tur, ctx)).catch(e => { root.console && root.console.error(e); });
      const tik = an(tur, 0);
      const once = await Promise.race([p.then(() => 0), uyu(hz ? 0 : S.otomatikte ? 3000 : 6000).then(() => 2), tik.then(() => 1)]);
      if (once) { log('sayimSahneAtla', tur, once); try { if (atlaFn) atlaFn(); } catch (e) { root.console && root.console.error(e); } await Promise.race([p, uyu(hz ? 0 : 1500)]); }
      if (bekleyen && bekleyen.of === tur) bekleyen = null;
    }

    // ---- the hooks a game calls from playRound (API.md §3); amounts are hundredths of the bet ----
    function kancalar() {
      const r = R;
      const para = h => M.payout(R.bet, Math.max(0, Math.round(+h || 0)));
      const sira = fn => (R.kuyruk = R.kuyruk.then(fn).catch(e => { root.console && root.console.error(e); }));
      const goster = () => { if (R.bonus && R.bonus.barda) barSay('total', para(R.total), .35 / hiz()); else barSay('win', para(R.total), .35 / hiz()); canliYaz(R.total); };
      // 0.3.0: the live TOTAL x slot (oyun.canli): the round's total so far in x of the base bet
      const canliYaz = h => { if (!oyun.canli) return; S.canli = Math.max(0, +h || 0) / 100; ui.set({ canli: S.canli }); };
      const H = {
        spinStart(i) { i = i || {}; log('spinStart', !!i.free); S.slam = false; R.spinTaban = R.total; if (!i.free && !R.bonus && R.total === 0) { if (sayac) sayac.bitir(); ui.set({ win: 0, winExact: true }); canliYaz(0); } },
        win(i) { if (!i) return; R.total = +i.total || 0; goster(); },
        spinEnd(i) { i = i || {}; if (i.total !== undefined) R.total = +i.total || 0; else if (i.win !== undefined) R.total = R.spinTaban + (+i.win || 0); log('spinEnd', R.total); goster(); },
        bonusStart(i) {
          i = i || {}; R.hadBonus = true;
          return sira(async () => {
            const b = (oyun.bonuslar || {})[i.kind] || {}, name = sos(b, 'ad') || adOf(modOf(i.kind)) || String(i.kind || '');
            // "stop when a bonus starts": autoplay ends here, so the card waits for the player
            if (S.autoStopBonus && (S.auto > 0 || S.otomatikte)) { S.auto = 0; S.otomatikte = false; ui.set({ auto: 0 }); }
            R.bonus = { kind: i.kind, name, left: i.spins || 0, barda: false }; log('an', 'bonusintro', i.kind, i.spins || 0);
            const n = i.spins || 0, sahne = typeof oyun.bonusGiris === 'function';      // 0.3.1: the game's own intro scene (API.md §3)
            cal('bonusKart'); ui.open('bonusintro', { id: i.kind, name, rule: sos(b, 'kural'), spins: n, art: b.gorsel || null, sahne, hazir: false }); ui.set({ locked: true });
            if (sahne) await bonusSahnesi(i, name, b, n);
            else {
              // the free-spin count runs up to its number (the card was fitted to the full number first); not in tests or without motion
              if (!hizli && !ui.secenek.hareketsiz && n > 1) say(1, n, Math.min(.8, .25 + .03 * n) / hiz(), (v, done) => ui.update('bonusintro', { spins: done ? n : clamp(Math.round(v), 1, n), counting: !done }, { fit: !!done }));
              await an('bonusintro', S.otomatikte ? 2200 : 0);
            }
            ui.close('bonusintro'); if (sayac) sayac.bitir();
            if (sahne) await Promise.race([Promise.resolve(oyunCagir('bonusGirisBitti', { kind: i.kind, hizli: !!(hizli || ui.secenek.hareketsiz) })), uyu(hizli ? 0 : 2500)]);
            R.bonus.barda = true; ui.set({ bonus: { left: R.bonus.left, name }, total: para(R.total), totalExact: true, locked: false }); bildir();
          });
        },
        fsSpin(i) { i = i || {}; if (!R.bonus) return; R.bonus.left = Math.max(0, +i.left || 0); R.fsSpins++; if (!S.skip && R.bonus.barda) ui.set({ bonus: { left: R.bonus.left, name: R.bonus.name } }); },
        retrigger(i) { i = i || {}; if (!R.bonus) return; R.bonus.left = Math.max(0, +i.left || 0); log('retrigger', i.added); if (S.skip) return; if (R.bonus.barda) ui.set({ bonus: { left: R.bonus.left, name: R.bonus.name } }); toast(T('bonus.more', { n: i.added })); },
        mystery(i) {
          i = i || {};
          return sira(async () => {
            const my = oyun.mystery || {}, son = my.sonuclar || [];
            // the top outcome gets the bigger landing: the ones the game marks (ust: true), else the hidden mode, else the smallest share
            const dolu = son.filter(s => !s.bos), isaret = dolu.filter(s => s.ust), gizli = dolu.filter(s => (modOf(s.id) || {}).tur === 'gizli');
            const enAz = Math.min(...dolu.map(s => +s.pay || 0)), ust = new Set((isaret.length ? isaret : gizli.length ? gizli : dolu.filter(s => (+s.pay || 0) === enAz)).map(s => s.id));
            const outs = son.map(s => { const b = (oyun.bonuslar || {})[s.id] || {}; return { id: s.id, name: sos(b, 'ad') || adOf(modOf(s.id)) || s.id, share: s.pay, art: s.gorsel || b.kart || b.gorsel || null, blank: !!s.bos, top: ust.has(s.id) }; });
            const hedef = outs.findIndex(o => o.id === i.picked), secilen = outs[hedef] || {};
            log('an', 'mystery', i.picked);
            ui.set({ locked: true });
            // the light runs only where there is motion and more than one card; a test (hizli), reduced motion and ?hareket=0 open the result at once
            let atlandi = false;
            if (!hizli && !ui.secenek.hareketsiz && outs.length > 1 && hedef >= 0) {
              ui.open('mystery', { outcomes: outs, picked: null, lit: null, rolling: true }); cal('ac');
              const plan = mysteryPlan(mysteryDongu(ui.qa('mystery-card')), hedef, hiz() * (S.otomatikte ? 2 : 1));
              log('mysteryPlan', plan.yol.length, plan.toplam);
              // a tap on the card, Space, the stop button (or the end of the round) jumps straight to the result
              await new Promise(res => {
                let k = -1, t = 0, bitti = false;
                const bitir = sebep => { if (bitti) return; bitti = true; clearTimeout(t); myAtla = null; if (bekleyen && bekleyen.coz === atla) bekleyen = null; if (sebep) { atlandi = true; log('mysteryAtla', k); } res(); };
                const atla = () => { myKilit = now() + 350; bitir(true); };      // the same tap must not also press the CONTINUE it just enabled
                bekleyen = { of: 'mystery', coz: atla }; myAtla = atla;
                const adim = () => {
                  if (bitti) return;
                  if (!ui.isOpen('mystery')) return bitir(false);
                  if (++k >= plan.yol.length) return bitir(false);
                  const id = outs[plan.yol[k]].id; ui.update('mystery', { lit: id }, { fit: false }); log('mysteryIsik', id);
                  cal('myTik', { vol: .55, semis: Math.round(4 * k / Math.max(1, plan.yol.length - 1)) });
                  t = setTimeout(adim, plan.araliklar[k]);
                };
                t = setTimeout(adim, plan.bekle);
              });
              if (!ui.isOpen('mystery')) return;
              ui.update('mystery', { picked: i.picked, lit: null, rolling: false });
            } else {
              ui.open('mystery', { outcomes: outs, picked: i.picked });
            }
            // landing: the blank lands calmly; the top outcome gets the stronger sound and the skin's particles
            log('mysteryInis', i.picked, atlandi);
            if (secilen.blank) cal('myBos');
            else { cal('mystery', { top: !!secilen.top }); if (secilen.top) { cal('kademe', { tier: 'big' }); parcacik(ui, skin, 'big'); } }
            await an('mystery', S.otomatikte ? 1800 : 0);
            ui.close('mystery'); ui.set({ locked: false });
          });
        },
        wincap(i) { i = i || {}; R.capped = true; if (i.win !== undefined) R.total = +i.win || 0; log('wincap', R.total); goster(); },
        bonusEnd(i) {
          i = i || {};
          return sira(async () => {
            const b = R.bonus || { kind: i.kind, name: sos((oyun.bonuslar || {})[i.kind], 'ad') || String(i.kind || '') };
            const capped = !!i.capped || R.capped, winH = i.win !== undefined ? +i.win || 0 : R.total;
            if (i.total !== undefined) R.total = +i.total || 0; else if (R.total < winH) R.total = winH;
            // 0.3.4 (audit 2 Dec, "MAX WIN $4,998.44, bar $5,000.00"): at the win cap the card shows the round's capped total, the max win itself
            const kartH = capped ? Math.max(winH, R.total) : winH, amt = para(kartH);
            if (i.skipped || S.skip) { R.skipped = true; S.skip = false; }
            if (sayac) sayac.bitir();
            log('an', 'bonustotal', b.kind, winH, !!i.skipped, capped);
            const sure = Object.assign({}, SAYIM, skin.hareket && skin.hareket.sayim).toplam / hiz();
            cal('toplamKart'); if (capped) cal('maks'); if (typeof oyun.sayimSahnesi !== 'function') parcacik(ui, skin, capped ? 'max' : 'toplam');      // 0.3.3: the game's scene celebrates itself
            // 0.3.2: while the total card counts, the bar's TOTAL (and WIN) field is empty: the card's amount is the only one on screen
            // 0.3.3: oyun.sayimSahnesi: the game's own scene behind the kit's amount (no card, no kit decoration)
            const sahne = typeof oyun.sayimSahnesi === 'function', dinle = [];
            ui.open('bonustotal', { id: b.kind, name: b.name, amount: 0, mult: 0, capped, counting: true, exact: false, sahne, asama: sahne ? 'giris' : null, yer: null }); ui.set({ locked: true, total: para(R.total), totalExact: true, totalGizli: true, winGizli: true });
            try {
              if (sahne) { await sayimSahnesiGiris('bonustotal', { kind: b.kind, name: b.name, tutar: amt, carpan: kartH / 100, capped }, dinle); ui.update('bonustotal', { asama: 'say' }); }
              await kartSay('bonustotal', say(0, amt, hizli ? 0 : sure, (v, done) => {
                const a = done ? amt : Math.round(v); ui.update('bonustotal', { amount: a, counting: !done, exact: !!done, mult: done ? kartH / 100 : 0 });
                for (const f of dinle) { try { f(a, !!done); } catch (e) { root.console && root.console.error(e); } } }));
              if (sahne) ui.update('bonustotal', { asama: 'hazir' });
              await an('bonustotal', S.otomatikte ? 1800 : 0);
            }
            // 0.3.4 (audit 2 Dec, "card $46.04, bar $49.04"): the bar stays empty while the card or scene is on screen, counting or held
            // (the card shows the bonus win, the bar the round total: two amounts at once); the round total comes back when it closes
            finally { ui.close('bonustotal'); ui.set({ totalGizli: false, winGizli: false }); }
            if (sahne) await Promise.race([Promise.resolve(oyunCagir('sayimSahnesiBitti', 'bonustotal', { kind: b.kind, hizli: !!(hizli || ui.secenek.hareketsiz) })), uyu(hizli ? 0 : 2500)]);
            R.bonusShown = true; if (capped) R.maxShown = true; R.bonus = null;
            ui.set({ bonus: null, win: para(R.total), winExact: true, locked: false }); bildir();
          });
        },
        /* 0.3.0 (Burst): a special round without a card or a counter. ozelTur({ kind, ad }): "stop when a special round starts" ends the
           autoplay here, a short title strip shows the name (<= 1.5 s), the shell logs it; ozelTurBitti({ kind }): only logged (no total card:
           the round's win is celebrated by final() as usual). Neither returns a promise: the game plays on. */
        ozelTur(i) {
          i = i || {}; const b = (oyun.bonuslar || {})[i.kind] || {}, name = i.ad || sos(b, 'ad') || adOf(modOf(i.kind)) || String(i.kind || '');
          R.ozel = i.kind || true; R.hadBonus = true; log('ozelTur', i.kind, name);
          if (S.autoStopBonus && (S.auto > 0 || S.otomatikte)) { S.auto = 0; S.otomatikte = false; ui.set({ auto: 0 }); log('otoDur', 'ozelTur'); }
          if (name) ui.toast(name, { kind: 'ozel', ms: hizli ? 50 : 1500 });
          cal('bonusKart'); oyunCagir('bosta', 'bonus');
        },
        ozelTurBitti(i) { i = i || {}; log('ozelTurBitti', i.kind || R.ozel); R.ozel = null; },
        final(i) {
          i = i || {};
          return sira(async () => {
            if (R.finalDone) return; R.finalDone = true;
            if (i.win !== undefined && Math.round(+i.win) !== R.pm) uyar('final({ win: ' + i.win + ' }) differs from the round\'s payoutMultiplier ' + R.pm + '; the RGS amount is shown');
            if (sayac) sayac.bitir();
            // the amount settled by the RGS is what stays in the win field
            ui.set({ win: R.payout, winExact: true, bonus: null }); log('final', R.pm, R.payout); canliYaz(R.pm);
            if (oyun.enIyi && !S.replay && R.payout > S.enIyi) { S.enIyi = R.payout; ui.set({ best: S.enIyi }); }
            const cap = R.capped || !!(oyun.motor && oyun.motor.WINCAP && R.pm >= oyun.motor.WINCAP);
            const tier = cap ? 'max' : kademe(R.pm / 100 / R.bedel, oyun.esikler);      // 0.3.0: Burst: x of the round's cost (R.bedel 1 elsewhere)
            // after a bonus its own total card already celebrated the amount: no second show
            if ((cap && !R.maxShown) || (tier && !cap && !R.bonusShown)) await buyukKazanc(R.payout, cap);
          });
        },
      };
      for (const k of KANCALAR) { const f = H[k]; H[k] = function (i) { if (R !== r) return undefined; r.cagri[k] = (r.cagri[k] || 0) + 1; return f(i); }; }      // a hook of a round that is over does nothing
      return H;
    }
    // plays one round on the stage and keeps the bar and the cards in step; resolves when everything of it has been shown
    async function oynat(round, payout, ctx) {
      const bedel = BURST ? Math.max(1, +carpan(round.mode) || 1) : 1;      // 0.3.0: Burst big wins count in x of what the round cost
      R = { bet: round.amount, bedel, olcu: BURST ? M.cost(round.amount, bedel) : round.amount, mode: round.mode, pm: round.payoutMultiplier, payout, total: 0, spinTaban: 0, capped: false, bonusShown: false, maxShown: false, hadBonus: false,
        bonus: null, skipped: false, finalDone: false, fsSpins: 0, kuyruk: Promise.resolve(), cagri: {} };
      const H = kancalar(), r = R;
      S.slam = false; S.skip = false; bildir(); jur();
      try {
        await oyun.playRound(round, H, Object.assign({ turbo: S.turbo, quick: S.quick, auto: S.otomatikte, replay: false, resumed: false }, ctx));
        await r.kuyruk;
        if (!r.finalDone) await H.final({});             // a game that never called final still gets its win settled and celebrated
      } finally {
        if (sayac) sayac.bitir();
        if (bekleyen) { const b = bekleyen; bekleyen = null; b.coz(); }
        for (const n of ['bigwin', 'bonusintro', 'bonustotal', 'mystery']) ui.close(n);
        S.slam = false; S.skip = false; S.son = { cagri: r.cagri, skipped: r.skipped, hadBonus: r.hadBonus, capped: r.capped, fsSpins: r.fsSpins };
        ui.set({ bonus: null, locked: false, win: payout, winExact: true });
        R = null;
      }
    }

    // ---- rounds ----
    const minMs = () => { const v = +S.J.minimumRoundDuration || 0; return v > 100 ? v : v * 1000; };
    async function round(mode) {
      const t0 = now(), amount = bet();
      let res;
      // the play request is sent once and never retried; the balance shown is the one in its answer
      try { res = await rgs.play(amount, mode); } catch (err) { return playHatasi(err); }
      setBalance(res.balance.amount);
      return bitir(res.round, mode, t0, false);
    }
    // plays a round the RGS opened (a new one, or an unfinished one from authenticate) and settles it
    async function bitir(r, mode, t0, resumed) {
      const book = RGS.toBook(r);
      const payout = Number.isSafeInteger(r.payout) ? r.payout : M.payout(r.amount, book.payoutMultiplier);
      S.playing = mode; S.rounds++; S.last = { mode, id: r.betID, pm: book.payoutMultiplier, payout, resumed: !!resumed };
      log('tur', mode, book.payoutMultiplier, !!resumed);
      let shown = true;
      try { await oynat({ id: r.betID, mode, events: book.events, payoutMultiplier: book.payoutMultiplier, amount: r.amount }, payout, { mode, bet: r.amount, resumed: !!resumed }); }
      catch (err) {
        // the picture failed, not the round: the RGS has the result, so it is still settled below and its amount is shown
        root.console && root.console.error(err); shown = false; log('hata', 'sahne', String(err && err.message || err));
        ui.set({ win: payout, winExact: true }); toast(T('err.round'), true, 5000);
      }
      const left = minMs() - (now() - t0); if (left > 0) await gercekBekle(left);
      if (r.active) {
        // end-round is not a bet: one more try after a short pause, then the fatal card (a reload resumes the round)
        let b = null;
        for (let i = 0; i < 2 && !b; i++) {
          try { b = await rgs.endRound(); }
          catch (err) { log('hata', 'endRound', err && err.code); if (i === 1 || OLUMCUL.includes(err && err.code)) { S.playing = null; olumcul(err); return false; } await gercekBekle(hizli ? 60 : 900); }
        }
        setBalance(b.balance.amount);
      }
      S.playing = null; jur();
      return shown;
    }
    // never send a play the balance cannot cover
    function karsilar(price, mode, oto) {
      const mb = S.maxBet[mode];
      if (mb && bet() > mb) { cal('red'); toast(T('bet.max'), true); return false; }
      if (S.balance >= price) return true;
      // demo only: a fully spent play-money balance resets to the start amount
      if (rgs && rgs.refill && S.balance < S.levels[0]) { setBalance(rgs.refill(S.start || M.fromUnits('1000')).amount); toast(T('demo.refill', { amount: ui.para(S.balance, { cut: true }) })); return false; }
      cal('red'); toast(T(oto ? 'auto.stopLow' : 'bal.low'), true); log('yetersiz', price, S.balance);
      return false;
    }
    // a sticky feature the balance no longer covers switches itself off and says so
    function ozellikTamam() { if (!S.feature || S.balance >= fiyat(S.feature)) return true; ozellikKapat(true); return false; }
    function ozellikKapat(low, sessiz) {
      const m = modOf(S.feature); if (!m) { S.feature = null; return; }
      S.feature = null; log('ozellik', m.id, false, !!low); if (!sessiz) { cal(low ? 'red' : 'acKapa'); toast(T(low ? 'mode.offLow' : 'mode.off', { name: adOf(m) }), !!low); }
      bar(); jur(); if (ui.isOpen('buy')) ui.update('buy', menu());
    }
    async function tur(mode) {
      S.busy = true; bar({ win: 0, winExact: true }); bildir();
      await round(mode);
      S.busy = false; if (!S.fatal) bar(); bildir();
    }
    function spin() {
      if (S.replay || S.faz !== 'oyun' || S.fatal || S.busy || S.auto > 0 || ui.isOpen()) return false;
      if (!ozellikTamam()) return false;
      const mode = turModu();
      if (!karsilar(M.cost(bet(), carpan(mode)), mode)) return false;
      cal('spin'); tur(mode); return true;
    }
    function slam() {
      if (S.J.disabledSlamstop || !R || S.slam || S.skip || S.replay || bekleyen) return false;
      S.slam = true; log('slam'); cal('dur'); oyunCagir('slam'); return true;
    }
    // the stop button: ends autoplay after this spin, else continues an open moment, else slam-stops the spin
    function dur() {
      if (S.auto > 0) { S.auto = 0; ui.set({ auto: 0 }); toast(T('auto.stopNext')); log('otoDur'); if (bekleyen) bekleyen.coz(); return; }
      if (bekleyen) { bekleyen.coz(); return; }
      slam();
    }
    // bonus skip: the game drops the rest of the bonus WITHOUT playing it and goes straight to bonusEnd({ skipped: true })
    function gec() {
      if (!R || !R.bonus || !R.bonus.barda || S.skip || bekleyen || typeof oyun.skip !== 'function') return false;
      S.skip = true; if (sayac) sayac.bitir(); log('skip'); cal('tikla'); ui.toast(''); oyunCagir('skip'); return true;
    }
    async function otomatik(n, op) {
      if (!bosta() || S.J.disabledAutoplay || !(n > 0)) return;
      if (op && op.stopOnBonus !== undefined) S.autoStopBonus = !!op.stopOnBonus;
      S.auto = n; S.otomatikte = true; S.busy = true; log('oto', n); bar({ win: 0, winExact: true }); bildir();
      while (S.auto > 0 && !S.fatal) {
        if (!ozellikTamam()) break;
        const mode = turModu();
        if (!karsilar(M.cost(bet(), carpan(mode)), mode, true)) break;
        if (S.auto !== Infinity) S.auto--;
        bar({ win: 0, winExact: true });
        if (!await round(mode)) break;
        if (S.auto > 0) await bekle(260 / hiz());
      }
      S.auto = 0; S.otomatikte = false; S.busy = false; if (!S.fatal) bar(); bildir();
    }

    // ---- bet ladder ----
    function bahisSec(i, k) {
      if (!bosta() || i < 0 || i >= S.levels.length || i === S.betIdx) return false;
      S.betIdx = i; cal(k < 0 ? 'bahisEksi' : 'bahisArti'); bar(); oyunCagir('bahis', bet()); log('bahis', bet());
      if (ui.isOpen('buy')) ui.update('buy', menu());
      return true;
    }

    // ---- 0.3.0: the player's choice (oyun.secim): while idle; with the ante on too, not with another sticky mode. The game hears it: oyun.secildi({ i, etiket, mod, anteMod }) ----
    function secimSec(i) {
      if (!SECIM || i < 0 || i >= SECIM.list.length || S.replay) return false;
      if (!bosta() || (S.feature && !(ANTE && S.feature === ANTE.id))) { if (bosta()) cal('red'); return false; }
      if (i === S.secimI) return false;
      S.secimI = i; const x = SECIM.list[i]; cal('secim', { i }); log('secim', i, x.mod); bar(); jur();
      oyunCagir('secildi', { i, etiket: x.etiket, mod: x.mod, anteMod: x.anteMod || null });
      if (ui.isOpen('buy')) ui.update('buy', menu());
      return true;
    }

    // ---- feature menu, confirmation, sticky features ----
    const menu = () => ({ bet: bet(), canBetUp: S.betIdx < S.levels.length - 1, canBetDown: S.betIdx > 0,
      items: S.J.disabledBuyFeature ? [] : modKartlari(oyun, S.config, bet(), S.balance, S.feature, { social: S.social, carpan: id => carpan(gercek(id)) }) });
    function sor(id) {
      const m = modOf(id); if (!m || (m.tur !== 'al' && m.tur !== 'acKapa') || !bosta() || S.J.disabledBuyFeature) return;
      const price = fiyat(id);
      if (!karsilar(price, id)) return;
      pending = id; cal('tikla');
      ui.open('confirm', Object.assign({ id, kind: m.tur === 'acKapa' ? 'toggle' : 'buy', name: adOf(m), desc: sos(m, 'cumle'), art: m.amblem || null, price, balanceAfter: S.balance - price, sticky: m.tur === 'acKapa' }, amblemVerisi(oyun, m, S.social)));
    }
    function onayla(d) {
      const id = pending; pending = null; ui.close('confirm');
      if (!id || (d && d.id && d.id !== id)) return;
      ui.close('buy');
      const m = modOf(id); if (!m || !bosta() || !karsilar(fiyat(id), id)) return;
      cal('onay'); log('onay', id);
      // a toggle stays on for every spin until it is switched off; a purchase plays its round now
      if (m.tur === 'acKapa') { S.feature = id; log('ozellik', id, true); bar(); jur(); toast(T('mode.on', { name: adOf(m), cost: ui.para(fiyat(id), { cut: true }) })); }
      else tur(id);
    }

    // ---- settings ----
    const ayarVerisi = () => ({ muted: S.muted, music: S.music, sfx: S.sfx, turbo: S.turbo, quick: S.quick, lang: ui.metin().lang, langs: A.metin.LANGS, version: oyun.surum || '' });
    function ayarAc() { ui.open('settings', ayarVerisi()); if (S.J.disabledTurbo) { const q = ui.q('settings-quick'); if (q) q.hidden = true; ui.relayout(); } }
    function ayarla(d) {
      const k = d.key, v = d.value;
      if (k === 'sound') S.muted = !+v;
      else if (k === 'music') S.music = clamp(+v || 0, 0, 100);
      else if (k === 'sfx') S.sfx = clamp(+v || 0, 0, 100);
      else if (k === 'turbo') { S.turbo = clamp(+v | 0, 0, 2); turboSinir(); hizAyar(); }
      else if (k === 'quick') { S.quick = !!+v && !S.J.disabledTurbo; hizAyar(); }
      else if (k === 'autoStopBonus') { S.autoStopBonus = !!+v; return; }
      else if (k === 'lang') { if (!A.metin.LANGS.includes(v)) return; S.lang = v; S.langSecildi = true; ui.ayar({ dil: v }); oyunCagir('dil', v); }
      else return;
      sesAyar(); yaz(); log('ayar', k, v);
      if (!S.fatal) bar();
      if (ui.isOpen('settings')) { ui.update('settings', ayarVerisi()); if (S.J.disabledTurbo) { const q = ui.q('settings-quick'); if (q) q.hidden = true; } }
    }

    // ---- replay: one recorded round, no session and no wallet call; the card first, then the round, then "Play Again" ----
    function replayKart(done) {
      const m0 = modOf(String(launch.mode)) || modOf(String(launch.mode).toLowerCase()) || modOf(TABAN);
      const m = m0 && ANTE_SATIR && ANTE && m0.id === ANTE.id ? Object.assign({}, m0, ANTE_SATIR) : m0;
      ui.open('replay', { mode: m ? adOf(m) : T('mode.base'), bet: bet(), costMultiplier: RP.costMultiplier, payoutMultiplier: RP.book.payoutMultiplier, done: !!done });
    }
    async function replayOynat() {
      if (S.busy || !RP || S.fatal) return;
      S.busy = true; cal('tikla'); ui.close('replay'); bar({ win: 0, winExact: true });
      const id = modOf(String(launch.mode)) ? String(launch.mode) : (modOf(String(launch.mode).toLowerCase()) ? String(launch.mode).toLowerCase() : TABAN);
      S.playing = id; S.rounds++; log('tur', id, RP.book.payoutMultiplier, 'replay');
      try { await oynat({ id: RP.book.id, mode: id, events: RP.book.events, payoutMultiplier: RP.book.payoutMultiplier, amount: bet() }, M.payout(bet(), RP.book.payoutMultiplier), { mode: id, bet: bet(), replay: true }); }
      catch (err) { root.console && root.console.error(err); log('hata', 'sahne', String(err && err.message || err)); toast(T('err.round'), true, 5000); }
      S.playing = null; S.busy = false; bar(); bildir();
      if (!S.fatal) replayKart(true);
    }

    /* kabuk.sosyalTara({ ekranlar }) -> { social, currency, temiz, bulunan: [{ yer, ifade, metin }], dolar: [{ yer, metin }], taranan, not }
       The social-mode check a game's checks call on a game opened with social=true (and currency=XGC / XSC):
         dom      every visible text of the page, the stage's own DOM included (text, aria-label, alt, title, placeholder)
         ekran    (ekranlar !== false, only while idle with nothing open) each kit screen opened once with live data and closed
                  again: feature menu, confirmation of each feature, settings, game info (every section), autoplay, bet picker,
                  intro panels, bonus intro / total of each bonus, big-win card of each tier, replay card of each mode
         sozluk   the kit's and the game's social dictionary (every key, as the social layer resolves it)
         oyun     every text of the game object (Kabuk.oyunMetinleri: mode names and ids, bonus names, panels, rules page, titles)
       dolar: in XGC / XSC (and XEC) no text may carry "$" and the balance must end in GC / SC.
       kurallar (0.2.7, with ekranlar; Underdog, Engine Support 1 Dec: "The win table is missing in Social Mode"): the game info is
                opened once as the normal page and once as the social page and measured section by section: { normal, social,
                fark: [{ yer, metin }] }. The social page must show the same sections (by id, each with a title) and in each the
                same number of blocks, pictures, Symbol Wins symbols and rows, features and mode rows: only the words change.
       temiz = social, nothing found, no "$" and no kurallar.fark.
       Pictures, canvas and WebGL text cannot be read here: the game checks its own painted words.                           */
    function gorunurMetin(kok, on) {
      const out = [], W = root.getComputedStyle ? e => root.getComputedStyle(e) : () => ({});
      const yerOf = e => { const u = e.closest && e.closest('[data-ui]'); return on + (u ? u.dataset.ui : (e.id ? '#' + e.id : e.tagName.toLowerCase())); };
      const els = [kok].concat([...kok.querySelectorAll('*')]);
      for (const e of els) {
        if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(e.tagName)) continue;
        if (!e.getClientRects().length || W(e).visibility === 'hidden') continue;
        let t = ''; for (const n of e.childNodes) if (n.nodeType === 3) t += n.nodeValue;
        if (t.trim()) out.push({ yer: yerOf(e), metin: t.trim() });
        for (const a of ['aria-label', 'alt', 'title', 'placeholder']) { const v = e.getAttribute && e.getAttribute(a); if (v && v.trim()) out.push({ yer: yerOf(e) + '@' + a, metin: v.trim() }); }
      }
      return out;
    }
    // 0.2.7: one rules page (open now) measured section by section; deco spans of a skin are not counted
    function kuralOlcu() {
      const R = ui.q('rules'); if (!R) return [];
      const say = (s, sel) => [...s.querySelectorAll(sel)].filter(e => !e.closest('[data-ui-deco]')).length;
      return [...R.querySelectorAll('[data-ui="rules-section"]')].map(s => {
        const h = s.querySelector('[data-ui="rules-h"]');
        return { sec: s.dataset.sec, ad: h ? h.textContent.replace(/\s+/g, ' ').trim() : '', blok: [...s.children].filter(e => e !== h && !e.hasAttribute('data-ui-deco')).length,
          resim: say(s, 'img'), sembol: say(s, '[data-ui="rules-pay-item"]'), satir: say(s, '[data-ui="rules-pay-row"]'), ozellik: say(s, '[data-ui="rules-feature"]'), mod: say(s, '[data-ui="rules-mode-name"]') };
      });
    }
    // 0.2.7: the normal and the social game info side by side (kurallar() of each, opened and closed again)
    function kuralKiyas() {
      const olc = soc => { let r = []; try { ui.open('rules', kurallar(oyun, S.config, bet(), { social: soc, dil: soc ? 'en' : ui.metin().lang, alimYok: S.J.disabledBuyFeature, ekModlar: SANAL, anteSatir: ANTE_SATIR })); r = kuralOlcu(); } catch (e) { r = [{ sec: '!', ad: 'rules page threw: ' + (e && e.message) }]; } ui.close('rules'); return r; };
      const N = olc(false), So = olc(true), fark = [];
      const ad = { blok: 'blocks', resim: 'pictures', sembol: 'Symbol Wins symbols', satir: 'Symbol Wins rows', ozellik: 'features', mod: 'mode rows' };
      if (N.map(x => x.sec).join() !== So.map(x => x.sec).join()) fark.push({ yer: 'kurallar', metin: 'sections differ: normal ' + N.map(x => x.sec).join(',') + ' / social ' + So.map(x => x.sec).join(',') });
      for (const n of N) {
        const s = So.find(x => x.sec === n.sec);
        if (!s) { fark.push({ yer: 'kurallar.' + n.sec, metin: 'section "' + n.ad + '" is missing in social mode' }); continue; }
        if (!s.ad) fark.push({ yer: 'kurallar.' + n.sec, metin: 'section has no title in social mode' });
        const k = Object.keys(ad).filter(x => n[x] !== s[x]);
        if (k.length) fark.push({ yer: 'kurallar.' + n.sec, metin: '"' + n.ad + '" / "' + s.ad + '": ' + k.map(x => ad[x] + ' ' + n[x] + ' normal, ' + s[x] + ' social').join('; ') });
      }
      return { normal: N, social: So, fark };
    }
    function sosyalTara(op) {
      const o2 = Object.assign({ ekranlar: true }, op), say = { dom: 0, ekran: 0, sozluk: 0, oyun: 0 }, notlar = [];
      const coin = /^X(GC|SC|EC)$/.test(String(S.currency));
      let hepsi = [], kural = null;
      const ekle = (tur, list) => { say[tur] += list.length; hepsi = hepsi.concat(list); };
      ekle('dom', gorunurMetin(doc.body, ''));
      if (o2.ekranlar !== false) {
        if (!bosta() || Object.keys(ui.open_).length) notlar.push('ekranlar: skipped (the game is busy or a screen is open)');
        else {
          const ac2 = (n, d, yer) => { try { ui.open(n, d); ekle('ekran', gorunurMetin(ui.q(n), 'ekran.' + (yer || n) + ':')); } catch (e) { notlar.push(n + ': ' + (e && e.message)); } ui.close(n); };
          const mn = menu();
          if (mn.items.length) ac2('buy', mn);
          for (const it of mn.items) ac2('confirm', Object.assign({}, it, { balanceAfter: S.balance - it.price, sticky: it.kind === 'toggle' }), 'confirm.' + it.id);
          ac2('settings', ayarVerisi());
          ac2('rules', kurallar(oyun, S.config, bet(), { social: S.social, dil: ui.metin().lang, alimYok: S.J.disabledBuyFeature, ekModlar: SANAL, anteSatir: ANTE_SATIR }));
          kural = kuralKiyas();
          ac2('auto', { counts: OTOMATIK.concat([Infinity]), selected: 10, stopOnBonus: false });
          ac2('bet', { levels: S.levels, current: bet() });
          ac2('intro', { phase: 'game', logo: girisLogo(), panels: (oyun.paneller || []).map(p => ({ img: p.gorsel, title: sos(p, 'baslik'), text: sos(p, 'metin') })), giris: girisVeri(), progress: 1, ready: true });
          for (const [id, b] of Object.entries(oyun.bonuslar || {})) {
            const name = sos(b, 'ad') || adOf(modOf(id)) || id;
            ac2('bonusintro', { id, name, rule: sos(b, 'kural'), spins: 10, art: null }, 'bonusintro.' + id);
            ac2('bonustotal', { id, name, amount: bet() * 10, mult: 10, capped: false }, 'bonustotal.' + id);
          }
          for (const tier of KADEMELER) ac2('bigwin', { tier, amount: bet() * 100, mult: 100, basliklar: oyun.basliklar || null }, 'bigwin.' + tier);
          for (const m of modlar.filter(x => x.tur !== 'gizli')) ac2('replay', { mode: adOf(m), bet: bet(), costMultiplier: carpan(m.id), payoutMultiplier: 1000, done: false }, 'replay.' + m.id);
          bar();
        }
      }
      const sz = A.metin.socialTexts(); ekle('sozluk', Object.keys(sz).map(k => ({ yer: 'metin.' + k, metin: sz[k] })));
      ekle('oyun', oyunMetinleri(oyun, { social: true }));
      const gor = new Set(), bulunan = sosyalBul(hepsi).filter(b => { const k = b.yer + '|' + b.ifade; if (gor.has(k)) return false; gor.add(k); return true; });
      const dolar = [];
      if (coin) {
        for (const it of hepsi) if (it.metin.includes('$') && !/^(metin|oyun|modlar|bonuslar|paneller|giris|kurallar|basliklar)\./.test(it.yer)) dolar.push({ yer: it.yer, metin: it.metin.slice(0, 140) });
        const bal = ui.q('bar-balance-value'), bt = bal ? (bal.getAttribute('aria-label') || bal.textContent).trim() : '';
        if (!/ (GC|SC)$/.test(bt)) dolar.push({ yer: 'bar-balance-value', metin: bt + ' (does not end in GC / SC)' });
      }
      if (!S.social) notlar.push('not in social mode: open the game with social=true&currency=XGC (the lists above are what the social layer would show)');
      if (S.social && !coin) notlar.push('social mode with currency ' + S.currency + ': the "$" check needs XGC / XSC');
      return { social: S.social, currency: S.currency, temiz: S.social && !bulunan.length && !dolar.length && !(kural && kural.fark.length), bulunan, dolar, kurallar: kural, taranan: say, not: notlar };
    }

    // ---- every tap of the view arrives here ----
    const EYLEM = {
      spin() { spin(); }, stop() { dur(); },
      betUp() { bahisSec(S.betIdx + 1, 1); }, betDown() { bahisSec(S.betIdx - 1, -1); },
      secim(d) { if (SECIM) secimSec(+d.i); },
      secimNext() { if (SECIM) secimSec((S.secimI + 1) % SECIM.list.length); },
      betPick() { if (!bosta()) return; cal('ac'); ui.open('bet', { levels: S.levels, current: bet() }); },
      betLevel(d) { ui.close('bet'); const i = S.levels.indexOf(+d.value); bahisSec(i, i < S.betIdx ? -1 : 1); },
      auto() { if (S.auto > 0) { dur(); return; } if (!bosta() || S.J.disabledAutoplay) return; S.autoPick = 0; cal('ac'); ui.open('auto', { counts: OTOMATIK.concat([Infinity]), selected: 0, stopOnBonus: S.autoStopBonus }); },
      autoCount(d) { S.autoPick = d.value === 'Infinity' ? Infinity : +d.value || 0; cal('tikla'); ui.update('auto', { selected: S.autoPick, stopOnBonus: S.autoStopBonus }); },
      autoStart() { const n = S.autoPick; ui.close('auto'); if (n > 0) { cal('onay'); otomatik(n); } },
      turbo() { const max = turboSinir(); if (!max) return; S.turbo = (S.turbo + 1) % (max + 1); cal('tikla'); yaz(); hizAyar(); log('turbo', S.turbo); ui.set({ turbo: S.turbo }); },
      menu() { if (S.fatal) return; cal('ac'); ayarAc(); },
      sound() { S.muted = !S.muted; sesAyar(); yaz(); ui.set({ muted: S.muted }); cal('tikla'); },
      buy() { if (!bosta() || S.J.disabledBuyFeature || !menu().items.length) return; cal('ac'); ui.open('buy', menu()); },
      featureOff() { if (S.feature && !S.replay) ozellikKapat(false); },
      skip() { gec(); },
      buyAsk(d) { sor(d.id); }, featureAsk(d) { sor(d.id); },
      confirmOk(d) { onayla(d); }, confirmCancel() { pending = null; ui.close('confirm'); cal('kapa'); },
      replayStart() { replayOynat(); },
      set(d) { ayarla(d); },
      rules() { ui.close('settings'); cal('ac'); ui.open('rules', kurallar(oyun, S.config, bet(), { social: S.social, dil: ui.metin().lang, alimYok: S.J.disabledBuyFeature, ekModlar: SANAL, anteSatir: ANTE_SATIR })); },
      continue(d) { if (bekleyen && bekleyen.of === 'mystery' && now() < myKilit) return; if (bekleyen && (!d.of || bekleyen.of === d.of)) bekleyen.coz(); },
      introContinue() { if (markaBitir) markaBitir(); else if (girisHazir && girisDevam) { cal('tikla'); girisDevam(); } else if (ui.introAtla) ui.introAtla(); },      // 0.4.0: not ready yet: the entry jumps to its end
      reload() { if (typeof o.yenile === 'function') o.yenile(); else root.location.reload(); },
      close(d) { if (d.of === 'confirm') pending = null; cal('kapa'); },
    };
    function eylem(ad, d) { log('eylem', ad); const f = EYLEM[ad]; if (f) f(d || {}); }

    // ---- keyboard and the stage tap ----
    function tus(e) {
      if (e.code !== 'Space') return;
      const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || ''))) return;
      e.preventDefault();
      const fe = doc.activeElement; if (fe && fe !== doc.body && fe.blur) fe.blur();
      if (e.repeat || S.J.disabledSpacebar || S.replay || S.fatal || S.faz !== 'oyun' || ui.isOpen()) return;
      log('bosluk');
      if (bekleyen) { bekleyen.coz(); return; }
      if (S.auto > 0) { dur(); return; }
      if (S.busy) { slam(); return; }
      spin();
    }
    // browsers press a focused button when Space is released, so that is blocked too
    const tusBirak = e => { if (e.code === 'Space' && e.target && e.target.closest && e.target.closest('button')) e.preventDefault(); };
    // slam stop: a tap on the stage (anything that is not a control or a card)
    // (a tap on the Mystery card while its light runs jumps to the result)
    const dokun = e => {
      if (myAtla && e.target && e.target.closest && e.target.closest('[data-ui="mystery"]')) { myAtla(); return; }
      if (e.target && e.target.closest && e.target.closest('[data-ui="bar"], .ui-sheet, .ui-moment, [data-ui="intro"]')) return; slam();
    };

    // ---- boot ----
    const inst = {
      oyun, get ui() { return ui; },
      durum: () => ({ faz: S.faz, balance: S.balance, bet: bet(), currency: S.currency, busy: S.busy, playing: S.playing, auto: S.auto, turbo: S.turbo, quick: S.quick, muted: S.muted,
        feature: S.feature, bonus: R && R.bonus ? { kind: R.bonus.kind, left: R.bonus.left } : null, fatal: S.fatal, social: S.social, replay: S.replay, rounds: S.rounds, last: S.last, son: S.son || null,
        acik: ui ? Object.keys(ui.open_) : [], bekleyen: bekleyen ? bekleyen.of : null, skip: S.skip, slam: S.slam, levels: S.levels.slice(), lang: ui ? ui.metin().lang : S.lang,
        secim: SECIM ? S.secimI : null, secimMod: SECIM ? secili().mod : null, turModu: turModu(), enIyi: S.enIyi, canli: S.canli }),
      spin, dur, gec, eylem, sosyalTara,
      bahis: i => bahisSec(i, i < S.betIdx ? -1 : 1),
      secim: i => secimSec(+i),
      ozellik(id, on) { if (on === false) { if (S.feature === id) ozellikKapat(false); } else sor(id); },
      otomatik,
      kapat() { clearInterval(jurT); root.removeEventListener('keydown', tus); root.removeEventListener('keyup', tusBirak, true); host.removeEventListener('pointerdown', dokun); if (ro) ro.disconnect(); if (ui) ui.destroy(); if (A.kabuk.son === inst) A.kabuk.son = null; },
      test: { S, olaylar, uyarilar, get R() { return R; }, get rgs() { return rgs; }, sesler: A.kabuk.ses.gunluk, launch,
        // resolves when nothing is in flight (no round, no autoplay)
        bosta: ms => new Promise((res, rej) => { const t0 = now(); (function bak() { if (!S.busy && S.auto === 0) return res(true); if (now() - t0 > (ms || 20000)) return rej(new Error('kabuk still busy')); setTimeout(bak, 20); })(); }) },
    };
    A.kabuk.son = inst;

    async function kur() {
      if (oyun.metin) A.metin.ekle(oyun.metin);
      if ((oyun.secim || oyun.coklu) && !SECIM) uyar('oyun.secim needs two or more { etiket, mod } options; the choice is off');
      if (SECIM) for (const c of SECIM.list) { if (!modOf(c.mod)) uyar('oyun.secim: mode "' + c.mod + '" is not in oyun.modlar (its name in the rules and the replay card comes from there)'); if (c.anteMod && !ANTE) uyar('oyun.secim: anteMod "' + c.anteMod + '" but no mode with tur: "acKapa", ante: true'); }
      if (oyun.marka && skin.ad && skin.ad !== 'duz' && skin.ad !== oyun.marka) uyar('oyun.marka "' + oyun.marka + '" but the loaded skin is "' + skin.ad + '" (brands never mix)');
      ui = A.kur(host, Object.assign(skin.ad ? { gorunum: skin.ad } : {}, { dil: S.lang, social: S.social, currency: S.currency, accent: oyun.accent || null, accentInk: oyun.accentInk || null, hareketsiz, bayraklar: {}, onAction: eylem,
        burst: !!(oyun.burst || SECIM) }));
      root.addEventListener('keydown', tus); root.addEventListener('keyup', tusBirak, true); host.addEventListener('pointerdown', dokun);
      const yerlestir = () => { if (ui) oyunCagir('yerlestir', ui.bolge()); };
      if (root.ResizeObserver) { ro = new root.ResizeObserver(() => setTimeout(yerlestir, 0)); ro.observe(host); }
      const paneller = () => (oyun.paneller || []).map(p => ({ img: p.gorsel, title: sos(p, 'baslik'), text: sos(p, 'metin') }));
      bar({ win: 0, locked: true });
      ui.open('intro', { phase: skin.acilis ? 'brand' : 'game', logo: girisLogo(), panels: paneller(), giris: girisVeri(), progress: 0, ready: false, status: T(S.replay ? 'rp.loading' : 'load.connecting') });

      // the skin's brand opening plays while the stage and the RGS get ready (a tap ends it)
      const marka = new Promise(res => {
        if (!skin.acilis) { res(); return; }
        let done = false; const fin = () => { if (done) return; done = true; markaBitir = null; res(); };
        markaBitir = fin;
        try { skin.acilis(ui.introHost(), { onDone: fin, hareketsiz: hareketsiz || hizli }); cal('acilis'); } catch (e) { fin(); }      // the sound may be blocked until the first tap
        setTimeout(fin, hizli ? 0 : 3200);
      }).then(() => { const h = ui.introHost(); if (h) h.textContent = ''; ui.update('intro', { phase: 'game' }); });

      if (launch.kind === 'invalid') { await marka; S.faz = 'hata'; olumcul({ code: 'LAUNCH' }, T('fatal.launch')); return inst; }

      let pA = 0, pY = 0;
      const ilerle = () => { if (ui.isOpen('intro')) ui.update('intro', { progress: clamp(.8 * pY + .2 * pA, 0, .99) }); };
      const yukP = Promise.resolve().then(() => oyunCagirAt('yukle', v => { pY = clamp(+v || 0, 0, 1); ilerle(); })).then(() => { pY = 1; ilerle(); });
      function oyunCagirAt(ad, ...a) { return typeof oyun[ad] === 'function' ? oyun[ad](...a) : undefined; }
      yukP.catch(() => {});      // handled below; never an unhandled rejection while the RGS is still answering

      if (S.replay) {
        // a link without a currency or an amount shows the defaults instead of an empty unit
        if (!rgs) rgs = RGS.replay(launch);
        S.levels = [launch.amount || M.fromUnits('1')]; S.betIdx = 0;
        try { RP = await rgs.load(); } catch (err) { await marka; S.faz = 'hata'; olumcul(err); return inst; }
        S.mult[String(launch.mode)] = RP.costMultiplier;
        pA = 1; ilerle();
        try { await yukP; } catch (err) { await marka; S.faz = 'hata'; olumcul({ code: 'STAGE' }, T(/webgl/i.test(String(err && err.message || err)) ? 'err.webgl' : 'err.unknown')); return inst; }
        await marka;
        sesAyar(); hizAyar(); yerlestir();
        ui.close('intro'); S.faz = 'replay'; bar({ win: 0, locked: false, balance: 0 }); oyunCagir('basla'); bildir();
        replayKart(false); log('hazir', 'replay');
        return inst;
      }

      if (!rgs) {
        if (launch.kind === 'live') rgs = RGS.live(launch);
        else {
          // the local stand-in draws from the ids sampled out of the published tables (oyun.paket); without them any id
          const E = oyun.motor, pk = oyun.paket, modes = {};
          if (!E || !E.MODES || typeof E.playRound !== 'function') { await marka; S.faz = 'hata'; olumcul({ code: 'PREVIEW' }, T('err.unknown')); return inst; }
          for (const m of Object.keys(E.MODES)) modes[m] = pk && pk.modes && Array.isArray(pk.modes[m]) && pk.modes[m].length ? pk.modes[m] : { length: 1, get 0() { return 1 + Math.floor(Math.random() * 100000); } };
          const zor = Q.get('id') ? { [Q.get('mod') || TABAN]: +Q.get('id') } : null;
          rgs = RGS.preview({ engine: E, pack: { modes }, currency: S.currency, levels: oyun.onizlemeBahisleri, force: zor });
        }
      }
      let a;
      try { a = await rgs.authenticate(); } catch (err) { await marka; S.faz = 'hata'; log('hata', 'authenticate', err && err.code); olumcul(err); return inst; }
      pA = 1; ilerle();
      S.config = a.config; S.currency = a.balance.currency; S.levels = M.levels(a.config); S.J = Object.assign({}, RGS.JURISDICTION, a.config.jurisdiction);
      S.social = !!(launch.social || S.J.socialCasino);
      for (const m of a.config.gameModes || []) { S.mult[m.mode] = m.costMultiplier; S.maxBet[m.mode] = m.maxBet || 0; }
      S.betIdx = M.levelIndex(S.levels, a.config.defaultBetLevel);
      S.balance = a.balance.amount; S.start = a.balance.amount; turboSinir();
      // an unfinished round: its bet becomes the bet, and it is played to the end before anything else
      let devam = null;
      if (a.round && a.round.active) {
        devam = a.round; const amt = a.round.amount;
        if (!S.levels.includes(amt)) S.levels = S.levels.concat([amt]).sort((x, y) => x - y);
        S.betIdx = S.levels.indexOf(amt); S.busy = true;
      }
      await marka;             // the view is rebuilt for the RGS's currency and flags only after the brand opening has left
      const satilik = !S.J.disabledBuyFeature && modlar.some(m => m.tur === 'al' || m.tur === 'acKapa');
      ui.ayar({ currency: S.currency, social: S.social, dil: S.lang, bayraklar: { buy: satilik, turbo: !S.J.disabledTurbo, superTurbo: !S.J.disabledTurbo && !S.J.disabledSuperTurbo, auto: !S.J.disabledAutoplay } });
      // social mode: EVERY text of the game (mode names and lines, bonus names, panels, rules, its own dictionary, titles) is checked
      if (S.social) for (const b of sosyalBul(oyunMetinleri(oyun, { social: true }))) uyar('social mode: "' + b.ifade + '" in ' + b.yer + (/^modlar\.[^.]+\.id$/.test(b.yer) ? ' (the mode name of the math files: report to the chief before renaming)' : '') + ': ' + b.metin);
      ui.update('intro', { panels: paneller(), giris: girisVeri(), status: T('intro.loading') });
      bar({ win: 0, locked: true }); jur();
      if (S.J.displaySessionTimer || S.J.displayRTP || S.J.displayNetPosition) jurT = setInterval(jur, 1000);

      try { await yukP; } catch (err) { root.console && root.console.error(err); S.faz = 'hata'; olumcul({ code: 'STAGE' }, T(/webgl/i.test(String(err && err.message || err)) ? 'err.webgl' : 'err.unknown')); return inst; }
      sesAyar(); hizAyar(); yerlestir(); oyunCagir('bahis', bet());
      girisHazir = true; ui.update('intro', { progress: 1, ready: true });
      if (!girisGec && !S.fatal) await new Promise(res => { girisDevam = res; });
      girisDevam = null;
      if (S.fatal) return inst;
      ui.close('intro'); S.faz = 'oyun'; bar({ win: 0, locked: false }); oyunCagir('basla'); bildir(); log('hazir', launch.kind);
      if (devam) {
        const mode = modOf(devam.mode) || (oyun.motor && oyun.motor.MODES && oyun.motor.MODES[devam.mode]) ? devam.mode : TABAN;
        toast(T('resume'), false, 2600); log('devam', mode);
        if (SECIM && SECIM.list.some(x => x.mod === mode || x.anteMod === mode)) { S.secimI = SECIM.list.findIndex(x => x.mod === mode || x.anteMod === mode); bar(); }
        (async () => { await bekle(700); await bitir(devam, mode, now(), true); S.busy = false; if (!S.fatal) bar(); bildir(); })();
      }
      return inst;
    }
    return kur();
  }

  A.kabuk = {
    surum: '0.4.0', son: null,
    ESIKLER, KADEMELER, OTOMATIK, HIZLAR, KANCALAR, SESLER, SAYIM,
    baslat, kademe, say, sayim, modKartlari, amblemVerisi, kurallar, ses, parcacik, mysteryPlan, MYSTERY, oyunMetinleri, sosyalBul,
    // scans the running game (Kabuk.son) for restricted words and '$' in social mode: see sosyalTara in baslat
    sosyalTara: (k, op) => { const i = k && k.sosyalTara ? k : A.kabuk.son; if (!i) throw new Error('Kabuk.sosyalTara: no running game'); return i.sosyalTara(k && k.sosyalTara ? op : k); },
  };
  root.Kabuk = A.kabuk;
})(typeof globalThis !== 'undefined' ? globalThis : this);
