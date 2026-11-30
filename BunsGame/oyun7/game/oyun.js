/* oyun.js — Roll Model (BunsGame game 7): the game object handed to the shell (Kabuk, ui-core API.md §2) and the wiring
   between shell, stage and sound. Built from the template (kits/sablon-oyun/game/oyun.js); the shape is the template's.
     - modes, rules content, feature panels, bonus cards: data the shell shows (it never reads a book)
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with two packs (the brand's interface sounds from the kit, then the game's own), bound to the
       stage hook (Sahne.sfx, through SahneOyun.sesCevir) and to the shell (Kabuk.ses)
   Numbers shown to the player (RTP, max win, prices, pay table) come from math/report.json (through game/demo-pack.js) and
   from the engine's T block, never typed by hand. Texts avoid the stake.us restricted words, so one text serves both modes. */
(function (root) {
  'use strict';
  const E = root.RollModelEngine, PK = root.OYUN_PAKET || root.BUNS_PACK || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'buns';                  // the brand of game/ui/ (tools/kit-kur.js installs it; tools/checks.js compares the two)
  const SLUG = 'roll-model', AD = 'Roll Model', SURUM = '1.3.1';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? R[id].rtp.toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100, T = E.T;
  const x = v => v.toLocaleString('en-US') + '×';
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], bolge: null, basla: false, ses: null, hata: null, sesler: {} };
  const AD_SYM = { L1: '10', L2: 'J', L3: 'Q', L4: 'K', L5: 'A', H4: 'Gas Pump', H3: 'Cowboy Cactus', H2: 'Pink Cadillac', H1: 'Ruby Scarab' };
  const SUTUN = ['5', '6', '7', '8-9', '10-12', '13-16', '17+'];
  const yuzde = p => Math.round(p * 100);
  const startMult = k => T.mults[T.fs[k].start - 1];
  const rollSizes = T.roll.sizes.map((s, i) => '×' + T.mults[s - 1] + ' (' + Math.round(T.roll.w[i] / T.roll.w.reduce((a, b) => a + b, 0) * 100) + '%)').join(', ');

  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    return {
      ad: AD, surum: SURUM, marka, accent: '#ffb21a', accentInk: '#1b0f08', logo: 'assets/logo.webp',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],

      // menu order (TASARIM §5.4). Golden Mile is never for sale: it only comes from 5+ BONUS or from Mystery Ride.
      modlar: [
        { id: 'base', tur: 'taban', ad: 'Base game', rtp: rtp('base'), maks },
        { id: 'ante', tur: 'acKapa', ad: E.MODES.ante.label, cumle: 'BONUS signs land more often: the free spins start about 10 times as often.', oynaklik: 2, amblem: 'assets/emb/fast.webp', rtp: rtp('ante'), maks },
        { id: 'roll', tur: 'acKapa', ad: E.MODES.roll.label, cumle: 'One spin: the ball rolls in at a mystery size from ×20 to ×500, and the first drop always holds a win.', oynaklik: 5, amblem: 'assets/emb/roll.webp', rtp: rtp('roll'), maks },
        { id: 'night', tur: 'al', ad: E.MODES.night.label, cumle: T.fs.night.spins + ' free spins. The ball never shrinks: every win keeps growing it.', oynaklik: 3, amblem: 'assets/emb/night.webp', rtp: rtp('night'), maks },
        { id: 'suite', tur: 'al', ad: E.MODES.suite.label, cumle: T.fs.suite.spins + ' free spins from ×' + startMult('suite') + '. The Steamroller takes the 10s, then the Js, then the Qs off the reels.', oynaklik: 4, amblem: 'assets/emb/suite.webp', rtp: rtp('suite'), maks },
        { id: 'mystery', tur: 'acKapa', ad: E.MODES.mystery.label, cumle: 'Night Drive, High Roller Suite or the hidden Golden Mile: ' + yuzde(T.mystery.p[0]) + ' / ' + yuzde(T.mystery.p[1]) + ' / ' + yuzde(T.mystery.p[2]) + ' %. Never empty.', oynaklik: 5, amblem: 'assets/emb/mystery.webp', rtp: rtp('mystery'), maks },
        { id: 'mile', tur: 'gizli', ad: 'Golden Mile' },
      ],
      bonuslar: {
        night: { ad: 'Night Drive', kural: 'The ball keeps its size for the whole drive.', gorsel: 'assets/emb/k_night.webp', kart: 'assets/emb/night.webp' },
        suite: { ad: 'High Roller Suite', kural: 'The ball starts at ×' + startMult('suite') + ' and the Steamroller clears the low symbols.', gorsel: 'assets/emb/k_suite.webp', kart: 'assets/emb/suite.webp' },
        mile: { ad: 'Golden Mile', kural: 'The hidden top ride: ' + T.fs.mile.spins + ' spins, the ball starts at ×' + startMult('mile') + ' and grows a size on every winning step.', gorsel: 'assets/emb/k_mile.webp', kart: 'assets/emb/mile.webp' },
      },
      mystery: { mod: 'mystery', sonuclar: [{ id: 'night', pay: yuzde(T.mystery.p[0]) }, { id: 'suite', pay: yuzde(T.mystery.p[1]) }, { id: 'mile', pay: yuzde(T.mystery.p[2]), ust: true }] },
      paneller: [
        { gorsel: 'assets/emb/k_hero.webp', baslik: 'Sticky Wins', metin: 'Every winning symbol flies up and sticks to the ball.' },
        { gorsel: 'assets/emb/k_ball.webp', baslik: 'Ball up to ×500', metin: 'The more symbols stick, the bigger the ball and its multiplier.' },
        { gorsel: 'assets/emb/k_mile.webp', baslik: 'Win up to ' + x(maks), metin: 'Small cluster wins meet a giant ball at the end of the chain.' },
      ],
      kurallar: kurallar(),
      metin: { en: {}, tr: {} },
      esikler: SO.esikler,

      // ---- stage bridge ----
      async yukle(ilerleme) {
        sesKur(o.ui);
        await SO.yukle({ host: o.sahne, marka }, ilerleme);
        // ara = a running count (ui-core 0.2.4: the currency's own decimals, cut toward zero); else every decimal the RGS gave
        SO.para = (yuzdeBirlik, ara) => { const k = root.Kabuk.son, d = k.durum(); return k.ui.para(root.AW.money.payout(d.bet, yuzdeBirlik), ara ? { exact: false } : undefined).replace(/[^0-9.,]/g, ''); };
      },
      yerlestir(bolge) { kayit.bolge = bolge; SO.yerlestir(bolge); },
      // v1.3.0 (29 Nov): no ambience loop. amb_desert is 99.7 % energy above 4 kHz (crickets): under the music it reads as a
      // constant hiss (the Vampire Teller rejection). The music carries the scene; the pack keeps the file, nothing plays it.
      basla() { kayit.basla = true; if (root.Ses) { root.Ses.kilitAc(); root.Ses.muzik('base'); } },
      async playRound(round, hooks, ctx) {
        kayit.rounds.push({ id: round.id, mode: round.mode, amount: round.amount, pm: round.payoutMultiplier, ctx: Object.assign({}, ctx) });
        const h = {}; for (const k of Object.keys(hooks)) h[k] = a => { kayit.kanca.push(k); kayit.son[k] = a || null; return hooks[k](a); };
        if (Q.get('patla') === '1') throw new Error('the stage broke on purpose (test switch)');
        try { await SO.oynat(round, h, Object.assign({ mode: round.mode }, ctx)); } catch (e) { kayit.hata = String(e && e.stack || e); throw e; }
      },
      slam() { kayit.slam++; SO.slam(); },
      skip() { kayit.skip++; SO.skip(); },
      hiz(carpan, durum, quick) { kayit.hiz.push([carpan, durum, !!quick]); SO.hiz(carpan, durum, quick); },
      bosta(durum) { kayit.bosta.push(durum); SO.bosta(durum); },
      sesAyar(a) { kayit.ses = a; if (root.Ses) { root.Ses.sessiz(!!a.muted); root.Ses.seviye({ sfx: a.sfx, music: a.music }); } },
    };
  }

  // ---- the rules page: the game's real rules, numbers read from the engine's T block ----
  function kurallar() {
    const sem = E.REG.slice().reverse().map(id => ({ ad: AD_SYM[id], gorsel: 'assets/sym/' + id + '.webp', odemeler: Object.fromEntries(SUTUN.map((s, i) => [s, T.pay[id][i]])) }));
    const how = [
      { tip: 'metin', html: 'The board has <b>6 columns and 5 rows</b>. <b>' + E.MINC + ' or more</b> of the same symbol touching side to side or up and down form a winning cluster. All clusters of a drop win at once.' },
      { tip: 'metin', html: 'Winning symbols leave the board, the symbols above fall down and new ones drop in from the top (<b>tumble</b>). The chain goes on until no cluster is left. One spin = the opening drop and all its tumbles.' },
      { tip: 'metin', html: '<b>The ball.</b> Every symbol of every winning cluster (Wilds included) flies up and sticks to the ball on top of the board. The ball has 12 sizes: ' + T.mults.map(m => '×' + m).join(' ') + '. It grows one size when the stuck symbols reach ' + T.steps.slice(1).join(', ') + '. The ring around its plate shows the real progress to the next size.' },
      { tip: 'metin', html: 'When the chain ends the ball rolls over the board into the sign: <b>spin win = sum of the cluster wins of the spin × the ball multiplier</b>. One multiplier, used once. In the base game the ball starts every spin at ×1.' },
      { tip: 'metin', html: 'Win amounts are multiples of the base play shown in the win table. Maximum win: <b>' + x(maks) + '</b> the base play; the round ends when it is reached. Malfunction voids all wins and plays.' },
    ];
    const feat = [
      { tip: 'ozellik', gorsel: 'assets/sym/W.webp', ad: 'WILD', html: 'Stands in for every winning symbol and never wins on its own. It sticks to the ball with its cluster; a Wild in two clusters of the same drop sticks once.' },
      { tip: 'ozellik', gorsel: 'assets/sym/N.webp', ad: 'Gold Nugget', html: 'Builds no cluster and wins nothing on its own. On every winning drop all Gold Nuggets on the board stick to the ball and <b>each grows it one whole size</b>. On a drop without a win it does nothing.' },
      { tip: 'ozellik', gorsel: 'assets/sym/S.webp', ad: 'BONUS', html: 'Lands on the opening drop only, at most one per column, and stays through the tumbles. <b>3</b> start Night Drive, <b>4</b> High Roller Suite, <b>5 or more</b> the Golden Mile. In free spins 3 or more BONUS add <b>+' + T.fs.night.add + ' spins</b> (' + T.maxSpins + ' spins at most).' },
      { tip: 'ozellik', gorsel: 'assets/emb/k_night.webp', ad: 'Night Drive', html: '<b>' + T.fs.night.spins + ' free spins</b>. The ball starts at ×' + startMult('night') + ' and is <b>never reset</b> during the free spins.' },
      { tip: 'ozellik', gorsel: 'assets/emb/k_suite.webp', ad: 'High Roller Suite', html: '<b>' + T.fs.suite.spins + ' free spins</b>. The ball starts at ×' + startMult('suite') + ' and is never reset. <b>Steamroller</b>: after free spin ' + T.fs.suite.roller.join(', ') + ' the 10s, then the Js, then the Qs leave the reels for the rest of the feature (the third only with extra spins).' },
      { tip: 'ozellik', gorsel: 'assets/emb/k_mile.webp', ad: 'Golden Mile (hidden)', html: 'Never offered in the menu: it comes only with <b>5 or more BONUS</b> or from Mystery Ride. <b>' + T.fs.mile.spins + ' free spins</b>, the hidden top ride: the ball starts at ×' + startMult('mile') + ', is never reset and <b>every winning tumble grows it one whole size</b>, whatever the number of symbols (nuggets add theirs on top).' },
      { tip: 'ozellik', gorsel: 'assets/emb/k_roll.webp', ad: 'One Big Roll', html: 'One spin. The ball rolls in at a mystery size: ' + rollSizes + '. The opening drop always holds at least one cluster (drops without one are not dealt), then the ball grows by the normal rule. It stays on until switched off.' },
      { tip: 'ozellik', gorsel: 'assets/emb/mystery.webp', ad: 'Mystery Ride', html: 'Gives Night Drive, High Roller Suite or Golden Mile (' + yuzde(T.mystery.p[0]) + ' / ' + yuzde(T.mystery.p[1]) + ' / ' + yuzde(T.mystery.p[2]) + ' %), never nothing. The first two BONUS land in columns 1 and 2 and the other columns drop one by one: the number of BONUS that land is the outcome (<b>' + T.need[0] + '</b> Night Drive, <b>' + T.need[1] + '</b> High Roller Suite, <b>' + T.need[2] + '</b> Golden Mile). It stays on until switched off.' },
      { tip: 'ozellik', gorsel: 'assets/emb/fast.webp', ad: 'Fast Lane', html: 'Twice the play per spin: BONUS signs land more often. It stays on until switched off.' },
      { tip: 'ozellik', gorsel: 'assets/emb/k_hero.webp', ad: 'Features from the menu', html: 'A feature from the menu first plays an opening drop with the right number of BONUS signs; its wins count too. Skip ends a feature at once and shows its full total.' },
    ];
    return { how, pay: [{ tip: 'odeme', semboller: sem }], feat };
  }

  // ---- sound: the brand's interface pack (from the kit, never changed) + the game's own pack; one engine for stage and shell
  function sesKur(ui) {
    const Ses = root.Ses; if (!Ses) return;
    const SO = root.SahneOyun;
    Ses.kur({ packs: [{ base: ui + 'ses/' }, { base: 'assets/ses/' }], key: SLUG });
    // mystery_open: the stage plays it when the Mystery drop's tension starts (v1.2.0: there is no Mystery card any more)
    const cal = (ad, op) => {
      kayit.sesler[ad] = (kayit.sesler[ad] || 0) + 1; return Ses.cal(ad, op);
    };
    // the stage's names (board, clips) go through the stage's table; a name the table drops is a deliberate silence
    root.Sahne.sfx.bagla((ad, op) => { const c = SO.sesCevir(ad, op); if (c) return cal(c[0], c[1]); return null; });
    SO.cal = cal;
    // the shell's moments that have no sound in the interface pack get the game's own events; tiers rise during one count
    // sayimBitti (kit 0.2.2: the big-win count has ended): the game's own count_end, the sign's closing sound (karar: ajan)
    let kademe = 0;
    root.Kabuk.ses.bagla((ad, op) => {
      if (ad === '__sayim') { kademe = 0; return cal('bigwin_1', op); }
      if (ad === '__kademe') { kademe++; if (SO.kademe) SO.kademe(); return cal(kademe > 1 ? 'bigwin_3' : 'bigwin_2', op); }
      if (ad === '__bonusKart') return cal('sig_' + (SO.sonBonus || 'night'), op);
      return cal(ad, op);
    }, { sayim: '__sayim', sayimBitti: 'count_end', kademe: '__kademe', maks: 'bigwin_max', bonusKart: '__bonusKart', toplamKart: 'total_screen', mystery: 'mystery_open', uyari: 'ui_error' });
  }

  root.Oyun = {
    MARKA, SLUG, AD, SURUM,
    baslat(o) { return root.Kabuk.baslat({ host: o.host, oyun: oyunNesnesi(o) }); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
