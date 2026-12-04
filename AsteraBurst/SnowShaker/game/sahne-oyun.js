/* sahne-oyun.js — Snow Shaker's stage (AsteraBurst, verb SHAKE): one PixiJS canvas on the shared stage core (game/sahne/).
   Not a board, not a reel: a big snow globe on a frosty windowsill at night. Inside the glass a tiny town on a snowy hill
   (12 houses, a clock tower, a fir tree with a star). A shake throws a storm of snow around the glass; the storm spins, slows,
   and the flakes that matter settle one after another on the roofs: a window lights up, a gold flake flares, the tower chimes,
   a gust blows the snow off roofs, a flake melts on the glass. The town total sits on the brass plaque of the base.
     1. SahneOyun.yukle()      Sahne.kur + the art (game/assets/art, art/build.py) + the painted digits; the room (the painted
                               window, snow falling outside, the candle), the globe (base, hill, town, glass highlights), a few
                               hundred flakes that never stop drifting inside the glass, chimney smoke, the tree's little lights
     2. SahneOyun.yerlestir()  the globe is fitted into the free area the shell reports
     3. SahneOyun.oynat()      the event player: one handler per event of math/OLAYLAR.md (salla, kar ev / altin / kule / ruzgar /
                               cam, yildiz, wincap, finalWin) in the engine's order. Nothing looks ahead: a flake shows where it
                               goes only while it falls.
   The stage never touches the bar, the balance or a card: it calls the hooks the shell hands to playRound (ui-core API.md §3).
   The win screens are the globe's own scenes (girisSahnesi, sayimSahnesi: ui-core 0.3.1 / 0.3.3), never the kit's cards.     */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const PX = () => root.PIXI;
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));
  const TAU = Math.PI * 2;
  const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
  const FONT = 'AB Saira';

  const SO = { hazir: false, esikler: { big: 20, mega: 50, epic: 100 },
    sayac: { tur: 0, olay: {}, salla: 0, ev: 0, altin: 0, kule: 0, ruzgar: 0, cam: 0, yildiz: 0, sonen: 0, kutlama: 0, gecis: 0, sayi: 0, damga: 0, yasam: 0, giris: 0, sayim: 0, surukle: 0 } };
  let st = null, bolge = null;
  const durum = { mesgul: false, turbo: 0, hizli: false, yon: 'land', sallama: 'hard', ozel: null, firtina: 0 };

  // the town inside the globe, in globe radii (0,0 = the globe's centre, +v down); w = house width; foot = where it stands
  const EVLER = [
    { u: -0.70, v: 0.24, w: 0.27, t: 0 }, { u: -0.42, v: 0.21, w: 0.27, t: 1 }, { u: 0.34, v: 0.21, w: 0.27, t: 2 },
    { u: -0.74, v: 0.43, w: 0.31, t: 3 }, { u: -0.40, v: 0.41, w: 0.31, t: 4, ters: true }, { u: -0.04, v: 0.43, w: 0.31, t: 5 }, { u: 0.32, v: 0.41, w: 0.31, t: 6 }, { u: 0.66, v: 0.43, w: 0.31, t: 7 },
    { u: -0.54, v: 0.63, w: 0.34, t: 2, ters: true }, { u: -0.18, v: 0.65, w: 0.34, t: 0, ters: true }, { u: 0.18, v: 0.65, w: 0.34, t: 3, ters: true }, { u: 0.52, v: 0.63, w: 0.34, t: 1, ters: true },
  ];
  const KULE = { u: 0.66, v: 0.21, w: 0.2 }, AGAC = { u: -0.04, v: 0.24, w: 0.4 };
  const AYAK = 1.4;                 // the base's foot, in globe radii below the sphere's centre (the pivot: shakes rock the globe on it)
  const TEMPO = { light: 1.05, hard: 1, wild: 1, blizzard: 1.15, music: 1.2 };
  const PLAKA = { land: { ad: 'world/bg-land', mum: [0.893, 0.6], esik: 0.64 }, port: { ad: 'world/bg-port', mum: null, esik: null } };
  const DOKULAR = ['world/bg-land', 'world/bg-port', 'props/base', 'props/hill', 'props/flake-gold', 'props/flake', 'props/star', 'props/gust', 'props/key', 'ui/logo',
    'town/kule', 'town/lit-kule', 'town/agac', 'town/kopru', 'ui/title-blizzard', 'ui/title-music', 'ui/title-big', 'ui/title-mega', 'ui/title-epic', 'ui/title-max', 'ui/title-total']
    .concat([0, 1, 2, 3, 4, 5, 6, 7].map(i => 'town/ev-' + i), [0, 1, 2, 3, 4, 5, 6, 7].map(i => 'town/lit-ev-' + i));
  const EFEKT_DOKU = /^(yumusak|yildiz|kivilcim|duman|halka|halkaGenis|isin|bant|iz)$/;
  const tex = ad => (EFEKT_DOKU.test(ad) ? S.Efekt.doku(ad) : S.doku.al(ad));
  const spr = (ad, ax, ay) => { const s = new (PX().Sprite)(tex(ad)); s.anchor.set(ax === undefined ? 0.5 : ax, ay === undefined ? 0.5 : ay); return s; };
  const sfx = (ad, o) => S.sfx(ad, o);
  const tz = () => (st ? st.tz : 1);
  const T = (sn, fn, e) => S.tween(sn * tz(), (a, b) => { try { fn(a, b); } catch (er) { if (!/null|destroyed/i.test(String(er && er.message))) throw er; } }, e);
  const TA = (sn, fn, e) => S.tween(sn, (a, b) => { try { fn(a, b); } catch (er) { if (!/null|destroyed/i.test(String(er && er.message))) throw er; } }, e, { ambient: true });
  const W8 = sn => S.wait(sn * tz());
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  const metin = (s, boy, renk, kontur) => {
    const t = new (PX().Text)({ text: s, style: { fontFamily: FONT, fontWeight: '700', fontSize: boy, fill: renk === undefined ? 0xffffff : renk,
      stroke: { color: kontur === undefined ? 0x0a1430 : kontur, width: Math.max(3, boy * 0.16), join: 'round' }, letterSpacing: 1 } });
    t.anchor.set(0.5); return t;
  };

  let RAKAM = null, sayi = null, ust = null, logoSp = null, bant = null;
  const k = {};
  const G = { R: 250, x: 640, y: 300, f: { x: 0, y: 0, w: 1280, h: 620 } };
  const evler = [];                 // { kap, koyu, acik, isik, yanik, d }
  const taneler = [];               // the drifting flakes inside the glass
  const ruzgar = { w: 0, t: 0 };    // the swirl's spin (radians per second) and its decay

  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: '#0a0f22' });
    S.saat.setSpeed(HIZ);
    ilerleme(0.08);
    const r = await fetch('gorunum/boya/rakam.json'); if (!r.ok) throw new Error('not found: gorunum/boya/rakam.json'); RAKAM = await r.json();
    ilerleme(0.15);
    SO.dokular = await S.doku.yukle({ taban: 'assets/art/', dosyalar: DOKULAR });
    await S.doku.yukle({ taban: 'gorunum/boya/', dosyalar: ['rakam'] });
    ilerleme(0.85);
    odaKur(); kureKur(); sayiKur(); ustKur();
    S.dinle('fit', diz); diz();
    S.every(ortamAdim);
    S.every(oyunAdim, { ambient: false });
    yasamKur(); surukleDinle();
    S.test.kaydet('oyun', () => ({ mesgul: durum.mesgul, turbo: durum.turbo, yon: durum.yon, sallama: durum.sallama, ozel: durum.ozel,
      sayac: SO.sayac, sayi: sayi ? sayi.deger : null, yanik: evler.filter(e => e.yanik).length, kule: !!k.kuleYanik, firtina: +durum.firtina.toFixed(2), tane: taneler.length, kutu: kutu() }));
    ilerleme(1); SO.hazir = true;
  }

  // ===================================================================================================================
  // 1. the room and the globe
  // ===================================================================================================================
  function odaKur() {
    const P = PX();
    k.oda = new P.Container(); S.katman.arka.addChild(k.oda);
    k.odaSp = spr('world/bg-land', 0, 0); k.oda.addChild(k.odaSp);
    k.disKar = new P.Container(); k.oda.addChild(k.disKar);      // snow falling outside the window (masked to the glass above the sill)
    k.disMaske = new P.Graphics(); k.oda.addChild(k.disMaske);
    k.mum = null; k.ocak = null;
  }
  function kureKur() {
    const P = PX();
    k.kure = new P.Container(); k.kure.label = 'kure'; S.katman.sahne.addChild(k.kure);   // pivot at the base's foot: shakes rock the whole globe
    k.golge = spr('yumusak'); k.golge.tint = 0x000000; k.golge.alpha = 0.55; k.kure.addChild(k.golge);
    k.arkaIsik = spr('yumusak'); k.arkaIsik.tint = 0xffc070; k.arkaIsik.blendMode = 'add'; k.arkaIsik.alpha = 0.18; k.kure.addChild(k.arkaIsik);
    k.ic = new P.Container(); k.ic.label = 'ic'; k.kure.addChild(k.ic);
    k.icZemin = new P.Graphics(); k.ic.addChild(k.icZemin);
    k.agac = spr('town/agac', 0.5, 0.96); k.ic.addChild(k.agac);
    k.yildiz = spr('props/star'); k.yildiz.alpha = 0; k.yildizHale = spr('yumusak'); k.yildizHale.tint = 0xffd860; k.yildizHale.blendMode = 'add'; k.yildizHale.alpha = 0;
    k.agacIsik = []; for (let i = 0; i < 14; i++) { const s = spr('yumusak'); s.tint = [0xff5050, 0xffd050, 0x60c0ff, 0x80ff90][i % 4]; s.blendMode = 'add'; s.faz = rnd(0, TAU); s.ux = rnd(-0.38, 0.38); s.uy = rnd(0.2, 0.85); k.agacIsik.push(s); k.ic.addChild(s); }
    k.ic.addChild(k.yildizHale, k.yildiz);
    k.kuleKoyu = spr('town/kule', 0.5, 0.96); k.kuleAcik = spr('town/lit-kule', 0.5, 0.96); k.kuleAcik.alpha = 0; k.ic.addChild(k.kuleKoyu, k.kuleAcik);
    k.tepe = spr('props/hill', 0.5, 1); k.ic.addChildAt(k.tepe, 1);
    EVLER.forEach((d, i) => {
      const kap = new P.Container(), koyu = spr('town/ev-' + d.t, 0.5, 0.96), acik = spr('town/lit-ev-' + d.t, 0.5, 0.96), isik = spr('yumusak');
      acik.alpha = 0; isik.tint = 0xffb050; isik.blendMode = 'add'; isik.alpha = 0;
      kap.addChild(isik, koyu, acik); k.ic.addChild(kap); evler.push({ kap, koyu, acik, isik, yanik: false, d, i, duman: rnd(0, 6) });
    });
    k.kopru = spr('town/kopru', 0.5, 0.9); k.ic.addChild(k.kopru);
    k.karKat = new P.Container(); k.ic.addChild(k.karKat);    // the flakes, in front of the town
    k.maske = new P.Graphics(); k.kure.addChild(k.maske); k.ic.mask = k.maske;
    // the glass: rim, inner shading, highlights (drawn by code; the shine drifts a little)
    k.cam = new P.Graphics(); k.kure.addChild(k.cam);
    k.parla1 = spr('yumusak'); k.parla1.blendMode = 'add'; k.parla1.tint = 0xffffff; k.parla2 = spr('yumusak'); k.parla2.blendMode = 'add'; k.parla2.tint = 0xdff2ff;
    k.yansima = spr('bant'); k.yansima.blendMode = 'add'; k.yansima.tint = 0xcfe6ff;
    k.kure.addChild(k.yansima, k.parla1, k.parla2);
    k.kaide = spr('props/base', 0.5, 0.18); k.kure.addChild(k.kaide);
    k.anahtar = spr('props/key', 0.15, 0.5); k.kure.addChildAt(k.anahtar, k.kure.getChildIndex(k.kaide));
    k.ucan = new P.Container(); k.kure.addChild(k.ucan);       // featured flakes fly here (not masked: a gust can carry them out of view)
    for (let i = 0; i < 230; i++) {
      const s = spr(i % 9 === 0 ? 'props/flake' : 'yumusak'); s.tint = i % 9 === 0 ? 0xffffff : 0xf2f8ff; k.karKat.addChild(s);
      taneler.push({ s, x: 0, y: 0, vx: 0, vy: 0, boy: i % 9 === 0 ? rnd(0.022, 0.04) : rnd(0.008, 0.022), faz: rnd(0, TAU), yerde: Math.random() < 0.6 });
    }
  }
  function sayiKur() {
    sayi = S.Efekt.sayi(S.Efekt.sayiAtlas(RAKAM, tex('rakam')), { yukseklik: 64, hizala: 0.5, bicim: v => fmtX(v) });
    sayi.kur(0); k.kure.addChild(sayi.view); sayi.ek = 1; sayi.sars = 0;
  }
  function ustKur() {
    const P = PX(); ust = new P.Container(); S.katman.ust.addChild(ust);
    logoSp = spr('ui/logo', 0, 0); logoSp.alpha = 0; ust.addChild(logoSp);
    const v = new P.Container(), t = metin('', 30, 0xeaf4ff); v.addChild(t); v.alpha = 0; bant = { view: v, t }; ust.addChild(v);
  }
  function fmtX(v) {
    if (!(v > 0)) return '×0';
    const x = v / 100;
    if (x >= 1000) return '×' + Math.floor(x).toLocaleString('en-US');
    if (x >= 100) return '×' + trim(x, 1);
    return '×' + trim(x, 2);
  }
  const trim = (v, d) => { const p = 10 ** d; return String(Math.floor(v * p + 1e-6) / p); };

  function diz() {
    const Y = S.yerlesim; if (!Y || !k.kure) return;
    const yon = Y.layout === 'port' ? 'port' : 'land'; durum.yon = yon;
    let f = { x: Y.gorunen.x, y: Y.gorunen.y, w: Y.gorunen.w, h: Y.gorunen.h * (yon === 'port' ? 0.8 : 0.86) };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - Y.x) / Y.k, y: (bolge.free.y - Y.y) / Y.k, w: bolge.free.w / Y.k, h: bolge.free.h / Y.k };
    G.f = f;
    // the room covers the window
    const p = PLAKA[yon], s = k.odaSp, t = tex(p.ad), Gw = Y.gorunen; s.texture = t;
    const sc = Math.max(Gw.w / t.width, Gw.h / t.height); s.scale.set(sc); s.position.set(Gw.x + (Gw.w - t.width * sc) / 2, Gw.y + (Gw.h - t.height * sc) / 2);
    if (k.mum) { k.mum.yokEt(); k.mum = null; }
    if (p.mum) k.mum = S.Efekt.ortam.titrekIsik(s.x + p.mum[0] * t.width * sc, s.y + p.mum[1] * t.height * sc, { yaricap: 150 * sc, renk: 0xffb060, guc: 0.75, tur: 'mum', katman: k.oda });
    // the fireplace behind the viewer: a warm, slow flicker over the left of the room and the sill
    if (k.ocak) { k.ocak.yokEt(); k.ocak = null; }
    k.ocak = S.Efekt.ortam.titrekIsik(Gw.x + Gw.w * 0.08, Gw.y + Gw.h * 0.86, { yaricap: Math.max(Gw.w, Gw.h) * 0.42, renk: 0xff8a3a, guc: 0.55, tur: 'mum', hiz: 0.45, katman: k.oda });
    // the glass: the outside snow falls only above the sill (landscape plate); portrait has no sill in view, the whole plate is window
    k.disMaske.clear().rect(Gw.x - 20, Gw.y - 40, Gw.w + 40, p.esik ? s.y + p.esik * t.height * sc - (Gw.y - 40) : Gw.h + 80).fill(0xffffff); k.disKar.mask = k.disMaske;
    // the globe: the sphere (2R) and the base (~0.62R high) fill ~96 % of the free height
    // portrait: the logo sits above the globe, so the globe starts under it; what is left over is shared above and below
    // the shell's TOTAL / BEST strip (when shown) sits at the top: the logo goes under it
    // (landscape: the logo is top left, only the jurisdiction line can sit there; portrait: it is centred, under the live strip too)
    let jurAlt = f.y + Math.max(6, f.h * 0.014);
    if (typeof document !== 'undefined') for (const el of document.querySelectorAll(yon === 'port' ? '[data-ui="jur"], [data-ui="canli"]' : '[data-ui="jur"]')) {
      if (!el.getClientRects().length || el.hidden) continue;
      const r = el.getBoundingClientRect(), hr = (el.closest('[data-ui="root"]') || el).getBoundingClientRect(); jurAlt = Math.max(jurAlt, (r.bottom - hr.top - Y.y) / Y.k + 4);
    }
    const logoH = logoSp.texture.height / logoSp.texture.width * f.w * 0.5;
    const ustBosluk = yon === 'port' ? (jurAlt - f.y) + logoH + f.h * 0.015 : f.h * 0.02;
    const R = Math.min((f.h - ustBosluk) / (1.04 + AYAK), f.w * (yon === 'port' ? 0.44 : 0.3));
    const artan = Math.max(0, f.h - ustBosluk - (1.04 + AYAK) * R);
    G.R = R; G.x = f.x + f.w / 2; G.y = f.y + ustBosluk + artan * 0.42 + R * 1.02;
    k.kure.position.set(G.x, G.y + R * AYAK); k.kure.pivot.set(0, R * AYAK);       // rotations rock it on its foot
    kureCiz();
    // number on the plaque
    sayi.taban = R / 260;
    // logo: top left (landscape) or above the globe (portrait); the banner over the globe
    const lw = yon === 'port' ? f.w * 0.5 : f.w * 0.2, lk = lw / logoSp.texture.width; logoSp.scale.set(lk);
    if (yon === 'port') logoSp.position.set(f.x + (f.w - lw) / 2, jurAlt);
    else logoSp.position.set(f.x + f.w * 0.014, jurAlt);
    bant.view.position.set(G.x, G.y - R * 1.08); bant.view.scale.set(clamp(R / 260, 0.6, 1.2));
    disKarKur();
    if (S.MANUAL) S.step(0);
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  // everything inside the globe in globe-local px (the container's origin = the sphere's centre, before the pivot)
  function kureCiz() {
    const R = G.R, P = PX();
    // the container's local space: origin at the sphere's centre (pivot moves it onto the foot)
    const oy = 0; void P;
    k.golge.position.set(0, R * (AYAK - 0.02)); k.golge.width = R * 2.5; k.golge.height = R * 0.34;
    k.arkaIsik.position.set(0, oy); k.arkaIsik.width = k.arkaIsik.height = R * 3.2;
    k.icZemin.clear().circle(0, 0, R).fill({ color: 0x0b1a3c, alpha: 0.34 }).circle(0, -R * 0.2, R * 0.75).fill({ color: 0x2a4a8a, alpha: 0.12 });
    k.maske.clear().circle(0, 0, R * 0.965).fill(0xffffff);
    k.tepe.width = R * 2.05; k.tepe.scale.y = k.tepe.scale.x * 1.15; k.tepe.position.set(0, R * 0.9);
    k.agac.position.set(AGAC.u * R, AGAC.v * R); k.agac.scale.set(AGAC.w * R / k.agac.texture.width);
    const ah = k.agac.texture.height * k.agac.scale.y;
    k.yildiz.position.set(k.agac.x, k.agac.y - ah * 0.93); k.yildiz.scale.set(R * 0.14 / k.yildiz.texture.width);
    k.yildizHale.position.copyFrom(k.yildiz.position); k.yildizHale.width = k.yildizHale.height = R * 0.5;
    for (const s of k.agacIsik) { s.position.set(k.agac.x + s.ux * ah * 0.42 * (s.uy), k.agac.y - ah * (1 - s.uy) * 0.85); s.width = s.height = R * 0.05; }
    for (const s of [k.kuleKoyu, k.kuleAcik]) { s.position.set(KULE.u * R, KULE.v * R); s.scale.set(KULE.w * R / s.texture.width); }
    for (const e of evler) {
      const d = e.d; e.kap.position.set(d.u * R, d.v * R); const sc = d.w * R / e.koyu.texture.width;
      for (const s of [e.koyu, e.acik]) s.scale.set(sc * (d.ters ? -1 : 1), sc);
      e.isik.position.set(0, -e.koyu.texture.height * sc * 0.45); e.isik.width = d.w * R * 1.7; e.isik.height = d.w * R * 1.4;
      e.cati = { x: d.u * R, y: d.v * R - e.koyu.texture.height * sc * 0.78 };
    }
    // the stone bridge in front, low on the hill
    k.kopru.position.set(R * 0.02, R * 0.8); k.kopru.scale.set(R * 0.42 / k.kopru.texture.width);
    k.kule = { x: KULE.u * R, y: KULE.v * R - k.kuleKoyu.texture.height * k.kuleKoyu.scale.y * 0.82 };
    // glass
    const c = k.cam.clear();
    c.circle(0, 0, R).stroke({ color: 0xcfe6ff, width: R * 0.035, alpha: 0.32 });
    c.circle(0, 0, R * 0.975).stroke({ color: 0x0a1530, width: R * 0.02, alpha: 0.35 });
    c.circle(0, 0, R * 0.94).stroke({ color: 0xffffff, width: R * 0.012, alpha: 0.08 });
    c.arc(0, 0, R * 0.9, Math.PI * 1.08, Math.PI * 1.42).stroke({ color: 0xffffff, width: R * 0.05, alpha: 0.22, cap: 'round' });
    c.arc(0, 0, R * 0.9, Math.PI * 0.12, Math.PI * 0.3).stroke({ color: 0xffffff, width: R * 0.025, alpha: 0.14, cap: 'round' });
    k.parla1.position.set(-R * 0.42, -R * 0.5); k.parla1.width = R * 0.42; k.parla1.height = R * 0.28; k.parla1.rotation = -0.6;
    k.parla2.position.set(R * 0.5, -R * 0.36); k.parla2.width = R * 0.12; k.parla2.height = R * 0.12;
    k.yansima.position.set(R * 0.62, R * 0.05); k.yansima.width = R * 0.09; k.yansima.height = R * 0.9; k.yansima.rotation = 0.25;
    // base under the sphere: its brass ring holds the glass; the plaque carries the number
    k.kaide.width = R * 2.15; k.kaide.scale.y = k.kaide.scale.x; k.kaide.position.set(0, R * 0.86);
    const kh = k.kaide.texture.height * k.kaide.scale.y;
    k.plaka = { x: 0, y: R * 0.86 + kh * (0.6 - 0.18), w: R * 0.95 };
    k.anahtar.position.set(R * 1.02, R * 0.86 + kh * 0.45); k.anahtar.scale.set(R * 0.28 / k.anahtar.texture.width);
    sayiYer();
    for (const tn of taneler) if (!tn.x && !tn.y) taneYerles(tn, true);
  }
  function sayiYer() {
    if (!k.plaka) return;
    const s = Math.min(k.plaka.w * 0.86 / Math.max(1, sayi.view.width / (sayi.view.scale.x || 1)), G.R / 300) * sayi.ek;
    sayi.view.scale.set(s); sayi.view.position.set(k.plaka.x + (sayi.sars ? rnd(-sayi.sars, sayi.sars) : 0), k.plaka.y);
  }
  // snow outside the window: slow, soft, behind the glass of the room
  function disKarKur() {
    /* the snow outside the window: three tiling layers of painted-in-code flakes that scroll and sway (near, mid, far). Not effect
       particles: a continuous pool emitter outside filled the effect pool's cap (600) by itself and left no room for the win bursts */
    const P = PX(), Gw = S.yerlesim.gorunen;
    if (!k.disDoku) {
      k.disDoku = [[0.85, 26, 2.2, 4.2], [0.7, 46, 1.4, 2.6], [0.55, 80, 0.8, 1.6]].map(([al, n, r0, r1], li) => {
        const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
        let sd = 7 + li * 31; const rn = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
        for (let i = 0; i < n; i++) {
          const x = rn() * N, y = rn() * N, r = r0 + rn() * (r1 - r0);
          for (const [dx, dy] of [[0, 0], [N, 0], [-N, 0], [0, N], [0, -N]]) {
            const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
            gr.addColorStop(0, 'rgba(255,255,255,' + al + ')'); gr.addColorStop(0.55, 'rgba(235,243,255,' + al * 0.7 + ')'); gr.addColorStop(1, 'rgba(220,232,255,0)');
            g.fillStyle = gr; g.beginPath(); g.arc(x + dx, y + dy, r, 0, TAU); g.fill();
          }
        }
        const t = P.Texture.from(c); t.source.addressMode = 'repeat'; return t;
      });
    }
    for (const l of k.disKatman || []) l.destroy();
    // [texture, scale, fall speed px/s, sway px, sway rate]
    k.disKatman = [[2, 0.9, 22, 10, 0.21], [1, 1.15, 44, 16, 0.33], [0, 1.45, 78, 24, 0.47]].map(([ti, sc, v, sw, sr]) => {
      const l = new P.TilingSprite({ texture: k.disDoku[ti], width: Gw.w + 80, height: Gw.h + 120 });
      l.position.set(Gw.x - 40, Gw.y - 60); l.tileScale.set(sc); l.v = v; l.sw = sw; l.sr = sr; l.faz = ti * 1.7;
      k.disKar.addChild(l); return l;
    });
  }
  function disKarAdim() {
    const t = S.saat.ambient / 1000;
    for (const l of k.disKatman || []) { l.tilePosition.y = (t * l.v) % 4096; l.tilePosition.x = l.sw * Math.sin(t * l.sr + l.faz) + t * 6; }
  }

  // ===================================================================================================================
  // 2. the flakes inside the glass
  // ===================================================================================================================
  // a flake at rest: lying on the hill (most of them) or drifting down slowly
  function taneYerles(tn, ilk) {
    const R = G.R;
    if (tn.yerde) { const u = rnd(-0.85, 0.85); tn.x = u * R; tn.y = R * (0.62 + rnd(0, 0.3)) * (1 - Math.abs(u) * 0.12); tn.vx = 0; tn.vy = 0; }
    else { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * R * 0.88; tn.x = Math.cos(a) * r; tn.y = Math.sin(a) * r * (ilk ? 1 : 0.4) - (ilk ? 0 : R * 0.4); tn.vx = rnd(-4, 4); tn.vy = rnd(4, 14); }
  }
  // the shake: every flake is thrown up into a spinning storm
  function firtina(guc) {
    durum.firtina = Math.max(durum.firtina, guc); ruzgar.w = 3.6 * guc; ruzgar.t = 0;
    for (const tn of taneler) { tn.yerde = false; const a = Math.atan2(tn.y, tn.x) + Math.PI / 2; tn.vx += Math.cos(a) * rnd(80, 260) * guc + rnd(-60, 60); tn.vy += Math.sin(a) * rnd(80, 260) * guc - rnd(60, 200) * guc; }
  }
  function taneAdim(dt) {
    const R = G.R, s = dt / 1000, fr = durum.firtina;
    for (const tn of taneler) {
      if (tn.yerde) { tn.s.position.set(tn.x, tn.y); tn.s.alpha = 0.9; tn.s.width = tn.s.height = tn.boy * R; continue; }
      const r = Math.hypot(tn.x, tn.y) || 1;
      if (fr > 0.01) {   // the storm: spin around the centre, a little inward pull, noise
        const tx = -tn.y / r, ty = tn.x / r, hedef = ruzgar.w * r;
        tn.vx += (tx * hedef - tn.vx) * Math.min(1, s * 2.2 * fr) + rnd(-40, 40) * s * fr; tn.vy += (ty * hedef - tn.vy) * Math.min(1, s * 2.2 * fr) + rnd(-40, 40) * s * fr;
      }
      tn.vy += 26 * s * (1 - fr * 0.8); tn.vx *= 1 - Math.min(1, s * 0.6); tn.vy *= 1 - Math.min(1, s * 0.6 * (1 - fr * 0.5));
      tn.x += tn.vx * s; tn.y += tn.vy * s + Math.sin(S.saat.ambient / 700 + tn.faz) * 6 * s;
      const r2 = Math.hypot(tn.x, tn.y);
      if (r2 > R * 0.92) { const k2 = R * 0.92 / r2; tn.x *= k2; tn.y *= k2; const nx = tn.x / r2, ny = tn.y / r2, d = tn.vx * nx + tn.vy * ny; tn.vx -= 1.6 * d * nx; tn.vy -= 1.6 * d * ny; }
      // at rest, a flake that reaches the snow on the hill stays there (it will be thrown up again by the next shake)
      if (fr < 0.05 && tn.y > R * (0.6 + 0.3 * Math.random()) && Math.abs(tn.vy) < 40) { if (Math.random() < 0.02) { tn.yerde = true; } }
      tn.s.position.set(tn.x, tn.y); tn.s.width = tn.s.height = tn.boy * R * (1 + 0.25 * Math.sin(S.saat.ambient / 300 + tn.faz)); tn.s.alpha = 0.85;
    }
    // not everything settles: a few keep drifting in the idle globe (the glass never looks dead)
    if (fr < 0.05) { const havada = taneler.filter(t => !t.yerde).length; if (havada < 26) { const tn = taneler[Math.floor(Math.random() * taneler.length)]; if (tn.yerde) { tn.yerde = false; taneYerles(tn); } } }
  }

  // ===================================================================================================================
  // 3. the clocks
  // ===================================================================================================================
  function ortamAdim(dt) {
    const t = S.saat.ambient / 1000;
    disKarAdim();
    if (k.parla1) { k.parla1.alpha = 0.18 + 0.05 * Math.sin(t * 0.6); k.parla2.alpha = 0.5 + 0.2 * Math.sin(t * 1.7); k.yansima.alpha = 0.1 + 0.04 * Math.sin(t * 0.4 + 1); k.arkaIsik.alpha = 0.14 + 0.05 * Math.sin(t * 0.8); }
    for (const s of k.agacIsik || []) s.alpha = 0.35 + 0.45 * Math.max(0, Math.sin(t * 2.2 + s.faz));
    if (k.yildizHale && !k.yildizYanik) { k.yildizHale.alpha = 0.12 + 0.08 * Math.sin(t * 1.3); }
    // chimney smoke from lit houses, now and then
    for (const e of evler) {
      if (!e.yanik) continue; e.duman -= dt / 1000;
      if (e.duman <= 0) { e.duman = rnd(1.6, 3.4); const sc = e.koyu.scale.y, p = { x: e.kap.x + (e.d.ters ? 0.12 : -0.12) * e.d.w * G.R, y: e.kap.y - e.koyu.texture.height * sc * 0.95 };
        S.Efekt.patlat('duman', p.x, p.y, { adet: 1, katman: k.ic, olcek: [0.1, 0.16], olcekSon: 2.4, hiz: [10, 22], yon: -90, yayilim: 20, omur: [1.6, 2.4], alfa: 0.35, renk: [0xd8e0f0, 0xffffff], ambient: true }); }
    }
    if (!durum.mesgul && k.kure && !k.surukle) { k.kure.rotation += (0 - k.kure.rotation) * Math.min(1, dt / 220); }
    if (durum.ozel === 'music' && k.anahtar) k.anahtar.rotation += dt / 1000 * 2.2;
  }
  function oyunAdim(dt) {
    if (durum.firtina > 0) { durum.firtina = Math.max(0, durum.firtina - dt / 1000 * 0.45); ruzgar.w *= 1 - Math.min(1, dt / 1000 * 0.5); }
    taneAdim(dt);
    if (sayi && k.plaka) sayiYer();
  }
  function yasamKur() {
    S.Efekt.ortam.yasam({ aralik: [3, 7], ilk: 2, olaylar: [
      // a little sparkle runs over the glass
      { agirlik: 2, yap: () => { SO.sayac.yasam++; const a = rnd(Math.PI * 1.05, Math.PI * 1.45); return S.Efekt.patlat('isilti', Math.cos(a) * G.R * 0.9, Math.sin(a) * G.R * 0.9, { adet: 3, katman: k.kure, renk: [0xffffff, 0xcfe6ff], ambient: true }); } },
      // the tree's star twinkles
      { agirlik: 1, yap: () => { SO.sayac.yasam++; return TA(0.8, kk => { if (!k.yildizYanik) k.yildizHale.alpha = 0.12 + 0.35 * Math.sin(Math.PI * kk); }); } },
      // a puff of air inside the glass lifts a few flakes
      { agirlik: 1, yap: () => { SO.sayac.yasam++; if (durum.mesgul) return; let n = 0; for (const tn of taneler) if (tn.yerde && Math.random() < 0.08 && n++ < 12) { tn.yerde = false; tn.vy = -rnd(40, 110); tn.vx = rnd(-40, 40); } } },
    ] });
  }
  // rocking the globe by hand while it waits (only for show: it never changes a result)
  function surukleDinle() {
    let bas = null;
    const kontrol = e => e.target && e.target.closest && e.target.closest('button, [data-ui^="bar"], [role="dialog"], input');
    const icinde = e => { if (!S.app) return false; const c = S.app.canvas.getBoundingClientRect(), Y = S.yerlesim, x = (e.clientX - c.left - Y.x) / Y.k, y = (e.clientY - c.top - Y.y) / Y.k; return Math.hypot(x - G.x, y - G.y) < G.R * 1.2; };
    root.addEventListener('pointerdown', e => { if (durum.mesgul || kontrol(e) || !icinde(e)) return; bas = { x: e.clientX, r: k.kure.rotation }; k.surukle = true; });
    root.addEventListener('pointermove', e => {
      if (!bas || durum.mesgul) return; const w = S.app.canvas.clientWidth || 1, r = clamp(bas.r + (e.clientX - bas.x) / w * 0.9, -0.22, 0.22), d = r - k.kure.rotation;
      k.kure.rotation = r; if (Math.abs(d) > 0.004) { firtina(Math.min(0.5, Math.abs(d) * 8)); SO.sayac.surukle++; }
    });
    const birak = () => { if (bas) { bas = null; k.surukle = false; } };
    root.addEventListener('pointerup', birak); root.addEventListener('pointercancel', birak);
  }

  // ===================================================================================================================
  // 4. the event player (math/OLAYLAR.md)
  // ===================================================================================================================
  function sayiZincir(fn) { st.zincir = st.zincir.then(fn).catch(e => { console.error(e); }); return st.zincir; }
  function sayiGit(v, o) {
    o = o || {};
    return sayiZincir(async () => {
      const a = sayi.deger || 0; SO.sayac.sayi++;
      if (o.asagi) sayi.sars = 6;
      if (o.pop) T(0.32, kk => { sayi.ek = 1 + 0.4 * Math.sin(Math.PI * kk); }).then(() => { sayi.ek = 1; });
      await sayi.say(a, v, { sure: (o.sure || 0.22) * tz(), sonZiplama: true });
      sayi.sars = 0; sayi.kur(v);
      st.toplam = v; st.hooks.win({ total: v });
    });
  }
  function sirala(p, v, o) { const onceki = st.sira; st.sira = Promise.all([onceki, p]).then(() => sayiGit(v, o)); st.bekleyen.push(st.sira); return st.sira; }
  function deger(p, v, renk) {
    const P = PX(), c = new P.Container(), t = metin('+' + trim(v / 100, 2), 30, renk || 0xffe6a0, 0x2a1400); c.addChild(t);
    c.position.set(p.x, p.y - 10); k.kure.addChild(c); const s0 = G.R / 280;
    return T(0.16, kk => { c.y = p.y - 10 - 26 * kk; c.scale.set(s0 * (0.6 + 0.4 * S.ease.back(kk))); })
      .then(() => S.Efekt.uc({ x: c.x, y: c.y }, { x: sayi.view.x, y: sayi.view.y }, { sprite: c, sure: 0.24 * tz(), yay: 0.3, renk: renk || 0xffd890, olcekSon: 0.5, katman: k.kure }))
      .then(() => { if (!c.destroyed) c.destroy({ children: true }); sfx('count_up'); });
  }
  async function damga(yazi, p, renk, buyuk) {
    const P = PX(), c = new P.Container(); SO.sayac.damga++;
    const t = metin(yazi, buyuk ? 130 : 88, renk || 0xffd23a, 0x2a1400); t.skew.x = -0.1; c.addChild(t);
    c.position.set(p.x, p.y - 20); c.scale.set(0.2); k.kure.addChild(c); sfx('stamp'); const s0 = G.R / 280;
    await T(0.14, kk => { c.scale.set(s0 * lerp(0.2, 1.05, S.ease.back(kk))); c.rotation = (1 - kk) * -0.25; });
    await W8(buyuk ? 0.5 : 0.08);
    await S.Efekt.uc({ x: c.x, y: c.y }, { x: sayi.view.x, y: sayi.view.y }, { sprite: c, sure: 0.2 * tz(), yay: 0.2, renk: renk || 0xffd23a, olcekSon: 0.35, katman: k.kure });
    if (!c.destroyed) c.destroy({ children: true });
  }
  // a featured flake falls out of the storm onto its target (globe-local), wobbling; gold ones leave a trail
  async function dus(hedef, o) {
    o = o || {}; const R = G.R, s = spr(o.altin ? 'props/flake-gold' : 'props/flake'), h = spr('yumusak');
    h.tint = o.altin ? 0xffc040 : 0xbfe6ff; h.blendMode = 'add'; h.alpha = 0.7;
    const boy = R * (o.altin ? 0.13 : 0.09); s.width = s.height = boy; h.width = h.height = boy * 2.6;
    const x0 = clamp(hedef.x + rnd(-0.35, 0.35) * R, -R * 0.6, R * 0.6), y0 = -R * rnd(0.55, 0.8);
    k.ucan.addChild(h, s); const iz = o.altin ? S.Efekt.iz({ renk: 0xffd060, kalinlik: 7, uzunluk: 0.25, katman: k.kure }) : null;
    sfx(o.altin ? 'gold_flake' : 'flake_fall', { vol: o.altin ? 1 : 0.6 });
    const sure = (o.sure || 0.62) * (o.altin ? 1.2 : 1);
    await T(sure, (kk, raw) => {
      const r = raw === undefined ? kk : raw, e = S.ease.inOut(r), x = lerp(x0, hedef.x, e) + Math.sin(r * Math.PI * 2.2) * R * 0.05 * (1 - r), y = lerp(y0, hedef.y, S.ease.quadIn(r) * 0.4 + r * 0.6);
      s.position.set(x, y); h.position.set(x, y); s.rotation = r * 3; if (iz) iz.takip(x, y);
    }, S.ease.lin);
    if (iz) iz.bitir();
    T(0.2, kk => { s.alpha = 1 - kk; h.alpha = 0.7 * (1 - kk); s.scale.set(s.scale.x * (1 - kk * 0.1)); }).then(() => { s.destroy(); h.destroy(); });
  }
  function evYak(e, yak, hemen) {
    if (e.yanik === yak) return; e.yanik = yak;
    const a0 = e.acik.alpha, i0 = e.isik.alpha;
    if (hemen) { e.acik.alpha = yak ? 1 : 0; e.isik.alpha = yak ? 0.55 : 0; return; }
    T(yak ? 0.22 : 0.4, kk => { e.acik.alpha = lerp(a0, yak ? 1 : 0, kk); e.isik.alpha = lerp(i0, yak ? 0.55 : 0, kk); });
    if (yak) T(0.3, kk => { e.kap.scale.set(1 + 0.08 * Math.sin(Math.PI * kk)); });
  }
  function kuleYak(yak, hemen) {
    k.kuleYanik = yak;
    if (hemen) { k.kuleAcik.alpha = yak ? 1 : 0; return; }
    const a0 = k.kuleAcik.alpha; T(0.3, kk => { k.kuleAcik.alpha = lerp(a0, yak ? 1 : 0, kk); });
  }
  function basla(hooks) { if (st.basladi) return; st.basladi = true; hooks.spinStart({ first: true, free: false }); }
  // the shake itself: the globe rocks on its foot, the storm rises; a fresh round first puts the town out
  async function salla(guc) {
    SO.sayac.salla++; sfx('shake');
    firtina(guc);
    await T(0.75, (kk, raw) => { const r = raw === undefined ? kk : raw; k.kure.rotation = Math.sin(r * Math.PI * 5) * 0.09 * (1 - r) * guc; k.kure.y = G.y + G.R * AYAK - Math.sin(r * Math.PI * 5) ** 2 * G.R * 0.03 * (1 - r); }, S.ease.lin);
    k.kure.rotation = 0; k.kure.y = G.y + G.R * AYAK;
  }

  const OLAY = {
    async salla(e, sonraki, hooks) {
      basla(hooks);
      if (e.n === 0) {
        if (st.ozel && hooks.bonusStart) await hooks.bonusStart({ kind: st.mod, spins: e.of });
        durum.ozel = st.ozel ? st.mod : null;
        if (st.ozel) { S.Efekt.gecis.renk(st.mod === 'music' ? 0xffe0a0 : 0xb0d8ff, { guc: 0.06, vinyet: 0.3, sure: 0.4 }); if (root.Ses && root.Ses.muzik) root.Ses.muzik('bonus'); }
        if (st.mod === 'music') sfx('wind_key');
        // the town goes dark under the swirling snow (the last round's lights fade as the storm rises)
        for (const e2 of evler) evYak(e2, false); kuleYak(false); yildizSondur();
        sayi.kur(0);
      }
      if (e.of > 1) bantGoster('SHAKE ' + (e.n + 1) + ' OF ' + e.of);
      await salla(st.mod === 'wild' ? 1.25 : st.mod === 'light' ? 0.85 : 1);
      await W8(st.ozel ? 0.35 : 0.25);
    },
    async kar(e) {
      SO.sayac[e.tur] = (SO.sayac[e.tur] || 0) + 1;
      if (e.tur === 'ev') {
        const ev = evler[e.ev]; await dus(ev.cati, { sure: st.ozel ? 0.42 : 0.6 });
        evYak(ev, true); sfx('window', { n: e.i });
        S.Efekt.patlat('isilti', ev.cati.x, ev.cati.y, { adet: 6, renk: [0xffe0a0, 0xffffff], katman: k.kure });
        sirala(deger(ev.cati, e.deger), e.x, { pop: e.deger >= 300 });
        return;
      }
      if (e.tur === 'altin') {
        const ev = evler[e.ev]; await dus(ev.cati, { altin: true });
        sfx('gold_land');
        T(0.5, kk => { ev.koyu.tint = ev.acik.tint = kk < 1 ? 0xfff0a0 : 0xffffff; ev.isik.alpha = 0.55 + 0.45 * Math.sin(Math.PI * kk); }).then(() => { ev.koyu.tint = ev.acik.tint = 0xffffff; });
        S.Efekt.isinlar(ev.cati.x, ev.cati.y, { adet: 10, yaricap: G.R * 0.8, renk: 0xffd060, alfa: 0.35, katman: k.kure, sure: 1 });
        S.Efekt.patlat('isilti', ev.cati.x, ev.cati.y, { adet: 16, renk: [0xffe080, 0xffffff], katman: k.kure });
        S.Efekt.sarsinti(4, 0.25, { hedef: S.katman.sahne });
        sirala(damga('×' + e.deger, ev.cati, 0xffd23a, e.deger >= 5), e.x, { pop: true, sure: 0.35 });
        return;
      }
      if (e.tur === 'kule') {
        await dus(k.kule);
        kuleYak(true); sfx('chime');
        S.Efekt.sokHalkasi(k.kule.x, k.kule.y, { yaricap: G.R * 0.5, renk: 0xffe6a0, sure: 0.6, katman: k.kure });
        T(0.6, kk => { k.kuleAcik.rotation = k.kuleKoyu.rotation = Math.sin(kk * Math.PI * 4) * 0.04 * (1 - kk); });
        sirala(damga('×2', k.kule, 0xffe6a0), e.x, { pop: true, sure: 0.3 });
        return;
      }
      if (e.tur === 'ruzgar') {
        // a gust sweeps through the glass: the snow lifts off the roofs, half of the lit windows go dark
        const g = spr('props/gust'), yan = Math.random() < 0.5 ? -1 : 1, R = G.R; g.width = R * 1.4; g.scale.y = g.scale.x; if (yan < 0) g.scale.x *= -1; g.alpha = 0; k.ucan.addChild(g);
        sfx('gust'); firtina(0.35);
        const yol = T(0.7, kk => { g.position.set(lerp(-yan * R * 1.1, yan * R * 1.1, kk), R * 0.25 - Math.sin(kk * Math.PI) * R * 0.15); g.alpha = Math.sin(Math.PI * kk); }, S.ease.lin).then(() => g.destroy());
        await W8(0.3);
        for (const h of e.sonen) { const ev = evler[h]; evYak(ev, false); SO.sayac.sonen++; S.Efekt.patlat('toz', ev.cati.x, ev.cati.y, { adet: 5, renk: [0xffffff, 0xdfeaff], olcek: [0.15, 0.3], hiz: [60, 160], yon: yan > 0 ? 0 : 180, yayilim: 50, katman: k.kure }); }
        sirala(damga('×½', { x: 0, y: -R * 0.1 }, 0xbfe0ff), e.x, { asagi: true, sure: 0.3 });
        await yol;
        return;
      }
      // 'cam', the glass: it lands on the inside of the sphere and melts
      if (e.tur !== 'cam') console.warn('sahne-oyun: unknown kar kind "' + e.tur + '"');
      const a = rnd(Math.PI * 1.15, Math.PI * 1.85), p = { x: Math.cos(a) * G.R * 0.9, y: Math.sin(a) * G.R * 0.9 };
      await dus(p, { sure: 0.5 });
      sfx('glass_tink');
      S.Efekt.patlat('isilti', p.x, p.y, { adet: 4, renk: [0xffffff, 0xbfe6ff], katman: k.kure });
    },
    // the Star of the Town: a golden flake settles on the tree star, the whole town flares
    async yildiz(e) {
      SO.sayac.yildiz++;
      while (st.bekleyen.length) await Promise.all(st.bekleyen.splice(0));
      await st.sira;
      sfx('star_rise');
      await dus({ x: k.yildiz.x, y: k.yildiz.y }, { altin: true, sure: 0.9 });
      k.yildizYanik = true; sfx('star');
      T(0.4, kk => { k.yildiz.alpha = kk; k.yildiz.scale.set(G.R * 0.14 / k.yildiz.texture.width * (1 + 0.6 * Math.sin(Math.PI * kk) + kk * 0.3)); k.yildizHale.alpha = 0.9 * kk; });
      S.Efekt.isinlar(k.yildiz.x, k.yildiz.y, { adet: 16, yaricap: G.R * AYAK, renk: 0xffe080, alfa: 0.35, katman: k.kure, sure: 2.2 });
      S.Efekt.sokHalkasi(k.yildiz.x, k.yildiz.y, { yaricap: G.R * 1.2, renk: 0xfff0b0, sure: 0.8, katman: k.kure });
      S.Efekt.gecis.parlama({ renk: 0xfff2c8 });
      for (const ev of evler) T(0.6, kk => { ev.isik.alpha = Math.max(ev.yanik ? 0.55 : 0, 0.8 * Math.sin(Math.PI * kk)); });
      S.Efekt.sarsinti(10, 0.5, { hedef: S.katman.sahne });
      await sayiGit(e.once + 100, { pop: true, sure: 0.3 });
      await sirala(damga('×' + e.carpan.toLocaleString('en-US'), { x: k.yildiz.x, y: k.yildiz.y }, 0xffe080, true), e.x, { pop: true, sure: 0.6 });
    },
    async wincap(e, sonraki, hooks) { st.tavan = true; await st.sira; return sayiZincir(() => { st.toplam = e.win; sayi.kur(e.win); hooks.wincap({ win: e.win }); S.Efekt.sarsinti(12, 0.5, { hedef: S.katman.sahne }); }); },
    async finalWin(e, sonraki, hooks) {
      while (st.bekleyen.length) await Promise.all(st.bekleyen.splice(0));
      await st.zincir;
      if (st.toplam !== e.win && !st.tavan) { sayi.kur(e.win); st.toplam = e.win; }
      hooks.spinEnd({ win: e.win, total: e.win });
      const x = e.win / 100 / (st.maliyet || 1), kutla = st.ozel || st.tavan || x >= SO.esikler.big;
      if (kutla && hooks.bonusEnd) await hooks.bonusEnd({ kind: st.ozel ? st.mod : 'kasaba', win: e.win, total: e.win, capped: !!st.tavan });
      else if (e.win > 0) kucukKutla(e.win);
      await hooks.final({ win: e.win });
    },
  };
  function kucukKutla(v) {
    sfx(v >= 500 ? 'win_mid' : 'win_small');
    T(0.4, kk => { sayi.ek = 1 + 0.22 * Math.sin(Math.PI * kk); }).then(() => { sayi.ek = 1; });
    S.Efekt.patlat('isilti', sayi.view.x, sayi.view.y, { adet: 10, renk: [0xffe0a0, 0xffffff], katman: k.kure });
  }
  function yildizSondur() { k.yildizYanik = false; k.yildiz.alpha = 0; }
  function bantGoster(s) {
    bant.t.text = s; bant.view.alpha = 0;
    T(0.2, kk => { bant.view.alpha = kk; }).then(() => W8(0.9)).then(() => T(0.35, kk => { bant.view.alpha = 1 - kk; }));
  }

  async function oynat(round, hooks, ctx) {
    const ev = round.events || [], E = root.Motor, mod = round.mode || (ctx && ctx.mode) || 'hard', M = (E && E.MODES && E.MODES[mod]) || {};
    st = { bekleyen: [], sira: Promise.resolve(), toplam: 0, basladi: false, tavan: false, slam: false, gec: false, hooks, zincir: Promise.resolve(), ctx: ctx || {},
      tz: 1 / (TEMPO[mod] || 1), maliyet: M.cost || 1, mod, ozel: !!M.ozel };
    if (!M.ozel) durum.sallama = mod;
    durum.mesgul = true; SO.sayac.tur++; S.saat.skip(false); S.saat.slam(false); SO.zaman = [];
    try {
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i], h = OLAY[e.type]; say(e.type); const t0 = S.saat.game;
        if (h) await h(e, ev[i + 1], hooks); else console.warn('sahne-oyun: no handler for event "' + e.type + '"');
        SO.zaman.push([e.type === 'kar' ? e.tur : e.type, Math.round(S.saat.game - t0)]);
      }
    } finally {
      st.bitti = true; durum.mesgul = false; S.saat.skip(false); S.saat.slam(false);
      if (st.ozel) { S.Efekt.renkKatmani().sifirla(0.5); if (root.Ses && root.Ses.muzik) root.Ses.muzik('base'); }
      durum.ozel = null; st.tz = 1;
    }
  }

  // ===================================================================================================================
  // 5. the globe's own scenes for the kit's intro and total (ui-core 0.3.1 / 0.3.3)
  // ===================================================================================================================
  let sahneUst = null;
  function sahneTemizle(hemen) {
    const s = sahneUst; sahneUst = null; if (!s) return Promise.resolve();
    const kapat = () => { for (const h of s.tut) { try { h.kapat ? h.kapat(0.3) : h.durdur && h.durdur(); } catch (e) { /* gone */ } } if (!s.v.destroyed) s.v.destroy({ children: true }); };
    if (hemen) { kapat(); return Promise.resolve(); }
    return TA(0.35, kk => { s.v.alpha = 1 - kk; }).then(kapat);
  }
  function baslikSp(ad, genis) { const s = spr(ad), f = G.f; s.scale.set(Math.min(f.w * genis / s.texture.width, f.h * 0.2 / s.texture.height)); return s; }
  async function girisSahnesi(c) {
    SO.sayac.giris++;
    await sahneTemizle(true);
    const P = PX(), v = new P.Container(), f = G.f, tut = []; sahneUst = { v, tut }; ust.addChild(v);
    const muzik = c.kind === 'music';
    const kar = new P.Graphics().rect(S.yerlesim.gorunen.x, S.yerlesim.gorunen.y, S.yerlesim.gorunen.w, S.yerlesim.gorunen.h).fill({ color: 0x030818, alpha: 0.45 }); v.addChild(kar);
    const b = baslikSp(muzik ? 'ui/title-music' : 'ui/title-blizzard', 0.66); b.position.set(G.x, G.y - G.R * 0.25); v.addChild(b);
    let atla = false; c.atla && c.atla(() => { atla = true; b.alpha = 1; });
    if (c.hizli) return;
    sfx(muzik ? 'music_box' : 'blizzard');
    const b0 = b.scale.x; b.alpha = 0;
    if (muzik) { durum.ozel = 'music'; tut.push(S.Efekt.isinlar(G.x, G.y, { adet: 14, yaricap: G.R * 2, renk: 0xffe0a0, alfa: 0.25, katman: S.katman.efekt })); }
    else { firtina(1.3); for (let i = 0; i < 3; i++) S.wait(i * 0.25).then(() => { const g = spr('props/gust'); g.width = G.R * AYAK; g.scale.y = g.scale.x; g.alpha = 0; v.addChild(g);
      TA(0.9, kk => { g.position.set(G.x + lerp(-G.R * 1.4, G.R * 1.4, kk), G.y + G.R * (0.4 - i * 0.35)); g.alpha = Math.sin(Math.PI * kk) * 0.9; }, S.ease.lin).then(() => g.destroy()); }); }
    await TA(0.55, kk => { if (atla) return; b.alpha = kk; b.scale.set(b0 * lerp(1.4, 1, S.ease.back(kk))); });
  }
  async function girisBitti() { await sahneTemizle(false); }
  async function sayimSahnesi(tur, c) {
    SO.sayac.sayim++; SO.sayac.kutlama++;
    await sahneTemizle(true);
    const P = PX(), v = new P.Container(), f = G.f, tut = []; sahneUst = { v, tut }; ust.addChild(v);
    const x = (c.carpan || 0) / (st ? st.maliyet || 1 : 1);
    const ad = c.capped ? 'ui/title-max' : (st && st.ozel && x < SO.esikler.big) ? 'ui/title-total' : x >= SO.esikler.epic ? 'ui/title-epic' : x >= SO.esikler.mega ? 'ui/title-mega' : x >= SO.esikler.big ? 'ui/title-big' : 'ui/title-total';
    sayi.view.visible = false;
    const kar = new P.Graphics().rect(S.yerlesim.gorunen.x, S.yerlesim.gorunen.y, S.yerlesim.gorunen.w, S.yerlesim.gorunen.h).fill({ color: 0x030818, alpha: 0.4 }); v.addChild(kar);
    const b = baslikSp(ad, 0.6); b.position.set(G.x, G.y - G.R * 0.42); v.addChild(b);
    if (c.yer) c.yer(clamp((G.y + G.R * 0.05 - S.yerlesim.gorunen.y) / S.yerlesim.gorunen.h, 0.2, 0.85));
    // the whole town lights up for the total
    for (const e of evler) evYak(e, true);
    kuleYak(true);
    if (c.hizli) return;
    tut.push(S.Efekt.isinlar(G.x, G.y, { adet: 18, yaricap: G.R * 2.4, renk: 0xffe6b0, alfa: 0.3, katman: S.katman.efekt }));
    firtina(0.6);
    const y = S.Efekt.yayici('isilti', { x: G.x, y: G.y, alan: [G.R * AYAK, G.R * 1.2], oran: 10 + Math.min(40, x), renk: [0xffe080, 0xffffff], katman: S.katman.efekt, ambient: true });
    y.baslat(); tut.push({ durdur: () => y.durdur() });
    sfx(c.capped ? 'max_win' : 'total');
    const b0 = b.scale.x; b.alpha = 0;
    let atla = false; c.atla && c.atla(() => { atla = true; b.alpha = 1; b.scale.set(b0); });
    await TA(0.55, kk => { if (atla) return; b.alpha = kk; b.scale.set(b0 * lerp(1.5, 1, S.ease.back(kk))); });
    const dur = S.every(() => { if (!b.destroyed) b.scale.set(b0 * (1 + 0.025 * Math.sin(S.saat.ambient / 1000 * 3))); }); tut.push({ durdur: dur });
  }
  async function sayimBitti() { await sahneTemizle(false); sayi.view.visible = true; }

  // ---- what the shell tells the stage ----
  function slam() { if (!st || st.slam) return; st.slam = true; S.saat.slam(true); }
  function skip() { if (!st || !st.ozel) return; st.gec = true; S.saat.skip(true); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 3.6 : durum.turbo === 1 ? 2.1 : durum.hizli ? 1.5 : 1)); }
  function bosta(d) { void d; }
  // the player picked a shake: the globe gives a little rock of that strength
  function secim(mod) {
    durum.sallama = mod;
    if (!durum.mesgul && k.kure) { const g = mod === 'wild' ? 0.5 : mod === 'light' ? 0.2 : 0.35; firtina(g * 0.6); TA(0.5, (kk) => { k.kure.rotation = Math.sin(kk * Math.PI * 3) * 0.04 * g * (1 - kk) * 2; }, S.ease.lin); sfx('select_shake', { vol: 0.6 }); }
  }
  function kutu() {
    const Y = S.yerlesim; if (!Y || !S.app || !k.kure) return null;
    const cv = S.app.canvas, cr = cv.getBoundingClientRect(), host = document.querySelector('[data-ui="root"]'), hr = host ? host.getBoundingClientRect() : cr;
    const kx = cv.clientWidth / S.app.screen.width, ky = cv.clientHeight / S.app.screen.height, dx = cr.left - hr.left, dy = cr.top - hr.top;
    const kb = k.kaide.getBounds(), nb = sayi.view.getBounds(), gb = (() => { const c = k.kure.toGlobal({ x: 0, y: 0 }), w = k.kure.worldTransform, rr = G.R * 0.965 * Math.hypot(w.a, w.b) / (S.app.renderer.resolution || 1) * (S.app.renderer.resolution || 1); return { x: c.x - rr, y: c.y - rr, width: rr * 2, height: rr * 2 }; })();   // a mask's own bounds read 0 mid-round
    const r = b => ({ x: b.x * kx + dx, y: b.y * ky + dy, w: b.width * kx, h: b.height * ky });
    return { kure: r(gb), kaide: r(kb), sayi: Object.assign(r(nb), { gorunur: sayi.view.visible }), pencere: [cv.clientWidth, cv.clientHeight] };
  }
  function logoAc() { if (!logoSp || logoSp.alpha > 0) return; TA(0.45, kk => { logoSp.alpha = kk; }, S.ease.out); }

  Object.assign(SO, { logoAc, yukle, yerlestir, oynat, slam, skip, hiz, bosta, secim, kutu, OLAY, fmtX, girisSahnesi, girisBitti, sayimSahnesi, sayimBitti, G });
  Object.defineProperties(SO, { durum: { get: () => durum }, sayi: { get: () => sayi }, evler: { get: () => evler } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
