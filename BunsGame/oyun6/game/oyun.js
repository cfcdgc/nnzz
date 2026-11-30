/* oyun.js — Eye Owe You (BunsGame): the game object handed to the shell (Kabuk, ui-core API.md §2) and the wiring between
   shell, stage and sound. Shape copied from kits/sablon-oyun; the content is this game's.
     - modes, rules, feature panels, bonus cards: data the shell shows (it never reads a book)
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with two packs (BunsGame interface sounds from the kit, then the game's own pack), bound to the stage
       hook (Sahne.sfx, filtered by SahneOyun.sesSuz) and to the shell (Kabuk.ses)
   Numbers shown to the player (RTP, max win, appraisal shares) come from math/report.json (game/demo-pack.js) and from the
   engine's own tables, never typed by hand. */
(function (root) {
  'use strict';
  const E = root.Motor, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'buns';                  // the brand of game/ui/ (tools/kit-kur.js installs it; tools/checks.js compares)
  const SLUG = 'eye-owe-you', AD = 'Eye Owe You', SURUM = '0.2.0';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? Number(R[id].rtp).toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100;
  const ART = 'assets/art/', KART = ART + 'kart/';
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], bolge: null, basla: false, ses: null, hata: null };

  // appraisal tables straight from the engine (the shares the rules print are the engine's weights)
  const pay = (tab, i) => { const w = E.T.valueW[tab], t = w.reduce((a, b) => a + b, 0); return (100 * w[i] / t); };
  const tablo = tab => E.T.values.map((v, i) => ({ v, p: pay(tab, i) })).filter(x => x.p > 0)
    .map(x => '×' + x.v + ' <b>' + (x.p >= 1 ? x.p.toFixed(x.p % 1 ? 1 : 0) : x.p.toFixed(2)).replace(/\.0$/, '') + '%</b>').join(' · ');
  const MY = E.T.mystery.p.map(p => Math.round(p * 100));            // [iou, tag, paid] shares of the Mystery Ticket
  // stake.us (social) copy (v0.2.0, Engine Support issue 30 Nov): every text a player can read has an explicit social twin
  // written by hand (no blind word swap): no bet / pay / paid / cost / buy / cash... (kits/ui-core/metin.js RESTRICTED); the
  // hidden bonus is "Settled in Full" there. tools/checks.js 'sosyal' scans the whole game in social mode.
  const SOC = { paidName: 'Settled in Full' };
  const ikiz = (o, alanlar) => { for (const [k, v] of Object.entries(alanlar)) o[k + 'Social'] = v; return o; };
  const ADLAR = { L1: 'Ten', L2: 'Jack', L3: 'Queen', L4: 'King', L5: 'Ace', H4: 'Cash Roll', H3: 'Glass Eye', H2: 'Gold Tooth', H1: 'Diamond Ring' };
  const ADLAR_SOC = Object.assign({}, ADLAR, { H4: 'Coin Roll' });

  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    return {
      ad: AD, surum: SURUM, marka, accent: '#ff7a1a', accentInk: '#17131c', logo: ART + 'ui/logo.webp',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.4, 1, 2, 4, 10, 20, 50, 100],

      modlar: [
        { id: 'base', tur: 'taban', ad: 'Base game', rtp: rtp('base'), maks },
        ikiz({ id: 'ante', tur: 'acKapa', ad: 'Extra Tickets', cumle: 'BONUS tickets land more often: I.O.U. Spins start about 6 times as often.', oynaklik: 2, amblem: KART + 'ante.webp', rtp: rtp('ante'), maks },
          { ad: 'Extra Tickets', cumle: 'BONUS tickets land more often: I.O.U. Spins start about 6 times as often.' }),
        ikiz({ id: 'offer', tur: 'acKapa', ad: 'Final Offer', cumle: 'One spin: reels 2 and 3 turn fully WILD and the loupe covers reels 1 to 3, so all 40 lines win ×5 to ×500.', oynaklik: 3, amblem: KART + 'offer.webp', rtp: rtp('offer'), maks },
          { ad: 'Final Offer', cumle: 'One spin: reels 2 and 3 turn fully WILD and the loupe covers reels 1 to 3, so all 40 lines win ×5 to ×500.' }),
        ikiz({ id: 'iou', tur: 'al', ad: 'I.O.U. Spins', cumle: '10 free spins. Unpaid appraisals go into the debt book and are paid on the next line through the loupe.', oynaklik: 3, amblem: KART + 'iou.webp', rtp: rtp('iou'), maks },
          { ad: 'I.O.U. Spins', cumle: '10 free spins. Appraisals without a win go into the debt book and multiply the next line through the loupe.' }),
        ikiz({ id: 'tag', tur: 'al', ad: 'Tag Sale', cumle: '10 free spins. Every appraisal sticks a price tag on its cell; wins are multiplied by the tags they cross.', oynaklik: 4, amblem: KART + 'tag.webp', rtp: rtp('tag'), maks },
          { ad: 'Tag Sale', cumle: '10 free spins. Every appraisal sticks a price tag on its cell; wins are multiplied by the tags they cross.' }),
        ikiz({ id: 'mystery', tur: 'acKapa', ad: 'Mystery Ticket', cumle: 'Always a bonus: count the tickets that land. 3 I.O.U. Spins (' + MY[0] + '%), 4 Tag Sale (' + MY[1] + '%), 5 the hidden Paid in Full (' + MY[2] + '%).', oynaklik: 5, amblem: KART + 'mystery.webp', rtp: rtp('mystery'), maks },
          { ad: 'Mystery Ticket', cumle: 'Always a bonus: count the tickets that land. 3 I.O.U. Spins (' + MY[0] + '%), 4 Tag Sale (' + MY[1] + '%), 5 the hidden ' + SOC.paidName + ' (' + MY[2] + '%).' }),
        ikiz({ id: 'full', tur: 'gizli', ad: 'Paid in Full' }, { ad: SOC.paidName }),
      ],
      bonuslar: {
        iou: ikiz({ ad: 'I.O.U. Spins', kural: 'Unpaid appraisals are written in the debt book. The next win through the loupe pays the whole debt.', gorsel: KART + 'b-iou.webp', kart: KART + 'b-iou.webp' },
          { ad: 'I.O.U. Spins', kural: 'Appraisals without a win are written in the debt book. The next win through the loupe is multiplied by the whole book.' }),
        tag: ikiz({ ad: 'Tag Sale', kural: 'Every appraisal sticks a price tag on its cell. A line win is multiplied by the sum of the tags it crosses.', gorsel: KART + 'b-tag.webp', kart: KART + 'b-tag.webp' },
          { ad: 'Tag Sale', kural: 'Every appraisal sticks a price tag on its cell. A line win is multiplied by the sum of the tags it crosses.' }),
        full: ikiz({ ad: 'Paid in Full', kural: 'The loupe grows to 2×2. Every appraisal is added to a debt book that never resets; wins through the loupe pay the whole book.', gorsel: KART + 'b-paid.webp', kart: KART + 'b-paid.webp' },
          { ad: SOC.paidName, kural: 'The loupe grows to 2×2. Every appraisal is added to a debt book that never resets; wins through the loupe are multiplied by the whole book.' }),
      },
      mystery: { mod: 'mystery', sonuclar: [{ id: 'iou', pay: MY[0] }, { id: 'tag', pay: MY[1] }, { id: 'full', pay: MY[2], ust: true }] },
      paneller: [
        ikiz({ gorsel: KART + 'p-lup.webp', baslik: 'Appraised ×500', metin: 'Every spin the loupe prices one cell from ×2 to ×500.' }, { baslik: 'Appraised ×500', metin: 'Every spin the loupe prices one cell from ×2 to ×500.' }),
        ikiz({ gorsel: KART + 'b-iou.webp', baslik: 'Three bonuses', metin: 'Debt book, sticky price tags and a hidden Paid in Full.' }, { baslik: 'Three bonuses', metin: 'Debt book, sticky price tags and a hidden ' + SOC.paidName + '.' }),
        ikiz({ gorsel: KART + 'b-paid.webp', baslik: 'Win up to ' + maks.toLocaleString('en-US') + '×', metin: 'Small line wins meet big appraisals.' }, { baslik: 'Win up to ' + maks.toLocaleString('en-US') + '×', metin: 'Small line wins meet big appraisals.' }),
      ],
      // the rules: oyun.kurallar({ social }) -> the social twin of every sentence when social is true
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
      basla() { kayit.basla = true; if (root.Ses) { root.Ses.kilitAc(); root.Ses.muzik('base'); root.Ses.ortam('amb_shop'); } },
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

  function kurallar(soc) {
    const S = (n, z) => (soc ? z : n), PIF = S('Paid in Full', SOC.paidName), AD_ = soc ? ADLAR_SOC : ADLAR;
    const sym = id => KART + 'sym-' + id + '.webp';
    const odeme = E.REG.slice().reverse().map(id => ({ ad: AD_[id], gorsel: sym(id), odemeler: { 5: E.T.pay[id][2], 4: E.T.pay[id][1], 3: E.T.pay[id][0] } }));
    const MRTP = ['base', 'ante', 'offer', 'iou', 'tag', 'mystery'].map(m => (E.MODES[m] ? E.MODES[m].label : m) + ' ' + rtp(m)).join(' · ');
    const N = E.T.need;
    return {
      how: [
        { tip: 'metin', html: 'The board has <b>5 reels and 4 rows</b> with <b>40 fixed lines</b>. A line wins with <b>3 or more</b> of the same symbol on adjacent reels, starting from the leftmost reel. ' + S('Line wins are multiples of the total bet; all line wins of a spin are added.', 'Line wins are multiples of the total play; all line wins of a spin are added.') },
        { tip: 'metin', html: '<b>Appraisal (every spin, every mode).</b> Before the reels stop, the pawnbroker\'s loupe settles on <b>one of the 12 cells of reels 1 to 3</b> (each equally likely) and the price tag shows a value from <b>×2 to ×500</b>. ' + S('Every winning line that passes through the appraised cell is paid <b>× that value</b>; lines that do not pass through it pay ×1.', 'Every winning line that passes through the appraised cell wins <b>× that value</b>; lines that do not pass through it win ×1.') + ' The cell and the value are drawn <b>independently of the result</b>: a big tag is as likely on a losing spin as on a winning one. In the base game the value is not carried to the next spin.' },
        { tip: 'metin', html: 'Appraisal values in the base game and Extra Tickets: ' + tablo('base') + '.' },
        { tip: 'metin', html: 'Maximum win: <b>' + maks.toLocaleString('en-US') + S('× the bet</b> per round; when it is reached the round ends and pays the maximum.', '× the play amount</b> per round; when it is reached the round ends with the maximum win.') + ' RTP by mode: ' + MRTP + '.' },
      ],
      pay: [{ tip: 'odeme', semboller: odeme }],
      feat: [
        { tip: 'ozellik', gorsel: KART + 'sym-W.webp', ad: 'WILD', html: S('The <b>WILD</b> sign lands on <b>reels 2 to 5</b> and stands for every paying symbol (not the BONUS ticket). It has no pay of its own.', 'The <b>WILD</b> sign lands on <b>reels 2 to 5</b> and stands for every winning symbol (not the BONUS ticket). It has no win of its own.') + ' A WILD in the appraised cell multiplies every line that passes through it.' },
        { tip: 'ozellik', gorsel: KART + 'sym-S.webp', ad: 'BONUS ticket', html: 'At most one BONUS ticket per reel, counted anywhere: <b>' + N[0] + ' tickets</b> start I.O.U. Spins, <b>' + N[1] + '</b> start Tag Sale, <b>' + N[2] + '</b> start the hidden <b>' + PIF + '</b>. In every bonus, 3 or more tickets on a free spin add <b>4 spins</b> (30 spins at most). Bonus reels carry more WILDs.' },
        { tip: 'ozellik', gorsel: KART + 'b-iou.webp', ad: 'I.O.U. Spins', html: S('<b>10 free spins</b>, one loupe cell. When no win passes through the loupe, that spin\'s value is <b>written in the debt book</b>. The first win through the loupe pays those lines × (the spin\'s value + the whole book), then the book is cleared. <b>Debt left in the book when the bonus ends is not paid.</b>',
          '<b>10 free spins</b>, one loupe cell. When no win passes through the loupe, that spin\'s value is <b>written in the debt book</b>. The first win through the loupe multiplies those lines × (the spin\'s value + the whole book), then the book is cleared. <b>Debt left in the book when the bonus ends adds nothing.</b>') + ' Values: ' + tablo('iou') + '.' },
        { tip: 'ozellik', gorsel: KART + 'b-tag.webp', ad: 'Tag Sale', html: '<b>10 free spins</b>, starting with <b>3 price tags</b> on reels 1 to 3. Every spin the appraised cell gets a tag with its value; tags stay for the whole bonus and a second tag on the same cell is added to it. A line win is multiplied by the <b>sum of all tags on its winning cells</b> (×1 when it crosses none). Values: ' + tablo('tag') + '.' },
        { tip: 'ozellik', gorsel: KART + 'b-paid.webp', ad: PIF + ' (hidden)', html: S('Cannot be bought: only <b>5 BONUS tickets</b> or the Mystery Ticket start it.', 'Not in the feature menu: only <b>5 BONUS tickets</b> or the Mystery Ticket start it.') + ' <b>10 free spins</b>; the loupe covers <b>2×2 cells</b> on reels 1 to 3. The debt book starts at <b>×5</b> and every spin\'s value is added, ' + S('paid or not', 'won or not') + '; it <b>never resets</b>. Every win through the loupe is multiplied by the whole book. Values: ' + tablo('paid') + '.' },
        { tip: 'ozellik', gorsel: KART + 'offer.webp', ad: 'Final Offer', html: S('One spin at ' + E.MODES.offer.cost + '× the bet.', 'One spin for ' + E.MODES.offer.cost + '× the play amount.') + ' Reels 2 and 3 are fully WILD and the loupe covers all of reels 1 to 3, so <b>all 40 lines win</b> and every line is multiplied by the tag. No BONUS tickets land. Values: ' + tablo('offer') + '.' },
        { tip: 'ozellik', gorsel: KART + 'mystery.webp', ad: 'Mystery Ticket', html: S('Costs ' + E.MODES.mystery.cost + '× the bet', 'Can be played for ' + E.MODES.mystery.cost + '× the play amount') + ' and always opens a bonus: I.O.U. Spins <b>' + MY[0] + '%</b>, Tag Sale <b>' + MY[1] + '%</b>, ' + PIF + ' <b>' + MY[2] + '%</b> (these are the published shares). Two tickets land on reels 1 and 2; reels 3 to 5 then stop one by one, slower while they can still add a ticket. <b>The number of tickets that land is the outcome</b>: ' + N[0] + ' I.O.U. Spins, ' + N[1] + ' Tag Sale, ' + N[2] + ' ' + PIF + '.' },
        { tip: 'ozellik', gorsel: KART + 'ante.webp', ad: 'Extra Tickets', html: S('Costs ' + E.MODES.ante.cost + '× the bet per spin', 'Can be played for ' + E.MODES.ante.cost + '× the play amount per spin') + ' and stays on until switched off. BONUS tickets land more often; the rules of the spin do not change.' },
        { tip: 'metin', html: S('Bought bonuses and the Mystery Ticket first play an opening spin where the tickets land; the loupe works on it as in the base game and its win is part of the round.', 'Bonuses from the feature menu and the Mystery Ticket first play an opening spin where the tickets land; the loupe works on it as in the base game and its win is part of the round.') + ' Final Offer, Extra Tickets and the Mystery Ticket stay on after the first confirmation until you switch them off. <b>Skip</b> jumps to the bonus total without playing the rest; ' + S('the payout is the same.', 'the total win is the same.') },
      ],
    };
  }

  // ---- sound: BunsGame interface pack (from the kit, never changed) + the game's own pack; one engine for stage and shell
  function sesKur(ui) {
    const Ses = root.Ses, SO = root.SahneOyun; if (!Ses) return;
    Ses.kur({ packs: [{ base: ui + 'ses/' }, { base: 'assets/ses/' }], key: SLUG });
    root.Sahne.sfx.bagla((ad, op) => SO.sesSuz(ad, op));
    // the shell's moments: big-win stages and cards get the game's own events (the interface pack has none for them)
    let kademe = 0;
    root.Kabuk.ses.bagla((ad, op) => {
      if (ad === 'bigwin_1') kademe = 0;
      if (ad === 'bigwin_kademe') { kademe++; ad = kademe >= 2 ? 'bigwin_3' : 'bigwin_2'; }
      if (/^bigwin_/.test(ad)) SO.kutlamaKademe(ad);
      // the end of the big-win count (kit 0.2.2: cal('sayimBitti', { tier: 'big'|'mega'|'epic'|'max' })) rings the game's own register bell
      if (ad === 'count_end') op = Object.assign({}, op, { tier: { big: 2, mega: 3, epic: 4, max: 4 }[op && op.tier] || 2 });
      return Ses.cal(ad, Object.assign({}, op, ad === 'bigwin_1' ? { tier: 2 } : ad === 'bigwin_2' ? { tier: 3 } : /bigwin_(3|max)/.test(ad) ? { tier: 4 } : null));
    }, { sayim: 'bigwin_1', sayimBitti: 'count_end', kademe: 'bigwin_kademe', maks: 'bigwin_max', bonusKart: 'bonus_enter', toplamKart: 'total_receipt', mystery: 'mystery_reveal', uyari: 'ui_error', acilis: 'ui_stamp' });
  }

  root.Oyun = {
    MARKA, SLUG, AD, SURUM,
    baslat(o) { return root.Kabuk.baslat({ host: o.host, oyun: oyunNesnesi(o) }); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
