/* sahne-oyun.js — Peacock Limelight: everything the player sees under the bar, built on the shared stage core (game/sahne/,
   a copy of kits/sahne) and the clip definitions in game/assets/semboller + game/assets/maskot.json (tools/anim-uret.js).
     1. SahneOyun.yukle()      textures + definitions; the back scene (a soft violet-teal cabaret wall, big pale feathers that
                               sway slowly, sweeping spotlights, velvet drapes) and the stage block: board -> proscenium frame ->
                               the swing (chains, crescent seat, the peacock tail, the showgirl puppet)
     2. SahneOyun.yerlestir()  fits the block into the free area the shell reports (landscape: swing right of the frame;
                               portrait: swing and logo above the frame)
     3. SahneOyun.oynat()      the event player: one handler per book event (math/OLAYLAR.md), in the engine's order
     4. bonus looks, the Mystery Curtain, the Limelight lamp, big wins, the bonus intro and total scenes
   The tail (chef note 4) is drawn by code feather by feather: every quill is pinned to the hip point behind the corset, so the
   feathers open as one fan from the body and never come loose; a thrown feather is a copy that leaves a tail feather's eye.
   The stage never touches the bar, the balance or a card: it calls the hooks the shell hands to playRound (ui-core API.md §3). */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const E = root.Motor;
  const COLS = 6, ROWS = 5, CELL = 100;
  // the proscenium frame (art/gen/raw/cerceve.png 1536x1344; transparent opening x 93-1440, y 306-1275), FK texture -> block px
  const FK = 0.52, FR = { x: 290, y: 10, w: 1536 * FK, h: 1344 * FK };
  const BX = FR.x + (93 + 1440) / 2 * FK, BY = FR.y + (306 + 1275) / 2 * FK;          // board centre
  const ACIK = { x: FR.x + 93 * FK, y: FR.y + 306 * FK, w: 1347 * FK, h: 969 * FK };      // the frame's opening
  const LAMBALAR = [183, 416, 646, 877, 1096, 1340].map(x => ({ x: FR.x + x * FK, y: FR.y + 164 * FK }));   // the header's six feather lamps
  const LIME = { x: BX, y: FR.y + 58 * FK };                                             // the Limelight counter: the header's crest
  const KUTU = { land: { x: 0, y: -6, w: 1420, h: 722 }, port: { x: 262, y: -600, w: 856, h: 1316 } };
  const MK = 0.29;                                                                       // mascot texture px -> block px
  const SAL = { land: { x: 1238, ust: -330, kalca: 292 }, port: { x: 905, ust: -1000, kalca: -238 } };
  const TK = 0.37, NT = 9;                                                               // tail feather scale, count
  const SEMBOLLER = E.SYMBOLS.slice();                                                   // T J Q K A C G N M W S
  const DEGER = { S: 20, W: 10, M: 9, N: 8, G: 7, C: 6, A: 5, K: 4, Q: 3, J: 2, T: 1 };
  const INIS = { S: 'spot_land', W: 'feather_stick', M: 'land_high', N: 'land_high', G: 'land_high', C: 'land_high' };
  const IZ = { T: 0x2f6bff, J: 0x5bd12e, Q: 0xa35cff, K: 0xff8a1e, A: 0xffd21f, C: 0xff6fae, G: 0xe0193a, N: 0x7ff2ff, M: 0xf2b926, W: 0x13d6c4 };
  const BONUS_TON = { dance: { renk: 0x0e8f86, guc: 0.12, duvar: 0xbff2ec, vinyet: 0.3 }, revue: { renk: 0xffb02e, guc: 0.12, duvar: 0xffe2b8, vinyet: 0.3 },
    plume: { renk: 0x4a1a9a, guc: 0.2, duvar: 0xc8b0ff, vinyet: 0.42 } };
  const SESLER = ['spin_start', 'reel_stop', 'anticipation', 'anticipation_end', 'land_letter', 'land_high', 'spot_land', 'spot_on', 'fan_open', 'feather_throw', 'feather_stick',
    'gold_feather', 'mult_stamp', 'mult_big', 'win_small', 'win_mid', 'win_big', 'count_tick', 'count_end', 'limelight_up', 'bow_sweep', 'curtain_open', 'curtain_close',
    'sym_coupe', 'sym_glove', 'sym_necklace', 'sym_mic', 'peacock_call', 'giggle', 'kiss', 'sigh', 'retrigger', 'floor_topup', 'bonus_enter', 'bonus_exit', 'bonus_intro',
    'music:base', 'music:bonus'];
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));
  const tahtaDiz = b => Array.from({ length: COLS }, (_, c) => Array.from({ length: ROWS }, (_, r) => b[c * ROWS + r]));

  const SO = { hazir: false, para: v => String(v), esikler: { big: 20, mega: 50, epic: 150 }, sayac: { tur: 0, olay: {}, kutlama: 0, gecis: 0, fx: 0, tuy: 0, kuyruk: 0 },
    sesGunluk: [], muzikGunluk: [], SESLER, klipSay: {}, tepkiSay: {} };
  let maskotTanimi = null, tahta = null, M = null, blok = null, arka = null, sar = {}, bolge = null, RAKAM = null;
  let durum = { bonus: false, tur: null, turbo: 0, hizli: false, mesgul: false, port: false, s: 1, heyecan: 1, ante: false }, st = null, kutlama = null;
  const rozetler = new Map();          // 'c,r' -> { aktor, sayi, mult, yapiskan }
  let tutarSayi = null, bosSure = 0, spinSes = new Set(), antSay = 0, sayimEtiket = [], antH = null, antKes = null, sonTuySes = 0;
  const anahtar = (c, r) => c + ',' + r;
  const hucre = (c, r) => { const p = tahta.cellCenter(c, r); return { x: p.x + tahta.view.x, y: p.y + tahta.view.y }; };
  const efektNokta = (x, y) => S.katman.efekt.toLocal(blok.toGlobal({ x, y }));
  const hucreEfekt = (c, r) => { const p = hucre(c, r); return efektNokta(p.x, p.y); };
  const ses = (ad, o) => S.sfx(ad, Object.assign({ _oyun: true }, o));
  const muzik = (ad, ortam) => { SO.muzikGunluk.push(ad); if (SO.muzikGunluk.length > 50) SO.muzikGunluk.shift(); if (root.Ses) { root.Ses.muzik(ad); if (ortam) root.Ses.ortam(ortam); } };
  const hizK = () => (durum.turbo === 2 ? 0.45 : durum.turbo === 1 || durum.hizli ? 0.65 : 1);
  const ar = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  const mixRenk = (a, b, k) => (Math.round(((a >> 16) & 255) + ((((b >> 16) & 255) - ((a >> 16) & 255)) * k)) << 16) | (Math.round(((a >> 8) & 255) + ((((b >> 8) & 255) - ((a >> 8) & 255)) * k)) << 8) | Math.round((a & 255) + (((b & 255) - (a & 255)) * k));
  const spr = (ad, ax, ay) => { const s = new root.PIXI.Sprite(S.doku.al(ad)); s.anchor.set(ax == null ? 0.5 : ax, ay == null ? 0.5 : ay); return s; };
  const yumusak = (tint, alpha) => { const s = new root.PIXI.Sprite(S.Efekt.doku('yumusak')); s.anchor.set(0.5); s.blendMode = 'add'; s.tint = tint; s.alpha = alpha; return s; };

  // =====================================================================================================================
  // 1. loading and building
  // =====================================================================================================================
  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: '#2a1440' });
    S.saat.setSpeed(HIZ);
    ilerleme(0.1);
    const MKD = ['m_govde', 'm_bas', 'm_gaga', 'm_kapak', 'm_kapakL', 'm_ustkol', 'm_onkol', 'm_onkol_yelpaze', 'm_uyluk', 'm_incik', 'm_zincir', 'm_kuyruk_tuy', 'm_salincak'];
    const SYM = ['10', 'J', 'Q', 'K', 'A', 'kadeh', 'sicrama', 'kabarcik', 'eldiven', 'bilezik', 'gerdanlik', 'damla', 'mikrofon', 'fiyonk', 'wild_tuy', 'wild_yazi',
      'etiket_teal', 'etiket_gul', 'lamba', 'bonus_ayak', 'spot_isik'];
    SO.dokular = await S.doku.yukle({ taban: 'assets/art/', dosyalar: ['sahne/arka', 'sahne/perde_ust', 'sahne/perde_yan', 'sahne/perde_on', 'cerceve/cerceve', 'logo/logo']
      .concat(MKD.map(n => 'maskot/' + n)).concat(SYM.map(n => 'sym/' + n)) });
    ilerleme(0.5);
    RAKAM = await rakamKur();
    const oku = async yol => { const r = await fetch(yol); if (!r.ok) throw new Error('not found: ' + yol); return r.json(); };
    const tanim = await Promise.all(SEMBOLLER.map(id => oku('assets/semboller/' + id + '.json')));
    SEMBOLLER.forEach((id, i) => S.Sembol.tanimla(id, tanim[i]));
    maskotTanimi = await oku('assets/maskot.json');
    ilerleme(0.75);
    arka = new root.PIXI.Container(); arka.label = 'arka'; S.katman.arka.addChild(arka);
    blok = new root.PIXI.Container(); blok.label = 'blok'; S.katman.tahta.addChild(blok);
    arkaKur(); blokKur(); yasamKur();
    S.dinle('fit', diz); diz();
    S.every(dt => { kuyrukCiz(dt); bostaSay(dt); });
    S.every(dt => girisTik(dt), { ambient: true });
    maskotDokunus();
    S.test.kaydet('oyun', () => ({ bonus: durum.bonus, tur: durum.tur, turbo: durum.turbo, mesgul: durum.mesgul, port: durum.port, sayac: SO.sayac,
      maskot: M ? M.durum : null, rozet: rozetler.size, kuyruk: K.ac, lime: lime.deger, kutlama: !!kutlama, kutu: kutu(), tahtaKutu: tahtaKutu() }));
    ilerleme(1); SO.hazir = true;
    girisYukle();
  }

  // the BunsGame painted digits (game/ui/gorunum/boya/rakam.*) as textures for Sahne.Efekt.sayi; never a system font
  async function rakamKur() {
    try {
      const meta = await (await fetch('ui/gorunum/boya/rakam.json')).json(), base = await root.PIXI.Assets.load('ui/gorunum/boya/rakam.webp');
      const at = S.Efekt.sayiAtlas(meta, base); at.dokular.x = at.dokular['×']; if (at.adv) at.adv.x = at.adv['×']; return at;
    } catch (e) { console.warn('sahne-oyun: painted digits missing', e); return null; }
  }
  const sayiYap = (h, o) => S.Efekt.sayi(RAKAM, Object.assign({ yukseklik: h }, o));

  // ---- the back scene (chef note 2): one soft plate (blurred at build: less detail than the board, brighter than it), big pale
  //      feathers that sway slowly over it, two spotlight beams that sweep, the drapes and the valance; the logo on top
  function arkaKur() {
    const PX = root.PIXI, A = arka;
    sar.dolgu = new PX.Graphics(); A.addChild(sar.dolgu);
    sar.plaka = spr('arka'); A.addChild(sar.plaka);
    sar.tuyler = [];
    const TUY = [[-0.02, 0.98, -38, 1.25, 0xd9c8ff], [0.08, 1.02, -12, 1.05, 0xb8f0ea], [0.93, 1.0, 16, 1.15, 0xd9c8ff], [1.03, 0.95, 40, 1.3, 0xb8f0ea], [0.5, 1.08, 4, 0.9, 0xe8dcff], [0.17, 1.06, -22, 1.1, 0xb8f0ea], [0.8, 1.08, 26, 1.0, 0xd9c8ff]];
    for (const [u, v, rot, k, tint] of TUY) { const s = spr('m_kuyruk_tuy', 0.5, 0.97); s.tint = tint; s.alpha = 0.42; A.addChild(s); sar.tuyler.push({ s, u, v, rot, k, faz: Math.random() * 6 }); }
    sar.isinlar = [0, 1, 2].map(i => { const s = new PX.Sprite(S.Efekt.doku('bant')); s.anchor.set(0.5, 0); s.blendMode = 'add'; s.tint = [0xfff0c8, 0xbff6ff, 0xf3c8ff][i]; s.alpha = 0.16; A.addChild(s); return s; });
    // sequin glints drifting up the back wall, each twinkling on its own beat (the room is never still; ORTAK §2 idle motion)
    sar.pul = new PX.Container(); A.addChild(sar.pul);
    for (let i = 0; i < 110; i++) { const g = yumusak([0xffffff, 0xffe7a0, 0x9ff7ee, 0xe6c8ff][i % 4], 0); g.u = Math.random(); g.v = Math.random(); g.boy = 10 + Math.random() * 22; g.faz = Math.random() * 6.3; g.hiz = 0.9 + Math.random() * 1.4; g.yuk = 0.004 + Math.random() * 0.01; sar.pul.addChild(g); }
    sar.perdeL = spr('perde_yan', 0, 0); A.addChild(sar.perdeL);
    sar.perdeR = spr('perde_yan', 0, 0); sar.perdeR.scale.x = -1; A.addChild(sar.perdeR);
    sar.perdeU = spr('perde_ust', 0.5, 0); A.addChild(sar.perdeU);
    // light pools that slide up and down the drapes and a follow-spot that roams the stage floor (big, slow, never still)
    sar.perdeIsik = [0, 1, 2, 3].map(i => { const g = yumusak([0xffd6a0, 0xc9b6ff, 0xffd6a0, 0x9ff7ee][i], 0.3); A.addChild(g); return g; });
    sar.zeminIsik = [0, 1].map(i => { const g = yumusak([0xfff0c8, 0xe6c8ff][i], 0.28); A.addChild(g); return g; });
    sar.logo = spr('logo', 0.5, 0.5); A.addChild(sar.logo);
  }

  // ---- the stage block: backdrop -> board -> frame (lamps, Front Row candles, Limelight) -> the swing (chains, tail, seat, showgirl)
  function blokKur() {
    const PX = root.PIXI, B = blok;
    sar.fon = new PX.Graphics().roundRect(ACIK.x - 2, ACIK.y - 2, ACIK.w + 4, ACIK.h + 4, 18).fill({ color: 0x0d2632, alpha: 0.94 }); B.addChild(sar.fon);   // deep peacock teal under the reels: balances the violet room (chef note 2: no hue over 40 %)
    sar.fonIsik = yumusak(0x8a6cff, 0.16); sar.fonIsik.width = 420; sar.fonIsik.height = 360; B.addChild(sar.fonIsik);
    sar.fonIsik2 = yumusak(0x13b3a4, 0.16); sar.fonIsik2.width = 360; sar.fonIsik2.height = 300; B.addChild(sar.fonIsik2);       // a slow light on the backdrop
    sar.ayirici = new PX.Graphics(); B.addChild(sar.ayirici);
    tahta = S.Tahta.olustur({ cols: COLS, rows: ROWS, cell: [CELL, CELL], gap: 0, mod: 'makara', dolgu: E.REG,
      karartRenk: 0xbbb4c8, zaman: { makara: { beklentiEk: 0.7 }, makaraTurbo: { beklentiEk: 0.35 } },
      sembolYap: id => { const a = S.Sembol.olustur(id); a.on && a.on('fx', fxOlay); klipSayaci(a, id); return a; },
      etiketYap: (metin, k) => (metin[0] === '#' ? sayimDamga(metin.slice(1), k) : sayiYap(Math.round(k.ch * 0.34)).kur(metin).view),
      izYap: s => (s.tur === 'hat' ? seritIz(s) : undefined) });
    tahta.view.position.set(BX, BY); B.addChild(tahta.view);
    for (let c = 1; c < COLS; c++) { const x = hucre(c, 0).x - CELL / 2; sar.ayirici.rect(x - 1, ACIK.y + 10, 2, ACIK.h - 20).fill({ color: 0xe9c46a, alpha: 0.22 }); }
    sar.perdeOn = spr('perde_on', 0.5, 1); sar.perdeOn.visible = false; B.addChild(sar.perdeOn);   // the Mystery Curtain (over the board, under the frame)
    sar.cerceve = spr('cerceve', 0, 0); sar.cerceve.position.set(FR.x, FR.y); sar.cerceve.scale.set(FK); B.addChild(sar.cerceve);
    sar.lambalar = LAMBALAR.map((p, i) => { const g = yumusak(0xfff0b0, 0.2); g.position.set(p.x, p.y); g.width = g.height = 70; g.faz = i * 0.9; B.addChild(g); return g; });
    sar.parilti = new PX.Sprite(S.Efekt.doku('bant')); sar.parilti.anchor.set(0.5); sar.parilti.blendMode = 'add'; sar.parilti.alpha = 0.3; sar.parilti.tint = 0xfff0b0; sar.parilti.width = 80; sar.parilti.height = 34; B.addChild(sar.parilti);
    // two glints climb the frame's side columns, one after the other
    sar.kolon = [0, 1].map(i => { const g = new PX.Sprite(S.Efekt.doku('bant')); g.anchor.set(0.5); g.blendMode = 'add'; g.tint = 0xfff0b0; g.alpha = 0.45; g.width = 70 * FK * 1.6; g.height = 120; B.addChild(g); return g; });
    sar.mumlar = new PX.Container(); B.addChild(sar.mumlar);
    for (let i = 0; i < 7; i++) { const g = yumusak(0xffb347, 0); g.position.set(FR.x + 110 + i * (FR.w - 220) / 6, FR.y + FR.h - 18); g.width = 90; g.height = 46; g.faz = i * 1.7; sar.mumlar.addChild(g); }
    limeKur(B);
    // the swing: chains from above, the tail behind the seat, the seat, the showgirl
    sar.salincak = new PX.Container(); sar.salincak.label = 'salincak'; B.addChild(sar.salincak);
    sar.zincir = new PX.Container(); sar.salincak.addChild(sar.zincir);
    K.kap = new PX.Container(); K.kap.label = 'kuyruk'; sar.salincak.addChild(K.kap);
    K.tuy = []; for (let i = 0; i < NT; i++) { const s = spr('m_kuyruk_tuy', 0.5, 0.97); K.kap.addChild(s); const g = yumusak(0x8ff7ff, 0); K.kap.addChild(g); K.tuy.push({ s, g, kisa: 0 }); }
    sar.oturak = spr('m_salincak', 389 / 778, 395 / 469); sar.oturak.scale.set(MK); sar.salincak.addChild(sar.oturak);
    M = S.Kukla.olustur(maskotTanimi, {}); M.boyut(maskotTanimi.size[0] * MK, maskotTanimi.size[1] * MK);
    sar.salincak.addChild(M.view);
    M.on('fx', fxOlay);
    tahta.koy(tahtaDiz('TJQKAC' + 'GNMTJQ' + 'KACGNA' + 'MTJQKC' + 'GNATJM'));
    tahta.dinle('makaraDurdu', makaraDurdu);
    tahta.dinle('beklenti', b => {
      if (b.acik) { tepki('anticipate'); const p = hucre(b.c, 2); bak(p); durum.heyecan = 1.8; }
      else { M.birak(); M.bak(null); durum.heyecan = durum.bonus ? 1.4 : 1; }
    });
  }
  const bak = p => { const q = sar.salincak.toLocal(blok.toGlobal(p)); M.bak(q.x - M.view.x, q.y - M.view.y); };
  function klipSayaci(a, id) { const o = a.oyna.bind(a); a.oyna = (k, op) => { const n = id + '.' + k; SO.klipSay[n] = (SO.klipSay[n] || 0) + 1; return o(k, op); }; }
  // a winning line: a satin ribbon of the symbol's colour with an ink edge, drawn left to right
  function seritIz(s) {
    const g = new root.PIXI.Graphics(), pts = s.hucreler.map(([c, r]) => tahta.cellCenter(c, r)), col = s.renk == null ? 0xffffff : s.renk;
    const ciz = k => { g.clear(); if (pts.length < 2) return; const n = (pts.length - 1) * k, i = Math.floor(n), f = n - i, yol = pts.slice(0, i + 1);
      if (i < pts.length - 1) yol.push({ x: pts[i].x + (pts[i + 1].x - pts[i].x) * f, y: pts[i].y + (pts[i + 1].y - pts[i].y) * f });
      const p = () => { g.moveTo(yol[0].x, yol[0].y); for (let j = 1; j < yol.length; j++) g.lineTo(yol[j].x, yol[j].y); };
      p(); g.stroke({ width: 15, color: 0x1a0826, alpha: 0.85, cap: 'round', join: 'round' }); p(); g.stroke({ width: 8, color: col, cap: 'round', join: 'round' });
      p(); g.stroke({ width: 2.5, color: 0xffffff, alpha: 0.55, cap: 'round', join: 'round' }); };
    ciz(0);
    return { view: g, oyna: () => S.tween(0.22, k => { if (!g.destroyed) ciz(k); }) };
  }
  // the Mystery Curtain count stamp: a cream disc with an ink ring and a painted number on the spotlight's corner
  function sayimDamga(n, k) {
    const PX = root.PIXI, kap = new PX.Container(), r = k.cw * 0.17;
    kap.addChild(new PX.Graphics().circle(0, 0, r).fill(0xfff1d0).stroke({ width: Math.max(3, r * 0.16), color: 0x1a0826 }));
    kap.addChild(sayiYap(Math.round(r * 1.4)).kur(n).view);
    kap.position.set(k.cw * 0.28, -k.ch * 0.57); return kap;
  }

  // =====================================================================================================================
  // the tail: NT feathers pinned to the hip point behind the corset. K.ac (0 closed .. 1 fanned open) is a pure input; the
  // drawing reads it every frame. Closed: a train hanging down behind the seat; open: a fan from up-left to right.
  // =====================================================================================================================
  const K = { kap: null, tuy: [], ac: 0, hedef: 0, nefes: 0, buyuk: 1, gosteri: false, tutuluyor: false };
  const KAPALI = i => 160 + i * 5, ACIK_A = i => -48 + i * (162 / (NT - 1));
  function kuyrukNokta() { const p = M.nokta('govde', 40, -40); return p ? { x: p.x + M.view.x, y: p.y + M.view.y } : { x: M.view.x, y: M.view.y }; }
  function kuyrukCiz(dt) {
    if (!M || !K.tuy.length) return;
    K.nefes += dt / 1000; SO.sayac.kuyruk++;
    const kok = kuyrukNokta(), a = S.ease.inOut(Math.max(0, Math.min(1, K.ac))), h = durum.heyecan;
    for (let i = 0; i < NT; i++) {
      const T = K.tuy[i], aci = KAPALI(i) + (ACIK_A(i) - KAPALI(i)) * a + Math.sin(K.nefes * (0.9 + 0.25 * h) + i * 0.7) * (2 + 1.5 * a);
      const k = TK * K.buyuk * (0.86 + 0.14 * a) * (1 - 0.65 * T.kisa);
      T.s.position.set(kok.x, kok.y); T.s.rotation = aci * Math.PI / 180; T.s.scale.set(TK * K.buyuk * (0.9 + 0.1 * a), k);
      const L = 940 * k, ex = kok.x + Math.sin(T.s.rotation) * L * 0.9, ey = kok.y - Math.cos(T.s.rotation) * L * 0.9;
      T.g.position.set(ex, ey); T.g.width = T.g.height = 70 * K.buyuk; T.g.alpha = Math.max(T.g.alpha * 0.92, 0.35 * a);
      T.kisa = Math.max(0, T.kisa - dt / 1000 * 1.4);
    }
  }
  // the eye of tail feather i in block px (where a thrown feather leaves)
  function tuyGozu(i) { const T = K.tuy[i % NT]; return blok.toLocal(T.g.toGlobal({ x: 0, y: 0 })); }
  function kuyrukAc(hedef, sure) { const a0 = K.ac; SO.sayac.kuyrukAc = (SO.sayac.kuyrukAc || 0) + 1; return S.tween(sure, e => { K.ac = a0 + (hedef - a0) * e; }, S.ease.out); }

  // =====================================================================================================================
  // the Limelight lamp: a disc on the frame's crest; it shows only in Grand Revue and Full Plumage
  // =====================================================================================================================
  const lime = { kap: null, sayi: null, deger: 1, isik: null };
  function limeKur(B) {
    const PX = root.PIXI; lime.kap = new PX.Container(); lime.kap.position.set(LIME.x, LIME.y); lime.kap.visible = false; B.addChild(lime.kap);
    lime.isik = yumusak(0xfff2b0, 0.55); lime.isik.width = lime.isik.height = 200; lime.kap.addChild(lime.isik);
    const lamba = spr('lamba'); lamba.scale.set(0.42); lamba.position.set(-62, 4); lime.kap.addChild(lamba);
    lime.kap.addChild(new PX.Graphics().circle(14, 0, 40).fill(0x1a0826).circle(14, 0, 34).fill(0xffe7a0));
    lime.sayiKap = new PX.Container(); lime.sayiKap.position.set(14, 2); lime.kap.addChild(lime.sayiKap);
    limeYaz(1);
  }
  function limeYaz(v) {
    lime.deger = v; if (lime.sayi) lime.sayi.yokEt();
    const n = lime.sayi = sayiYap(34).kur('×' + v); const w = String(v).length + 1; n.view.scale.set(Math.min(1, 58 / (w * 24))); lime.sayiKap.addChild(n.view);
  }
  async function limeSay(from, to) {
    for (let v = from + 1; v <= to; v++) {
      limeYaz(v); ses('limelight_up', { semis: Math.min(12, v - 1) }); SO.sayac.lime = (SO.sayac.lime || 0) + 1;
      await S.tween(0.15 * hizK(), e => { lime.kap.scale.set(1 + 0.25 * Math.sin(Math.PI * e)); lime.isik.alpha = 0.55 + 0.4 * Math.sin(Math.PI * e); });
    }
  }

  // ---- ambient life (on the ambient clock: turbo never speeds it up)
  function yasamKur() {
    let t = 0;
    S.every(dt => {
      t += dt / 1000; const P = Math.PI * 2, G = S.yerlesim ? S.yerlesim.gorunen : null;
      // the plate breathes in and out slowly (a 26 s push), the pale feathers sway (9-14 s), the spot beams sweep (17-23 s)
      if (sar.plakaK) { const z = 1 + 0.035 * (0.5 + 0.5 * Math.sin(t * P / 26)); sar.plaka.scale.set(sar.plakaK * z); sar.plaka.position.set(sar.plakaX + Math.sin(t * P / 31) * 14, sar.plakaY + Math.sin(t * P / 23) * 8); }
      for (const f of sar.tuyler) f.s.rotation = (f.rot + Math.sin(t * P / (9 + f.faz) + f.faz) * 9 + Math.sin(t * P / 3.1 + f.faz * 2) * 2.5) * Math.PI / 180;
      sar.isinlar.forEach((s, i) => { s.rotation = Math.sin(t * P / (9 + 3 * i) + i * 2) * 0.5 + [0.18, -0.18, 0][i]; s.alpha = 0.13 + 0.07 * Math.sin(t * P / 3.7 + i * 1.3); if (s.x0 != null) s.x = s.x0 + Math.sin(t * P / (11 + 2 * i) + i) * 60; });
      if (sar.pulKutu) { const q = sar.pulKutu; for (const g of sar.pul.children) {
        const v = (g.v - t * g.yuk) % 1, vv = v < 0 ? v + 1 : v; g.position.set(q.x0 + q.W * g.u + Math.sin(t * 0.7 + g.faz) * 12, q.y0 + q.H * vv);
        const a = Math.max(0, Math.sin(t * g.hiz * 2.2 + g.faz)); g.alpha = 0.75 * a * a; g.width = g.height = g.boy * (0.6 + 0.4 * a); } }
      sar.perdeL.skew.x = Math.sin(t * P / 6.4) * 0.03; sar.perdeR.skew.x = -Math.sin(t * P / 7.1 + 1) * 0.03;
      if (sar.pulKutu) { const q = sar.pulKutu, dw = Math.abs(sar.perdeL.width);
        sar.perdeIsik.forEach((g, i) => { const sag = i % 2, v = 0.5 + 0.42 * Math.sin(t * P / (7 + i * 1.3) + i * 1.9);
          g.position.set(sag ? q.x0 + q.W - dw * (0.45 + 0.25 * Math.sin(t * P / 5 + i)) : q.x0 + dw * (0.45 + 0.25 * Math.sin(t * P / 5.5 + i)), q.y0 + q.H * v);
          g.width = dw * 2.2; g.height = q.H * 0.42; g.alpha = 0.24 + 0.1 * Math.sin(t * P / 2.9 + i); });
        sar.zeminIsik.forEach((g, i) => { g.position.set(q.x0 + q.W * (0.5 + 0.45 * Math.sin(t * P / (13 + i * 4) + i * 2.4)), q.y0 + q.H * (0.88 + 0.06 * Math.sin(t * P / 4.3 + i)));
          g.width = q.W * 0.34; g.height = q.H * 0.3; g.alpha = 0.22 + 0.08 * Math.sin(t * P / 3.3 + i * 2); }); } sar.perdeU.scale.y = sar.perdeUk * (1 + 0.012 * Math.sin(t * P / 5.3));
      // the swing rocks (4.2 s), the backdrop light drifts, the header lamps pulse one after the other, a glint runs round the frame
      sar.salincak.rotation = Math.sin(t * P / 4.2) * 0.022 * (durum.heyecan > 1.5 ? 0.4 : 1);
      sar.fonIsik.position.set(BX + Math.sin(t * P / 13) * 220, BY + Math.sin(t * P / 9 + 1) * 140);
      sar.fonIsik2.position.set(BX - Math.sin(t * P / 11 + 2) * 230, BY + Math.cos(t * P / 7.5) * 150);
      sar.kolon.forEach((g, i) => { const k2 = ((t / 3.2) + i * 0.5) % 1; g.x = FR.x + (i ? 1488 : 48) * FK; g.y = FR.y + FR.h - 30 - (FR.h - 160 * FK) * k2; g.alpha = 0.45 * Math.sin(Math.PI * k2); });
      sar.lambalar.forEach((g, i) => { g.alpha = 0.16 + 0.22 * Math.max(0, Math.sin(t * P / 2.4 - g.faz)); });
      const k = (t % 6) / 6; sar.parilti.visible = k < 0.6; const kk = k / 0.6; sar.parilti.position.set(FR.x + 60 + (FR.w - 120) * kk, FR.y + FR.h - 30);
      sar.cerceve.tint = mixRenk(0xd8cce8, 0xffffff, 0.5 + 0.35 * Math.sin(t * P / 2.6) + 0.15 * Math.sin(t * P / 0.9));
      for (const g of sar.mumlar.children) g.alpha = durum.ante ? 0.5 + 0.18 * Math.sin(t * 9 + g.faz) + 0.08 * Math.sin(t * 23 + g.faz) : Math.max(0, g.alpha - 0.05);
      if (lime.kap.visible) lime.isik.rotation = t * 0.3;
      // the tail: settles to its target (closed in the base game, half open in Grand Revue, open in Full Plumage)
      if (!K.tutuluyor) K.ac += (K.hedef - K.ac) * Math.min(1, dt / 1000 * 2.5);
      if (G && sar.zincirY != null) zincirCiz();
    }, { ambient: true });
  }
  function zincirCiz() {
    if (sar.zincirHazir) return; sar.zincirHazir = true;
    const PX = root.PIXI, h = 956 * MK, w = 55 * MK, tepe = sar.zincirY;
    sar.zincir.removeChildren().forEach(c => c.destroy());
    for (const dx of [-377 * MK, 377 * MK]) {
      const x = M.view.x + dx, y0 = M.view.y - 383 * MK;
      for (let y = y0; y > tepe - h; y -= h * 0.98) { const s = spr('m_zincir', 0.5, 1); s.width = w; s.height = h; s.position.set(x, y); sar.zincir.addChild(s); }
    }
    void PX;
  }

  // =====================================================================================================================
  // 2. layout: the shell reports the free rectangle above (or beside) the bar; the block is fitted into it
  // =====================================================================================================================
  function diz() {
    const Y = S.yerlesim; if (!Y || !blok) return;
    const G = Y.gorunen;
    let f = { x: G.x, y: G.y, w: G.w, h: G.h * 0.84 };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - Y.x) / Y.k, y: (bolge.free.y - Y.y) / Y.k, w: bolge.free.w / Y.k, h: bolge.free.h / Y.k };
    const port = G.h > G.w * 1.05; durum.port = port;
    const Kt = KUTU[port ? 'port' : 'land'];
    const s = Math.min(f.w * 0.99 / Kt.w, f.h / Kt.h), top = f.y + Math.max(0, (f.h - Kt.h * s) * (port ? 0.85 : 0.5));
    blok.scale.set(s); blok.position.set(f.x + f.w / 2 - (Kt.x + Kt.w / 2) * s, top - Kt.y * s);
    arka.scale.set(s); arka.position.copyFrom(blok.position);
    // the swing hangs from above the visible top
    const sw = SAL[port ? 'port' : 'land'], x0 = (G.x - arka.x) / s - 20, x1 = (G.x + G.w - arka.x) / s + 20, y0 = (G.y - arka.y) / s - 20, y1 = (G.y + G.h - arka.y) / s + 20;
    const ust = Math.min(sw.ust, y0 - 40);
    sar.salincak.pivot.set(sw.x, ust); sar.salincak.position.set(sw.x, ust);
    M.view.position.set(sw.x, sw.kalca); sar.oturak.position.set(sw.x, sw.kalca);
    sar.zincirY = ust; sar.zincirHazir = false; zincirCiz();
    // back scene: the plate covers the visible rectangle (6 % extra for its slow push), feathers and drapes at the edges
    sar.dolgu.clear().rect(x0, y0, x1 - x0, y1 - y0).fill(0x3a1c5c);
    const pk = Math.max((x1 - x0) / 1536, (y1 - y0) / 864) * 1.06; sar.plakaK = pk; sar.plakaX = (x0 + x1) / 2; sar.plakaY = (y0 + y1) / 2;
    sar.plaka.scale.set(pk); sar.plaka.position.set(sar.plakaX, sar.plakaY);
    const W = x1 - x0, H = y1 - y0;
    for (const f2 of sar.tuyler) { f2.s.position.set(x0 + W * f2.u, y0 + H * f2.v); f2.s.scale.set(H / 981 * 0.62 * f2.k); }
    sar.isinlar.forEach((b, i) => { b.position.set(x0 + W * [0.22, 0.78, 0.5][i], y0 - 10); b.width = W * (i === 2 ? 0.22 : 0.16); b.height = H * 1.2; b.x0 = b.x; });
    sar.pulKutu = { x0, y0, W, H };
    const ph = H * 1.02; sar.perdeL.height = ph; sar.perdeL.width = ph * 318 / 1021 * 0.55; sar.perdeL.position.set(x0 - 10, y0 - 10);
    sar.perdeR.height = ph; sar.perdeR.width = -ph * 318 / 1021 * 0.55; sar.perdeR.position.set(x1 + 10, y0 - 10);
    sar.perdeUk = Math.max(W / 1141, 0.4) * (port ? 0.5 : 0.36); sar.perdeU.scale.set(Math.max(W / 1141, 0.4), sar.perdeUk); sar.perdeU.position.set((x0 + x1) / 2, y0 - 8);
    // the logo: landscape between the left edge and the frame, portrait above the frame on the left
    if (port) { const lw = 300; sar.logo.width = lw; sar.logo.height = lw * 600 / 900; sar.logo.position.set(FR.x + 190, Math.max(y0 + sar.logo.height / 2 + 40, -470)); }
    else { const room = FR.x - Math.max(x0 + 20, -60) - 8, lw = Math.max(170, Math.min(300, room)); sar.logo.width = lw; sar.logo.height = lw * 600 / 900; sar.logo.position.set(FR.x - 6 - lw / 2, Math.max(y0 + 30, 0) + sar.logo.height / 2 + 30); }
    durum.s = s; SO.serbest = f;
    if (S.MANUAL) S.ciz();
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  function kutuCss(r) {
    const Y = S.yerlesim; if (!Y || !blok) return null; const s = blok.scale.x * Y.k, x = Y.x + blok.x * Y.k, y = Y.y + blok.y * Y.k;
    return { x: x + r.x * s, y: y + r.y * s, w: r.w * s, h: r.h * s, olcek: s, hucre: CELL * s };
  }
  const kutu = () => kutuCss(KUTU[durum.port ? 'port' : 'land']);
  const tahtaKutu = () => kutuCss({ x: FR.x, y: FR.y, w: FR.w, h: FR.h });

  // =====================================================================================================================
  // 3. the event player
  // =====================================================================================================================
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  function tepki(d, o) { if (!M) return; SO.tepkiSay[d] = (SO.tepkiSay[d] || 0) + 1; return M.tepki(d, o); }

  // one landing sound per reel (the most valuable symbol); Mystery Curtain: the spotlights are counted as their reels stop
  function makaraDurdu(ev) {
    if (!st) return; const ids = ev.ids || [], c = ev.c;
    let best = null; for (const id of ids) if (!best || (DEGER[id] || 0) > (DEGER[best] || 0)) best = id;
    if (best) ses(INIS[best] || 'land_letter', { semis: best === 'S' ? Math.min(st.spot, 4) * 2 : 0, vol: INIS[best] ? 1 : 0.7 });
    for (let r = 0; r < ids.length; r++) if (ids[r] === 'S') {
      st.spot++;
      if (st.sayim) { sayimEtiket.push(tahta.etiket(c, r, '#' + st.spot, { kalici: true })); SO.sayac.bonusSay = st.spot; }
      if (st.spot === 2 && !st.bonus) { tepki('anticipate'); bak(hucre(c, r)); }
    }
  }
  function rozetTemizle(yapiskanDa) {
    for (const [k, z] of [...rozetler]) { if (z.yapiskan && !yapiskanDa) continue; etiketGoster(z.aktor, 0); try { z.aktor.ayir && z.aktor.ayir(z.sayi.view); } catch (e) { /* */ } z.sayi.yokEt(); rozetler.delete(k); }
  }
  // the WILD's tag: teal for x2, rose-gold for the golden feathers (x5 and up); x1 shows no tag
  function etiketGoster(aktor, mult) {
    if (!aktor.boya) return;
    aktor.boya('etiket', { goster: mult > 1 && mult < 5 ? true : null }); aktor.boya('etiketG', { goster: mult >= 5 ? true : null });
  }
  function rozetYaz(aktor, c, r, mult, yapiskan) {
    const k = anahtar(c, r), eski = rozetler.get(k); if (eski) { try { eski.aktor.ayir && eski.aktor.ayir(eski.sayi.view); } catch (e) { /* */ } eski.sayi.yokEt(); rozetler.delete(k); }
    etiketGoster(aktor, mult);
    if (!(mult > 1)) return;
    const n = sayiYap(34).kur('×' + mult), txt = String(mult).length + 1; n.view.scale.set(Math.min(1, 60 / (txt * 24)));
    if (aktor.tak) aktor.tak('sayi', n.view);
    const hz = kutuCss({ x: 0, y: 0, w: 0, h: 0 }); SO.sayac.rozetPx = hz ? Math.round(34 * n.view.scale.x * hz.hucre / 200 * 10) / 10 : null;
    rozetler.set(k, { aktor, sayi: n, mult, yapiskan: !!yapiskan });
  }

  /* sondur(groups): the win picture goes out after the spin: all lines together, at most one round line by line, then lines,
     labels and the dimming fade; the board is back to full brightness by ~1.7 s after the spin ended. A new spin cancels it. */
  let sonGen = 0;
  function sondur(gruplar, o = {}) {
    const gen = ++sonGen, canli = () => gen === sonGen && !!tahta, kisa = durum.turbo > 0 || durum.hizli || !!(st && st.ctx && st.ctx.auto), k = kisa ? 0.55 : 1;
    const birlikte = (o.bekle != null ? o.bekle : 0.45) * k, sonme = 0.3 * k, kalan = 1.7 * k - birlikte - sonme - 0.1, n = gruplar.length;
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
      for (const [c, r] of hepsi) tahta.karart(c, r, false);
      const a0 = izler().map(v => v.alpha), b = etiketler().filter(v => !v.__kalici), b0 = b.map(v => v.alpha);
      await S.tween(sonme, e => { if (!canli()) return; izler().forEach((v, j) => { if (!v.destroyed) v.alpha = (a0[j] == null ? 1 : a0[j]) * (1 - e); }); b.forEach((v, j) => { if (!v.destroyed) v.alpha = b0[j] * (1 - e); }); });
      if (!canli()) return;
      tahta.kazancTemizle(false); SO.sayac.sonen = (SO.sayac.sonen || 0) + 1;
    })();
  }

  const OLAY = {
    async reveal(e, sonraki, hooks) {
      if (!st.bonus) hooks.spinStart({ first: st.ilk, free: false });
      const ilkTur = st.ilk; st.ilk = false; st.sonTahta = e; st.spot = 0; spinSes = new Set(); antSay = 0;
      sonGen++; tahta.kazancTemizle(true); S.saat.slam(false); st.slam = false;
      rozetTemizle(false);
      st.sayim = st.ctx.mode === 'mystery' && !st.bonus;
      if (M.durum === 'idle' || M.durum === 'preen') tepki('spin');
      ses('spin_start');
      // Mystery Curtain: the curtain rises off the board as the reels start (the two first spotlights are seen at once)
      if (st.sayim && ilkTur && sar.perdeOn.visible) perdeKaldir();
      const ant = (e.anticipation || []).map((v, c) => (v ? c : -1)).filter(c => c >= 0);
      await tahta.don(tahtaDiz(e.board), { turbo: durum.turbo > 0 || durum.hizli, beklenti: ant.length && (durum.turbo !== 2 || st.sayim) ? { makaralar: ant, tut: id => id === 'S' || id === 'W' } : null });
      if (root.Ses) root.Ses.dur('anticipation', 0.08);
      M.birak(); M.bak(null); durum.heyecan = durum.bonus ? 1.4 : 1;
      // Fan Dance and Full Plumage: a WILD that lands stays (pinned, it does not spin again)
      if (st.bonus === 'dance' || st.bonus === 'plume') for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++)
        if (e.board[c * ROWS + r] === 'W' && !rozetler.has(anahtar(c, r)) && !(e.held || []).some(h => h[0] === c && h[1] === r)) yapistirW(c, r, 1);
      if (!sonraki || (sonraki.type !== 'win' && sonraki.type !== 'fan' && sonraki.type !== 'bow')) await bosSpin(sonraki, hooks);
    },
    // Fan Spread: the showgirl fans her tail open, flings her fan and the feathers fly from the tail's eyes onto the reels
    async fan(e, sonraki, hooks) {
      const tuyler = e.feathers || [], hz = hizK(), held = st.bonus === 'dance' || st.bonus === 'plume';
      SO.sayac.tuy += tuyler.length; SO.sayac.fan = (SO.sayac.fan || 0) + 1;
      tepki('fan'); ses('fan_open'); if (!st.bonus) ses('peacock_call', { vol: 0.8 });
      K.tutuluyor = true; await kuyrukAc(1, 0.4 * hz);
      const ara = tuyler.length > 5 ? 0.07 : 0.09;
      await Promise.all(tuyler.map((f, i) => S.wait(i * ara * hz).then(() => tuyAt(f, i, held, hz))));
      if (e.limelight) await limeSay(e.limelight.from, e.limelight.to);
      K.tutuluyor = false;
      if (!sonraki || sonraki.type !== 'win') { if (tuyler.length >= 3) tepki('sad'); if (!sonraki || sonraki.type !== 'fsTrigger') await bosSpin(sonraki, hooks); }
    },
    // Final Bow: the showgirl bows, her tail sweeps reels 2 and 3 into WILD feather reels, two more feathers fly
    async bow(e, sonraki, hooks) {
      const hz = hizK(); SO.sayac.bow = (SO.sayac.bow || 0) + 1;
      tepki('bow'); ses('bow_sweep'); K.tutuluyor = true; await kuyrukAc(1, 0.35 * hz);
      for (const [c, m] of e.cols) {
        await Promise.all([0, 1, 2, 3, 4].map(r => S.wait(r * 0.06 * hz).then(() => tuyAt([c, r, m], c * 5 + r, false, hz * 0.8, { sessiz: r > 0 }))));
        ses(m >= 5 ? 'mult_big' : 'mult_stamp', { semis: Math.min(8, m) });
      }
      await Promise.all((e.feathers || []).map((f, i) => S.wait(i * 0.1 * hz).then(() => tuyAt(f, i + 3, false, hz))));
      K.tutuluyor = false;
    },
    // line wins: the ribbons draw, the WILD multipliers (and the Limelight) fly onto the amount, which counts to the real win
    async win(e, sonraki, hooks) {
      const lines = e.lines.map(l => Object.assign({}, l, { cells: E.lineCells(l) }));
      const carpan = lines.filter(l => l.mult > 1), x = e.win / 100;
      const iyi = lines.reduce((a, l) => (l.win > a.win ? l : a), lines[0]), orta = etiketHucre(iyi);
      const tabanToplam = Math.min(E.WINCAP, st.toplam + (carpan.length ? e.pays : e.win));
      hooks.win({ total: tabanToplam });
      ses(x >= 5 ? 'win_big' : x >= 1 ? 'win_mid' : 'win_small', { tier: x >= 5 ? 2 : x >= 1 ? 1 : 0, semis: Math.min(lines.length - 1, 4) });
      const goster = lines.length > 12 ? lines.slice().sort((a, b) => b.win - a.win).slice(0, 12) : lines;
      bak(hucre(orta[0], orta[1]));
      const kzP = tahta.kazanc(goster.map(l => ({ hucreler: l.cells, tur: 'hat', renk: IZ[l.sym] || 0xffffff, etiket: l === iyi ? { metin: SO.para(carpan.length ? e.pays : e.win), c: orta[0], r: orta[1] } : null })), { turbo: durum.turbo > 0 });
      if (sonraki && sonraki.type === 'fsTrigger') { for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) tahta.karart(c, r, false); sondur(goster.map(l => l.cells), { tur: false, bekle: 0.9 }); }
      await kzP;
      if (carpan.length) await carpanSay(e, carpan, iyi, orta, hooks);
      else tepki(x >= 10 ? 'react_big' : 'react_small');
      if (!carpan.length && x < 10 && !st.bonus) ses('kiss', { vol: 0.7 });
      st.toplam = Math.min(E.WINCAP, st.toplam + e.win); hooks.win({ total: st.toplam });
      M.bak(null);
      if (!sonraki || (sonraki.type !== 'fsTrigger' && sonraki.type !== 'retrigger')) { hooks.spinEnd({ win: e.win, total: st.toplam }); sondur(goster.map(l => l.cells)); }
      if (st.slam) S.saat.slam(false);
    },
    async fsTrigger(e, sonraki, hooks) {
      st.bonus = e.kind; durum.tur = e.kind;
      if (root.Ses && root.Ses.isit) root.Ses.isit(['bonus_enter', 'bonus_intro', 'curtain_close', 'music:bonus']);
      sonGen++; tahta.kazancTemizle(true);
      ses('spot_on', { semis: 4 });
      if (st.ctx.mode === 'mystery') S.Efekt.renkKatmani().sifirla(0.3);
      const kume = tahta.kazanc({ hucreler: e.bonus, tur: 'kume', renk: 0xffd24a, izYap: () => null }), spot = new Set(e.bonus.map(([c, r]) => anahtar(c, r)));
      for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (!spot.has(anahtar(c, r))) tahta.karart(c, r, false, true);
      await kume;
      tepki('bonus'); durum.heyecan = 2; ses('giggle');
      if (st.ctx.mode === 'mystery') await S.wait(0.5 * hizK());
      // the velvet curtain closes over everything, the bonus look is set behind it, the game's own intro scene names the bonus
      ses('curtain_close');
      const h = perdeH = await S.Efekt.gecis.perde({ yon: 'yatay', doku: S.doku.al('perde_on'), tut: true, sure: 0.5 });
      ses('bonus_enter');
      for (const k of sayimEtiket) k && k.kaldir && k.kaldir(); sayimEtiket = [];
      tahta.kazancTemizle(true); rozetTemizle(true);
      bonusSahnesi(e.kind);
      await hooks.bonusStart({ kind: e.kind, spins: e.spins });
      perdeH = null; await h.ac(0.55); SO.sayac.gecis++; ses('curtain_open');
      muzik('bonus');
      if (e.kind === 'revue' || e.kind === 'plume') { limeYaz(e.limelight || 1); lime.kap.visible = true; }
      // Full Plumage: the curtain prize is written at once, one feather that stays lands on every reel
      if (e.kind === 'plume') {
        K.tutuluyor = true; await kuyrukAc(1, 0.35);
        await Promise.all((e.feathers || []).map((f, i) => S.wait(i * 0.1).then(() => tuyAt(f, i, true, 1))));
        K.tutuluyor = false;
        if (e.prize) { st.toplam = Math.min(E.WINCAP, st.toplam + e.prize); hooks.win({ total: st.toplam }); await odulDamga(e.prize); }
      }
      durum.heyecan = 1.4;
    },
    fsSpin(e, sonraki, hooks) { hooks.fsSpin({ left: e.left }); hooks.spinStart({ first: false, free: true }); },
    async retrigger(e, sonraki, hooks) {
      ses('retrigger', { tier: 1 }); tepki('react_big');
      await tahta.kazanc({ hucreler: e.bonus, tur: 'kume', renk: 0xffd24a, izYap: () => null });
      hooks.retrigger({ added: e.add, left: e.left });
      hooks.spinEnd({ total: st.toplam }); sondur([e.bonus]);
    },
    // Full Plumage floor: the bonus total is raised to the Mystery Curtain price (rule written in the game info)
    async floor(e, sonraki, hooks) { st.toplam = Math.min(E.WINCAP, st.toplam + (e.to - e.from)); hooks.win({ total: st.toplam }); ses('floor_topup'); await odulDamga(e.to - e.from); },
    wincap(e, sonraki, hooks) { st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); tepki('react_big', { oncelik: 9 }); S.Efekt.sarsinti(12, 0.5); },
    async fsEnd(e, sonraki, hooks) {
      if (st.gec) { S.saat.skip(false); tahta.kazancTemizle(true); if (st.sonTahta) tahta.koy(tahtaDiz(st.sonTahta.board)); }
      const kart = hooks.bonusEnd({ kind: st.bonus, win: e.win, total: st.toplam, skipped: st.gec, capped: st.tavan });
      await kart;
      await bonusCikis();
      st.bonus = null; st.gec = false; st.kartli = true;
    },
    async finalWin(e, sonraki, hooks) { const kart = hooks.final({ win: e.win }); if (st.kartli) await kart; else await kutla(e.win / 100, kart); },
  };
  async function bosSpin(sonraki, hooks) {
    if (!sonraki || sonraki.type !== 'fsTrigger') hooks.spinEnd({ win: 0, total: st.toplam });
    if (st.slam) S.saat.slam(false);
  }
  // a pinned WILD (Fan Dance / Full Plumage)
  function yapistirW(c, r, m) {
    const a = tahta.yapistir(c, r, 'W', { ort: true, giris: false }); rozetYaz(a, c, r, m, true); a.oyna('land'); return a;
  }
  /* one feather: leaves the eye of a tail feather (that feather shortens and grows back), flies in an arc to its cell, sticks:
     the cell becomes a WILD feather with its multiplier tag */
  async function tuyAt(f, i, held, hz, o) {
    o = o || {}; const PX = root.PIXI, [c, r, m] = f, j = (i * 4 + 1) % NT, T = K.tuy[j];
    T.kisa = 1; T.g.alpha = 1;
    const gz = tuyGozu(j), from = efektNokta(gz.x, gz.y), to = hucreEfekt(c, r), s = durum.s;
    const uc = spr('wild_tuy', 0.5, 0.6); uc.scale.set(0.24 * s); S.katman.efekt.addChild(uc); SO.sayac.ucan = (SO.sayac.ucan || 0) + 1;
    if (!o.sessiz) ses('feather_throw', { semis: (c + r) % 5, vol: 0.7 });
    const yuk = Math.max(60, Math.abs(to.x - from.x) * 0.35) * s, sure = 0.34 * hz;
    await S.tween(sure, e => { if (uc.destroyed) return; uc.position.set(from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e - Math.sin(Math.PI * e) * yuk); uc.rotation = (1 - e) * -2.4; uc.scale.set((0.24 + 0.2 * e) * s); }, S.ease.inOut);
    uc.destroy();
    // a flurry of feathers lands 70-90 ms apart: one stick sound per 140 ms at most (no restart storm), a gold feather always sounds
    const nu = performance.now(); if (!o.sessiz && (m >= 5 || nu - sonTuySes >= 140)) { if (m < 5) sonTuySes = nu; ses(m >= 5 ? 'gold_feather' : 'feather_stick', { semis: Math.min(6, m), vol: 0.9 }); }
    S.Efekt.patlat('isilti', to.x, to.y, { adet: m >= 5 ? 14 : 6, renk: m >= 5 ? [0xffd76a, 0xffffff] : [0x8ff7ff, 0xffffff] });
    let aktor;
    if (held) aktor = tahta.yapistir(c, r, 'W', { ort: true, giris: false });
    else aktor = await tahta.degistir(c, r, 'W', { anim: async ({ eskiKap, yeniKap }) => { yeniKap.scale.set(1.3); yeniKap.alpha = 0; await S.tween(0.12 * hz, e => { eskiKap.alpha = 1 - e; yeniKap.alpha = e; yeniKap.scale.set(1.3 - 0.3 * e); }, S.ease.out); } });
    rozetYaz(aktor, c, r, m, held);
    aktor.oyna('land');
  }
  // the label cell of a line: the nearest cell of the line that is not a WILD (its tag is there)
  function etiketHucre(l) {
    const o = Math.floor((l.cells.length - 1) / 2), b = st && st.sonTahta ? st.sonTahta.board : '';
    const sira = l.cells.map((h, i) => i).sort((a, c) => Math.abs(a - o) - Math.abs(c - o) || a - c);
    for (const i of sira) { const [c, r] = l.cells[i]; if (!rozetler.has(anahtar(c, r)) && b[c * ROWS + r] !== 'W') return l.cells[i]; }
    return l.cells[o];
  }
  // the multiplied lines: every tagged WILD on the best line sends its own x N to the amount; the Limelight sends its x N from
  // the lamp; the amount counts from the plain pays to the real win
  async function carpanSay(e, carpan, iyi, orta, hooks) {
    const s = durum.s, hedef = hucreEfekt(orta[0], orta[1]), l0 = iyi.mult > 1 ? iyi : carpan.reduce((a, l) => (l.mult > a.mult ? l : a), carpan[0]), buyuk = l0.mult >= 10;
    const wh = E.lineCells(l0).filter(([c, r]) => rozetler.has(anahtar(c, r))).map(([c, r]) => ({ c, r, mult: rozetler.get(anahtar(c, r)).mult }));
    for (const w of wh) { const z = rozetler.get(anahtar(w.c, w.r)); if (z) z.aktor.oyna('win'); }
    await S.wait(0.25 * hizK());
    const ucuslar = wh.map((a, i) => S.wait(i * 0.06 * hizK()).then(async () => {
      const uc = sayiYap(40 * s).kur('×' + a.mult);
      try { await S.Efekt.uc(hucreEfekt(a.c, a.r), hedef, { sprite: uc.view, sure: 0.34 * hizK(), olcekSon: 1.3, renk: 0x8ff7ff }); } finally { uc.yokEt(); }
    }));
    if (e.limelight > 1 && lime.kap.visible) ucuslar.push((async () => {
      const uc = sayiYap(44 * s).kur('×' + e.limelight), p = efektNokta(LIME.x, LIME.y);
      try { await S.Efekt.uc(p, hedef, { sprite: uc.view, sure: 0.4 * hizK(), olcekSon: 1.3, renk: 0xffe27a }); } finally { uc.yokEt(); }
    })());
    await Promise.all(ucuslar);
    ses(buyuk ? 'mult_big' : 'mult_stamp', { tier: buyuk ? 2 : 1 });
    tepki(buyuk ? 'react_big' : 'react_small');
    S.Efekt.patlat('kivilcim', hedef.x, hedef.y, { adet: buyuk ? 26 : 14, renk: [0xffffff, 0x8ff7ff, 0xffd24a] });
    S.Efekt.sokHalkasi(hedef.x, hedef.y, { yaricap: 90 * s * (buyuk ? 1.5 : 1), renk: 0x8ff7ff, sure: 0.4 });
    if (buyuk) S.Efekt.sarsinti(6, 0.3);
    if (tutarSayi) tutarSayi.yokEt();
    const n = tutarSayi = sayiYap(46 * s, { bicim: v => SO.para(Math.round(v)) }); n.kur(e.pays); n.view.position.set(hedef.x, hedef.y + 34 * s); S.katman.efekt.addChild(n.view);
    let son = -1; const ayna = S.every(() => { const v = Math.min(E.WINCAP, st.toplam + Math.round(n.deger || 0)); if (v !== son && hooks) { son = v; hooks.win({ total: v }); } }, { ambient: false });
    try { await n.say(e.pays, e.win, { sure: (buyuk ? 0.9 : 0.55) / (durum.turbo ? 2 : 1), ses: 'count_tick', sesAralik: 60 }); } finally { ayna(); }
    ses('count_end', { tier: buyuk ? 3 : 1 });
    S.wait(0.9).then(() => { if (tutarSayi === n) S.tween(0.25, k => { if (!n.view.destroyed) n.view.alpha = 1 - k; }).then(() => { if (tutarSayi === n) { n.yokEt(); tutarSayi = null; } }); });
  }
  // a painted "+N" award stamped over the board (Full Plumage curtain prize, the floor top-up)
  async function odulDamga(v) {
    const s = durum.s, p = efektNokta(BX, BY), n = sayiYap(70 * s).kur(SO.para(v)); n.view.position.set(p.x, p.y); S.katman.efekt.addChild(n.view);
    S.Efekt.isinlar(p.x, p.y, { yaricap: 300 * s, renk: 0xffd24a, alfa: 0.35, sure: 1.2 });
    S.Efekt.patlat('isilti', p.x, p.y, { adet: 22 });
    ses('mult_big', { tier: 2 }); tepki('react_big');
    await S.tween(0.3, e => { n.view.scale.set(0.3 + 0.7 * S.ease.back(e)); });
    await S.wait(0.8); await S.tween(0.25, e => { n.view.alpha = 1 - e; }); n.yokEt();
  }

  /* oynat(round, hooks, ctx): plays one round's events in order. round.events is the engine's book. */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [];
    st = { toplam: 0, ilk: true, bonus: null, tavan: false, gec: false, slam: false, kartli: false, sonTahta: null, ctx: ctx || {}, spot: 0, sayim: false };
    durum.mesgul = true; if (K.gosteri) { K.gosteri = false; K.tutuluyor = false; } SO.sayac.tur++; S.saat.skip(false); S.saat.slam(false); bosSure = 0;
    durum.ante = st.ctx.mode === 'ante';
    if (st.ctx.mode === 'mystery') { S.Efekt.gecis.renk(0x6a2bc0, { guc: 0.07, vinyet: 0.16, sure: 0.4 }); await perdeIndir(); }
    if (st.ctx.mode === 'bow') { const p = efektNokta(BX, BY); S.Efekt.isinlar(p.x, p.y, { yaricap: 520 * durum.s, renk: 0xffd24a, alfa: 0.3, sure: 1.4 }); }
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
      if (sar.perdeOn.visible) perdeKaldir();
      for (const k of sayimEtiket) k && k.kaldir && k.kaldir(); sayimEtiket = [];
      K.tutuluyor = false;
    }
  }
  // the Mystery Curtain: the closed velvet curtain drops over the board, the two spotlights on reels 1 and 2 shine through it
  async function perdeIndir() {
    const P = sar.perdeOn; P.visible = true; P.width = ACIK.w + 30; P.height = ACIK.h + 40; P.x = BX; ses('curtain_close');
    const y1 = ACIK.y + ACIK.h + 20, y0 = ACIK.y - 20;
    await S.tween(0.35 * hizK(), e => { P.y = y0 + (y1 - y0) * S.ease.out(e); });
    for (const c of [0, 1]) { const p = hucre(c, 2), q = efektNokta(p.x, ACIK.y + 30); S.Efekt.isinlar(q.x, q.y, { yaricap: 160 * durum.s, renk: 0xfff0b0, alfa: 0.4, sure: 1.0 }); }
    ses('spot_on'); await S.wait(0.35 * hizK());
  }
  function perdeKaldir() {
    const P = sar.perdeOn, y0 = P.y, y1 = ACIK.y - 40; ses('curtain_open');
    S.tween(0.45 * hizK(), e => { P.y = y0 + (y1 - y0) * S.ease.in(e); P.alpha = 1 - ar(e, 0.6, 1); }).then(() => { P.visible = false; P.alpha = 1; });
  }

  // =====================================================================================================================
  // 4. bonus looks and celebrations
  // =====================================================================================================================
  function bonusSahnesi(kind) {
    const T = BONUS_TON[kind] || BONUS_TON.dance; durum.bonus = true; durum.tur = kind;
    sar.plaka.tint = T.duvar; for (const f of sar.tuyler) f.s.alpha = 0.42;
    S.Efekt.renkKatmani().gec(T.renk, T.guc, 0.01); S.Efekt.renkKatmani().vinyet(T.vinyet, 0.01);
    K.hedef = kind === 'plume' ? 1 : kind === 'revue' ? 0.4 : 0;
    lime.kap.visible = false;
  }
  function tabanSahnesi() {
    durum.bonus = false; durum.tur = null; durum.heyecan = 1;
    sar.plaka.tint = 0xffffff; for (const f of sar.tuyler) f.s.alpha = 0.32;
    S.Efekt.renkKatmani().sifirla(0.01); K.hedef = 0; lime.kap.visible = false; limeYaz(1);
  }
  async function bonusCikis() {
    ses('curtain_close');
    const h = await S.Efekt.gecis.perde({ yon: 'yatay', doku: S.doku.al('perde_on'), tut: true, sure: 0.45 });
    sonGen++; tahta.yapiskanTemizle(); rozetTemizle(true); tahta.kazancTemizle(true); tabanSahnesi(); ses('bonus_exit');
    muzik('base');
    await h.ac(0.4); SO.sayac.gecis++;
    tepki('idle', { oncelik: 9 });
  }
  /* kutla(x, kart): while the shell's card is open the stage celebrates behind it: rays from the board, feathers rain, the tail
     fans open, the showgirl throws her arms up */
  async function kutla(x, kart) {
    if (!(x >= SO.esikler.big) || st.gec) { await kart; return; }
    SO.sayac.kutlama++;
    const s = durum.s, epic = x >= SO.esikler.epic || st.tavan, m = efektNokta(BX, BY);
    tepki('react_big', { oncelik: 9 }); durum.heyecan = 2.6; K.tutuluyor = true; kuyrukAc(1, 0.5);
    kutlama = { isin: S.Efekt.isinlar(m.x, m.y, { yaricap: 560 * s, renk: 0xffd24a, alfa: 0.38, katman: S.katman.sahne }),
      yagmur: S.Efekt.kazancYagmuru(x, { doku: S.doku.al('wild_tuy'), sure: 30 }) };
    S.Efekt.sarsinti(epic ? 9 : 5, 0.4);
    try { await kart; } finally { kutlaBitir(); }
  }
  function kutlaBitir() { const k = kutlama; kutlama = null; durum.heyecan = durum.bonus ? 1.4 : 1; K.tutuluyor = false; if (!k) return; if (k.yagmur && k.yagmur.durdur) k.yagmur.durdur(); if (k.isin) k.isin.kapat(0.4); }
  function kutlamaKademe(ad) {
    if (!kutlama || ad === 'bigwin_1') return;
    S.Efekt.sarsinti(ad === 'bigwin_max' ? 12 : 7, 0.35); tepki(ad === 'bigwin_2' ? 'react_big' : 'bonus', { oncelik: 9 });
  }

  // =====================================================================================================================
  // 5. the bonus intro scenes (oyun.bonusGiris; ui-core API.md §3): one full-screen moment per bonus, never the kit's card:
  //    a painted plate (art/gen/istem/giris_*), the painted name, FREE SPINS and the painted count, the showgirl puppet on her
  //    swing with her own tail, light, particles and a camera push. Fan Dance: the swing drops into the spotlight, the tail fans
  //    open and a burst of feathers flies out. Grand Revue: a follow-spot sweeps the stage and locks on her, the Limelight lamp
  //    bangs on over the name. Full Plumage: the house goes dark, one spot, the tail opens across the whole screen and six
  //    feathers shoot to the corners. The scene is a pure function of its time (poz): playing, skipping and the held last frame
  //    are the same code. It runs on the ambient clock (2.5-3 s).
  // =====================================================================================================================
  const GIRIS = {
    dance: { T: 2.5, ad: 'ad_dance', bg: 'dance', ton: 0x082a2a, isik: 0x8ff7ff, adAn: 1.15, sayAn: 1.5, maskX: 0.74, adX: 0.36 },
    revue: { T: 2.6, ad: 'ad_revue', bg: 'revue', ton: 0x2a1a04, isik: 0xffe08a, adAn: 1.3, sayAn: 1.65, maskX: 0.72, adX: 0.36 },
    plume: { T: 3.0, ad: 'ad_plume', bg: 'plume', ton: 0x12062a, isik: 0xd8b8ff, adAn: 1.6, sayAn: 1.95, maskX: 0.5, adX: 0.5 },
  };
  let G0 = null, girisYuk = null, perdeH = null;
  function girisYukle() {
    if (!girisYuk) girisYuk = S.doku.yukle({ taban: 'assets/art/giris/', dosyalar: ['dance', 'revue', 'plume', 'ad_dance', 'ad_revue', 'ad_plume', 'ad_lime', 'ad_toplam', 'free_spins'] })
      .catch(e => { console.warn('sahne-oyun: intro art missing', e); });
    return girisYuk;
  }
  function girisKur(kind) {
    const PX = root.PIXI, D = GIRIS[kind] || GIRIS.dance, Y = S.yerlesim, V = Y ? Y.gorunen : { x: 0, y: 0, w: 1280, h: 720 };
    const port = V.h > V.w * 1.05, cx = V.x + V.w / 2, cy = V.y + V.h / 2;
    const g = { kind, D, V, port, cx, cy, t: 0, isaret: new Set(), hazir: false };
    g.kap = new PX.Container(); g.kap.label = 'bonusGiris'; S.katman.ust.addChild(g.kap);
    g.kap.addChild(new PX.Graphics().rect(V.x - 60, V.y - 60, V.w + 120, V.h + 120).fill(D.ton));
    g.kam = new PX.Container(); g.kam.pivot.set(cx, cy); g.kam.position.set(cx, cy); g.kap.addChild(g.kam);
    const F = SO.serbest && SO.serbest.h > 0 ? SO.serbest : { y: V.y, h: V.h * 0.86 }; g.altY = Math.min(V.y + V.h, F.y + F.h);
    g.bg = spr(D.bg); const k = Math.max(V.w / 1536, V.h / 864) * 1.04; g.bgK = k; g.bg.scale.set(k); g.bg.position.set(cx, cy); g.kam.addChild(g.bg);
    g.arka = new PX.Container(); g.kam.addChild(g.arka);
    g.isik = yumusak(D.isik, 0); g.arka.addChild(g.isik);
    g.koni = new PX.Sprite(S.Efekt.doku('bant')); g.koni.anchor.set(0.5, 0); g.koni.blendMode = 'add'; g.koni.tint = D.isik; g.koni.alpha = 0; g.arka.addChild(g.koni);
    // the showgirl: a second puppet of the same definition with her own tail (code-drawn the same way), seated on her swing
    const h = g.h = (port ? 0.34 : 0.62) * V.h, mk = h / 1350;
    g.mk = mk; g.maskX = port ? cx + 0.12 * V.w : V.x + V.w * D.maskX; g.maskY = port ? V.y + 0.52 * V.h : V.y + 0.5 * V.h;
    g.sal = new PX.Container(); g.kam.addChild(g.sal);
    g.zin = new PX.Container(); g.sal.addChild(g.zin);
    g.kuy = new PX.Container(); g.sal.addChild(g.kuy);
    g.tuy = []; for (let i = 0; i < NT; i++) { const s = spr('m_kuyruk_tuy', 0.5, 0.97); g.kuy.addChild(s); g.tuy.push(s); }
    g.otur = spr('m_salincak', 389 / 778, 395 / 469); g.otur.scale.set(mk); g.sal.addChild(g.otur);
    g.P = S.Kukla.olustur(maskotTanimi, {}); g.P.boyut(maskotTanimi.size[0] * mk, maskotTanimi.size[1] * mk); g.sal.addChild(g.P.view);
    for (const dx of [-377, 377]) for (let y = -383 * mk; y > -V.h * 1.3; y -= 956 * mk * 0.98) { const s = spr('m_zincir', 0.5, 1); s.width = 55 * mk; s.height = 956 * mk; s.position.set(dx * mk, y); g.zin.addChild(s); }
    g.on = new PX.Container(); g.kam.addChild(g.on);
    g.parc = new PX.Container(); g.kam.addChild(g.parc);
    // painted name and count (not inside the camera: they stay sharp once landed)
    const adTex = S.doku.al(D.ad), adW = Math.min(port ? 0.9 * V.w : 0.52 * V.w, 720);
    g.ad = new PX.Sprite(adTex); g.ad.anchor.set(0.5); g.adS = adW / adTex.width; g.ad.scale.set(g.adS); g.ad.alpha = 0;
    g.adPos = port ? { x: cx, y: V.y + 0.12 * V.h } : kind === 'plume' ? { x: cx, y: V.y + 0.17 * V.h } : { x: V.x + V.w * D.adX, y: V.y + 0.26 * V.h };
    g.ad.position.set(g.adPos.x, g.adPos.y); g.kap.addChild(g.ad);
    g.say = new PX.Container(); g.rak = new PX.Container(); g.say.addChild(g.rak);
    g.fs = spr('free_spins', 0.5, 0); g.say.addChild(g.fs);
    const rakH = port ? 0.075 * V.h : 0.14 * V.h; g.rakH = rakH; g.fs.scale.set(rakH * 0.5 / g.fs.texture.height); g.fs.y = rakH * 0.5;
    g.sayPos = port ? { x: cx, y: g.adPos.y + adTex.height * g.adS * 0.5 + rakH * 0.7 } : kind === 'plume' ? { x: cx, y: V.y + 0.72 * V.h } : { x: g.adPos.x, y: g.adPos.y + adTex.height * g.adS * 0.5 + rakH * 0.75 };
    if (kind === 'plume' && !port) g.sayPos.y = Math.min(g.sayPos.y, g.altY - rakH * 1.4);
    g.say.position.set(g.sayPos.x, g.sayPos.y); g.say.alpha = 0; g.kap.addChild(g.say);
    g.deger = null; g.pop = 0;
    if (kind === 'revue') { g.lamba = spr('lamba'); g.lamba.scale.set(0.5 * V.h / 720); g.lamba.alpha = 0; g.kap.addChild(g.lamba); }
    return g;
  }
  function rakamYaz(g, v) {
    if (!RAKAM || g.deger === v) return; g.deger = v; g.pop = 1;
    for (const c of g.rak.children.slice()) c.destroy();
    const n = sayiYap(g.rakH).kur(String(v)); n.view.y = -g.rakH * 0.05; g.rak.addChild(n.view);
  }
  // the pose of the scene at time t (s); one-shot events fire once when t passes their mark (not when skipped)
  function poz(g, t) {
    const D = g.D, T = D.T, V = g.V, sin = Math.sin, son = t >= T, mk = g.mk;
    const bir = (ad, at, fn) => { if (t >= at && !g.isaret.has(ad)) { g.isaret.add(ad); if (!g.sessiz) fn(); } };
    g.kap.alpha = ar(t, 0, 0.22);
    const it = S.ease.out(ar(t, 0, T)); g.kam.scale.set(1 + 0.06 * it); g.kam.position.set(g.cx + (0.5 - D.maskX) * 30 * it, g.cy + 8 * it);
    // the swing drops in from above and rocks; the tail opens (plume: to full screen)
    const in_ = S.ease.back(ar(t, 0.1, 0.7)), sway = sin(t * 1.6) * 0.035 * (1 - 0.5 * ar(t, 0, T));
    g.sal.position.set(g.maskX, g.maskY - (1 - in_) * V.h * 0.9); g.sal.rotation = sway;
    const acK = g.kind === 'plume' ? S.ease.out(ar(t, 0.6, 1.5)) : S.ease.out(ar(t, 0.55, 1.0)), buyuk = g.kind === 'plume' ? 1 + 1.6 * acK : 1.25;
    const kok = g.P.nokta('govde', 40, -40) || { x: 0, y: 0 };
    for (let i = 0; i < NT; i++) { const s = g.tuy[i], hedefA = g.kind === 'plume' ? -80 + i * (160 / (NT - 1)) : ACIK_A(i);
      const aci = KAPALI(i) + (hedefA - KAPALI(i)) * acK + sin(t * 2 + i) * 2;
      s.position.set(kok.x, kok.y); s.rotation = aci * Math.PI / 180; s.scale.set(TK / MK * mk * buyuk * 0.95, TK / MK * mk * buyuk); }
    if (g.kind === 'dance') {
      g.isik.position.set(g.maskX, g.maskY); g.isik.width = g.h * 1.6; g.isik.height = g.h * 1.5; g.isik.alpha = 0.45 * ar(t, 0.1, 0.5);
      g.bg.tint = mixRenk(0x406060, 0xffffff, S.ease.out(ar(t, 0, 0.6)));
      bir('in', 0.6, () => { ses('fan_open'); g.P.tepki('fan'); });
      bir('tuy', 0.95, () => { ses('feather_throw', { semis: 3 }); S.Efekt.patlat('tema', g.maskX, g.maskY - g.h * 0.3, { adet: 18, doku: S.doku.al('wild_tuy'), olcek: [0.12, 0.22], hiz: [360, 760], yon: -110, yayilim: 140, yercekimi: 700, katman: g.parc, ambient: true }); });
      bir('ad', D.adAn, () => { ses('mult_stamp', { semis: 2 }); S.Efekt.patlat('isilti', g.adPos.x, g.adPos.y, { adet: 16, alan: [g.ad.width * 0.8, g.ad.height * 0.5], katman: g.kap, ambient: true }); g.P.tepki('react_big'); });
    } else if (g.kind === 'revue') {
      // a follow-spot sweeps across the stage and locks on her, the Limelight lamp bangs on over the name
      const sw = S.ease.inOut(ar(t, 0.2, 1.0)), hx = V.x + V.w * (0.1 + (D.maskX - 0.1) * sw);
      g.koni.position.set(V.x + V.w * 0.5, V.y - 20); g.koni.rotation = Math.atan2(V.x + V.w * 0.5 - hx, g.maskY - V.y) ; g.koni.width = V.w * 0.2; g.koni.height = V.h * 1.3; g.koni.alpha = 0.32 * ar(t, 0.1, 0.3);
      g.isik.position.set(hx, g.maskY); g.isik.width = g.h * 1.4; g.isik.height = g.h * 1.3; g.isik.alpha = 0.55 * ar(t, 0.2, 0.4);
      g.bg.tint = mixRenk(0x504030, 0xffffff, S.ease.out(ar(t, 0.9, 1.2)));
      if (g.lamba) { g.lamba.position.set(g.adPos.x - g.ad.width * 0.62, g.adPos.y); g.lamba.alpha = ar(t, D.adAn - 0.2, D.adAn); g.lamba.rotation = -0.3 + 0.3 * S.ease.back(ar(t, D.adAn - 0.2, D.adAn + 0.2)); }
      bir('kilit', 1.0, () => { ses('spot_on', { semis: 2 }); g.P.tepki('react_big'); S.Efekt.sokHalkasi(g.maskX, g.maskY, { yaricap: g.h * 0.7, renk: 0xffe08a, sure: 0.45, katman: g.parc }); });
      bir('ad', D.adAn, () => { ses('mult_big', { tier: 1 }); S.Efekt.patlat('isilti', g.adPos.x, g.adPos.y, { adet: 18, alan: [g.ad.width * 0.8, g.ad.height * 0.5], renk: [0xffe48a, 0xffffff], katman: g.kap, ambient: true }); });
    } else {
      // the house goes dark, one spot from above, the tail opens across the screen, six feathers shoot out
      g.bg.tint = mixRenk(0x201030, 0xffffff, S.ease.out(ar(t, 1.4, 2.0)) * 0.85 + 0.15 * ar(t, 0, 0.3));
      g.isik.position.set(g.maskX, g.maskY - g.h * 0.2); g.isik.width = g.h * (1.4 + 1.6 * acK); g.isik.height = g.h * (1.3 + 1.2 * acK); g.isik.alpha = 0.5 * ar(t, 0.2, 0.5);
      bir('ac', 0.6, () => { ses('fan_open', { semis: -3 }); ses('peacock_call'); g.P.tepki('bonus'); });
      bir('tuy', 1.4, () => { ses('gold_feather'); for (let i = 0; i < 6; i++) S.Efekt.patlat('tema', g.maskX, g.maskY - g.h * 0.2, { adet: 1, doku: S.doku.al('wild_tuy'), olcek: [0.3, 0.36], hiz: [900, 1100], yon: -165 + i * 30, yayilim: 6, yercekimi: 120, katman: g.parc, ambient: true }); S.Efekt.sarsinti(8, 0.35, { hedef: g.kam }); });
      bir('ad', D.adAn, () => { ses('mult_big', { tier: 2 }); S.Efekt.patlat('isilti', g.adPos.x, g.adPos.y, { adet: 24, alan: [g.ad.width * 0.8, g.ad.height * 0.5], renk: [0xd8b8ff, 0xffffff], katman: g.kap, ambient: true }); });
    }
    const ak = ar(t, D.adAn - 0.05, D.adAn + 0.45), ae = S.ease.back(ak);
    g.ad.scale.set(g.adS * (g.kind === 'revue' ? 0.2 + 0.8 * ae : 1.6 - 0.6 * S.ease.out(ak))); g.ad.rotation = g.kind === 'dance' ? (1 - ak) * -0.2 : 0;
    g.ad.position.set(g.adPos.x, g.adPos.y + (g.kind === 'dance' ? (1 - ae) * -80 : 0)); g.ad.alpha = Math.min(1, ak * 4);
    if (son) g.ad.y = g.adPos.y + sin((t - T) * 1.6) * 3;
    const sk = S.ease.back(ar(t, D.sayAn, D.sayAn + 0.35)); g.say.alpha = Math.min(1, ar(t, D.sayAn, D.sayAn + 0.12)); g.say.scale.set(0.6 + 0.4 * sk);
    g.pop = Math.max(0, g.pop - 0.12); g.rak.scale.set(1 + 0.22 * g.pop);
    if (son && !g.hazir) { g.hazir = true; SO.sayac.giris = (SO.sayac.giris || 0) + 1; }
  }
  let girisCoz = null;
  function girisTik(dt) {
    const g = G0; if (!g || g.bitti) return;
    g.t += dt / 1000;
    if (g.toplam) { toplamPoz(g, g.t); if (g.t >= 0.9 && girisCoz) { const c = girisCoz; girisCoz = null; c(); } return; }
    poz(g, g.t); if (g.sayKontrol) g.sayKontrol();
    if (g.t >= g.D.T && girisCoz && (g.sayildi || g.atlandi)) { const c = girisCoz; girisCoz = null; c(); }
  }
  async function bonusGiris(ctx) {
    ctx = ctx || {}; await girisYukle();
    if (G0) girisSil();
    const kind = GIRIS[ctx.kind] ? ctx.kind : 'dance', g = G0 = girisKur(kind);
    SO.sayac.girisTur = Object.assign(SO.sayac.girisTur || {}, { [kind]: ((SO.sayac.girisTur || {})[kind] || 0) + 1 });
    SO.giris = { kind, ad: g.D.ad, spins: ctx.spins }; ses('bonus_intro', { semis: kind === 'plume' ? -2 : kind === 'revue' ? 2 : 0 });
    const n = ctx.spins || 0, say = () => {
      if (g.sayBasladi) return; g.sayBasladi = true;
      Promise.resolve(ctx.say ? ctx.say((v, done) => { if (g.atlandi && !done) return; rakamYaz(g, done ? n : v); if (!done && !g.atlandi) ses('count_tick', { vol: 0.5, semis: Math.min(8, v) }); }) : null).then(() => { g.sayildi = true; rakamYaz(g, n); });
    };
    rakamYaz(g, 1);
    if (ctx.hizli) { g.sessiz = true; g.t = g.D.T; rakamYaz(g, n); g.sayildi = true; say(); poz(g, g.t); return; }
    ctx.atla && ctx.atla(() => { if (g.bitti) return; g.atlandi = true; g.sessiz = true; g.t = Math.max(g.t, g.D.T); rakamYaz(g, n); say(); poz(g, g.t); g.sessiz = false; });
    return new Promise(res => { girisCoz = res; g.sayKontrol = () => { if (g.t >= g.D.sayAn) say(); }; });
  }
  async function bonusGirisBitti(o) {
    const g = G0; o = o || {};
    if (g && !o.hizli) { const k0 = g.kam.scale.x; await S.tween(0.4, e => { if (g.bitti) return; g.kap.alpha = 1 - e; g.kam.scale.set(k0 + 0.18 * e); }, S.ease.in, { ambient: true }); }
    girisSil();
    if (perdeH) { const h = perdeH; perdeH = null; await h.ac(o.hizli ? 0.01 : 0.55); }
  }
  /* the bonus total is the game's own scene: the bonus's intro plate held on its last frame, the showgirl at the side, the painted
     TOTAL WIN; the kit writes and counts the amount on the line we give it (ctx.yer) over a soft dark band. */
  async function sayimSahnesi(tur, ctx) {
    ctx = ctx || {}; if (tur !== 'bonustotal') return;
    await girisYukle(); if (G0) girisSil();
    const kind = GIRIS[ctx.kind] ? ctx.kind : 'dance', g = G0 = girisKur(kind), V = g.V, PX = root.PIXI;
    g.toplam = true; g.sessiz = true; g.capped = !!ctx.capped; SO.sayac.toplamSahne = (SO.sayac.toplamSahne || 0) + 1;
    SO.toplamSahne = { kind, capped: g.capped };
    g.maskX = g.port ? g.cx + 0.2 * V.w : V.x + V.w * 0.8; g.maskY = g.port ? V.y + 0.6 * V.h : V.y + 0.52 * V.h;
    const tex = S.doku.al('ad_toplam'), adW = Math.min(g.port ? 0.7 * V.w : 0.36 * V.w, 520);
    g.ad.texture = tex; g.adS = adW / tex.width; g.adPos = { x: g.port ? g.cx : V.x + V.w * 0.42, y: V.y + (g.port ? 0.12 : 0.2) * V.h };
    g.ad.visible = !g.capped; g.say.visible = false;
    const yer = g.port ? 0.3 : 0.48; g.yer = yer; if (ctx.yer) ctx.yer(yer);
    g.bant = yumusak(0x000000, 0); g.bant.blendMode = 'normal'; g.bant.width = g.port ? V.w * 1.3 : V.w * 0.66; g.bant.height = V.h * (g.port ? 0.2 : 0.24); g.bant.position.set(g.port ? g.cx : V.x + V.w * 0.42, V.y + yer * V.h); g.kap.addChildAt(g.bant, 2);
    if (g.capped) g.isinlar = S.Efekt.isinlar(g.maskX, g.maskY, { yaricap: g.h * 1.1, renk: 0xffd24a, alfa: 0.4, katman: g.arka, ambient: true });
    g.pop1 = -9;
    ctx.sayim && ctx.sayim((v, bitti) => { if (bitti && g.pop1 < 0 && !g.bitti) { g.pop1 = g.t; ses('mult_stamp', { semis: 4 }); S.Efekt.patlat('isilti', g.bant.x, g.bant.y, { adet: 20, alan: [V.w * 0.3, V.h * 0.08], renk: [0xffe48a, 0xffffff], katman: g.parc, ambient: true }); g.P.tepki('react_big'); } });
    toplamPoz(g, 0);
    if (ctx.hizli) { g.t = 0.9; toplamPoz(g, g.t); return; }
    ctx.atla && ctx.atla(() => { if (g.bitti) return; g.t = Math.max(g.t, 0.9); toplamPoz(g, g.t); });
    g.P.tepki('bow'); ses('giggle');
    S.Efekt.patlat('tema', g.maskX, V.y + V.h * 0.05, { adet: 18, doku: S.doku.al('wild_tuy'), olcek: [0.12, 0.2], hiz: [120, 360], yon: 90, yayilim: 160, yercekimi: 420, katman: g.parc, ambient: true });
    return new Promise(res => { girisCoz = res; });
  }
  function toplamPoz(g, tt) {
    poz(g, g.D.T + 0.6 + tt);
    const gel = S.ease.back(ar(tt, 0.1, 0.55));
    g.kap.alpha = ar(tt, 0, 0.3); g.say.alpha = 0; g.bant.alpha = 0.45 * ar(tt, 0.1, 0.5);
    g.ad.position.set(g.adPos.x, g.adPos.y + Math.sin(tt * 1.6) * 3); g.ad.rotation = 0; g.ad.scale.set(g.adS * (0.3 + 0.7 * gel)); g.ad.alpha = ar(tt, 0.1, 0.25);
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
  function antSifir() { if (antKes) clearTimeout(antKes); antKes = null; antH = null; }
  function slam() { antSifir(); if (root.Ses) root.Ses.dur('anticipation', 0.08); if (!st || st.slam) return; st.slam = true; tahta.slam(); S.saat.slam(true); }
  function skip() { antSifir(); if (root.Ses) root.Ses.dur('anticipation', 0.08); if (!st || !st.bonus) return; st.gec = true; tahta.slam(); S.saat.skip(true); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; tahta.turbo = durum.turbo > 0 || durum.hizli; S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 1.8 : durum.turbo === 1 ? 1.25 : 1)); }
  function bosta(d) { if (M && d === 'bosta' && /anticipate/.test(M.durum || '')) M.birak(); }
  // 12 s without a round: she fans herself and looks around
  // idle: the first tail show 6 s after the game is ready (Fan Spread is seen in the first 30 s even with no feather spin, chef
  // note 4), then every 12 s a preen and a tail show take turns
  let bosSira = 0;
  function bostaSay(dt) {
    if (!M) return; if (durum.mesgul) { bosSure = 0; return; } bosSure += dt;
    if (bosSure > (bosSira === 0 ? 6000 : 12000)) { bosSure = 0; if (bosSira++ % 2 === 0) kuyrukGosteri(); else M.oyna('preen'); }
  }
  async function kuyrukGosteri() {
    if (K.tutuluyor || durum.mesgul || durum.bonus) return;
    SO.sayac.gosteri = (SO.sayac.gosteri || 0) + 1; K.tutuluyor = true; K.gosteri = true;
    tepki('fan'); ses('fan_open', { vol: 0.45 });
    await kuyrukAc(1, 0.55); await S.wait(1.8);
    if (K.gosteri) { K.gosteri = false; if (!durum.mesgul) K.tutuluyor = false; }
  }
  // a tap on the showgirl: a wink and a kiss
  function maskotDokunus() {
    root.addEventListener && root.addEventListener('pointerdown', ev => {
      if (!M || !blok || durum.mesgul) return; const cv = S.app && S.app.canvas; if (!cv) return; const r = cv.getBoundingClientRect();
      const g = sar.salincak.toLocal({ x: ev.clientX - r.left, y: ev.clientY - r.top });
      if (Math.hypot(g.x - M.view.x, g.y - (M.view.y - 120)) < 110) { tepki('react_small'); ses('kiss', { vol: 0.6 }); bosSure = 0; }
    }, { passive: true });
  }
  // the stage's sound filter (Sahne.sfx is bound here by oyun.js): the board's generic names mapped or swallowed, symbol win
  // sounds once per kind per spin, the clips' fields turned into engine options
  const YUT = new Set(['win', 'drop_out', 'drop_land', 'pop', 'transform']);
  const ALAN = ['vol', 'semis', 'rate', 'pan', 'delay', 'dur', 'tier', 'step', 'body', 'send'];
  function sesSuz(ad, op) {
    const Ses = root.Ses; op = op || {};
    if (YUT.has(ad)) return null;
    if (/^(land_|spot_land|feather_stick)/.test(ad) && !op._oyun) return null;
    const o = {}; for (const k of ALAN) if (op[k] != null) o[k] = op[k];
    switch (ad) {
      // the roll runs on from reel to reel (one loop, a touch faster each reel); it is cut, with the cymbal hit, only after the last
      // slowed reel: the board reports 'anticipation_end' and, a moment later, 'anticipation' again when the next reel slows too
      case 'anticipation': SO.sesGunluk.push(ad);
        if (antKes) { clearTimeout(antKes); antKes = null; if (antH && antH.set) antH.set({ rate: 1 + 0.06 * Math.min(4, antSay++) }, 0.25); return antH; }
        antH = Ses ? Ses.dongu('anticipation', { rate: antSay++ ? 1.08 : 1 }) : null; return antH;
      case 'anticipation_end':
        if (antKes) clearTimeout(antKes);
        antKes = setTimeout(() => { antKes = null; antH = null; if (Ses) { Ses.dur('anticipation', 0.08); SO.sesGunluk.push(ad); Ses.cal('anticipation_end', o); } }, 40);
        return null;
      case 'reel_stop': { const r = op.reel | 0; o.pan = (r - 2.5) * 0.22; o.semis = r * 0.4; break; }
      case 'sym_coupe': case 'sym_glove': case 'sym_necklace': case 'sym_mic': case 'spot_on': if (!op._oyun) { if (spinSes.has(ad)) return null; spinSes.add(ad); o.delay = 0.05; } break;
    }
    SO.sesGunluk.push(ad); if (SO.sesGunluk.length > 600) SO.sesGunluk.shift();
    return Ses ? Ses.cal(ad, o) : null;
  }

  Object.assign(SO, { bonusGiris, bonusGirisBitti, sayimSahnesi, sayimSahnesiBitti, yukle, yerlestir, oynat, slam, skip, hiz, bosta, kutu, tahtaKutu, OLAY, SEMBOLLER, sesSuz, kutlamaKademe, tepki, kuyrukAc });
  Object.defineProperties(SO, { tahta: { get: () => tahta }, maskot: { get: () => M }, durum: { get: () => durum }, st: { get: () => st }, rozetler: { get: () => rozetler }, sahneGiris: { get: () => G0 },
    kuyruk: { get: () => K }, lime: { get: () => lime }, dekor: { get: () => ({ sar, blok, arka }) } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
