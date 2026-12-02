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
    sayac: { tur: 0, olay: {}, kutlama: 0, gecis: 0, fare: 0, dagilma: 0, pence: 0, damga: 0, beklenti: 0, bosta: 0, kayip: 0, bonusSay: 0, bonusSayKind: null, tekne: 0, kademe: 0 } };
  let P = null, tahta = null, maskot = null, dugum = null, komp = null, arka = null, logo = null, bolge = null, ip = null, kralKutu = null, cerceve = null;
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
      'sahne/lamp.webp', 'sahne/pipe.webp', 'sahne/stream.webp', 'sahne/boat.webp', 'sahne/coins.webp',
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
  // swing on their chains (5-6 s), the shafts sweep the wall with them, the water pours and scrolls, a gang rat rows a sardine
  // tin along the canal every 6-12 s, splashes at the stream's foot. No flicker haze.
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
    const st = S.doku.al('stream'); arka.su = new PX.TilingSprite({ texture: st, width: st.width, height: st.height * 1.6 }); arka.su.anchor.set(0.5, 0);
    arka.orta.addChild(arka.su, arka.boru);
    arka.yol = new PX.Sprite(S.doku.al('arka_yakin')); arka.yakin.addChild(arka.yol);
    arka.para = [0, 1].map(i => { const s = new PX.Sprite(S.doku.al('coins')); s.anchor.set(0.5, 1); if (i) s.scale.x = -1; arka.yakin.addChild(s); return s; });
    arka.paralaks = Ef.ortam.paralaks([{ view: arka.uzak, derinlik: 0.2 }, { view: arka.orta, derinlik: 0.5 }, { view: arka.yakin, derinlik: 1 }], { genlik: [36, 8], periyot: 20 });
    arka.sayac = S.every((dt, t) => arkaYasa(t / 1000), { ambient: true });
    arka.yasam = Ef.ortam.yasam({ aralik: [6, 12], ilk: 2.5, olaylar: [{ agirlik: 3, yap: () => tekne() }, { agirlik: 1, yap: () => sicrama(3) }] });
  }
  function arkaYasa(t) {
    for (const l of arka.lambalar) { l.rotation = l.__a * Math.sin(t * 2 * Math.PI / l.__p + l.__f); l.__h.alpha = 0.42 + 0.12 * Math.sin(t * 0.9 + l.__f); }
    if (arka.su) arka.su.tilePosition.y = t * 140;
    if (logo) { const k = 1 + 0.018 * Math.sin(t * 2 * Math.PI / 4.2); logo.spr.scale.set(logo.olcek * k * (logo.pop || 1), logo.olcek / k * (logo.pop || 1)); }
    if (dugum) dugumYasa(t);
    if (++arka.__n % 150 === 0 && Math.random() < 0.5) sicrama(1);
  }
  // the sardine-tin boat: a gang rat rows it across the canal (8-10 s), bobbing, alternating direction
  let tekneYon = 1;
  function tekne() {
    const PX = root.PIXI, g = S.yerlesim.gorunen, s = new PX.Sprite(S.doku.al('boat')); s.anchor.set(0.5, 0.85);
    const k = Math.min(g.w, g.h) / 720 * 0.28, yon = tekneYon; tekneYon = -tekneYon; s.scale.set(k * yon, k);
    arka.yakin.addChild(s); SO.sayac.tekne++;
    const y0 = g.y + g.h - 8 * k, w = g.w + 300, sure = 8 + Math.random() * 2;
    if (Math.random() < 0.6) S.wait(sure * 0.5, { ambient: true }).then(() => cal('boat_paddle', { vol: 0.45, pan: 0 }));
    return S.tween(sure, (e, u) => { if (s.destroyed) return; s.x = yon > 0 ? g.x - 150 + w * u : g.x + g.w + 150 - w * u;
      s.y = y0 + 3 * Math.sin(u * sure * 2 * Math.PI / 1.1); s.rotation = 0.035 * Math.sin(u * sure * 2 * Math.PI / 1.1 + 0.8); }, S.ease.lin, { ambient: true }).then(() => s.destroy());
  }
  // splash puffs at the foot of the stream (background layer, ambient clock; not the round's particle pool)
  function sicrama(n) {
    if (!arka || !arka.su) return; const PX = root.PIXI, x0 = arka.su.x, y0 = arka.su.y + arka.su.height * arka.su.scale.y;
    if (n > 1) cal('water_splash', { vol: 0.3 });
    for (let i = 0; i < n; i++) { const p = new PX.Sprite(S.doku.al('splash')); p.anchor.set(0.5, 1); p.tint = 0xbff6ff; arka.orta.addChild(p);
      const yon = (i % 2 ? 1 : -1) * (0.4 + Math.random()), k0 = arka.su.scale.x * 0.5;
      S.tween(0.8, (e, u) => { if (p.destroyed) return; p.position.set(x0 + yon * 30 * u, y0 - 4); p.scale.set(k0 * (0.4 + 0.6 * u)); p.alpha = 0.8 * (1 - u); }, S.ease.out, { ambient: true }).then(() => p.destroy()); }
  }
  // the plates cover the visible area; lamps in the upper third, the pipe low on the left wall, the walkway at the bottom
  function arkaCiz() {
    const g = S.yerlesim.gorunen, bt = arka.bg.texture, W = bt.width, H = bt.height;
    const k = Math.max(g.w / W, g.h / H) * 1.06, pay = 40;
    arka.bg.scale.set(k); arka.bg.position.set(g.x + (g.w - W * k) / 2 - pay * 0.2, g.y + (g.h - H * k) / 2);
    const z = Math.min(g.w / 1280, g.h / 720) * (durum.port ? 1.3 : 1), lk = 0.36 * Math.max(0.75, z);
    const lx = durum.port ? [0.14, 0.86] : [0.184, 0.81];
    arka.lambalar.forEach((l, i) => { l.position.set(g.x + g.w * lx[i], g.y - 4); l.__l.scale.set(lk); l.__h.scale.set(lk * 1.5); l.__h.position.set(0, l.__l.texture.height * lk * 0.82); });
    const by = durum.port ? g.y + g.h * 0.5 : g.y + g.h * 0.6, bk = 0.36 * Math.max(0.75, z);
    arka.boru.scale.set(bk); arka.boru.position.set(g.x - 6, by);
    arka.su.scale.set(bk * 1.1); arka.su.position.set(g.x - 6 + arka.boru.texture.width * bk * 0.62, by + arka.boru.texture.height * bk * 0.14);
    arka.su.height = Math.max(20, (g.y + g.h - arka.su.y) / arka.su.scale.y - 20);
    const yt = arka.yol.texture, pad = (P.sahne.near_pad_px || 48), yk = (g.w + 2 * pay) / (yt.width - 2 * pad);
    const ust = durum.port ? g.y + g.h - yt.height * yk * 0.75 : g.y + g.h * (P.sahne.walkway_top_pct / 100) - 2;
    arka.yol.scale.set(yk); arka.yol.position.set(g.x - pay - pad * yk, Math.min(ust, g.y + g.h - yt.height * yk));
    arka.para[0].scale.set(0.22 * z, 0.22 * z); arka.para[0].position.set(g.x + 60 * z, arka.yol.y + 40 * z);
    arka.para[1].scale.set(-0.2 * z, 0.2 * z); arka.para[1].position.set(g.x + g.w - 50 * z, arka.yol.y + 44 * z);
    arka.__n = arka.__n || 0;
  }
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
    ip = new PX.Graphics(); komp.addChild(ip);                       // the tail rope: behind the King and the frame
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
      karartRenk: 0x4a4e5c, maskePay: 2,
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
  function kralKur(def) {
    maskot = S.Kukla.olustur(def, {}); maskot.boyut(def.size[0] * KRAL_OLCEK, def.size[1] * KRAL_OLCEK);
    komp.kralKap.addChild(maskot.view);
    const b = maskot.view.getLocalBounds(); kralKutu = { x: b.x, y: b.y, w: b.width, h: b.height };   // before the frame goes in
    maskot.araya(cerceve, 3);                                   // cape, legs, torso behind the post; arms, head, crown in front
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
    kralCapa = !durum.port ? { x: FRAME.x + FRAME.w - 22, y: FRAME.y + 102, yuva: 'clawTip', amp: 0.022 } : { x: 856, y: FRAME.y + 22, yuva: null, amp: 0.014 };
    kralSalla(S.saat.ambient / 1000);
  }
  function kralSalla(t) {
    if (!maskot || !kralCapa) return;
    const v = maskot.view, y = kralCapa.yuva ? (maskot.nokta(kralCapa.yuva, 0, 0) || { x: 0, y: 0 }) : { x: kralKutu.x + kralKutu.w / 2, y: kralKutu.y + kralKutu.h };
    let th = kralCapa.amp * (Math.sin(t * 2 * Math.PI / 3.8) + 0.3 * Math.sin(t * 2 * Math.PI / 1.7 + 1)) + (dugum ? dugum.sars * 0.025 * Math.sin(t * 9) : 0);
    // a reaction throws his weight toward the board and he swings back, damped (anticipation is in the clip; this is the follow-through)
    if (kralItme) { const u = t - kralItme.t0; if (u > 2.4) kralItme = null; else th += kralItme.E * Math.exp(-u / 0.7) * Math.sin(2 * Math.PI * u / 1.25) * (durum.port ? 0.45 : 1); }
    const c = Math.cos(th), s = Math.sin(th);
    v.rotation = th; v.position.set(kralCapa.x - (c * y.x - s * y.y), kralCapa.y - (s * y.x + c * y.y));
    const dx = FRAME.x - v.x, dy = FRAME.y - v.y;
    cerceve.rotation = -th; cerceve.position.set(c * dx + s * dy, -s * dx + c * dy);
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
  function dugumKur() {
    const PX = root.PIXI, d = D(), kc = d.knot_centroid, ks = d.knot_size;
    dugum = { kap: new PX.Container(), sal: new PX.Container(), fare: 1, carpan: 1, ratlar: [], kunye: new PX.Container(), ek: new PX.Graphics(), pulse: 1, sars: 0 };
    komp.dugumKap.addChild(dugum.kap); dugum.kap.addChild(dugum.sal); dugum.kap.scale.set(KNOT_OLCEK);
    dugum.sal.addChild(dugum.ek);
    dugum.knot = new PX.Sprite(S.doku.al('knot')); dugum.knot.anchor.set(kc[0] / ks[0], kc[1] / ks[1]); dugum.sal.addChild(dugum.knot);
    FARE_YUVA.forEach((ad, i) => { const s = new PX.Sprite(S.doku.al('gang' + (i + 1))); s.anchor.set(0.5, 0.32); const y = d.slots[ad]; s.position.set(y[0], y[1]);
      s.scale.set(d.rat_scale); s.visible = false; s.__y = y; s.__f = i * 0.83; s.__p = 1.4 + (i % 3) * 0.35; s.__k = 0; dugum.sal.addChild(s); dugum.ratlar.push(s); });
    const t = d.slots.tag, tag = new PX.Sprite(S.doku.al('tag')); tag.anchor.set(0.5, 0.08); dugum.kunye.addChild(tag);
    dugum.kunye.position.set(t[0], t[1]); dugum.kunye.scale.set(d.tag_scale); dugum.tag = tag; dugum.sal.addChild(dugum.kunye);
    dugum.sayi = sayiYap(tag.texture.height * 0.4, v => 'x' + v); dugum.sayi.view.position.set(tag.texture.width * 0.02, tag.texture.height * 0.49);
    dugum.kunye.addChild(dugum.sayi.view); dugum.sayi.kur(1); kunyeSigdir();
  }
  function kunyeSigdir() { const n = dugum.sayi, w = n.genislik || n.view.width || 1, en = dugum.tag.texture.width * 0.62; n.view.scale.set(Math.min(1, en / w)); }
  function dugumYer() {
    if (!durum.port) { dugum.kap.position.set(1112, 500); } else { dugum.kap.position.set(612, -118); }
  }
  // the hanging knot swings slowly on the rope; each rat bobs on its own cycle; a joined rat settles with a squash
  function dugumYasa(t) {
    const s = t;
    dugum.sal.rotation = 0.035 * Math.sin(s * 2 * Math.PI / 4.4) + dugum.sars * 0.12 * Math.sin(s * 30);
    dugum.sars = Math.max(0, dugum.sars - 0.03);
    const k = dugum.pulse; dugum.knot.scale.set(k, 2 - k);
    for (const r of dugum.ratlar) if (r.visible && !r.__ucuyor) { const b = Math.sin((s + r.__f) * 2 * Math.PI / r.__p); r.position.set(r.__y[0], r.__y[1] - 4 * b); r.scale.set(D().rat_scale * (1 + 0.02 * b), D().rat_scale * (1 - 0.025 * b)); }
    dugumEkCiz();
  }
  // gang4-6 sit further out: a short tail rope from under the knot to under the rat
  function dugumEkCiz() {
    const g = dugum.ek; g.clear();
    for (let i = 3; i < dugum.ratlar.length; i++) { const r = dugum.ratlar[i]; if (!r.visible) continue;
      const x = r.x * 0.82, y = r.y * 0.82 + 30;
      g.moveTo(0, 0).quadraticCurveTo(x * 0.5, y * 0.5 + 40, x, y).stroke({ width: 34, color: 0x140d08, cap: 'round' });
      g.moveTo(0, 0).quadraticCurveTo(x * 0.5, y * 0.5 + 40, x, y).stroke({ width: 22, color: 0xe98aa0, cap: 'round' }); }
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
    const tex = S.doku.al('gang' + (1 + ((yeniFare + 2) % 8))), r = new PX.Sprite(tex); r.anchor.set(0.5, 0.32); r.scale.set(D().rat_scale);
    dugum.sal.addChild(r);
    const bas = { x: 380 + 60 * Math.sin(yeniFare), y: 420 }, son = hedef && !tam ? { x: hedef.__y[0], y: hedef.__y[1] } : { x: 0, y: -10 };
    const sure = turboMu() ? 0.32 : 0.5;
    cal('rat_join', { semis: Math.min(6, yeniFare % 7) });
    await S.tween(sure, (e, u) => { r.x = bas.x + (son.x - bas.x) * u; r.y = bas.y + (son.y - bas.y) * u - Math.sin(u * Math.PI) * 220; r.rotation = (1 - u) * 0.6 * Math.sin(u * 9);
      r.scale.set(D().rat_scale * (u < 0.15 ? 0.9 : 1), D().rat_scale * (u < 0.15 ? 1.12 : 1)); if (tam) r.alpha = u < 0.75 ? 1 : 1 - (u - 0.75) / 0.25; }, S.ease.inOut);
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
    const a = komp.toLocal(maskot.view.toGlobal(a0)), ks = D().slots.king, b = komp.toLocal(dugum.sal.toGlobal({ x: ks[0] * 0.75, y: ks[1] * 0.75 }));
    const sag = 60 - dugum.sars * 40, mx = (a.x + b.x) / 2 + 10, my = Math.max(a.y, b.y) - (Math.abs(b.y - a.y) * 0.25) + sag * 0.3;
    ip.clear();
    ip.moveTo(a.x, a.y).quadraticCurveTo(mx, my, b.x, b.y).stroke({ width: 17, color: 0x140d08, cap: 'round' });
    ip.moveTo(a.x, a.y).quadraticCurveTo(mx, my, b.x, b.y).stroke({ width: 10.5, color: 0xe98aa0, cap: 'round' });
    ip.moveTo(a.x - 2, a.y).quadraticCurveTo(mx - 3, my, b.x - 3, b.y).stroke({ width: 2.5, color: 0xffc7d2, cap: 'round', alpha: 0.8 });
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
    if (arka) arkaCiz();
    SO.serbest = f;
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
  const BEKLE_ARA = 0.5;

  const OLAY = {
    // Mystery Grate: no card (ORTAK-2aralik §2.9). The outcome is told by the BONUS that land on the purchase spin that follows.
    mystery(e) { st.mystery = true; paletKur('mystery'); cal('sig_mystery'); S.Efekt.gecis.renk(0x7a3cff, { guc: 0.14, vinyet: 0.35, sure: 0.4 }); },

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
      st.basladi = false; st.ilk = false; st.slam = false; S.saat.slam(false);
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
      await bonusGecis(true, e);
      await hooks.bonusStart({ kind: e.kind, spins: e.spins });
      maskotDinlen();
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
      const kart = hooks.bonusEnd({ kind: st.bonus, win: e.win, total: st.toplam, skipped: st.gec, capped: st.tavan });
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

  // ---- the anticipation drop: columns before the tension land together; the rest come one by one, 0.5 s apart, with a
  // light strip on the next column, the others dimmed, the King leaning in and a rising loop (only after 2 BONUS really landed)
  async function beklentiDusur(board, bas) {
    SO.sayac.beklenti++;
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
      await tahta.patlat(simdi[c].map((_, r) => [c, r]), {});
      simdi[c] = board[c].slice();
      const ara = simdi.map((col, cc) => (cc <= c ? col : Array(ROWS).fill('_')));
      st.landKolon = new Set();
      await tahta.doldur(ara, {});
      cal('col_stop', { semis: 2 + (c - bas) * 2 });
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
      if (st.mystery || st.squeak || durum.palet !== 'base') { if (!st.bonus) paletKur('base'); S.Efekt.renkKatmani().sifirla(0.4); }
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
  async function bonusGecis(ac, e) {
    SO.sayac.gecis++;
    const PX = root.PIXI, g = S.yerlesim.gorunen, b = new PX.Sprite(S.doku.al('S_lid')); b.anchor.set(0.5);
    const p0 = efekteGore(dugum.kunye), r0 = 0.3, cx = g.x + g.w / 2, cy = g.y + g.h / 2;
    const Rk = Math.hypot(g.w, g.h) / (Math.min(b.texture.width, b.texture.height) * 0.86), yon = ac ? -1 : 1;
    S.katman.ust.addChild(b); b.position.set(p0.x, p0.y); b.scale.set(r0);
    cal(ac ? 'bonus_wipe' : 'bonus_exit');
    await S.tween(ac ? 0.55 : 0.4, (k) => { b.position.set(p0.x + (cx - p0.x) * k, p0.y + (cy - p0.y) * k); b.scale.set(r0 + (Rk - r0) * k * k); b.rotation = yon * k * 5; }, S.ease.inOut);
    durum.bonus = ac; tahta.kazancTemizle(true);
    if (ac) { paletKur(e.kind); dugumKur0(e.rats);
      if (root.Ses && root.Ses.muzik) root.Ses.muzik(e.kind === 'king' ? 'gizli' : 'bonus');
      S.Efekt.gecis.renk(e.kind === 'king' ? 0xffb21a : e.kind === 'court' ? 0x3a8cff : 0x2fd0a0, { guc: e.kind === 'king' ? 0.26 : 0.12, vinyet: 0.4, sure: 0.3 }); }
    else { paletKur('base'); dugumKur0(1); if (root.Ses && root.Ses.muzik) root.Ses.muzik('base'); S.Efekt.renkKatmani().sifirla(0.3); }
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

  Object.assign(SO, { yukle, yerlestir, oynat, slam, skip, hiz, bosta, kademe, kutu, logoKutu, maskotKutu, sesCevir, OLAY, SEMBOLLER, DOSYA, dusmeTahtasi, mT,
    fareKatil, dugumDagil, dugumKur0, kunyeYaz, GRID, FRAME, HOLE, CELL });
  // live getters (Object.assign would copy the values of the moment: null before yukle)
  Object.defineProperties(SO, { tahta: { get: () => tahta }, maskot: { get: () => maskot }, dugum: { get: () => dugum }, durum: { get: () => durum }, komp: { get: () => komp }, st: { get: () => st } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
