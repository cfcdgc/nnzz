/* sahne-oyun.js — Eye Owe You: everything the player sees under the bar, built on the shared stage core (game/sahne/, a copy
   of kits/sahne) and the animation definitions in game/anim/ (written by the animation agent; this file only binds them).
     1. SahneOyun.yukle()      textures + definitions, the back scene (wall, counter, props, life), the showcase block
                               (mascot behind, board, frame, nose and fingers in front, loupe arm on top)
     2. SahneOyun.yerlestir()  fits the block into the free area the shell reports; landscape keeps the K4 layout, portrait
                               re-places the props around a larger showcase
     3. SahneOyun.oynat()      the event player: one handler per book event (math/EVENTS.md), in the engine's order
     4. transitions and celebrations: the shutter (bonus in / out), the three bonus looks, Mystery, big wins
   The stage never touches the bar, the balance or a card: it calls the hooks the shell hands to playRound (ui-core API.md §3).
   It never formats money itself: SahneOyun.para is set by oyun.js (the shell's formatter, sub-cent amounts in full).       */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const E = root.EyeOweEngine || root.Motor;
  const COLS = 5, ROWS = 4, CELL = 114;
  const IC = [355, 146, 925, 602], BX = 640, BY = 374;                 // cell area and board centre (design px, K4 layout)
  const CER = [327.5, 109, 624, 517.5];                                  // painted frame: x, y, w, h
  const KUTU = { land: { x: 327.5, y: 0, w: 624, h: 626.5 }, port: { x: 327.5, y: -40, w: 624, h: 666.5 } };   // what must fit
  const DUVAR = 0x7043bf, TEZGAH_ALT = 0x5e2b14, ZEMIN = 0x16112a;
  const REG = E.REG, idOf = ch => (ch === 'S' ? 'S' : ch === 'W' ? 'W' : REG[+ch - 1]);
  const tahtaDiz = b => Array.from({ length: COLS }, (_, c) => Array.from({ length: ROWS }, (_, r) => idOf(b[c * ROWS + r])));
  const SEMBOLLER = REG.concat(['W', 'S', 'X1', 'X2']);
  const SAHNE_K = ['lamba', 'neon', 'pervane', 'logo', 'kasa', 'yazarkasa', 'fis_mili'];
  const DEGER = { W: 10, H1: 9, H2: 8, H3: 7, H4: 6, L5: 5, L4: 4, L3: 3, L2: 2, L1: 1 };
  const INIS = { W: 'land_wild', H1: 'land_ring', H2: 'land_tooth', H3: 'land_eye', H4: 'land_cash' };
  const IZ = { L1: 0x16c2b0, L2: 0xff4fa3, L3: 0x9b5cff, L4: 0x2f7bff, L5: 0xf0353f, H4: 0x46b83d, H3: 0xffe7b0, H2: 0xffc21a, H1: 0x7fe9ff, W: 0xc8ff2e };
  // prop centres in the K4 layout (art/parcalar.json): portrait re-places them around these points
  const MERKEZ = { logo: [139, 140], lamba: [1037, 50], pervane: [1037, 50], neon: [1198, 105], yazarkasa: [132, 505], kasa: [1171, 509], fis_mili: [278, 552], defter: [139, 104], kasa_acik: [1148, 508] };
  const BONUS_TON = { iou: { duvar: 0x8c7bd8, tezgah: 0x9a8ad0, renk: 0x5a3cff, guc: 0.16 }, tag: { duvar: 0xffe9b0, tezgah: 0xffe9b0, renk: 0xffb02e, guc: 0.1 },
    paid: { duvar: 0xffb08a, tezgah: 0xffc0a0, renk: 0xc8102e, guc: 0.2 } };
  // every sound the stage itself may ask for (tools/ses-adlar.js checks each against the manifests; clip names are read from game/anim)
  const SESLER = ['spin_start', 'reel_stop', 'anticipation', 'anticipation_end', 'land_letter', 'land_cash', 'land_eye', 'land_tooth', 'land_ring', 'land_wild',
    'scatter_land_1', 'scatter_land_2', 'scatter_land_3', 'win_small', 'win_mid', 'win_big', 'tag_big', 'mult_snap', 'mult_stamp_1', 'mult_stamp_2', 'mult_stamp_3',
    'mult_stamp_4', 'mult_stamp_5', 'count_tick', 'count_end', 'iou_stick', 'iou_pay', 'tag_stick', 'ledger_tick', 'shutter_down', 'shutter_up', 'padlock',
    'sig_iou', 'sig_tag', 'sig_paid', 'bonus_exit', 'retrigger', 'mystery_flip', 'mystery_reveal', 'ogre_gasp', 'ogre_poke', 'music:base', 'music:bonus', 'music:gizli', 'amb_shop', 'amb_rain'];
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));

  const SO = { hazir: false, para: v => String(v), esikler: { big: 20, mega: 50, epic: 150 }, sayac: { tur: 0, olay: {}, kutlama: 0, gecis: 0, fx: 0 }, sesGunluk: [], muzikGunluk: [], SESLER, klipSay: {}, tepkiSay: {} };
  let tahta = null, M = null, blok = null, arka = null, kk = {}, sar = {}, bolge = null, RAKAM = null, LUP_KADEME = [];
  let durum = { bonus: false, tur: null, turbo: 0, hizli: false, mesgul: false, port: false, s: 1 }, st = null, kutlama = null;
  const etiketler = new Map();                                            // Tag Sale: 'c,r' -> { aktor, sayi, deger }
  let fisYigin = null, iouSayi = null, defterSayi = null, lupSayi = null, tutarSayi = null, sleeve = null, buyutec = null;
  let bosSure = 0, spinSes = new Set(), antSay = 0;
  const efektNokta = (c, r) => S.katman.efekt.toLocal(blok.toGlobal(hucreBlok(c, r)));
  const hucreBlok = (c, r) => { const p = tahta.cellCenter(c, r); return { x: BX + p.x, y: BY + p.y }; };
  const blokEfekt = p => S.katman.efekt.toLocal(blok.toGlobal(p));
  const kuklaEfekt = (k, ad, lx, ly) => { const p = k.nokta(ad, lx || 0, ly || 0); return p ? S.katman.efekt.toLocal(k.view.toGlobal(p)) : null; };
  const anahtar = (c, r) => c + ',' + r;
  const sesKademe = v => (v <= 3 ? 0 : v <= 10 ? 1 : v <= 50 ? 2 : v <= 100 ? 3 : 4);
  const damga = m => (m <= 3 ? 1 : m <= 10 ? 2 : m <= 50 ? 3 : m <= 100 ? 4 : 5);
  const lupKademe = v => { let k = LUP_KADEME[0]; for (const x of LUP_KADEME) if (v >= x.en_az) k = x; return k; };
  const renk = h => (typeof h === 'number' ? h : parseInt(String(h).replace('#', ''), 16));
  const ses = (ad, o) => S.sfx(ad, Object.assign({ _oyun: true }, o));
  const muzik = (ad, ortam) => { SO.muzikGunluk.push(ad); if (SO.muzikGunluk.length > 50) SO.muzikGunluk.shift(); if (root.Ses) { root.Ses.muzik(ad); if (ortam) root.Ses.ortam(ortam); } };

  // =====================================================================================================================
  // 1. loading and building
  // =====================================================================================================================
  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    const PX = root.PIXI;
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: '#1a1030' });
    S.saat.setSpeed(HIZ);
    ilerleme(0.1);
    SO.dokular = await S.doku.yukle({ taban: 'assets/art/', atlaslar: ['symbols', 'sympart', 'maskot', 'fx'],
      dosyalar: ['sahne/bg_duvar', 'sahne/bg_tezgah', 'sahne/cerceve_yatay', 'sahne/demir', 'sahne/kasa_acik', 'sahne/kasa_kapali', 'sahne/neon', 'sahne/lamba', 'sahne/pervane',
        'sahne/yazarkasa', 'sahne/fis_mili', 'sahne/bayraklar', 'sahne/defter', 'sahne/kepenk', 'sahne/kilit', 'ui/logo'] });
    ilerleme(0.45);
    RAKAM = await rakamKur();
    const oku = async yol => { const r = await fetch(yol); if (!r.ok) throw new Error('not found: ' + yol); return r.json(); };
    const tanim = await Promise.all(SEMBOLLER.map(id => oku('anim/semboller/' + id + '.json')));
    SEMBOLLER.forEach((id, i) => S.Sembol.tanimla(id, tanim[i]));
    const D = { maskot: await oku('anim/maskot.json'), on: await oku('anim/maskot_on.json'), lup: await oku('anim/maskot_lup.json') };
    const DS = {}; await Promise.all(SAHNE_K.map(async n => { DS[n] = await oku('anim/sahne/' + n + '.json'); }));
    LUP_KADEME = D.lup.kademeler || [];
    ilerleme(0.75);
    arka = new PX.Container(); arka.label = 'arka'; S.katman.arka.addChild(arka);
    blok = new PX.Container(); blok.label = 'blok'; S.katman.tahta.addChild(blok);
    arkaKur(DS); blokKur(D); yasamKur();
    S.dinle('fit', diz); diz();
    S.every(dt => { senkron(); bostaSay(dt); });
    gozDokunus(o.host);
    S.test.kaydet('oyun', () => ({ bonus: durum.bonus, tur: durum.tur, turbo: durum.turbo, mesgul: durum.mesgul, port: durum.port, sayac: SO.sayac,
      maskot: M ? M.arka.durum : null, lup: M ? M.lup.durum : null, etiket: etiketler.size, kutlama: !!kutlama, kutu: kutu(), tahtaKutu: tahtaKutu() }));
    ilerleme(1); SO.hazir = true;
  }

  // the BunsGame painted digits (kit atlas game/ui/gorunum/boya/rakam.*) as textures for Sahne.Efekt.sayi; never a system font
  async function rakamKur() {
    const PX = root.PIXI;
    try {
      const meta = await (await fetch('ui/gorunum/boya/rakam.json')).json(), base = await PX.Assets.load('ui/gorunum/boya/rakam.webp'), map = {};
      for (const [ch, g] of Object.entries(meta.glyphs)) if (g.w) map[ch] = new PX.Texture({ source: base.source, frame: new PX.Rectangle(g.x, g.y, g.w, meta.line) });
      map.x = map['×']; return map;
    } catch (e) { console.warn('sahne-oyun: painted digits missing', e); return null; }
  }
  const sayiYap = (h, o) => S.Efekt.sayi(RAKAM, Object.assign({ yukseklik: h, aralik: -0.17 }, o));
  function sayimDamga(n, k) {
    const PX = root.PIXI, kap = new PX.Container(), r = k.cw * 0.21;
    kap.addChild(new PX.Graphics().circle(0, 0, r).fill(0xfff1d0).stroke({ width: Math.max(3, r * 0.16), color: 0x17131c }));
    kap.addChild(sayiYap(Math.round(r * 1.45)).kur(n).view);
    kap.position.set(k.cw * 0.3, -k.ch * 0.27); return kap;
  }

  // ---- the back scene: wall + counter in the K4 layout, mirrored copies and flat fills reach any window shape; props are
  //      the animation agent's scene puppets (each in its own wrapper so portrait can move it)
  function arkaKur(DS) {
    const PX = root.PIXI, A = arka;
    sar.dolgu = new PX.Graphics(); A.addChild(sar.dolgu);
    sar.duvar = new PX.Container(); A.addChild(sar.duvar);
    for (const dx of [-1, 0, 1]) { const s = new PX.Sprite(S.doku.al('bg_duvar')); s.width = 1280; s.height = 596.7; if (dx) { s.scale.x *= -1; s.x = dx < 0 ? 0 : 2560; } sar.duvar.addChild(s); }
    sar.isik = new PX.Container(); A.addChild(sar.isik);                  // passing headlights
    sar.bayrak = new PX.Container(); sar.bayrak.visible = false; A.addChild(sar.bayrak);
    for (let i = -2; i < 6; i++) { const s = new PX.Sprite(S.doku.al('bayraklar')); s.width = 305.6; s.height = 103.6; s.position.set(24 + i * 302, 2); sar.bayrak.addChild(s); }
    const kukla = (n, parent) => { const w = new PX.Container(); w.label = 'sahne:' + n; parent.addChild(w); const k = S.Kukla.olustur(DS[n]); k.view.position.set(640, 360); k.boyut(1280, 720); w.addChild(k.view); kk[n] = k; sar[n] = w; return k; };
    kukla('logo', A); kukla('lamba', A); kukla('pervane', A); kukla('neon', A);
    sar.defter = new PX.Container(); sar.defter.visible = false; A.addChild(sar.defter);
    { const s = new PX.Sprite(S.doku.al('defter')); s.width = 226; s.height = 207.2; s.position.set(26, 0); sar.defter.addChild(s);
      defterSayi = sayiYap(40, { bicim: v => 'x' + Math.round(v) }); defterSayi.view.position.set(139, 128); sar.defter.addChild(defterSayi.view); }
    sar.tezgah = new PX.Container(); A.addChild(sar.tezgah);
    for (const dx of [-1, 0, 1]) { const s = new PX.Sprite(S.doku.al('bg_tezgah')); s.width = 1280; s.height = 230; s.y = 593.3; if (dx) { s.scale.x *= -1; s.x = dx < 0 ? 0 : 2560; } sar.tezgah.addChild(s); }
    sar.ray = new PX.Sprite(S.Efekt.doku('bant')); sar.ray.anchor.set(0.5); sar.ray.blendMode = 'add'; sar.ray.alpha = 0.32; sar.ray.width = 120; sar.ray.height = 26; sar.ray.y = 604; sar.ray.tint = 0xffe3a0; A.addChild(sar.ray);
    kukla('yazarkasa', A); kukla('kasa', A);
    sar.kasa_acik = new PX.Container(); sar.kasa_acik.visible = false; A.addChild(sar.kasa_acik);
    { const s = new PX.Sprite(S.doku.al('kasa_acik')); s.width = 210.6; s.height = 213.1; s.position.set(1043, 401.9); sar.kasa_acik.addChild(s); }
    kukla('fis_mili', A);
    fisYigin = new PX.Container(); sar.fis_mili.addChild(fisYigin);
    iouSayi = sayiYap(34, { bicim: v => 'x' + Math.round(v) }); iouSayi.view.position.set(300, 652); iouSayi.view.visible = false; sar.fis_mili.addChild(iouSayi.view);
    sar.fan = new PX.Container(); A.addChild(sar.fan);                    // ceiling-fan shadow over the whole back scene (TASARIM 6d-1)
    kk.neon.on('fx', fxOlay); kk.yazarkasa.on('fx', fxOlay); kk.kasa.on('fx', fxOlay);
  }

  // ---- the showcase block, design coordinates of the K4 layout: mascot (behind) -> board -> frame -> nose + fingers -> loupe arm
  function blokKur(D) {
    const PX = root.PIXI, B = blok;
    M = { arka: S.Kukla.olustur(D.maskot), on: S.Kukla.olustur(D.on), lup: S.Kukla.olustur(D.lup) };
    for (const k of [M.arka, M.on, M.lup]) { k.view.position.set(640, 360); k.boyut(1280, 720); }
    B.addChild(M.arka.view);
    const zemin = new PX.Graphics().rect(IC[0] - 4, IC[1] - 4, IC[2] - IC[0] + 8, IC[3] - IC[1] + 8).fill(ZEMIN); B.addChild(zemin);
    for (const x of [464, 578, 692, 806]) { const d = new PX.Sprite(S.doku.al('demir')); d.width = 10; d.height = 466; d.position.set(x, 141); B.addChild(d); }
    tahta = S.Tahta.olustur({ cols: COLS, rows: ROWS, cell: [CELL, CELL], gap: 0, mod: 'makara', dolgu: REG,
      sembolYap: id => { const a = S.Sembol.olustur(id); a.on('fx', fxOlay); klipSayaci(a, id); return a; },
      // '#n' = the Mystery count stamp (v0.2.0): a cream disc with an ink ring and a big painted number on the ticket's top corner
      etiketYap: (metin, k) => (metin[0] === '#' ? sayimDamga(metin.slice(1), k) : sayiYap(Math.round(k.ch * 0.34)).kur(metin).view),
      izYap: s => (s.tur === 'hat' ? fircaIz(s) : undefined) });
    tahta.view.position.set(BX, BY); B.addChild(tahta.view);
    sar.cam = camYansimasi(); B.addChild(sar.cam);
    sar.etiketKap = new PX.Container(); B.addChild(sar.etiketKap);                  // Tag Sale price tags, over the symbols
    const cer = new PX.Sprite(S.doku.al('cerceve_yatay')); cer.position.set(CER[0], CER[1]); cer.width = CER[2]; cer.height = CER[3]; B.addChild(cer);
    B.addChild(M.on.view);
    buyutec = buyutecKur(); B.addChild(buyutec.view);
    sleeve = kolUzantisi(); B.addChild(sleeve);
    B.addChild(M.lup.view);
    lupSayi = sayiYap(18); B.addChild(lupSayi.view);
    tahta.koy(ilkTahta());
    tahta.dinle('makaraDurdu', makaraDurdu);
    tahta.dinle('beklenti', b => {
      if (b.acik) { tepki('beklenti'); const p = hucreBlok(b.c, 1); M.arka.bak(p.x, p.y); if (st && st.lensCol === b.c) nabiz(); }
      else { birak(); M.arka.bak(null); st && (st.nabiz = false); }
    });
    for (const k of [M.arka, M.on, M.lup]) k.on('fx', fxOlay);
  }
  // which clip every symbol actually played in the game (tools/checks.js 'klip' reads it)
  function klipSayaci(a, id) { const o = a.oyna.bind(a); a.oyna = (k, op) => { const n = id + '.' + k; SO.klipSay[n] = (SO.klipSay[n] || 0) + 1; return o(k, op); }; }
  const ilkTahta = () => tahtaDiz('283412414225S46632W5'.replace('S', '7').replace('W', '9'));

  // the brush-stroke trail of a winning line: ink outline + the symbol's colour, drawn left to right (TASARIM 6b-5)
  function fircaIz(s) {
    const PX = root.PIXI, g = new PX.Graphics(), pts = s.hucreler.map(([c, r]) => tahta.cellCenter(c, r)), col = s.renk == null ? 0xffffff : s.renk;
    const ciz = k => { g.clear(); if (pts.length < 2) return; const n = (pts.length - 1) * k, i = Math.floor(n), f = n - i, path = pts.slice(0, i + 1);
      if (i < pts.length - 1) path.push({ x: pts[i].x + (pts[i + 1].x - pts[i].x) * f, y: pts[i].y + (pts[i + 1].y - pts[i].y) * f });
      const yol = () => { g.moveTo(path[0].x, path[0].y); for (let j = 1; j < path.length; j++) g.lineTo(path[j].x, path[j].y); };
      yol(); g.stroke({ width: 15, color: 0x17131c, alpha: 0.9, cap: 'round', join: 'round' }); yol(); g.stroke({ width: 8, color: col, cap: 'round', join: 'round' }); };
    ciz(0);
    return { view: g, oyna: () => S.tween(0.2, k => { if (!g.destroyed) ciz(k); }) };
  }

  // a soft reflection band that keeps crossing the showcase glass (the board is a jeweller's showcase; keeps the board alive)
  function camYansimasi() {
    const PX = root.PIXI, kap = new PX.Container(), m = new PX.Graphics().rect(IC[0], IC[1], IC[2] - IC[0], IC[3] - IC[1]).fill(0xffffff);
    const b = new PX.Sprite(S.Efekt.doku('bant')); b.anchor.set(0.5); b.blendMode = 'add'; b.tint = 0xcfc4ff; b.alpha = 0.16; b.width = 90; b.height = 760; b.rotation = 0.38;
    kap.addChild(m, b); kap.mask = m; kap.band = b; return kap;
  }
  // loupe glass: the appraised cell drawn 1.2x inside the ring (TASARIM 6c), only while the reels stand still
  function buyutecKur() {
    const PX = root.PIXI, view = new PX.Container(), m = new PX.Graphics().circle(0, 0, 49).fill(0xffffff), sp = new PX.Sprite(); sp.anchor.set(0.5);
    view.addChild(sp, m); sp.mask = m; view.visible = false; view.alpha = 0.92;
    return { view, goster(c, r) { const id = tahta.tahta()[c][r]; const t = S.doku.al(id); if (!t) return; sp.texture = t; const k = CELL * 1.2 / Math.max(t.width, t.height); sp.scale.set(k); const p = hucreBlok(c, r); view.position.set(p.x, p.y); view.visible = true; }, gizle() { view.visible = false; } };
  }
  // the right sleeve ends at x 1296 of the design; on windows wider than 16:9 it is continued with its own last columns
  function kolUzantisi() {
    const PX = root.PIXI, t = S.doku.al('kolR'), w = 6;
    const dilim = new PX.Texture({ source: t.source, frame: new PX.Rectangle(t.frame.x + t.frame.width - w - 6, t.frame.y, w, t.frame.height) });
    const s = new PX.Sprite(dilim); s.anchor.set(0, 0.5); s.visible = false; return s;
  }

  // ---- ambient life (on the ambient clock: turbo never speeds it up)
  function yasamKur() {
    const PX = root.PIXI, Ef = S.Efekt;
    // ceiling fan: four hard-edged blade shadows turning slowly over the whole wall
    const fan = new PX.Graphics(), R = 2600;
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, w = 0.2; fan.poly([0, 0, Math.cos(a - w) * R, Math.sin(a - w) * R, Math.cos(a + w) * R, Math.sin(a + w) * R]).fill({ color: 0x1a0830, alpha: 1 }); }
    fan.alpha = 0.17; fan.position.set(640, -260); sar.fan.addChild(fan); sar.fanG = fan;
    S.every(dt => { fan.rotation += dt / 1000 * 0.42; }, { ambient: true });
    // the brass rail shimmer and the glass reflection travel all the time
    let tr = 0; S.every(dt => { tr += dt / 1000; const k = (tr % 3.4) / 3.4; sar.ray.x = -100 + 1480 * k; const b = sar.cam.band, kc = (tr % 2.9) / 2.9; b.x = IC[0] - 160 + (IC[2] - IC[0] + 320) * kc; b.y = (IC[1] + IC[3]) / 2; }, { ambient: true });
    // dust in the lamp's cone
    sar.toz = Ef.yayici('toz', { x: 1050, y: 330, alan: [300, 380], oran: 6, ambient: true, katman: arka, renk: [0xfff2c0, 0xffffff], olcek: [0.25, 0.5], alfa: 0.5 });
    // a car passes the window now and then: its headlights sweep the wall
    Ef.ortam.yasam({ aralik: [5, 9], ilk: 2, olaylar: [{ agirlik: 1, yap: () => farSupur() }, { agirlik: 1, yap: () => farSupur(true) }] });
  }
  function farSupur(ters) {
    const PX = root.PIXI, b = new PX.Sprite(S.Efekt.doku('bant')); b.anchor.set(0.5); b.blendMode = 'add'; b.tint = 0xfff0c8; b.alpha = 0; b.width = 170; b.height = 900; b.rotation = ters ? -0.32 : 0.32; b.y = 300; sar.isik.addChild(b);
    return S.tween(2.4, (e, k) => { if (b.destroyed) return; b.x = ters ? 1500 - 1800 * k : -200 + 1800 * k; b.alpha = 0.2 * Math.sin(Math.PI * k); }, S.ease.lin, { ambient: true }).then(() => b.destroy());
  }

  // per-frame: the loupe tag's digits, the sleeve continuation, Tag Sale tag digits
  function senkron() {
    if (!M || !blok) return;
    const L = M.lup, p0 = L.nokta('etiket', 0, 0), p1 = L.nokta('etiket', 10, 0);
    if (p0 && p1) {
      const g0 = blok.toLocal(L.view.toGlobal(p0)), g1 = blok.toLocal(L.view.toGlobal(p1)), k = Math.hypot(g1.x - g0.x, g1.y - g0.y) / 10, a = Math.atan2(g1.y - g0.y, g1.x - g0.x);
      const pt = blok.toLocal(L.view.toGlobal(L.nokta('etiket', 2.3, 33.9))), n = Math.max(2, (lupSayi.metin || '').length);
      lupSayi.view.position.set(pt.x, pt.y); lupSayi.view.rotation = a; lupSayi.view.scale.set(k * Math.min(1, 36 / (n * 10.4)));
      lupSayi.view.visible = !!SO.etiketVar;
    }
    if (sleeve.visible) {
      const q0 = L.nokta('kolR', 300, 0), q1 = L.nokta('kolR', 310, 0);
      if (q0 && q1) { const g0 = blok.toLocal(L.view.toGlobal(q0)), g1 = blok.toLocal(L.view.toGlobal(q1)), k = Math.hypot(g1.x - g0.x, g1.y - g0.y) / 10;
        sleeve.position.set(g0.x, g0.y); sleeve.rotation = Math.atan2(g1.y - g0.y, g1.x - g0.x); sleeve.height = 109.4 * k; }
    }
    for (const t of etiketler.values()) { const p = t.aktor.nokta('etiket', 4, 62); if (p) { const g = sar.etiketKap.toLocal(t.aktor.view.toGlobal(p)); t.sayi.view.position.set(g.x, g.y); } }
  }

  // =====================================================================================================================
  // 2. layout: the shell reports the free rectangle above (or beside) the bar; the showcase block is fitted into it
  // =====================================================================================================================
  function diz() {
    const Y = S.yerlesim; if (!Y || !blok) return;
    const G = Y.gorunen;
    let f = { x: G.x, y: G.y, w: G.w, h: G.h * 0.86 };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - Y.x) / Y.k, y: (bolge.free.y - Y.y) / Y.k, w: bolge.free.w / Y.k, h: bolge.free.h / Y.k };
    const port = G.h > G.w * 1.05; durum.port = port;
    let s, top;
    if (!port) {
      const K = KUTU.land; s = Math.min(f.w * 0.98 / K.w, f.h / K.h);
      top = f.y + Math.max(0, (f.h - K.h * s) / 2);
      blok.scale.set(s); blok.position.set(f.x + f.w / 2 - 640 * s, top - K.y * s);
      arka.scale.set(s); arka.position.copyFrom(blok.position);
      for (const n of Object.keys(MERKEZ)) if (sar[n]) { sar[n].scale.set(1); sar[n].position.set(0, 0); }
    } else {
      const K = KUTU.port, logoPay = Math.min(f.h * 0.15, 200);
      s = Math.min(f.w * 0.985 / K.w, (f.h - logoPay) / K.h);
      // spare height: 30% to the sign band, 70% to the counter under the board (cash register, bill spike, safe stay readable)
      top = f.y + logoPay + Math.max(0, (f.h - logoPay - K.h * s) * 0.3);
      blok.scale.set(s); blok.position.set(f.x + f.w / 2 - 640 * s, top - K.y * s);
      arka.scale.set(s); arka.position.copyFrom(blok.position);
      const yer = (n, cx, cy, k) => { const w = sar[n], c = MERKEZ[n]; if (!w) return; w.scale.set(k); w.position.set(cx - c[0] * k, cy - c[1] * k); };
      const ax = x => (x - arka.x) / s, ay = y => (y - arka.y) / s;
      const xl = ax(G.x), xr = ax(G.x + G.w), yTop = ay(f.y), yBot = ay(f.y + f.h);
      const lk = Math.min(1.1, (logoPay * 0.92 / s) / 279);
      yer('logo', 640, yTop + (KUTU.port.y - yTop) / 2 + 4, lk); yer('defter', 640, yTop + (KUTU.port.y - yTop) / 2 + 4, Math.min(1.1, (logoPay * 0.92 / s) / 207));
      // neon and lamp: in the band above the pawnbroker, either side of the sign (his shoulders fill the width below it)
      const bant = Math.max(40, KUTU.port.y - yTop), nk = Math.min(0.85, bant * 0.8 / 142), lk2 = Math.min(0.9, bant * 0.85 / 148);
      yer('neon', xl + 74 * nk + 8, yTop + bant * 0.5, nk); yer('lamba', xr - 66 * lk2 - 8, yTop + 74 * lk2, lk2); yer('pervane', xr - 66 * lk2 - 8, yTop + 74 * lk2, lk2);
      const alt = yBot - 626.5, ak = Math.max(0.35, Math.min(0.9, alt * 0.9 / 212));
      yer('fis_mili', xl + 52, 626.5 + alt * 0.5, Math.max(0.45, Math.min(0.9, alt * 0.95 / 125)));
      yer('yazarkasa', xl + 150, 626.5 + alt * 0.52, ak * 0.95); yer('kasa', xr - 70, 626.5 + alt * 0.52, ak); yer('kasa_acik', xr - 70, 626.5 + alt * 0.52, ak);
    }
    durum.s = s;
    // fills behind the painted wall and counter: the visible rectangle in back-scene units
    const x0 = (G.x - arka.x) / s - 20, x1 = (G.x + G.w - arka.x) / s + 20, y0 = (G.y - arka.y) / s - 20, y1 = (G.y + G.h - arka.y) / s + 20;
    sar.dolgu.clear().rect(x0, y0, x1 - x0, 600 - y0).fill(DUVAR).rect(x0, 600, x1 - x0, Math.max(10, y1 - 600)).fill(TEZGAH_ALT);
    sar.tezgahAlt = y1;
    // the sleeve continues to the right edge when the window is wider than the design
    const vr = (G.x + G.w - blok.x) / s;
    sleeve.visible = !port && vr > 1292; if (sleeve.visible) sleeve.width = vr - 1290 + 40;
    SO.serbest = f;
    if (S.MANUAL) S.ciz();
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  // the composition's rectangle in CSS px (tests compare it with the shell's free area) and the board + frame alone
  function kutuCss(r) {
    const Y = S.yerlesim; if (!Y || !blok) return null; const s = blok.scale.x * Y.k, x = Y.x + blok.x * Y.k, y = Y.y + blok.y * Y.k;
    return { x: x + r.x * s, y: y + r.y * s, w: r.w * s, h: r.h * s, olcek: s, hucre: CELL * s };
  }
  const kutu = () => kutuCss(durum.port ? KUTU.port : KUTU.land);
  const tahtaKutu = () => kutuCss({ x: CER[0], y: CER[1], w: CER[2], h: CER[3] });

  // =====================================================================================================================
  // 3. the event player
  // =====================================================================================================================
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  // the mascot is two puppets that always get the same reaction (game/anim/OKU.md §3); in a bonus it falls back to its bonus pose
  function tepki(d, o) { if (!M) return; SO.tepkiSay[d] = (SO.tepkiSay[d] || 0) + 1; M.on.tepki(d, o); const p = M.arka.tepki(d, o); if (durum.bonus && d !== 'bonus_durus' && d !== 'idle') { M.on.tepki('bonus_durus'); M.arka.tepki('bonus_durus'); } return p; }
  function birak() { if (!M) return; M.on.birak(); M.arka.birak(); }
  function lupHucre(lens) { const [m, s, g] = lens; return g === 1 ? 'h' + m + s : g === 2 ? 'p' + m + s : 'teklif'; }
  function lensHucreleri(lens) { const [m, s, g, h] = lens, out = []; for (let c = m; c < m + g; c++) for (let r = s; r < s + h; r++) out.push([c, r]); return out; }
  function etiketBoya(v) {
    const k = lupKademe(v); if (!k) return;
    M.lup.boya('etiket', { tint: renk(k.tint), tex: k.tex, sx: k.olcek, sy: k.olcek });     // kits/sahne Kukla.boya (26 Nov)
  }
  function etiketYaz(v) { if (v == null) return; etiketBoya(v); lupSayi.kur('x' + v); SO.etiketVar = true; }
  function nabiz() { if (!st || st.nabiz) return; st.nabiz = true; const dongu = () => { if (!st || !st.nabiz) return; M.lup.oyna('nabiz', { ek: true }); S.wait(0.5).then(dongu); }; dongu(); }

  // the stopped reels show a live line towards the appraised cell (only what is on screen counts)
  function lensCanli(gorunen, m, r) {
    if (m < 1) return false;
    for (const L of E.LINES) {
      if (L[m] !== r) continue;
      let sym = null, ok = true;
      for (let c = 0; c < m; c++) { const col = gorunen[c]; if (!col) { ok = false; break; } const id = col[L[c]]; if (id === 'S') { ok = false; break; } if (id === 'W') continue; if (sym && sym !== id) { ok = false; break; } sym = id; }
      if (ok) return true;
    }
    return false;
  }
  function beklentiKurali(e) {
    const [m, r, g] = e.lens, offer = g > 2;
    return {
      kosul: (gorunen, c) => {
        if (gorunen.filter(Boolean).reduce((n, col) => n + col.filter(x => x === 'S').length, 0) >= 2) return true;
        return !offer && c === m && e.value >= 10 && lensCanli(gorunen, m, r);
      },
      tut: id => id === 'S' || id === 'W',
    };
  }
  // one landing sound per reel (the most valuable symbol), the n-th ticket of the spin, greed at the second ticket
  function makaraDurdu(ev) {
    if (!st) return; const ids = ev.ids || [], c = ev.c;
    const sCount = ids.filter(x => x === 'S').length;
    if (sCount) {
      st.fis += sCount; const n = st.fis;
      ses('scatter_land_' + Math.min(n, 3), { semis: n > 3 ? (n - 3) * 2 : 0 });
      if (n === 2) tepki('acgozluluk');
    } else {
      let best = null; for (const id of ids) if (!best || (DEGER[id] || 0) > (DEGER[best] || 0)) best = id;
      if (best) ses(INIS[best] || 'land_letter', INIS[best] ? {} : { vol: 0.6 });
    }
    if (c === st.lensCol || c === COLS - 1) { const p = hucreBlok(c, 1); M.arka.bak(p.x, p.y); }
  }

  // the shell's id of a bonus: the engine's 'paid' (Paid in Full) is 'full' in the game object, so no id the social layer can
  // read carries a restricted word (v0.2.0); the books and the math mode names are unchanged
  const KABUK_TUR = k => (k === 'paid' ? 'full' : k);
  const OLAY = {
    // a spin: the loupe appraises its cell (before the reels stop), the reels run to the engine's board
    async reveal(e, sonraki, hooks) {
      if (!st.bonus) hooks.spinStart({ first: st.ilk, free: false });
      st.ilk = false; st.sonTahta = e; st.fis = 0; st.nabiz = false; spinSes = new Set(); antSay = 0;
      tahta.kazancTemizle(true); buyutec.gizle(); S.saat.slam(false); st.slam = false;
      st.deger = e.value; st.lens = e.lens; st.lensCol = e.lens[0]; st.hucre = lupHucre(e.lens); st.sesKademe = sesKademe(e.value);
      st.mysteryTur = st.ctx.mode === 'mystery' && !st.bonus;
      // the appraisal: loupe slides, tag flips to the new value, the eye narrows and follows it
      M.lup.tepki(st.hucre, { oncelik: 9 }); M.lup.oyna('titre', { ek: true });
      tepki('ekspertiz'); const lp = hucreBlok(e.lens[0] + (e.lens[2] - 1) / 2, e.lens[1] + (e.lens[3] - 1) / 2); M.arka.bak(lp.x, lp.y);
      S.wait(0.36).then(() => { if (st && st.deger === e.value && !SO.etiketVarDeger(e.value)) etiketYaz(e.value); });
      if (e.value >= 25) S.wait(0.4).then(() => ses('tag_big', { tier: st.sesKademe - 1, semis: [0, 2, 4][Math.max(0, st.sesKademe - 2)] || 0 }));
      if (st.bonus === 'paid' && e.ledger != null) defterSay(e.ledger);
      await tahta.don(tahtaDiz(e.board), { turbo: durum.turbo > 0 || durum.hizli, beklenti: durum.turbo === 2 ? null : beklentiKurali(e) });
      if (st.bonus === 'tag' && e.tag != null) await etiketYapistir(e.lens[0], e.lens[1], e.tag);
      if (e.lens[2] === 1) buyutec.goster(e.lens[0], e.lens[1]);
      if (!sonraki || sonraki.type !== 'win') {
        if (!sonraki || sonraki.type !== 'fsTrigger') tepki('kayip');
        if (!sonraki || sonraki.type !== 'ledger') hooks.spinEnd({ win: 0, total: st.toplam });
        if (st.slam) S.saat.slam(false);
      }
    },
    // line wins of the spin: base pays first, then the price tag flies onto the amount and the amount counts to the real win
    async win(e, sonraki, hooks) {
      const lines = e.lines.map(l => Object.assign({}, l, { cells: E.LINES[l.line].slice(0, l.count).map((r, c) => [c, r]) }));
      const through = lines.filter(l => l.mult > 1), x = e.win / 100;
      const iyi = lines.reduce((a, l) => (l.pay * l.mult > a.pay * a.mult ? l : a), lines[0]);
      const orta = iyi.cells[Math.floor((iyi.cells.length - 1) / 2)];
      buyutec.gizle();
      const tabanToplam = Math.min(E.WINCAP, st.toplam + (through.length ? e.pays : e.win));
      hooks.win({ total: tabanToplam });
      ses(x >= 5 ? 'win_big' : x >= 1 ? 'win_mid' : 'win_small', { tier: x >= 5 ? 2 : x >= 1 ? 1 : 0, semis: Math.min(lines.length - 1, 4) });
      kk.kasa.tepki('esne');
      for (const l of lines) for (const [c, r] of l.cells) if (Math.random() < 0.5) { const p = efektNokta(c, r); S.Efekt.patlat('isilti', p.x, p.y, { adet: 3, renk: [0xffffff, IZ[l.sym] || 0xffffff] }); }
      await tahta.kazanc(lines.map(l => ({ hucreler: l.cells, tur: 'hat', renk: IZ[l.sym] || 0xffffff, etiket: l === iyi ? { metin: SO.para(through.length ? e.pays : e.win), c: orta[0], r: orta[1] } : null })), { turbo: durum.turbo > 0 });
      if (through.length) await carpanUcus(e, through, orta, sonraki);
      else tepki('kucuk_kazanc');
      st.toplam = Math.min(E.WINCAP, st.toplam + e.win); hooks.win({ total: st.toplam });
      if (!sonraki || sonraki.type !== 'ledger') hooks.spinEnd({ win: e.win, total: st.toplam });
      if (st.slam) S.saat.slam(false);
    },
    // I.O.U. Spins: an unpaid appraisal goes onto the spike as a note; a paid book empties it (the paying flight ran in win)
    async ledger(e, sonraki, hooks) {
      if (e.add != null) await borcYaz(e.add, e.total);
      else { if (fisYigin.children.length) await defterOde(); iouGoster(0); }
      hooks.spinEnd({ total: st.toplam });
    },
    async fsTrigger(e, sonraki, hooks) {
      st.bonus = e.kind; st.tabanKazanc = st.toplam; durum.tur = e.kind;
      if (root.Ses && root.Ses.isit) root.Ses.isit(['bonus_enter', 'sig_' + e.kind, 'shutter_down', 'shutter_up', 'padlock', 'music:bonus']);
      tahta.kazancTemizle(true); buyutec.gizle();
      ses('scatter_land_3', { semis: e.pos.length > 3 ? (e.pos.length - 3) * 2 : 0 });
      await tahta.kazanc({ hucreler: e.pos, tur: 'kume', renk: 0xff7a1a, izYap: () => null });
      tepki('bonus_giris');
      // Mystery Ticket (v0.2.0, owner 28 Nov): NO Mystery card (hooks.mystery is never called). The tickets that landed on the
      // opening spin are counted 1, 2, 3... on the board; that count is the outcome, named on the shell's bonus card that follows
      if (st.ctx.mode === 'mystery') await bonusSay(e);
      const h = await kepenkIndir(e.kind === 'paid' ? 0xffd27a : 0xffffff);
      if (st.ctx.mode === 'mystery') tahta.kazancTemizle(true);
      bonusSahnesi(e.kind);
      if (e.kind === 'paid') defterSay(e.ledger || 5, true);
      ses('sig_' + e.kind);
      await hooks.bonusStart({ kind: KABUK_TUR(e.kind), spins: e.spins });
      ses('shutter_up'); await h.ac(0.5);
      muzik(e.kind === 'paid' ? 'gizli' : 'bonus', 'amb_rain');
      if (e.kind === 'tag' && e.tags) for (const [c, r, v] of e.tags) { await etiketYapistir(c, r, v); await S.wait(0.12); }
      tepki('bonus_durus');
    },
    fsSpin(e, sonraki, hooks) { hooks.fsSpin({ left: e.left }); hooks.spinStart({ first: false, free: true }); },
    async retrigger(e, sonraki, hooks) {
      ses('retrigger', { tier: 1 });
      await tahta.kazanc({ hucreler: e.pos, tur: 'kume', renk: 0xff7a1a, izYap: () => null });
      hooks.retrigger({ added: e.add, left: e.left });
    },
    wincap(e, sonraki, hooks) { st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); tepki('cokus', { oncelik: 9 }); S.Efekt.sarsinti(12, 0.5); },
    async fsEnd(e, sonraki, hooks) {
      if (st.gec) { S.saat.skip(false); tahta.kazancTemizle(true); if (st.sonTahta) tahta.koy(tahtaDiz(st.sonTahta.board)); }
      if (st.bonus === 'iou' && e.unpaid > 0 && !st.gec) await borcUcur();
      const kart = hooks.bonusEnd({ kind: KABUK_TUR(st.bonus), win: e.win, total: st.toplam, skipped: st.gec, capped: st.tavan });
      await kutla(e.win / 100, kart);
      await bonusCikis();
      st.bonus = null; st.gec = false; st.kartli = true;
    },
    // the end of the round: the shell counts BIG / MEGA / EPIC on its card; the stage throws banknotes and the till pops behind it
    async finalWin(e, sonraki, hooks) { const kart = hooks.final({ win: e.win }); if (st.kartli) await kart; else await kutla(e.win / 100, kart); },
  };

  // ---- the price tag's flight (TASARIM 6b-6): the loupe drops the tag, it flies onto the amount, stamps, the amount counts up
  async function carpanUcus(e, through, orta, sonraki) {
    const PX = root.PIXI, s = durum.s, hedef = efektNokta(orta[0], orta[1]), m = Math.max(...through.map(l => l.mult));
    const tier = damga(m); st.damgaKademe = tier;
    if (st.bonus === 'iou' && sonraki && sonraki.type === 'ledger' && sonraki.paid != null) await defterOde();
    if (st.bonus === 'tag') {
      const kaynak = new Set(); for (const l of through) for (const [c, r] of l.cells) if (etiketler.has(anahtar(c, r))) kaynak.add(anahtar(c, r));
      ses('mult_snap');
      await Promise.all([...kaynak].map((k, i) => { const t = etiketler.get(k); t.aktor.oyna('win'); const from = S.katman.efekt.toLocal(t.aktor.view.toGlobal({ x: 0, y: 0 }));
        return S.wait(i * 0.06).then(() => S.Efekt.uc(from, hedef, { sprite: ucanEtiket(t.deger, s), sure: 0.35, olcekSon: 1.4, renk: 0xffd24a })); }));
    } else {
      M.lup.tepki(st.hucre + '_kopar');
      await S.wait(0.15);
      const from = kuklaEfekt(M.lup, 'etiket', 0, 30) || hedef; SO.etiketVar = false;
      await S.Efekt.uc(from, hedef, { sprite: ucanEtiket(st.bonus === 'iou' || st.bonus === 'paid' ? m : st.deger, s), sure: 0.35, olcekSon: 1.8, renk: 0xffd24a });
    }
    ses('mult_stamp_' + tier, { tier: tier - 1 });
    S.Efekt.patlat('kivilcim', hedef.x, hedef.y, { adet: 10 + tier * 6, renk: [0xffffff, 0xffd24a] });
    S.Efekt.patlat('toz', hedef.x, hedef.y, { adet: 6, doku: 'murekkep', renk: 0x17131c, olcek: [0.3 * s, 0.6 * s] });
    S.Efekt.sokHalkasi(hedef.x, hedef.y, { yaricap: 90 * s * (1 + tier * 0.2), renk: 0xffd24a, sure: 0.4 });
    if (tier >= 4) S.Efekt.sarsinti(4 + tier, 0.3);
    S.wait(0.12).then(() => tepki(m >= 50 ? 'odeme_acisi_x50' : 'odeme_acisi'));
    // the amount: base sum -> real win, painted digits over the line's middle cell
    if (tutarSayi) tutarSayi.yokEt();
    const n = tutarSayi = sayiYap(46 * s, { bicim: v => SO.para(Math.round(v)) }); n.kur(e.pays); n.view.position.set(hedef.x, hedef.y + 30 * s); S.katman.efekt.addChild(n.view);
    await n.say(e.pays, e.win, { sure: [0, 0.4, 0.5, 0.65, 0.8, 0.9][tier] / (durum.turbo ? 2 : 1), ses: 'count_tick', sesAralik: 60 });
    ses('count_end', { tier: Math.min(4, tier - 1) }); kk.yazarkasa.tepki('zil');
    S.wait(0.9).then(() => { if (tutarSayi === n) { S.tween(0.25, k => { if (!n.view.destroyed) n.view.alpha = 1 - k; }).then(() => { if (tutarSayi === n) { n.yokEt(); tutarSayi = null; } }); } });
  }
  function ucanEtiket(v, s) {
    const PX = root.PIXI, k = lupKademe(v) || { tint: '#ffffff', tex: 'etiket', olcek: 1 }, c = new PX.Container(), sp = new PX.Sprite(S.doku.al(k.tex));
    sp.anchor.set(0.5, 0.25); sp.width = 46 * s * k.olcek; sp.height = 72 * s * k.olcek; sp.tint = renk(k.tint); c.addChild(sp);
    const n = sayiYap(18 * s * k.olcek).kur('x' + v); n.view.position.set(0, 20 * s * k.olcek); c.addChild(n.view); return c;
  }

  // ---- I.O.U. Spins: notes on the spike, the counter, paying the book, unpaid debt blowing away
  function iouGoster(v) { iouSayi.view.visible = st && st.bonus === 'iou'; iouSayi.kur(v); }
  async function borcYaz(add, total) {
    const s = durum.s, from = efektNokta(st.lens[0], st.lens[1]), mil = S.katman.efekt.toLocal(sar.fis_mili.toGlobal({ x: 278, y: 500 }));
    const a = S.Sembol.olustur('X2'); klipSayaci(a, 'X2'); a.boyut(CELL * s * 0.8, CELL * s * 0.8); a.view.position.set(from.x, from.y); S.katman.efekt.addChild(a.view);
    const yazi = sayiYap(22 * s).kur('x' + add); yazi.view.position.set(0, -26 * s); a.view.addChild(yazi.view);
    tepki('deftere_yaz'); a.oyna('land');
    await S.tween(0.45, (k) => { const t = k, x = from.x + (mil.x - from.x) * t, y = from.y + (mil.y - from.y) * t - Math.sin(Math.PI * t) * 120 * s; a.view.position.set(x, y); }, S.ease.inOut);
    a.oyna('win'); kk.fis_mili.tepki('saplan'); ses('iou_stick', { semis: Math.min(fisYigin.children.length, 10) });
    // the note stays on the spike, small, stacked
    const g = sar.fis_mili.toLocal(a.view.getGlobalPosition()), kapi = new root.PIXI.Sprite(S.doku.al('iou_pusula')); kapi.anchor.set(0.5); kapi.width = 34; kapi.height = 40;
    kapi.position.set(278, 520 - fisYigin.children.length * 4); kapi.rotation = (fisYigin.children.length % 2 ? 0.12 : -0.1); fisYigin.addChild(kapi); void g;
    S.wait(0.3).then(() => a.yokEt());
    iouGoster(total);
  }
  async function defterOde() {
    const hedef = efektNokta(st.lens[0], st.lens[1]), s = durum.s; ses('iou_pay', { tier: 2 });
    const list = fisYigin.children.slice(); fisYigin.removeChildren();
    await Promise.all(list.map((sp, i) => { const from = S.katman.efekt.toLocal(sar.fis_mili.toGlobal(sp.position)), u = new root.PIXI.Sprite(S.doku.al('iou_pusula')); u.anchor.set(0.5); u.width = 34 * s; u.height = 40 * s;
      sp.destroy(); return S.wait(i * 0.04).then(() => S.Efekt.uc(from, hedef, { sprite: u, sure: 0.32, olcekSon: 0.6, renk: 0xffe98a, patlama: false })).then(() => u.destroy()); }));
    iouGoster(0);
  }
  async function borcUcur() {
    const list = fisYigin.children.slice(); if (!list.length) return; tepki('kayip');
    await Promise.all(list.map((sp, i) => { const x0 = sp.x, y0 = sp.y, dx = 600 + i * 30; return S.wait(i * 0.05).then(() => S.tween(0.9, k => { if (sp.destroyed) return; sp.position.set(x0 + dx * k, y0 - 260 * k + Math.sin(k * 9 + i) * 20); sp.rotation += 0.2; sp.alpha = 1 - k; })); }));
    fisYigin.removeChildren().forEach(x => x.destroy());
  }
  // ---- Tag Sale: tags hang on their cells for the whole bonus
  async function etiketYapistir(c, r, deger) {
    const PX = root.PIXI, kk_ = anahtar(c, r), p = hucreBlok(c, r);
    let t = etiketler.get(kk_);
    if (!t) { const a = S.Sembol.olustur('X1'); klipSayaci(a, 'X1'); a.boyut(CELL, CELL); a.view.position.set(p.x, p.y); sar.etiketKap.addChild(a.view); const n = sayiYap(22); sar.etiketKap.addChild(n.view); t = { aktor: a, sayi: n, deger: 0 }; etiketler.set(kk_, t); }
    t.deger = deger; const k = lupKademe(deger) || {};
    if (t.aktor.boya) t.aktor.boya('etiket', { tint: renk(k.tint || '#ffffff'), tex: k.tex || 'etiket', sx: k.olcek || 1, sy: k.olcek || 1 });
    else { t.aktor.view.tint = k.tex === 'etiket_siyah' ? 0x3c2e34 : renk(k.tint || '#ffffff'); t.aktor.view.scale.set(k.olcek || 1); }
    t.sayi.kur('x' + deger); const sk = Math.min(1, 52 / (String(deger).length * 10.4 + 10)); t.sayi.view.scale.set(sk * (k.olcek || 1));
    ses('tag_stick', { semis: [0, 2, 4, 7, 9][sesKademe(deger)] });
    await t.aktor.oyna('land'); t.aktor.oyna('idle', { loop: true, faz: Math.random() });
  }
  async function etiketlerSok() {
    const list = [...etiketler.values()]; etiketler.clear();
    await Promise.all(list.map(t => t.aktor.oyna('pop').then(() => { t.aktor.yokEt(); t.sayi.yokEt(); })));
  }
  // ---- Paid in Full: the debt book over the sign counts up
  function defterSay(v, hemen) { const from = defterSayi.deger || 0; if (hemen || v <= from) { defterSayi.kur(v); return; } defterSayi.say(from, v, { sure: 0.5, ses: 'ledger_tick', sesAralik: 70 }); }

  // ---- Mystery Ticket: the tickets landed face up during the spin (2 on reels 1-2, the other reels slowed by the kit's
  // anticipation rule); now each is counted on the board, column by column, with a rising stamp. The count is the outcome:
  // 3 I.O.U. Spins, 4 Tag Sale, 5 Paid in Full (engine T.need). Nothing on screen is staged: the engine dealt exactly these tickets.
  async function bonusSay(e) {
    const pos = e.pos.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), hiz = durum.turbo > 0 ? 0.4 : 1;
    SO.sayac.bonusSay = 0; SO.sayac.bonusSayKind = e.kind;
    for (let i = 0; i < pos.length; i++) {
      if (st.gec) break;
      const [c, r] = pos[i];
      tahta.etiket(c, r, '#' + (i + 1), { dy: 0 });
      const a = tahta.aktor(c, r); if (a) a.oyna('land');
      ses('mystery_flip', { semis: i * 2 }); SO.sayac.bonusSay = i + 1;
      if (i === 1) { tepki('acgozluluk'); const p = hucreBlok(c, r); M.arka.bak(p.x, p.y); }
      await S.wait(0.3 * hiz);
    }
    ses('mystery_reveal', { semis: e.kind === 'paid' ? 2 : 0 });
    if (pos.length >= 5) S.Efekt.sarsinti(7, 0.35);
    await S.wait(0.5 * hiz);
  }

  /* oynat(round, hooks, ctx): plays one round's events in order. round.events is the engine's book. */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [];
    st = { toplam: 0, ilk: true, bonus: null, tavan: false, gec: false, slam: false, kartli: false, tabanKazanc: 0, sonTahta: null, ctx: ctx || {}, fis: 0, deger: null };
    durum.mesgul = true; SO.sayac.tur++; S.saat.skip(false); S.saat.slam(false); bosSure = 0;
    if (st.ctx.mode === 'mystery') { S.Efekt.gecis.renk(0x7a3cff, { guc: 0.22, vinyet: 0.4, sure: 0.4 }); tepki('acgozluluk'); }
    try {
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i];
        // a skipped bonus is NOT played faster: what is left is only added up, then the total card (shell rule)
        if (st.gec && st.bonus && e.type !== 'fsEnd') { if (e.type === 'win') st.toplam = Math.min(E.WINCAP, st.toplam + e.win); else if (e.type === 'wincap') { st.tavan = true; st.toplam = e.win; } else if (e.type === 'reveal') st.sonTahta = e; continue; }
        const h = OLAY[e.type]; say(e.type);
        if (h) await h(e, ev[i + 1], hooks); else console.warn('sahne-oyun: no handler for event "' + e.type + '"');
      }
    } finally {
      durum.mesgul = false; S.saat.skip(false); S.saat.slam(false); if (kutlama) kutlaBitir();
      if (st.ctx.mode === 'mystery' && !durum.bonus) S.Efekt.renkKatmani().sifirla(0.4);
      st = Object.assign(st, { nabiz: false });
    }
  }

  // =====================================================================================================================
  // 4. transitions and celebrations
  // =====================================================================================================================
  // the shop's roller shutter: drops over the whole window, bounces, the padlock clicks; resolves covered with { ac(sn) }
  async function kepenkIndir(ton) {
    const PX = root.PIXI, G = S.yerlesim.gorunen, kap = new PX.Container(), t = S.doku.al('kepenk');
    const ts = new PX.TilingSprite({ texture: t, width: G.w + 80, height: G.h + 80 }); ts.tileScale.set(0.6); ts.tint = ton; ts.position.set(G.x - 40, G.y - 40);
    const alt = new PX.Graphics().rect(G.x - 40, G.y + G.h - 26, G.w + 80, 40).fill(0x2a1d16);
    const kilit = new PX.Sprite(S.doku.al('kilit')); kilit.anchor.set(0.5, 0.15); kilit.width = 70; kilit.height = 94; kilit.position.set(G.x + G.w / 2, G.y + G.h - 30);
    kap.addChild(ts, alt, kilit); S.katman.ust.addChild(kap);
    const H = G.h + 120; kap.y = -H; ses('shutter_down'); tepki('bonus_giris');
    await S.tween(0.42, k => { kap.y = -H * (1 - k); }, S.ease.bounce);
    ses('padlock'); S.Efekt.sarsinti(5, 0.25);
    return { ac: sn => S.tween(sn || 0.5, k => { kap.y = -H * k; }, S.ease.in).then(() => { kap.destroy({ children: true }); SO.sayac.gecis++; }) };   // a transition counts once the shutter is up
  }
  function bonusSahnesi(kind) {
    const T = BONUS_TON[kind]; durum.bonus = true; durum.tur = kind;
    for (const sp of sar.duvar.children) sp.tint = T.duvar; for (const sp of sar.tezgah.children) sp.tint = T.tezgah;
    sar.bayrak.visible = kind === 'tag';
    const paid = kind === 'paid'; sar.kasa_acik.visible = paid; sar.kasa.visible = !paid; sar.defter.visible = paid; sar.logo.visible = !paid;
    M.arka.boya('goz_kanli', { goster: paid ? true : null });     // kits/sahne Kukla.boya goster (26 Nov): the bloody eye only in Paid in Full
    iouGoster(0); kk.neon.tepki('parla');
    S.Efekt.renkKatmani().gec(T.renk, T.guc, 0.01); S.Efekt.renkKatmani().vinyet(paid ? 0.45 : 0.3, 0.01);
  }
  function tabanSahnesi() {
    durum.bonus = false; durum.tur = null;
    for (const sp of sar.duvar.children) sp.tint = 0xffffff; for (const sp of sar.tezgah.children) sp.tint = 0xffffff;
    sar.bayrak.visible = false; sar.kasa_acik.visible = false; sar.kasa.visible = true; sar.defter.visible = false; sar.logo.visible = true;
    M.arka.boya('goz_kanli', { goster: null });
    iouSayi.view.visible = false; defterSayi.kur(0);
    S.Efekt.renkKatmani().sifirla(0.01);
  }
  async function bonusCikis() {
    const h = await kepenkIndir(0xffffff);
    fisYigin.removeChildren().forEach(x => x.destroy()); await etiketlerSok().catch(() => {});
    tahta.kazancTemizle(true); tabanSahnesi(); ses('bonus_exit');
    muzik('base', 'amb_shop');
    ses('shutter_up'); await h.ac(0.28);
    tepki('idle', { oncelik: 9 });
  }
  /* kutla(x, kart): while the shell's card (a promise) is open, the stage celebrates behind it in proportion to the win:
     the till's drawer flies open, banknotes rain, the lamp and the sign shake, the pawnbroker breaks down. */
  async function kutla(x, kart) {
    if (!(x >= SO.esikler.big) || st.gec) { await kart; return; }
    SO.sayac.kutlama++;
    const s = durum.s, epic = x >= SO.esikler.epic || st.tavan;
    tepki(epic ? 'cokus' : 'buyuk_kazanc', { oncelik: 9 });
    kk.yazarkasa.tepki('cekmece'); kk.lamba.tepki('sars'); kk.logo.tepki('sars'); kk.kasa.tepki('zorla');
    const ck = S.katman.efekt.toLocal(sar.yazarkasa.toGlobal({ x: 132, y: 470 })), m = blokEfekt({ x: BX, y: BY });
    kutlama = { isin: S.Efekt.isinlar(m.x, m.y, { yaricap: 560 * s, renk: 0xffd24a, alfa: 0.4, katman: S.katman.sahne }),
      yagmur: S.Efekt.kazancYagmuru(x, { doku: 'banknot', sure: 30 }), cesme: S.Efekt.paraCesmesi(ck.x, ck.y, { kazanc: x, sure: 30, doku: 'para' }) };
    S.Efekt.sarsinti(epic ? 9 : 5, 0.4);
    try { await kart; } finally { kutlaBitir(); }
  }
  function kutlaBitir() { const k = kutlama; kutlama = null; if (!k) return; for (const a of [k.cesme, k.yagmur]) if (a && a.durdur) a.durdur(); if (k.isin) k.isin.kapat(0.4); }
  // the shell's big-win tiers (MEGA, EPIC) arrive through the sound hook: each tier hits the scene again
  function kutlamaKademe(ad) {
    if (!kutlama || ad === 'bigwin_1') return;
    S.Efekt.sarsinti(ad === 'bigwin_max' ? 12 : 7, 0.35); kk.lamba.tepki('sars'); kk.logo.tepki('sars');
    if (ad !== 'bigwin_2') tepki('cokus', { oncelik: 9 });
  }

  // ---- clip effect events -> particles (Sahne.Efekt). Point: the part named in the event, in the effect layer.
  const FX = { kivilcim: ['kivilcim', 8], toz: ['toz', 5], isilti: ['isilti', 4], damla: ['kivilcim', 4], yildiz: ['isilti', 8], lastik_kopma: ['kirik', 5], banknot: ['para', 4],
    halka: null, isin: ['isilti', 6], neon: ['kivilcim', 6], murekkep: ['toz', 6], konfeti: ['kirik', 10], kocan_dusme: ['toz', 4], etiket_yuz: ['isilti', 3] };
  function fxOlay(e, aktor) {
    if (!e) return; const ad = e.name, d = e.data || {};
    const k = aktor || e.kukla || null; SO.sayac.fx++;
    const nokta = () => { if (!k) return null; return kuklaEfekt(k, d.parca || d.part || (k.rig && k.rig.parts[1] && k.rig.parts[1].name), 0, 0); };
    switch (ad) {
      case 'sarsinti': S.Efekt.sarsinti(d.guc || 4, 0.25); return;
      case 'ray_vurus': S.Efekt.sarsinti(3, 0.18); return;
      case 'senet_damga': { const p = kuklaEfekt(M.on, 'parmak2', 0, 40); if (p) S.Efekt.patlat('toz', p.x, p.y, { adet: 8, renk: 0x17131c }); return; }
      case 'cekmece': { const p = S.katman.efekt.toLocal(sar.yazarkasa.toGlobal({ x: 132, y: 520 })); S.Efekt.patlat('para', p.x, p.y, { adet: 10 }); return; }
      case 'odak': { const p = kuklaEfekt(M.lup, 'lup_halka', 9, 0); if (p) S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 70 * durum.s, renk: 0xcfe9ff, sure: 0.3 }); return; }
      case 'etiket_yaz': if (st) etiketYaz(st.deger); return;
      case 'etiket_uc': case 'mercek_titre': case 'iou_yaz': return;
      case 'halka': { const p = nokta(); if (p) S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 50 * durum.s, renk: 0xfff0b0, sure: 0.35 }); return; }
    }
    const f = FX[ad]; if (!f) return; const p = nokta(); if (!p) return;
    S.Efekt.patlat(f[0], p.x, p.y, { adet: f[1] });
  }
  SO.etiketVarDeger = v => SO.etiketVar && lupSayi && lupSayi.metin === 'x' + v;

  // ---- what the shell tells the stage ----
  function slam() { if (!st || st.slam) return; st.slam = true; tahta.slam(); S.saat.slam(true); }
  function skip() { if (!st || !st.bonus) return; st.gec = true; tahta.slam(); S.saat.skip(true); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; tahta.turbo = durum.turbo > 0 || durum.hizli; S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 1.8 : durum.turbo === 1 ? 1.25 : 1)); }
  function bosta(d) { if (M && d === 'bosta' && /beklenti/.test(M.arka.durum || '')) birak(); }
  // 15 s without a round: the pawnbroker dozes off (TASARIM 6c state 11)
  function bostaSay(dt) { if (!M) return; if (durum.mesgul || (root.Kabuk && root.Kabuk.son && root.Kabuk.son.durum && root.Kabuk.son.durum().bekleyen)) { bosSure = 0; return; } bosSure += dt; if (bosSure > 15000) { bosSure = 0; tepki('uyuklama'); } }
  // a tap on the eye: the pawnbroker blinks hard and frowns at the finger (state 10)
  function gozDokunus(host) {
    if (!host || !host.addEventListener) return;
    root.addEventListener('pointerdown', ev => {
      if (!M || !blok) return; const cv = S.app && S.app.canvas; if (!cv) return; const r = cv.getBoundingClientRect();
      const g = blok.toLocal({ x: ev.clientX - r.left, y: ev.clientY - r.top });
      if (Math.hypot(g.x - 640, g.y - 58) < 60) { M.arka.bak(g.x, g.y); tepki('durtulme'); ses('ogre_poke'); bosSure = 0; }
    }, { passive: true });
  }
  // the stage's sound filter (Sahne.sfx is bound here by oyun.js): one landing sound per reel (the stage plays it), one
  // symbol win sound per kind per spin, the board's generic names mapped, the clips' fields turned into engine options
  const YUT = new Set(['win', 'drop_out', 'drop_land', 'pop', 'transform']);
  const ALAN = ['vol', 'semis', 'rate', 'pan', 'delay', 'dur', 'tier', 'step', 'body', 'send'];
  function sesSuz(ad, op) {
    const Ses = root.Ses; op = op || {};
    if (YUT.has(ad)) return null;
    if (/^(land_|scatter_land_)/.test(ad) && !op._oyun) return null;
    const o = {}; for (const k of ALAN) if (op[k] != null) o[k] = op[k];
    switch (ad) {
      case 'anticipation': SO.sesGunluk.push(ad); return Ses ? Ses.dongu('anticipation', { rate: antSay++ ? 1.08 : 1 }) : null;
      case 'anticipation_end': if (Ses) Ses.dur('anticipation', 0.08); break;
      case 'reel_stop': { const r = op.reel | 0; o.pan = (r - 2) * 0.3; o.semis = r * 0.5; break; }
      case 'tag_flip': o.semis = [0, 2, 4, 7, 9][(st && st.sesKademe) | 0]; break;
      case 'ogre_pain': o.semis = -((st && st.damgaKademe) | 0); break;
      case 'win_cash': case 'win_eye': case 'win_tooth': case 'win_ring': if (spinSes.has(ad)) return null; spinSes.add(ad); o.tier = o.tier == null ? 1 : o.tier; o.delay = 0.08; break;
    }
    SO.sesGunluk.push(ad); if (SO.sesGunluk.length > 600) SO.sesGunluk.shift();
    return Ses ? Ses.cal(ad, o) : null;
  }

  Object.assign(SO, { yukle, yerlestir, oynat, slam, skip, hiz, bosta, kutu, tahtaKutu, OLAY, SEMBOLLER, sesSuz, kutlamaKademe, tepki });
  // live getters (Object.assign would copy the values of the moment: null before yukle)
  Object.defineProperties(SO, { tahta: { get: () => tahta }, maskot: { get: () => (M ? M.arka : null) }, kuklalar: { get: () => M }, sahneKuklalari: { get: () => kk }, durum: { get: () => durum }, st: { get: () => st } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
