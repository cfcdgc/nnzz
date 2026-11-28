/* oyun.js — Vampire Teller (BunsGame #22): the game object handed to the shell (Kabuk, ui-core API.md §2) and the wiring
   between shell, stage and sound. Shape from kits/sablon-oyun; the content is this game's.
     - modes, rules, feature panels, bonus and Mystery cards: data the shell shows (it never reads a book)
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with two packs (the BunsGame interface pack from the kit, then the game's own), bound to the stage
       hook (Sahne.sfx through SahneOyun.sesSuz) and to the shell (Kabuk.ses)
   Every number shown to the player (RTP, max win, coin values and their shares, Mystery shares, moon odds) comes from
   math/report.json (game/demo-pack.js) or from the engine's own tables, never typed by hand. */
(function (root) {
  'use strict';
  const E = root.Motor, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'buns';                  // the brand of game/ui/ (tools/kit-kur.js installs it; tools/checks.js compares)
  const SLUG = 'vampire-teller', AD = 'Vampire Teller', SURUM = '0.2.0';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? Number(R[id].rtp).toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100;
  const ART = 'assets/art/', KART = ART + 'kart/', SYM = ART + 'sym/';
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], bolge: null, basla: false, ses: null, hata: null };

  // ---- numbers from the engine's tables
  const T = E.T, yuzde = (x, d) => { const v = 100 * x; return (v >= 10 || d === 0 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : v.toFixed(2)).replace(/\.0+$/, ''); };
  const xv = v => (v / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }) + '×';
  const tablo = ad => { const D = T.coinV[ad], s = D.w.reduce((a, b) => a + b, 0); return D.v.map((v, i) => xv(v) + ' <b>' + yuzde(D.w[i] / s) + '%</b>').join(' · '); };
  const kadeh = ad => { const D = T.gobV[ad], s = D.w.reduce((a, b) => a + b, 0); return D.v.map((v, i) => '+' + v + ' <b>' + yuzde(D.w[i] / s) + '%</b>').join(' · '); };
  const ay = mod => { const w = T.moons[mod], W = w.reduce((a, b) => a + b, 0); return [3, 4, 5].map(k => Math.round(W / w[k])); };
  const AY_T = ay('base'), AY_A = ay('ante'), fmt = n => n.toLocaleString('en-US');
  const MY = { shift: Math.round(T.mystery.shift * 100), compound: Math.round(T.mystery.compound * 100), blood: Math.round(T.mystery.blood * 100) };
  const SN = T.snack.start, snS = SN.w.reduce((a, b) => a + b, 0), SNACK = SN.v.map((v, i) => v + ' (' + yuzde(SN.w[i] / snS, 0) + '%)').join(', ');

  // stake.us (social) copy: the kit's restricted phrases replaced (kits/ui-core/metin.js RESTRICTED); the wooden stake is a spike there
  const SOSYAL = [[/Wooden Stake/g, 'Wooden Spike'], [/wooden stake/g, 'wooden spike'], [/\bstake\b/gi, 'spike'], [/\bdeposits\b/g, 'coins'], [/\bdeposit\b/g, 'coin'],
    [/\bis paid\b/g, 'wins'], [/\bpaid\b/g, 'won'], [/\bPaid\b/g, 'Won'], [/\bpays\b/g, 'wins'], [/\bpay\b/g, 'win'], [/\bPay\b/g, 'Win'],
    [/\btotal bet\b/g, 'total play'], [/\bbets?\b/g, 'play amount'], [/\bbought\b/g, 'started'], [/\bBought\b/g, 'Started'], [/\bbuy\b/g, 'get'], [/\bcash\b/gi, 'coins'], [/\bmoney\b/gi, 'coins']];
  const sos = t => SOSYAL.reduce((a, [x, y]) => a.replace(x, y), String(t));
  const sosyallestir = o => { for (const k of Object.keys(o)) if (/^(ad|cumle|kural|baslik|metin)$/.test(k) && typeof o[k] === 'string' && o[k + 'Social'] == null) o[k + 'Social'] = sos(o[k]); return o; };

  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    return {
      ad: AD, surum: SURUM, marka, accent: '#e0182d', accentInk: '#fff', logo: ART + 'logo/logo.webp',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.4, 1, 2, 4, 10, 20, 50, 100],

      modlar: ([
        { id: 'base', tur: 'taban', ad: 'Base game', rtp: rtp('base'), maks },
        { id: 'ante', tur: 'acKapa', ad: 'Night Rate', cumle: 'BONUS moons land more often: Night Shift about ' + Math.round(AY_T[0] / AY_A[0]) + ' times as often.', oynaklik: 2, amblem: SYM + 'bonus.webp', rtp: rtp('ante'), maks },
        { id: 'snack', tur: 'acKapa', ad: 'Midnight Snack', cumle: 'One spin with 6 to 8 coins and the belly at ×' + T.snack.belly + '. Hold and Respin as usual; it always pays.', oynaklik: 3, amblem: KART + 'b-snack.webp', rtp: rtp('snack'), maks },
        { id: 'shift', tur: 'al', ad: 'Night Shift', cumle: '10 free spins. The belly never resets: goblets add up and a full board doubles it for good.', oynaklik: 3, amblem: KART + 'b-shift.webp', rtp: rtp('shift'), maks },
        { id: 'compound', tur: 'al', ad: 'Compound Interest', cumle: '10 free spins. Every coin sticks and is drunk again on every spin.', oynaklik: 4, amblem: KART + 'b-compound.webp', rtp: rtp('compound'), maks },
        { id: 'mystery', tur: 'acKapa', ad: 'Mystery Donor', cumle: 'Always a bonus: Night Shift ' + MY.shift + '%, Compound Interest ' + MY.compound + '%, the hidden Blood Moon ' + MY.blood + '%.', oynaklik: 5, amblem: ART + 'sahne/blood_bag.webp', rtp: rtp('mystery'), maks },
        { id: 'blood', tur: 'gizli', ad: 'Blood Moon' },
      ]).map(sosyallestir),
      bonuslar: Object.fromEntries(Object.entries({
        shift: { ad: 'Night Shift', kural: 'The belly never resets: every goblet adds to it and a full board doubles it for the rest of the bonus.', gorsel: KART + 'b-shift.webp', kart: KART + 'b-shift.webp' },
        compound: { ad: 'Compound Interest', kural: 'Every coin sticks for the whole bonus and the bat drinks all of them again on every spin.', gorsel: KART + 'b-compound.webp', kart: KART + 'b-compound.webp' },
        blood: { ad: 'Blood Moon', kural: 'Sticky coins and a belly that starts at ×' + T.bloodBelly + ' and never resets.', gorsel: KART + 'b-blood.webp', kart: KART + 'b-blood.webp' },
      }).map(([k, v]) => [k, sosyallestir(v)])),
      // Mystery Donor: the shares are the published weights (engine T.mystery, exact in the lookup table); never empty.
      // v0.2.0 (owner, 28 Nov): the kit's Mystery card is NOT shown (the stage never calls hooks.mystery); the opening spin
      // shows the outcome as 3 / 4 / 5 BONUS moons. The data stays for the shell's rules/menus only.
      mystery: { mod: 'mystery', sonuclar: [{ id: 'shift', pay: MY.shift, gorsel: KART + 'b-shift.webp' }, { id: 'compound', pay: MY.compound, gorsel: KART + 'b-compound.webp' }, { id: 'blood', pay: MY.blood, gorsel: KART + 'b-blood.webp', ust: true }] },
      paneller: ([
        { gorsel: KART + 'p-bat.webp', baslik: 'Drinks every coin', metin: 'The teller sips every coin: their sum × his belly.' },
        { gorsel: KART + 'b-shift.webp', baslik: 'Hold and Respin', metin: '3+ coins lock in ice. A full board doubles the belly.' },
        { gorsel: KART + 'b-compound.webp', baslik: 'Win up to ' + fmt(maks) + '×', metin: 'Three bonuses, sticky coins and a hidden Blood Moon.' },
      ]).map(sosyallestir),
      kurallar: ({ social } = {}) => { const k = kurallar(); if (!social) return k; const m = b => Object.assign({}, b, b.html ? { html: sos(b.html) } : null, b.ad ? { ad: sos(b.ad) } : null, b.semboller ? { semboller: b.semboller.map(x => Object.assign({}, x, { ad: sos(x.ad) })) } : null);
        return { how: k.how.map(m), pay: k.pay.map(m), feat: k.feat.map(m) }; },
      metin: { en: {}, tr: {} },
      esikler: SO.esikler,

      // ---- stage bridge ----
      async yukle(ilerleme) {
        sesKur(o.ui);
        await SO.yukle({ host: o.sahne, marka }, ilerleme);
        SO.para = yuzdeBirlik => { const k = root.Kabuk.son, d = k && k.durum(); if (!d || !d.bet) return (yuzdeBirlik / 100).toFixed(2); return k.ui.para(root.AW.money.payout(d.bet, yuzdeBirlik), { win: true }).replace(/[^0-9.,]/g, ''); };
        SO.degerTazele();
      },
      yerlestir(bolge) { kayit.bolge = bolge; SO.yerlestir(bolge); },
      basla() { kayit.basla = true; SO.degerTazele(); if (root.Ses) { root.Ses.kilitAc(); root.Ses.muzik('base'); root.Ses.ortam('amb_cold'); } },
      bahis() { SO.degerTazele(); },
      async playRound(round, hooks, ctx) {
        kayit.rounds.push({ id: round.id, mode: round.mode, amount: round.amount, pm: round.payoutMultiplier, ctx: Object.assign({}, ctx) });
        const h = {}; for (const k of Object.keys(hooks)) h[k] = a => { kayit.kanca.push(k); kayit.son[k] = a || null; return hooks[k](a); };
        if (Q.get('patla') === '1') throw new Error('the stage broke on purpose (test switch)');
        SO.degerTazele();
        try { await SO.oynat(round, h, ctx); } catch (e) { kayit.hata = String(e && e.stack || e); throw e; }
      },
      slam() { kayit.slam++; SO.slam(); },
      skip() { kayit.skip++; SO.skip(); },
      hiz(carpan, durum, quick) { kayit.hiz.push([carpan, durum, !!quick]); SO.hiz(carpan, durum, quick); },
      bosta(durum) { kayit.bosta.push(durum); SO.bosta(durum); },
      sesAyar(a) { kayit.ses = a; if (root.Ses) { root.Ses.sessiz(!!a.muted); root.Ses.seviye({ sfx: a.sfx, music: a.music }); } },
    };
  }

  function kurallar() {
    const MRTP = ['base', 'ante', 'snack', 'shift', 'compound', 'mystery'].map(m => (E.MODES[m] ? E.MODES[m].label : m) + ' ' + rtp(m)).join(' · ');
    const kucuk = T.coinV.small, coin = { ad: 'Blood Coin', gorsel: SYM + 'coin.webp', odemeler: Object.fromEntries(kucuk.v.slice().reverse().map(v => [xv(v), v])) };
    return {
      how: [
        { tip: 'metin', html: 'The board has <b>5 reels and 4 rows</b> and every cell is filled. A cell holds a <b>Blood Coin</b> (it carries a value), a <b>Golden Goblet</b>, a <b>BONUS Moon</b> or a blank: <b>garlic, wooden stake, holy water or a mirror with no reflection</b>. Blanks pay nothing.' },
        { tip: 'metin', html: '<b>The teller drinks.</b> At the end of every spin the bat drinks <b>every Blood Coin on the board</b>: the win is <b>the sum of the coin values × the BELLY multiplier</b>. One or two coins pay too. Coin values are multiples of the bet.' },
        { tip: 'metin', html: '<b>BELLY.</b> The belly starts at <b>×1</b> in every base game round. Every Golden Goblet that lands adds its number to it: ' + kadeh('base') + ' in the base game; ' + kadeh('big') + ' in the bonuses and Midnight Snack.' },
        { tip: 'metin', html: '<b>Hold and Respin.</b> <b>3 or more coins</b> in a spin lock in ice; goblets and moons hold their cells too. Every other cell respins. The counter starts at <b>3 drop lamps</b>: a respin that lands a new coin lights all 3 again, a respin with no new coin puts one out. It ends when the lamps are out or no open cell is left. <b>A full board doubles the belly.</b> Then the bat drinks.' },
        { tip: 'metin', html: 'Coin values in the base game and Night Rate (chance of each value): ' + tablo('small') + '.' },
        { tip: 'metin', html: 'Maximum win: <b>' + fmt(maks) + '× the bet</b> per round; when it is reached the round ends and pays the maximum. RTP by mode: ' + MRTP + '.' },
      ],
      pay: [{ tip: 'odeme', semboller: [coin] }, { tip: 'metin', html: 'The table shows each base game coin value for your bet. The win of a spin is the sum of all coins × the belly.' }],
      feat: [
        { tip: 'ozellik', gorsel: SYM + 'goblet.webp', ad: 'Golden Goblet', html: 'Adds its number to the belly the moment it lands (shown on the goblet). In Hold and Respin it locks like a coin but does not relight the lamps.' },
        { tip: 'ozellik', gorsel: SYM + 'bonus.webp', ad: 'BONUS Moon', html: 'At most one per reel, only in base game spins (and Night Rate, and the opening spin of a bought bonus). <b>3 moons</b> start Night Shift, <b>4</b> Compound Interest, <b>5</b> the hidden <b>Blood Moon</b>: 10 free spins each. Base game odds per spin: 3 moons 1 in ' + fmt(AY_T[0]) + ', 4 moons 1 in ' + fmt(AY_T[1]) + ', 5 moons 1 in ' + fmt(AY_T[2]) + '. No moons land in free spins (no retrigger). Every free spin shows at least one coin.' },
        { tip: 'ozellik', gorsel: KART + 'b-shift.webp', ad: 'Night Shift', html: '<b>10 free spins.</b> The belly <b>never resets</b> during the bonus: goblets add up and a full board doubles it for the rest of the bonus. Hold and Respin works on every free spin. Coin values: ' + tablo('tiny') + '.' },
        { tip: 'ozellik', gorsel: KART + 'b-compound.webp', ad: 'Compound Interest', html: '<b>10 free spins.</b> Every coin <b>sticks</b> for the whole bonus and the bat drinks <b>all of them again on every spin</b>. The belly is ×1 on every spin plus that spin\'s goblets; goblets empty at the end of their spin. No Hold and Respin. Coin values: ' + tablo('deposit') + '.' },
        { tip: 'ozellik', gorsel: KART + 'b-blood.webp', ad: 'Blood Moon (hidden)', html: 'Cannot be bought: only <b>5 moons</b> or the Mystery Donor start it. <b>10 free spins</b>; every coin sticks and is drunk again on every spin, and the belly <b>starts at ×' + T.bloodBelly + ' and never resets</b>. Coin values: ' + tablo('deposit') + '.' },
        { tip: 'ozellik', gorsel: KART + 'b-snack.webp', ad: 'Midnight Snack', html: 'One spin at ' + E.MODES.snack.cost + '× the bet: it starts with ' + SNACK + ' coins and the belly at <b>×' + T.snack.belly + '</b>, then Hold and Respin as usual. Every Midnight Snack pays. Coin values: ' + tablo('snack') + '.' },
        { tip: 'ozellik', gorsel: ART + 'sahne/blood_bag.webp', ad: 'Mystery Donor', html: 'Costs ' + E.MODES.mystery.cost + '× the bet and always opens a bonus: Night Shift <b>' + MY.shift + '%</b>, Compound Interest <b>' + MY.compound + '%</b>, Blood Moon <b>' + MY.blood + '%</b> (the published shares). The bonus is drawn when you spin; its opening spin shows it by the number of BONUS moons that land: <b>3</b> Night Shift, <b>4</b> Compound Interest, <b>5</b> Blood Moon. Once two moons are on the board, the remaining reels slow down.' },
        { tip: 'ozellik', gorsel: SYM + 'bonus.webp', ad: 'Night Rate', html: 'Costs ' + E.MODES.ante.cost + '× the bet per spin and stays on until switched off. BONUS moons land more often: 3 moons 1 in ' + fmt(AY_A[0]) + ', 4 moons 1 in ' + fmt(AY_A[1]) + ', 5 moons 1 in ' + fmt(AY_A[2]) + '. The rules of the spin do not change.' },
        { tip: 'metin', html: 'A bought Night Shift or Compound Interest first plays an opening spin where its moons land; the coins of that spin pay as in the base game and are part of the round. Midnight Snack, Night Rate and the Mystery Donor stay on after the first confirmation until you switch them off. <b>Skip</b> jumps to the bonus total without playing the rest; the payout is the same.' },
      ],
    };
  }

  // ---- sound: BunsGame interface pack (from the kit, never changed) + the game's own pack; one engine for stage and shell
  function sesKur(ui) {
    const Ses = root.Ses, SO = root.SahneOyun; if (!Ses) return;
    Ses.kur({ packs: [{ base: ui + 'ses/' }, { base: 'assets/ses/' }], key: SLUG });
    root.Sahne.sfx.bagla((ad, op) => SO.sesSuz(ad, op));
    // the shell's moments: big-win stages and cards get the game's own events (the interface pack has none for them)
    let kademe = 0;
    root.Kabuk.ses.bagla((ad, op) => {
      if (ad === 'bigwin_1') kademe = 0;
      if (ad === 'bigwin_kademe') { kademe++; ad = kademe >= 2 ? 'bigwin_3' : 'bigwin_2'; }
      if (ad === 'count_end') op = Object.assign({}, op, { tier: { big: 2, mega: 3, epic: 4, max: 4 }[op && op.tier] || 2 });
      return Ses.cal(ad, Object.assign({}, op, ad === 'bigwin_1' ? { tier: 2 } : ad === 'bigwin_2' ? { tier: 3 } : /bigwin_(3|max)/.test(ad) ? { tier: 4 } : null));
    }, { sayim: 'bigwin_1', sayimBitti: 'count_end', kademe: 'bigwin_kademe', maks: 'bigwin_max', bonusKart: 'bonus_card', toplamKart: 'total_card', mystery: 'mystery_card', uyari: 'ui_error', acilis: 'ui_stamp' });
  }

  root.Oyun = {
    MARKA, SLUG, AD, SURUM,
    baslat(o) { return root.Kabuk.baslat({ host: o.host, oyun: oyunNesnesi(o) }); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
