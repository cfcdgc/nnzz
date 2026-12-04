/* oyun.js — Seance Scrawl's game object for the shell (Kabuk, ui-core 0.4.0 API.md §2-3) and the wiring between shell, stage and sound.
     - the spirit choice (Granny / The Twins / Poltergeist, one base bet each; also the three portraits on the wall)
     - one special round: the Midnight Sitting (80x), opened from the MIDNIGHT plaque under the clock or the FEATURES menu
     - the rules page: every number from math/report.json through game/demo-pack.js (never typed by hand)
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - the live intro (oyun.giris): the room behind, the logo, three cards (the spirits, the Midnight Sitting, the max win)
     - sound: Ses.kur with two packs (the AW Burst interface pack from the kit, then the game's own)                       */
(function (root) {
  'use strict';
  const E = root.Motor, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'burst-aw';
  const SLUG = 'seance-scrawl', AD = 'Seance Scrawl', SURUM = '1.0.0';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? R[id].rtp.toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100;
  const n0 = (v, d) => Number(v).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: d === undefined ? 0 : d });
  const A = 'assets/art/';
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], secim: [], bolge: null, basla: false, ses: null, hata: null };
  const ADLAR = { granny: 'Granny', twins: 'The Twins', poltergeist: 'Poltergeist' };

  // ---- the rules page; social: no bet / buy / pay / cost wording ----
  function kurallar(sos) {
    const bet = sos ? 'the play amount' : 'the bet', betK = sos ? 'play amount' : 'bet', fiyat = sos ? 'its own play amount' : 'its price';
    const mid = E.MODES.midnight;
    const how = [
      { tip: 'metin', html:
        `A talking board lies on the table. Pick a <b>spirit</b> and press <b>ASK</b>. The spirit's hands move the <b>planchette</b> over the board ` +
        `and it writes an <b>answer</b> on the slate at the top, mark by mark, until it slides onto <b>GOODBYE</b>. ` +
        `The answer is your win in times ${bet}: an answer of <b>10.8</b> wins <b>10.8 × ${bet}</b>. No answer wins nothing.` },
      { tip: 'metin', html:
        `<b>Controls of this game.</b> <b>SPIRIT</b> on the bar (or a portrait on the wall) chooses Granny, The Twins or Poltergeist for the next round; ` +
        `all three are played for one ${betK}. <b>ASK</b> starts a sitting; pressing it again (or tapping the board, or Space) during a sitting shows its end at once. ` +
        `<b>FEATURES</b> (or the <b>MIDNIGHT</b> plaque under the clock) opens the Midnight Sitting. The strip at the top shows the sitting's live <b>TOTAL ×</b> ` +
        `and your <b>BEST</b> win of this session.` },
    ];
    const pay = [
      { tip: 'ozellik', gorsel: A + 'mark-5.webp', ad: 'The marks', html:
        `<b>A digit</b> is written at the end of the answer, so every new digit before the moon makes it about ten times bigger.<br>` +
        `<b>The MOON</b> writes a decimal point (at most one, and at most one digit after it); a moon first writes "0.".<br>` +
        `<b>NO</b> rubs out the last mark of the answer.<br>` +
        `<b>YES</b> doubles the answer (at most once, after the last digit).<br>` +
        `<b>The SEAL</b> flips the board over and multiplies the answer by <b>×10</b> (rare, after the last digit).<br>` +
        `<b>GOODBYE</b> ends the sitting and the answer is won.` },
      { tip: 'ozellik', gorsel: A + 'mark-seal.webp', ad: 'Answers and wins', html:
        `The answer on the slate is the win, in times ${bet}. An answer at or over 1 (at or over ${sos ? 'the play amount' : 'the price'} of the Midnight Sitting there) is stamped by Madame; ` +
        `a smaller answer is still won and shown under the slate. Max win: <b>${n0(maks)}×</b> ${bet}; reaching it ends the sitting.` },
    ];
    const ruh = m => `A sitting wins something 1 in <b>${n0(R[m] ? R[m].hitOneIn : 0, 2)}</b>; an answer of ${n0(100)} or more 1 in <b>${n0(R[m] ? R[m].atLeast100xOneIn : 0)}</b>; ` +
      `the max win 1 in <b>${n0(R[m] ? R[m].maxWinOneIn : 0)}</b>.`;
    const feat = [
      { tip: 'ozellik', gorsel: A + 'spirit-granny.webp', ad: 'Granny', html:
        `Answers often and softly: <b>three moons</b> on her board, so many answers are small decimals; long answers are rare. ${ruh('granny')}` },
      { tip: 'ozellik', gorsel: A + 'spirit-twins.webp', ad: 'The Twins', html:
        `<b>Two planchettes</b> write two answers at once, one on each half of the slate; <b>the bigger answer is won</b>. ${ruh('twins')}` },
      { tip: 'ozellik', gorsel: A + 'spirit-polter.webp', ad: 'Poltergeist', html:
        `Answers less often but loves zeros: long answers come more often, and <b>two GOODBYEs</b> wait on its board. ${ruh('poltergeist')}` },
      { tip: 'ozellik', gorsel: A + 'clock.webp', ad: sos ? 'Midnight Sitting' : 'Midnight Sitting (buy)', html:
        `<b>Midnight Sitting — ${n0(mid.cost)}× ${bet}.</b> The clock strikes twelve and the <b>NO</b> is crossed out: the planchette moves by itself and ` +
        `writes <b>at least two digits</b> before it says GOODBYE. One sitting; <b>every Midnight Sitting wins something</b>. ` +
        `It wins at least ${fiyat} 1 in <b>${n0(R.midnight ? 100 / R.midnight.winAtLeastCostPct : 0, 2)}</b>; the max win 1 in <b>${n0(R.midnight ? R.midnight.maxWinOneIn : 0)}</b>.` },
      { tip: 'metin', html:
        `Theoretical return to player (RTP): <b>${rtp('granny')}</b> in every mode (Granny, The Twins, Poltergeist and the Midnight Sitting). ` +
        `Every spirit returns the same; they only answer differently. What a sitting writes is decided when the round starts; the planchette on the screen ` +
        `only shows it, mark by mark. Its wandering and hesitating are part of how the spirit answers and never change the answer.` },
    ];
    return { how, pay, feat };
  }

  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    return {
      ad: AD, surum: SURUM, marka, accent: '#b8862e', accentInk: '#1b0f26',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],
      eylem: { en: 'ASK', tr: 'SOR', social: 'ASK' }, canli: true, enIyi: true,
      secim: { tur: 'risk', etiket: 'SPIRIT', secenekler: [{ etiket: 'GRANNY', mod: 'granny' }, { etiket: 'TWINS', mod: 'twins' }, { etiket: 'POLTERGEIST', mod: 'poltergeist' }] },
      secildi(x) { kayit.secim.push([x.i, x.mod]); SO.secim(x.mod); },
      modlar: [
        { id: 'granny', tur: 'taban', ad: 'Granny', rtp: rtp('granny'), maks },
        { id: 'twins', tur: 'taban', ad: 'The Twins', rtp: rtp('twins'), maks },
        { id: 'poltergeist', tur: 'taban', ad: 'Poltergeist', rtp: rtp('poltergeist'), maks },
        { id: 'midnight', tur: 'al', ad: 'Midnight Sitting', etiket: '1 SITTING', etiketSocial: '1 SITTING',
          cumle: 'The NO is crossed out: at least two digits are written. Always wins something.',
          oynaklik: 4, amblem: A + 'clock.webp', rtp: rtp('midnight'), maks },
      ],
      bonuslar: { midnight: { ad: 'Midnight Sitting', kural: 'At least two digits are written.', gorsel: A + 'clock.webp' } },
      logo: A + 'logo.webp',
      giris: {
        arka: 'assets/art/room.webp', arkaBulanik: 6, arkaKarart: 0.3,
        logo: A + 'logo.webp',
        kartlar: [
          { tur: 'ozellik', baslik: 'Call a spirit', metin: 'Granny, the Twins or the Poltergeist: each answers its own way.',
            katmanlar: [{ src: A + 'frame-oval.webp', hareket: 'yok', olcek: 0.9 }, { src: A + 'spirit-polter.webp', hareket: 'salinim', olcek: 0.62, x: 0.5, y: 0.52 }] },
          { tur: 'ozellik', baslik: 'The answer is the win', metin: 'Each digit makes it ten times bigger. YES doubles, the SEAL ×10.',
            katmanlar: [{ src: A + 'planchette.webp', hareket: 'yuzme', olcek: 0.7 }, { src: A + 'stamp-gold.webp', hareket: 'nabiz', olcek: 0.42, x: 0.72, y: 0.3 }] },
          { tur: 'maks', gorsel: A + 'mark-seal.webp' },
        ] },
      paneller: [
        { gorsel: A + 'spirit-granny.webp', baslik: 'Call a spirit', metin: 'Granny, the Twins or the Poltergeist: each answers its own way.' },
        { gorsel: A + 'planchette.webp', baslik: 'The answer is the win', metin: 'Each digit makes it ten times bigger. YES doubles, the SEAL ×10.' },
        { gorsel: A + 'clock.webp', baslik: 'Midnight Sitting', metin: 'At least two digits: every Midnight Sitting wins something.' },
      ],
      kurallar: Object.assign(kurallar(false), { social: kurallar(true) }),
      metin: { en: {}, tr: {} },

      // ---- stage bridge ----
      async yukle(ilerleme) { await SO.yukle({ host: o.sahne, marka }, ilerleme); },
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

  // ---- sound: the AW Burst interface pack (from the kit, never changed) + the game's own pack; one engine for stage and shell
  function sesKur(ui) {
    const Ses = root.Ses; if (!Ses) return;
    Ses.kur({ packs: [{ base: ui + 'ses/' }, { base: 'assets/ses/' }], key: SLUG });
    root.Sahne.sfx.bagla((ad, op) => Ses.cal(ad, op));
    root.Kabuk.ses.bagla((ad, op) => Ses.cal(ad, op), { sayim: 'count_loop', sayimBitti: 'count_end', kademe: 'tier_up', maks: 'max_win', bonusKart: 'midnight', toplamKart: 'count_end', uyari: 'ui_error' });
  }

  root.Oyun = {
    MARKA, SLUG, AD, SURUM,
    // the sound engine is bound before the shell starts: its studio sting and the saved mute setting go through the one engine (AI-REVIEW 107)
    baslat(o) { sesKur(o.ui); return root.Kabuk.baslat({ host: o.host, oyun: oyunNesnesi(o) }); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
