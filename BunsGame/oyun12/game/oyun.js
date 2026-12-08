/* oyun.js — Chameleon Showcase (BunsGame): the game object handed to the shell (Kabuk, ui-core API.md §2) and the wiring
   between shell, stage and sound. Shape copied from kits/sablon-oyun; the content is this game's.
     - modes, rules, the 0.4.0 intro cards, bonus cards: data the shell shows (it never reads a book)
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with two packs (BunsGame interface sounds from the kit, then the game's own pack), bound to the stage
       hook (Sahne.sfx, filtered by SahneOyun.sesSuz) and to the shell (Kabuk.ses)
   Numbers shown to the player (RTP, max win, Mystery shares, bonus odds) come from math/report.json (game/demo-pack.js) and
   from the engine's own tables, never typed by hand. Every text a player can read has a social twin written by hand
   (kits/ui-core/metin.js RESTRICTED: no bet / pay / paid / cost / buy / cash ...); tools/checks.js 'sosyal' scans it. */
(function (root) {
  'use strict';
  const E = root.Motor, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'buns';                  // the brand of game/ui/ (tools/kit-kur.js installs it; tools/checks.js compares)
  const SLUG = 'chameleon-showcase', AD = 'Chameleon Showcase', SURUM = '1.0.0';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? Number(R[id].rtp).toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100;
  const ART = 'assets/art/', SYM = ART + 'sym/', ES = ART + 'esya/', YZ = ART + 'yazi/', GR = ART + 'giris/';
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], bolge: null, basla: false, ses: null, hata: null };

  const T = E.T, MY = T.mystery.p.map(p => Math.round(p * 100)), N = T.need, SP = T.spins, C = T.cost, FLOOR = T.floor / 100;
  const x = v => (v / 100).toLocaleString('en-US') + '×';
  // how much more often Inside Job opens Lights Out, from the published report (not typed)
  const sik = (() => { try { return Math.round(R.base.bonuses.lights.oneIn / R.ante.bonuses.lights.oneIn); } catch (e) { return 0; } })();
  const ikiz = (o, alanlar) => { for (const [k, v] of Object.entries(alanlar)) o[k + 'Social'] = v; return o; };
  const ADLAR = { T: 'Ten', J: 'Jack', Q: 'Queen', K: 'King', A: 'Ace', P: 'Pearl Necklace', S: 'Emerald Scarab', H: 'Ruby Heart', C: 'Jewelled Crown' };
  const GORSEL = { T: 'T', J: 'J', Q: 'Q', K: 'K', A: 'A', P: 'P', S: 'S', H: 'H_k2', C: 'C' };
  const ALARM = T.alarm.map(v => '×' + v).join(', ');
  const BELL_TOP = T.bell[T.bell.length - 1];

  const ANTE_C = 'Sirens land more often: Lights Out starts about ' + sik + ' times as often.';
  const SMASH_C = 'One Smash Round: the case opens with ' + T.buyDiamonds + ' diamonds and the alarm already at ×' + T.alarm[T.buyAlarm] + '.';
  const LIGHTS_C = SP.lights + ' free spins. Every WILD the tongue leaves stays until the bonus ends.';
  const CROWN_C = SP.crown + ' free spins. Every new WILD rings the alarm bell one step higher; it multiplies every win.';
  const MYS_C = 'Always a bonus: count the sirens. ' + N[0] + ' Lights Out (' + MY[0] + '%), ' + N[1] + ' Crown Room (' + MY[1] + '%), ' + N[2] + ' the hidden Blue Heart (' + MY[2] + '%).';
  const SMASH_KART = 'Six diamonds smash the glass: 3 respins, every full column raises the alarm.';
  const BONUS_KART = 'Lights Out, Crown Room and the hidden Blue Heart.';

  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = MARKA;
    return {
      ad: AD, surum: SURUM, marka, accent: '#b8f01e', accentInk: '#14101a', logo: ART + 'logo/logo.webp',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.4, 1, 2, 4, 10, 20, 50, 100],

      modlar: [
        { id: 'base', tur: 'taban', ad: 'Base game', rtp: rtp('base'), maks },
        ikiz({ id: 'ante', tur: 'acKapa', ad: 'Inside Job', cumle: ANTE_C, oynaklik: 2, amblem: SYM + 'B_k2.webp', etiket: 'MORE SIRENS',
          amblemKatman: [{ src: SYM + 'B_k2.webp', hareket: 'titreme', olcek: 0.9 }], rtp: rtp('ante'), maks },
          { ad: 'Inside Job', cumle: ANTE_C, etiket: 'MORE SIRENS' }),
        ikiz({ id: 'onesmash', tur: 'al', ad: 'One Smash', cumle: SMASH_C, oynaklik: 3, amblem: SYM + 'D.webp', etiket: 'HOLD & WIN',
          amblemKatman: [{ src: SYM + 'D.webp', hareket: 'parilti', olcek: 0.8, y: 0.6 }, { src: ART + 'maskot/cekic.webp', hareket: 'salinim', olcek: 0.62, x: 0.64, y: 0.32 }], rtp: rtp('onesmash'), maks },
          { ad: 'One Smash', cumle: SMASH_C, etiket: 'HOLD & WIN' }),
        ikiz({ id: 'lights', tur: 'al', ad: 'Lights Out', cumle: LIGHTS_C, oynaklik: 3, amblem: ES + 'fener.webp', etiket: SP.lights + ' SPINS',
          amblemKatman: [{ src: ES + 'fener.webp', hareket: 'salinim', olcek: 0.86 }], rtp: rtp('lights'), maks },
          { ad: 'Lights Out', cumle: LIGHTS_C, etiket: SP.lights + ' SPINS' }),
        ikiz({ id: 'crown', tur: 'al', ad: 'Crown Room', cumle: CROWN_C, oynaklik: 4, amblem: ES + 'zil.webp', etiket: SP.crown + ' SPINS',
          amblemKatman: [{ src: SYM + 'C.webp', hareket: 'nabiz', olcek: 0.62, y: 0.66 }, { src: ES + 'zil.webp', hareket: 'salinim', olcek: 0.6, y: 0.34 }], rtp: rtp('crown'), maks },
          { ad: 'Crown Room', cumle: CROWN_C, etiket: SP.crown + ' SPINS' }),
        ikiz({ id: 'mystery', tur: 'acKapa', ad: 'Mystery Case', cumle: MYS_C, oynaklik: 5, amblem: ES + 'canta.webp', etiket: 'MYSTERY',
          amblemKatman: [{ src: ES + 'canta.webp', hareket: 'yuzme', olcek: 0.86 }], rtp: rtp('mystery'), maks },
          { ad: 'Mystery Case', cumle: MYS_C, etiket: 'MYSTERY' }),
        ikiz({ id: 'blue', tur: 'gizli', ad: 'Blue Heart' }, { ad: 'Blue Heart' }),
      ],
      bonuslar: {
        lights: ikiz({ ad: 'Lights Out', kural: 'Every WILD the tongue leaves stays in its cell until the bonus ends.', gorsel: ES + 'fener.webp', kart: GR + 'plaka_lights.webp' },
          { ad: 'Lights Out', kural: 'Every WILD the tongue leaves stays in its cell until the bonus ends.' }),
        crown: ikiz({ ad: 'Crown Room', kural: 'Every new WILD rings the alarm bell one step higher. The bell multiplies every win and never goes down.', gorsel: ES + 'zil.webp', kart: GR + 'plaka_crown.webp' },
          { ad: 'Crown Room', kural: 'Every new WILD rings the alarm bell one step higher. The bell multiplies every win and never goes down.' }),
        blue: ikiz({ ad: 'Blue Heart', kural: 'The Blue Heart opens for ' + x(T.bluePrize) + ', then WILDs stay and ring the bell.', gorsel: ES + 'mavi_kalp.webp', kart: GR + 'plaka_blue.webp' },
          { ad: 'Blue Heart', kural: 'The Blue Heart opens for ' + x(T.bluePrize) + ', then WILDs stay and ring the bell.' }),
      },
      mystery: { mod: 'mystery', sonuclar: [{ id: 'lights', pay: MY[0] }, { id: 'crown', pay: MY[1] }, { id: 'blue', pay: MY[2], ust: true }] },
      // ui-core 0.4.0: the living intro: the signature feature (Smash Round), the kit's bonus card and max-win card
      giris: {
        arka: ART + 'sahne/arka.webp', arkaBulanik: 8, arkaKarart: 0.3,
        kartlar: [
          ikiz({ tur: 'ozellik', baslik: 'Smash Round', metin: SMASH_KART,
            katmanlar: [{ src: SYM + 'D.webp', hareket: 'parilti', olcek: 0.78, y: 0.6 }, { src: ART + 'maskot/cekic.webp', hareket: 'salinim', olcek: 0.66, x: 0.62, y: 0.32 }] },
            { baslik: 'Smash Round', metin: SMASH_KART }),
          // one big picture like the other two cards (the kit's 'bonuslar' card put the three wide bonus plates side by side:
          // a thin strip at ~15 % of the card): the BONUS siren that starts every bonus, pulsing like an alarm
          ikiz({ tur: 'ozellik', baslik: '3 Bonuses', metin: BONUS_KART, katmanlar: [{ src: SYM + 'B_k2.webp', hareket: 'nabiz', olcek: 0.86, y: 0.52 }] },
            { baslik: '3 Bonuses', metin: BONUS_KART }),
          { tur: 'maks', gorsel: SYM + 'C.webp' },
        ] },
      paneller: [
        ikiz({ gorsel: SYM + 'W.webp', baslik: 'The tongue', metin: 'The chameleon licks up to 3 jewels into WILDs that double every run.' },
          { baslik: 'The tongue', metin: 'The chameleon licks up to 3 jewels into WILDs that double every run.' }),
        ikiz({ gorsel: SYM + 'D.webp', baslik: 'Smash Round', metin: SMASH_KART }, { baslik: 'Smash Round', metin: SMASH_KART }),
        ikiz({ gorsel: SYM + 'C.webp', baslik: 'Win up to ' + maks.toLocaleString('en-US') + '×', metin: 'Three bonuses: Lights Out, Crown Room and the hidden Blue Heart.' },
          { baslik: 'Win up to ' + maks.toLocaleString('en-US') + '×', metin: 'Three bonuses: Lights Out, Crown Room and the hidden Blue Heart.' }),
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
        try { await SO.oynat(round, h, Object.assign({ mode: round.mode }, ctx)); } catch (e) { kayit.hata = String(e && e.stack || e); throw e; }
      },
      // ui-core 0.3.1+: the game's own bonus intro and total scenes (sahne-oyun.js §5)
      bonusGiris(ctx) { kayit.giris = (kayit.giris || []).concat([{ kind: ctx.kind, spins: ctx.spins, hizli: !!ctx.hizli, sosyal: !!ctx.sosyal }]); return SO.bonusGiris(ctx); },
      bonusGirisBitti(o2) { return SO.bonusGirisBitti(o2); },
      sayimSahnesi(tur, ctx) { kayit.toplam = (kayit.toplam || []).concat([{ tur, kind: ctx && ctx.kind, hizli: !!(ctx && ctx.hizli), capped: !!(ctx && ctx.capped) }]); return SO.sayimSahnesi(tur, ctx); },
      sayimSahnesiBitti(tur, o2) { return SO.sayimSahnesiBitti(tur, o2); },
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
      odemeler: { 7: T.pay[id][4], 6: T.pay[id][3], 5: T.pay[id][2], 4: T.pay[id][1], 3: T.pay[id][0] } }));
    const MRTP = ['base', 'ante', 'onesmash', 'lights', 'crown', 'mystery'].map(m => (E.MODES[m] ? E.MODES[m].label : m) + ' ' + rtp(m)).join(' · ');
    const degerler = T.values.map(v => x(v)).join(', ');
    return {
      how: [
        { tip: 'metin', html: 'The display case has <b>7 columns and 5 rows</b>. A <b>run</b> is 3 or more of the same jewel next to each other in a <b>row</b> (3 to 7 long) or in a <b>column</b> (3 to 5 long). ' + S('Every run pays on its own, as a multiple of the total bet; a jewel can be in a row run and a column run at once. All wins of a spin are added.', 'Every run wins on its own, as a multiple of the total play; a jewel can be in a row run and a column run at once. All wins of a spin are added.') + ' There are no diagonal runs. Diamonds and sirens never take part in a run.' },
        { tip: 'metin', html: '<b>The tongue (every spin, every mode).</b> After the case lands the chameleon may lick <b>0 to 3</b> jewels and turn them into <b>WILDs</b>. How many and where is drawn on its own and never looks at the jewels. A WILD stands for every jewel and <b>doubles</b> every run it is in: two WILDs in one run ×4, three ×8. ' + S('Three or more WILDs alone pay as the Jewelled Crown.', 'Three or more WILDs alone win as the Jewelled Crown.') },
        { tip: 'metin', html: 'Maximum win: <b>' + maks.toLocaleString('en-US') + S('× the bet</b> per round; when it is reached the round ends and pays the maximum.', '× the play amount</b> per round; when it is reached the round ends with the maximum win.') + ' RTP by mode: ' + MRTP + '.' },
      ],
      pay: [{ tip: 'odeme', semboller: odeme }],
      feat: [
        { tip: 'ozellik', gorsel: SYM + 'W.webp', ad: 'WILD', html: 'WILDs come only from the chameleon\'s tongue: there is no WILD on the reels. ' + S('The WILD has no pay of its own; it doubles every run it completes.', 'The WILD has no win of its own; it doubles every run it completes.') },
        { tip: 'ozellik', gorsel: SYM + 'D.webp', ad: 'Smash Round', html: '<b>' + T.smashNeed + ' or more diamonds</b> on a base spin (or Inside Job) smash the glass. Every diamond shows a value (' + degerler + S(' the bet', ' the play amount') + ') and stays in place; every other cell empties and <b>' + T.smashRespins + ' respins</b> start.' },
        // the long feature texts are split into short paragraphs: in the smallest popout every paragraph must fit the scrolling box whole
        { tip: 'metin', html: 'Smash Round respins: every empty cell may get a new diamond; a new diamond sets the respins back to ' + T.smashRespins + '. No diamonds land in free spins.' },
        { tip: 'metin', html: 'Every column that fills up raises the <b>alarm</b>: ' + ALARM + ' with 0 to 7 full columns. ' + S('The round pays the sum of all diamonds × the alarm.', 'The round wins the sum of all diamonds × the alarm.') + ' A full case of 35 diamonds adds the <b>Crown Jewel</b> ' + x(T.jewel) + ' before the alarm.' },
        { tip: 'ozellik', gorsel: SYM + 'B_k2.webp', ad: 'BONUS sirens', html: 'At most one siren per column, counted anywhere. <b>' + N[0] + ' sirens</b> start Lights Out, <b>' + N[1] + '</b> start Crown Room, <b>' + N[2] + ' or more</b> start the hidden <b>Blue Heart</b>. In every bonus, ' + T.retrig + ' or more sirens on a free spin add <b>' + T.add + ' spins</b> (' + T.maxSpins + ' spins at most).' },
        { tip: 'ozellik', gorsel: ES + 'fener.webp', ad: 'Lights Out', html: '<b>' + SP.lights + ' free spins.</b> Every WILD the tongue leaves <b>stays</b> in its cell until the bonus ends; later runs can cross several of them.' },
        { tip: 'ozellik', gorsel: ES + 'zil.webp', ad: 'Crown Room', html: '<b>' + SP.crown + ' free spins.</b> The <b>alarm bell</b> multiplies every win of the bonus. Every new WILD rings it one step higher (' + T.bell.map(v => '×' + v).join(', ') + ') and it <b>never goes down</b>.' },
        { tip: 'ozellik', gorsel: ES + 'mavi_kalp.webp', ad: 'Blue Heart (hidden)', html: S('Cannot be bought: only <b>' + N[2] + ' sirens</b> or the Mystery Case start it.', 'Not in the feature menu: only <b>' + N[2] + ' sirens</b> or the Mystery Case start it.') + ' <b>' + SP.blue + ' free spins.</b> The Blue Heart diamond opens for <b>' + x(T.bluePrize) + '</b>.' },
        { tip: 'metin', html: 'Blue Heart: then ' + T.blueWilds + ' WILDs land and stay, the bell starts at ×' + T.bell[T.bellStart.blue] + ', and every new WILD both stays and rings the bell (up to ×' + BELL_TOP + ').' },
        { tip: 'metin', html: S('Blue Heart always pays at least <b>' + FLOOR + '×</b> the bet (the Mystery Case price); a shortfall is made up at the end and shown.', 'Blue Heart always wins at least <b>' + FLOOR + '×</b> the play amount (the Mystery Case price); a shortfall is made up at the end and shown.') },
        { tip: 'ozellik', gorsel: SYM + 'D.webp', ad: 'One Smash', html: S('One round at ' + C.onesmash + '× the bet.', 'One round for ' + C.onesmash + '× the play amount.') + ' The case opens with <b>' + T.buyDiamonds + ' diamonds</b> and the alarm already at <b>×' + T.alarm[T.buyAlarm] + '</b>, then plays the Smash Round. The tongue does not lick in this round.' },
        { tip: 'ozellik', gorsel: ES + 'canta.webp', ad: 'Mystery Case', html: S('Costs ' + C.mystery + '× the bet', 'Can be played for ' + C.mystery + '× the play amount') + ' and always opens a bonus: Lights Out <b>' + MY[0] + '%</b>, Crown Room <b>' + MY[1] + '%</b>, Blue Heart <b>' + MY[2] + '%</b> (the published shares). Two sirens land on columns 1 and 2 at once; the other columns slow down. <b>The number of sirens that land is the outcome</b>: ' + N[0] + ' Lights Out, ' + N[1] + ' Crown Room, ' + N[2] + ' Blue Heart.' },
        { tip: 'ozellik', gorsel: SYM + 'B_k2.webp', ad: 'Inside Job', html: S('Costs ' + C.ante + '× the bet per spin', 'Can be played for ' + C.ante + '× the play amount per spin') + ' and stays on until switched off. Sirens land more often; the rules of the spin do not change.' },
        { tip: 'metin', html: S('Bought bonuses and the Mystery Case first play an opening spin where the sirens land; the tongue works on it as in the base game and its win is part of the round.', 'Bonuses from the feature menu and the Mystery Case first play an opening spin where the sirens land; the tongue works on it as in the base game and its win is part of the round.') + ' Inside Job and the Mystery Case stay on after the first confirmation until you switch them off. <b>Skip</b> jumps to the bonus total without playing the rest; ' + S('the payout is the same.', 'the total win is the same.') },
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
