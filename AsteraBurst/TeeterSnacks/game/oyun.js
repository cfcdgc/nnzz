/* oyun.js — Teeter Snacks' game object for the shell (Kabuk, ui-core 0.4.0 API.md §2-3, AsteraBurst pill) and the wiring between
   shell, stage and sound.
     - the choice on the pill: COINS 1 / 3 / 5 (each option is its own math mode); the SHELF is picked on the stage (the colour cards
       or a shelf behind the glass): the options' modes follow the shelf (<shelf><coins>, all with the same RTP and cost = coins)
     - the verb VEND; BEST over the pill; no TOTAL strip (the round's number sits on the machine)
     - the one special round, SHAKE THE MACHINE 60x, is the yellow flyer on the stage (Kabuk.son.ozellik('shake'), the kit's confirmation)
     - the rules page: every number from math/report.json through game/demo-pack.js and from engine.js (never typed by hand)
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with two packs (the AsteraBurst interface pack from the kit, then the game's own)                         */
(function (root) {
  'use strict';
  const E = root.TeeterEngine, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'burst-ab', SLUG = 'teeter-snacks', AD = 'Teeter Snacks', SURUM = '1.0.0';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? R[id].rtp.toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100;
  const n0 = (v, d) => Number(v).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: d === undefined ? 0 : d });
  const fx = v => '×' + n0(v / 100, 2);
  const A = 'assets/art/';
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], secim: [], raf: [], bolge: null, basla: false, ses: null, hata: null };
  const RAFLAR = E.SHELF_ORDER, SH = E.SHELVES;
  const ADLAR = { goldrow: 'Gold Row', candy: 'Candy', soda: 'Soda', chips: 'Chips' };

  // ---- the rules page; social: no bet / buy / pay-for / cost wording ----
  function kurallar(sos) {
    const bet = sos ? 'the play amount' : 'the bet', bets = sos ? 'play amounts' : 'bets', one = sos ? 'one play amount' : 'one bet';
    const pc = v => n0(v, 2) + '%';
    const oc = m => (R[m] && R[m].outcomes && R[m].outcomes.perCoinPct) || {};
    const how = [
      { tip: 'metin', html:
        `An old snack machine at a night gas station has <b>4 shelves of 5 spirals</b>. The front snack of every spiral wears its <b>price tag</b> ` +
        `(× ${bet}), printed on the shelf's lip and always in view. Pick a <b>shelf</b> on the machine, pick <b>1, 3 or 5 COINS</b> and press <b>VEND</b>.` },
      { tip: 'metin', html:
        `Every coin keys one spiral of the picked shelf (the code lights on the red display, e.g. C4; several coins key different spirals; 5 coins key the whole shelf). ` +
        `The spiral turns, the snack slides to the edge and teeters, then <b>exactly one thing happens</b>: it sticks, it drops, it is kicked down, the spiral dumps, or a golden ticket falls out (below). ` +
        (sos ? `Each coin is worth ${one}: 1, 3 or 5 coins play 1, 3 or 5 times ${bet} (the pill shows the TOTAL). The round wins the <b>sum</b> of what all its coins drop.`
          : `Each coin costs ${one}: 1, 3 or 5 coins cost 1, 3 or 5 times ${bet} (the pill shows the TOTAL). The round wins the <b>sum</b> of what all its coins drop.`) },
      { tip: 'metin', html:
        `<b>Controls of this game.</b> Tap a <b>colour card</b> on the left (or a shelf behind the glass) to pick the shelf. <b>COINS</b> on the pill picks 1, 3 or 5. ` +
        `<b>VEND</b> plays; pressing it again during a round (or Space) shows its end at once and never changes a result. The yellow <b>SHAKE 60×</b> flyer on the wall opens Shake The Machine. ` +
        `The number over the tray shows the round's running total (× ${bet}); <b>BEST</b> above the pill is your best win of this session. Snacks that land in the tray stay there as a picture only: they never change a result.` },
    ];
    const tablo = RAFLAR.map(s => `<b>${ADLAR[s]}</b> (${SH[s].code}): tags ${SH[s].tags.map(fx).join(', ')}. Per coin: sticks ${pc(oc(s + '1').stuck || 0)}, drops ${pc(oc(s + '1').drop || 0)}, ` +
      `kick ${pc(oc(s + '1').kick || 0)}, dump ${pc(oc(s + '1').dump || 0)}, golden ticket ${pc(oc(s + '1').ticket || 0)}.`).join('<br>');
    const pay = [
      { tip: 'ozellik', gorsel: A + 'props/snack_soda.webp', ad: 'What a coin can do', html:
        `<b>STUCK:</b> the snack hangs behind the glass: nothing.<br>` +
        `<b>DROP:</b> the snack falls into the tray: its <b>tag</b> is won.<br>` +
        `<b>KICK:</b> the snack sticks, then the night-shift girl kicks the machine: that snack <b>and the one behind it</b> fall: <b>2 × the tag</b>.<br>` +
        `<b>DUMP:</b> the spiral jams on and empties itself: <b>3 to 6 snacks</b> fall: that many × the tag (3: ${n0(E.DUMP_N.p[0] * 100)}%, 4: ${n0(E.DUMP_N.p[1] * 100)}%, 5: ${n0(E.DUMP_N.p[2] * 100)}%, 6: ${n0(E.DUMP_N.p[3] * 100)}%).<br>` +
        `<b>GOLDEN TICKET:</b> the snack falls with a golden ticket inside: the tag <b>× ${E.TICKET_G.v.join(', ×')}</b> (${E.TICKET_G.p.map(p => n0(p * 100) + '%').join(' / ')}).` },
      { tip: 'ozellik', gorsel: A + 'decor/card_goldrow.webp', ad: 'The four shelves', html:
        `The shelves differ in their tags and in how often a snack sticks (the stuck snacks drawn on each colour card: 4 = almost always, 1 = rarely). ` +
        `All shelves and all coin counts return the same.<br>${tablo}` },
      { tip: 'ozellik', gorsel: A + 'decor/nightbox.webp', ad: 'Night Shift', html:
        `Every kick rocks the machine and the <b>NIGHT SHIFT</b> box on its roof teeters. Rarely it falls: the whole machine empties and the round wins ` +
        `<b>${E.NIGHT.v.map(v => fx(v)).join(', ')}</b> ${bet} (${E.NIGHT.p.map(p => n0(p * 100) + '%').join(' / ')}) on top of the kick. The box can fall only once in a round. ` +
        `A coin knocks it down 1 in <b>${n0(1 / E.Q_NIGHT)}</b>; a 5-coin round 1 in <b>${n0((R.soda5 && R.soda5.outcomes.nightShiftOneIn) || 0)}</b>.` },
    ];
    const feat = [
      { tip: 'ozellik', gorsel: A + 'decor/flyer.webp', ad: sos ? 'Shake The Machine' : 'Shake The Machine (60×)', html:
        `<b>Shake The Machine — ${n0(E.MODES.shake.cost)}× ${bet}.</b> The girl kicks and shoves the machine: <b>all 20 front snacks</b> (every shelf) teeter at once. ` +
        `Each one falls with a chance of ${n0(E.SHAKE_FALL.goldrow * 100)}% (its tag is won), <b>one spiral always dumps</b> (3 to 6 snacks), and the NIGHT SHIFT box falls 1 in <b>${n0(1 / E.Q_SHAKE_NIGHT)}</b>. ` +
        `Every Shake wins something; half of them win at least <b>${fx(((R.shake && R.shake.dist && R.shake.dist.median) || 0) * 100)}</b> ${bet}. Open it with the yellow flyer on the wall; the kit asks to confirm.` },
      { tip: 'metin', html:
        `Max win: <b>${n0(maks)}×</b> ${bet} in every mode, reached only by ordinary rounds (the Night Shift box); reaching it ends the round. ` +
        `Theoretical return to player (RTP): <b>${rtp('soda1')}</b> in every mode (every shelf, 1, 3 or 5 coins, and Shake The Machine). ` +
        `What every coin does is decided when the round starts; the machine only shows it. How a snack teeters and how it falls is decoration and never tells the result. ` +
        `How often a round wins something (1 coin): ${RAFLAR.map(s => ADLAR[s] + ' 1 in ' + n0(R[s + '1'] ? R[s + '1'].hitOneIn : 0, 2)).join(', ')}.` },
    ];
    void bets;
    return { how, pay, feat };
  }

  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    // the pill's choice: the number of coins; the stage's shelf picks which modes these options are
    const secim = { tur: 'adet', etiket: 'COINS', secenekler: [{ etiket: '1', mod: 'soda1' }, { etiket: '3', mod: 'soda3' }, { etiket: '5', mod: 'soda5' }] };
    const rafKur = raf => { secim.secenekler.forEach((x, i) => { x.mod = raf + [1, 3, 5][i]; }); kayit.raf.push(raf); };
    SO.secimDinle = raf => rafKur(raf);
    // 3 or 5 COINS raise the price of every pull: the first switch away from 1 coin asks once with the kit's confirmation card, which
    // shows the new price per round (Stake rule [31]); it then stays on without asking until the player is back on 1 coin.
    let adetOnay = false, adetGeri = false, adetBekleyen = null;
    const kabuk = () => root.Kabuk && root.Kabuk.son;
    function adetSor(i) {
      const K = kabuk(), d = K.durum(), n = [1, 3, 5][i], price = d.bet * n, sos = !!d.social;
      adetGeri = true; try { K.secim(0); } finally { adetGeri = false; }
      adetBekleyen = i;
      K.ui.open('confirm', { id: 'coins' + n, kind: 'toggle', name: n + ' Coins', art: null, price, balanceAfter: d.balance - price, sticky: true,
        desc: 'Every pull keys ' + n + ' spirals of the picked shelf: ' + n + ' × ' + (sos ? 'the play amount' : 'the bet') + ' per round.' });
    }
    root.document.addEventListener('click', e => {
      const b = e.target && e.target.closest && e.target.closest('[data-ui="confirm-ok"]'), i = adetBekleyen;
      if (!b || i === null || b.dataset.id !== 'coins' + [1, 3, 5][i]) return;
      adetBekleyen = null; adetOnay = true; setTimeout(() => { const K = kabuk(); if (K) K.secim(i); }, 0);
    }, true);
    const modlar = [];
    for (const s of ['soda', 'goldrow', 'candy', 'chips']) for (const n of [1, 3, 5]) modlar.push({ id: s + n, tur: 'taban', ad: ADLAR[s] + ' · ' + n + (n === 1 ? ' coin' : ' coins'), rtp: rtp(s + n), maks });
    modlar.push({ id: 'shake', tur: 'al', ad: 'Shake The Machine', cumle: 'Kicks and shoves: all 20 front snacks teeter at once; at least one always drops.',
      oynaklik: 3, amblem: A + 'decor/flyer.webp', rtp: rtp('shake'), maks });
    return {
      ad: AD, surum: SURUM, marka, accent: '#ffc93a', accentInk: '#2a1208',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],
      secim, eylem: { en: 'VEND', tr: 'AL', social: 'VEND' }, enIyi: true,
      secildi(x) {
        if (adetGeri) return;
        if (x.i === 0) adetOnay = false; else if (!adetOnay && kabuk()) { adetSor(x.i); return; }
        kayit.secim.push([x.i, x.mod]); SO.adetSec([1, 3, 5][x.i] || 1);
      },
      modlar,
      bonuslar: { shake: { ad: 'Shake The Machine', kural: 'All 20 front snacks teeter at once.', gorsel: A + 'decor/flyer.webp' } },
      logo: A + 'ui/logo.webp',
      giris: {
        arka: 'assets/intro/bg.webp', arkaBulanik: 8, arkaKarart: 0.3,
        kartlar: [
          { tur: 'ozellik', baslik: 'Pick a shelf', metin: 'Tags are printed on the lip. Will the snack drop or stick?',
            katmanlar: [{ src: A + 'decor/card_goldrow.webp', hareket: 'salinim', olcek: 0.9, x: 0.5, y: 0.5 }, { src: A + 'props/snack_goldrow.webp', hareket: 'titreme', olcek: 0.5, x: 0.5, y: 0.56 }] },
          { tur: 'ozellik', baslik: 'Shake The Machine', metin: '60×: kick the machine and all 20 front snacks teeter at once.',
            katmanlar: [{ src: A + 'decor/flyer.webp', hareket: 'salinim', olcek: 0.95, x: 0.5, y: 0.5 }] },
          { tur: 'maks', gorsel: A + 'decor/nightbox.webp', metin: 'When the NIGHT SHIFT box falls off the roof.' },
        ] },
      kurallar: Object.assign(kurallar(false), { social: kurallar(true) }),
      metin: { en: {}, tr: {} },

      // ---- stage bridge ----
      async yukle(ilerleme) { sesKur(o.ui); await SO.yukle({ host: o.sahne, marka }, ilerleme); },
      yerlestir(bolge) { kayit.bolge = bolge; SO.yerlestir(bolge); },
      basla() { kayit.basla = true; if (SO.logoAc) SO.logoAc(); if (root.Ses) { root.Ses.kilitAc(); root.Ses.muzik('base'); } },
      async playRound(round, hooks, ctx) {
        kayit.rounds.push({ id: round.id, mode: round.mode, amount: round.amount, pm: round.payoutMultiplier, ctx: Object.assign({}, ctx) });
        // a resumed round or a replay may come on another shelf: the pill's options follow it
        const M = E.MODES[round.mode]; if (M && M.shelf) rafKur(M.shelf);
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

  // ---- sound: the AsteraBurst interface pack (from the kit, never changed) + the game's own pack; one engine for stage and shell
  function sesKur(ui) {
    const Ses = root.Ses; if (!Ses) return;
    Ses.kur({ packs: [{ base: ui + 'ses/' }, { base: 'assets/ses/' }], key: SLUG });
    root.Sahne.sfx.bagla((ad, op) => Ses.cal(ad, op));
    root.Kabuk.ses.bagla((ad, op) => Ses.cal(ad, op), { sayim: 'count_loop', sayimBitti: 'count_end', kademe: 'tier_up', maks: 'max_win', bonusKart: 'shake_start', toplamKart: 'count_end', uyari: 'ui_error' });
  }

  root.Oyun = {
    MARKA, SLUG, AD, SURUM,
    baslat(o) { return root.Kabuk.baslat({ host: o.host, oyun: oyunNesnesi(o) }); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
