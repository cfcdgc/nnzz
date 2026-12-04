/* oyun.js — Medusa Statuary (AW31): the game object handed to the shell (Kabuk, ui-core API.md §2) and the wiring between
   shell, stage and sound.
     - modes, rules, feature panels, bonus cards: data the shell shows (it never reads a book)
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with two packs (the brand's interface sounds from the kit, then the game's own), bound to the
       stage hook (Sahne.sfx, through SahneOyun.sesKoprusu) and to the shell (Kabuk.ses, through SahneOyun.kabukSesi)
   Numbers shown to the player (RTP, max win, Mystery shares, ladder, respins, pay table) come from the engine and from
   math/report.json through game/demo-pack.js, never typed by hand. Mystery Stare shows no card (the owner, 28 Nov): its
   result is the number of Bonus medallions on the paid spin; hooks.mystery is never called. */
(function (root) {
  'use strict';
  const E = root.Motor, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'aw';                    // the brand of game/ui/ (tools/kit-kur.js installs it; tools/checks.js compares the two)
  const SLUG = 'medusa-statuary', AD = 'Medusa Statuary', SURUM = '0.2.0';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? R[id].rtp.toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100, fmtX = v => Number(v).toLocaleString('en-US');
  const SYM = 'assets/art/sym/', BON = 'assets/art/bonus/';
  const RESIM = { L1: 'ten', L2: 'j', L3: 'q', L4: 'k', L5: 'a', H4: 'grapes', H3: 'mirror', H2: 'lyre', H1: 'helmet', W: 'wild', S: 'bonus' };
  const AD_SYM = { L1: '10', L2: 'J', L3: 'Q', L4: 'K', L5: 'A', H4: 'Grapes', H3: 'Silver Mirror', H2: 'Golden Lyre', H1: 'Bronze Helmet' };
  const MY = (PK && PK.report && PK.report.mystery) || E.MYSTERY;
  const pay = k => Math.round(MY.p[MY.kinds.indexOf(k)] * 100);
  const B = E.T.bonus, LAD = E.LADDER.map(v => '×' + v).join(', ');
  const kat = (() => { const b = R.base && R.base.bonuses && R.base.bonuses.garden, h = R.hiss && R.hiss.bonuses && R.hiss.bonuses.garden; return b && h ? Math.round(b.oneIn / h.oneIn) : 5; })();
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], bolge: null, basla: false, ses: null, hata: null };

  // the pay table (hundredths of the bet; the kit turns them into amounts for the current bet), highest symbol first
  const odeme = E.RANK.map(id => ({ ad: AD_SYM[id], gorsel: SYM + RESIM[id] + '.webp', odemeler: { 6: E.T.pay[id][3], 5: E.T.pay[id][2], 4: E.T.pay[id][1], 3: E.T.pay[id][0] } }));

  // the rules page; social (stake.us): the same rules in the approved words (no pay / bet / buy / cost / sale). The kit takes
  // kurallar.social.{how, pay, feat} when social=true; tools/checks.js `social` scans all of it.
  function kurallar(so) {
    const w = (normal, social) => (so ? social : normal);
    return {
      how: [{ tip: 'metin', html: 'The board has <b>6 columns and 5 rows</b> and <b>11 lines</b>: the 5 rows (6 symbols each) and the 6 columns (5 symbols each). A line ' + w('pays', 'wins') + ' its best run of <b>3 to 6</b> of the same symbol side by side (a run can start anywhere on the line). A symbol can ' + w('pay', 'win') + ' in its row and in its column at the same time. The <b>Wild</b> stands in for every symbol; a run of Wilds alone ' + w('pays', 'wins') + ' as the Bronze Helmet. The Bonus medallion ' + w('pays', 'wins') + ' nothing and breaks a run. All the runs of a spin ' + w('pay', 'win') + ' together. Malfunction voids all ' + w('pays', 'wins') + ' and plays.' }],
      pay: [{ tip: 'odeme', semboller: odeme }],
      feat: [
        { tip: 'ozellik', gorsel: SYM + 'plinth.webp', ad: 'Turned to Stone', html: 'After the runs of a spin ' + w('are paid', 'have won') + ', Medusa looks: <b>one new symbol of every ' + w('paying', 'winning') + ' run turns to a stone statue</b> on a plinth with a multiplier (' + LAD + '). Statues stay where they are and the rest of the board spins again (a respin). A run ' + w('pays', 'wins') + ' only if it holds at least one new symbol; it ' + w('pays', 'wins') + ' its table value times the <b>sum of the plinths</b> of the statues in it (×1 without a statue). Every old statue in a ' + w('paying', 'winning') + ' run climbs <b>one rung</b> of the ladder. Respins go on as long as each makes a new statue; then the statues crumble and the round ends. A stone Wild is still a Wild.' },
        { tip: 'ozellik', gorsel: SYM + 'wild.webp', ad: 'Emerald Serpent Wild', html: 'The <b>Wild</b> stands in for every symbol in a run. Wilds alone ' + w('pay', 'win') + ' as the Bronze Helmet.' },
        { tip: 'ozellik', gorsel: SYM + 'bonus.webp', ad: 'Bonus Medallions', html: 'Medallions land on the opening spin only, one per column at most, and stay put during its respins. <b>3</b> start Stone Garden, <b>4</b> start Gorgon Glare, <b>5 or 6</b> start the hidden Unveiled. When 2 are on the board the reels still turning slow down.' },
        { tip: 'ozellik', gorsel: BON + 'stone_garden.webp', ad: 'Stone Garden', html: 'Hold and respin. It opens with <b>' + B.garden.startWilds + ' stone Wilds</b> with plinths in two different columns. The counter starts at <b>' + B.garden.respins + ' respins</b>, drops by one each respin and goes back to ' + B.garden.respins + ' every time a new statue is made. Statues stay for the whole bonus. It ends when the counter runs out or no cell is left to spin.' },
        { tip: 'ozellik', gorsel: BON + 'gorgon_glare.webp', ad: 'Gorgon Glare', html: 'Hold and respin like Stone Garden, but it opens with <b>a whole column of stone Wilds</b> (one of the columns 2 to 5) with plinths. Counter <b>' + B.glare.respins + ' respins</b>, back to ' + B.glare.respins + ' on every new statue.' },
        { tip: 'ozellik', gorsel: BON + 'unveiled.webp', ad: 'Unveiled', html: 'A hidden bonus, ' + w('never for sale', 'never in the feature menu') + ': <b>5 or 6 medallions</b> or Mystery Stare. The middle row opens as <b>6 stone Wilds</b>, the counter is <b>' + B.unveiled.respins + ' respins</b>, statues climb <b>two rungs</b>, and Unveiled always ' + w('pays', 'wins') + ' at least <b>' + fmtX(B.unveiled.floor / 100) + '×</b> the ' + w('bet', 'play amount') + ' (a total under it is topped up at the end).' },
        { tip: 'ozellik', gorsel: BON + 'one_glance.webp', ad: 'One Glance', html: 'One spin at ' + E.MODES.glance.cost + '× the ' + w('bet', 'play amount') + ': Medusa\'s glance turns <b>a whole row (row 2, 3 or 4) into Wilds</b>, so the spin always ' + w('pays', 'wins') + '. Its respins follow the base game rules (no medallions). Stays on until switched off.' },
        { tip: 'ozellik', gorsel: BON + 'mystery_stare.webp', ad: 'Mystery Stare', html: 'One spin at ' + E.MODES.mystery.cost + '× the ' + w('bet', 'play amount') + ' that shows its result on the board: the medallions land column by column: <b>reels 1 and 2 always show one medallion each</b>, then the reels still turning slow down, and <b>3, 4 or 5</b> start Stone Garden, Gorgon Glare or Unveiled. The shares: <b>no bonus ' + pay('none') + '%</b> (exactly the 2 medallions of reels 1 and 2) · Stone Garden ' + pay('garden') + '% · Gorgon Glare ' + pay('glare') + '% · <b>Unveiled ' + pay('unveiled') + '%</b>. The spin ' + w('pays its own wins', 'keeps its own wins') + '. Stays on until switched off.' },
        { tip: 'ozellik', gorsel: SYM + 'bonus.webp', ad: 'Hiss', html: w('Costs ' + E.MODES.hiss.cost + '× the bet per spin', 'Can be played for ' + E.MODES.hiss.cost + '× the play amount per spin') + ': medallions land more often and the bonus starts about <b>' + kat + ' times as often</b>. Nothing else changes. Stays on until switched off.' },
        { tip: 'ozellik', gorsel: SYM + 'plinth.webp', ad: w('Bought bonuses', 'Bonus features'), html: w('A bought Stone Garden or Gorgon Glare', 'A Stone Garden or Gorgon Glare from the feature menu') + ' opens with a regular base game spin that shows its medallions (that spin ' + w('pays', 'keeps') + ' its own wins). The maximum win is <b>' + fmtX(maks) + '×</b> the ' + w('bet', 'play amount') + ' in every mode; the round ends when it is reached.' },
      ],
    };
  }

  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    return {
      ad: AD, surum: SURUM, marka, accent: '#4b2160', accentInk: '#fff', logo: 'assets/art/logo.webp',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],
      modlar: [
        { id: 'base', tur: 'taban', ad: 'Base game', rtp: rtp('base'), maks },
        { id: 'hiss', tur: 'acKapa', ad: 'Hiss', adSocial: 'Hiss', cumle: 'Bonus medallions land more often: the bonus comes about ' + kat + ' times as often.', oynaklik: 2, amblem: SYM + 'bonus.webp', rtp: rtp('hiss'), maks },
        { id: 'glance', tur: 'acKapa', ad: 'One Glance', cumle: 'One spin: Medusa turns a whole row into Wilds, so it always lands a win.', oynaklik: 3, amblem: BON + 'one_glance.webp', rtp: rtp('glance'), maks },
        { id: 'garden', tur: 'al', ad: 'Stone Garden', cumle: 'Hold and respin, opens with ' + B.garden.startWilds + ' stone Wilds; ' + B.garden.respins + ' respins, back to ' + B.garden.respins + ' on every new statue.', oynaklik: 3, amblem: BON + 'stone_garden.webp', rtp: rtp('garden'), maks },
        { id: 'glare', tur: 'al', ad: 'Gorgon Glare', cumle: 'Hold and respin, opens with a whole column of stone Wilds; ' + B.glare.respins + ' respins.', oynaklik: 4, amblem: BON + 'gorgon_glare.webp', rtp: rtp('glare'), maks },
        { id: 'mystery', tur: 'acKapa', ad: 'Mystery Stare', cumle: 'One spin, its medallions decide: no bonus ' + pay('none') + '%, Stone Garden ' + pay('garden') + '%, Gorgon Glare ' + pay('glare') + '%, the hidden Unveiled ' + pay('unveiled') + '%.', oynaklik: 5, amblem: BON + 'mystery_stare.webp', rtp: rtp('mystery'), maks },
        { id: 'unveiled', tur: 'gizli', ad: 'Unveiled' },
      ],
      bonuslar: {
        garden: { ad: 'Stone Garden', kural: 'Two stone Wilds to start. Every new statue resets the respins.', gorsel: BON + 'stone_garden.webp', kart: BON + 'stone_garden.webp' },
        glare: { ad: 'Gorgon Glare', kural: 'A whole column of stone Wilds to start. Every new statue resets the respins.', gorsel: BON + 'gorgon_glare.webp', kart: BON + 'gorgon_glare.webp' },
        unveiled: { ad: 'Unveiled', kural: 'The middle row turns to stone Wilds and statues climb two rungs. At least ' + fmtX(B.unveiled.floor / 100) + 'x.', kuralSocial: 'The middle row turns to stone Wilds and statues climb two rungs. At least ' + fmtX(B.unveiled.floor / 100) + 'x.', gorsel: BON + 'unveiled.webp', kart: BON + 'unveiled.webp' },
      },
      paneller: [
        { gorsel: SYM + 'plinth.webp', baslik: 'Turned to Stone', metin: 'Every win leaves a statue that stays while you respin.', metinSocial: 'Every win leaves a statue that stays while you respin.' },
        { gorsel: BON + 'petrify_burst.webp', baslik: 'Plinths to x1000', metin: 'Statues climb a rung each time their line pays again.', metinSocial: 'Statues climb a rung each time their line wins again.' },
        { gorsel: BON + 'unveiled.webp', baslik: 'Win up to ' + fmtX(maks) + 'x', metin: 'Small symbol wins meet big plinth sums.', metinSocial: 'Small symbol wins meet big plinth sums.' },
      ],
      kurallar: Object.assign(kurallar(false), { social: kurallar(true) }),
      metin: { en: {}, tr: {} },
      esikler: SO.esikler,

      // ---- stage bridge ----
      async yukle(ilerleme) {
        sesKur(o.ui);
        await SO.yukle({ host: o.sahne, marka, ui: o.ui }, ilerleme);
        SO.para = yuzdeBirlik => { const k = root.Kabuk.son, d = k.durum(); return k.ui.para(root.AW.money.payout(d.bet, yuzdeBirlik), { win: true }); };
      },
      yerlestir(bolge) { kayit.bolge = bolge; SO.yerlestir(bolge); },
      basla() { kayit.basla = true; if (root.Ses) { root.Ses.kilitAc(); root.Ses.muzik('base'); } SO.basla(); },
      async playRound(round, hooks, ctx) {
        kayit.rounds.push({ id: round.id, mode: round.mode, amount: round.amount, pm: round.payoutMultiplier, ctx: Object.assign({}, ctx) });
        const h = {}; for (const k of Object.keys(hooks)) h[k] = a => { kayit.kanca.push(k); kayit.son[k] = a || null; return hooks[k](a); };
        if (Q.get('patla') === '1') throw new Error('the stage broke on purpose (test switch)');
        try { await SO.oynat(round, h, ctx); } catch (e) { kayit.hata = String(e && e.stack || e); throw e; }
      },
      // ui-core 0.3.1: the game's own bonus intro scene (sahne-oyun.js §6) instead of the kit's card, and the way onto the board
      bonusGiris(ctx) { kayit.giris = (kayit.giris || []).concat([{ kind: ctx.kind, spins: ctx.spins, hizli: !!ctx.hizli, sosyal: !!ctx.sosyal }]);
        // audit 2 Dec night (red 8): a base-game toast ("Mystery Stare on: ...") does not stay over the bonus's own scene
        try { const k = root.Kabuk && root.Kabuk.son; if (k && k.ui && k.ui.toast) k.ui.toast(''); } catch (e) { /* */ }
        return SO.bonusGiris(ctx); },
      bonusGirisBitti(o) { return SO.bonusGirisBitti(o); },
      // ui-core 0.3.3: the bonus total is the game's own scene too (sahne-oyun.js §7); the kit writes the amount over it
      sayimSahnesi(tur, ctx) { kayit.toplam = (kayit.toplam || []).concat([{ tur, kind: ctx && ctx.kind, capped: !!(ctx && ctx.capped), hizli: !!(ctx && ctx.hizli), otomatik: !!(ctx && ctx.otomatik) }]);
        try { const k = root.Kabuk && root.Kabuk.son; if (k && k.ui && k.ui.toast) k.ui.toast(''); } catch (e) { /* */ }
        return SO.sayimSahnesi(tur, ctx); },
      sayimSahnesiBitti(tur, o) { return SO.sayimSahnesiBitti(tur, o); },
      slam() { kayit.slam++; SO.slam(); },
      skip() { kayit.skip++; SO.skip(); },
      hiz(carpan, durum, quick) { kayit.hiz.push([carpan, durum, !!quick]); SO.hiz(carpan, durum, quick); },
      bosta(durum) { kayit.bosta.push(durum); SO.bosta(durum); },
      sesAyar(a) { kayit.ses = a; if (root.Ses) { root.Ses.sessiz(!!a.muted); root.Ses.seviye({ sfx: a.sfx, music: a.music }); } },
    };
  }

  // ---- sound: the brand's interface pack (from the kit, never changed) + the game's own pack; one engine for stage and shell
  function sesKur(ui) {
    const Ses = root.Ses; if (!Ses) return;
    Ses.kur({ packs: [{ base: ui + 'ses/' }, { base: 'assets/ses/' }], key: SLUG });
    root.Sahne.sfx.bagla((ad, op) => root.SahneOyun.sesKoprusu(ad, op));
    root.Kabuk.ses.bagla((ad, op) => root.SahneOyun.kabukSesi(ad, op),
      { sayim: 'sayim', kademe: 'kademe', maks: 'maks', bonusKart: 'bonusKart', toplamKart: 'toplamKart', uyari: 'ui_error', acilis: 'ui_stamp' });
  }

  root.Oyun = {
    MARKA, SLUG, AD, SURUM,
    baslat(o) { return root.Kabuk.baslat({ host: o.host, oyun: oyunNesnesi(o) }); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
