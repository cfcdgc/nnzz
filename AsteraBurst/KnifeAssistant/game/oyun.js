/* oyun.js — Knife Assistant (AsteraBurst AB1): the game object handed to the shell (Kabuk, ui-core API.md §2, 0.3.0 Burst fields)
   and the wiring between shell, stage and sound.
     - modes, the player's choice (1 / 5 / 10 knives), the ante (Gold Knives), the two bought acts, rules, panels, act cards: data
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with two packs (the AsteraBurst interface sounds from the kit, then the game's own), bound to the stage
       hook (Sahne.sfx) and to the shell (Kabuk.ses)
   Every number the player reads (wheel values, chances, RTP, max win, act figures) comes from the engine (Motor.CARK, Motor.T)
   or from math/report.json through game/demo-pack.js; none is typed by hand. The English game text never uses the Turkish
   working name of the inner band ("Kil Payi"): it is the Close Shave band.                                                     */
(function (root) {
  'use strict';
  const E = root.Motor, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'burst';                 // the brand of game/ui/ (tools/kit-kur.js installs it; tools/checks.js compares the two)
  const SLUG = 'knife-assistant', AD = 'Knife Assistant', SURUM = '0.1.0';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? R[id].rtp.toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100;
  const A = 'assets/art/ui/';
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], bolge: null, basla: false, ses: null, hata: null, secim: [] };

  // ---- numbers from the engine and the report ----
  const x = v => '×' + (v / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });               // 1/100 of the bet -> ×0.2, ×1,000
  const pct = p => (Math.round(p * 1000) / 10).toLocaleString('en-US') + '%';
  const birIn = n => '1 in ' + Math.round(n).toLocaleString('en-US');
  const b1 = (R.base && R.base.acts) || {}, a1 = (R.base_ante && R.base_ante.acts) || {};
  const T = E.T, ACT = T.act;
  const alkisSon = k => ACT[k].alkisBas + ACT[k].alkisArtis * (ACT[k].atis - 1);
  const enAz = id => { const m = R[id] && R[id].minX; return m != null ? '×' + m.toLocaleString('en-US') : ''; };
  const minBuy = { blindfold: (R.blindfold && (R.blindfold.minX || (R.blindfold.acts && R.blindfold.acts.blindfold && R.blindfold.acts.blindfold.minX))) || null,
                   firewheel: (R.firewheel && (R.firewheel.minX || (R.firewheel.acts && R.firewheel.acts.fire && R.firewheel.acts.fire.minX))) || null };
  const deathOrt = b1.death ? '×' + Math.round(b1.death.meanWinX).toLocaleString('en-US') : '';
  const altinBir = Math.round(1 / T.altin.normal), altinAnte = Math.round(1 / T.altin.ante), anteKat = (T.altin.ante / T.altin.normal).toFixed(1);
  const listeX = arr => arr.map(v => x(v)).join(' · ');
  const tekil = arr => [...new Set(arr)].sort((a, b) => b - a);
  const tablo = arr => Object.fromEntries(tekil(arr).map(v => [(v / 100).toLocaleString('en-US', { maximumFractionDigits: 2, useGrouping: false }) + '×', v]));

  // ---- the rules page, written once for both registers; social: the stake.us words (play, win, get) field by field ----
  function kurallar(o) {
    const s = !!(o && o.social), bet = s ? 'play' : 'bet', pays = s ? 'wins' : 'pays', pay = s ? 'win' : 'pay', bought = s ? 'Featured acts' : 'Bought acts';
    const how = [
      { tip: 'metin', html: 'Knife Assistant is a spinning knife wheel. Choose <b>1, 5 or 10 knives</b> (the round is played at 1×, 5× or 10× your ' + bet + ') and press <b>THROW</b>. The masked thrower throws the knives one after another into the spinning wheel; the assistant is strapped to its centre. Every knife that sticks ' + pays + ' the value painted on its slice, and the round\'s <b>TOTAL</b> multiplier grows on screen with every knife.' },
      { tip: 'metin', html: '<b>The wheel</b> has three rings. Outer ring, ' + E.CARK.dis.length + ' slices: ' + listeX(E.CARK.dis) + '. Middle ring, ' + E.CARK.orta.length + ' slices: ' + listeX(E.CARK.orta) + '. <b>Close Shave band</b> (the glowing band that follows the assistant\'s outline), ' + E.CARK.ic.length + ' slices: ' + listeX(E.CARK.ic) + '. Inside a ring every slice is equally likely; knives land in the outer ring most often and in the Close Shave band rarely.' },
      { tip: 'metin', html: 'A knife can <b>bounce off the rim</b> and ' + pay + ' nothing. The thrower hurries with more knives: a knife bounces with chance <b>' + pct(T.sekme[1]) + '</b> in a 1-knife round, <b>' + pct(T.sekme[5]) + '</b> with 5 knives and <b>' + pct(T.sekme[10]) + '</b> with 10 knives.' },
      { tip: 'metin', html: '<b>Stacking:</b> knives in the <b>same slice</b> in the same round stack: the 2nd knife in a slice ' + pays + ' its value ×2, the 3rd ×4, the 4th ×8 and so on. Stacking needs more than one knife, so it happens in 5- and 10-knife rounds and in the acts. The higher bounce chance with more knives balances stacking: the return to player is the same for every number of knives.' },
      { tip: 'metin', html: '<b>Controls of this game:</b> the <b>KNIVES</b> buttons on the bar (1, 5, 10) choose how many knives the next round throws; the TOTAL field next to them shows what that round is played for. <b>THROW</b> plays the round (the space bar does the same). The strip at the top shows the live <b>TOTAL ×</b> multiplier of the round and the <b>BEST</b> win of the session. <b>FEATURES</b> opens Gold Knives and the two acts.' },
      { tip: 'metin', html: '<b>Max win:</b> ' + maks.toLocaleString('en-US') + '× the ' + bet + ' in every mode. A round that reaches it ends at once (the remaining throws are not thrown). Malfunction voids all ' + (s ? 'wins' : 'pays') + ' and plays.' },
    ];
    const payT = [{ tip: 'odeme', semboller: [
      { ad: 'Close Shave band', gorsel: A + 'rules_closeshave.webp', odemeler: tablo(E.CARK.ic) },
      { ad: 'Middle ring', gorsel: A + 'ring_mid.webp', odemeler: tablo(E.CARK.orta) },
      { ad: 'Outer ring', gorsel: A + 'ring_outer.webp', odemeler: tablo(E.CARK.dis) },
    ] }];
    const feat = [
      { tip: 'ozellik', gorsel: A + 'card_goldknives.webp', ad: 'Golden knife', html: 'Any knife can be a <b>golden knife</b> (' + birIn(altinBir) + ' knives). A golden knife never bounces, ' + pays + ' its slice like any knife and, after the knives of the round, starts an <b>act</b> in the same round. The ring it hits decides the act: outer ring → <b>Blindfold Act</b>, middle ring → <b>Fire Wheel</b>, Close Shave band → <b>Death Wheel</b>. Every golden knife starts its own act; with several golden knives the acts play one after another, innermost ring first. How often (1 knife): Blindfold Act ' + birIn(b1.blindfold ? b1.blindfold.oneInKnives : 0) + ' knives, Fire Wheel ' + birIn(b1.fire ? b1.fire.oneInKnives : 0) + ' knives, Death Wheel ' + birIn(b1.death ? b1.death.oneInKnives : 0) + ' knives.' },
      { tip: 'ozellik', gorsel: A + 'card_blindfold.webp', ad: 'Blindfold Act', html: 'An act is a short series of throws inside the same round. The wheel is cleared first and its ×0 slices are <b>covered</b>, so every throw lands on a ' + (s ? 'winning' : 'paying') + ' slice; each knife ' + pays + ' slice value × stacking × the <b>applause multiplier</b>. Blindfold Act: the thrower is blindfolded, <b>' + ACT.blindfold.atis + ' throws</b>; applause starts at <b>×' + ACT.blindfold.alkisBas + '</b> and grows by <b>+' + ACT.blindfold.alkisArtis + '</b> every throw (up to ×' + alkisSon('blindfold') + ').' },
      { tip: 'ozellik', gorsel: A + 'card_firewheel.webp', ad: 'Fire Wheel', html: 'The wheel catches fire: <b>' + ACT.fire.atis + ' throws</b>; applause starts at <b>×' + ACT.fire.alkisBas + '</b> and grows by <b>+' + ACT.fire.alkisArtis + '</b> (up to ×' + alkisSon('fire') + '); outer ring values are <b>doubled</b>.' },
      { tip: 'ozellik', gorsel: A + 'card_deathwheel.webp', ad: 'Death Wheel', html: 'Cannot be ' + (s ? 'chosen' : 'bought') + '. The assistant breaks free and throws <b>' + ACT.death.atis + ' knives</b> herself, every one into the middle ring or the Close Shave band; applause starts at <b>×' + ACT.death.alkisBas + '</b> and grows by <b>+' + ACT.death.alkisArtis + '</b> (up to ×' + alkisSon('death') + '). <b>A Death Wheel ' + pays + ' at least ×' + (ACT.death.taban / 100).toLocaleString('en-US') + '</b>: if its throws add up to less, the act total is topped up to ×' + (ACT.death.taban / 100).toLocaleString('en-US') + ' on screen. Average Death Wheel: ' + deathOrt + '.' },
      { tip: 'ozellik', gorsel: A + 'emb_goldknives.webp', ad: 'Gold Knives', html: 'Turn on <b>Gold Knives</b> to play every round at <b>' + E.MODES.base_ante.cost + '×</b> the ' + bet + ': golden knives come <b>' + anteKat + ' times as often</b> (' + birIn(altinAnte) + ' knives). All values, acts and the number of knives stay the same. It stays on until you turn it off.' },
      { tip: 'ozellik', gorsel: A + 'emb_firewheel.webp', ad: bought, html: '<b>Blindfold Act</b> — ' + E.MODES.blindfold.cost + '× the ' + bet + ': one Blindfold Act (' + ACT.blindfold.atis + ' throws, applause ×' + ACT.blindfold.alkisBas + ' +' + ACT.blindfold.alkisArtis + '). Each one ' + pays + ' something' + (minBuy.blindfold ? ' (lowest ×' + minBuy.blindfold + ')' : '') + '. <b>Fire Wheel</b> — ' + E.MODES.firewheel.cost + '× the ' + bet + ': one Fire Wheel (' + ACT.fire.atis + ' throws, applause ×' + ACT.fire.alkisBas + ' +' + ACT.fire.alkisArtis + ', outer ring ×' + ACT.fire.disCarpan + '). Each one ' + pays + ' something' + (minBuy.firewheel ? ' (lowest ×' + minBuy.firewheel + ')' : '') + '. The Death Wheel cannot be ' + (s ? 'chosen' : 'bought') + '.' },
    ];
    return { how, pay: payT, feat };
  }

  function oyunNesnesi(o) {
    const SO = root.SahneOyun;
    const BONUS = {
        blindfold: { ad: 'Blindfold Act', kural: ACT.blindfold.atis + ' throws blindfolded. Applause starts at ×' + ACT.blindfold.alkisBas + ' and grows +' + ACT.blindfold.alkisArtis + ' every throw.', gorsel: A + 'card_blindfold.webp' },
        fire: { ad: 'Fire Wheel', kural: ACT.fire.atis + ' throws at a burning wheel. Applause from ×' + ACT.fire.alkisBas + ', +' + ACT.fire.alkisArtis + ' every throw; outer ring ×' + ACT.fire.disCarpan + '.', gorsel: A + 'card_firewheel.webp' },
        death: { ad: 'Death Wheel', kural: 'She breaks free and throws ' + ACT.death.atis + ' knives herself. Applause from ×' + ACT.death.alkisBas + ', at least ×' + (ACT.death.taban / 100).toLocaleString('en-US') + '.', gorsel: A + 'card_deathwheel.webp' },
      };
    return {
      ad: AD, surum: SURUM, marka: MARKA, accent: '#d0174e', accentInk: '#fff', logo: A + 'logo.webp',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],
      eylem: 'THROW', canli: true, enIyi: true,

      modlar: [
        { id: 'base', tur: 'taban', ad: '1 Knife', rtp: rtp('base'), maks },
        { id: 'x5', tur: 'taban', ad: '5 Knives', rtp: rtp('x5'), maks },
        { id: 'x10', tur: 'taban', ad: '10 Knives', rtp: rtp('x10'), maks },
        { id: 'base_ante', tur: 'acKapa', ante: true, ad: 'Gold Knives', cumle: 'Every round at ' + E.MODES.base_ante.cost + '×: golden knives come ' + anteKat + ' times as often. The values stay the same.', oynaklik: 3, amblem: A + 'emb_goldknives.webp', rtp: rtp('base_ante'), maks },
        { id: 'blindfold', tur: 'al', ad: 'Blindfold Act', cumle: 'One blindfolded act: ' + ACT.blindfold.atis + ' throws, the applause multiplier grows every throw.', oynaklik: 4, amblem: A + 'emb_blindfold.webp', rtp: rtp('blindfold'), maks },
        { id: 'firewheel', tur: 'al', ad: 'Fire Wheel', cumle: 'The wheel burns: ' + ACT.fire.atis + ' throws, applause from ×' + ACT.fire.alkisBas + ' and outer ring values doubled.', oynaklik: 5, amblem: A + 'emb_firewheel.webp', rtp: rtp('firewheel'), maks },
        { id: 'death', tur: 'gizli', ad: 'Death Wheel' },
      ],
      secim: { tur: 'adet', etiket: 'KNIVES', secenekler: [
        { etiket: '1', mod: 'base', anteMod: 'base_ante', anteAd: 'Gold Knives · 1 Knife' },
        { etiket: '5', mod: 'x5', anteMod: 'x5_ante', anteAd: 'Gold Knives · 5 Knives' },
        { etiket: '10', mod: 'x10', anteMod: 'x10_ante', anteAd: 'Gold Knives · 10 Knives' }] },
      // act cards (key = the act's kind in the book): the shell's entry and total cards
      bonuslar: BONUS,
      paneller: [
        { gorsel: A + 'intro_1_wheel.webp', baslik: 'Close Shave ×' + (Math.max(...E.CARK.ic) / 100).toLocaleString('en-US'), metin: 'The closer a knife lands to her, the bigger the win.' },
        { gorsel: A + 'intro_2_goldknives.webp', baslik: 'Golden Knife', metin: 'A golden knife opens a special act in the same round.' },
        { gorsel: A + 'intro_3_blindfold.webp', baslik: 'Blindfold Act', metin: ACT.blindfold.atis + ' blind throws: the applause multiplier keeps growing.' },
      ],
      kurallar: o2 => kurallar(o2),
      metin: { en: {}, tr: {} },
      esikler: SO.esikler,
      basliklar: {},

      // ---- stage bridge ----
      async yukle(ilerleme) {
        sesKur(o.ui);
        await SO.yukle({ host: o.sahne }, ilerleme);
        // an act is announced on the stage and by the shell's short title strip (hooks.ozelTur: no card, no counter)
        SO.actAdi = kind => (BONUS[kind] ? BONUS[kind].ad : kind);
        SO.para = yuzdeBirlik => { const k = root.Kabuk.son, d = k.durum(); return k.ui.para(root.AW.money.payout(d.bet, yuzdeBirlik), { win: true }); };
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
      secildi(s) { kayit.secim.push([s.i, s.mod, s.anteMod]); SO.secildi(s); },
      sesAyar(a) { kayit.ses = a; if (root.Ses) { root.Ses.sessiz(!!a.muted); root.Ses.seviye({ sfx: a.sfx, music: a.music }); } },
    };
  }

  // ---- sound: the brand's interface pack (from the kit, never changed) + the game's own pack; one engine for stage and shell
  function sesKur(ui) {
    const Ses = root.Ses; if (!Ses) return;
    Ses.kur({ packs: [{ base: ui + 'ses/' }, { base: 'assets/ses/' }], key: SLUG });
    root.Sahne.sfx.bagla((ad, op) => Ses.cal(ad, op));
    // the shell's moments that have no sound in the interface pack get the game's own events
    root.Kabuk.ses.bagla((ad, op) => Ses.cal(ad, op), { sayim: 'count_loop', sayimBitti: 'count_end', kademe: 'tier_up', maks: 'max_win', bonusKart: 'act_title', toplamKart: 'act_total', uyari: 'ui_error', acilis: 'ui_burst' });
  }

  root.Oyun = {
    MARKA, SLUG, AD, SURUM, kurallar,
    baslat(o) { return root.Kabuk.baslat({ host: o.host, oyun: oyunNesnesi(o) }); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
