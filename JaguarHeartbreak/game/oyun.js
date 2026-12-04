/* oyun.js — Jaguar Heartbreak (AW29): the game object handed to the shell (Kabuk, ui-core API.md §2) and the wiring between
   shell, stage and sound. Built from kits/sablon-oyun/game/oyun.js (same shape, the game's own content).
     - modes, rules content, feature panels, bonus cards: data the shell shows (it never reads a book)
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with two packs (the AW interface pack from the kit, then the game's own), bound to the stage hook
       (Sahne.sfx, routed by SahneOyun.sesYolla) and to the shell (Kabuk.ses)
   Numbers shown to the player (RTP, max win, Mystery shares, pays, spins) come from math/report.json through game/demo-pack.js
   and from the engine, never typed by hand. */
(function (root) {
  'use strict';
  const E = root.Motor, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'aw';                    // the brand of game/ui/ (tools/kit-kur.js installs it; tools/checks.js compares the two)
  const SLUG = 'jaguar-heartbreak', AD = 'Jaguar Heartbreak', SURUM = '0.3.5';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? R[id].rtp.toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100;
  const MAKS = maks.toLocaleString('en-US');
  const SYM = id => 'assets/art/kural/' + id + '.webp', AMB = id => 'assets/art/bonus/' + id + '.webp';
  // Mystery Sun shares: the published weights (report.json, verified by math), never typed
  const MY = ((R.mystery && R.mystery.outcomes) || []).reduce((o, x) => { o[x.kind] = x.pct; return o; }, {});
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], bolge: null, basla: false, ses: null, hata: null };
  const T = E.T, pay = T.pay, RG = E.RINGS;
  const NAMES = { L1: '10', L2: 'J', L3: 'Q', L4: 'K', L5: 'A', H5: 'Cacao Pod', H4: 'Quetzal Feather', H3: 'Skull', H2: 'Jade Mask', H1: 'Ruby Heart' };
  const x3 = v => (v / 1000).toFixed(3) + '×';                   // a pay in thousandths of the bet, as a bet multiple
  const halkalar = RG.slice(1, 6).map(v => '×' + v).join(', '), cekirdek = RG.slice(6).map(v => '×' + v).join(', ');
  const ways = E.HEIGHTS.reduce((a, b) => a * b, 1).toLocaleString('en-US'), gece = Math.pow(7, E.N || 6).toLocaleString('en-US');

  function kurallar() {
    return {
      how: [
        { tip: 'metin', html: 'The board is a stepped pyramid of <b>6 reels with 5, 6, 7, 7, 6 and 5 rows</b> and pays <b>' + ways + ' ways</b>: 3 or more of the same symbol on adjacent reels, starting from the leftmost reel. ' +
          'The ways of a win are the number of matching symbols on each reel multiplied together; only the longest run of a symbol pays. All wins of a spin are added.' },
        { tip: 'metin', html: '<b>WILD</b> lands on reels 2 to 5 and substitutes for every symbol except BONUS. <b>BONUS</b> lands at most once per reel and pays nothing itself.' },
        { tip: 'metin', html: '<b>The Sun Disk.</b> Every symbol that wins in a spin is a <b>heart</b>: the jaguar throws it at the sun disk and it lights the next ring. ' +
          'The rings are ' + halkalar + ', then the sun core heats to ' + cekirdek + '. <b>The whole win of the spin is multiplied by the disk</b> after its hearts have arrived. ' +
          'In the base game the disk goes dark at the start of every spin; in the free spins it never goes dark.' },
        { tip: 'metin', html: '<b>Pay unit and rounding.</b> Symbol pays are in thousandths of the bet (0.004× to 0.300× per way). The total win of a spin (ways × pays × disk) is <b>rounded down to the nearest 0.01× the bet</b>.' },
        { tip: 'metin', html: 'Maximum win: <b>' + MAKS + '×</b> the bet. The spin that reaches it is paid up to the maximum and the round ends.' },
      ],
      pay: [
        { tip: 'metin', html: 'Pays are per way, as multiples of the bet, for 6, 5, 4 and 3 of a kind. Example: at a bet of 1.00, one way of 6 Ruby Hearts pays 0.30 before the disk.' },
        ...E.REG.slice().reverse().map(id => ({ tip: 'ozellik', gorsel: SYM(id), ad: NAMES[id], html: '6: <b>' + x3(pay[id][3]) + '</b> · 5: <b>' + x3(pay[id][2]) + '</b> · 4: <b>' + x3(pay[id][1]) + '</b> · 3: <b>' + x3(pay[id][0]) + '</b>' })),
        { tip: 'ozellik', gorsel: SYM('W'), ad: 'WILD', html: 'Substitutes for every symbol except BONUS on reels 2 to 5.' },
        { tip: 'ozellik', gorsel: SYM('S'), ad: 'BONUS', html: '3, 4 or 5 and more start the free spins. Pays nothing itself.' },
      ],
      feat: [
        { tip: 'ozellik', gorsel: AMB('fifth_sun'), ad: 'Fifth Sun', html: '<b>3 BONUS</b> start <b>' + T.fifth.spins + ' free spins</b>. The disk starts dark and <b>never goes dark</b> during the free spins: every heart lights one more ring.' },
        { tip: 'ozellik', gorsel: AMB('feathered_serpent'), ad: 'Feathered Serpent', html: '<b>4 BONUS</b> start <b>' + T.serpent.spins + ' free spins</b>. In every free spin the Feathered Serpent coils by one reel and strikes <b>1 or 2 cells</b>, which turn <b>WILD</b> for that spin. The disk never goes dark.' },
        { tip: 'ozellik', gorsel: AMB('night_of_the_jaguar'), ad: 'Night of the Jaguar', html: '<b>5 or more BONUS</b> (or the Mystery Sun) start <b>' + T.night.spins + ' free spins</b> of the hidden bonus. The pyramid flattens: <b>every reel has 7 rows (' + gece + ' ways)</b>, ' +
          'the disk starts at <b>×' + RG[T.night.start] + '</b> and <b>every heart lights two rings</b>. <b>Night of the Jaguar always pays at least ' + (T.night.floor / 100) + '× the bet</b>: if the free spins end below that, the win is topped up to ' + (T.night.floor / 100) + '×. Night of the Jaguar cannot be bought.' },
        { tip: 'metin', html: 'In every bonus 3 or more BONUS in a free spin add <b>' + T.retrigger + ' spins</b> (' + T.maxSpins + ' spins at most).' },
        { tip: 'ozellik', gorsel: AMB('obsidian_strike'), ad: 'Obsidian Strike', html: 'One spin with the disk already at <b>×' + RG[T.strike.start] + '</b> and <b>reel 1 entirely WILD</b>. If that spin would not win, it is <b>spun again until it lands a win</b>: every Obsidian Strike pays.' },
        { tip: 'ozellik', gorsel: AMB('mystery_sun'), ad: 'Mystery Sun', html: 'One spin whose BONUS symbols decide: <b>3</b> start Fifth Sun, <b>4</b> Feathered Serpent, <b>5</b> Night of the Jaguar. ' +
          'Odds: <b>' + (MY.none || 0) + '%</b> no bonus (an ordinary spin with 0 to 2 BONUS), <b>' + (MY.fifth || 0) + '%</b> Fifth Sun, <b>' + (MY.serpent || 0) + '%</b> Feathered Serpent, <b>' + (MY.night || 0) + '%</b> Night of the Jaguar. ' +
          'The shares are exactly the published weights. Once 2 BONUS are on the screen, the remaining reels slow down.' },
        { tip: 'ozellik', gorsel: AMB('war_drums'), ad: 'War Drums', html: 'While switched on every spin costs <b>' + E.MODES.ante.cost + '×</b> the bet and BONUS symbols land far more often: the free spins start about <b>5 times</b> as often. Nothing else changes.' },
      ],
    };
  }

  // stake.us wording for the rules page (social mode): no pay / bet / buy words in the game's own text. Only TEXT values are
  // reworded: keys, the block type (tip) and picture paths (gorsel) are never touched (Underdog v0.6.0 lesson).
  const SOSYAL = [[/\bcannot be bought\b/g, 'is never offered'], [/\bcosts\b/g, 'can be played for'], [/\bPays\b/g, 'Wins'], [/\bPay\b/g, 'Award'], [/\bpays\b/g, 'awards'], [/\bpaid\b/g, 'awarded'], [/\bpay\b/g, 'award'],
    [/\bEvery purchase\b/g, 'Every play'], [/\bpurchases?\b/g, 'play'], [/\bbought\b/g, 'chosen'], [/\bbet\b/g, 'play amount'], [/\bbuy\b/g, 'get']];
  const sosyalMetin = s => SOSYAL.reduce((t, [r, y]) => t.replace(r, y), s);
  const sosyal = k => (Array.isArray(k) ? k.map(sosyal)
    : k && typeof k === 'object' ? Object.fromEntries(Object.entries(k).map(([a, v]) => [a, a === 'tip' || a === 'gorsel' ? v : sosyal(v)]))
      : typeof k === 'string' ? sosyalMetin(k) : k);

  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    return {
      ad: AD, surum: SURUM, marka, accent: '#c8243c', accentInk: '#fff', logo: 'assets/art/logo/logo.webp',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],

      modlar: [
        { id: 'base', tur: 'taban', ad: 'Base game', rtp: rtp('base'), maks },
        { id: 'ante', tur: 'acKapa', ad: 'War Drums', cumle: 'BONUS symbols land far more often: free spins start about 5 times as often.', oynaklik: 2, amblem: AMB('war_drums'), rtp: rtp('ante'), maks },
        { id: 'strike', tur: 'acKapa', ad: 'Obsidian Strike', cumle: 'One spin: disk at ×' + RG[T.strike.start] + ', reel 1 all WILD. Spins again until it wins: every purchase pays.', cumleSocial: 'One spin: disk at ×' + RG[T.strike.start] + ', reel 1 all WILD. Spins again until it wins.', oynaklik: 3, amblem: AMB('obsidian_strike'), rtp: rtp('strike'), maks },
        { id: 'fifth', tur: 'al', ad: 'Fifth Sun', cumle: T.fifth.spins + ' free spins. The sun disk never goes dark: every heart lights one more ring.', oynaklik: 4, amblem: AMB('fifth_sun'), rtp: rtp('fifth'), maks },
        { id: 'serpent', tur: 'al', ad: 'Feathered Serpent', cumle: T.serpent.spins + ' free spins. Every spin the serpent turns 1 or 2 cells WILD; the disk never goes dark.', oynaklik: 5, amblem: AMB('feathered_serpent'), rtp: rtp('serpent'), maks },
        { id: 'mystery', tur: 'acKapa', ad: 'Mystery Sun', cumle: 'The BONUS symbols of the spin decide: no bonus ' + (MY.none || 0) + '%, Fifth Sun ' + (MY.fifth || 0) + '%, Feathered Serpent ' + (MY.serpent || 0) + '%, or the hidden bonus ' + (MY.night || 0) + '%.', oynaklik: 5, amblem: AMB('mystery_sun'), rtp: rtp('mystery'), maks },
        { id: 'night', tur: 'gizli', ad: 'Night of the Jaguar' },
      ],
      bonuslar: {
        fifth: { ad: 'Fifth Sun', kural: T.fifth.spins + ' free spins. The sun disk never goes dark: every heart lights one more ring.', gorsel: AMB('fifth_sun'), kart: AMB('fifth_sun') },
        serpent: { ad: 'Feathered Serpent', kural: T.serpent.spins + ' free spins. The serpent turns 1 or 2 cells WILD every spin.', gorsel: AMB('feathered_serpent'), kart: AMB('feathered_serpent') },
        night: { ad: 'Night of the Jaguar', kural: T.night.spins + ' free spins on a flat pyramid. Disk starts at ×' + RG[T.night.start] + ', every heart lights two rings. At least ' + (T.night.floor / 100) + '× the bet.', kuralSocial: T.night.spins + ' free spins on a flat pyramid. Disk starts at ×' + RG[T.night.start] + ', every heart lights two rings. At least ' + (T.night.floor / 100) + '× the play amount.', gorsel: AMB('night_of_the_jaguar'), kart: AMB('night_of_the_jaguar') },
      },
      paneller: [
        { gorsel: SYM('H1'), baslik: 'Hearts Light the Sun', metin: 'Every winning symbol throws a heart at the sun disk.' },
        { gorsel: AMB('fifth_sun'), baslik: 'Disk up to ×' + RG[RG.length - 1], metin: 'Five rings, then the sun core heats to ×' + RG[RG.length - 1] + '.' },
        { gorsel: AMB('night_of_the_jaguar'), baslik: 'Night of the Jaguar', metin: 'The pyramid flattens and every heart lights two rings.' },
        { gorsel: SYM('W'), baslik: 'Win up to ' + MAKS + '×', metin: ways + ' ways on a stepped pyramid.' },
      ],
      kurallar: ({ social }) => (social ? sosyal(kurallar()) : kurallar()),
      metin: { en: {}, tr: {} },
      esikler: SO.esikler,

      // ---- stage bridge ----
      async yukle(ilerleme) {
        sesKur(o.ui);
        await SO.yukle({ host: o.sahne, marka }, ilerleme);
        SO.para = yuzdeBirlik => { const k = root.Kabuk.son, d = k.durum(); return k.ui.para(root.AW.money.payout(d.bet, yuzdeBirlik), { win: true }).replace(/[^0-9.,]/g, ''); };
      },
      yerlestir(bolge) { kayit.bolge = bolge; SO.yerlestir(bolge); },
      basla() { kayit.basla = true; if (root.Ses) { root.Ses.kilitAc(); root.Ses.ortam('amb_jungle'); root.Ses.muzik('base'); } SO.basla(); },
      async playRound(round, hooks, ctx) {
        kayit.rounds.push({ id: round.id, mode: round.mode, amount: round.amount, pm: round.payoutMultiplier, ctx: Object.assign({}, ctx) });
        const h = {}; for (const k of Object.keys(hooks)) h[k] = a => { kayit.kanca.push(k); kayit.son[k] = a || null; return hooks[k](a); };
        if (Q.get('patla') === '1') throw new Error('the stage broke on purpose (test switch)');
        try { await SO.oynat(round, h, ctx); } catch (e) { kayit.hata = String(e && e.stack || e); throw e; }
      },
      slam() { kayit.slam++; SO.slam(); },
      skip() { kayit.skip++; SO.skip(); },
      hiz(carpan, durum, quick) { kayit.hiz.push([carpan, durum, !!quick]); SO.hiz(carpan, durum, quick); },
      // 3 Dec audit: the shell's mode toast ("Mystery Sun on") sits over the board's bottom row; it closes as a spin starts
      bosta(durum) { kayit.bosta.push(durum); SO.bosta(durum); if (durum === 'donuyor') { try { root.Kabuk.son.ui.toast(''); } catch (e) {} } },
      // ui-core 0.3.1: each bonus opens with its own full-screen scene on the stage (sahne-oyun.js section 5); the kit's card steps aside
      bonusGiris(ctx) { kayit.giris = (kayit.giris || 0) + 1; return SO.bonusGiris(ctx); },
      bonusGirisBitti(o) { return SO.bonusGirisBitti(o); },
      // ui-core 0.3.3: the bonus total is the game's own scene too (sahne-oyun.js section 5b); the kit only counts the amount over it
      sayimSahnesi(tur, ctx) { kayit.toplamSahne = (kayit.toplamSahne || 0) + 1; return SO.sayimSahnesi(tur, ctx); },
      sayimSahnesiBitti(tur, o) { return SO.sayimSahnesiBitti(tur, o); },
      sesAyar(a) { kayit.ses = a; if (root.Ses) { root.Ses.sessiz(!!a.muted); root.Ses.seviye({ sfx: a.sfx, music: a.music }); } },
    };
  }

  // ---- sound: the AW interface pack (from the kit, never changed) + the game's own pack; one engine for stage and shell.
  function sesKur(ui) {
    const Ses = root.Ses; if (!Ses) return;
    Ses.kur({ packs: [{ base: ui + 'ses/' }, { base: 'assets/ses/' }], key: SLUG });
    root.Sahne.sfx.bagla((ad, op) => root.SahneOyun.sesYolla(ad, op));
    // the shell's moments that have no sound in the interface pack get the game's own events (SahneOyun.kabukSes picks them);
    // the count is a one-shot sting, not a loop (karar: ajan, as Underdog)
    root.Kabuk.ses.bagla((ad, op) => root.SahneOyun.kabukSes(ad, op), { sayim: '#sayim', sayimBitti: '#sayimBitti', kademe: '#kademe', maks: '#maks', bonusKart: '#bonusKart', toplamKart: '#toplamKart', uyari: 'ui_error' }, () => {});
  }

  root.Oyun = {
    MARKA, SLUG, AD, SURUM,
    baslat(o) { return root.Kabuk.baslat({ host: o.host, oyun: oyunNesnesi(o) }); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
