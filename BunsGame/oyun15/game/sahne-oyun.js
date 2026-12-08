/* sahne-oyun.js — Alligator Distillery (BunsGame game 15, BG45): the stage. Everything the player sees under the bar, built on the
   shared stage core (game/sahne/, a copy of kits/sahne) with the game's painted art (game/assets/art, from art/build.py) and the
   animation definitions (game/assets/semboller/*.json, game/assets/maskot.json; written by tools/anim-gen.js, only wired here).
     1. SahneOyun.yukle()      Sahne.kur + textures + definitions + the moonlit bayou + the copper still (board frame) + the
                               pressure gauge + the valve wheel + the bootlegger alligator (cut-out puppet) + the logo
     2. SahneOyun.yerlestir()  fits the composition into the shell's free area (landscape: logo and gauge | still | alligator;
                               portrait: logo, gauge and alligator above the still)
     3. SahneOyun.oynat()      the event player: one handler per engine event (math/OLAYLAR.md), in the book's order
     4. Pressure Boil (the extra feature): the gauge needle climbs the ladder, the lid of the window lifts a row (7x6 -> 7x7 -> 7x8),
        the new row drops in out of the steam; three boards (6, 7 and 8 rows) share one window, the open one is shown
     5. transitions (a steam burst over the screen into and out of a bonus), the bonus intro and total scenes, the big-win party
   The stage never touches the bar, the balance or a card: it calls the hooks the shell hands to playRound (ui-core API.md §3).
   It never formats money itself: SahneOyun.para is set by oyun.js (the shell's formatter). Sounds go through Sahne.sfx and
   SahneOyun.cal (oyun.js binds both to the one sound engine); SahneOyun.sesCevir maps the board core's names to the pack's. */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const E = root.AlligatorDistilleryEngine || root.Motor;
  const COLS = 7, MAXR = 8, CELL = 57;
  const SEMBOLLER = ['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1', 'W', 'S'];
  const IZ = { L1: 0x3fb7ff, L2: 0xff5fb0, L3: 0xa35cff, L4: 0xff3a3a, L5: 0x2fcf6a, H5: 0xffc21a, H4: 0xff8a2f, H3: 0xb8ff3a, H2: 0x3b6bff, H1: 0xff3a3a, W: 0x9acd32 };
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));
  // ---- the window space (container komp.pen): the 7x8 grid in 57-unit cells, the hole around it (the lid's hinge strip, LSW units,
  // above the open rows). The pen is scaled so that the OPEN rows fill the still's window: the base 7x6 is big, Pressure Boil zooms
  // out to 7x7 / 7x8 (chef 4 Dec: no empty lid area, cells as big as the height allows).
  const LSW = 10;
  const GRID = { x: 0, y: 0, w: COLS * CELL, h: MAXR * CELL };
  const HOLE = { x: -3, y: -LSW, w: GRID.w + 6, h: GRID.h + LSW + 6 };
  // ---- the still: art/parcalar.json frame texture 1024 x 989, window hole [197, 197, 629, 737]. Drawn sliced around a window of any
  // size (cerceveCiz) at BK design units per texture px, from the half-size copy tahta/cerceve_k.webp
  const CT = { W: 1024, H: 989, L: 197, R: 198, T: 197, B: 55 }, BK = 0.27;
  const KEN = { yat: (CT.L + CT.R) * BK, dik: (CT.T + CT.B) * BK };
  // the box the still may take: landscape height-bound (the window fills the height above the bar), portrait width-bound
  const KUTU = { land: { cx: 605, fw: 820, fh: 596, alt: 598 }, port: { cx: 640, fw: 654, fh: 632, alt: 636 } };
  // the composition boxes fitted into the free area. Landscape: logo + gauge | still | alligator. Portrait: the still at full width,
  // logo, gauge and alligator above it.
  const FIT_L = { x: 0, y: 0, w: 1280, h: 600 };
  const FIT_P = { x: 640 - 341, y: -400, w: 682, h: 1036 };
  const MASKOT_YAT = 0.30 / 0.36;      // landscape: the alligator a little smaller (he stands beside the wider still)
  const MASKOT_OLCEK = 0.36;
  const PALET = { base: 'arka', boil: 'arka_boil', bayou: 'arka_bayou', hundred: 'arka_hundred', mystery: 'arka_mystery', onejug: 'arka_boil' };
  const GLIF = { x: 'g_x', '×': 'g_x', '.': 'g_dot', ',': 'g_comma', '+': 'g_plus' }; for (let d = 0; d < 10; d++) GLIF[d] = 'g_' + d;
  const LADDER = E.LADDER, ACI0 = -135, ACI1 = 135;      // the dial's arc: 270 degrees from lower-left over the top to lower-right

  const SO = { hazir: false, para: v => String(v), cal: () => null, sonBonus: null, esikler: { big: 20, mega: 60, epic: 200 },
    sayac: { tur: 0, olay: {}, kutlama: 0, gecis: 0, sondur: 0, sonen: 0, sondurIs: 0, damga: 0, beklenti: 0, bosta: 0, kayip: 0, bonusSay: 0, bonusSayKind: null,
      kademe: 0, kapak: 0, ibre: 0, kaynama: 0, isi: 0, sogu: 0, vana: 0, tekne: 0, kurbaga: 0 } };
  let lay = null, P = null, tahta = null, tahtalar = {}, maskot = null, komp = null, arka = null, logo = null, bolge = null, cerceve = null, kapak = null, olcer = null, vana = null, termo = null;
  let durum = { bonus: false, turbo: 0, hizli: false, mesgul: false, palet: 'base', port: false, rows: 6, pressure: 0, heat: null }, st = null, kutlama = null;
  const tanimlar = {};
  const cal = (ad, op) => SO.cal(ad, op);
  const turboMu = () => durum.turbo > 0 || durum.hizli;
  const efekteGore = (obj, p) => S.katman.efekt.toLocal(obj.toGlobal(p || { x: 0, y: 0 }));
  const kompGore = p => S.katman.efekt.toLocal(komp.toGlobal(p));
  const olcek = () => (komp ? komp.scale.x : 1);
  // window space -> effect layer / komp; the board's scale (cell 57 units at the pen's zoom)
  const penGore = p => S.katman.efekt.toLocal(komp.pen.toGlobal(p));
  const penK = (x, y) => ({ x: lay.pen.x + x * lay.z, y: lay.pen.y + y * lay.z });
  const olcekP = () => olcek() * (lay ? lay.z : 1);
  const vrUst = () => GRID.y + ust(lay ? lay.r : durum.rows) * CELL - LSW;      // the window's top edge (pen units)
  const vrBoy = () => (lay ? lay.r : durum.rows) * CELL + LSW + 6;
  const kopya = b => b.map(c => c.slice());
  const proofOf = p => LADDER[Math.min(Math.max(0, p), LADDER.length - 1)];
  // the board after a tumble: per column the new symbols (top to bottom) above the survivors (OLAYLAR.md "tumble")
  const dusmeTahtasi = (onceki, kalkan, drop, rows) => onceki.map((col, c) => (drop[c] || []).concat(col.filter((id, r) => !kalkan.has(c * rows + r))));
  const ust = rows => MAXR - rows;                                 // the window row of a board's row 0
  const yerel = (rows, h) => [h[0], h[1] - ust(rows)];               // window cell -> the open board's cell

  // =====================================================================================================================
  // 1. loading and building
  // =====================================================================================================================
  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: 0x2a5a4a });
    S.saat.setSpeed(HIZ);
    ilerleme(0.08);
    const oku = async yol => { const r = await fetch(yol); if (!r.ok) throw new Error('not found: ' + yol); return r.json(); };
    P = await oku('assets/art/parcalar.json');
    const dosyalar = ['logo.webp', 'tahta/cerceve_k.webp', 'tahta/zemin.jpg', 'tahta/kapak.webp', 'tahta/wheel.webp', 'tahta/plate.webp', 'tahta/bellows.webp',
      'olcer/face.webp', 'olcer/needle.webp', 'olcer/thermo.webp', 'olcer/bulb.webp',
      'sahne/arka.jpg', 'sahne/arka_boil.jpg', 'sahne/arka_bayou.jpg', 'sahne/arka_hundred.jpg', 'sahne/arka_mystery.jpg',
      'sahne/cypressA.webp', 'sahne/cypressB.webp', 'sahne/mossA.webp', 'sahne/mossB.webp', 'sahne/boat.webp', 'sahne/lilies.webp', 'sahne/bud.webp',
      'sahne/frog.webp', 'sahne/firefly.webp', 'sahne/cloudA.webp', 'sahne/cloudB.webp', 'sahne/cloudC.webp',
      'efekt/glow.webp', 'efekt/glow_green.webp', 'efekt/moon_glow.webp', 'efekt/sparkle.webp', 'efekt/dot.webp', 'efekt/puff.webp', 'efekt/cork.webp',
      'efekt/pop1.webp', 'efekt/pop2.webp', 'efekt/fly1.webp', 'efekt/fly2.webp'];
    for (const c of ['x', 'dot', 0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) dosyalar.push('glif/g_' + c + '.webp');
    for (const id of SEMBOLLER) dosyalar.push('semboller/' + id + '.webp');
    for (const p of Object.values(P.semboller)) for (const q of p.parts) if (q.tex) dosyalar.push(q.tex + '.webp');
    for (const p of P.maskot.parts) if (p.tex) dosyalar.push(p.tex + '.webp');
    SO.dokular = await S.doku.yukle({ taban: 'assets/art/', dosyalar: [...new Set(dosyalar)] });
    ilerleme(0.55);
    const [sem, mk] = await Promise.all([Promise.all(SEMBOLLER.map(id => oku('assets/semboller/' + id + '.json'))), oku('assets/maskot.json')]);
    SEMBOLLER.forEach((id, i) => { tanimlar[id] = sem[i]; S.Sembol.tanimla(id, sem[i]); });
    ilerleme(0.75);
    glifKur();
    S.Efekt.dokuKoy('para', S.doku.al('cork'));
    arkaKur(); kompKur(); tahtaKur(); olcerKur(); maskotKur(mk); logoKur(); bostaSira();
    S.dinle('fit', diz); diz();
    S.every((dt, t) => yasa(t / 1000), { ambient: true });
    if (o.host && o.host.addEventListener) o.host.addEventListener('pointerdown', dokunus);
    S.test.kaydet('oyun', () => ({ bonus: durum.bonus, palet: durum.palet, turbo: durum.turbo, mesgul: durum.mesgul, port: durum.port, rows: durum.rows, pressure: durum.pressure,
      proof: proofOf(durum.pressure), heat: durum.heat, sayac: SO.sayac, maskot: maskot ? maskot.durum : null, kutlama: !!kutlama, kutu: kutu(), logo: logoKutu(), kral: maskotKutu() }));
    ilerleme(1); SO.hazir = true;
    girisYukle();
  }

  // painted digits come from the Buns kit atlas (glif/0-9, x, dot); the comma and plus are drawn here in the same look
  function glifKur() {
    const t0 = S.doku.al('g_0'), H = Math.max(32, t0.height || 128), PX = root.PIXI;
    const yap = (ad, w, ciz) => { const c = root.document.createElement('canvas'); c.width = Math.round(w * H); c.height = H; const g = c.getContext('2d');
      g.lineJoin = 'round'; g.lineCap = 'round'; ciz(g, c.width, H); S.doku.koy(ad, PX.Texture.from(c)); };
    const boya = (g, yol, lw) => { g.strokeStyle = '#140d08'; g.lineWidth = lw; yol(); g.stroke(); g.fillStyle = '#fff1d2'; yol(); g.fill(); };
    yap('g_comma', 0.34, (g, w, h) => boya(g, () => { g.beginPath(); g.moveTo(w / 2 - h * 0.09, h * 0.7); g.lineTo(w / 2 + h * 0.1, h * 0.7); g.lineTo(w / 2 - h * 0.03, h * 0.95); g.closePath(); }, h * 0.07));
    yap('g_plus', 0.6, (g, w, h) => boya(g, () => { const a = h * 0.07, b = h * 0.22, cx = w / 2, cy = h * 0.52; g.beginPath(); g.rect(cx - a, cy - b, 2 * a, 2 * b); g.rect(cx - b, cy - a, 2 * b, 2 * a); }, h * 0.06));
  }
  const sayiYap = (yuk, bicim) => S.Efekt.sayi(GLIF, Object.assign({ yukseklik: yuk, aralik: -0.04, hizala: 0.5 }, bicim ? { bicim } : {}));

  // ---- background: the moonlit bayou plate (far), cypress trees swaying at both edges with their moss, slow cloud streaks, the
  // moon's halo breathing, a rowboat with its lantern drifting by now and then, a bullfrog on a lily pad, fireflies everywhere.
  // BIG, SLOW, READABLE motion (ORTAK-2aralik §2.5): the trees sway 6-8 s, the clouds cross in ~40 s, the fireflies wander.
  function arkaKur() {
    const PX = root.PIXI, K = S.katman.arka, Ef = S.Efekt;
    arka = { kap: new PX.Container(), uzak: new PX.Container(), orta: new PX.Container(), yakin: new PX.Container(), bulut: [], agac: [], sinek: [] };
    arka.bg = new PX.Sprite(S.doku.al(PALET.base)); arka.uzak.addChild(arka.bg);
    arka.ay = new PX.Sprite(S.doku.al('moon_glow')); arka.ay.anchor.set(0.5); arka.ay.blendMode = 'add'; arka.ay.alpha = 0.5; arka.uzak.addChild(arka.ay);
    for (const n of ['cloudB', 'cloudA', 'cloudC']) { const c = new PX.Sprite(S.doku.al(n)); c.anchor.set(0.5); c.alpha = 0.55; c.__f = arka.bulut.length / 3; arka.uzak.addChild(c); arka.bulut.push(c); }
    // moonlight haze: two big pale pools drifting across the sky above the still (big, slow; the idle sky never freezes)
    arka.pus = [0, 1].map(i => { const h = new PX.Sprite(S.doku.al('glow')); h.anchor.set(0.5); h.blendMode = 'add'; h.tint = i ? 0xbff5e0 : 0xe6ffd0; h.alpha = 0.3; arka.uzak.addChild(h); return h; });
    arka.kap.addChild(arka.uzak, arka.orta, arka.yakin); K.addChild(arka.kap);
    for (const [n, yon] of [['cypressA', -1], ['cypressB', 1]]) {
      const a = new PX.Container(), t = new PX.Sprite(S.doku.al(n)); t.anchor.set(0.5, 1); a.addChild(t); a.__t = t; a.__yon = yon; a.__p = yon < 0 ? 7.2 : 6.1; a.__f = yon < 0 ? 0 : 1.9;
      const m = new PX.Sprite(S.doku.al(yon < 0 ? 'mossA' : 'mossB')); m.anchor.set(0.5, 0); a.addChild(m); a.__m = m;
      arka.orta.addChild(a); arka.agac.push(a);
    }
    arka.tekne = new PX.Sprite(S.doku.al('boat')); arka.tekne.anchor.set(0.5, 1); arka.tekne.visible = false; arka.yakin.addChild(arka.tekne);
    arka.fener = new PX.Sprite(S.doku.al('glow')); arka.fener.anchor.set(0.5); arka.fener.blendMode = 'add'; arka.fener.tint = 0xffd27a; arka.fener.visible = false; arka.yakin.addChild(arka.fener);
    arka.lily = new PX.Sprite(S.doku.al('lilies')); arka.lily.anchor.set(0.5, 1); arka.yakin.addChild(arka.lily);
    arka.kurbaga = new PX.Sprite(S.doku.al('frog')); arka.kurbaga.anchor.set(0.5, 1); arka.yakin.addChild(arka.kurbaga);
    arka.bud = new PX.Sprite(S.doku.al('bud')); arka.bud.anchor.set(0.5, 1); arka.yakin.addChild(arka.bud);
    // fireflies: a glow and a dot each, wandering on Lissajous paths (ambient clock), blinking out of phase
    arka.sinekKap = new PX.Container(); arka.kap.addChild(arka.sinekKap);
    for (let i = 0; i < 22; i++) { const s = new PX.Container(), g = new PX.Sprite(S.doku.al('glow_green')), d = new PX.Sprite(S.doku.al('dot')); g.anchor.set(0.5); d.anchor.set(0.5); g.blendMode = 'add'; g.tint = 0xd8ff70; d.tint = 0xfbff9a;
      s.addChild(g, d); s.__g = g; s.__d = d; s.__u = Math.random(); s.__v = Math.random(); s.__a = 0.6 + Math.random() * 0.8; s.__b = 0.5 + Math.random() * 0.9; s.__f = Math.random() * 10; s.__p = 2 + Math.random() * 2.5; arka.sinekKap.addChild(s); arka.sinek.push(s); }
    // the mood (Mystery purple, the bonus colours) tints the background only: the board, the alligator and the gauge keep their light
    arka.ruh = Ef.renkKatmani({ katman: arka.kap });
    arka.paralaks = Ef.ortam.paralaks([{ view: arka.uzak, derinlik: 0.25 }, { view: arka.orta, derinlik: 0.55 }, { view: arka.yakin, derinlik: 1 }, { view: arka.sinekKap, derinlik: 0.8 }], { genlik: [34, 8], periyot: 22 });
    arka.yasam = Ef.ortam.yasam({ aralik: [7, 13], ilk: 4, olaylar: [{ agirlik: 2, yap: tekneGec }, { agirlik: 2, yap: kurbagaVrak }] });
  }
  // the boat drifts across behind the still with its lantern glowing (10 s crossing)
  function tekneGec() {
    if (!arka || arka.tekne.visible || !arka.g) return; SO.sayac.tekne++;
    const g = arka.g, t = arka.tekne, yon = Math.random() < 0.5 ? 1 : -1, z = arka.z, y = arka.suY;
    t.visible = arka.fener.visible = true; t.scale.set(-yon * 0.34 * z, 0.34 * z);
    const x0 = yon > 0 ? g.x - 220 * z : g.x + g.w + 220 * z, x1 = yon > 0 ? g.x + g.w + 220 * z : g.x - 220 * z;
    S.tween(11, (e, u) => { if (t.destroyed) return; t.position.set(x0 + (x1 - x0) * u, y + 3 * Math.sin(u * 30)); t.rotation = 0.025 * Math.sin(u * 22);
      const lx = t.x - yon * 150 * z, ly = t.y - 230 * 0.34 * z * 0.92; arka.fener.position.set(lx + yon * 0 , ly); arka.fener.scale.set(0.7 * z * (1 + 0.08 * Math.sin(u * 60))); }, S.ease.lin, { ambient: true })
      .then(() => { t.visible = false; arka.fener.visible = false; });
  }
  // the bullfrog puffs up and croaks (a squash, a puff of steam from its throat)
  function kurbagaVrak() {
    if (!arka || !arka.kurbaga.visible) return; SO.sayac.kurbaga++;
    const f = arka.kurbaga, k0 = f.__k || 0.3;
    if (!(durum.mesgul && st && st.faz === 'reveal')) cal('frog_croak', { vol: 0.35 });
    S.tween(0.7, (e, u) => { const a = Math.sin(Math.min(1, u * 2) * Math.PI); f.scale.set(k0 * (1 + 0.14 * a), k0 * (1 - 0.09 * a)); f.y = f.__y - 18 * k0 * Math.sin(u * Math.PI) * (u > 0.5 ? 1 : 0); }, S.ease.lin, { ambient: true })
      .then(() => { f.scale.set(k0); f.y = f.__y; });
  }
  function arkaYasa(t) {
    if (!arka.g) return;
    const g = arka.g, z = arka.z;
    arka.ay.alpha = 0.42 + 0.1 * Math.sin(t * 2 * Math.PI / 6.5); arka.ay.scale.set(arka.ayK * (1 + 0.03 * Math.sin(t * 2 * Math.PI / 6.5)));
    arka.pus.forEach((h, i) => { h.position.set(g.x + g.w * (0.5 + 0.42 * Math.sin(t * 2 * Math.PI / (9.5 + 2.3 * i) + i * 2.6)), g.y + g.h * (0.14 + 0.1 * i + 0.06 * Math.sin(t * 2 * Math.PI / (6.2 + i) + i)));
      h.width = h.height = g.w * (0.42 + 0.08 * i) * (1 + 0.08 * Math.sin(t * 2 * Math.PI / 4.3 + i)); });
    arka.bulut.forEach((c, i) => { const per = 46 + i * 9, u = ((t / per) + c.__f) % 1; c.position.set(g.x - 200 * z + (g.w + 400 * z) * u, g.y + g.h * (0.1 + 0.07 * i)); c.scale.set(z * (0.7 + 0.2 * i)); });
    for (const a of arka.agac) { a.rotation = a.__yon * 0.022 * Math.sin(t * 2 * Math.PI / a.__p + a.__f); a.__m.rotation = -a.rotation * 1.6 + 0.05 * Math.sin(t * 2 * Math.PI / (a.__p * 0.7) + a.__f); }
    for (const s of arka.sinek) {
      const x = g.x + g.w * (0.5 + 0.48 * Math.sin(t * 0.07 * s.__a + s.__u * 6.28)), y = g.y + g.h * (0.42 + 0.36 * Math.sin(t * 0.09 * s.__b + s.__v * 6.28));
      s.position.set(x, y); const b = Math.max(0, Math.sin((t + s.__f) * 2 * Math.PI / s.__p)); s.__g.alpha = 0.15 + 0.55 * b; s.__d.alpha = 0.35 + 0.65 * b;
      s.__g.scale.set(0.55 * z * (0.8 + 0.4 * b)); s.__d.scale.set(0.16 * z);
    }
    if (arka.lily.visible) { arka.lily.rotation = 0.03 * Math.sin(t * 1.1); arka.bud.rotation = 0.05 * Math.sin(t * 1.4 + 1); }
  }
  // the plates cover the visible area; trees at the edges, the water line low, the frog on its lily pad at the left foot
  function arkaCiz() {
    const g = S.yerlesim.gorunen, bt = arka.bg.texture, W = bt.width, H = bt.height;
    const k = Math.max(g.w / W, g.h / H) * 1.06;
    arka.bg.scale.set(k); arka.bg.position.set(g.x + (g.w - W * k) / 2, g.y + (g.h - H * k) / 2);
    arka.ayK = k * 2.2; arka.ay.position.set(arka.bg.x + W * k * 0.16, arka.bg.y + H * k * 0.22);
    const z = Math.min(g.w / 1280, g.h / 720) * (durum.port ? 1.5 : 1); arka.z = z; arka.g = g;
    const fb = SO.serbest && SO.serbest.h > 0 ? Math.min(g.y + g.h, SO.serbest.y + SO.serbest.h) : g.y + g.h;
    arka.suY = Math.min(fb - 6 * z, arka.bg.y + H * k * 0.84);
    const [a, b] = arka.agac;
    a.__t.scale.set(0.9 * z); a.position.set(g.x + 40 * z, Math.min(g.y + g.h, fb + 60 * z)); a.__m.scale.set(0.8 * z); a.__m.position.set(90 * z, -560 * z);
    b.__t.scale.set(0.9 * z); b.position.set(g.x + g.w - 40 * z, Math.min(g.y + g.h, fb + 60 * z)); b.__m.scale.set(0.8 * z); b.__m.position.set(-100 * z, -520 * z);
    const lk = 0.3 * z; arka.lily.scale.set(lk); arka.lily.position.set(g.x + g.w * (durum.port ? 0.2 : 0.12), fb - 2);
    arka.kurbaga.__k = 0.3 * z; arka.kurbaga.scale.set(arka.kurbaga.__k); arka.kurbaga.__y = fb - 22 * z; arka.kurbaga.position.set(arka.lily.x + 6 * z, arka.kurbaga.__y);
    arka.bud.scale.set(lk); arka.bud.position.set(arka.lily.x + 95 * z, fb - 4);
    const yatay = !durum.port; arka.lily.visible = arka.kurbaga.visible = arka.bud.visible = yatay;
  }
  function ruhRenk(renk, guc, vinyet, sure) { if (!arka || !arka.ruh) return; arka.ruh.gec(renk, guc, sure); arka.ruh.vinyet(vinyet, sure); }
  function ruhSifirla(sure) { if (arka && arka.ruh) arka.ruh.sifirla(sure); }
  function paletKur(p) { durum.palet = p; arka.bg.texture = S.doku.al(PALET[p] || PALET.base); arkaCiz(); }

  // ---- the composition: amber window floor, the three boards, the lid (masked to the window), the copper still frame on top,
  // the valve wheel on the still's right side, the alligator (the frame goes BETWEEN his parts), the gauge and its number plate,
  // the thermometer (Heat bonuses), the logo
  function kompKur() {
    const PX = root.PIXI; komp = new PX.Container(); komp.label = 'komp'; S.katman.tahta.addChild(komp);
    const pen = komp.pen = new PX.Container(); pen.label = 'pen'; komp.penMaske = new PX.Graphics(); komp.addChild(komp.penMaske, pen); pen.mask = komp.penMaske;
    komp.zemin = new PX.Sprite(S.doku.al('zemin')); komp.zemin.position.set(HOLE.x - 2, HOLE.y - 2); komp.zemin.width = HOLE.w + 4; komp.zemin.height = HOLE.h + 4; pen.addChild(komp.zemin);
    // column seams: thin dark copper lines (the board's grid reads at a glance)
    const ciz = new PX.Graphics(); for (let c = 1; c < COLS; c++) ciz.moveTo(GRID.x + c * CELL, HOLE.y).lineTo(GRID.x + c * CELL, HOLE.y + HOLE.h).stroke({ width: 2, color: 0x5a2e10, alpha: 0.35 });
    pen.addChild(ciz);
    // a slow sheen of moonlight crosses the glass (big, slow, ambient); masked to the window
    komp.parlak = new PX.Sprite(S.Efekt.doku('bant') || S.Efekt.doku('yumusak')); komp.parlak.anchor.set(0.5); komp.parlak.blendMode = 'add'; komp.parlak.tint = 0xfff0c0; komp.parlak.alpha = 0.1;
    komp.parlak.width = 160; komp.parlak.height = HOLE.h * 1.6; komp.parlak.rotation = 0.32;
    const pm = new PX.Graphics().rect(HOLE.x, HOLE.y, HOLE.w, HOLE.h).fill(0xffffff); pen.addChild(pm, komp.parlak); komp.parlak.mask = pm;
    // the fire under the still shows through the amber glass: two warm pools wander behind the symbols (only the glass between them lights)
    { const fm = new PX.Graphics().rect(HOLE.x, HOLE.y, HOLE.w, HOLE.h).fill(0xffffff), fk = new PX.Container(); fk.mask = fm; pen.addChild(fm, fk);
      komp.ates = [0xffa040, 0xffd070, 0xffb860].map((tn, i) => { const g = new PX.Sprite(S.doku.al('glow')); g.anchor.set(0.5); g.blendMode = 'add'; g.tint = tn; g.alpha = i === 2 ? 0.42 : 0.5; g.width = g.height = HOLE.w * [0.8, 0.65, 0.6][i]; fk.addChild(g); return g; }); }
    komp.tahtaKap = new PX.Container(); pen.addChild(komp.tahtaKap);
    // the lid: a riveted copper plate whose hinge bar rides on the top of the open rows; masked to the window, so above the
    // window it slides up behind the still's header
    kapak = { kap: new PX.Container(), spr: new PX.Sprite(S.doku.al('kapak')), y: 0 };
    kapak.spr.anchor.set(0.5, 0.97); kapak.spr.width = HOLE.w + 14; kapak.spr.scale.y = kapak.spr.scale.x;
    kapak.kap.addChild(kapak.spr); pen.addChild(kapak.kap);
    // firelight on the riveted lid too (masked to the plate art; it follows the plate up and down)
    kapak.ym = new PX.Sprite(S.doku.al('kapak')); kapak.ym.anchor.set(0.5, 0.97); kapak.isikKap = new PX.Container(); kapak.isikKap.mask = kapak.ym; kapak.kap.addChild(kapak.ym, kapak.isikKap);
    kapak.isik = [0xffb466, 0xffd896].map((tn, i) => { const g = new PX.Sprite(S.doku.al('glow')); g.anchor.set(0.5); g.blendMode = 'add'; g.tint = tn; g.alpha = 0.34; g.width = g.height = HOLE.w * (0.55 - 0.1 * i); kapak.isikKap.addChild(g); return g; });
    cerceve = new PX.Container(); cerceve.label = 'cerceve';
    const cs = new PX.Container(); cs.scale.set(BK); cerceve.addChild(cs); cerceve.__s = cs;
    { const ym = new PX.Sprite(); cerceve.__ym = ym; const yk = new PX.Container(); cerceve.addChild(ym, yk); yk.mask = ym;
      cerceve.__isik = [0xffb466, 0xffe0a8, 0xff9a52, 0xffd08a, 0xffb070, 0xffb070, 0xffc47e, 0xffd08a].map((tn, i) => { const g = new PX.Sprite(S.doku.al('glow')); g.anchor.set(0.5); g.blendMode = 'add'; g.tint = tn; g.alpha = [0.34, 0.26, 0.3, 0.32, 0.32, 0.32, 0.3, 0.3][i]; g.width = g.height = 680 * [0.7, 0.55, 0.6, 0.5, 0.45, 0.45, 0.45, 0.45][i]; yk.addChild(g); return g; }); }
    komp.maskotKap = new PX.Container(); komp.addChild(komp.maskotKap);
    komp.buhar = new PX.Container(); komp.addChild(komp.buhar);
    komp.olcerKap = new PX.Container(); komp.addChild(komp.olcerKap);
    komp.logoKap = new PX.Container(); komp.addChild(komp.logoKap);
    kapakKoy(6, false);
  }
  const kapakY = rows => GRID.y + ust(rows) * CELL + 3;            // the hinge bar's line for a window open by `rows` (pen units)
  // the window open by `rows` (a fraction while it zooms): the pen's zoom, the still's frame and its hole, the lid on the top edge.
  // The lid moves with the window: a lift (rows grow) zooms the board out while the lid pops off the top and settles back.
  function kapakKoy(rows, anim) {
    const r0 = lay ? lay.r : rows;
    if (!anim) { pencereKur(rows); return Promise.resolve(); }
    SO.sayac.kapak++;
    if (r0 === rows) { pencereKur(rows); return Promise.resolve(); }
    if (rows > r0) kapakFirla();
    const sure = turboMu() ? 0.3 : 0.5;
    return S.tween(sure, (e) => pencereKur(r0 + (rows - r0) * e), S.ease.out).then(() => pencereKur(rows));
  }
  function pencereHesap(r) {
    const K = durum.port ? KUTU.port : KUTU.land, vh = r * CELL + LSW + 6;
    const z = Math.min((K.fw - KEN.yat) / HOLE.w, (K.fh - KEN.dik) / vh);
    const hw = HOLE.w * z, hh = vh * z, fw = hw + KEN.yat, fh = hh + KEN.dik;
    const fr = { x: K.cx - fw / 2, y: K.alt - fh, w: fw, h: fh }, hole = { x: fr.x + CT.L * BK, y: fr.y + CT.T * BK, w: hw, h: hh };
    return { r, z, fr, hole, pen: { x: hole.x - HOLE.x * z, y: hole.y - (ust(r) * CELL - LSW) * z } };
  }
  function pencereKur(r) {
    if (!komp || !komp.pen || !kapak) return;
    const L = lay = pencereHesap(r), pen = komp.pen;
    pen.scale.set(L.z); pen.position.set(L.pen.x, L.pen.y);
    komp.penMaske.clear().rect(L.hole.x - 1, L.hole.y - 1, L.hole.w + 2, L.hole.h + 2).fill(0xffffff);
    kapak.y = kapakY(r); kapak.spr.position.set(GRID.x + GRID.w / 2, kapak.y);
    cerceveCiz(L.fr.w, L.fr.h);
    if (maskot) maskotYer();
    if (vana && kralCapa) vanaYer();
    if (olcer) olcerYer();
    if (logo) logoYer();
  }
  // the still drawn around a window of any size: the top (shoulders, pipe, valve stub, the brass porthole in the middle) and the
  // bottom keep their art, the riveted bands between them repeat whole rivet periods (texture px: top [0, 572), stave [572, 647),
  // bottom [647, 989); rivets every ~73-78 px)
  const dilimler = {};
  function dilim(x, y, w, h) {
    const k = x + ',' + y + ',' + w + ',' + h; if (dilimler[k]) return dilimler[k];
    const PX = root.PIXI, t = S.doku.al('cerceve_k'), sx = t.width / CT.W, sy = t.height / CT.H;
    return (dilimler[k] = new PX.Texture({ source: t.source, frame: new PX.Rectangle(x * sx, y * sy, w * sx, h * sy) }));
  }
  function cerceveCiz(w, h) {
    const g = cerceve.__s, PX = root.PIXI;
    if (cerceve.__wh && Math.abs(cerceve.__wh[0] - w) < 0.05 && Math.abs(cerceve.__wh[1] - h) < 0.05) return;
    cerceve.__wh = [w, h];
    const W = w / BK, H = h / BK; let i = 0;
    const parca = (sx, sy, sw, sh, dx, dy, dw, dh) => { let sp = g.children[i++]; if (!sp) { sp = new PX.Sprite(); g.addChild(sp); } sp.visible = true; sp.texture = dilim(sx, sy, sw, sh); sp.position.set(dx, dy); sp.width = dw; sp.height = dh; };
    const yatay = (sx, sy, sw, sh, x0, x1, dy) => { const n = Math.max(1, Math.round((x1 - x0) / sw)), k = (x1 - x0) / n; for (let j = 0; j < n; j++) parca(sx, sy, sw, sh, x0 + j * k, dy, k + 0.8, sh); };
    // top: shoulders + pipe (left), valve stub (right), the porthole in the middle, riveted band between them
    const mx = W / 2 - 161;
    yatay(277, 0, 73, 572, 277, mx, 0); yatay(672, 0, 78, 572, mx + 322, W - 274, 0);
    parca(0, 0, 277, 572, 0, 0, 277, 572); parca(750, 0, 274, 572, W - 274, 0, 274, 572); parca(350, 0, 322, 572, mx, 0, 322, 572);
    // the staves: one rivet period repeated down both sides
    const y0 = 572, y1 = H - 342, n = Math.max(1, Math.round((y1 - y0) / 75)), k = (y1 - y0) / n;
    for (let j = 0; j < n; j++) { parca(0, 572, 240, 75, 0, y0 + j * k, 240, k + 0.8); parca(784, 572, 240, 75, W - 240, y0 + j * k, 240, k + 0.8); }
    // bottom: the rounded corners, the riveted band between them
    yatay(246, 647, 76, 342, 246, W - 246, H - 342);
    parca(0, 647, 246, 342, 0, H - 342, 246, 342); parca(778, 647, 246, 342, W - 246, H - 342, 246, 342);
    for (; i < g.children.length; i++) g.children[i].visible = false;
    // the firelight on the copper is masked by a picture of the frame (rebuilt when the size changes)
    try {
      const rt = S.app.renderer.generateTexture({ target: g, resolution: 0.4 }), eski = cerceve.__rt;
      cerceve.__rt = rt; cerceve.__ym.texture = rt; cerceve.__ym.position.set(0, 0); cerceve.__ym.width = w; cerceve.__ym.height = h;
      if (eski) eski.destroy(true);
    } catch (e) { cerceve.__ym.visible = false; }
  }
  // the lid pops off the top of the window and drops back onto it (a copy flies in front of the still; the real one hides meanwhile)
  function kapakFirla() {
    if ((st && st.gec) || !lay) return;
    const PX = root.PIXI, L = lay, s = new PX.Sprite(S.doku.al('kapak')); s.anchor.set(0.5, 0.97);
    s.width = (HOLE.w + 14) * L.z; s.scale.y = s.scale.x; komp.buhar.addChild(s);
    const p0 = penK(GRID.x + GRID.w / 2, kapakY(L.r)), yuk = s.height * 0.9; s.position.set(p0.x, p0.y);
    kapak.kap.visible = false;
    const sure = turboMu() ? 0.32 : 0.55;
    S.tween(sure, (e, u) => { if (s.destroyed) return; const L2 = lay, q = penK(GRID.x + GRID.w / 2, kapakY(L2.r)), a = Math.sin(u * Math.PI);
      s.position.set(q.x, q.y - yuk * a); s.rotation = -0.16 * a * (1 - u); s.width = (HOLE.w + 14) * L2.z; s.scale.y = s.scale.x; }, S.ease.lin)
      .then(() => { kapak.kap.visible = true; if (!s.destroyed) s.destroy(); });
  }
  // steam jets out of both ends of the lid (cartoon puffs: grow, rise, fade)
  function buharFis(y, guc) {
    if (st && st.gec) return; const PX = root.PIXI;
    for (const yon of [-1, 1]) for (let i = 0; i < 3 * (guc || 1); i++) {
      const p = new PX.Sprite(S.doku.al(i % 2 ? 'puff' : 'cloudB')); p.anchor.set(0.5); komp.buhar.addChild(p);
      const q = penK(HOLE.x + HOLE.w / 2 + yon * (HOLE.w / 2 + 4), y), x0 = q.x, k0 = 0.16 + 0.05 * i, dx = yon * (40 + 45 * i), dy = -30 - 25 * i, d = 0.04 * i;
      const yk = q.y; p.position.set(x0, yk); p.scale.set(0); p.alpha = 0;
      S.tween(0.75 + 0.1 * i, (e, u) => { if (p.destroyed) return; const v = Math.max(0, u - d); p.position.set(x0 + dx * S.ease.out(v), yk + dy * v); p.scale.set(k0 * (0.4 + 1.1 * S.ease.out(v))); p.alpha = v <= 0 ? 0 : (v < 0.2 ? v * 5 : 1 - (v - 0.2) / 0.8); }, S.ease.lin).then(() => p.destroy());
    }
  }
  // the still swells and settles (a boil with a full window: the copper bulges, the board itself never scales)
  function cerceveFokur(guc) {
    const s = cerceve.__s, k = guc || 1, w = lay.fr.w, h = lay.fr.h; SO.sayac.kaynama++;
    S.tween(0.5, (e, u) => { const a = Math.sin(u * Math.PI) * (1 - u * 0.4) * 0.035 * k; s.scale.set(BK * (1 + a), BK * (1 + a * 0.7)); s.position.set(-w * a / 2, -h * a * 0.7); }, S.ease.lin)
      .then(() => { s.scale.set(BK); s.position.set(0, 0); });
  }

  // ---- the boards: three Sahne.Tahta (6, 7, 8 rows) in one window, bottom-aligned; the open one is shown. Idle life is the
  // stage's queue (one random symbol every 0.16 s plays its idle once)
  function sembolYap(id) {
    if (id === '_') return bosAktor();
    const a = S.Sembol.olustur(id); a.__id = id; a.on('fx', ev => sembolFx(a, ev)); return a;
  }
  function bosAktor() { const v = new root.PIXI.Container(); return { view: v, __id: '_', boyut() {}, oyna: () => Promise.resolve(false), dur() {}, sifirla() {}, yokEt() { v.destroy(); }, klipVar: () => false }; }
  function tahtaKur() {
    for (const rows of [6, 7, 8]) {
      const t = S.Tahta.olustur({ cols: COLS, rows, cell: [CELL, CELL], gap: 0, mod: 'dusme', sembolYap, bosta: true, havuz: 12,
        karartRenk: 0xa6a6ae, maskePay: 2,
        etiketYap: (metin, k) => { const n = sayiYap(Math.round(k.ch * 0.34)); n.kur(metin); return n.view; } });
      t.view.position.set(GRID.x + GRID.w / 2, GRID.y + ust(rows) * CELL + rows * CELL / 2); t.view.visible = false; komp.tahtaKap.addChild(t.view);
      t.__R = rows; tahtalar[rows] = t;
    }
    tahta = tahtalar[6]; tahta.view.visible = true; durum.rows = 6;
    tahta.koy(ilkTahta());
  }
  // show the board of `rows` rows with `board` on it (no animation); the others are hidden and emptied
  // a hidden board keeps its actors, so their idle loops are stopped (they would stay awake off screen)
  function uyut(t) { for (let c = 0; c < COLS; c++) for (let r = 0; r < (t.__R || 0); r++) { const a = t.aktor(c, r); if (a && a.dur) a.dur(); } }
  function tahtaSec(rows, board) {
    const t = tahtalar[rows]; if (!t) return tahta;
    if (t !== tahta) { tahta.kazancTemizle && tahta.kazancTemizle(true); uyut(tahta); tahta.view.visible = false; t.view.visible = true; tahta = t; }
    durum.rows = rows; if (board) tahta.koy(board);
    return tahta;
  }
  const ilkTahta = () => { try { const pk = root.OYUN_PAKET; const id = pk && pk.modes && pk.modes.base ? pk.modes.base[3] : 1; const b = E.playRound('base', id).events.find(e => e.type === 'reveal').board; return kopya(b).map(c => c.slice(-6)); } catch (e) { return Array.from({ length: COLS }, (_, c) => Array.from({ length: 6 }, (_, r) => E.REG[(c * 3 + r) % E.REG.length])); } };
  function bostaSira() {
    let son = 0, sira = [];
    S.every((dt, t) => {
      if (!tahta || durum.mesgul || tahta.mesgul || t - son < 160) return; son = t;
      const R = durum.rows;
      if (!sira.length || sira.R !== R) { sira = Array.from({ length: COLS * R }, (_, i) => i); for (let i = sira.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [sira[i], sira[j]] = [sira[j], sira[i]]; } sira.R = R; }
      const n = sira.pop(), c = Math.floor(n / R), r = n % R, a = tahta.aktor(c, r);
      if (a && a.klipVar && a.klipVar('idle') && !a.klip) { a.oyna('idle'); SO.sayac.bosta++; }
    }, { ambient: true });
  }

  // ---- symbol clip hooks: sounds once per cluster / column, particles at the clip's own frame
  function sembolFx(a, ev) {
    const d = ev.data || {};
    if (ev.name === 'ses') { sembolSes(a, d.ad); return; }
    if (st && st.gec) return;
    const p = efekteGore(a.view, (a.nokta && a.nokta(d.part || '$root', d.x || 0, d.y || 0)) || { x: 0, y: 0 }), k = olcek(), L = S.katman.efekt;
    switch (ev.name) {
      case 'kivilcim': S.Efekt.patlat('kivilcim', p.x, p.y, { adet: d.adet || 6, katman: L, renk: [0xffffff, IZ[a.__id] || 0xffe08a], olcek: [0.22 * k, 0.45 * k] }); break;
      case 'buhar': S.Efekt.patlat('kivilcim', p.x, p.y, { adet: d.adet || 4, doku: 'puff', yon: -90, yayilim: 50, yercekimi: -120, katman: L, olcek: [0.06 * k, 0.12 * k], harman: 'normal', renk: 0xffffff }); break;
      case 'sinek': S.Efekt.patlat('kivilcim', p.x, p.y, { adet: d.adet || 5, doku: 'fly1', yon: -90, yayilim: 120, yercekimi: -60, katman: L, olcek: [0.06 * k, 0.1 * k], harman: 'normal', renk: 0xffffff }); break;
      case 'misir': S.Efekt.patlat('kivilcim', p.x, p.y, { adet: d.adet || 5, doku: 'pop1', yon: -90, yayilim: 90, yercekimi: 900, katman: L, olcek: [0.07 * k, 0.12 * k], harman: 'normal', renk: 0xffffff }); break;
      case 'halka': S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 40 * k, renk: IZ[a.__id] || 0xffffff, sure: 0.4, katman: L }); break;
    }
  }
  // sound rule 28 (ses-cakisma): one name starts at most twice in 100 ms and plays at most 3 copies at once; the seven columns
  // land ~40 ms apart, so a column / landing sound waits 110 ms after its last start (the rest land silently)
  const sonSes = {};
  function sesAralik(ad, ms) { const t = S.saat.ambient; if (sonSes[ad] != null && t - sonSes[ad] >= 0 && t - sonSes[ad] < ms) return false; sonSes[ad] = t; return true; }
  function aktorHucre(a) { for (let c = 0; c < COLS; c++) for (let r = 0; r < durum.rows; r++) if (tahta.aktor(c, r) === a) return [c, r]; return null; }
  function sembolSes(a, ad) {
    if (!st || st.gec || !ad) return;
    if (ad === 'land_high') { const h = aktorHucre(a); if (!h || st.landKolon.has(h[0])) return; st.landKolon.add(h[0]); if (sesAralik('land_high', 110)) cal('land_high', { vol: 0.7 }); return; }
    if (ad === 'scatter_land') { if (st.faz !== 'reveal' || st.sacilan.has(a)) return; st.sacilan.add(a); const n = st.sacilan.size; cal('scatter_land_' + Math.min(n, 3), n > 3 ? { semis: (n - 3) * 2 } : {}); if (n >= 2) mT('anticipate'); return; }
    if (ad === 'bonus_trigger') { if (st.tetikSes) return; st.tetikSes = true; cal('bonus_trigger'); return; }
    const k = st.kumeSes && st.kumeSes.get(a); if (!k || k.calan.has(ad)) return; k.calan.add(ad);
    if (ad === 'win_low') { const n = k.n; cal(n >= 10 ? 'win_low_3' : n >= 7 ? 'win_low_2' : 'win_low_1'); }
    else cal(ad, { vol: ad === 'win_wild' ? 0.8 : 1 });
  }

  // ---- the pressure gauge (left of the still): brass bezel + dial, the red needle on the ladder, the brass number plate under it
  // with the painted multiplier; the thermometer (Heat) beside it in Bayou Proof and Hundred Proof
  function olcerKur() {
    const PX = root.PIXI;
    olcer = { kap: new PX.Container(), yuz: new PX.Sprite(S.doku.al('face')), ibre: new PX.Sprite(S.doku.al('needle')), plaka: new PX.Container(), aci: ACI0, hedef: ACI0, hiz: 0, titre: 0, sayi: null };
    olcer.yuz.anchor.set(227 / 455, 227 / 540);   // the ring's centre (bezel hole measured in art/build.py)
    olcer.ibre.anchor.set(0.5, 0.93);
    olcer.parla = new PX.Sprite(S.doku.al('glow')); olcer.parla.anchor.set(0.5); olcer.parla.blendMode = 'add'; olcer.parla.tint = 0xff5a2a; olcer.parla.alpha = 0;
    olcer.cam = new PX.Container(); olcer.camMaske = new PX.Graphics().circle(0, 0, 150).fill(0xffffff); olcer.cam.mask = olcer.camMaske;
    olcer.parilti = new PX.Sprite(S.doku.al('glow')); olcer.parilti.anchor.set(0.5); olcer.parilti.blendMode = 'add'; olcer.parilti.tint = 0xfff2c8; olcer.parilti.alpha = 0.42; olcer.cam.addChild(olcer.parilti);
    olcer.kap.addChild(olcer.parla, olcer.yuz, olcer.camMaske, olcer.cam, olcer.ibre);
    const pl = new PX.Sprite(S.doku.al('plate')); pl.anchor.set(0.5); olcer.plaka.addChild(pl); olcer.plakaSpr = pl;
    { const pm = new PX.Sprite(S.doku.al('plate')); pm.anchor.set(0.5); const pk = new PX.Container(); pk.mask = pm; olcer.plaka.addChild(pm, pk);
      olcer.plakaIsik = new PX.Sprite(S.doku.al('glow')); olcer.plakaIsik.anchor.set(0.5); olcer.plakaIsik.blendMode = 'add'; olcer.plakaIsik.tint = 0xffe2a0; olcer.plakaIsik.alpha = 0.4;
      olcer.plakaIsik.width = olcer.plakaIsik.height = pl.texture.height * 1.3; pk.addChild(olcer.plakaIsik); }
    olcer.sayi = sayiYap(pl.texture.height * 0.52, v => 'x' + v); olcer.sayi.view.position.set(0, pl.texture.height * 0.04); olcer.plaka.addChild(olcer.sayi.view); olcer.sayi.kur(1);
    olcer.kap.addChild(olcer.plaka);
    komp.olcerKap.addChild(olcer.kap);
    // the thermometer: the mercury is a red column drawn in code inside the empty glass tube, the bulb glows at the bottom
    termo = { kap: new PX.Container(), cam: new PX.Sprite(S.doku.al('thermo')), civa: new PX.Graphics(), sayi: sayiYap(80, v => 'x' + v), deger: 0, gor: 0 };
    termo.cam.anchor.set(0.5, 1); termo.kap.addChild(termo.civa, termo.cam); termo.kap.addChild(termo.sayi.view); termo.sayi.kur(1);
    termo.kap.visible = false; komp.olcerKap.addChild(termo.kap);
    vana = new PX.Sprite(S.doku.al('wheel')); vana.anchor.set(0.5); vana.__aci = 0;
  }
  const ibreAci = p => ACI0 + (ACI1 - ACI0) * Math.min(1, p / (LADDER.length - 1));
  function olcerYer() {
    const port = durum.port, PX = root.PIXI;
    const W = 230, k = W / 455, fr = lay ? lay.fr : { x: 313, y: 4, w: 654, h: 632 };
    olcer.k = k; olcer.yuz.scale.set(k);
    olcer.ibre.scale.set((165 * 0.78 * k) / (olcer.ibre.texture.height * 0.93) * 1);
    olcer.parla.width = olcer.parla.height = 360 * k * 1.3;
    olcer.camMaske.scale.set(k); olcer.parilti.width = olcer.parilti.height = 210 * k;
    const pk = (port ? 170 : 200) / olcer.plakaSpr.texture.width; olcer.plaka.scale.set(pk);
    if (!port) { olcer.kap.position.set(130, 300); olcer.plaka.position.set(0, (540 - 227) * k + 64); }
    else { olcer.kap.position.set(fr.x + 150, fr.y - 195); olcer.plaka.position.set(0, (540 - 227) * k + 44); }
    // the thermometer stands between the gauge and the still (landscape) / right of the gauge (portrait)
    const th = port ? 250 : 300, tk = th / termo.cam.texture.height; termo.k = tk; termo.cam.scale.set(tk);
    if (!port) termo.kap.position.set(fr.x + 8, 560); else termo.kap.position.set(fr.x + 330, fr.y - 14);
    termo.sayi.view.scale.set(port ? 0.36 : 0.4); termo.sayi.view.position.set(0, -th - 26);
    termoCiz();
  }
  // the needle runs to its target on a spring (it overshoots and shivers at every notch)
  function olcerYasa(dt, t) {
    const o = olcer; if (!o) return;
    const f = Math.min(0.05, dt / 1000), kk = 260, dd = 15;
    o.hiz += ((o.hedef - o.aci) * kk - o.hiz * dd) * f; o.aci += o.hiz * f;
    const tit = o.titre > 0 ? Math.sin(t * 70) * 2.2 * o.titre : 0; o.titre = Math.max(0, o.titre - f * 2.5);
    const idle = Math.sin(t * 2 * Math.PI / 1.9) * 0.6 + Math.sin(t * 7.3) * 0.25;      // the needle never quite rests (live pressure)
    o.ibre.rotation = (o.aci + tit + idle) * Math.PI / 180;
    if (o.parilti) { const a = t * 2 * Math.PI / 5.2, r = 78 * (o.k || 0.5); o.parilti.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.8); }
    if (o.plakaIsik) { const w = o.plakaSpr.texture.width; o.plakaIsik.position.set(w * 0.42 * Math.sin(t * 2 * Math.PI / 3.1), o.plakaSpr.texture.height * 0.22 * Math.sin(t * 2 * Math.PI / 1.7)); }
    const sic = Math.min(1, durum.pressure / 12); o.parla.alpha = 0.12 * sic + 0.25 * o.titre + 0.05 * Math.sin(t * 3) * sic;
  }
  function olcerKur0(pressure) { durum.pressure = pressure; olcer.hedef = olcer.aci = ibreAci(pressure); olcer.hiz = 0; olcer.sayi.kur(proofOf(pressure)); plakaSigdir(); }
  function plakaSigdir() { const n = olcer.sayi, w = n.genislik || n.view.width || 1, en = olcer.plakaSpr.texture.width * 0.74; n.view.scale.set(Math.min(1, en / w)); }
  // one notch: the needle jumps, the plate flips to the new multiplier with a punch (bigger from x10 / x100 / x500)
  function ibreCik(pressure, ses) {
    durum.pressure = pressure; SO.sayac.ibre++;
    const m = proofOf(pressure); olcer.hedef = ibreAci(pressure); olcer.hiz += 240; olcer.titre = 1;
    olcer.sayi.kur(m); plakaSigdir();
    const tier = m >= 500 ? 3 : m >= 100 ? 2 : m >= 10 ? 1 : 0, k0 = olcer.plaka.scale.x, buyuk = 1.22 + tier * 0.12;
    S.tween(0.45, (e, u) => { const f = u < 0.3 ? u / 0.3 : 1 - (u - 0.3) / 0.7; const s = 1 + (buyuk - 1) * Math.sin(f * Math.PI / 2); olcer.plaka.scale.set(k0 * s, k0 * (1 + (s - 1) * 0.8)); olcer.plaka.rotation = 0.18 * Math.sin(u * Math.PI * 3) * (1 - u); }, S.ease.lin)
      .then(() => { olcer.plaka.scale.set(k0); olcer.plaka.rotation = 0; });
    const p = efekteGore(olcer.plaka, { x: 0, y: 0 });
    S.Efekt.patlat('kivilcim', p.x, p.y, { adet: 6 + tier * 5, katman: S.katman.efekt, renk: [0xfff2b0, 0xffc21a, 0xff6a2a], olcek: [0.2 * olcek(), 0.42 * olcek()] });
    if (tier >= 1) S.Efekt.sokHalkasi(p.x, p.y, { yaricap: (70 + tier * 40) * olcek(), renk: 0xffa53a, sure: 0.45, katman: S.katman.efekt });
    if (ses !== false) { cal('gauge_tick', { semis: Math.min(12, pressure) }); if (m === 10 || m === 100 || m === 500) cal(m >= 500 ? 'press_hi' : m >= 100 ? 'press_mid' : 'press_lo'); }
  }
  // Heat: the mercury column (0..1 of the tube) and the painted "xN" over the tube
  function termoCiz() {
    if (!termo || !termo.k) return; const g = termo.civa, k = termo.k, H = termo.cam.texture.height * k, W = termo.cam.texture.width * k;
    const alt = -H * 0.14, ustY = -H * 0.9, y = alt + (ustY - alt) * termo.gor;
    g.clear(); g.roundRect(-W * 0.12, y, W * 0.24, alt - y + W * 0.1, W * 0.1).fill(0xe8302a);
    g.circle(0, -H * 0.085, W * 0.3).fill(0xe8302a);
  }
  function termoYaz(heat, anim) {
    if (heat == null) { termo.kap.visible = false; durum.heat = null; return; }
    termo.kap.visible = true; durum.heat = heat; termo.sayi.kur(heat);
    const hedef = Math.min(1, Math.log2(1 + heat) / Math.log2(1 + 60)), g0 = termo.gor;
    if (!anim) { termo.gor = hedef; termoCiz(); return; }
    SO.sayac.isi++;
    S.tween(0.35, (e) => { termo.gor = g0 + (hedef - g0) * e; termoCiz(); }, S.ease.out);
    const k0 = termo.sayi.view.scale.x; S.tween(0.3, (e, u) => termo.sayi.view.scale.set(k0 * (1 + 0.25 * Math.sin(u * Math.PI))), S.ease.lin).then(() => termo.sayi.view.scale.set(k0));
  }

  // =====================================================================================================================
  // 4. the bootlegger alligator: cut-out puppet (game/assets/maskot.json); stands at the still's right side, one claw on the valve
  // wheel, the firefly jar in the other. The still's frame goes between his parts: his body behind, his near arm in front.
  // =====================================================================================================================
  let kralTanim = null, kralKutu = null, kralCapa = null, kralItme = null;
  function maskotKur(def) {
    kralTanim = def;
    maskot = S.Kukla.olustur(def, {}); maskot.boyut(def.size[0] * MASKOT_OLCEK, def.size[1] * MASKOT_OLCEK);
    komp.maskotKap.addChild(maskot.view);
    const b = maskot.view.getLocalBounds(); kralKutu = { x: b.x, y: b.y, w: b.width, h: b.height };
    maskot.araya(cerceve, 2.5);                 // tail, legs behind the still; torso, arms, head in front
    maskot.araya(vana, 3.4);                    // the wheel under the claw's forearm (the claw closes over its rim)
    maskot.on('fx', ev => kralFx(ev));
    try { maskot.view.eventMode = 'static'; maskot.view.cursor = 'pointer'; } catch (e) {}
  }
  const ITME = { react_small: 0.06, tap: 0.06, react_big: 0.07, bonus: 0.06, vana: 0.04 };
  function maskotYer() {
    if (!maskot) return;
    // landscape: he stands on the ground right of the still, feet at the composition's floor; portrait: on the still's header
    const fr = lay.fr;
    if (!durum.port) kralCapa = { x: fr.x + fr.w + 115, y: FIT_L.y + FIT_L.h - 4, amp: 0.006, m: MASKOT_YAT };
    else kralCapa = { x: fr.x + fr.w - 180, y: fr.y + 8, amp: 0.008, m: 1 };
    kralSalla(S.saat.ambient / 1000);
  }
  // the wheel is fixed to the still (frame space): right side (landscape) / the header's right end (portrait)
  function vanaYer() {
    // where his claw closes (offsets from his feet, measured on the 0.36 puppet: landscape claw (-137.8, -335), portrait (88.4, 36)).
    // Landscape: his snout reaches 211 x m left of his feet, so he stands 115 right of the still: the wheel sits on the still's edge
    const m = kralCapa.m, k = (durum.port ? 70 : 86 * m) / vana.texture.width;
    const fx = durum.port ? kralCapa.x + 88.4 : kralCapa.x - 137.8 * m, fy = durum.port ? kralCapa.y + 36 : kralCapa.y - 335 * m;
    vana.__k = k; vana.__fx = fx; vana.__fy = fy; vana.scale.set(k);
  }
  function kralSalla(t) {
    if (!maskot || !kralCapa) return;
    const v = maskot.view, ay = { x: kralKutu.x + kralKutu.w * 0.55, y: kralKutu.y + kralKutu.h };
    let th = kralCapa.amp * (Math.sin(t * 2 * Math.PI / 4.2) + 0.3 * Math.sin(t * 2 * Math.PI / 1.9 + 1));
    if (kralItme) { const u = t - kralItme.t0; if (u > 2) kralItme = null; else th += kralItme.E * Math.exp(-u / 0.5) * Math.sin(2 * Math.PI * u / 1.1); }
    const c = Math.cos(th), s = Math.sin(th), m = kralCapa.m || 1;
    v.rotation = th; v.scale.set(m); v.position.set(kralCapa.x - m * (c * ay.x - s * ay.y), kralCapa.y - m * (s * ay.x + c * ay.y));
    // the frame and the wheel stay still while he rocks (they live between his parts: counter-transform into his space)
    const loc = (X, Y) => { const dx = X - v.x, dy = Y - v.y; return { x: (c * dx + s * dy) / m, y: (-s * dx + c * dy) / m }; };
    const f = loc(lay.fr.x, lay.fr.y); cerceve.rotation = -th; cerceve.scale.set(1 / m); cerceve.position.set(f.x, f.y);
    if (vana.__k) { const w = loc(vana.__fx, vana.__fy); vana.position.set(w.x, w.y); vana.rotation = -th + vana.__aci; vana.scale.set(vana.__k / m); }
  }
  function dokunus(e) {
    if (!maskot || durum.mesgul || kutlama) return;
    if (e.target && e.target.closest && e.target.closest('[data-ui="bar"], .ui-sheet, .ui-moment, [data-ui="intro"], button, a, input')) return;
    const c = S.app.renderer.canvas || S.app.renderer.view, r = c.getBoundingClientRect(), b = maskotKutu(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (!b || x < b.x || x > b.x + b.w || y < b.y || y > b.y + b.h) return;
    SO.sayac.dokun = (SO.sayac.dokun || 0) + 1; mT('tap');
  }
  function mT(ad) { if (!maskot) return null; if (ITME[ad]) kralItme = { t0: S.saat.ambient / 1000 + 0.12, E: ITME[ad] }; SO.sayac.kral = SO.sayac.kral || {}; SO.sayac.kral[ad] = (SO.sayac.kral[ad] || 0) + 1; return maskot.tepki(ad); }
  function maskotDinlen() { if (maskot) maskot.birak(); }
  function kralFx(ev) {
    const d = ev.data || {};
    if (ev.name === 'ses') { if (!(st && st.gec)) cal(d.ad, { vol: 0.85 }); return; }
    if (ev.name === 'vana') { vanaCevir(d.tur || 0.25); return; }
    if (st && st.gec) return;
    const k = olcek(), L = S.katman.efekt, yuva = { kivilcim: 'jarSlot', sinek: 'jarSlot', buhar: 'mouth' }[ev.name];
    const p = efekteGore(maskot.view, maskot.nokta(d.part || yuva || '$root', d.x || 0, d.y || 0) || { x: 0, y: 0 });
    switch (ev.name) {
      case 'kivilcim': S.Efekt.patlat('kivilcim', p.x, p.y, { adet: d.adet || 6, katman: L, renk: [0xd8ff70, 0xffffff], olcek: [0.2 * k, 0.4 * k] }); break;
      case 'sinek': S.Efekt.patlat('kivilcim', p.x, p.y, { adet: d.adet || 4, doku: 'fly2', yon: -90, yayilim: 100, yercekimi: -80, katman: L, olcek: [0.05 * k, 0.09 * k], harman: 'normal', renk: 0xffffff }); break;
      case 'buhar': S.Efekt.patlat('kivilcim', p.x, p.y, { adet: 3, doku: 'puff', yon: -150, yayilim: 30, yercekimi: -100, katman: L, olcek: [0.05 * k, 0.09 * k], harman: 'normal', renk: 0xffffff }); break;
      case 'para': S.Efekt.patlat('para', p.x, p.y, { adet: d.adet || 5, katman: L, olcek: [0.08 * k, 0.14 * k] }); break;
    }
  }
  // the valve wheel turns (a quarter turn by default), creaks
  function vanaCevir(tur) {
    SO.sayac.vana++; const a0 = vana.__aci, a1 = a0 + tur * Math.PI * 2;
    if (!(st && st.gec)) cal('valve_turn', { vol: 0.7 });
    S.tween(turboMu() ? 0.18 : 0.32, (e) => { vana.__aci = a0 + (a1 - a0) * e; }, S.ease.back);
  }

  // ---- logo (top-left in landscape, top above the still in portrait); it breathes slowly
  function logoKur() { const PX = root.PIXI, spr = new PX.Sprite(S.doku.al('logo')); spr.anchor.set(0.5); komp.logoKap.addChild(spr); logo = { spr, olcek: 1, w: 0, h: 0, pop: 1 }; }
  function logoYer() {
    const t = logo.spr.texture, w = durum.port ? 300 : 236; logo.olcek = w / t.width; logo.w = w; logo.h = w * t.height / t.width;
    if (!durum.port) logo.spr.position.set(16 + w / 2, 8 + logo.h / 2); else logo.spr.position.set(FIT_P.x + 8 + w / 2, (lay ? lay.fr.y : 4) - 396 + logo.h / 2);
    logo.spr.scale.set(logo.olcek);
  }
  // one ambient ticker for everything that lives (background, gauge, mascot rock, logo breath, glass sheen)
  let sonT = 0;
  function yasa(t) {
    const dt = sonT ? (t - sonT) * 1000 : 16; sonT = t;
    if (arka) arkaYasa(t);
    olcerYasa(dt, t); kralSalla(t);
    if (logo) { const k = 1 + 0.02 * Math.sin(t * 2 * Math.PI / 4.4); logo.spr.scale.set(logo.olcek * k * (logo.pop || 1), logo.olcek / k * (logo.pop || 1)); logo.spr.rotation = 0.012 * Math.sin(t * 2 * Math.PI / 6); }
    if (komp && komp.ates) { const vy = vrUst(), vh = vrBoy(); komp.ates.forEach((g, i) => i === 2
      // the third fire mirrors the first across the window, so one half of the glass is never left without moving light (still-block rule)
      ? g.position.set(HOLE.x + HOLE.w * (0.5 - 0.45 * Math.sin(t * 2 * Math.PI / 5.3)), vy + vh * (0.5 + 0.4 * Math.sin(t * 2 * Math.PI / 3.3 + 2.2)))
      : g.position.set(HOLE.x + HOLE.w * (0.5 + 0.45 * Math.sin(t * 2 * Math.PI / (5.3 + 1.9 * i) + i * 2.4)), vy + vh * (0.55 + 0.4 * Math.sin(t * 2 * Math.PI / (3.9 + 1.1 * i) + i)))); }
    if (kapak && kapak.isik) { const sp = kapak.spr, h = sp.height; kapak.ym.position.copyFrom(sp.position); kapak.ym.scale.copyFrom(sp.scale); kapak.ym.rotation = sp.rotation;
      kapak.isik.forEach((g, i) => g.position.set(HOLE.x + HOLE.w * (0.5 + 0.46 * Math.sin(t * 2 * Math.PI / (4.6 + 1.5 * i) + i * 2.2)), sp.y - h * (0.18 + 0.12 * i + 0.1 * Math.sin(t * 2 * Math.PI / (3.3 + i) + i)))); }
    if (cerceve && cerceve.__isik && lay) { const FW = lay.fr.w, FH = lay.fr.h; cerceve.__isik.forEach((g, i) => {
      if (i === 3) g.position.set(FW * (0.5 + 0.45 * Math.sin(t * 2 * Math.PI / 4.4)), FH * (0.06 + 0.04 * Math.sin(t * 2 * Math.PI / 2.9)));          // the porthole and header band
      else if (i === 4) g.position.set(FW * (0.05 + 0.03 * Math.sin(t * 2 * Math.PI / 3.1)), FH * (0.5 + 0.4 * Math.sin(t * 2 * Math.PI / 4.2 + 1)));  // the left column
      else if (i === 5) g.position.set(FW * (0.95 - 0.03 * Math.sin(t * 2 * Math.PI / 3.3)), FH * (0.5 + 0.4 * Math.sin(t * 2 * Math.PI / 3.8 + 2.4)));  // the right column
      else if (i === 7) g.position.set(FW * (0.5 - 0.45 * Math.sin(t * 2 * Math.PI / 3.7 + 0.9)), FH * (0.05 + 0.03 * Math.sin(t * 2 * Math.PI / 2.3)));  // the header band, the other way
      else if (i === 6) g.position.set(FW * (0.5 + 0.42 * Math.sin(t * 2 * Math.PI / 3.6 + 0.7)), FH * (0.95 - 0.03 * Math.sin(t * 2 * Math.PI / 2.7)));  // the bottom band
      else g.position.set(FW * (0.5 + 0.4 * Math.sin(t * 2 * Math.PI / (6.8 + 1.7 * i) + i * 2.1)), FH * (0.5 + 0.42 * Math.sin(t * 2 * Math.PI / (4.9 + 1.3 * i) + i * 1.3))); }); }
    if (komp && komp.parlak) { const u = (t % 10) / 10; komp.parlak.position.set(HOLE.x - 120 + (HOLE.w + 240) * u, vrUst() + vrBoy() / 2); }
    if (kapak && kapak.spr && !durum.mesgul) kapak.spr.rotation = 0;
  }

  // =====================================================================================================================
  // 2. layout: the shell reports the free rectangle above the bar; the composition is fitted into it, bottom-aligned
  // =====================================================================================================================
  function diz() {
    const Y = S.yerlesim; if (!Y || !komp) return;
    let f = { x: Y.gorunen.x, y: Y.gorunen.y, w: Y.gorunen.w, h: Y.gorunen.h * 0.88 };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - Y.x) / Y.k, y: (bolge.free.y - Y.y) / Y.k, w: bolge.free.w / Y.k, h: bolge.free.h / Y.k };
    durum.port = Y.layout === 'port' || f.h > f.w * 1.15;
    const F = durum.port ? FIT_P : FIT_L;
    const s = Math.min(f.w / F.w, f.h / F.h);
    komp.scale.set(s); komp.position.set(f.x + f.w / 2 - (F.x + F.w / 2) * s, f.y + f.h - (F.y + F.h) * s);
    pencereKur(lay ? lay.r : durum.rows);
    SO.serbest = f;
    if (arka) arkaCiz();
    if (S.MANUAL) S.ciz();
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  function kutu() {
    const Y = S.yerlesim; if (!Y || !komp) return null; const s = komp.scale.x * Y.k, x0 = Y.x + komp.x * Y.k, y0 = Y.y + komp.y * Y.k, F = durum.port ? FIT_P : FIT_L;
    const L = lay, z = L.z, fr = L.fr, gx = L.pen.x + GRID.x * z, gy = L.pen.y + (GRID.y + ust(durum.rows) * CELL) * z;
    return { x: x0 + F.x * s, y: y0 + F.y * s, w: F.w * s, h: F.h * s, olcek: s, hucre: CELL * z * s, rows: durum.rows,
      tahta: { x: x0 + fr.x * s, y: y0 + fr.y * s, w: fr.w * s, h: fr.h * s }, izgara: { x: x0 + gx * s, y: y0 + gy * s, w: GRID.w * z * s, h: durum.rows * CELL * z * s } };
  }
  const cssK = () => { const r = S.app.renderer, c = r.canvas || r.view; return c.getBoundingClientRect().width / (r.width / (r.resolution || 1)) || 1; };
  function logoKutu() { const Y = S.yerlesim; if (!Y || !logo) return null; const b = logo.spr.getBounds(), k = cssK(); return { x: b.x * k, y: b.y * k, w: b.width * k, h: b.height * k }; }
  function maskotKutu() {
    if (!maskot) return null; const k = cssK(), v = maskot.view, a = v.toGlobal({ x: kralKutu.x, y: kralKutu.y }), b = v.toGlobal({ x: kralKutu.x + kralKutu.w, y: kralKutu.y + kralKutu.h });
    return { x: Math.min(a.x, b.x) * k, y: Math.min(a.y, b.y) * k, w: Math.abs(b.x - a.x) * k, h: Math.abs(b.y - a.y) * k };
  }
  function parcaKutulari() {
    const k = cssK(), K = o => { if (!o || o.destroyed) return null; for (let x = o; x; x = x.parent) if (!x.visible || x.alpha === 0) return null; if (!o.parent) return null; const b = o.getBounds(); return b.width > 1 ? { x: b.x * k, y: b.y * k, w: b.width * k, h: b.height * k } : null; }, R = {};
    R.logo = K(logo && logo.spr); R.cerceve = K(cerceve); R.kral = maskotKutu(); R.olcer = K(olcer && olcer.kap); R.termo = K(termo && termo.kap); R.vana = K(vana);
    if (arka) { R.agacSol = K(arka.agac[0]); R.agacSag = K(arka.agac[1]); R.kurbaga = K(arka.kurbaga); R.tekne = K(arka.tekne); }
    for (const n in R) if (!R[n]) delete R[n]; return R;
  }

  // =====================================================================================================================
  // 3. the event player
  // =====================================================================================================================
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  const BEKLE_ARA = 0.22;

  // the still's state to match an event (no animation): board size, gauge, heat
  function durumEsle(e, board) {
    if (e.rows && e.rows !== durum.rows) { tahtaSec(e.rows); kapakKoy(e.rows, false); }
    if (e.pressure != null && e.pressure !== durum.pressure) olcerKur0(e.pressure);
    if (e.heat !== undefined && e.heat !== durum.heat) termoYaz(e.heat, false);
    if (board) tahta.koy(board);
  }

  const OLAY = {
    // Mystery Jug: no card (ORTAK-2aralik §2.9). The outcome is told by the BONUS that land on the purchase spin that follows.
    mystery(e) { st.mystery = true; paletKur('mystery'); cal('sig_mystery'); ruhRenk(0x8a4cff, 0.14, 0.35, 0.4); },

    // One Jug: the cork pops, the lid flies all the way up, the gauge jumps to its start
    async jug(e, sonraki, hooks) {
      hooks.spinStart({ first: true, free: false }); st.basladi = true; st.jug = true;
      paletKur('onejug'); cal('jug_open'); mT('vana');
      const n0 = durum.rows; tahtaSec(e.rows, Array.from({ length: COLS }, () => Array(e.rows).fill('_')));
      buharFis(kapakY(n0), 2); kapakKoy(e.rows, true);
      for (let p = durum.pressure + 1; p <= e.pressure; p++) { ibreCik(p, p === e.pressure); await S.wait(turboMu() ? 0.08 : 0.16); }
      cal('lid_lift'); S.Efekt.sarsinti(4 * olcek(), 0.25);
      await S.wait(turboMu() ? 0.15 : 0.3);
    },

    // a spin's opening drop. Tension only from what has landed: with 2 BONUS on screen and columns left, the rest come one by one
    async reveal(e, sonraki, hooks) {
      if (!st.bonus && !st.basladi) hooks.spinStart({ first: st.ilk, free: false });
      st.basladi = false; st.ilk = false; st.slam = false; S.saat.slam(false); sonGen++;
      st.faz = 'reveal'; st.landKolon = new Set(); st.sacilan = new Set(); st.tetikSes = false;
      if (e.rows !== durum.rows) { tahtaSec(e.rows); kapakKoy(e.rows, false); }
      if (e.pressure !== durum.pressure) olcerKur0(e.pressure);
      if (e.heat !== durum.heat) termoYaz(e.heat, false);
      const board = kopya(e.board); st.tahtaDizi = board; st.rows = e.rows;
      if (maskot.durum === 'idle' || !maskot.durum) mT('spin');
      let bas = -1, n = 0;
      for (let c = 0; c < COLS; c++) { n += board[c].filter(x => x === 'S').length; if (n >= 2 && c < COLS - 1) { bas = c + 1; break; } }
      if (durum.turbo === 2 && !st.mystery) bas = -1;
      if (bas < 0) await tahta.dusur(board, { turbo: turboMu() });
      else await beklentiDusur(board, bas);
      // the anticipation loop never outlives the drop (kit bug: slam does not send anticipation_end; ORTAK-4aralik rule 28)
      if (root.Ses && root.Ses.dur) root.Ses.dur('anticipation', 0.08);
      st.faz = 'spin';
    },

    // a winning step: clusters outlined with their amounts, every symbol plays its own win clip, then they boil away; the step's
    // win is stamped: pays x the gauge (x Heat)
    async win(e, sonraki, hooks) {
      const R = durum.rows;
      const kumeler = e.clusters.map(k => ({ sym: k.sym, pay: k.pay, hucre: k.cells.map(h => yerel(R, h)) }));
      st.kalkan = new Set(kumeler.flatMap(k => k.hucre.map(h => h[0] * R + h[1])));
      st.kumeSes = new Map(); kumeler.forEach((k, ki) => { const bilgi = { ki, n: k.hucre.length, sym: k.sym, calan: new Set() }; k.hucre.forEach(([c, r]) => { const a = tahta.aktor(c, r); if (a && !st.kumeSes.has(a)) st.kumeSes.set(a, bilgi); }); });
      kumeler.forEach((k, i) => cal('cluster_mark', { delay: i * 0.06 }));
      const specs = kumeler.map(k => { const m = k.hucre[Math.floor((k.hucre.length - 1) / 2)]; return { hucreler: k.hucre, tur: 'kume', renk: IZ[k.sym] || 0xffe08a, etiket: { metin: SO.para(k.pay), c: m[0], r: m[1] } }; });
      if (!turboMu() && SO.sayac.olay.win % 3 === 1) S.wait(0.3).then(() => { if (st && !st.gec) mT('react_small'); });
      await tahta.kazanc(specs, { turbo: turboMu() });
      kaynat(kumeler.map(k => k.hucre));
      cal('pop');
      await tahta.patlat(kumeler.flatMap(k => k.hucre), { turbo: turboMu() });
      await damga(e);
      hooks.win({ total: st.toplam + e.spinWin });
    },

    // Bayou Proof / Hundred Proof: every winning cluster heats the thermometer
    heat(e) { termoYaz(e.heat, true); cal('heat_tick', { semis: Math.min(10, e.add * 2) }); },

    // the winners have boiled away: what is above falls, new symbols drop in
    async tumble(e) {
      st.faz = 'tumble'; st.landKolon = new Set();
      const R = durum.rows, yeni = dusmeTahtasi(st.tahtaDizi, st.kalkan || new Set(), e.drop, R); st.tahtaDizi = yeni;
      cal('tumble_fall', { delay: 0.1 });
      await tahta.doldur(yeni, { turbo: turboMu() });
      st.faz = 'spin';
    },

    // PRESSURE BOIL (the extra feature, second by second): 0.0 the alligator turns the valve wheel; 0.15 the needle jumps a notch
    // and shivers, the plate flips to the new multiplier; 0.3 steam jets out of both ends of the lid; 0.4 the lid lifts one row
    // (spring), the new row drops in out of the steam; with a full window the copper still swells and burbles instead.
    async boil(e) {
      st.faz = 'boil'; SO.sayac.olay.notch = (SO.sayac.olay.notch || 0) + 1;
      const hizli = turboMu();
      mT('vana');
      await S.wait(hizli ? 0.06 : 0.16);
      ibreCik(e.pressure);
      await S.wait(hizli ? 0.06 : 0.14);
      if (e.newRow && e.rows > durum.rows) {
        const n0 = durum.rows, eski = st.tahtaDizi, n1 = e.rows;
        buharFis(kapakY(n0), 1); cal('lid_lift');
        // the bigger board takes the same symbols with an empty top row, the lid lifts, the new row drops in
        const ara = eski.map(col => [null].concat(col.slice()));
        const yeni = eski.map((col, c) => [e.newRow[c]].concat(col.slice()));
        tahtaSec(n1, ara);
        await kapakKoy(n1, true);
        S.Efekt.sarsinti(3 * olcek(), 0.2);
        await tahta.doldur(yeni, { turbo: hizli });
        st.tahtaDizi = yeni; st.rows = n1;
        perciParla();
      } else {
        cerceveFokur(1 + Math.min(1.5, e.pressure / 10)); buharFis(vrUst() + 4, 1);
        await S.wait(hizli ? 0.12 : 0.3);
      }
      st.faz = 'spin';
    },

    // the chain is over: the bar is set; in the base game the still cools back (lid down, gauge to x1); the alligator reacts
    async spinEnd(e, sonraki, hooks) {
      const win = e.win, x = win / 100;
      st.toplam += win; hooks.spinEnd({ win, total: st.toplam });
      if (!(sonraki && sonraki.type === 'fsTrigger')) sondur();
      if (!win) {
        SO.sayac.kayip++;
        if (SO.sayac.kayip % 3 === 0 && (!sonraki || sonraki.type !== 'fsTrigger')) mT('sad');
        else if (maskot.durum === 'anticipate') maskotDinlen();
      } else if (x < SO.esikler.big) mT(x >= 5 || proofOf(e.pressure) >= 5 ? 'react_big' : 'react_small');
      if (!st.bonus && !(sonraki && sonraki.type === 'fsTrigger')) await sogut(false);
    },

    // 3 / 4 / 5+ BONUS: the whistles blow (trigger clip), the alligator cheers, the bonus intro scene. Mystery Jug: the BONUS that
    // landed are counted 1, 2, 3... on the board and that count is the outcome (3 Full Boil, 4 Bayou Proof, 5 Hundred Proof)
    async fsTrigger(e, sonraki, hooks) {
      st.bonus = e.kind; SO.sonBonus = e.kind; st.tetikSes = false;
      if (root.Ses && root.Ses.isit) root.Ses.isit(['bonus_trigger', 'bonus_wipe', 'sig_boil', 'sig_bayou', 'sig_hundred', 'total_screen', 'bonus_exit', 'retrigger', 'music:bonus']);
      mT('bonus');
      const pos = bonusHucre(e);
      for (const [c, r] of pos) { const a = tahta.aktor(c, r); if (a && a.klipVar && a.klipVar('trigger')) a.oyna('trigger'); }
      await tahta.kazanc({ hucreler: pos, tur: 'kume', renk: 0xffd21a, izYap: () => null }, { turbo: turboMu() });
      if (st.mystery) await bonusSay(pos);
      st.girisE = e; st.girisGecti = false;
      await hooks.bonusStart({ kind: e.kind, spins: e.spins });
      if (!st.girisGecti) await bonusGecis(true, e);
      st.girisGecti = false; maskotDinlen();
    },
    // before every free spin. Bayou Proof: the still cools back to 7x6 / x1 (the thermometer keeps its heat)
    async fsSpin(e, sonraki, hooks) {
      hooks.fsSpin({ left: e.left }); hooks.spinStart({ first: false, free: true });
      if (e.rows < durum.rows || e.pressure < durum.pressure) await sogut(true, e);
      else durumEsle(e);
      if (e.heat !== durum.heat) termoYaz(e.heat, false);
    },
    async retrigger(e, sonraki, hooks) {
      cal('retrigger'); mT('react_big');
      const pos = bonusHucre(e);
      await tahta.kazanc({ hucreler: pos, tur: 'kume', renk: 0xffd21a, izYap: () => null, etiket: { metin: '+' + e.add, c: pos[0][0], r: pos[0][1] } }, { turbo: turboMu() });
      tahta.kazancTemizle();
      hooks.retrigger({ added: e.add, left: e.left });
    },
    // One Jug / Hundred Proof floor: the jug tops the win up (a stamp from the jug in his claw)
    async topUp(e, sonraki, hooks) {
      st.toplam += e.add; hooks.win({ total: st.toplam });
      cal('topup'); mT('react_big');
      const p = penGore({ x: GRID.x + GRID.w / 2, y: vrUst() + vrBoy() * 0.55 });
      await yaziDamga(SO.para(e.add), p, 64, '+');
    },
    wincap(e, sonraki, hooks) {
      const once = st.toplam; st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); hooks.win({ total: st.toplam });
      if (!st.bonus) hooks.spinEnd({ win: e.win - once, total: st.toplam });
      S.Efekt.sarsinti(12 * olcek(), 0.5); mT('react_big');
    },
    async fsEnd(e, sonraki, hooks) {
      if (st.gec) { S.saat.skip(false); tahta.kazancTemizle(true); if (st.tahtaDizi && st.rows) { tahtaSec(st.rows, st.tahtaDizi); kapakKoy(st.rows, false); } olcerKur0(e.pressure); termoYaz(e.heat, false); }
      const kart = hooks.bonusEnd({ kind: st.bonus, win: st.toplam, total: st.toplam, skipped: st.gec, capped: st.tavan });
      await kutla(e.win / 100, kart);
      await bonusGecis(false);
      st.bonus = null; st.gec = false; st.kartli = true; maskotDinlen();
    },
    async finalWin(e, sonraki, hooks) {
      const kart = hooks.final({ win: e.win });
      if (st.kartli) await kart; else await kutla(e.win / 100, kart);
    },
  };

  // the still cools: the lid comes down to 7x6 and the needle falls back to x1 (base spin end, Bayou free spin, bonus exit)
  async function sogut(bayou, e) {
    const rows = e ? e.rows : 6, pressure = e ? e.pressure : 0;
    if (durum.rows === rows && durum.pressure === pressure) return;
    SO.sayac.sogu++;
    if (bayou) cal('heat_cool', { vol: 0.8 });
    const n0 = durum.rows;
    if (rows < n0) {
      // the open board's bottom rows move to the smaller board, the lid slides down over the top rows
      const b = (st && st.tahtaDizi) ? st.tahtaDizi.map(col => col.slice(n0 - rows)) : null;
      await kapakKoy(rows, true);
      tahtaSec(rows, b); if (st) { st.tahtaDizi = b || st.tahtaDizi; st.rows = rows; }
    }
    durum.pressure = pressure; olcer.hedef = ibreAci(pressure); olcer.sayi.kur(proofOf(pressure)); plakaSigdir();
    if (!bayou) await S.wait(0.05);
  }
  function perciParla() {
    if (st && st.gec) return; const p = penGore({ x: GRID.x + GRID.w / 2, y: vrUst() }), k = olcekP();
    S.Efekt.patlat('kivilcim', p.x, p.y, { adet: 10, alan: [HOLE.w * k, 8 * k], katman: S.katman.efekt, renk: [0xffe0a0, 0xffffff], olcek: [0.18 * k, 0.34 * k] });
  }

  /* sondur(): the win picture never stays after the spin: whatever is still on the board (an outline, a label, a dimmed cell)
     fades out and the board is at full brightness at most ~1.2 s after the spin ended (turbo / autoplay 0.55x). */
  let sonGen = 0;
  function sondur() {
    const gen = ++sonGen, canli = () => gen === sonGen && !!tahta, kisa = durum.turbo > 0 || durum.hizli || !!(st && st.ctx && st.ctx.auto), k = kisa ? 0.55 : 1;
    SO.sayac.sondur++;
    return (async () => {
      await S.wait(0.8 * k, { ambient: true }); if (!canli()) return;
      const d = tahta.durum(); if (d.mesgul) return;
      if (d.iz || d.etiket || d.karartilan || d.kazanan) { SO.sayac.sondurIs++; tahta.kazancTemizle(false); }
      SO.sayac.sonen++;
    })();
  }

  // ---- the clusters boil away: a burst of moonshine foam bubbles and steam over each cluster
  function kaynat(gruplar) {
    if (!gruplar.length || (st && st.gec)) return;
    const k = olcekP(), R = durum.rows;
    for (const h of gruplar) {
      for (const [c, r] of h) { const p = penGore({ x: GRID.x + (c + 0.5) * CELL, y: GRID.y + (ust(R) + r + 0.5) * CELL });
        S.Efekt.patlat('kivilcim', p.x, p.y, { adet: 2, doku: 'puff', yon: -90, yayilim: 60, hiz: [60, 140], yercekimi: -160, katman: S.katman.efekt, olcek: [0.05 * k, 0.09 * k], harman: 'normal', renk: 0xffffff }); }
    }
  }
  // the step's stamp: the gauge's multiplier leaves the number plate and slams onto the board: "0.25 x 12", then the step win
  async function damga(e) {
    if (st && st.gec) return;
    SO.sayac.damga++;
    const merkez = penGore({ x: GRID.x + GRID.w / 2, y: GRID.y + (ust(durum.rows) + durum.rows * 0.46) * CELL });
    if (e.mult <= 1) { await yaziDamga(SO.para(e.win), merkez, 50); return; }
    const k = olcek(), tier = e.mult >= 250 ? 3 : e.mult >= 30 ? 2 : e.mult >= 5 ? 1 : 0, yuk = (52 + tier * 12);
    const n = sayiYap(yuk * k); n.kur(SO.para(e.pays) + 'x' + e.mult); S.katman.efekt.addChild(n.view);
    const bas = efekteGore(olcer.plaka, { x: 0, y: 0 });
    cal('mult_hit', { semis: tier * 2 });
    if (tier >= 2) { mT('react_big'); S.Efekt.sarsinti((3 + tier * 2) * k, 0.25); }
    const sure = turboMu() ? 0.25 : 0.42;
    await S.tween(sure, (e2, u) => { n.view.position.set(bas.x + (merkez.x - bas.x) * u, bas.y + (merkez.y - bas.y) * u - Math.sin(u * Math.PI) * 80 * k); n.view.scale.set(0.3 + 0.75 * u); n.view.alpha = Math.min(1, u * 3); }, S.ease.inOut);
    S.Efekt.sokHalkasi(merkez.x, merkez.y, { yaricap: (110 + tier * 45) * k, renk: 0xffa53a, sure: 0.4, katman: S.katman.efekt });
    if (tier >= 1) S.Efekt.patlat('kivilcim', merkez.x, merkez.y, { adet: 6 + tier * 4, katman: S.katman.efekt, renk: [0xfff2b0, 0xffc21a], olcek: [0.22 * k, 0.45 * k] });
    await S.tween(0.14, (e2, u) => { n.view.scale.set(1.05 + 0.12 * Math.sin(u * Math.PI)); }, S.ease.lin);
    await S.wait(turboMu() ? 0.1 : 0.22);
    n.kur(SO.para(e.win)); await S.tween(0.16, (e2, u) => { n.view.scale.set(1.05 + 0.25 * Math.sin(u * Math.PI)); }, S.ease.out);
    await S.wait(turboMu() ? 0.12 : 0.3);
    await S.tween(0.2, (e2, u) => { n.view.alpha = 1 - u; n.view.y = merkez.y - 30 * u * k; }, S.ease.in);
    n.yokEt ? n.yokEt() : n.view.destroy();
  }
  async function yaziDamga(metin, p, yuk, onek) {
    if (st && st.gec) return; const k = olcek(), n = sayiYap(yuk * k); n.kur((onek || '') + metin); n.view.position.set(p.x, p.y); S.katman.efekt.addChild(n.view);
    await S.tween(0.22, (e, u) => { n.view.scale.set(0.5 + 0.6 * u); n.view.alpha = Math.min(1, u * 2.5); }, S.ease.out);
    await S.tween(0.12, (e, u) => { n.view.scale.set(1.1 - 0.1 * u); }, S.ease.lin);
    await S.wait(turboMu() ? 0.15 : 0.4);
    await S.tween(0.2, (e, u) => { n.view.alpha = 1 - u; n.view.y = p.y - 24 * u * k; }, S.ease.in);
    n.yokEt ? n.yokEt() : n.view.destroy();
  }

  // ---- Mystery Jug: the landed BONUS counted on the board, each number a higher whistle
  function bonusHucre(e) {
    const b = [], T = st.tahtaDizi || [];
    for (let c = 0; c < T.length; c++) for (let r = 0; r < (T[c] || []).length; r++) if (T[c][r] === 'S') b.push([c, r]);
    return b.length === e.bonus.length ? b : e.bonus.map(q => yerel(durum.rows, q));
  }
  async function bonusSay(yer) {
    const pos = yer.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), hiz = turboMu() ? 0.35 : 1;
    SO.sayac.bonusSay = 0; SO.sayac.bonusSayKind = st.bonus;
    for (let i = 0; i < pos.length; i++) {
      if (st.gec) break;
      tahta.etiket(pos[i][0], pos[i][1], String(i + 1));
      const a = tahta.aktor(pos[i][0], pos[i][1]); if (a && a.klipVar && a.klipVar('anticipate')) a.oyna('anticipate');
      cal('scatter_land_' + Math.min(i + 1, 3), { semis: i * 2 }); SO.sayac.bonusSay = i + 1;
      await S.wait(0.3 * hiz);
    }
    if (pos.length >= 5) S.Efekt.sarsinti(6 * olcek(), 0.3);
    await S.wait(0.45 * hiz);
  }

  // ---- the anticipation drop: columns before the tension land together; the rest come one by one (<= ~0.7 s each), with a
  // light strip on the next column, the others dimmed, the alligator leaning in and a rising loop (only after 2 BONUS landed)
  async function beklentiDusur(board, bas) {
    SO.sayac.beklenti++; SO.sayac.kolonZaman = [S.saat.ambient];
    const R = durum.rows;
    const ilk = board.map((col, c) => (c < bas ? col.slice() : Array(R).fill('_')));
    st.sessizKolon = new Set(); for (let c = bas; c < COLS; c++) st.sessizKolon.add(c);
    await tahta.dusur(ilk, { turbo: turboMu() });
    st.sessizKolon = null;
    if (st.mystery && !st.bonus) cal('mystery_open');
    mT('anticipate'); cal('gator_hmm', { vol: 0.7 });
    if (root.Ses && root.Ses.dongu) root.Ses.dongu('antic_loop', { rate: 1 });
    const simdi = ilk.map(c => c.slice());
    let rate = 1;
    for (let c = bas; c < COLS; c++) {
      if (st.slam) { simdi[c] = board[c].slice(); continue; }
      for (let cc = 0; cc < c; cc++) for (let r = 0; r < R; r++) if (simdi[cc][r] !== 'S') tahta.karart(cc, r, true);
      const v = tahta.vurgula({ makara: c }, { renk: 0xffd21a });
      for (let cc = 0; cc < c; cc++) for (let r = 0; r < R; r++) if (simdi[cc][r] === 'S') { const a = tahta.aktor(cc, r); if (a && a.klipVar('anticipate') && a.klip !== 'anticipate') a.oyna('anticipate', { loop: true }); }
      await S.wait(BEKLE_ARA);
      v.kaldir();
      simdi[c] = board[c].slice();
      tahta.koy(simdi.map((col, cc) => (cc <= c ? col : Array(R).fill('_'))));
      for (let cc = 0; cc < c; cc++) for (let r = 0; r < R; r++) { if (simdi[cc][r] !== 'S') tahta.karart(cc, r, true, true); else { const a = tahta.aktor(cc, r); if (a && a.klipVar('anticipate')) a.oyna('anticipate', { loop: true }); } }
      st.landKolon = new Set();
      const hh = tahta.cell.h;
      await Promise.all(simdi[c].map((_, r) => (async () => {
        const a = tahta.aktor(c, r), w = a && a.view; if (!w) return;
        w.alpha = 0; w.y = -0.55 * hh; const ara = (R - 1 - r) * 0.02; if (ara) await S.wait(ara);
        await S.tween(0.26, (e, u) => { w.y = -0.55 * hh * (1 - e); w.alpha = Math.min(1, u * 3); }, S.ease.quadIn);
        w.y = 0; w.alpha = 1; if (a.klipVar && a.klipVar('land')) a.oyna('land');
      })()));
      cal('col_stop', { semis: 2 + (c - bas) * 2 }); SO.sayac.kolonZaman.push(S.saat.ambient);
      rate += 0.06; if (root.Ses && root.Ses.dongu) root.Ses.dongu('antic_loop', { rate });
    }
    if (st.slam) { const ara = simdi.map(col => col.slice()); for (let c = bas; c < COLS; c++) if (tahta.aktor(c, 0) && tahta.aktor(c, 0).__id === '_') { await tahta.patlat(Array.from({ length: R }, (_, r) => [c, r]), {}); } await tahta.doldur(ara, { turbo: true }); }
    if (root.Ses && root.Ses.dur) { root.Ses.dur('antic_loop', 0.12); root.Ses.dur('anticipation', 0.08); }
    for (let c = 0; c < COLS; c++) for (let r = 0; r < R; r++) { tahta.karart(c, r, false); const a = tahta.aktor(c, r); if (a && a.klip === 'anticipate') a.dur(); }
    const sac = board.flat().filter(x => x === 'S').length;
    maskotDinlen();
    if (sac < 3) { cal('antic_miss'); mT('sad'); }
  }

  /* oynat(round, hooks, ctx): plays one round's events in order. round.events is the engine's book. */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [];
    st = { toplam: 0, ilk: true, bonus: null, tavan: false, gec: false, slam: false, kartli: false, basladi: false, mystery: false, jug: false, faz: 'spin', tahtaDizi: null, kalkan: null, rows: durum.rows,
      landKolon: new Set(), sacilan: new Set(), kumeSes: null, ctx: ctx || {} };
    durum.mesgul = true; SO.sayac.tur++; S.saat.skip(false); S.saat.slam(false);
    try {
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i];
        // a skipped bonus is NOT played faster: what is left is only added up (and the board followed), then the total card
        if (st.gec && st.bonus && e.type !== 'fsEnd') { gecTopla(e); continue; }
        const h = OLAY[e.type]; say(e.type);
        if (h) await h(e, ev[i + 1], hooks); else console.warn('sahne-oyun: no handler for event "' + e.type + '"');
      }
    } finally {
      durum.mesgul = false; S.saat.skip(false); S.saat.slam(false); if (kutlama) kutlaBitir();
      if (root.Ses && root.Ses.dur) { root.Ses.dur('anticipation', 0.08); root.Ses.dur('antic_loop', 0.12); }
      if (st.mystery || st.jug || durum.palet !== 'base') { if (!st.bonus) paletKur('base'); ruhSifirla(0.4); }
      if (!st.bonus && (durum.rows !== 6 || durum.pressure !== 0)) { const b = st.tahtaDizi ? st.tahtaDizi.map(col => col.slice(col.length - 6)) : null; tahtaSec(6, b); kapakKoy(6, false); olcerKur0(0); }
      if (!st.bonus && durum.heat != null) termoYaz(null);
    }
  }
  function gecTopla(e) {
    const R = st.rows || durum.rows;
    if (e.type === 'spinEnd') st.toplam += e.win;
    else if (e.type === 'topUp') st.toplam += e.add;
    else if (e.type === 'wincap') { st.tavan = true; st.toplam = e.win; }
    else if (e.type === 'reveal') { st.tahtaDizi = kopya(e.board); st.rows = e.rows; }
    else if (e.type === 'win') st.kalkan = new Set(e.clusters.flatMap(k => k.cells.map(h => h[0] * R + (h[1] - ust(R)))));
    else if (e.type === 'tumble') st.tahtaDizi = dusmeTahtasi(st.tahtaDizi, st.kalkan || new Set(), e.drop, R);
    else if (e.type === 'boil' && e.newRow && st.tahtaDizi) { st.tahtaDizi = st.tahtaDizi.map((col, c) => [e.newRow[c]].concat(col)); st.rows = e.rows; }
  }

  // =====================================================================================================================
  // 5. transitions and celebrations
  // =====================================================================================================================
  // bonus entry / exit: the still blows its lid: a wall of steam clouds billows up over the screen from the window, the scene
  // changes under it, the steam rolls away upwards. The bonus keeps its palette, music, gauge and thermometer.
  async function bonusGecis(ac, e, ortu) {
    SO.sayac.gecis++;
    const PX = root.PIXI, g = S.yerlesim.gorunen, kap = new PX.Container(); S.katman.ust.addChild(kap);
    const bulut = [], n = 26, R = Math.hypot(g.w, g.h);
    for (let i = 0; i < n; i++) { const b = new PX.Sprite(S.doku.al(['cloudA', 'cloudB', 'cloudC', 'puff'][i % 4])); b.anchor.set(0.5); b.tint = ac ? 0xfff6e6 : 0xf0fff6; kap.addChild(b);
      b.__x = g.x + g.w * ((i % 6) / 5) + (Math.random() - 0.5) * 120; b.__y = g.y + g.h * (Math.floor(i / 6) / 4) + (Math.random() - 0.5) * 80; b.__k = (R / 520) * (0.9 + Math.random() * 0.5); b.__d = (i % 7) * 0.025; bulut.push(b); }
    const p0 = penGore({ x: GRID.x + GRID.w / 2, y: vrUst() + vrBoy() * 0.4 });
    cal(ac ? 'bonus_wipe' : 'bonus_exit');
    await S.tween(ac ? 0.55 : 0.42, (e2, u) => { for (const b of bulut) { const v = Math.max(0, Math.min(1, (u - b.__d) / (1 - b.__d))), q = S.ease.out(v); b.position.set(p0.x + (b.__x - p0.x) * q, p0.y + (b.__y - p0.y) * q); b.scale.set(b.__k * (0.2 + 0.8 * q)); b.alpha = Math.min(1, v * 3); } }, S.ease.lin);
    durum.bonus = ac; tahta.kazancTemizle(true); sonGen++;
    if (ortu) ortu();
    if (ac) { paletKur(e.kind); if (e.rows) { tahtaSec(e.rows, st.tahtaDizi && st.tahtaDizi[0] && st.tahtaDizi[0].length === e.rows ? st.tahtaDizi : null); kapakKoy(e.rows, false); } olcerKur0(e.pressure || 0); termoYaz(e.heat == null ? null : e.heat, false);
      if (root.Ses && root.Ses.muzik) root.Ses.muzik(e.kind === 'hundred' ? 'gizli' : 'bonus');
      ruhRenk(e.kind === 'hundred' ? 0xff6a2a : e.kind === 'bayou' ? 0x3ad0b0 : 0xffa040, e.kind === 'hundred' ? 0.22 : 0.12, 0.35, 0.3); }
    else { paletKur('base'); const b = st && st.tahtaDizi ? st.tahtaDizi.map(col => col.slice(col.length - 6)) : null; tahtaSec(6, b); kapakKoy(6, false); olcerKur0(0); termoYaz(null); if (root.Ses && root.Ses.muzik) root.Ses.muzik('base'); ruhSifirla(0.3); }
    await S.wait(0.06);
    await S.tween(ac ? 0.6 : 0.45, (e2, u) => { for (const b of bulut) { b.y = b.__y - g.h * 1.2 * S.ease.in(u); b.alpha = 1 - u * 0.8; b.scale.set(b.__k * (1 + 0.3 * u)); } }, S.ease.lin);
    kap.destroy({ children: true });
    if (!ac) maskotDinlen();
  }
  /* kutla(x, kart): while the shell's card is open, the stage celebrates behind it in proportion to the win: soft rays behind the
     still, corks fountaining out of the window, the alligator laughing, the gauge flashing. Ends with the card. */
  async function kutla(x, kart) {
    if (!(x >= SO.esikler.big) || st.gec) { await kart; return; }
    SO.sayac.kutlama++;
    const m = penGore({ x: GRID.x + GRID.w / 2, y: vrUst() + vrBoy() / 2 }), k = olcek(), tp = penGore({ x: GRID.x + GRID.w / 2, y: vrUst() + 20 });
    mT('react_big'); logo.pop = 1.12;
    kutlama = { kademe: 0, isin: S.Efekt.isinlar(m.x, m.y, { yaricap: 560 * k, renk: 0xffd36a, alfa: 0.42, katman: S.katman.sahne }), cesme: S.Efekt.paraCesmesi(tp.x, tp.y, { kazanc: x, sure: 30 }) };
    S.Efekt.sarsinti((x >= SO.esikler.epic ? 8 : 4) * k, 0.4); olcer.titre = 1;
    try { await kart; } finally { kutlaBitir(); }
  }
  function kademe() {
    const kk = kutlama; if (!kk || st && st.gec) return; kk.kademe++; SO.sayac.kademe++;
    const z = olcek(), tp = penGore({ x: GRID.x + GRID.w / 2, y: vrUst() + 20 });
    S.Efekt.patlat('para', tp.x, tp.y, { adet: 16, yon: -90, yayilim: 140, katman: S.katman.efekt, olcek: [0.1 * z, 0.18 * z] });
    S.Efekt.sokHalkasi(tp.x, tp.y, { yaricap: 160 * z, renk: 0xffd36a, sure: 0.5, katman: S.katman.efekt });
    mT(kk.kademe === 1 ? 'react_big' : 'bonus'); olcer.titre = 1;
    if (kk.kademe >= 2) { S.Efekt.sarsinti(6 * z, 0.35); if (kk.isin && kk.isin.view) S.tween(0.5, e => { kk.isin.view.scale.set(1 + 0.35 * e); }, S.ease.out); }
  }
  function kutlaBitir() { const kk = kutlama; kutlama = null; if (!kk) return; logo.pop = 1; if (kk.cesme && kk.cesme.durdur) kk.cesme.durdur(); if (kk.isin) kk.isin.kapat(0.4); }

  // =====================================================================================================================
  // 6. the bonus intro scenes: one full-screen moment per bonus, never the kit's card: the painted plate (bonus/plaka_*), the
  //    painted name (bonus/ad_*), the painted spin count (the kit's painted digits + a painted FREE SPINS), the alligator in role
  //    (a second puppet of the same definition) at the still's side, steam, light, particles, a camera push, sound.
  //    Full Boil: the still roars, the steam column bursts (0.9 s), the gator wrenches the valve and laughs, the name slams down.
  //    Bayou Proof: cold mint moonlight, fireflies swirl in, the thermometer's mercury runs up, the name rises out of the mist.
  //    Hundred Proof: red-hot: rays turn, embers fly, the gauge needle slams past the last mark, the name lands with a shake.
  //    The scene is a pure function of its time (poz): playing, skipping (ctx.atla) and the held last frame are the same code.
  // =====================================================================================================================
  const GIRIS = {
    boil: { T: 2.5, ad: 'ad_full_boil', bg: 'plaka_boil', ton: 0x2a1406, isik: 0xffc070, adAn: 1.2, sayAn: 1.55, patla: 0.9 },
    bayou: { T: 2.6, ad: 'ad_bayou_proof', bg: 'plaka_bayou', ton: 0x06201c, isik: 0xb8ffe8, adAn: 1.3, sayAn: 1.65, patla: 1.0 },
    hundred: { T: 2.8, ad: 'ad_hundred_proof', bg: 'plaka_hundred', ton: 0x2a0804, isik: 0xffb040, adAn: 1.45, sayAn: 1.8, patla: 1.1 },
  };
  let G0 = null, girisYuk = null, girisCoz = null;
  function girisYukle() {
    if (!girisYuk) girisYuk = S.doku.yukle({ taban: 'assets/art/bonus/', dosyalar: ['plaka_boil.jpg', 'plaka_bayou.jpg', 'plaka_hundred.jpg', 'ad_full_boil.webp', 'ad_bayou_proof.webp', 'ad_hundred_proof.webp', 'ad_free_spins.webp'] })
      .catch(e => { console.warn('sahne-oyun: intro art missing', e); });
    return girisYuk;
  }
  const ar = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  function girisKur(kind, opt) {
    opt = opt || {};
    const PX = root.PIXI, D = GIRIS[kind] || GIRIS.boil, Y = S.yerlesim, V = Y ? Y.gorunen : { x: 0, y: 0, w: 1280, h: 720 };
    const port = V.h > V.w * 1.05, cx = V.x + V.w / 2, cy = V.y + V.h / 2;
    const F = SO.serbest && SO.serbest.h > 0 ? SO.serbest : { y: V.y, h: V.h * 0.86 }, altY = Math.min(V.y + V.h, F.y + F.h);
    const g = { kind, D, V, port, cx, cy, altY, t: 0, isaret: new Set(), hazir: false };
    g.kap = new PX.Container(); g.kap.label = 'bonusGiris'; S.katman.ust.addChild(g.kap);
    g.kap.addChild(new PX.Graphics().rect(V.x - 80, V.y - 80, V.w + 160, V.h + 160).fill(D.ton));
    g.kam = new PX.Container(); g.kam.pivot.set(cx, altY); g.kam.position.set(cx, altY); g.kap.addChild(g.kam);
    g.bg = new PX.Sprite(S.doku.al(D.bg)); g.bg.anchor.set(0.5); const k = g.bgK = Math.max(V.w / 1536, V.h / 864) * 1.05; g.bg.scale.set(k); g.bg.position.set(cx, cy); g.kam.addChild(g.bg);
    g.nok = (u, v) => ({ x: g.bg.x + (u - 0.5) * 1536 * k, y: g.bg.y + (v - 0.5) * 864 * k });
    g.arka = new PX.Container(); g.kam.addChild(g.arka);
    g.isik = new PX.Sprite(S.Efekt.doku('yumusak')); g.isik.anchor.set(0.5); g.isik.blendMode = 'add'; g.isik.tint = D.isik; g.isik.alpha = 0; g.arka.addChild(g.isik);
    // the alligator in role: standing at the side of the plate, feet on the floor line
    const H = (port ? 0.36 : 0.62) * V.h, ks = H / kralTanim.size[1];
    const Pk = g.P = S.Kukla.olustur(kralTanim, {}); Pk.boyut(kralTanim.size[0] * ks, kralTanim.size[1] * ks);
    const lb = Pk.view.getLocalBounds(); g.kralW = lb.width; g.kralH = lb.height;
    g.kralX = port ? V.x + V.w * 0.74 : V.x + V.w * (kind === 'bayou' ? 0.8 : 0.2);
    g.kralY = altY - 0.02 * V.h;
    // he faces left by default; on the left side of the plate he is mirrored to face the middle
    g.kralKap = new PX.Container(); g.kralKap.addChild(Pk.view); Pk.view.position.set(-(lb.x + lb.width / 2), -(lb.y + lb.height));
    g.kralKap.position.set(g.kralX, g.kralY); if (!port && kind !== 'bayou') g.kralKap.scale.x = -1;
    g.kam.addChild(g.kralKap);
    g.on = new PX.Container(); g.kam.addChild(g.on);
    g.parc = new PX.Container(); g.kap.addChild(g.parc);
    // painted name and count (outside the camera: sharp and still once landed)
    const adTex = S.doku.al(D.ad);
    const adW = Math.min(port ? 0.92 * V.w : 0.56 * V.w, 820);
    const adX = port ? cx : (kind === 'bayou' ? V.x + V.w * 0.42 : V.x + V.w * 0.6);
    g.ad = new PX.Sprite(adTex); g.ad.anchor.set(0.5); g.adS = adW / adTex.width; g.ad.scale.set(g.adS); g.ad.alpha = 0;
    g.adPos = { x: adX, y: V.y + (port ? 0.08 : 0.16) * V.h + adTex.height * g.adS * 0.4 };
    g.ad.position.set(g.adPos.x, g.adPos.y); g.kap.addChild(g.ad);
    g.say = new PX.Container(); g.kap.addChild(g.say);
    const rakH = port ? 0.075 * V.h : 0.13 * V.h; g.rakH = rakH;
    g.sayi = sayiYap(rakH); g.say.addChild(g.sayi.view);
    const fsT = S.doku.al('ad_free_spins'); g.fs = new PX.Sprite(fsT); g.fs.anchor.set(0.5, 0); g.fs.scale.set(Math.min(rakH * 0.9 / fsT.height, adW * 0.7 / fsT.width)); g.fs.y = rakH * 0.55; g.say.addChild(g.fs);
    g.sayPos = { x: g.adPos.x, y: g.adPos.y + adTex.height * g.adS * 0.5 + rakH * 0.62 };
    g.say.position.set(g.sayPos.x, g.sayPos.y); g.say.alpha = 0; if (opt.toplam) g.say.visible = false;
    if (opt.toplam) g.cizgiY = g.adPos.y + adTex.height * g.adS * 0.5 + (port ? 0.075 : 0.11) * V.h + (opt.capped ? 0.06 * V.h : 0);
    // per-kind props: the steam column (boil), fireflies (bayou), rays (hundred)
    g.buhar = Array.from({ length: 12 }, (_, i) => { const b = new PX.Sprite(S.doku.al(['cloudA', 'cloudB', 'cloudC'][i % 3])); b.anchor.set(0.5); b.alpha = 0; b.__i = i; g.arka.addChild(b); return b; });
    g.sinek = Array.from({ length: kind === 'bayou' ? 18 : 8 }, (_, i) => { const s = new PX.Sprite(S.doku.al('glow_green')); s.anchor.set(0.5); s.blendMode = 'add'; s.tint = 0xe0ff80; s.alpha = 0; s.__i = i; g.on.addChild(s); return s; });
    g.deger = null; g.pop = 0;
    return g;
  }
  function rakamYaz(g, v) { if (g.deger === v) return; g.deger = v; g.pop = 1; g.sayi.kur(v); }
  function poz(g, t) {
    const D = g.D, T = D.T, V = g.V, sar = Math.sin, son = t >= T, k = g.bgK;
    const bir = (ad, at, fn) => { if (t >= at && !g.isaret.has(ad)) { g.isaret.add(ad); if (!g.sessiz) fn(); } };
    g.kap.alpha = ar(t, 0, 0.2) * (g.sonAlfa == null ? 1 : g.sonAlfa);
    const it = S.ease.out(ar(t, 0, T)), nefes = son ? sar((t - T) * 1.3) * 0.004 : 0;
    const odak = g.nok(0.5, 0.45);
    g.kam.scale.set(1 + 0.07 * it + nefes + (g.zoomEk || 0)); g.kam.position.set(g.cx + (g.cx - odak.x) * 0.04 * it, g.altY);
    const pat = ar(t, D.patla, D.patla + 0.15);
    g.bg.tint = 0xffffff;
    g.isik.position.set(odak.x, odak.y); g.isik.width = g.isik.height = (420 + 300 * pat) * k * (1 + 0.05 * sar(t * 5)); g.isik.alpha = 0.2 + 0.45 * pat * (1 - 0.4 * ar(t, D.patla + 0.3, T));
    // the steam column / mist: clouds rise from the still's mouth after the burst
    g.buhar.forEach(b => { const f = ((t * 0.5 + b.__i / 12) % 1), v = pat; const x0 = odak.x + (b.__i % 2 ? -1 : 1) * (20 + 140 * f) * k, y0 = odak.y + 80 * k - f * 520 * k;
      b.position.set(x0, y0); b.scale.set(k * (0.6 + 1.6 * f)); b.alpha = v * (g.kind === 'bayou' ? 0.35 : 0.7) * Math.sin(f * Math.PI); b.tint = g.kind === 'hundred' ? 0xffd0a0 : g.kind === 'bayou' ? 0xd8fff0 : 0xffffff; });
    g.sinek.forEach(s => { const a = s.__i * 2.4 + t * (0.6 + 0.05 * s.__i), r = (0.18 + 0.03 * (s.__i % 5)) * V.w * (1 - 0.3 * ar(t, 0, 1.2));
      s.position.set(odak.x + Math.cos(a) * r, odak.y + Math.sin(a * 1.3) * r * 0.45); s.scale.set(0.45 * k * 2 * (0.6 + 0.4 * sar(t * 4 + s.__i))); s.alpha = ar(t, 0.2, 0.8) * (0.4 + 0.4 * sar(t * 3 + s.__i)) * (g.kind === 'bayou' ? 1 : 0.6); });
    if (g.kind === 'hundred' && pat > 0 && !g.isin && !g.sessiz) g.isin = S.Efekt.isinlar(odak.x, odak.y, { yaricap: 620 * k, renk: 0xffb040, alfa: 0.34, katman: g.arka });
    bir('giris', 0.1, () => { cal('sig_' + g.kind); });
    bir('vana', 0.45, () => { g.P.tepki('vana'); });
    bir('patla', D.patla, () => { g.P.tepki('bonus'); cal('gator_laugh', { vol: 0.9 }); g.sars = { t0: t, guc: g.kind === 'bayou' ? 4 : 10, sure: 0.35 };
      if (g.kind === 'bayou') { cal('heat_tick', { semis: 6 }); S.Efekt.patlat('kivilcim', odak.x, odak.y, { adet: 24, doku: 'fly1', yon: -90, yayilim: 160, yercekimi: -40, katman: g.parc, olcek: [0.08 * k * 2, 0.14 * k * 2], harman: 'normal', renk: 0xffffff, ambient: true }); }
      else { cal('lid_lift'); S.Efekt.patlat('para', odak.x, odak.y, { adet: g.kind === 'hundred' ? 30 : 18, hiz: [420, 860], yon: -90, yayilim: 70, yercekimi: 1300, olcek: [0.1 * k * 2.2, 0.17 * k * 2.2], katman: g.parc, ambient: true });
        S.Efekt.patlat('kivilcim', odak.x, odak.y, { adet: 26, katman: g.parc, renk: g.kind === 'hundred' ? [0xffd040, 0xff5a20] : [0xffffff, 0xffe0a0], olcek: [0.3 * k * 2, 0.6 * k * 2], ambient: true }); } });
    bir('ad', D.adAn, () => { cal('mult_hit', { semis: g.kind === 'hundred' ? 9 : 4 }); S.Efekt.sokHalkasi(g.adPos.x, g.adPos.y, { yaricap: 300, renk: D.isik, sure: 0.45, katman: g.parc }); });
    if (g.zoomEk) g.kam.scale.set(g.kam.scale.x);
    if (g.sars) { const u = (t - g.sars.t0) / g.sars.sure; if (u >= 1 || u < 0) g.sars = null; else { const a = g.sars.guc * (1 - u) * (1 - u), w = 2 * Math.PI * 34 * (t - g.sars.t0); g.kam.x += a * sar(w); g.kam.y += a * Math.cos(w * 0.83); } }
    // the name: boil slams down from big, bayou rises out of the mist, hundred drops tilted and bounces
    const ak = ar(t, D.adAn - 0.05, D.adAn + 0.45), ae = S.ease.back(ak);
    if (g.kind === 'boil') { g.ad.scale.set(g.adS * (1.8 - 0.8 * S.ease.out(ak))); g.ad.rotation = 0; g.ad.position.set(g.adPos.x, g.adPos.y); }
    else if (g.kind === 'bayou') { g.ad.scale.set(g.adS * (0.7 + 0.3 * ae)); g.ad.rotation = 0; g.ad.position.set(g.adPos.x, g.adPos.y + (1 - ae) * 80); }
    else { g.ad.scale.set(g.adS * (0.3 + 0.7 * ae)); g.ad.rotation = (1 - ak) * -0.3; g.ad.position.set(g.adPos.x, g.adPos.y - (1 - ae) * 100); }
    g.ad.alpha = Math.min(1, ak * 4);
    if (son) g.ad.y = g.adPos.y + sar((t - T) * 1.6) * 3;
    const sk = S.ease.back(ar(t, D.sayAn, D.sayAn + 0.35)); g.say.alpha = Math.min(1, ar(t, D.sayAn, D.sayAn + 0.12)); g.say.scale.set(0.6 + 0.4 * sk);
    g.pop = Math.max(0, g.pop - 0.12); g.sayi.view.scale.set(1 + 0.22 * g.pop);
    if (son && !g.hazir) { g.hazir = true; SO.sayac.giris = (SO.sayac.giris || 0) + 1; }
    if (g.toplam) { g.isik.alpha *= 0.45; for (const b of g.buhar) b.alpha *= 0.5;
      if (g.capped) bir('maks', T - 0.1, () => { const c = g.nok(0.5, 0.2); S.Efekt.patlat('para', c.x, c.y, { adet: 40, hiz: [380, 900], yon: -90, yayilim: 160, yercekimi: 1300, olcek: [0.1 * k * 2.2, 0.17 * k * 2.2], katman: g.parc, ambient: true });
        if (!g.isin) g.isin = S.Efekt.isinlar(odak.x, odak.y, { yaricap: 620 * k, renk: 0xffd36a, alfa: 0.3, katman: g.arka }); }); }
  }
  function girisTik(dt) {
    const g = G0; if (!g || g.bitti) return;
    g.t += dt / 1000; poz(g, g.t); if (g.sayKontrol) g.sayKontrol();
    if (g.t >= g.D.T && girisCoz && (g.sayildi || g.atlandi)) { const c = girisCoz; girisCoz = null; c(); }
  }
  /* oyun.bonusGiris(ctx) -> Promise: resolves on the held last frame (name and count standing). ctx: ui-core API.md §3 */
  async function bonusGiris(ctx) {
    ctx = ctx || {}; await girisYukle();
    if (G0) girisSil();
    if (!SO.girisTikVar) { SO.girisTikVar = true; S.every(dt => girisTik(dt), { ambient: true }); }
    const g = G0 = girisKur(ctx.kind); SO.sayac.girisTur = Object.assign(SO.sayac.girisTur || {}, { [ctx.kind]: ((SO.sayac.girisTur || {})[ctx.kind] || 0) + 1 });
    SO.giris = { kind: ctx.kind, ad: g.D.ad, spins: ctx.spins, sosyal: !!ctx.sosyal };
    const n = ctx.spins || 0, say = () => {
      if (g.sayBasladi) return; g.sayBasladi = true;
      Promise.resolve(ctx.say ? ctx.say((v, done) => { if (g.atlandi && !done) return; rakamYaz(g, done ? n : v); if (!done && !g.atlandi) cal('count_tick', { vol: 0.5, semis: Math.min(8, v) }); }) : null).then(() => { g.sayildi = true; rakamYaz(g, n); });
    };
    rakamYaz(g, 1);
    poz(g, 0);
    if (ctx.hizli) { g.sessiz = true; g.t = g.D.T; rakamYaz(g, n); g.sayildi = true; say(); poz(g, g.t); return; }
    ctx.atla && ctx.atla(() => { if (g.bitti) return; g.atlandi = true; g.sessiz = true; g.t = Math.max(g.t, g.D.T); rakamYaz(g, n); say(); poz(g, g.t); g.sessiz = false; });
    g.sayKontrol = () => { if (g.t >= g.D.sayAn) say(); };
    return new Promise(res => { girisCoz = res; });
  }
  /* oyun.bonusGirisBitti({ kind, hizli }): the camera pushes on into the scene while the steam wall rolls over; under it the scene
     goes, the bonus palette, music, gauge and thermometer are set; the steam rolls away. */
  async function bonusGirisBitti(o) {
    o = o || {}; const g = G0, e = st && st.girisE;
    if (g && !o.hizli) { SO.sayac.gecis++; S.tween(0.5, u => { if (!g.bitti) g.zoomEk = 0.12 * u; }, S.ease.in, { ambient: true }); }      // the way in at real speed
    if (st && e) { st.girisGecti = true; if (o.hizli) { girisSil(); durum.bonus = true; tahta.kazancTemizle(true); sonGen++; paletKur(e.kind); if (e.rows) { tahtaSec(e.rows, st.tahtaDizi && st.tahtaDizi[0] && st.tahtaDizi[0].length === e.rows ? st.tahtaDizi : null); kapakKoy(e.rows, false); } olcerKur0(e.pressure || 0); termoYaz(e.heat == null ? null : e.heat, false); if (root.Ses && root.Ses.muzik) root.Ses.muzik(e.kind === 'hundred' ? 'gizli' : 'bonus'); } else await bonusGecis(true, e, girisSil); }
    else girisSil();
  }
  /* oyun.sayimSahnesi(tur, ctx): the bonus total is the bonus's own scene played again; the kit writes the amount on the line
     where the free-spins count stood (ctx.yer), a soft dark pool behind it keeps it readable; the alligator laughs at the end. */
  async function sayimSahnesi(tur, ctx) {
    ctx = ctx || {}; if (tur !== 'bonustotal') return;
    await girisYukle(); if (G0) girisSil();
    if (!SO.girisTikVar) { SO.girisTikVar = true; S.every(dt => girisTik(dt), { ambient: true }); }
    const kind = GIRIS[ctx.kind] ? ctx.kind : (st && GIRIS[st.bonus] ? st.bonus : 'boil');
    const g = G0 = girisKur(kind, { toplam: true, capped: !!ctx.capped }); g.toplam = true; g.sayildi = true; g.capped = !!ctx.capped;
    const V = g.V, yer = Math.max(0.15, Math.min(0.9, (g.cizgiY - V.y) / V.h));
    if (ctx.yer) ctx.yer(yer);
    const PX = root.PIXI, h = g.havuz = new PX.Sprite(S.Efekt.doku('yumusak')); h.anchor.set(0.5); h.tint = 0x000000; h.alpha = 0.55;
    h.width = Math.min(V.w * 0.92, 980); h.height = g.rakH * (g.capped ? 3.4 : 2.6); h.position.set(V.x + V.w / 2, V.y + yer * V.h); g.kap.addChildAt(h, g.kap.getChildIndex(g.ad));
    // the kit sets its panel top at yer x the height of the moment layer (which ends above the bar), not of the screen: once the kit's
    // amount is laid out, move the line so the amount's middle lands on the scene's line (hedef, a screen fraction)
    const hedef = yer, duzelt = () => { try {
      const a = document.querySelector('[data-ui="bonustotal-amount"]'), pn = document.querySelector('[data-ui="bonustotal-panel"]');
      const ra = a && a.getBoundingClientRect(), rp = pn && pn.getBoundingClientRect(); if (!ra || !rp || !ra.height || !rp.height || g.bitti) return;
      const kb = (pn.offsetParent || document.documentElement).getBoundingClientRect(), off = (ra.top + ra.bottom) / 2 - (rp.top + rp.bottom) / 2;
      const y2 = Math.max(0.15, Math.min(0.9, (hedef * innerHeight - off - kb.top) / Math.max(1, kb.height)));
      if (SO.toplam && Math.abs(y2 - SO.toplam.yer) > 0.002) { ctx.yer(y2); SO.toplam.yer = +y2.toFixed(3); } } catch (e) { /* no kit layout: the line stays */ } };
    SO.sayac.toplamSahne = (SO.sayac.toplamSahne || 0) + 1; SO.toplam = { kind, capped: g.capped, yer: +yer.toFixed(3), hedef: +yer.toFixed(3), otomatik: !!ctx.otomatik, sosyal: !!ctx.sosyal };
    if (ctx.yer && typeof document !== 'undefined') duzelt();
    if (ctx.sayim) ctx.sayim((v, bitti) => { if (!g.duzeldi && ctx.yer) { g.duzeldi = true; duzelt(); } if (!bitti || g.bitti || g.sevindi) return; g.sevindi = true; g.P.tepki('bonus'); cal('gator_laugh', { vol: 0.9 }); });
    poz(g, 0);
    if (ctx.hizli) { g.sessiz = true; g.t = g.D.T; poz(g, g.t); return; }
    if (ctx.otomatik) { g.sessiz = true; g.t = Math.max(0, g.D.T - 1.3); poz(g, g.t); g.sessiz = false; }
    if (ctx.atla) ctx.atla(() => { if (g.bitti) return; g.atlandi = true; g.sessiz = true; g.t = Math.max(g.t, g.D.T); poz(g, g.t); g.sessiz = false; });
    return new Promise(res => { girisCoz = () => { if (ctx.yer) duzelt(); res(); }; });
  }
  async function sayimSahnesiBitti(tur, o) {
    o = o || {}; const g = G0; if (!g || !g.toplam) return;
    if (o.hizli) { girisSil(); return; }
    await S.tween(0.45, (e, u) => { if (!g.bitti) g.sonAlfa = 1 - u; }, S.ease.in, { ambient: true });
    if (G0 === g) girisSil();
  }
  function girisSil() { const g = G0; G0 = null; girisCoz = null; if (!g) return; g.bitti = true; if (g.isin) { try { g.isin.kapat(0.01); } catch (e) { /* */ } } try { g.P.yokEt(); } catch (e) { /* */ } if (!g.kap.destroyed) g.kap.destroy({ children: true }); }

  // ---- what the shell tells the stage ----
  // every sound loop closes on slam and skip too (kit bug: tahta.js slam sends no anticipation_end; ORTAK-4aralik rule 28)
  const donguKapat = () => { if (root.Ses && root.Ses.dur) { root.Ses.dur('anticipation', 0.08); root.Ses.dur('antic_loop', 0.08); } };
  function slam() { donguKapat(); if (!st || st.slam) return; st.slam = true; tahta.slam(); S.saat.slam(true); cal('slam_stop'); }
  function skip() { donguKapat(); if (!st || !st.bonus) return; st.gec = true; tahta.slam(); S.saat.skip(true); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; for (const t of Object.values(tahtalar)) t.turbo = turboMu(); S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 1.8 : durum.turbo === 1 ? 1.25 : 1)); }
  function bosta(d) { if (d === 'bosta' && !durum.mesgul) maskotDinlen(); }
  function basla() { /* the first event of the session comes from the player's first spin; the stage lives on its own already */ }

  // ---- the board core's sound names -> the pack's (a null is a deliberate silence: the stage plays its own there)
  function sesCevir(ad, op) {
    op = op || {};
    if (ad === 'drop_land') { if (st && st.faz === 'reveal' && !(st.sessizKolon && st.sessizKolon.has(op.reel)) && sesAralik('col_stop', 110)) { const c = op.reel | 0; return ['col_stop', { semis: [0, 2, 4, 5, 7, 9, 11][c] || 0, pan: (c - 3) / 4 }]; } return null; }
    if (ad === 'drop_out') return st && st.faz === 'reveal' ? ['spin_start', {}] : null;
    if (ad === 'reel_stop') return ['col_stop', op];
    if (['pop', 'win', 'anticipation', 'anticipation_end', 'transform', 'spin_start'].includes(ad)) return null;
    return [ad, op];
  }

  Object.assign(SO, { bonusGiris, bonusGirisBitti, sayimSahnesi, sayimSahnesiBitti, GIRIS, yukle, yerlestir, oynat, slam, skip, hiz, bosta, basla, kademe, kutu, logoKutu, maskotKutu, sesCevir, OLAY, SEMBOLLER, dusmeTahtasi, mT,
    ibreCik, olcerKur0, termoYaz, kapakKoy, tahtaSec, GRID, HOLE, CELL, pencere: () => lay });
  SO.parcaKutulari = parcaKutulari;
  Object.defineProperties(SO, { tahta: { get: () => tahta }, tahtalar: { get: () => tahtalar }, maskot: { get: () => maskot }, durum: { get: () => durum }, komp: { get: () => komp }, st: { get: () => st }, sahneGiris: { get: () => G0 },
    kralKutu: { get: () => kralKutu }, kralCapa: { get: () => kralCapa }, olcer: { get: () => olcer }, termo: { get: () => termo }, kapak: { get: () => kapak }, arka: { get: () => arka } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
