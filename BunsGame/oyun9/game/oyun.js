/* oyun.js — Genie Loophole (BunsGame game 9, BG28): the game object handed to the shell (Kabuk, ui-core API.md §2) and the
   wiring between shell, stage and sound. Shape copied from kits/sablon-oyun; the content is this game's.
     - modes, rules (normal + social written field by field), feature panels, bonus cards: data the shell shows
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with two packs (BunsGame interface sounds from the kit, then the game's own pack), bound to the stage
       hook (Sahne.sfx, filtered by SahneOyun.sesSuz) and to the shell (Kabuk.ses)
   Numbers shown to the player (RTP, max win, Mystery shares, how often bonuses come) are read from math/report.json
   (game/demo-pack.js) and from the engine's own tables (Motor.T), never typed by hand. */
(function (root) {
  'use strict';
  const E = root.Motor, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'buns';
  const SLUG = 'genie-loophole', AD = 'Genie Loophole', SURUM = '0.2.1';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? Number(R[id].rtp).toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100;
  const ART = 'assets/art/', SYM = ART + 'sym/', BON = ART + 'bonus/';
  const T = E.T, C = E.MODES;
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], bolge: null, basla: false, ses: null, hata: null };

  // the Mystery Lamp shares are the engine's exact published weights (60 / 32 / 8)
  const MY = { three: Math.round(T.mystery.three * 100), master: Math.round(T.mystery.master * 100), unbottled: Math.round(T.mystery.unbottled * 100) };
  // how much more often a bonus starts with Rub the Lamp (report.json: base vs ante "oneIn" of every bonus)
  const sik = m => { const b = (R[m] && R[m].bonuses) || {}; let p = 0; for (const k of Object.keys(b)) p += 1 / b[k].oneIn; return p; };
  const anteKat = sik('base') > 0 ? Math.round(sik('rubthelamp') / sik('base')) : 12;
  const sv = k => T.seals[k].map(v => '×' + v).join(' · ');
  const urun = k => T.seals[k].reduce((a, b) => a * b, 1);
  const ADLAR = { L1: 'Ten', L2: 'Jack', L3: 'Queen', L4: 'King', L5: 'Ace', H5: 'Hourglass', H4: 'Briefcase', H3: 'Potion', H2: 'Flying Carpet', H1: 'Ruby Ring' };
  const RESIM = { L1: '10', L2: 'J', L3: 'Q', L4: 'K', L5: 'A', H5: 'hourglass', H4: 'briefcase', H3: 'potion', H2: 'carpet', H1: 'ring' };

  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    // every player-readable text has a social twin written by hand (no blind word swap; ui-core API.md §6)
    const ikiz = (x, soc) => { for (const [k, v] of Object.entries(soc)) x[k + 'Social'] = v; return x; };
    return {
      ad: AD, surum: SURUM, marka, accent: '#18d6e0', accentInk: '#1a0f2e', logo: ART + 'logo/logo.webp',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.4, 1, 2, 4, 10, 20, 50, 100],

      modlar: [
        { id: 'base', tur: 'taban', ad: 'Base game', rtp: rtp('base'), maks },
        ikiz({ id: 'rubthelamp', tur: 'acKapa', ad: 'Rub the Lamp', cumle: 'BONUS lamps land more often: the wishes start about ' + anteKat + ' times as often.', oynaklik: 2, amblem: BON + 'three_wishes.webp', rtp: rtp('rubthelamp'), maks },
          { cumle: 'BONUS lamps land more often: the wishes start about ' + anteKat + ' times as often.' }),
        ikiz({ id: 'onewish', tur: 'acKapa', ad: 'One Wish', cumle: 'One spin with all three seals already lit: ' + sv('wish') + ' = ×' + urun('wish') + '. Every One Wish spin wins.', oynaklik: 3, amblem: BON + 'one_wish.webp', rtp: rtp('onewish'), maks },
          { cumle: 'One spin with all three seals already lit: ' + sv('wish') + ' = ×' + urun('wish') + '. Every One Wish spin wins.' }),
        ikiz({ id: 'threewishes', tur: 'al', ad: 'Three Wishes', cumle: T.spins.three + ' free spins, seals ' + sv('three') + '. A lit seal stays lit to the end.', oynaklik: 3, amblem: BON + 'three_wishes.webp', rtp: rtp('threewishes'), maks },
          { cumle: T.spins.three + ' free spins, seals ' + sv('three') + '. A lit seal stays lit to the end.' }),
        ikiz({ id: 'masterwish', tur: 'al', ad: 'Master Wish', cumle: T.spins.master + ' free spins, seals ' + sv('master') + ' (×' + urun('master') + ' when all three are lit). Lit seals stay lit; a retrigger doubles every seal.', oynaklik: 4, amblem: BON + 'master_wish.webp', rtp: rtp('masterwish'), maks },
          { cumle: T.spins.master + ' free spins, seals ' + sv('master') + ' (×' + urun('master') + ' when all three are lit). Lit seals stay lit; a retrigger doubles every seal.' }),
        ikiz({ id: 'mysterylamp', tur: 'acKapa', ad: 'Mystery Lamp', cumle: 'Always a bonus: count the lamps that land. 3 Three Wishes (' + MY.three + '%), 4 Master Wish (' + MY.master + '%), 5 the hidden Unbottled (' + MY.unbottled + '%).', oynaklik: 5, amblem: BON + 'mystery_lamp.webp', rtp: rtp('mysterylamp'), maks },
          { cumle: 'Always a bonus: count the lamps that land. 3 Three Wishes (' + MY.three + '%), 4 Master Wish (' + MY.master + '%), 5 the hidden Unbottled (' + MY.unbottled + '%).' }),
        { id: 'unbottled', tur: 'gizli', ad: 'Unbottled' },
      ],
      bonuslar: {
        three: ikiz({ ad: 'Three Wishes', kural: 'Every winning path lights a seal (' + sv('three') + '). Lit seals stay lit until the last spin.', gorsel: BON + 'three_wishes.webp', kart: BON + 'three_wishes.webp' },
          { kural: 'Every winning path lights a seal (' + sv('three') + '). Lit seals stay lit until the last spin.' }),
        master: ikiz({ ad: 'Master Wish', kural: 'Stronger seals (' + sv('master') + ') that stay lit: ×' + urun('master') + ' on every win once all three are lit, more after a retrigger.', gorsel: BON + 'master_wish.webp', kart: BON + 'master_wish.webp' },
          { kural: 'Stronger seals (' + sv('master') + ') that stay lit: ×' + urun('master') + ' on every win once all three are lit, more after a retrigger.' }),
        unbottled: ikiz({ ad: 'Unbottled', kural: 'The genie is out: 6×' + T.unbottled.rows + ' board, all seals lit, one seal doubles before every spin. The contract pays at least ' + T.floor / 100 + '×.', gorsel: BON + 'unbottled.webp', kart: BON + 'unbottled.webp' },
          { kural: 'The genie is out: 6×' + T.unbottled.rows + ' board, all seals lit, one seal doubles before every spin. The contract wins at least ' + T.floor / 100 + '×.' }),
      },
      paneller: [
        ikiz({ gorsel: BON + 'one_wish.webp', baslik: 'Three wish seals', metin: 'Every winning path lights a seal; lit seals multiply.' }, { baslik: 'Three wish seals', metin: 'Every winning path lights a seal; lit seals multiply.' }),
        ikiz({ gorsel: BON + 'master_wish.webp', baslik: 'Wishes that multiply', metin: 'Three Wishes, Master Wish and a hidden Unbottled.' }, { baslik: 'Wishes that multiply', metin: 'Three Wishes, Master Wish and a hidden Unbottled.' }),
        ikiz({ gorsel: BON + 'unbottled.webp', baslik: 'Win up to ' + maks.toLocaleString('en-US') + '×', metin: 'Small path wins meet giant seals.' }, { baslik: 'Win up to ' + maks.toLocaleString('en-US') + '×', metin: 'Small path wins meet giant seals.' }),
      ],
      // the rules: the normal page plus a social page built from the same function (same sections, same tables, same pictures)
      kurallar: Object.assign(kurallar(false), { social: kurallar(true) }),
      metin: { en: {}, tr: {} },
      esikler: SO.esikler,
      // painted tier titles for the big-win moment (the burst/ray drawings of the skin are hidden in index.html: the stage plays the scene)
      basliklar: { big: ART + 'baslik/big.webp', mega: ART + 'baslik/mega.webp', epic: ART + 'baslik/epic.webp', max: ART + 'baslik/max.webp' },

      // ---- stage bridge ----
      async yukle(ilerleme) {
        sesKur(o.ui);
        await SO.yukle({ host: o.sahne, marka }, ilerleme);
        SO.para = yuzdeBirlik => { const k = root.Kabuk.son, d = k.durum(); return k.ui.para(root.AW.money.payout(d.bet, yuzdeBirlik), { win: true }).replace(/[^0-9.,]/g, ''); };
      },
      yerlestir(bolge) { kayit.bolge = bolge; SO.yerlestir(bolge); },
      basla() { kayit.basla = true; if (root.Ses) { root.Ses.kilitAc(); root.Ses.muzik('base'); root.Ses.ortam('amb_lamp'); } },
      async playRound(round, hooks, ctx) {
        kayit.rounds.push({ id: round.id, mode: round.mode, amount: round.amount, pm: round.payoutMultiplier, ctx: Object.assign({}, ctx) });
        const h = {}; for (const k of Object.keys(hooks)) h[k] = a => { kayit.kanca.push(k); kayit.son[k] = a || null; return hooks[k](a); };
        if (Q.get('patla') === '1') throw new Error('the stage broke on purpose (test switch)');
        try { await SO.oynat(round, h, ctx); } catch (e) { kayit.hata = String(e && e.stack || e); throw e; }
      },
      // ui-core 0.3.1: the game's own bonus intro scene (one per bonus, painted name + painted count, the genie acting in it);
      // the kit keeps only the tap layer, the hint and the count. The way out switches the board behind the scene.
      bonusGiris(ctx) { kayit.giris = (kayit.giris || []).concat([{ kind: ctx.kind, spins: ctx.spins, hizli: ctx.hizli, sosyal: ctx.sosyal }]); return SO.bonusGiris(ctx); },
      bonusGirisBitti(o) { return SO.bonusGirisBitti(o); },
      // ui-core 0.3.3: the bonus total is the game's own scene (the bonus's intro painting, the lamp, the genie cheering, the
      // painted name); the kit counts the amount as text on the line the scene gives (ctx.yer)
      sayimSahnesi(tur, ctx) { kayit.toplam = (kayit.toplam || []).concat([{ tur, kind: ctx && ctx.kind, capped: !!(ctx && ctx.capped), hizli: !!(ctx && ctx.hizli) }]); return SO.sayimSahnesi(tur, ctx); },
      sayimSahnesiBitti(tur, o) { return SO.sayimSahnesiBitti(tur, o); },
      slam() { kayit.slam++; SO.slam(); },
      skip() { kayit.skip++; SO.skip(); },
      hiz(carpan, durum, quick) { kayit.hiz.push([carpan, durum, !!quick]); SO.hiz(carpan, durum, quick); },
      // the shell's mode toast ("Mystery Lamp on: $300.00 per spin") sits on the board's bottom row: gone when the reels start
      // (audit 2 Dec night, yellow; same answer as AW29, kit request there)
      bosta(durum) { kayit.bosta.push(durum); if (durum === 'donuyor') { try { root.Kabuk.son.ui.toast(''); } catch (e) {} } SO.bosta(durum); },
      sesAyar(a) { kayit.ses = a; if (root.Ses) { root.Ses.sessiz(!!a.muted); root.Ses.seviye({ sfx: a.sfx, music: a.music }); } },
    };
  }

  // the rules page; soc = the stake.us wording of the same sentences (no bet / pay / paid / cost / buy ...)
  function kurallar(soc) {
    const S = (n, z) => (soc ? z : n);
    const pay = E.REG.slice().reverse().map(id => ({ ad: ADLAR[id], gorsel: SYM + RESIM[id] + '.webp', odemeler: { 6: T.pay[id][3], 5: T.pay[id][2], 4: T.pay[id][1], 3: T.pay[id][0] } }));
    const MRTP = ['base', 'rubthelamp', 'onewish', 'threewishes', 'masterwish', 'mysterylamp'].map(m => C[m].label + ' ' + rtp(m)).join(' · ');
    return {
      how: [
        { tip: 'metin', html: 'The board is the inside of the lamp: <b>6 reels and 6 rows</b>, <b>46,656 ways</b>. A way wins with <b>3 to 6</b> of the same symbol on adjacent reels, starting from the leftmost reel; a symbol may stand on any row of each reel. ' + S('The table shows the pay of <b>one way</b> for the current bet.', 'The table shows the win of <b>one way</b> for the current play amount.') },
        { tip: 'metin', html: '<b>Winning paths.</b> All ways of one symbol form its <b>winning path</b>; the genie joins its cells with a smoke ribbon. ' + S('A path pays (pay per way) × (number of ways). All paths of a spin are added.', 'A path wins (win per way) × (number of ways). All paths of a spin are added.') },
        { tip: 'metin', html: '<b>The three wish seals</b> on the lamp\'s handle are the multiplier. Every winning path lights the next dark seal, the biggest path first. The spin win is <b>(sum of the paths) × (product of the lit seals)</b>; a dark seal counts as ×1. In the base game the seals are ' + sv('base') + ' (up to ×' + urun('base') + ') and all go dark before every spin.' },
        { tip: 'metin', html: 'Maximum win: <b>' + maks.toLocaleString('en-US') + S('× the bet</b> per round; when it is reached the round ends and pays the maximum.', '× the play amount</b> per round; when it is reached the round ends with the maximum win.') + ' RTP by mode: ' + MRTP + '.' },
      ],
      pay: [{ tip: 'odeme', semboller: pay }],
      feat: [
        { tip: 'ozellik', gorsel: SYM + 'wild.webp', ad: 'WILD', html: S('The genie\'s portrait lands on <b>reels 2 to 6</b> (at most one per reel) and stands for every paying symbol. It has no pay of its own.', 'The genie\'s portrait lands on <b>reels 2 to 6</b> (at most one per reel) and stands for every winning symbol. It has no win of its own.') },
        { tip: 'ozellik', gorsel: SYM + 'bonus.webp', ad: 'BONUS lamp', html: 'At most one BONUS lamp per reel, counted anywhere: <b>3 lamps</b> start Three Wishes, <b>4</b> start Master Wish, <b>5 or 6</b> start the hidden <b>Unbottled</b>. In Three Wishes and Master Wish, 3 or more lamps on a free spin add <b>' + T.retrigger + ' spins</b> (' + T.maxSpins + ' at most) and <b>double the value of every seal</b>.' },
        { tip: 'ozellik', gorsel: BON + 'three_wishes.webp', ad: 'Three Wishes', html: '<b>' + T.spins.three + ' free spins</b> with seals <b>' + sv('three') + '</b>. A seal that lights stays lit until the bonus ends (×' + urun('three') + ' when all three are lit). 3 or more BONUS lamps add spins and double every seal.' },
        { tip: 'ozellik', gorsel: BON + 'master_wish.webp', ad: 'Master Wish', html: '<b>' + T.spins.master + ' free spins</b> with seals <b>' + sv('master') + '</b>; lit seals stay lit (×' + urun('master') + ' when all three are lit). 3 or more BONUS lamps add spins and double every seal.' },
        { tip: 'ozellik', gorsel: BON + 'unbottled.webp', ad: 'Unbottled (hidden)', html: S('Cannot be bought: only <b>5 or 6 BONUS lamps</b> or the Mystery Lamp start it.', 'Not in the feature menu: only <b>5 or 6 BONUS lamps</b> or the Mystery Lamp start it.') + ' The genie leaves the lamp and the board grows to <b>6 reels × ' + T.unbottled.rows + ' rows</b>. <b>' + T.spins.unbottled + ' free spins</b>; the three seals start lit at ' + sv('unbottled') + ' and before every free spin one seal doubles (bottom, middle, top, bottom, middle; ×' + T.unbottled.sealMax + ' at most): ×200, ×400, ×800, ×1,600, ×3,200. No BONUS lamps land. <b>The genie\'s contract:</b> ' + S('Unbottled pays at least <b>' + T.floor / 100 + '×</b> the bet for the round (the spin that started it included); a smaller total is topped up when the bonus ends.', 'Unbottled wins at least <b>' + T.floor / 100 + '×</b> the play amount for the round (the spin that started it included); a smaller total is topped up when the bonus ends.') },
        { tip: 'ozellik', gorsel: BON + 'one_wish.webp', ad: 'One Wish', html: S('One spin at ' + C.onewish.cost + '× the bet.', 'One spin for ' + C.onewish.cost + '× the play amount.') + ' The three seals are already lit at <b>' + sv('wish') + '</b> (×' + urun('wish') + ' on the whole spin). WILD lands more often and every One Wish spin holds at least one winning path. No BONUS lamps land.' },
        { tip: 'ozellik', gorsel: BON + 'mystery_lamp.webp', ad: 'Mystery Lamp', html: S('Costs ' + C.mysterylamp.cost + '× the bet', 'Can be played for ' + C.mysterylamp.cost + '× the play amount') + ' and always opens a bonus. One spin is played; the BONUS lamps land reel by reel and, once two lamps are on screen, the remaining reels slow down (not in super turbo). <b>The number of lamps that land is the outcome</b>: 3 Three Wishes <b>' + MY.three + '%</b>, 4 Master Wish <b>' + MY.master + '%</b>, 5 Unbottled <b>' + MY.unbottled + '%</b> (these are the published shares). There is no empty outcome.' },
        { tip: 'ozellik', gorsel: BON + 'three_wishes.webp', ad: 'Rub the Lamp', html: S('Costs ' + C.rubthelamp.cost + '× the bet per spin', 'Can be played for ' + C.rubthelamp.cost + '× the play amount per spin') + ' and stays on until switched off. BONUS lamps land more often (the wishes start about ' + anteKat + ' times as often); the rules of the spin do not change.' },
        { tip: 'metin', html: S('Bought bonuses first play an opening spin with exactly 3 (Three Wishes) or 4 (Master Wish) lamps; its win is part of the round.', 'Bonuses from the feature menu first play an opening spin with exactly 3 (Three Wishes) or 4 (Master Wish) lamps; its win is part of the round.') + ' One Wish, Rub the Lamp and the Mystery Lamp stay on after the first confirmation until you switch them off. <b>Skip</b> jumps to the bonus total without playing the rest; ' + S('the payout is the same.', 'the total win is the same.') },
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
