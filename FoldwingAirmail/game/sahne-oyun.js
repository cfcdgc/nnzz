/* sahne-oyun.js - Foldwing Airmail's stage (AsteraWorks Burst, verb FLY): one PixiJS canvas on the shared stage core (game/sahne/).
   A night post office. On the right the brass PIGEONHOLE WALL (5 x 6 cubbies, values painted in the dark of each cubby); on top
   of it MR. QUILL, the raven postmaster, with his telescopic brass stamp; bottom left the TRAY of three paper planes (the folds),
   the EXPRESS POST bundle and its tag, the desk fan, the wastebasket; a chandelier hangs from the ceiling, the skylight is
   painted in the back plate.
     1. SahneOyun.yukle()      Sahne.kur + the art (game/assets/art, art/build.py) + Quill (game/assets/quill.json, Sahne.Kukla);
                               the hall's own life on the ambient clock: the plate breathes and drifts, moonbeams sweep, dust,
                               candle flicker, the chandelier sways, the fan turns, a pigeon crosses the skylight, Quill preens
     2. SahneOyun.yerlestir()  the hall is fitted into the free area the shell reports (land 1280 x 610 frame, port 720 x 1040)
     3. SahneOyun.oynat()      the event player: the book's letters are flown on the timeline of zaman.js (Zaman.schedule):
                               each letter its own flight, Quill stamps in book order, the bar's total moves in book order.
   The stage never touches the bar, the balance or a card: it calls the hooks the shell hands to playRound (ui-core API.md §3).
   The big-win screen is the hall's own scene (sayimSahnesi), never the kit's card.                                            */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const PX = () => root.PIXI;
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));
  const TAU = Math.PI * 2;
  const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
  const FONT = 'AW Archivo';
  const RED = 0xb3262b, GOLD = 0xffd25a, CREAM = 0xfff1d0, INK = 0x24120a;

  const SO = { hazir: false, esikler: { big: 20, mega: 50, epic: 100 },
    sayac: { tur: 0, olay: {}, mektup: 0, inis: 0, iska: 0, hava: 0, damga: 0, avize: 0, vantilator: 0, ruzgar: 0, takla: 0, quillUcus: 0, katlama: 0, davul: 0, kutlama: 0, sayim: 0, yasam: 0 } };
  let st = null, bolge = null, opts = {};
  const durum = { mesgul: false, turbo: 0, hizli: false, yon: 'land', fold: 'glider', ozel: null };

  // ===================================================================================================================
  // the two frames (design px of the hall). Wall geometry is measured on the raw wall sheet (art/gen/raw/b3-duvar.png, 1536 x 1152)
  // ===================================================================================================================
  const WALL = { X: [273, 472, 675, 873, 1073, 1274], PY: [340, 515, 690, 859, 1022], IN: [175, 128], DY: -82, TEXK: 0.75,
    // the cornice line (top of the wall's silhouette) every 16 raw px from x = 48: Quill's feet follow it
    TOP0: 48, TOP: [96, 53, 35, 29, 28, 32, 43, 37, 35, 39, 49, 61, 65, 65, 65, 65, 65, 65, 65, 65, 65, 65, 65, 65, 65, 65, 65, 65, 65, 65, 65, 65, 65, 65, 65,
      64, 61, 55, 47, 38, 29, 21, 13, 8, 5, 4, 5, 8, 14, 21, 30, 38, 47, 55, 61, 64, 65, 65, 65, 65, 65, 65, 65, 65, 65, 65, 65, 65, 65, 65, 65, 65, 65, 65, 65, 65,
      65, 65, 65, 65, 65, 65, 61, 49, 39, 35, 37, 43, 31, 28, 29, 36, 57, 96] };
  const FR = {
    land: { W: 1280, H: 610, wall: { x: 703, y: 195, k: 0.36 }, quillH: 205, floor: 600,
      tray: { x: 175, y: 548, k: 0.95 }, bundle: { x: 370, y: 560, k: 0.6 }, tag: { x: 432, y: 468, k: 0.56, rot: 0.22 },
      fan: { x: 560, y: 600, k: 0.62 }, basket: { x: 655, y: 604, k: 0.62 }, chand: { x: 365, y: -18, k: 0.66 },
      logo: { x: 14, y: 10, w: 230 }, plane: 0.44, sky: [0.335, 0.07], bg: 'world/bg-land' },
    port: { W: 720, H: 1040, wall: { x: 22, y: 300, k: 0.44 }, quillH: 250, floor: 1030,
      tray: { x: 175, y: 935, k: 1.0 }, bundle: { x: 375, y: 950, k: 0.62 }, tag: { x: 440, y: 888, k: 0.6, rot: 0.22 },
      fan: { x: 540, y: 1032, k: 0.6 }, basket: { x: 652, y: 1034, k: 0.62 }, chand: { x: 600, y: -24, k: 0.6 },
      logo: { x: 12, y: 8, w: 240 }, plane: 0.46, sky: [0.5, 0.06], bg: 'world/bg-port' },
  };
  const FOLDS = ['dart', 'glider', 'stunt'];
  const FOLD_AD = { dart: 'DART', glider: 'GLIDER', stunt: 'STUNT' };

  const DOKULAR = ['world/bg-land', 'world/bg-port', 'world/wall', 'props/fan-stand', 'props/fan-blades', 'props/chandelier', 'props/basket', 'props/tray',
    'props/bundle', 'props/tag', 'props/paper-balls', 'planes/dart', 'planes/glider', 'planes/stunt', 'props/envelope', 'props/parcel', 'props/pigeon',
    'props/pigeon-wing', 'fx/feather1', 'fx/feather2', 'quill/rod', 'quill/stamp', 'fx/postmark', 'fx/splat', 'quill/head', 'quill/wings-open',
    'quill/torso', 'quill/wingL', 'quill/wingR', 'ui/logo'];
  const BASLIK = ['baslik-big', 'baslik-mega', 'baslik-epic', 'baslik-max', 'baslik-total'];
  const EFEKT_DOKU = /^(yumusak|yildiz|kivilcim|duman|halka|halkaGenis|isin|bant|iz)$/;
  const tex = ad => (EFEKT_DOKU.test(ad) ? S.Efekt.doku(ad) : S.doku.al(ad));
  const spr = (ad, ax, ay) => { const s = new (PX().Sprite)(tex(ad)); s.anchor.set(ax === undefined ? 0.5 : ax, ay === undefined ? 0.5 : ay); return s; };
  // Several letters can settle in the same instant (LETTERS 5, Express Post): one sound per name per 120 ms, so the same
  // sample never stacks on itself (ses-cakisma: at most 2 starts in 100 ms, at most 3 copies at once).
  const SEYREK = { slide_in: 120, takeoff: 70, wobble: 120, stamp_red: 120, stamp_grey: 120 }, sonCal = {};
  const sfx = (ad, o) => {
    const ms = SEYREK[ad];
    if (ms) { const t = performance.now(); if (sonCal[ad] !== undefined && t - sonCal[ad] < ms) return null; sonCal[ad] = t; }
    return S.sfx(ad, o);
  };
  const T = (sn, fn, e) => S.tween(sn, (a, b) => { try { fn(a, b); } catch (er) { if (!/null|destroyed/i.test(String(er && er.message))) throw er; } }, e);
  const TA = (sn, fn, e) => S.tween(sn, (a, b) => { try { fn(a, b); } catch (er) { if (!/null|destroyed/i.test(String(er && er.message))) throw er; } }, e, { ambient: true });
  const W8 = sn => S.wait(Math.max(0, sn));
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  const metin = (s, boy, renk, kontur, agirlik) => {
    const t = new (PX().Text)({ text: s, style: { fontFamily: FONT, fontWeight: agirlik || '800', fontSize: boy, fill: renk === undefined ? 0xffffff : renk,
      stroke: { color: kontur === undefined ? INK : kontur, width: Math.max(3, boy * 0.18), join: 'round' }, letterSpacing: 0.5 } });
    t.anchor.set(0.5); return t;
  };
  const fmtX = v => '×' + Number(v / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });

  // ---------------- containers and the hall's parts ----------------
  let fit = null, kam = null, katArka = null, katDuvar = null, katCubuk = null, katQuill = null, katOn = null, katUcak = null, katFx = null, ust = null;
  const k = {};                    // named parts
  const goz = [];                  // goz[r][c] = { x, y, w, h, t (value text), glow, zarflar: [] }
  let quill = null;                // { k (Kukla), x, footY, s, mesgul, zincir }
  const cam = { f: { x: 0, y: 0, w: 1280, h: 610 }, s: 1, ox: 0, oy: 0, zoom: 1, zx: 0, zy: 0 };
  let F = FR.land;

  async function yukle(o, ilerleme) {
    opts = o || {}; ilerleme = ilerleme || (() => {});
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: '#0f2a2a' });
    S.saat.setSpeed(HIZ);
    ilerleme(0.08);
    SO.dokular = await S.doku.yukle({ taban: 'assets/art/', dosyalar: DOKULAR });
    ilerleme(0.7);
    await S.doku.yukle({ taban: 'ui/gorunum/boya/', dosyalar: BASLIK });
    const r = await fetch('assets/quill.json'); if (!r.ok) throw new Error('not found: assets/quill.json'); SO.quillTanim = await r.json();
    try { if (document.fonts && document.fonts.load) await Promise.race([document.fonts.load('800 20px "' + FONT + '"'), new Promise(res => setTimeout(res, 1500))]); } catch (e) { /* fall back */ }
    ilerleme(0.85);
    const P = PX();
    k.bg = spr('world/bg-land', 0.5, 0.5); S.katman.arka.addChild(k.bg);
    k.isik = new P.Container(); S.katman.arka.addChild(k.isik);
    fit = new P.Container(); fit.label = 'fit'; S.katman.sahne.addChild(fit);
    kam = new P.Container(); kam.label = 'kam'; fit.addChild(kam);
    for (const ad of ['katArka', 'katDuvar', 'katCubuk', 'katQuill', 'katOn', 'katUcak', 'katFx']) { const c = new P.Container(); c.label = ad; kam.addChild(c); }
    [katArka, katDuvar, katCubuk, katQuill, katOn, katUcak, katFx] = kam.children;
    ust = new P.Container(); ust.label = 'ust'; S.katman.ust.addChild(ust);
    salonKur(); duvarKur(); quillKur(); onKur();
    S.dinle('fit', diz); diz();
    S.every(ortamAdim);
    S.every(oyunAdim, { ambient: false });
    yasamKur();
    girisDinle(o.host);
    katlamaGoster(o.katlamaSimdi ? o.katlamaSimdi() : 'glider', true);
    S.test.kaydet('oyun', () => ({ mesgul: durum.mesgul, turbo: durum.turbo, yon: durum.yon, fold: durum.fold, ozel: durum.ozel, sayac: SO.sayac,
      quill: quill ? { x: Math.round(quill.x), durum: quill.k.durum, ucuyor: !!quill.ucuyor } : null, ucak: ucaklar.length, zarf: goz.flat().reduce((a, g) => a + g.zarflar.length, 0), kutu: kutu() }));
    ilerleme(1); SO.hazir = true;
  }

  // ===================================================================================================================
  // 1. the hall
  // ===================================================================================================================
  function salonKur() {
    const P = PX();
    // moonbeams from the skylight (sweep slowly), a warm floor sheen, dust in the air
    k.isinlar = [];
    for (let i = 0; i < 4; i++) { const s = spr('isin', 0.5, 0); s.tint = i % 2 ? 0xbfe4ff : 0xdff2ff; s.blendMode = 'add'; s.alpha = 0.16; s.faz = i * 1.7; k.isik.addChild(s); k.isinlar.push(s); }
    k.toz = S.Efekt.yayici('toz', { x: 640, y: 360, alan: [1280, 700], oran: 7, renk: [0xfff0c8, 0xcfe8ff], olcek: [0.06, 0.16], omur: [4, 7], hiz: [4, 16], yon: -80, yayilim: 160, katman: k.isik, ambient: true });
    k.toz.baslat();
    // the chandelier (hangs from the ceiling, sways), candle glows
    k.avize = new P.Container(); const av = spr('props/chandelier', 0.5, 0); k.avize.addChild(av); k.avizeSp = av;
    k.mumlar = [];
    for (const [x, y] of [[-95, 205], [-48, 196], [0, 192], [48, 196], [95, 205]]) { const g = spr('yumusak'); g.tint = 0xffc870; g.blendMode = 'add'; g.alpha = 0.5; g.scale.set(0.55); g.position.set(x, y - 30); g.faz = Math.random() * 6; k.avize.addChild(g); k.mumlar.push(g); }
    katArka.addChild(k.avize); k.avizeSal = 0; k.avizeHiz = 0;
    // the fan: blades behind the cage, turning
    k.fan = new P.Container(); k.fanKanat = spr('props/fan-blades'); k.fanKanat.scale.set(0.8); k.fanKanat.position.set(116 - 116.5, 118 - 289);
    const ayak = spr('props/fan-stand', 0.5, 1); k.fan.addChild(k.fanKanat, ayak); k.fanHiz = 1.2; k.fanEk = 0;
    katOn.addChild(k.fan);
    k.sepet = spr('props/basket', 0.5, 1); katOn.addChild(k.sepet);
    k.logo = spr('ui/logo', 0, 0); ust.addChild(k.logo); k.logo.alpha = 0;
  }

  function duvarKur() {
    const P = PX();
    k.duvar = spr('world/wall', 0, 0); katDuvar.addChild(k.duvar);
    k.gozKat = new P.Container(); katDuvar.addChild(k.gozKat);
    k.zarfKat = new P.Container(); katDuvar.addChild(k.zarfKat);
    k.yaziKat = new P.Container(); katDuvar.addChild(k.yaziKat);
    k.isaretKat = new P.Container(); katDuvar.addChild(k.isaretKat);
    for (let r = 0; r < 5; r++) {
      goz[r] = [];
      for (let c = 0; c < 6; c++) {
        const g = { r, c, zarflar: [] };
        g.glow = spr('yumusak'); g.glow.tint = r === 0 ? 0xffd070 : 0xffe2a8; g.glow.blendMode = 'add'; g.glow.alpha = 0; k.gozKat.addChild(g.glow);
        g.t = metin('', 22, r === 0 ? GOLD : CREAM, INK, '800'); k.yaziKat.addChild(g.t);
        goz[r][c] = g;
      }
    }
    // the sweep of light across the brass plaques (ambient)
    k.tarama = new P.Graphics(); katDuvar.addChild(k.tarama);
  }

  function onKur() {
    const P = PX();
    // tray with the three folds
    k.tepsi = new P.Container(); const tp = spr('props/tray', 0.5, 0.5); k.tepsi.addChild(tp); katOn.addChild(k.tepsi);
    k.katUcaklar = {};
    const yer = { dart: -96, glider: 0, stunt: 96 };
    for (const f of FOLDS) {
      const c = new P.Container(); c.fold = f; c.x0 = yer[f]; c.y0 = -22;
      const s = spr('planes/' + f); s.scale.set(0.42); s.rotation = -0.12; c.addChild(s); c.sp = s;
      const t = metin(FOLD_AD[f], 15, CREAM, INK, '800'); t.position.set(0, 44); c.addChild(t); c.t = t;
      c.position.set(c.x0, c.y0); c.eventMode = 'static'; c.cursor = 'pointer'; c.hitArea = new P.Rectangle(-50, -40, 100, 100);
      c.on('pointertap', ev => { ev.stopPropagation(); if (opts.katlama && opts.katlama(f)) katlamaGoster(f); });
      k.tepsi.addChild(c); k.katUcaklar[f] = c;
    }
    // Express Post: the bundle tied in red string and its tag
    k.tomar = new P.Container(); const tm = spr('props/bundle', 0.5, 0.75); k.tomar.addChild(tm); katOn.addChild(k.tomar);
    k.etiket = new P.Container(); const tg = spr('props/tag', 0.5, 0); k.etiket.addChild(tg);
    const t1 = metin('EXPRESS', 15, RED, 0xfff4e0, '900'); t1.position.set(0, 132); const t2 = metin('POST', 15, RED, 0xfff4e0, '900'); t2.position.set(0, 150);
    const t3 = metin('90×', 26, INK, 0xfff4e0, '900'); t3.position.set(0, 180);
    k.etiket.addChild(t1, t2, t3); katOn.addChild(k.etiket);
    for (const v of [k.etiket, k.tomar]) {
      v.eventMode = 'static'; v.cursor = 'pointer';
      v.on('pointertap', ev => { ev.stopPropagation(); if (durum.mesgul) return; const K = root.Kabuk && root.Kabuk.son; if (K && K.ozellik) K.ozellik('express'); });
    }
    k.iz = new P.Graphics(); katOn.addChildAt(k.iz, 0);
  }

  // ---------------- Quill ----------------
  function quillKur() {
    const kk = S.Kukla.olustur(SO.quillTanim, {});
    katQuill.addChild(kk.view);
    quill = { k: kk, x: 0, footY: 0, s: 1, col: 1, zincir: Promise.resolve(), ucuyor: false, sonTepki: 0 };
    // the telescopic stamp: brass rod + stamp head; it stands at his right side like a staff
    const P = PX();
    k.cubuk = new P.Container(); k.cubukSp = spr('quill/rod', 0.5, 0); k.damgaSp = spr('quill/stamp', 0.5, 0.02);
    k.cubuk.addChild(k.cubukSp, k.damgaSp); katCubuk.addChild(k.cubuk);
    k.cubukBoy = 0; k.cubukUzat = 0;
  }
  // the cornice under raw wall x
  function korniz(xr) {
    const i = (xr - WALL.TOP0) / 16, a = Math.floor(clamp(i, 0, WALL.TOP.length - 1)), b = Math.min(WALL.TOP.length - 1, a + 1);
    return lerp(WALL.TOP[a], WALL.TOP[b], clamp(i - a, 0, 1));
  }
  const ELX = 118;                 // the rod's hand, in Quill's own units, right of his centre
  function quillCol(c) { return gozMerkez(0, c).x - ELX * quill.s; }
  function quillAyak(x) { const w = F.wall, xr = (x + ELX * quill.s - w.x) / w.k, xr2 = (x - w.x) / w.k; return w.y + w.k * Math.min(korniz(xr), korniz(xr2)) + 2; }
  function quillYer(x, y) {
    quill.x = x; quill.footY = y;
    quill.k.view.position.set(x, y - 260 * quill.s);
    cubukDiz();
  }
  function cubukDiz() {
    if (!k.cubuk) return;
    const s = quill.s, x = quill.x + ELX * s, top = quill.footY - 330 * s + (quill.cubukY || 0);
    const rest = 300 * s, boy = rest + (k.cubukUzat || 0);
    k.cubuk.position.set(x, top);
    k.cubukSp.scale.set(s * 0.9, boy / k.cubukSp.texture.height);
    k.damgaSp.scale.set(s * 0.62); k.damgaSp.y = boy - 6 * s;
    k.cubuk.visible = !quill.ucuyor || quill.cubukGoster;
  }

  // ===================================================================================================================
  // 2. layout
  // ===================================================================================================================
  function gozMerkez(r, c) { const w = F.wall; return { x: w.x + w.k * WALL.X[c], y: w.y + w.k * (WALL.PY[r] + WALL.DY) }; }
  function diz() {
    const Y = S.yerlesim; if (!Y || !fit) return;
    const yon = Y.layout === 'port' ? 'port' : 'land'; durum.yon = yon; F = FR[yon];
    let f = { x: Y.gorunen.x, y: Y.gorunen.y, w: Y.gorunen.w, h: Y.gorunen.h * (yon === 'port' ? 0.8 : 0.86) };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - Y.x) / Y.k, y: (bolge.free.y - Y.y) / Y.k, w: bolge.free.w / Y.k, h: bolge.free.h / Y.k };
    cam.f = f;
    const s = Math.min(f.w / F.W, f.h / F.H);
    cam.s = s; cam.ox = f.x + (f.w - F.W * s) / 2; cam.oy = f.y + (f.h - F.H * s);
    fit.scale.set(s); fit.position.set(cam.ox, cam.oy);
    kam.pivot.set(F.W / 2, F.H / 2); kam.position.set(F.W / 2, F.H / 2);
    // the plate covers the whole window, a little bigger so it can drift
    const G = Y.gorunen, t = tex(F.bg); k.bg.texture = t;
    k.bgK = Math.max(G.w / t.width, G.h / t.height) * 1.05; k.bg.scale.set(k.bgK); k.bgX = G.x + G.w / 2; k.bgY = G.y + G.h / 2; k.bg.position.set(k.bgX, k.bgY);
    // the wall and its cubbies
    const w = F.wall, tk = w.k / WALL.TEXK; k.duvar.scale.set(tk); k.duvar.position.set(w.x, w.y);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) {
      const g = goz[r][c], m = gozMerkez(r, c); g.x = m.x; g.y = m.y; g.w = WALL.IN[0] * w.k; g.h = WALL.IN[1] * w.k;
      g.t.position.set(m.x, m.y - g.h * 0.12); g.t.scale.set(w.k / 0.36);
      g.glow.position.set(m.x, m.y); g.glow.scale.set(g.w / 60, g.h / 60);
      g.zarflar.forEach((z, i) => zarfYer(g, z, i));
    }
    // front props
    k.tepsi.position.set(F.tray.x, F.tray.y); k.tepsi.scale.set(F.tray.k);
    k.tomar.position.set(F.bundle.x, F.bundle.y); k.tomar.scale.set(F.bundle.k);
    k.etiket.position.set(F.tag.x, F.tag.y); k.etiket.scale.set(F.tag.k); k.etiket.rotation = F.tag.rot;
    k.fan.position.set(F.fan.x, F.fan.y); k.fan.scale.set(F.fan.k);
    k.sepet.position.set(F.basket.x, F.basket.y); k.sepet.scale.set(F.basket.k);
    k.avize.position.set(F.chand.x, F.chand.y); k.avize.scale.set(F.chand.k);
    // Quill on the cornice
    quill.s = F.quillH / 473; quill.k.boyut(380 * quill.s, 520 * quill.s);
    if (!quill.ucuyor) quillYer(quillCol(quill.col), quillAyak(quillCol(quill.col)));
    // the logo (top left, in the window, never under the bar)
    const lk = (F.logo.w * s) / k.logo.texture.width; k.logo.scale.set(lk);
    k.logo.position.set(cam.ox + F.logo.x * s, Math.max(f.y, cam.oy) + F.logo.y * s);
    // light layer: moonbeams from the skylight point
    const sky = gokPencere(true);
    k.isinlar.forEach((b, i) => { b.position.set(sky.x + (i - 1.5) * 40 * s, sky.y); b.height = G.h * 1.2; b.width = 260 * s; });
    if (k.toz) { k.toz.x = G.x + G.w / 2; k.toz.y = G.y + G.h / 2; }
    izCiz();
    if (S.MANUAL) S.step(0);
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  // the skylight point in kam space (or in the design space with ekran = true)
  function gokPencere(ekran) {
    const t = k.bg.texture, x = k.bg.x + (F.sky[0] - 0.5) * t.width * k.bg.scale.x, y = k.bg.y + (F.sky[1] - 0.5) * t.height * k.bg.scale.y;
    if (ekran) return { x, y };
    const g = S.katman.arka.toGlobal({ x, y }); return kam.toLocal(g);
  }

  // ---------------- the values of the wall (drums turn when the fold changes) ----------------
  function degerYaz(fold) {
    const W = root.Motor.WALLS[fold];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) goz[r][c].t.text = fmtX(W[r][c]);
  }
  function katlamaGoster(f, hemen) {
    const eski = durum.fold; durum.fold = f;
    for (const g of FOLDS) {
      const c = k.katUcaklar[g], on = g === f;
      c.secili = on; c.t.style.fill = on ? GOLD : CREAM;
      if (hemen) { c.y = c.y0 - (on ? 18 : 0); c.sp.scale.set(on ? 0.5 : 0.42); }
      else TA(0.25, kk => { c.y = lerp(c.y, c.y0 - (on ? 18 : 0), kk); c.sp.scale.set(lerp(c.sp.scale.x, on ? 0.5 : 0.42, kk)); }, S.ease.out);
    }
    izCiz();
    if (hemen || eski === f) { degerYaz(f); return; }
    SO.sayac.katlama++; SO.sayac.davul++;
    sfx('fold_pick'); sfx('drum_turn');
    // the brass drums: every cubby's value rolls over, column by column
    const W = root.Motor.WALLS[f];
    for (let c = 0; c < 6; c++) for (let r = 0; r < 5; r++) {
      const g = goz[r][c], sy = g.t.scale.y, d = c * 0.04 + r * 0.015;
      TA(0.3 + d, kk => {
        const q = clamp((kk * (0.3 + d) - d) / 0.3, 0, 1);
        if (q >= 0.5 && g.t.text !== fmtX(W[r][c])) g.t.text = fmtX(W[r][c]);
        g.t.scale.y = sy * Math.abs(Math.cos(q * Math.PI)); g.t.y = g.y - g.h * 0.12 + Math.sin(q * Math.PI) * 6;
      }).then(() => { g.t.scale.y = sy; g.t.y = g.y - g.h * 0.12; });
    }
    quill.k.tepki('preen');
  }
  // the dotted ink path of the picked fold (idle only)
  function izCiz() {
    const g = k.iz; if (!g || !goz[0]) return; g.clear();
    if (durum.mesgul) return;
    const p0 = trayNokta(durum.fold), hedef = durum.fold === 'stunt' ? gokPencere() : gozMerkez(durum.fold === 'dart' ? 2 : 1, 2);
    const p3 = { x: hedef.x, y: hedef.y }, c1 = { x: lerp(p0.x, p3.x, 0.3), y: Math.min(p0.y, p3.y) - (durum.fold === 'dart' ? 60 : 170) }, c2 = { x: lerp(p0.x, p3.x, 0.75), y: Math.min(p0.y, p3.y) - (durum.fold === 'dart' ? 40 : 120) };
    const n = 26;
    for (let i = 2; i < n - 1; i++) { const p = bez(p0, c1, c2, p3, i / n); g.circle(p.x, p.y, 2.6).fill({ color: 0x2a0d08, alpha: 0.55 }); g.circle(p.x, p.y, 1.6).fill({ color: CREAM, alpha: 0.7 }); }
  }
  function trayNokta(f) {
    if (f === 'express') return { x: k.tomar.x, y: k.tomar.y - 30 * F.bundle.k };
    const c = k.katUcaklar[f]; return { x: k.tepsi.x + c.x * F.tray.k, y: k.tepsi.y + c.y * F.tray.k };
  }
  const bez = (a, b, c, d, t) => { const u = 1 - t; return { x: u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x, y: u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y }; };

  // ===================================================================================================================
  // 3. ambient life (ambient clock: never stops, never speeds up)
  // ===================================================================================================================
  function ortamAdim(dt) {
    const t = S.saat.ambient / 1000;
    // the plate breathes and drifts; the hall sways the other way a little (big, slow parallax)
    if (k.bg && k.bgK) { k.bg.scale.set(k.bgK * (1 + 0.012 * Math.sin(t * 0.33))); k.bg.position.set(k.bgX + 9 * Math.sin(t * 0.21), k.bgY + 5 * Math.sin(t * 0.27 + 1)); }
    if (kam && !st) { kam.x = F.W / 2 - 3 * Math.sin(t * 0.21); kam.y = F.H / 2 - 1.5 * Math.sin(t * 0.27 + 1); }
    for (const b of k.isinlar || []) { b.rotation = 0.35 + 0.16 * Math.sin(t * 0.18 + b.faz); b.alpha = 0.12 + 0.07 * Math.sin(t * 0.5 + b.faz * 2); }
    for (const m of k.mumlar || []) m.alpha = 0.42 + 0.12 * Math.sin(t * 9 + m.faz) + 0.08 * Math.sin(t * 23 + m.faz * 3);
    // chandelier: slow sway + a push that dies away
    k.avizeHiz += (-k.avizeSal * 7 - k.avizeHiz * 1.6) * (dt / 1000); k.avizeSal += k.avizeHiz * (dt / 1000);
    if (k.avize) k.avize.rotation = 0.025 * Math.sin(t * 0.8) + k.avizeSal;
    if (k.fanKanat) { k.fanEk *= Math.pow(0.35, dt / 1000); k.fanKanat.rotation += (k.fanHiz + k.fanEk) * TAU * dt / 1000; }
    // light sweeping across the wall every few seconds
    if (k.tarama && goz[0] && goz[0][0].w) {
      const w = F.wall, per = 7, q = ((t % per) / per) * 1.6 - 0.3, x = w.x + q * 1500 * w.k, g = k.tarama; g.clear();
      if (q > -0.2 && q < 1.2) g.poly([x, w.y + 20, x + 60 * w.k * 2, w.y + 20, x - 120 * w.k * 2, w.y + 1140 * w.k, x - 180 * w.k * 2, w.y + 1140 * w.k]).fill({ color: 0xfff0c0, alpha: 0.07 });
      g.blendMode = 'add';
    }
    if (!st && quill && !quill.ucuyor) quill.k.bak(null);
  }

  const ucaklar = [];              // planes in the air: { v, p (pos), rot, s }
  function oyunAdim() {
    for (const u of ucaklar) { if (u.iz && !u.v.destroyed) u.iz.takip(u.v.x * 1, u.v.y * 1); }
    if (st && quill && !quill.ucuyor) { const u = ucaklar[ucaklar.length - 1]; if (u && !u.v.destroyed) quill.k.bak(u.v.x, u.v.y); }
  }

  function yasamKur() {
    // a pigeon crosses the skylight now and then; the fan hums; Quill preens (Kukla fidget)
    S.Efekt.ortam.yasam({ aralik: [5, 11], ilk: 3, olaylar: [
      { agirlik: 3, yap: () => { SO.sayac.yasam++; const g = gokPencere(true), s = cam.s; const tx = tex('props/pigeon');
        return S.Efekt.ortam.ucus(tx, { from: { x: g.x - 260, y: g.y + 30 }, to: { x: g.x + 300, y: g.y - 20 }, sure: 3.2, dalga: [10, 1.2], olcek: 0.2 * s, kanat: 6 }); } },
      { agirlik: 1, yap: () => { SO.sayac.yasam++; k.avizeHiz += 0.05; } },
      { agirlik: 1, yap: () => { SO.sayac.yasam++; k.fanEk += 1.5; } },
    ] });
  }
  function girisDinle(host) {
    // tapping the hall during the flights = the shell's slam (the shell owns the rule; the stage only forwards)
    S.app.stage.eventMode = 'static';
    S.app.stage.on('pointertap', () => { if (durum.mesgul && root.Kabuk && root.Kabuk.son && root.Kabuk.son.dur) root.Kabuk.son.dur(); });
    void host;
  }

  // ===================================================================================================================
  // 4. the round
  // ===================================================================================================================
  function zarfYer(g, z, i) {
    const s = F.wall.k / 0.36;
    z.position.set(g.x + (i - 1) * 9 * s, g.y + g.h * 0.28); z.scale.set(0.34 * s); z.rotation = z.rot0 || 0;
  }
  function zarfEkle(g) {
    if (g.zarflar.length >= 3) return;
    const z = spr('props/envelope'); z.rot0 = rnd(-0.25, 0.25); k.zarfKat.addChild(z); g.zarflar.push(z); zarfYer(g, z, g.zarflar.length - 1);
  }

  // the bar's total moves in book order: each change waits for its own stamp AND the change before it
  function sirala(p, v) {
    const onceki = st.sira;
    st.sira = Promise.all([onceki, p]).then(() => { st.toplam = v; st.hooks.win({ total: v }); });
    st.bekleyen.push(st.sira); return st.sira;
  }

  // a plane on its way: path builder (the look of zaman.js)
  function yol(L, p0, p3, oran) {
    const lk = L.look, dx = p3.x - p0.x, b = lk.bend, top = 30;
    let c1, c2;
    switch (lk.style) {
      case 'wave': c1 = { x: p0.x + dx * 0.35, y: p0.y - 330 * b }; c2 = { x: p0.x + dx * 0.62, y: p3.y + 150 * b }; break;
      case 'climb': c1 = { x: p0.x + dx * 0.12, y: top }; c2 = { x: p3.x - dx * 0.25, y: top + 10 }; break;
      case 'low': c1 = { x: p0.x + dx * 0.45, y: Math.min(F.floor - 40, p0.y + 20) }; c2 = { x: p3.x - dx * 0.3, y: Math.min(F.floor - 60, p3.y + 170 * b) }; break;
      case 'hook': c1 = { x: p0.x + dx * 0.55, y: p0.y - 300 * b }; c2 = { x: Math.min(F.W - 40, p3.x + 150), y: p3.y - 40 }; break;
      default: c1 = { x: p0.x + dx * 0.25, y: Math.min(p0.y, p3.y) - 220 * b }; c2 = { x: p3.x - dx * 0.25, y: Math.min(p0.y, p3.y) - 140 * b };
    }
    c1.y = Math.max(top, c1.y); c2.y = Math.max(top, c2.y);
    const parca = [];
    if (lk.chandelier && L.e.end !== 'airmail') {
      // the chandelier: the plane clips its crystals and ricochets to the second half of the path
      const av = { x: k.avize.x + 30 * lk.side * F.chand.k, y: k.avize.y + 215 * F.chand.k };
      parca.push({ a: p0, b: { x: lerp(p0.x, av.x, 0.4), y: Math.max(top, av.y - 160) }, c: { x: av.x - 40, y: av.y - 50 }, d: av, avize: true });
      parca.push({ a: av, b: { x: av.x + 120, y: av.y + 60 * lk.side }, c: c2, d: p3 });
    } else parca.push({ a: p0, b: c1, c: c2, d: p3 });
    return parca;
  }
  function yolNokta(parca, t) {
    // equal time per piece weighted by its rough length
    if (!parca.L) { parca.L = parca.map(q => Math.hypot(q.d.x - q.a.x, q.d.y - q.a.y) + 0.5 * (Math.hypot(q.b.x - q.a.x, q.b.y - q.a.y) + Math.hypot(q.c.x - q.d.x, q.c.y - q.d.y))); parca.LT = parca.L.reduce((a, b) => a + b, 0); }
    let x = t * parca.LT;
    for (let i = 0; i < parca.length; i++) { if (x <= parca.L[i] || i === parca.length - 1) return { p: bez(parca[i].a, parca[i].b, parca[i].c, parca[i].d, clamp(x / parca.L[i], 0, 1)), i, q: clamp(x / parca.L[i], 0, 1) }; x -= parca.L[i]; }
    return null;
  }

  function ucakYap(fold) {
    const f = fold === 'express' ? 'stunt' : fold, v = spr('planes/' + f); v.scale.set(F.plane); katUcak.addChild(v);
    const u = { v, fold: f, s0: F.plane };
    u.iz = S.Efekt.iz({ renk: 0xfff4dc, kalinlik: 7 * cam.s, uzunluk: 0.22, katman: katUcak });
    ucaklar.push(u); return u;
  }
  function ucakSil(u, sonra) {
    const i = ucaklar.indexOf(u); if (i >= 0) ucaklar.splice(i, 1);
    if (u.iz) { u.iz.bitir(); u.iz = null; }
    const v = u.v; if (!v || v.destroyed) return;
    if (sonra) TA(sonra, kk => { v.alpha = 1 - kk; }).then(() => { if (!v.destroyed) v.destroy(); });
    else v.destroy();
  }

  // one letter, on its own timeline (times from zaman.js, game clock)
  async function mektup(L, sch) {
    const e = L.e, ozel = durum.ozel === 'express';
    await W8(L.t0);
    SO.sayac.mektup++;
    // take-off: the plane leaves the tray (or the bundle), nose up
    const p0 = trayNokta(ozel ? 'express' : durum.fold);
    const u = ucakYap(ozel ? 'express' : durum.fold); u.v.position.set(p0.x, p0.y);
    const tray = !ozel && k.katUcaklar[durum.fold];
    if (tray) { tray.alpha = 0; TA(0.4, kk => { tray.alpha = kk; }); }
    sfx('takeoff', { vol: ozel ? 0.6 : 1 });
    await T(L.tRelease - L.t0, kk => { u.v.y = p0.y - 26 * S.ease.out(kk); u.v.rotation = -0.5 * kk; u.v.scale.set(F.plane * (1 + 0.15 * kk)); });
    const start = { x: p0.x, y: p0.y - 26 };
    // the destination of the visible flight
    let p3, end = e.end;
    if (end === 'airmail') p3 = gokPencere();
    else if (end === 'land') { const a = gozMerkez(e.r, e.c), b = e.near ? gozMerkez(e.near[0], e.near[1]) : a; p3 = { x: lerp(a.x, b.x, 0.5), y: lerp(a.y, b.y, 0.5) }; }
    else p3 = gozMerkez(e.r, e.c);
    const parca = yol(L, start, p3);
    const lk = L.look, ucusSure = L.tFlight - L.tRelease, fanT = 0.32, fanDir = e.gust || 1;
    const sonS = end === 'airmail' ? 0.38 : 0.62, dusus = end === 'miss' && e.where !== 'frame';
    const loopA = e.loop ? 0.42 : -1, loopB = e.loop ? 0.42 + (0.2 / L.full) : -1;
    if (e.loop) SO.sayac.takla++;
    u.yon = 1;
    let avizeOldu = false, fanOldu = false, loopOldu = false, onceki = null;
    // the gust and the wind sway only change the drawing; the path always ends at p3
    await T(ucusSure, (kk, raw) => {
      const r = raw === undefined ? kk : raw;
      let tf = dusus ? r * 0.62 / 1 : r;                       // floor / basket: the flight is cut at fallFrac (the timeline already is)
      if (dusus) tf = r * (L.tFlight - L.tRelease) / (L.full);
      let lt = tf, ox = 0, oy = 0, spin = 0;
      if (e.loop && tf > loopA) {                                // the Stunt loop: the path pauses, the plane turns a full circle
        const q = clamp((tf - loopA) / (loopB - loopA), 0, 1); lt = tf < loopB ? loopA : tf - (loopB - loopA);
        const a = q * TAU, R = 46; ox = R * Math.sin(a) * 0.9; oy = -R * (1 - Math.cos(a)); spin = -a;
        if (!loopOldu && q > 0) { loopOldu = true; sfx('loop_whoosh'); }
      }
      lt = clamp(lt / (1 - (e.loop ? (loopB - loopA) : 0)), 0, 1);
      const n = yolNokta(parca, lt); let p = n.p;
      if (lk.fan) { const q = clamp((lt - fanT) / 0.38, 0, 1); oy += fanDir * 62 * Math.sin(Math.PI * q); ox += 18 * Math.sin(Math.PI * q);
        if (!fanOldu && lt > fanT - 0.06) { fanOldu = true; SO.sayac.vantilator++; k.fanEk += 5; sfx('gust'); fanRuzgar(p); } }
      if (sch.wind) { oy += 14 * Math.sin(lt * 13 + L.i); }
      if (parca.length > 1 && !avizeOldu && n.i >= 1) { avizeOldu = true; avizeVur(parca[0].d); }
      const x = p.x + ox, y = p.y + oy;
      const sc = F.plane * lerp(1.15, sonS, lt);
      if (onceki && (Math.abs(x - onceki.x) + Math.abs(y - onceki.y)) > 0.01) {
        let a = Math.atan2(y - onceki.y, x - onceki.x), yon = 1;
        if (!spin && Math.cos(a) < 0) { yon = -1; a = a + Math.PI; }
        u.yon = yon; u.v.rotation = (spin || 0) + (spin ? 0 : clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.3, 1.3)) + (avizeOldu && n.i === 1 && n.q < 0.25 ? (1 - n.q / 0.25) * TAU * 0.5 * lk.side : 0);
      }
      onceki = { x, y };
      u.v.position.set(x, y); u.v.scale.set(sc * (u.yon || 1), sc);
    }, S.ease.lin);
    // ---- the end of the flight ----
    if (end === 'land') return inis(L, u);
    if (end === 'airmail') return havaPostasi(L, u);
    return iska(L, u);
  }

  function fanRuzgar(p) {
    const P = PX(), ox = k.fan.x, oy = k.fan.y - 170 * F.fan.k;
    for (let i = 0; i < 5; i++) {
      const g = new P.Graphics(); const y = oy + rnd(-40, 40), L = rnd(90, 160);
      g.moveTo(0, 0).bezierCurveTo(L * 0.3, -8, L * 0.7, 8, L, 0).stroke({ color: 0xe8f6ff, width: 2.5, alpha: 0.65 });
      g.position.set(ox + 20, y); g.rotation = Math.atan2(p.y - y, p.x - ox) + rnd(-0.15, 0.15); katFx.addChild(g);
      T(0.5, kk => { g.x = ox + 20 + 160 * kk * Math.cos(g.rotation); g.y = y + 160 * kk * Math.sin(g.rotation); g.alpha = Math.sin(Math.PI * kk); }).then(() => g.destroy());
    }
  }
  function avizeVur(p) {
    SO.sayac.avize++; sfx('chandelier_tink'); sfx('ricochet', { vol: 0.7 });
    k.avizeHiz += 0.5 * (p.x > k.avize.x ? -1 : 1);
    S.Efekt.patlat('kivilcim', p.x, p.y, { adet: 9, renk: [0xfff2c0, 0xffffff], hiz: [120, 280], olcek: [0.12, 0.24], omur: [0.2, 0.4], katman: katFx });
    S.Efekt.patlat('isilti', p.x, p.y, { adet: 4, renk: [0xfff2c0, 0xffffff], katman: katFx });
  }

  // ---- LAND: wobble between the two cubbies, slide in, Quill stamps ----
  async function inis(L, u) {
    const e = L.e, a = gozMerkez(e.r, e.c), b = e.near ? gozMerkez(e.near[0], e.near[1]) : a, ga = goz[e.r][e.c], gb = e.near ? goz[e.near[0]][e.near[1]] : null;
    const buyuk = e.r === 0 || e.deger >= 1000;
    quillIste({ tip: 'git', c: e.c, buyuk, hedef: e });
    sfx('wobble');
    const wob = L.tResult - L.tApproach - 0.15, s0 = u.v.scale.x;
    if (gb) { ga.glow.alpha = 0; gb.glow.alpha = 0; }
    // Swings between the two cubbies: the number of swings follows the time there is (a short wobble swings less, never faster),
    // it starts from where the flight left the plane and settles on the target cubby, so no frame jumps.
    const p0 = { x: u.v.x, y: u.v.y, r: u.v.rotation }, per = clamp(Math.max(0, wob) * 2.2, 0.5, 1.6) * TAU;
    await T(Math.max(0, wob), kk => {
      const ph = kk * per, q = lerp(0.5 + 0.5 * Math.sin(ph) * (1 - kk), 1, kk * kk * kk);
      const sx = lerp(b.x, a.x, q) + Math.sin(kk * 40) * 1.5 * (1 - kk), sy = lerp(b.y, a.y, q) - 6 * Math.abs(Math.cos(ph)) * (1 - kk);
      const g = S.ease.out(Math.min(1, kk / 0.2));
      u.v.position.set(lerp(p0.x, sx, g), lerp(p0.y, sy, g));
      u.v.rotation = lerp(p0.r, 0.25 * Math.cos(ph) * (1 - kk), g);
      ga.glow.alpha = 0.35 + 0.35 * q; if (gb) gb.glow.alpha = 0.35 + 0.35 * (1 - q);
    }, S.ease.lin);
    // settled: into the target cubby
    if (gb) TA(0.3, kk => { gb.glow.alpha = (1 - kk) * 0.3; });
    sfx('slide_in');
    const p = { x: u.v.x, y: u.v.y };
    await T(0.15, kk => { u.v.position.set(lerp(p.x, a.x, kk), lerp(p.y, a.y + 6, kk)); u.v.scale.set(s0 * (1 - 0.55 * kk)); u.v.rotation *= 0.8; u.v.alpha = 1 - kk * 0.6; });
    ucakSil(u);
    zarfEkle(ga);
    SO.sayac.inis++;
    // Quill's stamp (in book order); the value pops and the bar's total follows
    const damga = quillIste({ tip: 'damga', r: e.r, c: e.c, deger: e.deger, buyuk });
    const deger = damga.then(() => degerPop(a, e.deger, e.r === 0));
    TA(1.2, kk => { ga.glow.alpha = 0.8 * (1 - kk); });
    await sirala(deger, e.total);
  }

  // ---- MISS: floor / basket (drops part way), frame (bonks off the target) ----
  async function iska(L, u) {
    const e = L.e; SO.sayac.iska++;
    if (e.where === 'frame') {
      const g = gozMerkez(e.r, e.c), gg = goz[e.r][e.c];
      quillIste({ tip: 'git', c: e.c });
      const kenar = { x: g.x + (e.c >= 3 ? -1 : 1) * gg.w * 0.48, y: g.y - gg.h * 0.3 };
      sfx('wobble', { vol: 0.7 });
      const p = { x: u.v.x, y: u.v.y };
      await T(L.tBonk - L.tFlight, kk => { const q = S.ease.out(kk); u.v.position.set(lerp(p.x, kenar.x, q) + Math.sin(kk * 30) * 3 * kk, lerp(p.y, kenar.y, q)); u.v.rotation = 0.3 * Math.sin(kk * 18); gg.glow.alpha = 0.4 * Math.sin(Math.PI * kk); });
      sfx('bonk'); S.Efekt.patlat('kivilcim', kenar.x, kenar.y, { adet: 6, renk: [0xffe0a0, 0xffffff], hiz: [80, 200], olcek: [0.1, 0.2], katman: katFx });
      S.Efekt.sarsinti(3 * cam.s, 0.18, { hedef: kam });
      const q0 = { x: u.v.x, y: u.v.y }, xs = q0.x - 60 - rnd(0, 50), ys = F.floor - 8;
      await T(L.tResult - L.tBonk, kk => { u.v.position.set(lerp(q0.x, xs, kk), lerp(q0.y, ys, kk * kk)); u.v.rotation = lerp(0.3, 2.4, kk); });
      sfx('miss_floor'); yereKon(u);
    } else {
      const sepet = e.where === 'basket';
      const p = { x: u.v.x, y: u.v.y }, hedef = sepet ? { x: k.sepet.x, y: k.sepet.y - 150 * F.basket.k } : { x: p.x + rnd(40, 140), y: F.floor - 8 };
      if (hedef.x > F.wall.x - 20 && !sepet) hedef.x = F.wall.x - 30;
      const r0 = u.v.rotation;
      // loses lift: the nose dips, it flutters down
      await T(L.tResult - L.tFlight, kk => {
        const q = kk * kk; u.v.position.set(lerp(p.x, hedef.x, kk) + Math.sin(kk * 14) * 10 * (1 - kk), lerp(p.y, hedef.y, q));
        u.v.rotation = lerp(r0, sepet ? 1.4 : 0.6, kk) + Math.sin(kk * 16) * 0.25 * (1 - kk);
      });
      if (sepet) { sfx('basket'); TA(0.5, kk => { k.sepet.rotation = 0.08 * Math.sin(kk * 18) * (1 - kk); }); ucakSil(u); S.Efekt.patlat('toz', hedef.x, hedef.y + 10, { adet: 5, katman: katFx }); }
      else { sfx('miss_floor'); yereKon(u); }
    }
    quillIste({ tip: 'iska' });
    // the round's total does not change, but keeps book order for the next letter
    await sirala(Promise.resolve(), e.total);
  }
  function yereKon(u) {
    const v = u.v; if (u.iz) { u.iz.bitir(); u.iz = null; }
    const i = ucaklar.indexOf(u); if (i >= 0) ucaklar.splice(i, 1);
    S.Efekt.patlat('toz', v.x, v.y + 6, { adet: 6, katman: katFx });
    const x0 = v.x; TA(0.3, kk => { v.x = x0 + 18 * S.ease.out(kk); v.rotation = lerp(v.rotation, 0.15, kk); });
    TA(2.4, kk => { if (kk > 0.6) v.alpha = 1 - (kk - 0.6) / 0.4; }).then(() => { if (!v.destroyed) v.destroy(); });
  }

  // ---- AIR MAIL: out through the skylight; a pigeon brings a parcel, Quill flies down and stamps it ----
  async function havaPostasi(L, u) {
    const e = L.e; SO.sayac.hava++;
    sfx('skylight_climb');
    const g = gokPencere(), p = { x: u.v.x, y: u.v.y }, s0 = u.v.scale.x;
    S.Efekt.isinlar(g.x, g.y + 30, { adet: 10, yaricap: 380, renk: 0xdff2ff, alfa: 0.3, katman: katFx, sure: 2.4 });
    await T(L.tExit - L.tFlight, kk => { u.v.position.set(lerp(p.x, g.x, kk), lerp(p.y, g.y - 30, kk)); u.v.scale.set(s0 * (1 - 0.6 * kk)); u.v.alpha = 1 - kk; });
    ucakSil(u);
    await W8(L.tPigeon - L.tExit);
    // the pigeon with the parcel
    const P = PX(), gv = new P.Container(), par = spr('props/parcel', 0.5, 0); par.scale.set(0.5); par.position.set(10, 30);
    const kan = spr('props/pigeon-wing', 0.83, 0.06), gov = spr('props/pigeon'); kan.position.set(18, -22);
    gv.addChild(par, gov, kan); gv.scale.set(0.55 * (F.plane / 0.44)); katUcak.addChild(gv);
    const yer = durum.yon === 'port' ? { x: 300, y: 760 } : { x: 520, y: 470 };
    sfx('pigeon_wings'); sfx('pigeon_coo', { vol: 0.8 });
    const pigeonSure = L.tResult - L.tPigeon;
    quillIste({ tip: 'paket', x: yer.x, y: yer.y + 40, sure: pigeonSure });
    await T(pigeonSure * 0.75, kk => { gv.position.set(lerp(g.x, yer.x + 40, S.ease.out(kk)), lerp(g.y, yer.y - 20, S.ease.out(kk)) - 30 * Math.sin(Math.PI * kk)); kan.rotation = 0.7 * Math.sin(kk * 40); });
    // the parcel drops to the floor in front, the pigeon lifts off
    const pg = par.getGlobalPosition(), pl = katUcak.toLocal(pg); gv.removeChild(par); katUcak.addChild(par); par.position.copyFrom(pl); par.scale.set(par.scale.x * gv.scale.x);
    TA(1.4, kk => { gv.position.set(lerp(yer.x + 40, g.x + 200, kk), lerp(yer.y - 20, g.y - 60, kk)); kan.rotation = 0.7 * Math.sin(kk * 50); gv.alpha = 1 - Math.max(0, kk - 0.7) / 0.3; }).then(() => gv.destroy({ children: true }));
    const py = par.y;
    await T(pigeonSure * 0.25, kk => { par.y = lerp(py, yer.y, kk * kk); });
    sfx('bonk', { vol: 0.4 });
    // Quill's stamp on the parcel, the value, the bar
    const damga = quillIste({ tip: 'damga', paket: { x: yer.x, y: yer.y + 30 }, deger: e.deger, buyuk: true });
    const deger = damga.then(() => { sfx('parcel_stamp'); return degerPop({ x: yer.x, y: yer.y - 20 }, e.deger, true, 2.2); });
    TA(4, kk => { if (kk > 0.7) par.alpha = 1 - (kk - 0.7) / 0.3; }).then(() => { if (!par.destroyed) par.destroy(); });
    await sirala(deger, e.total);
  }

  // the stamped value rises from the cubby
  function degerPop(p, v, altin, buyukluk) {
    const t = metin(fmtX(v), 30 * (buyukluk || 1), altin ? GOLD : CREAM, INK, '900'); t.position.set(p.x, p.y); katFx.addChild(t);
    const x = v / 100; sfx(x >= 20 ? 'win_big' : x >= 5 ? 'win_mid' : x >= 1 ? 'win_small' : 'win_small', { vol: x >= 1 ? 1 : 0.5 });
    if (x >= 5) S.Efekt.patlat('isilti', p.x, p.y, { adet: x >= 20 ? 22 : 10, renk: [0xffe080, 0xffffff], katman: katFx });
    return T(0.22, kk => { t.scale.set(lerp(0.4, 1.1, S.ease.back(kk))); }).then(() => {
      TA(1.1, kk => { t.y = p.y - 34 * kk; t.alpha = kk < 0.6 ? 1 : 1 - (kk - 0.6) / 0.4; t.scale.set(lerp(1.1, 1, kk)); }).then(() => t.destroy());
    });
  }

  // ===================================================================================================================
  // 5. Quill's jobs (one at a time, in the order they are asked = book order)
  // ===================================================================================================================
  function quillIste(is) {
    const p = quill.zincir.then(() => quillYap(is)).catch(er => { console.error(er); });
    quill.zincir = p; return p;
  }
  async function quillYap(is) {
    const kk = quill.k, s = quill.s;
    if (is.tip === 'git') {
      // hop along the cornice to stand over the cubby's column; a big one: he flies down and perches between the two cubbies
      if (is.buyuk && st && !st.slam) {
        const e = is.hedef, a = gozMerkez(e.r, e.c), b = e.near ? gozMerkez(e.near[0], e.near[1]) : a, g = goz[e.r][e.c];
        quill.col = e.c;
        return quillUc({ x: lerp(a.x, b.x, 0.5) - ELX * s, y: Math.max(a.y, b.y) + g.h * 0.5 + 12 * s }, 0.42);
      }
      if (quill.ucuyor) await quillGeri(0.3, is.c);
      quill.col = is.c; const x1 = quillCol(is.c), x0 = quill.x; if (Math.abs(x1 - x0) < 4) { kk.tepki('raise'); return; }
      sfx('quill_hop', { vol: 0.7 }); kk.tepki('hop');
      await T(0.3, q => { const x = lerp(x0, x1, S.ease.inOut(q)); quillYer(x, quillAyak(x) - 30 * Math.sin(Math.PI * q)); });
      kk.tepki('raise');
      return;
    }
    if (is.tip === 'damga') {
      SO.sayac.damga++;
      let hedef;
      if (is.paket) hedef = is.paket;
      else { const g = gozMerkez(is.r, is.c); hedef = { x: g.x, y: g.y + goz[is.r][is.c].h * 0.1 }; }
      if (!is.paket && quill.ucuyor && !is.buyuk) await quillGeri(0.25, is.c);
      if (!is.paket && !quill.ucuyor && Math.abs(quillCol(is.c) - quill.x) > 4) { quill.col = is.c; const x0 = quill.x, x1 = quillCol(is.c); await T(0.16, q => { const x = lerp(x0, x1, q); quillYer(x, quillAyak(x) - 18 * Math.sin(Math.PI * q)); }); }
      if (is.paket && !quill.ucuyor) await quillUc({ x: hedef.x - ELX * s, y: hedef.y + 40 * s }, 0.4);
      const kirmizi = (is.deger || 0) >= 100;
      kk.tepki('stamp');
      // the rod shoots down to the cubby (or the short stamp when he is down beside it)
      const tepe = quill.footY - 330 * s, boy0 = 300 * s, stampH = k.damgaSp.texture.height * s * 0.62;
      const hedefBoy = Math.max(boy0 * 0.6, hedef.y - tepe - stampH + 6 * s);
      quill.cubukGoster = true; cubukDiz();
      const rx0 = quill.x + ELX * s;
      await T(0.12, q => { k.cubukUzat = (hedefBoy - boy0) * S.ease.in(q); cubukDiz(); k.cubuk.x = lerp(rx0, hedef.x, q); });
      damgaVur(hedef, kirmizi, is.buyuk);
      await W8(0.08);
      T(0.25, q => { k.cubukUzat = (hedefBoy - boy0) * (1 - S.ease.out(q)); cubukDiz(); k.cubuk.x = lerp(hedef.x, rx0, q); }).then(() => { k.cubukUzat = 0; quill.cubukGoster = false; cubukDiz(); });
      if (is.buyuk) { kk.tepki('caw'); quillDon(1.1); }
      return;
    }
    if (is.tip === 'paket') { return quillUc({ x: is.x - ELX * quill.s, y: is.y + 40 * quill.s }, Math.min(0.9, is.sure * 0.7)); }
    if (is.tip === 'iska') {
      const now = S.saat.game; if (now - quill.sonTepki < 900) { if (kk.durum === 'raise') kk.birak(); return; } quill.sonTepki = now;
      sfx('raven_huff'); sfx('wing_flap', { vol: 0.6 }); kk.tepki('shrug');
      for (let i = 0; i < 2; i++) tuy(quill.x + rnd(-30, 30) * s, quill.footY - 200 * s);
      return;
    }
  }
  // fly down and perch (feet at p): big wins, the parcel. He flies back up to the cornice later (quillDon / quillGeri)
  async function quillUc(p, sure) {
    SO.sayac.quillUcus++; quill.donus = null;
    const kk = quill.k; quill.ucuyor = true; kk.tepki('fly'); sfx('wing_flap'); cubukDiz();
    const x0 = quill.x, y0 = quill.footY;
    await T(sure, q => { const e = S.ease.inOut(q); quillYer(lerp(x0, p.x, e), lerp(y0, p.y, e) - 70 * Math.sin(Math.PI * q)); });
    kk.birak(); kk.tepki('hop');
  }
  async function quillGeri(sure, col, ortam) {
    if (!quill.ucuyor) return;
    quill.donus = null;
    const kk = quill.k; if (col !== undefined) quill.col = col;
    kk.tepki('fly');
    const x0 = quill.x, y0 = quill.footY, x1 = quillCol(quill.col), y1 = quillAyak(x1);
    await (ortam ? TA : T)(sure, q => { const e = S.ease.inOut(q); quillYer(lerp(x0, x1, e), lerp(y0, y1, e) - 60 * Math.sin(Math.PI * q)); });
    quill.ucuyor = false; kk.birak(); quillYer(x1, y1);
  }
  function quillDon(gecikme) {
    if (!quill.ucuyor) return;
    const my = quill.donus = {};
    S.wait(gecikme).then(() => { if (quill.donus === my && quill.ucuyor) quillGeri(0.7, undefined, true); });
  }
  function tuy(x, y) {
    const s = spr(Math.random() < 0.5 ? 'fx/feather1' : 'fx/feather2'); s.scale.set(0.35 * quill.s / 0.43); s.position.set(x, y); katFx.addChild(s);
    const vx = rnd(-30, 30), r0 = rnd(-1, 1);
    TA(1.6, kk => { s.x = x + vx * kk + Math.sin(kk * 9) * 12; s.y = y + 120 * kk; s.rotation = r0 + Math.sin(kk * 7) * 0.6; s.alpha = 1 - kk * kk; }).then(() => s.destroy());
  }
  function damgaVur(p, kirmizi, buyuk) {
    const renk = kirmizi ? RED : 0x8b8580;
    sfx(kirmizi ? 'stamp_red' : 'stamp_grey');
    const m = spr('fx/postmark'); m.tint = renk; m.scale.set((buyuk ? 0.42 : 0.28) * F.wall.k / 0.36); m.position.set(p.x, p.y); m.rotation = rnd(-0.3, 0.3); k.isaretKat.addChild(m);
    const sp = spr('fx/splat'); sp.tint = renk; sp.scale.set(0.2 * F.wall.k / 0.36); sp.position.set(p.x, p.y); sp.alpha = 0.8; k.isaretKat.addChild(sp);
    const s0 = m.scale.x;
    TA(0.16, kk => { m.scale.set(s0 * lerp(1.6, 1, S.ease.out(kk))); m.alpha = kk; });
    TA(1.8, kk => { sp.scale.set(0.2 * F.wall.k / 0.36 * (1 + 0.3 * kk)); sp.alpha = 0.8 * (1 - kk); if (kk > 0.5) m.alpha = 1 - (kk - 0.5) / 0.5; }).then(() => { m.destroy(); sp.destroy(); });
    S.Efekt.sarsinti((buyuk ? 7 : 3) * cam.s, buyuk ? 0.3 : 0.16, { hedef: kam });
    if (buyuk) { S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 160, renk: kirmizi ? 0xffb080 : 0xdddddd, sure: 0.5, katman: katFx }); S.Efekt.patlat('kivilcim', p.x, p.y, { adet: 14, renk: [0xffd0a0, 0xffffff], katman: katFx }); }
  }

  // the WIND moment: a draught through the hall before the first plane (cosmetic, from the book's id)
  async function ruzgar() {
    SO.sayac.ruzgar++; sfx('wind_moment');
    k.avizeHiz += 0.9; k.fanEk += 6;
    const P = PX();
    for (let i = 0; i < 9; i++) {
      const z = spr(i % 3 ? 'props/envelope' : 'props/paper-balls'); z.scale.set(rnd(0.18, 0.3)); const y = rnd(60, F.H - 120); z.position.set(-60, y); katFx.addChild(z);
      const sure = rnd(0.9, 1.4), r0 = rnd(0, 6);
      TA(sure, kk => { z.x = lerp(-60, F.W + 60, kk); z.y = y + Math.sin(kk * 7 + i) * 30 - 40 * kk; z.rotation = r0 + kk * 5; }).then(() => z.destroy());
    }
    for (let i = 0; i < 6; i++) {
      const g = new P.Graphics(); const y = rnd(40, F.H - 100), L = rnd(160, 280);
      g.moveTo(0, 0).bezierCurveTo(L * 0.3, -10, L * 0.7, 10, L, 0).stroke({ color: 0xe8f6ff, width: 3, alpha: 0.5 }); g.position.set(-L, y); katFx.addChild(g);
      TA(0.9, kk => { g.x = lerp(-L, F.W, kk); g.alpha = Math.sin(Math.PI * kk); }).then(() => g.destroy());
    }
    quill.k.tepki('shrug');
    await W8(0.5);
  }

  // ===================================================================================================================
  // 6. the player of the book
  // ===================================================================================================================
  const OLAY = {
    async fly(e, hooks) {
      if (!st.basladi) { st.basladi = true; hooks.spinStart({ first: true, free: false }); }
      if (st.ozel && hooks.ozelTur) hooks.ozelTur({ kind: 'express', ad: 'Express Post' });
      durum.ozel = st.ozel ? 'express' : null;
      k.iz.clear();
      const sch = root.Zaman.schedule(st.book); st.sch = sch;
      if (st.ozel) { sfx('express_bundle'); T(0.3, kk => { k.tomar.scale.set(F.bundle.k * (1 + 0.2 * Math.sin(Math.PI * kk))); }); }
      if (sch.wind) ruzgar();
      // every letter is flown on its own timeline; the next events (letter / wincap / finalWin) wait for all of them
      st.ucuslar = sch.letters.map(L => mektup(L, sch).catch(er => { console.error(er); }));
    },
    async letter() { /* flown by fly() on the timeline */ },
    async wincap(e, hooks) { st.tavan = true; await Promise.all(st.ucuslar || []); await st.sira; hooks.wincap({ win: e.win }); S.Efekt.sarsinti(10 * cam.s, 0.5, { hedef: kam }); },
    async finalWin(e, hooks) {
      await Promise.all(st.ucuslar || []);
      while (st.bekleyen.length) await Promise.all(st.bekleyen.splice(0));
      await quill.zincir;
      if (st.toplam !== e.win && !st.tavan) { st.toplam = e.win; hooks.win({ total: e.win }); }
      const nL = st.sch ? st.sch.letters.length : 1;
      if (nL > 1 && e.win > 0) await toplamMuhur(e.win);
      hooks.spinEnd({ win: e.win, total: e.win });
      if (st.ozel && hooks.ozelTurBitti) hooks.ozelTurBitti({ kind: 'express' });
      const x = e.win / 100 / (st.maliyet || 1), kutla = st.tavan || x >= SO.esikler.big || (st.ozel && e.win > 0);
      if (kutla && hooks.bonusEnd) await hooks.bonusEnd({ kind: st.ozel ? 'express' : 'post', win: e.win, total: e.win, capped: !!st.tavan });
      await hooks.final({ win: e.win });
    },
  };
  // several letters: the round's postmark over the wall (TOTAL ×n)
  async function toplamMuhur(v) {
    sfx('postmark_total');
    const P = PX(), w = F.wall, c = new P.Container(), m = spr('fx/postmark'); m.tint = RED; m.scale.set(0.62 * w.k / 0.36);
    const t1 = metin('TOTAL', 18, RED, 0xfff4e0, '900'); t1.y = -18 * w.k / 0.36; const t2 = metin(fmtX(v), 34, RED, 0xfff4e0, '900'); t2.y = 12 * w.k / 0.36;
    t1.scale.set(w.k / 0.36); t2.scale.set(w.k / 0.36);
    c.addChild(m, t1, t2); c.position.set(w.x + w.k * 768, w.y + w.k * 560); c.rotation = -0.12; katFx.addChild(c);
    await T(0.18, kk => { c.scale.set(lerp(2, 1, S.ease.out(kk))); c.alpha = kk; });
    S.Efekt.sarsinti(4 * cam.s, 0.2, { hedef: kam });
    await W8(0.45);
    TA(0.6, kk => { c.alpha = 1 - kk; }).then(() => c.destroy({ children: true }));
  }

  /* oynat(round, hooks, ctx): plays one round's events in order. round.events is the engine's book. */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [], E = root.Motor, mod = round.mode || (ctx && ctx.mode) || 'glider', M = (E && E.MODES && E.MODES[mod]) || {};
    st = { book: round, bekleyen: [], sira: Promise.resolve(), toplam: 0, basladi: false, tavan: false, slam: false, gec: false, hooks, ctx: ctx || {},
      maliyet: M.cost || 1, mod, ozel: !!M.ozel, ucuslar: [] };
    if (!M.ozel && M.fold && M.fold !== durum.fold) katlamaGoster(M.fold, true);
    durum.mesgul = true; SO.sayac.tur++; S.saat.skip(false); S.saat.slam(false); SO.zaman = [];
    k.iz.clear();
    try {
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i], h = OLAY[e.type]; say(e.type); const t0 = S.saat.game;
        if (h) await h(e, hooks); else console.warn('sahne-oyun: no handler for event "' + e.type + '"');
        SO.zaman.push([e.type, Math.round(S.saat.game - t0)]);
      }
    } finally {
      durum.mesgul = false; S.saat.skip(false); S.saat.slam(false); durum.ozel = null;
      for (const u of ucaklar.slice()) ucakSil(u, 0.3);
      if (quill.ucuyor) quillDon(0.2); else if (quill.k.durum === 'raise') quill.k.birak();
      st = null;
      izCiz();
    }
  }

  // ===================================================================================================================
  // 7. the hall's own big-win scene (ui-core 0.3.3: the kit counts the amount, the stage paints the moment)
  // ===================================================================================================================
  let sahneUst = null;
  function sahneTemizle(hemen) {
    const s = sahneUst; sahneUst = null; if (!s) return Promise.resolve();
    const kapat = () => { for (const h of s.tut) { try { h.kapat ? h.kapat(0.3) : h.durdur && h.durdur(); } catch (e) { /* gone */ } } if (!s.v.destroyed) s.v.destroy({ children: true }); };
    if (hemen) { kapat(); return Promise.resolve(); }
    return TA(0.35, kk => { s.v.alpha = 1 - kk; }).then(kapat);
  }
  async function sayimSahnesi(tur, c) {
    SO.sayac.sayim++; SO.sayac.kutlama++;
    await sahneTemizle(true);
    const P = PX(), v = new P.Container(), f = cam.f, tut = [], G = S.yerlesim.gorunen; sahneUst = { v, tut }; ust.addChild(v);
    const x = (c.carpan || 0) / (st ? st.maliyet || 1 : 1);
    const ad = c.capped ? 'baslik-max' : x >= SO.esikler.epic ? 'baslik-epic' : x >= SO.esikler.mega ? 'baslik-mega' : x >= SO.esikler.big ? 'baslik-big' : 'baslik-total';
    const kar = new P.Graphics().rect(G.x, G.y, G.w, G.h).fill({ color: 0x06100f, alpha: 0.45 }); v.addChild(kar);
    const b = spr(ad); b.scale.set(Math.min(f.w * 0.62 / b.texture.width, f.h * 0.24 / b.texture.height)); b.position.set(f.x + f.w / 2, f.y + f.h * 0.32); v.addChild(b);
    if (c.yer) c.yer(clamp((f.y + f.h * 0.56 - G.y) / G.h, 0.2, 0.85));
    if (c.hizli) return;
    const sky = gokPencere(true);
    tut.push(S.Efekt.isinlar(sky.x, sky.y + 40, { adet: 16, yaricap: 1000, renk: 0xdff2ff, alfa: 0.3, katman: S.katman.efekt }));
    tut.push(S.Efekt.isinlar(b.x, b.y, { adet: 12, yaricap: 520, renk: 0xffd890, alfa: 0.24, katman: S.katman.efekt }));
    const y = S.Efekt.yayici('tema', { x: f.x + f.w / 2, y: G.y - 30, alan: [f.w, 20], oran: 10 + Math.min(30, x / 4), doku: [tex('props/envelope')], olcek: [0.16, 0.3], omur: [3, 4.5], hiz: [60, 140], yon: 90, yayilim: 40, yercekimi: 40, katman: S.katman.efekt, ambient: true });
    y.baslat(); tut.push({ durdur: () => y.durdur() });
    sfx(c.capped ? 'max_win' : 'bigwin');
    quill.k.tepki('caw');
    const b0 = b.scale.x; b.alpha = 0;
    let atla = false; c.atla && c.atla(() => { atla = true; b.alpha = 1; b.scale.set(b0); });
    await TA(0.55, kk => { if (atla) return; b.alpha = kk; b.scale.set(b0 * lerp(1.5, 1, S.ease.back(kk))); b.rotation = (1 - kk) * -0.1; });
    const dur = S.every(() => { if (b.destroyed) return; b.scale.set(b0 * (1 + 0.025 * Math.sin(S.saat.ambient / 1000 * 3))); });
    tut.push({ durdur: dur });
    if (c.sayim) c.sayim((a, bitti) => { if (bitti && !b.destroyed) S.Efekt.patlat('isilti', b.x, b.y, { adet: 24, renk: [0xffe080, 0xffffff], katman: S.katman.efekt, ambient: true }); });
  }
  async function sayimBitti() { await sahneTemizle(false); }

  // ---- what the shell tells the stage ----
  function slam() { if (!st || st.slam) return; st.slam = true; S.saat.slam(true); }
  function skip() { if (!st) return; st.gec = true; S.saat.skip(true); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 3.2 : durum.turbo === 1 ? root.Zaman.T.TURBO : durum.hizli ? 1.5 : 1)); }
  function bosta(d) { if (d === 'bosta' || d === undefined) izCiz(); }
  function secim(mod) {
    // the pill's LETTERS changed: the selected plane gives a little hop
    const c = k.katUcaklar && k.katUcaklar[durum.fold]; if (!c || durum.mesgul) return; void mod;
    const y0 = c.y; TA(0.3, kk => { c.y = y0 - 10 * Math.sin(Math.PI * kk); }).then(() => { c.y = y0; });
  }
  function basla() { if (k.logo && k.logo.alpha === 0) TA(0.45, kk => { k.logo.alpha = kk; }, S.ease.out); }
  // stage elements in CSS px (tests compare them with the free area)
  function kutu() {
    const Y = S.yerlesim; if (!Y || !S.app || !quill) return null;
    const cv = S.app.canvas, cr = cv.getBoundingClientRect(), host = document.querySelector('[data-ui="root"]'), hr = host ? host.getBoundingClientRect() : cr;
    const kx = cv.clientWidth / S.app.screen.width, ky = cv.clientHeight / S.app.screen.height, dx = cr.left - hr.left, dy = cr.top - hr.top;
    const b = o => { const r = o.getBounds(); return { x: r.x * kx + dx, y: r.y * ky + dy, w: r.width * kx, h: r.height * ky }; };
    return { duvar: b(k.duvar), quill: b(quill.k.view), tepsi: b(k.tepsi), etiket: b(k.etiket), sepet: b(k.sepet), fan: b(k.fan), logo: b(k.logo), pencere: [cv.clientWidth, cv.clientHeight] };
  }

  Object.assign(SO, { yukle, yerlestir, oynat, slam, skip, hiz, bosta, secim, basla, kutu, OLAY, fmtX, sayimSahnesi, sayimBitti, katlamaGoster, gozMerkez, gokPencere });
  Object.defineProperties(SO, { durum: { get: () => durum }, quill: { get: () => quill }, kamera: { get: () => cam }, ucaklar: { get: () => ucaklar }, goz: { get: () => goz } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
