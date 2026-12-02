/* sahne-oyun.js — Octopus Underhand: everything the player sees under the bar, built on the shared stage core (game/sahne/,
   a copy of kits/sahne) and the clip definitions in game/assets/semboller + game/assets/maskot.json (tools/anim-uret.js).
     1. SahneOyun.yukle()      textures + definitions; the back scene (riverboat saloon wall, portholes with the river, curtain,
                               wandering lamp light) and the table block: back arms -> felt + board -> line arm -> leather rail ->
                               mascot (its front arms are drawn between its arm roots and its vest)
     2. SahneOyun.yerlestir()  fits the block into the free area the shell reports (landscape: K2 layout; portrait: the dealer
                               and the logo move above the table)
     3. SahneOyun.oynat()      the event player: one handler per book event (math/OLAYLAR.md), in the engine's order
     4. transitions (the saloon curtain), the three bonus looks, Mystery Deck, big wins
   The octopus arms are drawn by code along splines (chef note ZORUNLU 1: one continuous arm, dark outline, orange fill, light
   stripe, sucker row; no bent images, no segment joints). The line arm is never on the board when idle (ZORUNLU 2): it reaches
   along a line only to deal an ace or to sweep a winning ace line, then pulls back under the rail.
   The stage never touches the bar, the balance or a card: it calls the hooks the shell hands to playRound (ui-core API.md §3). */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const E = root.Motor;
  const COLS = 7, ROWS = 5, CELL = 100;
  const BX = 640, BY = 314;                                              // board centre (design px, K2 layout)
  const CER = [250, 18, 780, 610], CUHA = [290, 64, 700, 500];           // painted rail and felt: x, y, w, h
  const KUTU = { land: { x: 14, y: 0, w: 1252, h: 632 }, port: { x: 236, y: -430, w: 808, h: 1062 } };
  const DUVAR = 0x4dac93, GUVERTE = 0x331811;
  const MASKOT_OLCEK = 1.2 / 2.56;                                       // texture px -> design px (art/parcalar.json onizleme)
  const MASKOT_YER = { land: [1135, 222], port: [905, -205] };
  const LOMBOZ = [[127.1, 161.3], [127.1, 394.6]], LOMBOZ_R = 72;
  const SEMBOLLER = E.SYMBOLS.slice();                                   // T J Q K A C G R P W S
  const DEGER = { S: 20, W: 10, P: 9, R: 8, G: 7, C: 6, A: 5, K: 4, Q: 3, J: 2, T: 1 };
  const INIS = { S: 'dice_land', P: 'land_clam', R: 'land_cash', G: 'land_pistol', C: 'land_chips' };
  const IZ = { T: 0xff8a2a, J: 0x2fb6ff, Q: 0xb05cff, K: 0xff3b3b, A: 0xffc21a, C: 0x3b6cff, G: 0x9fe3d2, R: 0x3fbf5a, P: 0xff8fb0, W: 0xffe066 };
  const KOL = { kenar: 0x1c0806, dolgu: 0xfb6942, golge: 0xc0451f, isik: 0xffa27a, vantuz: 0xf6dbb2 };
  const BONUS_TON = { river: { renk: 0x2f4bbf, guc: 0.3, duvar: 0x7c8ed6, nehir: 0x6a7ad0, vinyet: 0.42 }, arms: { renk: 0xff7a4d, guc: 0.14, duvar: 0xffd2b8, nehir: 0xffd8c0, vinyet: 0.28 },
    stacked: { renk: 0xc0182e, guc: 0.22, duvar: 0xe8a0a6, nehir: 0xe0a0a8, vinyet: 0.45 } };
  // every sound the stage may ask for (the clips' own names are read from the definitions)
  const SESLER = ['spin_start', 'reel_stop', 'anticipation', 'anticipation_end', 'land_letter', 'land_clam', 'land_chips', 'land_pistol', 'land_cash', 'dice_land',
    'sleeve_slide', 'card_flip', 'arm_stretch', 'arm_suck', 'mult_stamp', 'mult_big', 'win_small', 'win_mid', 'win_big', 'count_tick', 'count_end',
    'sym_clam', 'sym_chips', 'sym_pistol', 'sym_cash', 'octo_laugh', 'octo_gasp', 'octo_grumble', 'retrigger', 'riverboat_horn', 'bonus_enter', 'bonus_exit',
    'music:base', 'music:bonus', 'amb_river'];
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));
  const tahtaDiz = b => Array.from({ length: COLS }, (_, c) => Array.from({ length: ROWS }, (_, r) => b[c * ROWS + r]));
  const hucre = (c, r) => ({ x: CUHA[0] + CELL / 2 + c * CELL, y: CUHA[1] + CELL / 2 + r * CELL });

  const SO = { hazir: false, para: v => String(v), esikler: { big: 20, mega: 50, epic: 150 }, sayac: { tur: 0, olay: {}, kutlama: 0, gecis: 0, fx: 0, kol: 0, as: 0, hatKolu: 0 },
    sesGunluk: [], muzikGunluk: [], SESLER, klipSay: {}, tepkiSay: {} };
  let tahta = null, M = null, blok = null, arka = null, sar = {}, bolge = null, RAKAM = null, kollar = [], hatKolKap = null, onKolKap = null, arkaKolKap = null;
  let durum = { bonus: false, tur: null, turbo: 0, hizli: false, mesgul: false, port: false, s: 1, heyecan: 1, hatAcik: 0 }, st = null, kutlama = null;
  const rozetler = new Map();          // 'c,r' -> { aktor, sayi, mult, yapiskan }
  let tutarSayi = null, bosSure = 0, spinSes = new Set(), antSay = 0, sayimEtiket = [];
  const anahtar = (c, r) => c + ',' + r;
  const efektNokta = (x, y) => S.katman.efekt.toLocal(blok.toGlobal({ x, y }));
  const hucreEfekt = (c, r) => { const p = hucre(c, r); return efektNokta(p.x, p.y); };
  const ses = (ad, o) => S.sfx(ad, Object.assign({ _oyun: true }, o));
  const muzik = (ad, ortam) => { SO.muzikGunluk.push(ad); if (SO.muzikGunluk.length > 50) SO.muzikGunluk.shift(); if (root.Ses) { root.Ses.muzik(ad); if (ortam) root.Ses.ortam(ortam); } };
  const hizK = () => (durum.turbo === 2 ? 0.45 : durum.turbo === 1 || durum.hizli ? 0.65 : 1);

  // =====================================================================================================================
  // 1. loading and building
  // =====================================================================================================================
  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: '#331811' });
    S.saat.setSpeed(HIZ);
    ilerleme(0.1);
    const P = 'sym/parca/', MK = 'maskot/';
    SO.dokular = await S.doku.yukle({ taban: 'assets/art/', dosyalar: ['sahne/duvar', 'sahne/nehir', 'sahne/avize', 'sahne/perde', 'sahne/vapur', 'sahne/yayin_baligi', 'sahne/marti',
      'cerceve/ray', 'cerceve/cuha', 'logo/logo', 'sym/10', 'sym/J', 'sym/Q', 'sym/K', 'sym/A', 'sym/chips', 'sym/pistol', 'sym/cash', 'sym/back',
      P + 'clam_alt', P + 'clam_kapak', P + 'inci', P + 'fis', P + 'namlu_alevi', P + 'banknot', P + 'para_klipsi', P + 'rozet', P + 'wild_kart', P + 'zar1', P + 'zar2', P + 'bonus_serit',
      MK + 'govde', MK + 'bas', MK + 'siper', MK + 'goz_acik', MK + 'kapak_kapali_L', MK + 'kapak_kapali_R', MK + 'kas_L', MK + 'kas_R', MK + 'agiz_sikili', MK + 'agiz_o',
      MK + 'monokl', MK + 'puro', MK + 'kok', MK + 'uc_kart', MK + 'uc_fis', MK + 'uc_yen',
      'bonus/ace_up', 'bonus/riverboat_night', 'bonus/all_eight_arms', 'bonus/stacked_deck'] });
    ilerleme(0.5);
    RAKAM = await rakamKur();
    const oku = async yol => { const r = await fetch(yol); if (!r.ok) throw new Error('not found: ' + yol); return r.json(); };
    const tanim = await Promise.all(SEMBOLLER.map(id => oku('assets/semboller/' + id + '.json')));
    SEMBOLLER.forEach((id, i) => S.Sembol.tanimla(id, tanim[i]));
    const maskotTanim = await oku('assets/maskot.json');
    ilerleme(0.75);
    arka = new root.PIXI.Container(); arka.label = 'arka'; S.katman.arka.addChild(arka);
    blok = new root.PIXI.Container(); blok.label = 'blok'; S.katman.tahta.addChild(blok);
    arkaKur(); blokKur(maskotTanim); yasamKur();
    S.dinle('fit', diz); diz();
    S.every((dt, now) => { kollariCiz(dt); bostaSay(dt); });
    maskotDokunus();
    S.test.kaydet('oyun', () => ({ bonus: durum.bonus, tur: durum.tur, turbo: durum.turbo, mesgul: durum.mesgul, port: durum.port, sayac: SO.sayac,
      maskot: M ? M.durum : null, rozet: rozetler.size, hatKolu: durum.hatAcik, kol: kollar.length, kutlama: !!kutlama, kutu: kutu(), tahtaKutu: tahtaKutu() }));
    ilerleme(1); SO.hazir = true;
  }

  // the BunsGame painted digits (game/ui/gorunum/boya/rakam.*) as textures for Sahne.Efekt.sayi; never a system font
  async function rakamKur() {
    try {
      const meta = await (await fetch('ui/gorunum/boya/rakam.json')).json(), base = await root.PIXI.Assets.load('ui/gorunum/boya/rakam.webp');
      const at = S.Efekt.sayiAtlas(meta, base); at.dokular.x = at.dokular['×']; if (at.adv) at.adv.x = at.adv['×']; return at;
    } catch (e) { console.warn('sahne-oyun: painted digits missing', e); return null; }
  }
  const sayiYap = (h, o) => S.Efekt.sayi(RAKAM, Object.assign({ yukseklik: h }, o));

  // ---- the back scene: saloon wall with two portholes (the river slides behind them, boats and birds pass), the curtain on
  //      the right, the logo; portrait adds a third porthole and the chandelier above the table
  function arkaKur() {
    const PX = root.PIXI, A = arka;
    sar.dolgu = new PX.Graphics(); A.addChild(sar.dolgu);
    sar.lombozlar = [];
    for (const [x, y] of LOMBOZ.concat([[390, -110]])) sar.lombozlar.push(lombozIc(A, x, y));
    sar.duvar = new PX.Container(); A.addChild(sar.duvar);
    for (const dx of [-1, 0, 1]) { const s = new PX.Sprite(S.doku.al('duvar')); s.width = 1280; s.height = 720; if (dx) { s.scale.x *= -1; s.x = dx < 0 ? 0 : 2560; } sar.duvar.addChild(s); }
    // a porthole cut from the wall art (ring + its wall corners) for the portrait layout, where the painted holes are off screen
    { const t = S.doku.al('duvar'), fr = new PX.Rectangle(t.frame.x + 52, t.frame.y + 92, 202, 202), s = new PX.Sprite(new PX.Texture({ source: t.source, frame: fr }));
      s.anchor.set(0.5); s.width = s.height = 202 / 1.2; s.position.set(390, -110); sar.lombozKes = s; A.addChild(s); }
    sar.isik = new PX.Sprite(S.Efekt.doku('yumusak')); sar.isik.anchor.set(0.5); sar.isik.blendMode = 'add'; sar.isik.tint = 0xffe2a8; sar.isik.alpha = 0.2; sar.isik.width = 560; sar.isik.height = 400; A.addChild(sar.isik);
    sar.avize = new PX.Sprite(S.doku.al('avize')); sar.avize.anchor.set(0.5, 0); sar.avize.width = 150; sar.avize.height = 268; sar.avize.visible = false; A.addChild(sar.avize);
    sar.perde = new PX.Sprite(S.doku.al('perde')); sar.perde.anchor.set(0.5, 0); sar.perde.height = 660; sar.perde.width = 660 * 574 / 1280; sar.perde.position.set(1150 + sar.perde.width / 2, -14); A.addChild(sar.perde);
    sar.logo = new PX.Sprite(S.doku.al('logo')); sar.logo.width = 256; sar.logo.height = 256 * 337 / 512; sar.logo.position.set(20, 8); A.addChild(sar.logo);
  }
  // the inside of a porthole: the river picture (slides slowly) and whatever passes, masked to the round glass
  function lombozIc(A, x, y) {
    const PX = root.PIXI, kap = new PX.Container(), m = new PX.Graphics().circle(x, y, LOMBOZ_R + 2).fill(0xffffff);
    const n = new PX.Sprite(S.doku.al('nehir')); n.anchor.set(0.5); n.width = 236; n.height = 236 * 640 / 920; n.position.set(x, y);
    const gecen = new PX.Container();
    kap.addChild(n, gecen, m); kap.mask = m; A.addChild(kap);
    return { kap, nehir: n, gecen, x, y, faz: Math.random() * 6 };
  }

  // ---- the table block: back arms -> felt + board -> line arm -> rail -> mascot (front arms between its roots and its vest)
  function blokKur(maskotTanim) {
    const PX = root.PIXI, B = blok;
    arkaKolKap = new PX.Container(); arkaKolKap.label = 'arkaKollar'; B.addChild(arkaKolKap);
    const cuha = new PX.Sprite(S.doku.al('cuha')); cuha.position.set(CUHA[0], CUHA[1]); cuha.width = CUHA[2]; cuha.height = CUHA[3]; B.addChild(cuha);
    sar.ayirici = new PX.Graphics(); for (let c = 1; c < COLS; c++) sar.ayirici.rect(CUHA[0] + c * CELL - 1, CUHA[1] + 6, 2, CUHA[3] - 12).fill({ color: 0xd6a84a, alpha: 0.27 }); B.addChild(sar.ayirici);
    tahta = S.Tahta.olustur({ cols: COLS, rows: ROWS, cell: [CELL, CELL], gap: 0, mod: 'makara', dolgu: E.REG,
      sembolYap: id => { const a = S.Sembol.olustur(id); a.on && a.on('fx', fxOlay); klipSayaci(a, id); return a; },
      etiketYap: (metin, k) => (metin[0] === '#' ? sayimDamga(metin.slice(1), k) : sayiYap(Math.round(k.ch * 0.34)).kur(metin).view),
      izYap: s => (s.tur === 'hat' ? ipIz(s) : undefined) });
    tahta.view.position.set(BX, BY); B.addChild(tahta.view);
    hatKolKap = new PX.Container(); hatKolKap.label = 'hatKolu'; B.addChild(hatKolKap);
    sar.ray = new PX.Sprite(S.doku.al('ray')); sar.ray.position.set(CER[0], CER[1]); sar.ray.width = CER[2]; sar.ray.height = CER[3]; B.addChild(sar.ray);
    sar.parilti = new PX.Sprite(S.Efekt.doku('bant')); sar.parilti.anchor.set(0.5); sar.parilti.blendMode = 'add'; sar.parilti.alpha = 0.22; sar.parilti.tint = 0xffe0a0; sar.parilti.width = 90; sar.parilti.height = 40; B.addChild(sar.parilti);
    M = S.Kukla.olustur(maskotTanim, {}); M.boyut(maskotTanim.size[0] * MASKOT_OLCEK, maskotTanim.size[1] * MASKOT_OLCEK);
    B.addChild(M.view);
    onKolKap = new PX.Container(); onKolKap.label = 'onKollar'; M.araya(onKolKap, 1);       // over the arm roots (z 1), under the vest (z 4)
    M.on('fx', fxOlay);
    kollarKur();
    tahta.koy(tahtaDiz('TJQKATGJCRQKAPSJTRQGAKJCTQPATKJRGQCSKAJT'.slice(0, 35)));
    tahta.dinle('makaraDurdu', makaraDurdu);
    tahta.dinle('beklenti', b => {
      if (b.acik) { tepki('anticipate'); const p = hucre(b.c, 2); M.bak(p.x - M.view.x, p.y - M.view.y); durum.heyecan = 1.8; }
      else { M.birak(); M.bak(null); durum.heyecan = durum.bonus ? 1.4 : 1; }
    });
  }
  function klipSayaci(a, id) { const o = a.oyna.bind(a); a.oyna = (k, op) => { const n = id + '.' + k; SO.klipSay[n] = (SO.klipSay[n] || 0) + 1; return o(k, op); }; }
  // a winning line: a thin rope of the symbol's colour with an ink edge, drawn left to right
  function ipIz(s) {
    const g = new root.PIXI.Graphics(), pts = s.hucreler.map(([c, r]) => tahta.cellCenter(c, r)), col = s.renk == null ? 0xffffff : s.renk;
    const ciz = k => { g.clear(); if (pts.length < 2) return; const n = (pts.length - 1) * k, i = Math.floor(n), f = n - i, yol = pts.slice(0, i + 1);
      if (i < pts.length - 1) yol.push({ x: pts[i].x + (pts[i + 1].x - pts[i].x) * f, y: pts[i].y + (pts[i + 1].y - pts[i].y) * f });
      const p = () => { g.moveTo(yol[0].x, yol[0].y); for (let j = 1; j < yol.length; j++) g.lineTo(yol[j].x, yol[j].y); };
      p(); g.stroke({ width: 14, color: 0x1c0806, alpha: 0.85, cap: 'round', join: 'round' }); p(); g.stroke({ width: 7, color: col, cap: 'round', join: 'round' }); };
    ciz(0);
    return { view: g, oyna: () => S.tween(0.22, k => { if (!g.destroyed) ciz(k); }) };
  }
  // the Mystery Deck count stamp: a cream chip with an ink ring and a painted number on the die's corner
  function sayimDamga(n, k) {
    const PX = root.PIXI, kap = new PX.Container(), r = k.cw * 0.2;
    kap.addChild(new PX.Graphics().circle(0, 0, r).fill(0xfff1d0).stroke({ width: Math.max(3, r * 0.16), color: 0x1c0806 }));
    kap.addChild(sayiYap(Math.round(r * 1.4)).kur(n).view);
    kap.position.set(k.cw * 0.3, -k.ch * 0.3); return kap;
  }

  // =====================================================================================================================
  // the arms. Each arm is a Catmull-Rom spline through a root (follows the mascot's arm root) and control points that drift
  // slowly; drawn every frame as: ink outline, orange body, darker underside, light stripe, a row of cream suckers, a tapered
  // or curled tip, or a painted prop at the tip (card fan, chip). No segments, no joints.
  // =====================================================================================================================
  function catmull(P, n) {
    const out = []; if (P.length < 2) return P.slice();
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t;
        out.push({ x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
                   y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3) }); }
    }
    out.push({ x: P[P.length - 1].x, y: P[P.length - 1].y }); return out;
  }
  // a curl at the end: the tip winds ~1 turn towards the sucker side, the radius shrinking
  function kivir(pts, R, yon, tur) {
    const a = pts[pts.length - 1], b = pts[pts.length - 2]; let ang = Math.atan2(a.y - b.y, a.x - b.x), x = a.x, y = a.y;
    const n = 16, top = (tur || 1) * Math.PI * 2;
    for (let i = 1; i <= n; i++) { const k = i / n, r = R * (1 - 0.7 * k), da = top / n * yon; ang += da; x += Math.cos(ang) * r * Math.abs(da); y += Math.sin(ang) * r * Math.abs(da); pts.push({ x, y }); }
    return pts;
  }
  // lengths along a polyline
  function uzunluk(pts) { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)); return L; }
  function kes(pts, L, boy) {                                           // the polyline cut at length `boy`
    if (boy >= L[L.length - 1]) return pts; const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) { if (L[i] < boy) { out.push(pts[i]); continue; } const f = (boy - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); out.push({ x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * f }); break; }
    return out;
  }
  /* kolCiz(g, pts, w0, w1, yan): one continuous arm along pts (root first). yan = +1/-1: the side of the suckers. */
  function kolCiz(g, pts, w0, w1, yan, o) {
    o = o || {}; const n = pts.length; if (n < 2) return;
    const L = uzunluk(pts), top = L[n - 1] || 1, W = [], N = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      N.push({ x: -dy / d, y: dx / d }); const t = L[i] / top; W.push(w0 + (w1 - w0) * Math.pow(t, 0.85));
    }
    const yanCizgi = (k0, k1, i0, i1) => { const A = [], B = []; for (let i = i0; i <= i1; i++) { const p = pts[i], nn = N[i], w = W[i] / 2; A.push(p.x + nn.x * w * k0 * yan, p.y + nn.y * w * k0 * yan); B.push(p.x + nn.x * w * k1 * yan, p.y + nn.y * w * k1 * yan); }
      const out = A.slice(); for (let i = B.length - 2; i >= 0; i -= 2) out.push(B[i], B[i + 1]); return out; };
    const kontur = Math.max(2.4, w0 * 0.09), uc = pts[n - 1];
    // outline: the body widened by the ink width, round tip
    const dis = []; for (let i = 0; i < n; i++) { const p = pts[i], nn = N[i], w = W[i] / 2 + kontur; dis.push(p.x + nn.x * w, p.y + nn.y * w); }
    for (let i = n - 1; i >= 0; i--) { const p = pts[i], nn = N[i], w = W[i] / 2 + kontur; dis.push(p.x - nn.x * w, p.y - nn.y * w); }
    g.poly(dis).fill(KOL.kenar); g.circle(uc.x, uc.y, W[n - 1] / 2 + kontur).fill(KOL.kenar);
    if (o.kok !== false) g.circle(pts[0].x, pts[0].y, W[0] / 2 + kontur).fill(KOL.kenar);
    g.poly(yanCizgi(-1, 1, 0, n - 1)).fill(KOL.dolgu); g.circle(uc.x, uc.y, W[n - 1] / 2).fill(KOL.dolgu);
    if (o.kok !== false) g.circle(pts[0].x, pts[0].y, W[0] / 2).fill(KOL.dolgu);
    g.poly(yanCizgi(0.1, 1, 0, n - 1)).fill(KOL.golge);                // the darker underside
    const i0 = Math.floor(n * 0.08), i1 = Math.max(i0 + 1, Math.floor(n * 0.86));
    g.poly(yanCizgi(-0.62, -0.3, i0, i1)).fill({ color: KOL.isik, alpha: 0.85 });   // the light stripe on the top side
    // the suckers: a row of cream cups on the underside, spaced by the arm's width, smaller towards the tip
    let s = top * 0.06;
    for (let guard = 0; guard < 60 && s < top * 0.97; guard++) {
      let i = 1; while (i < n - 1 && L[i] < s) i++;
      const f = (s - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]), px = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f, py = pts[i - 1].y + (pts[i].y - pts[i - 1].y) * f;
      const w = W[i - 1] + (W[i] - W[i - 1]) * f, nn = N[i], r = Math.max(1.6, w * 0.15), cx = px + nn.x * w * 0.36 * yan, cy = py + nn.y * w * 0.36 * yan;
      g.circle(cx, cy, r + Math.max(1.2, r * 0.32)).fill(KOL.kenar); g.circle(cx, cy, r).fill(KOL.vantuz);      // fills only (a stroke re-tessellates every frame)
      if (r > 4) g.circle(cx, cy, r * 0.42).fill({ color: KOL.golge, alpha: 0.8 });
      s += Math.max(6, w * 0.72);
    }
  }
  /* idle arms (ARM table): control points in block design px per layout; [x, y, sway px, period s]. The first point is the
     root (taken from the mascot every frame). kat: 'on' (in front of the rail, under the vest) or 'arka' (behind the table). */
  const KOLLAR = {
    land: [
      { ad: 'ustRay', kat: 'on', kok: 'kokL', yan: 1, w: [40, 9], kivrim: [16, 1, 1.15], n: [[1062, 196, 6, 5.2], [1022, 118, 4, 6.1], [990, 60, 2, 4.4], [950, 38, 2, 4.8]] },
      { ad: 'sagRay', kat: 'on', kok: 'kokL', yan: -1, w: [42, 9], kivrim: [14, -1, 1.2], n: [[1072, 318, 7, 5.8], [1040, 400, 5, 4.9], [1004, 440, 2, 5.4], [992, 470, 1.5, 6.2]] },
      { ad: 'altRay', kat: 'on', kok: 'kokR', yan: 1, w: [44, 9], kivrim: [15, 1, 1.1], n: [[1150, 380, 8, 6.4], [1092, 520, 6, 5.5], [1040, 596, 3, 4.7], [978, 604, 2, 5.1], [935, 598, 1.5, 4.3]] },
      { ad: 'kart', kat: 'arka', kok: 'kokR', yan: -1, w: [40, 24], uc: 'uc_kart', n: [[1190, 330, 10, 6.8], [1232, 430, 12, 5.9], [1206, 512, 10, 7.3], [1238, 478, 8, 6.2]] },
      { ad: 'fis', kat: 'arka', kok: 'kokR', yan: 1, w: [38, 24], uc: 'uc_fis', n: [[1210, 210, 10, 5.6], [1244, 130, 10, 6.6], [1236, 64, 8, 5.1]] },
    ],
    port: [
      { ad: 'ustRay', kat: 'on', kok: 'kokL', yan: 1, w: [40, 9], kivrim: [15, 1, 1.15], n: [[858, -96, 6, 5.2], [846, -20, 4, 6.1], [862, 30, 2, 4.4], [898, 46, 2, 4.8]] },
      { ad: 'sagRay', kat: 'on', kok: 'kokR', yan: -1, w: [42, 9], kivrim: [14, -1, 1.2], n: [[984, -110, 7, 5.8], [1034, -30, 5, 4.9], [1022, 40, 2, 5.4], [1002, 70, 1.5, 6.2]] },
      { ad: 'altRay', kat: 'on', kok: 'kokL', yan: -1, w: [42, 9], kivrim: [14, -1, 1.1], n: [[812, -120, 7, 6.4], [744, -60, 5, 5.5], [712, 6, 3, 4.7], [690, 42, 2, 5.1]] },
      { ad: 'kart', kat: 'arka', kok: 'kokR', yan: -1, w: [40, 24], uc: 'uc_kart', n: [[1000, -190, 10, 6.8], [1030, -270, 10, 5.9], [1010, -330, 8, 7.3]] },
      { ad: 'fis', kat: 'arka', kok: 'kokL', yan: 1, w: [38, 24], uc: 'uc_fis', n: [[800, -200, 10, 5.6], [764, -270, 10, 6.6], [770, -330, 8, 5.1]] },
    ],
  };
  const UC = { uc_kart: { piv: [0.0124, 0.7769], kok: 82, boy: [323, 251] }, uc_fis: { piv: [0.0138, 0.7658], kok: 81, boy: [290, 237] }, uc_yen: { piv: [0.0144, 0.5076], kok: 92, boy: [347, 132] } };
  function ucSprite(ad) { const s = new root.PIXI.Sprite(S.doku.al(ad)), u = UC[ad]; s.anchor.set(u.piv[0], u.piv[1]); return s; }
  function kollarKur() {
    for (const k of kollar) { k.g.destroy(); if (k.sp) k.sp.destroy(); }
    kollar = [];
    for (const d of KOLLAR[durum.port ? 'port' : 'land']) {
      const g = new root.PIXI.Graphics(), kap = d.kat === 'on' ? onKolKap : arkaKolKap; kap.addChild(g);
      const k = { d, g, sp: null, faz: Math.random() * 10 };
      if (d.uc) { k.sp = ucSprite(d.uc); kap.addChild(k.sp); }
      kollar.push(k);
    }
    // the front arms are inside the mascot's view: draw them in block coordinates
    onKolKap.position.set(-M.view.x, -M.view.y);
  }
  let kolZaman = 0, kolKare = 0;
  function kollariCiz(dt) {
    if (!M || !kollar.length) return;
    kolZaman += dt / 1000; const h = durum.heyecan; SO.sayac.kol++;
    onKolKap.position.set(-M.view.x, -M.view.y);
    kolKare = (kolKare + 1) & 1; const yavas = h <= 1.05 && /^(idle|puff)$/.test(M.durum || '');
    for (let ki = 0; ki < kollar.length; ki++) {
      // the idle arms sway slowly (a few px per second): each is redrawn on every other frame, half of them per frame
      const k = kollar[ki]; if (yavas && (ki & 1) !== kolKare && k.cizildi) continue; k.cizildi = true;
      const d = k.d, kp = M.nokta(d.kok, 70, 40); if (!kp) continue;
      const P = [{ x: kp.x + M.view.x, y: kp.y + M.view.y }];
      d.n.forEach(([x, y, a, per], i) => { const t = kolZaman * (0.6 + 0.4 * h) * Math.PI * 2 / per + k.faz + i * 1.3, amp = 1.5 * a * (i === d.n.length - 1 && d.kivrim ? 1 : h);
        P.push({ x: x + Math.sin(t) * amp, y: y + Math.cos(t * 0.8 + i) * amp * 0.8 }); });
      let pts = catmull(P, 7);
      if (d.kivrim) pts = kivir(pts, d.kivrim[0] * (1 + 0.08 * Math.sin(kolZaman * 1.3 + k.faz)), d.kivrim[1], d.kivrim[2]);
      k.g.clear(); kolCiz(k.g, pts, d.w[0], d.w[1], d.yan, { kok: false });
      if (k.sp) { const a = pts[pts.length - 2], b = pts[pts.length - 1], u = UC[d.uc]; k.sp.position.set(b.x, b.y); k.sp.rotation = Math.atan2(b.y - a.y, b.x - a.x); k.sp.scale.set(d.w[1] / u.kok); }
    }
  }

  /* hatKolu(line, c): the line arm. It comes from under the right rail and reaches along the line's cells (c = 6 down to c),
     a shirt cuff at its tip. Returns { uzat(sn), geri(sn), agiz() (the cuff's mouth in block px), kaldir() }. */
  function hatKolu(line, c, o) {
    o = o || {}; const PX = root.PIXI, L = E.LINES[line], g = new PX.Graphics(), cuff = ucSprite('uc_yen'); hatKolKap.addChild(g, cuff);
    const W0 = 36, W1 = 24, k = W1 / UC.uc_yen.kok, cuffBoy = UC.uc_yen.boy[0] * k * 0.92;
    const P = [{ x: 1060, y: hucre(6, L[6]).y + 14 }, { x: 1004, y: hucre(6, L[6]).y }];
    for (let cc = 6; cc >= c; cc--) P.push(hucre(cc, L[cc]));
    let pts = catmull(P, 8); const Ls = uzunluk(pts), top = Ls[Ls.length - 1], hedef = Math.max(40, top - cuffBoy - (o.ic ? 0 : 6));
    pts = kes(pts, Ls, hedef); const Lk = uzunluk(pts); SO.sayac.kolEnUzun = Math.max(SO.sayac.kolEnUzun || 0, Math.round(hedef));
    let f = 0; durum.hatAcik++; SO.sayac.hatKolu++;
    const ciz = () => { if (g.destroyed) return; g.clear(); const p = kes(pts, Lk, 40 + (hedef - 40) * f); kolCiz(g, p, W0, W1, 1, { kok: false });
      const a = p[p.length - 2] || p[0], b = p[p.length - 1]; cuff.position.set(b.x, b.y); cuff.rotation = Math.atan2(b.y - a.y, b.x - a.x); cuff.scale.set(k); g.visible = cuff.visible = f > 0.02; };
    ciz();
    const api = {
      uzat: sn => S.tween(sn || 0.36, e => { f = e; ciz(); }, S.ease.back),
      geri: sn => S.tween(sn || 0.3, e => { f = 1 - e; ciz(); }, S.ease.inOut).then(() => api.kaldir()),
      agiz: () => { const r = cuff.rotation, L0 = UC.uc_yen.boy[0] * k; return { x: cuff.x + Math.cos(r) * L0 * 0.94, y: cuff.y + Math.sin(r) * L0 * 0.94, a: r }; },
      kaldir: () => { if (!g.destroyed) { g.destroy(); cuff.destroy(); durum.hatAcik = Math.max(0, durum.hatAcik - 1); } },
    };
    return api;
  }

  // ---- ambient life (on the ambient clock: turbo never speeds it up)
  function yasamKur() {
    let t = 0;
    S.every(dt => {
      t += dt / 1000;
      // the river slides behind every porthole (20-30 s), the lamp light wanders over the wall, the curtain sways
      for (const L of sar.lombozlar) L.nehir.x = L.x + Math.sin(t * 2 * Math.PI / 26 + L.faz) * 22;
      sar.isik.position.set(640 + Math.sin(t * 2 * Math.PI / 23) * 360, 300 + Math.sin(t * 2 * Math.PI / 17 + 1) * 140);
      sar.isik.alpha = 0.16 + 0.05 * Math.sin(t * 2 * Math.PI / 5.3);
      sar.perde.rotation = Math.sin(t * 2 * Math.PI / 6.4) * 0.022; sar.perde.scale.x = Math.abs(sar.perde.scale.x) * (1 + 0.012 * Math.sin(t * 2 * Math.PI / 4.1)) / (1 + 0.012 * Math.sin((t - dt / 1000) * 2 * Math.PI / 4.1));
      if (sar.avize.visible) sar.avize.rotation = Math.sin(t * 2 * Math.PI / 4.6) * 0.06;
      // a glint runs round the leather rail now and then
      const k = (t % 7) / 7; sar.parilti.visible = k < 0.5; const kk = k / 0.5; sar.parilti.position.set(CER[0] + 40 + (CER[2] - 80) * kk, CER[1] + 22);
    }, { ambient: true });
    // something passes a porthole every 5-12 s: the paddle steamer, a jumping catfish, a gull
    S.Efekt.ortam.yasam({ aralik: [5, 12], ilk: 2.5, olaylar: [{ agirlik: 2, yap: () => gecen('vapur') }, { agirlik: 1.5, yap: () => gecen('yayin_baligi') }, { agirlik: 1.5, yap: () => gecen('marti') }] });
  }
  function gecen(tur) {
    const PX = root.PIXI, aday = sar.lombozlar.filter(L => L.kap.visible && L.kap.worldVisible !== false); if (!aday.length) return Promise.resolve();
    const L = aday[Math.floor(Math.random() * aday.length)], s = new PX.Sprite(S.doku.al(tur)); SO.sayac.gecen = (SO.sayac.gecen || 0) + 1;
    const ters = Math.random() < 0.5, R = LOMBOZ_R + 50;
    if (tur === 'vapur') { s.anchor.set(0.5, 0.9); s.width = 70; s.height = 44; if (ters) s.scale.x *= -1; L.gecen.addChild(s);
      return S.tween(9, (e, k) => { if (s.destroyed) return; s.position.set(L.x + (ters ? 1 : -1) * R * (1 - 2 * k), L.y + 26 + Math.sin(k * 30) * 1.2); }, S.ease.lin, { ambient: true }).then(() => s.destroy()); }
    if (tur === 'marti') { s.anchor.set(0.5); s.width = 64; s.height = 27; if (!ters) s.scale.x *= -1; L.gecen.addChild(s);
      return S.tween(4.2, (e, k) => { if (s.destroyed) return; s.position.set(L.x + (ters ? 1 : -1) * R * (1 - 2 * k), L.y - 30 + Math.sin(k * 9) * 8); s.scale.y = Math.abs(s.scale.y) * (1 + 0.12 * Math.sin(k * 40)) / (1 + 0.12 * Math.sin(Math.max(0, k - 0.01) * 40)); }, S.ease.lin, { ambient: true }).then(() => s.destroy()); }
    // the catfish jumps out of the river in an arc and drops back
    s.anchor.set(0.5); s.width = 63; s.height = 46; if (ters) s.scale.x *= -1; L.gecen.addChild(s);
    return S.tween(2.2, (e, k) => { if (s.destroyed) return; s.position.set(L.x + (ters ? 1 : -1) * 55 * (1 - 2 * k), L.y + 60 - Math.sin(Math.PI * k) * 80); s.rotation = (ters ? -1 : 1) * (k - 0.5) * 1.6; }, S.ease.lin, { ambient: true }).then(() => s.destroy());
  }

  // =====================================================================================================================
  // 2. layout: the shell reports the free rectangle above (or beside) the bar; the block is fitted into it
  // =====================================================================================================================
  function diz() {
    const Y = S.yerlesim; if (!Y || !blok) return;
    const G = Y.gorunen;
    let f = { x: G.x, y: G.y, w: G.w, h: G.h * 0.86 };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - Y.x) / Y.k, y: (bolge.free.y - Y.y) / Y.k, w: bolge.free.w / Y.k, h: bolge.free.h / Y.k };
    const port = G.h > G.w * 1.05, degisti = port !== durum.port; durum.port = port;
    const K = KUTU[port ? 'port' : 'land'];
    const s = Math.min(f.w * (port ? 0.985 : 0.99) / K.w, f.h / K.h), top = f.y + Math.max(0, (f.h - K.h * s) * (port ? 0.42 : 0.5));
    blok.scale.set(s); blok.position.set(f.x + f.w / 2 - (K.x + K.w / 2) * s, top - K.y * s);
    arka.scale.set(s); arka.position.copyFrom(blok.position);
    const my = MASKOT_YER[port ? 'port' : 'land']; M.view.position.set(my[0], my[1]);
    if (degisti || !kollar.length) kollarKur();
    // back scene: landscape = the painted wall; portrait = flat wall, a cut porthole and the chandelier above the table
    sar.duvar.visible = !port; sar.lombozKes.visible = port;
    sar.lombozlar.forEach((L, i) => { L.kap.visible = port ? i === 2 : i < 2; });
    sar.avize.visible = port; sar.avize.position.set(600, -470);
    // fills behind the wall art: the visible rectangle in back-scene units
    const x0 = (G.x - arka.x) / s - 20, x1 = (G.x + G.w - arka.x) / s + 20, y0 = (G.y - arka.y) / s - 20, y1 = (G.y + G.h - arka.y) / s + 20, deck = 619;
    sar.dolgu.clear().rect(x0, y0, x1 - x0, deck - y0).fill(DUVAR).rect(x0, deck, x1 - x0, Math.max(10, y1 - deck)).fill(GUVERTE);
    // the logo: top-left of the visible wall, never over the frame (landscape: between the screen edge and the rail)
    { const lw = port ? 256 : Math.max(150, Math.min(250, CER[0] - 14 - Math.max(x0 + 18, -120))), lx = port ? 262 : Math.max(x0 + 18, CER[0] - 14 - lw);
      sar.logo.width = lw; sar.logo.height = lw * 337 / 512; sar.logo.position.set(lx, port ? -420 : Math.max(y0 + 22, -40)); }
    sar.perde.position.set(Math.min(1150 + sar.perde.width / 2, x1 - 20 - sar.perde.width / 2 + 40), port ? -560 : -14); sar.perde.height = port ? 1180 : 660; sar.perde.width = sar.perde.height * 574 / 1280;
    durum.s = s; SO.serbest = f;
    if (S.MANUAL) S.ciz();
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  function kutuCss(r) {
    const Y = S.yerlesim; if (!Y || !blok) return null; const s = blok.scale.x * Y.k, x = Y.x + blok.x * Y.k, y = Y.y + blok.y * Y.k;
    return { x: x + r.x * s, y: y + r.y * s, w: r.w * s, h: r.h * s, olcek: s, hucre: CELL * s };
  }
  const kutu = () => kutuCss(KUTU[durum.port ? 'port' : 'land']);
  const tahtaKutu = () => kutuCss({ x: CER[0], y: CER[1], w: CER[2], h: CER[3] });

  // =====================================================================================================================
  // 3. the event player
  // =====================================================================================================================
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  function tepki(d, o) { if (!M) return; SO.tepkiSay[d] = (SO.tepkiSay[d] || 0) + 1; return M.tepki(d, o); }
  const bakHucre = (c, r) => { const p = hucre(c, r); M.bak(p.x - M.view.x, p.y - M.view.y); };

  // one landing sound per reel (the most valuable symbol); Mystery Deck: the dice are counted as their reels stop
  function makaraDurdu(ev) {
    if (!st) return; const ids = ev.ids || [], c = ev.c;
    let best = null; for (const id of ids) if (!best || (DEGER[id] || 0) > (DEGER[best] || 0)) best = id;
    if (best) ses(INIS[best] || 'land_letter', INIS[best] ? { semis: best === 'S' ? Math.min(st.zar, 4) * 2 : 0 } : { vol: 0.7 });
    for (let r = 0; r < ids.length; r++) if (ids[r] === 'S') {
      st.zar++;
      if (st.sayim) { sayimEtiket.push(tahta.etiket(c, r, '#' + st.zar, { kalici: true })); SO.sayac.bonusSay = st.zar; }
      if (st.zar === 2 && !st.bonus) { tepki('anticipate'); bakHucre(c, r); }
    }
  }
  function rozetTemizle(yapiskanDa) {
    for (const [k, z] of [...rozetler]) { if (z.yapiskan && !yapiskanDa) continue; try { z.aktor.ayir && z.aktor.ayir(z.sayi.view); } catch (e) { /* */ } z.sayi.yokEt(); rozetler.delete(k); }
  }
  function rozetYaz(aktor, c, r, mult, yapiskan) {
    const k = anahtar(c, r), eski = rozetler.get(k); if (eski) { try { eski.aktor.ayir && eski.aktor.ayir(eski.sayi.view); } catch (e) { /* */ } eski.sayi.yokEt(); }
    const n = sayiYap(36).kur('×' + mult), txt = String(mult).length + 1; n.view.scale.set(Math.min(1, 62 / (txt * 26)));
    if (aktor.tak) aktor.tak('sayi', n.view);
    rozetler.set(k, { aktor, sayi: n, mult, yapiskan: !!yapiskan });
  }

  const OLAY = {
    async reveal(e, sonraki, hooks) {
      if (!st.bonus) hooks.spinStart({ first: st.ilk, free: false });
      st.ilk = false; st.sonTahta = e; st.zar = 0; spinSes = new Set(); antSay = 0;
      tahta.kazancTemizle(true); S.saat.slam(false); st.slam = false;
      rozetTemizle(false);
      st.sayim = st.ctx.mode === 'mystery' && !st.bonus;
      if (M.durum === 'idle') tepki('spin');
      ses('spin_start');
      // anticipation comes from the engine (opening spin only: earlier reels show 2+ dice); free spins: no slowdown.
      // The fastest speed skips it, except on the Mystery Deck spin (the rules promise the slow reels there at every speed).
      const ant = (e.anticipation || []).map((v, c) => (v ? c : -1)).filter(c => c >= 0);
      await tahta.don(tahtaDiz(e.board), { turbo: durum.turbo > 0 || durum.hizli, beklenti: ant.length && (durum.turbo !== 2 || st.sayim) ? { makaralar: ant, tut: id => id === 'S' || id === 'W' } : null });
      M.birak(); M.bak(null); durum.heyecan = durum.bonus ? 1.4 : 1;
      if (!sonraki || (sonraki.type !== 'win' && sonraki.type !== 'sleeve')) await bosSpin(sonraki, hooks);
    },
    // the dealer's sleeve: an arm reaches along each ace's line, a card slides out of the cuff and flips to a WILD ×N
    async sleeve(e, sonraki, hooks) {
      const aces = e.aces || [], hz = hizK(), held = st.bonus === 'river' || st.bonus === 'stacked';
      SO.sayac.as += aces.length;
      tepki('multiplier');
      const grup = aces.length > 4 ? 0.09 : 0.16;
      await Promise.all(aces.map((a, i) => S.wait(i * grup * hz).then(() => asDagit(a, held, hz))));
      // Stacked Deck: a new ace doubles the aces next to it
      for (const a of aces) for (const [c, r, m] of (a.doubles || [])) { const z = rozetler.get(anahtar(c, r)); if (z) { rozetYaz(z.aktor, c, r, m, z.yapiskan); z.aktor.oyna('land'); ses('mult_stamp', { semis: 3 }); } }
      if (!sonraki || sonraki.type !== 'win') { if (aces.length && !aces.some(a => a.wins)) tepki('sad'); if (!sonraki || sonraki.type !== 'fsTrigger') await bosSpin(sonraki, hooks); }
    },
    // line wins: the lines draw, a WILD line is swept by the arm, its aces stamp, the amount counts from base to the real win
    async win(e, sonraki, hooks) {
      const lines = e.lines.map(l => Object.assign({}, l, { cells: E.lineCells(l.line, l.count) }));
      const carpan = lines.filter(l => l.mult > 1), x = e.win / 100;
      const iyi = lines.reduce((a, l) => (l.win > a.win ? l : a), lines[0]), orta = iyi.cells[Math.floor((iyi.cells.length - 1) / 2)];
      const tabanToplam = Math.min(E.WINCAP, st.toplam + (carpan.length ? e.pays : e.win));
      hooks.win({ total: tabanToplam });
      ses(x >= 5 ? 'win_big' : x >= 1 ? 'win_mid' : 'win_small', { tier: x >= 5 ? 2 : x >= 1 ? 1 : 0, semis: Math.min(lines.length - 1, 4) });
      const goster = lines.length > 12 ? lines.slice().sort((a, b) => b.win - a.win).slice(0, 12) : lines;
      const sup = carpan.slice().sort((a, b) => b.win - a.win).slice(0, 2).map(l => supur(l));
      await Promise.all([tahta.kazanc(goster.map(l => ({ hucreler: l.cells, tur: 'hat', renk: IZ[l.sym] || 0xffffff, etiket: l === iyi ? { metin: SO.para(carpan.length ? e.pays : e.win), c: orta[0], r: orta[1] } : null })), { turbo: durum.turbo > 0 })].concat(sup));
      if (carpan.length) await carpanSay(e, carpan, iyi, orta);
      else { tepki(x >= 10 ? 'react_big' : 'react_small'); if (!st.gec) await isaret(iyi); }
      st.toplam = Math.min(E.WINCAP, st.toplam + e.win); hooks.win({ total: st.toplam });
      if (!sonraki || (sonraki.type !== 'fsTrigger' && sonraki.type !== 'retrigger')) hooks.spinEnd({ win: e.win, total: st.toplam });
      if (st.slam) S.saat.slam(false);
    },
    async fsTrigger(e, sonraki, hooks) {
      st.bonus = e.kind; durum.tur = e.kind;
      if (root.Ses && root.Ses.isit) root.Ses.isit(['bonus_enter', 'bonus_card', 'riverboat_horn', 'music:bonus']);
      tahta.kazancTemizle(true);
      ses('dice_land', { semis: 4 });
      await tahta.kazanc({ hucreler: e.bonus, tur: 'kume', renk: 0xffc21a, izYap: () => null });
      tepki('bonus'); durum.heyecan = 2;
      if (st.ctx.mode === 'mystery') await S.wait(0.5 * hizK());
      // the saloon curtain closes over everything, the bonus look is set behind it, the shell's card names the bonus
      const h = await S.Efekt.gecis.perde({ yon: 'yatay', doku: S.doku.al('perde'), tut: true, sure: 0.5 });
      ses('bonus_enter');
      for (const k of sayimEtiket) k && k.kaldir && k.kaldir(); sayimEtiket = [];
      tahta.kazancTemizle(true); rozetTemizle(true);
      bonusSahnesi(e.kind);
      await hooks.bonusStart({ kind: e.kind, spins: e.spins });
      if (e.kind === 'river') ses('riverboat_horn');
      await h.ac(0.55); SO.sayac.gecis++;
      muzik('bonus');
      // Stacked Deck: reels 2 and 3 open fully dealt (10 aces stay for the whole bonus)
      if (e.kind === 'stacked' && e.aces) await Promise.all(e.aces.map(([c, r, m], i) => S.wait(i * 0.07).then(() => asDagit({ c, r, mult: m, line: rowLine(r) }, true, hizK()))));
      durum.heyecan = 1.4;
    },
    fsSpin(e, sonraki, hooks) { hooks.fsSpin({ left: e.left }); hooks.spinStart({ first: false, free: true }); },
    async retrigger(e, sonraki, hooks) {
      ses('retrigger', { tier: 1 }); tepki('react_big');
      await tahta.kazanc({ hucreler: e.bonus, tur: 'kume', renk: 0xffc21a, izYap: () => null });
      hooks.retrigger({ added: e.add, left: e.left });
      hooks.spinEnd({ total: st.toplam });
    },
    // Stacked Deck floor: the bonus total is raised to the Mystery Deck price (rule written in the game info)
    async floor(e, sonraki, hooks) { st.toplam = Math.min(E.WINCAP, st.toplam + (e.to - e.from)); hooks.win({ total: st.toplam }); ses('mult_stamp', { semis: 5 }); await S.wait(0.4); },
    wincap(e, sonraki, hooks) { st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); tepki('react_big', { oncelik: 9 }); S.Efekt.sarsinti(12, 0.5); },
    async fsEnd(e, sonraki, hooks) {
      if (st.gec) { S.saat.skip(false); tahta.kazancTemizle(true); if (st.sonTahta) tahta.koy(tahtaDiz(st.sonTahta.board)); }
      const kart = hooks.bonusEnd({ kind: st.bonus, win: e.win, total: st.toplam, skipped: st.gec, capped: st.tavan });
      await kutla(e.win / 100, kart);
      await bonusCikis();
      st.bonus = null; st.gec = false; st.kartli = true;
    },
    async finalWin(e, sonraki, hooks) { const kart = hooks.final({ win: e.win }); if (st.kartli) await kart; else await kutla(e.win / 100, kart); },
  };
  const rowLine = r => (E.ROW_LINE ? E.ROW_LINE[r] : r);
  async function bosSpin(sonraki, hooks) {
    if (!sonraki || sonraki.type !== 'fsTrigger') hooks.spinEnd({ win: 0, total: st.toplam });
    if (st.slam) S.saat.slam(false);
  }

  // one ace: the line arm reaches along its line, the card slides from the cuff onto the cell, flips to the WILD, the arm pulls back
  async function asDagit(a, held, hz) {
    const PX = root.PIXI, { c, r } = a, line = a.line == null ? rowLine(r) : a.line;
    const kol = hatKolu(line, c);
    ses('arm_stretch', { semis: (c % 3) });
    await kol.uzat(0.34 * hz);
    const m = kol.agiz(), hp = hucre(c, r);
    const kart = new PX.Sprite(S.doku.al('back')); kart.anchor.set(0.5); kart.width = kart.height = CELL * 0.4; kart.rotation = m.a; kart.position.set(m.x, m.y); hatKolKap.addChild(kart);
    ses('sleeve_slide', { semis: (c + r) % 4 });
    await S.tween(0.2 * hz, e => { kart.position.set(m.x + (hp.x - m.x) * e, m.y + (hp.y - m.y) * e); const sz = CELL * (0.4 + 0.58 * e); kart.width = kart.height = sz; kart.rotation = m.a * (1 - e); }, S.ease.out);
    // the flip: back face narrows to nothing, the WILD opens from nothing (the card stays on its cell for the whole flip)
    const geri = kol.geri(0.3 * hz).then(() => ses('arm_suck', { vol: 0.6 }));
    const genis = kart.width;
    await S.tween(0.1 * hz, e => { kart.width = genis * (1 - e); }, S.ease.in);
    kart.destroy();
    ses('card_flip', { semis: Math.min(6, a.mult) });
    let aktor;
    if (held) { aktor = tahta.yapistir(c, r, 'W', { ort: true, giris: false }); aktor.view.scale.x = 0.01; await S.tween(0.14 * hz, e => { aktor.view.scale.x = Math.max(0.01, e); }, S.ease.back); }
    else aktor = await tahta.degistir(c, r, 'W', { anim: async ({ eskiKap, yeniKap }) => { eskiKap.alpha = 0; yeniKap.scale.x = 0.01; await S.tween(0.14 * hz, e => { yeniKap.scale.x = Math.max(0.01, e); }, S.ease.back); } });
    rozetYaz(aktor, c, r, a.mult, held);
    aktor.oyna('land');
    if (a.mult >= 5) { const p = hucreEfekt(c, r); S.Efekt.patlat('isilti', p.x, p.y, { adet: 4 + a.mult }); }
    await geri;
  }
  // a winning ace line: the arm sweeps the whole run once (from the rail to the first reel) and pulls back
  async function supur(l) {
    const hz = hizK(), kol = hatKolu(l.line, 0, { ic: true });
    ses('arm_stretch', { semis: 2 });
    await kol.uzat(0.3 * hz); await S.wait(0.12 * hz); await kol.geri(0.26 * hz);
  }
  // a plain winning line: the dealer's line arm reaches over the paying run, taps its last cell and pulls back
  async function isaret(l) {
    const hz = hizK(), son = l.cells[l.cells.length - 1], kol = hatKolu(l.line, son[0]);
    ses('arm_stretch', { semis: 1 });
    await kol.uzat(0.3 * hz); S.Efekt.patlat('isilti', hucreEfekt(son[0], son[1]).x, hucreEfekt(son[0], son[1]).y, { adet: 5 });
    await S.wait(0.1 * hz); await kol.geri(0.24 * hz);
  }
  // the multiplied lines: every ace on them stamps, the product flies onto the amount, the amount counts to the real win
  async function carpanSay(e, carpan, iyi, orta) {
    const s = durum.s, hedef = hucreEfekt(orta[0], orta[1]), m = iyi.mult > 1 ? iyi.mult : Math.max(...carpan.map(l => l.mult)), buyuk = m >= 10;
    const asHucre = new Set(); for (const l of carpan) for (const [c, r] of l.aces) asHucre.add(anahtar(c, r));
    for (const k of asHucre) { const z = rozetler.get(k); if (z) z.aktor.oyna('win'); }
    const kaynak = [...asHucre][0], [kc, kr] = kaynak ? kaynak.split(',').map(Number) : orta;
    await S.wait(0.3 * hizK());
    const uc = sayiYap(44 * s).kur('×' + m);
    await S.Efekt.uc(hucreEfekt(kc, kr), hedef, { sprite: uc.view, sure: 0.34 * hizK(), olcekSon: 1.5, renk: 0xffd24a });
    uc.yokEt();
    ses(buyuk ? 'mult_big' : 'mult_stamp', { tier: buyuk ? 2 : 1 });
    tepki('multiplier');
    S.Efekt.patlat('kivilcim', hedef.x, hedef.y, { adet: buyuk ? 26 : 14, renk: [0xffffff, 0xffd24a] });
    S.Efekt.sokHalkasi(hedef.x, hedef.y, { yaricap: 90 * s * (buyuk ? 1.5 : 1), renk: 0xffd24a, sure: 0.4 });
    if (buyuk) S.Efekt.sarsinti(6, 0.3);
    if (tutarSayi) tutarSayi.yokEt();
    const n = tutarSayi = sayiYap(46 * s, { bicim: v => SO.para(Math.round(v)) }); n.kur(e.pays); n.view.position.set(hedef.x, hedef.y + 34 * s); S.katman.efekt.addChild(n.view);
    await n.say(e.pays, e.win, { sure: (buyuk ? 0.9 : 0.55) / (durum.turbo ? 2 : 1), ses: 'count_tick', sesAralik: 60 });
    ses('count_end', { tier: buyuk ? 3 : 1 });
    S.wait(0.9).then(() => { if (tutarSayi === n) S.tween(0.25, k => { if (!n.view.destroyed) n.view.alpha = 1 - k; }).then(() => { if (tutarSayi === n) { n.yokEt(); tutarSayi = null; } }); });
  }

  /* oynat(round, hooks, ctx): plays one round's events in order. round.events is the engine's book. */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [];
    st = { toplam: 0, ilk: true, bonus: null, tavan: false, gec: false, slam: false, kartli: false, sonTahta: null, ctx: ctx || {}, zar: 0, sayim: false };
    durum.mesgul = true; SO.sayac.tur++; S.saat.skip(false); S.saat.slam(false); bosSure = 0;
    if (st.ctx.mode === 'mystery') S.Efekt.gecis.renk(0x7a3cff, { guc: 0.16, vinyet: 0.35, sure: 0.4 });
    if (st.ctx.mode === 'aceup') { const p = efektNokta(BX, BY); S.Efekt.isinlar(p.x, p.y, { yaricap: 520 * durum.s, renk: 0xffc21a, alfa: 0.35, sure: 1.6 }); tepki('bonus'); }
    try {
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i];
        // a skipped bonus is NOT played faster: what is left is only added up, then the total card (shell rule)
        if (st.gec && st.bonus && e.type !== 'fsEnd') { if (e.type === 'win') st.toplam = Math.min(E.WINCAP, st.toplam + e.win); else if (e.type === 'floor') st.toplam += e.to - e.from; else if (e.type === 'wincap') { st.tavan = true; st.toplam = e.win; } else if (e.type === 'reveal') st.sonTahta = e; continue; }
        const h = OLAY[e.type]; say(e.type);
        if (h) await h(e, ev[i + 1], hooks); else console.warn('sahne-oyun: no handler for event "' + e.type + '"');
      }
    } finally {
      durum.mesgul = false; S.saat.skip(false); S.saat.slam(false); if (kutlama) kutlaBitir();
      if (st.ctx.mode === 'mystery' && !durum.bonus) S.Efekt.renkKatmani().sifirla(0.4);
      for (const k of sayimEtiket) k && k.kaldir && k.kaldir(); sayimEtiket = [];
    }
  }

  // =====================================================================================================================
  // 4. transitions and celebrations
  // =====================================================================================================================
  function bonusSahnesi(kind) {
    const T = BONUS_TON[kind] || BONUS_TON.arms; durum.bonus = true; durum.tur = kind;
    for (const sp of sar.duvar.children) sp.tint = T.duvar; sar.lombozKes.tint = T.duvar;
    for (const L of sar.lombozlar) L.nehir.tint = T.nehir;
    sar.isik.tint = kind === 'river' ? 0xbfd0ff : 0xffe2a8;
    S.Efekt.renkKatmani().gec(T.renk, T.guc, 0.01); S.Efekt.renkKatmani().vinyet(T.vinyet, 0.01);
  }
  function tabanSahnesi() {
    durum.bonus = false; durum.tur = null; durum.heyecan = 1;
    for (const sp of sar.duvar.children) sp.tint = 0xffffff; sar.lombozKes.tint = 0xffffff;
    for (const L of sar.lombozlar) L.nehir.tint = 0xffffff; sar.isik.tint = 0xffe2a8;
    S.Efekt.renkKatmani().sifirla(0.01);
  }
  async function bonusCikis() {
    const h = await S.Efekt.gecis.perde({ yon: 'yatay', doku: S.doku.al('perde'), tut: true, sure: 0.45 });
    tahta.yapiskanTemizle(); rozetTemizle(true); tahta.kazancTemizle(true); tabanSahnesi(); ses('bonus_exit');
    muzik('base', 'amb_river');
    await h.ac(0.4); SO.sayac.gecis++;
    tepki('idle', { oncelik: 9 });
  }
  /* kutla(x, kart): while the shell's card is open the stage celebrates behind it: rays from the table, banknotes rain, chips
     fountain from the dealer's chip arm, the dealer jumps, every arm waves */
  async function kutla(x, kart) {
    if (!(x >= SO.esikler.big) || st.gec) { await kart; return; }
    SO.sayac.kutlama++;
    const s = durum.s, epic = x >= SO.esikler.epic || st.tavan, m = efektNokta(BX, BY), my = efektNokta(M.view.x, M.view.y + 60);
    tepki('react_big', { oncelik: 9 }); durum.heyecan = 2.6;
    kutlama = { isin: S.Efekt.isinlar(m.x, m.y, { yaricap: 560 * s, renk: 0xffd24a, alfa: 0.38, katman: S.katman.sahne }),
      yagmur: S.Efekt.kazancYagmuru(x, { doku: S.doku.al('banknot'), sure: 30 }), cesme: S.Efekt.paraCesmesi(my.x, my.y, { kazanc: x, sure: 30, doku: S.doku.al('fis') }) };
    S.Efekt.sarsinti(epic ? 9 : 5, 0.4);
    try { await kart; } finally { kutlaBitir(); }
  }
  function kutlaBitir() { const k = kutlama; kutlama = null; durum.heyecan = durum.bonus ? 1.4 : 1; if (!k) return; for (const a of [k.cesme, k.yagmur]) if (a && a.durdur) a.durdur(); if (k.isin) k.isin.kapat(0.4); }
  function kutlamaKademe(ad) {
    if (!kutlama || ad === 'bigwin_1') return;
    S.Efekt.sarsinti(ad === 'bigwin_max' ? 12 : 7, 0.35); tepki(ad === 'bigwin_2' ? 'react_big' : 'bonus', { oncelik: 9 });
  }

  // clip effect events -> particles
  const FX = { kivilcim: ['kivilcim', 8], toz: ['toz', 5], isilti: ['isilti', 4] };
  function fxOlay(e, aktor) {
    if (!e) return; SO.sayac.fx++; const f = FX[e.name]; if (!f || !aktor || !aktor.nokta) return;
    const p0 = aktor.nokta((e.data && e.data.part) || '$root', 0, 0); if (!p0) return; const p = S.katman.efekt.toLocal(aktor.view.toGlobal(p0));
    S.Efekt.patlat(f[0], p.x, p.y, { adet: f[1] });
  }

  // ---- what the shell tells the stage ----
  function slam() { if (!st || st.slam) return; st.slam = true; tahta.slam(); S.saat.slam(true); }
  function skip() { if (!st || !st.bonus) return; st.gec = true; tahta.slam(); S.saat.skip(true); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; tahta.turbo = durum.turbo > 0 || durum.hizli; S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 1.8 : durum.turbo === 1 ? 1.25 : 1)); }
  function bosta(d) { if (M && d === 'bosta' && /anticipate/.test(M.durum || '')) M.birak(); }
  // 12 s without a round: the dealer puffs his cigar and looks around
  function bostaSay(dt) { if (!M) return; if (durum.mesgul) { bosSure = 0; return; } bosSure += dt; if (bosSure > 12000) { bosSure = 0; M.oyna('puff'); } }
  // a tap on the dealer: he winks and laughs
  function maskotDokunus() {
    root.addEventListener && root.addEventListener('pointerdown', ev => {
      if (!M || !blok || durum.mesgul) return; const cv = S.app && S.app.canvas; if (!cv) return; const r = cv.getBoundingClientRect();
      const g = blok.toLocal({ x: ev.clientX - r.left, y: ev.clientY - r.top });
      if (Math.hypot(g.x - M.view.x, g.y - (M.view.y - 110)) < 90) { tepki('react_small'); bosSure = 0; }
    }, { passive: true });
  }
  // the stage's sound filter (Sahne.sfx is bound here by oyun.js): the board's generic names mapped or swallowed, symbol win
  // sounds once per kind per spin, the clips' fields turned into engine options
  const YUT = new Set(['win', 'drop_out', 'drop_land', 'pop', 'transform']);
  const ALAN = ['vol', 'semis', 'rate', 'pan', 'delay', 'dur', 'tier', 'step', 'body', 'send'];
  function sesSuz(ad, op) {
    const Ses = root.Ses; op = op || {};
    if (YUT.has(ad)) return null;
    if (/^(land_|dice_land)/.test(ad) && !op._oyun && ad !== 'dice_land') return null;
    const o = {}; for (const k of ALAN) if (op[k] != null) o[k] = op[k];
    switch (ad) {
      case 'anticipation': SO.sesGunluk.push(ad); return Ses ? Ses.dongu('anticipation', { rate: antSay++ ? 1.08 : 1 }) : null;
      case 'anticipation_end': if (Ses) Ses.dur('anticipation', 0.08); break;
      case 'reel_stop': { const r = op.reel | 0; o.pan = (r - 3) * 0.22; o.semis = r * 0.4; break; }
      case 'sym_clam': case 'sym_chips': case 'sym_pistol': case 'sym_cash': if (spinSes.has(ad)) return null; spinSes.add(ad); o.delay = 0.05; break;
      case 'dice_land': if (!op._oyun) { if (spinSes.has('dice_win')) return null; spinSes.add('dice_win'); } break;
    }
    SO.sesGunluk.push(ad); if (SO.sesGunluk.length > 600) SO.sesGunluk.shift();
    return Ses ? Ses.cal(ad, o) : null;
  }

  Object.assign(SO, { yukle, yerlestir, oynat, slam, skip, hiz, bosta, kutu, tahtaKutu, OLAY, SEMBOLLER, sesSuz, kutlamaKademe, tepki, kolCiz, hatKolu });
  Object.defineProperties(SO, { tahta: { get: () => tahta }, maskot: { get: () => M }, durum: { get: () => durum }, st: { get: () => st }, kollar: { get: () => kollar }, rozetler: { get: () => rozetler } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
