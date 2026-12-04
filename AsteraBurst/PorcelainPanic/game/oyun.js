/* oyun.js — Porcelain Panic's game object for the shell (Kabuk, ui-core 0.3.0 API.md §2) and the wiring between shell, stage and sound.
     - the temper choice (Calm / Angry / Raging, one base bet each) and the Stampede (100x, confirmed)
     - the rules page: every number from math/report.json through game/demo-pack.js (never typed by hand)
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with two packs (the AsteraBurst interface pack from the kit, then the game's own)                      */
(function (root) {
  'use strict';
  const E = root.Motor, PK = root.OYUN_PAKET || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'burst';
  const SLUG = 'porcelain-panic', AD = 'Porcelain Panic', SURUM = '1.0.2';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? R[id].rtp.toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100;
  const n0 = (v, d) => Number(v).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: d === undefined ? 0 : d });
  const ulas = (m, b) => ((R[m] && R[m].reach && R[m].reach.reachOneIn) || {})[b] || 0;
  const vazo = (m, v) => ((R[m] && R[m].reach && R[m].reach.grandVaseOneIn) || {})[v] || 0;
  const A = 'assets/art/';
  const q = (o, k) => (o.q || [])[k];
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], secim: [], bolge: null, basla: false, ses: null, hata: null };

  // ---- the rules page; social: no bet / buy / pay / cost wording ----
  function kurallar(sos) {
    const bet = sos ? 'the play amount' : 'the bet', of = E.OFKE, st = E.STAMPEDE;
    const pc = v => n0(v * 100, 0) + '%';
    const how = [
      { tip: 'metin', html:
        `Pick the bull's <b>temper</b> (Calm, Angry or Raging) and press <b>CHARGE</b>. The bull bursts into an antique porcelain shop and runs down its aisle. ` +
        `The <b>run total</b> above his head starts at ×0 and changes with every step he takes. When the run ends, the round wins <b>the run total × ${bet}</b>.` },
      { tip: 'metin', html:
        `<b>Controls of this game.</b> <b>TEMPER</b> chooses Calm, Angry or Raging for the next round; all three are played for one ${sos ? 'play amount' : 'bet'}. ` +
        `<b>CHARGE</b> starts the run; pressing it again (or tapping the shop, or Space) during a run shows its end at once. <b>FEATURES</b> opens the Stampede. ` +
        `The strip at the top shows the round's live <b>TOTAL ×</b> and your <b>BEST</b> win of this session; under it the run track shows the sections the bull has reached.` },
    ];
    const pay = [
      { tip: 'ozellik', gorsel: A + 'items/item-teacup.webp', ad: 'Every step', html:
        `At every step exactly one thing happens:<br>` +
        `<b>Shelf:</b> he smashes a shelf of porcelain; its value is <b>added</b> to the run total (the coin shows it).<br>` +
        `<b>Gold vase:</b> the run total is <b>multiplied</b> by ×2, ×3 or ×5.<br>` +
        `<b>Cracked plate:</b> he skids on a cheap plate; the run total is <b>halved</b>.<br>` +
        `<b>Banana peel:</b> he slips into another lane; nothing else changes.<br>` +
        `<b>The shopkeeper</b> blocks the aisle with her broom: either he barrels past her and runs on, or she <b>stops</b> him and the run ends.` },
      { tip: 'ozellik', gorsel: A + 'ui/icon-crown.webp', ad: 'Four sections', html:
        `The aisle has <b>4 sections of 6 steps</b>: <b>Teacups</b>, <b>Plates</b>, <b>Vases</b> and the <b>Imperial Hall</b>. Shelves are worth more in every section. ` +
        `How often a run reaches each section (Angry): Plates 1 in <b>${n0(ulas('angry', 'plates'), 2)}</b>, Vases 1 in <b>${n0(ulas('angry', 'vases'), 2)}</b>, ` +
        `Imperial Hall 1 in <b>${n0(ulas('angry', 'imperial'), 2)}</b>, the throne 1 in <b>${n0(ulas('angry', 'throne'), 2)}</b>.` },
      { tip: 'ozellik', gorsel: A + 'props/ming-vase.webp', ad: 'The throne', html:
        `A bull that gets through all <b>24 steps</b> reaches the throne at the end of the Imperial Hall and smashes the <b>Grand Ming Vase</b>: ` +
        `the run total is multiplied by <b>×3, ×5, ×10, ×100 or ×500</b> and the run ends. A run total of ×0 stays ×0.` },
    ];
    const tablo = ['calm', 'angry', 'raging'].map(m => `<b>${R[m] ? m[0].toUpperCase() + m.slice(1) : m}:</b> the shopkeeper stops him at a step ` +
      `${pc(of[m].q[0])} / ${pc(of[m].q[1])} / ${pc(of[m].q[2])} / ${pc(of[m].q[3])} of the time (Teacups / Plates / Vases / Imperial Hall). ` +
      `A round wins something once in <b>${n0(R[m].hitOneIn, 2)}</b>; the throne 1 in <b>${n0(ulas(m, 'throne'), 0)}</b>; ×500 Grand Vase 1 in <b>${n0(vazo(m, 'x500'))}</b>.`).join('<br>');
    const feat = [
      { tip: 'ozellik', gorsel: A + 'ui/face-calm.webp', ad: 'Tempers', html:
        `All three tempers are played for one ${sos ? 'play amount' : 'bet'} and return the same. <b>Calm</b> runs long and steady with small shelves; ` +
        `<b>Angry</b> is in between; <b>Raging</b> meets the shopkeeper more often but finds more gold vases (and more cracked plates).<br>${tablo}` },
      { tip: 'ozellik', gorsel: A + 'props/red-cape.webp', ad: sos ? 'Stampede' : 'Stampede (buy)', html:
        `<b>Stampede — ${n0(E.MODES.stampede.cost)}× ${bet}.</b> One run with the red cape: the shopkeeper has to stop the bull <b>${st.can} times</b> to end it ` +
        `(every time she does, a cape is spent and he gets back up; the run total stays). She never appears in the Teacups and every shelf is worth more. ` +
        `At the throne the Grand Ming Vase multiplies by <b>×2, ×3, ×5, ×10 or ×50</b>. Every Stampede wins something. ` +
        `It reaches the throne 1 in <b>${n0(ulas('stampede', 'throne'), 2)}</b>.` },
      { tip: 'metin', html:
        `Max win: <b>${n0(maks)}×</b> ${bet} in every mode, reached by ordinary runs; reaching it ends the round. ` +
        `Theoretical return to player (RTP): <b>${rtp('angry')}</b> in every mode (Calm, Angry, Raging and Stampede). ` +
        `What happens in a run is decided when the round starts; the run on the screen only shows it, step by step.` },
    ];
    return { how, pay, feat };
  }

  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    return {
      ad: AD, surum: SURUM, marka, accent: '#d4281e', accentInk: '#fff',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],
      eylem: 'CHARGE', canli: true, enIyi: true,
      secim: { tur: 'risk', etiket: 'TEMPER', secenekler: [{ etiket: 'CALM', mod: 'calm' }, { etiket: 'ANGRY', mod: 'angry' }, { etiket: 'RAGING', mod: 'raging' }] },
      secildi(x) { kayit.secim.push([x.i, x.mod]); SO.secim(x.mod); },
      modlar: [
        { id: 'angry', tur: 'taban', ad: 'Angry', rtp: rtp('angry'), maks },
        { id: 'calm', tur: 'taban', ad: 'Calm', rtp: rtp('calm'), maks },
        { id: 'raging', tur: 'taban', ad: 'Raging', rtp: rtp('raging'), maks },
        { id: 'stampede', tur: 'al', ad: 'Stampede', cumle: 'One run with the red cape: the shopkeeper must stop him 3 times. Always wins something.',
          oynaklik: 4, amblem: A + 'props/red-cape.webp', rtp: rtp('stampede'), maks },
      ],
      bonuslar: { stampede: { ad: 'Stampede', kural: 'The shopkeeper must stop him 3 times.', gorsel: A + 'props/red-cape.webp' } },
      logo: A + 'ui/logo.webp',
      paneller: [
        { gorsel: A + 'items/item-teapot.webp', baslik: 'Smash the shelves', metin: 'Every shelf he breaks adds to the total over his head.' },
        { gorsel: A + 'props/golden-vase.webp', baslik: 'Gold vases', metin: 'A gold vase multiplies the total by ×2, ×3 or ×5.' },
        { gorsel: A + 'props/ming-vase.webp', baslik: 'The Ming throne', metin: 'Pass all 24 steps: the Grand Ming Vase multiplies up to ×500.' },
      ],
      kurallar: Object.assign(kurallar(false), { social: kurallar(true) }),
      metin: { en: {}, tr: {} },

      // ---- stage bridge ----
      async yukle(ilerleme) { sesKur(o.ui); await SO.yukle({ host: o.sahne, marka }, ilerleme); },
      yerlestir(bolge) { kayit.bolge = bolge; SO.yerlestir(bolge); },
      basla() { kayit.basla = true; if (SO.logoAc) SO.logoAc(); if (root.Ses) { root.Ses.kilitAc(); root.Ses.muzik('base'); } },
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
    root.Kabuk.ses.bagla((ad, op) => Ses.cal(ad, op), { sayim: 'count_loop', sayimBitti: 'count_end', kademe: 'tier_up', maks: 'max_win', bonusKart: 'cape', toplamKart: 'count_end', uyari: 'ui_error' });
  }

  root.Oyun = {
    MARKA, SLUG, AD, SURUM,
    baslat(o) { return root.Kabuk.baslat({ host: o.host, oyun: oyunNesnesi(o) }); },
  };
  void q;
})(typeof window !== 'undefined' ? window : globalThis);
