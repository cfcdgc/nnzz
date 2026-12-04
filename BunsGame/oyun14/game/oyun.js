/* oyun.js — Peacock Limelight (BunsGame): the game object handed to the shell (Kabuk, ui-core API.md §2) and the wiring
   between shell, stage and sound. Shape copied from kits/sablon-oyun (BunsGame/oyun10 pattern); the content is this game's.
     - modes, rules, welcome cards, bonus cards: data the shell shows (it never reads a book)
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with two packs (BunsGame interface sounds from the kit, then the game's own pack), bound to the stage
       hook (Sahne.sfx, filtered by SahneOyun.sesSuz) and to the shell (Kabuk.ses)
   Numbers shown to the player (RTP, max win, feather shares, Mystery shares) come from math/report.json (game/demo-pack.js) and
   from the engine's own tables, never typed by hand. Every text a player can read has a social twin written by hand
   (kits/ui-core/metin.js RESTRICTED: no bet / pay / paid / cost / buy / cash ...); tools/checks.js 'sosyal' scans it. */
(function (root) {
  'use strict';
  const E = root.Motor, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'buns';
  const SLUG = 'peacock-limelight', AD = 'Peacock Limelight', SURUM = '1.0.1';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? Number(R[id].rtp).toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100;
  const ART = 'assets/art/', SYM = ART + 'sym/', BON = ART + 'bonus/';
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], bolge: null, basla: false, ses: null, hata: null };

  const yuzde = p => (p >= 1 ? p.toFixed(p % 1 ? 1 : 0) : p >= 0.1 ? p.toFixed(2) : p.toFixed(3)).replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');
  const pay = (w, i) => 100 * w[i] / w.reduce((a, b) => a + b, 0);
  // feather multipliers by phase, straight from the engine's table
  const tuy = ph => { const t = E.T.feather[ph]; return t.v.map((v, i) => '×' + v + ' <b>' + yuzde(pay(t.w, i)) + '%</b>').join(' · '); };
  const tablo = t => t.v.map((v, i) => '×' + v + ' <b>' + yuzde(pay(t.w, i)) + '%</b>').join(' · ');
  const fanB = E.T.fan.base, fanSum = fanB.reduce((a, b) => a + b, 0), fanPay = yuzde(100 * (fanSum - fanB[0]) / fanSum);
  const fanMin = fanB.findIndex((w, i) => i > 0 && w > 0), fanMax = fanB.length - 1;
  const fanOn = ph => yuzde(100 * (1 - E.T.fan[ph][0] / E.T.fan[ph].reduce((a, b) => a + b, 0)));
  const fsMax = ph => E.T.fan[ph].length - 1;
  const MY = E.T.mystery.p.map(p => Math.round(p * 100));            // [dance, revue, plume] shares of the Mystery Curtain
  const N = E.T.need, SP = E.T.spins, FLOOR = E.T.floor / 100, PRIZE = E.T.plumePrize / 100, C = E.T.cost;
  const bowT = E.T.bowMult, bowF = E.T.bowFeather;
  const sik = (() => { try { return Math.round(R.base.bonuses.dance.oneIn / R.ante.bonuses.dance.oneIn); } catch (e) { return 0; } })();
  const ikiz = (o, alanlar) => { for (const [k, v] of Object.entries(alanlar)) o[k + 'Social'] = v; return o; };
  const ADLAR = { T: 'Ten', J: 'Jack', Q: 'Queen', K: 'King', A: 'Ace', C: 'Champagne Coupe', G: 'Opera Glove', N: 'Rhinestone Necklace', M: 'Golden Microphone' };
  const GORSEL = { T: '10', J: 'J', Q: 'Q', K: 'K', A: 'A', C: 'kadeh', G: 'eldiven', N: 'gerdanlik', M: 'mikrofon' };

  const ANTE_C = 'Front row seats: BONUS spotlights land more often, Fan Dance about ' + sik + ' times as often.';
  const BOW_C = 'One spin: reels 2 and 3 turn into WILD feathers from ×' + bowT[0].v[0] + ' up to ×' + bowT[1].v[bowT[1].v.length - 1] + '.';
  const DAN_C = SP.dance + ' free spins. Every WILD stays in its cell with its multiplier until the bonus ends.';
  const REV_C = SP.revue + ' free spins with feathers every spin. The Limelight multiplier grows and never drops.';
  const MYS_C = 'Always a bonus: ' + N[0] + ' spotlights Fan Dance (' + MY[0] + '%), ' + N[1] + ' Grand Revue (' + MY[1] + '%), ' + N[2] + ' the hidden Full Plumage (' + MY[2] + '%).';

  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    return {
      ad: AD, surum: SURUM, marka, accent: '#13b3a4', accentInk: '#081a19', logo: ART + 'logo/logo.webp',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.4, 1, 2, 4, 10, 20, 50, 100],

      // ui-core 0.4.0: the welcome screen. The signature feature (Fan Spread), the bonuses and the max win (both filled by the kit)
      giris: {
        arka: ART + 'sahne/arka.webp', arkaBulanik: 8, arkaKarart: 0.3,
        kartlar: [
          ikiz({ tur: 'ozellik', baslik: 'Fan Spread', metin: 'Her tail feathers fly onto the reels as WILD multipliers.',
            katmanlar: [{ src: BON + 'a_dance.webp', hareket: 'salinim', olcek: 0.95 }, { src: SYM + 'etiket_gul.webp', hareket: 'nabiz', olcek: 0.42 }] },
          { baslik: 'Fan Spread', metin: 'Her tail feathers fly onto the reels as WILD multipliers.' }),
          { tur: 'bonuslar' },
          { tur: 'maks', gorsel: BON + 'a_plume.webp' },
        ] },

      modlar: [
        { id: 'base', tur: 'taban', ad: 'Base game', rtp: rtp('base'), maks },
        ikiz({ id: 'ante', tur: 'acKapa', ad: 'Front Row', cumle: ANTE_C, oynaklik: 2, amblem: BON + 'a_ante.webp', amblemKatman: [{ src: BON + 'a_ante.webp', hareket: 'parilti' }], rtp: rtp('ante'), maks },
          { ad: 'Front Row', cumle: ANTE_C }),
        ikiz({ id: 'bow', tur: 'acKapa', ad: 'Final Bow', etiket: '1 SPIN', cumle: BOW_C, oynaklik: 3, amblem: BON + 'a_bow.webp', amblemKatman: [{ src: BON + 'a_bow.webp', hareket: 'salinim' }], rtp: rtp('bow'), maks },
          { ad: 'Final Bow', cumle: BOW_C }),
        ikiz({ id: 'dance', tur: 'al', ad: 'Fan Dance', cumle: DAN_C, oynaklik: 3, amblem: BON + 'a_dance.webp', amblemKatman: [{ src: BON + 'a_dance.webp', hareket: 'nabiz' }], rtp: rtp('dance'), maks },
          { ad: 'Fan Dance', cumle: DAN_C }),
        ikiz({ id: 'revue', tur: 'al', ad: 'Grand Revue', cumle: REV_C, oynaklik: 4, amblem: BON + 'a_revue.webp', amblemKatman: [{ src: BON + 'a_revue.webp', hareket: 'nabiz' }], rtp: rtp('revue'), maks },
          { ad: 'Grand Revue', cumle: REV_C }),
        ikiz({ id: 'mystery', tur: 'acKapa', ad: 'Mystery Curtain', cumle: MYS_C, oynaklik: 5, amblem: BON + 'a_mystery.webp', rtp: rtp('mystery'), maks },
          { ad: 'Mystery Curtain', cumle: MYS_C }),
        ikiz({ id: 'plume', tur: 'gizli', ad: 'Full Plumage' }, { ad: 'Full Plumage' }),
      ],
      bonuslar: {
        dance: ikiz({ ad: 'Fan Dance', kural: 'Every WILD stays in its cell with its multiplier until the bonus ends.', gorsel: BON + 'a_dance.webp', kart: BON + 'a_dance.webp' },
          { ad: 'Fan Dance', kural: 'Every WILD stays in its cell with its multiplier until the bonus ends.' }),
        revue: ikiz({ ad: 'Grand Revue', kural: 'Feathers every spin; each one raises the Limelight multiplier on every win.', gorsel: BON + 'a_revue.webp', kart: BON + 'a_revue.webp' },
          { ad: 'Grand Revue', kural: 'Feathers every spin; each one raises the Limelight multiplier on every win.' }),
        plume: ikiz({ ad: 'Full Plumage', kural: 'A ' + PRIZE + '× curtain prize, a feather that stays on every reel, and the Limelight.', gorsel: BON + 'a_plume.webp', kart: BON + 'a_plume.webp' },
          { ad: 'Full Plumage', kural: 'A ' + PRIZE + '× curtain award, a feather that stays on every reel, and the Limelight.' }),
      },
      mystery: { mod: 'mystery', sonuclar: [{ id: 'dance', pay: MY[0] }, { id: 'revue', pay: MY[1] }, { id: 'plume', pay: MY[2], ust: true }] },
      paneller: [
        ikiz({ gorsel: SYM + 'wild_tuy.webp', baslik: 'Fan Spread', metin: 'The showgirl throws ' + fanMin + ' to ' + fanMax + ' tail feathers: each one a WILD ×1 or ×2.' },
          { baslik: 'Fan Spread', metin: 'The showgirl throws ' + fanMin + ' to ' + fanMax + ' tail feathers: each one a WILD ×1 or ×2.' }),
        ikiz({ gorsel: BON + 'a_revue.webp', baslik: 'Three bonuses', metin: 'Sticky WILDs, a growing Limelight and the hidden Full Plumage.' },
          { baslik: 'Three bonuses', metin: 'Sticky WILDs, a growing Limelight and the hidden Full Plumage.' }),
        ikiz({ gorsel: BON + 'a_plume.webp', baslik: 'Win up to ' + maks.toLocaleString('en-US') + '×', metin: 'WILD multipliers on one line multiply each other.' },
          { baslik: 'Win up to ' + maks.toLocaleString('en-US') + '×', metin: 'WILD multipliers on one line multiply each other.' }),
      ],
      kurallar: ({ social } = {}) => kurallar(!!social),
      metin: { en: {}, tr: {} },
      esikler: SO.esikler,

      // ---- stage bridge ----
      async yukle(ilerleme) {
        sesKur(o.ui);
        await SO.yukle({ host: o.sahne, marka }, ilerleme);
        SO.para = yuzdeBirlik => { const k = root.Kabuk.son, d = k.durum(); return k.ui.para(root.AW.money.payout(d.bet, yuzdeBirlik), { win: true }).replace(/[^0-9.,]/g, ''); };
      },
      yerlestir(bolge) { kayit.bolge = bolge; SO.yerlestir(bolge); },
      basla() { kayit.basla = true; if (root.Ses) { root.Ses.kilitAc(); root.Ses.muzik('base'); } },
      async playRound(round, hooks, ctx) {
        kayit.rounds.push({ id: round.id, mode: round.mode, amount: round.amount, pm: round.payoutMultiplier, ctx: Object.assign({}, ctx) });
        const h = {}; for (const k of Object.keys(hooks)) h[k] = a => { kayit.kanca.push(k); kayit.son[k] = a || null; return hooks[k](a); };
        if (Q.get('patla') === '1') throw new Error('the stage broke on purpose (test switch)');
        try { await SO.oynat(round, h, ctx); } catch (e) { kayit.hata = String(e && e.stack || e); throw e; }
      },
      bonusGiris(ctx) { kayit.giris = (kayit.giris || []).concat([{ kind: ctx.kind, spins: ctx.spins, hizli: !!ctx.hizli, sosyal: !!ctx.sosyal }]); return SO.bonusGiris(ctx); },
      bonusGirisBitti(o) { return SO.bonusGirisBitti(o); },
      sayimSahnesi(tur, ctx) { kayit.toplam = (kayit.toplam || []).concat([{ tur, kind: ctx && ctx.kind, hizli: !!(ctx && ctx.hizli), capped: !!(ctx && ctx.capped) }]); return SO.sayimSahnesi(tur, ctx); },
      sayimSahnesiBitti(tur, o) { return SO.sayimSahnesiBitti(tur, o); },
      slam() { kayit.slam++; SO.slam(); },
      skip() { kayit.skip++; SO.skip(); },
      hiz(carpan, durum, quick) { kayit.hiz.push([carpan, durum, !!quick]); SO.hiz(carpan, durum, quick); },
      bosta(durum) { kayit.bosta.push(durum); SO.bosta(durum); },
      sesAyar(a) { kayit.ses = a; if (root.Ses) { root.Ses.sessiz(!!a.muted); root.Ses.seviye({ sfx: a.sfx, music: a.music }); } },
    };
  }

  function kurallar(soc) {
    const S = (n, z) => (soc ? z : n);
    const odeme = E.REG.slice().reverse().map(id => ({ ad: ADLAR[id], gorsel: SYM + GORSEL[id] + '.webp',
      odemeler: { 6: E.T.pay[id][3], 5: E.T.pay[id][2], 4: E.T.pay[id][1], 3: E.T.pay[id][0] } }));
    const MRTP = ['base', 'ante', 'bow', 'dance', 'revue', 'mystery'].map(m => (E.MODES[m] ? E.MODES[m].label : m) + ' ' + rtp(m)).join(' · ');
    const lastBow = t => t.v[t.v.length - 1];
    return {
      how: [
        { tip: 'metin', html: 'The stage has <b>6 reels and 5 rows</b> with <b>25 fixed lines</b>. A line wins with <b>3 or more</b> of the same symbol on adjacent reels, starting from the leftmost reel. ' + S('Line wins are multiples of the total bet; all line wins of a spin are added.', 'Line wins are multiples of the total play; all line wins of a spin are added.') },
        { tip: 'metin', html: 'The <b>WILD</b> peacock feather stands for every symbol except the BONUS spotlight, and carries a multiplier (a WILD without a tag is ×1). ' + S('A winning line is paid × the <b>product</b> of the WILD multipliers in its winning run (×2 and ×2 on one line = ×4).', 'A winning line is multiplied by the <b>product</b> of the WILD multipliers in its winning run (×2 and ×2 on one line = ×4).') + ' A line of WILDs alone (3 or more from the left) counts as the Golden Microphone. WILDs land by themselves only on reels 2 to 6, always ×1.' },
        { tip: 'metin', html: '<b>Fan Spread (base game and Front Row).</b> After the reels land, on <b>' + fanPay + '%</b> of spins the peacock showgirl fans her tail and throws <b>' + fanMin + ' to ' + fanMax + ' feathers</b> onto the reels (never on a BONUS spotlight or a WILD). Every cell a feather hits becomes a <b>WILD</b>: ' + tuy('base') + '. How many feathers and where they land are drawn <b>independently of the symbols</b>. Lines are counted after the feathers land.' },
        { tip: 'metin', html: 'Maximum win: <b>' + maks.toLocaleString('en-US') + S('× the bet</b> per round; when it is reached the round ends and pays the maximum.', '× the play amount</b> per round; when it is reached the round ends with the maximum win.') + ' RTP by mode: ' + MRTP + '.' },
      ],
      pay: [{ tip: 'odeme', semboller: odeme }],
      feat: [
        { tip: 'ozellik', gorsel: SYM + 'wild_tuy.webp', ad: 'WILD feather', html: 'Each WILD shows its multiplier on a tag; WILDs on the same winning run multiply each other. ' + S('The WILD has no pay of its own.', 'The WILD has no win of its own.') },
        { tip: 'ozellik', gorsel: SYM + 'lamba.webp', ad: 'BONUS spotlight', html: 'At most one BONUS spotlight per reel, counted anywhere; spotlights are not part of any line. <b>' + N[0] + ' spotlights</b> start Fan Dance, <b>' + N[1] + '</b> start Grand Revue, <b>' + N[2] + ' or more</b> start the hidden <b>Full Plumage</b>. In every bonus, ' + E.T.retrig + ' or more spotlights on a free spin add <b>' + E.T.add + ' spins</b> (' + E.T.maxSpins + ' spins at most).' },
        { tip: 'ozellik', gorsel: BON + 'a_dance.webp', ad: 'Fan Dance', html: '<b>' + SP.dance + ' free spins.</b> <b>Every WILD stays</b> in its cell with its multiplier until the bonus ends, a landed one or a feather. Feathers fly in on ' + fanOn('dance') + '% of free spins (1 to ' + fsMax('dance') + '). Feather multipliers: ' + tuy('dance') + '. ' + S('Costs ' + C.dance + '× the bet.', 'Can be played for ' + C.dance + '× the play amount.') },
        { tip: 'ozellik', gorsel: BON + 'a_revue.webp', ad: 'Grand Revue', html: '<b>' + SP.revue + ' free spins</b> with a Fan Spread on <b>every</b> free spin (1 to ' + fsMax('revue') + ' feathers, cleared after the spin). The <b>Limelight</b> multiplier starts at ×' + E.T.limeStart.revue + ' and grows by the multiplier of every feather that lands (+1 for ×1, +5 for ×5); it multiplies <b>every win</b> of the bonus and never goes down. Feather multipliers: ' + tuy('revue') + '. ' + S('Costs ' + C.revue + '× the bet.', 'Can be played for ' + C.revue + '× the play amount.') },
        { tip: 'ozellik', gorsel: BON + 'a_plume.webp', ad: 'Full Plumage (hidden)', html: S('Cannot be bought: only <b>' + N[2] + ' or more BONUS spotlights</b> or the Mystery Curtain start it.', 'Not in the feature menu: only <b>' + N[2] + ' or more BONUS spotlights</b> or the Mystery Curtain start it.') + ' <b>' + SP.plume + ' free spins.</b> The tail opens in full: a <b>' + PRIZE + S('× curtain prize</b> is paid at once', '× curtain award</b> is added at once') + ' and one ×1 feather that stays lands on every reel. The Limelight starts at ×' + E.T.limeStart.plume + '; every new feather stays <b>and</b> raises the Limelight by its multiplier. Feather multipliers: ' + tuy('plume') + '. ' + S('Full Plumage always pays at least <b>' + FLOOR + '×</b> the bet (the Mystery Curtain price); a shortfall is made up at the end and shown.', 'Full Plumage always wins at least <b>' + FLOOR + '×</b> the play amount (the Mystery Curtain amount); a shortfall is made up at the end and shown.') },
        { tip: 'ozellik', gorsel: BON + 'a_bow.webp', ad: 'Final Bow', html: S('One spin at ' + C.bow + '× the bet.', 'One spin for ' + C.bow + '× the play amount.') + ' The showgirl takes her bow and her tail sweeps <b>reels 2 and 3</b> into full WILD reels, each with its own multiplier (reel 2: ' + tablo(bowT[0]) + '; reel 3: ' + tablo(bowT[1]) + '), and ' + E.T.bowExtra + ' more feathers land on reels 4 to 6 (' + tablo(bowF) + '). Every line therefore wins. No BONUS spotlights land.' },
        { tip: 'ozellik', gorsel: BON + 'a_mystery.webp', ad: 'Mystery Curtain', html: S('Costs ' + C.mystery + '× the bet', 'Can be played for ' + C.mystery + '× the play amount') + ' and always opens a bonus: Fan Dance <b>' + MY[0] + '%</b>, Grand Revue <b>' + MY[1] + '%</b>, Full Plumage <b>' + MY[2] + '%</b> (these are the published shares). Spotlights always land on reels 1 and 2; the other reels stop one by one and slow down. <b>The number of spotlights that land is the outcome</b>: ' + N[0] + ' Fan Dance, ' + N[1] + ' Grand Revue, ' + N[2] + ' Full Plumage.' },
        { tip: 'ozellik', gorsel: BON + 'a_ante.webp', ad: 'Front Row', html: S('Costs ' + C.ante + '× the bet per spin', 'Can be played for ' + C.ante + '× the play amount per spin') + ' and stays on until switched off. BONUS spotlights land more often (Fan Dance about ' + sik + ' times as often); the rules of the spin do not change.' },
        { tip: 'metin', html: S('Bought bonuses and the Mystery Curtain first play an opening spin where the spotlights land; Fan Spread works on it as in the base game and its win is part of the round.', 'Bonuses from the feature menu and the Mystery Curtain first play an opening spin where the spotlights land; Fan Spread works on it as in the base game and its win is part of the round.') + ' Front Row, Final Bow and the Mystery Curtain stay on after the first confirmation until you switch them off. <b>Skip</b> jumps to the bonus total without playing the rest; ' + S('the payout is the same.', 'the total win is the same.') },
      ],
    };
  }

  // ---- sound: BunsGame interface pack (from the kit, never changed) + the game's own pack; one engine for stage and shell
  function sesKur(ui) {
    const Ses = root.Ses, SO = root.SahneOyun; if (!Ses) return;
    Ses.kur({ packs: [{ base: ui + 'ses/' }, { base: 'assets/ses/' }], key: SLUG });
    root.Sahne.sfx.bagla((ad, op) => SO.sesSuz(ad, op));
    let kademe = 0;
    root.Kabuk.ses.bagla((ad, op) => {
      if (ad === 'bigwin_1') kademe = 0;
      if (ad === 'bigwin_kademe') { kademe++; ad = kademe >= 2 ? 'bigwin_3' : 'bigwin_2'; }
      if (/^bigwin_/.test(ad)) SO.kutlamaKademe(ad);
      if (ad === 'count_end') op = Object.assign({}, op, { tier: { big: 2, mega: 3, epic: 4, max: 4 }[op && op.tier] || 2 });
      return Ses.cal(ad, Object.assign({}, op, ad === 'bigwin_1' ? { tier: 2 } : ad === 'bigwin_2' ? { tier: 3 } : /bigwin_(3|max)/.test(ad) ? { tier: 4 } : null));
    }, { sayim: 'bigwin_1', sayimBitti: 'count_end', kademe: 'bigwin_kademe', maks: 'bigwin_max', bonusKart: 'bonus_card', toplamKart: 'total_card', mystery: 'bonus_card', uyari: 'ui_error', acilis: 'ui_stamp' });
  }

  root.Oyun = {
    MARKA, SLUG, AD, SURUM,
    baslat(o) { return root.Kabuk.baslat({ host: o.host, oyun: oyunNesnesi(o) }); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
