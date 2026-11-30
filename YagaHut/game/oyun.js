/* oyun.js — Bonelegs (AW18): the game object handed to the shell (Kabuk, ui-core API.md §2) and the wiring between shell,
   stage and sound.
     - modes, rules, feature panels, bonus and Mystery cards: data the shell shows (it never reads a book)
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with two packs (the AsteraWorks interface pack from the kit, then the game's own), bound to the
       stage hook (Sahne.sfx, through SahneOyun.sesKoprusu) and to the shell (Kabuk.ses)
   RTP and max win come from math/report.json through game/demo-pack.js (window.OYUN_PAKET.report), never typed by hand. */
(function (root) {
  'use strict';
  const E = root.Motor, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'aw';                    // the brand of game/ui/ (tools/kit-kur.js installs it; tools/checks.js compares the two)
  const SLUG = 'bonelegs', AD = 'Bonelegs', SURUM = '1.1.0';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? R[id].rtp.toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100;
  const UI = 'assets/ui/', SYM = 'assets/sym/';
  const MY = E.MYSTERY, pay = k => Math.round(MY.p[MY.kinds.indexOf(k)] * 100);
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], bolge: null, basla: false, ses: null, hata: null };
  const fmtX = n => n.toLocaleString('en-US');
  // v1.1.0 (the owner, 28 Nov): no card row; the buy spin's BONUS count names the outcome (same words in both modes: no restricted term)
  const MYSTERY_KURAL = 'One spin decides: the BONUS land column by column and their number names the bonus. <b>3 BONUS</b> Turn, Hut, Turn ' + pay('turn') +
    '% · <b>4 BONUS</b> Scorched Trail ' + pay('scorch') + '% · <b>5 BONUS</b> Black Rider\'s Hour ' + pay('rider') + '% · <b>no bonus ' + pay('none') +
    '%</b> (one base game spin with 0, 1 or 2 BONUS, as often as in the base game). Stays on until switched off.';

  // the rules page: the real rules of engine.js (TASARIM.md §5), with the measured numbers of math/report.json
  const AD_SYM = { L1: '10', L2: 'J', L3: 'Q', L4: 'K', L5: 'A', H5: 'Swan-Goose', H4: 'Cauldron', H3: 'Golden Egg', H2: 'Nesting Doll', H1: 'Black Cat' };
  // social (stake.us, v1.1.0): the same rules in the approved words (no bet / pay / paid / cost / buy...); the kit takes
  // kurallar.social.{how, pay, feat} when social=true. tools/checks.js `social` scans every text the player can see.
  function kurallar() {
    const odeme = E.RANK.map(id => ({ ad: AD_SYM[id], gorsel: SYM + id + '.webp', odemeler: { 5: E.PAYTABLE[id][2], 4: E.PAYTABLE[id][1], 3: E.PAYTABLE[id][0] } }));
    const kur = so => {
      const w = (normal, social) => (so ? social : normal);
      return {
        how: [
          { tip: 'metin', html: 'The board is the front wall of the hut: <b>5 columns × 5 rows</b>, every cell is drawn again on every spin. The <b>5 rows and the 5 columns are 10 lines</b>. A line ' + w('pays', 'wins with') + ' <b>3, 4 or 5 equal symbols side by side</b>; the run may start anywhere on the line. Each line ' + w('pays', 'wins') + ' its one best run; a cell can ' + w('pay', 'win') + ' in its row and in its column.' },
          { tip: 'metin', html: 'All runs of a spin are added and then multiplied by the <b>sum of the burning skull lanterns</b> (×1 when none burns). ' + w('Wins are paid in steps of 0.05× the bet; amounts below one cent are shown in full.', 'Wins come in steps of 0.05× the play amount; amounts below 0.01 are shown in full.') },
          { tip: 'metin', html: 'Maximum win <b>' + fmtX(maks) + '× the ' + w('bet', 'play amount') + '</b>. When it is reached the round ends and the win is ' + w('paid', 'added to the balance') + '.' },
        ],
        pay: [{ tip: 'odeme', semboller: odeme }, { tip: 'metin', html: 'A run made only of ember Wilds ' + w('pays', 'wins') + ' as the Black Cat.' }],
        feat: [
          { tip: 'ozellik', gorsel: UI + 'sym-W.webp', ad: 'Flying Mortar (Wild)', html: 'The mortar lands on a cell and flies along <b>its row</b>, to the left or to the right. Every regular symbol it passes, its own cell included, burns into an <b>ember Wild</b>. BONUS and STOMP do not burn. At most one mortar per row. The ember Wild stands for every symbol except BONUS and STOMP.' },
          { tip: 'ozellik', gorsel: UI + 'sym-lantern.webp', ad: 'Skull Lanterns', html: 'The mortar leaves the board and lights a skull lantern on the fence of that side (3 on the left, 3 on the right). A lantern lights with ×2, ×3, ×5, ×10, ×25, ×50, ×100, ×250 or ×500 (×2 40%, ×3 25%, ×5 15%, ×10 9%, ×25 5%, ×50 3%, ×100 2%, ×250 0.7%, ×500 0.3%). When the three lanterns of that side already burn, the lowest one climbs one step. <b>The burning lanterns are added</b> (×3000 at most) and the sum multiplies the whole win of the spin. A lantern can burn without a win: then ' + w('nothing is paid', 'nothing is won') + '.' },
          { tip: 'ozellik', gorsel: UI + 'sym-X.webp', ad: 'STOMP', html: 'The hut stamps after the mortars have flown: <b>every burning lantern climbs one step</b> (×500 stays ×500). When no lantern burns, one lantern lights at ×2. At most one STOMP per spin. In the base game lanterns and embers go out before every spin.' },
          { tip: 'ozellik', gorsel: UI + 'sym-S.webp', ad: 'BONUS', html: 'At most one BONUS per column. <b>3 BONUS</b>: Turn, Hut, Turn. <b>4 BONUS</b>: Scorched Trail. During free spins 3 or more BONUS add <b>4 spins</b> (24 spins per bonus at most).' },
          { tip: 'ozellik', gorsel: UI + 'bonus-turn.webp', ad: 'Turn, Hut, Turn', html: 'The hut turns its back. <b>8 free spins</b>. The lanterns never go out: they keep burning for the whole bonus and every spin ' + w('is paid', 'wins') + ' times the current sum.' },
          { tip: 'ozellik', gorsel: UI + 'bonus-scorch.webp', ad: 'Scorched Trail', html: '<b>8 free spins</b>. Two lanterns start at <b>×5</b>, the lanterns never go out <b>and the ember Wilds stay on the board</b> for the whole bonus. The first free spin always has a mortar.' },
          { tip: 'ozellik', gorsel: UI + 'bonus-rider.webp', ad: 'Black Rider\'s Hour', html: 'A hidden bonus, ' + w('never for sale', 'never in the feature menu') + ': <b>5 BONUS</b> or the Mystery Bonus. <b>10 free spins</b>. All six lanterns start at <b>×2</b>, every spin has at least one mortar and the mortars fly <b>both ways</b>: the whole row burns and one lantern on each side climbs.' },
          { tip: 'ozellik', gorsel: UI + 'bonus-ride.webp', ad: 'Wild Ride', html: 'One spin with <b>3 to 5 mortars</b> on separate rows, each trail at least 3 cells long. No BONUS lands. Stays on until switched off.' },
          { tip: 'ozellik', gorsel: UI + 'emb-mystery.webp', ad: 'Mystery Bonus', html: MYSTERY_KURAL },
          { tip: 'ozellik', gorsel: UI + 'emb-ante.webp', ad: w('Ante Bet', 'Ante Boost'), html: w('Costs 3× the bet per spin', 'Can be played for 3× the play amount per spin') + ': a BONUS lands in a column more often and the free spins start about <b>6.4 times as often</b>. Stays on until switched off.' },
        ],
      };
    };
    return Object.assign(kur(false), { social: kur(true) });
  }
  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    return {
      ad: AD, surum: SURUM, marka, accent: '#b8401f', accentInk: '#fff3e0', logo: 'assets/logo.webp',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],

      modlar: [
        { id: 'base', tur: 'taban', ad: 'Base game', rtp: rtp('base'), maks },
        { id: 'ante', tur: 'acKapa', ad: 'Ante Bet', adSocial: 'Ante Boost', cumle: 'A BONUS lands more often: free spins start about 6.4 times as often.', oynaklik: 2, amblem: UI + 'emb-ante.webp', rtp: rtp('ante'), maks },
        { id: 'ride', tur: 'acKapa', ad: 'Wild Ride', cumle: 'One spin with 3 to 5 flying mortars, each trail at least 3 cells.', oynaklik: 4, amblem: UI + 'emb-ride.webp', rtp: rtp('ride'), maks },
        { id: 'turn', tur: 'al', ad: 'Turn, Hut, Turn', cumle: '8 free spins. The skull lanterns never go out.', oynaklik: 3, amblem: UI + 'emb-turn.webp', rtp: rtp('turn'), maks },
        { id: 'scorch', tur: 'al', ad: 'Scorched Trail', cumle: '8 free spins, two lanterns at x5, ember Wilds stay on the board.', oynaklik: 5, amblem: UI + 'emb-scorch.webp', rtp: rtp('scorch'), maks },
        { id: 'mystery', tur: 'acKapa', ad: 'Mystery Bonus', cumle: 'The spin\'s BONUS count decides: no bonus ' + pay('none') + '%, Turn, Hut, Turn ' + pay('turn') + '%, Scorched Trail ' + pay('scorch') + '%, Black Rider\'s Hour ' + pay('rider') + '%.', oynaklik: 5, amblem: UI + 'emb-mystery.webp', rtp: rtp('mystery'), maks },
        { id: 'rider', tur: 'gizli', ad: 'Black Rider\'s Hour' },
      ],
      bonuslar: {
        turn: { ad: 'Turn, Hut, Turn', kural: '8 free spins. The lanterns keep burning for the whole bonus.', gorsel: UI + 'bonus-turn.webp', kart: UI + 'my-turn.webp' },
        scorch: { ad: 'Scorched Trail', kural: '8 free spins. Two lanterns start at x5 and the ember Wilds stay.', gorsel: UI + 'bonus-scorch.webp', kart: UI + 'my-scorch.webp' },
        rider: { ad: 'Black Rider\'s Hour', kural: '10 free spins. Six lanterns burn from the start, mortars fly both ways.', gorsel: UI + 'bonus-rider.webp', kart: UI + 'my-rider.webp' },
        ride: { ad: 'Wild Ride', kural: 'One spin with 3 to 5 flying mortars.', gorsel: UI + 'bonus-ride.webp', kart: UI + 'my-ride.webp' },
        blank: { ad: 'No bonus', gorsel: UI + 'my-blank.webp', kart: UI + 'my-blank.webp' },
      },
      mystery: { mod: 'mystery', sonuclar: [
        { id: 'blank', bos: true, pay: pay('none'), gorsel: UI + 'my-blank.webp' }, { id: 'turn', pay: pay('turn') },
        { id: 'scorch', pay: pay('scorch') }, { id: 'rider', pay: pay('rider') }] },
      paneller: [
        { gorsel: UI + 'panel-mortar.webp', baslik: 'Flying Mortar', metin: 'It burns a row into ember Wilds and lights a lantern.' },
        { gorsel: UI + 'panel-lantern.webp', baslik: 'Skull Lanterns x500', metin: 'Burning lanterns add up and multiply the whole spin win.' },
        { gorsel: UI + 'panel-stomp.webp', baslik: 'STOMP', metin: 'The hut stamps: every burning lantern climbs a step.' },
        { gorsel: UI + 'panel-turn.webp', baslik: 'Win ' + fmtX(maks) + 'x', metin: 'The hut turns around for three different bonuses.' },
      ],
      kurallar: kurallar(),
      metin: { en: {}, tr: {} },
      esikler: SO.esikler,

      // ---- stage bridge ----
      async yukle(ilerleme) {
        sesKur(o.ui);
        await SO.yukle({ host: o.sahne, ui: o.ui }, ilerleme);
        SO.para = yuzdeBirlik => { const k = root.Kabuk.son, d = k.durum(); return k.ui.para(root.AW.money.payout(d.bet, yuzdeBirlik), { win: true }); };
      },
      yerlestir(bolge) { kayit.bolge = bolge; SO.yerlestir(bolge); },
      basla() { kayit.basla = true; if (root.Ses) { root.Ses.kilitAc(); root.Ses.muzik('base'); root.Ses.ortam('ambience'); } SO.basla(); },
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
    // the shell's moments: the interface pack has no sound for them, the game's pack has (SahneOyun.kabukSesi maps them)
    root.Kabuk.ses.bagla((ad, op) => root.SahneOyun.kabukSesi(ad, op),
      { sayim: 'sayim', kademe: 'kademe', maks: 'maks', bonusKart: 'bonusKart', toplamKart: 'toplamKart', mystery: 'mystery', uyari: 'ui_error', acilis: 'ui_stamp' });
  }

  root.Oyun = {
    MARKA, SLUG, AD, SURUM,
    baslat(o) { return root.Kabuk.baslat({ host: o.host, oyun: oyunNesnesi(o) }); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
