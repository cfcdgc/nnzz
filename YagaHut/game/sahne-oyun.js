/* sahne-oyun.js — Bonelegs (AW18): the stage, built on the shared stage core (game/sahne/, a copy of kits/sahne).
   The board IS the front wall of Baba Yaga's hut on chicken legs: the 5 x 5 board lives inside the hut puppet, between its
   floor and its log frame, and follows the floor's transform every frame (the hut stamps, the board stamps with it).
     1. SahneOyun.yukle()      Sahne.kur + atlases + clip definitions (game/anim) + background + hut + lanterns + board
     2. SahneOyun.yerlestir()  fits the scene into the free area the shell reports (16:9 and 9:16 arrangements)
     3. SahneOyun.oynat()      the event player: one handler per engine event (math/EVENTS.md), in the book's order
     4. transitions and celebrations: the hut turns its back for a bonus, the lanterns throw fireballs, big wins
   The stage never touches the bar, the balance or a card: it calls the hooks the shell hands to playRound (ui-core API.md §3).
   It never formats money: SahneOyun.para is set by oyun.js (the shell's formatter, every decimal the RGS pays).          */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const PX = () => root.PIXI;
  const E = () => root.Motor;
  const SEMBOLLER = ['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1', 'W', 'We', 'S', 'X'];
  const DOLGU = ['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1'];   // the rushing strip never shows BONUS, Wild or STOMP
  const ATLASLAR = ['sym', 'fener', 'kulube', 'bonus', 'sahne', 'fx'];
  const HUCRE = 100;                                    // one cell of the board in hut design px
  const TAHTA_Y = -272;                                 // board centre relative to the hut floor's pivot (anim/OKU.md §3)
  const DORMER = { x: 0, y: -573.5 };                   // the round dormer window (total multiplier) in floor space
  const ESIK = { x: 0, y: -14 };                        // the sill (spin amount) in floor space
  const KUTU = { x: 305, y: 0, w: 670, h: 640 };        // hut frame + roof in the 1280 x 720 scene (the "board" the shell must keep free)
  const BACAK_DX = 72;                                  // portrait: the legs are tucked in by this much (design px) so the hut fits 9:16
  const AY = { x: 920, y: 113 };                        // the moon of the background plate (1280 x 720 cover)
  const IZ = { L1: 0x1fb5a8, L2: 0x3b82e6, L3: 0xd64aa0, L4: 0x8fc43a, L5: 0xee7d1a, H5: 0xf1ead8, H4: 0x2fd36b, H3: 0xf6c431, H2: 0xe0303e, H1: 0x8a6cff };
  const TON = { turn: [0xff6a3a, 0.26, 0.4], scorch: [0xff4a1c, 0.36, 0.5], rider: [0x4aa36a, 0.55, 0.72], ride: [0xffa050, 0.16, 0.3], mystery: [0x9a7aff, 0.24, 0.45] };
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));                        // development: game clock multiplier (fast behaviour tests)
  // engine event -> the sounds its handler plays (tools/ses-adlari.js checks every one of them against the manifests)
  const OLAY_SES = {
    mystery: ['mystery_open', 'mystery_reveal', 'mystery_blank', 'witch_cackle', 'witch_grumble'],
    reveal: ['reel_stop', 'scatter_land_1', 'scatter_land_2', 'scatter_land_3', 'anticipation', 'anticipation_end', 'hut_nervous', 'lantern_out'],
    mortar: ['mortar_flight', 'ember_trail', 'wall_burst', 'hut_squawk', 'skull_ignite_small', 'skull_ignite_mid', 'skull_ignite_big', 'skull_step_up'],
    stomp: ['stomp', 'skull_step_up', 'skull_ignite_small', 'hut_cluck'],
    win: ['run_win', 'run_win_four', 'run_win_five', 'cross_win', 'sym_win_h1', 'sym_win_h2', 'sym_win_h3', 'sym_win_h4', 'sym_win_h5', 'mult_fly', 'mult_add', 'mult_slam', 'count_tick', 'hut_cluck'],
    trigger: ['bonus_trigger'],
    fsTrigger: ['hut_stand', 'hut_turn', 'hut_sit', 'bonus_card', 'bonus_sig_turn', 'bonus_sig_scorch', 'bonus_sig_rider', 'bonus_sig_ride', 'music:bonus', 'music:hidden'],
    fsSpin: ['fs_spin_tick'],
    addSpins: ['retrigger'],
    wincap: ['bigwin_max'],
    fsEnd: ['bonus_outro', 'egg_lay', 'egg_crack', 'lantern_out', 'music:base'],
    finalWin: ['bigwin_big', 'bigwin_mega', 'bigwin_epic', 'count_loop', 'count_end', 'witch_cackle', 'skull_fizzle', 'witch_grumble'],
    bosta: ['ambience', 'hut_idle_creak', 'hut_snore', 'crow_caw'],
  };

  const SO = { hazir: false, para: v => String(v), esikler: { big: 20, mega: 50, epic: 200 }, OLAY_SES,
    sayac: { tur: 0, olay: {}, kutlama: 0, gecis: 0, ucus: 0, fener: 0, ates: 0, donus: 0 }, sesGunluk: {} };
  const ZEMIN_Z = 6;   // the floor part's z in the three hut definitions (the frame is 10, nothing between)
  let Y = null, tahta = null, dunya = null, tahtaKap = null, ustKap = null, logo = null, bg = null, sahneK = [], fenerler = [];
  let yuzler = null, aktif = null, varyant = null, bekleyenVaryant = null, bolge = null, rakam = null, pencere = null, esik = null;
  let tanim = {}, durum = { bonus: null, turbo: 0, hizli: false, mesgul: false, yuz: 'on' }, st = null, kutlama = null;
  const fenerDeger = [0, 0, 0, 0, 0, 0];

  // ---- coordinate helpers: everything effects need lives in the effect layer (design px)
  const ef = (kap, x, y) => S.katman.efekt.toLocal(kap.toGlobal({ x, y }));
  const hucreXY = (c, r) => ({ x: -200 + HUCRE * c, y: TAHTA_Y - 200 + HUCRE * r });     // a cell centre in floor space
  const hucreEf = (c, r) => { const p = hucreXY(c, r); return ef(ustKap, p.x, p.y); };
  const fenerEf = i => { const f = fenerler[i], p = f.nokta('skull', 0, -6) || { x: 0, y: -104 }; return ef(f.view, p.x, p.y); };
  const pencereEf = () => ef(ustKap, DORMER.x, DORMER.y);
  const esikEf = () => ef(ustKap, ESIK.x, ESIK.y);
  const kul = () => aktif;                                               // the hut face on screen
  const toplam = arr => { const t = arr.reduce((a, b) => a + b, 0); return t > 0 ? t : 1; };

  // =====================================================================================================================
  // 1. loading and building
  // =====================================================================================================================
  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: 0x0b0a12 });
    S.saat.setSpeed(HIZ);
    ilerleme(0.1);
    SO.dokular = await S.doku.yukle({ taban: 'assets/', dosyalar: ['bg/orman.jpg', 'logo'], atlaslar: ATLASLAR });
    ilerleme(0.45);
    const oku = async yol => { const r = await fetch(yol); if (!r.ok) throw new Error('not found: ' + yol); return r.json(); };
    const dosyalar = ['maskot', 'maskot-bonus', 'maskot-atli', 'fener', 'fener-b', 'havan', 'atli'];
    const [yer, ...defs] = await Promise.all(['assets/yerlesim.json'].concat(dosyalar.map(f => 'anim/' + f + '.json'), SEMBOLLER.map(id => 'anim/semboller/' + id + '.json')).map(oku));
    SO.yer = yer; dosyalar.forEach((f, i) => { tanim[f] = defs[i]; });
    SEMBOLLER.forEach((id, i) => S.Sembol.tanimla(id, defs[dosyalar.length + i]));
    // the lantern's hanging plaque carries the painted value (it is hidden in the clip file; the scene shows it)
    for (const f of ['maskot-bonus', 'maskot-atli']) { const d = JSON.parse(JSON.stringify(tanim[f])); for (const p of d.parts) if (p.name === 'door') p.y -= 30; tanim[f] = d; }
    for (const f of ['fener', 'fener-b']) { const d = JSON.parse(JSON.stringify(tanim[f])); for (const p of d.parts) if (p.name === 'plaque') p.hide = false; tanim[f] = d; }
    rakam = await rakamAtlasi(o.ui || 'ui/');
    ilerleme(0.7);
    arkaKur(); dunyaKur(); tahtaKur(); fenerKur(); kulubeKur('land'); hayatKur();
    S.dinle('fit', diz); diz();
    S.every(senkron, { ambient: false });                  // after the puppets (ambient jobs run first): the board follows the floor
    S.test.kaydet('oyun', () => ({ bonus: durum.bonus, yuz: durum.yuz, turbo: durum.turbo, mesgul: durum.mesgul, sayac: SO.sayac, maskot: aktif ? aktif.durum : null,
      fener: fenerDeger.slice(), kutlama: !!kutlama, kutu: kutu(), varyant, muzik: durum.muzik || 'base', pencere: pencere ? pencere.metin : '', esik: esik ? esik.metin : '' }));
    ilerleme(1); SO.hazir = true;
  }

  // the kit's painted numerals (ui/gorunum/boya/rakam.webp): digits, ×, $, €, G, C, S, comma and point
  async function rakamAtlasi(ui) {
    const P = PX();
    try {
      const j = await (await fetch(ui + 'gorunum/boya/rakam.json')).json(), t = await P.Assets.load(ui + 'gorunum/boya/rakam.webp'), at = {};
      for (const [ch, g] of Object.entries(j.glyphs)) if (g.w) at[ch] = new P.Texture({ source: t.source, frame: new P.Rectangle(g.x, g.y, g.w, j.line) });
      if (at['×']) at.x = at['×'];
      return at;
    } catch (e) { console.warn('sahne-oyun: painted numerals missing', e); return null; }
  }
  const sayi = (yuk, o) => S.Efekt.sayi(rakam, Object.assign({ yukseklik: yuk, aralik: -0.1 }, o));
  const paraMetni = h => String(SO.para(h)).replace(/[^0-9.,$€GCS ]/g, '').trim();

  // ---- background: the painted forest plate (cover, a slow drift), fog bands, the moon's halo, fireflies, falling leaves
  function arkaKur() {
    const P = PX(), K = S.katman.arka, Ef = S.Efekt;
    bg = new P.Sprite(S.doku.al('bg/orman.jpg')); bg.anchor.set(0.5); K.addChild(bg);
    // the two screen corners beside the control bar (outside the world box): fireflies over the painted ground there too
    const kose = [0, 1].map(() => Ef.yayici('koz', { x: -9999, y: -9999, oran: 1.4, alan: [220, 110], renk: [0xfff3a0, 0xb8ff6a], olcek: [0.08, 0.15], katman: K }));
    SO.arka = { bg, kose };
    S.every((dt, t) => { if (bg.k === undefined) return; const s = t / 1000; bg.position.set(bg.cx + 14 * Math.sin(s / 7.3) + 6 * Math.sin(s / 2.9), bg.cy + 7 * Math.sin(s / 9.1 + 1)); bg.scale.set(bg.k * (1.06 + 0.012 * Math.sin(s / 5.7))); });
  }
  function arkaCiz() {
    const g = Y.gorunen; bg.k = Math.max(g.w / bg.texture.width, g.h / bg.texture.height); bg.cx = g.x + g.w / 2; bg.cy = g.y + g.h / 2;
    bg.position.set(bg.cx, bg.cy); bg.scale.set(bg.k * 1.06);
    const [l, r] = SO.arka.kose; l.x = g.x + 120; r.x = g.x + g.w - 120; l.y = r.y = g.y + g.h - 70;
  }
  // ambient life that sits in the scene (fog, halo, fireflies, leaves, crow calls): built once, in the world's space
  function hayatKur() {
    const Ef = S.Efekt, K = dunya.ortam;
    SO.hayat = {
      sis: [Ef.ortam.sis({ y: 430, yukseklik: 260, hiz: 16, alfa: 0.26, renk: 0xb9c8e8, kat: 2, katman: K }), Ef.ortam.sis({ y: 560, yukseklik: 220, hiz: -11, alfa: 0.22, renk: 0x8fa2c8, kat: 1, katman: K })],
      bulut: Ef.ortam.sis({ y: 40, yukseklik: 230, hiz: 10, alfa: 0.2, renk: 0xdfe8ff, kat: 2, katman: dunya.gok }),
      hale: Ef.hale(AY.x, AY.y, { yaricap: 120, renk: 0xdfe8ff, nabiz: 0.2, katman: dunya.gok }),
      isik: [Ef.ortam.titrekIsik(150, 300, { yaricap: 230, renk: 0xff8a3c, guc: 0.32, katman: K }), Ef.ortam.titrekIsik(1140, 260, { yaricap: 230, renk: 0xff8a3c, guc: 0.3, katman: K })],
      bocek: [Ef.yayici('koz', { x: 220, y: 380, oran: 2.2, alan: [380, 300], renk: [0xfff3a0, 0xb8ff6a], olcek: [0.08, 0.18], katman: K }),
        Ef.yayici('koz', { x: 1060, y: 360, oran: 2.2, alan: [380, 300], renk: [0xfff3a0, 0xb8ff6a], olcek: [0.08, 0.18], katman: K }),
        Ef.yayici('koz', { x: 640, y: 110, oran: 1.2, alan: [900, 120], renk: [0xfff3a0, 0xdfe8ff], olcek: [0.06, 0.14], katman: K }),
        // the corners and the far edges (sky, trunks, ferns) get their own fireflies: nothing on screen stands still for 4 s
        ...[[110, 90], [1170, 90], [60, 560], [1220, 560], [40, 330], [1240, 330]].map(([x, y]) => Ef.yayici('koz', { x, y, oran: 1.6, alan: [240, 220], renk: [0xfff3a0, 0xb8ff6a], olcek: [0.08, 0.16], katman: K }))],
      yasam: Ef.ortam.yasam({ aralik: [1.6, 3.2], ilk: 1, olaylar: [
        { agirlik: 3, yap: () => Ef.patlat('tema', 20 + Math.random() * 300, -20, { adet: 1, doku: 'fx/leaf', hiz: [10, 40], yercekimi: 60, olcek: [0.35, 0.5], katman: K, ambient: true }) },
        { agirlik: 3, yap: () => Ef.patlat('tema', 900 + Math.random() * 330, -20, { adet: 1, doku: 'fx/leaf', hiz: [10, 40], yercekimi: 60, olcek: [0.35, 0.5], katman: K, ambient: true }) },
        { agirlik: 1, yap: () => { if (!durum.mesgul) sesCal('crow_caw', { vol: 0.7 }); } }] }),
    };
  }

  // ---- the world: one container in hut design space (the 1280 x 720 scene); layout scales and moves it as a whole
  function dunyaKur() {
    const P = PX();
    dunya = new P.Container(); dunya.label = 'dunya'; S.katman.sahne.addChild(dunya);
    for (const ad of ['gok', 'arkaSahne', 'fenerKap', 'ortaSahne', 'ortam', 'kulubeKap', 'onSahne']) { const c = new P.Container(); c.label = ad; dunya.addChild(c); dunya[ad] = c; }
    // scenery: the painted trunks, mounds, ferns and branches as three still puppets with slow sway clips
    const parts = SO.yer.sahne, salin = { trunkL: 0.7, trunkR: -0.6, branchL: 3.4, branchR: -3, fernL: 3.2, fernR: -3, grassR: 3.5, leavesL: 3.5, shroomsL: 1.4, shroomR: 1.6, moundL: 0.8, moundR: -0.8, rootR: 1 };
    const def = (lo, hi, ad) => { const ps = parts.filter(p => p.z >= lo && p.z < hi), tracks = {};
      ps.forEach((p, i) => { if (salin[p.name]) { const a = salin[p.name], T = 3.4 + i * 0.7; tracks[p.name] = { rot: [[0, 0], [T / 2, a], [T, 0]] }; } });
      const dur = 3.4 + ps.length * 0.7;
      return { name: ad, size: [1280, 720], parts: ps.map(p => Object.assign({}, p, { tex: p.tex })), clips: { idle: { dur, loop: true, tracks } }, initial: 'idle', states: { idle: {} } }; };
    for (const [lo, hi, kap] of [[0, 5, 'arkaSahne'], [5, 30, 'ortaSahne'], [30, 99, 'onSahne']]) {
      const k = S.Kukla.olustur(def(lo, hi, 'sahne' + lo), {}); k.boyut(1280, 720); k.view.position.set(640, 360); dunya[kap].addChild(k.view); sahneK.push(k);
    }
    logo = new P.Sprite(S.doku.al('logo')); logo.label = 'logo'; S.katman.on.addChild(logo);
  }

  // ---- the board: Sahne.Tahta with the real symbol actors, 5 x 5 cells of 100, no gap (the hut's planks are the seams)
  function tahtaKur() {
    const P = PX();
    tahtaKap = new P.Container(); tahtaKap.label = 'tahtaKap';
    ustKap = new P.Container(); ustKap.label = 'ustKap';
    const derz = new P.Graphics(); for (let c = 1; c < 5; c++) derz.rect(-250 + c * HUCRE - 1, TAHTA_Y - 250, 2, 500).fill({ color: 0x211a2a, alpha: 0.9 }); tahtaKap.addChild(derz);
    tahta = S.Tahta.olustur({ cols: 5, rows: 5, cell: [HUCRE, HUCRE], gap: 0, mod: 'makara', dolgu: DOLGU,
      sembolYap: id => { const a = S.Sembol.olustur(id); if (a.on) a.on('fx', e => fx(e, a)); return a; },
      etiketYap: (metin, k) => sayi(Math.round(k.ch * 0.34)).kur(metin).view,
      vurguRenk: 0xffb347, karartRenk: 0x3a3442 });
    tahta.view.position.set(0, TAHTA_Y); tahtaKap.addChild(tahta.view);
    tahta.koy(ilkTahta());
    tahta.dinle('makaraDurdu', m => { kul() && kul().oyna('reel_stop', { ek: true }); scatterSay(m.c); });
    tahta.dinle('beklenti', b => {
      const k = kul(); if (!k) return;
      if (b.acik) { k.tepki('anticipate'); const p = hucreXY(b.c, 2); k.bak(640 + p.x, 614 + p.y); if (!st || !st.sinirli) { sesCal('hut_nervous'); if (st) st.sinirli = true; } }
      else { k.birak(); k.bak(null); }
    });
    // the dormer's total multiplier and the sill's amount: painted numerals that ride on the hut
    pencere = sayi(46, { bicim: v => 'x' + Math.round(v) }); pencere.view.position.set(DORMER.x, DORMER.y); pencere.view.visible = false; ustKap.addChild(pencere.view);
    esik = sayi(50, { bicim: v => paraMetni(Math.round(v)) }); esik.view.position.set(ESIK.x, ESIK.y); esik.view.visible = false; ustKap.addChild(esik.view);
    SO.ucusKap = new P.Container(); SO.ucusKap.label = 'ucus'; ustKap.addChild(SO.ucusKap);
  }
  const ilkTahta = () => [['L5', 'H5', 'L4', 'H2', 'L1'], ['H1', 'L3', 'H4', 'L2', 'S'], ['L1', 'W', 'L5', 'H3', 'L4'], ['H2', 'L2', 'S', 'L3', 'H5'], ['L4', 'H3', 'L1', 'H1', 'H4']];

  // ---- the six skull lanterns (3 left, 3 right), one clip set used six times; the value hangs on the plaque
  function fenerKur() {
    SO.yer.fener.forEach((L, i) => {
      const f = S.Kukla.olustur(tanim[i === 1 || i === 4 ? 'fener-b' : 'fener'], { tohum: 3 + i }); f.boyut(160, 460);
      f.yer = L; f.on('fx', e => fx(e, f)); f.sayi = sayi(30, { bicim: v => 'x' + Math.round(v) }); f.sayi.view.visible = false; f.view.addChild(f.sayi.view);
      dunya.fenerKap.addChild(f.view); fenerler.push(f);
    });
  }
  function fenerYerlestir(port, sx) {
    fenerler.forEach((f, i) => {
      const L = f.yer;
      if (!port) { f.view.scale.set(1); f.view.position.set(L.origin[0] + 80, L.origin[1] + 230); return; }
      // portrait: a row of three skulls on each side of the logo, above the roof (positions in world space from sx)
      const k = sx.k, sol = i < 3, j = i % 3, x = sol ? sx.x0 + j * sx.ara : sx.x1 - (2 - j) * sx.ara, y = sx.y + (j === 1 ? -sx.ara * 0.18 : 0);
      f.view.scale.set(k); f.view.position.set(x, y + 104.2 * k);
    });
  }

  // ---- the hut: three faces (front, back for the bonuses and Mystery, back crouched for Black Rider's Hour); one is shown
  function kulubeTanimi(ad, port) {
    if (!port) return tanim[ad];
    const d = JSON.parse(JSON.stringify(tanim[ad]));
    for (const p of d.parts) if (!p.parent && /L$/.test(p.name) && /^(thigh|tuft|dust)/.test(p.name)) p.x += BACAK_DX; else if (!p.parent && /R$/.test(p.name) && /^(thigh|tuft|dust)/.test(p.name)) p.x -= BACAK_DX;
    return d;
  }
  function kulubeKur(v) {
    const eski = yuzler, port = v === 'port';
    yuzler = {};
    for (const [ad, f] of [['on', 'maskot'], ['arka', 'maskot-bonus'], ['atli', 'maskot-atli']]) {
      const k = S.Kukla.olustur(kulubeTanimi(f, port), { tohum: 11 }); k.boyut(1280, 720); k.view.position.set(640, 360); k.view.label = 'kulube-' + ad;
      k.ad = ad; k.on('fx', e => fx(e, k)); k.view.visible = false; dunya.kulubeKap.addChild(k.view); yuzler[ad] = k;
    }
    if (eski) for (const k of Object.values(eski)) k.yokEt();   // yokEt() takes the board out first (araya), it survives the old faces
    varyant = v; yuzGoster(durum.yuz || 'on', true);
  }
  // show a face: the board moves into that puppet (between its floor and its frame), the overlay above its frame
  function yuzGoster(ad, sessiz) {
    const k = yuzler[ad]; if (!k) return;
    for (const y of Object.values(yuzler)) y.view.visible = y === k;
    // Kukla.araya (definition space): the board after the floor (z 6) and before the frame (z 10), the overlay above every part
    if (aktif && aktif !== k && aktif.view) { aktif.ayir(tahtaKap); aktif.ayir(ustKap); }
    k.araya(tahtaKap, ZEMIN_Z, { uzay: 'tanim' }); k.araya(ustKap, 1e3, { uzay: 'tanim' });
    aktif = k; durum.yuz = ad; senkron();
    if (!sessiz) SO.sayac.donus++;
  }
  // every frame, after the puppets: the board containers take the floor's transform (Pixi 8: localTransform is lazy)
  function senkron() {
    const k = aktif; if (!k || !k.view || k.view.destroyed) return;
    const floor = k.parca('floor'); if (!floor) return;
    floor.updateLocalTransform(); tahtaKap.setFromMatrix(floor.localTransform); ustKap.setFromMatrix(floor.localTransform);
    // the value rides on the plaque: its drawn centre (bounds, in the lantern's space) and its swing (the part's x axis)
    for (const f of fenerler) if (f.sayi.view.visible) { const pl = f.parca('plaque'); if (!pl || !pl.visible) continue; const bb = pl.getBounds(), c = f.view.toLocal({ x: bb.x + bb.width / 2, y: bb.y + bb.height * 0.56 }), a = f.nokta('plaque', 0, 0), b = f.nokta('plaque', 1, 0);
      f.sayi.view.position.set(c.x, c.y); if (a && b) f.sayi.view.rotation = Math.atan2(b.y - a.y, b.x - a.x);
      // a long value (x500) is narrowed to 82 % of the plaque's drawn width (measured once per new text, not per bounce frame)
      if (f._sm !== f.sayi.metin) { const ws = Math.hypot(f.view.worldTransform.a, f.view.worldTransform.b) || 1, pw = bb.width / ws * 0.82, lw = f.sayi.genislik || f.sayi.view.getLocalBounds().width;
        if (lw > 0) { f.sayi.view.scale.set(lw > pw ? pw / lw : 1); f._sm = f.sayi.metin; } } }
  }

  // =====================================================================================================================
  // 2. layout: the shell reports the free rectangle above the bar; 16:9 keeps the painted composition, 9:16 restacks it
  // =====================================================================================================================
  function diz() {
    Y = S.yerlesim; if (!Y || !dunya) return;
    let f = { x: Y.gorunen.x, y: Y.gorunen.y, w: Y.gorunen.w, h: Y.gorunen.h * 0.84 };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - Y.x) / Y.k, y: (bolge.free.y - Y.y) / Y.k, w: bolge.free.w / Y.k, h: bolge.free.h / Y.k };
    const port = Y.layout === 'port' || f.w < f.h * 0.9;
    const v = port ? 'port' : 'land';
    if (v !== varyant) { if (durum.mesgul) bekleyenVaryant = v; else kulubeKur(v); }
    const L = SO.yer.logo.yer16x9 || SO.yer.logo, lw = L[2];   // yerlesim.json: logo = { dosya, size, yer16x9: [x, y, w] }
    if (!port || varyant === 'land') {
      const s = Math.min(f.w / 1280, f.h / KUTU.h);
      dunya.scale.set(s); dunya.position.set(f.x + f.w / 2 - 640 * s, f.y + Math.max(0, (f.h - KUTU.h * s) / 2));
      fenerYerlestir(false);
      for (const k of sahneK) k.view.visible = true;
      logo.scale.set(lw * s / logo.texture.width); logo.position.set(dunya.x + L[0] * s, dunya.y + L[1] * s);
    } else {
      // 9:16: logo on top in the middle, three lanterns on each side of it, the hut (legs tucked in) under them
      const hutW = 1280 - 2 * (150 + BACAK_DX), bant = Math.min(f.h * 0.17, f.w * 0.33);
      const s = Math.min(f.w * 0.985 / hutW, (f.h - bant) / KUTU.h);
      // one group (logo, lantern row, hut down to its feet) set low in the free area (72 % of the slack above it); the lanterns sit
      // on the roof line so their stakes run down behind the roof
      const gtop = f.y + Math.max(0, f.h - bant - 720 * s) * 0.72, ust = gtop + bant;   // the hut stands low, near the bar (karar: ajan, bitirme)
      dunya.scale.set(s); dunya.position.set(f.x + f.w / 2 - 640 * s, ust);
      const lgW = Math.min(f.w * 0.42, bant * 2.1 * 640 / 304 * 0.5); logo.scale.set(lgW / logo.texture.width);
      const lgH = lgW * logo.texture.height / logo.texture.width;
      logo.position.set(f.x + f.w / 2 - lgW / 2, gtop + Math.max(4, (bant - lgH) * 0.35));
      // lanterns in world space: the skulls sit in the band, between the screen edge and the logo
      const kafa = Math.min(bant * 0.62, (f.w - lgW) / 2 / 3.3) / s, ara = kafa * 1.08;
      const toW = (x, y) => ({ x: (x - dunya.x) / s, y: (y - dunya.y) / s });
      const a = toW(f.x + f.w / 2 - lgW / 2 - kafa * s * 0.55, ust - kafa * s * 0.55), b = toW(f.x + f.w / 2 + lgW / 2 + kafa * s * 0.55, 0);
      fenerYerlestir(true, { k: kafa / 96, ara, x0: a.x - 2 * ara, x1: b.x + 2 * ara, y: a.y });
      for (const k of sahneK) k.view.visible = false;
    }
    arkaCiz(); SO.serbest = f; senkron();
    if (S.MANUAL) S.ciz();
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  // the hut's frame and roof (the "board") in CSS px: tests compare it with the shell's free area
  function kutu() {
    if (!Y || !dunya) return null; const s = dunya.scale.x * Y.k, x0 = Y.x + dunya.x * Y.k, y0 = Y.y + dunya.y * Y.k;
    return { x: x0 + KUTU.x * s, y: y0 + KUTU.y * s, w: KUTU.w * s, h: KUTU.h * s, olcek: s, hucre: HUCRE * s };
  }

  // =====================================================================================================================
  // effect hooks of the clips (anim/OKU.md §6): one place turns a clip's fx event into particles, shakes and swaps
  // =====================================================================================================================
  function fx(e, k) {
    const d = e.data || {}, Ef = S.Efekt, at = part => { const p = (part && k.nokta(part)) || { x: 0, y: 0 }; return ef(k.view, p.x, p.y); };
    try {
      switch (e.name) {
        case 'board_hide': tahtaKap.visible = false; ustKap.visible = false; break;
        case 'board_show': tahtaKap.visible = true; ustKap.visible = true; break;
        case 'face_swap': if (SO._swap) { const f = SO._swap; SO._swap = null; f(); } break;
        case 'board_shake': Ef.sarsinti((d.amp || 4) * dunya.scale.x, 0.32, { hedef: dunya }); break;
        case 'stomp_impact': case 'foot_tap': case 'turn_dust': case 'turn_hop': {
          if (d.soft) break;
          const yanlar = d.side === 'B' || e.name !== 'stomp_impact' && e.name !== 'foot_tap' ? ['L', 'R'] : [d.side || 'L'];
          for (const y of yanlar) { const p = at('foot' + y); Ef.patlat('toz', p.x, p.y + 30, { adet: e.name === 'stomp_impact' ? 12 : 6, katman: S.katman.efekt }); if (e.name === 'stomp_impact') Ef.patlat('tema', p.x, p.y, { adet: 3, doku: 'kulube/tuft', olcek: [0.25, 0.4], yercekimi: 500 }); }
          break; }
        case 'chimney_puff': { const p = at('chimney'); Ef.patlat('duman', p.x, p.y - 30, { adet: 4 }); break; }
        case 'chimney_sparks': { const p = at('chimney'); Ef.patlat('kivilcim', p.x, p.y - 30, { adet: d.big ? 26 : 12, yon: -90, yayilim: 60 }); break; }
        case 'claw_scratch': { const p = at('footL'); Ef.patlat('toz', p.x, p.y + 30, { adet: 3 }); break; }
        case 'wall_burst': { if (k === fenerler[0] || !k.ad) break; const s = d.side || 'L', p = ef(ustKap, s === 'R' ? 330 : -330, TAHTA_Y);
          Ef.patlat('tema', p.x, p.y, { adet: 8, doku: 'fx/splinter', olcek: [0.25, 0.45], yon: s === 'R' ? 0 : 180, yayilim: 80 }); if (s === 'B') { const q = ef(ustKap, 330, TAHTA_Y); Ef.patlat('tema', q.x, q.y, { adet: 8, doku: 'fx/splinter', olcek: [0.25, 0.45], yon: 0, yayilim: 80 }); } break; }
        case 'ignite': case 'step_up': case 'flare': { const p = at(d.part || 'flame_s'), col = d.tier === 'g' ? 0x9dffb0 : d.tier === 'b' ? 0xffb347 : 0xff8a3c;
          Ef.patlat('kivilcim', p.x, p.y, { adet: e.name === 'flare' ? 26 : 12, renk: [0xffffff, col] }); if (e.name !== 'step_up') Ef.sokHalkasi(p.x, p.y, { yaricap: 70, renk: col, sure: 0.4 }); break; }
        case 'lantern_out': { const p = at('skull'); Ef.patlat('duman', p.x, p.y - 20, { adet: 4 }); break; }
        case 'card_out': { const p = at('card'); Ef.patlat('isilti', p.x, p.y, { adet: 10, renk: [0xffffff, 0xb8ff8a] }); break; }
        case 'door_shut': { const p = at('door'); Ef.patlat('toz', p.x, p.y, { adet: 5 }); break; }
        case 'shiver': break;
        // symbol clips
        case 'win_peak': case 'sparks': case 'glint': { const p = at(d.part); Ef.patlat(e.name === 'glint' ? 'isilti' : 'kivilcim', p.x, p.y, { adet: 8, olcek: [0.3, 0.7] }); break; }
        case 'embers': case 'burn': case 'hiss': { const p = at(d.part); Ef.patlat('koz', p.x, p.y, { adet: 6, ambient: false }); break; }
        case 'ring': case 'ray_burst': case 'light_column': { const p = at(d.part); Ef.sokHalkasi(p.x, p.y, { yaricap: 60 * dunya.scale.x, renk: 0xffe9b0, sure: 0.35 }); break; }
        case 'drip': case 'splash': case 'dust': case 'scatter_land': { const p = at(d.part); Ef.patlat('toz', p.x, p.y + 20, { adet: 4, olcek: [0.12, 0.22] }); break; }
        case 'feathers': { const p = at(d.part); Ef.patlat('tema', p.x, p.y, { adet: 3, doku: 'fx/feather', olcek: [0.2, 0.32], yercekimi: 160 }); break; }
        case 'flame_column': case 'brand': case 'pop': case 'launch': { const p = at(d.part); Ef.patlat('kivilcim', p.x, p.y, { adet: 6, olcek: [0.25, 0.5] }); break; }
        default: break;                                        // ember_trail, hut_stomp, jaw_clack: the stage moves those itself
      }
    } catch (x) { console.error(x); }
  }

  // =====================================================================================================================
  // sound: every name passes here (stage clips, the board and the handlers) on its way to the shared engine
  // =====================================================================================================================
  let antiReels = new Set(), sonSlamStop = -1, bigTier = 0, sayimT = 0;
  function sesCal(ad, op) {
    SO.sesGunluk[ad] = (SO.sesGunluk[ad] || 0) + 1;
    const Ses = root.Ses; if (!Ses) return null;
    try { return Ses.cal(ad, op); } catch (e) { return null; }
  }
  function sesKoprusu(ad, op) {
    op = op || {};
    switch (ad) {
      case 'spin_start': if ('turbo' in op) return;          // the board's own call: the hut's spin_start clip plays the sound
        break;
      case 'reel_stop': {
        if (antiReels.has(op.reel)) return;
        if (op.slam) { const t = S.saat.game; if (t - sonSlamStop < 200) return; sonSlamStop = t; }
        return sesCal('reel_stop', { pan: ((op.reel || 0) - 2) * 0.22, semis: [0, 1, -1, 2, -2][op.reel || 0] * 0.5 });
      }
      case 'anticipation': antiReels.add(op.reel); SO.sesGunluk.anticipation = (SO.sesGunluk.anticipation || 0) + 1; if (root.Ses) root.Ses.dongu('anticipation'); return;
      case 'anticipation_end': if (root.Ses) root.Ses.dur('anticipation', 0.15); return sesCal('anticipation_end');
      case 'win': case 'pop': case 'transform': case 'drop_out': case 'drop_land': return;      // the board's generic names: the handlers play the game's own
      default: break;
    }
    if (op.chance !== undefined && Math.random() > op.chance) return;
    const o = {}; if (op.vol) o.vol = op.vol; if (op.rung !== undefined) o.semis = op.rung; if (op.flare) o.semis = 3; if (op.tier !== undefined) o.tier = op.tier;
    return sesCal(ad, o);
  }
  // the shell's moments (Kabuk.ses): the interface pack has no sound for them, the game's pack has
  function kabukSesi(ad, op) {
    const Ses = root.Ses;
    switch (ad) {
      case 'sayim': bigTier = 0; sesCal('bigwin_big'); SO.sesGunluk.count_loop = (SO.sesGunluk.count_loop || 0) + 1; if (Ses) Ses.dongu('count_loop'); sayimAcik = true; clearTimeout(sayimT);
        sayimT = setTimeout(sayimBitir, Math.max(400, ((op && op.sure) || 2) * 1000)); setTimeout(() => sesCal('witch_cackle'), 600); return;
      case 'kademe': bigTier++; return sesCal(bigTier === 1 ? 'bigwin_mega' : 'bigwin_epic');
      case 'maks': return sesCal('bigwin_max');
      case 'bonusKart': sesCal('bonus_card'); if (st && st.imza) sesCal(st.imza); return;
      case 'toplamKart': sesCal('egg_crack', { tier: 3 }); return;
      case 'mystery': return;                                  // the stage plays the reveal when the card turns
      default: return sesCal(ad, op);
    }
  }
  let sayimAcik = false;
  function sayimBitir() { clearTimeout(sayimT); if (root.Ses && sayimAcik) { root.Ses.dur('count_loop', 0.1); sesCal('count_end'); } sayimAcik = false; }
  function scatterSay(c) {
    if (!st || !st.hedef) return; const col = st.hedef[c]; if (!col || !col.includes('S')) return;
    st.scatter = (st.scatter || 0) + 1; const n = st.scatter;
    sesCal(n >= 3 ? 'scatter_land_3' : 'scatter_land_' + n, n > 3 ? { semis: (n - 3) * 2 } : undefined);
    const k = kul(); if (k) { const p = hucreXY(c, col.indexOf('S')); k.bak(640 + p.x, 614 + p.y); }
  }

  // =====================================================================================================================
  // 3. the event player (math/EVENTS.md)
  // =====================================================================================================================
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  const turboMu = () => durum.turbo > 0 || durum.hizli;

  // lanterns: light / step / max / out, the plaque shows the value, the dormer shows the sum
  function fenerAyarla(i, action, to, sessiz) {
    const f = fenerler[i]; if (!f) return; SO.sayac.fener++;
    if (action === 'out') { if (fenerDeger[i]) { f.tepki('out'); } fenerDeger[i] = 0; f.sayi.view.visible = false; return; }
    fenerDeger[i] = to;
    if (sessiz) { f.tepki('lit_' + to); } else f.tepki(action === 'light' ? 'light_' + to : action === 'step' ? 'step_' + to : 'flare_' + to);
    f.sayi.kur(to); f.sayi.view.visible = true;
    const kk = kul(); if (kk && !sessiz) { kk.tepki(i < 3 ? 'lantern_L' : 'lantern_R'); const p = f.view.position; kk.bak(p.x, p.y - 100); }
  }
  function fenerleriKur(arr, sessiz) {
    for (let i = 0; i < 6; i++) { const v = arr[i] || 0; if (v === fenerDeger[i]) continue; if (!v) fenerAyarla(i, 'out'); else fenerAyarla(i, 'light', v, sessiz); }
    pencereKur(toplam(arr), arr.some(Boolean));
  }
  function pencereKur(t, goster) { pencere.kur(t); pencere.view.visible = !!goster; pencere.view.alpha = 1; }
  async function fenerSondur() {
    const yanan = fenerDeger.map((v, i) => (v ? i : -1)).filter(i => i >= 0); if (!yanan.length) { pencere.view.visible = false; return; }
    yanan.forEach((i, n) => { if (n < 2) sesCal('lantern_out', { delay: n * 0.05 }); fenerAyarla(i, 'out'); });
    pencere.view.visible = false;
  }

  // the mortar: launch from its cell, fly along the row (55 ms per cell), burn the cells into ember Wilds, burst through the
  // wall, a fireball to the lantern of that side
  async function havanUc(e) {
    const k = kul(), yon = e.dir, c0 = e.c, r = e.r; SO.sayac.ucus++;
    const sira = e.cells.map(([c]) => c), yakilan = new Set(e.cells.map(([c, rr]) => c + ',' + rr));
    const w = tahta.aktor(c0, r); if (w && w.klipVar && w.klipVar('launch')) await w.oyna('launch');
    if (k) k.tepki(yon === 'L' ? 'mortar_L' : yon === 'R' ? 'mortar_R' : 'mortar_B');
    sesCal('mortar_flight');
    const kollar = yon === 'B' ? ['L', 'R'] : [yon];
    let seri = 0;
    const yak = (c, rr) => { const key = c + ',' + rr; if (!yakilan.has(key)) return null; yakilan.delete(key);
      sesCal('ember_trail', { semis: Math.min(12, seri++ * 2) });
      return tahta.degistir(c, rr, 'We', { anim: async ({ eski, yeni, eskiKap }) => { if (c === c0) eskiKap.visible = false; else if (eski.klipVar('pop')) eski.oyna('pop'); if (yeni.klipVar('ignite')) await yeni.oyna('ignite'); } }); };
    const isler = [yak(c0, r)];
    await Promise.all(kollar.map(async kol => {
      const h = S.Kukla.olustur(tanim.havan, { tohum: 5 }); h.boyut(HUCRE, HUCRE); SO.ucusKap.addChild(h.view);
      const p0 = hucreXY(c0, r); h.view.position.set(p0.x, p0.y - 10); if (kol === 'L') h.view.scale.x = -1;
      const hedefX = kol === 'L' ? -380 : 380, sure = Math.abs(hedefX - p0.x) / HUCRE * 0.055;
      const iz = S.Efekt.iz({ renk: 0xff7a2a, kalinlik: 22, katman: S.katman.efekt });
      const gecildi = new Set([c0]);
      await S.tween(sure, (u, raw) => {
        const x = p0.x + (hedefX - p0.x) * raw; h.view.position.x = x; const g = ef(ustKap, x, p0.y); iz.takip(g.x, g.y);
        // every column the mortar has reached by now burns (a long tick may cross more than one cell)
        const cx = Math.round((x + 200) / HUCRE);
        for (let c = 0; c <= 4; c++) if (!gecildi.has(c) && (kol === 'L' ? c < c0 && c >= cx : c > c0 && c <= cx)) { gecildi.add(c); const j = yak(c, r); if (j) isler.push(j); }
      }, S.ease.lin);
      iz.bitir();
      if (k) k.tepki(kol === 'L' ? 'wall_L' : 'wall_R'); else sesCal('wall_burst');
      await h.tepki('burst'); h.yokEt();
    }));
    if (k) k.birak();
    sesCal('hut_squawk');
    await Promise.all(isler);
    // the exits: a fireball from the wall to the lantern, which lights or climbs
    await Promise.all(e.exits.map(async (x, n) => {
      const kol = x.side || (x.lantern < 3 ? 'L' : 'R'), from = ef(ustKap, kol === 'L' ? -360 : 360, hucreXY(c0, r).y), to = fenerEf(x.lantern);
      await S.wait(n * 0.08);
      await S.Efekt.uc(from, to, { sprite: S.doku.al('fx/fireball'), renk: 0xff8a3c, sure: 0.32, yay: 60, olcekSon: 0.8, patlama: { adet: 8 } });
      fenerAyarla(x.lantern, x.action, x.to);
    }));
    pencereKur(e.total, e.lanterns.some(Boolean));
    await S.wait(0.3);
  }

  const OLAY = {
    // Mystery (first event), v1.1.0, the owner (28 Nov): no card row. The kit's Mystery card is NOT shown (hooks.mystery is
    // never called) and the stage never looks at e.kind: the buy spin tells the outcome. The BONUS land column by column;
    // with 2 on screen the reels still turning slow down (BEKLENTI: from what has stopped only); 3 / 4 / 5 start Turn, Hut,
    // Turn / Scorched Trail / Black Rider's Hour and the kit's bonus card names it. The empty outcome is one base spin with
    // 0-2 BONUS (natural odds). The hut stays front during the spin: it turns only when a bonus really starts.
    async mystery() {
      st.mystery = true; SO.sayac.mystery = (SO.sayac.mystery || 0) + 1;
      sesCal('witch_cackle', { vol: 0.8 });
      await S.wait(turboMu() ? 0.1 : 0.35);
    },
    // a spin: the reels run to the engine's board; lanterns of the last base spin go out first
    async reveal(e, sonraki, hooks) {
      const free = e.gameType === 'freegame';
      if (!free) hooks.spinStart({ first: st.ilk, free: false });
      st.ilk = false; st.son = e; st.scatter = 0; st.sinirli = false; st.spinAcik = true; antiReels = new Set();
      S.saat.slam(false); st.slam = false; esik.view.visible = false;
      if (!free) { fenerSondur(); } else fenerleriKur(e.lanterns, true);
      const k = kul(); if (k) k.tepki('spin_start');
      // Scorched Trail: the ember Wilds that stay are pinned while the reels run under them
      const sabit = []; if (free && st.kind === 'scorch') e.board.forEach((col, c) => col.forEach((id, r) => { if (id === 'We' && tahta.tahta()[c][r] === 'We') { tahta.yapistir(c, r, 'We', { ort: true, giris: false }); sabit.push([c, r]); } }));
      st.hedef = e.board; SO._tahtaSpin = true;
      await tahta.don(e.board, { turbo: turboMu(), beklenti: durum.turbo === 2 ? null : BEKLENTI });
      SO._tahtaSpin = false;
      for (const [c, r] of sabit) tahta.yapiskanKaldir(c, r);
    },
    mortar: (e) => havanUc(e),
    // STOMP: the X glows, the hut stamps its left foot (0.7 s), every burning lantern climbs a step
    async stomp(e) {
      const [c, r] = e.cell, x = tahta.aktor(c, r);
      if (x) x.oyna('win');
      const k = kul(); if (k) k.tepki('stomp');
      sesCal('hut_cluck', { delay: 0.2 });
      await S.wait(0.72);
      await S.seq.kademeli(e.ups, 0.1, u => fenerAyarla(u.lantern, u.action, u.to));
      pencereKur(e.total, true);
      await S.wait(0.45);
    },
    // the runs of the spin, all at once: ember bands over the rows and columns, the symbols play their win clips, the
    // unmultiplied sum on the board; then the lanterns throw fireballs to the dormer and a flame column brings base x total
    async win(e, sonraki, hooks) {
      const x = e.spinWin / 100, M = E();
      const specs = e.lines.map(l => ({ hucreler: M.lineCells(l), tur: 'dizi', renk: IZ[l.sym] || 0xffb347, l }));
      let iyi = specs[0]; for (const s of specs) if (s.l.pay > iyi.l.pay) iyi = s;
      const orta = iyi.hucreler[Math.floor((iyi.hucreler.length - 1) / 2)];
      iyi.etiket = { metin: paraMetni(e.mult > 1 ? e.base : e.spinWin), c: orta[0], r: orta[1] };
      const tier = x >= 200 ? 4 : x >= 20 ? 3 : x >= 5 ? 2 : x >= 1 ? 1 : 0;
      // sounds: one per run, rising; a double note where a row and a column cross; each high symbol once
      const say_ = {}; for (const s of specs) for (const [c, r] of s.hucreler) say_[c + ',' + r] = (say_[c + ',' + r] || 0) + 1;
      specs.forEach((s, i) => sesCal(s.l.n === 5 ? 'run_win_five' : s.l.n === 4 ? 'run_win_four' : 'run_win', { tier, delay: i * 0.09, semis: s.l.n === 3 ? Math.min(i, 6) : 0 }));
      Object.values(say_).filter(n => n > 1).slice(0, 3).forEach((n, i) => sesCal('cross_win', { tier, delay: 0.2 + i * 0.07 }));
      [...new Set(e.lines.map(l => l.sym))].filter(s => /^H/.test(s)).slice(0, 3).forEach((s, i) => sesCal('sym_win_' + s.toLowerCase(), { tier, delay: 0.25 + i * 0.12 }));
      const k = kul(); if (k) k.tepki(x >= SO.esikler.big ? 'win_big' : 'win_small');
      if (x >= 1 && x < SO.esikler.big) sesCal('hut_cluck', { delay: 0.4 });
      await tahta.kazanc(specs, { turbo: turboMu() });
      if (e.mult > 1 && !st.gec) await carpanIn(e);
      else if (x >= 1) { esik.kur(e.spinWin); esik.view.visible = true; }
      st.toplam += e.spinWin; hooks.win({ total: st.toplam });
      st.kazandi = true;
    },
    // BONUS symbols that start the bonus: they play their win clip under a pulsing frame, the hut gets ready
    async trigger(e) {
      sesCal('bonus_trigger');
      const k = kul(); if (k) k.tepki('anticipate');
      await tahta.kazanc({ hucreler: e.cells, tur: 'kume', renk: 0xb6ff2e, izYap: () => null }, { turbo: turboMu() });
      await S.wait(0.2); if (k) k.birak();
    },
    // the bonus starts: the hut stands up and turns its back (2.95 s), then the shell's bonus card; Wild Ride is one spin
    // with its own tone and no card (karar: ajan)
    async fsTrigger(e, sonraki, hooks) {
      st.bonus = e.kind; st.kind = e.kind; st.tabanKazanc = st.toplam; st.bonusPay = 0;
      if (e.kind === 'ride') { durum.bonus = 'ride'; ton('ride'); sesCal('bonus_sig_ride'); fenerleriKur(e.lanterns, true); return; }
      if (root.Ses && root.Ses.isit) root.Ses.isit(['hut_stand', 'hut_turn', 'hut_sit', 'bonus_card', 'bonus_sig_' + e.kind, 'bonus_outro', 'egg_lay', 'egg_crack', 'music:bonus']);
      st.imza = 'bonus_sig_' + e.kind;
      await bonusGecis(true, e);
      fenerleriKur(e.lanterns, false);
      await hooks.bonusStart({ kind: e.kind, spins: e.spins });
      st.imza = null;
    },
    fsSpin(e, sonraki, hooks) {
      if (st.bonus === 'ride') { hooks.spinStart({ first: st.ilk, free: false }); st.ilk = false; return; }   // Wild Ride: a single spin, no bonus counter
      hooks.fsSpin({ left: e.left }); hooks.spinStart({ first: false, free: true });
      sesCal('fs_spin_tick');
    },
    async addSpins(e, sonraki, hooks) {
      if (e.add > 0) { sesCal('retrigger'); hooks.retrigger({ added: e.add, left: e.left }); }
      await tahta.kazanc({ hucreler: e.cells, tur: 'kume', renk: 0xb6ff2e, izYap: () => null }, { turbo: turboMu() });
    },
    wincap(e, sonraki, hooks) { st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); S.Efekt.sarsinti(12, 0.5, { hedef: dunya }); },
    async fsEnd(e, sonraki, hooks) {
      if (st.gec) { S.saat.skip(false); tahta.kazancTemizle(true); if (st.son) tahta.koy(st.son.board); fenerleriKur(e.lanterns, true); }
      if (e.kind === 'ride') { durum.bonus = null; S.Efekt.renkKatmani().sifirla(0.5); st.bonus = null; return; }
      sesCal('bonus_outro');
      sesCal('egg_lay', { delay: 0.3 });
      const kart = hooks.bonusEnd({ kind: e.kind, win: e.win, total: st.toplam, skipped: st.gec, capped: st.tavan });
      toplamParilti();
      await kutla(e.win / 100, kart);
      await bonusGecis(false, e);
      st.bonus = null; st.gec = false; st.kartli = true;
    },
    // the end of the round: the shell counts BIG / MEGA / EPIC on its card; the stage stamps, flares and sparks behind it
    async finalWin(e, sonraki, hooks) {
      const kart = hooks.final({ win: e.win });
      if (st.kartli) await kart; else await kutla(e.win / 100, kart);
      sayimBitir();
    },
  };
  const scatterSayisi = ids => ids.filter(Boolean).reduce((n, col) => n + col.filter(x => x === 'S').length, 0);
  const BEKLENTI = { kosul: gorunen => scatterSayisi(gorunen) >= 2, tut: id => id === 'S' };     // tension only from what has stopped on screen

  // the multiplier: each burning lantern throws a fireball into the dormer (it pops), then one flame column to the sill
  async function carpanIn(e) {
    SO.sayac.ates++;
    const hedef = pencereEf(), yanan = fenerDeger.map((v, i) => (v ? i : -1)).filter(i => i >= 0);
    pencereKur(e.mult, true);
    await S.seq.kademeli(yanan, 0.11, async (i, n) => {
      sesCal('mult_fly');
      await S.Efekt.uc(fenerEf(i), hedef, { sprite: S.doku.al('fx/fireball'), renk: 0xffb347, sure: 0.38, yay: 90, patlama: { adet: 6 } });
      sesCal('mult_add', { semis: n }); pencere.view.scale.set(1.25); S.tween(0.2, k => pencere.view.scale.set(1.25 - 0.25 * k));
    });
    await S.wait(0.15);
    sesCal('mult_slam', { tier: e.spinWin >= 2000 ? 3 : 2 });
    const sill = esikEf();
    await S.Efekt.uc(hedef, sill, { renk: 0xffd27a, sure: 0.3, yay: 0, iz: { kalinlik: 46 }, patlama: { adet: 20 } });
    esik.kur(e.base); esik.view.visible = true;
    await esik.say(e.base, e.spinWin, { sure: turboMu() ? 0.3 : 0.7, ses: 'count_tick', sesAralik: 90 });
  }
  function toplamParilti() {
    const m = esikEf(), Ef = S.Efekt;
    Ef.patlat('isilti', m.x, m.y - 120, { adet: 28, alan: [420, 220], renk: [0xffffff, 0xffd34a], omur: [0.5, 1.1] });
    Ef.patlat('koz', m.x, m.y - 60, { adet: 18, renk: [0xffe9a0, 0xffb02a], alan: [300, 60], ambient: false });
  }

  /* oynat(round, hooks, ctx): plays one round's events in order. round.events is the engine's book. */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [];
    st = { toplam: 0, ilk: true, bonus: null, tavan: false, gec: false, slam: false, kartli: false, tabanKazanc: 0, son: null, ctx: ctx || {}, spinAcik: false, kazandi: false, mystery: false, mysteryBos: false };
    durum.mesgul = true; SO.sayac.tur++; S.saat.skip(false); S.saat.slam(false); dozeIptal();
    try {
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i];
        // a skipped bonus is NOT played faster: what is left is only added up, then the total card (shell rule)
        if (st.gec && st.bonus && e.type !== 'fsEnd') { if (e.type === 'win') st.toplam += e.spinWin; else if (e.type === 'wincap') { st.tavan = true; st.toplam = e.win; } else if (e.type === 'reveal') st.son = e; continue; }
        const h = OLAY[e.type]; say(e.type);
        if (h) await h(e, ev[i + 1], hooks); else console.warn('sahne-oyun: no handler for event "' + e.type + '"');
        // a spin ends when the next event is not a mortar, STOMP or win of the same spin
        const n = ev[i + 1];
        if (st.spinAcik && (!n || !['mortar', 'stomp', 'win'].includes(n.type))) spinBitti(hooks);
      }
    } finally {
      durum.mesgul = false; S.saat.skip(false); S.saat.slam(false); if (kutlama) kutlaBitir(); sayimBitir();
      if (bekleyenVaryant) { const v = bekleyenVaryant; bekleyenVaryant = null; kulubeKur(v); diz(); }
      dozeKur();
    }
  }
  function spinBitti(hooks) {
    st.spinAcik = false; const free = st.son && st.son.gameType === 'freegame';
    // an empty Mystery: the witch grumbles once the board has shown it (never before the reels stop)
    if (st.mystery && !free && !st.bonus && st.son && scatterSayisi(st.son.board) < 3 && !st.mysteryBos) { st.mysteryBos = true; sesCal('witch_grumble', { delay: 0.25 }); }
    if (!st.kazandi) {
      hooks.spinEnd({ win: 0, total: st.toplam });
      // "x N — no win": a lantern burned but there was nothing to multiply (base game only; bonus lanterns keep burning)
      if (!free && fenerDeger.some(Boolean) && !st.gec) { sesCal('skull_fizzle'); if (Math.random() < 0.5) sesCal('witch_grumble', { delay: 0.3 }); S.tween(0.6, k => { pencere.view.alpha = 1 - 0.6 * k; }); }
      else if (!free && kul() && Math.random() < 0.35) kul().tepki('lose');
    } else hooks.spinEnd({ total: st.toplam });
    st.kazandi = false;
    if (st.slam) S.saat.slam(false);
  }

  // =====================================================================================================================
  // 4. transitions and celebrations
  // =====================================================================================================================
  function muzik(ad) { durum.muzik = ad; SO.sesGunluk['music:' + ad] = (SO.sesGunluk['music:' + ad] || 0) + 1; if (root.Ses && root.Ses.muzik) root.Ses.muzik(ad); }
  function ton(kind) { const t = TON[kind]; if (t) S.Efekt.gecis.renk(t[0], { guc: t[1], vinyet: t[2], sure: 0.6 }); }
  // the hut turns: front clip to the side view, the faces swap there (the board moves into the other face), the other face
  // finishes the turn and sits down. board_hide / board_show come from the clips (shown again 2.22 s into the turn).
  async function donus(hedefYuz) {
    const k0 = kul(), k1 = yuzler[hedefYuz]; if (!k0 || !k1 || k0 === k1) return;
    SO.sayac.gecis++;
    let swapRes; const swapped = new Promise(r => { swapRes = r; });
    SO._swap = () => { yuzGoster(hedefYuz); k1.tepki(k1.ad === 'on' ? 'bonus_return' : 'bonus_arrive'); swapRes(); };
    k0.tepki(k0.ad === 'on' ? 'bonus_enter' : 'bonus_exit');
    await Promise.race([swapped, S.wait(2.2)]);
    if (SO._swap) SO._swap();                                    // a fallback when the clip's event is skipped (slam/skip ticks)
    tahtaKap.visible = true; ustKap.visible = true;
    await S.wait(0.5);
  }
  async function bonusGecis(ac, e) {
    const kind = e.kind;
    if (ac) {
      const hedefYuz = kind === 'rider' ? 'atli' : 'arka';
      ton(kind);
      if (st.donmus && kind === 'rider' && durum.yuz !== 'atli') { yuzGoster('atli', true); kul().tepki('bonus_arrive'); }
      else if (!st.donmus) await donus(hedefYuz);
      st.donmus = false; durum.bonus = kind;
      muzik(kind === 'rider' ? 'gizli' : 'bonus');
      if (kind === 'rider') atliGec();
    } else {
      durum.bonus = null;
      await fenerSondur();
      await donus('on');
      S.Efekt.renkKatmani().sifirla(0.6);
      muzik('base');
    }
  }
  // Black Rider's Hour: the rider gallops across in front of the moon and rears once
  function atliGec() {
    const a = S.Kukla.olustur(tanim.atli, {}); a.boyut(300, 320); dunya.gok.addChild(a.view);
    a.view.position.set(-160, 207);
    S.tween(7, k => { a.view.position.x = -160 + 1600 * k; }, S.ease.lin, { ambient: true }).then(() => a.yokEt());
    S.wait(2.2, { ambient: true }).then(() => { if (!a.view.destroyed) a.tepki('rear'); });
  }
  /* kutla(x, kart): while the shell's card is open, the stage celebrates behind it in proportion to the win:
     the hut stamps, every burning lantern flares, rays behind the hut, embers and sparks */
  async function kutla(x, kart) {
    if (!(x >= SO.esikler.big) || st.gec) { await kart; return; }
    SO.sayac.kutlama++;
    const m = ef(ustKap, 0, TAHTA_Y), k = kul();
    if (k) k.tepki('win_big');
    fenerDeger.forEach((v, i) => { if (v) fenerler[i].tepki('flare_' + v); });
    kutlama = { isin: S.Efekt.isinlar(m.x, m.y, { yaricap: 560 * dunya.scale.x, renk: 0xffb347, alfa: 0.45, katman: S.katman.sahne }),
      kor: S.Efekt.yayici('koz', { x: m.x, y: m.y + 200 * dunya.scale.x, oran: 26 + Math.min(40, x / 20), alan: [600 * dunya.scale.x, 60], ambient: false, renk: [0xffe9a0, 0xff6a2a] }) };
    S.Efekt.patlat('kivilcim', m.x, m.y, { adet: 40 });
    S.Efekt.sarsinti(x >= SO.esikler.epic ? 10 : 5, 0.4, { hedef: dunya });
    try { await kart; } finally { kutlaBitir(); }
  }
  function kutlaBitir() { const k = kutlama; kutlama = null; if (!k) return; if (k.kor) k.kor.yokEt(); if (k.isin) k.isin.kapat(0.4); }

  // ---- idle: after 20 s without a round the hut dozes (snores now and then) until the next tap
  let dozeT = 0, horlama = null;
  function dozeKur() { clearTimeout(dozeT); dozeT = setTimeout(() => { if (durum.mesgul || durum.bonus || !kul() || kul().ad !== 'on') return; kul().tepki('doze'); horlama = setInterval(() => sesCal('hut_snore', { vol: 0.7 }), 7000); }, 20000); }
  function dozeIptal() { clearTimeout(dozeT); if (horlama) { clearInterval(horlama); horlama = null; } if (kul() && kul().durum === 'doze') kul().birak(); }

  // ---- what the shell tells the stage ----
  function basla() { dozeKur(); }
  function slam() { if (!st || st.slam) return; st.slam = true; tahta.slam(); S.saat.slam(true); }
  function skip() { if (!st || !st.bonus) return; st.gec = true; tahta.slam(); S.saat.skip(true); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; tahta.turbo = turboMu(); S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 1.8 : durum.turbo === 1 ? 1.25 : 1)); }
  function bosta(d) { if (d === 'donuyor') dozeIptal(); else if (d === 'bosta') { const k = kul(); if (k && k.durum !== 'idle' && k.durum !== 'doze' && !durum.mesgul) k.birak(); dozeKur(); } }

  Object.assign(SO, { yukle, yerlestir, oynat, slam, skip, hiz, bosta, basla, kutu, OLAY, SEMBOLLER, sesKoprusu, kabukSesi, donus, fenerleriKur, yuzGoster });
  // live getters (Object.assign would copy the values of the moment: null before yukle)
  Object.defineProperties(SO, { tahta: { get: () => tahta }, maskot: { get: () => aktif }, durum: { get: () => durum }, fenerler: { get: () => fenerler }, dunya: { get: () => dunya }, yuzler: { get: () => yuzler } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
