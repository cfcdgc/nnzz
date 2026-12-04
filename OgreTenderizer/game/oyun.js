/* oyun.js — Ogre Tenderizer (AW37): the game object handed to the shell (Kabuk, ui-core API.md §2) and the wiring between
   shell, stage and sound.
     - modes, rules, the welcome cards (0.4.0 oyun.giris), bonus cards: data the shell shows (it never reads a book)
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with two packs (the brand's interface sounds from the kit, then the game's own), bound to the
       stage hook (Sahne.sfx, through SahneOyun.sesKoprusu) and to the shell (Kabuk.ses, through SahneOyun.kabukSesi)
   Numbers shown to the player (RTP, max win, Mystery shares, cleaver values, scale levels, spins, the Banquet floor) come from the
   engine and from math/report.json through game/demo-pack.js, never typed by hand. */
(function (root) {
  'use strict';
  const E = root.Motor, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'aw';                    // the brand of game/ui/ (tools/kit-kur.js installs it; tools/checks.js compares the two)
  const SLUG = 'ogre-tenderizer', AD = 'Ogre Tenderizer', SURUM = '1.0.0';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? R[id].rtp.toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100, fmtX = v => Number(v).toLocaleString('en-US');
  const SYM = 'assets/art/sym/', BON = 'assets/art/bonus/', ART = 'assets/art/';
  const MY = (PK && PK.report && PK.report.mystery) || { kinds: E.T.mystery.kinds, shares: E.T.mystery.p };
  const pay = k => Math.round(MY.shares[MY.kinds.indexOf(k)] * 100);
  const FS = E.T.fs, CL = E.T.cleavers, LV = E.LEVELS, KN = E.MODES, COST = E.T.cost;
  const FLOOR = FS.banquet.floor / 100;
  const xs = a => a.map(v => '×' + v).join(', ').replace(/, (×\d+)$/, ' or $1');
  const isim = id => (KN[id] && KN[id].label) || E.KINDS[id] || id;
  const lvAd = i => LV.name[i] + ' ×' + LV.mult[i];
  const harf = id => E.NAMES[id];
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], bolge: null, basla: false, ses: null, hata: null };

  // the pay table (hundredths of the bet; the kit turns them into amounts for the current bet), highest symbol first
  const odeme = E.REG.slice().reverse().map(id => ({ ad: E.NAMES[id], gorsel: SYM + id + '.webp', odemeler: { 6: E.T.pay[id][3], 5: E.T.pay[id][2], 4: E.T.pay[id][1], 3: E.T.pay[id][0] } }));
  // the paylines: one small 6 x 5 (or 6 x 6) grid per line, drawn as an SVG picture from Motor.LINES (never typed by hand)
  function hatResmi(ilk, son, satir) {
    const cw = 9, n = son - ilk, kol = 10, gw = 6 * cw + 10, gh = satir * cw + 22, W = kol * gw, H = Math.ceil(n / kol) * gh;
    let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" font-family="Arial,sans-serif">';
    for (let k = 0; k < n; k++) {
      const li = ilk + k, L = E.LINES[li], x0 = (k % kol) * gw + 4, y0 = Math.floor(k / kol) * gh + 14;
      s += '<text x="' + (x0 + 3 * cw) + '" y="' + (y0 - 4) + '" font-size="9" fill="#cfeee6" text-anchor="middle">' + (li + 1) + '</text>';
      s += '<rect x="' + x0 + '" y="' + y0 + '" width="' + 6 * cw + '" height="' + satir * cw + '" fill="#1a2a2c" stroke="#3e6a64"/>';
      for (let c = 0; c < 6; c++) s += '<rect x="' + (x0 + c * cw + 1.5) + '" y="' + (y0 + L[c] * cw + 1.5) + '" width="' + (cw - 3) + '" height="' + (cw - 3) + '" fill="#ffc860"/>';
      s += '<polyline fill="none" stroke="#ff7a4a" stroke-width="1.4" points="' + L.map((r, c) => (x0 + c * cw + cw / 2) + ',' + (y0 + r * cw + cw / 2)).join(' ') + '"/>';
    }
    return 'data:image/svg+xml,' + encodeURIComponent(s + '</svg>');
  }
  const HAT5 = hatResmi(0, E.linesFor(5), 5), HAT6 = hatResmi(E.linesFor(5), E.linesFor(6), 6);
  const seviyeMetni = [1, 2, 3, 4, 5].map(i => '<b>' + lvAd(i) + '</b> at weight ' + LV.need[i]).join(' · ');
  const kalkanMetni = [1, 2, 3, 4].map(i => LV.name[i] + ': ' + harf(LV.removes[i])).join(' · ');

  // the rules page; social (stake.us): the same rules in the approved words (no pay / bet / buy / cost). The kit takes
  // kurallar.social.{how, pay, feat} when social=true; tools/checks.js `social` scans all.
  function kurallar(so) {
    const w = (normal, social) => (so ? social : normal);
    const fiyat = id => w('Costs ' + COST[id] + '× the bet', 'Can be played for ' + COST[id] + '× the play amount');
    return {
      how: [
        { tip: 'metin', html: 'The board is the ogre\'s meat rail: <b>6 reels and 5 rows</b> with <b>' + E.linesFor(5) + ' fixed lines</b>. A line wins with <b>3 or more</b> of the same symbol on adjacent reels from the leftmost reel. Only the highest win of each line ' + w('is paid', 'counts') + '; all line wins of a spin are added. Wins are multiplied by the total ' + w('bet', 'play amount') + ' of the line (the base ' + w('bet', 'play amount') + ').' },
        { tip: 'metin', html: '<b>The ' + E.linesFor(5) + ' lines</b> (left to right, one square per reel):<br><img alt="paylines" style="width:100%;max-width:560px" src="' + HAT5 + '">' },
        { tip: 'metin', html: '<b>Ogre\'s Banquet</b> adds a sixth row and 10 more lines (' + E.linesFor(6) + ' in all):<br><img alt="paylines 31-40" style="width:100%;max-width:560px" src="' + HAT6 + '">' },
        { tip: 'metin', html: 'Maximum win: <b>' + fmtX(maks) + '×</b> the base ' + w('bet', 'play amount') + '. When a round reaches it, the round ends there and ' + w('pays', 'wins') + ' ' + fmtX(maks) + '×. The return to player of every mode is <b>' + rtp('base') + '</b>. A malfunction voids all ' + w('pays', 'wins') + ' and plays.' },
      ],
      pay: [{ tip: 'odeme', semboller: odeme }],
      feat: [
        { tip: 'ozellik', gorsel: SYM + 'W.webp', ad: 'Cleaver Wild', html: 'At the start of a spin the ogre may chop <b>Cleavers</b> into cells of reels 2 to 6. A Cleaver is a <b>Wild</b> for every symbol except BONUS and carries ' + xs(CL.base.v) + ' (×25 too in Ogre\'s Banquet). A line through several Cleavers is multiplied by <b>all of them</b> (×2 and ×3 make ×6).' },
        { tip: 'ozellik', gorsel: SYM + 'S.webp', ad: 'BONUS Weight', html: 'The brass weight lands at most once per reel and ' + w('pays', 'wins') + ' nothing itself. <b>3</b> BONUS start ' + isim('market') + ', <b>4</b> start ' + isim('dozen') + ', <b>5 or more</b> start the hidden Ogre\'s Banquet. In free spins 3 or more BONUS add <b>' + E.T.retrigger + ' free spins</b> (' + E.T.maxSpins + ' free spins at most).' },
        { tip: 'ozellik', gorsel: BON + 'prime.webp', ad: 'Weigh-In', html: 'Free spins only. <b>PRIME CUT</b> badges land on symbols. Before a spin\'s lines are counted, the ogre throws every prime cut on the brass scale: <b>+1 weight</b> each. The scale climbs through ' + seviyeMetni + '. Every level <b>multiplies the spin\'s line wins</b> by its value, adds <b>+' + LV.spins + ' free spins</b> and takes the lowest letter off the rail for the rest of the bonus (' + kalkanMetni + '). The scale never goes down.' },
        { tip: 'ozellik', gorsel: BON + 'e_market.webp', ad: isim('market'), html: '<b>' + FS.market.spins + ' free spins</b>. The scale starts at <b>' + lvAd(FS.market.start) + '</b> and the prime cuts land often.' },
        { tip: 'ozellik', gorsel: BON + 'e_dozen.webp', ad: isim('dozen'), html: '<b>' + FS.dozen.spins + ' free spins</b>. The scale starts at <b>' + lvAd(FS.dozen.start) + '</b> (10 and J are already off the rail). Every Cleaver <b>stays where it struck</b>, with its value, until the bonus ends (' + FS.dozen.maxSticky + ' at most).' },
        { tip: 'ozellik', gorsel: BON + 'e_banquet.webp', ad: 'Ogre\'s Banquet', html: 'A hidden bonus, ' + w('never for sale', 'never in the feature menu') + ': <b>5 or more BONUS</b> or Mystery Cut. The rail drops a sixth row: <b>6 × 6 with ' + E.linesFor(6) + ' lines</b>, <b>' + FS.banquet.spins + ' free spins</b>, the scale starts at <b>' + lvAd(FS.banquet.start) + '</b> (10, J, Q and K off the rail) and Cleavers reach ×25. Ogre\'s Banquet always ' + w('pays', 'wins') + ' at least <b>' + fmtX(FLOOR) + '×</b>: while its free spins total less, one more free spin is played (after ' + FS.banquet.floorSpins + ' such spins the difference is added).' },
        { tip: 'ozellik', gorsel: BON + 'e_fresh.webp', ad: isim('fresh'), html: w('Costs ' + COST.fresh + '× the bet per spin', 'Can be played for ' + COST.fresh + '× the play amount per spin') + ': BONUS weights land more often, so every bonus starts more often. Nothing else changes.' },
        { tip: 'ozellik', gorsel: BON + 'e_chop.webp', ad: isim('chop'), html: fiyat('chop') + '. One spin with no BONUS and exactly <b>3 Cleavers</b>; the scale jumps straight to a level (Light ×' + LV.mult[1] + ' up to Feast ×' + LV.mult[5] + ') that multiplies the spin, and the spin always holds a winning line.' },
        { tip: 'ozellik', gorsel: BON + 'e_mystery.webp', ad: isim('mystery'), html: fiyat('mystery') + '. One spin that shows its result on the board: reels 1 and 2 always hold a BONUS, and the BONUS that land on reels 3 to 6 decide it. No bonus ' + pay('none') + '%, ' + isim('market') + ' ' + pay('market') + '%, ' + isim('dozen') + ' ' + pay('dozen') + '%, the hidden Ogre\'s Banquet ' + pay('banquet') + '%. The spin\'s own lines ' + w('pay', 'win') + ' too.' },
        { tip: 'ozellik', gorsel: BON + 'e_market.webp', ad: w('Bought bonuses', 'Bonus features'), html: w('A bought ', 'A ') + isim('market') + ' (' + w(COST.market + '× the bet', COST.market + '× the play amount') + ') or ' + isim('dozen') + ' (' + w(COST.dozen + '× the bet', COST.dozen + '× the play amount') + ') starts with a spin that holds the BONUS; that spin\'s lines ' + w('pay', 'win') + ' too.' },
      ],
    };
  }
  const L = (src, hareket, olcek, x, y) => ({ src, hareket, olcek, x, y });

  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    return {
      ad: AD, surum: SURUM, marka, accent: '#2fa58a', accentInk: '#fff', logo: ART + 'logo/logo.webp',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],
      modlar: [
        { id: 'base', tur: 'taban', ad: 'Base game', rtp: rtp('base'), maks },
        { id: 'fresh', tur: 'acKapa', ad: isim('fresh'), cumle: 'BONUS weights land more often: every bonus comes more often.', oynaklik: 2, amblem: BON + 'e_fresh.webp', amblemTur: 'ante',
          amblemKatman: [L(ART + 'fx/glow.webp', 'parilti', 0.96), L(BON + 'e_fresh.webp', 'nabiz', 0.92)], rtp: rtp('fresh'), maks },
        { id: 'chop', tur: 'acKapa', ad: isim('chop'), etiket: '1 SPIN', cumle: 'One spin: 3 Cleavers and the scale jumps to Light ×' + LV.mult[1] + ' up to Feast ×' + LV.mult[5] + '.', oynaklik: 4, amblem: BON + 'e_chop.webp', amblemTur: 'tek',
          amblemKatman: [L(ART + 'fx/glow.webp', 'parilti', 0.96), L(BON + 'e_chop.webp', 'nabiz', 0.92), L(ART + 'fx/cleaver.webp', 'salinim', 0.42, 0.66, 0.34)], rtp: rtp('chop'), maks },
        { id: 'market', tur: 'al', ad: isim('market'), cumle: FS.market.spins + ' free spins; prime cuts fill the scale up to Feast ×' + LV.mult[5] + '.', oynaklik: 3, amblem: BON + 'e_market.webp', amblemTur: 'bonus',
          amblemKatman: [L(ART + 'fx/glow.webp', 'parilti', 0.96), L(BON + 'e_market.webp', 'nabiz', 0.92)], rtp: rtp('market'), maks },
        { id: 'dozen', tur: 'al', ad: isim('dozen'), cumle: FS.dozen.spins + ' free spins from Heavy ×' + LV.mult[2] + '; every Cleaver stays until the end.', oynaklik: 4, amblem: BON + 'e_dozen.webp', amblemTur: 'bonus',
          amblemKatman: [L(ART + 'fx/glow.webp', 'parilti', 0.96), L(BON + 'e_dozen.webp', 'nabiz', 0.92)], rtp: rtp('dozen'), maks },
        { id: 'mystery', tur: 'acKapa', ad: isim('mystery'), etiket: '1 SPIN', cumle: 'One spin, its BONUS decide: no bonus ' + pay('none') + '%, ' + isim('market') + ' ' + pay('market') + '%, ' + isim('dozen') + ' ' + pay('dozen') + '%, the hidden Banquet ' + pay('banquet') + '%.',
          oynaklik: 5, amblem: BON + 'e_mystery.webp', amblemTur: 'mystery', rtp: rtp('mystery'), maks },
        { id: 'banquet', tur: 'gizli', ad: 'Ogre\'s Banquet' },
      ],
      bonuslar: {
        market: { ad: isim('market'), kural: 'Prime cuts fill the scale: every level multiplies and adds +' + LV.spins + ' spins.', gorsel: BON + 'e_market.webp', kart: BON + 'e_market.webp' },
        dozen: { ad: isim('dozen'), kural: 'The scale starts at Heavy ×' + LV.mult[2] + '. Cleavers stay where they strike.', gorsel: BON + 'e_dozen.webp', kart: BON + 'e_dozen.webp' },
        banquet: { ad: 'Ogre\'s Banquet', kural: '6 x 6, ' + E.linesFor(6) + ' lines, the scale starts at Banquet ×' + LV.mult[4] + '. Always at least ' + fmtX(FLOOR) + 'x.', gorsel: BON + 'e_banquet.webp', kart: BON + 'e_banquet.webp' },
      },
      paneller: [
        { gorsel: ART + 'scale/dial.webp', baslik: 'Weigh-In ×' + LV.mult[5], metin: 'Prime cuts fill the scale: every level adds 3 spins.' },
        { gorsel: SYM + 'W.webp', baslik: 'Cleaver Wilds', metin: 'Cleavers multiply every line they are on: up to ×10.' },
        { gorsel: BON + 'e_banquet.webp', baslik: 'Win up to ' + fmtX(maks) + 'x', metin: 'Ogre\'s Banquet: 6 x 6, ' + E.linesFor(6) + ' lines, at least ' + fmtX(FLOOR) + 'x.' },
      ],
      // 0.4.0 welcome: the signature feature (the Weigh-In), the bonuses, the max win
      giris: {
        arka: ART + 'bg/room_blur.webp', arkaBulanik: 6, arkaKarart: 0.3, logo: ART + 'logo/logo.webp',
        kartlar: [
          { tur: 'ozellik', baslik: 'Weigh-In up to ×' + LV.mult[5], metin: 'Prime cuts fill the scale: every level adds 3 spins.',
            katmanlar: [L(ART + 'fx/glow.webp', 'parilti', 0.96), L(ART + 'scale/dial.webp', 'salinim', 0.72, 0.5, 0.56), L(BON + 'prime.webp', 'yuzme', 0.42, 0.74, 0.28)] },
          { tur: 'bonuslar' },
          { tur: 'maks', gorsel: SYM + 'W.webp' },
        ] },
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
      bonusGiris(ctx) { kayit.giris = (kayit.giris || []).concat([ctx && ctx.kind]); return SO.giris(ctx); },
      bonusGirisBitti(o) { return SO.girisBitti(o); },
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
