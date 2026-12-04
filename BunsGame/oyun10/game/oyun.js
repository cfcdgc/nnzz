/* oyun.js — Octopus Underhand (BunsGame): the game object handed to the shell (Kabuk, ui-core API.md §2) and the wiring
   between shell, stage and sound. Shape copied from kits/sablon-oyun; the content is this game's.
     - modes, rules, feature panels, bonus cards: data the shell shows (it never reads a book)
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with two packs (BunsGame interface sounds from the kit, then the game's own pack), bound to the stage
       hook (Sahne.sfx, filtered by SahneOyun.sesSuz) and to the shell (Kabuk.ses)
   Numbers shown to the player (RTP, max win, ace shares, Mystery shares) come from math/report.json (game/demo-pack.js) and
   from the engine's own tables, never typed by hand. Every text a player can read has a social twin written by hand
   (kits/ui-core/metin.js RESTRICTED: no bet / pay / paid / cost / buy / cash ...); tools/checks.js 'sosyal' scans it. */
(function (root) {
  'use strict';
  const E = root.Motor, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'buns';                  // the brand of game/ui/ (tools/kit-kur.js installs it; tools/checks.js compares)
  const SLUG = 'octopus-underhand', AD = 'Octopus Underhand', SURUM = '0.2.0';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? Number(R[id].rtp).toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100;
  const ART = 'assets/art/', SYM = ART + 'sym/', BON = ART + 'bonus/';
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], bolge: null, basla: false, ses: null, hata: null };

  // ace multiplier tables straight from the engine (the shares the rules print are the engine's weights)
  const pay = (tab, i) => { const w = E.T.valueW[tab], t = w.reduce((a, b) => a + b, 0); return (100 * w[i] / t); };
  const yuzde = p => (p >= 1 ? p.toFixed(p % 1 ? 1 : 0) : p >= 0.1 ? p.toFixed(2) : p.toFixed(3)).replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');
  const tablo = tab => E.T.values.map((v, i) => ({ v, p: pay(tab, i) })).filter(x => x.p > 0)
    .map(x => '×' + x.v + ' <b>' + yuzde(x.p) + '%</b>').join(' · ');
  const tavan = tab => { const w = E.T.valueW[tab]; let i = w.length - 1; while (i > 0 && !w[i]) i--; return E.T.values[i]; };
  const slipPay = (tab, k) => { const w = E.T.slip[tab], t = w.reduce((a, b) => a + b, 0); return yuzde(100 * w[k] / t); };
  const MY = E.T.mystery.p.map(p => Math.round(p * 100));            // [river, arms, stacked] shares of the Mystery Deck
  const N = E.T.need, SP = E.T.spins, FLOOR = E.T.floor / 100;
  // how much more often Marked Cards opens Riverboat Night, from the published report (not typed)
  const sik = (() => { try { const a = R.base.bonuses.river.oneIn, b = R.ante.bonuses.river.oneIn; return Math.round(a / b); } catch (e) { return 0; } })();
  const ikiz = (o, alanlar) => { for (const [k, v] of Object.entries(alanlar)) o[k + 'Social'] = v; return o; };
  const ADLAR = { T: 'Ten', J: 'Jack', Q: 'Queen', K: 'King', A: 'Ace', C: 'Chip Tower', G: 'Silver Derringer', R: 'Cash Roll', P: 'Pearl Clam' };
  const ADLAR_SOC = Object.assign({}, ADLAR, { R: 'Banknote Roll' });
  const GORSEL = { T: '10', J: 'J', Q: 'Q', K: 'K', A: 'A', C: 'chips', G: 'pistol', R: 'cash', P: 'clam' };

  const ANTE_C = 'Marked dice turn up more often: Riverboat Night starts about ' + sik + ' times as often.';
  const UP_C = 'One spin: reels 2 and 3 fill with aces from ×2 to ×' + tavan('up') + ', so all 25 lines win.';
  const RIV_C = SP.river + ' free spins. Every ace the octopus slips stays on the table until the bonus ends.';
  const ARM_C = SP.arms + ' free spins. All eight arms slip an ace on every spin: 8 aces a spin.';
  const MYS_C = 'Always a bonus: count the dice that land. ' + N[0] + ' Riverboat Night (' + MY[0] + '%), ' + N[1] + ' All Eight Arms (' + MY[1] + '%), ' + N[2] + ' the hidden Stacked Deck (' + MY[2] + '%).';

  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    return {
      ad: AD, surum: SURUM, marka, accent: '#f0693f', accentInk: '#1b0d08', logo: ART + 'logo/logo.webp',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.4, 1, 2, 4, 10, 20, 50, 100],

      modlar: [
        { id: 'base', tur: 'taban', ad: 'Base game', rtp: rtp('base'), maks },
        ikiz({ id: 'ante', tur: 'acKapa', ad: 'Marked Cards', cumle: ANTE_C, oynaklik: 2, amblem: SYM + 'BONUS.webp', rtp: rtp('ante'), maks },
          { ad: 'Marked Cards', cumle: ANTE_C }),
        ikiz({ id: 'aceup', tur: 'acKapa', ad: 'Ace Up', cumle: UP_C, oynaklik: 3, amblem: BON + 'ace_up.webp', rtp: rtp('aceup'), maks },
          { ad: 'Ace Up', cumle: UP_C }),
        ikiz({ id: 'river', tur: 'al', ad: 'Riverboat Night', cumle: RIV_C, oynaklik: 3, amblem: BON + 'riverboat_night.webp', rtp: rtp('river'), maks },
          { ad: 'Riverboat Night', cumle: RIV_C }),
        ikiz({ id: 'arms', tur: 'al', ad: 'All Eight Arms', cumle: ARM_C, oynaklik: 4, amblem: BON + 'all_eight_arms.webp', rtp: rtp('arms'), maks },
          { ad: 'All Eight Arms', cumle: ARM_C }),
        ikiz({ id: 'mystery', tur: 'acKapa', ad: 'Mystery Deck', cumle: MYS_C, oynaklik: 5, amblem: SYM + 'back.webp', rtp: rtp('mystery'), maks },
          { ad: 'Mystery Deck', cumle: MYS_C }),
        ikiz({ id: 'stacked', tur: 'gizli', ad: 'Stacked Deck' }, { ad: 'Stacked Deck' }),
      ],
      bonuslar: {
        river: ikiz({ ad: 'Riverboat Night', kural: 'Every ace stays on the table with its multiplier until the bonus ends.', gorsel: BON + 'riverboat_night.webp', kart: BON + 'riverboat_night.webp' },
          { ad: 'Riverboat Night', kural: 'Every ace stays on the table with its multiplier until the bonus ends.' }),
        arms: ikiz({ ad: 'All Eight Arms', kural: 'All eight arms slip an ace on every spin: 8 new aces a spin.', gorsel: BON + 'all_eight_arms.webp', kart: BON + 'all_eight_arms.webp' },
          { ad: 'All Eight Arms', kural: 'All eight arms slip an ace on every spin: 8 new aces a spin.' }),
        stacked: ikiz({ ad: 'Stacked Deck', kural: 'Reels 2 and 3 open full of aces and every ace stays. A new ace doubles the aces next to it.', gorsel: BON + 'stacked_deck.webp', kart: BON + 'stacked_deck.webp' },
          { ad: 'Stacked Deck', kural: 'Reels 2 and 3 open full of aces and every ace stays. A new ace doubles the aces next to it.' }),
      },
      mystery: { mod: 'mystery', sonuclar: [{ id: 'river', pay: MY[0] }, { id: 'arms', pay: MY[1] }, { id: 'stacked', pay: MY[2], ust: true }] },
      paneller: [
        ikiz({ gorsel: SYM + 'WILD.webp', baslik: 'Aces up the sleeve', metin: 'Every spin the octopus may slip up to 3 WILD aces from ×2 to ×' + tavan('base') + '.' },
          { baslik: 'Aces up the sleeve', metin: 'Every spin the octopus may slip up to 3 WILD aces from ×2 to ×' + tavan('base') + '.' }),
        ikiz({ gorsel: BON + 'riverboat_night.webp', baslik: 'Three bonuses', metin: 'Sticky aces, eight arms at once and a hidden Stacked Deck.' },
          { baslik: 'Three bonuses', metin: 'Sticky aces, eight arms at once and a hidden Stacked Deck.' }),
        ikiz({ gorsel: BON + 'stacked_deck.webp', baslik: 'Win up to ' + maks.toLocaleString('en-US') + '×', metin: 'Aces on one line multiply each other.' },
          { baslik: 'Win up to ' + maks.toLocaleString('en-US') + '×', metin: 'Aces on one line multiply each other.' }),
      ],
      // the rules: oyun.kurallar({ social }) -> the social twin of every sentence when social is true
      kurallar: ({ social } = {}) => kurallar(!!social),
      metin: { en: {}, tr: {} },
      esikler: SO.esikler,

      // ---- stage bridge ----
      async yukle(ilerleme) {
        sesKur(o.ui);
        await SO.yukle({ host: o.sahne, marka }, ilerleme);
        SO.para = yuzdeBirlik => { const k = root.Kabuk.son, d = k.durum(); return k.ui.para(root.AW.money.payout(d.bet, yuzdeBirlik), { win: true }).replace(/[^0-9.,]/g, ''); };
      },
      yerlestir(bolge) { kayit.bolge = bolge; SO.yerlestir(bolge); },
      basla() { kayit.basla = true; if (root.Ses) { root.Ses.kilitAc(); root.Ses.muzik('base'); root.Ses.ortam('amb_river'); } },
      async playRound(round, hooks, ctx) {
        kayit.rounds.push({ id: round.id, mode: round.mode, amount: round.amount, pm: round.payoutMultiplier, ctx: Object.assign({}, ctx) });
        const h = {}; for (const k of Object.keys(hooks)) h[k] = a => { kayit.kanca.push(k); kayit.son[k] = a || null; return hooks[k](a); };
        if (Q.get('patla') === '1') throw new Error('the stage broke on purpose (test switch)');
        try { await SO.oynat(round, h, ctx); } catch (e) { kayit.hata = String(e && e.stack || e); throw e; }
      },
      // ui-core 0.3.1: the game's own bonus intro scene (sahne-oyun.js §5); the kit keeps only the tap layer, the hint and the count
      bonusGiris(ctx) { kayit.giris = (kayit.giris || []).concat([{ kind: ctx.kind, spins: ctx.spins, hizli: !!ctx.hizli, sosyal: !!ctx.sosyal }]); return SO.bonusGiris(ctx); },
      bonusGirisBitti(o) { return SO.bonusGirisBitti(o); },
      sayimSahnesi(tur, ctx) { kayit.toplam = (kayit.toplam || []).concat([{ tur, kind: ctx && ctx.kind, hizli: !!(ctx && ctx.hizli), capped: !!(ctx && ctx.capped) }]); return SO.sayimSahnesi(tur, ctx); },
      sayimSahnesiBitti(tur, o) { return SO.sayimSahnesiBitti(tur, o); },
      slam() { kayit.slam++; SO.slam(); },
      skip() { kayit.skip++; SO.skip(); },
      hiz(carpan, durum, quick) { kayit.hiz.push([carpan, durum, !!quick]); SO.hiz(carpan, durum, quick); },
      bosta(durum) { kayit.bosta.push(durum); SO.bosta(durum); },
      sesAyar(a) { kayit.ses = a; if (root.Ses) { root.Ses.sessiz(!!a.muted); root.Ses.seviye({ sfx: a.sfx, music: a.music }); } },
    };
  }

  function kurallar(soc) {
    const S = (n, z) => (soc ? z : n), AD_ = soc ? ADLAR_SOC : ADLAR;
    const odeme = E.REG.slice().reverse().map(id => ({ ad: AD_[id], gorsel: SYM + GORSEL[id] + '.webp',
      odemeler: { 7: E.T.pay[id][4], 6: E.T.pay[id][3], 5: E.T.pay[id][2], 4: E.T.pay[id][1], 3: E.T.pay[id][0] } }));
    const MRTP = ['base', 'ante', 'aceup', 'river', 'arms', 'mystery'].map(m => (E.MODES[m] ? E.MODES[m].label : m) + ' ' + rtp(m)).join(' · ');
    const C = E.T.cost;
    return {
      how: [
        { tip: 'metin', html: 'The table has <b>7 reels and 5 rows</b> with <b>25 fixed lines</b>. A line wins with <b>3 or more</b> of the same symbol on adjacent reels, starting from the leftmost reel. ' + S('Line wins are multiples of the total bet; all line wins of a spin are added.', 'Line wins are multiples of the total play; all line wins of a spin are added.') + ' The card <b>A</b> on a lacquered chip is a regular symbol; the WILD is the playing-card ace with a ×N badge.' },
        { tip: 'metin', html: '<b>The underhand (every spin, every mode).</b> After the reels land, the octopus dealer slides <b>0 to 3 aces</b> out of his sleeve onto free cells of <b>reels 2 to 6</b> (never on a BONUS die). In the base game: no ace ' + slipPay('base', 0) + '%, one ' + slipPay('base', 1) + '%, two ' + slipPay('base', 2) + '%, three ' + slipPay('base', 3) + '% of spins. Every ace is a <b>WILD</b> for all symbols except the BONUS die and carries a multiplier. ' + S('A winning line is paid × the <b>product</b> of the aces in its winning run (two ×5 aces on one line = ×25); a line without an ace pays ×1.', 'A winning line is multiplied by the <b>product</b> of the aces in its winning run (two ×5 aces on one line = ×25); a line without an ace wins ×1.') + ' How many aces, where and how big are drawn <b>independently of the symbols</b>: a big ace is as likely on a losing spin as on a winning one.' },
        { tip: 'metin', html: 'Ace multipliers in the base game and Marked Cards: ' + tablo('base') + '.' },
        { tip: 'metin', html: 'Maximum win: <b>' + maks.toLocaleString('en-US') + S('× the bet</b> per round; when it is reached the round ends and pays the maximum.', '× the play amount</b> per round; when it is reached the round ends with the maximum win.') + ' RTP by mode: ' + MRTP + '.' },
      ],
      pay: [{ tip: 'odeme', semboller: odeme }],
      feat: [
        { tip: 'ozellik', gorsel: SYM + 'WILD.webp', ad: 'WILD ace', html: 'Aces come only from the octopus\'s sleeve: there is no WILD on the reels. ' + S('Each ace shows its multiplier; aces on the same winning run multiply each other. The ace has no pay of its own.', 'Each ace shows its multiplier; aces on the same winning run multiply each other. The ace has no win of its own.') },
        { tip: 'ozellik', gorsel: SYM + 'BONUS.webp', ad: 'BONUS dice', html: 'At most one BONUS die per reel, counted anywhere; dice break lines. <b>' + N[0] + ' dice</b> start Riverboat Night, <b>' + N[1] + '</b> start All Eight Arms, <b>' + N[2] + ' or more</b> start the hidden <b>Stacked Deck</b>. In every bonus, 3 or more dice on a free spin add <b>' + E.T.add + ' spins</b> (' + E.T.maxSpins + ' spins at most).' },
        { tip: 'ozellik', gorsel: BON + 'riverboat_night.webp', ad: 'Riverboat Night', html: '<b>' + SP.river + ' free spins.</b> Each free spin the sleeve slides 0 or 1 ace (one ace on ' + slipPay('river', 1) + '% of spins). <b>Every ace stays</b> on its cell with its multiplier until the bonus ends, so later lines can cross several of them. Ace multipliers: ' + tablo('river') + '.' },
        { tip: 'ozellik', gorsel: BON + 'all_eight_arms.webp', ad: 'All Eight Arms', html: '<b>' + SP.arms + ' free spins.</b> Every free spin <b>all eight arms</b> slide an ace: 8 new aces on reels 2 to 6, cleared after the spin. Ace multipliers: ' + tablo('arms') + '.' },
        { tip: 'ozellik', gorsel: BON + 'stacked_deck.webp', ad: 'Stacked Deck (hidden)', html: S('Cannot be bought: only <b>' + N[2] + ' BONUS dice</b> or the Mystery Deck start it.', 'Not in the feature menu: only <b>' + N[2] + ' BONUS dice</b> or the Mystery Deck start it.') + ' <b>' + SP.stacked + ' free spins</b>; reels 2 and 3 open <b>full of ×2 aces</b> and every ace stays. Each free spin the sleeve slides 0 or 1 new ×2 ace (one ace on ' + slipPay('stacked', 1) + '% of spins); every new ace <b>doubles</b> each ace next to it (up, down, left, right), up to ×' + E.T.aceTop + '. ' + S('Stacked Deck always pays at least <b>' + FLOOR + '×</b> the bet (the Mystery Deck price); a shortfall is made up at the end and shown.', 'Stacked Deck always wins at least <b>' + FLOOR + '×</b> the play amount (the Mystery Deck price); a shortfall is made up at the end and shown.') },
        { tip: 'ozellik', gorsel: BON + 'ace_up.webp', ad: 'Ace Up', html: S('One spin at ' + C.aceup + '× the bet.', 'One spin for ' + C.aceup + '× the play amount.') + ' Reels 2 and 3 are <b>full of aces</b> (10 aces), so <b>all 25 lines win</b> and every line is multiplied by the two aces it crosses. No BONUS dice land. Ace multipliers: ' + tablo('up') + '.' },
        { tip: 'ozellik', gorsel: SYM + 'back.webp', ad: 'Mystery Deck', html: S('Costs ' + C.mystery + '× the bet', 'Can be played for ' + C.mystery + '× the play amount') + ' and always opens a bonus: Riverboat Night <b>' + MY[0] + '%</b>, All Eight Arms <b>' + MY[1] + '%</b>, Stacked Deck <b>' + MY[2] + '%</b> (these are the published shares). Reels stop one by one; once two dice are on the table the remaining reels slow down. <b>The number of dice that land is the outcome</b>: ' + N[0] + ' Riverboat Night, ' + N[1] + ' All Eight Arms, ' + N[2] + ' Stacked Deck.' },
        { tip: 'ozellik', gorsel: SYM + 'BONUS.webp', ad: 'Marked Cards', html: S('Costs ' + C.ante + '× the bet per spin', 'Can be played for ' + C.ante + '× the play amount per spin') + ' and stays on until switched off. BONUS dice land more often; the rules of the spin do not change.' },
        { tip: 'metin', html: S('Bought bonuses and the Mystery Deck first play an opening spin where the dice land; the sleeve works on it as in the base game and its win is part of the round.', 'Bonuses from the feature menu and the Mystery Deck first play an opening spin where the dice land; the sleeve works on it as in the base game and its win is part of the round.') + ' Ace Up, Marked Cards and the Mystery Deck stay on after the first confirmation until you switch them off. <b>Skip</b> jumps to the bonus total without playing the rest; ' + S('the payout is the same.', 'the total win is the same.') },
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
      if (/^bigwin_/.test(ad)) SO.kutlamaKademe(ad);
      if (ad === 'count_end') op = Object.assign({}, op, { tier: { big: 2, mega: 3, epic: 4, max: 4 }[op && op.tier] || 2 });
      return Ses.cal(ad, Object.assign({}, op, ad === 'bigwin_1' ? { tier: 2 } : ad === 'bigwin_2' ? { tier: 3 } : /bigwin_(3|max)/.test(ad) ? { tier: 4 } : null));
    }, { sayim: 'bigwin_1', sayimBitti: 'count_end', kademe: 'bigwin_kademe', maks: 'bigwin_max', bonusKart: 'bonus_card', toplamKart: 'total_card', mystery: 'bonus_card', uyari: 'ui_error', acilis: 'ui_stamp' });
  }

  root.Oyun = {
    MARKA, SLUG, AD, SURUM,
    baslat(o) { return root.Kabuk.baslat({ host: o.host, oyun: oyunNesnesi(o) }); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
