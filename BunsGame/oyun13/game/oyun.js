/* oyun.js — Hyena Overdue (BunsGame game 13, BG38): the game object handed to the shell (Kabuk, ui-core API.md §2) and the
   wiring between shell, stage and sound. Shape copied from kits/sablon-oyun; the content is this game's.
     - modes, rules (normal + social written field by field), the welcome cards, bonus cards: data the shell shows
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with two packs (BunsGame interface sounds from the kit, then the game's own pack), bound to the stage
       hook (Sahne.sfx, filtered by SahneOyun.sesSuz) and to the shell (Kabuk.ses)
   Numbers shown to the player (RTP, max win, Mystery shares, how often bonuses come) are read from math/report.json
   (game/demo-pack.js) and from the engine's own tables (Motor.T), never typed by hand. */
(function (root) {
  'use strict';
  const E = root.Motor, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'buns';
  const SLUG = 'hyena-overdue', AD = 'Hyena Overdue', SURUM = '1.0.0';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? Number(R[id].rtp).toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100;
  const ART = 'assets/art/', SYM = ART + 'sym/', BON = ART + 'bonus/';
  const T = E.T, C = E.MODES;
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], bolge: null, basla: false, ses: null, hata: null };

  // the Mystery Lot shares are the engine's exact published weights (60 / 32 / 8)
  const MY = { tow: Math.round(T.mystery.tow * 100), impound: Math.round(T.mystery.impound * 100), repo: Math.round(T.mystery.repo * 100) };
  // how much more often a bonus starts with Late Notice (report.json: base vs latenotice "oneIn" of every bonus)
  const sik = m => { const b = (R[m] && R[m].bonuses) || {}; let p = 0; for (const k of Object.keys(b)) p += 1 / b[k].oneIn; return p; };
  const anteKat = sik('base') > 0 ? Math.round(sik('latenotice') / sik('base')) : 13;
  const oran = k => T.rate[k].map(v => '×' + v).join(' → ');
  const ADLAR = { L1: 'Ten', L2: 'Jack', L3: 'Queen', L4: 'King', L5: 'Ace', H5: 'Bathtub', H4: 'Gramophone', H3: 'Chandelier', H2: 'Gold Record', H1: 'Diamond Collar' };
  const RESIM = { L1: '10', L2: 'J', L3: 'Q', L4: 'K', L5: 'A', H5: 'tub', H4: 'gramophone', H3: 'chandelier', H2: 'record', H1: 'collar' };
  const sirasi = k => { const [a, b] = T.level[k]; return E.REG.slice(a, b).map(id => ADLAR[id]).join(', '); };
  const noticeDamga = T.stamp.notice.map(x => '×' + x[0]).join(' · ');

  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    // every player-readable text has a social twin written by hand (no blind word swap; ui-core API.md §6)
    const ikiz = (x, soc) => { for (const [k, v] of Object.entries(soc)) x[k + 'Social'] = v; return x; };
    const parlak = (x, y, olcek) => ({ src: ART + 'fx/sparkle.webp', hareket: 'parilti', olcek: olcek || 0.32, x, y });
    return {
      ad: AD, surum: SURUM, marka, accent: '#ffb21e', accentInk: '#1a1414', logo: ART + 'logo/logo.webp',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.4, 1, 2, 4, 10, 20, 50, 100],

      modlar: [
        { id: 'base', tur: 'taban', ad: 'Base game', rtp: rtp('base'), maks },
        ikiz({ id: 'latenotice', tur: 'acKapa', ad: 'Late Notice', cumle: 'BONUS beacons land more often: Tow Night starts about ' + anteKat + ' times as often.', oynaklik: 2, amblem: BON + 'latenotice.webp',
          amblemKatman: [{ src: BON + 'latenotice.webp', hareket: 'salinim', olcek: 0.95 }, parlak(0.78, 0.22)], rtp: rtp('latenotice'), maks },
          { cumle: 'BONUS beacons land more often: Tow Night starts about ' + anteKat + ' times as often.' }),
        ikiz({ id: 'finalnotice', tur: 'acKapa', ad: 'Final Notice', etiket: '1 SPIN', cumle: 'One spin with 10s and Jacks already towed and three big LATE FEE stamps (' + noticeDamga + '). At least ' + T.notice.floor / 100 + '× back.', oynaklik: 3, amblem: BON + 'finalnotice.webp',
          amblemKatman: [{ src: BON + 'finalnotice.webp', hareket: 'nabiz', olcek: 0.95 }, parlak(0.24, 0.26)], rtp: rtp('finalnotice'), maks },
          { cumle: 'One spin with 10s and Jacks already towed and three big LATE FEE stamps (' + noticeDamga + '). Wins at least ' + T.notice.floor / 100 + '× the play amount.' }),
        ikiz({ id: 'townight', tur: 'al', ad: 'Tow Night', cumle: T.spins.tow + ' free spins. Every ' + T.need.tow + ' SEIZED tags tow the cheapest symbol away; the Overdue rate grows ' + oran('tow') + '.', oynaklik: 3, amblem: BON + 'townight.webp',
          amblemKatman: [{ src: BON + 'townight.webp', hareket: 'nabiz', olcek: 0.95 }, parlak(0.5, 0.18, 0.4)], rtp: rtp('townight'), maks },
          { cumle: T.spins.tow + ' free spins. Every ' + T.need.tow + ' SEIZED tags tow the cheapest symbol away; the Overdue rate grows ' + oran('tow') + '.' }),
        ikiz({ id: 'impound', tur: 'al', ad: 'Impound', cumle: T.spins.impound + ' free spins, sticky LATE FEE stamps that grow each spin, a tow every ' + T.need.impound + ' tags; rate ' + oran('impound') + '.', oynaklik: 4, amblem: BON + 'impound.webp',
          amblemKatman: [{ src: BON + 'impound.webp', hareket: 'titreme', olcek: 0.95 }, parlak(0.7, 0.3)], rtp: rtp('impound'), maks },
          { cumle: T.spins.impound + ' free spins, sticky LATE FEE stamps that grow each spin, a tow every ' + T.need.impound + ' tags; rate ' + oran('impound') + '.' }),
        ikiz({ id: 'mysterylot', tur: 'acKapa', ad: 'Mystery Lot', cumle: 'Always a bonus: count the beacons that land. 3 Tow Night (' + MY.tow + '%), 4 Impound (' + MY.impound + '%), 5 the hidden Repo King (' + MY.repo + '%).', oynaklik: 5, amblem: BON + 'mysterylot.webp', rtp: rtp('mysterylot'), maks },
          { cumle: 'Always a bonus: count the beacons that land. 3 Tow Night (' + MY.tow + '%), 4 Impound (' + MY.impound + '%), 5 the hidden Repo King (' + MY.repo + '%).' }),
        { id: 'repo', tur: 'gizli', ad: 'Repo King' },
      ],
      bonuslar: {
        tow: ikiz({ ad: 'Tow Night', kural: 'SEIZED tags tow the cheapest symbol off the reels. Overdue rate ' + oran('tow') + ' on every win.', gorsel: BON + 'townight.webp', kart: BON + 'townight.webp' },
          { kural: 'SEIZED tags tow the cheapest symbol off the reels. Overdue rate ' + oran('tow') + ' on every win.' }),
        impound: ikiz({ ad: 'Impound', kural: 'Sticky LATE FEE stamps gain +1 every spin. A tow every ' + T.need.impound + ' tags; rate up to ×' + T.rate.impound[T.rate.impound.length - 1] + '.', gorsel: BON + 'impound.webp', kart: BON + 'impound.webp' },
          { kural: 'Sticky LATE FEE stamps gain +1 every spin. A tow every ' + T.need.impound + ' tags; rate up to ×' + T.rate.impound[T.rate.impound.length - 1] + '.' }),
        repo: ikiz({ ad: 'Repo King', kural: 'Only treasures on the reels, sticky stamps up to ×' + T.repo.max + '. The King pays at least ' + T.floor / 100 + '×.', gorsel: BON + 'repoking.webp', kart: BON + 'repoking.webp' },
          { kural: 'Only treasures on the reels, sticky stamps up to ×' + T.repo.max + '. The King wins at least ' + T.floor / 100 + '× the play amount.' }),
      },
      // the welcome screen (ui-core 0.4.0): the signature extra bonus, the bonus count, the max win
      giris: {
        arka: ART + 'sahne/bg.webp', arkaBulanik: 8, arkaKarart: 0.3, logo: ART + 'logo/logo.webp',
        kartlar: [
          ikiz({ tur: 'ozellik', baslik: 'Seized & Towed', metin: 'Collect SEIZED tags: the crane tows the cheapest symbol away.',
            katmanlar: [{ src: ART + 'sym/seized.webp', hareket: 'salinim', olcek: 0.62, x: 0.36, y: 0.6 }, { src: ART + 'sahne/hook.webp', hareket: 'yuzme', olcek: 0.5, x: 0.68, y: 0.42 }, parlak(0.2, 0.25)] },
            { baslik: 'Seized & Towed', metin: 'Collect SEIZED tags: the crane tows the cheapest symbol away.' }),
          { tur: 'bonuslar' },
          { tur: 'maks', gorsel: ART + 'sym/collar.webp' },
        ] },
      paneller: [
        ikiz({ gorsel: ART + 'sym/wild.webp', baslik: 'LATE FEE stamps', metin: 'The hyena slams ×2 and ×3 stamps onto the board; far bigger ones in the bonuses.' }, { baslik: 'LATE FEE stamps', metin: 'The hyena slams ×2 and ×3 stamps onto the board; far bigger ones in the bonuses.' }),
        ikiz({ gorsel: ART + 'sym/seized.webp', baslik: 'Seized & Towed', metin: 'Tags tow the cheapest symbol away in the bonus.' }, { baslik: 'Seized & Towed', metin: 'Tags tow the cheapest symbol away in the bonus.' }),
        ikiz({ gorsel: ART + 'sym/collar.webp', baslik: 'Win up to ' + maks.toLocaleString('en-US') + '×', metin: 'The Overdue rate multiplies every bonus win.' }, { baslik: 'Win up to ' + maks.toLocaleString('en-US') + '×', metin: 'The Overdue rate multiplies every bonus win.' }),
      ],
      kurallar: Object.assign(kurallar(false), { social: kurallar(true) }),
      metin: { en: {}, tr: {} },
      esikler: SO.esikler,

      // ---- stage bridge ----
      async yukle(ilerleme) {
        sesKur(o.ui);
        await SO.yukle({ host: o.sahne, marka }, ilerleme);
        SO.para = yuzdeBirlik => { const k = root.Kabuk.son, d = k.durum(); return k.ui.para(root.AW.money.payout(d.bet, yuzdeBirlik), { win: true }).replace(/[^0-9.,]/g, ''); };
      },
      yerlestir(bolge) { kayit.bolge = bolge; SO.yerlestir(bolge); },
      basla() { kayit.basla = true; if (root.Ses) { root.Ses.kilitAc(); root.Ses.muzik('base'); root.Ses.ortam('amb_yard'); } },
      async playRound(round, hooks, ctx) {
        kayit.rounds.push({ id: round.id, mode: round.mode, amount: round.amount, pm: round.payoutMultiplier, ctx: Object.assign({}, ctx) });
        const h = {}; for (const k of Object.keys(hooks)) h[k] = a => { kayit.kanca.push(k); kayit.son[k] = a || null; return hooks[k](a); };
        if (Q.get('patla') === '1' && /^(127\.0\.0\.1|localhost)$/.test(root.location.hostname)) throw new Error('the stage broke on purpose (test switch)');
        try { await SO.oynat(round, h, ctx); } catch (e) { kayit.hata = String(e && e.stack || e); throw e; }
      },
      bonusGiris(ctx) { kayit.giris = (kayit.giris || []).concat([{ kind: ctx.kind, spins: ctx.spins, hizli: ctx.hizli, sosyal: ctx.sosyal }]); return SO.bonusGiris(ctx); },
      bonusGirisBitti(o) { return SO.bonusGirisBitti(o); },
      sayimSahnesi(tur, ctx) { kayit.toplam = (kayit.toplam || []).concat([{ tur, kind: ctx && ctx.kind, capped: !!(ctx && ctx.capped), hizli: !!(ctx && ctx.hizli) }]); return SO.sayimSahnesi(tur, ctx); },
      sayimSahnesiBitti(tur, o) { return SO.sayimSahnesiBitti(tur, o); },
      slam() { kayit.slam++; SO.slam(); },
      skip() { kayit.skip++; SO.skip(); },
      hiz(carpan, durum, quick) { kayit.hiz.push([carpan, durum, !!quick]); SO.hiz(carpan, durum, quick); },
      // the shell's mode toast sits on the board's bottom row: gone when the reels start
      bosta(durum) { kayit.bosta.push(durum); if (durum === 'donuyor') { try { root.Kabuk.son.ui.toast(''); } catch (e) {} } SO.bosta(durum); },
      sesAyar(a) { kayit.ses = a; if (root.Ses) { root.Ses.sessiz(!!a.muted); root.Ses.seviye({ sfx: a.sfx, music: a.music }); } },
    };
  }

  // the rules page; soc = the stake.us wording of the same sentences (no bet / pay / paid / cost / buy ...)
  function kurallar(soc) {
    const S = (n, z) => (soc ? z : n);
    const pay = E.REG.slice().reverse().map(id => ({ ad: ADLAR[id], gorsel: SYM + RESIM[id] + '.webp', odemeler: { 6: T.pay[id][3], 5: T.pay[id][2], 4: T.pay[id][1], 3: T.pay[id][0] } }));
    const MRTP = ['base', 'latenotice', 'finalnotice', 'townight', 'impound', 'mysterylot'].map(m => C[m].label + ' ' + rtp(m)).join(' · ');
    return {
      how: [
        { tip: 'metin', html: 'The board is the bed of the hyena\'s tow truck: <b>6 reels and 5 rows</b>, <b>15,625 ways</b>. A way wins with <b>3 to 6</b> of the same symbol on adjacent reels, starting from the leftmost reel; a symbol may stand on any row of each reel. ' + S('The table shows the pay of <b>one way</b> for the current bet.', 'The table shows the win of <b>one way</b> for the current play amount.') },
        { tip: 'metin', html: S('A symbol\'s ways pay (pay per way) × (number of ways). All winning symbols of a spin are added.', 'A symbol\'s ways win (win per way) × (number of ways). All winning symbols of a spin are added.') + ' In the bonuses the spin win is then multiplied by the <b>Overdue rate</b> (the round red badge on the rail).' },
        { tip: 'metin', html: 'Maximum win: <b>' + maks.toLocaleString('en-US') + S('× the bet</b> per round; when it is reached the round ends and pays the maximum.', '× the play amount</b> per round; when it is reached the round ends with the maximum win.') + ' RTP by mode: ' + MRTP + '.' },
      ],
      pay: [{ tip: 'odeme', semboller: pay }],
      feat: [
        { tip: 'ozellik', gorsel: SYM + 'wild.webp', ad: 'LATE FEE stamp (WILD)', html: S('Lands on <b>reels 2 to 6</b> (at most one per reel) and stands for every paying symbol. Its multiplier (×2 or ×3 in the base game) is <b>added</b> to its reel\'s count: one stamp ×3 alone on a reel counts as 3 symbols for every way through it. It has no pay of its own.', 'Lands on <b>reels 2 to 6</b> (at most one per reel) and stands for every winning symbol. Its multiplier (×2 or ×3 in the base game) is <b>added</b> to its reel\'s count: one stamp ×3 alone on a reel counts as 3 symbols for every way through it. It has no win of its own.') },
        { tip: 'ozellik', gorsel: SYM + 'bonus.webp', ad: 'BONUS beacon', html: S('It has no pay of its own. ', 'It has no win of its own. ') + 'At most one per reel, counted anywhere: <b>3 beacons</b> start Tow Night, <b>4</b> start Impound, <b>5 or 6</b> start the hidden <b>Repo King</b>. In Tow Night and Impound, 2 or more beacons on a free spin add <b>' + T.retrigger + ' spins</b> (' + T.maxSpins + ' at most).' },
        { tip: 'ozellik', gorsel: SYM + 'seized.webp', ad: 'SEIZED tag (the extra bonus)', html: S('It has no pay of its own. ', 'It has no win of its own. ') + 'Lands only in the bonuses (at most one per reel) and is collected on the rail. When enough tags are collected, the hyena pulls the lever: <b>the cheapest symbol still on the reels is towed away</b> and never lands again in that bonus, so the remaining symbols land more often, and the <b>Overdue rate</b> steps up. The tow counts from the next spin. Order: 10, J, Q, K, A, then the Bathtub.' },
        { tip: 'ozellik', gorsel: BON + 'townight.webp', ad: 'Tow Night', html: '<b>' + T.spins.tow + ' free spins</b>. Every <b>' + T.need.tow + ' tags</b> tow one symbol (up to ' + sirasi('tow') + '). Overdue rate <b>' + oran('tow') + '</b>. LATE FEE stamps ×2 or ×3.' },
        { tip: 'ozellik', gorsel: BON + 'impound.webp', ad: 'Impound', html: '<b>' + T.spins.impound + ' free spins</b>. Every <b>' + T.need.impound + ' tags</b> tow one symbol (up to ' + sirasi('impound') + '). Overdue rate <b>' + oran('impound') + '</b>. A LATE FEE stamp that lands <b>stays</b> (×2) and gains <b>+1</b> before every following spin, up to ×' + T.impound.max + '.' },
        { tip: 'ozellik', gorsel: BON + 'repoking.webp', ad: 'Repo King (hidden)', html: S('Cannot be bought: only <b>5 or 6 BONUS beacons</b> or the Mystery Lot start it.', 'Not in the feature menu: only <b>5 or 6 BONUS beacons</b> or the Mystery Lot start it.') + ' <b>' + T.spins.repo + ' free spins</b> with every letter already towed: only treasures land. Every <b>' + T.need.repo + ' tags</b> tow the Bathtub; Overdue rate <b>' + oran('repo') + '</b>. LATE FEE stamps stay and gain +1 every spin, up to ×' + T.repo.max + '. No beacons land. ' + S('Repo King pays at least <b>' + T.floor / 100 + '×</b> the bet for the round (the spin that started it included); a smaller total is topped up when the bonus ends.', 'Repo King wins at least <b>' + T.floor / 100 + '×</b> the play amount for the round (the spin that started it included); a smaller total is topped up when the bonus ends.') },
        { tip: 'ozellik', gorsel: BON + 'finalnotice.webp', ad: 'Final Notice', html: S('One spin at ' + C.finalnotice.cost + '× the bet.', 'One spin for ' + C.finalnotice.cost + '× the play amount.') + ' The 10s and Jacks are already towed, and <b>three LATE FEE stamps</b> land on three reels (2 to 6) with big multipliers (' + noticeDamga + '). No beacons land. ' + S('Final Notice pays at least <b>' + T.notice.floor / 100 + '×</b> the bet; a smaller win is topped up.', 'Final Notice wins at least <b>' + T.notice.floor / 100 + '×</b> the play amount; a smaller win is topped up.') },
        { tip: 'ozellik', gorsel: BON + 'mysterylot.webp', ad: 'Mystery Lot', html: S('Costs ' + C.mysterylot.cost + '× the bet', 'Can be played for ' + C.mysterylot.cost + '× the play amount') + ' and always opens a bonus. One spin is played; reels 1 and 2 always show a BONUS beacon, the beacons land reel by reel and, once two are on screen, the remaining reels slow down (not in super turbo). <b>The number of beacons that land is the outcome</b>: 3 Tow Night <b>' + MY.tow + '%</b>, 4 Impound <b>' + MY.impound + '%</b>, 5 Repo King <b>' + MY.repo + '%</b> (these are the published shares). There is no empty outcome.' },
        { tip: 'ozellik', gorsel: BON + 'latenotice.webp', ad: 'Late Notice', html: S('Costs ' + C.latenotice.cost + '× the bet per spin', 'Can be played for ' + C.latenotice.cost + '× the play amount per spin') + ' and stays on until switched off. BONUS beacons land more often (Tow Night starts about ' + anteKat + ' times as often); the rules of the spin do not change.' },
        { tip: 'metin', html: S('Bought bonuses first play an opening spin with exactly 3 (Tow Night) or 4 (Impound) beacons; its win is part of the round.', 'Bonuses from the feature menu first play an opening spin with exactly 3 (Tow Night) or 4 (Impound) beacons; its win is part of the round.') + ' Final Notice, Late Notice and the Mystery Lot stay on after the first confirmation until you switch them off. <b>Skip</b> jumps to the bonus total without playing the rest; ' + S('the payout is the same.', 'the total win is the same.') },
      ],
    };
  }

  // ---- sound: BunsGame interface pack (from the kit, never changed) + the game's own pack; one engine for stage and shell
  function sesKur(ui) {
    const Ses = root.Ses, SO = root.SahneOyun; if (!Ses) return;
    Ses.kur({ packs: [{ base: ui + 'ses/' }, { base: 'assets/ses/' }], key: SLUG });
    root.Sahne.sfx.bagla((ad, op) => SO.sesSuz(ad, op));
    root.Kabuk.ses.bagla((ad, op) => { if (ad === 'tier_up' || ad === 'max_win') SO.kutlamaKademe(ad); return Ses.cal(ad, op); },
      { sayim: 'count_loop', sayimBitti: 'count_end', kademe: 'tier_up', maks: 'max_win', bonusKart: 'bonus_card', toplamKart: 'total_card', mystery: 'bonus_trigger', uyari: 'ui_error', acilis: 'ui_stamp' });
  }

  root.Oyun = {
    MARKA, SLUG, AD, SURUM,
    baslat(o) { return root.Kabuk.baslat({ host: o.host, oyun: oyunNesnesi(o) }); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
