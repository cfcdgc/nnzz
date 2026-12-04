/* sahne-oyun.js — Rat Knotwork (BunsGame game 11): the stage. Everything the player sees under the bar, built on the shared
   stage core (game/sahne/, a copy of kits/sahne) with the game's painted art (game/assets/art) and the animation definitions
   (game/assets/semboller/*.json, game/assets/maskot.json; written by the animation pass, only wired here).
     1. SahneOyun.yukle()      Sahne.kur + textures + definitions + sewer background + cast-iron grate board + the Rat King
                               (cut-out puppet hanging on the right post) + the tail knot with its gang rats and brass tag
     2. SahneOyun.yerlestir()  fits the composition into the shell's free area (landscape: logo | grate | King + knot;
                               portrait: logo and King above the grate)
     3. SahneOyun.oynat()      the event player: one handler per engine event (math/OLAYLAR.md), in the book's order
     4. the knot: every tumble ties one more rat to the King's tail, the brass tag shows the real multiplier (painted digits)
     5. transitions (a manhole lid rolls over the screen into and out of a bonus) and the big-win celebration behind the card
   The stage never touches the bar, the balance or a card: it calls the hooks the shell hands to playRound (ui-core API.md §3).
   It never formats money itself: SahneOyun.para is set by oyun.js (the shell's formatter). Sounds go through Sahne.sfx and
   SahneOyun.cal (oyun.js binds both to the one sound engine); SahneOyun.sesCevir maps the board core's names to the pack's. */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const E = root.RatKnotworkEngine || root.Motor;
  const COLS = 7, ROWS = 6, CELL = 87;
  const SEMBOLLER = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1', 'W', 'S'];
  const DOSYA = { L1: 'L10', L2: 'LJ', L3: 'LQ', L4: 'LK', L5: 'LA', H1: 'H1', H2: 'H2', H3: 'H3', H4: 'H4', W: 'W', S: 'S' };
  const IZ = { L1: 0x2ed3d0, L2: 0xa6e22e, L3: 0xa35cff, L4: 0xff8a1f, L5: 0xff3a3a, H4: 0x3b6bff, H3: 0xffc21a, H2: 0xff6fb5, H1: 0xff2a4a, W: 0xb05cff };
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));
  // art/parcalar.json "tahta": the frame is 688 x 618 at 1280 (texture x0.5), its hole [34, 54, 660.5, 578]; the K2 place (296, 8)
  const FRAME = { x: 296, y: 8, w: 688, h: 618 };
  const HOLE = { x: 330, y: 62, w: 626.5, h: 524 };
  const GRID = { x: HOLE.x + HOLE.w / 2 - COLS * CELL / 2, y: HOLE.y + HOLE.h / 2 - ROWS * CELL / 2, w: COLS * CELL, h: ROWS * CELL };
  // the composition boxes fitted into the free area. Landscape = the K2 screen (logo column, grate, King and knot on the right);
  // portrait = the grate at full width with the logo and the King above it
  const FIT_L = { x: 0, y: 0, w: 1280, h: 632 };
  const FIT_P = { x: 286, y: -452, w: 760, h: 1084 };
  const KRAL_OLCEK = 0.34;                        // art: the King at 0.34 of his definition units on the 1280 screen (0.38 put his crown off the top: karar ajan)
  const KNOT_OLCEK = 0.36;
  const GORUNEN_FARE = 6;                         // chief: at most 6 rats on the knot; the tag carries the real count
  const PALET = { base: 'arka_uzak', race: 'arka_rat_race', court: 'arka_sewer_court', king: 'arka_king_drains', squeak: 'arka_big_squeak', mystery: 'arka_mystery_grate' };
  const GLIF = { x: 'x', '.': 'g_dot', ',': 'g_comma', '+': 'g_plus' }; for (let d = 0; d < 10; d++) GLIF[d] = String(d);

  const SO = { hazir: false, para: v => String(v), cal: () => null, sonBonus: null, esikler: { big: 20, mega: 60, epic: 200 },
    sayac: { tur: 0, olay: {}, kutlama: 0, gecis: 0, sondur: 0, sonen: 0, sondurIs: 0, fare: 0, dagilma: 0, pence: 0, damga: 0, beklenti: 0, bosta: 0, kayip: 0, bonusSay: 0, bonusSayKind: null, tekne: 0, kademe: 0 } };
  let kralAsma = null, P = null, tahta = null, maskot = null, dugum = null, komp = null, arka = null, logo = null, bolge = null, ip = null, kralKutu = null, cerceve = null;
  let durum = { bonus: false, turbo: 0, hizli: false, mesgul: false, palet: 'base', port: false }, st = null, kutlama = null;
  const tanimlar = {};
  const cal = (ad, op) => SO.cal(ad, op);
  const turboMu = () => durum.turbo > 0 || durum.hizli;
  const efekteGore = (obj, p) => S.katman.efekt.toLocal(obj.toGlobal(p || { x: 0, y: 0 }));
  const kompGore = p => S.katman.efekt.toLocal(komp.toGlobal(p));
  const olcek = () => (komp ? komp.scale.x : 1);
  // the board after a tumble: per column the new symbols (top to bottom) above the survivors (OLAYLAR.md "tumble")
  const dusmeTahtasi = (onceki, kalkan, drop) => onceki.map((col, c) => (drop[c] || []).concat(col.filter((id, r) => !kalkan.has(c * ROWS + r))));
  const kopya = b => b.map(c => c.slice());

  // =====================================================================================================================
  // 1. loading and building
  // =====================================================================================================================
  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: 0x10161c });
    S.saat.setSpeed(HIZ);
    ilerleme(0.08);
    const oku = async yol => { const r = await fetch(yol); if (!r.ok) throw new Error('not found: ' + yol); return r.json(); };
    P = await oku('assets/art/parcalar.json');
    const dosyalar = ['logo.webp', 'tahta/cerceve.webp', 'tahta/izgara_cubuk.webp',
      'sahne/arka_uzak.jpg', 'sahne/arka_yakin.webp', 'sahne/arka_rat_race.jpg', 'sahne/arka_sewer_court.jpg', 'sahne/arka_king_drains.jpg', 'sahne/arka_big_squeak.jpg', 'sahne/arka_mystery_grate.jpg',
      'sahne/lamp.webp', 'sahne/pipe.webp', 'sahne/coins.webp', 'sahne/zincir.webp', 'sahne/halka.webp',
      'efekt/coin.webp', 'efekt/sparkle.webp', 'efekt/splash.webp', 'efekt/dust.webp', 'efekt/coin_burst.webp', 'efekt/isik_huzmesi.webp',
      'dugum/knot.webp', 'dugum/tag.webp', 'dugum/tail_seg.webp', 'dugum/tail_tip.webp', 'dugum/tail_ring.webp',
      'bonus/rat_race.webp', 'bonus/sewer_court.webp', 'bonus/king_drains.webp', 'bonus/big_squeak.webp', 'bonus/mystery_grate.webp', 'bonus/gutter_run.webp'];
    for (let i = 1; i <= 8; i++) dosyalar.push('dugum/gang' + i + '.webp');
    for (const c of ['x', 0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) dosyalar.push('glif/' + c + '.webp');
    for (const id of SEMBOLLER) dosyalar.push('semboller/' + DOSYA[id] + '.webp');
    for (const p of Object.values(P.semboller)) for (const q of p.parts) if (q.tex) dosyalar.push(q.tex + '.webp');
    for (const p of P.maskot.parts) if (p.tex) dosyalar.push(p.tex + '.webp');
    SO.dokular = await S.doku.yukle({ taban: 'assets/art/', dosyalar: [...new Set(dosyalar)] });
    ilerleme(0.55);
    const [sem, mk] = await Promise.all([Promise.all(SEMBOLLER.map(id => oku('assets/semboller/' + id + '.json'))), oku('assets/maskot.json')]);
    SEMBOLLER.forEach((id, i) => { tanimlar[id] = sem[i]; S.Sembol.tanimla(id, sem[i]); });
    ilerleme(0.75);
    glifKur();
    S.Efekt.dokuKoy('para', S.doku.al('coin'));
    arkaKur(); kompKur(); tahtaKur(); kralKur(mk); dugumKur(); logoKur(); bostaSira();
    S.dinle('fit', diz); diz();
    S.every((dt, t) => { kralSalla(t / 1000); ipCiz(); }, { ambient: true });
    if (o.host && o.host.addEventListener) o.host.addEventListener('pointerdown', dokunus);
    S.test.kaydet('oyun', () => ({ bonus: durum.bonus, palet: durum.palet, turbo: durum.turbo, mesgul: durum.mesgul, port: durum.port, sayac: SO.sayac,
      maskot: maskot ? maskot.durum : null, dugum: dugum ? { fare: dugum.fare, carpan: dugum.carpan, gorunen: dugum.ratlar.filter(r => r.visible).length, kunye: dugum.sayi.metin } : null,
      kutlama: !!kutlama, kutu: kutu(), logo: logoKutu(), kral: maskotKutu() }));
    ilerleme(1); SO.hazir = true;
    girisYukle();                                   // the bonus intro art loads in the background (§6)
  }

  // painted digits come from the art (glif/x, 0-9); the decimal point, comma and plus are drawn here in the same look
  // (cream fill, thick ink outline), at the digits' own texture height so they sit on the same baseline
  function glifKur() {
    const t0 = S.doku.al('0'), H = Math.max(32, t0.height || 128), PX = root.PIXI;
    const yap = (ad, w, ciz) => { const c = root.document.createElement('canvas'); c.width = Math.round(w * H); c.height = H; const g = c.getContext('2d');
      g.lineJoin = 'round'; g.lineCap = 'round'; ciz(g, c.width, H); S.doku.koy(ad, PX.Texture.from(c)); };
    const boya = (g, yol, lw) => { g.strokeStyle = '#140d08'; g.lineWidth = lw; yol(); g.stroke(); g.fillStyle = '#fff1d2'; yol(); g.fill(); };
    yap('g_dot', 0.34, (g, w, h) => boya(g, () => { g.beginPath(); g.arc(w / 2, h * 0.78, h * 0.095, 0, Math.PI * 2); }, h * 0.07));
    yap('g_comma', 0.34, (g, w, h) => boya(g, () => { g.beginPath(); g.moveTo(w / 2 - h * 0.09, h * 0.7); g.lineTo(w / 2 + h * 0.1, h * 0.7); g.lineTo(w / 2 - h * 0.03, h * 0.95); g.closePath(); }, h * 0.07));
    yap('g_plus', 0.6, (g, w, h) => boya(g, () => { const a = h * 0.07, b = h * 0.22, cx = w / 2, cy = h * 0.52; g.beginPath(); g.rect(cx - a, cy - b, 2 * a, 2 * b); g.rect(cx - b, cy - a, 2 * b, 2 * a); }, h * 0.06));
  }
  const sayiYap = (yuk, bicim) => S.Efekt.sayi(GLIF, Object.assign({ yukseklik: yuk, aralik: -0.06, hizala: 0.5 }, bicim ? { bicim } : {}));

  // ---- background: the painted sewer tunnel (far, slow parallax), two swinging sodium lamps with their light shafts, a rusty
  // pipe pouring water, the walkway and the canal under the bar. BIG, SLOW, READABLE motion (ORTAK-2aralik §2.5): the lamps
  // swing on their chains (5-6 s), the shafts sweep the wall with them, the water pours out of the pipe's mouth and arcs down
  // (code-drawn ribbon, moving highlights), splashes at its foot. No flicker haze.
  // Owner 2 Dec night (visual gate): the water ran out of the pipe's underside (now: out of the mouth, curving down); a lamp
  // hung right behind the King's head and read as a second hat on a chain (now: a lamp only hangs where it touches neither the
  // logo, the board nor the King, else it is not shown); the rowing rat was buried behind the bar (removed: the canal is under
  // the bar at every size, there is no water to row on that stays in view).
  function arkaKur() {
    const PX = root.PIXI, K = S.katman.arka, Ef = S.Efekt;
    arka = { __n: 0, kap: new PX.Container(), uzak: new PX.Container(), orta: new PX.Container(), yakin: new PX.Container() };
    arka.bg = new PX.Sprite(S.doku.al(PALET.base)); arka.uzak.addChild(arka.bg);
    arka.kap.addChild(arka.uzak, arka.orta, arka.yakin); K.addChild(arka.kap);
    arka.lambalar = [0, 1].map(i => {
      const kap = new PX.Container(), l = new PX.Sprite(S.doku.al('lamp')), h = new PX.Sprite(S.doku.al('isik_huzmesi'));
      l.anchor.set(0.5, 0); h.anchor.set(0.5, 0); h.blendMode = 'add'; h.alpha = 0.55; h.tint = 0xffd27a;
      kap.addChild(h, l); kap.__l = l; kap.__h = h; kap.__p = [5.6, 4.9][i]; kap.__f = i * 1.7; kap.__a = [5.5, 4.5][i] * Math.PI / 180;
      arka.orta.addChild(kap); return kap; });
    arka.boru = new PX.Sprite(S.doku.al('pipe')); arka.boru.anchor.set(0, 0.5);
    arka.su = new PX.Graphics(); arka.su.label = 'su';
    arka.orta.addChild(arka.boru, arka.su);
    arka.yol = new PX.Sprite(S.doku.al('arka_yakin')); arka.yakin.addChild(arka.yol);
    arka.para = [0, 1].map(i => { const s = new PX.Sprite(S.doku.al('coins')); s.anchor.set(0.5, 1); if (i) s.scale.x = -1; arka.yakin.addChild(s); return s; });
    // the mood (Mystery purple, the bonus colours) tints the background only: the board, the King and the knot keep their light
    // (audit 2 Dec night K8: the shared tint layer darkened the whole screen ~40 % during the Mystery spin, board included)
    arka.ruh = Ef.renkKatmani({ katman: arka.kap });
    arka.paralaks = Ef.ortam.paralaks([{ view: arka.uzak, derinlik: 0.2 }, { view: arka.orta, derinlik: 0.5 }, { view: arka.yakin, derinlik: 1 }], { genlik: [36, 8], periyot: 20 });
    arka.sayac = S.every((dt, t) => arkaYasa(t / 1000), { ambient: true });
    arka.yasam = Ef.ortam.yasam({ aralik: [5, 10], ilk: 2.5, olaylar: [{ agirlik: 1, yap: () => { suDalga = 1; sicrama(3); } }] });
  }
  function arkaYasa(t) {
    for (const l of arka.lambalar) { l.rotation = l.__a * Math.sin(t * 2 * Math.PI / l.__p + l.__f); l.__h.alpha = 0.42 + 0.12 * Math.sin(t * 0.9 + l.__f); }
    if (arka.su && arka.su.visible) suCiz(t);
    if (logo) { const k = 1 + 0.018 * Math.sin(t * 2 * Math.PI / 4.2); logo.spr.scale.set(logo.olcek * k * (logo.pop || 1), logo.olcek / k * (logo.pop || 1)); }
    if (dugum) dugumYasa(t);
    if (++arka.__n % 150 === 0 && Math.random() < 0.5) sicrama(1);
  }
  // the water: out of the pipe's mouth (the lower lip of the dark opening), a ballistic arc that curves down onto the walkway.
  // Ink outline, flat turquoise, a pale core and white highlight dashes running along it (the flow). suDalga: a surge (bigger arc).
  let suDalga = 0;
  function suYol() {
    const s = arka.suGeo; if (!s) return [];
    const k = 1 + 0.18 * suDalga, pts = [], n = 22;
    for (let i = 0; i <= n; i++) { const u = i / n, tt = u * s.T; pts.push({ x: s.x0 + s.vx * k * tt, y: s.y0 + s.vy * tt + 0.5 * s.g * tt * tt }); }
    return pts;
  }
  function suCiz(t) {
    const g = arka.su, s = arka.suGeo; if (!g || !s) return; g.clear();
    suDalga = Math.max(0, suDalga - 0.012);
    const pts = suYol(), n = pts.length - 1, w0 = s.w * (1 + 0.15 * suDalga);
    const genis = i => w0 * (0.78 + 0.22 * Math.cos(i / n * Math.PI * 0.5)) * (1 + 0.04 * Math.sin(t * 9 + i));
    const serit = (renk, kalin, alfa, kay) => { for (let i = 0; i < n; i++) { const a = pts[i], b = pts[i + 1]; g.moveTo(a.x + (kay || 0), a.y).lineTo(b.x + (kay || 0), b.y).stroke({ width: genis(i) * kalin, color: renk, alpha: alfa == null ? 1 : alfa, cap: 'round', join: 'round' }); } };
    serit(0x140d08, 1.0 + 0.32 * (6 / w0)); serit(0x29bfc4, 0.78); serit(0x8ff3ee, 0.36, 0.9, -w0 * 0.12);
    // the flow: short white dashes running down the arc
    const L = []; let acc = 0; L.push(0); for (let i = 1; i <= n; i++) { acc += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); L.push(acc); }
    const dash = w0 * 0.9, bos = w0 * 1.6, faz = (t * w0 * 7) % (dash + bos);
    for (let d0 = -faz; d0 < acc; d0 += dash + bos) {
      const a = Math.max(0, d0), b = Math.min(acc, d0 + dash); if (b <= a) continue;
      const at = q => { let i = 1; while (i < n && L[i] < q) i++; const u = (q - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * u, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * u }; };
      const p = at(a), q = at(b); g.moveTo(p.x + w0 * 0.12, p.y).lineTo(q.x + w0 * 0.12, q.y).stroke({ width: w0 * 0.14, color: 0xffffff, alpha: 0.85, cap: 'round' });
    }
    const uc = pts[n]; arka.suUc = uc;
    g.ellipse(uc.x, uc.y, w0 * 1.1, w0 * 0.28).stroke({ width: 3, color: 0x140d08 }).fill({ color: 0x8ff3ee, alpha: 0.9 });
  }
  // splash puffs at the foot of the stream (background layer, ambient clock; not the round's particle pool)
  function sicrama(n) {
    if (!arka || !arka.suUc || !arka.su.visible) return; const PX = root.PIXI, x0 = arka.suUc.x, y0 = arka.suUc.y + 4;
    if (n > 1) cal('water_splash', { vol: 0.3 });
    for (let i = 0; i < n; i++) { const p = new PX.Sprite(S.doku.al('splash')); p.anchor.set(0.5, 1); p.tint = 0xbff6ff; arka.orta.addChild(p);
      const yon = (i % 2 ? 1 : -1) * (0.4 + Math.random()), k0 = (arka.suGeo ? arka.suGeo.bk : 0.36) * 0.55;
      S.tween(0.8, (e, u) => { if (p.destroyed) return; p.position.set(x0 + yon * 30 * u, y0 - 4); p.scale.set(k0 * (0.4 + 0.6 * u)); p.alpha = 0.8 * (1 - u); }, S.ease.out, { ambient: true }).then(() => p.destroy()); }
  }
  // the plates cover the visible area; lamps in the upper third, the pipe low on the left wall, the walkway at the bottom
  function arkaCiz() {
    const g = S.yerlesim.gorunen, bt = arka.bg.texture, W = bt.width, H = bt.height;
    const k = Math.max(g.w / W, g.h / H) * 1.06, pay = 40;
    arka.bg.scale.set(k); arka.bg.position.set(g.x + (g.w - W * k) / 2 - pay * 0.2, g.y + (g.h - H * k) / 2);
    const z = Math.min(g.w / 1280, g.h / 720) * (durum.port ? 1.3 : 1), lk = 0.36 * Math.max(0.75, z);
    lambaYer(g, lk);
    const by = durum.port ? g.y + g.h * 0.5 : g.y + g.h * 0.6, bk = 0.36 * Math.max(0.75, z);
    arka.boru.scale.set(bk); arka.boru.position.set(g.x - 6, by);
    const yt = arka.yol.texture, pad = (P.sahne.near_pad_px || 48), yk = (g.w + 2 * pay) / (yt.width - 2 * pad);
    // the floor line is the bar's top edge (the free area's bottom): at 1920x990 the walkway lay wholly under the bar and the
    // water landed on a floor nobody saw (edge measurement 2 Dec night). The walkway's top lip, the stream's foot and the coin
    // heaps now stay above it on every frame (parallax: near layer +-8, middle +-4 px)
    const fb = SO.serbest && SO.serbest.h > 0 ? Math.min(g.y + g.h, SO.serbest.y + SO.serbest.h) : g.y + g.h;
    const ust0 = durum.port ? g.y + g.h - yt.height * yk * 0.75 : g.y + g.h * (P.sahne.walkway_top_pct / 100) - 2;
    const ust = Math.min(ust0, fb - 30 * z);
    arka.yol.scale.set(yk); arka.yol.position.set(g.x - pay - pad * yk, Math.min(ust, g.y + g.h - yt.height * yk));
    // the water leaves the lower lip of the pipe's dark mouth (pipe.webp: opening x 191-407, y 84-365, centre 286,202) heading
    // out and right, and lands on the walkway (its top edge is the stream's foot)
    const bx = arka.boru.x, byy = arka.boru.y - arka.boru.texture.height * bk * 0.5, x0 = bx + 300 * bk, y0 = byy + 318 * bk;
    const zemin = Math.min(fb - 14 * z, Math.max(y0 + 80 * bk, Math.min(g.y + g.h - 30 * z, arka.yol.y + 14 * z))), gr = 2600 * bk, vx = 330 * bk, vy = 40 * bk;
    const T = (-vy + Math.sqrt(vy * vy + 2 * gr * (zemin - y0))) / gr;
    arka.suGeo = { x0, y0, vx, vy, g: gr, T, w: 60 * bk, bk };
    arka.para[0].scale.set(0.22 * z, 0.22 * z); arka.para[0].position.set(x0 + vx * T + 30 * z, Math.min(arka.yol.y + 40 * z, fb - 12 * z));
    arka.para[1].scale.set(-0.2 * z, 0.2 * z); arka.para[1].position.set(g.x + g.w - 50 * z, Math.min(arka.yol.y + 44 * z, fb - 12 * z));
    // portrait: the grate fills the width, the pipe would sit behind it (only a flange strip showed, no water) and the heaps
    // squeezed between the grate and the bar (audit 2 Dec night K10, K11): none of them is drawn there
    const yatay = !durum.port; arka.boru.visible = arka.su.visible = yatay; arka.para[0].visible = yatay; arka.para[1].visible = false;   // the right heap = the King's hoard (komp.hazine) now
    arka.__n = arka.__n || 0;
  }
  // a lamp hangs from the ceiling only where its chain, cage and light touch neither the logo, the board frame nor the King
  // (owner 2 Dec night: the right lamp hung behind the King's head and read as a helmet held by a chain). Free slots are searched
  // from the screen edges inwards; no slot -> that lamp is not drawn (its light shaft neither: no light without a source).
  function lambaYer(g, lk0) {
    // each side: the largest lamp (100 / 80 / 65 %) that hangs in a free column (logo, frame, King, knot, chain stay clear of it)
    const kutular = [], pay = 34;   // + parallax swing
    const ekle = o => { if (!o) return; const b = o.getBounds(); const a = arka.orta.toLocal({ x: b.x, y: b.y }), c = arka.orta.toLocal({ x: b.x + b.width, y: b.y + b.height }); kutular.push({ x0: Math.min(a.x, c.x), x1: Math.max(a.x, c.x), y0: Math.min(a.y, c.y), y1: Math.max(a.y, c.y) }); };
    try {
      if (logo) ekle(logo.spr); if (cerceve) ekle(cerceve); if (dugum) ekle(dugum.kap);
      if (maskot) { const v = kralAsma && kralAsma.visible; if (v) kralAsma.visible = false; ekle(maskot.view); if (v) { kralAsma.visible = true; ekle(kralAsma.halka); kutular[kutular.length - 1].y0 = -1e5; } }   // the King; the ring and the chain above it up to the top
    } catch (e) { /* first layout before the composition */ }
    const L0 = arka.lambalar[0].__l.texture, adim = 6, yer = [null, null];
    // reach from the hook at the widest swing (about the top) plus the middle layer's parallax (36 x 0.5): the lamp stays inside
    // the screen sideways on every frame (edge measurement 2 Dec night: the right lamp left the 1920 screen by 28 px). A lamp that
    // finds no slot with the full swing (5.5 / 4.5 deg) may hang closer to the edge and swing less (2.5 deg).
    for (const f of [1, 0.8, 0.65]) for (const ad of [[5.5, 4.5], [2.5, 2.5]]) {
      const lk = lk0 * f, w = L0.width * lk, h = L0.height * lk;
      const uz = i => { const a = ad[i] * Math.PI / 180; return w / 2 * Math.cos(a) + h * Math.sin(a) + 18 + 6; };
      const bos = x => kutular.every(k => x + w / 2 + pay < k.x0 || x - w / 2 - pay > k.x1 || g.y + h * 1.15 < k.y0);
      if (!yer[0]) for (let x = g.x + uz(0); x <= g.x + g.w / 2; x += adim) if (bos(x)) { yer[0] = { x, lk, a: ad[0] }; break; }
      if (!yer[1]) for (let x = g.x + g.w - uz(1); x >= g.x + g.w / 2; x -= adim) if (bos(x)) { yer[1] = { x, lk, a: ad[1] }; break; }
    }
    arka.lambalar.forEach((l, i) => { const y = yer[i]; l.visible = !!y; if (!y) return; const lk = y.lk;
      l.__a = y.a * Math.PI / 180; l.position.set(y.x, g.y - 4); l.__l.scale.set(lk); l.__h.scale.set(lk * 1.5); l.__h.position.set(0, l.__l.texture.height * lk * 0.82); });
    SO.lambalar = arka.lambalar.map((l, i) => (l.visible ? { x: Math.round(l.x), olcek: +(yer[i].lk / lk0).toFixed(2) } : null));
    SO.lambaOlcu = { g: { x: g.x, y: g.y, w: g.w }, w: L0.width * lk0, h: L0.height * lk0, kutular: kutular.map(k => [k.x0, k.y0, k.x1, k.y1].map(Math.round)) };   // qa
  }
  function ruhRenk(renk, guc, vinyet, sure) { if (!arka || !arka.ruh) return; arka.ruh.gec(renk, guc, sure); arka.ruh.vinyet(vinyet, sure); }
  function ruhSifirla(sure) { if (arka && arka.ruh) arka.ruh.sifirla(sure); }
  function paletKur(p) {
    durum.palet = p; arka.bg.texture = S.doku.al(PALET[p] || PALET.base); arkaCiz();
  }

  // ---- the composition: flat dark board floor, cast-iron bars between the columns, the board, the King (the painted frame is
  // put BETWEEN his parts: body behind the right post, raised claw in front), his tail rope, the knot, the logo
  function kompKur() {
    const PX = root.PIXI; komp = new PX.Container(); komp.label = 'komp'; S.katman.tahta.addChild(komp);
    komp.zemin = new PX.Graphics().rect(HOLE.x - 2, HOLE.y - 2, HOLE.w + 4, HOLE.h + 4).fill(0x262a33); komp.addChild(komp.zemin);
    komp.cubuk = new PX.Container(); komp.addChild(komp.cubuk);
    const bt = S.doku.al('izgara_cubuk');
    for (let c = 1; c < COLS; c++) { const b = new PX.Sprite(bt); b.anchor.set(0.5, 0); b.height = HOLE.h; b.width = Math.max(6, bt.width * HOLE.h / (bt.height || 1) * 0.55); b.position.set(GRID.x + c * CELL, HOLE.y); b.alpha = 0.9; komp.cubuk.addChild(b); }
    // a slow sodium-light sheen crosses the grate (big, slow, ambient)
    komp.parlak = new PX.Sprite(S.Efekt.doku('bant') || S.Efekt.doku('yumusak')); komp.parlak.anchor.set(0.5); komp.parlak.blendMode = 'add'; komp.parlak.tint = 0xffd27a; komp.parlak.alpha = 0.09;
    komp.parlak.width = 220; komp.parlak.height = HOLE.h * 1.6; komp.parlak.rotation = 0.32;
    const pm = new PX.Graphics().rect(HOLE.x, HOLE.y, HOLE.w, HOLE.h).fill(0xffffff); komp.addChild(pm, komp.parlak); komp.parlak.mask = pm;
    komp.tahtaKap = new PX.Container(); komp.addChild(komp.tahtaKap);
    ip = new PX.Graphics(); komp.addChild(ip);                       // the tail rope (kralKur moves it between the King's parts)
    komp.kralKap = new PX.Container(); komp.addChild(komp.kralKap);
    komp.dugumKap = new PX.Container(); komp.addChild(komp.dugumKap);
    komp.logoKap = new PX.Container(); komp.addChild(komp.logoKap);
    cerceve = new PX.Sprite(S.doku.al('cerceve')); cerceve.width = FRAME.w; cerceve.height = FRAME.h;
    S.every((dt, t) => { const u = ((t / 1000) % 9) / 9; komp.parlak.position.set(HOLE.x - 140 + (HOLE.w + 280) * u, HOLE.y + HOLE.h / 2); }, { ambient: true });
  }

  // ---- the board: Sahne.Tahta (drop presentation) with the real symbol actors; idle life is the stage's queue (one random
  // symbol every 0.14 s plays its idle once: a board that loops all 42 at once "boils")
  function sembolYap(id) {
    if (id === '_') return bosAktor();
    const a = S.Sembol.olustur(id); a.__id = id; a.on('fx', ev => sembolFx(a, ev)); return a;
  }
  function bosAktor() { const v = new root.PIXI.Container(); return { view: v, __id: '_', boyut() {}, oyna: () => Promise.resolve(false), dur() {}, sifirla() {}, yokEt() { v.destroy(); }, klipVar: () => false }; }
  function tahtaKur() {
    tahta = S.Tahta.olustur({ cols: COLS, rows: ROWS, cell: [CELL, CELL], gap: 0, mod: 'dusme', sembolYap, bosta: false, havuz: 16,
      karartRenk: 0xa6a6ae, maskePay: 2,                 // dimming <= 35 % (2 Dec night: the Mystery spin read near-black)
      etiketYap: (metin, k) => { const n = sayiYap(Math.round(k.ch * 0.3)); n.kur(metin); return n.view; } });
    tahta.view.position.set(GRID.x + GRID.w / 2, GRID.y + GRID.h / 2); komp.tahtaKap.addChild(tahta.view);
    tahta.koy(ilkTahta());
  }
  const ilkTahta = () => { try { const pk = root.OYUN_PAKET; const id = pk && pk.modes && pk.modes.base ? pk.modes.base[7] : 1; return kopya(E.playRound('base', id).events[0].board); } catch (e) { return Array.from({ length: COLS }, (_, c) => Array.from({ length: ROWS }, (_, r) => E.REG[(c * 3 + r) % E.REG.length])); } };
  function bostaSira() {
    let son = 0, sira = [];
    S.every((dt, t) => {
      if (!tahta || durum.mesgul || tahta.mesgul || t - son < 140) return; son = t;
      if (!sira.length) { sira = Array.from({ length: COLS * ROWS }, (_, i) => i); for (let i = sira.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [sira[i], sira[j]] = [sira[j], sira[i]]; } }
      const n = sira.pop(), c = Math.floor(n / ROWS), r = n % ROWS, a = tahta.aktor(c, r);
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
      case 'kivilcim': S.Efekt.patlat('kivilcim', p.x, p.y, { adet: d.adet || 6, katman: L, renk: [0xffffff, IZ[a.__id] || 0xffe08a], olcek: [0.3 * k, 0.6 * k] }); break;
      case 'toz': S.Efekt.patlat('toz', p.x, p.y, { adet: d.adet || 5, katman: L, renk: 0x9aa3a8, olcek: [0.25 * k, 0.5 * k] }); break;
      case 'halka': S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 56 * k, renk: IZ[a.__id] || 0xffffff, sure: 0.4, katman: L }); break;
      case 'sarsinti': S.Efekt.sarsinti(d.amp || 1.5, 0.2, { eksen: d.eksen || 'y' }); break;
      case 'damla': S.Efekt.patlat('kivilcim', p.x, p.y, { adet: d.adet || 4, doku: 'splash', yon: -90, yayilim: 70, yercekimi: 900, katman: L, olcek: [0.08 * k, 0.14 * k], harman: 'normal', renk: 0xbff6ff }); break;
      case 'para': if (d.adet) S.Efekt.patlat('para', p.x, p.y, { adet: d.adet, katman: L, yon: -90, yayilim: 70, olcek: [0.1 * k, 0.17 * k] }); break;
    }
  }
  function aktorHucre(a) { for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (tahta.aktor(c, r) === a) return [c, r]; return null; }
  function sembolSes(a, ad) {
    if (!st || st.gec || !ad) return;
    if (ad === 'land_high') { const h = aktorHucre(a); if (!h || st.landKolon.has(h[0])) return; st.landKolon.add(h[0]); cal('land_high', { vol: 0.75 }); return; }
    if (ad === 'scatter_land') { if (st.faz !== 'reveal' || st.sacilan.has(a)) return; st.sacilan.add(a); const n = st.sacilan.size; cal('scatter_land_' + Math.min(n, 3), n > 3 ? { semis: (n - 3) * 2 } : {}); if (n >= 2) mT('anticipate', true); return; }
    if (ad === 'bonus_trigger') { if (st.tetikSes) return; st.tetikSes = true; cal('bonus_trigger'); return; }
    const k = st.kumeSes && st.kumeSes.get(a); if (!k || k.calan.has(ad)) return; k.calan.add(ad);
    if (ad === 'win_low') { const n = k.n; cal(n >= 10 ? 'win_low_3' : n >= 7 ? 'win_low_2' : 'win_low_1'); }
    else cal(ad, { vol: ad === 'win_wild' ? 0.8 : 1 });
  }

  // =====================================================================================================================
  // 4. the Rat King: cut-out puppet (game/assets/maskot.json), his raised claw hooked over the right post of the grate
  // =====================================================================================================================
  let kralTanim = null;
  function kralKur(def) {
    kralTanim = def;
    maskot = S.Kukla.olustur(def, {}); maskot.boyut(def.size[0] * KRAL_OLCEK, def.size[1] * KRAL_OLCEK);
    // landscape: he stands on a coin hoard on the walkway beside the grate (audit 2 Dec night K2: no floor under his feet)
    // two heaps of the same coins (the second mirrored), each peak under one foot: one wide mound under both feet
    komp.hazine = new root.PIXI.Sprite(S.doku.al('coins')); komp.hazine.anchor.set(0.537, 1); komp.hazine.label = 'hazine';
    komp.hazine2 = new root.PIXI.Sprite(S.doku.al('coins')); komp.hazine2.anchor.set(0.537, 1); komp.hazine2.label = 'hazine2';
    komp.kralKap.addChild(komp.hazine2, komp.hazine, maskot.view);
    const b = maskot.view.getLocalBounds(); kralKutu = { x: b.x, y: b.y, w: b.width, h: b.height };   // before the frame goes in
    maskot.araya(cerceve, 3);                                   // cape, legs, torso behind the post; arms, head, crown in front
    // the tail (audit 3 Dec Y1): drawn between the parts, in front of the legs and behind the torso, so it leaves his hip
    // under the torso's edge and runs down over the leg into the knot in every pose (behind the whole King it vanished
    // behind the leg in 6 of 11 poses and the knot read as a loose ball in front of the leg)
    maskot.araya(ip, 2.5);
    // what he hangs from (owner 2 Dec night: "the hanging must read"): an iron chain from the ceiling ends in a ring, his raised
    // paw grips the ring's lower bar. Drawn just under the raised forearm (z 7.7 < 7.8) so the curled fingers close over the bar;
    // kept still in the composition while the King swings under it (counter-rotated like the frame).
    const PX = root.PIXI; kralAsma = new PX.Container(); kralAsma.label = 'kralAsma';
    const ht = S.doku.al('halka'), zt = S.doku.al('zincir');
    kralAsma.halka = new PX.Sprite(ht); kralAsma.halka.anchor.set(220 / 441, 534 / 575);
    kralAsma.zincir = new PX.TilingSprite({ texture: zt, width: zt.width, height: zt.height }); kralAsma.zincir.anchor.set(0.5, 1);
    kralAsma.addChild(kralAsma.zincir, kralAsma.halka);
    maskot.araya(kralAsma, 7.7);
    maskot.on('fx', ev => kralFx(ev));
    try { maskot.view.eventMode = 'static'; maskot.view.cursor = 'pointer'; } catch (e) {}
  }
  // landscape: the claw tip sits on the top of the right post; portrait: the King stands on the frame's top beam at the right
  // The King hangs: the whole figure swings slowly around the claw on the post (landscape) or sways on his feet on the beam
  // (portrait), on the ambient clock, on top of every clip (chief 2 Dec: the body must move in idle too, not only the face).
  // The frame he holds between his parts is counter-rotated so the grate never moves.
  let kralCapa = null, kralItme = null;
  const ITME = { react_small: 0.17, tap: 0.15, react_big: 0.15, bonus: 0.13, carpan: 0.09, grab: 0.05, spin: 0.04 };
  function kralYerlestir() {
    if (!durum.port) {
      // landscape: the old hanging place (claw tip on the right post) sets where he stands; his feet sink into the top of a coin
      // hoard whose bottom is on the walkway just above the bar (komp bottom = the free area's bottom). He holds the chain up.
      const c = maskot.nokta('clawTip', 0, 0) || { x: 0, y: 0 }, ax = FRAME.x + FRAME.w - 22 - c.x + kralKutu.x + kralKutu.w / 2;
      const zem = FIT_L.y + FIT_L.h - 8, sc = HAZINE_H / 241;
      komp.hazine.visible = komp.hazine2.visible = true; komp.hazine.scale.set(sc); komp.hazine.position.set(ax + AYAK_X[0], zem);
      komp.hazine2.scale.set(-sc, sc * 0.97); komp.hazine2.position.set(ax + AYAK_X[1], zem);
      kralCapa = { x: ax, y: zem - HAZINE_H * 0.86, yuva: null, amp: 0.008 };
    } else { komp.hazine.visible = komp.hazine2.visible = false; kralCapa = { x: 856, y: FRAME.y + 22, yuva: null, amp: 0.014 }; }
    if (kralAsma) {
      // landscape: he hangs from the ring (the claw tip is the pivot); portrait: he stands on the beam and holds the same chain up
      const sH = HALKA_OLCEK; kralAsma.visible = true;
      kralAsma.halka.scale.set(sH); kralAsma.zincir.scale.set(sH);
      const ust = kralCapa.y - (534 - 22) * sH, tavan = komp.toLocal({ x: 0, y: S.yerlesim ? S.yerlesim.gorunen.y - 40 : -40 }, S.katman.tahta).y;
      kralAsma.__tavan = Math.min(tavan, -80);
      kralAsma.zincir.position.set(0, -(534 - 22) * sH); kralAsma.zincir.height = Math.max(40, (ust - kralAsma.__tavan) / sH);
    }
    kralSalla(S.saat.ambient / 1000);
  }
  const HALKA_OLCEK = 0.13, HAZINE_H = 92, AYAK_X = [-37, 93];   // the hoard: 92 komp px tall (coins.webp 469x241, peak at 0.537); his feet from his box middle
  function kralSalla(t) {
    if (!maskot || !kralCapa) return;
    const v = maskot.view, y = kralCapa.yuva ? (maskot.nokta(kralCapa.yuva, 0, 0) || { x: 0, y: 0 }) : { x: kralKutu.x + kralKutu.w / 2, y: kralKutu.y + kralKutu.h };
    let th = kralCapa.amp * (Math.sin(t * 2 * Math.PI / 3.8) + 0.3 * Math.sin(t * 2 * Math.PI / 1.7 + 1)) + (dugum ? dugum.sars * 0.025 * Math.sin(t * 9) : 0);
    // a reaction throws his weight toward the board and he swings back, damped (anticipation is in the clip; this is the follow-through)
    if (kralItme) { const u = t - kralItme.t0; if (u > 2.4) kralItme = null; else th += kralItme.E * Math.exp(-u / 0.7) * Math.sin(2 * Math.PI * u / 1.25) * (kralCapa.yuva ? 1 : 0.45); }
    const c = Math.cos(th), s = Math.sin(th);
    v.rotation = th; v.position.set(kralCapa.x - (c * y.x - s * y.y), kralCapa.y - (s * y.x + c * y.y));
    const dx = FRAME.x - v.x, dy = FRAME.y - v.y;
    cerceve.rotation = -th; cerceve.position.set(c * dx + s * dy, -s * dx + c * dy);
    if (kralAsma && kralAsma.visible) {
      if (kralCapa.yuva) { const ax = kralCapa.x - v.x, ay = kralCapa.y - v.y; kralAsma.rotation = -th; kralAsma.position.set(c * ax + s * ay, -s * ax + c * ay); }
      else { const u = maskot.nokta('clawTip', 0, 0); if (u) { kralAsma.rotation = -th; kralAsma.position.set(u.x, u.y);
        const uy = v.y + s * u.x + c * u.y, sH = HALKA_OLCEK; kralAsma.zincir.height = Math.max(40, (uy - (534 - 22) * sH - kralAsma.__tavan) / sH); } }
    }
  }
  function dokunus(e) {
    if (!maskot || durum.mesgul || kutlama) return;
    if (e.target && e.target.closest && e.target.closest('[data-ui="bar"], .ui-sheet, .ui-moment, [data-ui="intro"], button, a, input')) return;
    const c = S.app.renderer.canvas || S.app.renderer.view, r = c.getBoundingClientRect(), b = maskotKutu(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (!b || x < b.x || x > b.x + b.w || y < b.y || y > b.y + b.h) return;
    SO.sayac.dokun = (SO.sayac.dokun || 0) + 1; mT('tap');
  }
  function mT(ad, tut) { if (!maskot) return null; if (ITME[ad]) kralItme = { t0: S.saat.ambient / 1000 + 0.12, E: ITME[ad] }; SO.sayac.kral = SO.sayac.kral || {}; SO.sayac.kral[ad] = (SO.sayac.kral[ad] || 0) + 1; return maskot.tepki(ad); }
  function maskotDinlen() { if (maskot) maskot.birak(); }
  let cekCoz = null;
  function kralFx(ev) {
    const d = ev.data || {};
    if (ev.name === 'ses') { if (!(st && st.gec)) cal(d.ad, { vol: 0.9 }); return; }
    if (ev.name === 'cek') { SO.sayac.pence++; if (cekCoz) { const c = cekCoz; cekCoz = null; c(); } return; }
    if (st && st.gec) return;
    const k = olcek(), L = S.katman.efekt, yuva = { cek: 'coinSlot', isir: 'mouth', kuyruk: 'tailRoot', fiske: 'coinSlot' }[ev.name];
    const p = efekteGore(maskot.view, maskot.nokta(d.part || yuva || '$root', d.x || 0, d.y || 0) || { x: 0, y: 0 });
    switch (ev.name) {
      case 'isir': S.Efekt.patlat('kivilcim', p.x, p.y, { adet: 6, katman: L, renk: [0xfff2b0, 0xffc21a], olcek: [0.25 * k, 0.45 * k] }); break;
      case 'fiske': S.Efekt.patlat('para', p.x, p.y, { adet: 1, katman: L, yon: -90, yayilim: 20, olcek: [0.14 * k, 0.16 * k] }); break;
      case 'kuyruk': dugumSars(1.2); break;
      case 'toz': S.Efekt.patlat('toz', p.x, p.y, { adet: 5, renk: 0x9aa3a8, olcek: [0.2 * k, 0.4 * k], katman: L }); break;
      case 'para': S.Efekt.patlat('para', p.x, p.y, { adet: d.adet || 5, katman: L, olcek: [0.12 * k, 0.2 * k] }); break;
      case 'kivilcim': S.Efekt.patlat('kivilcim', p.x, p.y, { adet: d.adet || 6, katman: L, olcek: [0.25 * k, 0.5 * k] }); break;
    }
  }

  // =====================================================================================================================
  // 4b. the knot: gang rats tied to the King's tail; the brass tag = the multiplier (painted digits). rats -> E.multOf(rats)
  // =====================================================================================================================
  const D = () => P.dugum;
  const FARE_YUVA = ['gang1', 'gang2', 'gang3', 'gang4', 'gang5', 'gang6'];
  // audit 2 Dec night K1/K4: the painted knot had 4 loose cut ends and the gang rats hung in the air beside it. Now the knot is
  // drawn in code from rope: one strand in (the King's tail, ipCiz), one down to the brass tag, and one tail per gang rat on
  // the floor (walkway in landscape, the grate's top beam in portrait). No strand, no end: an empty knot has exactly two.
  const IP_EN = 1 / KNOT_OLCEK;                      // knot units per komp px (the rope keeps the King's tail width: 17 / 10.5 / 2.5)
  const TAG_Y = 30 * IP_EN;                          // the tag's ring hangs 30 komp px under the knot's middle
  const DUGUM_L = [70, 70], DUGUM_P = [-110, 40];    // knot middle from the King's tail root (komp px)
  function ipYol(g, a, b, c) {                       // one rope a -> b through control point c, ink / pink / highlight
    const k = IP_EN;
    g.moveTo(a.x, a.y).quadraticCurveTo(c.x, c.y, b.x, b.y).stroke({ width: 17 * k, color: 0x140d08, cap: 'round' });
    g.moveTo(a.x, a.y).quadraticCurveTo(c.x, c.y, b.x, b.y).stroke({ width: 10.5 * k, color: 0xe98aa0, cap: 'round' });
    g.moveTo(a.x - 2 * k, a.y).quadraticCurveTo(c.x - 2 * k, c.y, b.x - 2 * k, b.y).stroke({ width: 2.5 * k, color: 0xffc7d2, cap: 'round', alpha: 0.8 });
  }
  // the knot body: a trefoil of the same rope, three lobes, each drawn over the one before (reads as over-under at this size)
  function dugumGovdeCiz(g) {
    const R = 7.5 * IP_EN, N = 90, P = [];
    for (let i = 0; i < N; i++) { const t = i / N * 2 * Math.PI; P.push({ x: R * (Math.sin(t) + 2 * Math.sin(2 * t)), y: R * (Math.cos(t) - 2 * Math.cos(2 * t)) + R * 0.4 }); }
    g.clear();
    for (let k = 0; k < 3; k++) {
      const a = k * N / 3, b = a + N / 3 + 8, yol = [];
      for (let i = a; i <= b; i++) yol.push(P[i % N]);
      for (const [w, c, al, dx] of [[17, 0x140d08, 1, 0], [10.5, 0xe98aa0, 1, 0], [2.5, 0xffc7d2, 0.8, -2]]) {
        g.moveTo(yol[0].x + dx * IP_EN, yol[0].y); for (let i = 1; i < yol.length; i++) g.lineTo(yol[i].x + dx * IP_EN, yol[i].y);
        g.stroke({ width: w * IP_EN, color: c, cap: 'round', join: 'round', alpha: al });
      }
    }
  }
  function dugumKur() {
    const PX = root.PIXI, d = D();
    dugum = { kap: new PX.Container(), sal: new PX.Container(), fare: 1, carpan: 1, ratlar: [], kunye: new PX.Container(), ek: new PX.Graphics(), govde: new PX.Graphics(), pulse: 1, sars: 0, yuva: [], zemin: 0 };
    komp.dugumKap.addChild(dugum.kap); dugum.kap.scale.set(KNOT_OLCEK);
    // one tail, one end (audit 3 Dec Y2): the King's tail runs into the knot and its end hangs out of it with the tag; the gang
    // stands around the knot on the floor and draws no strands of its own (two loose ends ran to the rats and nobody held them)
    dugum.kap.addChild(dugum.sal);
    dugum.sal.addChild(dugum.ek, dugum.kunye, dugum.govde);           // the tag strand, the tag, the knot on top of both strands' ends
    dugumGovdeCiz(dugum.govde); dugum.knot = dugum.govde;
    FARE_YUVA.forEach((ad, i) => { const s = new PX.Sprite(S.doku.al('gang' + (i + 1))); s.anchor.set(0.5, 1);    // feet on the floor
      s.scale.set(d.rat_scale); s.visible = false; s.__y = [0, 0]; s.__f = i * 0.83; s.__p = 1.4 + (i % 3) * 0.35; dugum.kap.addChild(s); dugum.ratlar.push(s); });
    const tag = new PX.Sprite(S.doku.al('tag')); tag.anchor.set(0.5, 0.08); dugum.kunye.addChild(tag);
    dugum.kunye.position.set(0, TAG_Y); dugum.kunye.scale.set(d.tag_scale); dugum.tag = tag;
    dugum.sayi = sayiYap(tag.texture.height * 0.4, v => 'x' + v); dugum.sayi.view.position.set(tag.texture.width * 0.02, tag.texture.height * 0.49);
    dugum.kunye.addChild(dugum.sayi.view); dugum.sayi.kur(1); kunyeSigdir();
  }
  function kunyeSigdir() { const n = dugum.sayi, w = n.genislik || n.view.width || 1, en = dugum.tag.texture.width * 0.62; n.view.scale.set(Math.min(1, en / w)); }
  // the knot hangs on the King's tail beside him; the gang stands on the floor under it, left and right of the tag (never under it)
  function dugumYer() {
    const t0 = maskot && maskot.nokta('tailRoot', 0, 0), t = t0 ? komp.toLocal(maskot.view.toGlobal(t0)) : { x: 1112, y: 420 };
    let kx, ky, G, x0, x1;
    if (!durum.port) { kx = Math.min(1205, Math.max(1040, t.x + DUGUM_L[0])); ky = t.y + DUGUM_L[1]; G = FIT_L.y + FIT_L.h - 6; x0 = FRAME.x + FRAME.w + 26;
      const Y = S.yerlesim, sag = Y ? komp.toLocal({ x: Y.gorunen.x + Y.gorunen.w, y: 0 }, S.katman.tahta).x : 1280; x1 = Math.min(sag - 26, FIT_L.x + FIT_L.w + 70); }
    else { kx = t.x + DUGUM_P[0]; ky = t.y + DUGUM_P[1]; G = FRAME.y + 26; x0 = FRAME.x + 40; x1 = FRAME.x + FRAME.w - 40; }
    dugum.kap.position.set(kx, ky); dugum.zemin = G;
    // the floor span minus a band under the tag (+-60 px: a rat never stands in front of the multiplier); the six places are shared
    // between the two sides by their length, evenly spaced on each; nearest the knot first, back/front rows alternate
    const bL = Math.max(0, kx - 60 - x0), bR = Math.max(0, x1 - kx - 60), nR = Math.round(GORUNEN_FARE * bR / Math.max(1, bL + bR)), xs = [];
    for (let i = 0; i < GORUNEN_FARE - nR; i++) xs.push(x0 + bL * (i + 0.5) / (GORUNEN_FARE - nR));
    for (let i = 0; i < nR; i++) xs.push(kx + 60 + bR * (i + 0.5) / nR);
    xs.sort((a, b) => Math.abs(a - kx) - Math.abs(b - kx));
    dugum.yuva = xs.slice(0, GORUNEN_FARE).map((x, i) => [(x - kx) * IP_EN, (G - (i % 2 ? 0 : 5) - ky) * IP_EN]);
    dugum.ratlar.forEach((r, i) => { r.__y = dugum.yuva[i]; r.position.set(r.__y[0], r.__y[1]); r.scale.x = Math.abs(r.scale.x) * (r.__y[0] < 0 ? -1 : 1); });
    const sira = dugum.ratlar.slice().sort((a, b) => a.__y[1] - b.__y[1]); sira.forEach(r => dugum.kap.addChild(r));
  }
  // the hanging knot swings slowly on the tail; the rats breathe on their own cycle with their feet planted (squash only)
  function dugumYasa(t) {
    const s = t, sc = D().rat_scale;
    dugum.sal.rotation = 0.035 * Math.sin(s * 2 * Math.PI / 4.4) + dugum.sars * 0.12 * Math.sin(s * 30);
    dugum.sars = Math.max(0, dugum.sars - 0.03);
    const k = dugum.pulse; dugum.govde.scale.set(k, 2 - k);
    for (const r of dugum.ratlar) if (r.visible && !r.__ucuyor) { const b = Math.sin((s + r.__f) * 2 * Math.PI / r.__p), yon = r.__y[0] < 0 ? -1 : 1; r.position.set(r.__y[0], r.__y[1]); r.scale.set(yon * sc * (1 - 0.015 * b), sc * (1 + 0.025 * b)); r.rotation = 0; }
    dugumEkCiz();
  }
  // the tail's end: knot -> tag ring (inside the swinging knot)
  function dugumEkCiz() {
    const g = dugum.ek, ty = TAG_Y + 6 * IP_EN; g.clear(); ipYol(g, { x: 0, y: 0 }, { x: 0, y: ty }, { x: 2 * IP_EN, y: ty * 0.5 });
  }
  function dugumSars(g) { if (dugum) dugum.sars = Math.max(dugum.sars, g || 1); }
  function kunyeYaz(carpan, anim) {
    dugum.carpan = carpan; dugum.sayi.kur(carpan); kunyeSigdir();
    if (!anim) return;
    const k0 = D().tag_scale, buyuk = carpan >= 100 ? 1.45 : carpan >= 20 ? 1.3 : 1.18;
    S.tween(0.42, (e, u) => { const f = u < 0.35 ? u / 0.35 : 1 - (u - 0.35) / 0.65; dugum.kunye.scale.set(k0 * (1 + (buyuk - 1) * Math.sin(f * Math.PI / 2)), k0 * (1 + (buyuk - 1) * 0.7 * Math.sin(f * Math.PI / 2))); dugum.kunye.rotation = 0.25 * Math.sin(u * Math.PI * 3) * (1 - u); }, S.ease.lin);
    const p = efekteGore(dugum.kunye, { x: 0, y: dugum.tag.texture.height * 0.5 });
    S.Efekt.patlat('kivilcim', p.x, p.y, { adet: carpan >= 20 ? 10 : 5, katman: S.katman.efekt, renk: [0xfff2b0, 0xffc21a], olcek: [0.2 * olcek(), 0.42 * olcek()] });
    if (carpan >= 20) S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 70 * olcek() * (carpan >= 100 ? 1.6 : 1.1), renk: 0xffc21a, sure: 0.45, katman: S.katman.efekt });
    cal(carpan >= 100 ? 'tag_up_3' : carpan >= 12 ? 'tag_up_2' : 'tag_up_1', { semis: Math.min(7, Math.round(Math.log2(carpan + 1))) });
  }
  const goruneFare = fare => Math.max(0, Math.min(GORUNEN_FARE, fare - 1));
  // set the knot without animation (bonus start, skip, a reveal that disagrees with what is shown)
  function dugumKur0(fare) {
    dugum.fare = fare; const n = goruneFare(fare);
    dugum.ratlar.forEach((r, i) => { r.visible = i < n; r.alpha = 1; r.__ucuyor = false; });
    kunyeYaz(E.multOf(fare), false);
  }
  // one rat joins: it scurries up from the walkway, hops in an arc onto its place on the knot, the knot cinches (squash),
  // the tag flips to the new multiplier. Past 6 visible rats the newcomer dives into the pile and the tag still counts.
  async function fareKatil(yeniFare, carpan, gecikme) {
    if (gecikme) await S.wait(gecikme);
    SO.sayac.fare++;
    const PX = root.PIXI, i = goruneFare(yeniFare) - 1, tam = i >= GORUNEN_FARE - 1 && goruneFare(dugum.fare) >= GORUNEN_FARE;
    const hedef = i >= 0 && i < dugum.ratlar.length ? dugum.ratlar[i] : null;
    const tex = hedef && !tam ? hedef.texture : S.doku.al('gang' + (1 + ((yeniFare + 2) % 8))), r = new PX.Sprite(tex); r.anchor.set(0.5, 1); r.scale.set(D().rat_scale);
    dugum.kap.addChild(r);
    // it runs in along the floor from the outer side and hops onto its place (past 6 it hops onto the pile and dives in)
    const yer = hedef && !tam ? hedef.__y : (dugum.yuva[(yeniFare % GORUNEN_FARE)] || [0, 0]), yon = yer[0] < 0 ? -1 : 1;
    if (yon < 0) r.scale.x = -D().rat_scale;
    const bas = { x: yer[0] + yon * 300, y: yer[1] }, son = { x: yer[0], y: yer[1] - (hedef && !tam ? 0 : 60) };
    const sure = turboMu() ? 0.32 : 0.5;
    cal('rat_join', { semis: Math.min(6, yeniFare % 7) });
    await S.tween(sure, (e, u) => { r.x = bas.x + (son.x - bas.x) * u; r.y = bas.y + (son.y - bas.y) * u - Math.sin(u * Math.PI) * 220; r.rotation = (1 - u) * 0.6 * Math.sin(u * 9);
      r.scale.set(yon * D().rat_scale * (u < 0.15 ? 0.9 : 1), D().rat_scale * (u < 0.15 ? 1.12 : 1)); if (tam) r.alpha = u < 0.75 ? 1 : 1 - (u - 0.75) / 0.25; }, S.ease.inOut);
    r.destroy();
    dugum.fare = yeniFare;
    if (hedef && !tam) { hedef.visible = true; hedef.__ucuyor = false; }
    dugum.pulse = 0.86; S.tween(0.3, (e, u) => { dugum.pulse = 0.86 + 0.14 * (1 - Math.cos(u * Math.PI * 2.5) * (1 - u)); }, S.ease.lin).then(() => { dugum.pulse = 1; });
    dugumSars(0.8);
    kunyeYaz(carpan, true);
  }
  // base game: at the end of the spin the knot comes loose and the gang scatters (the next spin starts with the King alone)
  async function dugumDagil() {
    if (dugum.fare <= 1) return;
    SO.sayac.dagilma++;
    const PX = root.PIXI, gorunen = dugum.ratlar.filter(r => r.visible);
    cal('rat_join', { semis: -5, vol: 0.6 });
    await Promise.all(gorunen.map((r, i) => { const x0 = r.x, y0 = r.y, yon = x0 >= 0 ? 1 : -1; r.__ucuyor = true;
      return S.tween(turboMu() ? 0.25 : 0.42, (e, u) => { r.x = x0 + yon * 260 * u; r.y = y0 - Math.sin(u * Math.PI) * 120 + 260 * u * u; r.alpha = 1 - u; r.rotation = yon * u * 0.8; }, S.ease.in).then(() => { r.visible = false; r.alpha = 1; r.rotation = 0; r.__ucuyor = false; }); }));
    dugumKur0(1);
  }

  // the tail rope from the King's rump (tailRoot slot) to the top of the knot: ink outline, pink fill, a highlight; it sags
  // and sways with the knot and tightens when the King tugs (dugum.sars)
  function ipCiz() {
    if (!ip || !maskot || !dugum) return;
    const a0 = maskot.nokta('tailRoot', 0, 0); if (!a0) return;
    const a = komp.toLocal(maskot.view.toGlobal(a0)), b = komp.toLocal(dugum.sal.toGlobal({ x: 0, y: -4 * IP_EN }));
    const sag = 60 - dugum.sars * 40, mx = (a.x + b.x) / 2 + 10, my = Math.max(a.y, b.y) - (Math.abs(b.y - a.y) * 0.25) + sag * 0.3;
    // the path is laid out in komp px, drawn inside the puppet (view coordinates): points and widths are converted
    const V = p => maskot.view.toLocal(komp.toGlobal(p)), o = V({ x: 0, y: 0 }), e = V({ x: 1, y: 0 }), w = 1 / Math.max(1e-6, Math.hypot(e.x - o.x, e.y - o.y));
    const A = V(a), M = V({ x: mx, y: my }), B = V(b), A2 = V({ x: a.x - 2, y: a.y }), M2 = V({ x: mx - 3, y: my }), B2 = V({ x: b.x - 3, y: b.y });
    ip.clear();
    ip.moveTo(A.x, A.y).quadraticCurveTo(M.x, M.y, B.x, B.y).stroke({ width: 17 * w, color: 0x140d08, cap: 'round' });
    ip.moveTo(A.x, A.y).quadraticCurveTo(M.x, M.y, B.x, B.y).stroke({ width: 10.5 * w, color: 0xe98aa0, cap: 'round' });
    ip.moveTo(A2.x, A2.y).quadraticCurveTo(M2.x, M2.y, B2.x, B2.y).stroke({ width: 2.5 * w, color: 0xffc7d2, cap: 'round', alpha: 0.8 });
  }

  // ---- logo (top-left in landscape, top-left above the grate in portrait)
  function logoKur() {
    const PX = root.PIXI, spr = new PX.Sprite(S.doku.al('logo')); spr.anchor.set(0.5); komp.logoKap.addChild(spr);
    logo = { spr, olcek: 1, w: 0, h: 0, pop: 1 };
  }
  function logoYer() {
    const t = logo.spr.texture, w = durum.port ? 300 : 262; logo.olcek = w / t.width; logo.w = w; logo.h = w * t.height / t.width;
    if (!durum.port) logo.spr.position.set(14 + w / 2, 12 + logo.h / 2); else logo.spr.position.set(FIT_P.x + 14 + w / 2, FIT_P.y + 14 + logo.h / 2);
    logo.spr.scale.set(logo.olcek);
  }

  // =====================================================================================================================
  // 2. layout: the shell reports the free rectangle above the bar; the composition is fitted into it, bottom-aligned
  // =====================================================================================================================
  function diz() {
    const Y = S.yerlesim; if (!Y || !komp) return;
    let f = { x: Y.gorunen.x, y: Y.gorunen.y, w: Y.gorunen.w, h: Y.gorunen.h * 0.9 };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - Y.x) / Y.k, y: (bolge.free.y - Y.y) / Y.k, w: bolge.free.w / Y.k, h: bolge.free.h / Y.k };
    durum.port = Y.layout === 'port' || f.h > f.w * 1.15;
    const F = durum.port ? FIT_P : FIT_L;
    const s = Math.min(f.w / F.w, f.h / F.h);   // portrait: the composition box fills the width (board >= 90 % of it)
    komp.scale.set(s); komp.position.set(f.x + f.w / 2 - (F.x + F.w / 2) * s, f.y + f.h - (F.y + F.h) * s);
    kralYerlestir(); dugumYer(); logoYer();
    SO.serbest = f;            // before arkaCiz: the background's floor line is the free area's bottom
    if (arka) arkaCiz();
    if (S.MANUAL) S.ciz();
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  // the composition's rectangle in CSS px (tests compare it with the shell's free area; olcum.md uses tahta.h)
  function kutu() {
    const Y = S.yerlesim; if (!Y || !komp) return null; const s = komp.scale.x * Y.k, x0 = Y.x + komp.x * Y.k, y0 = Y.y + komp.y * Y.k, F = durum.port ? FIT_P : FIT_L;
    return { x: x0 + F.x * s, y: y0 + F.y * s, w: F.w * s, h: F.h * s, olcek: s, hucre: CELL * s,
      tahta: { x: x0 + FRAME.x * s, y: y0 + FRAME.y * s, w: FRAME.w * s, h: FRAME.h * s }, izgara: { x: x0 + GRID.x * s, y: y0 + GRID.y * s, w: GRID.w * s, h: GRID.h * s } };
  }
  function logoKutu() { const Y = S.yerlesim; if (!Y || !logo) return null; const b = logo.spr.getBounds(), k = cssK(); return { x: b.x * k, y: b.y * k, w: b.width * k, h: b.height * k }; }
  // CSS boxes of every stage element (evidence crops, qa only): the visible ones; the water by its drawn bounds
  function parcaKutulari() {
    const k = cssK(), K = o => { if (!o || o.destroyed) return null; for (let x = o; x; x = x.parent) if (!x.visible || x.alpha === 0) return null; if (!o.parent) return null; const b = o.getBounds(); return b.width > 1 ? { x: b.x * k, y: b.y * k, w: b.width * k, h: b.height * k } : null; }, R = {};
    if (arka) { R.boru = K(arka.boru); R.su = K(arka.su); arka.lambalar.forEach((l, i) => { R['lamba' + i] = K(l.__l || l); }); arka.para.forEach((p, i) => { R['para' + i] = K(p); }); R.yol = K(arka.yol); }
    R.logo = K(logo && logo.spr); R.cerceve = K(cerceve); R.kral = maskotKutu(); R.zincirHalka = K(kralAsma); R.dugum = K(dugum && dugum.kap); R.kunye = K(dugum && dugum.kunye); R.hazine = K(komp && komp.hazine); R.hazine2 = K(komp && komp.hazine2); R.dugumGovde = K(dugum && dugum.govde);
    for (const n in R) if (!R[n]) delete R[n]; return R;
  }
  const cssK = () => { const r = S.app.renderer, c = r.canvas || r.view; return c.getBoundingClientRect().width / (r.width / (r.resolution || 1)) || 1; };
  // the King's on-screen box without the frame he holds (CSS px)
  function maskotKutu() {
    if (!maskot) return null; const k = cssK(), v = maskot.view, a = v.toGlobal({ x: kralKutu.x, y: kralKutu.y }), b = v.toGlobal({ x: kralKutu.x + kralKutu.w, y: kralKutu.y + kralKutu.h });
    return { x: a.x * k, y: a.y * k, w: (b.x - a.x) * k, h: (b.y - a.y) * k };
  }

  // =====================================================================================================================
  // 3. the event player
  // =====================================================================================================================
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  const BEKLE_ARA = 0.22;   // fix 2 Dec night: a tension column lands within ~0.7 s (highlight 0.22 s + a fast fall)

  const OLAY = {
    // Mystery Grate: no card (ORTAK-2aralik §2.9). The outcome is told by the BONUS that land on the purchase spin that follows.
    mystery(e) { st.mystery = true; paletKur('mystery'); cal('sig_mystery'); ruhRenk(0x7a3cff, 0.14, 0.35, 0.4); },

    // Big Squeak: the King ties a mystery number of rats to his tail at once, the tag spins up to the start multiplier
    async squeak(e, sonraki, hooks) {
      hooks.spinStart({ first: true, free: false }); st.basladi = true; st.squeak = true;
      paletKur('squeak'); cal('sig_squeak'); cal('squeak_tie', { delay: 0.2 });
      mT('carpan');
      const n = e.rats; let f = dugum.fare;
      const ara = turboMu() ? 0.07 : 0.14;
      const isler = []; for (let i = f + 1; i <= n; i++) isler.push(fareKatil(i, E.multOf(i), (i - f - 1) * ara));
      await Promise.all(isler);
      kunyeYaz(e.mult, true); dugumSars(1.5); S.Efekt.sarsinti(5 * olcek(), 0.3);
      await S.wait(0.35);
    },

    // a spin's opening drop. Tension only from what has landed: with 2 BONUS on screen and columns left, the rest come one by one
    async reveal(e, sonraki, hooks) {
      if (!st.bonus && !st.basladi) hooks.spinStart({ first: st.ilk, free: false });
      st.basladi = false; st.ilk = false; st.slam = false; S.saat.slam(false); sonGen++;
      st.faz = 'reveal'; st.landKolon = new Set(); st.sacilan = new Set(); st.tetikSes = false;
      if (dugum.fare !== e.rats) dugumKur0(e.rats);
      const board = kopya(e.board); st.tahtaDizi = board;
      if (maskot.durum === 'idle' || !maskot.durum) mT('spin');
      let bas = -1, n = 0;
      for (let c = 0; c < COLS; c++) { n += board[c].filter(x => x === 'S').length; if (n >= 2 && c < COLS - 1) { bas = c + 1; break; } }
      if (durum.turbo === 2 && !st.mystery) bas = -1;
      if (bas < 0) await tahta.dusur(board, { turbo: turboMu() });
      else await beklentiDusur(board, bas);
      st.faz = 'spin';
    },

    // a winning step: clusters outlined with their amounts, every symbol plays its own win clip; the King reaches over and
    // drags the cluster down through the grate (claw streaks), the step's win is stamped: pays x the knot's multiplier
    async win(e, sonraki, hooks) {
      const kumeler = e.clusters.map(k => ({ sym: k.sym, pay: k.pay, hucre: k.cells.map(h => [h[0], h[1]]) }));
      st.kalkan = new Set(e.clusters.flatMap(k => k.cells.map(h => h[0] * ROWS + h[1])));
      st.kumeSes = new Map(); kumeler.forEach((k, ki) => { const bilgi = { ki, n: k.hucre.length, sym: k.sym, calan: new Set() }; k.hucre.forEach(([c, r]) => { const a = tahta.aktor(c, r); if (a && !st.kumeSes.has(a)) st.kumeSes.set(a, bilgi); }); });
      kumeler.forEach((k, i) => cal('cluster_mark', { delay: i * 0.06 }));
      const specs = kumeler.map(k => { const m = k.hucre[Math.floor((k.hucre.length - 1) / 2)]; return { hucreler: k.hucre, tur: 'kume', renk: IZ[k.sym] || 0xffe08a, etiket: { metin: SO.para(k.pay), c: m[0], r: m[1] } }; });
      const grab = !turboMu();
      const cek = grab ? new Promise(res => { cekCoz = res; }) : Promise.resolve();
      if (grab) { S.wait(0.35).then(() => { if (st && !st.gec) mT('grab'); }); }
      await tahta.kazanc(specs, { turbo: turboMu() });
      if (grab) { await Promise.race([cek, S.wait(1.3)]); cekCoz = null; }
      penceIzi(kumeler.map(k => k.hucre));
      cal('pop');
      await tahta.patlat(kumeler.flatMap(k => k.hucre), { turbo: turboMu() });
      await damga(e);
      hooks.win({ total: st.toplam + e.spinWin });
    },

    // the winners have left: rats join the knot (the multiplier of the NEXT step), what is above falls, new symbols drop in
    async tumble(e) {
      st.faz = 'tumble'; st.landKolon = new Set();
      const yeni = dusmeTahtasi(st.tahtaDizi, st.kalkan || new Set(), e.drop); st.tahtaDizi = yeni;
      const isler = []; const f0 = dugum.fare;
      for (let i = 1; i <= e.add; i++) isler.push(fareKatil(f0 + i, i === e.add ? e.mult : E.multOf(f0 + i), (i - 1) * 0.16));
      if (e.mult >= 5 && SO.sayac.olay.tumble % 2 === 0) mT('carpan');
      cal('tumble_fall', { delay: 0.12 });
      await Promise.all(isler.concat([tahta.doldur(yeni, { turbo: turboMu() })]));
      if (dugum.carpan !== e.mult) kunyeYaz(e.mult, false);
      st.faz = 'spin';
    },

    // the chain is over: the bar is set; in the base game the knot comes loose; the King reacts to the spin
    async spinEnd(e, sonraki, hooks) {
      const win = e.win, x = win / 100;
      st.toplam += win; hooks.spinEnd({ win, total: st.toplam });
      if (!(sonraki && sonraki.type === 'fsTrigger')) sondur();
      if (!win) {
        SO.sayac.kayip++;
        if (!st.bonus) { for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) tahta.karart(c, r, true); await S.wait(0.16); for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) tahta.karart(c, r, false); }
        if (SO.sayac.kayip % 3 === 0 && (!sonraki || sonraki.type !== 'fsTrigger')) mT('sad');
        else if (maskot.durum === 'anticipate') maskotDinlen();
      } else if (x < SO.esikler.big) mT(x >= 5 || e.mult >= 5 ? 'react_big' : (SO.sayac.tur % 2 ? 'react_small' : 'bite'));
      if (!st.bonus && !(sonraki && sonraki.type === 'fsTrigger')) await dugumDagil();
    },

    // 3 / 4 / 5+ BONUS: the manhole covers play their trigger clip (lids fly, yellow eyes stare), the King cheers, a manhole lid
    // rolls over the screen into the bonus's own palette, the shell's bonus card. Mystery Grate: the BONUS that landed are
    // counted 1, 2, 3... on the board and that count is the outcome (3 Rat Race, 4 Sewer Court, 5 King of the Drains)
    async fsTrigger(e, sonraki, hooks) {
      st.bonus = e.kind; SO.sonBonus = e.kind; st.tetikSes = false;
      if (root.Ses && root.Ses.isit) root.Ses.isit(['bonus_trigger', 'bonus_wipe', 'sig_race', 'sig_court', 'sig_king', 'total_screen', 'bonus_exit', 'retrigger', 'music:bonus']);
      mT('bonus');
      const pos = bonusHucre(e);
      for (const [c, r] of pos) { const a = tahta.aktor(c, r); if (a && a.klipVar && a.klipVar('trigger')) a.oyna('trigger'); }
      await tahta.kazanc({ hucreler: pos, tur: 'kume', renk: 0xffd21a, izYap: () => null }, { turbo: turboMu() });
      if (st.mystery) await bonusSay(pos);
      // the bonus intro is the game's own full-screen scene (§6, ui-core 0.3.1): it plays inside hooks.bonusStart; its way out
      // (bonusGirisBitti) is the manhole lid rolling over the screen into the bonus palette. Without a scene (an old shell),
      // the lid rolls here.
      st.girisE = e; st.girisGecti = false; SO.sayac.bonusSay = st.mystery ? SO.sayac.bonusSay : 0;
      await hooks.bonusStart({ kind: e.kind, spins: e.spins });
      if (!st.girisGecti) await bonusGecis(true, e);
      st.girisGecti = false; maskotDinlen();
    },
    async fsSpin(e, sonraki, hooks) {
      hooks.fsSpin({ left: e.left }); hooks.spinStart({ first: false, free: true });
      if (dugum.fare !== e.rats - (e.add || 0)) dugumKur0(e.rats - (e.add || 0));
      if (e.add) await fareKatil(e.rats, e.mult, 0);              // Sewer Court: a rat joins before every free spin
    },
    async retrigger(e, sonraki, hooks) {
      cal('retrigger'); mT('react_big');
      const pos = bonusHucre(e);
      await tahta.kazanc({ hucreler: pos, tur: 'kume', renk: 0xffd21a, izYap: () => null, etiket: { metin: '+' + e.add, c: pos[0][0], r: pos[0][1] } }, { turbo: turboMu() });
      tahta.kazancTemizle();
      hooks.retrigger({ added: e.add, left: e.left });
    },
    // King of the Drains: the hidden bonus never pays under 300x; the top-up is shown as a stamp on the tag
    async floor(e, sonraki, hooks) {
      st.toplam += e.to - e.from; hooks.win({ total: st.toplam });
      cal('floor_up'); mT('react_big');
      const p = kompGore({ x: GRID.x + GRID.w / 2, y: GRID.y + GRID.h / 2 });
      await yaziDamga(SO.para(e.to - e.from), p, 70, '+');
    },
    wincap(e, sonraki, hooks) {
      const once = st.toplam; st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); hooks.win({ total: st.toplam });
      if (!st.bonus) hooks.spinEnd({ win: e.win - once, total: st.toplam });
      S.Efekt.sarsinti(12 * olcek(), 0.5); mT('react_big');
    },
    async fsEnd(e, sonraki, hooks) {
      if (st.gec) { S.saat.skip(false); tahta.kazancTemizle(true); if (st.tahtaDizi) tahta.koy(st.tahtaDizi); dugumKur0(e.rats); }
      // the total card / scene shows the ROUND total (the purchase or trigger spin's win + the bonus), the same amount the bar's
      // BONUS WIN shows once the count ends (frames 2 Dec night: card $147.00 under a bar of $147.40 = the buy spin's $0.40)
      const kart = hooks.bonusEnd({ kind: st.bonus, win: st.toplam, total: st.toplam, skipped: st.gec, capped: st.tavan });
      await kutla(e.win / 100, kart);
      await bonusGecis(false);
      st.bonus = null; st.gec = false; st.kartli = true; maskotDinlen();
    },
    // the end of the round: the shell counts BIG / MEGA / EPIC on its card; the stage celebrates behind it
    async finalWin(e, sonraki, hooks) {
      const kart = hooks.final({ win: e.win });
      if (st.kartli) await kart; else await kutla(e.win / 100, kart);
    },
  };

  /* sondur(): the win picture never stays after the spin (owner 2 Dec night: "after the spin it stays on like lines").
     In this tumble game every step's outlines, labels and dimming already leave with the pop of that step, so at the end of a
     spin there is normally nothing left; this is the guarantee: whatever is still on the board (an outline, a label, a dimmed
     cell) fades out and the board is at full brightness at most ~1.2 s after the spin ended (turbo / autoplay 0.55x).
     A new spin, a bonus or its exit cancels it (sonGen). Counters SahneOyun.sayac.sondur / sonen / sondurIs.          */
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

  // ---- the claw: three ink-and-white streaks raked down each cluster (the King drags it through the grate)
  function penceIzi(gruplar) {
    if (!gruplar.length || (st && st.gec)) return;
    const PX = root.PIXI, k = olcek();
    for (const h of gruplar) {
      const xs = h.map(c => c[0]), ys = h.map(c => c[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const a = kompGore({ x: GRID.x + (x0 + 0.2) * CELL, y: GRID.y + (y0 + 0.1) * CELL }), b = kompGore({ x: GRID.x + (x1 + 0.8) * CELL, y: GRID.y + (y1 + 0.9) * CELL });
      const g = new PX.Graphics(); S.katman.efekt.addChild(g); const w = Math.max(40, b.x - a.x), hgt = Math.max(60, b.y - a.y);
      S.tween(turboMu() ? 0.2 : 0.34, (e, u) => { if (g.destroyed) return; g.clear(); const v = Math.min(1, u * 1.6), al = u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4;
        for (let i = 0; i < 3; i++) { const x = a.x + w * (0.25 + 0.25 * i) + (i - 1) * 6 * k, y2 = a.y + hgt * v;
          g.moveTo(x - 10 * k, a.y).quadraticCurveTo(x + 8 * k, a.y + hgt * v * 0.5, x - 4 * k, y2).stroke({ width: 9 * k, color: 0x140d08, alpha: al, cap: 'round' });
          g.moveTo(x - 10 * k, a.y).quadraticCurveTo(x + 8 * k, a.y + hgt * v * 0.5, x - 4 * k, y2).stroke({ width: 4 * k, color: 0xfff6e0, alpha: al, cap: 'round' }); } }, S.ease.out).then(() => g.destroy());
    }
    cal('king_grab', { vol: 0.7 });
  }
  // the step's stamp: the knot's multiplier leaves the tag and slams onto the board: "0.25 x 65", then the step win
  async function damga(e) {
    if (st && st.gec) return;
    SO.sayac.damga++;
    const merkez = kompGore({ x: GRID.x + GRID.w / 2, y: GRID.y + GRID.h * 0.46 });
    if (e.mult <= 1) { await yaziDamga(SO.para(e.win), merkez, 54); return; }
    const k = olcek(), tier = e.mult >= 250 ? 3 : e.mult >= 30 ? 2 : e.mult >= 5 ? 1 : 0, yuk = (58 + tier * 14);
    const n = sayiYap(yuk * k); n.kur(SO.para(e.pays) + 'x' + e.mult); S.katman.efekt.addChild(n.view);
    const bas = efekteGore(dugum.kunye, { x: 0, y: dugum.tag.texture.height * 0.5 });
    cal('mult_hit', { semis: tier * 2 });
    if (tier >= 2) { mT('carpan'); S.Efekt.sarsinti((3 + tier * 2) * k, 0.25); }
    const sure = turboMu() ? 0.25 : 0.42;
    await S.tween(sure, (e2, u) => { n.view.position.set(bas.x + (merkez.x - bas.x) * u, bas.y + (merkez.y - bas.y) * u - Math.sin(u * Math.PI) * 80 * k); n.view.scale.set(0.3 + 0.75 * u); n.view.alpha = Math.min(1, u * 3); }, S.ease.inOut);
    S.Efekt.sokHalkasi(merkez.x, merkez.y, { yaricap: (120 + tier * 50) * k, renk: 0xffc21a, sure: 0.4, katman: S.katman.efekt });
    if (tier >= 1) S.Efekt.patlat('kivilcim', merkez.x, merkez.y, { adet: 6 + tier * 4, katman: S.katman.efekt, renk: [0xfff2b0, 0xffc21a], olcek: [0.25 * k, 0.5 * k] });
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

  // ---- Mystery Grate: the landed BONUS counted on the board, column by column, each number a rising clank
  // the BONUS cells as the board stands now: the event names the cells where they landed on the opening drop, but BONUS fall
  // with the tumbles, so after a winning tumble they sit lower (same count; the event's cells only if the counts differ)
  function bonusHucre(e) {
    const b = [], T = st.tahtaDizi || [];
    for (let c = 0; c < T.length; c++) for (let r = 0; r < (T[c] || []).length; r++) if (T[c][r] === 'S') b.push([c, r]);
    return b.length === e.bonus.length ? b : e.bonus.map(q => [q[0], q[1]]);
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
  // light strip on the next column, the others dimmed, the King leaning in and a rising loop (only after 2 BONUS really landed)
  async function beklentiDusur(board, bas) {
    SO.sayac.beklenti++; SO.sayac.kolonZaman = [S.saat.ambient];   // qa: the time (ms) each tension column landed
    const ilk = board.map((col, c) => (c < bas ? col.slice() : Array(ROWS).fill('_')));
    st.sessizKolon = new Set(); for (let c = bas; c < COLS; c++) st.sessizKolon.add(c);
    await tahta.dusur(ilk, { turbo: turboMu() });
    st.sessizKolon = null;
    if (st.mystery && !st.bonus) cal('mystery_open');
    mT('anticipate'); cal('king_ooh', { vol: 0.8 });
    if (root.Ses && root.Ses.dongu) root.Ses.dongu('antic_loop', { rate: 1 });
    const simdi = ilk.map(c => c.slice());
    let rate = 1;
    for (let c = bas; c < COLS; c++) {
      if (st.slam) { simdi[c] = board[c].slice(); continue; }
      for (let cc = 0; cc < c; cc++) for (let r = 0; r < ROWS; r++) if (simdi[cc][r] !== 'S') tahta.karart(cc, r, true);
      const v = tahta.vurgula({ makara: c }, { renk: 0xffd21a });
      for (let cc = 0; cc < c; cc++) for (let r = 0; r < ROWS; r++) if (simdi[cc][r] === 'S') { const a = tahta.aktor(cc, r); if (a && a.klipVar('anticipate') && a.klip !== 'anticipate') a.oyna('anticipate', { loop: true }); }
      await S.wait(BEKLE_ARA);
      v.kaldir();
      // the column: placeholders out and the real symbols in without a pop (koy: no animation, no un-dim flash); the dim goes
      // back at once on the landed columns; the new column drops in short and fast (0.26 s, bottom first): <= ~0.7 s a column
      simdi[c] = board[c].slice();
      tahta.koy(simdi.map((col, cc) => (cc <= c ? col : Array(ROWS).fill('_'))));
      for (let cc = 0; cc < c; cc++) for (let r = 0; r < ROWS; r++) { if (simdi[cc][r] !== 'S') tahta.karart(cc, r, true, true); else { const a = tahta.aktor(cc, r); if (a && a.klipVar('anticipate')) a.oyna('anticipate', { loop: true }); } }
      st.landKolon = new Set();
      const hh = tahta.cell.h;
      await Promise.all(simdi[c].map((_, r) => (async () => {
        const a = tahta.aktor(c, r), w = a && a.view; if (!w) return;
        w.alpha = 0; w.y = -0.55 * hh; const ara = (ROWS - 1 - r) * 0.02; if (ara) await S.wait(ara);
        await S.tween(0.26, (e, u) => { w.y = -0.55 * hh * (1 - e); w.alpha = Math.min(1, u * 3); }, S.ease.quadIn);
        w.y = 0; w.alpha = 1; if (a.klipVar && a.klipVar('land')) a.oyna('land');
      })()));
      cal('col_stop', { semis: 2 + (c - bas) * 2 }); SO.sayac.kolonZaman.push(S.saat.ambient);
      rate += 0.06; if (root.Ses && root.Ses.dongu) root.Ses.dongu('antic_loop', { rate });
    }
    if (st.slam) { const ara = simdi.map(col => col.slice()); for (let c = bas; c < COLS; c++) if (tahta.aktor(c, 0) && tahta.aktor(c, 0).__id === '_') { await tahta.patlat([0, 1, 2, 3, 4, 5].map(r => [c, r]), {}); } await tahta.doldur(ara, { turbo: true }); }
    if (root.Ses && root.Ses.dur) root.Ses.dur('antic_loop', 0.12);
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) { tahta.karart(c, r, false); const a = tahta.aktor(c, r); if (a && a.klip === 'anticipate') a.dur(); }
    const sac = board.flat().filter(x => x === 'S').length;
    maskotDinlen();
    if (sac < 3) { cal('antic_miss'); mT('sad'); }
  }

  /* oynat(round, hooks, ctx): plays one round's events in order. round.events is the engine's book. */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [];
    st = { toplam: 0, ilk: true, bonus: null, tavan: false, gec: false, slam: false, kartli: false, basladi: false, mystery: false, squeak: false, faz: 'spin', tahtaDizi: null, kalkan: null,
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
      if (st.mystery || st.squeak || durum.palet !== 'base') { if (!st.bonus) paletKur('base'); ruhSifirla(0.4); }
      if (dugum.fare > 1 && !st.bonus) dugumKur0(1);
    }
  }
  function gecTopla(e) {
    if (e.type === 'spinEnd') st.toplam += e.win;
    else if (e.type === 'floor') st.toplam += e.to - e.from;
    else if (e.type === 'wincap') { st.tavan = true; st.toplam = e.win; }
    else if (e.type === 'reveal') st.tahtaDizi = kopya(e.board);
    else if (e.type === 'win') st.kalkan = new Set(e.clusters.flatMap(k => k.cells.map(h => h[0] * ROWS + h[1])));
    else if (e.type === 'tumble') st.tahtaDizi = dusmeTahtasi(st.tahtaDizi, st.kalkan || new Set(), e.drop);
  }

  // =====================================================================================================================
  // 5. transitions and celebrations
  // =====================================================================================================================
  // bonus entry / exit: a manhole lid rolls in from the King's side, grows over the whole screen, the scene changes under it,
  // it rolls on and out (exit: the other way). The bonus keeps its palette, music and knot.
  async function bonusGecis(ac, e, ortu) {
    SO.sayac.gecis++;
    const PX = root.PIXI, g = S.yerlesim.gorunen, b = new PX.Sprite(S.doku.al('S_lid')); b.anchor.set(0.5);
    const p0 = efekteGore(dugum.kunye), r0 = 0.3, cx = g.x + g.w / 2, cy = g.y + g.h / 2;
    const Rk = Math.hypot(g.w, g.h) / (Math.min(b.texture.width, b.texture.height) * 0.86), yon = ac ? -1 : 1;
    S.katman.ust.addChild(b); b.position.set(p0.x, p0.y); b.scale.set(r0);
    cal(ac ? 'bonus_wipe' : 'bonus_exit');
    await S.tween(ac ? 0.55 : 0.4, (k) => { b.position.set(p0.x + (cx - p0.x) * k, p0.y + (cy - p0.y) * k); b.scale.set(r0 + (Rk - r0) * k * k); b.rotation = yon * k * 5; }, S.ease.inOut);
    durum.bonus = ac; tahta.kazancTemizle(true); sonGen++;
    if (ortu) ortu();                               // under the lid: the intro scene is taken away
    if (ac) { paletKur(e.kind); dugumKur0(e.rats);
      if (root.Ses && root.Ses.muzik) root.Ses.muzik(e.kind === 'king' ? 'gizli' : 'bonus');
      ruhRenk(e.kind === 'king' ? 0xffb21a : e.kind === 'court' ? 0x3a8cff : 0x2fd0a0, e.kind === 'king' ? 0.26 : 0.12, 0.4, 0.3); }
    else { paletKur('base'); dugumKur0(1); if (root.Ses && root.Ses.muzik) root.Ses.muzik('base'); ruhSifirla(0.3); }
    await S.wait(0.06);
    await S.tween(ac ? 0.5 : 0.4, (k) => { b.position.set(cx + yon * (g.w / 2 + Rk * b.texture.width * 0.5) * k, cy); b.scale.set(Rk * (1 - 0.15 * k)); b.rotation = yon * (5 + k * 5); }, S.ease.inOut);
    b.destroy();
    if (!ac) maskotDinlen();
  }
  /* kutla(x, kart): while the shell's card (a promise) is open, the stage celebrates behind it in proportion to the win:
     soft rays behind the grate, a coin fountain from the knot, the King laughing, the tag flashing. Ends with the card. */
  async function kutla(x, kart) {
    if (!(x >= SO.esikler.big) || st.gec) { await kart; return; }
    SO.sayac.kutlama++;
    const m = kompGore({ x: GRID.x + GRID.w / 2, y: GRID.y + GRID.h / 2 }), k = olcek(), tp = efekteGore(dugum.kunye);
    mT('react_big'); logo.pop = 1.12;
    kutlama = { kademe: 0, isin: S.Efekt.isinlar(m.x, m.y, { yaricap: 560 * k, renk: 0xffd36a, alfa: 0.42, katman: S.katman.sahne }), cesme: S.Efekt.paraCesmesi(tp.x, tp.y, { kazanc: x, sure: 30 }) };
    S.Efekt.sarsinti((x >= SO.esikler.epic ? 8 : 4) * k, 0.4); dugumSars(1.5);
    try { await kart; } finally { kutlaBitir(); }
  }
  // the shell's count passes a tier (MEGA, EPIC): the stage escalates behind the card
  function kademe() {
    const kk = kutlama; if (!kk || st && st.gec) return; kk.kademe++; SO.sayac.kademe++;
    const z = olcek(), tp = efekteGore(dugum.kunye);
    S.Efekt.patlat('para', tp.x, tp.y, { adet: 16, yon: -90, yayilim: 140, katman: S.katman.efekt, olcek: [0.14 * z, 0.24 * z] });
    S.Efekt.sokHalkasi(tp.x, tp.y, { yaricap: 160 * z, renk: 0xffd36a, sure: 0.5, katman: S.katman.efekt });
    mT(kk.kademe === 1 ? 'react_big' : 'bonus'); dugumSars(2);
    if (kk.kademe >= 2) { S.Efekt.sarsinti(6 * z, 0.35); if (kk.isin && kk.isin.view) S.tween(0.5, e => { kk.isin.view.scale.set(1 + 0.35 * e); }, S.ease.out); }
  }
  function kutlaBitir() { const kk = kutlama; kutlama = null; if (!kk) return; logo.pop = 1; if (kk.cesme && kk.cesme.durdur) kk.cesme.durdur(); if (kk.isin) kk.isin.kapat(0.4); }

  // =====================================================================================================================
  // 6. the bonus intro scenes (owner 2 Dec night: "the bonus intro screen looks very amateur"; ui-core 0.3.1 API.md §3).
  //    One full-screen moment per bonus, never the kit's card: a painted plate (art/gen/istem/giris_*), the painted name
  //    (ad_*), the painted spin count (the game's own painted digits glif/0-9 + a painted FREE SPINS), the King in role on his
  //    chain and ring (the same puppet, the same thing he hangs from in the base game), light, particles, a camera push, sound.
  //    Rat Race: the King swings in on his chain over the start line, fires the start with a raised claw, the gang bolts down
  //      the tunnel and the speed lines rush out of the vanishing point.
  //    Sewer Court: green light through the storm grate; the King is lowered on his chain in front of the bench, the court
  //      falls silent (light narrows on him), the gavel BANGS (shake, dust), the name lands like a verdict.
  //    King of the Drains: the gold room; the chain hoists the King up out of the coin heap, the great drain bursts gold coins,
  //      rays turn behind him, the crowned name rises.
  //    The scene is a pure function of its time (poz): playing, skipping (ctx.atla) and the held last frame are the same code.
  //    It runs on the ambient clock (turbo does not shorten it: 2.5-2.8 s). The kit keeps the tap layer, the hint and the count.
  // =====================================================================================================================
  const GIRIS = {
    race: { T: 2.5, ad: 'ad_race', bg: 'race', fx: 0.6, ton: 0x0b2a30, isik: 0xfff0b0, kralX: 0.16, adX: 0.6, adY: 0.16, sayAn: 1.55, adAn: 1.25 },
    court: { T: 2.6, ad: 'ad_court', bg: 'court', fx: 0.66, ton: 0x06201a, isik: 0x8dffb8, kralX: 0.2, adX: 0.68, adY: 0.15, sayAn: 1.7, adAn: 1.38 },
    king: { T: 2.8, ad: 'ad_king', bg: 'king', fx: 0.7, ton: 0x2a1a04, isik: 0xffd36a, kralX: 0.19, adX: 0.6, adY: 0.2, sayAn: 1.8, adAn: 1.45 },
  };
  let G0 = null, girisYuk = null, girisCoz = null;
  function girisYukle() {
    if (!girisYuk) girisYuk = S.doku.yukle({ taban: 'assets/art/giris/', dosyalar: ['race.webp', 'court.webp', 'king.webp', 'ad_race.webp', 'ad_court.webp', 'ad_king.webp', 'free_spins.webp'] })
      .catch(e => { console.warn('sahne-oyun: intro art missing', e); });
    return girisYuk;
  }
  const ar = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  const mixRenk = (a, b, k) => (Math.round(((a >> 16) & 255) + ((((b >> 16) & 255) - ((a >> 16) & 255)) * k)) << 16) | (Math.round(((a >> 8) & 255) + ((((b >> 8) & 255) - ((a >> 8) & 255)) * k)) << 8) | Math.round((a & 255) + (((b & 255) - (a & 255)) * k));
  function girisKur(kind, opt) {
    opt = opt || {};
    const PX = root.PIXI, D = GIRIS[kind] || GIRIS.race, Y = S.yerlesim, V = Y ? Y.gorunen : { x: 0, y: 0, w: 1280, h: 720 };
    const port = V.h > V.w * 1.05, cx = V.x + V.w / 2, cy = V.y + V.h / 2;
    const F = SO.serbest && SO.serbest.h > 0 ? SO.serbest : { y: V.y, h: V.h * 0.86 }, altY = Math.min(V.y + V.h, F.y + F.h);
    const g = { kind, D, V, port, cx, cy, altY, t: 0, isaret: new Set(), hazir: false, sicak: [] };
    g.kap = new PX.Container(); g.kap.label = 'bonusGiris'; S.katman.ust.addChild(g.kap);
    g.kap.addChild(new PX.Graphics().rect(V.x - 80, V.y - 80, V.w + 160, V.h + 160).fill(D.ton));
    // the camera zooms about the floor line (the bar's top edge), not the screen centre: a push-in then lifts everything that
    // stands above the floor instead of carrying the King's feet down behind the bar (edge measurement 2 Dec night)
    g.kam = new PX.Container(); g.kam.pivot.set(cx, altY); g.kam.position.set(cx, altY); g.kap.addChild(g.kam);
    // the plate covers the window; portrait keeps its focal column (fx) on screen
    g.bg = new PX.Sprite(S.doku.al(D.bg)); g.bg.anchor.set(0.5); const k = g.bgK = Math.max(V.w / 1536, V.h / 864) * 1.05; g.bg.scale.set(k);
    const pay = Math.max(0, (1536 * k - V.w) / 2); g.bg.position.set(cx + Math.max(-pay, Math.min(pay, (0.5 - D.fx) * 1536 * k * (port ? 1 : 0))), cy); g.kam.addChild(g.bg);
    g.nok = (u, v) => ({ x: g.bg.x + (u - 0.5) * 1536 * k, y: g.bg.y + (v - 0.5) * 864 * k });
    g.arka = new PX.Container(); g.kam.addChild(g.arka);            // light and things behind the King
    // the King: a second puppet of the same definition, hanging from his chain and ring (the ring is fixed to the chain, his
    // raised paw grips the ring's lower bar, the clip keeps the paw still while the body moves)
    const bh = kralKutu.h / KRAL_OLCEK, H = (port ? 0.34 : 0.56) * V.h, ks = H / bh;
    const P = g.P = S.Kukla.olustur(kralTanim, {}); P.boyut(kralTanim.size[0] * ks, kralTanim.size[1] * ks);
    let lb = P.view.getLocalBounds(), ct = P.nokta('clawTip', 0, 0) || { x: lb.x + lb.width * 0.2, y: lb.y + lb.height * 0.1 };
    // Rat Race (landscape, audit 3 Dec R1): he stood in front of the plate's pipe pillar, one foot on its flange and the other in
    // the air beside it. Now he stands on the tiled floor LEFT of the pillar (plate u < 0.285), feet planted (poz glues the
    // lowest foot to the floor every frame), a contact shadow under them; he is made smaller where the strip between the
    // screen edge and the flange (after the camera push, x1.08) is narrower than he is.
    const raceYer = !port && kind === 'race';
    if (raceYer) {
      const vp = g.nok(0.62, 0.45), sx = (cx - vp.x) * 0.06, sol = cx + (V.x + 0.012 * V.w - sx - cx) / 1.08, sag = g.nok(0.285, 0).x - 0.015 * V.w;
      const yer = Math.max(40, sag - sol), olc = Math.min(1, (yer / lb.width) * 0.98, 0.46 / 0.56);
      if (olc < 1) { P.boyut(kralTanim.size[0] * ks * olc, kralTanim.size[1] * ks * olc); lb = P.view.getLocalBounds(); ct = P.nokta('clawTip', 0, 0) || ct; }
      g.raceSag = sag; g.ayakV = 0.79; g.olc = olc;
    }
    // portrait intro (measured 3 Dec at 390x844): the King must fit between the count (head ceiling) and the kit's "Tap to
    // continue" pill (his floor on the held frame) on every frame of his idle; hoisted with his legs hanging the King of the
    // Drains had his toes 27 px into the pill, the race idle his ear 2 px into the count: 0.92 / 0.93 / 0.96 of the common size
    if (port && !opt.toplam) { g.olc = { king: 0.92, race: 0.93, court: 0.96 }[kind] || 1; P.boyut(kralTanim.size[0] * ks * g.olc, kralTanim.size[1] * ks * g.olc); lb = P.view.getLocalBounds(); ct = P.nokta('clawTip', 0, 0) || ct; }
    g.kralAlt = lb.y + lb.height - ct.y; g.kralUst = ct.y - lb.y;     // claw to feet, crown to claw
    g.sH = Math.max(0.12, H * (g.olc || 1) / 370 * 0.13 * 1.05);                     // ring scale against the figure (the base game's ratio)
    // the contact shadow under his feet (Race: he stands on the floor; poz moves it with the feet, it fades in as he lands)
    if (raceYer) { g.golge = new PX.Sprite(S.Efekt.doku('yumusak')); g.golge.anchor.set(0.5); g.golge.tint = 0x000000; g.golge.alpha = 0; g.kam.addChild(g.golge); }
    g.asma = new PX.Container(); g.kam.addChild(g.asma);
    const zt = S.doku.al('zincir'); g.zincir = new PX.TilingSprite({ texture: zt, width: zt.width, height: zt.height }); g.zincir.anchor.set(0.5, 1); g.zincir.scale.set(g.sH);
    g.halka = new PX.Sprite(S.doku.al('halka')); g.halka.anchor.set(220 / 441, 534 / 575); g.halka.scale.set(g.sH);
    g.asma.addChild(g.zincir, g.halka, P.view);
    g.kralX = port ? V.x + V.w * (kind === 'race' ? 0.3 : 0.28) : V.x + V.w * D.kralX;
    // Sewer Court (landscape): the plate has two wall lanterns on brackets (u 0.10-0.16 and 0.20-0.26); the King hung over the
    // second one's bracket and the lantern showed beside his arm with nothing holding it (audit 2 Dec night K5). He hangs to the
    // right of both brackets (plate u 0.33), measured on the plate, not on the window
    if (!port && kind === 'court') g.kralX = g.nok(0.33, 0).x;
    if (raceYer) g.kralX = g.raceSag - (lb.x + lb.width - ct.x);         // his right edge (cape) just left of the flange
    // Sewer Court total (landscape, audit 3 Dec Y4): the kit centres the amount on the screen and at plate u 0.33 the King
    // hung in that column (the name over his crown and eyes, the amount over his mouth and chest). Left of it are the two
    // lantern brackets (K5), so he hangs at the right edge, in front of the pews, and the name and the amount stand in the
    // middle between the brackets and him. 0.93: the camera push (x1.06), its drift and the swing keep his ear on screen.
    if (!port && kind === 'court' && opt.toplam) { g.kralX = V.x + V.w * 0.93 - (lb.x + lb.width - ct.x); g.kralSol = g.kralX + lb.x - ct.x; }
    // the ring where the feet stop just above the floor line (portrait: above the kit's "Tap to continue" pill too, audit 3 Dec S18)
    g.ringY = altY - (port ? 0.07 : 0.045) * V.h - g.kralAlt;
    if (raceYer) g.ringY = Math.min(g.nok(0, g.ayakV).y, altY - 0.015 * V.h) - g.kralAlt;   // on the plate's floor, never under the bar
    if (kind === 'king') g.ringY -= 0.08 * V.h;                       // hoisted off the heap: he ends up higher than he starts
    g.ringY = Math.max(g.ringY, V.y + (ct.y - lb.y) + 0.03 * V.h);     // crown and ears on screen
    g.pivotY = V.y - 30; g.L0 = g.ringY - g.pivotY;
    g.on = new PX.Container(); g.kam.addChild(g.on);                // things in front of the King
    g.parc = new PX.Container(); g.kap.addChild(g.parc);
    g.isik = new PX.Sprite(S.Efekt.doku('yumusak')); g.isik.anchor.set(0.5); g.isik.blendMode = 'add'; g.isik.tint = D.isik; g.isik.alpha = 0; g.arka.addChild(g.isik);
    // painted name and the painted count (outside the camera: sharp and still once landed)
    const sagKral = g.kralSol != null;                               // the court total: the King on the right, the name centred
    const adTex = S.doku.al(D.ad);
    let adW = Math.min(port ? 0.9 * V.w : (opt.toplam ? 0.42 : kind === 'king' ? 0.44 : 0.5) * V.w, 760, sagKral ? Math.max(0.24 * V.w, 2 * (g.kralSol - 0.03 * V.w - cx)) : 1e9);
    let adX = port || sagKral ? cx : V.x + V.w * (opt.toplam ? 0.56 : D.adX), adY = null;
    // Rat Race intro (landscape, audit 3 Dec S19: the plate's hanging sign was empty and the name lay half over it): the name
    // lands ON the sign, where the sign ends up after the camera's push (x1.08 towards the tunnel)
    if (raceYer && !opt.toplam) {
      const vp = g.nok(0.62, 0.45), cam = q => ({ x: cx + (cx - vp.x) * 0.06 + (q.x - cx) * 1.08, y: altY + (cy - vp.y) * 0.05 + (q.y - altY) * 1.08 });
      const a = cam(g.nok(0.465, 0.205)), b = cam(g.nok(0.825, 0.345));
      adW = Math.min(adW, (b.x - a.x) * 0.9, (b.y - a.y) * 0.86 * adTex.width / adTex.height); adX = (a.x + b.x) / 2; adY = (a.y + b.y) / 2;
    }
    // landscape: the name keeps clear of the King (audit 3 Dec R2: at Sewer Court, Mystery -> Court included, the "S" lay over
    // his crown and right ear): its left edge stays right of his rest bounds after the camera's largest push (x1.08) and drift
    if (!port && !sagKral) {
      g.kralSagP = cx + (g.kralX + lb.x + lb.width - ct.x - cx) * 1.08 + 0.012 * V.w;
      const sol = g.kralSagP + 0.02 * V.w, sagS = V.x + 0.98 * V.w;
      if (adX - adW / 2 < sol) { adW = Math.min(adW, sagS - sol); adX = sol + adW / 2; }
    }
    g.ad = new PX.Sprite(adTex); g.ad.anchor.set(0.5); g.adS = adW / adTex.width; g.ad.scale.set(g.adS); g.ad.alpha = 0;
    g.adPos = port ? { x: cx, y: V.y + (opt.toplam ? 0.1 : 0.072) * V.h + adTex.height * g.adS * 0.5 } : { x: adX, y: adY != null ? adY : V.y + V.h * D.adY + adTex.height * g.adS * 0.35 };
    g.ad.position.set(g.adPos.x, g.adPos.y); g.kap.addChild(g.ad);
    g.say = new PX.Container(); g.kap.addChild(g.say);
    const rakH = port ? 0.075 * V.h : 0.13 * V.h; g.rakH = rakH;
    g.sayi = sayiYap(rakH); g.say.addChild(g.sayi.view);
    g.fs = new PX.Sprite(S.doku.al('free_spins')); g.fs.anchor.set(0.5, 0); g.fs.scale.set(rakH * 0.5 / g.fs.texture.height); g.fs.y = rakH * 0.55; g.say.addChild(g.fs);
    g.sayPos = { x: g.adPos.x, y: g.adPos.y + adTex.height * g.adS * 0.5 + rakH * 0.62 };
    g.say.position.set(g.sayPos.x, g.sayPos.y); g.say.alpha = 0; if (opt.toplam) g.say.visible = false;      // the total: the kit writes the amount
    g.deger = null; g.pop = 0;
    // per-kind props
    if (kind === 'race') {
      g.cizgi = Array.from({ length: 14 }, (_, i) => { const sp = new PX.Sprite(S.Efekt.doku('bant')); sp.anchor.set(0, 0.5); sp.blendMode = 'add'; sp.tint = 0xffffff; sp.alpha = 0; sp.__a = (i / 14) * Math.PI * 2 + 0.2 * Math.sin(i * 7.1); sp.__f = (i * 0.37) % 1; g.arka.addChild(sp); return sp; });
      // standing poses only: gang1/2 kick their legs and read as floating in mid-hop (audit 2 Dec night K6)
      g.fareler = Array.from({ length: 7 }, (_, i) => { const sp = new PX.Sprite(S.doku.al('gang' + [4, 6, 3, 7, 5, 8, 4][i])); sp.anchor.set(0.5, 0.95); sp.visible = false; sp.__i = i; g.on.addChild(sp); return sp; });
    }
    if (kind === 'court') {
      g.huzme = [0, 1, 2].map(i => { const sp = new PX.Sprite(S.Efekt.doku('bant')); sp.anchor.set(0, 0.5); sp.blendMode = 'add'; sp.tint = i === 1 ? 0xffe08a : 0x7dffb0; sp.alpha = 0; g.arka.addChild(sp); return sp; });
      g.spot = new PX.Sprite(S.Efekt.doku('yumusak')); g.spot.anchor.set(0.5); g.spot.blendMode = 'add'; g.spot.tint = 0xfff3c0; g.spot.alpha = 0; g.arka.addChild(g.spot);
    }
    if (kind === 'king') {
      g.parlama = new PX.Sprite(S.Efekt.doku('yumusak')); g.parlama.anchor.set(0.5); g.parlama.blendMode = 'add'; g.parlama.tint = 0xffd36a; g.parlama.alpha = 0; g.arka.addChild(g.parlama);
    }
    // portrait: the King hangs below the name and the count (audit 2 Dec night K12: "6 FREE SPINS" lay over his crown and eyes)
    // the total: under the amount AND its multiplier after the camera's push-in (x1.08 about the floor line lifts his crown;
    // audit 3 Dec S16: "644.45x" touched the crown's tips at 390x844)
    // the total scene: the kit's amount line (amount over its multiplier) stands under the painted name with a clear gap (the
    // first frames had the amount on the name's lower edge); capped: the kit's MAX WIN title goes above the amount, so lower still
    if (opt.toplam) g.cizgiY = g.adPos.y + adTex.height * g.adS * 0.5 + (port ? 0.075 : 0.105) * V.h + (opt.capped ? 0.06 * V.h : 0);
    // audit 3 Dec R4: at 390x844 the race camera's push (x1.08 about the floor, the race also lifts by its vanishing point) took the
    // ear tip and the crown's knob into "FREE SPINS": the clearance is now measured after the camera, 0.02 V.h (17 px at 844) under the count
    if (port) { const dy = kind === 'race' ? Math.min(0, (cy - g.nok(0.62, 0.45).y) * 0.05) : 0, ustSinir = Math.max(altY - (altY + dy - (g.sayPos.y + rakH * 1.2 + 0.02 * V.h)) / 1.085, opt.toplam ? g.altY - (g.altY - (g.cizgiY + 0.1 * V.h)) / 1.08 : 0), ust = g.ringY - g.kralUst; if (ust < ustSinir) { g.ringY += ustSinir - ust; g.L0 = g.ringY - g.pivotY; } }
    // portrait, the intro: a ceiling for the King's head (head, ears, crown) on every frame, under FREE SPINS at its pop's largest
    // (x1.1) with 0.018 V.h (15 px at 844) between; audit 3 Dec R4: the settled swing still had the ear tip 5-7 px into it
    // the intro's name and count sit 0.028 V.h higher than the total's (0.072 V.h from the top): the head gets its room without
    // pushing the feet onto the kit's "Tap to continue" pill (measured 3 Dec at 390x844: race 5 px, king -6 px with 0.1 V.h)
    g.basSinir = port && !opt.toplam ? g.sayPos.y + rakH * 1.05 * 1.1 + 0.018 * V.h : null;
    // the race swing's right-hand limit (portrait: a narrow screen; edge measurement 2 Dec night: the first swing back took the
    // King 80 px past the right edge at 390x844): his right edge at rest, then the largest swing to the right that keeps it on
    // screen under the camera push (x1.08). poz limits the swing softly (tanh): no invisible wall, the pendulum just swings less.
    g.asma.position.set(g.kralX, g.pivotY); g.asma.rotation = 0; g.halka.position.set(0, g.L0); P.view.position.set(-ct.x, g.L0 - ct.y);
    { const b = P.view.getBounds(), r0 = g.kap.toLocal({ x: b.x + b.width, y: b.y }).x, E = V.x + V.w * 0.98, lev = g.L0 + g.kralAlt;
      g.phiSag = Math.asin(Math.max(0.02, Math.min(1, ((E - cx) / 1.08 + cx - r0) / lev))); }
    return g;
  }
  // the painted count: the game's own painted digits (glif), the kit's count drives it, every step pops
  function rakamYaz(g, v) {
    if (g.deger === v) return; g.deger = v; g.pop = 1; g.sayi.kur(v);
  }
  // the pose of the scene at time t (s); one-shot events fire once when t passes their mark (not when skipped)
  function poz(g, t) {
    const D = g.D, T = D.T, V = g.V, P = g.P, sar = Math.sin, son = t >= T, k = g.bgK;
    const bir = (ad, at, fn) => { if (t >= at && !g.isaret.has(ad)) { g.isaret.add(ad); if (!g.sessiz) fn(); } };
    g.kap.alpha = ar(t, 0, 0.2) * (g.sonAlfa == null ? 1 : g.sonAlfa);
    // camera: a slow push towards the action, then it holds and breathes
    const it = S.ease.out(ar(t, 0, T)), nefes = son ? sar((t - T) * 1.3) * 0.004 : 0;
    let L = g.L0, aci = 0;
    if (g.kind === 'race') {
      const vp = g.nok(0.62, 0.45);
      g.kam.scale.set(1 + 0.08 * it + nefes); g.kam.position.set(g.cx + (g.cx - vp.x) * 0.06 * it, g.altY + (g.cy - vp.y) * 0.05 * it);
      // the swing in: from far left, damped pendulum around the ceiling point
      if (g.golge) {   // landscape: he drops onto the floor beside the pillar on his chain (lands at 0.28 s), then stands
        const d = ar(t, 0, 0.28); L = g.L0 - (1 - d * d) * 0.32 * V.h; aci = 0;
        bir('ayak', 0.28, () => { cal('rat_join', { semis: -3, vol: 0.6 }); g.sars = { t0: t, guc: 5, sure: 0.22 }; if (g.ayakP) S.Efekt.patlat('toz', g.ayakP.x, g.ayakP.y, { adet: 12, alan: [g.ayakP.w, 10], olcek: [0.3 * k * 2, 0.6 * k * 2], katman: g.parc, ambient: true }); });
      } else {
        const u = Math.max(0, t - 0.05); aci = 1.15 * Math.cos(2 * Math.PI * u / 1.35) * Math.exp(-2.7 * u) + (son ? 0.015 * sar((t - T) * 2.2) : 0);
        if (aci < 0 && g.phiSag < 0.6) aci = -g.phiSag * Math.tanh(-aci / g.phiSag);   // the swing to the right stays on screen
      }
      g.bg.tint = mixRenk(0x8090a0, 0xffffff, S.ease.out(ar(t, 0, 0.5)));
      g.isik.position.set(vp.x, vp.y); g.isik.width = g.isik.height = 300 * k * (1 + 0.3 * ar(t, 1.0, 1.3)) * (1 + 0.05 * sar(t * 6)); g.isik.alpha = 0.35 + 0.4 * ar(t, 1.0, 1.15) * (1 - 0.5 * ar(t, 1.3, 2.2));
      // speed lines rush out of the vanishing point after the start
      const hiz = ar(t, 1.0, 1.15);
      for (const sp of g.cizgi) { const f = ((t * 1.6 + sp.__f) % 1), r0 = 40 * k + f * f * 900 * k; sp.position.set(vp.x + Math.cos(sp.__a) * r0, vp.y + Math.sin(sp.__a) * r0 * 0.62); sp.rotation = Math.atan2(Math.sin(sp.__a) * 0.62, Math.cos(sp.__a)); sp.width = (60 + 320 * f) * k; sp.height = 10 * k * (0.5 + f); sp.alpha = hiz * 0.55 * f * (1 - f) * 4 * (son ? 0.6 : 1); }
      // the gang bolts from the start line into the tunnel: hops, getting small towards the vanishing point
      for (const sp of g.fareler) {
        const t0 = 1.05 + sp.__i * 0.07, u2 = ar(t, t0, t0 + 1.25); sp.visible = t >= t0 && u2 < 1;
        if (!sp.visible) continue;
        // feet on the plate's floor (audit 3 Dec Y3, K6): the run follows the floor line from the plate's foreground point to
        // the tunnel's floor vanishing point; where that point lies under the bar the run starts where the line crosses the
        // floor-above-the-bar line, never on a lifted copy of the line (the old start was pulled up and the whole run floated:
        // ~55 px over the floor at the peak frame). The size shrinks with the distance to the vanishing point (perspective).
        // start points (audit 3 Dec R3): landscape right of the pillar the King stands beside; portrait spread over the visible width
        // (the plate's u 0.3-0.65 lay off the left edge at 390 wide: a rat showed as a bandana slice at the edge)
        const a = g.port ? { x: V.x + V.w * (0.2 + 0.2 * (sp.__i % 4) + 0.08 * Math.floor(sp.__i / 4)), y: g.nok(0, 0.96).y } : g.nok(0.45 + 0.06 * (sp.__i % 4) + 0.03 * Math.floor(sp.__i / 4), 0.96), b = { x: vp.x, y: vp.y + 30 * k }, e2 = S.ease.out(u2);
        const ust = g.altY - 0.025 * V.h, e0 = a.y > ust ? Math.min(0.9, (a.y - ust) / Math.max(1, a.y - b.y)) : 0, e = e0 + (1 - e0) * e2, uzak = (1 - e) / (1 - e0);
        const x = a.x + (b.x - a.x) * e, y = a.y + (b.y - a.y) * e - Math.abs(sar(u2 * Math.PI * 5)) * 14 * k * uzak;   // a running bounce, feet back on the floor every step
        const s0 = 0.34 * k * Math.max(0.12, uzak); sp.position.set(x, y); sp.scale.set(s0 * (sp.__i % 2 ? -1 : 1), s0); sp.alpha = 1 - ar(u2, 0.8, 1);
        { const bb = sp.getBounds(), p0 = g.kap.toLocal({ x: bb.x, y: bb.y }), p1 = g.kap.toLocal({ x: bb.x + bb.width, y: bb.y + bb.height });   // whole in the window or not shown
          if (p0.x < V.x || p1.x > V.x + V.w || p0.y < V.y || p1.y > g.altY) sp.visible = false; }
      }
      bir('fire', 1.0, () => { P.tepki('react_big'); cal('rat_join', { semis: 4 }); cal('king_laugh', { vol: 0.9 }); const c = g.nok(0.4, 0.92); S.Efekt.patlat('toz', c.x, c.y, { adet: 22, alan: [V.w * 0.45, 30], olcek: [0.4 * k * 2, 0.8 * k * 2], katman: g.parc, ambient: true }); g.sars = { t0: t, guc: 6, sure: 0.3 }; });
      bir('poz', 0.55, () => P.tepki('bonus'));
      bir('ad', D.adAn, () => { cal('tag_up_2', { semis: 2 }); S.Efekt.patlat('isilti', g.adPos.x, g.adPos.y, { adet: 16, alan: [g.ad.width * 0.8, g.ad.height * 0.5], katman: g.parc, ambient: true }); });
    } else if (g.kind === 'court') {
      const bank = g.nok(0.62, 0.5), pen = g.nok(0.66, 0.2);
      g.kam.scale.set(1 + 0.06 * it + nefes); g.kam.position.set(g.cx + 14 * it, g.altY + 8 * it);
      // lowered on the chain from above, a small bounce at the stop
      const in1 = ar(t, 0.12, 0.8); L = g.L0 - (1 - S.ease.back(in1)) * 0.75 * V.h; aci = 0.05 * sar(t * 3.1) * (1 - ar(t, 0.8, 1.6)) + (son ? 0.012 * sar((t - T) * 2) : 0);
      // the grate's light: three shafts sweep, then narrow onto the King (the court falls silent), the bang flashes them
      const dar = ar(t, 0.9, 1.15), flas = ar(t, 1.15, 1.18) * (1 - ar(t, 1.2, 1.7));
      g.huzme.forEach((sp, i) => { sp.position.set(pen.x + (i - 1) * 70 * k, pen.y); sp.rotation = 2.15 + (i - 1) * 0.18 * (1 - 0.6 * dar) + 0.06 * sar(t * 0.9 + i * 2); sp.width = 1100 * k; sp.height = (120 - 50 * dar) * k; sp.alpha = (0.18 + 0.1 * sar(t * 2 + i)) * ar(t, 0, 0.5) + 0.35 * flas; });
      g.bg.tint = mixRenk(0x6a8a80, 0xffffff, S.ease.out(ar(t, 0, 0.5)) * (1 - 0.35 * dar * (1 - ar(t, 1.15, 1.5))));
      g.spot.position.set(g.kralX, g.ringY + g.kralAlt * 0.6); g.spot.width = 520 * k; g.spot.height = 640 * k; g.spot.alpha = 0.55 * dar;
      g.isik.position.set(bank.x, bank.y); g.isik.width = g.isik.height = 500 * k; g.isik.alpha = 0.6 * flas;
      bir('in', 0.75, () => { cal('squeak_tie', { vol: 0.7 }); });
      bir('sus', 0.95, () => { P.tepki('carpan'); cal('king_ooh', { vol: 0.8 }); });
      bir('bang', 1.18, () => { cal('mult_hit', { semis: 6 }); cal('floor_up'); g.sars = { t0: t, guc: 12, sure: 0.45 }; S.Efekt.patlat('toz', bank.x, bank.y + 40 * k, { adet: 26, alan: [260 * k, 40 * k], olcek: [0.5, 1.0], katman: g.parc, ambient: true }); S.Efekt.sokHalkasi(bank.x, bank.y, { yaricap: 420 * k, renk: 0xb8ffd0, sure: 0.5, katman: g.parc }); P.tepki('react_big'); });
      bir('ad', D.adAn, () => { cal('tag_up_3', { semis: 0 }); S.Efekt.sokHalkasi(g.adPos.x, g.adPos.y, { yaricap: 300, renk: 0x7dffb0, sure: 0.45, katman: g.parc }); });
    } else {
      const dren = g.nok(0.82, 0.24), taht = g.nok(0.74, 0.55);
      g.kam.scale.set(1 + 0.07 * it + nefes); g.kam.position.set(g.cx - 10 * it, g.altY + 12 * it);
      // hoisted up out of the coin heap by the chain
      const in1 = ar(t, 0.1, 1.0), Lyer = g.L0 + 0.2 * V.h; L = Lyer + (g.L0 - Lyer) * S.ease.back(in1);   // from standing on the heap (the floor rule below holds him there) up aci = 0.03 * sar(t * 2.6) * (1 - ar(t, 1.0, 1.8)) + (son ? 0.012 * sar((t - T) * 2) : 0);
      const pat = ar(t, 1.0, 1.1);
      g.bg.tint = mixRenk(0x7a6040, 0xffffff, S.ease.out(ar(t, 0, 0.6)));
      g.parlama.position.set(dren.x, dren.y); g.parlama.width = g.parlama.height = (380 + 260 * pat) * k * (1 + 0.04 * sar(t * 5)); g.parlama.alpha = 0.25 + 0.45 * pat;
      g.isik.position.set(g.kralX, g.ringY + g.kralAlt * 0.45); g.isik.width = 600 * k; g.isik.height = 720 * k; g.isik.alpha = 0.45 * ar(t, 0.6, 1.2);
      if (pat > 0 && !g.isin && !g.sessiz) g.isin = S.Efekt.isinlar(g.kralX, g.ringY + g.kralAlt * 0.4, { yaricap: 620 * k, renk: 0xffd36a, alfa: 0.38, katman: g.arka });
      bir('kalk', 0.15, () => { cal('king_snicker', { vol: 0.8 }); });
      bir('patla', 1.0, () => { P.tepki('bonus'); cal('king_laugh'); cal('tag_up_3', { semis: 4 }); g.sars = { t0: t, guc: 10, sure: 0.4 };
        S.Efekt.patlat('para', dren.x, dren.y, { adet: 34, hiz: [380, 820], yon: 160, yayilim: 60, yercekimi: 1400, olcek: [0.12 * k * 2.2, 0.2 * k * 2.2], katman: g.parc, ambient: true });
        S.Efekt.patlat('para', taht.x, taht.y, { adet: 18, hiz: [420, 760], yon: -90, yayilim: 70, olcek: [0.12 * k * 2.2, 0.2 * k * 2.2], katman: g.parc, ambient: true }); });
      bir('ad', D.adAn, () => { cal('mult_hit', { semis: 9 }); S.Efekt.patlat('isilti', g.adPos.x, g.adPos.y, { adet: 22, alan: [g.ad.width * 0.8, g.ad.height * 0.5], renk: [0xffe48a, 0xffffff], katman: g.parc, ambient: true }); });
    }
    // the camera has one writer (this function): the way-out push and the shakes are added here, not by tweens on g.kam
    if (g.zoomEk) g.kam.scale.set(g.kam.scale.x + g.zoomEk);
    if (g.sars) { const u = (t - g.sars.t0) / g.sars.sure; if (u >= 1 || u < 0) g.sars = null; else { const a = g.sars.guc * (1 - u) * (1 - u), w = 2 * Math.PI * 34 * (t - g.sars.t0); g.kam.x += a * sar(w); g.kam.y += a * Math.cos(w * 0.83); } }
    // the chain and the King on it
    g.asma.position.set(g.kralX, g.pivotY); g.asma.rotation = aci;
    const ct = P.nokta('clawTip', 0, 0) || { x: 0, y: 0 };
    const asmaKoy = L1 => { const kalan = Math.max(40, L1 - (534 - 22) * g.sH); g.zincir.height = kalan / g.sH; g.zincir.position.set(0, kalan); g.halka.position.set(0, L1); P.view.position.set(-ct.x, L1 - ct.y); };
    asmaKoy(L);
    // the head ceiling (portrait intro, see girisKur): the chain gives so the head never rises into the count; the floor rule
    // below still has the last word
    if (g.basSinir != null) { const hy = Math.min(...['head', 'earL', 'earR', 'crown'].map(n => P.parca(n)).filter(Boolean).map(d => g.kap.toLocal({ x: 0, y: d.getBounds().y }).y));
      if (hy < g.basSinir) { L += (g.basSinir - hy) / (g.kam.scale.y * Math.max(0.5, Math.cos(aci))); asmaKoy(L); } }
    // floor rule (DENETIM-DONGUSU §1, edge measurement 2 Dec night): on no frame does any part of the King go under the floor
    // line (the bar's top edge). Measured after the camera and the swing; the chain is shortened by what sticks out.
    const zem = g.altY - (g.port && !g.toplam ? 0.015 + 0.051 * ar(t, T - 0.6, T) : 0.015) * V.h,   // portrait intro: the kit's pill (it shows on the held frame) becomes his floor over the last 0.6 s (feet 8 px above it at 844)
      kb = P.view.getBounds(), alt = g.kap.toLocal({ x: kb.x, y: kb.y + kb.height }).y;
    if (alt > zem) { L -= (alt - zem) / (g.kam.scale.y * Math.max(0.5, Math.cos(aci))); asmaKoy(L); }
    // Race (landscape): once landed the lowest foot is glued to the plate's floor (both ways: a pose that lifts or drops the legs
    // does not float him), never under the floor line; the shadow follows the feet
    if (g.golge) {
      const bacak = ['legL', 'legR'].map(n => P.parca(n)).filter(Boolean).map(d => d.getBounds());
      if (bacak.length) {
        const x0 = Math.min(...bacak.map(b => b.x)), x1 = Math.max(...bacak.map(b => b.x + b.width)), y1 = Math.max(...bacak.map(b => b.y + b.height));
        const ay = g.kap.toLocal({ x: (x0 + x1) / 2, y: y1 }), en = (x1 - x0) / Math.max(1e-6, g.kap.worldTransform.a), zem2 = Math.min(zem, g.kap.toLocal(g.kam.toGlobal(g.nok(0, g.ayakV))).y);
        const indi = ar(t, 0.2, 0.28);
        if (indi >= 1 && Math.abs(ay.y - zem2) > 0.5) { L += (zem2 - ay.y) / g.kam.scale.y; asmaKoy(L); }
        const gy = indi >= 1 ? zem2 : ay.y, gk = g.kam.toLocal(g.kap.toGlobal({ x: ay.x, y: gy }));
        g.golge.position.set(gk.x, gk.y - 2); g.golge.width = en / g.kam.scale.x * 1.15; g.golge.height = g.golge.width * 0.16; g.golge.alpha = 0.5 * ar(t, 0.1, 0.28);
        g.ayakP = { x: ay.x, y: gy, w: en };
      }
    }
    // the name: lands at its mark (race: drops in tilted; court: slams down like a verdict; king: rises with a glint)
    const ak = ar(t, D.adAn - 0.05, D.adAn + 0.45), ae = S.ease.back(ak);
    if (g.kind === 'race') { g.ad.scale.set(g.adS * (0.3 + 0.7 * ae)); g.ad.rotation = (1 - ak) * -0.3; g.ad.position.set(g.adPos.x + (1 - ae) * 120, g.adPos.y); }
    else if (g.kind === 'court') { g.ad.scale.set(g.adS * (1.8 - 0.8 * S.ease.out(ak))); g.ad.rotation = 0; g.ad.position.set(g.adPos.x, g.adPos.y); }
    else { g.ad.scale.set(g.adS * (0.6 + 0.4 * ae)); g.ad.rotation = 0; g.ad.position.set(g.adPos.x, g.adPos.y + (1 - ae) * 90); }
    g.ad.alpha = Math.min(1, ak * 4);
    if (son) g.ad.y = g.adPos.y + sar((t - T) * 1.6) * 3;
    // the count: FREE SPINS slides in, the painted number counts with the kit and pops on every step
    const sk = S.ease.back(ar(t, D.sayAn, D.sayAn + 0.35)); g.say.alpha = Math.min(1, ar(t, D.sayAn, D.sayAn + 0.12)); g.say.scale.set(0.6 + 0.4 * sk);
    g.pop = Math.max(0, g.pop - 0.12); g.sayi.view.scale.set(1 + 0.22 * g.pop);
    if (son && !g.hazir) { g.hazir = true; SO.sayac.giris = (SO.sayac.giris || 0) + 1; }
    if (g.toplam) {
      // the amount line stays readable: no bright streak or light behind it (TOPLAM-SAHNESI-GOREVI: no bright pattern beside or behind the line)
      g.isik.alpha *= 0.45; if (g.cizgi) for (const sp of g.cizgi) sp.alpha *= 0.3; if (g.huzme) for (const sp of g.huzme) sp.alpha *= 0.5;
      if (g.capped) bir('maks', T - 0.1, () => { const c = g.nok(0.5, 0.2); cal('tag_up_3', { semis: 7 });
        S.Efekt.patlat('para', c.x, c.y, { adet: 40, hiz: [380, 900], yon: -90, yayilim: 160, yercekimi: 1300, olcek: [0.12 * k * 2.2, 0.2 * k * 2.2], katman: g.parc, ambient: true });
        if (!g.isin) g.isin = S.Efekt.isinlar(g.kralX, g.ringY + g.kralAlt * 0.4, { yaricap: 620 * k, renk: 0xffd36a, alfa: 0.3, katman: g.arka }); });
    }
  }
  // the head clearance (audit 3 Dec R4): CSS px from the lowest edge of the name / the count to the top of the King's head
  // (head, ears, crown boxes), where they overlap sideways; negative = the text lies over the head. null when no text shows
  function basBosluk(g) {
    g = g || G0; if (!g || !g.P) return null; const k = cssK(), kutu = o => { const b = o.getBounds(); return { x0: b.x, x1: b.x + b.width, y0: b.y, y1: b.y + b.height }; };
    const bas = ['head', 'earL', 'earR', 'crown'].map(n => g.P.parca(n)).filter(Boolean).map(kutu); if (!bas.length) return null;
    const o = {};
    for (const [ad, sp, al] of [['ad', g.ad, g.ad.alpha], ['say', g.fs, g.say.visible ? g.say.alpha : 0]]) {
      if (!(al > 0.05)) continue; const y = kutu(sp); let en = Infinity;
      for (const b of bas) if (b.x1 > y.x0 && b.x0 < y.x1) en = Math.min(en, b.y0 - y.y1);
      if (en < Infinity) o[ad] = Math.round(en * k * 10) / 10;
    }
    const ayak = ['legL', 'legR'].map(n => g.P.parca(n)).filter(Boolean).map(kutu); if (ayak.length) o.ayakAlt = Math.round(Math.max(...ayak.map(b => b.y1)) * k * 10) / 10;
    return Object.keys(o).length > (o.ayakAlt != null ? 1 : 0) ? o : null;
  }
  SO.basBosluk = basBosluk;
  // the scene ticker (ambient clock): drives the running scene's time and its idle life once it holds the last frame
  function girisTik(dt) {
    const g = G0; if (!g || g.bitti) return;
    g.t += dt / 1000; poz(g, g.t); if (g.sayKontrol) g.sayKontrol();
    if (g.port) { const b = basBosluk(g); if (b) { const m = SO.sayac.basBosluk = SO.sayac.basBosluk || {}, v = Math.min(b.ad == null ? 1e9 : b.ad, b.say == null ? 1e9 : b.say); if (m[g.kind] == null || v < m[g.kind]) { m[g.kind] = v; m[g.kind + '_t'] = +g.t.toFixed(2); } } }
    if (g.t >= g.D.T && girisCoz && (g.sayildi || g.atlandi)) { const c = girisCoz; girisCoz = null; c(); }
  }
  /* oyun.bonusGiris(ctx) -> Promise: resolves on the held last frame (name and count standing). ctx: ui-core API.md §3 */
  async function bonusGiris(ctx) {
    ctx = ctx || {}; await girisYukle();
    if (G0) girisSil();
    if (!SO.girisTikVar) { SO.girisTikVar = true; S.every(dt => girisTik(dt), { ambient: true }); }
    const g = G0 = girisKur(ctx.kind); SO.sayac.girisTur = Object.assign(SO.sayac.girisTur || {}, { [ctx.kind]: ((SO.sayac.girisTur || {})[ctx.kind] || 0) + 1 });
    SO.giris = { kind: ctx.kind, ad: g.D.ad, spins: ctx.spins, sosyal: !!ctx.sosyal };
    maskot.view.visible = true;
    const n = ctx.spins || 0, say = () => {
      if (g.sayBasladi) return; g.sayBasladi = true;
      Promise.resolve(ctx.say ? ctx.say((v, done) => { if (g.atlandi && !done) return; rakamYaz(g, done ? n : v); if (!done && !g.atlandi) cal('count_tick', { vol: 0.5, semis: Math.min(8, v) }); }) : null).then(() => { g.sayildi = true; rakamYaz(g, n); });
    };
    rakamYaz(g, 1);
    poz(g, 0);              // posed before its first drawn frame (edge measurement: an unposed King showed top-left for a frame)
    if (ctx.hizli) { g.sessiz = true; g.t = g.D.T; rakamYaz(g, n); g.sayildi = true; say(); poz(g, g.t); return; }
    ctx.atla && ctx.atla(() => { if (g.bitti) return; g.atlandi = true; g.sessiz = true; g.t = Math.max(g.t, g.D.T); rakamYaz(g, n); say(); poz(g, g.t); g.sessiz = false; });
    g.sayKontrol = () => { if (g.t >= g.D.sayAn) say(); };
    return new Promise(res => { girisCoz = res; });
  }
  /* oyun.bonusGirisBitti({ kind, hizli }): the way onto the bonus board: the camera pushes on into the scene while the manhole
     lid rolls over the screen; under the lid the scene goes, the bonus palette, music and knot are set; the lid rolls on. 1.1 s */
  async function bonusGirisBitti(o) {
    o = o || {}; const g = G0, e = st && st.girisE;
    if (g && !o.hizli) { S.tween(0.5, u => { if (!g.bitti) g.zoomEk = 0.12 * u; }, S.ease.in, { ambient: true }); }
    if (st && e) { st.girisGecti = true; if (o.hizli) { girisSil(); durum.bonus = true; tahta.kazancTemizle(true); sonGen++; paletKur(e.kind); dugumKur0(e.rats); if (root.Ses && root.Ses.muzik) root.Ses.muzik(e.kind === 'king' ? 'gizli' : 'bonus'); } else await bonusGecis(true, e, girisSil); }
    else girisSil();
  }
  /* oyun.sayimSahnesi(tur, ctx) (ui-core 0.3.3, API.md section 3): the bonus total is the bonus's own scene played again (the same
     plate, the King on his chain, the painted bonus name); the kit writes the amount on the line where the free-spins count stood
     (ctx.yer), a soft dark pool behind that line keeps it readable; the King laughs when the count ends; capped: gold burst and rays
     (the kit writes MAX WIN above the amount, so the line goes a little lower and clear of the name). Resolves on the held frame. */
  async function sayimSahnesi(tur, ctx) {
    ctx = ctx || {}; if (tur !== 'bonustotal') return;
    await girisYukle(); if (G0) girisSil();
    if (!SO.girisTikVar) { SO.girisTikVar = true; S.every(dt => girisTik(dt), { ambient: true }); }
    const kind = GIRIS[ctx.kind] ? ctx.kind : (st && GIRIS[st.bonus] ? st.bonus : 'race');
    const g = G0 = girisKur(kind, { toplam: true, capped: !!ctx.capped }); g.toplam = true; g.sayildi = true; g.capped = !!ctx.capped;
    const V = g.V, cizgi = g.cizgiY, yer = Math.max(0.15, Math.min(0.9, (cizgi - V.y) / V.h));
    if (ctx.yer) ctx.yer(yer);
    // the kit centres its whole panel (amount over its multiplier) on yer x its layer's height (the layer ends above the bar), so the
    // amount stood 0.085-0.12 of the screen above the line asked for. The amount's offset from the panel's middle and the layer's box
    // do not depend on yer: measured on the laid-out panel, yer = (line - offset - layer top) / layer height.
    // Done at once, when the way in ends and on the first count tick (the kit may lay out late); idempotent.
    const hedef = yer, duzelt = () => { try {
      const a = document.querySelector('[data-ui="bonustotal-amount"]'), pn = document.querySelector('[data-ui="bonustotal-panel"]');
      const ra = a && a.getBoundingClientRect(), rp = pn && pn.getBoundingClientRect(); if (!ra || !rp || !ra.height || !rp.height || g.bitti) return;
      // the panel's top is yer x the height of its containing block (the moment layer, which ends above the bar), not of the screen
      const kb = (pn.offsetParent || document.documentElement).getBoundingClientRect(), off = (ra.top + ra.bottom) / 2 - (rp.top + rp.bottom) / 2;
      const y2 = Math.max(0.15, Math.min(0.9, (hedef * innerHeight - off - kb.top) / Math.max(1, kb.height)));
      if (SO.toplam && Math.abs(y2 - SO.toplam.yer) > 0.002) { ctx.yer(y2); SO.toplam.yer = +y2.toFixed(3); } } catch (e) { /* no kit layout: the line stays */ } };
    const PX = root.PIXI, h = g.havuz = new PX.Sprite(S.Efekt.doku('yumusak')); h.anchor.set(0.5); h.tint = 0x000000; h.alpha = 0.55;
    h.width = Math.min(V.w * 0.92, 980, g.kralSol != null ? 2 * (g.kralSol - V.x - V.w / 2) : 1e9, g.kralSagP != null && g.kralSagP < V.x + V.w / 2 ? Math.max(0.3 * V.w, 2 * (V.x + V.w / 2 - g.kralSagP)) : 1e9); h.height = g.rakH * (g.capped ? 3.4 : 2.6); h.position.set(V.x + V.w / 2, V.y + yer * V.h); g.kap.addChildAt(h, g.kap.getChildIndex(g.ad));
    SO.sayac.toplamSahne = (SO.sayac.toplamSahne || 0) + 1; SO.toplam = { kind, capped: g.capped, yer: +yer.toFixed(3), hedef: +yer.toFixed(3), otomatik: !!ctx.otomatik, sosyal: !!ctx.sosyal };
    if (ctx.yer && typeof document !== 'undefined') duzelt();
    if (ctx.sayim) ctx.sayim((v, bitti) => { if (!g.duzeldi && ctx.yer) { g.duzeldi = true; duzelt(); } if (!bitti || g.bitti || g.sevindi) return; g.sevindi = true; g.P.tepki('bonus'); cal('king_laugh', { vol: 0.9 });
      S.Efekt.patlat('isilti', V.x + V.w / 2, V.y + yer * V.h, { adet: 18, alan: [V.w * 0.4, g.rakH], renk: [0xffe48a, 0xffffff], katman: g.parc, ambient: true }); });
    poz(g, 0);
    if (ctx.hizli) { g.sessiz = true; g.t = g.D.T; poz(g, g.t); return; }
    if (ctx.otomatik) { g.sessiz = true; g.t = Math.max(0, g.D.T - 1.3); poz(g, g.t); g.sessiz = false; }      // autoplay: the way in <= 1.5 s
    if (ctx.atla) ctx.atla(() => { if (g.bitti) return; g.atlandi = true; g.sessiz = true; g.t = Math.max(g.t, g.D.T); poz(g, g.t); g.sessiz = false; });
    return new Promise(res => { girisCoz = () => { if (ctx.yer) duzelt(); res(); }; });
  }
  /* oyun.sayimSahnesiBitti(tur, { kind, hizli }): the scene fades off the base game the stage already went back to (0.45 s) */
  async function sayimSahnesiBitti(tur, o) {
    o = o || {}; const g = G0; if (!g || !g.toplam) return;
    if (o.hizli) { girisSil(); return; }
    await S.tween(0.45, (e, u) => { if (!g.bitti) g.sonAlfa = 1 - u; }, S.ease.in, { ambient: true });
    if (G0 === g) girisSil();
  }
  function girisSil() { const g = G0; G0 = null; girisCoz = null; if (!g) return; g.bitti = true; if (g.isin) { try { g.isin.kapat(0.01); } catch (e) { /* */ } } try { g.P.yokEt(); } catch (e) { /* */ } if (!g.kap.destroyed) g.kap.destroy({ children: true }); }

  // ---- what the shell tells the stage ----
  function slam() { if (!st || st.slam) return; st.slam = true; tahta.slam(); S.saat.slam(true); cal('slam_stop'); }
  function skip() { if (!st || !st.bonus) return; st.gec = true; tahta.slam(); S.saat.skip(true); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; tahta.turbo = turboMu(); S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 1.8 : durum.turbo === 1 ? 1.25 : 1)); }
  function bosta(d) { if (d === 'bosta' && !durum.mesgul) maskotDinlen(); }

  // ---- the board core's sound names -> the pack's (a null is a deliberate silence: the stage plays its own there)
  function sesCevir(ad, op) {
    op = op || {};
    if (ad === 'drop_land') { if (st && st.faz === 'reveal' && !(st.sessizKolon && st.sessizKolon.has(op.reel))) { const c = op.reel | 0; return ['col_stop', { semis: [0, 2, 4, 5, 7, 9, 11][c] || 0, pan: (c - 3) / 4 }]; } return null; }
    if (ad === 'drop_out') return st && st.faz === 'reveal' ? ['spin_start', {}] : null;
    if (ad === 'reel_stop') return ['col_stop', op];
    if (['pop', 'win', 'anticipation', 'anticipation_end', 'transform', 'spin_start'].includes(ad)) return null;
    return [ad, op];
  }

  Object.assign(SO, { bonusGiris, bonusGirisBitti, sayimSahnesi, sayimSahnesiBitti, GIRIS, yukle, yerlestir, oynat, slam, skip, hiz, bosta, kademe, kutu, logoKutu, maskotKutu, sesCevir, OLAY, SEMBOLLER, DOSYA, dusmeTahtasi, mT,
    fareKatil, dugumDagil, dugumKur0, kunyeYaz, GRID, FRAME, HOLE, CELL });
  // live getters (Object.assign would copy the values of the moment: null before yukle)
  SO.parcaKutulari = parcaKutulari;
  Object.defineProperties(SO, { tahta: { get: () => tahta }, maskot: { get: () => maskot }, dugum: { get: () => dugum }, durum: { get: () => durum }, komp: { get: () => komp }, st: { get: () => st }, sahneGiris: { get: () => G0 }, kralAsma: { get: () => kralAsma }, kralKutu: { get: () => kralKutu }, kralCapa: { get: () => kralCapa } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
