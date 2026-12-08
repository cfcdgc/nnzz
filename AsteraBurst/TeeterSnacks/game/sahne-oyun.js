/* sahne-oyun.js — Teeter Snacks' stage (AsteraBurst, verb VEND): one PixiJS canvas on the shared stage core (game/sahne/).
   A night gas station in the rain. An old snack machine stands under the canopy: 4 shelves x 5 spirals behind the glass, every
   front snack's price tag printed on the shelf lip. The night-shift girl waits beside it, flips the coins in, watches, winces,
   cheers and (when a snack sticks and the book says so) kicks the side with her sneaker. The NIGHT SHIFT box on the roof rocks
   at every kick and, very rarely, falls.
     1. SahneOyun.yukle()      Sahne.kur + the art (game/assets/art, art/tools/build.py) + the kit's painted digits; the station:
                               the rainy forecourt plate, the canopy with its fluorescent tubes (one of them flickers), rain in
                               two depths, ripples on the wet ground, light streaks on the asphalt, moths at the lamp and the tubes,
                               a passing car's headlights now and then (ambient clock: never stops, never speeds up)
     2. SahneOyun.yerlestir()  the layout (landscape 1280 x 608, portrait 720 x 1100 layout units) is fitted into the free area the
                               shell reports; its bottom edge = the free area's bottom edge = 40 px above the pill
     3. SahneOyun.oynat()      the event player (math/OLAYLAR.md): the proto's timeline (game/proto.html timeline()) per coin,
                               coins staggered 0.45 s; four teeter characters and four fall styles chosen from the round id and
                               the coin (never from the outcome: the same look can stick or fall); the shell's hooks in book order
   The stage never touches the pill, the balance or a card: it calls the hooks the shell hands to playRound (ui-core API.md §3). */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const PX = () => root.PIXI;
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));
  const TAU = Math.PI * 2, D2R = Math.PI / 180;
  const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
  const F_BAS = 'TS Lilita', F_TEB = 'TS Baloo';
  const RAFLAR = ['goldrow', 'candy', 'soda', 'chips'];
  const RENK = { goldrow: 0xffc93a, candy: 0xff5fa8, soda: 0x3fd0ff, chips: 0xff8a2a };
  const AD = { goldrow: 'GOLD ROW', candy: 'CANDY', soda: 'SODA', chips: 'CHIPS' };
  const YAPIS = { goldrow: 4, candy: 3, soda: 2, chips: 1 };      // stuck pictograms on the card: 4 = sticks almost always
  const TAGS = { goldrow: [500, 800, 1000, 2000, 5000], candy: [100, 200, 300, 500, 1000], soda: [50, 100, 150, 200, 500], chips: [20, 50, 80, 100, 200] };
  const KOD = { goldrow: 'A', candy: 'B', soda: 'C', chips: 'D' };

  // ---- the cabinet picture (assets/art/machine/cabinet.webp, 750 x 797): measured places, in its own pixels ----
  const MN = { W: 750, H: 797, win: [51.75, 56.9, 548.85, 544.1], tray: [54.75, 595.2, 549.5, 716.4], led: [595.4, 68, 710.8, 138.3], kod: [597, 164.1, 711.5, 215.1],
    slot: [651.75, 428.8], keys: { x: [613.5, 654, 693.75], y: [248.7, 280.5, 313.2, 345] }, cup: [652, 528] };
  const WX0 = MN.win[0], WY0 = MN.win[1], WW = MN.win[2] - MN.win[0], WH = MN.win[3] - MN.win[1], ROWH = WH / 4, SLOTW = WW / 5;
  const LIPH = 30, SNACKH = 80;
  // ---- the two layouts (layout units; the bottom edge sits on the free area's bottom edge) ----
  const LAY = {
    land: { W: 1280, H: 608, mak: { x: 340, w: 500 }, kiz: { x: 106, h: 470 }, kart: { x: 197, y: 112, w: 136, dy: 107, yon: 'col' }, ilan: { x: 868, y: 100, w: 166 },
      tahta: { x: 880, y: 278, w: 196 }, logo: { x: 10, y: 8, w: 196 }, pompa: { x: 1170, h: 332 }, lamba: { x: 1262, h: 590 }, cop: { x: 30, h: 108 }, yag: { x: 1236, h: 84 },
      su: [[1000, 596, 230], [190, 600, 170]], kutuG: 270 },
    port: { W: 720, H: 1100, mak: { x: 236, w: 462 }, kiz: { x: 104, h: 470 }, kart: { x: 34, y: 430, w: 140, dx: 166, yon: 'row' }, ilan: { x: 24, y: 192, w: 168 },
      tahta: { x: 514, y: 176, w: 186 }, logo: { x: 232, y: 6, w: 256 }, pompa: null, lamba: { x: 704, h: 560, arka: true }, cop: null, yag: null,
      su: [[150, 1092, 190]], kutuG: 270 },
  };

  const SO = { hazir: false, esikler: { big: 20, mega: 50, epic: 100 },
    sayac: { tur: 0, olay: {}, sallanma: {}, dusus: {}, tekme: 0, itme: 0, damga: 0, gece: 0, bilet: 0, yasam: 0, araba: 0, secim: 0, tepki: {} } };
  let st = null, bolge = null, RAKAM = null;
  const durum = { mesgul: false, turbo: 0, hizli: false, yon: 'land', raf: 'soda', adet: 1, ozel: null, sonlar: [] };
  const k = {};                       // named containers and fixed parts
  const cam = { s: 1, ox: 0, oy: 0, z: 1, px: 640, py: 608, hedefZ: 1, hedefPx: 640, f: { x: 0, y: 0, w: 1280, h: 608 } };

  const DOKULAR = ['bg/far_land', 'bg/far_port', 'bg/canopy', 'bg/pump', 'bg/lamp', 'bg/trash', 'bg/oilcans', 'bg/puddle',
    'decor/board', 'decor/flyer', 'decor/nightbox', 'decor/lip', 'decor/card_goldrow', 'decor/card_candy', 'decor/card_soda', 'decor/card_chips',
    'machine/cabinet', 'props/snack_goldrow', 'props/snack_candy', 'props/snack_soda', 'props/snack_chips', 'props/ticket', 'props/coin', 'props/coin_edge', 'props/moth',
    'girl/torso', 'girl/armL', 'girl/armR', 'girl/legL', 'girl/legR', 'girl/head_calm', 'girl/head_blink', 'girl/head_wince', 'girl/head_joy', 'girl/head_wow', 'ui/logo'];
  const EFEKT_DOKU = /^(yumusak|yildiz|kivilcim|duman|halka|halkaGenis|isin|bant|iz)$/;
  const tex = ad => (EFEKT_DOKU.test(ad) ? S.Efekt.doku(ad) : S.doku.al(ad));
  const spr = (ad, ax, ay) => { const s = new (PX().Sprite)(tex(ad)); s.anchor.set(ax === undefined ? 0.5 : ax, ay === undefined ? 0.5 : ay); return s; };
  // one-shots through a small limiter (Shake The Machine teeters and drops 20 snacks at once): the same sound starts at most twice in
  // 100 ms and three times in 700 ms, and the busy sounds give way when 8 stage sounds started in the last 400 ms. The story sounds
  // (kick, shake, night shift, ticket, count end, max win) always play. Real time: the measure is what the player hears.
  const SES_HEP = new Set(['kick_hit', 'shake_start', 'shake_rumble', 'night_alarm', 'box_crash', 'ticket_chime', 'count_end', 'max_win', 'tier_up', 'snack_rain']);
  const sesIz = new Map(); let sesSon = [];
  const sfx = (ad, o) => {
    const t = performance.now(), l = (sesIz.get(ad) || []).filter(x => t - x < 700); sesSon = sesSon.filter(x => t - x < 400);
    if (!SES_HEP.has(ad) && (l.filter(x => t - x < 100).length >= 2 || l.length >= 3 || sesSon.length >= 8)) { sesIz.set(ad, l); SO.sesAtlanan = (SO.sesAtlanan || 0) + 1; return null; }
    l.push(t); sesIz.set(ad, l); sesSon.push(t); return S.sfx(ad, o);
  };
  const safe = fn => (a, b) => { try { fn(a, b); } catch (er) { if (!/null|destroyed/i.test(String(er && er.message))) throw er; } };
  const T = (sn, fn, e) => S.tween(sn, safe(fn), e);
  const TA = (sn, fn, e) => S.tween(sn, safe(fn), e, { ambient: true });
  const W8 = sn => S.wait(sn);
  const say = (o, ad) => { o[ad] = (o[ad] || 0) + 1; };
  const yazi = (s, boy, renk, kontur, o) => {
    o = o || {};
    const t = new (PX().Text)({ text: s, style: { fontFamily: o.font || F_BAS, fontWeight: o.agirlik || '400', fontSize: boy, fill: renk === undefined ? 0xffffff : renk,
      stroke: kontur === null ? undefined : { color: kontur === undefined ? 0x2a1208 : kontur, width: o.kalin || Math.max(3, boy * 0.16), join: 'round' }, letterSpacing: o.aralik || 0, align: 'center' } });
    t.anchor.set(o.ax === undefined ? 0.5 : o.ax, o.ay === undefined ? 0.5 : o.ay); return t;
  };
  const trim = (v, d) => { const p = 10 ** d; return String(Math.round(v * p) / p); };
  // value in hundredths of the base bet -> '×0', '×1.5', '×120.25', '×2,500'
  function fmtX(v) { if (!(v > 0)) return '×0'; const x = v / 100; return '×' + (x >= 1000 ? Math.round(x * 100) / 100 : +trim(x, 2)).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  // a small deterministic random stream (looks only: teeter character, fall style; never the outcome)
  function vr(seed) { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ===================================================================================================================
  // 0. loading
  // ===================================================================================================================
  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: '#0b0e1c' });
    S.saat.setSpeed(HIZ);
    ilerleme(0.06);
    try { if (document.fonts) await Promise.race([Promise.all([document.fonts.load('40px "TS Lilita"'), document.fonts.load('600 30px "TS Baloo"')]), new Promise(r => setTimeout(r, 2500))]); } catch (e) { /* fonts are optional */ }
    const r = await fetch('ui/gorunum/boya/rakam.json'); if (!r.ok) throw new Error('not found: ui/gorunum/boya/rakam.json'); RAKAM = await r.json();
    ilerleme(0.12);
    SO.dokular = await S.doku.yukle({ taban: 'assets/art/', dosyalar: DOKULAR });
    await S.doku.yukle({ taban: 'ui/gorunum/boya/', dosyalar: ['rakam'] });
    ilerleme(0.85);
    const P = PX();
    for (const ad of ['bg', 'sahne', 'on', 'ust']) { k[ad] = new P.Container(); k[ad].label = ad; }
    S.katman.arka.addChild(k.bg); S.katman.sahne.addChild(k.sahne); S.katman.on.addChild(k.on); S.katman.ust.addChild(k.ust);
    istasyonKur(); makineKur(); kartlarKur(); ilanKur(); tahtaKur(); kizKur(); sayiKur(); yagmurKur();
    S.dinle('fit', diz); diz();
    S.every(ortamAdim);                                 // ambient clock: rain, tubes, moths, drift, LED face
    S.every(oyunAdim, { ambient: false });              // game clock: spirals, teeter physics, camera
    yasamKur(); girisDinle();
    S.test.kaydet('oyun', () => ({ mesgul: durum.mesgul, turbo: durum.turbo, yon: durum.yon, raf: durum.raf, adet: durum.adet, ozel: durum.ozel, sayac: SO.sayac,
      sayi: sayi ? sayi.deger : null, kamera: +cam.z.toFixed(3), kutu: kutu() }));
    ilerleme(1); SO.hazir = true;
  }

  // ===================================================================================================================
  // 1. the station (background, ambient clock)
  // ===================================================================================================================
  function istasyonKur() {
    const P = PX();
    k.plaka = spr('bg/far_land', 0.5, 0.5); k.bg.addChild(k.plaka);
    // the far road: a car's headlights pass now and then (on the plate's horizon)
    k.uzak = new P.Container(); k.bg.addChild(k.uzak);
    // light streaks on the wet asphalt under the far lamps (shimmer, slow)
    k.serit = []; for (let i = 0; i < 7; i++) { const s = spr('yumusak'); s.tint = i % 3 ? 0xffb347 : 0xff7a3a; s.blendMode = 'add'; s.faz = rnd(0, TAU); s.hz = rnd(0.25, 0.6); s.ux = (i + 0.5) / 7 + rnd(-0.04, 0.04); k.bg.addChild(s); k.serit.push(s); }
    // ripples of the rain on the ground (pool of rings, ambient)
    k.halka = new P.Graphics(); k.bg.addChild(k.halka); k.halkalar = [];
    // the canopy over the scene: its 6 fluorescent tubes glow; one of them is old and flickers
    k.kanopi = new P.Container(); k.kanopiSp = spr('bg/canopy', 0.5, 1); k.kanopi.addChild(k.kanopiSp);
    k.tupler = [];
    for (let i = 0; i < 6; i++) {
      const g = spr('yumusak'); g.tint = 0xfff4d8; g.blendMode = 'add'; g.ux = [0.105, 0.272, 0.437, 0.6, 0.765, 0.93][i];
      const c = spr('yumusak'); c.tint = 0xdff0ff; c.blendMode = 'add'; c.alpha = 0.06; c.ux = g.ux;            // the light cone under the tube
      g.parla = 1; g.bozuk = i === 3; g.sonraki = rnd(2, 6); k.kanopi.addChild(c, g); k.tupler.push({ g, c });
    }
    k.bg.addChild(k.kanopi);
  }

  // the station's props and the layout objects live in k.sahne (layout units, camera transform)
  function propKur(L) {
    const P = PX();
    if (k.prop) k.prop.destroy({ children: true });
    k.prop = new P.Container(); k.prop.label = 'prop'; k.sahne.addChildAt(k.prop, 0);
    const ekle = (ad, x, h, o) => { if (!x) return null; const s = spr(ad, 0.5, 1); s.scale.set(h / s.texture.height); s.position.set(x, L.H - (o && o.dy || 0)); k.prop.addChild(s); return s; };
    k.lamba = L.lamba ? ekle('bg/lamp', L.lamba.x, L.lamba.h) : null;
    if (k.lamba) k.lamba.scale.x *= -1;                                   // the lamp head leans into the scene
    k.lambaIsik = null;
    if (k.lamba) { const h = spr('yumusak'); h.tint = 0xffd890; h.blendMode = 'add'; h.alpha = 0.55; h.scale.set(2.4); h.position.set(L.lamba.x - L.lamba.h * 0.16, L.H - L.lamba.h * 0.86); k.prop.addChild(h); k.lambaIsik = h; }
    for (const [x, y, w] of L.su) { const s = spr('bg/puddle'); s.scale.set(w / s.texture.width); s.position.set(x, y); s.alpha = 0.85; k.prop.addChild(s); }
    k.pompa = L.pompa ? ekle('bg/pump', L.pompa.x, L.pompa.h, { dy: 2 }) : null;
    if (k.pompa) { const g = spr('yumusak'); g.tint = 0xff6a4a; g.blendMode = 'add'; g.alpha = 0.22; g.scale.set(1.6); g.position.set(L.pompa.x, L.H - L.pompa.h * 0.86); k.prop.addChild(g); k.pompaIsik = g; }
    if (L.yag) ekle('bg/oilcans', L.yag.x, L.yag.h, { dy: 2 });
    if (L.cop) ekle('bg/trash', L.cop.x, L.cop.h, { dy: 4 });
    // the machine's own light on the wet ground (pulses with the LED and flashes on wins)
    k.zeminIsik = spr('yumusak'); k.zeminIsik.tint = 0x7fd6ff; k.zeminIsik.blendMode = 'add'; k.zeminIsik.alpha = 0.25; k.prop.addChild(k.zeminIsik);
    // moths around the lamp head and the machine's top light
    k.guveler = [];
    const merkezler = [];
    if (k.lambaIsik) merkezler.push([k.lambaIsik.x, k.lambaIsik.y, 70]);
    merkezler.push([L.mak.x + L.mak.w * 0.4, L.H - L.mak.w * MN.H / MN.W - 30, 90]);
    for (let i = 0; i < 5; i++) {
      const m = merkezler[i % merkezler.length], g = spr('props/moth'); g.scale.set(0.16); g.alpha = 0.9;
      g.m = { cx: m[0], cy: m[1], r: m[2] * rnd(0.6, 1.2), hx: rnd(0.25, 0.6) * (Math.random() < 0.5 ? -1 : 1), hy: rnd(0.4, 0.9), faz: rnd(0, TAU), kanat: rnd(14, 22) };
      k.prop.addChild(g); k.guveler.push(g);
    }
  }

  // ===================================================================================================================
  // 2. the machine
  // ===================================================================================================================
  const slotlar = {};                 // shelf -> [5 slot objects]
  function makineKur() {
    const P = PX();
    const m = k.mak = new P.Container(); m.label = 'makine';
    k.makGolge = spr('yumusak'); k.makGolge.tint = 0x000000; k.makGolge.alpha = 0.55; m.addChild(k.makGolge); k.makGolge.position.set(300, 800); k.makGolge.scale.set(9, 1.1);
    k.govde = spr('machine/cabinet', 0, 0); m.addChild(k.govde);
    // inside the glass (masked): back wall glow, 4 shelves of spirals and snacks, the falling snacks
    k.ic = new P.Container(); m.addChild(k.ic);
    const mask = new P.Graphics().rect(WX0, WY0, WW, WH).fill(0xffffff); m.addChild(mask); k.ic.mask = mask;
    const duvar = spr('yumusak'); duvar.tint = 0x5ab8ff; duvar.alpha = 0.22; duvar.blendMode = 'add'; duvar.position.set(WX0 + WW / 2, WY0 + 20); duvar.scale.set(WW / 60, 3); k.ic.addChild(duvar); k.icIsik = duvar;
    k.raflar = {};
    RAFLAR.forEach((raf, r) => {
      const c = new P.Container(); c.label = raf; k.ic.addChild(c); k.raflar[raf] = c;
      const yb = WY0 + (r + 1) * ROWH - 4, ust = yb - LIPH;
      c.zemin = ust + 7;
      // the shelf floor (a dark plate) and the row's own back light in the shelf colour
      const z = new P.Graphics().rect(WX0, ust - 6, WW, 12).fill({ color: 0x0d1424, alpha: 0.7 }); c.addChild(z);
      const isik = spr('yumusak'); isik.tint = RENK[raf]; isik.blendMode = 'add'; isik.alpha = 0.12; isik.position.set(WX0 + WW / 2, ust - 50); isik.scale.set(WW / 70, 1.3); c.addChild(isik); c.isik = isik;
      c.arka = new P.Container(); c.orta = new P.Container(); c.on = new P.Container(); c.addChild(c.arka, c.orta, c.on);
      // the lip: cream strip with 5 tag windows (scaled so its windows sit on the 5 spirals), the printed tags
      const lip = spr('decor/lip', 0.5, 0); lip.width = WW * 1.111; lip.height = LIPH; lip.position.set(WX0 + WW / 2, ust); c.addChild(lip);
      const s = [];
      for (let i = 0; i < 5; i++) {
        const cx = WX0 + (i + 0.5) * SLOTW;
        const sl = { raf, i, cx, yb: c.zemin, tag: TAGS[raf][i], faz: rnd(0, TAU), donus: 0, hiz: 0, dolu: 3, paketler: [] };
        sl.telA = new P.Graphics(); sl.telO = new P.Graphics(); c.arka.addChild(sl.telA); c.on.addChild(sl.telO);
        const et = yazi(fmtX(sl.tag), 19, 0x2a1208, null); et.position.set(cx, ust + LIPH * 0.52); c.addChild(et); sl.etiket = et;
        const p = spr('yumusak'); p.tint = 0xfff2a0; p.blendMode = 'add'; p.alpha = 0; p.position.copyFrom(et.position); p.scale.set(1.1, 0.5); c.addChild(p); sl.etiketIsik = p;
        paketDiz(sl, c); telCiz(sl); s.push(sl);
      }
      slotlar[raf] = s;
      // dim plate over a shelf that is not the one picked
      c.los = new P.Graphics().rect(WX0, ust - ROWH + LIPH + 4, WW, ROWH).fill({ color: 0x050812, alpha: 1 }); c.los.alpha = 0; c.addChild(c.los);
    });
    // falling snacks (in front of every shelf, still behind the glass)
    k.dusen = new P.Container(); k.ic.addChild(k.dusen);
    // the glass: a soft reflection that drifts across now and then, the rain's drops on it
    k.cam = new P.Container(); m.addChild(k.cam);
    const camMask = new P.Graphics().rect(WX0, WY0, WW, WH).fill(0xffffff); m.addChild(camMask); k.cam.mask = camMask;
    k.yansima = spr('bant'); k.yansima.tint = 0xdff4ff; k.yansima.alpha = 0.1; k.yansima.blendMode = 'add'; k.yansima.rotation = -0.9; k.yansima.width = 900; k.yansima.height = 70; k.cam.addChild(k.yansima);
    k.yansima2 = spr('bant'); k.yansima2.tint = 0xdff4ff; k.yansima2.alpha = 0.06; k.yansima2.blendMode = 'add'; k.yansima2.rotation = -0.9; k.yansima2.width = 900; k.yansima2.height = 26; k.cam.addChild(k.yansima2);
    k.camDamla = []; for (let i = 0; i < 16; i++) { const d = spr('yumusak'); d.tint = 0xcfe8ff; d.alpha = 0.22; d.scale.set(rnd(0.05, 0.1), rnd(0.08, 0.16)); d.position.set(WX0 + rnd(0, WW), WY0 + rnd(0, WH)); d.hz = rnd(6, 26); k.cam.addChild(d); k.camDamla.push(d); }
    // the tray: landed snacks pile up (look only, never a meter)
    k.tepsi = new P.Container(); m.addChild(k.tepsi);
    const tm = new P.Graphics().rect(MN.tray[0], MN.tray[1] - 60, MN.tray[2] - MN.tray[0], MN.tray[3] - MN.tray[1] + 60).fill(0xffffff); m.addChild(tm); k.tepsi.mask = tm;
    k.yigin = [];
    // the LED face (green screen) and the code display (red)
    k.ledIsik = spr('yumusak'); k.ledIsik.tint = 0x5dff7a; k.ledIsik.blendMode = 'add'; k.ledIsik.alpha = 0.35; k.ledIsik.position.set((MN.led[0] + MN.led[2]) / 2, (MN.led[1] + MN.led[3]) / 2); k.ledIsik.scale.set(2.6, 1.6); m.addChild(k.ledIsik);
    k.led = new P.Graphics(); m.addChild(k.led); k.ledDurum = { yuz: 'idle', t: 0, kirp: 0, bak: 0, sonraki: 3 };
    k.kodIsik = spr('yumusak'); k.kodIsik.tint = 0xff3a2a; k.kodIsik.blendMode = 'add'; k.kodIsik.alpha = 0.25; k.kodIsik.position.set((MN.kod[0] + MN.kod[2]) / 2, (MN.kod[1] + MN.kod[3]) / 2); k.kodIsik.scale.set(2.4, 1.1); m.addChild(k.kodIsik);
    k.kod = yazi('C_', 40, 0xff6a4a, 0x3a0606, { aralik: 4 }); k.kod.position.copyFrom(k.kodIsik.position); m.addChild(k.kod);
    // the keypad's keys light up as a coin keys its code
    k.tus = []; for (const y of MN.keys.y) for (const x of MN.keys.x) { const g = spr('yumusak'); g.tint = 0xffe7a0; g.blendMode = 'add'; g.alpha = 0; g.position.set(x, y); g.scale.set(0.5, 0.36); m.addChild(g); k.tus.push(g); }
    // coins waiting in the return cup = the coin count picked on the pill (1, 3 or 5)
    k.paralar = new P.Container(); m.addChild(k.paralar);
    // the NIGHT SHIFT box on the roof (rocks at every kick)
    k.kutu = new P.Container(); k.kutu.label = 'nightshift'; m.addChildAt(k.kutu, 1);
    const kb = spr('decor/nightbox', 0.5, 1); kb.scale.set(LAY.land.kutuG / kb.texture.width); k.kutu.addChild(kb); k.kutuSp = kb;
    k.kutuIsik = spr('yumusak'); k.kutuIsik.tint = 0xd04bff; k.kutuIsik.blendMode = 'add'; k.kutuIsik.alpha = 0.45; k.kutuIsik.scale.set(5, 2.2); k.kutuIsik.position.set(0, -kb.height * 0.5); k.kutu.addChildAt(k.kutuIsik, 0);
    k.kutuYazi = yazi('NIGHT SHIFT', 40, 0xffe8ff, 0x6a0a8a, { aralik: 2 }); k.kutuYazi.position.set(0, -kb.height * 0.56); k.kutu.addChild(k.kutuYazi);
    k.kutuAlt = yazi('×1,000 – ×5,000', 18, 0xffd8ff, 0x4a0870); k.kutuAlt.position.set(0, -kb.height * 0.24); k.kutu.addChild(k.kutuAlt);
    k.kutuYer = { x: WX0 + WW / 2, y: 6 }; k.kutu.position.set(k.kutuYer.x, k.kutuYer.y);
    k.sahne.addChild(m);
    m.eventMode = 'static';
    rafGoster(durum.raf, true); paraGoster(durum.adet);
  }

  // the snacks of a spiral: front (full), middle and back (smaller, darker, higher)
  const ARKA = [{ s: 1, y: 0, t: 0xffffff }, { s: 0.88, y: -9, t: 0x9aa2b4 }, { s: 0.78, y: -17, t: 0x5d6578 }];
  function paketDiz(sl, c) {
    for (const p of sl.paketler) if (!p.destroyed) p.destroy();
    sl.paketler = [];
    for (let j = sl.dolu - 1; j >= 0; j--) {
      const p = spr('props/snack_' + sl.raf, 0.5, 1), a = ARKA[j];
      p.taban = SNACKH / p.texture.height; p.scale.set(p.taban * a.s); p.position.set(sl.cx, sl.yb + a.y); p.tint = a.t;
      (j === 0 ? c.orta : c.arka).addChild(p); sl.paketler[j] = p;
    }
    sl.on = sl.paketler[0] || null; sl.durus = { ileri: 0, egim: 0, don: 0, dx: 0, sars: 0 }; sl.asili = false;
  }
  // the spiral wire around the snacks: a helix seen from the front; the lower half crosses in front of the snack
  function telCiz(sl) {
    const A = sl.telA.clear(), O = sl.telO.clear(), N = 46, tur = 3.2;
    const pt = t => { const th = TAU * tur * t + sl.faz + sl.donus, rx = 36 * (1 - 0.34 * t), ry = 9 * (1 - 0.3 * t); return [sl.cx + rx * Math.cos(th), sl.yb - 5 - 30 * t + ry * Math.sin(th), Math.sin(th) > 0]; };
    let a = pt(0);
    for (let i = 1; i <= N; i++) {
      const b = pt(i / N), g = a[2] && b[2] ? O : A;
      g.moveTo(a[0], a[1]).lineTo(b[0], b[1]);
      a = b;
    }
    A.stroke({ width: 5, color: 0x1a2030, alpha: 0.9, cap: 'round' }); A.stroke({ width: 2.6, color: 0x9fb0c4, cap: 'round' });
    O.stroke({ width: 5.5, color: 0x1a2030, cap: 'round' }); O.stroke({ width: 3, color: 0xe4ecf4, cap: 'round' });
  }
  // the front snack's pose: forward (0..1, comes over the lip), lean toward the viewer (deg), side tilt (deg), side shift
  function onPoz(sl) {
    const p = sl.on; if (!p || p.destroyed) return;
    const d = sl.durus, eg = clamp(d.egim, -10, 80) * D2R, b = p.taban * (1 + 0.14 * d.ileri);
    p.scale.set(b, b * (1 - 0.34 * Math.sin(Math.max(0, eg))));
    p.position.set(sl.cx + d.dx + (d.sars ? (Math.random() - 0.5) * d.sars : 0), sl.yb + 7 * d.ileri + 16 * Math.sin(Math.max(0, eg)));
    p.rotation = d.don * D2R;
  }

  // shelf picked: bright tags, the other shelves dim; the card and the board follow
  function rafGoster(raf, hemen) {
    durum.raf = raf;
    for (const r of RAFLAR) {
      const c = k.raflar[r], sec = r === raf, a = sec ? 0 : 0.42;
      if (hemen) c.los.alpha = a; else { const a0 = c.los.alpha; TA(0.25, kk => { c.los.alpha = lerp(a0, a, kk); }); }
      c.isik.alpha = sec ? 0.28 : 0.08;
      for (const sl of slotlar[r]) { sl.etiket.scale.set(sec ? 1.12 : 0.92); sl.etiket.alpha = sec ? 1 : 0.7; }
    }
    if (k.kartlar) kartGoster(); if (k.tahta) tahtaYaz();
    if (k.kod && !durum.mesgul) k.kod.text = KOD[raf] + '_';
  }
  function paraGoster(n) {
    durum.adet = n; const c = k.paralar; if (!c) return;
    c.removeChildren().forEach(x => x.destroy());
    for (let i = 0; i < n; i++) { const s = spr('props/coin'); s.scale.set(0.28, 0.12); s.position.set(MN.cup[0] + (i % 2 ? 6 : -4), MN.cup[1] - i * 6); c.addChild(s); }
  }

  // ===================================================================================================================
  // 3. the shelf cards (selector), the SHAKE flyer, the chalkboard
  // ===================================================================================================================
  function kartlarKur() {
    const P = PX();
    k.kartKap = new P.Container(); k.kartKap.label = 'kartlar'; k.sahne.addChild(k.kartKap);
    k.cubuk = new P.Graphics(); k.kartKap.addChild(k.cubuk);
    k.kartlar = RAFLAR.map((raf, i) => {
      const c = new P.Container(); c.label = 'kart-' + raf; c.raf = raf;
      const isik = spr('yumusak'); isik.tint = RENK[raf]; isik.blendMode = 'add'; isik.alpha = 0; isik.scale.set(4.4, 3.6); isik.position.set(0, 120); c.addChild(isik); c.isik = isik;
      const s = spr('decor/card_' + raf, 0.5, 0); c.addChild(s); c.sp = s;          // card texture space: 300 x ~214, hook nub at the top
      const ikon = spr('props/snack_' + raf); ikon.scale.set(74 / ikon.texture.height); ikon.position.set(-96, 116); ikon.rotation = -0.12; c.addChild(ikon);
      const ad = yazi(AD[raf], raf === 'goldrow' ? 38 : 44, 0xffffff, 0x241006, { kalin: 8 }); ad.position.set(30, 76); c.addChild(ad);
      const tg = TAGS[raf]; const ar = yazi(fmtX(tg[0]) + '–' + fmtX(tg[4]), 34, 0xfff6c8, 0x241006, { kalin: 7 }); ar.position.set(30, 122); c.addChild(ar);
      // how often a snack sticks: 1-4 small snacks hanging over a lip (4 = almost always)
      const pk = new P.Container(); pk.position.set(30, 172); c.addChild(pk);
      const lip = new P.Graphics().roundRect(-92, 12, 184, 8, 4).fill(0x241006); pk.addChild(lip);
      for (let j = 0; j < 4; j++) {
        const on = j < YAPIS[raf], x = -66 + j * 44;
        const g = spr('props/snack_' + raf, 0.5, 1); g.scale.set(36 / g.texture.height, 36 / g.texture.height * 0.8); g.position.set(x, 16); g.rotation = on ? 0.38 : 0; g.alpha = on ? 1 : 0.22; g.tint = on ? 0xffffff : 0x222222; pk.addChild(g);
      }
      c.eventMode = 'static'; c.cursor = 'pointer';
      c.on('pointertap', () => rafSecTik(raf));
      c.faz = rnd(0, TAU);
      k.kartKap.addChild(c); return c;
    });
  }
  function kartGoster() {
    for (const c of k.kartlar) {
      const sec = c.raf === durum.raf;
      c.sec = sec; c.isik.alpha = sec ? 0.55 : 0; c.sp.tint = sec ? 0xffffff : 0xb8bcc8;
      c.alpha = sec ? 1 : 0.86;
    }
  }
  function ilanKur() {
    const P = PX(), c = new P.Container(); c.label = 'ilan';
    const s = spr('decor/flyer', 0.5, 0); c.addChild(s); c.sp = s;                  // 320 x 316
    const t = yazi('SHAKE', 62, 0xe8241c, 0x2a0804, { kalin: 6 }); t.position.set(-14, 64); t.rotation = -0.09; c.addChild(t);
    const f = yazi('60×', 58, 0x1a1a1a, 0xfff2a0, { kalin: 6 }); f.position.set(96, 262); f.rotation = -0.12; c.addChild(f); c.fiyat = f;
    c.eventMode = 'static'; c.cursor = 'pointer';
    c.on('pointertap', () => { if (durum.mesgul) return; sfx('ui_click'); if (root.Kabuk && root.Kabuk.son) root.Kabuk.son.ozellik('shake'); });
    k.ilan = c; k.sahne.addChild(c);
  }
  function tahtaKur() {
    const P = PX(), c = new P.Container(); c.label = 'tahta';
    const s = spr('decor/board', 0.5, 0); c.addChild(s); c.sp = s;                  // 380 x 498
    c.yazilar = new P.Container(); c.addChild(c.yazilar);
    k.tahta = c; k.sahne.addChild(c); tahtaYaz();
  }
  // chalk on the board: the picked shelf's pay table (what each outcome pays) and the last rounds
  function tahtaYaz() {
    const c = k.tahta; if (!c) return; const P = PX(), Y = c.yazilar; Y.removeChildren().forEach(x => x.destroy({ children: true }));
    const tebesir = (s, boy, renk, x, y, o) => {
      o = o || {};
      const t = yazi(s, boy, renk || 0xf4f1e6, null, { font: F_TEB, agirlik: '700', ax: o.ax === undefined ? 0 : o.ax });
      t.position.set(x, y); t.rotation = (o.don || 0) * D2R; t.alpha = 0.92;
      const g = yazi(s, boy, 0xffffff, null, { font: F_TEB, agirlik: '700', ax: o.ax === undefined ? 0 : o.ax }); g.position.set(x + 1.2, y - 1); g.rotation = t.rotation; g.alpha = 0.22;
      Y.addChild(t, g); return t;
    };
    const raf = durum.raf, tg = TAGS[raf];
    tebesir(AD[raf], 40, RENK[raf], 0, 70, { ax: 0.5, don: -1.5 });
    const cizgi = new P.Graphics().moveTo(-130, 98).lineTo(130, 95).stroke({ width: 3, color: 0xf4f1e6, alpha: 0.55 }); Y.addChild(cizgi);
    const ikon = (ad, x, y, h, rot) => { const s = spr(ad); s.scale.set(h / s.texture.height); s.position.set(x, y); s.rotation = rot || 0; s.alpha = 0.95; Y.addChild(s); return s; };
    const satir = (y, ad, ic, deger, don) => { if (ic) ic(y); tebesir(ad, 25, 0xf4f1e6, -104, y, { ax: 0, don }); tebesir(deger, 25, 0xfff1a8, 140, y, { ax: 1, don }); };
    satir(128, 'DROP', y => ikon('props/snack_' + raf, -128, y, 30, 0.5), 'TAG', -1);
    satir(166, 'KICK', y => kickIkon(Y, -128, y), '2 × TAG', 0.5);
    satir(204, 'DUMP', y => { ikon('props/snack_' + raf, -134, y, 24, 0.3); ikon('props/snack_' + raf, -122, y + 4, 24, -0.3); }, '3–6 × TAG', -0.5);
    satir(242, 'TICKET', y => ikon('props/ticket', -128, y, 22), 'TAG × 10–50', 0.8);
    tebesir('TAGS ' + fmtX(tg[0]) + ' – ' + fmtX(tg[4]), 22, 0xc8f0ff, 0, 284, { ax: 0.5, don: -0.6 });
    const son = durum.sonlar.slice(-4).map(v => fmtX(v)).join('  ');
    tebesir(son ? 'LAST  ' + son : 'GOOD LUCK!', 20, 0xf4f1e6, 0, 330, { ax: 0.5, don: 0.6 });
    tebesir('NIGHT SHIFT ×1,000+', 21, 0xffa8ff, 0, 372, { ax: 0.5, don: -0.8 });
  }
  // a chalk sneaker: a small kick pictogram drawn with lines
  function kickIkon(Y, x, y) {
    const g = new (PX().Graphics)();
    g.moveTo(x - 14, y + 8).lineTo(x + 10, y + 8).lineTo(x + 14, y + 2).lineTo(x + 2, y - 2).lineTo(x - 4, y - 10).lineTo(x - 14, y - 8).closePath().stroke({ width: 3, color: 0xf4f1e6, alpha: 0.9 });
    g.moveTo(x + 17, y - 6).lineTo(x + 24, y - 10).moveTo(x + 18, y + 1).lineTo(x + 26, y + 1).stroke({ width: 2.4, color: 0xf4f1e6, alpha: 0.8 });
    Y.addChild(g);
  }

  // ===================================================================================================================
  // 4. the girl
  // ===================================================================================================================
  let kiz = null;
  function kizKur() {
    const KT = root.KizTanim; if (!KT || !S.Kukla) return;
    kiz = S.Kukla.olustur(KT.tanim, {});
    kiz.view.label = 'kiz'; k.sahne.addChild(kiz.view);
    const P = PX();
    k.balon = new P.Graphics(); k.balon.alpha = 0; kiz.tak('agiz', k.balon);
    k.kizGolge = spr('yumusak'); k.kizGolge.tint = 0x000000; k.kizGolge.alpha = 0.5; k.sahne.addChildAt(k.kizGolge, 0);
  }
  function kizTepki(ad) { if (!kiz) return Promise.resolve(false); say(SO.sayac.tepki, ad); return kiz.tepki(ad); }
  // gum bubble: grows, wobbles, pops (idle fidget, ambient clock)
  function balon() {
    if (!k.balon || durum.mesgul) return Promise.resolve();
    SO.sayac.yasam++;
    const g = k.balon; g.alpha = 1;
    const ciz = r => { g.clear().circle(r * 0.9, 0, r).fill({ color: 0xff8ccf, alpha: 0.92 }).circle(r * 0.9 - r * 0.35, -r * 0.35, r * 0.25).fill({ color: 0xffffff, alpha: 0.7 }); };
    return TA(1.6, kk => ciz(4 + 54 * S.ease.out(kk) + 2 * Math.sin(kk * 30)), S.ease.lin).then(() => W8(0.25)).then(() => { g.clear(); sfx('gum_pop', { vol: 0.5 }); });
  }

  // ===================================================================================================================
  // 5. layout (fit into the free area)
  // ===================================================================================================================
  function diz() {
    const Y = S.yerlesim; if (!Y || !k.sahne) return;
    const yon = Y.layout === 'port' ? 'port' : 'land'; durum.yon = yon; const L = LAY[yon];
    let f = { x: Y.gorunen.x, y: Y.gorunen.y, w: Y.gorunen.w, h: Y.gorunen.h - (yon === 'port' ? 190 : 112) };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - Y.x) / Y.k, y: (bolge.free.y - Y.y) / Y.k, w: bolge.free.w / Y.k, h: bolge.free.h / Y.k };
    cam.f = f; cam.L = L;
    cam.s = Math.min(f.w / L.W, f.h / L.H);
    cam.ox = f.x + (f.w - L.W * cam.s) / 2; cam.oy = f.y + f.h - L.H * cam.s;
    propKur(L);
    // the machine: bottom edge on the layout's bottom edge
    const ms = L.mak.w / MN.W, mh = MN.H * ms; k.mak.scale.set(ms); k.mak.position.set(L.mak.x, L.H - mh); k.mak.taban = { x: L.mak.x, y: L.H - mh, s: ms };
    k.zeminIsik.position.set(L.mak.x + L.mak.w * 0.4, L.H - 6); k.zeminIsik.scale.set(L.mak.w / 34, 1.2);
    // cards
    const ks = L.kart.w / 300;
    k.cubuk.clear();
    k.kartlar.forEach((c, i) => {
      c.scale.set(ks); c.taban = ks;
      if (L.kart.yon === 'col') c.position.set(L.kart.x + L.kart.w / 2, L.kart.y + i * L.kart.dy); else c.position.set(L.kart.x + L.kart.w / 2 + i * L.kart.dx, L.kart.y);
    });
    if (L.kart.yon === 'col') k.cubuk.moveTo(L.kart.x + L.kart.w / 2, L.kart.y - 30).lineTo(L.kart.x + L.kart.w / 2, L.kart.y + 3 * L.kart.dy + 8).stroke({ width: 5, color: 0x1c2230 }).moveTo(L.kart.x + L.kart.w / 2 - 1, L.kart.y - 30).lineTo(L.kart.x + L.kart.w / 2 - 1, L.kart.y + 3 * L.kart.dy + 8).stroke({ width: 1.6, color: 0x8a96aa });
    else k.cubuk.moveTo(L.kart.x - 6, L.kart.y + 4).lineTo(L.kart.x + 3 * L.kart.dx + L.kart.w + 6, L.kart.y + 4).stroke({ width: 5, color: 0x1c2230 }).moveTo(L.kart.x - 6, L.kart.y + 3).lineTo(L.kart.x + 3 * L.kart.dx + L.kart.w + 6, L.kart.y + 3).stroke({ width: 1.6, color: 0x8a96aa });
    // flyer, board
    k.ilan.scale.set(L.ilan.w / 320); k.ilan.position.set(L.ilan.x + L.ilan.w / 2, L.ilan.y); k.ilan.taban = L.ilan.w / 320;
    k.tahta.scale.set(L.tahta.w / 380); k.tahta.position.set(L.tahta.x + L.tahta.w / 2, L.tahta.y);
    // the girl
    if (kiz) { kiz.boyut(L.kiz.h * 820 / 1360, L.kiz.h); kiz.view.position.set(L.kiz.x, L.H - L.kiz.h / 2); /* the puppet's origin is its box centre: the feet (base) stand on the layout bottom */ k.kizGolge.position.set(L.kiz.x + 10, L.H - 2); k.kizGolge.scale.set(2.6, 0.32); kiz.bak(L.mak.x + L.mak.w * 0.35, L.H - mh * 0.6); }
    // logo
    if (!k.logo) { k.logo = spr('ui/logo', 0, 0); k.logo.alpha = 0; k.sahne.addChild(k.logo); }
    k.logo.scale.set(L.logo.w / k.logo.texture.width); k.logo.position.set(L.logo.x, L.logo.y);
    // draw order: props < cards < board < flyer < machine < girl < logo
    for (const v of [k.kartKap, k.tahta, k.ilan, k.mak, k.kizGolge, kiz && kiz.view, k.logo]) if (v) k.sahne.addChild(v);
    if (k.prop) k.sahne.addChildAt(k.prop, 0);
    // the background cover: the plate fills the whole window (a little wider for the drift)
    const G = Y.gorunen, pl = k.plaka; pl.texture = tex(yon === 'port' ? 'bg/far_port' : 'bg/far_land');
    const ps = Math.max(G.w / pl.texture.width, G.h / pl.texture.height) * 1.05; pl.scale.set(ps); pl.position.set(G.x + G.w / 2, G.y + G.h / 2); pl.taban = { x: pl.x, y: pl.y, s: ps };
    const ufuk = pl.y - pl.height / 2 + pl.height * (yon === 'port' ? 0.33 : 0.56);
    k.ufuk = ufuk; k.zemin = { y0: ufuk + 10, y1: f.y + f.h };
    for (const s of k.serit) { s.position.set(G.x + s.ux * G.w, lerp(ufuk, f.y + f.h, 0.45)); s.scale.set(0.7, (f.y + f.h - ufuk) / 60); }
    // the canopy across the top: only its bottom band shows (tubes)
    const cs = (G.w * 1.06) / k.kanopiSp.texture.width; k.kanopiSp.scale.set(cs); k.kanopi.position.set(G.x + G.w / 2, f.y + (yon === 'port' ? 64 : 70) * cam.s);
    for (const t of k.tupler) { t.g.position.set((t.g.ux - 0.5) * k.kanopiSp.width, -k.kanopiSp.height * 0.17); t.g.scale.set(1.9 * cs * 2, 0.5 * cs * 2); t.c.position.set(t.g.x, t.g.y + 160); t.c.scale.set(3.2, 6); }
    yagmurAlan();
    kameraUygula();
    if (S.MANUAL) S.step(0);
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  // camera: zoom about a layout point on the bottom edge (the machine's foot never leaves the free area)
  function kameraUygula() {
    const s = cam.s * cam.z;
    k.sahne.pivot.set(cam.px, cam.py); k.sahne.scale.set(s);
    k.sahne.position.set(cam.ox + cam.px * cam.s, cam.oy + cam.py * cam.s);
  }

  // ===================================================================================================================
  // 6. rain, ripples, tubes, moths, cars (ambient)
  // ===================================================================================================================
  let damlalar = [];
  function yagmurKur() {
    const P = PX(); k.yagmur = new P.Container(); k.on.addChild(k.yagmur); k.yagmurArka = new P.Container(); k.bg.addChildAt(k.yagmurArka, 2);
    for (let i = 0; i < 150; i++) {
      const yakin = i < 60, s = spr('bant'); s.tint = yakin ? 0xd8ecff : 0xa8c4e8; s.blendMode = 'add'; s.rotation = Math.PI / 2 + 0.16;
      s.width = yakin ? rnd(30, 52) : rnd(16, 26); s.height = yakin ? 2.2 : 1.3; s.a0 = yakin ? rnd(0.22, 0.38) : rnd(0.12, 0.22); s.alpha = s.a0;
      s.hiz = yakin ? rnd(980, 1250) : rnd(520, 700); s.yakin = yakin;
      (yakin ? k.yagmur : k.yagmurArka).addChild(s); damlalar.push(s);
    }
  }
  function yagmurAlan() {
    const G = S.yerlesim.gorunen; k.yAlan = { x0: G.x - 60, x1: G.x + G.w + 60, y0: G.y - 40, alt: cam.f.y + cam.f.h };
    for (const d of damlalar) { d.x = rnd(k.yAlan.x0, k.yAlan.x1); d.y = rnd(k.yAlan.y0, k.yAlan.alt); }
  }
  function halkaEkle(x, y, r1, a) { if (k.halkalar.length > 40) return; k.halkalar.push({ x, y, r: 1, r1: r1 || rnd(6, 14), a: a || 0.4, t: 0, sure: rnd(0.45, 0.8) }); }
  let suSay = 0;
  function ortamAdim(dt) {
    const sn = dt / 1000, t = S.saat.ambient / 1000, A = k.yAlan; if (!A) return;
    // rain: far streaks behind everything, near streaks in front; they fade out above the free area's bottom edge
    for (const d of damlalar) {
      d.y += d.hiz * sn; d.x += d.hiz * 0.16 * sn;
      if (d.y > A.alt || d.x > A.x1) { if (d.yakin && Math.random() < 0.5 && k.zemin) halkaEkle(d.x, rnd(k.zemin.y0 + 40, A.alt - 4)); d.y = A.y0 - rnd(0, 120); d.x = rnd(A.x0 - 120, A.x1); }
      d.alpha = d.a0 * clamp((A.alt - d.y) / 70, 0, 1);
    }
    // ripples on the wet ground (and on the puddles)
    if (k.zemin && (suSay += sn) > 0.05) { suSay = 0; halkaEkle(rnd(A.x0, A.x1), rnd(k.zemin.y0, A.alt - 4), undefined, 0.25); }
    const g = k.halka.clear();
    for (let i = k.halkalar.length - 1; i >= 0; i--) {
      const h = k.halkalar[i]; h.t += sn; const kk = h.t / h.sure; if (kk >= 1) { k.halkalar.splice(i, 1); continue; }
      const r = lerp(1, h.r1, S.ease.out(kk)), sy = 0.32; g.ellipse(h.x, h.y, r, r * sy).stroke({ width: 1.2, color: 0xcfe6ff, alpha: h.a * (1 - kk) });
    }
    // light streaks on the asphalt shimmer
    for (const s of k.serit) s.alpha = 0.06 + 0.05 * Math.sin(t * s.hz * TAU + s.faz) + 0.03 * Math.sin(t * 3.1 + s.faz * 2);
    // tubes: steady hum of light; the old tube stutters now and then
    for (const tb of k.tupler) {
      const g2 = tb.g; g2.sonraki -= sn;
      if (g2.sonraki <= 0) { g2.sonraki = g2.bozuk ? rnd(1.5, 4) : rnd(6, 16); g2.titre = g2.bozuk ? rnd(0.4, 1.1) : rnd(0.08, 0.2); if (g2.bozuk) sfx('tube_tick', { vol: 0.25 }); }
      if (g2.titre > 0) { g2.titre -= sn; g2.parla = Math.random() < 0.5 ? 0.15 : 1; } else g2.parla = 1;
      g2.alpha = 0.5 * g2.parla + 0.04 * Math.sin(t * 7 + g2.ux * 9); tb.c.alpha = 0.07 * g2.parla;
    }
    // moths: loops around the lights, wings flap
    for (const m of k.guveler || []) { const o = m.m; m.x = o.cx + o.r * Math.cos(t * o.hx * TAU + o.faz); m.y = o.cy + o.r * 0.55 * Math.sin(t * o.hy * TAU + o.faz * 1.3); m.scale.y = 0.16 * (0.35 + 0.65 * Math.abs(Math.sin(t * o.kanat))); m.scale.x = 0.16 * (Math.cos(t * o.hx * TAU + o.faz) > 0 ? 1 : -1); }
    if (k.lambaIsik) k.lambaIsik.alpha = 0.5 + 0.06 * Math.sin(t * 2.3);
    // the whole station drifts slowly (parallax: the plate most, the canopy less; the stage does not drift)
    const dx = Math.sin(t * TAU / 16), dy = Math.sin(t * TAU / 23);
    if (k.plaka.taban) { k.plaka.x = k.plaka.taban.x + dx * 14; k.plaka.y = k.plaka.taban.y + dy * 6; k.plaka.scale.set(k.plaka.taban.s * (1 + 0.012 * Math.sin(t * TAU / 19))); }
    k.kanopi.pivot.x = -dx * 7;
    // glass reflection: a slow sweep every ~7 s
    const yk = (t % 7.5) / 7.5; k.yansima.position.set(WX0 - 200 + yk * (WW + 500), WY0 + WH / 2); k.yansima2.position.set(k.yansima.x + 90, k.yansima.y + 30);
    for (const d of k.camDamla) { d.y += d.hz * sn; if (d.y > WY0 + WH) { d.y = WY0; d.x = WX0 + rnd(0, WW); } }
    // machine life: the back light breathes, the LED face, the cards sway on their hooks, the flyer flutters
    k.icIsik.alpha = 0.2 + 0.04 * Math.sin(t * 1.7);
    k.kutuIsik.alpha = (k.kutuSon || 0.45) + 0.08 * Math.sin(t * 2.2) - (Math.random() < 0.01 ? 0.25 : 0);
    k.zeminIsik.alpha = 0.22 + 0.05 * Math.sin(t * 1.3) + (k.zeminFlas || 0);
    for (const c of k.kartlar) { c.rotation = (c.sec ? 0.03 : 0.022) * Math.sin(t * 1.3 + c.faz); const hd = c.taban * (c.sec ? 1.08 : 1); c.scale.set(hd); }
    k.ilan.rotation = 0.02 * Math.sin(t * 1.9) + 0.012 * Math.sin(t * 5.3); k.ilan.scale.set(k.ilan.taban * (1 + 0.025 * Math.sin(t * 2.6)));
    ledCiz(sn, t);
    if (!durum.mesgul) for (const r of RAFLAR) for (const sl of slotlar[r]) if (sl.on && !sl.asili && Math.random() < 0.0015) sl.titre = 0.25;      // compressor buzz
  }

  // the LED face on the green screen: eyes and mouth from dots (idle / look / worry / happy / sad / shock)
  function ledYuz(y) { k.ledDurum.yuz = y; k.ledDurum.t = 0; }
  function ledCiz(sn, t) {
    const L = k.ledDurum, g = k.led.clear(); L.t += sn;
    const cx = (MN.led[0] + MN.led[2]) / 2, cy = (MN.led[1] + MN.led[3]) / 2, C = 0x9bff8a;
    L.sonraki -= sn; if (L.sonraki <= 0) { L.sonraki = rnd(2.5, 5); L.kirp = 0.14; }
    if (L.kirp > 0) L.kirp -= sn;
    const bak = clamp(L.bak || 0, -1, 1) * 8, y = L.yuz;
    const goz = (x, yy, w, h) => g.roundRect(x - w / 2, yy - h / 2, w, h, Math.min(w, h) / 2).fill(C);
    if (y === 'happy') { for (const s of [-1, 1]) g.moveTo(cx + s * 22 - 9, cy - 8).lineTo(cx + s * 22, cy - 17).lineTo(cx + s * 22 + 9, cy - 8).stroke({ width: 5, color: C, cap: 'round', join: 'round' }); g.arc(cx, cy + 6, 16, 0.15, Math.PI - 0.15).stroke({ width: 5, color: C, cap: 'round' }); }
    else if (y === 'sad') { for (const s of [-1, 1]) { goz(cx + s * 22, cy - 8, 12, 6); g.moveTo(cx + s * 22 - 9, cy - 20 + s * -3).lineTo(cx + s * 22 + 9, cy - 20 + s * 3).stroke({ width: 3, color: C }); } g.arc(cx, cy + 22, 12, Math.PI + 0.3, TAU - 0.3).stroke({ width: 5, color: C, cap: 'round' }); }
    else if (y === 'shock') { for (const s of [-1, 1]) g.circle(cx + s * 22, cy - 10, 11 + Math.sin(L.t * 20)).stroke({ width: 4, color: C }); g.circle(cx, cy + 16, 7).stroke({ width: 4, color: C }); }
    else if (y === 'worry') { const j = Math.sin(L.t * 30) * 1.5; for (const s of [-1, 1]) { goz(cx + s * 22 + bak, cy - 8 + j, 10, 16); g.moveTo(cx + s * 22 - 9, cy - 24 + s * 3).lineTo(cx + s * 22 + 9, cy - 24 - s * 3).stroke({ width: 3, color: C }); }
      g.moveTo(cx - 14, cy + 16); for (let i = 1; i <= 6; i++) g.lineTo(cx - 14 + i * 28 / 6, cy + 16 + (i % 2 ? -3 : 3)); g.stroke({ width: 3.5, color: C, join: 'round' }); }
    else { const h = L.kirp > 0 ? 3 : 18; for (const s of [-1, 1]) goz(cx + s * 22 + bak, cy - 8, 12, h); g.moveTo(cx - 10, cy + 16).lineTo(cx + 10, cy + 16).stroke({ width: 4, color: C, cap: 'round' }); }
    k.ledIsik.alpha = 0.3 + 0.06 * Math.sin(t * 3);
  }

  function yasamKur() {
    S.Efekt.ortam.yasam({ aralik: [3, 7], ilk: 2.5, olaylar: [
      { agirlik: 3, yap: () => araba() },
      { agirlik: 2, yap: () => balon() },
      { agirlik: 1, yap: () => guveUcus() },
      { agirlik: 1, yap: () => { SO.sayac.yasam++; const t = k.tupler[Math.floor(rnd(0, 6))].g; t.titre = 0.5; sfx('tube_tick', { vol: 0.3 }); } },
    ] });
  }
  // a car passes on the far road: two headlights cross the horizon, a broad light sweeps the station and the wet ground
  function araba() {
    SO.sayac.araba++; SO.sayac.yasam++;
    const G = S.yerlesim.gorunen, P = PX(), c = new P.Container(), yon = Math.random() < 0.5 ? 1 : -1;
    const f1 = spr('yumusak'), f2 = spr('yumusak'), kirmizi = spr('yumusak');
    for (const f of [f1, f2]) { f.tint = 0xfff6d0; f.blendMode = 'add'; f.scale.set(0.7, 0.4); }
    kirmizi.tint = 0xff3020; kirmizi.blendMode = 'add'; kirmizi.scale.set(0.45, 0.25);
    f2.x = 16 * yon; kirmizi.x = -60 * yon;
    const huzme = spr('yumusak'); huzme.tint = 0xfff0c0; huzme.blendMode = 'add'; huzme.alpha = 0; huzme.scale.set(14, 9);
    const yans = spr('yumusak'); yans.tint = 0xfff0c0; yans.blendMode = 'add'; yans.alpha = 0; yans.scale.set(1.2, 7);
    c.addChild(f1, f2, kirmizi); k.uzak.addChild(c, huzme, yans);
    const y = (k.ufuk || G.y + G.h * 0.5) - 6, x0 = yon > 0 ? G.x - 80 : G.x + G.w + 80, x1 = yon > 0 ? G.x + G.w + 80 : G.x - 80;
    sfx('car_pass', { vol: 0.45 });
    return TA(rnd(4.5, 6.5), kk => {
      const x = lerp(x0, x1, kk); c.position.set(x, y);
      const a = Math.sin(Math.PI * kk); huzme.position.set(x, y + 40); huzme.alpha = 0.06 * a; yans.position.set(x, lerp(y, cam.f.y + cam.f.h, 0.5)); yans.alpha = 0.1 * a;
    }, S.ease.lin).then(() => { c.destroy({ children: true }); huzme.destroy(); yans.destroy(); });
  }
  function guveUcus() {
    SO.sayac.yasam++;
    const m = (k.guveler || [])[Math.floor(rnd(0, (k.guveler || []).length))]; if (!m) return;
    const r0 = m.m.r; return TA(1.2, kk => { m.m.r = r0 * (1 + 0.8 * Math.sin(Math.PI * kk)); }).then(() => { m.m.r = r0; });
  }

  // taps on the stage: a shelf row behind the glass picks that shelf (idle only)
  function girisDinle() {
    k.mak.on('pointertap', e => {
      if (durum.mesgul) return;
      const p = k.mak.toLocal(e.global); if (p.x < WX0 || p.x > WX0 + WW || p.y < WY0 || p.y > WY0 + WH) return;
      rafSecTik(RAFLAR[clamp(Math.floor((p.y - WY0) / ROWH), 0, 3)]);
    });
  }
  function rafSecTik(raf) {
    if (durum.mesgul || raf === durum.raf) return;
    SO.sayac.secim++; sfx('ui_select'); rafGoster(raf);
    const sl = slotlar[raf]; for (const s of sl) s.titre = 0.3;
    if (SO.secimDinle) SO.secimDinle(raf);
  }

  // ===================================================================================================================
  // 7. game clock: spirals, front snacks, camera
  // ===================================================================================================================
  function oyunAdim(dt) {
    const sn = dt / 1000;
    for (const r of RAFLAR) for (const sl of slotlar[r]) {
      if (sl.hiz) { sl.donus += sl.hiz * sn; telCiz(sl); }
      if (sl.titre > 0) { sl.titre -= sn; sl.durus.sars = sl.titre > 0 ? 2.2 : 0; onPoz(sl); }
    }
    // camera eases toward its target
    const kz = 1 - Math.pow(0.02, sn);
    cam.z = lerp(cam.z, cam.hedefZ, kz); cam.px = lerp(cam.px, cam.hedefPx, kz);
    kameraUygula();
  }
  function kamera(z, px) { cam.hedefZ = z; if (px !== undefined) cam.hedefPx = px; else cam.hedefPx = cam.L ? cam.L.W / 2 : 640; cam.py = cam.L ? cam.L.H : 608; }
  // layout x of a slot (for the camera)
  const slotX = sl => k.mak.taban.x + sl.cx * k.mak.taban.s;

  // ===================================================================================================================
  // 8. the round
  // ===================================================================================================================
  let sayi = null;
  function sayiKur() {
    sayi = S.Efekt.sayi(S.Efekt.sayiAtlas(RAKAM, tex('rakam')), { yukseklik: 64, hizala: 0.5, bicim: v => fmtX(v) });
    sayi.kur(0); sayi.view.visible = false; k.mak.addChild(sayi.view);
    sayi.view.position.set(WX0 + WW / 2, MN.tray[1] - 26);
    sayi.alt = spr('yumusak'); sayi.alt.tint = 0x050812; sayi.alt.alpha = 0; sayi.alt.scale.set(5, 1.4); sayi.alt.position.copyFrom(sayi.view.position); k.mak.addChildAt(sayi.alt, k.mak.getChildIndex(sayi.view));
    sayi.ek = 1;
  }
  // the running total changes in book order: coins play side by side, so a later total may be ready first; the gate of a
  // total opens only after the total before it in the book was shown
  const xSira = ev => { const out = []; let x = 0; for (const e of ev) if (typeof e.x === 'number' && e.x !== x) { out.push(e.x); x = e.x; } return out; };
  function kapi(v) { const g = st.kapilar; if (!g.has(v)) { let ac; const pr = new Promise(r => { ac = r; }); g.set(v, { pr, ac, kayit: false }); } return g.get(v); }
  function sirala(p, v) {
    const i = st.xler.indexOf(v), once = i > 0 ? kapi(st.xler[i - 1]).pr : Promise.resolve(), g = kapi(v); g.kayit = true;
    const is = Promise.all([once, p]).then(async () => {
      if (!sayi.view.visible) { sayi.view.visible = true; sayi.alt.alpha = 0.55; }
      T(0.3, kk => { sayi.view.scale.set(1 + 0.35 * Math.sin(Math.PI * kk)); }).then(() => sayi.view.scale.set(1));
      await sayi.say(sayi.deger || 0, v, { sure: 0.25, sonZiplama: true }); sayi.kur(v);
      st.toplam = v; st.hooks.win({ total: v });
    }).catch(e => console.error(e)).then(() => g.ac());
    st.bekleyen.push(is); return is;
  }
  // round end: a total no stage event showed lets the chain through; then wait until the last total is on the number
  async function siraBitir() {
    st.xler.forEach((v, i) => { const g = kapi(v); if (!g.kayit) (i > 0 ? kapi(st.xler[i - 1]).pr : Promise.resolve()).then(() => g.ac()); });
    if (st.xler.length) await kapi(st.xler[st.xler.length - 1]).pr;
  }

  // a stamp over the tray ('×1.5', '4 × ×1.5'): pops, holds, sinks into the number
  async function damga(metin, renk, buyuk) {
    SO.sayac.damga++;
    const P = PX(), c = new P.Container(); const t = yazi(metin, buyuk ? 86 : 54, renk || 0xffe14a, 0x2a1208, { kalin: buyuk ? 12 : 9 }); t.skew.x = -0.1; c.addChild(t);
    const p0 = { x: WX0 + WW / 2, y: MN.tray[1] - 80 }; c.position.set(p0.x, p0.y); c.scale.set(0.2); k.mak.addChild(c); sfx('stamp');
    await T(0.16, kk => { c.scale.set(lerp(0.2, 1, S.ease.back(kk))); c.rotation = (1 - kk) * -0.3; });
    await W8(buyuk ? 0.7 : 0.18);
    await T(0.18, kk => { c.y = lerp(p0.y, MN.tray[1] - 26, kk); c.alpha = 1 - kk * 0.8; c.scale.set(1 - 0.5 * kk); });
    c.destroy({ children: true });
  }
  // a big title over the stage (NIGHT SHIFT, GOLDEN TICKET, MAX WIN), in screen space
  async function baslik(metin, alt, renk, sure) {
    const P = PX(), c = new P.Container(), f = cam.f;
    const t = yazi(metin, 96, renk || 0xffe14a, 0x2a0a3a, { kalin: 14, aralik: 2 }); c.addChild(t);
    if (alt) { const a = yazi(alt, 72, 0xffffff, 0x2a0a3a, { kalin: 12 }); a.y = 92; c.addChild(a); }
    const kk0 = Math.min(1, f.w * 0.86 / c.width); c.position.set(f.x + f.w / 2, f.y + f.h * 0.36); c.scale.set(0.1); k.ust.addChild(c);
    const isin = S.Efekt.isinlar(c.x, c.y, { adet: 16, yaricap: f.w * 0.5, renk: renk || 0xffe14a, alfa: 0.3, katman: S.katman.efekt });
    await T(0.3, kk => { c.scale.set(kk0 * lerp(0.1, 1, S.ease.back(kk))); });
    await W8(sure || 1.2);
    await T(0.25, kk => { c.alpha = 1 - kk; });
    try { isin.kapat ? isin.kapat(0.3) : isin.durdur && isin.durdur(); } catch (e) { /* gone */ }
    c.destroy({ children: true });
  }

  // ---- timeline per coin (game/proto.html timeline(), k = 1: turbo is the clock's speed) ----
  const STAGGER = 0.45;
  function plan(round) {
    const ev = round.events || [], R = vr((round.id || 1) * 7919 + ev.length), coins = [];
    for (const key of ev.filter(e => e.type === 'key')) {
      const mine = ev.filter(e => e.c === key.c && e.type !== 'key');
      const kinds = mine.map(e => e.type);
      const o = { c: key.c, slot: key.slot, shelf: key.shelf, tag: key.tag, code: key.code, ev: mine };
      o.kind = kinds.includes('nightShift') ? 'night' : kinds.includes('kick') ? 'kick' : kinds.includes('dump') ? 'dump' : kinds.includes('ticket') ? 'ticket' : kinds.includes('drop') ? 'drop' : 'stuck';
      o.hang = o.kind === 'stuck' || o.kind === 'kick' || o.kind === 'night';
      o.t0 = key.c * STAGGER; o.tTurn = o.t0 + 0.28; o.tEdge = o.tTurn + 0.85;
      o.teeter = o.hang ? 0.55 + 0.45 * R() : 0.35 + 0.7 * R();
      o.peak = o.hang ? 34 + 16 * R() : 26 + 22 * R();
      // the look of this coin: from the round id and the coin, never from the outcome (honest: any look can stick or fall)
      const h = vr(((round.id || 1) * 131 + key.c * 977 + key.slot * 31) >>> 0);
      o.stil = ['sway', 'jitter', 'slide', 'pause'][Math.floor(h() * 4)];
      o.dusus = ['tumble', 'flip', 'bounce', 'slide'][Math.floor(h() * 4)];
      o.yon = h() < 0.5 ? -1 : 1;
      coins.push(o);
    }
    return coins;
  }

  // the coin goes in: from the girl's hand into the slot, the key code lights
  async function paraAt(o) {
    if (kiz) kizTepki('toss');
    await W8(0.12);
    const P = PX(), m = k.mak, s = spr('props/coin'); s.scale.set(0.3); m.addChild(s);
    let from = { x: MN.slot[0] - 260, y: MN.slot[1] - 60 };
    if (kiz) { try { const n = kiz.nokta('elR', 0, 0), g = kiz.view.toGlobal(n), l = m.toLocal(g); from = { x: l.x, y: l.y }; } catch (e) { /* stays */ } }
    const to = { x: MN.slot[0], y: MN.slot[1] - 6 };
    await T(0.26, kk => { s.x = lerp(from.x, to.x, kk); s.y = lerp(from.y, to.y, kk) - 120 * Math.sin(Math.PI * kk); s.scale.set(0.3, 0.3 * Math.abs(Math.cos(kk * 9))); }, S.ease.lin);
    sfx('coin_in'); s.destroy();
    if (k.paralar.children.length) { const c = k.paralar.children[k.paralar.children.length - 1]; c.visible = false; }
  }
  function tusYak(code) {
    const L = 'ABCD'.indexOf(code[0]), d = +code[1];
    const ids = [L, 3 + (d - 1) % 9]; sfx('key_beep');
    for (const i of ids) { const g = k.tus[clamp(i, 0, 11)]; T(0.35, kk => { g.alpha = 0.9 * (1 - kk); }); }
    k.kod.text = code; T(0.3, kk => { k.kod.scale.set(1 + 0.25 * Math.sin(Math.PI * kk)); k.kodIsik.alpha = 0.25 + 0.5 * Math.sin(Math.PI * kk); });
  }

  // ---- the teeter: four characters (look only); returns when the snack is at its biggest lean, ready to go one way or the other
  async function sallan(sl, o) {
    say(SO.sayac.sallanma, o.stil);
    const d = sl.durus, sure = o.teeter, tepe = o.peak, yon = o.yon;
    sfx('teeter_creak', { vol: 0.7 });
    if (o.stil === 'sway') await T(sure, (kk, raw) => { const r = raw === undefined ? kk : raw; d.egim = tepe * S.ease.sine(r) * (0.75 + 0.25 * Math.sin(r * TAU * 2)); d.don = yon * 9 * Math.sin(r * TAU * sure / 0.5) * (1 - 0.3 * r); onPoz(sl); }, S.ease.lin);
    else if (o.stil === 'jitter') await T(sure, (kk, raw) => { const r = raw === undefined ? kk : raw; d.egim = tepe * Math.min(1, Math.floor(r * 5 + 1) / 5) * (0.92 + 0.08 * Math.sin(r * 90)); d.don = 3.5 * Math.sin(r * 140) * yon; onPoz(sl); }, S.ease.lin);
    else if (o.stil === 'slide') await T(sure, (kk, raw) => { const r = raw === undefined ? kk : raw; d.egim = tepe * S.ease.out(r); d.dx = yon * 12 * Math.sin(r * Math.PI * 1.5); d.don = d.dx * 0.7; onPoz(sl); }, S.ease.lin);
    else { const a = sure * 0.45; await T(a, kk => { d.egim = tepe * 0.92 * S.ease.out(kk); d.don = yon * 4 * kk; onPoz(sl); }); await T(sure - a, (kk, raw) => { const r = raw === undefined ? kk : raw; d.egim = tepe * (0.92 + 0.08 * r); d.don = yon * 4 + 0.8 * Math.sin(r * 40); onPoz(sl); }, S.ease.lin); }
  }
  // it stays: springs back from the biggest lean and hangs over the lip at 22 deg (the near miss stays visible)
  async function asil(sl) {
    const d = sl.durus, e0 = d.egim, r0 = d.don, x0 = d.dx; sl.asili = true; sfx('stuck_sigh', { vol: 0.8 });
    await T(0.35, (kk, raw) => { const r = raw === undefined ? kk : raw; const s = Math.exp(-5 * r) * Math.cos(r * 14); d.egim = 22 + (e0 - 22) * s; d.don = lerp(r0, r0 > 0 ? 6 : -6, r); d.dx = x0 * (1 - r); onPoz(sl); }, S.ease.lin);
  }
  // it falls: four fall styles; the snack goes down in front of the lower shelves to the window's bottom, then lands in the tray
  async function dus(sl, o, ikinci) {
    const raf = sl.raf, r = RAFLAR.indexOf(raf), p = sl.on; if (!p || p.destroyed) return;
    const stil = ikinci ? 'tumble' : o.dusus; if (!ikinci) say(SO.sayac.dusus, stil);
    // the snack leaves the shelf: it becomes a falling sprite in k.dusen
    const g = p.getGlobalPosition ? null : null; void g;
    const fx = sl.cx + sl.durus.dx, fy = sl.yb + 16;
    k.dusen.addChild(p); p.anchor.set(0.5, 0.5); p.position.set(fx, fy - SNACKH * 0.5); p.tint = 0xffffff;
    sl.on = null; sl.paketler.shift(); sl.dolu = Math.max(0, sl.dolu - 1);
    const yBot = WY0 + WH + 40, mesafe = yBot - p.y, sure = 0.26 + 0.05 * (3 - r) + (stil === 'bounce' && r < 3 ? 0.12 : 0);
    const x0 = p.x, rot0 = p.rotation, sx0 = p.scale.x, sy0 = p.scale.y, yon = o.yon || 1;
    if (stil === 'bounce' && r < 3) {
      const yLip = WY0 + (r + 2) * ROWH - 4 - LIPH - 10;
      await T(sure * 0.45, kk => { p.y = lerp(fy - SNACKH * 0.5, yLip, kk * kk); p.rotation = rot0 + yon * 1.2 * kk; }, S.ease.lin);
      sfx('lip_clack', { vol: 0.5 });
      const y1 = p.y; await T(sure * 0.2, kk => { p.y = y1 - 18 * Math.sin(Math.PI * kk); p.x = x0 + yon * 16 * kk; p.rotation += yon * 0.08; }, S.ease.lin);
      const y2 = p.y, x2 = p.x; await T(sure * 0.45, kk => { p.y = lerp(y2, yBot, kk * kk); p.x = x2 + yon * 8 * kk; p.rotation += yon * 0.12; }, S.ease.lin);
    } else {
      await T(sure, kk => {
        const q = kk * kk; p.y = lerp(fy - SNACKH * 0.5, fy - SNACKH * 0.5 + mesafe, q);
        if (stil === 'tumble') { p.rotation = rot0 + yon * 3.2 * kk; p.x = x0 + yon * 10 * kk; }
        else if (stil === 'flip') { p.scale.y = sy0 * Math.cos(kk * TAU * 1.25); p.x = x0; }
        else if (stil === 'slide') { p.x = x0 + yon * 26 * S.ease.out(kk); p.rotation = rot0 + yon * (Math.PI / 2) * S.ease.out(kk); }
        else p.rotation = rot0 + yon * 1.6 * kk;
      }, S.ease.lin);
    }
    p.destroy();
    tepsiyeKon(raf, yon);
  }
  // the snack lands in the tray: it pops big (x1.7) and settles; the pile is look only (old ones fade out)
  function tepsiyeKon(raf, yon) {
    const s = spr('props/snack_' + raf), b = SNACKH / s.texture.height;
    const x = rnd(MN.tray[0] + 50, MN.tray[2] - 50), yS = MN.tray[3] - 22 - Math.min(16, k.yigin.length * 1.5);
    s.rotation = (Math.PI / 2) * (yon || 1) * rnd(0.75, 1.05); s.position.set(x, MN.tray[1] - 20); k.tepsi.addChild(s); k.yigin.push(s);
    sfx('drop_thunk', { vol: 0.9 });
    T(0.12, kk => { s.y = lerp(MN.tray[1] - 20, yS, kk * kk); }, S.ease.lin)
      .then(() => T(0.26, kk => { s.scale.set(b * lerp(1.7, 1, S.ease.back(kk))); }))
      .then(() => { s.scale.set(b); });
    s.scale.set(b * 1.2);
    while (k.yigin.length > 16) { const o = k.yigin.shift(); TA(0.4, kk => { o.alpha = 1 - kk; }).then(() => o.destroy()); }
    k.zeminFlas = 0.2; TA(0.5, kk => { k.zeminFlas = 0.2 * (1 - kk); });
  }
  // the spiral turns: the next snack moves up to the front (after a fall)
  async function ilerle(sl, sure) {
    sl.hiz = 9; sfx('motor_spin', { vol: 0.5 });
    const c = k.raflar[sl.raf];
    const kalan = sl.paketler.filter(Boolean);
    await T(sure || 0.3, kk => { kalan.forEach((p, j) => { const a = ARKA[j + 1], b = ARKA[j]; p.scale.set(p.taban * lerp(a.s, b.s, kk)); p.y = sl.yb + lerp(a.y, b.y, kk); }); });
    sl.hiz = 0;
    for (let j = kalan.length - 1; j >= 0; j--) if (kalan[j].destroyed) kalan.splice(j, 1);   /* a new round rebuilt the shelf meanwhile */
    kalan.forEach((p, j) => { p.tint = ARKA[j].t; if (j === 0) c.orta.addChild(p); });   /* addChild takes it off its old parent */
    sl.paketler = kalan; sl.on = kalan[0] || null; sl.durus = { ileri: 0, egim: 0, don: 0, dx: 0, sars: 0 }; sl.asili = false;
    if (sl.dolu > 0 && kalan.length < 3) { const p = spr('props/snack_' + sl.raf, 0.5, 1), a = ARKA[kalan.length]; p.taban = SNACKH / p.texture.height; p.scale.set(p.taban * a.s); p.position.set(sl.cx, sl.yb + a.y); p.tint = a.t; p.alpha = 0; c.arka.addChildAt(p, 0); sl.paketler.push(p); T(0.25, kk => { p.alpha = kk; }); }
  }
  // the kick: she steps in and kicks the side (KICK_HIT), the machine rocks, the glass rattles, the roof box teeters
  let tekmeKilit = Promise.resolve();
  function tekme(o, kutuDus) {
    const KT = root.KizTanim, run = async () => {
      SO.sayac.tekme++;
      if (kiz) kiz.oyna('kick', { gecis: 0.08 });
      await W8(KT.KICK_HIT);
      vurus(kutuDus ? 'fall' : 'wobble', 1);
    };
    const p = tekmeKilit.then(run); tekmeKilit = p.then(() => W8(0.2)).catch(() => {}); return p;
  }
  function vurus(kutu, guc) {
    sfx('kick_hit'); W8(0.04).then(() => sfx('glass_rattle', { vol: 0.8 }));
    S.Efekt.sarsinti(10 * guc, 0.4, { hedef: k.sahne });
    const m = k.mak, x0 = m.taban.x;
    T(0.45, (kk, raw) => { const r = raw === undefined ? kk : raw; m.x = x0 + 9 * guc * Math.exp(-6 * r) * Math.sin(r * 40); m.rotation = 0.012 * guc * Math.exp(-6 * r) * Math.sin(r * 34); }, S.ease.lin).then(() => { m.x = x0; m.rotation = 0; });
    for (const r of RAFLAR) for (const sl of slotlar[r]) sl.titre = Math.max(sl.titre || 0, 0.35);
    S.Efekt.patlat('toz', m.x + 10, m.y + m.height * 0.75, { adet: 8, renk: [0xc8d0e0, 0x8a94a8], hiz: [40, 120], yon: -150, yayilim: 60, katman: S.katman.efekt });
    if (kutu === 'wobble') kutuSallan(0.7);
  }
  // the roof box: rocks on one corner and settles (wobble) — or tips over and falls behind the machine (fall)
  function kutuSallan(sure, buyuk) {
    sfx('box_wobble'); const b = k.kutu, A = buyuk ? 14 : 9;
    return T(sure, (kk, raw) => { const r = raw === undefined ? kk : raw; b.rotation = A * D2R * Math.exp(-4 * r) * Math.sin(r * TAU * 2.4); b.x = k.kutuYer.x + 4 * Math.exp(-4 * r) * Math.sin(r * TAU * 2.4); }, S.ease.lin).then(() => { b.rotation = 0; b.x = k.kutuYer.x; });
  }
  async function kutuDus() {
    const b = k.kutu; sfx('box_wobble'); say(SO.sayac, 'kutuDus');
    await T(0.5, (kk, raw) => { const r = raw === undefined ? kk : raw; b.rotation = (16 * Math.sin(r * TAU * 1.5) * (1 - r) + 22 * r) * D2R; b.x = k.kutuYer.x + 30 * r; }, S.ease.lin);
    sfx('night_alarm');
    await T(0.45, kk => { b.rotation = lerp(22, 80, kk) * D2R; b.x = k.kutuYer.x + lerp(30, 250, kk); b.y = k.kutuYer.y + 420 * kk * kk; b.alpha = 1 - Math.max(0, kk - 0.6) * 2.5; }, S.ease.lin);
    sfx('box_crash'); S.Efekt.sarsinti(14, 0.5, { hedef: k.sahne });
  }
  function kutuGeri() { const b = k.kutu; b.rotation = 0; b.position.set(k.kutuYer.x, k.kutuYer.y); b.alpha = 1; }
  // NIGHT SHIFT: the lights stutter, every spiral empties at once, a mountain of snacks in the tray
  async function geceVardiyasi(e) {
    SO.sayac.gece++;
    ledYuz('shock'); if (kiz) kizTepki('wow');
    const flas = TA(1.2, kk => { const on = Math.floor(kk * 12) % 2 === 0; k.icIsik.alpha = on ? 0.6 : 0.02; for (const tb of k.tupler) tb.g.parla = on ? 1 : 0.1; });
    sfx('snack_rain');
    const hepsi = []; RAFLAR.forEach(r => slotlar[r].forEach(sl => { sl.hiz = 14; hepsi.push(sl); }));
    const isler = [];
    for (let tur = 0; tur < 3; tur++) for (const sl of hepsi) {
      if (!sl.on) { const kalan = sl.paketler.filter(p => p && !p.destroyed); if (!kalan.length) continue; sl.paketler = kalan; sl.on = kalan[0]; k.raflar[sl.raf].orta.addChild(sl.on); sl.durus = { ileri: 0, egim: 0, don: 0, dx: 0, sars: 0 }; }
      const o = { yon: Math.random() < 0.5 ? -1 : 1, dusus: 'tumble' };
      isler.push(W8(tur * 0.35 + rnd(0, 0.3)).then(() => dus(sl, o, true)));
    }
    await Promise.all(isler); await flas;
    hepsi.forEach(sl => { sl.hiz = 0; sl.dolu = 0; });
    sirala(baslik('NIGHT SHIFT', fmtX(e.pay), 0xff7af0, 1.3), e.x);
  }
  // a golden ticket springs out of the tray
  async function bilet(o, e) {
    SO.sayac.bilet++;
    const s = spr('props/ticket'), b = 110 / s.texture.width; s.scale.set(b * 0.2); s.position.set(WX0 + WW / 2, MN.tray[1] + 40); k.mak.addChild(s);
    sfx('ticket_chime'); ledYuz('shock'); if (kiz) kizTepki('wow');
    const g = k.mak.toGlobal({ x: s.x, y: s.y - 140 }), gl = S.katman.efekt.toLocal(g);
    const isin = S.Efekt.isinlar(gl.x, gl.y, { adet: 14, yaricap: 260, renk: 0xffd23a, alfa: 0.35, katman: S.katman.efekt });
    await T(0.4, kk => { s.y = MN.tray[1] + 40 - 180 * S.ease.out(kk); s.scale.set(b * lerp(0.2, 1.4, S.ease.back(kk))); s.rotation = 0.3 * Math.sin(kk * 9); });
    await damga('GOLDEN TICKET ×' + e.g, 0xffd23a, true);
    try { isin.kapat ? isin.kapat(0.3) : isin.durdur && isin.durdur(); } catch (er) { /* gone */ }
    T(0.25, kk => { s.alpha = 1 - kk; }).then(() => s.destroy());
  }

  // one coin's story (runs in parallel with the other coins, staggered)
  async function paraOyna(o) {
    const sl = slotlar[o.shelf][o.slot];
    await W8(o.t0);
    // reset a snack that hung there from an earlier coin of this round (the spiral turns it forward again)
    if (!sl.on) await ilerle(sl, 0.2);
    tusYak(o.code);
    await W8(0.28);
    // the spiral turns, the snack slides to the edge and grows; the camera moves in (one coin) / toward the shelf (more coins)
    sl.hiz = 7; sfx('motor_spin');
    sl.etiketIsik.alpha = 0; T(0.5, kk => { sl.etiketIsik.alpha = 0.8 * kk; });
    if (st.coins === 1) kamera(1.1, slotX(sl));
    if (o.c === 0) { ledYuz('worry'); if (kiz) kiz.tepki('watch'); }
    k.ledDurum.bak = (o.slot - 2) / 2;
    await T(0.85, kk => { sl.durus.ileri = S.ease.inOut(kk); onPoz(sl); });
    sl.hiz = 0;
    await sallan(sl, o);
    if (!o.hang) {
      // DROP / DUMP / TICKET: it falls
      const ev = o.ev.find(e => e.type === 'drop' || e.type === 'dump' || e.type === 'ticket');
      const n = ev.type === 'dump' ? ev.n : 1;
      const dusler = [dus(sl, o)];
      for (let i = 1; i < n; i++) dusler.push(W8(0.16 * i).then(async () => { await ilerle(sl, 0.12); return dus(sl, { yon: (i % 2 ? -1 : 1) * o.yon, dusus: 'tumble' }, true); }));
      if (ev.type === 'dump') sfx('dump_run');
      await Promise.all(dusler);
      ledYuz('happy');
      const x = ev.win / 100;
      if (kiz) kizTepki(ev.type === 'ticket' || x >= 10 ? 'joy' : 'yay');
      let p;
      if (ev.type === 'ticket') p = bilet(o, ev);
      else p = damga(n > 1 ? n + ' × ' + fmtX(o.tag) : fmtX(o.tag), RENK[o.shelf]);
      sirala(p, ev.x);
      await p;
      sl.etiketIsik.alpha = 0;
      ilerle(sl, 0.3);
    } else {
      // STUCK: it springs back and hangs (the near miss stays in view)
      await asil(sl);
      ledYuz('sad'); sl.etiketIsik.alpha = 0;
      const kick = o.ev.find(e => e.type === 'kick');
      if (!kick) { if (kiz) kiz.birak(); if (kiz) kizTepki('wince'); return; }
      if (kiz) kizTepki('wince');
      await W8(0.12);
      // KICK: the sneaker hits; the hanging snack AND the one behind it fall
      await tekme(o, kick.box === 'fall');
      sl.asili = false;
      const d1 = dus(sl, o, false);
      const d2 = W8(0.16).then(async () => { await ilerle(sl, 0.12); return dus(sl, { yon: -o.yon, dusus: 'tumble' }, true); });
      const kutuP = kick.box === 'fall' ? kutuDus() : null;
      await Promise.all([d1, d2]);
      ledYuz('happy'); if (kiz) kizTepki('joy');
      const p = damga('2 × ' + fmtX(o.tag), RENK[o.shelf]);
      sirala(p, kick.x); await p;
      const gece = o.ev.find(e => e.type === 'nightShift');
      if (gece) { if (kutuP) await kutuP; await geceVardiyasi(gece); }
      else ilerle(sl, 0.3);
    }
  }

  // SHAKE THE MACHINE: kick, shoulder, kick; all 20 front snacks teeter at once; the falling ones drop shelf by shelf
  async function sallaOyna(round) {
    const ev = round.events, KT = root.KizTanim;
    durum.ozel = 'shake';
    st.hooks.ozelTur({ kind: 'shake', ad: 'Shake The Machine' });
    sfx('shake_rumble'); kamera(1.04);
    const hepsi = []; RAFLAR.forEach(r => slotlar[r].forEach(sl => hepsi.push(sl)));
    for (const sl of hepsi) if (!sl.on) ilerle(sl, 0.2);
    const vuruslar = [['kick', KT.KICK_HIT, 0.5], ['shove', KT.SHOVE_HIT, 1.4], ['kick', KT.KICK_HIT, 2.3]];
    let t = 0;
    for (const [ad, hit, an] of vuruslar) {
      await W8(Math.max(0, an - hit - t)); t = an - hit;
      if (kiz) kiz.oyna(ad, { gecis: 0.06 }); if (ad === 'shove') SO.sayac.itme++; else SO.sayac.tekme++;
      await W8(hit); t = an;
      vurus(an > 2 ? 'none' : 'wobble', 1.3);
      if (an > 2) kutuSallan(0.9, true);
      if (an < 1) { ledYuz('worry'); for (const sl of hepsi) { const o = { teeter: 2.6 - an - 0.1, peak: 30 + rnd(0, 16), stil: ['sway', 'jitter', 'slide', 'pause'][Math.floor(rnd(0, 4))], yon: rnd(0, 1) < 0.5 ? -1 : 1 }; sl.sallan = sallan(sl, o); } }
    }
    await W8(Math.max(0, 2.6 - t));
    // the book decides: drops and the dump fall shelf by shelf (book order); everything else springs back and hangs
    const dusen = ev.filter(e => e.type === 'drop' || e.type === 'dump');
    const dusecek = new Set(dusen.map(e => e.shelf + e.slot));
    for (const sl of hepsi) if (!dusecek.has(sl.raf + sl.i)) asil(sl);
    if (kiz) kiz.birak();
    for (const e of dusen) {
      const sl = slotlar[e.shelf][e.slot], o = { yon: rnd(0, 1) < 0.5 ? -1 : 1, dusus: ['tumble', 'flip', 'bounce', 'slide'][Math.floor(rnd(0, 4))] };
      const isler = [dus(sl, o)];
      for (let i = 1; i < e.n; i++) isler.push(W8(0.16 * i).then(async () => { await ilerle(sl, 0.12); return dus(sl, { yon: -o.yon, dusus: 'tumble' }, true); }));
      if (e.type === 'dump') sfx('dump_run');
      const p = Promise.all(isler).then(() => damga(e.n > 1 ? e.n + ' × ' + fmtX(SO.tag(e)) : fmtX(SO.tag(e)), RENK[e.shelf]));
      sirala(p, e.x);
      await W8(e.type === 'dump' ? 0.16 * e.n : 0.11);
    }
    ledYuz('happy'); if (kiz) kizTepki('joy');
    const gece = ev.find(e => e.type === 'nightShift');
    if (gece) { await Promise.all(st.bekleyen); await kutuDus(); await geceVardiyasi(gece); }
    await Promise.all(st.bekleyen);
    st.hooks.ozelTurBitti({ kind: 'shake' });
  }
  SO.tag = e => TAGS[e.shelf][e.slot];

  // the stage back to rest before a round: hung snacks are pushed forward, emptied spirals refill, the box is back
  function hazirla() {
    for (const r of RAFLAR) for (const sl of slotlar[r]) {
      if (sl.dolu < 3 || sl.asili || !sl.on) { sl.dolu = 3; paketDiz(sl, k.raflar[r]); }
      sl.etiketIsik.alpha = 0; sl.hiz = 0; telCiz(sl);
    }
    kutuGeri(); k.dusen.removeChildren().forEach(x => x.destroy());
    if (sayi) { sayi.kur(0); sayi.view.visible = false; sayi.alt.alpha = 0; }
  }

  /* oynat(round, hooks, ctx): plays one round's events. round.events is the engine's book (math/OLAYLAR.md). */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [], E = root.TeeterEngine, mod = round.mode || (ctx && ctx.mode) || 'soda1', M = (E && E.MODES && E.MODES[mod]) || {};
    st = { bekleyen: [], kapilar: new Map(), xler: xSira(ev), toplam: 0, slam: false, hooks, ctx: ctx || {}, mod, ozel: !!M.ozel, maliyet: M.cost || 1, coins: M.coins || 0 };
    if (M.shelf && M.shelf !== durum.raf) rafGoster(M.shelf, true);
    durum.mesgul = true; SO.sayac.tur++; S.saat.skip(false); S.saat.slam(false); SO.zaman = [];
    for (const e of ev) say(SO.sayac.olay, e.type);
    hazirla();
    hooks.spinStart({ first: true, free: false });
    const t0 = S.saat.game;
    try {
      if (M.ozel) await sallaOyna(round);
      else {
        const coins = plan(round); st.plan = coins;
        paraGoster(M.coins || coins.length);
        const atislar = coins.map((o, i) => W8(o.t0 * 0.6).then(() => paraAt(o)));
        void atislar;
        await Promise.all(coins.map(o => paraOyna(o).catch(e => { console.error(e); })));
      }
      await Promise.all(st.bekleyen); await siraBitir(); await Promise.all(st.bekleyen);
      const cap = ev.find(e => e.type === 'wincap');
      if (cap) { hooks.wincap({ win: cap.win }); await baslik('MAX WIN', fmtX(cap.win), 0xffe14a, 1.2); }
      const fin = ev.find(e => e.type === 'finalWin'), win = fin ? fin.win : round.payoutMultiplier || 0;
      if (win > 0 && st.toplam !== win) { st.toplam = win; hooks.win({ total: win }); if (sayi) { sayi.view.visible = true; sayi.kur(win); } }
      if (kiz) kiz.birak();
      kamera(1);
      if (win === 0) ledYuz('sad');
      hooks.spinEnd({ win, total: win });
      durum.sonlar.push(win); if (durum.sonlar.length > 8) durum.sonlar.shift(); tahtaYaz();
      SO.zaman.push(['tur', Math.round(S.saat.game - t0)]);
      await hooks.final({ win });
    } finally {
      durum.mesgul = false; durum.ozel = null; S.saat.skip(false); S.saat.slam(false); kamera(1);
      W8(1.2).then(() => { if (!durum.mesgul) { ledYuz('idle'); k.ledDurum.bak = 0; k.kod.text = KOD[durum.raf] + '_'; paraGoster(durum.adet); } });
    }
  }

  // ---- what the shell tells the stage ----
  function slam() { if (!st || st.slam) return; st.slam = true; S.saat.slam(true); if (root.Ses && root.Ses.dur) try { root.Ses.dur('anticipation', 0.08); root.Ses.dur('teeter_creak', 0.08); } catch (e) { /* none */ } }
  function skip() { if (!st) return; S.saat.skip(true); if (root.Ses && root.Ses.dur) try { root.Ses.dur('anticipation', 0.08); root.Ses.dur('teeter_creak', 0.08); } catch (e) { /* none */ } }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 3.4 : durum.turbo === 1 ? 2.2 : durum.hizli ? 1.5 : 1)); }
  function bosta(d) { if ((d === 'bosta' || d === undefined) && !durum.mesgul) ledYuz('idle'); }
  // the coin count picked on the pill: the coins in the return cup
  function adetSec(n) { paraGoster(n); if (!durum.mesgul) sfx('coin_select', { vol: 0.6 }); }
  // the machine, the girl and the stage's number in CSS px (tests compare them with the free area)
  function kutu() {
    const Y = S.yerlesim; if (!Y || !k.mak || !S.app) return null;
    const cv = S.app.canvas, cr = cv.getBoundingClientRect(), host = document.querySelector('[data-ui="root"]'), hr = host ? host.getBoundingClientRect() : cr;
    const kx = cv.clientWidth / S.app.screen.width, ky = cv.clientHeight / S.app.screen.height, dx = cr.left - hr.left, dy = cr.top - hr.top;
    const b = v => { if (!v) return null; const r = v.getBounds(); return { x: r.x * kx + dx, y: r.y * ky + dy, w: r.width * kx, h: r.height * ky }; };
    const gv = k.govde.getBounds();
    return Object.assign({ x: gv.x * kx + dx, y: gv.y * ky + dy, w: gv.width * kx, h: gv.height * ky }, { kiz: kiz ? b(kiz.view) : null, ilan: b(k.ilan), tahta: b(k.tahta), kartlar: b(k.kartKap), logo: b(k.logo), kutuNS: b(k.kutu), sayi: sayi ? Object.assign(b(sayi.view), { gorunur: sayi.view.visible }) : null, pencere: [cv.clientWidth, cv.clientHeight] });
  }
  function logoAc() { if (!k.logo || k.logo.alpha > 0) return; TA(0.45, kk => { k.logo.alpha = kk; }, S.ease.out); }

  Object.assign(SO, { logoAc, yukle, yerlestir, oynat, slam, skip, hiz, bosta, kutu, fmtX, rafGoster, adetSec, plan, rafSec: rafSecTik, RAFLAR, TAGS, AD, LAY, MN, tahtaYaz });
  Object.defineProperties(SO, { durum: { get: () => durum }, kiz: { get: () => kiz }, kamera: { get: () => cam }, slotlar: { get: () => slotlar }, k: { get: () => k }, sayi: { get: () => sayi } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
