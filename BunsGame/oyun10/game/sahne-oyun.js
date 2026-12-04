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
  const MASKOT_YER = { land: [1135, 256], port: [905, -205] };   // land: 34 px lower (audit 2 Dec: the head left the screen top by up to 29 px in multiplier/puff)
  const LOMBOZ = [[127.1, 161.3], [127.1, 394.6]], LOMBOZ_R = 72;
  const SEMBOLLER = E.SYMBOLS.slice();                                   // T J Q K A C G R P W S
  const DEGER = { S: 20, W: 10, P: 9, R: 8, G: 7, C: 6, A: 5, K: 4, Q: 3, J: 2, T: 1 };
  const INIS = { S: 'dice_land', P: 'land_clam', R: 'land_cash', G: 'land_pistol', C: 'land_chips' };
  const IZ = { T: 0xff8a2a, J: 0x2fb6ff, Q: 0xb05cff, K: 0xff3b3b, A: 0xffc21a, C: 0x3b6cff, G: 0x9fe3d2, R: 0x3fbf5a, P: 0xff8fb0, W: 0xffe066 };
  const KOL = { kenar: 0x1c0806, dolgu: 0xfb6942, golge: 0xc0451f, isik: 0xffa27a, vantuz: 0xf6dbb2 };
  const ISIK_K = (() => { const m = (s, k) => Math.round(((KOL.dolgu >> s) & 255) * 0.15 + ((KOL.isik >> s) & 255) * 0.85) << s; return m(16) | m(8) | m(0); })();   // the stripe at 85 % over the body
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
  let maskotTanimi = null, tahta = null, M = null, blok = null, arka = null, sar = {}, bolge = null, RAKAM = null, kollar = [], hatKolKap = null, onKolKap = null, arkaKolKap = null;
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
    const maskotTanim = maskotTanimi = await oku('assets/maskot.json');
    ilerleme(0.75);
    arka = new root.PIXI.Container(); arka.label = 'arka'; S.katman.arka.addChild(arka);
    blok = new root.PIXI.Container(); blok.label = 'blok'; S.katman.tahta.addChild(blok);
    arkaKur(); blokKur(maskotTanim); yasamKur();
    S.dinle('fit', diz); diz();
    S.every((dt, now) => { kollariCiz(dt); bostaSay(dt); });
    S.every(dt => girisTik(dt), { ambient: true });
    maskotDokunus();
    S.test.kaydet('oyun', () => ({ bonus: durum.bonus, tur: durum.tur, turbo: durum.turbo, mesgul: durum.mesgul, port: durum.port, sayac: SO.sayac,
      maskot: M ? M.durum : null, rozet: rozetler.size, hatKolu: durum.hatAcik, kol: kollar.length, kutlama: !!kutlama, kutu: kutu(), tahtaKutu: tahtaKutu() }));
    ilerleme(1); SO.hazir = true;
    girisYukle();                        // the bonus intro art loads in the background (needed only when a bonus starts)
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
    // (audit 2 Dec night: the square cut clipped the brass ring's corners) the cut is wider than the ring (outer edge 122 texture px)
    // and a round mask just outside the ring's ink line keeps the whole porthole round
    { const t = S.doku.al('duvar'), fr = new PX.Rectangle(t.frame.x + 22, t.frame.y + 63, 261, 261), s = new PX.Sprite(new PX.Texture({ source: t.source, frame: fr }));
      s.anchor.set(0.5); s.width = s.height = 261 / 1.2; s.position.set(390, -110); sar.lombozKes = s; A.addChild(s);
      const m = new PX.Graphics().circle(390, -110, 126 / 1.2).fill(0xffffff); A.addChild(m); s.mask = m; sar.lombozMaske = m; }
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
    // chef 2 Dec night (kurallar §11, AW31 setting): the tension and the losing cells dim at most ~35 % (never near black; audit 2:
    // ~27 %, so the Mystery Deck's violet light on top stays ~30 %), one slowed
    // reel lasts at most ~0.7 s
    tahta = S.Tahta.olustur({ cols: COLS, rows: ROWS, cell: [CELL, CELL], gap: 0, mod: 'makara', dolgu: E.REG,
      karartRenk: 0xbbbbc2, zaman: { makara: { beklentiEk: 0.7 }, makaraTurbo: { beklentiEk: 0.35 } },
      sembolYap: id => { const a = S.Sembol.olustur(id); a.on && a.on('fx', fxOlay); klipSayaci(a, id); return a; },
      etiketYap: (metin, k) => (metin[0] === '#' ? sayimDamga(metin.slice(1), k) : sayiYap(Math.round(k.ch * 0.34)).kur(metin).view),
      izYap: s => (s.tur === 'hat' ? ipIz(s) : undefined) });
    tahta.view.position.set(BX, BY); B.addChild(tahta.view);
    sar.ray = new PX.Sprite(S.doku.al('ray')); sar.ray.position.set(CER[0], CER[1]); sar.ray.width = CER[2]; sar.ray.height = CER[3]; B.addChild(sar.ray);
    sar.parilti = new PX.Sprite(S.Efekt.doku('bant')); sar.parilti.anchor.set(0.5); sar.parilti.blendMode = 'add'; sar.parilti.alpha = 0.22; sar.parilti.tint = 0xffe0a0; sar.parilti.width = 90; sar.parilti.height = 40; B.addChild(sar.parilti);
    // (audit 2 Dec night: under the rail the arm looked cut at the felt's inner edge) the line arm runs OVER the rail, from the
    // dealer's arm root under his vest onto the felt, in one piece; under the mascot so the root stays hidden
    hatKolKap = new PX.Container(); hatKolKap.label = 'hatKolu'; B.addChild(hatKolKap);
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
    const PX = root.PIXI, kap = new PX.Container(), r = k.cw * 0.17;
    kap.addChild(new PX.Graphics().circle(0, 0, r).fill(0xfff1d0).stroke({ width: Math.max(3, r * 0.16), color: 0x1c0806 }));
    kap.addChild(sayiYap(Math.round(r * 1.4)).kur(n).view);
    // audit 2 (K4): the whole stamp lies inside its own cell (the rail is drawn over the top row's upper edge): centre 0.27 cell above
    // the cell's middle (the label layer adds +0.3), ring top ~4 px inside the cell, right edge ~2 px inside; clear of the BONUS ribbon
    kap.position.set(k.cw * 0.28, -k.ch * 0.57); return kap;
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
    /* audit 2 (K2, K8): one polygon round the whole arm self-intersects where the arm bends tighter than its half width, and the
       triangulator then fills a big wrong triangle (the orange "sail" over two columns, the dark wedge in a bent leg). Every band is
       now drawn as separate convex pieces: one trapezoid per segment on the segment's own normal, and a wedge on each side of every
       joint (from the previous segment's normal to the next one's). No piece can fold, so no bend of any sharpness can make a
       triangle; overlaps are the same opaque colour. One fill per band (each piece is triangulated on its own). */
    const SN = []; for (let i = 0; i < n - 1; i++) { const dx = pts[i + 1].x - pts[i].x, dy = pts[i + 1].y - pts[i].y, d = Math.hypot(dx, dy) || 1; SN.push({ x: -dy / d, y: dx / d }); }
    const bant = (k0, k1, i0, i1, ek) => {      // the band between side offsets k0..k1 (x half width, sucker side = +), plus ek px outward
      const ofs = (i, nn, k) => { const w = (W[i] / 2 + (ek || 0)) * k * yan; return [pts[i].x + nn.x * w, pts[i].y + nn.y * w]; };
      const parca = (k0b, k1b) => {
        for (let i = i0; i < i1; i++) { const nn = SN[i], a = ofs(i, nn, k0b), b = ofs(i, nn, k1b), c = ofs(i + 1, nn, k1b), d = ofs(i + 1, nn, k0b); g.poly([a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1]]); }
        for (let i = Math.max(1, i0); i < i1; i++) { const n0 = SN[i - 1], n1 = SN[i]; if (n0.x * n1.x + n0.y * n1.y > 0.9995) continue;
          const a = ofs(i, n0, k0b), b = ofs(i, n0, k1b), c = ofs(i, n1, k1b), d = ofs(i, n1, k0b);
          if (k0b === 0) g.poly([a[0], a[1], b[0], b[1], c[0], c[1]]); else g.poly([a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1]]); }
      };
      if (k0 < 0 && k1 > 0) { parca(0, k0); parca(0, k1); } else parca(k0, k1);
    };
    const kontur = Math.max(2.4, w0 * 0.09), uc = pts[n - 1];
    // outline: the body widened by the ink width, round tip
    bant(-1, 1, 0, n - 1, kontur); g.fill(KOL.kenar); g.circle(uc.x, uc.y, W[n - 1] / 2 + kontur).fill(KOL.kenar);
    if (o.kok !== false) g.circle(pts[0].x, pts[0].y, W[0] / 2 + kontur).fill(KOL.kenar);
    bant(-1, 1, 0, n - 1); g.fill(KOL.dolgu); g.circle(uc.x, uc.y, W[n - 1] / 2).fill(KOL.dolgu);
    if (o.kok !== false) g.circle(pts[0].x, pts[0].y, W[0] / 2).fill(KOL.dolgu);
    bant(0.1, 1, 0, n - 1); g.fill(KOL.golge);                // the darker underside
    const i0 = Math.floor(n * 0.08), i1 = Math.max(i0 + 1, Math.floor(n * 0.86));
    bant(-0.62, -0.3, i0, i1); g.fill(ISIK_K);   // the light stripe on the top side (opaque: its pieces overlap at the joints)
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
  // audit 2 Dec: eight countable arms, the same figure in both layouts: three front arms over the rail / to the board, the
  // card hand (the arm itself tapers into the painted cuff, never a hairpin), one arm up holding the curtain's tie-back with a
  // curl (no chips behind the head), three legs to the deck (landscape) or behind the top rail (portrait)
  const KOLLAR = {
    land: [
      { ad: 'ustRay', kat: 'on', kok: 'kokL', yan: 1, w: [40, 9], kivrim: [16, 1, 1.15], n: [[1062, 196, 6, 5.2], [1022, 118, 4, 6.1], [990, 60, 2, 4.4], [950, 38, 2, 4.8]] },
      { ad: 'sagRay', kat: 'on', kok: 'kokL', yan: -1, w: [42, 9], kivrim: [14, -1, 1.2], n: [[1072, 318, 7, 5.8], [1040, 400, 5, 4.9], [1004, 440, 2, 5.4], [992, 470, 1.5, 6.2]] },
      { ad: 'altRay', kat: 'on', kok: 'kokR', yan: 1, w: [44, 9], kivrim: [15, 1, 1.1], n: [[1150, 380, 8, 6.4], [1092, 520, 6, 5.5], [1040, 596, 3, 4.7], [978, 604, 2, 5.1], [935, 598, 1.5, 4.3]] },
      { ad: 'bacak1', kat: 'arka', kok: 'kokR', yan: 1, w: [38, 9], kivrim: [11, -1, 0.9], n: [[1150, 400, 3, 6.1], [1132, 510, 2, 5.3], [1122, 606, 0.5, 7]] },
      { ad: 'bacak2', kat: 'arka', kok: 'kokR', yan: -1, w: [38, 9], kivrim: [11, 1, 0.9], n: [[1192, 400, 3, 5.7], [1186, 510, 2, 6.4], [1190, 608, 0.5, 7]] },
      { ad: 'bacak3', kat: 'arka', kok: 'kokR', yan: -1, w: [38, 9], kivrim: [11, 1, 0.9], n: [[1214, 400, 3, 6.6], [1232, 500, 2, 5.2], [1246, 604, 0.5, 7]] },
      { ad: 'perde', kat: 'arka', kok: 'kokR', yan: 1, w: [38, 8], kivrim: [12, -1, 1.3], n: [[1226, 348, 3, 5.6], [1262, 370, 3, 6.6], [1292, 350, 1.5, 5.1]] },   // wound round the curtain's tie-back
      { ad: 'kart', kat: 'arka', kok: 'kokR', yan: -1, w: [40, 22], uc: 'uc_kart', n: [[1240, 300, 4, 6.8], [1272, 286, 5, 5.9], [1290, 256, 4, 7.3]] },   // raised, in front of the curtain, clear of the cigar
    ],
    port: [
      { ad: 'ustRay', kat: 'on', kok: 'kokL', yan: 1, w: [40, 9], kivrim: [15, 1, 1.15], n: [[858, -96, 6, 5.2], [846, -20, 4, 6.1], [862, 30, 2, 4.4], [898, 46, 2, 4.8]] },
      { ad: 'sagRay', kat: 'on', kok: 'kokR', yan: -1, w: [42, 9], kivrim: [14, -1, 1.2], n: [[984, -110, 7, 5.8], [1012, -30, 5, 4.9], [1004, 40, 2, 5.4], [986, 70, 1.5, 6.2]] },
      { ad: 'altRay', kat: 'on', kok: 'kokL', yan: -1, w: [42, 9], kivrim: [14, -1, 1.1], n: [[812, -120, 7, 6.4], [744, -60, 5, 5.5], [712, 6, 3, 4.7], [690, 42, 2, 5.1]] },
      { ad: 'bacak1', kat: 'arka', kok: 'kokL', yan: 1, w: [38, 12], n: [[872, -90, 3, 6.1], [880, -30, 2, 5.3], [884, 26, 0.5, 7]] },
      { ad: 'bacak2', kat: 'arka', kok: 'kokR', yan: -1, w: [38, 12], n: [[926, -90, 3, 5.7], [930, -30, 2, 6.4], [934, 26, 0.5, 7]] },
      { ad: 'bacak3', kat: 'arka', kok: 'kokR', yan: -1, w: [38, 12], n: [[956, -96, 3, 6.6], [962, -30, 2, 5.2], [966, 26, 0.5, 7]] },
      { ad: 'perde', kat: 'arka', kok: 'kokR', yan: -1, w: [38, 8], kivrim: [12, -1, 1.2], n: [[1000, -160, 4, 5.6], [1016, -200, 4, 6.6], [1012, -236, 2, 5.1]] },
      { ad: 'kart', kat: 'arka', kok: 'kokL', yan: 1, w: [40, 22], uc: 'uc_kart', n: [[800, -150, 5, 6.8], [770, -162, 6, 5.9], [752, -192, 5, 7.3]] },   // the narrow window: the card hand on the free left side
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
    for (let i = kolBekleyen.length; i > 0; i--) kolBirak(null);      // a layout change mid-deal: the new arms serve the waiting deals
  }
  let kolZaman = 0, kolKare = 0;
  function kollariCiz(dt) {
    if (!M || !kollar.length) return;
    kolZaman += dt / 1000; const h = durum.heyecan; SO.sayac.kol++;
    onKolKap.position.set(-M.view.x, -M.view.y);
    kolKare = (kolKare + 1) & 1; const yavas = h <= 1.05 && /^(idle|puff)$/.test(M.durum || '');
    for (let ki = 0; ki < kollar.length; ki++) {
      // the idle arms sway slowly (a few px per second): each is redrawn on every other frame, half of them per frame
      const k = kollar[ki]; k.g.visible = !k.odunc; if (k.sp) k.sp.visible = !k.odunc; if (k.odunc) continue;
      if (yavas && (ki & 1) !== kolKare && k.cizildi) continue; k.cizildi = true;
      const d = k.d, kp = M.nokta(d.kok, 70, 40); if (!kp) continue;
      const P = [{ x: kp.x + M.view.x, y: kp.y + M.view.y }];
      d.n.forEach(([x, y, a, per], i) => { const t = kolZaman * (0.6 + 0.4 * h) * Math.PI * 2 / per + k.faz + i * 1.3, amp = 1.5 * a * (i === d.n.length - 1 && d.kivrim ? 1 : h);
        P.push({ x: x + Math.sin(t) * amp, y: y + Math.cos(t * 0.8 + i) * amp * 0.8 }); });
      let pts = catmull(P, 7);
      if (d.kivrim) pts = kivir(pts, d.kivrim[0] * (1 + 0.08 * Math.sin(kolZaman * 1.3 + k.faz)), d.kivrim[1], d.kivrim[2]);
      k.g.clear(); kolCiz(k.g, pts, d.w[0], d.w[1], d.yan, { kok: false });
      if (k.sp) { const a = pts[pts.length - 2], b = pts[pts.length - 1], u = UC[d.uc]; k.sp.position.set(b.x, b.y); k.sp.rotation = Math.atan2(b.y - a.y, b.x - a.x); const sc = d.w[1] * 1.08 / u.kok; k.sp.scale.set(sc, Math.cos(k.sp.rotation) < 0 ? -sc : sc); }   // the cuff's mouth = the arm's end width; the cards stay on top
    }
  }

  /* hatKolu(line, c): the line arm. It comes from under the right rail and reaches along the line's cells (c = 6 down to c),
     a shirt cuff at its tip. Returns { uzat(sn), geri(sn), agiz() (the cuff's mouth in block px), kaldir() }. */
  /* audit 2 (K1): the line arm is not a ninth or tenth limb. It is one of the dealer's three front arms (KOL_HAVUZ): while it
     reaches, that idle arm is not drawn and the line arm leaves the same root under the vest the same way (its first control
     point), in the same layer as the other front arms. At most three reach at once; the others wait for a free arm. */
  const KOL_HAVUZ = ['sagRay', 'altRay', 'ustRay'];
  let kolBekleyen = [];
  function kolAl() {
    const bos = () => KOL_HAVUZ.map(ad => kollar.find(k => k.d.ad === ad)).find(k => k && !k.odunc);
    const k = bos(); if (k) { k.odunc = true; return Promise.resolve(k); }
    return new Promise(res => kolBekleyen.push(res));
  }
  function kolBirak(k) {
    if (k) k.odunc = false;
    const next = kolBekleyen.shift(); if (!next) return;
    const b = KOL_HAVUZ.map(ad => kollar.find(x => x.d.ad === ad)).find(x => x && !x.odunc); if (b) { b.odunc = true; next(b); } else kolBekleyen.unshift(next);
  }
  function hatKolu(line, c, o) {
    o = o || {}; const PX = root.PIXI, L = E.LINES[line], g = new PX.Graphics(), cuff = ucSprite('uc_yen'); g.label = 'hatKolu'; onKolKap.addChild(g, cuff);
    const W0 = 36, W1 = 24, k = W1 / UC.uc_yen.kok, cuffBoy = UC.uc_yen.boy[0] * k * 0.92, kol = o.kol || null, d = kol ? kol.d : null;
    // anatomy: the line arm grows from its own arm root under the vest, leaves it like the idle arm it replaces, runs to the right
    // rail (landscape: beside it; portrait: over the top rail and down the right rail) and along the line; never from the air
    const kp = M.nokta(d ? d.kok : 'kokL', 70, 40), kok = kp ? { x: kp.x + M.view.x, y: kp.y + M.view.y } : { x: 1110, y: 300 }, ry = hucre(6, L[6]).y;
    const P = [kok].concat(d ? [{ x: d.n[0][0], y: d.n[0][1] }] : []).concat(durum.port
      ? [{ x: 1010, y: 34 }, { x: 1010, y: Math.max(60, ry - 34) }, { x: 978, y: ry }]
      : [{ x: 1060, y: ry + 14 }, { x: 1004, y: ry }]);
    for (let cc = 6; cc >= c; cc--) { const q = hucre(cc, L[cc]); P.push(cc > c ? { x: q.x, y: q.y + ((cc & 1) ? 7 : -7) } : q); }   // a soft wave, not a ruler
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
      kaldir: () => { if (!g.destroyed) { g.destroy(); cuff.destroy(); durum.hatAcik = Math.max(0, durum.hatAcik - 1); kolBirak(kol); } },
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
    const s = Math.min(f.w * (port ? 0.985 : 0.99) / K.w, f.h / K.h), top = f.y + Math.max(0, (f.h - K.h * s) * (port ? 0.85 : 0.5));
    blok.scale.set(s); blok.position.set(f.x + f.w / 2 - (K.x + K.w / 2) * s, top - K.y * s);
    arka.scale.set(s); arka.position.copyFrom(blok.position);
    const my = MASKOT_YER[port ? 'port' : 'land']; M.view.position.set(my[0], my[1]);
    if (degisti || !kollar.length) kollarKur();
    // back scene: landscape = the painted wall; portrait = flat wall, a cut porthole and the chandelier above the table
    sar.duvar.visible = !port; sar.lombozKes.visible = sar.lombozMaske.visible = port;
    sar.lombozlar.forEach((L, i) => { L.kap.visible = port ? i === 2 : i < 2; });
    // audit 2 (K9): in portrait the curtain covers all but a gold sliver of the chandelier and there is no free wall for it (logo,
    // porthole): it is not shown at all
    sar.avize.visible = false; sar.avize.position.set(600, -470);
    // fills behind the wall art: the visible rectangle in back-scene units
    const x0 = (G.x - arka.x) / s - 20, x1 = (G.x + G.w - arka.x) / s + 20, y0 = (G.y - arka.y) / s - 20, y1 = (G.y + G.h - arka.y) / s + 20, deck = 619;
    sar.dolgu.clear().rect(x0, y0, x1 - x0, deck - y0).fill(DUVAR).rect(x0, deck, x1 - x0, Math.max(10, y1 - deck)).fill(GUVERTE);
    // the logo: top-left of the visible wall, never over the frame (landscape: between the screen edge and the rail)
    // audit 2 Dec: landscape, the logo sits above the first porthole's brass ring (ring top ~59), not over it
    { const ly = port ? -420 : Math.max(y0 + 30, -40), wMax = Math.min(250, CER[0] - 14 - Math.max(x0 + 18, -120));
      const lw = port ? 256 : Math.max(140, Math.min(wMax, (64 - ly) * 512 / 337)), lx = port ? 262 : Math.max(x0 + 30, Math.min(CER[0] - 14 - lw, LOMBOZ[0][0] - lw / 2));
      sar.logo.width = lw; sar.logo.height = lw * 337 / 512; sar.logo.position.set(lx, ly); }
    // portrait (audit): the curtain hangs from above the screen's top edge down to the deck, the chandelier's chain runs off the top
    { const py = port ? Math.min(-560, y0 - 30) : -14; sar.perde.height = port ? 620 - py : 660; sar.perde.width = sar.perde.height * 574 / 1280;
      sar.perde.position.set(Math.min(1150 + sar.perde.width / 2, x1 - 20 - sar.perde.width / 2 + 40), py); }
    if (port) sar.avize.y = Math.min(-470, y0 - 12);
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
    for (const [k, z] of [...rozetler]) { if (z.yapiskan && !yapiskanDa) continue; try { z.aktor.ayir && z.aktor.ayir(z.sayi.view); if (z.aktor.boya && z.aktor.rig && z.aktor.rig.index.rozetK != null) { z.aktor.boya('rozet', { goster: null }); z.aktor.boya('rozetK', { goster: null, sx: null, sy: null }); } } catch (e) { /* */ } z.sayi.yokEt(); rozetler.delete(k); }   // a pooled actor goes back to the plain card
  }
  function rozetYaz(aktor, c, r, mult, yapiskan) {
    const k = anahtar(c, r), eski = rozetler.get(k); if (eski) { try { eski.aktor.ayir && eski.aktor.ayir(eski.sayi.view); } catch (e) { /* */ } eski.sayi.yokEt(); }
    const n = sayiYap(36).kur('×' + mult), txt = String(mult).length + 1, ns = Math.min(1, 62 / (txt * 26)); n.view.scale.set(ns);
    // audit 4 (K1): the "×N" must read at least ~11 px on screen. The WILD is drawn in a 200-unit frame fitted to the cell, so its
    // text is 36 * ns * (cell css px / 200) px tall: ~7 px on a phone. There the card's corner disc is swapped for its twin pinned by
    // its top-right corner inside the card (rozetK, W.json), grown until the text is 12 px; it grows down and left, into the card.
    const hz = kutuCss({ x: 0, y: 0, w: 0, h: 0 }), px = hz ? 36 * ns * hz.hucre / 200 : 99, q = px < 12 ? 12 / px : 1;
    const kucuk = q > 1 && aktor.boya && aktor.rig && aktor.rig.index.rozetK != null;
    if (aktor.boya && aktor.rig && aktor.rig.index.rozetK != null) { aktor.boya('rozet', { goster: kucuk ? false : null }); aktor.boya('rozetK', kucuk ? { goster: true, sx: q, sy: q } : { goster: null, sx: null, sy: null }); }
    if (aktor.tak) aktor.tak(kucuk ? 'sayiK' : 'sayi', n.view);
    SO.sayac.rozetPx = Math.round(px * q * 10) / 10;
    rozetler.set(k, { aktor, sayi: n, mult, yapiskan: !!yapiskan });
  }

  /* sondur(groups): the win picture goes out after the spin (owner 2 Dec night: "after the spin the lines just stay on").
     1) all the winning lines together (already on screen when the spin ends), 2) at most one round line by line (<= 0.4 s a line,
     shortened or skipped when it would not fit), 3) lines, labels and the dimming fade: the board is back to full brightness by
     ~1.7 s after the spin ended (well inside the ~2 s rule). Turbo and autoplay: shorter. A new spin (reveal), a bonus or its exit cancels it (sonGen).          */
  let sonGen = 0;
  function sondur(gruplar, o = {}) {
    const gen = ++sonGen, canli = () => gen === sonGen && !!tahta, kisa = durum.turbo > 0 || durum.hizli || !!(st && st.ctx && st.ctx.auto), k = kisa ? 0.55 : 1;
    const birlikte = (o.bekle != null ? o.bekle : 0.45) * k, sonme = 0.3 * k, kalan = 1.7 * k - birlikte - sonme - 0.1, n = gruplar.length;   // clean by ~1.7 s (audit 2 Dec: measured at +2 s)
    const tek = n > 1 ? Math.min(0.4 * k, kalan / n) : 0, turVar = o.tur !== false && tek >= 0.2 * k;
    const izler = () => (tahta.katman && tahta.katman.iz ? tahta.katman.iz.children.slice() : []), etiketler = () => (tahta.katman && tahta.katman.etiket ? tahta.katman.etiket.children.slice() : []);
    const hepsi = []; for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) hepsi.push([c, r]);
    SO.sayac.sondur = (SO.sayac.sondur || 0) + 1;
    return (async () => {
      await S.wait(birlikte); if (!canli()) return;
      if (turVar) for (let i = 0; i < n; i++) {
        const ic = new Set(gruplar[i].map(([c, r]) => anahtar(c, r)));
        for (const [c, r] of hepsi) tahta.karart(c, r, !ic.has(anahtar(c, r)));
        izler().forEach((v, j) => { if (!v.destroyed) v.alpha = j === i ? 1 : 0.16; });
        await S.wait(tek); if (!canli()) return;
      }
      SO.sayac.sondurTur = (SO.sayac.sondurTur || 0) + (turVar ? 1 : 0);
      for (const [c, r] of hepsi) tahta.karart(c, r, false);
      const a0 = izler().map(v => v.alpha), b = etiketler(), b0 = b.map(v => v.alpha);
      await S.tween(sonme, e => { if (!canli()) return; izler().forEach((v, j) => { if (!v.destroyed) v.alpha = (a0[j] == null ? 1 : a0[j]) * (1 - e); }); b.forEach((v, j) => { if (!v.destroyed) v.alpha = b0[j] * (1 - e); }); });
      if (!canli()) return;
      tahta.kazancTemizle(false); SO.sayac.sonen = (SO.sayac.sonen || 0) + 1;
    })();
  }

  const OLAY = {
    async reveal(e, sonraki, hooks) {
      if (!st.bonus) hooks.spinStart({ first: st.ilk, free: false });
      st.ilk = false; st.sonTahta = e; st.zar = 0; st.dagitildi = false; spinSes = new Set(); antSay = 0;
      sonGen++; tahta.kazancTemizle(true); S.saat.slam(false); st.slam = false;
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
      SO.sayac.as += aces.length; st.dagitildi = aces.length > 0;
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
      const iyi = lines.reduce((a, l) => (l.win > a.win ? l : a), lines[0]), orta = etiketHucre(iyi);
      const tabanToplam = Math.min(E.WINCAP, st.toplam + (carpan.length ? e.pays : e.win));
      hooks.win({ total: tabanToplam });
      ses(x >= 5 ? 'win_big' : x >= 1 ? 'win_mid' : 'win_small', { tier: x >= 5 ? 2 : x >= 1 ? 1 : 0, semis: Math.min(lines.length - 1, 4) });
      const goster = lines.length > 12 ? lines.slice().sort((a, b) => b.win - a.win).slice(0, 12) : lines;
      // audit 3 (Y1): the arms come first and are pulled back before the line win is drawn: the aces were dealt (sleeve), the arm
      // sweeps the WILD line (or taps the plain line's last cell) and goes home, THEN the lines and the amount label appear. Before,
      // the sweep ran with the lines and the tap came after them: at +2 s two arms lay over the bottom rows and the label.
      // aces dealt by the arms in this very spin were just shown: no second trip over the board (the line win follows at once)
      const kollar = carpan.length ? st.dagitildi ? [] : carpan.slice().sort((a, b) => b.win - a.win).slice(0, 2).map(l => supur(l)) : st.gec ? [] : [isaret(iyi)];
      await Promise.all(kollar);
      const kzP = tahta.kazanc(goster.map(l => ({ hucreler: l.cells, tur: 'hat', renk: IZ[l.sym] || 0xffffff, etiket: l === iyi ? { metin: SO.para(carpan.length ? e.pays : e.win), c: orta[0], r: orta[1] } : null })), { turbo: durum.turbo > 0 });
      // audit 2 (K3): a win on the Mystery Deck spin is followed by the bonus, not by sondur(): the losers stayed dimmed through the
      // sweep, the count and up to the curtain (~27 % for 6 s+ after the reels stopped). There the lines draw on the bright board.
      if (sonraki && sonraki.type === 'fsTrigger') for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) tahta.karart(c, r, false);
      // audit 4 (S15): on the Mystery Deck spin the bonus follows, not sondur(): the line traces and the label stayed on through the
      // count up to the curtain (2 traces at +2 s; the WILD win clips alone hold kazanc() ~1.2 s). Timed from the start of the win, no
      // tour: shown ~0.9 s, faded by ~1.2 s; the count runs on the effect layer meanwhile (stopped clips resolve, so kzP ends).
      if (sonraki && sonraki.type === 'fsTrigger') sondur(goster.map(l => l.cells), { tur: false, bekle: 0.9 });
      await kzP;
      if (carpan.length) await carpanSay(e, carpan, iyi, orta, hooks);
      else tepki(x >= 10 ? 'react_big' : 'react_small');
      st.toplam = Math.min(E.WINCAP, st.toplam + e.win); hooks.win({ total: st.toplam });
      if (!sonraki || (sonraki.type !== 'fsTrigger' && sonraki.type !== 'retrigger')) { hooks.spinEnd({ win: e.win, total: st.toplam }); sondur(goster.map(l => l.cells)); }
      if (st.slam) S.saat.slam(false);
    },
    async fsTrigger(e, sonraki, hooks) {
      st.bonus = e.kind; durum.tur = e.kind;
      if (root.Ses && root.Ses.isit) root.Ses.isit(['bonus_enter', 'bonus_card', 'riverboat_horn', 'music:bonus']);
      sonGen++; tahta.kazancTemizle(true);
      ses('dice_land', { semis: 4 });
      // audit 2 (K3): the dice celebrate on a board at full brightness (the ~2 s rule after the spin also on the Mystery Deck spin,
      // where the curtain comes ~2-3 s after the reels stop): the kit's dimming of the other cells is lifted at once, and the Mystery
      // Deck's violet light goes as the reels stop (it stayed on until the curtain: the whole board ~25 % darker at +2 s)
      if (st.ctx.mode === 'mystery') S.Efekt.renkKatmani().sifirla(0.3);
      const kume = tahta.kazanc({ hucreler: e.bonus, tur: 'kume', renk: 0xffc21a, izYap: () => null }), zar = new Set(e.bonus.map(([c, r]) => anahtar(c, r)));
      for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (!zar.has(anahtar(c, r))) tahta.karart(c, r, false, true);
      await kume;
      tepki('bonus'); durum.heyecan = 2;
      if (st.ctx.mode === 'mystery') await S.wait(0.5 * hizK());
      // the saloon curtain closes over everything, the bonus look is set behind it, the shell's card names the bonus
      const h = perdeH = await S.Efekt.gecis.perde({ yon: 'yatay', doku: S.doku.al('perde'), tut: true, sure: 0.5 });
      ses('bonus_enter');
      for (const k of sayimEtiket) k && k.kaldir && k.kaldir(); sayimEtiket = [];
      tahta.kazancTemizle(true); rozetTemizle(true);
      bonusSahnesi(e.kind);
      await hooks.bonusStart({ kind: e.kind, spins: e.spins });          // the game's own intro scene plays in here (bonusGiris)
      if (e.kind === 'river') ses('riverboat_horn');
      perdeH = null; await h.ac(0.55); SO.sayac.gecis++;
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
      hooks.spinEnd({ total: st.toplam }); sondur([e.bonus]);
    },
    // Stacked Deck floor: the bonus total is raised to the Mystery Deck price (rule written in the game info)
    async floor(e, sonraki, hooks) { st.toplam = Math.min(E.WINCAP, st.toplam + (e.to - e.from)); hooks.win({ total: st.toplam }); ses('mult_stamp', { semis: 5 }); await S.wait(0.4); },
    wincap(e, sonraki, hooks) { st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); tepki('react_big', { oncelik: 9 }); S.Efekt.sarsinti(12, 0.5); },
    async fsEnd(e, sonraki, hooks) {
      if (st.gec) { S.saat.skip(false); tahta.kazancTemizle(true); if (st.sonTahta) tahta.koy(tahtaDiz(st.sonTahta.board)); }
      const kart = hooks.bonusEnd({ kind: st.bonus, win: e.win, total: st.toplam, skipped: st.gec, capped: st.tavan });
      await kart;                          // 0.3.3: the total is the game's own scene (sayimSahnesi), it celebrates itself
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
    const sira = kolBekleyen.length > 0, kk = await kolAl(); if (sira) hz *= 0.7;      // dealt by the three front arms in turn
    const kol = hatKolu(line, c, { kol: kk });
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
    const hz = hizK(), kol = hatKolu(l.line, 0, { ic: true, kol: await kolAl() });
    ses('arm_stretch', { semis: 2 });
    await kol.uzat(0.3 * hz); await S.wait(0.12 * hz); await kol.geri(0.26 * hz);
  }
  // a plain winning line: the dealer's line arm reaches over the paying run, taps its last cell and pulls back
  async function isaret(l) {
    const hz = hizK(), son = l.cells[l.cells.length - 1], kol = hatKolu(l.line, son[0], { kol: await kolAl() });
    ses('arm_stretch', { semis: 1 });
    await kol.uzat(0.3 * hz); S.Efekt.patlat('isilti', hucreEfekt(son[0], son[1]).x, hucreEfekt(son[0], son[1]).y, { adet: 5 });
    await S.wait(0.1 * hz); await kol.geri(0.24 * hz);
  }
  // the multiplied lines: every ace on them stamps, the product flies onto the amount, the amount counts to the real win
  // audit 5 (S19): the amount label and the count sit on the line's middle cell, but not on a WILD card (its banner and badge are
  // there): the nearest cell of the line that holds no ace. A line always starts on its paying symbol, so one exists.
  function etiketHucre(l) {
    const o = Math.floor((l.cells.length - 1) / 2), as = new Set((l.aces || []).map(([c, r]) => anahtar(c, r)));
    const sira = l.cells.map((h, i) => i).sort((a, b) => Math.abs(a - o) - Math.abs(b - o) || a - b);
    for (const i of sira) if (!as.has(anahtar(l.cells[i][0], l.cells[i][1]))) return l.cells[i];
    return l.cells[o];
  }
  async function carpanSay(e, carpan, iyi, orta, hooks) {
    const s = durum.s, hedef = hucreEfekt(orta[0], orta[1]), m = iyi.mult > 1 ? iyi.mult : Math.max(...carpan.map(l => l.mult)), buyuk = m >= 10;
    const asHucre = new Set(); for (const l of carpan) for (const [c, r] of l.aces) asHucre.add(anahtar(c, r));
    for (const k of asHucre) { const z = rozetler.get(k); if (z) z.aktor.oyna('win'); }
    // audit 5 (K2): each ace of the counted line sends its OWN printed multiplier (the one on its badge) to the amount. One "×4"
    // (the line's product) leaving a "×2" card showed two different multipliers on one card on the phone.
    const ucan = ((iyi.mult > 1 ? iyi : carpan.reduce((a, l) => (l.mult > a.mult ? l : a), carpan[0])).aces || []).map(([c, r]) => {
      const z = rozetler.get(anahtar(c, r)); return { c, r, mult: z && z.mult ? z.mult : null };
    }).filter(a => a.mult);
    await S.wait(0.3 * hizK());
    await Promise.all(ucan.map((a, i) => S.wait(i * 0.06 * hizK()).then(async () => {
      const uc = sayiYap(40 * s).kur('×' + a.mult);
      try { await S.Efekt.uc(hucreEfekt(a.c, a.r), hedef, { sprite: uc.view, sure: 0.34 * hizK(), olcekSon: 1.3, renk: 0xffd24a }); } finally { uc.yokEt(); }
    })));
    ses(buyuk ? 'mult_big' : 'mult_stamp', { tier: buyuk ? 2 : 1 });
    tepki('multiplier');
    S.Efekt.patlat('kivilcim', hedef.x, hedef.y, { adet: buyuk ? 26 : 14, renk: [0xffffff, 0xffd24a] });
    S.Efekt.sokHalkasi(hedef.x, hedef.y, { yaricap: 90 * s * (buyuk ? 1.5 : 1), renk: 0xffd24a, sure: 0.4 });
    if (buyuk) S.Efekt.sarsinti(6, 0.3);
    if (tutarSayi) tutarSayi.yokEt();
    const n = tutarSayi = sayiYap(46 * s, { bicim: v => SO.para(Math.round(v)) }); n.kur(e.pays); n.view.position.set(hedef.x, hedef.y + 34 * s); S.katman.efekt.addChild(n.view);
    // money rule (kurallar, ui-core 0.3.2): while the amount counts, the bar's WIN / TOTAL runs with it, tick by tick
    let son = -1; const ayna = S.every(() => { const v = Math.min(E.WINCAP, st.toplam + Math.round(n.deger || 0)); if (v !== son && hooks) { son = v; hooks.win({ total: v }); } }, { ambient: false });
    try { await n.say(e.pays, e.win, { sure: (buyuk ? 0.9 : 0.55) / (durum.turbo ? 2 : 1), ses: 'count_tick', sesAralik: 60 }); } finally { ayna(); }
    ses('count_end', { tier: buyuk ? 3 : 1 });
    S.wait(0.9).then(() => { if (tutarSayi === n) S.tween(0.25, k => { if (!n.view.destroyed) n.view.alpha = 1 - k; }).then(() => { if (tutarSayi === n) { n.yokEt(); tutarSayi = null; } }); });
  }

  /* oynat(round, hooks, ctx): plays one round's events in order. round.events is the engine's book. */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [];
    st = { toplam: 0, ilk: true, bonus: null, tavan: false, gec: false, slam: false, kartli: false, sonTahta: null, ctx: ctx || {}, zar: 0, sayim: false };
    durum.mesgul = true; SO.sayac.tur++; S.saat.skip(false); S.saat.slam(false); bosSure = 0;
    if (st.ctx.mode === 'mystery') S.Efekt.gecis.renk(0x7a3cff, { guc: 0.07, vinyet: 0.16, sure: 0.4 });   // audit 2 (K3): with the dimmed cells, <= ~30 %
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
    sonGen++; tahta.yapiskanTemizle(); rozetTemizle(true); tahta.kazancTemizle(true); tabanSahnesi(); ses('bonus_exit');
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

  // =====================================================================================================================
  // 5. the bonus intro scenes (owner 2 Dec night: "the bonus intro screen looks very amateur"; ui-core 0.3.1 API.md §3).
  //    One full-screen moment per bonus kind, never the kit's card: a painted plate (art/gen/istem/giris_*), the painted name
  //    (ad_*), the painted spin count (giris/rakam atlas + FREE SPINS), the dealer puppet in role with code-drawn arms, light,
  //    particles and a camera push. Riverboat Night: the moon comes out over the river, a steamer blows its horn, the dealer
  //    rises over the deck rail and flicks the name out of a card. All Eight Arms: the spotlight bangs on, all eight arms fly out
  //    in a wheel, every tip fanning aces, the name slams down. Stacked Deck: in the red back room the dealer winds one arm up
  //    and slams it on the card tower; the deck bursts into the air and the gold name rises out of it.
  //    The whole scene is a pure function of its time (poz): playing, skipping (ctx.atla) and the held last frame are the same
  //    code. It runs on the ambient clock (turbo does not shorten it: 2.4-2.7 s). The kit keeps the tap layer, hint and count.
  // =====================================================================================================================
  const GIRIS = {
    // zemin: the plate's ground line (v) the dealer stands on with his legs (river: the deck rail's handrail, arms: the stage table,
    // stacked: the card table); boy: his height in the window's height (landscape)
    river: { T: 2.6, figur: 'krupiye_river', ad: 'ad_river', bg: 'river', fx: 0.30, ton: 0x0a1030, isik: 0xbfd0ff, adX: 0.36, maskX: 0.77, adAn: 1.15, sayAn: 1.5, zemin: 0.768, boy: 0.56 },
    arms: { T: 2.45, ad: 'ad_arms', bg: 'arms', fx: 0.5, ton: 0x1c0c04, isik: 0xffc27a, adX: 0.5, maskX: 0.5, adAn: 1.05, sayAn: 1.4, zemin: 0.86, boy: 0.46 },
    stacked: { T: 2.7, figur: 'krupiye_stacked', ad: 'ad_stacked', bg: 'stacked', fx: 0.37, ton: 0x1c0306, isik: 0xff6a5a, adX: 0.72, maskX: 0.4, adAn: 1.4, sayAn: 1.75, zemin: 0.8, boy: 0.52 },   // portrait: the tower's top and the dealer both on screen (fx)
  };
  let G0 = null, girisYuk = null, GR = null, perdeH = null, KR = null;
  function girisYukle() {
    if (!girisYuk) girisYuk = (async () => {
      await S.doku.yukle({ taban: 'assets/art/giris/', dosyalar: ['river', 'arms', 'stacked', 'ad_river', 'ad_arms', 'ad_stacked', 'ad_toplam', 'free_spins', 'krupiye_river', 'krupiye_stacked'] });
      KR = await (await fetch('assets/art/giris/krupiye.json')).json();
      const meta = await (await fetch('assets/art/giris/rakam.json')).json(), base = await root.PIXI.Assets.load('assets/art/giris/rakam.webp');
      GR = S.Efekt.sayiAtlas(meta, base); GR.line = meta.line;
    })().catch(e => { console.warn('sahne-oyun: intro art missing', e); });
    return girisYuk;
  }
  const ar = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  function girisKur(kind) {
    const PX = root.PIXI, D = GIRIS[kind] || GIRIS.river, Y = S.yerlesim, V = Y ? Y.gorunen : { x: 0, y: 0, w: 1280, h: 720 };
    const port = V.h > V.w * 1.05, cx = V.x + V.w / 2, cy = V.y + V.h / 2;
    const g = { kind, D, V, port, cx, cy, t: 0, isaret: new Set(), kollar: [], hazir: false };
    g.kap = new PX.Container(); g.kap.label = 'bonusGiris'; S.katman.ust.addChild(g.kap);
    g.kap.addChild(new PX.Graphics().rect(V.x - 60, V.y - 60, V.w + 120, V.h + 120).fill(D.ton));
    g.kam = new PX.Container(); g.kam.pivot.set(cx, cy); g.kam.position.set(cx, cy); g.kap.addChild(g.kam);
    // the plate covers the window; portrait keeps its focal column (fx) on screen
    // the free area above the bar (the shell's bar stays on screen)
    const F = SO.serbest && SO.serbest.h > 0 ? SO.serbest : { y: V.y, h: V.h * 0.86 }, altY = Math.min(V.y + V.h, F.y + F.h);
    // (audit 2 Dec night: the dealer stood in the air) the plate's ground line must show above the bar: if it would fall behind the
    // bar, the plate is enlarged just enough and lifted so the ground sits a little above the bar, still covering the window
    g.bg = new PX.Sprite(S.doku.al(D.bg)); g.bg.anchor.set(0.5); let k = Math.max(V.w / 1536, V.h / 864) * 1.04, bgY = cy;
    const zHedef = altY - 0.05 * V.h;
    if (cy + (D.zemin - 0.5) * 864 * k > zHedef) { k = Math.max(k, (V.y + V.h - zHedef) / ((1 - D.zemin) * 864) + 0.0005, (zHedef - V.y) / (D.zemin * 864) + 0.0005); bgY = zHedef - (D.zemin - 0.5) * 864 * k; }
    g.bgK = k; g.bg.scale.set(k);
    const pay = Math.max(0, (1536 * k - V.w) / 2); g.bg.position.set(cx + Math.max(-pay, Math.min(pay, (0.5 - D.fx) * 1536 * k * (port ? 1 : 0))), bgY); g.kam.addChild(g.bg);
    g.nok = (u, v) => ({ x: g.bg.x + (u - 0.5) * 1536 * k, y: g.bg.y + (v - 0.5) * 864 * k });
    g.altY = altY;
    g.arka = new PX.Container(); g.kam.addChild(g.arka);             // lights and things behind the dealer
    // the dealer: a second puppet of the same definition, bigger; his arms are drawn between his arm roots and his vest
    const h = g.h = Math.min((port ? 0.4 : D.boy) * V.h, (port ? 1.05 : 0.6) * V.w), ks = h / 880;
    g.w0 = 0.095 * h; g.w1 = 0.022 * h; g.u = h / 4;
    g.zeminY = g.nok(0.5, D.zemin).y; g.bacakH = 0.85 * g.u;
    g.maskX = port ? cx + (kind === 'river' ? 0.1 * V.w : kind === 'stacked' ? 0.08 * V.w : 0) : V.x + V.w * D.maskX;
    /* audit 2 (K6, K7; chef: paint the figure in one piece, eight arms from the body, then cut): in Riverboat Night and Stacked Deck
       the dealer is a painted full figure (art/gen/istem/krupiye_*.txt, art/krupiye-kes.py): eight arms, every one drawn from his
       body in the painting, the cigar in his mouth. Nothing of him moves on its own, so nothing is cut: he breathes, stretches and
       squashes from his feet (the feet stay on the ground line). All Eight Arms keeps the puppet (its eight code-drawn arms passed). */
    if (D.figur && KR && KR[kind]) {
      const R = g.R = KR[kind]; g.F = new PX.Sprite(S.doku.al(D.figur)); g.F.anchor.set(0.5, R.zemin / R.boy[1]); g.kam.addChild(g.F); g.P = null;
      if (kind === 'river') { g.fk = h / R.boy[1]; g.F.position.set(g.maskX, g.zeminY); }
      else {
        // Stacked Deck: his fist comes down on the top of the card tower at the squash of the slam (sx 1.04, sy 0.93). Scale and
        // place follow from that contact; if the figure would leave the window (narrow portrait), he stands further back on the table
        // the check is made in screen space after the camera's push-in (x1.07 about the centre, its small pan)
        const m = 0.02 * V.w, kamX = X => cx + (X - cx) * 1.07 + (D.maskX - 0.5) * -24, kamY = Y => cy + (Y - cy) * 1.07 + 10; g.kamY = kamY; g.kamX = kamX;
        // audit 3 (Y2): his feet stay on the felt. The felt's back edge is measured on the plate (art/masa-olc.py -> R.masa, an ellipse
        // in plate fractions) and so is the span of his feet (R.ayak): standing further back stops where the edge under either foot is.
        const M0 = R.masa, kenar = u => { const t = Math.min(0.97, Math.abs((u - M0.u0) / M0.a)); return M0.vc - M0.b * Math.sqrt(1 - t * t); };
        const plakaU = X => (X - g.bg.x) / (1536 * g.bgK) + 0.5;
        const masada = (zy, fs, fx) => !M0 || [R.ayak[0], R.ayak[1]].every(ax => zy >= g.nok(0.5, kenar(plakaU(fx + (ax - R.boy[0] / 2) * fs * 1.04)) + 0.012).y);
        const yerles = () => { let kon = g.nok(0.283, 0.565), z = D.zemin, L = 0, Rr = 0, onceki = null;
          for (; z > 0.6; z -= 0.005) {
            const zy = g.nok(0.5, z).y, fs = (zy - kon.y) / ((R.zemin - R.yumruk[1]) * 0.93), fx = kon.x - (R.yumruk[0] + 20 - R.boy[0] / 2) * fs * 1.04;
            if (onceki && !masada(zy, fs, fx)) { [g.fk, g.zeminY, g.maskX, L, Rr] = onceki; break; }       // one more step back leaves the felt
            g.fk = fs; g.zeminY = zy; g.maskX = fx; L = kamX(fx - R.boy[0] / 2 * fs * 1.06); Rr = kamX(fx + R.boy[0] / 2 * fs * 1.06); onceki = [fs, zy, fx, L, Rr];
            const ust = kamY(zy - R.boy[1] * fs * 1.07), Y = g.yazi, yaziUst = Y && L < kamX(Y.x1) && Rr > kamX(Y.x0) ? kamY(Y.y1) + m : V.y + m;
            if (Rr <= V.x + V.w - m && L >= V.x + m && ust >= yaziUst) break;      // (audit 2) and his head stays under the name and count
          }
          ayakOlc();
          return { kon, L, Rr }; };
        // the measured gap, screen px after the camera: ground line below the felt's back edge under each foot (>0 = on the felt)
        const ayakOlc = () => { g.masada = masada(g.zeminY, g.fk, g.maskX);
          g.ayakPay = M0 ? Math.round(Math.min(...[R.ayak[0], R.ayak[1]].map(ax => (g.zeminY - g.nok(0.5, kenar(plakaU(g.maskX + (ax - R.boy[0] / 2) * g.fk * 1.04))).y) * 1.07))) : null; };
        g.yerles = () => { let y0 = yerles();
        // still past a side (narrow portrait): shift needed to bring [L, Rr] inside the window's margins; wider than the window: centred
        const kay = q => { const a = V.x + m, b = V.x + V.w - m; return q.Rr - q.L > b - a ? ((a + b) / 2 - (q.L + q.Rr) / 2) / 1.07 : q.L < a ? (a - q.L) / 1.07 : q.Rr > b ? (b - q.Rr) / 1.07 : 0; };
        // 1. the plate (with the tower) slides as far as it still covers the window
        const d = kay(y0);
        if (d) { const pay = Math.max(0, (1536 * g.bgK - V.w) / 2), bx = Math.max(cx - pay, Math.min(cx + pay, g.bg.x + d)); g.bg.x = bx; y0 = yerles(); }
        // 2. (audit 3) the felt stopped him going further back: he steps sideways along the felt, at most a tenth of his width (his
        //    fist still lands on the deck's top), as long as both feet stay on the felt
        const kalan = kay(y0);
        if (kalan) { const en = 0.1 * R.boy[0] * g.fk, dx = Math.max(-en, Math.min(en, kalan)), x0 = g.maskX;
          g.maskX += dx; if (!masada(g.zeminY, g.fk, g.maskX)) g.maskX = x0; else { y0.L += dx * 1.07; y0.Rr += dx * 1.07; } }
        // 3. still wider than the window: at most 3 % smaller, from his feet (the fist meets the deck a little higher)
        const gen = y0.Rr - y0.L, yer = V.w - 2 * m;
        if (gen > yer) { const f = Math.max(0.97, yer / gen), mx = (y0.L + y0.Rr) / 2; g.fk *= f; y0.L = mx - gen * f / 2; y0.Rr = mx + gen * f / 2; g.kucuk = f; }
        ayakOlc();
        g.kon = y0.kon; g.F.position.set(g.maskX, g.zeminY); g.F.scale.set(g.fk); };       // run once the name's place is known (below)
      }
      g.F.scale.set(g.fk || 1); g.h = h;
    } else {
      const P = g.P = S.Kukla.olustur(maskotTanimi, {}); P.boyut(500 * ks, 880 * ks); g.kam.addChild(P.view);
      g.kolKap = new PX.Container(); P.araya(g.kolKap, 1);
      // he stands on his legs (arms) on the ground line: his arm roots a leg's length above it
      { const kp0 = P.nokta('kokL', 70, 40) || { y: 0.2 * h }; g.maskY = g.zeminY - g.bacakH - kp0.y; }
    }
    g.on = new PX.Container(); g.kam.addChild(g.on);                 // cards in flight, in front of the dealer
    g.parc = new PX.Container(); g.kam.addChild(g.parc);
    g.isik = new PX.Sprite(S.Efekt.doku('yumusak')); g.isik.anchor.set(0.5); g.isik.blendMode = 'add'; g.isik.tint = D.isik; g.isik.alpha = 0; g.arka.addChild(g.isik);
    // painted name and the painted count (not inside the camera: they stay sharp and still once landed)
    const adW = Math.min(port ? 0.92 * V.w : 0.56 * V.w, 760), adTex = S.doku.al(D.ad);
    g.ad = new PX.Sprite(adTex); g.ad.anchor.set(0.5); g.adS = adW / adTex.width; g.ad.scale.set(g.adS); g.ad.alpha = 0;
    g.adPos = port ? { x: cx, y: V.y + (kind === 'stacked' ? 0.07 : 0.12) * V.h } : { x: V.x + V.w * D.adX, y: V.y + 0.2 * V.h };
    g.ad.position.set(g.adPos.x, g.adPos.y); g.kap.addChild(g.ad);
    g.say = new PX.Container(); g.rak = new PX.Container(); g.say.addChild(g.rak);
    g.fs = new PX.Sprite(S.doku.al('free_spins')); g.fs.anchor.set(0.5, 0); g.say.addChild(g.fs);
    const rakH = port ? (kind === 'stacked' ? 0.07 : 0.085) * V.h : 0.15 * V.h; g.rakH = rakH; g.fs.scale.set(rakH * 0.42 / g.fs.texture.height); g.fs.y = rakH * 0.5;
    g.sayPos = kind === 'arms' && !port ? { x: V.x + 0.2 * V.w, y: V.y + 0.46 * V.h } : { x: g.adPos.x, y: g.adPos.y + adTex.height * g.adS * 0.5 + rakH * 0.62 }; g.say.position.set(g.sayPos.x, g.sayPos.y); g.say.alpha = 0; g.kap.addChild(g.say);
    { const aw = adTex.width * g.adS / 2, ah = adTex.height * g.adS / 2, fw = g.fs.texture.width * g.fs.scale.x / 2;
      g.yazi = { x0: Math.min(g.adPos.x - aw, g.sayPos.x - fw), x1: Math.max(g.adPos.x + aw, g.sayPos.x + fw), y1: Math.max(g.adPos.y + ah, g.sayPos.y + rakH * 0.95) }; }
    if (g.yerles) g.yerles();
    // audit 4 (S14): on a phone the felt stops the Stacked dealer before his head is under the count ("6 FREE SPINS" sat on his cap)
    // and his head is the top of the figure, so there is no room above it. The count stands LEFT of his head instead, over the card
    // tower, under the name: the head's left edge is measured on the figure (art/masa-olc.py -> R.solUst); the count shrinks to fit
    // that gap (never under 0.6: "FREE SPINS" stays above 11 px).
    if (port && g.F && g.R && g.kamY && g.R.solUst != null) {
      const ah = adTex.height * g.adS / 2, fw = g.fs.texture.width * g.fs.scale.x / 2, m = 0.03 * V.w;
      const bas = g.kamY(g.zeminY - g.R.boy[1] * g.fk * 1.07), alt = g.sayPos.y + rakH * 0.95;
      if (alt > bas) {
        const solBas = g.kamX(g.maskX + (g.R.solUst - g.R.boy[0] / 2) * g.fk * 1.06) - m, a0 = V.x + m;
        const k = Math.max(0.6, Math.min(1, (solBas - a0) / (2 * fw)));
        g.sayK = k; g.sayPos = { x: Math.min(solBas - fw * k, a0 + fw * k + Math.max(0, (solBas - a0 - 2 * fw * k) / 2)), y: g.adPos.y + ah + rakH * 0.55 * k };
        g.sayBas = Math.round(solBas + m - (g.sayPos.x + fw * k));         // > 0: px between the count's right edge and his head
      } else g.sayBas = Math.round(bas - alt);
      g.say.position.set(g.sayPos.x, g.sayPos.y);
    }
    g.deger = null; g.pop = 0;
    // per-kind props
    if (kind === 'river') {
      g.ay = new PX.Sprite(S.Efekt.doku('yumusak')); g.ay.anchor.set(0.5); g.ay.blendMode = 'add'; g.ay.tint = 0xfff0c0; g.arka.addChild(g.ay);
      g.vapur = new PX.Sprite(S.doku.al('vapur')); g.vapur.anchor.set(0.5, 0.9); g.vapur.width = 120 * k; g.vapur.height = 75 * k; g.arka.addChild(g.vapur);
      g.serit = [0, 1, 2, 3].map(i => { const s = new PX.Sprite(S.Efekt.doku('bant')); s.anchor.set(0.5); s.blendMode = 'add'; s.tint = 0xfff3c8; g.arka.addChild(s); return s; });
    }
    if (kind === 'stacked') { g.lamba = new PX.Sprite(S.Efekt.doku('yumusak')); g.lamba.anchor.set(0.5); g.lamba.blendMode = 'add'; g.lamba.tint = 0xffd27a; g.arka.addChild(g.lamba); }
    // the arms of this scene: [root, sucker side, tip prop]
    // the arms of this scene: [root, sucker side, tip prop, role]. Legs stand on the ground; every arm leaves from under the skirt.
    //   river: 3 legs on the handrail, one arm along the rail, the card hand; arms: 2 legs + 6 arms fanned out (4 card hands,
    //   2 curls), eight in all; stacked: 3 legs on the table, the slamming arm, the chip hand
    const KOLS = { river: [['kokL', 1, null, 'bacak'], ['kokR', -1, null, 'bacak'], ['kokR', 1, null, 'bacak'], ['kokL', -1, null, 'ray'], ['kokR', -1, 'uc_kart', 'kart']],
      arms: [['kokL', 1, 'uc_kart', 'yelpaze'], ['kokL', -1, null, 'yelpaze'], ['kokL', 1, 'uc_kart', 'yelpaze'], ['kokR', -1, 'uc_kart', 'yelpaze'], ['kokR', 1, null, 'yelpaze'], ['kokR', -1, 'uc_kart', 'yelpaze'],
        ['kokL', 1, null, 'bacak'], ['kokR', -1, null, 'bacak']],
      stacked: [['kokL', 1, null, 'vurus'], ['kokR', -1, 'uc_fis', 'fis'], ['kokL', -1, null, 'bacak'], ['kokR', 1, null, 'bacak'], ['kokL', 1, null, 'bacak']] }[kind];
    if (g.P) for (const [kok, yan, uc, rol] of KOLS) { const gr = new PX.Graphics(); g.kolKap.addChild(gr); const sp = uc ? ucSprite(uc) : null; if (sp) g.kolKap.addChild(sp); g.kollar.push({ kok, yan, uc, rol, g: gr, sp, faz: g.kollar.length * 1.7 }); }
    return g;
  }
  // one scene arm: root (view space) + control points relative to the root, optional curl, drawn up to `boy` (0..1) of its length
  function girisKol(g, kol, rel, o) {
    o = o || {}; const kp = g.P.nokta(kol.kok, 70, 40); if (!kp) return null;
    const P0 = [{ x: kp.x, y: kp.y }].concat(rel.map(([x, y]) => ({ x: kp.x + x, y: kp.y + y })));
    let pts = catmull(P0, 8); if (o.kivrim) pts = kivir(pts, o.kivrim[0], o.kivrim[1], o.kivrim[2]);
    if (o.boy != null && o.boy < 1) { const L = uzunluk(pts); pts = kes(pts, L, Math.max(8, L[L.length - 1] * o.boy)); }
    pts = ekranIci(g, kol, kp, pts, o);
    kol.g.clear(); kolCiz(kol.g, pts, o.w0 || g.w0, o.w1 || g.w1, kol.yan, { kok: false });
    if (kol.sp) { const a = pts[pts.length - 2], b = pts[pts.length - 1], u = UC[kol.uc]; kol.sp.position.set(b.x, b.y); kol.sp.rotation = Math.atan2(b.y - a.y, b.x - a.x); const sc = (o.w1 || g.w1) * 1.1 / u.kok; kol.sp.scale.set(sc, Math.cos(kol.sp.rotation) < 0 ? -sc : sc); kol.sp.visible = (o.boy == null || o.boy > 0.8); }
    const b = pts[pts.length - 1]; return { x: b.x + g.P.view.x, y: b.y + g.P.view.y };
  }
  /* the window edge (audit 2 Dec, measured on every frame at 1920x990 and 390x844): an arm and the hand at its tip stay inside the
     left, right and top edges of the visible rectangle. When they would not, the whole arm is scaled towards its root (its shape kept,
     only shorter), the hand's own box counted; the bottom is the bar's and is left alone. One rule for every arm of every scene. */
  function ekranIci(g, kol, kp, pts, o) {
    // the window in the camera's own space (the camera pushes in slowly, up to x1.07, during the scene)
    const K = g.kam, ks = K.scale.x || 1, yer = (X, Y) => ({ x: (X - K.position.x) / ks + K.pivot.x, y: (Y - K.position.y) / ks + K.pivot.y });
    const V = g.V, m = 0.02 * V.w, a0 = yer(V.x + m, V.y + m), a1 = yer(V.x + V.w - m, V.y + m);
    const ox = g.P.view.x, oy = g.P.view.y, x0 = a0.x, x1 = a1.x, y0 = a0.y, rx = kp.x + ox, ry = kp.y + oy;
    if (rx < x0 || rx > x1 || ry < y0) return pts;
    let f = 1; const sinir = (px, py, ex0, ex1, ey0) => { const X = px + ox, Y = py + oy;
      if (X - rx > 1e-3 && X + ex1 > x1) f = Math.min(f, (x1 - rx - ex1) / (X - rx));
      if (rx - X > 1e-3 && X + ex0 < x0) f = Math.min(f, (rx - x0 + ex0) / (rx - X));
      if (ry - Y > 1e-3 && Y + ey0 < y0) f = Math.min(f, (ry - y0 + ey0) / (ry - Y)); };
    const yw = (o.w0 || g.w0) / 2 + Math.max(2.4, (o.w0 || g.w0) * 0.09) + 2;   // the arm's half width and ink line
    for (const p of pts) sinir(p.x, p.y, -yw, yw, -yw);
    if (kol.sp && (o.boy == null || o.boy > 0.8)) {      // the hand: its four corners around the tip, at the angle of the last stretch
      const u = UC[kol.uc], a = pts[pts.length - 2], b = pts[pts.length - 1], r = Math.atan2(b.y - a.y, b.x - a.x), sc = (o.w1 || g.w1) * 1.1 / u.kok, sy = Math.cos(r) < 0 ? -1 : 1;
      const W = u.boy[0] * sc, H = u.boy[1] * sc, c = Math.cos(r), s = Math.sin(r); let ex0 = 0, ex1 = 0, ey0 = 0;
      for (const [lx, ly] of [[-u.piv[0], -u.piv[1]], [1 - u.piv[0], -u.piv[1]], [-u.piv[0], 1 - u.piv[1]], [1 - u.piv[0], 1 - u.piv[1]]]) {
        const X = lx * W, Y = ly * H * sy, dx = X * c - Y * s, dy = X * s + Y * c; ex0 = Math.min(ex0, dx); ex1 = Math.max(ex1, dx); ey0 = Math.min(ey0, dy); }
      sinir(b.x, b.y, ex0, ex1, ey0);
    }
    f = Math.max(0.25, f); if (f >= 1) return pts;
    SO.sayac.kolSigdir = (SO.sayac.kolSigdir || 0) + 1;
    return pts.map(p => ({ x: kp.x + (p.x - kp.x) * f, y: kp.y + (p.y - kp.y) * f }));
  }
  // a kam-space point as an offset from an arm's root (the dealer's local space)
  function kokten(g, kol, x, y) { const kp = g.P.nokta(kol.kok, 70, 40) || { x: 0, y: 0 }; return { x: x - g.P.view.x - kp.x, y: y - g.P.view.y - kp.y }; }
  // a leg: out from under the skirt down to the ground line at kam x `gx`; the tip lies on the ground and curls up
  function girisBacak(g, kol, gx, t) {
    const r = kokten(g, kol, gx, g.zeminY), dir = r.x >= 0 ? 1 : -1, u = g.u, sw = Math.sin(t * 1.3 + kol.faz) * 0.04 * u;
    return girisKol(g, kol, [[r.x * 0.22 + sw, r.y * 0.42], [r.x * 0.72, r.y * 0.88], [r.x + dir * 0.2 * u, r.y - 0.02 * u], [r.x + dir * 0.42 * u, r.y - 0.03 * u]], { kivrim: [0.085 * u, -dir, 0.85] });
  }
  // a raised tip never goes behind the painted name or the count: below their bottom while it is within their width
  function yaziAlti(g, x, y) { const Y = g.yazi; if (!Y) return y; const m = 0.035 * g.V.h; return x > Y.x0 - m && x < Y.x1 + m ? Math.max(y, Y.y1 + m) : y; }
  // an arm reaching to a kam-space target, leaving the skirt downwards first; the last stretch heads along `yon` (radians)
  function girisUzan(g, kol, hx, hy, yon, o) {
    const r = kokten(g, kol, hx, yaziAlti(g, hx, hy)), u = g.u, s = r.x >= 0 ? 1 : -1, ex = Math.cos(yon) * 0.55 * u, ey = Math.sin(yon) * 0.55 * u;
    return girisKol(g, kol, [[s * 0.4 * u, 0.32 * u], [s * 0.85 * u + (r.x - ex) * 0.25, 0.1 * u + (r.y - ey) * 0.35], [r.x - ex, r.y - ey], [r.x, r.y]], o);
  }
  function rakamYaz(g, v) {
    if (!GR || g.deger === v) return; g.deger = v; g.pop = 1;
    for (const c of g.rak.children.slice()) c.destroy();
    const s = String(v), H = g.rakH, k = H / (GR.line || 236); let x = 0; const sp = [];
    for (const ch of s) { const t = GR.dokular[ch]; if (!t) continue; const p = new root.PIXI.Sprite(t); p.scale.set(k); p.x = x; sp.push(p); g.rak.addChild(p); x += ((GR.adv && GR.adv[ch]) || t.width) * k; }
    const w = sp.length ? sp[sp.length - 1].x + sp[sp.length - 1].width : 0; for (const p of sp) { p.x -= w / 2; p.y = -H * 0.55; }
  }
  // the pose of the scene at time t (s); one-shot events fire once when t passes their mark (not when skipped)
  function poz(g, t) {
    const D = g.D, T = D.T, V = g.V, P = g.P, u = g.u, sar = Math.sin, son = t >= T;
    const bir = (ad, at, fn) => { if (t >= at && !g.isaret.has(ad)) { g.isaret.add(ad); if (!g.sessiz) fn(); } };
    const kap = ar(t, 0, 0.22); g.kap.alpha = kap;
    // camera: a slow push in towards the action, a small pan, then it holds
    const it = S.ease.out(ar(t, 0, T)); g.kam.scale.set(1 + 0.07 * it); g.kam.position.set(g.cx + (D.maskX - 0.5) * -24 * it, g.cy + 10 * it);
    // the dealer rises into the frame
    const yuk = S.ease.back(ar(t, 0.15, 0.75)), ib = son ? sar((t - T) * 2.2) * 4 : 0;
    if (P) P.view.position.set(g.maskX, g.maskY - (1 - yuk) * g.h * 0.35 + ib);       // he drops onto his legs
    // the painted dealer: fades in growing from his feet, breathes; ss = [sx, sy] multipliers of the moment
    const figur = (ss) => { const F = g.F, gir = S.ease.out(ar(t, 0.1, 0.45)), nf = 1 + 0.012 * sar(t * 2.1);
      F.alpha = ar(t, 0.08, 0.3); F.scale.set(g.fk * (0.94 + 0.06 * gir) * ss[0], g.fk * (0.94 + 0.06 * gir) * ss[1] * nf); };
    const figurNokta = (px, py) => ({ x: g.F.x + (px - g.R.boy[0] / 2) * g.F.scale.x, y: g.F.y + (py - g.R.zemin) * g.F.scale.y });
    if (g.kind === 'river') {
      const gece = ar(t, 0, 0.7); g.bg.tint = mixRenk(0x39406e, 0xffffff, S.ease.out(gece));
      const ay = g.nok(0.205, 0.255); g.ay.position.set(ay.x, ay.y); g.ay.width = g.ay.height = 330 * g.bgK * (0.7 + 0.3 * S.ease.out(gece)) * (1 + 0.04 * sar(t * 1.7)); g.ay.alpha = 0.5 * gece;
      const vp = g.nok(0.95 - 0.09 * t, 0.505); g.vapur.position.set(vp.x, vp.y + sar(t * 3) * 1.5);
      g.serit.forEach((s, i) => { const p = g.nok(0.19 + 0.05 * sar(t * 0.9 + i * 1.9), 0.56 + i * 0.055); s.position.set(p.x, p.y); s.width = (120 + 40 * i) * g.bgK; s.height = 14 * g.bgK; s.alpha = 0; });   // (audit: read as render streaks) the painted reflection is enough
      g.isik.position.set(g.F.x, g.F.y - g.h * 0.7); g.isik.width = g.h * 1.3; g.isik.height = g.h * 1.1; g.isik.alpha = 0.22 * ar(t, 0.3, 0.9);
      bir('horn', 0.12, () => ses('riverboat_horn'));
      bir('koz', 0.4, () => S.Efekt.patlat('koz', V.x + V.w * 0.45, V.y + V.h * 0.6, { adet: 24, alan: [V.w * 0.8, V.h * 0.3], renk: [0xfff2a0, 0xffd86a], katman: g.parc, ambient: true }));
      // he stands on the deck rail's handrail (the painted figure: three legs, one more leg and the hip curls on the rail, the card
      // hand up); at 1.0 s he flicks a card from his fan to where the name appears; the name's landing makes him stretch up
      const hop = sar(Math.PI * ar(t, D.adAn, D.adAn + 0.4)) * 0.06;
      figur([1 - hop * 0.5, 1 + hop]);
      const uc = figurNokta(g.R.kart[0], g.R.kart[1]);
      bir('kart', 1.0, () => { ses('card_flip'); girisKart(g, uc, g.adPos, 0.16); });
      bir('ad', D.adAn, () => { ses('mult_stamp', { semis: 2 }); S.Efekt.patlat('isilti', g.adPos.x, g.adPos.y, { adet: 16, alan: [g.ad.width * 0.8, g.ad.height * 0.5], katman: g.kap }); });
    } else if (g.kind === 'arms') {
      const ac = ar(t, 0.28, 0.36); g.bg.tint = mixRenk(0x4a3020, 0xffffff, ac);
      const yer = g.nok(0.5, 0.86); g.isik.position.set(yer.x, yer.y - g.h * 0.15); g.isik.width = g.h * 2.2; g.isik.height = g.h * 1.3; g.isik.alpha = 0.55 * ac * (0.9 + 0.1 * sar(t * 5));
      bir('isik', 0.3, () => { ses('mult_big', { tier: 1 }); });
      // eight arms, each its own: two legs on the table, six fanned out at their own angles (35-40 degrees apart, none over another),
      // gently S-curved, four ending in a card hand and two in a curl. Before the burst the six are coiled short at their angles.
      const ac2 = S.ease.back(ar(t, 0.62, 1.05)), aci = [-160, 162, -122, -58, 18, -20];
      for (let i = 0; i < 6; i++) {
        const kol = g.kollar[i], a = aci[i] * Math.PI / 180, kart = !!kol.uc, L = (kart ? 2.0 : 1.65) * u, dal = son ? sar((t - T) * 1.8 + i) * 0.07 : sar(t * 2 + i) * 0.035;
        const dx = Math.cos(a + dal), dy = Math.sin(a + dal), nx = -dy, ny = dx, sg = kol.yan;
        const p = q => [dx * L * q + nx * Math.sin(Math.PI * q) * 0.26 * u * sg, dy * L * q + ny * Math.sin(Math.PI * q) * 0.26 * u * sg];
        let pts = [p(0.3), p(0.65), p(1)];
        if (kart) { const kp = P.nokta(kol.kok, 70, 40) || { x: 0, y: 0 }, ux = P.view.x + kp.x + pts[2][0], uy = P.view.y + kp.y + pts[2][1], yy = yaziAlti(g, ux, uy); pts[2][1] += yy - uy; }
        kol.tip = girisKol(g, kol, pts, { boy: 0.42 + 0.58 * Math.min(1, ac2), w1: kart ? 0.04 * g.h : undefined, kivrim: kart ? null : [0.12 * u, sg, 1.1] });
      }
      girisBacak(g, g.kollar[6], g.maskX - 0.8 * u, t); girisBacak(g, g.kollar[7], g.maskX + 0.8 * u, t);
      bir('kollar', 0.68, () => { ses('arm_stretch', { semis: 3 }); ses('octo_laugh'); P.tepki('bonus'); });
      bir('kartlar', 1.0, () => { for (const kol of g.kollar) if (kol.uc && kol.tip) S.Efekt.patlat('tema', kol.tip.x, kol.tip.y, { adet: 7, doku: S.doku.al('back'), olcek: [0.16, 0.26], hiz: [320, 620], yon: -90, yayilim: 120, yercekimi: 900, katman: g.parc }); S.Efekt.sarsinti(7, 0.35, { hedef: g.kam }); });   // (audit 2 S8) the cards fly from the four card hands, not from his face
      bir('ad', D.adAn, () => { ses('mult_stamp', { semis: 4 }); S.Efekt.sokHalkasi(g.adPos.x, g.adPos.y, { yaricap: 260, renk: 0xffc27a, sure: 0.45, katman: g.kap }); P.tepki('react_big'); });
    } else {
      // the lamp swings over the table; the dealer winds an arm up and slams it on the card tower
      const lp = g.nok(0.5 + 0.02 * sar(t * 2.4), 0.12); g.lamba.position.set(lp.x, lp.y + 60 * g.bgK); g.lamba.width = 520 * g.bgK; g.lamba.height = 420 * g.bgK; g.lamba.alpha = 0.32 + 0.06 * sar(t * 6);
      g.bg.tint = mixRenk(0x5a2028, 0xffffff, S.ease.out(ar(t, 0, 0.6)));
      // he stands on the card table beside the tower; he winds up (stretches from his feet), slams (squashes: his fist lands on the
      // top of the card tower), the deck bursts and he settles. Every pose is the one painted figure scaled from its feet.
      const kule = g.kon, kurul = S.ease.inOut(ar(t, 0.7, 1.1)), vur = S.ease.in(ar(t, 1.1, 1.27)), geri = S.ease.out(ar(t, 1.27, 1.9));
      const sy = vur < 1 ? 1 + 0.07 * kurul - 0.14 * vur : 0.93 + 0.07 * geri + 0.02 * sar(Math.PI * geri), sx = vur < 1 ? 1 - 0.03 * kurul + 0.07 * vur : 1.04 - 0.04 * geri;
      figur([sx, sy]);
      g.isik.position.set(kule.x, kule.y); g.isik.width = g.isik.height = 360 * g.bgK; g.isik.alpha = 0.7 * ar(t, 1.25, 1.3) * (1 - ar(t, 1.35, 2.0)) + 0.18 * ar(t, 1.3, 2.0);
      bir('kur', 0.72, () => { ses('arm_stretch', { semis: -2 }); });
      bir('vur', 1.27, () => { ses('mult_big', { tier: 2 }); ses('octo_laugh'); S.Efekt.sarsinti(11, 0.42, { hedef: g.kam });
        S.Efekt.patlat('tema', kule.x, kule.y - 20 * g.bgK, { adet: 34, doku: S.doku.al('back'), olcek: [0.2, 0.34], hiz: [520, 980], yon: -90, yayilim: 80, yercekimi: 1100, katman: g.parc });
        S.Efekt.patlat('isilti', kule.x, kule.y, { adet: 18, renk: [0xffe48a, 0xffc93a], katman: g.parc }); });
      bir('ad', D.adAn, () => { ses('mult_stamp', { semis: 5 }); S.Efekt.patlat('isilti', g.adPos.x, g.adPos.y, { adet: 22, alan: [g.ad.width * 0.8, g.ad.height * 0.5], renk: [0xffe48a, 0xffffff], katman: g.kap }); });
    }
    // the name: arrives at its mark (drops / pops out of the card / rises from the deck), overshoots, settles
    const ak = ar(t, D.adAn - 0.05, D.adAn + 0.45), ae = S.ease.back(ak);
    if (g.kind === 'river') { g.ad.scale.set(g.adS * (0.2 + 0.8 * ae)); g.ad.rotation = (1 - ak) * -0.25; g.ad.position.set(g.adPos.x, g.adPos.y); }
    else if (g.kind === 'arms') { g.ad.scale.set(g.adS * (1.7 - 0.7 * S.ease.out(ak))); g.ad.position.set(g.adPos.x, g.adPos.y); g.ad.rotation = 0; }
    else { const kule = g.nok(0.285, 0.6); g.ad.position.set(kule.x + (g.adPos.x - kule.x) * ae, kule.y + (g.adPos.y - kule.y) * ae); g.ad.scale.set(g.adS * (0.25 + 0.75 * ae)); g.ad.rotation = (1 - ak) * 0.3; }
    g.ad.alpha = Math.min(1, ak * 4);
    if (son) g.ad.y = g.adPos.y + sar((t - T) * 1.6) * 3;
    // the count: FREE SPINS slides in, the painted number counts with the kit and pops on every step
    const sk = S.ease.back(ar(t, D.sayAn, D.sayAn + 0.35)); g.say.alpha = Math.min(1, ar(t, D.sayAn, D.sayAn + 0.12)); g.say.scale.set((0.6 + 0.4 * sk) * (g.sayK || 1));
    g.pop = Math.max(0, g.pop - 0.12); g.rak.scale.set(1 + 0.22 * g.pop);
    if (son && !g.hazir) { g.hazir = true; SO.sayac.giris = (SO.sayac.giris || 0) + 1; }
  }
  const mixRenk = (a, b, k) => (Math.round(((a >> 16) & 255) + ((((b >> 16) & 255) - ((a >> 16) & 255)) * k)) << 16) | (Math.round(((a >> 8) & 255) + ((((b >> 8) & 255) - ((a >> 8) & 255)) * k)) << 8) | Math.round((a & 255) + (((b & 255) - (a & 255)) * k));
  // a card flicked from the dealer's tip to the name's place, turning as it flies; the name opens out of it
  function girisKart(g, from, to, sure) {
    if (!from) return; const PX = root.PIXI, c = new PX.Sprite(S.doku.al('back')); c.anchor.set(0.5); c.width = c.height = 70; c.position.set(from.x, from.y); g.on.addChild(c);
    S.tween(sure, e => { if (c.destroyed) return; c.position.set(from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e - Math.sin(Math.PI * e) * 80); c.rotation = e * 6.3; c.scale.set(c.scale.x * 0 + (70 + 60 * e) / c.texture.width); }, S.ease.out, { ambient: true })
      .then(() => { if (!c.destroyed) c.destroy(); });
  }
  // the scene ticker (ambient clock): drives the running scene's time, and its idle life once it holds the last frame
  let girisCoz = null;
  function girisTik(dt) {
    const g = G0; if (!g || g.bitti) return;
    if (g.toplam) { g.t += dt / 1000; toplamPoz(g, g.t); if (g.t >= 0.9 && girisCoz) { const c = girisCoz; girisCoz = null; c(); } return; }
    g.t += dt / 1000; poz(g, g.t); if (g.sayKontrol) g.sayKontrol();
    if (g.t >= g.D.T && girisCoz && (g.sayildi || g.atlandi)) { const c = girisCoz; girisCoz = null; c(); }
  }
  /* oyun.bonusGiris(ctx) -> Promise: resolves on the held last frame (name and count standing). ctx: ui-core API.md §3 */
  async function bonusGiris(ctx) {
    ctx = ctx || {}; await girisYukle();
    if (G0) girisSil();
    const g = G0 = girisKur(ctx.kind); SO.sayac.girisTur = Object.assign(SO.sayac.girisTur || {}, { [ctx.kind]: ((SO.sayac.girisTur || {})[ctx.kind] || 0) + 1 });
    SO.giris = { kind: ctx.kind, ad: g.D.ad, spins: ctx.spins };
    const n = ctx.spins || 0, say = () => {
      if (g.sayBasladi) return; g.sayBasladi = true;
      Promise.resolve(ctx.say ? ctx.say((v, done) => { if (g.atlandi && !done) return; rakamYaz(g, done ? n : v); if (!done && !g.atlandi) ses('count_tick', { vol: 0.5, semis: Math.min(8, v) }); }) : null).then(() => { g.sayildi = true; rakamYaz(g, n); });
    };
    rakamYaz(g, 1);
    if (ctx.hizli) { g.sessiz = true; g.t = g.D.T; rakamYaz(g, n); g.sayildi = true; say(); poz(g, g.t); return; }
    ctx.atla && ctx.atla(() => { if (g.bitti) return; g.atlandi = true; g.sessiz = true; g.t = Math.max(g.t, g.D.T); rakamYaz(g, n); say(); poz(g, g.t); g.sessiz = false; });
    const sayKontrol = () => { if (g.t >= g.D.sayAn) say(); };
    return new Promise(res => { girisCoz = res; g.sayKontrol = sayKontrol; });
  }
  /* oyun.bonusGirisBitti({ kind, hizli }): the way onto the bonus table: the camera pushes into the scene while it fades, then the
     saloon curtain (closed behind the scene since the trigger) opens. 0.4 + 0.55 s. */
  async function bonusGirisBitti(o) {
    const g = G0; o = o || {};
    if (g && !o.hizli) { const k0 = g.kam.scale.x; await S.tween(0.4, e => { if (g.bitti) return; g.kap.alpha = 1 - e; g.kam.scale.set(k0 + 0.18 * e); }, S.ease.in, { ambient: true }); }
    girisSil();
    if (perdeH) { const h = perdeH; perdeH = null; await h.ac(o.hizli ? 0.01 : 0.55); }
  }
  /* 0.3.3 (TOPLAM-SAHNESI-GOREVI): the bonus total is the game's own scene, never the kit's card. It is the bonus's intro scene
     reused, held on its last frame: the same plate, the same dealer (painted figure, or the puppet with its eight arms for All Eight
     Arms) standing to the side, the painted TOTAL WIN (social safe) at the top. The kit writes and counts the amount on the line we
     give it (ctx.yer); behind that line only a soft dark band, so nothing bright sits behind or beside the digits. Capped: no title of
     ours (the kit writes MAX WIN there), gold rays behind the dealer instead. The dealer stretches when the scene lands and again when
     the count ends. Way in 0.9 s; ctx.hizli resolves at once; a tap (ctx.atla) jumps to the held frame. */
  async function sayimSahnesi(tur, ctx) {
    ctx = ctx || {}; if (tur !== 'bonustotal') return;
    await girisYukle(); if (G0) girisSil();
    const kind = GIRIS[ctx.kind] ? ctx.kind : 'river', g = G0 = girisKur(kind), V = g.V, PX = root.PIXI;
    g.toplam = true; g.sessiz = true; g.capped = !!ctx.capped; SO.sayac.toplamSahne = (SO.sayac.toplamSahne || 0) + 1;
    SO.toplamSahne = { kind, capped: g.capped };
    // the dealer stands to the side: right third (landscape) or under the amount (portrait), at his scene's height
    g.maskX = g.port ? g.cx : V.x + V.w * 0.79;
    if (g.F) { g.zeminY = g.nok(0.5, g.D.zemin).y; if (kind === 'stacked') { g.fk = (g.port ? 0.4 : g.D.boy) * V.h / g.R.boy[1]; g.zeminY = Math.min(g.zeminY, g.altY - 0.04 * V.h); } g.F.position.set(g.maskX, g.zeminY); }
    else { const kp0 = g.P.nokta('kokL', 70, 40) || { y: 0.2 * g.h }; g.maskY = g.zeminY - g.bacakH - kp0.y; }
    // the painted title: top centre; the amount line under it
    const tex = S.doku.al('ad_toplam'), adW = Math.min(g.port ? 0.86 * V.w : 0.44 * V.w, 640);
    g.ad.texture = tex; g.adS = adW / tex.width; g.adPos = { x: g.port ? g.cx : V.x + V.w * 0.46, y: V.y + (g.port ? 0.11 : 0.17) * V.h };
    g.ad.visible = !g.capped; g.say.visible = false;
    const yer = g.port ? 0.27 : 0.44; g.yer = yer; if (ctx.yer) ctx.yer(yer);
    // a soft dark band behind the amount (the kit's text keeps its own outline)
    g.bant = new PX.Sprite(S.Efekt.doku('yumusak')); g.bant.anchor.set(0.5); g.bant.tint = 0x000000; g.bant.alpha = 0;
    g.bant.width = g.port ? V.w * 1.3 : V.w * 0.62; g.bant.height = V.h * (g.port ? 0.2 : 0.24); g.bant.position.set(V.x + V.w / 2, V.y + yer * V.h); g.kap.addChildAt(g.bant, 2);
    if (g.capped) { const m = g.F ? { x: g.F.x, y: g.F.y - g.h * 0.5 } : { x: g.maskX, y: g.maskY }; g.isinlar = S.Efekt.isinlar(m.x, m.y, { yaricap: g.h * 1.1, renk: 0xffd24a, alfa: 0.4, katman: g.arka, ambient: true }); }
    g.pop0 = 0; g.pop1 = -9;
    ctx.sayim && ctx.sayim((v, bitti) => { if (bitti && g.pop1 < 0 && !g.bitti) { g.pop1 = g.t; ses('mult_stamp', { semis: 4 });
      S.Efekt.patlat('isilti', V.x + V.w / 2, V.y + g.yer * V.h, { adet: 20, alan: [V.w * 0.3, V.h * 0.08], renk: [0xffe48a, 0xffffff], katman: g.parc, ambient: true }); if (g.P) g.P.tepki('react_big'); } });
    toplamPoz(g, 0);
    if (ctx.hizli) { g.t = 0.9; toplamPoz(g, g.t); return; }
    ctx.atla && ctx.atla(() => { if (g.bitti) return; g.t = Math.max(g.t, 0.9); toplamPoz(g, g.t); });
    if (g.P) g.P.tepki('react_big');
    ses('bonus_card');
    S.Efekt.patlat('tema', g.F ? g.F.x : g.maskX, V.y + V.h * 0.1, { adet: 22, doku: S.doku.al('banknot'), olcek: [0.25, 0.4], hiz: [120, 380], yon: 90, yayilim: 160, yercekimi: 500, katman: g.parc, ambient: true });
    return new Promise(res => { girisCoz = res; });
  }
  function toplamPoz(g, tt) {
    poz(g, g.D.T + 0.6 + tt);                       // the intro's held frame (its one-shot moments do not play: g.sessiz)
    const V = g.V, gel = S.ease.back(ar(tt, 0.1, 0.55));
    g.kap.alpha = ar(tt, 0, 0.3); g.say.alpha = 0; g.bant.alpha = 0.42 * ar(tt, 0.1, 0.5);
    g.ad.position.set(g.adPos.x, g.adPos.y + Math.sin(tt * 1.6) * 3); g.ad.rotation = 0; g.ad.scale.set(g.adS * (0.3 + 0.7 * gel)); g.ad.alpha = ar(tt, 0.1, 0.25);
    // the dealer stretches from his feet when the scene lands and when the count ends
    if (g.F) { const p = Math.sin(Math.PI * ar(tt, 0.25, 0.65)) * 0.06 + (g.pop1 >= 0 ? Math.sin(Math.PI * ar(tt, g.pop1, g.pop1 + 0.4)) * 0.07 : 0);
      g.F.scale.set(g.F.scale.x * (1 - p * 0.5), g.F.scale.y * (1 + p)); g.F.position.set(g.maskX, g.zeminY); }
  }
  async function sayimSahnesiBitti(tur, o) {
    o = o || {}; const g = G0;
    if (g && g.toplam && !o.hizli) await S.tween(0.4, e => { if (g.bitti) return; g.kap.alpha = 1 - e; }, S.ease.in, { ambient: true });
    if (G0 && G0.toplam) { if (G0.isinlar && G0.isinlar.kapat) G0.isinlar.kapat(0.01); girisSil(); }
  }
  function girisSil() { const g = G0; G0 = null; girisCoz = null; if (!g) return; g.bitti = true; try { g.P.yokEt(); } catch (e) { /* */ } if (!g.kap.destroyed) g.kap.destroy({ children: true }); }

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

  Object.assign(SO, { bonusGiris, bonusGirisBitti, sayimSahnesi, sayimSahnesiBitti, yukle, yerlestir, oynat, slam, skip, hiz, bosta, kutu, tahtaKutu, OLAY, SEMBOLLER, sesSuz, kutlamaKademe, tepki, kolCiz, hatKolu });
  Object.defineProperties(SO, { tahta: { get: () => tahta }, maskot: { get: () => M }, durum: { get: () => durum }, st: { get: () => st }, kollar: { get: () => kollar }, rozetler: { get: () => rozetler }, sahneGiris: { get: () => G0 },
    dekor: { get: () => ({ sar, arkaKolKap, onKolKap, hatKolKap, blok }) } });   // read-only handles for the evidence tools (tools/kirpim.js)
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
