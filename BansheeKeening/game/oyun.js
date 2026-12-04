/* oyun.js — Banshee Keening (AW42): the game object handed to the shell (Kabuk, ui-core API.md §2) and the wiring between
   shell, stage and sound.
     - modes, rules, the living intro (0.4.0), bonus cards: data the shell shows (it never reads a book)
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with two packs (the brand's interface sounds from the kit, then the game's own), bound to the
       stage hook (Sahne.sfx, through SahneOyun.sesKoprusu) and to the shell (Kabuk.ses, through SahneOyun.kabukSesi)
   Numbers shown to the player (RTP, max win, Mystery shares, spins, roses, the Last Keen floor) come from the engine and from
   math/report.json through game/demo-pack.js, never typed by hand. */
(function (root) {
  'use strict';
  const E = root.Motor, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'aw';                    // the brand of game/ui/ (tools/kit-kur.js installs it; tools/checks.js compares the two)
  const SLUG = 'banshee-keening', AD = 'Banshee Keening', SURUM = '1.0.0';
  const RP = (PK && PK.report) || {}, R = RP.modes || {};
  const rtp = id => (R[id] ? R[id].rtp.toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100, fmtX = v => Number(v).toLocaleString('en-US');
  const SYM = 'assets/art/pay/', BON = 'assets/art/bonus/', IN = 'assets/intro/';
  const MY = RP.mystery || { kinds: E.T.mystery.kinds, shares: E.T.mystery.p };
  const pay = k => Math.round(MY.shares[MY.kinds.indexOf(k)] * 100);
  const FS = E.T.fs, KN = E.KINDS, MO = E.MODES, BO = E.BONUS_OF;
  const FLOOR = FS.lastkeen.floor / 100, SR = E.T.screamRose.v;
  const ways = L => fmtX(L.reduce((a, n) => a * n, 1));
  const isim = id => (MO[id] && MO[id].label) || KN[id] || id;
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], bolge: null, basla: false, ses: null, hata: null };

  // the pay table: per WAY, in 1/1000 of the bet (E.T.pay). The kit's 'odeme' block takes whole hundredths only (a way pays 1.2 or 2.5
  // hundredths: orkestra/istekler-kit.md), so the game writes the same table (same data-ui names, same look) itself, in full at
  // the current bet, every time the rules open (oyun.kurallar is a function: the kit calls it on each open)
  const odeme = E.REG.slice().reverse().map(id => ({ ad: E.NAMES[id], gorsel: SYM + id + '.webp', milli: { 6: E.T.pay[id][3], 5: E.T.pay[id][2], 4: E.T.pay[id][1], 3: E.T.pay[id][0] } }));
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const tutarMilli = m => { try { const SO = root.SahneOyun; if (root.Kabuk && root.Kabuk.son && SO && SO.paraMilli) return SO.paraMilli(m); } catch (e) {} return '×' + (m / 1000); };
  const bahisMetni = () => { try { const k = root.Kabuk.son; return k.ui.para(k.durum().bet); } catch (e) { return ''; } };
  function odemeTablosu(so) {
    const w = (normal, social) => (so ? social : normal), b = bahisMetni();
    const satir = sy => '<span data-ui="rules-pay-item"><span data-ui="rules-pay-img"><img alt="' + esc(sy.ad) + '" draggable="false" src="' + sy.gorsel + '"></span><span data-ui="rules-pay-rows"><span data-ui="rules-pay-name">' + esc(sy.ad) + '</span>'
      + [6, 5, 4, 3].map(n => '<span data-ui="rules-pay-row" class="ui-kv"><span data-ui="rules-pay-n">' + n + '</span><b data-ui="rules-pay-amt">' + esc(tutarMilli(sy.milli[n])) + '</b></span>').join('') + '</span></span>';
    return [{ tip: 'metin', html: 'Each amount is the win of <b>one way</b>' + (b ? ' at the current ' + w('bet', 'play amount') + ' (' + esc(b) + ')' : '') + ', for 6, 5, 4 or 3 adjacent reels. A symbol&#39;s win is that amount × its number of ways × the banshee multipliers on them; in free spins and ' + isim('scream') + ' the spin&#39;s total is then multiplied by the rose window.' },
      { tip: 'metin', html: '<span data-ui="rules-pay">' + odeme.map(satir).join('') + '</span>' }];
  }

  // the rules page; social (stake.us): the same rules in the approved words (no pay / bet / buy / cost). The kit takes
  // kurallar.social.{how, pay, feat} when social=true; tools/checks.js `social` scans all.
  function kurallar(so) {
    const w = (normal, social) => (so ? social : normal);
    return {
      how: [
        { tip: 'metin', html: 'The board is the pointed window of a ruined chapel: <b>6 reels of 5-6-6-6-6-5 cells</b>, <b>' + ways(E.LAYOUTS[0]) + ' ways</b>. A symbol wins when it appears on <b>3 or more adjacent reels from the leftmost reel</b>, in any cell of each reel; the number of ways is the number of its cells on each reel multiplied together. All ways of a spin are added. Malfunction voids all ' + w('pays', 'wins') + ' and plays.' },
        { tip: 'metin', html: '<b>Banshee (Wild):</b> lands on reels 2 to 6 and at once covers her <b>whole reel</b> as one Wild with <b>×2</b>. She stands for every symbol except BONUS. A way through her reel counts her once and is multiplied by her multiplier; the multipliers of several banshees on one way are <b>added</b>. A way needs at least one real symbol.' },
        { tip: 'metin', html: '<b>The Keen:</b> after every spin each banshee walks <b>one reel to the left</b> and her multiplier grows by +1 (×2, ×3, ×4 … up to ×' + E.T.walkCap + '). In the base game the other reels spin again while a banshee is on the window (no BONUS on these spins, a new banshee can land); the round ends when the last banshee has walked off reel 1.' },
        { tip: 'metin', html: '<b>The Rose Window</b> (free spins and ' + isim('scream') + '): one multiplier for every win. In free spins every banshee that walks off the window adds her multiplier to it; it never goes down (×' + fmtX(E.T.roseCap) + ' at most).' },
      ],
      pay: odemeTablosu(so),
      feat: [
        { tip: 'ozellik', gorsel: SYM + 'W.webp', ad: 'Banshee Wild', html: 'Covers her whole reel with ×2 and walks one reel left after every spin, +1 each step. Multipliers on one way are added.' },
        { tip: 'ozellik', gorsel: SYM + 'S.webp', ad: 'BONUS', html: 'The silver comb lands at most once per reel, never under a banshee, and ' + w('pays', 'wins') + ' nothing itself. <b>' + BO.wake + '</b> BONUS start ' + isim('wake') + ', <b>' + BO.storm + '</b> start ' + isim('storm') + ', <b>' + BO.lastkeen + ' or more</b> start the hidden ' + isim('lastkeen') + '. In free spins 3 or more BONUS add <b>' + E.T.retrigger + ' spins</b> and multiply the rose window (' + E.T.maxSpins + ' free spins per bonus at most). When 2 BONUS are showing, the reels still turning slow down.' },
        { tip: 'ozellik', gorsel: BON + 'wake.webp', ad: isim('wake'), html: '<b>' + FS.wake.spins + ' free spins</b>, the rose window starts at <b>×' + FS.wake.rose + '</b>. Banshees stay from free spin to free spin and walk one reel each spin; walking off reel 1 she adds her multiplier to the rose window. A retrigger multiplies the rose by ×' + FS.wake.retriggerRose + '.' },
        { tip: 'ozellik', gorsel: BON + 'storm.webp', ad: isim('storm'), html: '<b>' + FS.storm.spins + ' free spins</b>, the rose window starts at <b>×' + FS.storm.rose + '</b>. A banshee lands on <b>every</b> free spin, and each one bounces back from the window\'s edge once, walking the other way and still growing. A retrigger multiplies the rose by ×' + FS.storm.retriggerRose + '.' },
        { tip: 'ozellik', gorsel: BON + 'lastkeen.webp', ad: isim('lastkeen'), html: 'A hidden bonus, ' + w('never for sale', 'never in the feature menu') + ': <b>' + BO.lastkeen + ' BONUS</b> or the ' + isim('mystery') + '. The window opens to <b>6-7-7-7-7-6 (' + ways(E.LAYOUTS[1]) + ' ways)</b>, <b>' + FS.lastkeen.spins + ' free spins</b>, the rose window starts at <b>×' + FS.lastkeen.rose + '</b>, three banshees land on reels 4, 5 and 6 on the first free spin and bounce back once; a retrigger multiplies the rose by ×' + FS.lastkeen.retriggerRose + '. <b>' + isim('lastkeen') + ' always ' + w('pays', 'wins') + ' at least ' + fmtX(FLOOR) + '× the ' + w('bet', 'play amount') + '</b>: while it is below that, one more free spin is played (after ' + FS.lastkeen.floorSpins + ' such spins the difference is added).' },
        { tip: 'ozellik', gorsel: BON + 'scream.webp', ad: isim('scream'), html: w('Costs ' + E.T.cost.scream + '× the bet', 'Can be played for ' + E.T.cost.scream + '× the play amount') + '. One round with no BONUS: <b>two banshees land together</b> on the first spin and walk with the Keen spins, and the rose window first jumps to ' + SR.slice(0, -1).map(v => '×' + v).join(', ') + ' or ×' + SR[SR.length - 1] + ', multiplying every win of the round. The letters are rarer. Every round has a win.' },
        { tip: 'ozellik', gorsel: BON + 'mystery.webp', ad: isim('mystery'), html: w('Costs ' + E.T.cost.mystery + '× the bet', 'Can be played for ' + E.T.cost.mystery + '× the play amount') + '. One spin that shows its result on the board: reels 1 and 2 always show a BONUS, and the BONUS that land on reels 3 to 6 decide: <b>3, 4 or 5</b> BONUS start ' + isim('wake') + ', ' + isim('storm') + ' or ' + isim('lastkeen') + '. The shares: <b>no bonus ' + pay('none') + '%</b> (the spin ' + w('pays', 'keeps') + ' its own wins) · ' + isim('wake') + ' ' + pay('wake') + '% · ' + isim('storm') + ' ' + pay('storm') + '% · <b>' + isim('lastkeen') + ' ' + pay('lastkeen') + '%</b>.' },
        { tip: 'ozellik', gorsel: BON + 'omen.webp', ad: isim('omen'), html: w('Costs ' + E.T.cost.omen + '× the bet per spin', 'Can be played for ' + E.T.cost.omen + '× the play amount per spin') + ': BONUS land far more often, every bonus comes more often. Nothing else changes. Stays on until switched off.' },
        { tip: 'ozellik', gorsel: BON + 'wake.webp', ad: w('Bought bonuses', 'Bonus features'), html: w('A bought ', 'A ') + isim('wake') + ' (' + w(E.T.cost.wake + '× the bet', E.T.cost.wake + '× the play amount') + ') or ' + isim('storm') + ' (' + w(E.T.cost.storm + '× the bet', E.T.cost.storm + '× the play amount') + ') opens with a regular spin that shows its ' + BO.wake + ' or ' + BO.storm + ' BONUS (that spin ' + w('pays', 'keeps') + ' its own wins). The maximum win is <b>' + fmtX(maks) + '×</b> the ' + w('bet', 'play amount') + ' in every mode; the round ends when it is reached.' },
      ],
    };
  }

  // moving emblems for the buy cards (ui-core 0.4.0 amblemKatman): the game's own sprites, each with its own idle motion
  const kat = (src, hareket, olcek, x, y) => Object.assign({ src, hareket, olcek }, x != null ? { x, y } : {});
  const AMB = {
    omen: [kat(IN + 'hale.webp', 'donme', 1), kat(BON + 'omen.webp', 'salinim', 0.9)],
    scream: [kat(IN + 'rose.webp', 'donme', 0.95), kat('assets/art/maskot/head_scream.webp', 'titreme', 0.62, 0.5, 0.58)],
    wake: [kat(IN + 'hale.webp', 'nabiz', 1), kat(BON + 'wake.webp', 'yuzme', 0.95)],
    storm: [kat(IN + 'hale.webp', 'parilti', 1), kat(BON + 'storm.webp', 'salinim', 0.95)],
    mystery: [kat(IN + 'rose.webp', 'donme', 0.9), kat(BON + 'mystery.webp', 'nabiz', 0.9)],
  };

  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    return {
      ad: AD, surum: SURUM, marka, accent: '#1fb8c8', accentInk: '#04161a', logo: 'assets/art/logo/logo.webp',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],
      modlar: [
        { id: 'base', tur: 'taban', ad: isim('base'), rtp: rtp('base'), maks },
        { id: 'omen', tur: 'acKapa', ad: isim('omen'), cumle: 'BONUS land far more often: every bonus comes more often.', oynaklik: 2, amblem: BON + 'omen.webp', amblemKatman: AMB.omen, etiket: 'ANTE', rtp: rtp('omen'), maks },
        { id: 'scream', tur: 'acKapa', ad: isim('scream'), cumle: 'Two banshees land together; the rose window jumps to x' + SR[0] + ' up to x' + SR[SR.length - 1] + '.', oynaklik: 4, amblem: BON + 'scream.webp', amblemKatman: AMB.scream, etiket: '1 ROUND', rtp: rtp('scream'), maks },
        { id: 'wake', tur: 'al', ad: isim('wake'), cumle: FS.wake.spins + ' free spins; banshees walk into the rose window and grow it.', oynaklik: 3, amblem: BON + 'wake.webp', amblemKatman: AMB.wake, etiket: FS.wake.spins + ' SPINS', rtp: rtp('wake'), maks },
        { id: 'storm', tur: 'al', ad: isim('storm'), cumle: FS.storm.spins + ' free spins from rose x' + FS.storm.rose + '; a banshee every spin, each bounces once.', oynaklik: 4, amblem: BON + 'storm.webp', amblemKatman: AMB.storm, etiket: FS.storm.spins + ' SPINS', rtp: rtp('storm'), maks },
        { id: 'mystery', tur: 'acKapa', ad: isim('mystery'), cumle: 'One spin, its BONUS decide: no bonus ' + pay('none') + '%, Wake ' + pay('wake') + '%, Storm ' + pay('storm') + '%, the hidden Last Keen ' + pay('lastkeen') + '%.', oynaklik: 5, amblem: BON + 'mystery.webp', amblemKatman: AMB.mystery, etiket: '1 SPIN', rtp: rtp('mystery'), maks },
        { id: 'lastkeen', tur: 'gizli', ad: isim('lastkeen') },
      ],
      bonuslar: {
        wake: { ad: isim('wake'), kural: 'Banshees walk off the window into the rose and grow it.', gorsel: BON + 'wake.webp', kart: BON + 'wake.webp' },
        storm: { ad: isim('storm'), kural: 'Rose x' + FS.storm.rose + '. A banshee every spin; each bounces back once.', gorsel: BON + 'storm.webp', kart: BON + 'storm.webp' },
        lastkeen: { ad: isim('lastkeen'), kural: 'The window opens: ' + ways(E.LAYOUTS[1]) + ' ways, rose x' + FS.lastkeen.rose + ', at least ' + fmtX(FLOOR) + 'x.', gorsel: BON + 'lastkeen.webp', kart: BON + 'lastkeen.webp' },
      },
      // ui-core 0.4.0: the living intro: the signature feature (The Keen, the walking ghost column), the bonus count, the max win
      giris: {
        arka: IN + 'bg.webp', arkaBulanik: 8, arkaKarart: 0.3,
        kartlar: [
          { tur: 'ozellik', baslik: 'The Keen', metin: 'Each banshee walks left every spin and grows +1.',
            katmanlar: [kat(IN + 'hale.webp', 'donme', 1.05), kat(IN + 'column.webp', 'salinim', 0.95), kat(IN + 'banshee.webp', 'yuzme', 0.62, 0.5, 0.6)] },
          { tur: 'bonuslar' },
          { tur: 'maks', gorsel: IN + 'rose.webp' },
        ] },
      paneller: [
        { gorsel: SYM + 'W.webp', baslik: 'The Keen', metin: 'Each banshee walks left every spin and grows +1.' },
        { gorsel: BON + 'lastkeen.webp', baslik: 'Rose Window', metin: 'Banshees leaving the window grow the rose multiplier.' },
        { gorsel: IN + 'rose.webp', baslik: 'Win up to ' + fmtX(maks) + 'x', metin: 'The Last Keen opens the window: ' + ways(E.LAYOUTS[1]) + ' ways.' },
      ],
      kurallar: s => kurallar(!!(s && s.social)),
      metin: { en: {}, tr: {} },
      esikler: SO.esikler,

      // ---- stage bridge ----
      async yukle(ilerleme) {
        sesKur(o.ui);
        await SO.yukle({ host: o.sahne, marka, ui: o.ui }, ilerleme);
        SO.para = yuzdeBirlik => { const k = root.Kabuk.son, d = k.durum(); return k.ui.para(Number.isInteger(yuzdeBirlik) ? root.AW.money.payout(d.bet, yuzdeBirlik) : Math.round(d.bet * yuzdeBirlik / 100), { win: true }); };
        // a way's amount (and its count while the rose multiplies it) in thousandths of the bet
        SO.paraMilli = milli => { const k = root.Kabuk.son, d = k.durum(); return k.ui.para(Math.round(d.bet * milli / 1000), { win: true }); };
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
