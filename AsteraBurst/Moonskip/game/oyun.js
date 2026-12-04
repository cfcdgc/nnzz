/* oyun.js — Moonskip's game object for the shell (Kabuk, ui-core 0.3.5 API.md §2-3) and the wiring between shell, stage and sound.
     - the throw choice (Gentle / Strong / Wild, one base bet each) and two bought rounds (Lantern Night 100x, Moon Path 300x)
     - the rules page: every number from math/report.json through game/demo-pack.js (never typed by hand)
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - the win screens are the lake's own scenes, never the kit's cards: a bought round opens with oyun.bonusGiris (the lanterns /
       the moon path light up) and every round that ends at or over the big-win line, and every bought round, ends with
       oyun.sayimSahnesi (the whole lake lights up behind the kit's counted amount)
     - sound: Ses.kur with two packs (the AsteraBurst interface pack from the kit, then the game's own)                      */
(function (root) {
  'use strict';
  const E = root.Motor, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'burst';
  const SLUG = 'moonskip', AD = 'Moonskip', SURUM = '1.0.0';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? R[id].rtp.toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100;
  const n0 = (v, d) => Number(v).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: d === undefined ? 0 : d });
  const ulas = (m, b) => ((R[m] && R[m].reach && R[m].reach.reachOneIn) || {})[b] || 0;
  const can = (m, v) => ((R[m] && R[m].reach && R[m].reach.topEventOneIn) || {})[v] || 0;
  const A = 'assets/art/';
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], secim: [], bolge: null, basla: false, ses: null, hata: null };
  const ADLAR = { gentle: 'Gentle', strong: 'Strong', wild: 'Wild' };

  // ---- the rules page; social: no bet / buy / pay / cost wording ----
  function kurallar(sos) {
    const bet = sos ? 'the play amount' : 'the bet', A_ = E.ATIS;
    const pc = v => n0(v * 100, 0) + '%';
    const liste = t => t.v.map(v => '×' + n0(v)).join(', ').replace(/, ([^,]*)$/, ' or $1');
    const how = [
      { tip: 'metin', html:
        `Pick a <b>throw</b> (Gentle, Strong or Wild) and press <b>SKIP</b>. A flat stone flies out over a lake at night and skips across the water. ` +
        `The <b>stone total</b> above the stone starts at ×0 and changes with every skip. When the stone sinks, the round wins <b>the stone total × ${bet}</b>.` },
      { tip: 'metin', html:
        `<b>Controls of this game.</b> <b>THROW</b> chooses Gentle, Strong or Wild for the next round; all three are played for one ${sos ? 'play amount' : 'bet'}. ` +
        `<b>SKIP</b> throws the stone; pressing it again (or tapping the lake, or Space) during a throw shows its end at once. <b>FEATURES</b> opens Lantern Night and Moon Path. ` +
        `Dragging across the lake before a throw moves the aim line: it only picks where the stone flies on the screen and <b>never changes a result</b>. ` +
        `The strip at the top shows the round's live <b>TOTAL ×</b> and your <b>BEST</b> win of this session.` },
    ];
    const pay = [
      { tip: 'ozellik', gorsel: A + 'props/lily.webp', ad: 'Every skip', html:
        `Before every skip the stone may <b>sink</b>: the round ends and the stone total is won. Otherwise it touches the water and exactly one thing happens:<br>` +
        `<b>Splash:</b> a small value is <b>added</b> to the stone total.<br>` +
        `<b>Lily:</b> the ripple opens a water lily; a bigger value is <b>added</b>.<br>` +
        `<b>Gold lily:</b> the stone total is <b>multiplied</b> by ×2 or ×3 (Deep Water up to ×5, Moon Path up to ×10).<br>` +
        `<b>Reeds:</b> the stone scrapes through reeds; the stone total is <b>halved</b>.<br>` +
        `<b>Wave</b> and <b>rock:</b> the stone is pushed onto another line or grazes a rock and skips on; nothing else changes.<br>` +
        `While the stone total is still ×0 a skip is always a splash, a lily, a wave or a rock.` },
      { tip: 'ozellik', gorsel: A + 'props/post.webp', ad: 'Four stretches', html:
        `The lake has <b>4 stretches of 5 skips</b>: <b>Shallows</b>, <b>Lily Pond</b>, <b>Deep Water</b> and the <b>Moon Path</b>. Splashes and lilies are worth more in every stretch. ` +
        `How often a throw reaches each stretch (Strong): Lily Pond 1 in <b>${n0(ulas('strong', 'lilypond'), 2)}</b>, Deep Water 1 in <b>${n0(ulas('strong', 'deep'), 2)}</b>, ` +
        `Moon Path 1 in <b>${n0(ulas('strong', 'moonpath'), 2)}</b>, the Moon Bell 1 in <b>${n0(ulas('strong', 'bell'), 2)}</b>.` },
      { tip: 'ozellik', gorsel: A + 'props/arch.webp', ad: 'The Moon Bell', html:
        `A stone that makes all <b>20 skips</b> reaches the old stone arch on the far shore and rings the <b>Moon Bell</b>: ` +
        `the stone total is multiplied by <b>${liste(E.CAN)}</b> and the round ends. A stone total of ×0 stays ×0.` },
    ];
    const tablo = ['gentle', 'strong', 'wild'].map(m => `<b>${ADLAR[m]}:</b> the stone sinks before a skip ` +
      `${pc(A_[m].q[0])} / ${pc(A_[m].q[1])} / ${pc(A_[m].q[2])} / ${pc(A_[m].q[3])} of the time (Shallows / Lily Pond / Deep Water / Moon Path). ` +
      `A round wins something once in <b>${n0(R[m] ? R[m].hitOneIn : 0, 2)}</b>; the Moon Bell 1 in <b>${n0(ulas(m, 'bell'), 0)}</b>; the ×1,000 bell 1 in <b>${n0(can(m, 'x1000'))}</b>.`).join('<br>');
    const feat = [
      { tip: 'ozellik', gorsel: A + 'props/stone.webp', ad: 'Throws', html:
        `All three throws are played for one ${sos ? 'play amount' : 'bet'} and return the same. <b>Gentle</b> skips long and steady with small values; ` +
        `<b>Strong</b> is in between; <b>Wild</b> sinks more often but finds more gold lilies (and more reeds).<br>${tablo}` },
      { tip: 'ozellik', gorsel: A + 'props/lantern.webp', ad: sos ? 'Lantern Night' : 'Lantern Night (buy)', html:
        `<b>Lantern Night — ${n0(E.MODES.lantern.cost)}× ${bet}.</b> One glowing stone: it has to sink <b>${E.MODES.lantern.can} times</b> to end the round ` +
        `(every time it sinks, a lantern on the shore goes out and its spark lifts the stone back up; the stone total stays). It never sinks in the Shallows, every value is bigger ` +
        `and the first skip always opens a lily. The Moon Bell multiplies by <b>${liste(E.CAN_FENER)}</b>. Every Lantern Night wins something. ` +
        `It reaches the Moon Bell 1 in <b>${n0(ulas('lantern', 'bell'), 2)}</b>.` },
      { tip: 'ozellik', gorsel: A + 'props/lily-gold.webp', ad: sos ? 'Moon Path' : 'Moon Path (buy)', html:
        `<b>Moon Path — ${n0(E.MODES.moon.cost)}× ${bet}.</b> One stone thrown straight onto the moon's reflection: it never sinks before Deep Water, ` +
        `there are no splashes and no reeds (only lilies, gold lilies, waves and rocks), every value is bigger and the first skip always opens a lily. ` +
        `The Moon Bell multiplies by <b>${liste(E.CAN_AY)}</b>. Every Moon Path wins something. It reaches the Moon Bell 1 in <b>${n0(ulas('moon', 'bell'), 2)}</b>.` },
      { tip: 'metin', html:
        `Max win: <b>${n0(maks)}×</b> ${bet} in every mode, reached by ordinary throws; reaching it ends the round. ` +
        `Theoretical return to player (RTP): <b>${rtp('strong')}</b> in every mode (Gentle, Strong, Wild, Lantern Night and Moon Path). ` +
        `What happens in a throw is decided when the round starts; the stone on the screen only shows it, skip by skip. The aim line never changes a result.` },
    ];
    return { how, pay, feat };
  }

  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    return {
      ad: AD, surum: SURUM, marka, accent: '#7ee6ff', accentInk: '#06202c',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],
      eylem: 'SKIP', canli: true, enIyi: true,
      secim: { tur: 'risk', etiket: 'THROW', secenekler: [{ etiket: 'GENTLE', mod: 'gentle' }, { etiket: 'STRONG', mod: 'strong' }, { etiket: 'WILD', mod: 'wild' }] },
      secildi(x) { kayit.secim.push([x.i, x.mod]); SO.secim(x.mod); },
      modlar: [
        { id: 'strong', tur: 'taban', ad: 'Strong', rtp: rtp('strong'), maks },
        { id: 'gentle', tur: 'taban', ad: 'Gentle', rtp: rtp('gentle'), maks },
        { id: 'wild', tur: 'taban', ad: 'Wild', rtp: rtp('wild'), maks },
        { id: 'lantern', tur: 'al', ad: 'Lantern Night', cumle: 'One glowing stone: it must sink 3 times to end the round. Always wins something.',
          oynaklik: 3, amblem: A + 'props/lantern.webp', rtp: rtp('lantern'), maks },
        { id: 'moon', tur: 'al', ad: 'Moon Path', cumle: 'One stone straight onto the moon path: only lilies and gold lilies. Always wins something.',
          oynaklik: 4, amblem: A + 'props/lily-gold.webp', rtp: rtp('moon'), maks },
      ],
      bonuslar: {
        lantern: { ad: 'Lantern Night', kural: 'The stone must sink 3 times to end the round.', gorsel: A + 'props/lantern.webp' },
        moon: { ad: 'Moon Path', kural: 'Straight onto the moon path: only lilies and gold lilies.', gorsel: A + 'props/lily-gold.webp' },
        gol: { ad: 'Moonskip', kural: '', gorsel: A + 'props/stone.webp' },
      },
      logo: A + 'ui/logo.webp',
      paneller: [
        { gorsel: A + 'props/lily.webp', baslik: 'Skip the stone', metin: 'Every skip touches the water: splashes and lilies add to the total over the stone.' },
        { gorsel: A + 'props/lily-gold.webp', baslik: 'Gold lilies', metin: 'A gold lily multiplies the stone total by ×2, ×3, up to ×10.' },
        { gorsel: A + 'props/arch.webp', baslik: 'The Moon Bell', metin: 'Make all 20 skips: the Moon Bell multiplies up to ×1,000.' },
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
      // the game's own scenes for the kit's intro and total (ui-core 0.3.1 / 0.3.3): no card, the lake itself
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

  // ---- sound: the AsteraBurst interface pack (from the kit, never changed) + the game's own pack; one engine for stage and shell
  function sesKur(ui) {
    const Ses = root.Ses; if (!Ses) return;
    Ses.kur({ packs: [{ base: ui + 'ses/' }, { base: 'assets/ses/' }], key: SLUG });
    root.Sahne.sfx.bagla((ad, op) => Ses.cal(ad, op));
    root.Kabuk.ses.bagla((ad, op) => Ses.cal(ad, op), { sayim: 'count_loop', sayimBitti: 'count_end', kademe: 'tier_up', maks: 'max_win', bonusKart: 'lantern', toplamKart: 'count_end', uyari: 'ui_error' });
  }

  root.Oyun = {
    MARKA, SLUG, AD, SURUM,
    baslat(o) { return root.Kabuk.baslat({ host: o.host, oyun: oyunNesnesi(o) }); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
