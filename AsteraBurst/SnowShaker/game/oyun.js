/* oyun.js — Snow Shaker's game object for the shell (Kabuk, ui-core 0.3.5 API.md §2-3) and the wiring between shell, stage and sound.
     - the shake choice (Light / Hard / Wild, one base bet each) and two bought rounds (Blizzard 100x, Music Box 300x)
     - the rules page: every number from math/report.json through game/demo-pack.js (never typed by hand)
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - the win screens are the globe's own scenes, never the kit's cards: a bought round opens with oyun.bonusGiris and every
       bought round, and every round that ends at or over the big-win line, ends with oyun.sayimSahnesi (the whole town lights up)
     - sound: Ses.kur with two packs (the AsteraBurst interface pack from the kit, then the game's own)                      */
(function (root) {
  'use strict';
  const E = root.Motor, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'burst';
  const SLUG = 'snow-shaker', AD = 'Snow Shaker', SURUM = '1.0.0';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? R[id].rtp.toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100;
  const n0 = (v, d) => Number(v).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: d === undefined ? 0 : d });
  const yildiz = m => ((R[m] && R[m].reach && R[m].reach.reachOneIn) || {}).star || 0;
  const ust = (m, v) => ((R[m] && R[m].reach && R[m].reach.topEventOneIn) || {})[v] || 0;
  const A = 'assets/art/';
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], secim: [], bolge: null, basla: false, ses: null, hata: null };
  const ADLAR = { light: 'Light', hard: 'Hard', wild: 'Wild' };

  // ---- the rules page; social: no bet / buy / pay / cost wording ----
  function kurallar(sos) {
    const bet = sos ? 'the play amount' : 'the bet', S_ = E.SALLAMA;
    const pc = v => n0(v * 100, 0) + '%';
    const liste = t => t.v.map(v => '×' + n0(v)).join(', ').replace(/, ([^,]*)$/, ' or $1');
    const how = [
      { tip: 'metin', html:
        `Pick a <b>shake</b> (Light, Hard or Wild) and press <b>SHAKE</b>. The snow globe on the windowsill is shaken: a storm of snow swirls around the tiny town inside, then settles. ` +
        `The <b>town total</b> on the brass plaque starts at ×0 and changes with every flake that settles. When the snow has settled, the round wins <b>the town total × ${bet}</b>.` },
      { tip: 'metin', html:
        `<b>Controls of this game.</b> <b>SHAKE</b> under the ${sos ? 'play amount' : 'bet'} chooses Light, Hard or Wild for the next round; all three are played for one ${sos ? 'play amount' : 'bet'}. ` +
        `The big <b>SHAKE</b> button shakes the globe; pressing it again (or tapping the globe, or Space) during a round shows its end at once. <b>FEATURES</b> opens Blizzard and the Music Box. ` +
        `Dragging the globe while it waits only rocks it on the screen and <b>never changes a result</b>. ` +
        `The strip at the top shows the round's live <b>TOTAL ×</b> and your <b>BEST</b> win of this session.` },
    ];
    const pay = [
      { tip: 'ozellik', gorsel: A + 'town/lit-ev-1.webp', ad: 'Every flake', html:
        `The town has <b>12 houses</b>, a clock tower and a fir tree with a star. A shake settles a number of flakes (Light ${S_.light.kar[0]}–${S_.light.kar[1]}, ` +
        `Hard ${S_.hard.kar[0]}–${S_.hard.kar[1]}, Wild ${S_.wild.kar[0]}–${S_.wild.kar[1]}); each one does exactly one thing:<br>` +
        `<b>Roof:</b> it lands on a dark roof, that window lights up and its value is <b>added</b> to the town total (once every window is lit, it lands on a lit roof and adds there).<br>` +
        `<b>Gold flake:</b> it lands on a lit roof; the town total is <b>multiplied</b> by ${liste(E.ALTIN)} (Wild: ${liste(E.ALTIN_W)}).<br>` +
        `<b>Clock tower:</b> the tower chimes; the town total is <b>doubled</b> (once per shake).<br>` +
        `<b>Gust:</b> the wind blows the snow off half of the lit roofs (rounded up): they go dark and the town total is <b>halved</b>.<br>` +
        `<b>Glass:</b> the flake melts on the glass; nothing changes.<br>` +
        `While the town total is still ×0 a flake is always a roof or the glass.` },
      { tip: 'ozellik', gorsel: A + 'props/star.webp', ad: 'The Star of the Town', html:
        `After the last flake a golden flake can settle on the tree's star: the town total gets <b>+×1</b> and is then multiplied by <b>${liste(E.YILDIZ)}</b>. ` +
        `Its chance is fixed for each shake and does not depend on anything else in the round: Light 1 in <b>${n0(yildiz('light'), 0)}</b>, ` +
        `Hard 1 in <b>${n0(yildiz('hard'), 0)}</b>, Wild 1 in <b>${n0(yildiz('wild'), 0)}</b>.` },
    ];
    const tablo = ['light', 'hard', 'wild'].map(m => { const p = S_[m].pay; return `<b>${ADLAR[m]}:</b> ${S_[m].kar[0]}–${S_[m].kar[1]} flakes; ` +
      `roof ${pc(p.ev)}, gold flake ${pc(p.altin)}, clock tower ${pc(p.kule)}, gust ${pc(p.ruzgar)}, glass ${pc(p.cam)}. ` +
      `A round wins something once in <b>${n0(R[m] ? R[m].hitOneIn : 0, 2)}</b>; the ×1,000 star 1 in <b>${n0(ust(m, 'x1000'))}</b>.`; }).join('<br>');
    const feat = [
      { tip: 'ozellik', gorsel: A + 'props/flake.webp', ad: 'Shakes', html:
        `All three shakes are played for one ${sos ? 'play amount' : 'bet'} and return the same. <b>Light</b> settles many flakes with few gold ones; ` +
        `<b>Hard</b> is in between; <b>Wild</b> settles fewer flakes but many gold flakes (up to ×25) and more gusts.<br>${tablo}` },
      { tip: 'ozellik', gorsel: A + 'props/gust.webp', ad: sos ? 'Blizzard' : 'Blizzard (buy)', html:
        `<b>Blizzard — ${n0(E.MODES.blizzard.cost)}× ${bet}.</b> Three shakes in one round (${S_.blizzard.kar[0]}–${S_.blizzard.kar[1]} flakes each); ` +
        `lit windows stay lit and the town total carries over from shake to shake; there are no gusts and the first flake always lights a window. ` +
        `The Star of the Town multiplies by <b>${liste(E.YILDIZ_AL)}</b> and comes 1 in <b>${n0(yildiz('blizzard'), 2)}</b>. Every Blizzard wins something.` },
      { tip: 'ozellik', gorsel: A + 'props/key.webp', ad: sos ? 'Music Box' : 'Music Box (buy)', html:
        `<b>Music Box — ${n0(E.MODES.music.cost)}× ${bet}.</b> The key in the base is wound: one long shake of ${S_.music.kar[0]}–${S_.music.kar[1]} flakes, ` +
        `the clock tower can chime <b>again and again</b>, there are no gusts and the first flake always lights a window. ` +
        `The Star of the Town multiplies by <b>${liste(E.YILDIZ_AL)}</b> and comes 1 in <b>${n0(yildiz('music'), 2)}</b>. Every Music Box wins something.` },
      { tip: 'metin', html:
        `Max win: <b>${n0(maks)}×</b> ${bet} in every mode, reached by ordinary shakes; reaching it ends the round. ` +
        `Theoretical return to player (RTP): <b>${rtp('hard')}</b> in every mode (Light, Hard, Wild, Blizzard and Music Box). ` +
        `What happens in a shake is decided when the round starts; the globe on the screen only shows it, flake by flake. Rocking the globe by hand never changes a result.` },
    ];
    return { how, pay, feat };
  }

  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    return {
      ad: AD, surum: SURUM, marka, accent: '#e0283c', accentInk: '#fff',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],
      eylem: 'SHAKE', canli: true, enIyi: true,
      secim: { tur: 'risk', etiket: 'STORM', secenekler: [{ etiket: 'LIGHT', mod: 'light' }, { etiket: 'HARD', mod: 'hard' }, { etiket: 'WILD', mod: 'wild' }] },
      secildi(x) { kayit.secim.push([x.i, x.mod]); SO.secim(x.mod); },
      modlar: [
        { id: 'hard', tur: 'taban', ad: 'Hard', rtp: rtp('hard'), maks },
        { id: 'light', tur: 'taban', ad: 'Light', rtp: rtp('light'), maks },
        { id: 'wild', tur: 'taban', ad: 'Wild', rtp: rtp('wild'), maks },
        { id: 'blizzard', tur: 'al', ad: 'Blizzard', cumle: 'Three shakes in one round: lit windows stay lit, no gusts. Always wins something.',
          oynaklik: 3, amblem: A + 'props/gust.webp', rtp: rtp('blizzard'), maks },
        { id: 'music', tur: 'al', ad: 'Music Box', cumle: 'One long shake: the clock tower chimes again and again. Always wins something.',
          oynaklik: 4, amblem: A + 'props/key.webp', rtp: rtp('music'), maks },
      ],
      bonuslar: {
        blizzard: { ad: 'Blizzard', kural: 'Three shakes in one round, lit windows stay lit.', gorsel: A + 'props/gust.webp' },
        music: { ad: 'Music Box', kural: 'One long shake, the clock tower chimes again and again.', gorsel: A + 'props/key.webp' },
        kasaba: { ad: 'Snow Shaker', kural: '', gorsel: A + 'props/star.webp' },
      },
      logo: A + 'ui/logo.webp',
      paneller: [
        { gorsel: A + 'town/lit-ev-3.webp', baslik: 'Light the windows', metin: 'Every flake on a dark roof lights a window and adds to the town total.' },
        { gorsel: A + 'props/flake-gold.webp', baslik: 'Gold flakes', metin: 'A gold flake multiplies the town total by ×2, ×3, up to ×25.' },
        { gorsel: A + 'props/star.webp', baslik: 'The Star of the Town', metin: 'A golden flake on the tree star multiplies up to ×25,000.' },
      ],
      kurallar: Object.assign(kurallar(false), { social: kurallar(true) }),
      metin: { en: {}, tr: {} },

      // ---- stage bridge ----
      async yukle(ilerleme) { sesKur(o.ui); await SO.yukle({ host: o.sahne, marka }, ilerleme); },
      yerlestir(bolge) { kayit.bolge = bolge; SO.yerlestir(bolge); },
      basla() { kayit.basla = true; if (SO.logoAc) SO.logoAc(); if (root.Ses) { root.Ses.kilitAc(); root.Ses.muzik('base'); if (root.Ses.ortam) root.Ses.ortam('amb'); } },
      async playRound(round, hooks, ctx) {
        kayit.rounds.push({ id: round.id, mode: round.mode, amount: round.amount, pm: round.payoutMultiplier, ctx: Object.assign({}, ctx) });
        const h = {}; for (const k of Object.keys(hooks)) h[k] = a => { kayit.kanca.push(k); kayit.son[k] = a || null; return hooks[k](a); };
        if (Q.get('patla') === '1') throw new Error('the stage broke on purpose (test switch)');
        try { await SO.oynat(round, h, ctx); } catch (e) { kayit.hata = String(e && e.stack || e); throw e; }
      },
      // the game's own scenes for the kit's intro and total (ui-core 0.3.1 / 0.3.3): no card, the globe itself
      bonusGiris(c) { return SO.girisSahnesi(c); },
      bonusGirisBitti(c) { return SO.girisBitti(c); },
      sayimSahnesi(tur, c) { return SO.sayimSahnesi(tur, c); },
      sayimSahnesiBitti(tur, c) { return SO.sayimBitti(tur, c); },
      slam() { kayit.slam++; SO.slam(); },
      skip() { kayit.skip++; SO.skip(); },
      hiz(carpan, durum, quick) { kayit.hiz.push([carpan, durum, !!quick]); SO.hiz(carpan, durum, quick); },
      bosta(durum) { kayit.bosta.push(durum); SO.bosta(durum); },
      sesAyar(a) { kayit.ses = a; if (root.Ses) { root.Ses.sessiz(!!a.muted); root.Ses.seviye({ sfx: a.sfx, music: a.music }); } },
    };
  }

  function sesKur(ui) {
    const Ses = root.Ses; if (!Ses) return;
    Ses.kur({ packs: [{ base: ui + 'ses/' }, { base: 'assets/ses/' }], key: SLUG });
    root.Sahne.sfx.bagla((ad, op) => Ses.cal(ad, op));
    root.Kabuk.ses.bagla((ad, op) => Ses.cal(ad, op), { sayim: 'count_loop', sayimBitti: 'count_end', kademe: 'tier_up', maks: 'max_win', bonusKart: 'music_box', toplamKart: 'count_end', uyari: 'ui_error' });
  }

  root.Oyun = {
    MARKA, SLUG, AD, SURUM,
    baslat(o) { return root.Kabuk.baslat({ host: o.host, oyun: oyunNesnesi(o) }); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
