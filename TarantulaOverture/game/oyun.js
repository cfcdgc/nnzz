/* oyun.js — Tarantula Overture (AW44): the game object handed to the shell (Kabuk, ui-core API.md §2) and the wiring between
   shell, stage and sound.
     - modes, rules, the living intro (ui-core 0.4.0 giris), bonus cards: data the shell shows (it never reads a book)
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with two packs (the brand's interface sounds from the kit, then the game's own), bound to the
       stage hook (Sahne.sfx, through SahneOyun.sesKoprusu) and to the shell (Kabuk.ses, through SahneOyun.kabukSesi)
   Numbers shown to the player (RTP, max win, Mystery shares, drop values, spins, the Opening Night floor) come from the engine
   and from math/report.json through game/demo-pack.js, never typed by hand. */
(function (root) {
  'use strict';
  const E = root.Motor, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'aw';                    // the brand of game/ui/ (tools/kit-kur.js installs it; tools/checks.js compares the two)
  const SLUG = 'tarantula-overture', AD = 'Tarantula Overture', SURUM = '1.0.0';
  const REP = (PK && PK.report) || {}, R = REP.modes || {};
  const rtp = id => (R[id] ? R[id].rtp.toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100, fmtX = v => Number(v).toLocaleString('en-US');
  const SYM = 'assets/art/sym/', BON = 'assets/art/bonus/', GIR = 'assets/art/giris/';
  const AD_SYM = { L1: '10', L2: 'J', L3: 'Q', L4: 'K', L5: 'A', H5: 'Lorgnette', H4: 'Red Rose', H3: 'Poison Vial', H2: 'Opera Mask', H1: 'Chandelier' };
  const MY = REP.mystery || { kinds: E.T.mystery.kinds, shares: E.T.mystery.p };
  const pay = k => Math.round(MY.shares[MY.kinds.indexOf(k)] * 100);
  const FS = E.T.fs, DR = E.T.drops, KN = E.MODES, KIND = E.KINDS;
  const FLOOR = FS.hidden.floor / 100;
  const xs = a => a.map(v => '×' + v).join(', ').replace(/, (×[\d,]+)$/, ' or $1');
  const isim = id => (KN[id] && KN[id].label) || KIND[id] || id;
  // Silk Thread: how many times as often a bonus starts (the published tables: 1 - the share of rounds with no bonus)
  const bonusPay = id => { const L = R[id] && R[id].layers; const n = L && L.find(l => l.ad === 'none'); return n ? 1 - n.probability : 0; };
  const ANTE_KAT = bonusPay('base') ? Math.round(bonusPay('ante') / bonusPay('base')) : 6;
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], bolge: null, basla: false, ses: null, hata: null };

  // the pay table (hundredths of the bet; the kit turns them into amounts for the current bet), highest symbol first.
  // The keys are the furthest column the silk path reaches (4, 5, 6 or 7).
  const odeme = E.REG.slice().reverse().map(id => ({ ad: AD_SYM[id], gorsel: SYM + id + '.webp', odemeler: { 7: E.T.pay[id][3], 6: E.T.pay[id][2], 5: E.T.pay[id][1], 4: E.T.pay[id][0] } }));

  /* an example silk path, drawn as an SVG picture: the 7 x 6 web, a path of chandeliers from column 1 that reaches column 6
     (up, down and sideways), a drop on a knot that touches 2 of the path's cells (it joins) and one that touches 1 (it does not) */
  function yolResmi() {
    const cw = 34, W = 7 * cw + 20, H = 6 * cw + 34, x0 = 10, y0 = 10;
    const yol = [[0, 3], [1, 3], [1, 2], [2, 2], [3, 2], [3, 3], [4, 3], [5, 3]], set = new Set(yol.map(q => q.join(',')));
    let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" font-family="Arial,sans-serif">';
    s += '<rect x="' + x0 + '" y="' + y0 + '" width="' + 7 * cw + '" height="' + 6 * cw + '" fill="#1a0f1e" stroke="#7a5a3a"/>';
    for (let c = 0; c < 7; c++) for (let r = 0; r < 6; r++) if (set.has(c + ',' + r)) s += '<rect x="' + (x0 + c * cw + 2) + '" y="' + (y0 + r * cw + 2) + '" width="' + (cw - 4) + '" height="' + (cw - 4) + '" rx="4" fill="#5a3a18" stroke="#ffd070"/>';
    for (let j = 1; j < 7; j++) s += '<line x1="' + (x0 + j * cw) + '" y1="' + y0 + '" x2="' + (x0 + j * cw) + '" y2="' + (y0 + 6 * cw) + '" stroke="#d8cce8" stroke-opacity=".45"/>';
    for (let i = 1; i < 6; i++) s += '<line x1="' + x0 + '" y1="' + (y0 + i * cw) + '" x2="' + (x0 + 7 * cw) + '" y2="' + (y0 + i * cw) + '" stroke="#d8cce8" stroke-opacity=".45"/>';
    s += '<polyline fill="none" stroke="#fff4c8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="' + yol.map(([c, r]) => (x0 + c * cw + cw / 2) + ',' + (y0 + r * cw + cw / 2)).join(' ') + '"/>';
    const damla = (i, j, renk, et) => { const x = x0 + j * cw, y = y0 + i * cw; return '<circle cx="' + x + '" cy="' + y + '" r="7" fill="' + renk + '" stroke="#fff"/><text x="' + (x + 9) + '" y="' + (y - 7) + '" font-size="10" font-weight="bold" fill="#fff">' + et + '</text>'; };
    s += damla(3, 2, '#c060ff', '×5') + damla(5, 5, '#9ad8ff', '×2');
    s += '<text x="' + (x0 + 6) + '" y="' + (H - 8) + '" font-size="11" fill="#ffe8b0">column 1 → reaches column 6</text>';
    return 'data:image/svg+xml,' + encodeURIComponent(s + '</svg>');
  }
  const YOL = yolResmi();

  // the rules page; social (stake.us): the same rules in the approved words. The kit takes kurallar.social.{how, pay, feat}
  // when social=true, section by section the same shape; tools/checks.js `social` scans all.
  function kurallar(so) {
    const w = (normal, social) => (so ? social : normal);
    return {
      how: [
        { tip: 'metin', html: 'The board is the stage of an old opera house: <b>7 columns and 6 rows</b>, a silk web strung between the cells. Every symbol that shows in <b>column 1</b> weaves a <b>silk path</b> through the touching cells (up, down, left or right) that hold the <b>same symbol or a WILD</b>. A path ' + w('pays', 'counts') + ' when it reaches <b>column 4 or further</b>; it ' + w('pays', 'counts') + ' by the furthest column it reaches (4, 5, 6 or 7, the numbers in the ' + w('pay table', 'symbol table') + '). One path per symbol; the paths of a spin are added. Malfunction voids all ' + w('pays', 'wins') + ' and plays.' },
        { tip: 'metin', html: '<b>A silk path</b> (example): the chandelier path starts in column 1, climbs a row, runs right, steps down again and reaches column 6.<br><img alt="silk path example" style="width:100%;max-width:420px" src="' + YOL + '">' },
        { tip: 'metin', html: '<b>Dew drops</b> sit on the knots of the web, where four cells meet. A drop <b>joins</b> a path when at least <b>2 of its 4 cells</b> are on that path (the violet ×5 in the example joins; the ×2 touches one cell and does not). In the base game a joined drop multiplies its path; several drops on one path multiply each other.' },
      ],
      pay: [{ tip: 'odeme', semboller: odeme }],
      feat: [
        { tip: 'ozellik', gorsel: BON + 'silk.webp', ad: 'The Queen\'s Pluck', html: 'On some base game spins the Spider Queen <b>plucks her web</b>: new dew drops (' + xs(DR.base.v) + ') run down the threads and settle on the knots. A drop that joins a winning path multiplies that path (two drops ×10 and ×25 make ×250). Drops that join nothing are gone with the next spin.' },
        { tip: 'ozellik', gorsel: SYM + 'W.webp', ad: 'WILD', html: 'The spider medallion lands in <b>columns 2 to 7</b> and stands for every symbol except the COCOON, so it carries any path through its cell.' },
        { tip: 'ozellik', gorsel: SYM + 'S.webp', ad: 'COCOON', html: 'The COCOON lands at most once per column and ' + w('pays', 'counts') + ' nothing itself. <b>3</b> COCOONS start ' + isim('duet') + ', <b>4</b> start ' + isim('black') + ', <b>5 or more</b> start the hidden Opening Night. In free spins 3 or more COCOONS add <b>' + E.T.retrigger + ' spins</b> (' + E.T.maxSpins + ' free spins per bonus at most). When 2 COCOONS are showing, the columns still turning slow down.' },
        { tip: 'ozellik', gorsel: SYM + 'QUEEN_DROP.webp', ad: 'The Queen\'s Drop', html: 'In every bonus the Queen wears one big multiplier on her corset, the <b>Queen\'s Drop</b>, and it <b>never resets</b>. Drops still land on the web on free spins: every drop that joins a winning path flies to the Queen and <b>adds its value</b> to her drop. Then every path of that spin is multiplied by the Queen\'s Drop.' },
        { tip: 'ozellik', gorsel: BON + 'aria.webp', ad: 'Three Acts: ' + isim('aria') + ', ' + isim('duet') + ', ' + isim('finale'), html: w('Three bonuses at the same price', 'Three bonuses for the same amount') + ', one average, three moods: <b>' + isim('aria') + '</b> ' + FS.aria.spins + ' free spins, the Queen\'s Drop starts at ×' + FS.aria.start + ', many small drops (' + xs(DR.aria.v) + '), the softest. <b>' + isim('duet') + '</b> ' + FS.duet.spins + ' free spins from ×' + FS.duet.start + ', medium drops (' + xs(DR.duet.v) + '). <b>' + isim('finale') + '</b> ' + FS.finale.spins + ' free spins from ×' + FS.finale.start + ', few but big drops (' + xs(DR.finale.v) + ') that <b>stay on the web</b> until a path takes them; the wildest. A natural bonus with 3 COCOONS (and the Mystery Cocoon with 3) is always ' + isim('duet') + '.' },
        { tip: 'ozellik', gorsel: BON + 'black.webp', ad: isim('black'), html: '<b>' + FS.black.spins + ' free spins</b>, the Queen\'s Drop starts at ×' + FS.black.start + '. Drops (' + xs(DR.black.v) + ') <b>stay on the web</b> until a path takes them, and after every spin each drop left on the web <b>grows by its own starting value</b> (a ×5 becomes ×10, ×15, ...).' },
        { tip: 'ozellik', gorsel: BON + 'opening.webp', ad: 'Opening Night', html: 'A hidden bonus, ' + w('never for sale', 'never in the feature menu') + ': <b>5 or more COCOONS</b>, or the Mystery Cocoon. The house lights come up: <b>' + FS.hidden.spins + ' free spins</b>, the Queen\'s Drop starts at ×' + FS.hidden.start + ', drops stay and grow, and silk paths are read <b>from both sides</b> (from column 1 to the right and from column 7 to the left; a path from the right ' + w('pays', 'counts') + ' by how many columns it reaches from column 7). <b>Opening Night always ' + w('pays', 'wins') + ' at least ' + fmtX(FLOOR) + '× the ' + w('bet', 'play amount') + '</b>: if the spins run out below that, ENCORE: one more spin until it is reached (if it is still not reached after ' + FS.hidden.floorSpins + ' extra spins, the difference is added).' },
        { tip: 'ozellik', gorsel: BON + 'bite.webp', ad: isim('bite'), html: w('Costs ' + E.T.cost.bite + '× the bet', 'Can be played for ' + E.T.cost.bite + '× the play amount') + '. One spin: no COCOONS, the Queen plucks <b>the whole web</b> (5 to 7 drops, ' + xs(DR.bite.v) + '), the Queen\'s Drop starts at <b>×' + E.T.biteQueen + '</b> and collects every joined drop; every path of the spin is multiplied by it. The spin always shows at least one winning path.' },
        { tip: 'ozellik', gorsel: BON + 'mystery.webp', ad: isim('mystery'), html: w('Costs ' + E.T.cost.mystery + '× the bet', 'Can be played for ' + E.T.cost.mystery + '× the play amount') + '. One spin that shows its result on the board: a COCOON always lands in <b>column 1 and column 2</b>, then columns 3 to 7 land one by one, and <b>3, 4 or 5</b> COCOONS start ' + isim('duet') + ', ' + isim('black') + ' or Opening Night. The shares: <b>no bonus ' + pay('none') + '%</b> (only the 2 COCOONS) · ' + isim('duet') + ' ' + pay('duet') + '% · ' + isim('black') + ' ' + pay('black') + '% · <b>Opening Night ' + pay('hidden') + '%</b>. The spin ' + w('pays its own wins', 'keeps its own wins') + '.' },
        { tip: 'ozellik', gorsel: BON + 'silk.webp', ad: isim('ante'), html: w('Costs ' + E.T.cost.ante + '× the bet per spin', 'Can be played for ' + E.T.cost.ante + '× the play amount per spin') + ': COCOONS land more often and a bonus starts about <b>' + ANTE_KAT + ' times as often</b>. Nothing else changes. Stays on until switched off.' },
        { tip: 'ozellik', gorsel: BON + 'duet.webp', ad: w('Bought bonuses', 'Bonus features'), html: w('A bought ', 'A ') + 'act (' + isim('aria') + ', ' + isim('duet') + ', ' + isim('finale') + ': ' + w(E.T.cost.aria + '× the bet', E.T.cost.aria + '× the play amount') + '; ' + isim('black') + ': ' + w(E.T.cost.black + '× the bet', E.T.cost.black + '× the play amount') + ') opens with a regular base game spin that shows its 3 or 4 COCOONS (that spin ' + w('pays', 'keeps') + ' its own wins). The maximum win is <b>' + fmtX(maks) + '×</b> the ' + w('bet', 'play amount') + ' in every mode; the round ends when it is reached.' },
      ],
    };
  }

  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    return {
      ad: AD, surum: SURUM, marka, accent: '#b8203c', accentInk: '#fff', logo: 'assets/art/logo/logo.webp',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],
      modlar: [
        { id: 'base', tur: 'taban', ad: 'Base game', rtp: rtp('base'), maks },
        { id: 'ante', tur: 'acKapa', ad: isim('ante'), adSocial: isim('ante'), cumle: 'COCOONS land more often: every bonus comes about ' + ANTE_KAT + ' times as often.', oynaklik: 2, amblem: BON + 'silk.webp', rtp: rtp('ante'), maks },
        { id: 'bite', tur: 'acKapa', ad: isim('bite'), cumle: 'One spin: the Queen plucks the whole web, her drop starts at x' + E.T.biteQueen + ', a path always wins.', oynaklik: 4, amblem: BON + 'bite.webp', etiket: '1 SPIN', amblemTur: 'tek', rtp: rtp('bite'), maks },
        { id: 'aria', tur: 'al', ad: isim('aria'), cumle: FS.aria.spins + ' free spins from x' + FS.aria.start + ', many small drops: the softest act.', oynaklik: 3, amblem: BON + 'aria.webp', etiket: FS.aria.spins + ' SPINS · SOFT', rtp: rtp('aria'), maks },
        { id: 'duet', tur: 'al', ad: isim('duet'), cumle: FS.duet.spins + ' free spins from x' + FS.duet.start + ', medium drops: the middle act.', oynaklik: 4, amblem: BON + 'duet.webp', etiket: FS.duet.spins + ' SPINS', rtp: rtp('duet'), maks },
        { id: 'finale', tur: 'al', ad: isim('finale'), cumle: FS.finale.spins + ' free spins from x' + FS.finale.start + ', big drops stay on the web: the wildest act.', oynaklik: 5, amblem: BON + 'finale.webp', etiket: FS.finale.spins + ' SPINS · WILD', rtp: rtp('finale'), maks },
        { id: 'black', tur: 'al', ad: isim('black'), cumle: FS.black.spins + ' free spins from x' + FS.black.start + '; drops stay and grow after every spin.', oynaklik: 5, amblem: BON + 'black.webp', etiket: FS.black.spins + ' SPINS · GROW', rtp: rtp('black'), maks },
        { id: 'mystery', tur: 'acKapa', ad: isim('mystery'), cumle: 'One spin, its COCOONS decide: no bonus ' + pay('none') + '%, Duet ' + pay('duet') + '%, Black Opera ' + pay('black') + '%, the hidden Opening Night ' + pay('hidden') + '%.', oynaklik: 5, amblem: BON + 'mystery.webp', amblemTur: 'mystery', rtp: rtp('mystery'), maks },
        { id: 'hidden', tur: 'gizli', ad: 'Opening Night' },
      ],
      bonuslar: {
        aria: { ad: isim('aria'), kural: 'The Queen\'s Drop starts at x' + FS.aria.start + ' and never resets. Many small drops.', gorsel: BON + 'aria.webp', kart: BON + 'aria.webp' },
        duet: { ad: isim('duet'), kural: 'The Queen\'s Drop starts at x' + FS.duet.start + ' and never resets. Every joined drop adds to it.', gorsel: BON + 'duet.webp', kart: BON + 'duet.webp' },
        finale: { ad: isim('finale'), kural: 'The Queen\'s Drop starts at x' + FS.finale.start + '. Big drops stay on the web.', gorsel: BON + 'finale.webp', kart: BON + 'finale.webp' },
        black: { ad: isim('black'), kural: 'From x' + FS.black.start + '. Drops stay on the web and grow after every spin.', gorsel: BON + 'black.webp', kart: BON + 'black.webp' },
        hidden: { ad: 'Opening Night', kural: 'From x' + FS.hidden.start + ', paths both ways, drops grow. Always at least ' + fmtX(FLOOR) + 'x.', gorsel: BON + 'opening.webp', kart: BON + 'opening.webp' },
      },
      /* ui-core 0.4.0: the living intro: the game's blurred stage, the logo and three cards (the signature act, the kit's bonus
         card, the kit's max-win card) */
      giris: {
        arka: GIR + 'arka.webp', arkaBulanik: 9, arkaKarart: 0.3,
        kartlar: [
          { tur: 'ozellik', baslik: 'Three Acts', metin: 'Aria, Duet or Finale: one price, three moods.',
            katmanlar: [{ src: BON + 'aria.webp', hareket: 'salinim', olcek: 0.5, x: 0.2, y: 0.55 }, { src: BON + 'finale.webp', hareket: 'salinim', olcek: 0.5, x: 0.8, y: 0.55 },
              { src: BON + 'duet.webp', hareket: 'nabiz', olcek: 0.62, x: 0.5, y: 0.45 }] },
          // one big picture like the other two cards (the kit's 'bonuslar' card drew the five bonus plates as a thin strip of small
          // circles across the card): the COCOON that opens every bonus, beating like a heart
          { tur: 'ozellik', baslik: '5 Bonuses', metin: 'Aria, Duet, Finale, Black Opera and the hidden Opening Night.',
            katmanlar: [{ src: SYM + 'S.webp', hareket: 'nabiz', olcek: 0.86, y: 0.52 }] },
          { tur: 'maks', gorsel: SYM + 'QUEEN_DROP.webp' },
        ] },
      paneller: [
        { gorsel: BON + 'silk.webp', baslik: 'The Queen\'s Pluck', metin: 'She plucks the web: dew drops multiply the silk paths.' },
        { gorsel: BON + 'duet.webp', baslik: 'Three Acts', metin: 'Aria, Duet or Finale: one price, three moods.' },
        { gorsel: BON + 'opening.webp', baslik: 'Win up to ' + fmtX(maks) + 'x', metin: 'Opening Night: paths both ways, at least ' + fmtX(FLOOR) + 'x.' },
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
      // the game's own bonus intro (the curtain parts on the act's playbill) and the way from it to the bonus board
      bonusGiris(ctx) { kayit.giris = (kayit.giris || []).concat([ctx && ctx.kind]); return SO.giris(ctx); },
      bonusGirisBitti(o2) { return SO.girisBitti(o2); },
      // the game's own bonus total scene (the act's stage at its held frame; the kit writes the amount) and the way out of it
      sayimSahnesi(tur, ctx) { kayit.toplam = (kayit.toplam || []).concat([tur + ':' + (ctx && ctx.kind)]); return SO.sayimSahnesi(tur, ctx); },
      sayimSahnesiBitti(tur, o2) { return SO.sayimSahnesiBitti(tur, o2); },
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
