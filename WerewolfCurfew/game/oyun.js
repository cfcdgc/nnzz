/* oyun.js — Werewolf Curfew (AW27): the game object handed to the shell (Kabuk, ui-core API.md §2) and the wiring between
   shell, stage and sound.
     - modes, rules, feature panels, bonus cards: data the shell shows (it never reads a book)
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with two packs (the brand's interface sounds from the kit, then the game's own), bound to the
       stage hook (Sahne.sfx, through SahneOyun.sesKoprusu) and to the shell (Kabuk.ses, through SahneOyun.kabukSesi)
   Numbers shown to the player (RTP, max win, Mystery shares, claw values, moon steps, spins, the Unhinged floor) come from the
   engine and from math/report.json through game/demo-pack.js, never typed by hand. */
(function (root) {
  'use strict';
  const E = root.Motor, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'aw';                    // the brand of game/ui/ (tools/kit-kur.js installs it; tools/checks.js compares the two)
  const SLUG = 'werewolf-curfew', AD = 'Werewolf Curfew', SURUM = '0.2.0';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? R[id].rtp.toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100, fmtX = v => Number(v).toLocaleString('en-US');
  const SYM = 'assets/art/sym/', BON = 'assets/art/bonus/';
  const AD_SYM = { L1: '10', L2: 'J', L3: 'Q', L4: 'K', L5: 'A', H5: 'Wolfsbane', H4: 'Torch', H3: 'Lamb', H2: 'Red Hood', H1: 'Silver Bullet' };
  const MY = (PK && PK.report && PK.report.mystery) || { kinds: E.T.mystery.kinds, shares: E.T.mystery.p };
  const pay = k => Math.round(MY.shares[MY.kinds.indexOf(k)] * 100);
  const FS = E.T.fs, CL = E.T.claws, MOON = E.MOON, KN = E.MODES;
  const FLOOR = FS.unh.floor / 100;
  const xs = a => a.map(v => '×' + v).join(', ').replace(/, (×\d+)$/, ' or $1');
  const ayMetin = '×' + MOON[1] + ' → ×' + MOON[2] + ' → ×' + MOON[3] + ' → ×' + MOON[4] + ' → ×' + MOON[5];
  const isim = id => (KN[id] && KN[id].label) || id;
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], bolge: null, basla: false, ses: null, hata: null };

  // the pay table (hundredths of the bet; the kit turns them into amounts for the current bet), highest symbol first
  const odeme = E.REG.slice().reverse().map(id => ({ ad: AD_SYM[id], gorsel: SYM + id + '.webp', odemeler: { 6: E.T.pay[id][3], 5: E.T.pay[id][2], 4: E.T.pay[id][1], 3: E.T.pay[id][0] } }));
  // the paylines: one small 6 x 5 (or 6 x 6) grid per line, drawn as an SVG picture from Motor.LINES (never typed by hand)
  function hatResmi(ilk, son, satir) {
    const cw = 9, n = son - ilk, kol = 10, gw = 6 * cw + 10, gh = satir * cw + 22, W = kol * gw, H = Math.ceil(n / kol) * gh;
    let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" font-family="Arial,sans-serif">';
    for (let k = 0; k < n; k++) {
      const li = ilk + k, L = E.LINES[li], x0 = (k % kol) * gw + 4, y0 = Math.floor(k / kol) * gh + 14;
      s += '<text x="' + (x0 + 3 * cw) + '" y="' + (y0 - 4) + '" font-size="9" fill="#c9d4ff" text-anchor="middle">' + (li + 1) + '</text>';
      s += '<rect x="' + x0 + '" y="' + y0 + '" width="' + 6 * cw + '" height="' + satir * cw + '" fill="#1b2140" stroke="#3a4472"/>';
      for (let c = 0; c < 6; c++) s += '<rect x="' + (x0 + c * cw + 1.5) + '" y="' + (y0 + L[c] * cw + 1.5) + '" width="' + (cw - 3) + '" height="' + (cw - 3) + '" fill="#ffc860"/>';
      s += '<polyline fill="none" stroke="#ff8a3a" stroke-width="1.4" points="' + L.map((r, c) => (x0 + c * cw + cw / 2) + ',' + (y0 + r * cw + cw / 2)).join(' ') + '"/>';
    }
    return 'data:image/svg+xml,' + encodeURIComponent(s + '</svg>');
  }
  const HAT40 = hatResmi(0, E.linesFor(5), 5), HAT50 = hatResmi(E.linesFor(5), E.linesFor(6), 6);

  // the rules page; social (stake.us): the same rules in the approved words (no pay / bet / buy / cost). The kit takes
  // kurallar.social.{how, pay, feat} when social=true, section by section the same shape; tools/checks.js `social` scans all.
  function kurallar(so) {
    const w = (normal, social) => (so ? social : normal);
    return {
      how: [
        { tip: 'metin', html: 'The board is the barricaded door of the inn: <b>6 reels and 5 rows</b> with <b>' + E.linesFor(5) + ' fixed lines</b>. A line wins with <b>3 or more</b> of the same symbol on adjacent reels from the leftmost reel. Only the highest win of each line ' + w('is paid', 'counts') + '; the wins of all lines are added. Malfunction voids all ' + w('pays', 'wins') + ' and plays.' },
        { tip: 'metin', html: '<b>The ' + E.linesFor(5) + ' lines</b> (left to right, one square per reel):<br><img alt="paylines" style="width:100%;max-width:560px" src="' + HAT40 + '">' },
        { tip: 'metin', html: '<b>The Moon:</b> every winning line fills the moon over the door one phase: ' + ayMetin + '. When all lines have been counted, the sum of the line wins is multiplied by the moon\'s value. In the base game the moon is dark again at the start of every spin.' },
      ],
      pay: [{ tip: 'odeme', semboller: odeme }],
      feat: [
        { tip: 'ozellik', gorsel: SYM + 'W.webp', ad: 'Claw Wild', html: 'The werewolf strikes his claws through the door: the <b>Claw Wild</b> lands on reels 2 to 6 and stands for every symbol except BONUS. Each claw carries ' + xs(CL.base.v) + '; a line through claws is multiplied by <b>all of their values multiplied together</b> before the moon multiplies the spin.' },
        { tip: 'ozellik', gorsel: SYM + 'S.webp', ad: 'BONUS', html: 'BONUS lands at most once per reel and ' + w('pays', 'wins') + ' nothing itself. <b>3</b> BONUS start Curfew Bell, <b>4</b> start Full Moon, <b>5 or more</b> start the hidden Unhinged. In free spins 3 or more BONUS add <b>' + E.T.retrigger + ' spins</b> (' + E.T.maxSpins + ' free spins per bonus at most). When 2 BONUS are showing, the reels still turning slow down.' },
        { tip: 'ozellik', gorsel: BON + 'curfewbell.webp', ad: isim('bell'), html: '<b>' + FS.bell.spins + ' free spins</b>. The moon starts dark and <b>never resets</b>: it keeps filling with every winning line, up to the full moon ×' + MOON[5] + '. Claws carry ' + xs(CL.bell.v) + ' (×10 rarely).' },
        { tip: 'ozellik', gorsel: BON + 'fullmoon.webp', ad: isim('full'), html: '<b>' + FS.full.spins + ' free spins</b> under the full moon: every spin is multiplied by <b>×' + MOON[5] + '</b>. Every claw that strikes <b>stays where it is</b> until the bonus ends (' + FS.full.maxSticky + ' at most). The total can be 0 when no line wins during the whole bonus (about 1 in 1,000 bonuses).' },
        { tip: 'ozellik', gorsel: BON + 'unhinged.webp', ad: 'Unhinged', html: 'A hidden bonus, ' + w('never for sale', 'never in the feature menu') + ': <b>5 BONUS</b> or the Mystery Moon. The werewolf rips the door off its hinges: the board becomes <b>6 × 6 with ' + E.linesFor(6) + ' lines</b>, <b>' + FS.unh.spins + ' free spins</b>, 2 to 5 claws every spin, the moon starts full ×' + MOON[5] + ' and turns into the <b>blood moon ×' + MOON[6] + '</b> with the first winning line. <b>Unhinged always ' + w('pays', 'wins') + ' at least ' + fmtX(FLOOR) + '× the ' + w('bet', 'play amount') + '</b>: if the spins run out below that, the night is not over and extra spins follow until it is reached (if it is still not reached after ' + FS.unh.floorSpins + ' extra spins, the difference is added).<br>The 10 extra lines of the 6th row:<br><img alt="Unhinged lines" style="width:100%;max-width:560px" src="' + HAT50 + '">' },
        { tip: 'ozellik', gorsel: BON + 'onebadnight.webp', ad: isim('night'), html: w('Costs ' + E.T.cost.night + '× the bet', 'Can be played for ' + E.T.cost.night + '× the play amount') + '. One spin with exactly <b>3 claws</b> (each ×3 or ×5) under the <b>full moon ×' + MOON[5] + '</b>, and at least one winning line. No BONUS land on this spin.' },
        { tip: 'ozellik', gorsel: BON + 'mysterymoon.webp', ad: isim('mystery'), html: w('Costs ' + E.T.cost.mystery + '× the bet', 'Can be played for ' + E.T.cost.mystery + '× the play amount') + '. One spin that shows its result on the board: the BONUS land reel by reel, and <b>3, 4 or 5</b> BONUS start Curfew Bell, Full Moon or Unhinged. The shares: <b>no bonus ' + pay('none') + '%</b> (a base game spin; 0 to 2 BONUS land as often as in the base game) · Curfew Bell ' + pay('bell') + '% · Full Moon ' + pay('full') + '% · <b>Unhinged ' + pay('unh') + '%</b>. The spin ' + w('pays its own wins', 'keeps its own wins') + '.' },
        { tip: 'ozellik', gorsel: BON + 'howl.webp', ad: isim('ante'), html: w('Costs ' + E.T.cost.ante + '× the bet per spin', 'Can be played for ' + E.T.cost.ante + '× the play amount per spin') + ': BONUS land more often and every bonus starts about <b>6 times as often</b>. Nothing else changes. Stays on until switched off.' },
        { tip: 'ozellik', gorsel: BON + 'curfewbell.webp', ad: w('Bought bonuses', 'Bonus features'), html: w('A bought ', 'A ') + isim('bell') + ' (' + w(E.T.cost.bell + '× the bet', E.T.cost.bell + '× the play amount') + ') or ' + isim('full') + ' (' + w(E.T.cost.full + '× the bet', E.T.cost.full + '× the play amount') + ') opens with a regular base game spin that shows its 3 or 4 BONUS (that spin ' + w('pays', 'keeps') + ' its own wins). The maximum win is <b>' + fmtX(maks) + '×</b> the ' + w('bet', 'play amount') + ' in every mode; the round ends when it is reached.' },
      ],
    };
  }

  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    return {
      ad: AD, surum: SURUM, marka, accent: '#c8352b', accentInk: '#fff', logo: 'assets/art/logo/logo.webp',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],
      modlar: [
        { id: 'base', tur: 'taban', ad: 'Base game', rtp: rtp('base'), maks },
        { id: 'ante', tur: 'acKapa', ad: isim('ante'), adSocial: isim('ante'), cumle: 'BONUS land more often: every bonus comes about 6 times as often.', oynaklik: 2, amblem: BON + 'howl.webp', rtp: rtp('ante'), maks },
        { id: 'night', tur: 'acKapa', ad: isim('night'), cumle: 'One spin: exactly 3 claws (x3 or x5) under the full moon x' + MOON[5] + ', a winning line every time.', oynaklik: 4, amblem: BON + 'onebadnight.webp', rtp: rtp('night'), maks },
        { id: 'bell', tur: 'al', ad: isim('bell'), cumle: FS.bell.spins + ' free spins; the moon never resets and climbs to x' + MOON[5] + '.', oynaklik: 3, amblem: BON + 'curfewbell.webp', rtp: rtp('bell'), maks },
        { id: 'full', tur: 'al', ad: isim('full'), cumle: FS.full.spins + ' free spins at x' + MOON[5] + '; every claw stays until the end.', oynaklik: 4, amblem: BON + 'fullmoon.webp', rtp: rtp('full'), maks },
        { id: 'mystery', tur: 'acKapa', ad: isim('mystery'), cumle: 'One spin, its BONUS decide: no bonus ' + pay('none') + '%, Curfew Bell ' + pay('bell') + '%, Full Moon ' + pay('full') + '%, the hidden Unhinged ' + pay('unh') + '%.', oynaklik: 5, amblem: BON + 'mysterymoon.webp', rtp: rtp('mystery'), maks },
        { id: 'unh', tur: 'gizli', ad: 'Unhinged' },
      ],
      bonuslar: {
        bell: { ad: isim('bell'), kural: 'The moon never resets: every winning line fills it, up to x' + MOON[5] + '.', gorsel: BON + 'curfewbell.webp', kart: BON + 'curfewbell.webp' },
        full: { ad: isim('full'), kural: 'Every spin at x' + MOON[5] + '. Claws stay where they strike.', gorsel: BON + 'fullmoon.webp', kart: BON + 'fullmoon.webp' },
        unh: { ad: 'Unhinged', kural: '6 x 6, ' + E.linesFor(6) + ' lines, the blood moon x' + MOON[6] + '. Always at least ' + fmtX(FLOOR) + 'x.', kuralSocial: '6 x 6, ' + E.linesFor(6) + ' lines, the blood moon x' + MOON[6] + '. Always at least ' + fmtX(FLOOR) + 'x.', gorsel: BON + 'unhinged.webp', kart: BON + 'unhinged.webp' },
      },
      paneller: [
        { gorsel: BON + 'fullmoon.webp', baslik: 'Moon Multiplier', metin: 'Every winning line fills the moon: x1 up to x' + MOON[5] + ', the blood moon x' + MOON[6] + '.' },
        { gorsel: SYM + 'W.webp', baslik: 'Claw Wilds', metin: 'Claws multiply every line they are on: x2, x3, x5, rarely x10.' },
        { gorsel: BON + 'unhinged.webp', baslik: 'Win up to ' + fmtX(maks) + 'x', metin: 'Unhinged rips the door off: 6 x 6, ' + E.linesFor(6) + ' lines, at least ' + fmtX(FLOOR) + 'x.' },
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
      // 0.3.1: the game's own bonus intro (a painted full-screen moment per bonus) and the way from it to the bonus board
      bonusGiris(ctx) { kayit.giris = (kayit.giris || []).concat([ctx && ctx.kind]); return SO.giris(ctx); },
      bonusGirisBitti(o) { return SO.girisBitti(o); },
      // 0.3.3: the game's own bonus total scene (the intro's plate at its held frame; the kit writes the amount) and the way out of it
      sayimSahnesi(tur, ctx) { kayit.toplam = (kayit.toplam || []).concat([tur + ':' + (ctx && ctx.kind)]); return SO.sayimSahnesi(tur, ctx); },
      sayimSahnesiBitti(tur, o) { return SO.sayimSahnesiBitti(tur, o); },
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
