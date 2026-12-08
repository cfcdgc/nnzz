/* oyun.js — Alligator Distillery (BunsGame game 15, BG45): the game object handed to the shell (Kabuk, ui-core API.md §2) and the
   wiring between shell, stage and sound. Built from the template (kits/sablon-oyun/game/oyun.js); the shape is the template's.
     - modes, rules content, feature panels, bonus cards, the living intro (ui-core 0.4.0 giris): data the shell shows
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with two packs (the brand's interface sounds from the kit, then the game's own), bound to the
       stage hook (Sahne.sfx, through SahneOyun.sesCevir) and to the shell (Kabuk.ses)
   Numbers shown to the player (RTP, max win, prices, pay table, floors, shares) come from math/report.json (through game/demo-pack.js)
   and from the engine's T block, never typed by hand. Texts avoid the stake.us restricted words, so one text serves both modes. */
(function (root) {
  'use strict';
  const E = root.AlligatorDistilleryEngine || root.Motor, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'buns';                  // the brand of game/ui/ (tools/kit-kur.js installs it; tools/checks.js compares the two)
  const SLUG = 'alligator-distillery', AD = 'Alligator Distillery', SURUM = '1.0.1';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? R[id].rtp.toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100, T = E.T, FS = T.fs;
  const x = v => v.toLocaleString('en-US') + '×';
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], bolge: null, basla: false, ses: null, hata: null, sesler: {} };
  const AD_SYM = { L1: '10', L2: 'J', L3: 'Q', L4: 'K', L5: 'A', H5: 'Corn', H4: 'Copper Pipe', H3: 'Firefly Jar', H2: 'Revenue Cap', H1: 'XXX Jug' };
  const SUTUN = ['5', '6', '7', '8-9', '10-12', '13-16', '17+'];
  const yuzde = p => (Math.round(p * 1000) / 10).toLocaleString('en-US');
  const img = id => 'assets/art/semboller/' + id + '.webp';
  const em = ad => 'assets/art/bonus/em_' + ad + '.webp';
  const merdiven = E.LADDER.map(m => '×' + m).join(' ');
  const jugFloor = T.jug.floor / 100, hunFloor = FS.hundred.floor / 100;
  const oran = (R.base && R.ante && R.base.bonuses && R.ante.bonuses && R.base.bonuses.boil && R.ante.bonuses.boil) ? Math.round(R.base.bonuses.boil.oneIn / R.ante.bonuses.boil.oneIn) : null;
  // moving emblems (ui-core 0.4.0): the gauge needle sweeps, the rays turn behind the whistle, the jug sways
  const GAUGE = [{ src: em('gauge'), hareket: 'nabiz', olcek: 1 }, { src: em('needle'), hareket: 'donme', olcek: 0.9, x: 0.5, y: 0.47 }];

  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    return {
      ad: AD, surum: SURUM, marka, accent: '#e8792f', accentInk: '#1b0f08', logo: 'assets/art/logo.webp',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],

      // menu order. Hundred Proof is never offered: it only comes from 5+ BONUS or from Mystery Jug.
      modlar: [
        { id: 'base', tur: 'taban', ad: 'Base game', rtp: rtp('base'), maks },
        { id: 'ante', tur: 'acKapa', ad: E.MODES.ante.label, cumle: 'BONUS whistles land more often: Full Boil starts' + (oran ? ' about ' + oran + ' times' : '') + ' as often.', oynaklik: 2,
          amblem: em('whistle'), amblemKatman: [{ src: em('rays'), hareket: 'donme', olcek: 1 }, { src: em('whistle'), hareket: 'nabiz', olcek: 0.86 }], amblemTur: 'ante', rtp: rtp('ante'), maks },
        { id: 'onejug', tur: 'acKapa', ad: E.MODES.onejug.label, etiket: '1 SPIN', cumle: 'One spin with the lid off: 7×8 window, gauge at ×' + E.proofOf(T.jug.pressure) + ', a notch on every tumble. Wins at least ' + x(jugFloor) + '.', oynaklik: 4,
          amblem: em('jug'), amblemKatman: [{ src: em('rays'), hareket: 'parilti', olcek: 1 }, { src: em('jug'), hareket: 'salinim', olcek: 0.84 }], amblemTur: 'tek', rtp: rtp('onejug'), maks },
        { id: 'fullboil', tur: 'al', ad: E.MODES.fullboil.label, etiket: FS.boil.spins + ' SPINS', cumle: FS.boil.spins + ' free spins. The pressure never drops: the window opens to 7×8 and the gauge climbs to ×500.', oynaklik: 3,
          amblem: em('gauge'), amblemKatman: GAUGE, rtp: rtp('fullboil'), maks },
        { id: 'bayouproof', tur: 'al', ad: E.MODES.bayouproof.label, etiket: FS.bayou.spins + ' SPINS', cumle: FS.bayou.spins + ' free spins. Every winning cluster heats the thermometer +1 for good; wins × gauge × Heat.', oynaklik: 4,
          amblem: em('thermo'), amblemKatman: [{ src: em('gauge'), hareket: 'nabiz', olcek: 0.8, x: 0.42, y: 0.5 }, { src: em('thermo'), hareket: 'salinim', olcek: 0.9, x: 0.7, y: 0.5 }], rtp: rtp('bayouproof'), maks },
        { id: 'mystery', tur: 'acKapa', ad: E.MODES.mystery.label, cumle: 'Full Boil, Bayou Proof or the hidden Hundred Proof: ' + yuzde(T.mystery.boil) + ' / ' + yuzde(T.mystery.bayou) + ' / ' + yuzde(T.mystery.hundred) + ' %. Never empty.', oynaklik: 5,
          amblem: em('jar'), amblemTur: 'mystery', rtp: rtp('mystery'), maks },
        { id: 'hundred', tur: 'gizli', ad: 'Hundred Proof' },
      ],
      bonuslar: {
        boil: { ad: 'Full Boil', kural: FS.boil.spins + ' free spins. The window and the gauge keep every notch until the end.', gorsel: em('gauge') },
        bayou: { ad: 'Bayou Proof', kural: FS.bayou.spins + ' free spins. The thermometer keeps every degree: wins × gauge × Heat.', gorsel: em('thermo') },
        hundred: { ad: 'Hundred Proof', kural: 'The hidden top feature: lid off from the start, gauge at ×' + E.proofOf(FS.hundred.pressure) + ', Heat on. Wins at least ' + x(hunFloor) + '.', gorsel: em('hundred') },
      },
      mystery: { mod: 'mystery', sonuclar: [{ id: 'boil', pay: +yuzde(T.mystery.boil) }, { id: 'bayou', pay: +yuzde(T.mystery.bayou) }, { id: 'hundred', pay: +yuzde(T.mystery.hundred), ust: true }] },
      // ui-core 0.4.0 living intro: the extra feature first (Pressure Boil), then the kit's bonus card and max-win card
      giris: {
        arka: 'assets/art/sahne/arka.jpg', arkaBulanik: 8, arkaKarart: 0.3,
        kartlar: [
          { tur: 'ozellik', baslik: 'Pressure Boil ×500', metin: 'Every 2nd tumble the gauge climbs and the lid lifts a row.', katmanlar: GAUGE },
          // one big picture like the other two cards (the kit's 'bonuslar' card laid the three bonus emblems out as a thin strip):
          // the BONUS whistle that starts every bonus, pulsing in front of its rays (chef 4 Dec, oyun12 SEF-NOTLARI 13)
          { tur: 'ozellik', baslik: '3 Bonuses', metin: 'Full Boil, Bayou Proof and the hidden Hundred Proof.',
            katmanlar: [{ src: em('rays'), hareket: 'donme', olcek: 1 }, { src: 'assets/art/semboller/S.webp', hareket: 'nabiz', olcek: 0.86, y: 0.52 }] },
          { tur: 'maks', gorsel: em('jug') },
        ] },
      paneller: [
        { gorsel: em('gauge'), baslik: 'Pressure Boil ×500', metin: 'Every 2nd tumble the gauge climbs and the lid lifts a row.' },
        { gorsel: em('thermo'), baslik: '3 Bonuses', metin: 'Full Boil, Bayou Proof and the hidden Hundred Proof.' },
        { gorsel: em('jug'), baslik: 'Win up to ' + x(maks), metin: 'Small cluster wins meet a gauge at full pressure.' },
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
      basla() { kayit.basla = true; if (root.Ses) { root.Ses.kilitAc(); root.Ses.muzik('base'); } SO.basla && SO.basla(); },
      async playRound(round, hooks, ctx) {
        kayit.rounds.push({ id: round.id, mode: round.mode, amount: round.amount, pm: round.payoutMultiplier, ctx: Object.assign({}, ctx) });
        const h = {}; for (const k of Object.keys(hooks)) h[k] = a => { kayit.kanca.push(k); kayit.son[k] = a || null; return hooks[k](a); };
        if (Q.get('patla') === '1') throw new Error('the stage broke on purpose (test switch)');
        { const ui = (root.Kabuk && root.Kabuk.son && root.Kabuk.son.ui) || o.ui; if (ui && ui.toast) ui.toast(''); }
        try { await SO.oynat(round, h, Object.assign({ mode: round.mode }, ctx)); } catch (e) { kayit.hata = String(e && e.stack || e); throw e; }
      },
      // the game's own bonus intro scene (sahne-oyun.js §6); the kit keeps only the tap layer, the hint and the count
      bonusGiris(ctx) { kayit.giris = (kayit.giris || []).concat([{ kind: ctx.kind, spins: ctx.spins, hizli: !!ctx.hizli, sosyal: !!ctx.sosyal }]); return SO.bonusGiris(ctx); },
      bonusGirisBitti(o) { return SO.bonusGirisBitti(o); },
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
      { tip: 'metin', html: 'The window of the still has <b>7 columns</b>; the lid covers its top rows, so a spin starts on <b>7 columns and 6 rows</b>. <b>' + E.MINC + ' or more</b> of the same symbol touching side to side or up and down form a winning cluster. All clusters of a drop win at once; the win table shows each symbol by cluster size.' },
      { tip: 'metin', html: 'Winning symbols boil away, the symbols above fall and new ones drop in from the top (<b>tumble</b>). The chain goes on until no cluster is left. One spin = the opening drop and all its tumbles.' },
      { tip: 'metin', html: '<b>Pressure Boil.</b> Every <b>' + T.per.base + 'nd tumble</b> of a spin the pressure rises one notch. The first notch lifts the lid one row (7×7), the second opens the full window (7×8); every notch moves the gauge one step up the ladder: ' + merdiven + '. Every winning step is multiplied by the gauge <b>as it is at that step</b>. In the base game every spin starts with the lid down (7×6, ×1).' },
      { tip: 'metin', html: 'Win amounts are multiples of the base play shown in the win table. Maximum win: <b>' + x(maks) + '</b> the base play; the round ends when it is reached. Malfunction voids all wins and plays.' },
    ];
    const feat = [
      { tip: 'ozellik', gorsel: img('W'), ad: 'WILD', html: 'The alligator badge stands in for every regular symbol in a cluster and never wins on its own.' },
      { tip: 'ozellik', gorsel: img('S'), ad: 'BONUS', html: 'Lands on the opening drop only, at most one per column, and falls with the tumbles; it wins nothing on its own. <b>' + T.need[0] + '</b> start Full Boil, <b>' + T.need[1] + '</b> Bayou Proof, <b>' + T.need[2] + ' or more</b> Hundred Proof. In free spins 2 or more BONUS add <b>+' + T.retrigger + ' spins</b> (' + T.maxSpins + ' spins at most).' },
      { tip: 'ozellik', gorsel: em('gauge'), ad: 'Full Boil', html: '<b>' + FS.boil.spins + ' free spins</b>. The pressure never drops during the feature: the lid stays up once lifted and the gauge keeps every notch until the end.' },
      { tip: 'ozellik', gorsel: em('thermo'), ad: 'Bayou Proof', html: '<b>' + FS.bayou.spins + ' free spins</b>. Before every free spin the still cools back to 7×6 and ×1, but the <b>Heat thermometer</b> never cools: every winning cluster adds +1 to it. Win = cluster win × gauge × Heat.' },
      { tip: 'ozellik', gorsel: em('hundred'), ad: 'Hundred Proof (hidden)', html: 'Never offered in the menu: it comes only with <b>' + T.need[2] + ' or more BONUS</b> or from Mystery Jug. <b>' + FS.hundred.spins + ' free spins</b> with the lid off (7×8), the gauge starting at ×' + E.proofOf(FS.hundred.pressure) + ' and kept, and the Heat thermometer on. The feature never wins less than <b>' + x(hunFloor) + '</b>: if it wins less, it is topped up to ' + x(hunFloor) + '.' },
      { tip: 'ozellik', gorsel: em('jug'), ad: 'One Jug', html: 'One spin with the lid already off: 7×8 window, gauge at ×' + E.proofOf(T.jug.pressure) + ' and a notch on <b>every</b> tumble. It never wins less than <b>' + x(jugFloor) + '</b>: if the spin wins less, the jug tops it up to ' + x(jugFloor) + '. It stays on until switched off.' },
      { tip: 'ozellik', gorsel: em('jar'), ad: 'Mystery Jug', html: 'Gives Full Boil, Bayou Proof or Hundred Proof (' + yuzde(T.mystery.boil) + ' / ' + yuzde(T.mystery.bayou) + ' / ' + yuzde(T.mystery.hundred) + ' %), never nothing. The number of BONUS that land on the opening drop is the outcome (<b>' + T.need[0] + '</b> Full Boil, <b>' + T.need[1] + '</b> Bayou Proof, <b>' + T.need[2] + '</b> Hundred Proof); after two BONUS the remaining columns land one by one. It stays on until switched off.' },
      { tip: 'ozellik', gorsel: em('whistle'), ad: 'Swamp Fire', html: 'Twice the play per spin: BONUS whistles land more often' + (oran ? ' (Full Boil about ' + oran + ' times as often)' : '') + '. It stays on until switched off.' },
      { tip: 'ozellik', gorsel: em('jar'), ad: 'Features from the menu', html: 'A feature from the menu first plays an opening drop with the right number of BONUS whistles; its wins count too. Skip ends a feature at once and shows its full total.' },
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
    let kademe = 0;
    root.Kabuk.ses.bagla((ad, op) => {
      if (ad === '__sayim') { kademe = 0; return cal('bigwin_1', op); }
      if (ad === '__kademe') { kademe++; if (SO.kademe) SO.kademe(); return cal(kademe > 1 ? 'bigwin_3' : 'bigwin_2', op); }
      if (ad === '__bonusKart') return cal('sig_' + (SO.sonBonus || 'boil'), op);
      return cal(ad, op);
    }, { sayim: '__sayim', sayimBitti: 'count_end', kademe: '__kademe', maks: 'bigwin_max', bonusKart: '__bonusKart', toplamKart: 'total_screen', mystery: 'mystery_open', uyari: 'ui_error' });
  }

  root.Oyun = {
    MARKA, SLUG, AD, SURUM,
    baslat(o) { return root.Kabuk.baslat({ host: o.host, oyun: oyunNesnesi(o) }); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
