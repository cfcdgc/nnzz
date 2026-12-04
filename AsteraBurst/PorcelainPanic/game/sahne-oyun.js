/* sahne-oyun.js — Porcelain Panic's stage (AsteraBurst, verb CHARGE): one PixiJS canvas on the shared stage core (game/sahne/).
   A side-scrolling run, not a board: the camera follows a bull down an antique porcelain shop.
     1. SahneOyun.yukle()      Sahne.kur + the art (game/assets/art, art/ART-MANIFEST.md) + the kit's painted digits; the world:
                               parallax wall (0.55), chandeliers and their light (0.78), shelves / floor / actors (1.0), blurred
                               foreground pieces (1.4), dust motes and light that never stop
     2. SahneOyun.yerlestir()  the world is fitted into the free area the shell reports (floor on the bar, camera anchor)
     3. SahneOyun.oynat()      the event player: one handler per event of math/OLAYLAR.md (kosu, bolum, adim raf / vazo / catlak /
                               muz / teyze, dur, taht, wincap, finalWin) in the engine's order. Nothing looks ahead: every shelf looks
                               the same until the step that breaks it; the gold vase, the cracked plate, the banana and the auntie
                               only enter during their own step.
   The bull (chief's decision, 2 Dec): the painted gallop cycle (art/bull-gallop: 6 frames on one canvas and one ground line, 12 fps,
   15 fps raging / Stampede) with code on top (flight lift, bob, tilt, dust, speed lines, steam) and painted poses for the moments
   (paw, headbutt, brake, slip, dazed, victory). The cut-out puppet (art/qa/rig.json + the bell cut out by tools/zil-kes.py) stays as
   the fallback: ?boga=kukla. The run total floats above the bull's head in the kit's painted digit atlas.
   The stage never touches the bar, the balance or a card: it calls the hooks the shell hands to playRound (ui-core API.md §3). */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const PX = () => root.PIXI;
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));
  const KUKLA = Q.get('boga') === 'kukla';
  const RAD = Math.PI / 180, TAU = Math.PI * 2;
  const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];

  const SO = { hazir: false, esikler: { big: 20, mega: 50, epic: 100 },
    sayac: { tur: 0, olay: {}, kirik: 0, parca: 0, sikke: 0, vazo: 0, catlak: 0, muz: 0, teyzeGecti: 0, dur: 0, pelerin: 0, bolum: 0, taht: 0, kutlama: 0, gecis: 0, poz: {}, kare: 0, sayi: 0, damga: 0 } };
  let st = null, kutlama = null, bolge = null;
  const durum = { mesgul: false, turbo: 0, hizli: false, yon: 'land', ofke: 'angry', bolum: 0, stampede: false, can: 0 };

  // ===================================================================================================================
  // world geometry (world units; the manifest's proportions: wall : shelf : bull : auntie)
  // ===================================================================================================================
  const G = {
    tavanUst: -1600, duvarUst: -70, duvarAlt: 500, zeminUst: 468, zeminAlt: 790,
    rafY: 532, rafH: 420, rafAra: 600,
    serit: [604, 664, 726], seritK: [0.92, 0.98, 1.04],
    BS: 1.1,                       // world units per gallop-frame px (bull ~ 335 units high: ~40 % of the visible height)
    teyzeK: 0.5, kemerH: 520, kemerY: 548,
    icerikUst: 40, icerikAlt: 790,
  };
  const BOLUM = ['teacups', 'plates', 'vases', 'imperial'];
  const BOLUM_AD = ['TEACUPS', 'PLATES', 'VASES', 'IMPERIAL HALL'];
  // shelf units (manifest C): item feet lines as fractions of the picture height, usable x range; items at 0.53 of the shelf scale
  const RAF = {
    teacups: { doku: 'world/shelf-teacups', tahta: [[0.409, 0.16, 0.85], [0.617, 0.16, 0.85], [0.817, 0.16, 0.85]], esya: ['item-teacup', 'item-creamer', 'item-sugarbowl', 'item-teapot', 'item-teacup'] },
    plates: { doku: 'world/rack-plates', tahta: [[0.474, 0.14, 0.87], [0.751, 0.14, 0.87]], esya: ['item-plate', 'item-platter', 'item-platestack', 'item-plate', 'item-tureen'] },
    vases: { doku: 'world/pedestal-vases', kaide: [[0.186, 0.184], [0.506, 0.015], [0.819, 0.35]], esya: ['item-vase-baluster', 'item-gourdvase', 'item-bottlevase', 'item-gingerjar'] },
    imperial: { doku: 'world/cabinet-imperial', tahta: [[0.533, 0.18, 0.83], [0.802, 0.18, 0.83]], esya: ['item-imperial-vase', 'item-lion', 'item-incense', 'item-templejar'] },
  };
  // arches (manifest C): the blank sign box as fractions of the picture, text colour
  const KEMER = { teacups: { y: 0.169, w: 0.62, renk: 0x3a1c06 }, plates: { y: 0.183, w: 0.64, renk: 0x16306e }, vases: { y: 0.222, w: 0.44, renk: 0xffe6b0 }, imperial: { y: 0.194, w: 0.44, renk: 0x3a0a06 } };
  const KIRIK_SES = ['crash_cups', 'crash_plates', 'crash_vases', 'crash_imperial'];
  // the gallop canvas: 570 x 322, hooves on y 314; the move poses 548 x 344, hooves on y 336 (same scale); steam leaves the nose
  const KARE = { taban: 314 / 322, burun: [205, -222], bas: [80, -300] };
  const POZ_ANCHOR = { esele: [0.5, 336 / 344], fren: [0.5, 336 / 344], tosla: [0.5, 336 / 344], kay: [0.5, 0.965], sersem: [272 / 556, 510 / 514], zafer: [226 / 442, 618 / 622] };
  const POZ_K = { esele: 1, fren: 1, tosla: 1, kay: 0.52, sersem: 0.5, zafer: 0.5 };    // the A2 poses were drawn at the puppet's scale
  const BURUN = { kos: [205, -222], esele: [215, -150], tosla: [255, -150], ofke: [215, -150], fren: [150, -235] };
  const BOB = [0, -5, -4, -12, -3, 0], EGIM = [0, -1.6, -0.6, 0.8, 1.4, 0.4];      // per gallop frame: lift (frame 4 = flight) and tilt (deg)

  // ===================================================================================================================
  // textures
  // ===================================================================================================================
  const DOKULAR = [
    'world/wall-teacups.jpg', 'world/wall-plates.jpg', 'world/wall-vases.jpg', 'world/wall-imperial.jpg', 'world/floor.jpg', 'world/throne-room',
    'world/shelf-teacups', 'world/rack-plates', 'world/pedestal-vases', 'world/cabinet-imperial',
    'world/arch-teacups', 'world/arch-plates', 'world/arch-vases', 'world/arch-imperial', 'world/fg-case', 'world/fg-flowers', 'world/fg-palm',
    'props/banana-peel', 'props/chandelier', 'props/coin-blank', 'props/cracked-plate', 'props/golden-vase', 'props/ming-vase', 'props/red-cape',
    'aunt/aunt-block', 'aunt/aunt-flung', 'aunt/aunt-idle', 'aunt/aunt-stop',
    'bull-gallop/gallop-1', 'bull-gallop/gallop-2', 'bull-gallop/gallop-3', 'bull-gallop/gallop-4', 'bull-gallop/gallop-5', 'bull-gallop/gallop-6',
    'bull-gallop/bull-paw', 'bull-gallop/bull-brake', 'bull-gallop/bull-headbutt',
    'bull/bull-pose-dazed', 'bull/bull-pose-slip', 'bull/bull-pose-victory',
    'ui/icon-bull', 'ui/logo-k', 'ui/icon-teacup', 'ui/icon-plate', 'ui/icon-vase', 'ui/icon-crown', 'ui/face-calm', 'ui/face-angry', 'ui/face-raging',
  ].concat(KUKLA ? ['bull/bull-body', 'bull/bull-leg-far-front', 'bull/bull-leg-far-hind', 'bull/bull-leg-near-front', 'bull/bull-leg-near-hind', 'bull/bull-tail',
    'rig/head-determined', 'rig/head-steam', 'rig/head-furious', 'rig/head-joy', 'rig/head-dazed', 'rig/bell'] : [])
    .concat(['item-bottlevase', 'item-creamer', 'item-gingerjar', 'item-gourdvase', 'item-imperial-vase', 'item-incense', 'item-lion', 'item-plate',
      'item-platestack', 'item-platter', 'item-sugarbowl', 'item-teacup', 'item-teapot', 'item-templejar', 'item-tureen', 'item-vase-baluster'].map(n => 'items/' + n))
    .concat([1, 2, 3, 4].map(i => 'fx/dust-' + i), [1, 2, 3, 4].map(i => 'fx/goldshard-' + i), [1, 2, 3, 4, 5, 6, 7, 8].map(i => 'fx/shard-' + i),
      [1, 2, 3, 4].map(i => 'fx/spark-' + i), [1, 2, 3, 4].map(i => 'fx/splinter-' + i));
  const EFEKT_DOKU = /^(yumusak|yildiz|kivilcim|duman|halka|halkaGenis|isin|bant|iz)$/;
  const tex = ad => (EFEKT_DOKU.test(ad) ? S.Efekt.doku(ad) : S.doku.al(ad.replace(/\.(jpg|webp|png)$/, '')));
  const spr = (ad, ax, ay) => { const s = new (PX().Sprite)(tex(ad)); s.anchor.set(ax === undefined ? 0.5 : ax, ay === undefined ? 0.5 : ay); return s; };
  const sfx = (ad, o) => S.sfx(ad, o);
  const tz = () => (st ? st.tz : 1);
  const T = (sn, fn, e) => S.tween(sn * tz(), (a, b) => { try { fn(a, b); } catch (er) { if (!/null|destroyed/i.test(String(er && er.message))) throw er; } }, e);
  const W8 = sn => S.wait(sn * tz());
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  const xy = p => [p.x, p.y];
  const SHARD = [1, 2, 3, 4, 5, 6, 7, 8].map(i => 'fx/shard-' + i), GOLD = [1, 2, 3, 4].map(i => 'fx/goldshard-' + i), SPLINTER = [1, 2, 3, 4].map(i => 'fx/splinter-' + i), DUST = [1, 2, 3, 4].map(i => 'fx/dust-' + i);
  let RIG = null, ZIL = null, RAKAM = null;
  const k = {};
  let dunya = null, ust = null;
  const cam = { x: 0, hedef: 0, Vw: 1500, Vh: 760, s: 1, a: 0.3 };
  let boga = null, teyze = null, sayi = null, iz = null, canlar = null, logoSp = null;
  const raflar = [], nesneler = [], cizgiler = [];
  let sonRafX = 0, sonAvizeX = 0, sonOnX = 0, sonVitrinX = 0, bolumX = [0, Infinity, Infinity, Infinity], kemer0 = null;

  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: '#140d0a' });
    S.saat.setSpeed(HIZ);
    ilerleme(0.08);
    const jsonAl = async u => { const r = await fetch(u); if (!r.ok) throw new Error('not found: ' + u); return r.json(); };
    RAKAM = await jsonAl('ui/gorunum/boya/rakam.json');
    if (KUKLA) [RIG, ZIL] = await Promise.all([jsonAl('assets/art/rig/rig.json'), jsonAl('assets/art/rig/zil.json')]);
    ilerleme(0.15);
    SO.dokular = await S.doku.yukle({ taban: 'assets/art/', dosyalar: DOKULAR });
    await S.doku.yukle({ taban: 'ui/gorunum/boya/', dosyalar: ['rakam'] });
    ilerleme(0.85);
    const P = PX();
    dunya = new P.Container(); dunya.label = 'dunya'; S.katman.sahne.addChild(dunya);
    for (const ad of ['tavan', 'duvar', 'avize', 'isik', 'zemin', 'sahne', 'parca', 'on']) { k[ad] = new P.Container(); k[ad].label = ad; dunya.addChild(k[ad]); }
    k.sahne.sortableChildren = true;
    ust = new P.Container(); ust.label = 'ust'; S.katman.ust.addChild(ust);
    duvarKur(); zeminKur(); bogaKur(); teyzeKur(); sayiKur(); izKur(); canKur();
    dunyaSifirla();
    S.dinle('fit', diz); diz();
    S.every(ortamAdim);                       // ambient clock: dust, light, chandeliers, idle life
    S.every(oyunAdim, { ambient: false });    // game clock: the gallop, the camera, the run
    yasamKur();
    S.test.kaydet('oyun', () => ({ mesgul: durum.mesgul, turbo: durum.turbo, yon: durum.yon, ofke: durum.ofke, bolum: durum.bolum, stampede: durum.stampede, can: durum.can,
      sayac: SO.sayac, boga: boga ? { durum: boga.durum, poz: boga.poz, kare: boga.kareNo, serit: boga.serit, x: Math.round(boga.x), kukla: KUKLA } : null, teyze: teyze && teyze.view.visible ? teyze.poz : null,
      sayi: sayi ? sayi.deger : null, kutlama: !!kutlama, kutu: kutu(), raf: raflar.length, nesne: nesneler.length, kamera: Math.round(cam.x) }));
    ilerleme(1); SO.hazir = true;
  }

  // ===================================================================================================================
  // 1. the world
  // ===================================================================================================================
  function duvarKur() {
    const P = PX();
    // the ceiling: dark coffered wood above the crown moulding, a beam line every so often (portrait shows a lot of it)
    k.tavan.addChild(new P.Graphics().rect(-30000, G.tavanUst, 60000, G.duvarUst - G.tavanUst + 10).fill(0x24140c));
    k.kiris = new P.Graphics(); k.tavan.addChild(k.kiris);
    const duvar = () => { const t = tex('world/wall-teacups'); const s = new P.TilingSprite({ texture: t, width: 2400, height: G.duvarAlt - G.duvarUst }); s.tileScale.set((G.duvarAlt - G.duvarUst) / t.height); s.y = G.duvarUst; return s; };
    k.duvarA = duvar(); k.duvarB = duvar(); k.duvarB.alpha = 0;
    // tall windows (portrait) see above the crown moulding: the wallpaper goes on up to the ceiling (the picture's wallpaper rows)
    k.ustBant = new P.TilingSprite({ texture: bantDoku('teacups'), width: 2400, height: G.duvarUst - G.tavanUst - 400 }); k.ustBant.y = G.tavanUst + 400;
    k.ustBant.tint = 0x9c8c80; k.duvar.addChild(k.ustBant, k.duvarA, k.duvarB);
    k.havuz = []; for (let i = 0; i < 4; i++) { const h = spr('yumusak'); h.tint = 0xffc070; h.blendMode = 'add'; h.alpha = 0.14; k.isik.addChild(h); k.havuz.push(h); }
  }
  function bantDoku(bolum) {
    const t = tex('world/wall-' + bolum), f = t.frame, P = PX();
    return new P.Texture({ source: t.source, frame: new P.Rectangle(f.x, f.y + f.height * 0.57, f.width, f.height * 0.08) });
  }
  function zeminKur() {
    const P = PX(), t = tex('world/floor');
    k.zemin.addChild(new P.Graphics().rect(-30000, G.zeminAlt - 6, 60000, 1600).fill(0x1d1410));
    k.zeminT = new P.TilingSprite({ texture: t, width: 2400, height: G.zeminAlt - G.zeminUst }); k.zeminT.tileScale.set((G.zeminAlt - G.zeminUst) / t.height); k.zeminT.y = G.zeminUst;
    k.zemin.addChild(k.zeminT);
    k.yansima = []; for (let i = 0; i < 3; i++) { const r = spr('yumusak'); r.tint = 0xffe2a0; r.blendMode = 'add'; r.alpha = 0.1; r.scale.set(3.6, 0.55); k.zemin.addChild(r); k.yansima.push(r); }
  }
  function bolumAt(x) { let s = 0; for (let i = 0; i < 4; i++) if (x >= bolumX[i]) s = i; return s; }
  // a shelf unit filled with its section's porcelain: every piece a separate sprite (they fly one by one when it breaks)
  function rafYap(x, bolum) {
    const P = PX(), R = RAF[BOLUM[bolum]], v = new P.Container(), sh = spr(R.doku, 0.5, 0.993), sc = (bolum === 2 ? G.rafH * 0.66 : G.rafH) / sh.texture.height;
    v.position.set(x, G.rafY); v.zIndex = 10; sh.scale.set(sc); v.addChild(sh);
    const W = sh.texture.width * sc, H = sh.texture.height * sc, esya = [], es = sc * 0.53;
    const koy = (ad, fx, fy, ek) => { const e = spr('items/' + ad, 0.5, 0.99); e.scale.set(es * (ek || 1)); e.position.set((fx - 0.5) * W, -H + fy * H + 1); e.faz = rnd(0, TAU); v.addChild(e); esya.push(e); return e; };
    if (R.kaide) R.kaide.forEach(([fx, fy]) => koy(pick(R.esya), fx, fy, 0.9));
    else for (const [fy, x0, x1] of R.tahta) {
      // fill the board from left to right with whole pieces (no overlap), centred
      const sira = []; let w = 0; const genis = (x1 - x0) * sh.texture.width;
      for (let n = 0; n < 6; n++) { const ad = pick(R.esya), tw = tex('items/' + ad).width * 0.53 + 8; if (w + tw > genis) break; sira.push([ad, tw]); w += tw; }
      let cx = (x0 + x1) / 2 - (w / sh.texture.width) / 2;
      for (const [ad, tw] of sira) { koy(ad, cx + (tw / sh.texture.width) / 2, fy); cx += tw / sh.texture.width; }
    }
    const raf = { view: v, sh, esya, x, bolum, kirik: false, W, H };
    k.sahne.addChild(v); raflar.push(raf); return raf;
  }
  function dekorUret() {
    const sag = cam.x + cam.Vw + 280;
    while (sonRafX < sag) { sonRafX += G.rafAra; rafYap(sonRafX, bolumAt(sonRafX)); }
    const avSag = cam.x * 0.78 + cam.Vw + 300;
    while (sonAvizeX < avSag) { sonAvizeX += 820; avizeYap(sonAvizeX); }
    // tall windows (portrait): wall-hung display cabinets high on the back wall, in the wall's layer (never broken; only decor)
    if (cam.ustBos) { const vSag = cam.x * 0.55 + cam.Vw + 300; while (sonVitrinX < vSag) { sonVitrinX += 560; vitrinYap(sonVitrinX); } }
    for (const c of [...k.duvar.children]) if (c.vitrin && c.x < cam.x * 0.55 - 500) c.destroy({ children: true });
    const onSag = cam.x * 1.4 + cam.Vw + 500;
    while (sonOnX < onSag) { sonOnX += rnd(2600, 4200); onYap(sonOnX); }
    for (let i = raflar.length - 1; i >= 0; i--) if (raflar[i].x < cam.x - 800) { raflar[i].view.destroy({ children: true }); raflar.splice(i, 1); }
    for (const c of [...k.avize.children]) if (c.lx !== undefined && c.lx < cam.x * 0.78 - 500) c.destroy({ children: true });
    for (const c of [...k.on.children]) if (c.lx !== undefined && c.lx < cam.x * 1.4 - 700) c.destroy({ children: true });
    for (let i = nesneler.length - 1; i >= 0; i--) { const n = nesneler[i]; if (n.destroyed) { nesneler.splice(i, 1); continue; } if ((n.sagX !== undefined ? n.sagX : n.x + 600) < cam.x - 300) { n.destroy({ children: true }); nesneler.splice(i, 1); } }
  }
  function vitrinYap(x) {
    const P = PX(), b = Math.min(3, bolumAt(x / 0.55)), R = RAF[BOLUM[b]], v = new P.Container(), sh = spr(R.doku, 0.5, 0.993), sc = (b === 2 ? 260 : 380) / sh.texture.height;
    sh.scale.set(sc); v.addChild(sh); v.vitrin = true; v.position.set(x, G.duvarUst - 120);
    const W = sh.texture.width * sc, H = sh.texture.height * sc;
    if (R.kaide) R.kaide.forEach(([fx, fy]) => { const e = spr('items/' + pick(R.esya), 0.5, 0.99); e.scale.set(sc * 0.48); e.position.set((fx - 0.5) * W, -H + fy * H + 1); v.addChild(e); });
    else for (const [fy, x0, x1] of R.tahta) for (const fx of [x0 + (x1 - x0) * 0.27, x0 + (x1 - x0) * 0.73]) { const e = spr('items/' + pick(R.esya), 0.5, 0.99); e.scale.set(sc * 0.45); e.position.set((fx - 0.5) * W, -H + fy * H + 1); v.addChild(e); }
    v.tint = 0xb4a496; for (const c of v.children) c.tint = 0xb4a496;
    k.duvar.addChildAt(v, k.duvar.children.indexOf(k.duvarB) + 1);
  }
  function avizeYap(x) {
    const P = PX(), v = new P.Container(); v.lx = x; v.position.set(x, cam.avizeY || G.duvarUst - 6);
    const a = spr('props/chandelier', 192 / 381, 2 / 420); a.scale.set(0.62);
    const zincir = new P.Graphics().rect(-3, -900, 6, 902).fill(0x6b4a1c);
    const hale = spr('yumusak'); hale.tint = 0xffc874; hale.blendMode = 'add'; hale.scale.set(3.6); hale.alpha = 0.3; hale.y = 150;
    v.addChild(zincir, hale, a); v.av = a; v.hale = hale; v.faz = rnd(0, TAU); v.genlik = rnd(1.6, 2.6);
    k.avize.addChild(v);
  }
  function onYap(x) {
    const ad = pick(['world/fg-palm', 'world/fg-flowers', 'world/fg-case']), s = spr(ad, 0.5, 1); s.lx = x; s.position.set(x, G.zeminAlt + 230); s.scale.set(rnd(0.8, 0.95));
    s.tint = 0x9a8070; k.on.addChild(s);
  }

  // ===================================================================================================================
  // 2. the bull: painted gallop cycle + painted moment poses, with code on top (fallback: the cut-out puppet, ?boga=kukla)
  // ===================================================================================================================
  function bogaKur() {
    const P = PX(), b = { view: new P.Container(), ic: new P.Container(), x: 0, yy: 0, serit: 1, durum: 'bosta', poz: null, kareT: 0, kareNo: 0, zaman: 0, hiz: 0,
      eg: 0, zip: 0, sallan: 0, kazi: 0, sonBuhar: 0, sonToz: 0, sonCizgi: 0, kucuk: 1 };
    b.view.addChild(b.ic);
    b.kare = spr('bull-gallop/gallop-1', 0.5, KARE.taban); b.kare.scale.set(G.BS); b.ic.addChild(b.kare);
    b.kareler = [1, 2, 3, 4, 5, 6].map(i => tex('bull-gallop/gallop-' + i));
    b.pozlar = {};
    for (const [ad, d] of [['esele', 'bull-gallop/bull-paw'], ['fren', 'bull-gallop/bull-brake'], ['tosla', 'bull-gallop/bull-headbutt'],
      ['kay', 'bull/bull-pose-slip'], ['sersem', 'bull/bull-pose-dazed'], ['zafer', 'bull/bull-pose-victory']]) {
      const a = POZ_ANCHOR[ad], s = spr(d, a[0], a[1]); s.scale.set(G.BS * POZ_K[ad]); s.visible = false; b.ic.addChild(s); b.pozlar[ad] = s;
    }
    // the red cape (Stampede lives): a small banner held up behind his back
    const pel = spr('props/red-cape', 210 / 420, 25 / 377); pel.scale.set(0.5); pel.position.set(-90, -250); pel.visible = false; b.ic.addChildAt(pel, 0); b.pelerin = pel;
    if (KUKLA) kuklaKur(b);
    // the dizzy stars (code-drawn, on top of the painted ones of the dazed pose only when he is stunned standing)
    const yz = new P.Container(); yz.visible = false; b.yildizlar = yz;
    for (let i = 0; i < 5; i++) { const y = spr('yildiz'); y.tint = i % 2 ? 0xfff1a0 : 0xffd23a; y.scale.set(0.6); yz.addChild(y); }
    b.view.addChild(yz);
    k.sahne.addChild(b.view); boga = b;
    goster('esele');
  }
  // which picture shows: 'kare' (the gallop cycle), a pose name, or 'kukla'
  function goster(ad) {
    const b = boga; if (b.goster === ad) return; b.goster = ad; b.zip = 1;
    b.kare.visible = ad === 'kare'; for (const [n, s] of Object.entries(b.pozlar)) s.visible = n === ad;
    if (b.rig) b.rig.visible = ad === 'kukla';
    b.poz = ad === 'kare' || ad === 'kukla' ? null : ad;
    SO.sayac.poz[ad] = (SO.sayac.poz[ad] || 0) + 1;
  }
  const seritY = s => G.serit[s];
  /* bogaDurum: bosta (paw pose, breathing) · kos (gallop) · tosla (headbutt) · fren (brake skid, stars when stunned) · kay (banana)
     · sersem (dazed on the floor, the end) · zafer (victory, throne / big win) · ofke (paw pose, steaming) */
  function bogaDurum(d) {
    const b = boga; b.durum = d; b.yildizlar.visible = false;
    if (KUKLA && b.rig && (d === 'bosta' || d === 'kos' || d === 'ofke')) { goster('kukla'); kuklaKafa(d === 'kos' ? (durum.ofke === 'raging' || durum.stampede ? 'ofke' : 'buhar') : d === 'ofke' ? 'ofke' : ofkeKafa()); return; }
    if (d === 'kos') goster('kare');
    else if (d === 'bosta' || d === 'ofke') goster('esele');
    else if (d === 'sendele') { goster('fren'); b.yildizlar.visible = true; }
    else goster(d);
  }
  const ofkeKafa = () => (durum.ofke === 'raging' ? 'ofke' : durum.ofke === 'angry' ? 'buhar' : 'kararli');

  function bogaAdim(dt) {
    const b = boga; if (!b) return;
    const s = dt / 1000; b.zaman += s;
    const kos = b.durum === 'kos', sk = G.seritK[b.serit];
    let bob = 0, egim = 0;
    if (kos && b.goster === 'kare') {
      // the gallop cycle: 12 frames a second (15 raging / Stampede), lift and tilt eased between the frames
      const fps = (durum.ofke === 'raging' || durum.stampede) ? 15 : 12;
      b.kareT += s * fps; const n = Math.floor(b.kareT) % 6, f = b.kareT - Math.floor(b.kareT), n2 = (n + 1) % 6;
      if (n !== b.kareNo) { b.kareNo = n; b.kare.texture = b.kareler[n]; SO.sayac.kare++; if (n === 0 || n === 4) tozBulut(b.x + (n === 4 ? 140 : -80) * G.BS * sk, seritY(b.serit), 1); }
      bob = lerp(BOB[n], BOB[n2], f) * G.BS; egim = lerp(EGIM[n], EGIM[n2], f) * RAD;
    } else if (b.goster === 'esele') {
      // waiting: breathing, a slow rock on the hooves, pawing now and then (a stronger rock + dust)
      const nefes = Math.sin(TAU * b.zaman / 2.4);
      egim = nefes * 0.8 * RAD + (b.kazi > 0 ? Math.sin(TAU * b.zaman * 2.4) * 2.4 * RAD * Math.min(1, b.kazi * 2) : 0);
      b.pozlar.esele.scale.set(G.BS * (1 + 0.006 * nefes), G.BS * (1 + 0.014 * nefes));
      if (b.kazi > 0) { b.kazi -= s; if (Math.sin(TAU * b.zaman * 2.4) > 0.95 && b.zaman - b.sonToz > 0.3) { b.sonToz = b.zaman; tozBulut(b.x + 120, seritY(b.serit), 2); } }
    } else if (b.poz) {
      const nefes = Math.sin(TAU * b.zaman / 1.4), p = b.pozlar[b.poz], kk = G.BS * POZ_K[b.poz];
      p.scale.set(kk * (1 + 0.008 * nefes), kk * (1 + 0.016 * nefes));
      if (b.poz === 'kay') egim = Math.sin(TAU * b.zaman * 1.6) * 3 * RAD;
      if (b.poz === 'fren') egim = -2.5 * RAD + Math.sin(TAU * b.zaman * 3) * 1.2 * RAD;
    }
    if (b.rig && b.goster === 'kukla') kuklaAdim(dt, kos);
    // pop on every picture change: a short squash that hides the swap (no size or position jump between the gallop frames)
    if (b.zip > 0) b.zip = Math.max(0, b.zip - s * 6);
    const z = b.zip;
    b.ic.y = bob; b.ic.rotation = egim + b.eg;
    b.view.scale.set(sk * (1 + 0.07 * z), sk * (1 - 0.1 * z));
    // dizzy stars over the head
    if (b.yildizlar.visible) {
      const h = basNoktasi(); b.yildizlar.children.forEach((y, i) => { const a = b.zaman * 3.4 + i * TAU / 5; y.position.set(h.x - 10 + Math.cos(a) * 80, h.y + 40 + Math.sin(a) * 20); y.alpha = 0.55 + 0.45 * Math.sin(a); y.rotation = a; });
    }
    // steam from the nostrils: often when he is angry, every few seconds when he waits calm
    const sik = durum.stampede || durum.ofke === 'raging' ? 0.22 : durum.ofke === 'angry' ? 0.36 : 0.6;
    const ara = kos ? sik : b.durum === 'ofke' ? 0.25 : b.durum === 'bosta' ? sik * 4 : 9;
    if (BURUN[b.goster === 'kare' ? 'kos' : b.goster] && b.zaman - b.sonBuhar > ara) { b.sonBuhar = b.zaman; buhar(); }
    // speed lines behind him while he runs
    if (kos && b.zaman - b.sonCizgi > 0.045) { b.sonCizgi = b.zaman; hizCizgisi(); }
    for (let i = cizgiler.length - 1; i >= 0; i--) { const c = cizgiler[i]; c.omur -= s; c.alpha = Math.max(0, c.omur / 0.22) * 0.55; c.scale.x = 1 + (0.22 - c.omur) * 3; if (c.omur <= 0) { c.destroy(); cizgiler.splice(i, 1); } }
    b.view.position.set(b.x, seritY(b.serit) + b.yy); b.view.zIndex = 100 + seritY(b.serit) + b.yy;
  }
  // the bull's head top and nose in the bull's own (unscaled view) units, for the number, the stars and the steam
  function basNoktasi() {
    const b = boga, g = b.goster;
    if (g === 'kare' || g === 'kukla') return { x: KARE.bas[0] * G.BS, y: KARE.bas[1] * G.BS };
    const p = b.pozlar[g]; if (!p) return { x: 0, y: -300 };
    const kk = G.BS * POZ_K[g], a = POZ_ANCHOR[g], W = p.texture.width, H = p.texture.height;
    const HB = { esele: [0.8, 0.12], fren: [0.7, 0.08], tosla: [0.85, 0.25], kay: [0.7, 0.1], sersem: [0.62, 0.12], zafer: [0.6, 0.05] }[g] || [0.6, 0.1];
    return { x: (HB[0] - a[0]) * W * kk, y: (HB[1] - a[1]) * H * kk };
  }
  function buhar() {
    const b = boga, g = b.goster === 'kare' || b.goster === 'kukla' ? 'kos' : b.goster, n0 = BURUN[g]; if (!n0) return;
    const p = k.parca.toLocal(b.ic.toGlobal({ x: n0[0] * G.BS, y: n0[1] * G.BS }));
    S.Efekt.patlat('duman', p.x, p.y, { katman: k.parca, adet: 3, yon: g === 'fren' ? -30 : 15, yayilim: 34, hiz: [140, 260], olcek: [0.24, 0.42], olcekSon: 2.4, omur: [0.45, 0.85], alfa: 0.6, renk: [0xffffff, 0xece8e4], yercekimi: -60 });
  }
  function hizCizgisi() {
    const P = PX(), b = boga, c = new P.Graphics().roundRect(-160, -3, 160, 6, 3).fill({ color: 0xfff6e8 });
    c.position.set(b.x - rnd(140, 260) * G.BS, seritY(b.serit) + b.yy - rnd(40, 300) * G.BS); c.omur = 0.22; c.alpha = 0.5; k.parca.addChild(c); cizgiler.push(c);
  }
  function tozBulut(x, y, n) {
    S.Efekt.patlat('toz', x, y - 6, { katman: k.parca, adet: n * 3, doku: DUST, olcek: [0.35, 0.75], olcekSon: 1.7, hiz: [40, 200], yon: -120, yayilim: 120, alfa: 0.7, renk: [0xffffff, 0xf0e0c8] });
  }

  // ---- the cut-out puppet (fallback, ?boga=kukla): art/qa/rig.json, legs behind the body, the bell on its own spring ----
  const KAFA = { kararli: 'determined', buhar: 'steam', ofke: 'furious', sevinc: 'joy', sersem: 'dazed' };
  const BACAK = { 'bull-leg-near-hind': 0, 'bull-leg-far-hind': 0.12, 'bull-leg-near-front': 0.5, 'bull-leg-far-front': 0.62 };
  function kuklaKur(b) {
    const P = PX(), R = RIG.parts, kb = G.BS * 0.33 / 0.8 * 1.02, rig = new P.Container(); rig.scale.set(kb); rig.pivot.set(406, RIG.ground_y); rig.visible = false;
    const govde = new P.Container(); rig.addChild(govde); b.rig = rig; b.govde = govde; b.bacak = {}; b.faz = 0; b.zilA = 0; b.zilV = 0; b.kuyrukA = 0; b.kuyrukV = 0; b.kafaRot = 0;
    for (const ad of RIG.order) {
      if (ad.startsWith('bull-head')) { const kap = new P.Container(); b.kafaKap = kap; b.kafaS = new P.Sprite(); kap.addChild(b.kafaS); b.zil = spr('rig/bell', ZIL.bell.pivot[0] / ZIL.bell.w, ZIL.bell.pivot[1] / ZIL.bell.h); kap.addChild(b.zil); govde.addChild(kap); continue; }
      const p = R[ad], s = spr('bull/' + ad, p.pivot[0] / p.size[0], p.pivot[1] / p.size[1]); s.position.set(p.pos[0] + p.pivot[0], p.pos[1] + p.pivot[1]); govde.addChild(s);
      if (ad === 'bull-body') b.body = s; else if (ad === 'bull-tail') b.kuyruk = s; else { b.bacak[ad] = s; if (/far/.test(ad)) s.tint = 0xcab8b0; }
    }
    b.ic.addChild(rig); kuklaKafa('kararli');
  }
  function kuklaKafa(ad) {
    const b = boga; if (!b.rig || b.kafa === ad) return; b.kafa = ad;
    const n = 'bull-head-' + KAFA[ad], p = RIG.parts[n] || RIG.parts['bull-head-determined'], t = tex('rig/head-' + KAFA[ad]);
    b.kafaKap.position.set(p.pos[0] + p.pivot[0], p.pos[1] + p.pivot[1]); b.kafaS.texture = t; b.kafaS.anchor.set(p.pivot[0] / t.width, p.pivot[1] / t.height);
    const z = ZIL[KAFA[ad]].hold; b.zil.position.set(z[0] - p.pivot[0], z[1] - p.pivot[1]);
  }
  function kuklaAdim(dt, kos) {
    const b = boga, s = dt / 1000; b.faz += s * (kos ? 2.8 : 0.5);
    for (const [ad, f] of Object.entries(BACAK)) if (b.bacak[ad]) b.bacak[ad].rotation = (kos ? Math.sin(TAU * (b.faz + f)) * 32 : 0) * RAD;
    b.govde.y = kos ? -Math.pow(Math.sin(TAU * (b.faz + 0.25)), 2) * 22 : Math.sin(TAU * b.zaman / 2.4) * 3;
    b.govde.rotation = (kos ? Math.sin(TAU * b.faz) * 2.6 : 0) * RAD;
    const onceki = b.kafaRot; b.kafaRot = (kos ? Math.sin(TAU * b.faz - 0.9) * 5.5 : Math.sin(TAU * b.zaman / 3.1) * 3) * RAD; b.kafaKap.rotation = b.kafaRot;
    const surus = (b.kafaRot - onceki) / Math.max(s, 0.001) + (kos ? Math.cos(TAU * b.faz) * 1.2 : 0);
    b.zilV += (-b.zilA * 90 - b.zilV * 6 - surus * 3.5) * s; b.zilA = clamp(b.zilA + b.zilV * s, -0.55, 0.55); b.zil.rotation = b.zilA;
    const kh = kos ? -0.35 + Math.sin(TAU * b.faz) * 0.25 : Math.sin(TAU * b.zaman / 1.9) * 0.18;
    b.kuyrukV += ((kh - b.kuyrukA) * 70 - b.kuyrukV * 7) * s; b.kuyrukA += b.kuyrukV * s; b.kuyruk.rotation = b.kuyrukA;
  }

  // ===================================================================================================================
  // 3. the shopkeeper (painted poses; the code gives her the life: bob, squash on every pose change, the flung arc)
  // ===================================================================================================================
  function teyzeKur() {
    const P = PX(), v = new P.Container(), pozlar = {};
    for (const [ad, d, ax, ay] of [['bosta', 'aunt/aunt-idle', 138 / 313, 407 / 412], ['dur', 'aunt/aunt-block', 180 / 362, 528 / 532], ['savrul', 'aunt/aunt-flung', 0.5, 0.5], ['dik', 'aunt/aunt-stop', 184 / 369, 408 / 412]]) {
      const s = spr(d, ax, ay); s.scale.set(G.teyzeK); s.visible = false; if (ad === 'savrul') s.y = -266 * G.teyzeK; v.addChild(s); pozlar[ad] = s;
    }
    teyze = { view: v, pozlar, poz: null, x: 0, y: 0, zaman: 0, zip: 0, odak: false, gen: 0 };
    v.visible = false; k.sahne.addChild(v);
  }
  function teyzePoz(ad) {
    const t = teyze; if (t.poz === ad) return; t.poz = ad; for (const [n, s] of Object.entries(t.pozlar)) s.visible = n === ad; t.zip = 1;
    SO.sayac.poz['teyze-' + ad] = (SO.sayac.poz['teyze-' + ad] || 0) + 1;
  }
  function teyzeAdim(dt) {
    const t = teyze; if (!t || !t.view.visible) return; const s = dt / 1000; t.zaman += s;
    if (t.zip > 0) t.zip = Math.max(0, t.zip - s * 7);
    const z = t.zip, cur = t.pozlar[t.poz]; if (!cur) return;
    const nefes = Math.sin(TAU * t.zaman / (t.poz === 'dur' ? 0.5 : 1.6));
    let sy = 1 - 0.12 * z + 0.015 * nefes;
    if (t.poz === 'bosta') cur.rotation = Math.sin(TAU * t.zaman / 1.4) * 0.035;          // sweeping to and fro
    else if (t.poz === 'dur') { cur.rotation = Math.sin(TAU * t.zaman * 2.2) * 0.03; sy += 0.02 * Math.sin(TAU * t.zaman * 4.4); }
    else if (t.poz === 'dik') cur.rotation = Math.sin(TAU * t.zaman / 2.2) * 0.012;
    t.view.scale.set(1 + 0.1 * z, sy);
    t.view.position.set(t.x, t.y); t.view.zIndex = 99 + t.y;
  }

  // ===================================================================================================================
  // 4. the live number over the bull's head (kit digit atlas), the run track at the top, the lives (Stampede)
  // ===================================================================================================================
  function sayiKur() {
    sayi = S.Efekt.sayi(S.Efekt.sayiAtlas(RAKAM, tex('rakam')), { yukseklik: 76, hizala: 0.5, bicim: v => fmtX(v) });
    sayi.kur(0); ust.addChild(sayi.view); sayi.taban = 1; sayi.sars = 0; sayi.ek = 1;
  }
  // value in hundredths of the base bet -> '×0', '×1.25', '×120.5', '×2,500'
  function fmtX(v) {
    if (!(v > 0)) return '×0';
    const x = v / 100;
    if (x >= 1000) return '×' + Math.floor(x).toLocaleString('en-US');
    if (x >= 100) return '×' + trim(x, 1);
    return '×' + trim(x, 2);
  }
  const trim = (v, d) => { const p = 10 ** d; return String(Math.floor(v * p + 1e-6) / p); };
  // The run track (Tur 3, chief: the marker sat on the plate circle, a second bull icon stood at the start, the throne looked like
  // one more vase): one rail with the five stops in the run's order, teacups -> plates -> vases -> imperial hall (the guardian lion)
  // -> the throne (the crown, the largest ring); ONE marker, the bull's face in the picked temper, rides under the rail (never on a
  // stop) with a small gold notch pointing up at its place; the rail fills gold behind it.
  const IZ_DURAK = ['ui/icon-teacup', 'ui/icon-plate', 'ui/icon-vase', 'items/item-lion', 'ui/icon-crown'];
  function izKur() {
    const P = PX(), v = new P.Container(); iz = { view: v, ikon: [], ilerleme: 0, hedef: 0, cizgi: new P.Graphics(), dolu: new P.Graphics(), W: 560 };
    v.addChild(iz.cizgi, iz.dolu);
    IZ_DURAK.forEach((ad, i) => {
      const son = i === IZ_DURAK.length - 1, r = son ? 30 : 24;
      const kap = new P.Container(), halka = new P.Graphics().circle(0, 0, r + 2).fill({ color: 0x0e0602 }).circle(0, 0, r).fill({ color: 0x2a1408 })
        .circle(0, 0, r).stroke({ color: son ? 0xe9bd62 : 0xb9821f, width: son ? 3.5 : 2.5 });
      const isik = spr('yumusak'); isik.tint = 0xffd23a; isik.blendMode = 'add'; isik.scale.set(son ? 1.25 : 1); isik.alpha = 0;
      const s = spr(ad); s.scale.set((son ? 44 : 36) / Math.max(s.texture.width, s.texture.height)); s.tint = 0x8d7c6a;
      kap.addChild(isik, halka, s); kap.isik = isik; kap.s = s; kap.r = r; v.addChild(kap); iz.ikon.push(kap);
    });
    // the marker: a gold notch on top, the face in a dark ring
    const bas = new P.Container(), ok = new P.Graphics().poly([0, -22, -6, -14, 6, -14]).fill({ color: 0xffd86a });
    const zemin = new P.Graphics().circle(0, 0, 19).fill({ color: 0x0e0602 }).circle(0, 0, 18).stroke({ color: 0xe9bd62, width: 2.5 });
    const yuz = spr('ui/face-angry'); yuz.scale.set(40 / yuz.texture.width);
    bas.addChild(ok, zemin, yuz); iz.bas = bas; iz.yuz = yuz; v.addChild(bas);
    ust.addChild(v); izCiz();
    // the game's logo on the stage (Tur 4): wide windows top left (~20 % of the width), tall ones small under the run track
    logoSp = spr('ui/logo-k', 0, 0); logoSp.alpha = 0; ust.addChild(logoSp);     // shown when the welcome screen goes (logoAc): never twice on screen
  }
  function izCiz() {
    const W = iz.W, n = iz.ikon.length;
    iz.cizgi.clear().roundRect(-W / 2 - 4, -5, W + 8, 10, 5).fill({ color: 0x0e0602, alpha: 0.85 }).roundRect(-W / 2 - 4, -5, W + 8, 10, 5).stroke({ color: 0x8a5a1c, width: 1.5 });
    iz.ikon.forEach((c, i) => c.position.set(-W / 2 + W * i / (n - 1), 0));
  }
  function izAdim(dt) {
    if (!iz) return; const W = iz.W, t = performance.now();
    iz.ilerleme += (iz.hedef - iz.ilerleme) * Math.min(1, dt / 160);
    const x = -W / 2 + W * clamp(iz.ilerleme, 0, 1);
    iz.dolu.clear().roundRect(-W / 2, -3, Math.max(6, x + W / 2), 6, 3).fill({ color: 0xffd86a });
    iz.bas.position.set(x, IZ_ALT + Math.sin(t / 110) * (durum.mesgul ? 2 : 0.6));
    for (const c of iz.ikon) c.isik.alpha = c.yanik ? 0.5 + 0.22 * Math.sin(t / 300 + c.x) : 0;
    iz.yuz.rotation = Math.sin(t / 900) * 0.05;
  }
  const IZ_ALT = 58;   // the marker's centre under the rail: the throne ring reaches 32, the notch's tip 36 (never touched)
  function izYak(i) {
    const c = iz.ikon[i]; if (!c || c.yanik) return; c.yanik = true; c.s.tint = 0xffffff;
    T(0.35, kk => { c.scale.set(1 + 0.3 * Math.sin(Math.PI * kk)); }, S.ease.out);
  }
  function izSifirla() { iz.hedef = 0; iz.ilerleme = 0; for (const c of iz.ikon) { c.yanik = false; c.s.tint = 0x8d7c6a; c.scale.set(1); } }
  function canKur() {
    const P = PX(), v = new P.Container(); canlar = { view: v, ikon: [] };
    for (let i = 0; i < 3; i++) { const s = spr('props/red-cape'); s.scale.set(44 / s.texture.width); s.x = (i - 1) * 50; v.addChild(s); canlar.ikon.push(s); }
    v.visible = false; ust.addChild(v);
  }
  function canGoster(n) { canlar.view.visible = durum.stampede; canlar.ikon.forEach((s, i) => { s.alpha = i < n ? 1 : 0.2; s.tint = i < n ? 0xffffff : 0x444444; }); }

  // ===================================================================================================================
  // 5. per tick: the camera, the parallax, the decor; ambient life
  // ===================================================================================================================
  function oyunAdim(dt) {
    if (!dunya) return;
    bogaAdim(dt); teyzeAdim(dt); zoomAdim(dt);
    const b = boga, lead = b.durum === 'kos' ? 0.05 : 0, sk = G.seritK[b.serit], L = b.x - 300 * sk, R0 = b.x + 290 * sk;
    let h = b.x - cam.Vw * (cam.a - lead);
    // the shopkeeper in the aisle: both of them in the frame (she is never cut, never off screen while she blocks or stops him)
    if (teyze.odak && teyze.view.visible) { const R = teyze.x + 120; h = R - L + 60 <= cam.Vw ? (L + R) / 2 - cam.Vw / 2 : L - 30; }
    // the bull is always whole in the frame (tail to horns)
    h = clamp(h, R0 + 30 - cam.Vw, L - 30);
    cam.hedef = h;
    cam.x += (cam.hedef - cam.x) * Math.min(1, dt / (teyze.odak ? 70 : 95));
    kameraUygula(); dekorUret(); sayiYer();
    // the blurred foreground never hides a character: a piece in front of the bull or the shopkeeper fades back
    const ox = -cam.x * 1.4;
    for (const c of k.on.children) {
      if (c.lx === undefined) continue; const sx = c.lx + ox, w = c.width * 0.5;
      const ort = (x, r) => sx + w > x - cam.x - r && sx - w < x - cam.x + r;
      const ust = ort(b.x, 300) || (teyze.view.visible && ort(teyze.x, 130));
      c.alpha += ((ust ? 0.28 : 1) - c.alpha) * Math.min(1, dt / 120);
    }
  }
  function kameraUygula() {
    const f = { tavan: 0.55, duvar: 0.55, avize: 0.78, isik: 0.78, zemin: 1, sahne: 1, parca: 1, on: 1.4 };
    // the camera never stands quite still: a slow hand-held drift (ambient clock), so the parallax layers slide against each other
    const sx = Math.sin(ortamT * TAU / 8.5) * 26 + Math.sin(ortamT * TAU / 3.1) * 5, sy = Math.sin(ortamT * TAU / 6.3) * 7;
    for (const [ad, c] of Object.entries(f)) if (k[ad]) { k[ad].x = -(cam.x + sx) * c; k[ad].y = -sy * (c - 0.5); }
    for (const w of [k.duvarA, k.duvarB, k.ustBant]) { w.x = cam.x * 0.55 - 100; w.width = cam.Vw + 400; w.tilePosition.x = -(cam.x * 0.55 - 100); }
    k.ustBant.tileScale.set((G.duvarAlt - G.duvarUst) / tex('world/wall-teacups').height);
    k.zeminT.x = cam.x - 100; k.zeminT.width = cam.Vw + 400; k.zeminT.tilePosition.x = -(cam.x - 100);
    // ceiling beams (they pass with the wall)
    const kx0 = Math.floor((cam.x * 0.55 - 200) / 420) * 420; k.kiris.clear();
    for (let x = kx0; x < cam.x * 0.55 + cam.Vw + 400; x += 420) k.kiris.rect(x, G.tavanUst, 34, G.duvarUst - G.tavanUst).fill(0x1a0e07);
  }
  function sayiYer() {
    if (!sayi || !boga) return;
    const b = boga, h = basNoktasi(), g = b.ic.toGlobal({ x: h.x, y: h.y - 64 }), l = ust.toLocal(g);
    const ustSinir = (SO.izAlt || 80) + 46 * sayi.taban;
    const sx = sayi.sars ? rnd(-1, 1) * sayi.sars : 0, sy = sayi.sars ? rnd(-1, 1) * sayi.sars * 0.6 : 0;
    sayi.view.position.set(l.x + sx, Math.max(ustSinir, l.y) + sy);
    sayi.view.scale.set(sayi.taban * sayi.ek);
    if (canlar.view.visible) canlar.view.position.set(sayi.view.x, sayi.view.y - 70 * sayi.taban);
  }
  let ortamT = 0, ortamToz = null;
  function ortamAdim(dt) {
    if (!dunya) return; const t = (ortamT += dt / 1000);
    let i = 0;
    for (const v of k.avize.children) {
      if (!v.av) continue; const r = Math.sin(t * TAU / 4.6 + v.faz) * v.genlik * RAD; v.rotation = r;
      v.hale.alpha = 0.24 + 0.08 * Math.sin(t * 5.3 + v.faz) * Math.sin(t * 2.1 + v.faz * 2);
      const h = k.havuz[i++ % 4]; if (h) { h.position.set(v.x - Math.sin(r) * 280, 170); h.scale.set(5.5, 4.2); h.alpha = 0.1 + 0.05 * Math.sin(t * 3.1 + v.faz); }
    }
    for (let j = 0; j < k.yansima.length; j++) { const r = k.yansima[j], per = cam.Vw / 3; r.position.set(cam.x + ((j + 0.5) * per - (cam.x * 0.22) % per + per) % cam.Vw, G.zeminUst + 80 + j * 55); r.alpha = 0.07 + 0.04 * Math.sin(t * 1.7 + j); }
    for (const r of raflar) if (!r.kirik) for (const e of r.esya) if (!e.destroyed) e.rotation = Math.sin(t * 2.3 + e.faz) * 0.007;
    izAdim(dt);
    if (ortamToz) { ortamToz.x = cam.x + cam.Vw * 0.5; ortamToz.y = 220; }
    if (st && st.isinTut) st.isinTut.rotation = t * 0.2;
  }
  function yasamKur() {
    // dust motes floating in the chandelier light, all the time, everywhere
    ortamToz = S.Efekt.yayici('koz', { katman: k.parca, oran: 16, alan: [2000, 620], renk: [0xffe6b0, 0xffffff], olcek: [0.05, 0.12], hiz: [6, 22], yercekimi: -4, omur: [3, 6], alfa: 0.55, ambient: true });
    ortamToz.baslat();
    S.Efekt.ortam.yasam({ aralik: [0.8, 2.2], ilk: 0.8, olaylar: [
      { agirlik: 3, yap: () => takirti() },
      { agirlik: 2, yap: () => parilti() },
      { agirlik: 3, yap: () => { if (!durum.mesgul && boga.durum === 'bosta') { boga.kazi = 1.2; sfx('hoof', { vol: 0.45 }); } } },
      { agirlik: 2, yap: () => { if (!durum.mesgul && boga.durum === 'bosta') { buhar(); sfx('snort', { vol: 0.5 }); } } },
    ] });
  }
  function takirti() {
    const r = raflar.filter(x => !x.kirik && x.x > cam.x && x.x < cam.x + cam.Vw); if (!r.length) return; const e = pick(pick(r).esya); if (!e || e.destroyed) return;
    const y0 = e.y; return S.tween(0.5, kk => { if (e.destroyed) return; e.y = y0 - Math.abs(Math.sin(kk * Math.PI * 3)) * 5 * (1 - kk); }, S.ease.lin, { ambient: true });
  }
  function parilti() {
    const r = raflar.filter(x => !x.kirik && x.x > cam.x && x.x < cam.x + cam.Vw); if (!r.length) return; const e = pick(pick(r).esya); if (!e || e.destroyed) return;
    const g = k.parca.toLocal(e.toGlobal({ x: 0, y: -e.texture.height * 0.6 }));
    S.Efekt.patlat('isilti', g.x, g.y, { katman: k.parca, adet: 2, olcek: [0.35, 0.6], ambient: true });
  }

  // ===================================================================================================================
  // 6. layout
  // ===================================================================================================================
  function diz() {
    const Y = S.yerlesim; if (!Y || !dunya) return;
    const yon = Y.layout === 'port' ? 'port' : 'land'; durum.yon = yon;
    let f = { x: Y.gorunen.x, y: Y.gorunen.y, w: Y.gorunen.w, h: Y.gorunen.h * (yon === 'port' ? 0.8 : 0.87) };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - Y.x) / Y.k, y: (bolge.free.y - Y.y) / Y.k, w: bolge.free.w / Y.k, h: bolge.free.h / Y.k };
    // portrait (Tur 3, chief: "the upper half is still mostly empty wall"): the camera is 720 units wide (was 900; the bull ~30 %
    // bigger, less wall above); it widens by itself while the shopkeeper faces the bull, so both stay whole (zoomAdim)
    const s = yon === 'port' ? clamp(Math.min(f.w / PORT_VW, f.h / (G.icerikAlt - G.icerikUst)), 0.3, 2) : clamp(f.h / (G.icerikAlt - G.icerikUst), 0.3, 2);
    cam.s = s; cam.sTaban = s; cam.Vw = Y.gorunen.w / s; cam.Vh = Y.gorunen.h / s; cam.a = yon === 'port' ? 0.34 : 0.3;
    cam.alt = f.y + f.h; cam.gx = Y.gorunen.x;
    // how much wall shows above the crown moulding: tall windows get the high cabinets and the chandeliers come down into it
    const ustY = G.icerikAlt - (f.y + f.h - Y.gorunen.y) / s; cam.ustBos = ustY < G.duvarUst - 200;
    cam.avizeY = cam.ustBos ? Math.max(ustY + 260, -360) : G.duvarUst - 6;
    for (const c of k.avize.children) if (c.av) c.y = cam.avizeY;
    if (!cam.ustBos) for (const c of [...k.duvar.children]) if (c.vitrin) c.destroy({ children: true });
    dunya.scale.set(s); dunya.position.set(Y.gorunen.x, f.y + f.h - G.icerikAlt * s);
    SO.serbest = f; SO.olcek = s;
    // the run track: under the kit's top strip (TOTAL x / BEST), centred
    const canliEl = typeof document !== 'undefined' && document.querySelector('[data-ui="canli"]');
    let ustBos = f.y + 8;
    if (canliEl && canliEl.getClientRects().length) { const r = canliEl.getBoundingClientRect(), host = canliEl.closest('[data-ui="root"]'), hr = host ? host.getBoundingClientRect() : { top: 0 }; ustBos = Math.max(ustBos, (r.bottom - hr.top - Y.y) / Y.k + 4); }
    // the track: rail centre 34 units under its top (the throne ring), the marker reaches 34 + 58 + 21: ~119 units with a margin
    const izS = yon === 'port' ? clamp(f.w / 470, 0.6, 1.3) : clamp(f.h / 640, 0.46, 1.3);
    iz.W = clamp((f.w / izS) * (yon === 'port' ? 0.8 : 0.38), 200, 560); izCiz();
    iz.view.scale.set(izS); iz.view.position.set(f.x + f.w / 2, ustBos + 34 * izS);
    SO.izAlt = ustBos + 119 * izS;
    if (logoSp) {
      const lw = yon === 'port' ? f.w * 0.36 : f.w * 0.2, lk = lw / logoSp.texture.width; logoSp.scale.set(lk);
      if (yon === 'port') { logoSp.position.set(f.x + (f.w - lw) / 2, SO.izAlt + 2); SO.izAlt += logoSp.texture.height * lk + 6; }
      else {
        // under the jurisdiction strip when it shows (top left)
        const jur = typeof document !== 'undefined' && document.querySelector('[data-ui="jur"]');
        let y0 = f.y + Math.max(4, f.h * 0.012);
        if (jur && jur.getClientRects().length && !jur.hidden) { const r = jur.getBoundingClientRect(), hr = (jur.closest('[data-ui="root"]') || jur).getBoundingClientRect(); y0 = Math.max(y0, (r.bottom - hr.top - Y.y) / Y.k + 4); }
        logoSp.position.set(f.x + f.w * 0.012, y0);
      }
    }
    sayi.taban = clamp(s * 1.05, 0.62, 1.5);
    cam.x = boga ? boga.x - cam.Vw * cam.a : 0; cam.hedef = cam.x;
    kameraUygula(); dekorUret(); sayiYer();
    if (S.MANUAL) S.step(0);
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  const PORT_VW = 720;
  // portrait only: the camera widens while the shopkeeper blocks the aisle (bull tail to her broom must fit), then comes back
  function zoomAdim(dt) {
    if (!S.yerlesim || durum.yon !== 'port' || !cam.sTaban) return;
    const Y = S.yerlesim, b = boga, sk = G.seritK[b.serit];
    let vw = Y.gorunen.w / cam.sTaban;
    if (teyze.odak && teyze.view.visible) vw = Math.max(vw, teyze.x + 140 - (b.x - 300 * sk) + 70);
    const hedefS = Y.gorunen.w / vw, s = cam.s + (hedefS - cam.s) * Math.min(1, dt / 140);
    if (Math.abs(s - cam.s) < 1e-5) return;
    cam.s = s; cam.Vw = Y.gorunen.w / s; cam.Vh = Y.gorunen.h / s;
    dunya.scale.set(s); dunya.position.set(cam.gx, cam.alt - G.icerikAlt * s);
  }
  // the bull and the number in CSS px (tests compare them with the free area)
  function kutu() {
    const Y = S.yerlesim; if (!Y || !boga || !dunya || !S.app) return null;
    const b = boga, cur = b.goster === 'kare' ? b.kare : b.goster === 'kukla' ? b.rig : b.pozlar[b.goster];
    const kb = cur.getBounds(), cv = S.app.canvas, cr = cv.getBoundingClientRect(), host = document.querySelector('[data-ui="root"]'), hr = host ? host.getBoundingClientRect() : cr;
    const kx = cv.clientWidth / S.app.screen.width, ky = cv.clientHeight / S.app.screen.height, dx = cr.left - hr.left, dy = cr.top - hr.top;
    const nb = sayi.view.getBounds();
    return { x: kb.x * kx + dx, y: kb.y * ky + dy, w: kb.width * kx, h: kb.height * ky, alt: (kb.y + kb.height) * ky + dy,
      sayi: { x: nb.x * kx + dx, y: nb.y * ky + dy, w: nb.width * kx, h: nb.height * ky }, pencere: [cv.clientWidth, cv.clientHeight] };
  }

  // ===================================================================================================================
  // 7. the event player (math/OLAYLAR.md)
  // ===================================================================================================================
  const TEMPO = { calm: 1.12, angry: 1, raging: 1, stampede: 1.3 };         // speed per mode: Calm and the Stampede run longer, so faster per step
  const KOSU_HIZ = 2400;                                                     // world units per second at tempo 1
  const BURUN_X = 230;                                                       // the horns' tip ahead of the bull's root (gallop frames)
  async function kosTo(x, sure) {
    const b = boga, x0 = b.x, d = x - x0; if (Math.abs(d) < 1) return;
    const t = sure !== undefined ? sure : Math.abs(d) / KOSU_HIZ;
    b.hiz = d / Math.max(0.05, t * tz());
    await T(t, kk => { b.x = x0 + d * kk; }, S.ease.lin);
  }
  function hedefRaf() {
    const b = boga, min = b.x + BURUN_X + 120;
    let r = raflar.filter(x => !x.kirik && x.x >= min).sort((a, c) => a.x - c.x)[0];
    if (!r) { sonRafX = Math.max(sonRafX, min); r = rafYap(sonRafX += G.rafAra, bolumAt(sonRafX)); }
    return r;
  }
  function sayiZincir(fn) { st.zincir = st.zincir.then(fn).catch(e => { console.error(e); }); return st.zincir; }
  function sayiGit(v, o) {
    o = o || {};
    return sayiZincir(async () => {
      const a = sayi.deger || 0; SO.sayac.sayi++;
      if (o.asagi) sayi.sars = 9;
      if (o.pop) T(0.3, kk => { sayi.ek = 1 + 0.45 * Math.sin(Math.PI * kk); }).then(() => { sayi.ek = 1; });
      await sayi.say(a, v, { sure: (o.sure || 0.22) * tz(), sonZiplama: true });
      sayi.sars = 0; sayi.kur(v);
      st.toplam = v; st.hooks.win({ total: v });
    });
  }
  // value coin: from the broken shelf to the number (the kit's flight with a trail); "+0.34" in the kit font on it
  function sikke(from, deger) {
    const P = PX(), c = new P.Container(), s = spr('props/coin-blank'); s.scale.set(62 / s.texture.width); c.addChild(s);
    const t = new P.Text({ text: '+' + trim(deger / 100, 2), style: { fontFamily: 'AB Saira', fontWeight: '700', fontSize: 30, fill: 0xffffff, stroke: { color: 0x3a1a00, width: 6, join: 'round' } } });
    t.anchor.set(0.5); t.y = -44; c.addChild(t);
    SO.sayac.sikke++;
    const g = ust.toLocal(k.parca.toGlobal(from));
    c.position.set(g.x, g.y); ust.addChild(c); sfx('coin');
    return S.Efekt.uc(g, { x: sayi.view.x, y: sayi.view.y }, { sprite: c, sure: 0.26 * tz(), yay: 0.35, renk: 0xffd23a, olcekSon: 0.6, katman: ust })
      .then(() => { if (!c.destroyed) c.destroy({ children: true }); sfx('count_up'); });
  }
  // a stamp ('×3', '×0.5', '×100'): pops big where it happened, then flies into the number
  async function damga(metin, from, renk, buyuk) {
    const P = PX(), c = new P.Container(); SO.sayac.damga++;
    const t = new P.Text({ text: metin, style: { fontFamily: 'AB Saira', fontWeight: '700', fontSize: buyuk ? 150 : 100, fill: renk || 0xffd23a, stroke: { color: 0x2a0d00, width: buyuk ? 16 : 12, join: 'round' },
      dropShadow: { color: 0x000000, alpha: 0.5, blur: 0, distance: 6, angle: Math.PI / 2 } } });
    t.anchor.set(0.5); t.skew.x = -0.17; c.addChild(t);
    const g = ust.toLocal(k.parca.toGlobal(from)); c.position.set(g.x, g.y); c.scale.set(0.2); ust.addChild(c);
    sfx('stamp');
    await T(0.13, kk => { c.scale.set(lerp(0.2, 1.1, S.ease.back(kk))); c.rotation = (1 - kk) * -0.3; });
    await W8(buyuk ? 0.45 : 0.05);
    await S.Efekt.uc({ x: c.x, y: c.y }, { x: sayi.view.x, y: sayi.view.y }, { sprite: c, sure: 0.18 * tz(), yay: 0.2, renk: renk || 0xffd23a, olcekSon: 0.4, katman: ust });
    if (!c.destroyed) c.destroy({ children: true });
  }
  // the porcelain flies: every piece leaves its board in 9 bits (its own picture cut), shards and splinters, dust, a shake
  function kirRaf(raf, altin) {
    raf.kirik = true; SO.sayac.kirik++;
    const zeminY = seritY(boga.serit) + 10;
    for (const e of raf.esya) {
      if (e.destroyed) continue;
      const g = k.parca.toLocal(e.toGlobal({ x: 0, y: -e.texture.height * 0.5 })), w = e.texture.width * e.scale.x, h = e.texture.height * e.scale.y;
      S.Efekt.patlat('kirik', g.x, g.y, { katman: k.parca, parcaDoku: e.texture, parca: 3, parcaBoyut: [w, h], adet: 0, zemin: zeminY + rnd(0, 50), sekme: 0.35, yercekimi: 1600, omur: [0.8, 1.2] });
      SO.sayac.parca += 9; e.destroy();
    }
    const m = k.parca.toLocal(raf.view.toGlobal({ x: 0, y: -raf.H * 0.55 }));
    S.Efekt.patlat('kirik', m.x, m.y, { katman: k.parca, doku: altin ? GOLD : SHARD, adet: altin ? 26 : 18, olcek: [0.25, 0.55], hiz: [380, 900], yon: -40, yayilim: 120, alan: [raf.W * 0.6, raf.H * 0.6],
      zemin: zeminY + 30, sekme: 0.3, yercekimi: 1700, omur: [0.8, 1.3], renk: [0xffffff, 0xe8e8f0] });
    S.Efekt.patlat('kirik', m.x, m.y + raf.H * 0.25, { katman: k.parca, doku: SPLINTER, adet: 8, olcek: [0.3, 0.55], hiz: [300, 700], yon: -50, yayilim: 110, zemin: zeminY + 30, sekme: 0.25, yercekimi: 1700, renk: [0xffffff, 0xd8c8b0] });
    S.Efekt.patlat('toz', m.x, m.y, { katman: k.parca, adet: 10, doku: DUST, olcek: [0.6, 1.1], olcekSon: 1.8, hiz: [80, 260], alfa: 0.65, renk: [0xfff4e4, 0xe6d6c0] });
    tozBulut(raf.x, zeminY - 40, 5);
    // the emptied unit shudders, tips back a little and stays there, broken and dimmed
    const sh = raf.sh; T(0.35, kk => { if (sh.destroyed) return; sh.rotation = Math.sin(kk * Math.PI * 3) * 0.06 * (1 - kk) + 0.03 * kk; sh.tint = 0xb0a094; });
    S.Efekt.sarsinti(altin ? 14 : 8, altin ? 0.45 : 0.28, { hedef: dunya });
    return m;
  }
  // the auntie runs in from the right and blocks the aisle (the same lead-in whether she will stop him or not)
  // the face-off (identical whether she will stop him or not): she runs in from the right and plants herself in his lane with the
  // broom raised, he skids to a halt in front of her and lowers his horns; the camera frames both; only then the charge
  async function teyzeGir() {
    const t = teyze, b = boga, ara = clamp(cam.Vw * 0.5, 470, 720), yol = 240, hedefX = b.x + yol + ara;
    t.gen++; t.view.visible = true; t.odak = true; t.y = seritY(b.serit) - 2; t.x = Math.max(hedefX + 260, cam.x + cam.Vw + 160); teyzePoz('dur');
    sfx(Math.random() < 0.5 ? 'auntie_shriek' : 'auntie_grunt');
    const x0 = t.x;
    await Promise.all([T(0.3, kk => { t.x = lerp(x0, hedefX, S.ease.out(kk)); }), kosTo(hedefX - ara, 0.3)]);
    bogaDurum('ofke'); b.hiz = 0; tozBulut(b.x + 150, seritY(b.serit), 3); sfx('snort');
    await W8(0.34);
    bogaDurum('tosla');
    return hedefX;
  }
  function basla(hooks) { if (st.basladi) return; st.basladi = true; hooks.spinStart({ first: true, free: false }); }

  const OLAY = {
    // the run starts: the shop is set back to its door if the last run ended somewhere; he paws, snorts and charges
    async kosu(e, sonraki, hooks) {
      basla(hooks);
      if (st.sifirla) { SO.sayac.gecis++; await S.Efekt.gecis.silme({ yon: 'sag', renk: 0x140d0a, sure: 0.2 * tz(), acSure: 0.24 * tz(), orta: () => dunyaSifirla() }); }
      SO.kosuldu = true;
      durum.stampede = e.can > 1; durum.can = e.can;
      sayi.kur(0); izSifirla();
      if (durum.stampede) {
        if (hooks.ozelTur) hooks.ozelTur({ kind: 'stampede', ad: 'Stampede' });
        boga.pelerin.visible = true; canGoster(e.can);
        if (root.Ses && root.Ses.muzik) root.Ses.muzik('bonus');
        S.Efekt.gecis.renk(0xc8202c, { guc: 0.08, vinyet: 0.3, sure: 0.4 });
        sfx('cape');
      }
      bogaDurum('ofke'); boga.kazi = 0.6; sfx('snort'); sfx('hoof');
      if (teyze.view.visible) { teyzePoz('dur'); sfx('auntie_shriek'); }
      await W8(0.3);
      sfx('bellow'); S.Efekt.vurusZoom(0.04, 0.3, { hedef: dunya });
      bogaDurum('kos'); dongu('gallop_loop', true);
      if (teyze.view.visible) { const t = teyze, x0 = t.x, g = ++t.gen; T(0.5, kk => { if (t.gen === g) t.x = x0 + kk * 1100; }).then(() => { if (t.gen === g) t.view.visible = false; }); }
    },
    // a new section: its arch comes in from the right, its sign names it; passing under it lights its icon on the run track
    async bolum(e) {
      SO.sayac.bolum++;
      const b = boga; let kem, ax;
      if (e.s === 0 && kemer0) { kem = kemer0; ax = kem.x; }
      else { ax = Math.max(b.x + 760, cam.x + cam.Vw + 240); kem = kemerYap(ax, e.s); }
      bolumX[e.s] = ax; if (e.s > 0) sonRafX = Math.max(sonRafX, ax - G.rafAra + 360);
      // nothing of the old section stands beyond the arch
      for (let i = raflar.length - 1; i >= 0; i--) if (raflar[i].x > ax - 300 && !raflar[i].kirik && raflar[i].bolum !== e.s) { raflar[i].view.destroy({ children: true }); raflar.splice(i, 1); }
      await kosTo(ax - 60, Math.max(0.18, (ax - 60 - b.x) / (KOSU_HIZ * 1.6)));
      durum.bolum = e.s;
      sfx(e.s === 0 ? 'door_burst' : 'section_gate'); izYak(e.s); duvarGec(e.s);
      if (kem.tabela) { const tb = kem.tabela; T(0.7, kk => { tb.rotation = Math.sin(kk * Math.PI * 4) * 0.1 * (1 - kk); }); }
      S.Efekt.patlat('isilti', ...xy(k.parca.toLocal(kem.toGlobal({ x: 0, y: -G.kemerH * 0.8 }))), { katman: k.parca, adet: 12, olcek: [0.5, 0.9], alan: [300, 80] });
    },
    async adim(e) {
      const b = boga;
      iz.hedef = (e.k + 1) / 24;
      st.tz = st.tz0 / (1 + 0.045 * Math.min(e.k, 22));      // he gets faster the further he gets (played steps only)
      if (e.tur === 'raf' || e.tur === 'vazo') {
        const raf = hedefRaf(), altin = e.tur === 'vazo';
        let gv = null;
        if (altin) {      // the gold vase: it rises onto this shelf glowing as he lowers his horns (its own step only)
          gv = spr('props/golden-vase', 172 / 333, 416 / 420); gv.scale.set(0.42); gv.position.set(0, -raf.H * 0.25); gv.alpha = 0; raf.view.addChild(gv);
          const hale = spr('yumusak'); hale.tint = 0xffc24a; hale.blendMode = 'add'; hale.scale.set(1.7); hale.position.set(0, -raf.H * 0.25 - 90); hale.alpha = 0; raf.view.addChild(hale);
          sfx('bell', { semis: 5 });
          T(0.28, kk => { gv.alpha = kk; gv.y = -raf.H * 0.25 - 14 * Math.sin(Math.PI * kk); hale.alpha = 0.32 * kk; });
          S.Efekt.patlat('isilti', ...xy(k.parca.toLocal(raf.view.toGlobal({ x: 0, y: -raf.H * 0.45 }))), { katman: k.parca, adet: 10, olcek: [0.5, 1], alan: [120, 160] });
        }
        await kosTo(raf.x - BURUN_X - 60);
        bogaDurum('tosla');
        await kosTo(raf.x - BURUN_X + 40, 0.06);
        const m = kirRaf(raf, altin);
        sfx(altin ? 'gold_vase' : KIRIK_SES[raf.bolum], { tier: altin ? 2 : 0 });
        if (Math.random() < 0.3) sfx('bell');
        if (altin) {
          SO.sayac.vazo++;
          if (gv) { const gg = k.parca.toLocal(gv.toGlobal({ x: 0, y: -gv.texture.height * 0.5 })); S.Efekt.patlat('kirik', gg.x, gg.y, { katman: k.parca, parcaDoku: gv.texture, parca: 3, parcaBoyut: [gv.width, gv.height], adet: 0, zemin: seritY(b.serit) + 20, yercekimi: 1500 }); gv.destroy(); }
          // a short warm flash only: the bull and the stamp stay readable (the owner dislikes glare)
          S.Efekt.isinlar(m.x, m.y, { yaricap: 340, renk: 0xffb040, alfa: 0.18, katman: k.parca, sure: 0.7 * tz() });
          S.Efekt.sokHalkasi(m.x, m.y, { yaricap: 240, renk: 0xffe2a0, sure: 0.35, katman: k.parca });
          await W8(0.06); bogaDurum('kos');
          // the stamp flies into the number while he runs on (the number's chain keeps every change in the book's order)
          await Promise.all([kosTo(b.x + 300, 0.34), sayiZincir(() => damga('×' + e.deger, m, 0xffd23a, false))]); sayiGit(e.x, { pop: true, sure: 0.22 });
        } else {
          // the number changes in the book's order: the chain waits for this coin to land, then counts
          const uc = sikke({ x: m.x, y: m.y - 40 }, e.deger); sayiZincir(() => uc); sayiGit(e.x);
          await W8(0.05); bogaDurum('kos');
        }
      } else if (e.tur === 'catlak') {
        // a cheap chipped plate drops from the shelf ahead into his path; he brakes on it and skids: the total is halved
        SO.sayac.catlak++;
        const px = b.x + 700, py = seritY(b.serit) + 6, p = spr('props/cracked-plate', 190 / 379, 372 / 377); p.scale.set(0.26); p.position.set(px, G.rafY - 300); p.zIndex = 60 + py; k.sahne.addChild(p); nesneler.push(p);
        sfx('crack_slip');
        await Promise.all([T(0.26, kk => { p.y = lerp(G.rafY - 300, py, kk * kk); p.rotation = kk * 2 * Math.PI; }, S.ease.lin), kosTo(px - BURUN_X - 40, 0.28)]);
        S.Efekt.patlat('kirik', px, py - 40, { katman: k.parca, parcaDoku: p.texture, parca: 3, parcaBoyut: [p.width, p.height], adet: 0, zemin: py + 6, yercekimi: 1500 }); p.visible = false;
        bogaDurum('fren'); tozBulut(b.x + 120, py, 4);
        const x0 = b.x; await T(0.26, kk => { b.x = x0 + 170 * S.ease.out(kk); });
        sayiZincir(() => { sfx('number_down'); return damga('×0.5', { x: px, y: py - 300 }, 0xff5a36, false); }); sayiGit(e.x, { asagi: true, sure: 0.24 });
        bogaDurum('kos');
      } else if (e.tur === 'muz') {
        // a banana peel slides in along the floor; he slips, spins out and lands in another lane
        SO.sayac.muz++;
        const hedefX = b.x + 700, y0 = seritY(b.serit), m = spr('props/banana-peel', 214 / 420, 216 / 220); m.scale.set(0.24); m.position.set(cam.x + cam.Vw + 120, y0 + 4); m.zIndex = 60 + y0; k.sahne.addChild(m); nesneler.push(m);
        const mx0 = m.x;
        await Promise.all([T(0.26, kk => { m.x = lerp(mx0, hedefX, S.ease.out(kk)); m.rotation = (1 - kk) * -2; }), kosTo(hedefX - 120, 0.28)]);
        sfx('banana'); m.visible = false; bogaDurum('kay');
        const eski = b.serit, yeni = e.serit, x0 = b.x;
        await T(0.36, kk => { b.x = x0 + 280 * kk; b.yy = (G.serit[yeni] - G.serit[eski]) * S.ease.inOut(kk) - Math.sin(Math.PI * kk) * 50; });
        b.serit = yeni; b.yy = 0; tozBulut(b.x, seritY(yeni), 5); sfx('hoof');
        bogaDurum('kos');
      } else if (e.tur === 'teyze') {
        // she blocks the aisle with her broom... and he barrels past: she spins off, comic
        const hx = await teyzeGir();
        await kosTo(hx - 300, 0.14);
        SO.sayac.teyzeGecti++;
        teyze.odak = false; teyzePoz('savrul'); sfx('tumble'); sfx('auntie_shriek'); sfx('broom', { vol: 0.6 });
        S.Efekt.sarsinti(6, 0.25, { hedef: dunya });
        const t = teyze, tx = t.x, ty = t.y, g = t.gen;
        T(0.75, kk => { if (t.gen !== g) return; t.x = tx + 560 * kk; t.y = ty - Math.sin(Math.PI * Math.min(1, kk * 1.2)) * 340 - kk * 60; t.pozlar.savrul.rotation = kk * 7; }).then(() => { t.pozlar.savrul.rotation = 0; if (t.gen === g) t.view.visible = false; });
        bogaDurum('kos'); await kosTo(hx + 60, 0.18);
      }
    },
    // she stops him: the broom, the stars; in a Stampede the red cape gets him up while lives are left
    async dur(e) {
      const b = boga, hx = await teyzeGir();
      await kosTo(hx - 400, 0.14);
      SO.sayac.dur++;
      sfx('broom'); sfx('auntie_grunt'); dongu('gallop_loop', false);
      S.Efekt.sarsinti(10, 0.35, { hedef: dunya });
      const s0 = b.x; b.hiz = 0;
      bogaDurum('sendele'); sfx('stun');
      await T(0.24, kk => { b.x = s0 - 70 * S.ease.out(kk); b.eg = -0.1 * Math.sin(Math.PI * kk); });
      b.eg = 0; durum.can = e.can;
      if (e.can > 0) {
        teyzePoz('dik');
        await W8(0.3);
        // the red cape: one life is spent, he shakes it off and charges again; she hops out of the way
        SO.sayac.pelerin++;
        const ik = canlar.ikon[e.can]; if (ik) T(0.3, kk => { ik.alpha = 1 - 0.8 * kk; ik.tint = 0x444444; });
        sfx('cape'); b.zip = 1;
        S.Efekt.patlat('isilti', ...xy(k.parca.toLocal(b.view.toGlobal({ x: 0, y: -300 }))), { katman: k.parca, adet: 12, renk: [0xff6060, 0xffe0a0], alan: [300, 120] });
        bogaDurum('ofke'); sfx('snort'); sfx('bellow'); buhar();
        await W8(0.25);
        const t = teyze, tx = t.x, ty = t.y; t.odak = false; teyzePoz('savrul'); sfx('auntie_shriek');
        const g = t.gen; T(0.6, kk => { if (t.gen !== g) return; t.x = tx + 420 * kk; t.y = ty - Math.sin(Math.PI * kk) * 280; t.pozlar.savrul.rotation = kk * 5; }).then(() => { t.pozlar.savrul.rotation = 0; if (t.gen === g) t.view.visible = false; });
        bogaDurum('kos'); dongu('gallop_loop', true);
        await kosTo(hx + 80, 0.3);
      } else {
        teyzePoz('dik');
        bogaDurum('sersem'); sfx('hoof', { vol: 0.7 });
        tozBulut(b.x, seritY(b.serit), 6);
        await W8(0.35);
      }
    },
    // the throne: slow motion, the Grand Ming Vase on its pedestal, the big multiplier
    async taht(e) {
      SO.sayac.taht++;
      const b = boga, tx = Math.max(b.x + 500, cam.x + cam.Vw + 100);
      const ming = tahtYap(tx);
      sfx('throne_in'); if (root.Ses && root.Ses.kis) root.Ses.kis(2.5, 0.4);
      izYak(4); iz.hedef = 1;
      await kosTo(ming.x - 900, Math.max(0.3, (ming.x - 900 - b.x) / (KOSU_HIZ * 1.6)));
      const tz0 = st.tz; st.tz = tz0 * 2.4;
      S.Efekt.yavasCekim(1.2 * tz0, { oran: 0.35, zoom: 0.05 });
      bogaDurum('tosla');
      await kosTo(ming.x - BURUN_X + 30, 0.42);
      st.tz = tz0;
      dongu('gallop_loop', false);
      sfx('ming_smash', { tier: 4 });
      const mg = k.parca.toLocal(ming.toGlobal({ x: 0, y: -ming.texture.height * 0.5 }));
      S.Efekt.patlat('kirik', mg.x, mg.y, { katman: k.parca, parcaDoku: ming.texture, parca: 4, parcaBoyut: [ming.width, ming.height], adet: 0, zemin: seritY(b.serit) + 30, yercekimi: 1300, omur: [1, 1.6] });
      S.Efekt.patlat('kirik', mg.x, mg.y, { katman: k.parca, doku: GOLD.concat(SHARD.slice(0, 4)), adet: 40, olcek: [0.3, 0.7], hiz: [400, 1100], yon: -90, yayilim: 200, zemin: seritY(b.serit) + 40, yercekimi: 1500, omur: [1, 1.6] });
      ming.visible = false;
      S.Efekt.isinlar(mg.x, mg.y, { yaricap: 600, renk: 0xffb040, alfa: 0.26, katman: k.parca, sure: 2.2 });
      S.Efekt.sokHalkasi(mg.x, mg.y, { yaricap: 520, renk: 0xfff0b0, sure: 0.6, katman: k.parca });
      S.Efekt.sarsinti(18, 0.6, { hedef: dunya });
      bogaDurum('zafer'); sfx('bellow');
      await damga('×' + e.carpan, { x: mg.x, y: mg.y - 60 }, 0xffd23a, true);
      await sayiGit(e.x, { pop: true, sure: 0.6 });
    },
    wincap(e, sonraki, hooks) { st.tavan = true; return sayiZincir(() => { st.toplam = e.win; sayi.kur(e.win); hooks.wincap({ win: e.win }); S.Efekt.sarsinti(12, 0.5, { hedef: dunya }); bogaDurum('zafer'); }); },
    // the end of the round: the shell counts BIG / MEGA / EPIC on its card; the stage celebrates behind it
    async finalWin(e, sonraki, hooks) {
      const t0 = S.saat.game;
      while (st.bekleyen.length) await Promise.all(st.bekleyen.splice(0));
      await st.zincir;
      SO.zaman.push(['zincir', Math.round(S.saat.game - t0)]);
      dongu('gallop_loop', false);
      if (boga.durum === 'kos' || boga.durum === 'tosla') bogaDurum(e.win > 0 ? 'zafer' : 'sersem');
      boga.hiz = 0;
      if (st.toplam !== e.win && !st.tavan) { sayi.kur(e.win); st.toplam = e.win; }
      hooks.spinEnd({ win: e.win, total: e.win });
      if (durum.stampede && hooks.ozelTurBitti) hooks.ozelTurBitti({ kind: 'stampede' });
      const kart = hooks.final({ win: e.win });
      await kutla(e.win / 100 / (st.maliyet || 1), kart);
    },
  };
  function dongu(ad, acik) { const Ses = root.Ses; if (!Ses || !Ses.dongu) return; if (acik) { if (!S.saat.skipping) Ses.dongu(ad, { vol: 0.5 }); } else Ses.dur(ad, 0.15); }
  function duvarGec(s) {
    const t = tex('world/wall-' + BOLUM[s]); if (k.duvarA.texture === t) return;
    k.duvarB.texture = t; k.duvarB.tileScale.set((G.duvarAlt - G.duvarUst) / t.height); k.duvarB.alpha = 0;
    T(0.5, kk => { k.duvarB.alpha = kk; }).then(() => { k.duvarA.texture = t; k.duvarA.tileScale.set(k.duvarB.tileScale.x); k.duvarB.alpha = 0; k.ustBant.texture = bantDoku(BOLUM[s]); });
  }
  function kemerYap(x, s) {
    const P = PX(), v = new P.Container(), ad = BOLUM[s], K = KEMER[ad], a = spr('world/arch-' + ad, 0.5, 0.996), sc = G.kemerH / a.texture.height; a.scale.set(sc); v.addChild(a);
    v.position.set(x, G.kemerY); v.zIndex = 20; v.sagX = x + 400;
    // the sign: the section's name in the kit font on the arch's blank plate (letters are never painted by the image model)
    const tb = new P.Container(); tb.position.set(0, -G.kemerH * (1 - K.y) - 30); tb.pivot.set(0, -30);
    const t = new P.Text({ text: BOLUM_AD[s], style: { fontFamily: 'AB Saira', fontWeight: '700', fontSize: 44, fill: K.renk, letterSpacing: 2 } }); t.anchor.set(0.5);
    t.scale.set(Math.min(1, a.texture.width * sc * K.w * 0.86 / t.width)); tb.addChild(t); v.addChild(tb); v.tabela = tb;
    k.sahne.addChild(v); nesneler.push(v); return v;
  }
  function tahtYap(x) {
    const P = PX(), v = new P.Container(), oda = spr('world/throne-room', 0, 1), sc = (G.zeminAlt - G.duvarUst + 30) / oda.texture.height;
    oda.scale.set(sc); oda.position.set(0, G.zeminAlt + 24); v.addChild(oda); v.position.set(x, 0); v.zIndex = 5; v.sagX = x + 1600 * sc; k.sahne.addChild(v); nesneler.push(v);
    // the Grand Ming Vase stands on the throne room's pedestal (its top centre at 768, 606 of the painting)
    const ming = spr('props/ming-vase', 268 / 546, 0.999); ming.scale.set(0.5); ming.position.set(x + 768 * sc, G.zeminAlt + 24 - (864 - 606) * sc); ming.zIndex = 6; ming.sagX = ming.x + 300;
    const hale = spr('yumusak'); hale.tint = 0xffe08a; hale.blendMode = 'add'; hale.scale.set(5); hale.alpha = 0.5; hale.position.set(ming.x, ming.y - 220); hale.zIndex = 5.5; hale.sagX = ming.x + 300;
    k.sahne.addChild(hale, ming); nesneler.push(hale, ming);
    return ming;
  }

  // the shop back at its door: the camera at the start, every shelf whole, the Teacups arch ahead, the shopkeeper sweeping
  function dunyaSifirla() {
    for (const r of raflar) r.view.destroy({ children: true }); raflar.length = 0;
    for (const n of nesneler) if (!n.destroyed) n.destroy({ children: true }); nesneler.length = 0;
    for (const c of [...k.avize.children]) c.destroy({ children: true });
    for (const c of [...k.on.children]) c.destroy({ children: true });
    const b = boga; b.x = 0; b.serit = 1; b.yy = 0; b.hiz = 0; b.eg = 0; b.pelerin.visible = false;
    bogaDurum('bosta');
    bolumX = [0, Infinity, Infinity, Infinity]; durum.bolum = 0; durum.stampede = false;
    cam.x = b.x - cam.Vw * cam.a; cam.hedef = cam.x;
    sonRafX = -1700; sonAvizeX = cam.x * 0.78 - 900; sonOnX = cam.x * 1.4 - 300; sonVitrinX = cam.x * 0.55 - 700;
    for (const c of [...k.duvar.children]) if (c.vitrin) c.destroy({ children: true });
    k.duvarA.texture = tex('world/wall-teacups'); k.duvarA.tileScale.set((G.duvarAlt - G.duvarUst) / k.duvarA.texture.height); k.duvarB.alpha = 0; k.ustBant.texture = bantDoku('teacups');
    kemer0 = kemerYap(1050, 0);
    kameraUygula(); dekorUret();
    for (let i = raflar.length - 1; i >= 0; i--) if (Math.abs(raflar[i].x - 1050) < 420 || Math.abs(raflar[i].x - b.x) < 300) { raflar[i].view.destroy({ children: true }); raflar.splice(i, 1); }
    teyze.gen++; teyze.view.visible = true; teyze.odak = false; teyze.x = 780; teyze.y = G.serit[0] - 4; teyzePoz('bosta');
    canlar.view.visible = false;
    if (sayi) sayi.kur(0);
    if (iz) izSifirla();
  }

  /* oynat(round, hooks, ctx): plays one round's events in order. round.events is the engine's book. */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [], E = root.Motor, mod = round.mode || (ctx && ctx.mode) || 'angry';
    const sifirla = !!(st && st.bitti);
    st = { bekleyen: [], toplam: 0, basladi: false, tavan: false, slam: false, gec: false, hooks, zincir: Promise.resolve(), ctx: ctx || {}, sifirla,
      tz: 1 / (TEMPO[mod] || 1), tz0: 1 / (TEMPO[mod] || 1), maliyet: (E && E.MODES && E.MODES[mod] && E.MODES[mod].cost) || 1, mod };
    if (mod !== 'stampede') durum.ofke = mod in TEMPO ? mod : durum.ofke;
    durum.mesgul = true; SO.sayac.tur++; S.saat.skip(false); S.saat.slam(false); SO.zaman = [];
    try {
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i], h = OLAY[e.type]; say(e.type); const t0 = S.saat.game;
        if (h) await h(e, ev[i + 1], hooks); else console.warn('sahne-oyun: no handler for event "' + e.type + '"');
        SO.zaman.push([e.type === 'adim' ? e.tur : e.type, Math.round(S.saat.game - t0)]);
      }
    } finally {
      st.bitti = true;
      durum.mesgul = false; S.saat.skip(false); S.saat.slam(false); if (kutlama) kutlaBitir();
      dongu('gallop_loop', false);
      if (durum.stampede) { S.Efekt.renkKatmani().sifirla(0.5); if (root.Ses && root.Ses.muzik) root.Ses.muzik('base'); }
      st.tz = 1; boga.hiz = 0;
      if (boga.durum === 'kos' || boga.durum === 'tosla') bogaDurum('bosta');
    }
  }

  /* kutla(x, kart): while the shell's card is open the stage celebrates behind it (x = multiples of what the round cost) */
  async function kutla(x, kart) {
    if (!(x >= SO.esikler.big) || (st && st.gec)) { await kart; return; }
    SO.sayac.kutlama++;
    const b = boga, m = k.parca.toLocal(b.view.toGlobal({ x: 0, y: -260 })), a = S.katman.efekt.toLocal(b.view.toGlobal({ x: 0, y: 0 }));
    if (b.durum !== 'sersem') bogaDurum('zafer');
    sfx('bigwin', { tier: x >= SO.esikler.epic ? 4 : x >= SO.esikler.mega ? 3 : 2 });
    kutlama = { isin: S.Efekt.isinlar(m.x, m.y, { yaricap: 620, renk: 0xffb040, alfa: 0.24, katman: k.parca }), cesme: S.Efekt.paraCesmesi(a.x, a.y, { kazanc: x, sure: 30 }) };
    S.Efekt.sarsinti(x >= SO.esikler.epic ? 10 : 5, 0.4, { hedef: dunya });
    try { await kart; } finally { kutlaBitir(); }
  }
  function kutlaBitir() { const kk = kutlama; kutlama = null; if (!kk) return; if (kk.cesme && kk.cesme.durdur) kk.cesme.durdur(); if (kk.isin) kk.isin.kapat(0.4); }

  // ---- what the shell tells the stage ----
  function slam() { if (!st || st.slam) return; st.slam = true; S.saat.slam(true); }
  function skip() { if (!st || !durum.stampede) return; st.gec = true; S.saat.skip(true); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 3.8 : durum.turbo === 1 ? 2.2 : durum.hizli ? 1.5 : 1)); }
  function bosta(d) { void d; }
  // the player picked a temper: the track shows its face, the waiting bull reacts (a snort, a bellow when raging)
  function secim(mod) {
    durum.ofke = mod === 'calm' || mod === 'raging' ? mod : 'angry';
    if (iz) { iz.yuz.texture = tex('ui/face-' + durum.ofke); iz.yuz.scale.set(40 / iz.yuz.texture.width); T(0.3, kk => { iz.yuz.scale.set(40 / iz.yuz.texture.width * (1 + 0.3 * Math.sin(Math.PI * kk))); }); }
    if (!durum.mesgul && boga && (boga.durum === 'bosta' || boga.durum === 'sersem' || boga.durum === 'zafer')) { bogaDurum('bosta'); boga.kazi = 0.8; boga.zip = 1; sfx(durum.ofke === 'raging' ? 'bellow' : 'snort', { vol: 0.7 }); buhar(); }
  }

  function logoAc() { if (!logoSp || logoSp.alpha > 0) return; T(0.45, kk => { logoSp.alpha = kk; }, S.ease.out); }
  Object.assign(SO, { logoAc, yukle, yerlestir, oynat, slam, skip, hiz, bosta, secim, kutu, OLAY, fmtX, bogaDurum, teyzePoz, G, KUKLA });
  Object.defineProperties(SO, { durum: { get: () => durum }, boga: { get: () => boga }, teyze: { get: () => teyze }, dunya: { get: () => dunya }, sayi: { get: () => sayi },
    kamera: { get: () => cam }, raflar: { get: () => raflar }, iz: { get: () => iz } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
