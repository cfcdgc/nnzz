/* oyun.js — Krampus Hamper (AW35): the game object handed to the shell (Kabuk, ui-core API.md §2) and the wiring between
   shell, stage and sound.
     - modes, rules, the welcome cards (ui-core 0.4.0 `giris`), bonus cards, animated buy emblems: data the shell shows
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with two packs (the brand's interface sounds from the kit, then the game's own), bound to the
       stage hook (Sahne.sfx, through SahneOyun.sesKoprusu) and to the shell (Kabuk.ses, through SahneOyun.kabukSesi)
   Numbers shown to the player (RTP, max win, Mystery shares, coal and tag values, spins, the Long Night floor) come from the
   engine and from math/report.json through game/demo-pack.js, never typed by hand. */
(function (root) {
  'use strict';
  const E = root.Motor, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'aw';
  const SLUG = 'krampus-hamper', AD = 'Krampus Hamper', SURUM = '1.0.0';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? R[id].rtp.toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100, fmtX = v => Number(v).toLocaleString('en-US');
  const SYM = 'assets/art/sym/', AMB = 'assets/art/amblem/', FX = 'assets/art/fx/';
  const AD_SYM = { L1: '10', L2: 'J', L3: 'Q', L4: 'K', L5: 'A', H5: 'Birch', H4: 'Gingerbread', H3: 'Stocking', H2: 'Gift', H1: 'Toy Soldier' };
  const MY = (PK && PK.report && PK.report.mystery) || { kinds: E.T.mystery.kinds, shares: E.T.mystery.p };
  const pay = k => Math.round(MY.shares[MY.kinds.indexOf(k)] * 100);
  const FS = E.T.fs, KN = E.MODES, FLOOR = E.T.floor / 100;
  const isim = id => (KN[id] && KN[id].label) || E.KINDS[id] || id;
  // how much more often a bonus starts with the Naughty List (from the published layers, never typed)
  const sik = (() => { try { const p = m => R[m].layers.filter(l => l.ad !== 'none').reduce((a, l) => a + l.probability, 0); return Math.round(p('ante') / p('base') * 10) / 10; } catch (e) { return 5; } })();
  const xv = v => (v / 100).toString().replace(/\.0+$/, '');                     // 1/100 bet -> "0.2", "100"
  const coalMin = xv(E.T.coal.v[0]), coalMax = xv(E.T.coal.v[E.T.coal.v.length - 1]);
  const tagMin = E.T.tag.v[0], tagMax = E.T.tag.v[E.T.tag.v.length - 1];
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], bolge: null, basla: false, ses: null, hata: null };

  // the pay table (hundredths of the bet; the kit turns them into amounts for the current bet), by cluster size, highest symbol first
  const BOY = E.T.sizeFrom.map((n, i, a) => (i === a.length - 1 ? n + '+' : a[i + 1] - 1 > n ? n + '-' + (a[i + 1] - 1) : String(n)));
  const odeme = E.REG.slice().reverse().map(id => ({ ad: AD_SYM[id], gorsel: SYM + id + '.webp', odemeler: Object.fromEntries(BOY.map((b, i) => [b, E.T.pay[id][i]])) }));

  // the rules page; social (stake.us): the same rules in the approved words (no pay / bet / buy / cost)
  function kurallar(so) {
    const w = (normal, social) => (so ? social : normal);
    const bedel = id => w('Costs ' + E.T.cost[id] + '× the bet', 'Can be played for ' + E.T.cost[id] + '× the play amount');
    return {
      how: [
        { tip: 'metin', html: 'The board is Krampus\'s wicker hamper: <b>8 columns and 6 rows</b>. <b>5 or more</b> of the same symbol touching horizontally or vertically form a cluster and win. The winning symbols shatter, the symbols above fall down and new ones drop in from the top (a tumble); this repeats while new clusters form. All wins of a spin are added. Malfunction voids all ' + w('pays', 'wins') + ' and plays.' },
        { tip: 'metin', html: 'The cluster sizes in the table: ' + BOY.join(', ') + ' symbols.' },
      ],
      pay: [{ tip: 'odeme', semboller: odeme }],
      feat: [
        { tip: 'ozellik', gorsel: SYM + 'C1.webp', ad: 'Coal', html: 'Coals land on the board and fall with the tumbles. Each coal carries a value written on it, from <b>' + coalMin + '×</b> to <b>' + coalMax + '×</b> the ' + w('bet', 'play amount') + ' (the colour of the crack shows how hot it is). Coals ' + w('pay', 'win') + ' nothing alone.' },
        { tip: 'ozellik', gorsel: SYM + 'X.webp', ad: 'The Hamper', html: 'The hamper symbol carries a tag from <b>×' + tagMin + '</b> to <b>×' + tagMax + '</b>. When all tumbles of a spin are over and <b>at least one coal and one hamper</b> are on the board, Krampus throws every coal into the hamper: the coal values are added and multiplied by the <b>sum of all hamper tags</b>. Without a hamper the coals burn out.' },
        { tip: 'ozellik', gorsel: SYM + 'S.webp', ad: 'BONUS', html: 'The bell is the BONUS symbol and ' + w('pays', 'wins') + ' nothing itself; at most one lands per column. <b>3</b> bells start ' + isim('night') + ', <b>4</b> start ' + isim('sleigh') + ', <b>5 or more</b> start the hidden ' + E.KINDS.long + '. In free spins 3 or more bells add <b>' + E.T.retrigger + ' spins</b> (' + E.T.maxSpins + ' free spins per bonus at most). When 2 bells are showing, the remaining columns land one by one.' },
        { tip: 'ozellik', gorsel: AMB + 'bell.webp', ad: isim('night'), html: '<b>' + FS.night.spins + ' free spins</b>. The lid tag on the hamper starts at <b>×' + FS.night.start[0] + '</b>. In free spins every coal is collected even without a hamper on the board: the coal values are multiplied by the lid tag, then the lid tag grows by 1. Every hamper that lands adds its own tag to the lid tag. The lid tag never resets during the bonus.' },
        { tip: 'ozellik', gorsel: AMB + 'sleigh.webp', ad: isim('sleigh'), html: '<b>' + FS.sleigh.spins + ' free spins</b>, the same as ' + isim('night') + ' but the lid tag starts at <b>×' + FS.sleigh.start[0] + '</b> and hotter coals land.' },
        { tip: 'ozellik', gorsel: AMB + 'moon.webp', ad: E.KINDS.long, html: 'A hidden bonus, ' + w('never for sale', 'never in the feature menu') + ': <b>5 bells</b> or the Mystery Hamper. The hamper grows to <b>8 × 7</b>, <b>' + FS.long.spins + ' free spins</b>, with <b>two lid tags</b> (×' + FS.long.start[0] + ' and ×' + FS.long.start[1] + '): hampers in the left half raise the left tag, in the right half the right tag, and coals are multiplied by <b>both tags multiplied together</b>; after a collect both grow by 1. <b>' + E.KINDS.long + ' always ' + w('pays', 'wins') + ' at least ' + fmtX(FLOOR) + '× the ' + w('bet', 'play amount') + '</b> (the whole round): if the spins run out below that, one more spin follows, again, until it is reached (after ' + E.T.floorSpins + ' extra spins the difference is added).' },
        { tip: 'ozellik', gorsel: AMB + 'birch.webp', ad: isim('lash'), html: bedel('lash') + '. One spin that opens with exactly <b>' + E.T.lash.coals + ' coals and ' + E.T.lash.hampers + ' hamper</b> (tag ×2 or more) on the board: The Hamper always collects. No bells land on this spin.' },
        { tip: 'ozellik', gorsel: AMB + 'mystery.webp', ad: isim('mystery'), html: bedel('mystery') + '. One spin that shows its result on the board: a bell lands on columns 1 and 2, the other columns land one by one, and <b>3, 4 or 5</b> bells start ' + isim('night') + ', ' + isim('sleigh') + ' or ' + E.KINDS.long + '. The shares: <b>no bonus ' + pay('none') + '%</b> (a base game spin with 2 bells) · ' + isim('night') + ' ' + pay('night') + '% · ' + isim('sleigh') + ' ' + pay('sleigh') + '% · <b>' + E.KINDS.long + ' ' + pay('long') + '%</b>. The spin ' + w('pays its own wins', 'keeps its own wins') + '.' },
        { tip: 'ozellik', gorsel: AMB + 'list.webp', ad: isim('ante'), html: w('Costs ' + E.T.cost.ante + '× the bet per spin', 'Can be played for ' + E.T.cost.ante + '× the play amount per spin') + ': bells land more often and a bonus starts about <b>' + sik + ' times as often</b>. Nothing else changes. Stays on until switched off.' },
        { tip: 'ozellik', gorsel: AMB + 'bell.webp', ad: w('Bought bonuses', 'Bonus features'), html: w('A bought ', 'A ') + isim('night') + ' (' + w(E.T.cost.night + '× the bet', E.T.cost.night + '× the play amount') + ') or ' + isim('sleigh') + ' (' + w(E.T.cost.sleigh + '× the bet', E.T.cost.sleigh + '× the play amount') + ') opens with a regular base game spin that shows its 3 or 4 bells (that spin ' + w('pays', 'keeps') + ' its own wins). The maximum win is <b>' + fmtX(maks) + '×</b> the ' + w('bet', 'play amount') + ' in every mode; the round ends when it is reached.' },
      ],
    };
  }

  const kat = (src, hareket, olcek, x, y) => { const o = { src, hareket, olcek }; if (x != null) o.x = x; if (y != null) o.y = y; return o; };
  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    return {
      ad: AD, surum: SURUM, marka, accent: '#c8352b', accentInk: '#fff', logo: 'assets/art/logo/logo.webp',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],
      modlar: [
        { id: 'base', tur: 'taban', ad: 'Base game', rtp: rtp('base'), maks },
        { id: 'ante', tur: 'acKapa', ad: isim('ante'), adSocial: isim('ante'), cumle: 'Bells land more often: a bonus starts about ' + sik + ' times as often.', oynaklik: 2,
          amblem: AMB + 'list.webp', amblemKatman: [kat(FX + 'glow_ember.webp', 'nabiz', 1.25), kat(AMB + 'list.webp', 'salinim', 0.82)], rtp: rtp('ante'), maks },
        { id: 'lash', tur: 'acKapa', ad: isim('lash'), etiket: '1 SPIN', etiketSocial: '1 SPIN', cumle: 'One spin with ' + E.T.lash.coals + ' coals and a hamper: The Hamper always collects.', oynaklik: 3,
          amblem: AMB + 'birch.webp', amblemKatman: [kat(FX + 'glow_ember.webp', 'parilti', 1.3), kat(AMB + 'birch.webp', 'titreme', 0.8), kat(FX + 'slash.webp', 'parilti', 0.9, 0.5, 0.45)], rtp: rtp('lash'), maks },
        { id: 'night', tur: 'al', ad: isim('night'), cumle: FS.night.spins + ' free spins; the lid tag starts at x' + FS.night.start[0] + ' and grows with every collect.', oynaklik: 3,
          amblem: AMB + 'bell.webp', amblemKatman: [kat(FX + 'glow_ember.webp', 'nabiz', 1.3), kat(AMB + 'bell.webp', 'salinim', 0.8)], rtp: rtp('night'), maks },
        { id: 'sleigh', tur: 'al', ad: isim('sleigh'), cumle: FS.sleigh.spins + ' free spins; the lid tag starts at x' + FS.sleigh.start[0] + ', hotter coals.', oynaklik: 4,
          amblem: AMB + 'sleigh.webp', amblemKatman: [kat(AMB + 'moon.webp', 'parilti', 0.95, 0.5, 0.42), kat(AMB + 'sleigh.webp', 'yuzme', 0.78, 0.5, 0.6)], rtp: rtp('sleigh'), maks },
        { id: 'mystery', tur: 'acKapa', ad: isim('mystery'), cumle: 'One spin, its bells decide: no bonus ' + pay('none') + '%, Krampusnacht ' + pay('night') + '%, Black Sleigh ' + pay('sleigh') + '%, The Long Night ' + pay('long') + '%.', oynaklik: 5,
          amblem: AMB + 'mystery.webp', amblemKatman: [kat(FX + 'glow_violet.webp', 'nabiz', 1.3), kat(AMB + 'mystery.webp', 'salinim', 0.82), kat(FX + 'star.webp', 'parilti', 0.35, 0.62, 0.3)], rtp: rtp('mystery'), maks },
        { id: 'long', tur: 'gizli', ad: E.KINDS.long },
      ],
      bonuslar: {
        night: { ad: isim('night'), kural: 'The lid tag starts at x' + FS.night.start[0] + ' and grows with every collect.', gorsel: AMB + 'bell.webp', kart: AMB + 'bell.webp' },
        sleigh: { ad: isim('sleigh'), kural: 'The lid tag starts at x' + FS.sleigh.start[0] + '. Hotter coals land.', gorsel: AMB + 'sleigh.webp', kart: AMB + 'sleigh.webp' },
        long: { ad: E.KINDS.long, kural: '8 x 7, two lid tags multiplied together. Always at least ' + fmtX(FLOOR) + 'x.', gorsel: AMB + 'moon.webp', kart: AMB + 'moon.webp' },
      },
      // ui-core 0.4.0: the live welcome cards (the signature feature, the bonuses, the max win)
      giris: {
        arka: 'assets/art/bg/far.webp', arkaBulanik: 8, arkaKarart: 0.3, logo: 'assets/art/logo/logo.webp',
        kartlar: [
          { tur: 'ozellik', baslik: 'The Hamper', metin: 'Coals fly into the hamper, multiplied by its tags.',
            katmanlar: [kat(FX + 'glow_ember.webp', 'nabiz', 0.95), kat(SYM + 'X.webp', 'salinim', 0.78, 0.5, 0.56), kat(SYM + 'C2.webp', 'yuzme', 0.38, 0.2, 0.28), kat(SYM + 'C3.webp', 'yuzme', 0.36, 0.8, 0.24)] },
          // the bonus card is one big picture like the other two (the kit's 'bonuslar' card made a thin strip of three small plates)
          { tur: 'ozellik', baslik: '3 Bonuses', metin: isim('night') + ', ' + isim('sleigh') + ' and the hidden ' + E.KINDS.long.replace(/^The /, '') + '.',
            katmanlar: [kat(SYM + 'S.webp', 'nabiz', 0.86, 0.5, 0.52)] },
          { tur: 'maks', gorsel: AMB + 'moon.webp' },
        ],
      },
      paneller: [
        { gorsel: SYM + 'X.webp', baslik: 'The Hamper', metin: 'Coals fly into the hamper, multiplied by its tags.' },
        { gorsel: SYM + 'S.webp', baslik: '3 Bonuses', metin: '3, 4 or 5 bells start three different bonuses.' },
        { gorsel: AMB + 'moon.webp', baslik: 'Win up to ' + fmtX(maks) + 'x', metin: 'The Long Night: two lid tags multiplied together.' },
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
      bonusGiris(ctx) { kayit.giris = (kayit.giris || []).concat([ctx && ctx.kind]); return SO.bonusGiris(ctx); },
      bonusGirisBitti(o) { return SO.bonusGirisBitti(o); },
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
