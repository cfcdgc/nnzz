/* oyun.js — Rat Knotwork (BunsGame game 11): the game object handed to the shell (Kabuk, ui-core API.md §2) and the wiring
   between shell, stage and sound. Built from the template (kits/sablon-oyun/game/oyun.js); the shape is the template's.
     - modes, rules content, feature panels, bonus cards: data the shell shows (it never reads a book)
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with two packs (the brand's interface sounds from the kit, then the game's own), bound to the
       stage hook (Sahne.sfx, through SahneOyun.sesCevir) and to the shell (Kabuk.ses)
   Numbers shown to the player (RTP, max win, prices, pay table, shares) come from math/report.json (through game/demo-pack.js)
   and from the engine's T block, never typed by hand. Texts avoid the stake.us restricted words, so one text serves both
   modes section by section (ORTAK-2aralik §2.12: the social Game Info equals the normal one). */
(function (root) {
  'use strict';
  const E = root.RatKnotworkEngine || root.Motor, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'buns';                  // the brand of game/ui/ (tools/kit-kur.js installs it; tools/checks.js compares the two)
  const SLUG = 'rat-knotwork', AD = 'Rat Knotwork', SURUM = '0.2.3';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? R[id].rtp.toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100, T = E.T;
  const x = v => v.toLocaleString('en-US') + '×';
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], bolge: null, basla: false, ses: null, hata: null, sesler: {} };
  const AD_SYM = { L1: '10', L2: 'J', L3: 'Q', L4: 'K', L5: 'A', H4: 'Loot Sack', H3: 'Cheese', H2: 'Piggy Bank', H1: 'Ruby Ring' };
  const DOSYA = { L1: 'L10', L2: 'LJ', L3: 'LQ', L4: 'LK', L5: 'LA', H1: 'H1', H2: 'H2', H3: 'H3', H4: 'H4', W: 'W', S: 'S' };
  const SUTUN = ['5', '6', '7', '8-9', '10-12', '13-16', '17+'];
  const yuzde = p => (Math.round(p * 1000) / 10).toLocaleString('en-US');
  const img = id => 'assets/art/semboller/' + DOSYA[id] + '.webp';
  const amb = ad => 'assets/art/bonus/' + ad + '.webp';
  const FS = T.fs;
  const merdiven = E.LADDER.map((m, i) => (i + 1) + (i === E.LADDER.length - 1 ? '+' : '') + ' → ×' + m).join(', ');
  const sqW = T.squeak.w.reduce((a, b) => a + b, 0);
  const squeakDag = T.squeak.rats.map((r, i) => '×' + E.multOf(r) + ' (' + yuzde(T.squeak.w[i] / sqW) + '%)').join(', ');
  const oran = (R.base && R.ante && R.base.bonuses && R.ante.bonuses) ? Math.round(R.base.bonuses.race.oneIn / R.ante.bonuses.race.oneIn) : null;

  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    return {
      ad: AD, surum: SURUM, marka, accent: '#f2b02e', accentInk: '#1b0f08', logo: 'assets/art/logo.webp',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],

      // menu order. King of the Drains is never offered: it only comes from 5+ BONUS or from Mystery Grate.
      modlar: [
        { id: 'base', tur: 'taban', ad: 'Base game', rtp: rtp('base'), maks },
        { id: 'ante', tur: 'acKapa', ad: E.MODES.ante.label, cumle: 'BONUS signs land more often: Rat Race starts' + (oran ? ' about ' + oran + ' times' : '') + ' as often.', oynaklik: 2, amblem: amb('gutter_run'), rtp: rtp('ante'), maks },
        { id: 'squeak', tur: 'acKapa', ad: E.MODES.squeak.label, cumle: 'One spin: the King ties ' + T.squeak.rats[0] + ' to ' + T.squeak.rats[T.squeak.rats.length - 1] + ' rats to his tail at once (×' + E.multOf(T.squeak.rats[0]) + ' to ×' + E.multOf(T.squeak.rats[T.squeak.rats.length - 1]) + ') and the first drop always holds a win.', oynaklik: 5, amblem: amb('big_squeak'), rtp: rtp('squeak'), maks },
        { id: 'race', tur: 'al', ad: E.MODES.race.label, cumle: FS.race.spins + ' free spins, the knot starts with ' + FS.race.rats + ' rats (×' + E.multOf(FS.race.rats) + ') and never comes loose.', oynaklik: 3, amblem: amb('rat_race'), rtp: rtp('race'), maks },
        { id: 'court', tur: 'al', ad: E.MODES.court.label, cumle: FS.court.spins + ' free spins from ×' + E.multOf(FS.court.rats) + '. One more rat joins before every free spin.', oynaklik: 4, amblem: amb('sewer_court'), rtp: rtp('court'), maks },
        { id: 'mystery', tur: 'acKapa', ad: E.MODES.mystery.label, cumle: 'Rat Race, Sewer Court or the hidden King of the Drains: ' + yuzde(T.mystery.race) + ' / ' + yuzde(T.mystery.court) + ' / ' + yuzde(T.mystery.king) + ' %. Never empty.', oynaklik: 5, amblem: amb('mystery_grate'), rtp: rtp('mystery'), maks },
        { id: 'king', tur: 'gizli', ad: 'King of the Drains' },
      ],
      bonuslar: {
        race: { ad: 'Rat Race', kural: 'The knot starts at ×' + E.multOf(FS.race.rats) + ' and keeps every rat until the end.', gorsel: amb('rat_race'), kart: amb('rat_race') },
        court: { ad: 'Sewer Court', kural: 'From ×' + E.multOf(FS.court.rats) + ': a rat joins before every free spin, win or not.', gorsel: amb('sewer_court'), kart: amb('sewer_court') },
        king: { ad: 'King of the Drains', kural: 'The hidden top feature: two rats join on every tumble, from ×' + E.multOf(FS.king.rats) + '.', gorsel: amb('king_drains'), kart: amb('king_drains') },
      },
      mystery: { mod: 'mystery', sonuclar: [{ id: 'race', pay: +yuzde(T.mystery.race) }, { id: 'court', pay: +yuzde(T.mystery.court) }, { id: 'king', pay: +yuzde(T.mystery.king), ust: true }] },
      paneller: [
        { gorsel: amb('rat_race'), baslik: 'Rat Knot up to ×1000', metin: 'Every tumble ties one more rat to the knot.' },
        { gorsel: amb('sewer_court'), baslik: 'Grate Clusters', metin: '5 or more touching symbols win and fall through.' },
        { gorsel: amb('king_drains'), baslik: 'Win up to ' + x(maks), metin: 'Small cluster wins meet a crowded knot.' },
      ],
      kurallar: kurallar(),
      metin: { en: {}, tr: {} },
      esikler: SO.esikler,

      // ---- stage bridge ----
      async yukle(ilerleme) {
        sesKur(o.ui);
        await SO.yukle({ host: o.sahne, marka }, ilerleme);
        // ara = a running count (the currency's own decimals, cut toward zero); else every decimal the RGS gave
        SO.para = (yuzdeBirlik, ara) => { const k = root.Kabuk.son, d = k.durum(); return k.ui.para(root.AW.money.payout(d.bet, yuzdeBirlik), ara ? { exact: false } : undefined).replace(/[^0-9.,]/g, ''); };
      },
      yerlestir(bolge) { kayit.bolge = bolge; SO.yerlestir(bolge); },
      // no ambience loop (ORTAK-2aralik §2.8): the music carries the scene; the water surge is a rare one-shot
      basla() { kayit.basla = true; if (root.Ses) { root.Ses.kilitAc(); root.Ses.muzik('base'); } },
      async playRound(round, hooks, ctx) {
        kayit.rounds.push({ id: round.id, mode: round.mode, amount: round.amount, pm: round.payoutMultiplier, ctx: Object.assign({}, ctx) });
        const h = {}; for (const k of Object.keys(hooks)) h[k] = a => { kayit.kanca.push(k); kayit.son[k] = a || null; return hooks[k](a); };
        if (Q.get('patla') === '1') throw new Error('the stage broke on purpose (test switch)');
        // the board is clear when a round starts: the kit's mode notice ("Mystery Grate on: $300.00 per spin", 2.4 s) sat over the
        // bottom row on the phone while the purchase spin's BONUS landed (audit 2 Dec night K9); ui.toast('') takes it down
        { const ui = (root.Kabuk && root.Kabuk.son && root.Kabuk.son.ui) || o.ui; if (ui && ui.toast) ui.toast(''); }
        try { await SO.oynat(round, h, Object.assign({ mode: round.mode }, ctx)); } catch (e) { kayit.hata = String(e && e.stack || e); throw e; }
      },
      // ui-core 0.3.1: the game's own bonus intro scene (sahne-oyun.js §6); the kit keeps only the tap layer, the hint and the count
      bonusGiris(ctx) { kayit.giris = (kayit.giris || []).concat([{ kind: ctx.kind, spins: ctx.spins, hizli: !!ctx.hizli, sosyal: !!ctx.sosyal }]); return SO.bonusGiris(ctx); },
      bonusGirisBitti(o) { return SO.bonusGirisBitti(o); },
      // ui-core 0.3.3: the bonus total is the game's own scene (the bonus's plate and King, the kit writes the amount)
      sayimSahnesi(tur, ctx) { kayit.toplam = (kayit.toplam || []).concat([{ tur, kind: ctx && ctx.kind, capped: !!(ctx && ctx.capped), hizli: !!(ctx && ctx.hizli), otomatik: !!(ctx && ctx.otomatik) }]); return SO.sayimSahnesi(tur, ctx); },
      sayimSahnesiBitti(tur, o) { return SO.sayimSahnesiBitti(tur, o); },
      slam() { kayit.slam++; SO.slam(); },
      skip() { kayit.skip++; SO.skip(); },
      hiz(carpan, durum, quick) { kayit.hiz.push([carpan, durum, !!quick]); SO.hiz(carpan, durum, quick); },
      bosta(durum) { kayit.bosta.push(durum); SO.bosta(durum); },
      sesAyar(a) { kayit.ses = a; if (root.Ses) { root.Ses.sessiz(!!a.muted); root.Ses.seviye({ sfx: a.sfx, music: a.music }); } },
    };
  }

  // ---- the rules page: the game's real rules, numbers read from the engine's T block and the report ----
  function kurallar() {
    const sem = E.REG.slice().reverse().map(id => ({ ad: AD_SYM[id], gorsel: img(id), odemeler: Object.fromEntries(SUTUN.map((s, i) => [s, T.pay[id][i]])) }));
    const how = [
      { tip: 'metin', html: 'The board has <b>7 columns and 6 rows</b>. <b>' + E.MINC + ' or more</b> of the same symbol touching side to side or up and down form a winning cluster. All clusters of a drop win at once; the win table shows each symbol by cluster size.' },
      { tip: 'metin', html: 'Winning symbols are dragged down through the grate, the symbols above fall and new ones drop in from the top (<b>tumble</b>). The chain goes on until no cluster is left. One spin = the opening drop and all its tumbles.' },
      { tip: 'metin', html: '<b>The Rat Knot.</b> The number of rats tied to the King\'s tail is the multiplier shown on the brass tag: ' + merdiven + '. Every winning step is multiplied by the knot <b>as it is at that step</b>; after the step one more rat joins. In the base game every spin starts with the King alone (×1) and the knot comes loose at the end of the spin. In free spins the knot never comes loose.' },
      { tip: 'metin', html: 'Win amounts are multiples of the base play shown in the win table. Maximum win: <b>' + x(maks) + '</b> the base play; the round ends when it is reached. Malfunction voids all wins and plays.' },
    ];
    const feat = [
      { tip: 'ozellik', gorsel: img('W'), ad: 'WILD', html: 'The King\'s crown stands in for every symbol in a cluster and never wins on its own.' },
      { tip: 'ozellik', gorsel: img('S'), ad: 'BONUS', html: 'Lands on the opening drop only, at most one per column, and falls with the tumbles; it wins nothing on its own. <b>3</b> start Rat Race, <b>4</b> Sewer Court, <b>5 or more</b> King of the Drains. In free spins 3 or more BONUS add <b>+' + FS.race.add + ' spins</b> (King of the Drains +' + FS.king.add + '; ' + T.maxSpins + ' spins at most).' },
      { tip: 'ozellik', gorsel: amb('rat_race'), ad: 'Rat Race', html: '<b>' + FS.race.spins + ' free spins</b>. The knot starts with ' + FS.race.rats + ' rats (×' + E.multOf(FS.race.rats) + ') and keeps every rat until the end; every tumble ties one more.' },
      { tip: 'ozellik', gorsel: amb('sewer_court'), ad: 'Sewer Court', html: '<b>' + FS.court.spins + ' free spins</b>. The knot starts with ' + FS.court.rats + ' rats (×' + E.multOf(FS.court.rats) + '). <b>One rat joins before every free spin</b>, win or not, and every tumble ties one more.' },
      { tip: 'ozellik', gorsel: amb('king_drains'), ad: 'King of the Drains (hidden)', html: 'Never offered in the menu: it comes only with <b>5 or more BONUS</b> or from Mystery Grate. <b>' + FS.king.spins + ' free spins</b> from ' + FS.king.rats + ' rats (×' + E.multOf(FS.king.rats) + '); <b>every tumble ties two rats</b> and every free spin opens with at least one cluster. The King never leaves with less than <b>' + x(FS.king.floor / 100) + '</b>: if the feature wins less, it is raised to ' + x(FS.king.floor / 100) + '.' },
      { tip: 'ozellik', gorsel: amb('big_squeak'), ad: 'Big Squeak', html: 'One spin. The King ties a mystery number of rats to his tail before the drop: ' + squeakDag + '. The opening drop always holds at least one cluster, then every tumble ties one more rat. It stays on until switched off.' },
      { tip: 'ozellik', gorsel: amb('mystery_grate'), ad: 'Mystery Grate', html: 'Gives Rat Race, Sewer Court or King of the Drains (' + yuzde(T.mystery.race) + ' / ' + yuzde(T.mystery.court) + ' / ' + yuzde(T.mystery.king) + ' %), never nothing. The number of BONUS that land on the opening drop is the outcome (<b>' + T.need[0] + '</b> Rat Race, <b>' + T.need[1] + '</b> Sewer Court, <b>' + T.need[2] + '</b> King of the Drains); after two BONUS the remaining columns land one by one. It stays on until switched off.' },
      { tip: 'ozellik', gorsel: amb('gutter_run'), ad: 'Gutter Run', html: 'Twice the play per spin: BONUS signs land more often' + (oran ? ' (Rat Race about ' + oran + ' times as often)' : '') + '. It stays on until switched off.' },
      { tip: 'ozellik', gorsel: amb('mystery_grate'), ad: 'Features from the menu', html: 'A feature from the menu first plays an opening drop with the right number of BONUS signs; its wins count too. Skip ends a feature at once and shows its full total.' },
    ];
    return { how, pay: [{ tip: 'odeme', semboller: sem }], feat };
  }

  // ---- sound: the brand's interface pack (from the kit, never changed) + the game's own pack; one engine for stage and shell
  function sesKur(ui) {
    const Ses = root.Ses; if (!Ses) return;
    const SO = root.SahneOyun;
    Ses.kur({ packs: [{ base: ui + 'ses/' }, { base: 'assets/ses/' }], key: SLUG });
    const cal = (ad, op) => { kayit.sesler[ad] = (kayit.sesler[ad] || 0) + 1; return Ses.cal(ad, op); };
    root.Sahne.sfx.bagla((ad, op) => { const c = SO.sesCevir(ad, op); if (c) return cal(c[0], c[1]); return null; });
    SO.cal = cal;
    // the shell's moments: the game's own events; tiers rise during one count
    let kademe = 0;
    root.Kabuk.ses.bagla((ad, op) => {
      if (ad === '__sayim') { kademe = 0; return cal('bigwin_1', op); }
      if (ad === '__kademe') { kademe++; if (SO.kademe) SO.kademe(); return cal(kademe > 1 ? 'bigwin_3' : 'bigwin_2', op); }
      if (ad === '__bonusKart') return cal('sig_' + (SO.sonBonus || 'race'), op);
      return cal(ad, op);
    }, { sayim: '__sayim', sayimBitti: 'count_end', kademe: '__kademe', maks: 'bigwin_max', bonusKart: '__bonusKart', toplamKart: 'total_screen', mystery: 'mystery_open', uyari: 'ui_error' });
  }

  root.Oyun = {
    MARKA, SLUG, AD, SURUM,
    baslat(o) { return root.Kabuk.baslat({ host: o.host, oyun: oyunNesnesi(o) }); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
