/* oyun.js — Mimic Overbite (AW21): the game object handed to the shell (Kabuk, ui-core API.md §2) and the wiring between
   shell, stage and sound.
     - modes, rules, feature panels, bonus cards: data the shell shows (it never reads a book)
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with two packs (the brand's interface sounds from the kit, then the game's own), bound to the
       stage hook (Sahne.sfx, through SahneOyun.sesKoprusu) and to the shell (Kabuk.ses, through SahneOyun.kabukSesi)
   Numbers shown to the player (RTP, max win, Mystery shares, crown odds, ladder, spins) come from the engine and from
   math/report.json through game/demo-pack.js, never typed by hand. */
(function (root) {
  'use strict';
  const E = root.Motor, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'aw';                    // the brand of game/ui/ (tools/kit-kur.js installs it; tools/checks.js compares the two)
  const SLUG = 'mimic-overbite', AD = 'Mimic Overbite', SURUM = '0.5.0';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? R[id].rtp.toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100, fmtX = v => Number(v).toLocaleString('en-US');
  const SYM = 'assets/sym/', BON = 'assets/bonus/';
  const RESIM = { L1: '10', L2: 'J', L3: 'Q', L4: 'K', L5: 'A', H4: 'goblet', H3: 'potion', H2: 'gem', H1: 'skull', W: 'wild', S: 'bonus' };
  const AD_SYM = { L1: '10', L2: 'J', L3: 'Q', L4: 'K', L5: 'A', H4: 'Ruby Goblet', H3: 'Emerald Potion', H2: 'Sapphire', H1: 'Crystal Skull' };
  const MY = (PK && PK.report && PK.report.mystery) || { kinds: E.T.mystery.kinds, shares: E.T.mystery.p };
  const pay = k => Math.round(MY.shares[MY.kinds.indexOf(k)] * 100);
  const FLOOR = E.T.mystery.floor / 100, FLOOR_SPINS = E.T.mystery.floorSpins;   // v0.5.0: Open Wide from the Mystery Chest, at least 300x
  const FS = E.T.fs, LAD = E.LADDER.map(v => '×' + v).join(', ');
  const tacOran = (() => { const w = E.T.crown.w, s = w.reduce((a, b) => a + b, 0); return E.T.crown.v.map((v, i) => '×' + v + ' ' + (Math.round(w[i] / s * 1000) / 10) + '%').join(' · '); })();
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], bolge: null, basla: false, ses: null, hata: null };

  // the pay table (hundredths of the bet; the kit turns them into amounts for the current bet), highest symbol first
  const aralik = k => { const f = E.T.sizeFrom; return k === f.length - 1 ? f[k] + '+' : (f[k + 1] - 1 > f[k] ? f[k] + '-' + (f[k + 1] - 1) : String(f[k])); };
  const odeme = E.REG.slice().reverse().map(id => ({ ad: AD_SYM[id], gorsel: SYM + RESIM[id] + '.webp', odemeler: Object.fromEntries(E.T.sizeFrom.map((f, k) => [aralik(k), E.T.pay[id][k]])) }));

  // the rules page; social (stake.us, v0.4.0, Engine Support 30 Nov): the same rules in the approved words (no pay / bet /
  // bought / cost / sale). The kit takes kurallar.social.{how, pay, feat} when social=true; tools/checks.js `social` scans all.
  function kurallar(so) {
    const w = (normal, social) => (so ? social : normal);
    return {
      how: [{ tip: 'metin', html: 'The board is the mouth of the chest: <b>7 columns and 6 rows</b>. <b>5 or more</b> of the same symbol touching side to side or up and down form a cluster and ' + w('pay', 'win') + '. All the clusters of a drop ' + w('pay', 'win') + ' together, then they are eaten and new symbols fall in (tumble) until no cluster is left. A cluster ' + w('pays', 'wins') + ' its table value times the <b>sum of the teeth</b> above the columns it touches. The <b>Wild</b> joins every cluster it touches and ' + w('pays', 'wins') + ' nothing on its own. Malfunction voids all ' + w('pays', 'wins') + ' and plays.' }],
      pay: [{ tip: 'odeme', semboller: odeme }],
      feat: [
        { tip: 'ozellik', gorsel: BON + 'ladder.webp', ad: 'The Teeth', html: 'Seven teeth hang over the seven columns. Each shows its column\'s multiplier: <b>' + LAD + '</b>. After the clusters of a drop ' + w('are paid', 'have won') + ', the chest bites: every column under a ' + w('paying', 'winning') + ' cluster climbs <b>one rung</b> (a column climbs at most once per drop). A tooth turns gold at ×10 and wears a crown from ×100. In the base game every tooth returns to ×1 before each spin.' },
        { tip: 'ozellik', gorsel: SYM + 'wild.webp', ad: 'Gold Denture Wild', html: 'The <b>Wild</b> stands for every ' + w('paying', 'winning') + ' symbol in a cluster. It never ' + w('pays', 'wins') + ' on its own and it is not a padlock.' },
        { tip: 'ozellik', gorsel: SYM + 'bonus.webp', ad: 'Padlocks', html: 'Padlocks land on the opening drop of a spin, one per column at most, and fall with the tumbles. <b>3</b> padlocks start Feeding Time, <b>4</b> start Gold Fillings, <b>5 or more</b> start the hidden Open Wide. In free spins 3 or more padlocks add <b>' + E.T.retrigger + ' spins</b> (' + E.T.maxSpins + ' free spins per bonus at most).' },
        { tip: 'ozellik', gorsel: BON + 'feeding.webp', ad: 'Feeding Time', html: '<b>' + FS.feed.spins + ' free spins</b>. The teeth start at ×' + FS.feed.start + ' and <b>never reset</b>: every bite of every free spin keeps them climbing one rung.' },
        { tip: 'ozellik', gorsel: BON + 'fillings.webp', ad: 'Gold Fillings', html: '<b>' + FS.gold.spins + ' free spins</b>. Every tooth starts gold at <b>×' + FS.gold.start + '</b>, the teeth never reset and every bite climbs <b>two rungs</b>.' },
        { tip: 'ozellik', gorsel: BON + 'openwide.webp', ad: 'Open Wide', html: 'A hidden bonus, ' + w('never for sale', 'never in the feature menu') + ': <b>5 or more padlocks</b> or the Mystery Chest. The jaw opens a <b>7th row</b>. <b>' + FS.open.spins + ' free spins</b>, the teeth start at <b>×' + FS.open.start + '</b>, never reset and climb <b>two rungs</b> per bite. Every retrigger opens the jaw one more row (8 rows at most); the board only grows between spins. <b>Open Wide from the Mystery Chest always ' + w('pays', 'wins') + ' at least ' + fmtX(FLOOR) + '× the ' + w('bet', 'play amount') + '</b> (the whole round): if its free spins run out below that, the chest is still hungry and extra spins follow one at a time until the round reaches ' + fmtX(FLOOR) + '× (if it were still below after ' + FLOOR_SPINS + ' extra spins, the difference would be added). Open Wide from padlocks in the base game or Extra Bait has no such minimum.' },
        { tip: 'ozellik', gorsel: BON + 'crown.webp', ad: 'Gold Crown', html: 'One spin. Before it, each of the seven teeth gets a gold crown on its own: ' + tacOran + '. The opening drop always has at least one cluster, so this spin always ' + w('pays', 'wins') + '. Bites climb one rung. Stays on until switched off.' },
        { tip: 'ozellik', gorsel: BON + 'mystery.webp', ad: 'Mystery Chest', html: 'One spin that shows the result on the board: <b>a padlock always lands in each of the first two columns</b>, the other columns turn slowly under tension, and <b>3, 4 or 5</b> padlocks start Feeding Time, Gold Fillings or Open Wide. The shares: <b>no bonus ' + pay('none') + '%</b> (a base game spin) · Feeding Time ' + pay('feed') + '% · Gold Fillings ' + pay('gold') + '% · <b>Open Wide ' + pay('open') + '%</b>. The spin ' + w('pays its own wins', 'keeps its own wins') + '. <b>Open Wide from the Mystery Chest always ' + w('pays', 'wins') + ' at least ' + fmtX(FLOOR) + '× the ' + w('bet', 'play amount') + '</b> in the whole round: below that, extra spins follow until it is reached. Stays on until switched off.' },
        { tip: 'ozellik', gorsel: BON + 'bait.webp', ad: 'Extra Bait', html: w('Costs 3× the bet per spin', 'Can be played for 3× the play amount per spin') + ': padlocks land more often and the bonus starts about <b>6 times as often</b>. Nothing else changes. Stays on until switched off.' },
        { tip: 'ozellik', gorsel: BON + 'ladder.webp', ad: w('Bought bonuses', 'Bonus features'), html: w('A bought Feeding Time or Gold Fillings', 'A Feeding Time or Gold Fillings from the feature menu') + ' opens with a regular base game spin that shows its padlocks (that spin ' + w('pays', 'keeps') + ' its own wins). The maximum win is <b>' + fmtX(maks) + '×</b> the ' + w('bet', 'play amount') + ' in every mode; the round ends when it is reached.' },
      ],
    };
  }

  function oyunNesnesi(o) {    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    return {
      ad: AD, surum: SURUM, marka, accent: '#c8352b', accentInk: '#fff', logo: 'assets/logo/logo.webp',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],
      modlar: [
        { id: 'base', tur: 'taban', ad: 'Base game', rtp: rtp('base'), maks },
        { id: 'ante', tur: 'acKapa', ad: 'Extra Bait', adSocial: 'Extra Bait', cumle: 'Padlocks land more often: the bonus comes about 6 times as often.', oynaklik: 2, amblem: BON + 'bait.webp', rtp: rtp('ante'), maks },
        { id: 'crown', tur: 'acKapa', ad: 'Gold Crown', cumle: 'One spin: every tooth starts as a gold crown x5 to x500 and a cluster always lands.', oynaklik: 4, amblem: BON + 'crown.webp', rtp: rtp('crown'), maks },
        { id: 'feed', tur: 'al', ad: 'Feeding Time', cumle: FS.feed.spins + ' free spins; the teeth never reset.', oynaklik: 3, amblem: BON + 'feeding.webp', rtp: rtp('feed'), maks },
        { id: 'gold', tur: 'al', ad: 'Gold Fillings', cumle: FS.gold.spins + ' free spins; the teeth start at x' + FS.gold.start + ' and climb two rungs per bite.', oynaklik: 4, amblem: BON + 'fillings.webp', rtp: rtp('gold'), maks },
        { id: 'mystery', tur: 'acKapa', ad: 'Mystery Chest', cumle: 'One spin, 2 padlocks always land first, the rest decide: no bonus ' + pay('none') + '%, Feeding Time ' + pay('feed') + '%, Gold Fillings ' + pay('gold') + '%, the hidden Open Wide ' + pay('open') + '%, always at least ' + fmtX(FLOOR) + 'x.', oynaklik: 5, amblem: BON + 'mystery.webp', rtp: rtp('mystery'), maks },
        { id: 'open', tur: 'gizli', ad: 'Open Wide' },
      ],
      bonuslar: {
        feed: { ad: 'Feeding Time', kural: 'The teeth never reset: every bite keeps them climbing.', gorsel: BON + 'feeding.webp', kart: BON + 'feeding.webp' },
        gold: { ad: 'Gold Fillings', kural: 'The teeth start at x' + FS.gold.start + ' and climb two rungs per bite.', gorsel: BON + 'fillings.webp', kart: BON + 'fillings.webp' },
        open: { ad: 'Open Wide', kural: 'The jaw opens a 7th row, the teeth start at x' + FS.open.start + ' and climb two rungs per bite. From the Mystery Chest: always at least ' + fmtX(FLOOR) + 'x.', gorsel: BON + 'openwide.webp', kart: BON + 'openwide.webp' },
        blank: { ad: 'No bonus', gorsel: BON + 'blank.webp', kart: BON + 'blank.webp' },
      },
      mystery: { mod: 'mystery', sonuclar: MY.kinds.map(k => (k === 'none' ? { id: 'blank', bos: true, pay: pay('none'), gorsel: BON + 'blank.webp' } : { id: k, pay: pay(k), ust: k === 'open' })) },
      paneller: [
        { gorsel: BON + 'ladder.webp', baslik: 'Overbite', metin: 'Every win is bitten: the teeth over it climb up to x500.' },
        { gorsel: BON + 'crown.webp', baslik: 'Tooth Sum', metin: 'A cluster pays times the teeth over its columns, added up.', metinSocial: 'A cluster wins times the teeth over its columns, added up.' },
        { gorsel: BON + 'openwide.webp', baslik: 'Win up to ' + fmtX(maks) + 'x', metin: 'Small cluster pays meet big tooth sums.', metinSocial: 'Small cluster wins meet big tooth sums.' },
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
      { sayim: 'sayim', kademe: 'kademe', maks: 'maks', bonusKart: 'bonusKart', toplamKart: 'toplamKart', mystery: 'mystery', uyari: 'ui_error', acilis: 'ui_stamp' });
  }

  root.Oyun = {
    MARKA, SLUG, AD, SURUM,
    baslat(o) { return root.Kabuk.baslat({ host: o.host, oyun: oyunNesnesi(o) }); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
