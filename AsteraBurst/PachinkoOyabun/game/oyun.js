/* oyun.js — Pachinko Oyabun (AsteraBurst AB2): the game object handed to the shell (Kabuk, ui-core API.md §2, 0.3.0 Burst fields)
   and the wiring between shell, stage and sound.
     - modes, the risk choice, the DROP verb, rules, intro panels, special-round cards: data the shell shows
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with the brand's interface pack (kit) and the game's own pack
   Every number a player reads (RTP, max win, frequencies, Jackpot floor) comes from math/report.json through game/demo-pack.js. */
(function (root) {
  'use strict';
  const E = root.Motor, PK = root.OYUN_PAKET || null;
  const Q = new URLSearchParams(root.location.search);
  const MARKA = 'burst';                 // the brand of game/ui/ (tools/kit-kur.js installs it; tools/checks.js compares the two)
  const SLUG = 'pachinko-oyabun', AD = 'Pachinko Oyabun', SURUM = '0.1.0';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? R[id].rtp.toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100;
  const A = 'assets/art/';
  const sayi = v => Math.round(v).toLocaleString('en-US');
  const bir = (m, k) => (R[m] && R[m].bonuses && R[m].bonuses[k] ? '1 in ' + sayi(R[m].bonuses[k].oneIn) : '');
  const val = (r, i) => 'x' + (E.T.val[r][i] / 100).toString();
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], bolge: null, basla: false, ses: null, hata: null, secim: [] };

  // ---- rules page (math/KURALLAR-TASLAK.md; no restricted word in the English text, so the social page is the same text) ----
  function kurallar() {
    const tablo = '<table class="po-tab"><tr><th>Risk</th><th>outer</th><th>2nd</th><th>3rd</th><th>4th</th><th>middle</th></tr>' +
      ['low', 'medium', 'high'].map(r => '<tr><td><b>' + r[0].toUpperCase() + r.slice(1) + '</b></td>' + [0, 1, 2, 3, 4].map(i => '<td>' + val(r, i) + '</td>').join('') + '</tr>').join('') + '</table>';
    return {
      how: [
        { tip: 'metin', html: 'Choose your play amount and a <b>Risk</b> (Low, Medium or High), then press <b>DROP</b>. The oyabun thumps the glass and <b>5 silver balls</b> bounce down through the pins into the 9 pockets at the bottom. Each ball carries one fifth of your play amount and wins its pocket\'s value times that fifth. The live <b>TOTAL</b> shows the round so far; <b>BEST</b> is your best win of the session.' },
        { tip: 'metin', html: '<b>What the risk changes.</b> Low: gentle pockets (the middle pocket still wins); Fever, Kakuhen and Oyabun\'s Jackpot come less often. Medium: Fever, Kakuhen and Oyabun\'s Jackpot come most often. High: giant outer pockets; the special rounds are rarer, but they play on the <b>High</b> pocket values. Special rounds at Low and Medium play on the Medium pocket values.' },
        { tip: 'metin', html: 'How often a special round starts in one DROP (Wide Tulip off / on): Fever ' + bir('low', 'fever') + ' / ' + bir('low_ante', 'fever') + ' at Low, ' + bir('medium', 'fever') + ' / ' + bir('medium_ante', 'fever') + ' at Medium, ' + bir('high', 'fever') + ' / ' + bir('high_ante', 'fever') + ' at High. Oyabun\'s Jackpot ' + bir('low', 'jackpot') + ' at Low, ' + bir('medium', 'jackpot') + ' at Medium, ' + bir('high', 'jackpot') + ' at High.' },
      ],
      pay: [
        { tip: 'metin', html: '<b>Pocket values</b> (times the ball\'s fifth of the play amount; the same on both sides):' + tablo + 'Higher risk moves value to the outer pockets. In Fever and Kakuhen every pocket wins x2, in Oyabun\'s Jackpot x30; the pockets show these values while the round plays.' },
      ],
      feat: [
        { tip: 'ozellik', gorsel: A + 'arayuz/panel_lale_makara.webp', ad: 'The Start tulip and the lights', html: 'A ball that falls into the <b>Start tulip</b> in the middle sets rolling the machine\'s three lights, then falls on into a pocket. Three different lights: nothing extra. Two the same (<b>Reach</b>): that ball\'s pocket wins <b>x5</b>. Three the same colour: <b>Fever</b> after the DROP. Three gold: <b>Kakuhen</b> after the DROP. The result of every ball is decided when the round starts; the lights only show it.' },
        { tip: 'ozellik', gorsel: A + 'arayuz/amblem_genis_lale.webp', ad: 'Wide Tulip', html: 'Turn on <b>Wide Tulip</b> to open the Start tulip wider: balls fall into it more often, so Reach, Fever and Kakuhen come more often. The pocket values do not change. A round with Wide Tulip is 1.5x the play amount.' },
        { tip: 'ozellik', gorsel: A + 'arayuz/kart_fever.webp', ad: 'Fever', html: '<b>20 balls</b>, every tulip open: balls fall into Start far more often and spread to the outer pockets. Pockets win <b>x2</b> (Medium values, or High values at High risk). Lights: two the same x5, three the same x10. Three gold: x10, and a <b>Kakuhen</b> follows this Fever (once per Fever).' },
        { tip: 'ozellik', gorsel: A + 'arayuz/kart_kakuhen.webp', ad: 'Kakuhen', html: '<b>20 balls</b> with the Fever rules plus a <b>multiplier</b> on the crown that starts at x1 and stays for the whole round. Every ball that falls into Start adds <b>+1</b> before it wins; three the same colour adds <b>+5</b> instead; three gold adds +1 and then <b>triples</b> it. Every pocket win is multiplied by it. Two the same still wins that ball x5.' },
        { tip: 'ozellik', gorsel: A + 'arayuz/kart_jackpot.webp', ad: 'Oyabun\'s Jackpot', html: 'Very rarely one of the 5 balls is a <b>gold ball</b>. It wins its pocket and the oyabun kicks the machine: <b>15 gold balls</b> fly wide and every pocket wins <b>x30</b> (Medium values, or High values at High risk). Start: two the same x5, three the same x10. <b>Every Oyabun\'s Jackpot wins at least 300x your play amount:</b> if the 15 balls win less, the oyabun tops it up to 300x. The Jackpot cannot be played directly.' },
        { tip: 'ozellik', gorsel: A + 'arayuz/amblem_kakuhen.webp', ad: 'Special rounds you can get directly', html: '<b>Fever</b>, 100x your play amount: one Fever round (20 balls, Medium values). <b>Kakuhen</b>, 300x your play amount: one Kakuhen round (20 balls, Medium values, the multiplier grows). Every one of them wins something.' },
      ],
      gen: [{ tip: 'metin', html: 'Max win is <b>' + sayi(maks) + 'x</b> the play amount in every mode; a round that reaches it ends there.' }],
    };
  }

  function oyunNesnesi(o) {
    const SO = root.SahneOyun;
    return {
      ad: AD, surum: SURUM, marka: MARKA, accent: '#ff2fb4', accentInk: '#ffffff', logo: A + 'logo/logo.webp',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],
      eylem: 'DROP', canli: true, enIyi: true,
      secim: { tur: 'risk', etiket: 'RISK', secenekler: [
        { etiket: 'LOW', mod: 'low', anteMod: 'low_ante', anteAd: 'Wide Tulip · Low' },
        { etiket: 'MEDIUM', mod: 'medium', anteMod: 'medium_ante', anteAd: 'Wide Tulip · Medium' },
        { etiket: 'HIGH', mod: 'high', anteMod: 'high_ante', anteAd: 'Wide Tulip · High' }] },
      // the first 'taban' mode is the starting choice: Medium
      modlar: [
        { id: 'medium', tur: 'taban', ad: 'Medium risk', rtp: rtp('medium'), maks },
        { id: 'low', tur: 'taban', ad: 'Low risk', rtp: rtp('low'), maks },
        { id: 'high', tur: 'taban', ad: 'High risk', rtp: rtp('high'), maks },
        { id: 'medium_ante', tur: 'acKapa', ante: true, ad: 'Wide Tulip', cumle: 'The Start tulip opens wider: balls fall into it more often, so Fever comes about 2.3 times as often. Pocket values stay the same.', oynaklik: 3, amblem: A + 'arayuz/amblem_genis_lale.webp', rtp: rtp('medium_ante'), maks },
        { id: 'fever', tur: 'al', ad: 'Fever', cumle: 'One Fever round: 20 balls, every tulip open, pockets win x2. Every Fever wins something.', oynaklik: 4, amblem: A + 'arayuz/amblem_fever.webp', rtp: rtp('fever'), maks },
        { id: 'kakuhen', tur: 'al', ad: 'Kakuhen', cumle: 'One Kakuhen round: 20 balls and a multiplier that grows with every Start entry. Every Kakuhen wins something.', oynaklik: 5, amblem: A + 'arayuz/amblem_kakuhen.webp', rtp: rtp('kakuhen'), maks },
        { id: 'jackpot', tur: 'gizli', ad: 'Oyabun\'s Jackpot' },
      ],
      bonuslar: {
        fever: { ad: 'Fever', kural: '20 balls, every tulip open, pockets win x2. Reach x5, three the same x10, three gold starts Kakuhen.', gorsel: A + 'arayuz/kart_fever.webp' },
        kakuhen: { ad: 'Kakuhen', kural: '20 balls. Every Start entry raises the multiplier on the crown: +1, three the same +5, three gold triples it.', gorsel: A + 'arayuz/kart_kakuhen.webp' },
        jackpot: { ad: 'Oyabun\'s Jackpot', kural: 'The oyabun kicks the machine: 15 gold balls, pockets win x30. At least 300x your play amount.', gorsel: A + 'arayuz/kart_jackpot.webp' },
      },
      paneller: [
        { gorsel: A + 'arayuz/panel_lale_makara.webp', baslik: 'Start Tulip', metin: 'A ball in the tulip rolls the lights: Reach wins x5.' },
        { gorsel: A + 'arayuz/panel_risk_cep.webp', baslik: 'Pick Your Risk', metin: 'High risk hides x250 in the outer pockets.' },
        { gorsel: A + 'arayuz/panel_kakuhen_altin_top.webp', baslik: 'Kakuhen & Jackpot', metin: 'Three gold lights: Kakuhen. A gold ball: the Jackpot.' },
      ],
      kurallar: () => kurallar(),
      metin: { en: {}, tr: {} },
      esikler: SO.esikler,

      // ---- stage bridge ----
      async yukle(ilerleme) {
        sesKur(o.ui);
        await SO.yukle({ host: o.sahne }, ilerleme);
        // the special round's name for a moment (the kit's toast: no card, no counter; karar: ajan, owner 1 Dec "not like a slot")
        const DUYUR = { fever: 'FEVER · 20 balls', kakuhen: 'KAKUHEN · 20 balls, the multiplier grows', jackpot: "OYABUN'S JACKPOT · 15 gold balls" };
        SO.duyur = kind => { const k = root.Kabuk.son; if (k && k.ui && DUYUR[kind]) k.ui.toast(DUYUR[kind], { ms: 1800 }); };
        SO.para = yuzdeBirlik => { const k = root.Kabuk.son, d = k.durum(); return k.ui.para(root.AW.money.payout(d.bet, yuzdeBirlik), { win: true }); };
      },
      yerlestir(bolge) { kayit.bolge = bolge; SO.yerlestir(bolge); },
      basla() { kayit.basla = true; if (root.Ses) { root.Ses.kilitAc(); root.Ses.muzik('base'); if (root.Ses.ortam) root.Ses.ortam('amb_salon'); } },
      secildi(s) { kayit.secim.push(s); SO.risk(s.mod); },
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
    root.Sahne.sfx.bagla((ad, op) => Ses.cal(ad, op));
    root.Kabuk.ses.bagla((ad, op) => Ses.cal(ad, op), { sayim: 'count_loop', sayimBitti: 'count_end', kademe: 'tier_up', maks: 'max_win', bonusKart: 'bonus_card', toplamKart: 'total_card', uyari: 'ui_error' }, (ad, fade) => Ses.dur(ad, fade));
  }

  root.Oyun = {
    MARKA, SLUG, AD, SURUM,
    baslat(o) { return root.Kabuk.baslat({ host: o.host, oyun: oyunNesnesi(o) }); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
