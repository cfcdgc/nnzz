/* oyun.js — Hellfetch (AW17; code folder and Studio slug still 'underdog', the title was renamed in v0.6.0): the game object handed to the shell (Kabuk, ui-core API.md §2) and the wiring between shell,
   stage and sound. Built from kits/sablon-oyun/game/oyun.js (same shape, the game's own content).
     - modes, rules content, feature panels, bonus cards: data the shell shows (it never reads a book)
     - playRound(round, hooks, ctx): hands the book to the stage (SahneOyun.oynat), which calls the shell's hooks
     - sound: Ses.kur with two packs (the AW interface pack from the kit, then the game's own), bound to the stage hook
       (Sahne.sfx, routed by SahneOyun.sesYolla) and to the shell (Kabuk.ses)
   Numbers shown to the player (RTP, max win, Mystery shares) come from math/report.json through game/demo-pack.js and
   from the engine (pays), never typed by hand. */
(function (root) {
  'use strict';
  const E = root.UnderdogEngine, PK = root.UNDERDOG_PACK || null, Q = new URLSearchParams(root.location.search);
  const MARKA = 'aw';                    // the brand of game/ui/ (tools/kit-kur.js installs it; tools/checks.js compares the two)
  // v0.6.0 (1 Dec, Engine Support: "a game with the same title is already live on Stake"): the title is Hellfetch.
  // The slug, the engine global (UnderdogEngine) and the math files keep the old internal name: the player never sees them.
  const SLUG = 'underdog', AD = 'Hellfetch', SURUM = '0.6.0';
  const R = (PK && PK.report && PK.report.modes) || {};
  const rtp = id => (R[id] ? R[id].rtp.toFixed(2) + '%' : '');
  const maks = E.WINCAP / 100;
  const MAKS = maks.toLocaleString('en-US');
  const SYM = id => 'assets/sym/' + id + '.webp', PROP = id => 'assets/props/' + id + '.webp';
  // Mystery Bone shares: the published weights (report.json, verified by math/verify.js), never typed
  const MY = ((R.mystery && R.mystery.outcomes) || []).reduce((o, x) => { o[x.kind] = x.pct; return o; }, {});
  const kayit = root.__oyun = { rounds: [], kanca: [], son: {}, slam: 0, skip: 0, hiz: [], bosta: [], bolge: null, basla: false, ses: null, hata: null };
  const pay = E.T.pay;

  const NAMES = { L1: '10', L2: 'J', L3: 'Q', L4: 'K', L5: 'A', H4: 'Soul Lantern', H3: 'Lyre', H2: 'Ferryman\'s Purse', H1: 'Bitten Helmet' };
  const st = E.STATE;
  const vals = s => st[s].val.v.map(v => (s === 'leash' ? '+' : '×') + v).join(' ');

  function kurallar() {
    return {
      how: [
        { tip: 'metin', html: 'The board has <b>5 reels and 4 rows</b> and pays <b>1,024 ways</b>: 3 or more of the same symbol on adjacent reels, starting from the leftmost reel. ' +
          'The ways of a win are the number of matching symbols on each reel multiplied together; only the longest run of a symbol pays. All wins of a spin are added.' },
        { tip: 'metin', html: 'A three-headed dog guards the gate: <b>Snarl</b> over reel 2, <b>Chomp</b> over reel 3, <b>Snooze</b> over reel 4. Every head wears a collar <b>tag</b>.' },
        { tip: 'metin', html: '<b>BONE</b> symbols land on reels 2, 3 and 4 and pay nothing themselves. The head above the reel snaps the bone up and its number is <b>added to that head\'s tag</b>; ' +
          'the bone\'s cell then turns <b>WILD</b> for that spin. Bone numbers in the base game: ' + vals('base') + '.' },
        { tip: 'metin', html: 'Every win is multiplied by the tags of the heads it passes: <b>3 of a kind</b> passes Snarl and Chomp, <b>4 and 5 of a kind</b> pass all three heads. ' +
          'The passed tags are <b>added together</b>; empty tags count as nothing and with no tag at all the win is paid ×1. ' +
          'In the base game the tags are emptied at the start of every spin: a tag only multiplies the wins of the spin it was filled in.' },
        { tip: 'metin', html: '<b>WILD</b> lands on reels 2 to 5 and substitutes for every symbol except BONUS and BONE. A way made only of Wilds pays as the Bitten Helmet. ' +
          'Maximum win: <b>' + MAKS + '×</b> the bet. The spin that reaches it is paid up to the maximum and the round ends.' },
      ],
      pay: [{ tip: 'odeme', semboller: E.REG.slice().reverse().map(id => ({ ad: NAMES[id], gorsel: SYM(id), odemeler: { 5: pay[id][2], 4: pay[id][1], 3: pay[id][0] } })) },
        { tip: 'metin', html: 'Pays are per way, for 3, 4 and 5 of a kind, at the current bet.' }],
      feat: [
        { tip: 'ozellik', gorsel: SYM('B3'), ad: 'Bones and Tags', html: 'A bone is snapped up by the head above its reel: its number goes to that head\'s tag and its cell turns WILD. Wins are multiplied by the sum of the tags they pass.' },
        { tip: 'ozellik', gorsel: PROP('bell'), ad: 'Dinner Bell', html: '<b>3 BONUS</b> symbols start <b>' + st.dinner.spins + ' free spins</b>. The tags are <b>never emptied</b> during the free spins: every head keeps adding its bones. ' +
          'Bones land on reels 2, 3 and 4 far more often. Bone numbers: ' + vals('dinner') + '. 3 or more BONUS in a free spin add <b>4 spins</b> (24 at most).' },
        { tip: 'ozellik', gorsel: PROP('pawmedal'), ad: 'Feeding Frenzy', html: '<b>4 BONUS</b> symbols start <b>' + st.frenzy.spins + ' free spins</b>. The tags start at <b>×' + st.frenzy.start + '</b> and are never emptied. ' +
          'Bones land on <b>all five reels</b>: the left paw swats a bone on reel 1 to Snarl, the right paw a bone on reel 5 to Snooze, and those cells turn WILD too. 3 or more BONUS add 4 spins (24 at most).' },
        { tip: 'ozellik', gorsel: PROP('brokenlink'), ad: 'Off the Leash', html: '<b>5 BONUS</b> symbols (or the Mystery Bone) start <b>' + st.leash.spins + ' free spins</b> of the hidden bonus. The tags start at <b>×' + st.leash.start + '</b> and ' +
          '<b>multiply each other</b> instead of adding up. Bones are +1, +2 or +3. 3 or more BONUS add 4 spins (24 at most). Off the Leash cannot be bought.' },
        { tip: 'ozellik', gorsel: SYM('B4'), ad: 'One Big Bite', html: 'One spin with no BONUS symbols: reels 2, 3 and 4 <b>each get at least one bone</b>, so every head bites and every symbol on reel 1 pays 4 of a kind or better. Every purchase pays.' },
        { tip: 'ozellik', gorsel: PROP('chest'), ad: 'Mystery Bone', html: 'Each Mystery spin is one spin whose BONUS symbols decide: <b>3</b> start Dinner Bell, <b>4</b> Feeding Frenzy, <b>5</b> Off the Leash. ' +
          'Odds: <b>' + (MY.none || 0) + '%</b> no bonus (an ordinary spin, 0 to 2 BONUS with their natural odds), <b>' + (MY.dinner || 0) + '%</b> Dinner Bell, ' +
          '<b>' + (MY.frenzy || 0) + '%</b> Feeding Frenzy, <b>' + (MY.leash || 0) + '%</b> Off the Leash. The shares are exactly the published weights.' },
        { tip: 'ozellik', gorsel: SYM('S'), ad: 'Dog Whistle', html: 'While switched on every spin costs <b>' + E.MODES.ante.cost + '×</b> the bet and BONUS symbols land far more often: the free spins start about <b>5 times</b> as often. Nothing else changes.' },
      ],
    };
  }

  // stake.us wording for the rules page (social mode): no pay / bet / buy words in the game's own text
  // v0.5.0 (30 Nov, Engine Support: restricted terms in social mode): also 'costs' and capitalised 'Pays'; bet -> play amount.
  // tools/checks.js `social` scans every text the player can see against the full list (tools/sosyal-tara.js).
  const SOSYAL = [[/\bcannot be bought\b/g, 'is never offered'], [/\bcosts\b/g, 'can be played for'], [/\bPays\b/g, 'Wins'], [/\bpays\b/g, 'awards'], [/\bpaid\b/g, 'awarded'], [/\bpay\b/g, 'award'], [/\bEvery purchase\b/g, 'Every play'], [/\bpurchases?\b/g, 'play'], [/\bbought\b/g, 'chosen'], [/\bbet\b/g, 'play amount'], [/\bbuy\b/g, 'get']];
  // v0.6.0 (1 Dec, Engine Support: "The win table is missing in Social Mode"): only the TEXT values are reworded. The old
  // version ran the list over the whole JSON, so the section key `pay` itself became `award` and the kit found no Symbol
  // Wins section. Keys, the block type (tip) and picture paths (gorsel) are never touched; numbers stay numbers.
  // tools/checks.js `social` compares every Game Info section of the social mode with the normal mode.
  const sosyalMetin = s => SOSYAL.reduce((t, [r, y]) => t.replace(r, y), s);
  const sosyal = k => (Array.isArray(k) ? k.map(sosyal)
    : k && typeof k === 'object' ? Object.fromEntries(Object.entries(k).map(([a, v]) => [a, a === 'tip' || a === 'gorsel' ? v : sosyal(v)]))
      : typeof k === 'string' ? sosyalMetin(k) : k);

  function oyunNesnesi(o) {
    const SO = root.SahneOyun, marka = (root.Arayuz && root.Arayuz.gorunum && root.Arayuz.gorunum.son) || MARKA;
    return {
      ad: AD, surum: SURUM, marka, accent: '#c8352b', accentInk: '#fff', logo: 'assets/logo/logo.webp',
      motor: E, paket: PK ? { modes: PK.modes } : null,
      onizlemeBahisleri: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],

      modlar: [
        { id: 'base', tur: 'taban', ad: 'Base game', rtp: rtp('base'), maks },
        { id: 'ante', tur: 'acKapa', ad: 'Dog Whistle', cumle: 'BONUS symbols land far more often: free spins start about 5 times as often.', oynaklik: 2, amblem: SYM('S'), rtp: rtp('ante'), maks },
        { id: 'bite', tur: 'acKapa', ad: 'One Big Bite', cumle: 'One spin where every head gets a bone. Every purchase pays.', cumleSocial: 'One spin where every head gets a bone and every reel 1 symbol wins.', oynaklik: 3, amblem: SYM('B4'), rtp: rtp('bite'), maks },
        { id: 'dinner', tur: 'al', ad: 'Dinner Bell', cumle: st.dinner.spins + ' free spins. The tags are never emptied: every bone keeps adding up.', oynaklik: 4, amblem: PROP('bell'), rtp: rtp('dinner'), maks },
        { id: 'frenzy', tur: 'al', ad: 'Feeding Frenzy', cumle: st.frenzy.spins + ' free spins, tags start at ×' + st.frenzy.start + ', bones land on all five reels and the paws join in.', oynaklik: 5, amblem: PROP('pawmedal'), rtp: rtp('frenzy'), maks },
        { id: 'mystery', tur: 'acKapa', ad: 'Mystery Bone', cumle: 'The BONUS symbols of each spin decide: no bonus ' + (MY.none || 0) + '%, Dinner Bell ' + (MY.dinner || 0) + '%, Feeding Frenzy ' + (MY.frenzy || 0) + '%, or the hidden bonus ' + (MY.leash || 0) + '%.', oynaklik: 5, amblem: PROP('chest'), rtp: rtp('mystery'), maks },
        { id: 'leash', tur: 'gizli', ad: 'Off the Leash' },
      ],
      bonuslar: {
        dinner: { ad: 'Dinner Bell', kural: st.dinner.spins + ' free spins. Tags are never emptied: every bone a head catches keeps multiplying.', gorsel: 'assets/logo/title_dinner.webp', kart: PROP('bell') },
        frenzy: { ad: 'Feeding Frenzy', kural: st.frenzy.spins + ' free spins. Tags start at ×' + st.frenzy.start + '; bones land on all five reels and the paws swat them to the heads.', gorsel: 'assets/logo/title_frenzy.webp', kart: PROP('pawmedal') },
        leash: { ad: 'Off the Leash', kural: st.leash.spins + ' free spins. Tags start at ×' + st.leash.start + ' and MULTIPLY each other.', gorsel: 'assets/logo/title_leash.webp', kart: PROP('brokenlink') },
        bite: { ad: 'One Big Bite', kural: 'One spin: every head gets at least one bone.', gorsel: 'assets/logo/title_bite.webp', kart: SYM('B4') },
        none: { ad: 'Empty Bowl', kural: 'One ordinary spin.', gorsel: PROP('emptybowl'), kart: PROP('emptybowl') },
      },
      mystery: { mod: 'mystery', sonuclar: [{ id: 'none', bos: true, pay: MY.none, gorsel: PROP('emptybowl') }, { id: 'dinner', pay: MY.dinner }, { id: 'frenzy', pay: MY.frenzy }, { id: 'leash', pay: MY.leash, ust: true }] },
      paneller: [
        { gorsel: SYM('B3'), baslik: 'Three Hungry Heads', metin: 'Each head snaps up the bones on its reel.' },
        { gorsel: SYM('B4'), baslik: 'Tags up to ×500', metin: 'Every bone adds its number to that head\'s tag.' },
        { gorsel: PROP('bell'), baslik: 'Free Spins', metin: 'In the bonus the tags keep growing, spin after spin.' },
        { gorsel: SYM('H1'), baslik: 'Win up to ' + MAKS + '×', metin: 'Small way wins meet huge tag multipliers.' },
      ],
      kurallar: ({ social }) => (social ? sosyal(kurallar()) : kurallar()),
      metin: { en: {}, tr: {} },
      esikler: SO.esikler,

      // ---- stage bridge ----
      async yukle(ilerleme) {
        sesKur(o.ui);
        await SO.yukle({ host: o.sahne, marka }, ilerleme);
        SO.para = yuzdeBirlik => { const k = root.Kabuk.son, d = k.durum(); return k.ui.para(root.AW.money.payout(d.bet, yuzdeBirlik), { win: true }).replace(/[^0-9.,]/g, ''); };
      },
      yerlestir(bolge) { kayit.bolge = bolge; SO.yerlestir(bolge); },
      basla() { kayit.basla = true; if (root.Ses) { root.Ses.kilitAc(); root.Ses.ortam('amb_cave'); root.Ses.muzik('base'); } SO.basla(); },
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

  // ---- sound: the AW interface pack (from the kit, never changed) + the game's own pack; one engine for stage and shell.
  // The stage's calls go through SahneOyun.sesYolla (loops, once-per-win names, BONUS landing count, turbo rules).
  function sesKur(ui) {
    const Ses = root.Ses; if (!Ses) return;
    Ses.kur({ packs: [{ base: ui + 'ses/' }, { base: 'assets/ses/' }], key: SLUG });
    root.Sahne.sfx.bagla((ad, op) => root.SahneOyun.sesYolla(ad, op));
    // the shell's moments that have no sound in the interface pack get the game's own events (SahneOyun.kabukSes picks them)
    // the count end (kit 26 Nov) gets the game's count_end; the count itself is a one-shot sting, not a loop, so the shell's
    // stop at the end of the count is a no-op here (karar: ajan: the sting finishes, nothing loops)
    root.Kabuk.ses.bagla((ad, op) => root.SahneOyun.kabukSes(ad, op), { sayim: '#sayim', sayimBitti: '#sayimBitti', kademe: '#kademe', maks: '#maks', bonusKart: '#bonusKart', toplamKart: '#toplamKart', mystery: '#mystery', uyari: 'ui_error' }, () => {});
  }

  root.Oyun = {
    MARKA, SLUG, AD, SURUM,
    baslat(o) { return root.Kabuk.baslat({ host: o.host, oyun: oyunNesnesi(o) }); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
