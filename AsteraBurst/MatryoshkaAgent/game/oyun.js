/* oyun.js — Matryoshka Agent's game object for the shell (Kabuk, ui-core 0.3.0 API.md §2) and the wiring between shell, stage and sound.
     - modes, the count choice (1 / 5 / 10 dolls), the Double Agents ante, the two special rounds sold, Red Square (named only)
     - the rules page (math/KURALLAR-TASLAK.md), every number from math/report.json through game/demo-pack.js (never typed by hand)
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with two packs (the AsteraBurst interface pack from the kit, then the game's own) */
(function (root) {
  'use strict';
  const E = root.Motor, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'burst';
  const SLUG = 'matryoshka-agent', AD = 'Matryoshka Agent', SURUM = '0.1.0';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? R[id].rtp.toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100;
  const n0 = (v, d) => Number(v).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: d === undefined ? 0 : d });
  const sr = (m, k) => (R[m] && R[m].specialRounds && R[m].specialRounds[k]) || {};
  const A = 'assets/art/';
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], secim: [], bolge: null, basla: false, ses: null, hata: null };

  // ---- the rules page (math/KURALLAR-TASLAK.md); social: no bet / buy / pay / cost wording ----
  function kurallar(sos) {
    const bet = sos ? 'the play amount' : 'the bet', dollCost = sos ? 'each doll is one play' : 'each doll costs one bet';
    const b = R.base || {}, ba = R.base_ante || {}, sh = R.safehouse || {}, dc = R.deepcover || {};
    const how = [{ tip: 'metin', html:
      `Choose how many dolls to open: <b>1, 5 or 10</b> (${dollCost}), then press <b>OPEN</b>. Every doll is opened shell by shell (<b>1 to 6 shells</b>). ` +
      `Every shell reveals a <b>value plate</b>: a blank, or a multiplier of ${bet}. Deeper shells are blank less often. A doll wins <b>the sum of its plates × its doll multiplier</b>. ` +
      `The round wins the sum of its dolls. The live total multiplier of the round is shown at the top while the dolls open.` },
      { tip: 'metin', html: `<b>Controls of this game.</b> <b>DOLLS 1 / 5 / 10</b> chooses how many dolls the next round opens; <b>TOTAL</b> shows what that round is ${sos ? 'played for' : 'priced at'}. ` +
        `<b>OPEN</b> opens the dolls; pressing it again (or tapping the table, or Space) during a round shows the result at once. <b>FEATURES</b> opens Double Agents (on / off), Safehouse and Deep Cover. ` +
        `The strip at the top shows the round's live <b>TOTAL ×</b> and your <b>BEST</b> win of this session.` }];
    const pay = [
      { tip: 'ozellik', gorsel: A + 'panel1_katman.webp', ad: 'The dolls', html:
        `<b>Ordinary dolls</b> (general, ballerina, cipher clerk, cosmonaut): ×1. The face is only a picture and never changes a value.<br>` +
        `<b>Double Agent</b> (black doll): multiplies its plates by <b>×2, ×3 or ×5</b>.<br><b>Gold doll</b>: uses larger plates (×0.5 to ×25) with fewer blanks and tends to have more shells.` },
      { tip: 'metin', html: 'Plate values on the table: blank, ×0.1, ×0.2, ×0.3, ×0.5, ×1, ×2, ×5, ×10. Gold doll plates: blank, ×0.5, ×1, ×2, ×3, ×5, ×10, ×25. ' +
        'Plate colour shows the value: blue below ×1, violet ×1 to ×4.99, gold ×5 and above.' },
    ];
    const feat = [
      { tip: 'ozellik', gorsel: A + 'panel3_mikrofilm.webp', ad: 'Microfilm', html:
        `<b>Microfilm</b> can come out of a doll's innermost shell. After the table is opened, a microfilm leads to a special round. The doll it came out of decides which one: ` +
        `1 to 4 shells → <b>Safehouse</b>; 5 or 6 shells → <b>Deep Cover</b>; a <b>gold doll with 6 shells</b> → <b>Red Square</b>. ` +
        `If several microfilms come out in one round, the strongest special round they point to is played (one per round).` },
      { tip: 'ozellik', gorsel: A + 'kart_safehouse.webp', ad: 'Special rounds', html:
        `Every special round is one round of <b>8 dolls</b> opened one after the other. A <b>FILE multiplier</b> grows by 1 with every opened shell, and every doll wins ` +
        `<b>the sum of its plates × its doll multiplier × the FILE multiplier</b> (after its own shells). Special rounds have no blank plates.<br>` +
        `<b>Safehouse:</b> FILE starts at ×1. Plates ×0.1 to ×10 (gold dolls ×0.5 to ×25).<br>` +
        `<b>Deep Cover:</b> FILE starts at ×3, and every doll has at least 4 shells. Plates ×0.1 to ×100 (gold dolls ×0.5 to ×100).` },
      { tip: 'ozellik', gorsel: A + 'kart_redsquare.webp', ad: 'Red Square', html:
        `<b>Red Square</b> is never ${sos ? 'offered in the menu' : 'sold'}, the top event: FILE starts at ×3; 8 gold dolls with 6 shells each; every plate is ×0.5 or more (×0.5 to ×250). ` +
        `The smallest possible Red Square wins <b>${n0(PK.report.rsFloorRule)}×</b> ${bet}, so Red Square always wins at least ${n0(PK.report.rsFloorRule)}×, unless the max win ends the round first. ` +
        `Inside a Safehouse or a Deep Cover, a gold doll with 6 shells can also hide microfilm: Red Square follows that special round.` },
      { tip: 'metin', html:
        `How often (1 doll per ${sos ? 'play' : 'bet'}, published tables): a special round comes once in <b>${n0(sr('base', 'safehouse').oneInDolls && 1 / (1 / sr('base', 'safehouse').oneInDolls + 1 / sr('base', 'deepcover').oneInDolls + 1 / sr('base', 'redsquare').oneInDolls))}</b> dolls on average. ` +
        `Safehouse 1 in <b>${n0(sr('base', 'safehouse').oneInDolls)}</b> dolls, Deep Cover 1 in <b>${n0(sr('base', 'deepcover').oneInDolls)}</b>, Red Square 1 in <b>${n0(sr('base', 'redsquare').oneInDolls)}</b>. ` +
        `Average win: Safehouse <b>${n0(sr('base', 'safehouse').meanWinX, 2)}×</b>, Deep Cover <b>${n0(sr('base', 'deepcover').meanWinX, 2)}×</b>, Red Square <b>${n0(sr('base', 'redsquare').meanWinX, 2)}×</b> ${bet}.` },
      { tip: 'ozellik', gorsel: A + 'amblem_doubleagents.webp', ad: 'Double Agents (on / off)', html:
        `Each doll ${sos ? 'is 1.5 plays' : 'costs 1.5× the bet'}. Black Double Agent dolls come more often; every value and every rule stays the same. ` +
        `Special rounds come once in <b>${n0(1 / (1 / sr('base_ante', 'safehouse').oneInDolls + 1 / sr('base_ante', 'deepcover').oneInDolls + 1 / sr('base_ante', 'redsquare').oneInDolls))}</b> dolls on average ` +
        `(Safehouse 1 in ${n0(sr('base_ante', 'safehouse').oneInDolls)}, Deep Cover 1 in ${n0(sr('base_ante', 'deepcover').oneInDolls)}, Red Square 1 in ${n0(sr('base_ante', 'redsquare').oneInDolls)}). Stays on until you switch it off.` },
      { tip: 'ozellik', gorsel: A + 'amblem_safehouse.webp', ad: sos ? 'Special rounds you can get' : 'Special rounds you can buy', html:
        `<b>Safehouse — ${n0(sh.cost)}× ${bet}.</b> One round of 8 dolls, the FILE multiplier grows with every shell. Every Safehouse wins something. ` +
        `Average win <b>${n0((sh.rtp || 0) * (sh.cost || 0) / 100, 2)}×</b>; Red Square follows in 1 of <b>${n0(sr('safehouse', 'redsquare').oneIn)}</b>.<br>` +
        `<b>Deep Cover — ${n0(dc.cost)}× ${bet}.</b> One round of 8 dolls with at least 4 shells each, FILE starts at ×3. Every Deep Cover wins something. ` +
        `Average win <b>${n0((dc.rtp || 0) * (dc.cost || 0) / 100, 2)}×</b>; Red Square follows in 1 of <b>${n0(sr('deepcover', 'redsquare').oneIn)}</b>. ` +
        `Red Square ${sos ? 'is never offered in the menu' : 'cannot be bought'}.` },
      { tip: 'metin', html:
        `Max win: <b>${n0(maks)}×</b> ${bet} in every mode, reached by ordinary rounds. Reaching it ends the round. ` +
        `Theoretical return to player (RTP): <b>${rtp('base')}</b> in every mode (1, 5 or 10 dolls, with or without Double Agents, Safehouse, Deep Cover). ` +
        `How often a round wins something (on average): 1 doll once in <b>${(b.hitOneIn || 0).toFixed(2)}</b> rounds, 5 dolls once in <b>${((R.x5 || {}).hitOneIn || 0).toFixed(2)}</b>, 10 dolls once in <b>${((R.x10 || {}).hitOneIn || 0).toFixed(2)}</b>.` },
    ];
    return { how, pay, feat };
  }

  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    return {
      ad: AD, surum: SURUM, marka, accent: '#c8202c', accentInk: '#fff', logo: A + 'logo.webp',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],
      eylem: 'OPEN', canli: true, enIyi: true,
      secim: { tur: 'adet', etiket: 'DOLLS', secenekler: [{ etiket: '1', mod: 'base', anteMod: 'base_ante' }, { etiket: '5', mod: 'x5', anteMod: 'x5_ante' }, { etiket: '10', mod: 'x10', anteMod: 'x10_ante' }] },
      secildi(x) { kayit.secim.push([x.i, x.mod, x.anteMod]); const n = { base: 1, x5: 5, x10: 10 }[x.mod] || 1; SO.secim(n); },
      modlar: [
        { id: 'base', tur: 'taban', ad: '1 doll', rtp: rtp('base'), maks },
        { id: 'x5', tur: 'taban', ad: '5 dolls', rtp: rtp('x5'), maks },
        { id: 'x10', tur: 'taban', ad: '10 dolls', rtp: rtp('x10'), maks },
        { id: 'base_ante', tur: 'acKapa', ante: true, ad: 'Double Agents', cumle: 'Black Double Agent dolls come far more often (×2, ×3, ×5). 1.5× per doll.',
          cumleSocial: 'Black Double Agent dolls come far more often (×2, ×3, ×5). 1.5 plays per doll.', oynaklik: 3, amblem: A + 'amblem_doubleagents.webp', rtp: rtp('base_ante'), maks },
        { id: 'safehouse', tur: 'al', ad: 'Safehouse', cumle: 'One safehouse round: 8 dolls, the FILE multiplier grows with every shell. Always wins something.',
          oynaklik: 4, amblem: A + 'amblem_safehouse.webp', rtp: rtp('safehouse'), maks },
        { id: 'deepcover', tur: 'al', ad: 'Deep Cover', cumle: 'One deep cover round: 8 deep dolls (4+ shells), FILE starts at ×3, plates up to ×100. Always wins something.',
          oynaklik: 5, amblem: A + 'amblem_deepcover.webp', rtp: rtp('deepcover'), maks },
        { id: 'redsquare', tur: 'gizli', ad: 'Red Square' },
      ],
      bonuslar: {
        safehouse: { ad: 'Safehouse', kural: '8 dolls, one after the other. Every shell adds 1 to the FILE multiplier.', gorsel: A + 'kart_safehouse.webp' },
        deepcover: { ad: 'Deep Cover', kural: '8 deep dolls, at least 4 shells each. FILE starts at ×3.', gorsel: A + 'kart_deepcover.webp' },
        redsquare: { ad: 'Red Square', kural: '8 gold dolls, 6 shells each. FILE starts at ×3, every plate ×0.5 or more.', gorsel: A + 'kart_redsquare.webp' },
      },
      paneller: [
        { gorsel: A + 'panel1_katman.webp', baslik: 'Shell by shell', metin: 'Every shell shows a plate. Deeper shells win more often.' },
        { gorsel: A + 'panel2_ciftajan.webp', baslik: 'Double Agents', metin: 'Black dolls multiply their plates by ×2, ×3 or ×5.' },
        { gorsel: A + 'panel3_mikrofilm.webp', baslik: 'Microfilm', metin: 'The innermost shell can hide microfilm: a special round.' },
      ],
      kurallar: Object.assign(kurallar(false), { social: kurallar(true) }),
      metin: { en: {}, tr: {} },

      // ---- stage bridge ----
      async yukle(ilerleme) {
        sesKur(o.ui);
        await SO.yukle({ host: o.sahne, marka }, ilerleme);
      },
      yerlestir(bolge) { kayit.bolge = bolge; SO.yerlestir(bolge); },
      basla() { kayit.basla = true; if (root.Ses) { root.Ses.kilitAc(); root.Ses.muzik('base'); } },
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

  // ---- sound: the AsteraBurst interface pack (from the kit, never changed) + the game's own pack; one engine for stage and shell
  function sesKur(ui) {
    const Ses = root.Ses; if (!Ses) return;
    Ses.kur({ packs: [{ base: ui + 'ses/' }, { base: 'assets/ses/' }], key: SLUG });
    root.Sahne.sfx.bagla((ad, op) => Ses.cal(ad, op));
    root.Kabuk.ses.bagla((ad, op) => Ses.cal(ad, op), { sayim: 'count_loop', sayimBitti: 'count_end', kademe: 'tier_up', maks: 'max_win', bonusKart: 'bonus_card', toplamKart: 'total_card', uyari: 'ui_error' });
  }

  root.Oyun = {
    MARKA, SLUG, AD, SURUM,
    baslat(o) { return root.Kabuk.baslat({ host: o.host, oyun: oyunNesnesi(o) }); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
