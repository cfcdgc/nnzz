/* oyun.js - Foldwing Airmail's game object for the shell (Kabuk, ui-core 0.4.0 API.md §2-3, Burst pill bar burst-aw) and the
   wiring between shell, stage and sound.
     - the pill's choice is the number of LETTERS (1 / 3 / 5, cost = letters x base bet); the FOLD (Dart / Glider / Stunt) is picked
       on the stage, in the tray of paper planes: picking a fold rewrites the three options' modes (glider -> dart / stunt, glider3 ->
       dart3 / stunt3 ...), so the pill keeps three plain options and every fold x count is its own math mode
     - the one special round (Express Post, 90x) is the painted tag next to the tray: Kabuk.son.ozellik('express')
     - the rules page: every number from math/report.json through game/demo-pack.js, the wall values from engine.js
     - playRound(round, hooks, ctx) hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with two packs (the AsteraWorks interface pack from the kit, then the game's own)                         */
(function (root) {
  'use strict';
  const E = root.Motor, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'burst-aw', SLUG = 'foldwing-airmail', AD = 'Foldwing Airmail', SURUM = '1.0.0';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? R[id].rtp.toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100;
  const n0 = (v, d) => Number(v).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: d === undefined ? 0 : d });
  const bir = (m, s) => { const v = ((R[m] && R[m].reach && R[m].reach.bestLetterOneIn) || {})[s]; return v ? n0(v, v < 100 ? 2 : 0) : '-'; };
  const A = 'assets/art/';
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], secim: [], katlama: [], bolge: null, basla: false, ses: null, hata: null };
  const FOLDS = ['dart', 'glider', 'stunt'];
  const FOLD_AD = { dart: 'Dart', glider: 'Glider', stunt: 'Stunt' };
  const SAY = [1, 3, 5];
  const modAdi = (f, n) => (n === 1 ? f : f + n);

  // ---- the rules page; social: no bet / buy / pay / cost wording ----
  function duvarTablo(f) {
    const W = E.WALLS[f], ad = ['Gold', 'Row 2', 'Row 3', 'Row 4', 'Bottom'];
    return '<table class="fw-wall"><tbody>' + W.map((row, r) => '<tr><th>' + ad[r] + '</th>' + row.map(v => '<td>×' + n0(v / 100, 2) + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
  }
  function kurallar(sos) {
    const bet = sos ? 'the play amount' : 'the bet', bets = sos ? 'play amounts' : 'bets';
    const p = f => E.sinifP(f), pc = v => n0(v * 100, 1) + '%';
    const how = [
      { tip: 'metin', html:
        `A night post office. Fold your letter into a paper plane and press <b>FLY</b>: it leaves the tray, flies across the hall and ends in one of three ways. ` +
        `It <b>lands</b> in a cubby of the brass pigeonhole wall and wins the value stamped on that cubby × ${bet}; it <b>misses</b> (falls to the floor, drops into the wastebasket ` +
        `or bounces off a cubby frame) and wins nothing; or it climbs out through the <b>skylight</b> and comes back as <b>Air Mail</b>.` },
      { tip: 'metin', html:
        `<b>Controls of this game.</b> Tap a paper plane in the tray to pick the <b>fold</b> (Dart, Glider or Stunt): the wall's brass labels turn to that fold's values. ` +
        `<b>LETTERS</b> on the bar picks 1, 3 or 5 letters per round; each letter is one ${sos ? 'play amount' : 'bet'} and flies on its own, and the round wins the sum. ` +
        `<b>FLY</b> starts the round; pressing it again (or tapping the hall, or Space) during the flights shows the end at once. The red <b>EXPRESS POST</b> tag next to the tray opens the special round. ` +
        `Mr. Quill, the raven postmaster, stamps every cubby a letter lands in; landed letters stay in their cubbies for the session (this record never affects results). ` +
        `<b>BEST</b> over the bar shows your best win of this session.` },
    ];
    const pay = [
      { tip: 'ozellik', gorsel: A + 'planes/dart.webp', ad: 'Dart wall', html: `Values × ${bet} (left to right, as on the wall).<br>` + duvarTablo('dart') },
      { tip: 'ozellik', gorsel: A + 'planes/glider.webp', ad: 'Glider wall', html: `Values × ${bet}.<br>` + duvarTablo('glider') },
      { tip: 'ozellik', gorsel: A + 'planes/stunt.webp', ad: 'Stunt wall', html: `Values × ${bet}. Express Post flies at this wall too.<br>` + duvarTablo('stunt') },
      { tip: 'ozellik', gorsel: A + 'props/parcel.webp', ad: 'Air Mail', html:
        `A letter that leaves through the skylight comes back with a pigeon and a parcel stamped <b>×1,000</b> (60%), <b>×2,000</b> (30%) or <b>×5,000</b> (10%) × ${bet}; ` +
        `the rarest parcel is the max win, <b>×${n0(maks)}</b>. Air Mail is an ordinary end of a flight, never sold separately.` },
    ];
    const satir = f => {
      const q = p(f);
      return `<b>${FOLD_AD[f]}:</b> miss ${pc(q[0])} · bottom row ${pc(q[1])} · row 4 ${pc(q[2])} · row 3 ${pc(q[3])} · row 2 ${pc(q[4])} · gold row ${pc(q[5])} · ` +
        `Air Mail 1 in ${n0(1 / q[6])} · ×${n0(maks)} 1 in ${n0(1 / q[7])}. With one letter a round wins something 1 in <b>${n0(R[f] ? R[f].hitOneIn : 0, 2)}</b>.`;
    };
    const feat = [
      { tip: 'ozellik', gorsel: A + 'planes/glider.webp', ad: 'Folds', html:
        `All three folds are played for one ${sos ? 'play amount' : 'bet'} per letter and return the same. <b>Dart</b> flies flat and lands most often at the smallest wall; ` +
        `<b>Glider</b> climbs at a bigger wall; <b>Stunt</b> loops at the biggest wall: it misses most often, but its cubbies are worth the most and it finds the skylight far more often. ` +
        `Chance of each end for one letter:<br>${FOLDS.map(satir).join('<br>')}<br>` +
        `Inside a row the smaller values are found more often in the top three rows; the cubby a letter wobbles past before it lands is drawn evenly among its neighbours.` },
      { tip: 'ozellik', gorsel: A + 'props/bundle.webp', ad: sos ? 'Express Post' : 'Express Post (buy)', html:
        `<b>Express Post: ${n0(E.MODES.express.cost)}× ${bet}.</b> Five letters tied in red string are thrown at once at the Stunt wall: none of them can miss, and at least one ` +
        `lands in row 2, the gold row or the skylight. The best letter reaches the gold row 1 in <b>${bir('express', 'gold')}</b> and Air Mail 1 in <b>${bir('express', 'air')}</b>.` },
      { tip: 'metin', html:
        `What a flight does is decided when the round starts. The path, the push from the fan, the touch on the chandelier, the loop of the Stunt fold, the wobble between two cubbies and the rare draught of wind through the hall ` +
        `<b>only change the flight on the screen</b>; they never change a result. ` +
        `Max win: <b>${n0(maks)}×</b> ${bet} in every mode; reaching it ends the round and letters not yet thrown are not played. ` +
        `Theoretical return to player (RTP): <b>${rtp('glider')}</b> in every mode (every fold with 1, 3 or 5 letters, and Express Post).` },
    ];
    return { how, pay, feat };
  }

  const secim = { tur: 'adet', etiket: 'LETTERS', secenekler: SAY.map(n => ({ etiket: String(n), mod: modAdi('glider', n) })) };
  let katlamaSimdi = 'glider';
  // the fold picked on the stage: the three options of the pill now name that fold's modes (Kabuk reads secili().mod live)
  function katlamaSec(f, sessiz) {
    if (!FOLD_AD[f]) return false;
    const k = root.Kabuk && root.Kabuk.son, d = k && k.durum ? k.durum() : null;
    if (!sessiz && d && (d.busy || d.feature || d.replay || d.auto || d.fatal)) return false;
    katlamaSimdi = f; secim.secenekler.forEach((x, i) => { x.mod = modAdi(f, SAY[i]); });
    kayit.katlama.push(f);
    return true;
  }

  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    const modlar = [];
    for (const f of ['glider', 'dart', 'stunt']) for (const n of SAY) modlar.push({ id: modAdi(f, n), tur: 'taban', ad: FOLD_AD[f] + (n > 1 ? ' · ' + n + ' letters' : ''), rtp: rtp(modAdi(f, n)), maks });
    modlar.push({ id: 'express', tur: 'al', ad: 'Express Post', cumle: 'Five letters at once at the Stunt wall: none can miss, one reaches row 2 or better.',
      oynaklik: 4, amblem: A + 'props/bundle.webp', etiket: '5 LETTERS', rtp: rtp('express'), maks });
    return {
      ad: AD, surum: SURUM, marka, accent: '#b3262b', accentInk: '#fff4e0',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],
      eylem: { en: 'FLY', tr: 'UÇUR', social: 'FLY' }, enIyi: true,
      secim,
      secildi(x) { kayit.secim.push([x.i, x.mod]); SO.secim(x.mod); },
      modlar,
      bonuslar: { express: { ad: 'Express Post', kural: 'Five letters at once: none can miss.', gorsel: A + 'props/bundle.webp' },
        post: { ad: 'Foldwing Airmail', kural: '', gorsel: A + 'props/parcel.webp' } },
      esikler: { big: 20, mega: 50, epic: 100 },
      logo: A + 'ui/logo.webp',
      giris: {
        arka: A + 'world/bg-land.webp', arkaBulanik: 8, arkaKarart: 0.3,
        kartlar: [
          { tur: 'ozellik', baslik: 'Fold and fly', metin: 'Dart, Glider or Stunt: each fold flies at its own wall.',
            katmanlar: [{ src: A + 'planes/glider.webp', hareket: 'yuzme', olcek: 0.9, x: 0.5, y: 0.45 }, { src: A + 'planes/dart.webp', hareket: 'salinim', olcek: 0.55, x: 0.3, y: 0.78 }, { src: A + 'planes/stunt.webp', hareket: 'salinim', olcek: 0.5, x: 0.74, y: 0.78 }] },
          { tur: 'ozellik', baslik: 'Air Mail', metin: 'Out through the skylight: a pigeon brings a parcel.', baslikSocial: 'Air Mail', metinSocial: 'Out through the skylight: a pigeon brings a parcel.',
            katmanlar: [{ src: A + 'props/pigeon.webp', hareket: 'yuzme', olcek: 0.85, x: 0.5, y: 0.4 }, { src: A + 'props/parcel.webp', hareket: 'nabiz', olcek: 0.55, x: 0.52, y: 0.78 }] },
          { tur: 'maks', gorsel: A + 'quill/head.webp' },
        ] },
      paneller: [
        { gorsel: A + 'planes/glider.webp', baslik: 'Fold and fly', metin: 'Pick a fold in the tray and fly letters at the wall.' },
        { gorsel: A + 'props/parcel.webp', baslik: 'Air Mail', metin: 'Out through the skylight: parcels up to ×10,000.' },
        { gorsel: A + 'props/bundle.webp', baslik: 'Express Post', metin: 'Five letters at once: none of them can miss.' },
      ],
      kurallar: Object.assign(kurallar(false), { social: kurallar(true) }),
      metin: { en: {}, tr: {} },

      // ---- stage bridge ----
      async yukle(ilerleme) { sesKur(o.ui); await SO.yukle({ host: o.sahne, marka, katlama: katlamaSec, katlamaSimdi: () => katlamaSimdi }, ilerleme); },
      yerlestir(bolge) { kayit.bolge = bolge; SO.yerlestir(bolge); },
      basla() { kayit.basla = true; SO.basla(); if (root.Ses) { root.Ses.kilitAc(); root.Ses.muzik('base'); if (root.Ses.ortam) root.Ses.ortam('amb_post'); } },
      async playRound(round, hooks, ctx) {
        kayit.rounds.push({ id: round.id, mode: round.mode, amount: round.amount, pm: round.payoutMultiplier, ctx: Object.assign({}, ctx) });
        const M = E.MODES[round.mode];
        if (M && !M.ozel && M.fold !== katlamaSimdi) katlamaSec(M.fold, true);       // a replay / resumed round of another fold
        const h = {}; for (const k of Object.keys(hooks)) h[k] = a => { kayit.kanca.push(k); kayit.son[k] = a || null; return hooks[k](a); };
        if (Q.get('patla') === '1') throw new Error('the stage broke on purpose (test switch)');
        try { await SO.oynat(round, h, ctx); } catch (e) { kayit.hata = String(e && e.stack || e); throw e; }
      },
      sayimSahnesi(tur, c) { return SO.sayimSahnesi(tur, c); },
      sayimSahnesiBitti(tur, c) { return SO.sayimBitti(tur, c); },
      slam() { kayit.slam++; SO.slam(); },
      skip() { kayit.skip++; SO.skip(); },
      hiz(carpan, durum, quick) { kayit.hiz.push([carpan, durum, !!quick]); SO.hiz(carpan, durum, quick); },
      bosta(durum) { kayit.bosta.push(durum); SO.bosta(durum); },
      sesAyar(a) { kayit.ses = a; if (root.Ses) { root.Ses.sessiz(!!a.muted); root.Ses.seviye({ sfx: a.sfx, music: a.music }); } },
    };
  }

  // ---- sound: the AsteraWorks interface pack (from the kit, never changed) + the game's own pack; one engine for stage and shell
  function sesKur(ui) {
    const Ses = root.Ses; if (!Ses) return;
    Ses.kur({ packs: [{ base: ui + 'ses/' }, { base: 'assets/ses/' }], key: SLUG });
    root.Sahne.sfx.bagla((ad, op) => Ses.cal(ad, op));
    root.Kabuk.ses.bagla((ad, op) => Ses.cal(ad, op), { sayim: 'count_loop', sayimBitti: 'count_end', kademe: 'tier_up', maks: 'max_win', bonusKart: 'express_bundle', toplamKart: 'count_end', uyari: 'ui_error' });
  }

  root.Oyun = {
    MARKA, SLUG, AD, SURUM, katlamaSec,
    baslat(o) { return root.Kabuk.baslat({ host: o.host, oyun: oyunNesnesi(o) }); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
