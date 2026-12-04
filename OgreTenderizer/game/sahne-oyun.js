/* sahne-oyun.js — Ogre Tenderizer (AW37): the stage, built on the shared stage core (game/sahne/, a copy of kits/sahne).
   The board is the ogre's meat rail in his mint-tiled butcher shop: six chains hang from six trolley wheels, the symbols hang
   on them. v1.1 (chef, 4 Dec): the board is big (frame >= 74 % of the height, cell >= 88 px) and the ogre butcher stands BESIDE it,
   the whole bust in view: one kukla puppet (game/assets/maskot.json) in its own container, drawn mirrored so his cleaver fist is
   on the board's side; his forearms rise out from under the shoulder fur. 16:9: ogre on the left, in front of the rail's left
   post, the board on the right. 9:16: the ogre stands behind the rail, his head and fists over its top beam. The brass scale
   (the Weigh-In gauge) hangs on the rail's right post.
     1. SahneOyun.yukle()      Sahne.kur + textures + clip definitions + background + rail group + board + scale
     2. SahneOyun.yerlestir()  fits the board group and the ogre into the free area the shell reports (16:9 logo top left; 9:16 on top)
     3. SahneOyun.oynat()      the event player: one handler per engine event (math/OLAYLAR.md), in the book's order
     4. bonus intro scenes, the bonus total scene, celebrations
   The stage never touches the bar, the balance or a card: it calls the hooks the shell hands to playRound (ui-core API.md §3).
   It never formats money: SahneOyun.para is set by oyun.js (the shell's formatter, every decimal the RGS pays). */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const PX = () => root.PIXI, E = () => root.Motor;
  const SEMBOLLER = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1', 'W', 'S'];
  const DOLGU0 = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1'];             // the rushing strip never shows a BONUS or a cleaver
  const COLS = 6, C = 88, IZGARA_H = 440;                                            // 6 x 5 at 88 px; Ogre's Banquet 6 x 6 at 73.3 px
  let NECK = [640, 164];                                                             // the puppet's origin in the rail group (maskot.json neck)
  // rail group px (art/out/layout.json): the frame, its opening, the grid, the board centre
  const RAY = { x: 313.09, y: 160, w: 654, h: 577.33 }, IC = { x: 368, y: 235.1, w: 544, h: 456 }, TAHTA_M = [640, 463.1];
  const TERAZI = { pan: [990, 166], dial: [990, 240], hub: [991, 257], plate: [990, 322], hanger: [990, 362], ibre: 56, yay: [-78, 78] };   // on the right post
  const BLOK = { sol: RAY.x, sag: 1060 };                                            // the board group's painted width: rail frame + scale
  const OGRE = { k: 0.88, sol: -297, sag: 335, ust: -138, alt: 300 };                 // ogre / board scale; his rest box (neck units, unmirrored)
  const IZ = { L1: 0x4aa8ff, L2: 0x7ae050, L3: 0xb050ff, L4: 0xff8a30, L5: 0xffc020, H4: 0x6af0c8, H3: 0xffb040, H2: 0xff4a3a, H1: 0xffc8a0, W: 0xfff0c8, S: 0xffd060 };
  const SEVIYE = ['scraps', 'light', 'heavy', 'monster', 'banquet', 'feast'];
  const BONUS = {   // each bonus: its own light, intro plate, title and music. Market Day / Butcher's Dozen cool mint; Ogre's Banquet warm (the reward)
    market: { renk: 0x9ff0d8, perde: 0x0c1a18, ton: [0x3a8a7a, 0.16, 0.34], ad: 'bonus/t_market', zemin: 'bonus/bg_market', amblem: 'bonus/e_market', muzik: 'bonus' },
    dozen: { renk: 0xbfe8ff, perde: 0x0a141c, ton: [0x2a6a8a, 0.2, 0.4], ad: 'bonus/t_dozen', zemin: 'bonus/bg_dozen', amblem: 'bonus/e_dozen', muzik: 'bonus' },
    banquet: { renk: 0xffc060, perde: 0x1c0c04, ton: [0x8a4a10, 0.22, 0.42], ad: 'bonus/t_banquet', zemin: 'bonus/bg_banquet', amblem: 'bonus/e_banquet', muzik: 'hidden' },
  };
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));
  const OLAY_SES = {   // engine event -> the sounds its handler plays (checked against the manifests by tools/checks.js kurulum)
    mystery: ['chuckle'], reveal: ['reel_start', 'reel_stop', 'bonus_land_1', 'bonus_land_2', 'bonus_land_3', 'anticipation', 'cleaver_whoosh', 'cleaver_thunk', 'cleaver_ring', 'grunt', 'prime_cut', 'chain_creak'],
    scaleJump: ['scale_jump', 'needle_tick', 'level_up'], weighIn: ['weigh_drop', 'needle_tick', 'sniff'], levelUp: ['level_up', 'feast_gong', 'letter_drop', 'roar'],
    lines: ['win_small', 'win_mid', 'win_big', 'line_slice', 'sym_low', 'sym_ham', 'sym_sausage', 'sym_goose', 'sym_keg', 'sym_wild'],
    spinWin: ['spin_bang', 'count_tick'], fsTrigger: ['bonus_trigger', 'bonus_intro', 'roar', 'music:bonus', 'music:hidden'], expand: ['expand', 'chain_creak'],
    fsSpin: ['fs_spin'], retrigger: ['retrigger'], overtime: ['feast_gong', 'grunt'], floorTopUp: ['spin_bang'],
    fsEnd: ['bonus_outro', 'music:base', 'laugh'], wincap: ['max_win'], finalWin: ['bigwin_big', 'bigwin_mega', 'bigwin_epic', 'count_loop', 'count_end', 'laugh'],
    bosta: ['cleaver_thunk', 'sniff', 'chuckle', 'huff', 'chain_creak'],
  };

  const SO = { hazir: false, para: v => String(v), esikler: { big: 20, mega: 50, epic: 200 }, OLAY_SES, C, NECK,
    sayac: { tur: 0, olay: {}, kutlama: 0, gecis: 0, satir: 0, atis: 0, kesim: 0, tartim: 0, seviye: 0, bostaHal: 0, yapiskan: 0, bostaAtis: 0, bonusSay: [] }, sesGunluk: {} };
  let Y = null, tahta = null, tahtaAktor = new Set(), degisimler = new Set(), ogre = null, grup = null, ogreKap = null, sahneKap = null, ogreZemin = null, yerDuman = [], tahtaKap = null, terazi = null, logo = null, bolge = null, onZemin = null;
  let rakam = null, arka = null, st = null, kutlama = null;
  const durum = { bonus: null, turbo: 0, hizli: false, mesgul: false, satir: 5, port: false, k: 1, muzik: 'base', seviye: 0, agirlik: 0, kalkan: [] };
  const yapiskan = new Map(), satirEtiket = [], hatEtiket = [], kesimler = [];
  const turboMu = () => durum.turbo > 0 || durum.hizli;
  const T = s => (turboMu() ? s * 0.5 : s);                                // presentation time under turbo
  const ef = (kap, x, y) => S.katman.efekt.toLocal(kap.toGlobal({ x, y }));
  const hucreEf = (c, r) => tahta.cellIn(c, r, S.katman.efekt);
  const grupEf = (x, y) => ef(grup, x, y);
  const tahtaMerkez = () => ef(tahtaKap, 0, 0);
  const bakTahta = p => { if (!ogre || !ogre.view) return; const l = ogre.view.toLocal(tahtaKap.toGlobal(p)); ogre.bak(l.x, l.y); };
  const hucre = () => IZGARA_H / durum.satir;
  const sinir = (v, a, b) => Math.max(a, Math.min(b, v)), adim = (t, a, d) => sinir((t - a) / d, 0, 1);

  // =====================================================================================================================
  // 1. loading and building
  // =====================================================================================================================
  const DOSYALAR = ['bg/room', 'bg/room_port', 'bg/room_blur', 'bg/garland', 'bg/ham', 'bg/goose', 'bg/garlic', 'bg/lantern', 'bg/chain_hook', 'bg/chain', 'bg/smoke_a', 'bg/smoke_b',
    'board/frame', 'board/backing', 'logo/logo',
    'fx/glow', 'fx/spark', 'fx/beam', 'fx/slice', 'fx/ring', 'fx/dot', 'fx/cleaver', 'fx/smoke_puff', 'fx/chunk_ham', 'fx/chunk_sausage',
    'scale/dial', 'scale/pan', 'scale/needle', 'scale/hanger', 'scale/plate'].concat(SEVIYE.map(s => 'scale/lv_' + s),
    ['bonus/t_market', 'bonus/t_dozen', 'bonus/t_banquet', 'bonus/t_fs', 'bonus/bg_market', 'bonus/bg_dozen', 'bonus/bg_banquet', 'bonus/prime',
      'bonus/e_fresh', 'bonus/e_chop', 'bonus/e_market', 'bonus/e_dozen', 'bonus/e_mystery', 'bonus/e_banquet'],
    ['torso', 'head', 'jaw', 'cap', 'lidR', 'lidL', 'armR', 'handR', 'armL', 'handL'].map(k => 'maskot/' + k), SEMBOLLER.map(id => 'sym/' + id));

  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: 0x10201e });
    S.saat.setSpeed(HIZ);
    ilerleme(0.1);
    SO.dokular = await S.doku.yukle({ taban: 'assets/art/', dosyalar: DOSYALAR, atlaslar: [] });
    ilerleme(0.55);
    const oku = async yol => { const r = await fetch(yol); if (!r.ok) throw new Error('not found: ' + yol); return r.json(); };
    const [mt, ...defs] = await Promise.all(['assets/maskot.json'].concat(SEMBOLLER.map(id => 'assets/semboller/' + id + '.json')).map(oku));
    SEMBOLLER.forEach((id, i) => S.Sembol.tanimla(id, defs[i]));
    SO.maskotTanim = mt; if (mt.neck) { NECK = mt.neck.slice(); SO.NECK = NECK; }
    rakam = await rakamAtlasi(o.ui || 'ui/');
    S.Efekt.dokuKoy('para', S.doku.al('fx/chunk_ham'));
    ilerleme(0.75);
    ERISIM = erisimOlc(mt);
    arkaKur(); rayKur(mt); tahtaKur(5); teraziKur(); hayatKur();
    S.dinle('fit', diz); diz();
    S.test.kaydet('oyun', () => ({ bonus: durum.bonus, turbo: durum.turbo, mesgul: durum.mesgul, sayac: SO.sayac, maskot: ogre ? ogre.durum : null,
      satir: durum.satir, seviye: durum.seviye, agirlik: durum.agirlik, yapiskan: yapiskan.size, kutlama: !!kutlama, kutu: kutu(), muzik: durum.muzik, port: durum.port }));
    bostaKur();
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
  const spr = (key, w, o) => { const s = new (PX().Sprite)(S.doku.al(key)); s.anchor.set((o && o.ax != null) ? o.ax : 0.5, (o && o.ay != null) ? o.ay : 0.5); if (w) s.scale.set(w / s.texture.width); return s; };
  const sil = o => { if (o && !o.destroyed) { o.parent && o.parent.removeChild(o); o.destroy({ children: true }); } };
  /* a number in the painted gold numerals wrapped in a thick dark outline (eight dark copies) and a drop shadow, readable on any
     symbol, tile or brass; same API as a number view (kur, say, metin) */
  function konturSayi(yuk, o) {
    const P = PX(), view = new P.Container(), op = Object.assign({ hizala: 0.5 }, o || {});
    const yap = () => sayi(yuk, op);
    const golge = yap(); golge.view.tint = 0x000000; golge.view.alpha = 0.6; golge.view.position.set(yuk * 0.06, yuk * 0.09);
    const kontur = [];
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, k = yap(); k.view.tint = 0x10080a; k.view.position.set(Math.cos(a) * yuk * 0.085, Math.sin(a) * yuk * 0.085); kontur.push(k); }
    const on = yap(), hepsi = [golge, ...kontur, on];
    for (const k of hepsi) view.addChild(k.view);
    const r = { view, get metin() { return on.metin; }, get deger() { return on.deger; },
      kur(v) { for (const k of hepsi) k.kur(v); return r; },
      say(a, b, q) { const q2 = Object.assign({}, q || {}); delete q2.ses; return Promise.all(hepsi.map(k => k.say(a, b, k === on ? q : q2))); } };
    return r;
  }

  /* ---- background: the bright mint-tiled butcher shop (b1_dukkan), big and slow motion, no flicker:
     - the whole plate drifts slowly (a breathing camera) and swings a little in depth
     - hams, a goose, a garland of sausages and garlic hang from the ceiling rail at both sides and swing like heavy pendulums
     - two broad shafts of window light sweep slowly over the room; dust glitters in them
     - smoke from the smokehouse rolls slowly across the upper room, snow drifts past the open door on the left
     - the bottom (the bar's strip) is a calm dark floor band, so the bar sits on a quiet base */
  const ARKA = { kayma: [18, 9], kaymaP: [26, 30] };
  const ASKI = [   // ceiling props: [texture, x, y of the hook, width, swing degrees, period s] in plate px (16:9 / 9:16)
    { k: 'bg/ham', land: [70, -8, 104], port: [60, 300, 96], aci: 5, per: 5.4 }, { k: 'bg/garland', land: [176, -14, 50], port: [660, 300, 46], aci: 4, per: 4.6 },
    { k: 'bg/goose', land: [1212, -8, 104], port: [610, 430, 0], aci: 5, per: 5.9 }, { k: 'bg/garlic', land: [1116, -10, 96], port: [120, 440, 0], aci: 6, per: 4.9 },
  ];
  function arkaKur() {
    const P = PX(), K = S.katman.arka;
    arka = { kap: new P.Container(), plaka: spr('bg/room', 1280, { ax: 0, ay: 0 }) };
    arka.kap.label = 'arka'; K.addChild(arka.kap); arka.kap.addChild(arka.plaka);
    arka.isik = [0, 1].map(i => { const b = spr('fx/beam', 300, { ax: 0.5, ay: 0 }); b.blendMode = 'add'; b.tint = 0xf0fff8; b.alpha = 0.12; arka.kap.addChild(b); return b; });
    arka.duman = [spr('bg/smoke_a', 520), spr('bg/smoke_b', 380), spr('bg/smoke_a', 420)];
    arka.duman.forEach((d, i) => { d.alpha = [0.32, 0.26, 0.22][i]; d.bx = [200, 900, 1500][i]; d.by = [120, 70, 190][i]; d.hiz = [9, 7, 11][i]; arka.kap.addChild(d); });
    arka.aski = ASKI.map(a => { const s = spr(a.k, 0, { ax: 0.5, ay: 0.02 }); s.a = a; arka.kap.addChild(s); return s; });
    arka.fener = spr('bg/lantern', 70, { ax: 0.5, ay: 0.1 }); arka.kap.addChild(arka.fener);
    arka.fenerIsik = spr('fx/glow', 260); arka.fenerIsik.blendMode = 'add'; arka.fenerIsik.tint = 0xffd890; arka.fenerIsik.alpha = 0.3; arka.kap.addChild(arka.fenerIsik);
    arka.zemin = new P.Sprite(zeminDoku()); arka.zemin.label = 'zeminKoyu'; arka.zemin.tint = ZEMIN.renk; K.addChild(arka.zemin);
    arka.zeminAlt = new P.Sprite(P.Texture.WHITE); arka.zeminAlt.label = 'zeminKoyuAlt'; arka.zeminAlt.tint = ZEMIN.renk; arka.zeminAlt.alpha = ZEMIN.alfa; K.addChild(arka.zeminAlt);
    S.every((dt, t) => {
      const s = t / 1000, TAU = Math.PI * 2, g = Y && Y.gorunen; if (!g) return;
      const kk = durum.port ? ARKA.kaymaP : ARKA.kayma;
      arka.kap.position.set(arka.x0 + kk[0] * Math.sin(TAU * s / 23), arka.y0 + kk[1] * Math.sin(TAU * s / 17 + 1));
      const z = 1 + 0.012 * Math.sin(TAU * s / 29); arka.kap.scale.set(arka.k * z);
      const W = durum.port ? 720 : 1280;
      for (const d of arka.duman) { d.position.set(((d.bx + s * d.hiz) % (W + 700)) - 350, d.by + 14 * Math.sin(TAU * s / 13 + d.bx)); d.rotation = 0.04 * Math.sin(TAU * s / 11 + d.by); }
      arka.isik[0].rotation = 0.16 * Math.sin(TAU * s / 11.5) - 0.2; arka.isik[1].rotation = 0.14 * Math.sin(TAU * s / 13.5 + 2) + 0.18;
      arka.isik[0].alpha = 0.1 + 0.05 * Math.sin(TAU * s / 7); arka.isik[1].alpha = 0.09 + 0.05 * Math.sin(TAU * s / 8.3 + 1);
      for (const a of arka.aski) a.rotation = (a.a.aci * Math.PI / 180) * Math.sin(TAU * s / a.a.per + a.a.per) + (a.tekme || 0);
      for (const a of arka.aski) if (a.tekme) a.tekme *= 0.96;
      arka.fener.rotation = 0.05 * Math.sin(TAU * s / 3.9);
      arka.fenerIsik.alpha = 0.26 + 0.06 * Math.sin(TAU * s / 2.7) + 0.03 * Math.sin(TAU * s / 1.3);
      if (logo && logo.b0) {
        const b = logo.b0, f = 1 + 0.018 * Math.sin(TAU * s / 3.6), dy = 3 * (durum.k || 1) * Math.sin(TAU * s / 4.4 + 0.7), w = logo.texture.width * b.s, h = logo.texture.height * b.s;
        logo.scale.set(b.s * f); logo.position.set(b.x - w * (f - 1) / 2, b.y - h * (f - 1) / 2 + dy);
      }
    }, { ambient: true });
  }
  function askiSars(g) { if (arka) for (const a of arka.aski) a.tekme = (a.tekme || 0) + (Math.random() - 0.5) * 0.12 * g; }
  const ZEMIN = { renk: 0x0a1514, alfa: 0.8 };
  function zeminDoku(alfa) {
    const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256), A = alfa || ZEMIN.alfa;
    for (let i = 0; i <= 16; i++) { const u = i / 16, e = u * u * (3 - 2 * u); gr.addColorStop(u, 'rgba(255,255,255,' + (e * A).toFixed(3) + ')'); }
    g.fillStyle = gr; g.fillRect(0, 0, 4, 256); return PX().Texture.from(c);
  }
  function arkaCiz() {
    const g = Y.gorunen, port = durum.port;
    arka.plaka.texture = S.doku.al(port ? 'bg/room_port' : 'bg/room');
    const W = port ? 720 : 1280, H = port ? 1280 : 720; arka.plaka.scale.set(W / arka.plaka.texture.width);
    arka.k = Math.max(g.w / W, g.h / H) * 1.05; arka.x0 = g.x + g.w / 2 - W / 2 * arka.k; arka.y0 = g.y + g.h / 2 - H / 2 * arka.k;
    arka.kap.scale.set(arka.k); arka.kap.position.set(arka.x0, arka.y0);
    for (const a of arka.aski) { const p = port ? a.a.port : a.a.land; a.visible = p[2] > 0; a.position.set(p[0], p[1]); if (p[2]) a.scale.set(p[2] / a.texture.width); }
    arka.fener.position.set(port ? 600 : 1150, port ? 250 : 210); arka.fenerIsik.position.set(arka.fener.x, arka.fener.y + 40);
    arka.isik[0].position.set(port ? 200 : 360, -30); arka.isik[1].position.set(port ? 520 : 940, -30);
    // the floor band: from just above the bar to the bottom of the screen
    const bk = SO.barKutu, s = durum.k, z0 = bk ? bk.y0 - 70 * s : g.y + g.h * 0.86, z1 = bk ? bk.y0 + 8 * s : g.y + g.h;
    arka.zemin.position.set(g.x - 4, z0); arka.zemin.width = g.w + 8; arka.zemin.height = Math.max(8, z1 - z0);
    const altY = z0 + arka.zemin.height - 0.5; arka.zeminAlt.position.set(g.x - 4, altY); arka.zeminAlt.width = g.w + 8; arka.zeminAlt.height = Math.max(0, g.y + g.h + 8 - altY);
    if (bk) { onZemin.visible = true; onZemin.position.set(g.x - 4, bk.y0 - 10 * s); onZemin.width = g.w + 8; onZemin.height = Math.max(8, g.y + g.h + 8 - (bk.y0 - 10 * s)); }
    else onZemin.visible = false;
    if (SO.hayat) { const h = SO.hayat.kar; h.x = arka.x0 + (port ? 90 : 120) * arka.k; h.y = arka.y0 + (port ? 700 : 300) * arka.k; }
  }
  // ambient life: dust motes glittering in the window light, snowflakes at the open door, a glint on the logo now and then
  function hayatKur() {
    const Ef = S.Efekt, K = S.katman.arka;
    SO.hayat = {
      toz: Ef.yayici('isilti', { x: 640, y: 260, oran: 1.6, alan: [900, 300], omur: [2.4, 4], hiz: [6, 18], renk: [0xffffff, 0xd8fff0], olcek: [0.05, 0.11], katman: K }),
      kar: Ef.yayici('tema', { x: -999, y: -999, oran: 3, alan: [120, 260], omur: [3, 5], hiz: [12, 30], yon: 100, yayilim: 30, doku: 'fx/dot', yercekimi: 26, surtunme: 0.3, olcek: [0.12, 0.26], renk: [0xffffff, 0xe8f6ff], katman: K }),
      yasam: Ef.ortam.yasam({ aralik: [3, 5], ilk: 2, olaylar: [{ agirlik: 2, yap: () => logoParilti() }] }),
    };
  }
  function logoParilti() {
    if (!logo || !logo.visible) return; const b = logo.getBounds(), p = S.katman.on.toLocal({ x: b.x, y: b.y }), k = S.katman.on.worldTransform.a || 1;
    const m = new (PX().Sprite)(logo.texture); m.anchor.copyFrom(logo.anchor); m.position.copyFrom(logo.position); m.scale.copyFrom(logo.scale); S.katman.on.addChild(m);
    S.Efekt.tarama({ x: p.x, y: p.y, w: b.width / k, h: b.height / k }, { renk: 0xf0fff8, sure: 0.9, aci: 24, alfa: 0.5, katman: S.katman.on, maske: m })
      .then(() => { if (m.parent) m.parent.removeChild(m); m.destroy(); });
  }

  /* ---- the ogre's reach in rail-group units: the painted pixels (alpha > 24) of his head, cap and fists over every frame of every clip,
     run on a twin puppet (breath, springs, gaze). The layout keeps the cleaver's tip on screen. */
  let ERISIM = null;
  function erisimOlc(tanim) {
    const P = PX(), k = S.Kukla.olustur(tanim, { tohum: 37, elle: true }), kap = new P.Container(); k.boyut(640, 520); kap.addChild(k.view);
    const cv = document.createElement('canvas'), c = cv.getContext('2d', { willReadFrequently: true }), kut = new Map();
    const opak = t => { if (kut.has(t.uid)) return kut.get(t.uid); let r = [0, 0, 1, 1];
      try { const fr = t.frame, sk = (t.source.pixelWidth || t.source.width) / (t.source.width || 1), w = Math.max(1, Math.round(fr.width * sk)), h = Math.max(1, Math.round(fr.height * sk));
        cv.width = w; cv.height = h; c.clearRect(0, 0, w, h); c.drawImage(t.source.resource, fr.x * sk, fr.y * sk, w, h, 0, 0, w, h);
        const d = c.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        r = x1 < 0 ? null : [x0 / w, y0 / h, (x1 + 1) / w, (y1 + 1) / h]; } catch (e) {}
      kut.set(t.uid, r); return r; };
    const E_ = { ust: 1e9, sol: 1e9, sag: -1e9, g: { ust: 1e9, sol: 1e9, sag: -1e9, alt: -1e9 } }, UST = ['head', 'cap', 'handR', 'handL'];
    const olc = (o, Q2, hepsi) => { if (!o || (!o.visible && !hepsi)) return; if (o.label && String(o.label).startsWith('araya:')) return;
      if (o.texture && o.anchor && o.alpha > 0.02) { const u = opak(o.texture); if (u) for (const [ux, uy] of [[u[0], u[1]], [u[2], u[1]], [u[0], u[3]], [u[2], u[3]]]) {
        const g = o.toGlobal({ x: (ux - o.anchor.x) * o.texture.width, y: (uy - o.anchor.y) * o.texture.height }); Q2.ust = Math.min(Q2.ust, g.y); Q2.sol = Math.min(Q2.sol, g.x); Q2.sag = Math.max(Q2.sag, g.x); if ('alt' in Q2) Q2.alt = Math.max(Q2.alt, g.y); } }
      for (const ch of o.children || []) olc(ch, Q2, hepsi); };
    const hepsi = () => { for (const n of UST) olc(k.parca(n), E_); olc(k.view, E_.g, true); };
    const kos = sn => { const dt = 1 / 30; for (let t = 0; t <= sn; t += dt) { k.guncelle(dt, dt); hepsi(); } };
    try {
      const R = k.rig, durumlar = R.states ? Object.keys(R.states) : [];
      // at rest first (idle, breath, gaze): the landscape layout keeps this on screen; a raised cleaver may leave the top edge
      const D_ = { ust: 1e9, sol: 1e9, sag: -1e9, g: { ust: 1e9, sol: 1e9, sag: -1e9, alt: -1e9 } }; k.sifirla();
      { const dt = 1 / 30; for (let t = 0; t <= 6; t += dt) { k.guncelle(dt, dt); for (const n of UST) olc(k.parca(n), D_); olc(k.view, D_.g, true); } }
      E_.dinlen = D_.ust; E_.dinlenKutu = D_.g;                                        // the whole figure at rest (neck units)
      for (const ad of durumlar) { k.sifirla(); kos(0.2); k.tepki(ad); kos((k.klipSuresi(ad) || 1) + 0.5); }
      k.sifirla(); kos(6);
    } catch (e) { console.error(e); }
    try { k.yokEt(); } catch (e) {}
    SO.erisim = E_; return E_;
  }

  // ---- the rail group: the ogre puppet with the board backing, the board and the rail frame between its parts
  function rayKur(tanim) {
    const P = PX();
    sahneKap = new P.Container(); sahneKap.label = 'sahneKap'; S.katman.sahne.addChild(sahneKap);
    grup = new P.Container(); grup.label = 'rayGrup'; sahneKap.addChild(grup);
    const zemin = spr('board/backing', IC.w, { ax: 0, ay: 0 }); zemin.label = 'tahtaZemin'; zemin.scale.y = IC.h / zemin.texture.height;
    zemin.position.set(IC.x, IC.y); grup.addChild(zemin);
    tahtaKap = new P.Container(); tahtaKap.label = 'tahtaKap'; tahtaKap.position.set(TAHTA_M[0], TAHTA_M[1]); grup.addChild(tahtaKap);
    const cerceve = spr('board/frame', RAY.w, { ax: 0, ay: 0 }); cerceve.label = 'ray'; cerceve.scale.y = RAY.h / cerceve.texture.height;
    cerceve.position.set(RAY.x, RAY.y); grup.addChild(cerceve); SO.cerceve = cerceve;
    // cool light breathing on the rail (ambient): a soft glint slides along the beam now and then
    const isik = spr('fx/glow', 380); isik.label = 'rayIsik'; isik.blendMode = 'add'; isik.tint = 0xd8fff0; isik.alpha = 0; isik.scale.y *= 0.25;
    isik.position.set(RAY.x, RAY.y + 36); grup.addChild(isik);
    S.every((dt, t) => { const s = (t / 1000) % 9, u = s / 2.2; if (u > 1) { isik.alpha = 0; return; }
      isik.alpha = 0.32 * Math.sin(Math.PI * u); isik.position.x = RAY.x + RAY.w * u; }, { ambient: true });
    terazi = new P.Container(); terazi.label = 'terazi'; grup.addChild(terazi);
    // the ogre: his own container (mirrored, scaled by the layout); the bottom of his apron fades into the dark floor
    ogreKap = new P.Container(); ogreKap.label = 'ogreKap'; sahneKap.addChild(ogreKap);
    ogre = S.Kukla.olustur(tanim, { tohum: 37 }); ogre.boyut(640, 520); ogre.on('fx', e => fx(e, ogre)); ogreKap.addChild(ogre.view);
    ogreZemin = new P.Sprite(zeminDoku(1)); ogreZemin.label = 'ogreZemin'; ogreZemin.tint = ZEMIN.renk; sahneKap.addChild(ogreZemin);
    onZemin = new P.Sprite(zeminDoku()); onZemin.label = 'onZemin'; onZemin.tint = ZEMIN.renk; S.katman.on.addChild(onZemin);
    // smokehouse smoke rolling slowly along the floor, over the dark band (the bar covers it in the middle; at its sides it keeps moving)
    yerDuman = [['bg/smoke_b', 620, 0.3, 14], ['bg/smoke_a', 560, 0.26, -10], ['bg/smoke_b', 680, 0.22, 8], ['bg/smoke_a', 600, 0.28, -12], ['bg/smoke_b', 580, 0.26, 11], ['bg/smoke_a', 640, 0.24, -9]].map(([d, w, a0, hiz], i) => {
      const o = spr(d, w); o.label = 'yerDuman'; o.tint = 0xb8d4cc; o.alpha = a0; o.a0 = a0; o.hiz = hiz; o.bx = i * 370; S.katman.on.addChild(o); return o; });
    S.every((dt, t) => {
      const g = Y && Y.gorunen, bk = SO.barKutu; if (!g) return; const u = t / 1000, TAU = Math.PI * 2, k = durum.k || 1, y0 = bk ? bk.y0 : g.y + g.h * 0.86, L = g.w + 900;
      for (const [i, o] of yerDuman.entries()) {
        const x = ((((o.bx + u * o.hiz * 3) % L) + L) % L) - 450 + g.x;
        o.position.set(x, y0 + (14 + 22 * (i % 2)) * k + 8 * k * Math.sin(TAU * u / (6 + i) + i));
        o.rotation = 0.05 * Math.sin(TAU * u / (9 + i) + i * 2);
        o.alpha = o.a0 * (0.75 + 0.25 * Math.sin(TAU * u / (5 + i * 1.3)));
      }
    }, { ambient: true });
  }

  // ---- the brass scale: pan on top, the dial with its needle (weight 0-30 over six coloured zones), the level plate, a hook below
  function teraziKur() {
    const t = terazi, at = (o, p) => { o.position.set(p[0], p[1]); t.addChild(o); return o; };
    t.kanca = at(spr('scale/hanger', 62.4), TERAZI.hanger);
    t.plaka = at(spr('scale/plate', 108.8), TERAZI.plate);
    t.yazi = at(spr('scale/lv_scraps', 92), TERAZI.plate); t.yazi.visible = false;
    t.kadran = at(spr('scale/dial', 131), TERAZI.dial);
    t.ibre = spr('scale/needle', 0, { ax: 0.5, ay: 0.92 }); t.ibre.scale.set(TERAZI.ibre / t.ibre.texture.height); at(t.ibre, TERAZI.hub);
    t.hale = spr('fx/glow', 220); t.hale.blendMode = 'add'; t.hale.tint = 0xfff0b0; t.hale.alpha = 0; at(t.hale, TERAZI.dial);
    t.kefe = at(spr('scale/pan', 128.2, { ax: 0.5, ay: 0.3 }), TERAZI.pan);
    t.carpan = konturSayi(24); at(t.carpan.view, [TERAZI.hub[0], TERAZI.hub[1] + 30]); t.carpan.view.visible = false;
    t.ibreA = TERAZI.yay[0]; t.ibreH = TERAZI.yay[0]; t.ibreV = 0; t.kefeY = 0; t.kefeV = 0;
    // the needle and the pan are springs (ambient clock): the needle chases its target with a little overshoot and trembles at rest
    S.every((dt, tt) => {
      const d = Math.min(0.05, dt / 1000);
      t.ibreV += ((t.ibreH - t.ibreA) * 90 - t.ibreV * 10) * d; t.ibreA += t.ibreV * d;
      t.ibre.rotation = (t.ibreA + 2.2 * Math.sin(tt / 310) + 0.9 * Math.sin(tt / 97)) * Math.PI / 180;   // a live spring: the needle never rests
      t.kefeV += (-t.kefeY * 120 - t.kefeV * 9) * d; t.kefeY += t.kefeV * d;
      t.kefe.position.y = TERAZI.pan[1] + t.kefeY + 2.5 * Math.sin(tt / 700); t.kefe.rotation = 0.03 * Math.sin(tt / 900);
      t.rotation = 0;
    }, { ambient: true });
    teraziKoy(0, 0, false, true);
  }
  // the needle's angle for a weight: zone i (level i) spans 1/6 of the arc, the weight moves the needle through its zone
  function ibreAci(w) {
    const L = E() ? E().LEVELS : { need: [0, 4, 9, 15, 22, 30] }, n = L.need, Z = (TERAZI.yay[1] - TERAZI.yay[0]) / 6;
    let i = 0; while (i < 5 && w >= n[i + 1]) i++;
    const u = i >= 5 ? Math.min(1, 0.4 + (w - n[5]) * 0.05) : (w - n[i]) / (n[i + 1] - n[i]);
    return TERAZI.yay[0] + Z * (i + sinir(u, 0, 0.98));
  }
  // show a level and a weight on the scale (base: the plate is blank and the needle rests at zero)
  function teraziKoy(seviye, agirlik, anim, taban) {
    const t = terazi; durum.seviye = seviye; durum.agirlik = agirlik;
    t.ibreH = ibreAci(agirlik); if (!anim) { t.ibreA = t.ibreH; t.ibreV = 0; }
    t.yazi.visible = !taban;
    if (!taban) { t.yazi.texture = S.doku.al('scale/lv_' + SEVIYE[seviye]); t.yazi.scale.set(Math.min(96, t.yazi.texture.width / 1.5) / t.yazi.texture.width); }
    const m = E() ? E().LEVELS.mult[seviye] : 1;
    t.carpan.view.visible = !taban && m > 1; if (m > 1) t.carpan.kur('x' + m);
    t.hale.alpha = taban ? 0 : 0.08 + 0.05 * seviye; t.hale.tint = seviye >= 5 ? 0xffb050 : 0xfff0b0;
  }
  const teraziEf = (p) => ef(terazi, p[0], p[1]);

  // ---- the board: Sahne.Tahta with the real symbol actors, 6 columns, no gap (the slate backing is behind)
  // the cleaver's symbol->W transform runs on after the chop resolves; the board is never rebuilt under a running transform
  function degisimTut(p) { if (p && p.then) { degisimler.add(p); const bit = () => degisimler.delete(p); p.then(bit, bit); } return p; }
  const degisimBekle = () => (degisimler.size ? Promise.all([...degisimler]).catch(() => null) : Promise.resolve());
  function tahtaKur(n, board) {
    if (tahta) { yapiskanSil(); etiketSil(); kesimSil(); tahta.view.parent && tahta.view.parent.removeChild(tahta.view); tahta.yokEt ? tahta.yokEt() : tahta.view.destroy({ children: true });
      // an actor the old board had in flight (neither in a cell nor in its pool) lost its view with the board but kept ticking: end it too
      for (const a of tahtaAktor) if (!a.dead) { try { a.yokEt(); } catch (x) {} }
    }
    const aktorler = tahtaAktor = new Set();
    const c = IZGARA_H / n, dolgu = DOLGU0.filter(id => !durum.kalkan.includes(id));
    tahta = S.Tahta.olustur({ cols: COLS, rows: n, cell: [c, c], gap: 0, mod: 'makara', dolgu,
      sembolYap: id => { const a = S.Sembol.olustur(id); if (a.on) a.on('fx', e => fx(e, a)); aktorler.add(a); return a; },
      etiketYap: (metin, k) => konturSayi(Math.round(k.ch * 0.36)).kur(metin).view, vurguRenk: 0xffd060, karartRenk: 0xa6aab0,
      zaman: { makara: { beklentiEk: 0.7 } } });
    tahtaKap.addChild(tahta.view);
    tahta.koy(board || ilkTahta(n));
    tahta.dinle('makaraDurdu', m => makaraDurdu(m.c));
    tahta.dinle('beklenti', b => {
      if (!ogre) return;
      if (b.acik) { SO.sayac.anti = (SO.sayac.anti || 0) + 1; ogre.tepki('anticipate'); bakTahta(tahta.cellCenter(b.c, Math.floor(n / 2))); }
      else { ogre.birak(); ogre.bak(null); }
    });
    durum.satir = n; durum.dolgu = dolgu.join(',');
  }
  const ilkTahta = n => [['L5', 'H4', 'L2', 'H2', 'L1', 'H3'], ['H1', 'L3', 'L4', 'L2', 'H3', 'L5'], ['L2', 'H3', 'L5', 'H4', 'L4', 'H1'],
    ['H2', 'L1', 'H1', 'L3', 'H2', 'L4'], ['L4', 'H4', 'L2', 'H3', 'L1', 'H1'], ['H3', 'L5', 'H2', 'L1', 'H4', 'L2']].map(col => col.slice(0, n));

  // =====================================================================================================================
  // 2. layout: the shell reports the free rectangle above the bar
  // =====================================================================================================================
  const KUTU = { ust: 0, alt: RAY.y + RAY.h + 5 };                                   // the rail's sill + 5 px to the bar
  function diz() {
    Y = S.yerlesim; if (!Y || !grup) return;
    let f = { x: Y.gorunen.x, y: Y.gorunen.y, w: Y.gorunen.w, h: Y.gorunen.h * 0.87 };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - Y.x) / Y.k, y: (bolge.free.y - Y.y) / Y.k, w: bolge.free.w / Y.k, h: bolge.free.h / Y.k };
    const b = bolge && bolge.bar; SO.barKutu = b && b.w > 0 ? { x0: (b.x - Y.x) / Y.k, x1: (b.x + b.w - Y.x) / Y.k, y0: (b.y - Y.y) / Y.k } : null;
    durum.port = Y.layout === 'port' || f.w < f.h * 0.9;
    SO.serbest = f;
    yerlesimUygula();
    arkaCiz();
    if (S.MANUAL) S.ciz();
  }
  /* 16:9 (karar: ajan, chef 4 Dec): the board group at the right, its sill 4 px over the bar; one scale s for the board (s = 1 is the
     88 px cell; the frame then takes 80 % of 720) and OGRE.k * s for the ogre at the left, mirrored, his fur's lower edge just under
     the bar line fading into the dark floor, his ham fist 4 px in from the edge, his cleaver fist resting on the rail's left post.
     Widths in board units: the board group 313..1060 (frame + scale), the ogre's rest box -297..335; his cleaver side overlaps the
     post by up to 54 units. s takes the smaller of height and width. On a wider screen the pair is centred. */
  const OGRE_POST = 54;
  function yerlesimUygula() {
    const f = SO.serbest, port = durum.port;
    const L = logo || (logo = (() => { const l = spr('logo/logo', 0, { ax: 0, ay: 0 }); l.label = 'logo'; S.katman.on.addChild(l); return l; })());
    const Er = ERISIM || {}, R0 = Er.dinlenKutu && Er.dinlenKutu.sol < 0 ? Er.dinlenKutu : { sol: OGRE.sol, sag: OGRE.sag, ust: -226, alt: OGRE.alt };
    const og = OGRE.k, bw = BLOK.sag - BLOK.sol;
    if (!port) {
      const genis = s => 4 + ((R0.sag - R0.sol) * og + bw - OGRE_POST) * s + 6;
      const s = Math.min((f.h - 4 - 4) / RAY.h, (f.w - 10) / ((R0.sag - R0.sol) * og + bw - OGRE_POST));
      const x0 = f.x + Math.max(0, (f.w - genis(s)) / 2);                               // the pair, centred when there is room
      const k = og * s, cx = x0 + 4 + R0.sag * k;                                          // mirrored: his +x (ham side) goes left
      grup.scale.set(s); grup.position.set(cx + (-R0.sol) * k - OGRE_POST * s - BLOK.sol * s, f.y + f.h - 4 - (RAY.y + RAY.h) * s);
      sahneKap.removeChild(ogreKap); sahneKap.addChildAt(ogreKap, sahneKap.getChildIndex(grup) + 1);
      ogreKap.scale.set(-k, k); ogreKap.position.set(cx, f.y + f.h + 14 * s - R0.alt * k);
      // the fade: from 64 px over the bar line to the screen's bottom, across his figure only
      const g = Y.gorunen, zx0 = g.x - 4, zx1 = Math.min(grup.x + (RAY.x + 40) * s, cx + (-R0.sol) * k + 20 * s), z0 = f.y + f.h - 64 * s;
      ogreZemin.visible = true; ogreZemin.position.set(zx0, z0); ogreZemin.width = zx1 - zx0; ogreZemin.height = g.y + g.h + 8 - z0;
      sahneKap.removeChild(ogreZemin); sahneKap.addChildAt(ogreZemin, sahneKap.getChildIndex(ogreKap) + 1);
      L.scale.set(Math.max(40, Math.min(f.w * 0.2, 256 * Math.max(1, f.w / 1280))) / L.texture.width); L.position.set(f.x + 16 * s, f.y + 14 * s);
      durum.k = s;
    } else {
      // 9:16: the logo on top in the middle; the board group standing on the bar; the ogre BEHIND the rail, centred on the board,
      // as large as the width allows, his cap under the logo, head, fur and both fists above the top beam, his belly behind it
      const lw = Math.min(f.w * 0.6, 400), lh = lw * L.texture.height / L.texture.width, gap = lh * 0.04, m = f.w * 0.03, kp = 0.86;
      const ustO = (-(R0.ust) + 26) * kp;                                                  // the least room for him over the beam
      const s = Math.min(f.w * 0.97 / bw, (f.h - m - lh - gap) / (RAY.h + 5 + ustO));
      L.scale.set(lw / L.texture.width); L.position.set(f.x + f.w / 2 - lw / 2, f.y + m);
      grup.scale.set(s); grup.position.set(f.x + (f.w - bw * s) / 2 - BLOK.sol * s, f.y + f.h - KUTU.alt * s);
      sahneKap.removeChild(ogreKap); sahneKap.addChildAt(ogreKap, sahneKap.getChildIndex(grup));
      const k = Math.max(kp * s, Math.min(1.12 * s, f.w * 0.94 / (R0.sag - R0.sol))), ust = f.y + m + lh + gap * 3, cerUst = grup.y + RAY.y * s;
      const ny = Math.max(cerUst + 26 * s - (R0.alt - 40) * k, Math.min(cerUst + 26 * s, ust - R0.ust * k));   // his torso's bottom stays behind the rail
      ogreKap.scale.set(-k, k); ogreKap.position.set(f.x + f.w / 2 + (R0.sol + R0.sag) / 2 * k, ny);   // his box centred (mirrored)
      ogreZemin.visible = false;
      durum.k = s;
    }
    L.b0 = { x: L.position.x, y: L.position.y, s: L.scale.x };
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  // the rail (its painted box, the ogre's head over it included) in CSS px: tests compare it with the shell's free area
  function kutu() {
    if (!Y || !grup) return null;
    const s = grup.scale.x * Y.k, x0 = Y.x + grup.x * Y.k, y0 = Y.y + grup.y * Y.k, f = bolge && bolge.free;
    const ust = Math.max(y0 + RAY.y * s, f ? f.y : 0), alt = y0 + (RAY.y + RAY.h) * s;
    const ic = { x: x0 + IC.x * s, y: y0 + IC.y * s, w: IC.w * s, h: IC.h * s };      // the frame's opening (the symbols' area)
    const dk = ERISIM && ERISIM.dinlenKutu, ok = ogreKap, ekr = (x, y) => ({ x: Y.x + (ok.x + ok.scale.x * x) * Y.k, y: Y.y + (ok.y + ok.scale.y * y) * Y.k });   // sahneKap at rest is identity
    const dinlen = dk && ok ? (() => { const a = ekr(dk.sol, dk.ust), b = ekr(dk.sag, dk.alt); return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) }; })() : null;
    return { x: x0 + RAY.x * s, y: ust, w: RAY.w * s, h: alt - ust, olcek: s, hucre: hucre() * s, satir: durum.satir, acik: ic,
      maskot: ogre ? (() => { const b = ogre.view.getBounds(); return { x: b.x, y: b.y, w: b.width, h: b.height }; })() : null, maskotDinlen: dinlen,
      maskotOn: ogreKap && grup ? sahneKap.getChildIndex(ogreKap) > sahneKap.getChildIndex(grup) : null, ayna: ogreKap ? ogreKap.scale.x < 0 : null,
      logo: logo ? (() => { const b = logo.getBounds(); return { x: b.x, y: b.y, w: b.width, h: b.height }; })() : null };
  }

  // =====================================================================================================================
  // effect hooks of the clips (symbols and the ogre): one place turns a clip's fx event into particles and shakes
  // =====================================================================================================================
  const KIRINTI = ['fx/chunk_ham', 'fx/chunk_sausage'];
  function fx(e, k) {
    const d = e.data || {}, Ef = S.Efekt, at = part => { const p = (part && k.nokta(part)) || { x: 0, y: 0 }; return ef(k.view, p.x, p.y); };
    const renk = d.renk ? parseInt(String(d.renk).replace('#', ''), 16) : 0xffffff, s = durum.k;
    try {
      switch (e.name) {
        case 'isilti': { const p = at(d.part); Ef.patlat('isilti', p.x, p.y, { adet: d.adet || 6, renk: [0xffffff, renk], olcek: [0.25, 0.5] }); break; }
        case 'halka': { const p = at(d.part); Ef.sokHalkasi(p.x, p.y, { yaricap: 46 * s, renk, sure: 0.35 }); break; }
        case 'toz': { const p = at(d.part); Ef.patlat('toz', p.x, p.y + 30 * s, { adet: d.adet || 5, olcek: [0.12, 0.22], renk: [0xd8e0e0, 0xa0b0b0] }); break; }
        case 'sarsinti': Ef.sarsinti((d.guc || 2) * s, 0.2, { hedef: sahneKap }); break;
        case 'kivilcim': { const p = at(d.part); Ef.patlat('kivilcim', p.x, p.y, { adet: d.adet || 8, olcek: [0.25, 0.55], hiz: [160, 380] }); break; }
        case 'atis': atis(); break;                    // the chop lands: the cleavers fly to their cells (or one sticks in the rail)
        case 'tik': { const p = at('handR'); Ef.patlat('kivilcim', p.x, p.y, { adet: 4, olcek: [0.2, 0.35], hiz: [120, 240] }); break; }
        default: break;
      }
    } catch (x) { console.error(x); }
  }

  // =====================================================================================================================
  // sound: every name passes here (clips, the board and the handlers) on its way to the shared engine
  // =====================================================================================================================
  let antiAcik = false, antiBitT = 0, sonSes = {}, sonSlamStop = -1, bigTier = 0, sayimT = 0, sayimAcik = false;
  function sesCal(ad, op) {
    SO.sesGunluk[ad] = (SO.sesGunluk[ad] || 0) + 1;
    const Ses = root.Ses; if (!Ses) return null;
    try { return Ses.cal(ad, op); } catch (e) { return null; }
  }
  function antiDur(sn) { clearTimeout(antiBitT); antiBitT = 0; antiAcik = false; if (root.Ses) root.Ses.dur('anticipation', sn == null ? 0.08 : sn); }
  function sesKoprusu(ad, op) {
    op = op || {};
    switch (ad) {
      case 'spin_start': return;
      case 'reel_stop': {
        if (op.slam) { const t = S.saat.game; if (t - sonSlamStop < 200) return; sonSlamStop = t; }
        return sesCal('reel_stop', { pan: ((op.reel || 0) - 2.5) * 0.16, semis: [0, 1, -1, 2, -2, 1][op.reel || 0] * 0.5 });
      }
      // one loop over the whole anticipation: a reel that stops only schedules the end; the next slowed reel keeps the loop going
      case 'anticipation': if (antiBitT) { clearTimeout(antiBitT); antiBitT = 0; } if (!antiAcik) { antiAcik = true; SO.sesGunluk.anticipation = (SO.sesGunluk.anticipation || 0) + 1; if (root.Ses) root.Ses.dongu('anticipation'); } return;
      case 'anticipation_end': clearTimeout(antiBitT); antiBitT = setTimeout(() => { antiBitT = 0; antiDur(0.15); }, 600); return;
      case 'win': case 'transform': case 'drop_out': case 'drop_land': case 'pop': return;
      default: break;
    }
    // many symbols of one line start their win clips together: one sound at most twice per 100 ms (no restart storm)
    const t = performance.now(), L = (sonSes[ad] || []).filter(x => t - x < 100); if (L.length >= 2) { sonSes[ad] = L; return null; } L.push(t); sonSes[ad] = L;
    const o = {}; if (op.vol) o.vol = op.vol; if (op.tier !== undefined) o.tier = op.tier; if (op.semis) o.semis = op.semis;
    return sesCal(ad, o);
  }
  function kabukSesi(ad, op) {
    const Ses = root.Ses;
    switch (ad) {
      case 'sayim': bigTier = 0; sesCal('bigwin_big'); SO.sesGunluk.count_loop = (SO.sesGunluk.count_loop || 0) + 1; if (Ses) Ses.dongu('count_loop'); sayimAcik = true; clearTimeout(sayimT);
        sayimT = setTimeout(sayimBitir, Math.max(400, ((op && op.sure) || 2) * 1000)); return;
      case 'kademe': bigTier++; kademe(); return sesCal(bigTier === 1 ? 'bigwin_mega' : 'bigwin_epic');
      case 'maks': return sesCal('max_win');
      case 'bonusKart': return sesCal('bonus_card');
      case 'toplamKart': return sesCal('total_card');
      case 'mystery': return sesCal('mystery_card', op);
      default: return sesCal(ad, op);
    }
  }
  function sayimBitir() { clearTimeout(sayimT); if (root.Ses && sayimAcik) { root.Ses.dur('count_loop', 0.1); sesCal('count_end'); } sayimAcik = false; }

  // a reel has stopped: its BONUS weight thuds a step higher
  function makaraDurdu(c) {
    if (!st || !st.hedef) return; const col = st.hedef[c]; if (!col) return;
    if (col.includes('S')) {
      st.bonusN = (st.bonusN || 0) + 1; const n = st.bonusN;
      sesCal('bonus_land_' + Math.min(3, n), n > 3 ? { semis: (n - 3) * 2 } : undefined);
      bakTahta(tahta.cellCenter(c, col.indexOf('S')));
    }
  }

  /* ---- THE CHOP (the game's signature): the ogre swings his cleaver down on the rail's left post (his clip 'chop'), and at the
     blow (fx 'atis') one cleaver per target flies from his fist, spinning, into its cell: a steel ring, chips, the cell's symbol
     becomes the CLEAVER (WILD) with its value. With no target (idle) a cleaver sticks into the rail's beam and wobbles. */
  let atisBekle = null;
  function chopBaslat(hedefler, yapis) {
    return new Promise(coz => {
      atisBekle = { hedefler, yapis, coz, t: setTimeout(() => { if (atisBekle) atis(); }, 1600) };
      ogre.tepki('chop');
    });
  }
  function atis() {
    const a = atisBekle; atisBekle = null;
    const p0 = ef(ogre.view, ...(() => { const n = ogre.nokta('handR'); return n ? [n.x, n.y] : [0, 0]; })());
    const Ef = S.Efekt, s = durum.k;
    Ef.patlat('kivilcim', p0.x, p0.y, { adet: 8, olcek: [0.25, 0.5], hiz: [160, 320] }); Ef.sarsinti(4 * s, 0.22, { hedef: sahneKap }); askiSars(1);
    if (!a) { bostaAtis(p0); return; }
    clearTimeout(a.t);
    SO.sayac.atis++;
    const isler = a.hedefler.map((w, i) => S.wait(i * T(0.09)).then(() => bicakUcur(p0, w, a.yapis)));
    Promise.all(isler).then(() => a.coz());
  }
  function bicakUcur(p0, w, yapis) {
    const s = durum.k, h = hucreEf(w.c, w.r), b = spr('fx/cleaver', 96 * s), sure = T(0.34);
    b.anchor.set(0.3, 0.7); S.katman.efekt.addChild(b);
    const tepe = Math.min(p0.y, h.y) - 120 * s, don = (w.c % 2 ? 1 : -1) * (2 + 0.5 * w.r);
    sesCal('cleaver_whoosh', { vol: 0.6, semis: w.c - 2 });
    return S.tween(sure, (e) => { if (b.destroyed) return; const v = 1 - e; b.position.set(v * v * p0.x + 2 * v * e * ((p0.x + h.x) / 2) + e * e * h.x, v * v * p0.y + 2 * v * e * tepe + e * e * h.y);
      b.rotation = don * Math.PI * 2 * e - 0.4; b.scale.set(96 * s / b.texture.width * (0.8 + 0.3 * e)); }, S.ease.inOut)
      .then(() => {
        sil(b);
        sesCal('cleaver_thunk', { semis: w.mult >= 10 ? 4 : w.mult >= 5 ? 2 : 0 }); sesCal('cleaver_ring', { vol: 0.5, delay: 0.05, semis: w.mult >= 10 ? 5 : w.mult >= 5 ? 3 : w.mult >= 3 ? 1 : 0 });
        S.Efekt.patlat('kivilcim', h.x, h.y, { adet: 6 + w.mult, olcek: [0.25, 0.5] }); S.Efekt.sokHalkasi(h.x, h.y, { yaricap: 52 * durum.k, renk: 0xfff0c8, sure: 0.32 });
        S.Efekt.patlat('tema', h.x, h.y, { adet: 4, doku: KIRINTI, olcek: [0.3, 0.5], hiz: [120, 260], yercekimi: 900, omur: [0.4, 0.7] });
        if (yapis) yapistirW(w, true); else { degisimTut(tahta.degistir(w.c, w.r, 'W')); satirEtiketi(w, true); }
      });
  }
  // idle: the cleaver sticks into the rail's beam above a column, wobbles, and is pulled out a few seconds later
  function bostaAtis(p0) {
    SO.sayac.bostaAtis++;
    const s = durum.k, col = 1 + Math.floor(Math.random() * 4), hx = TAHTA_M[0] - IZGARA_H / 2 * 1.2 + col * C + C / 2, hy = RAY.y + 12;
    const h = grupEf(hx, hy), b = spr('fx/cleaver', 92 * s); b.anchor.set(0.15, 0.85); S.katman.efekt.addChild(b);
    sesCal('cleaver_whoosh', { vol: 0.5 });
    S.tween(T(0.3), (e) => { if (b.destroyed) return; const v = 1 - e; b.position.set(v * p0.x + e * h.x, v * v * p0.y + 2 * v * e * (Math.min(p0.y, h.y) - 90 * s) + e * e * h.y); b.rotation = -Math.PI * 2 * 1.5 * e + 0.6; }, S.ease.inOut)
      .then(() => {
        sesCal('cleaver_thunk', { vol: 0.7 }); sesCal('cleaver_ring', { vol: 0.35, delay: 0.04 }); S.Efekt.patlat('toz', h.x, h.y, { adet: 5, olcek: [0.1, 0.2], renk: [0xd8e0e0, 0x90a0a0] });
        S.Efekt.patlat('kivilcim', h.x, h.y, { adet: 6, olcek: [0.2, 0.4] }); S.Efekt.sarsinti(2 * s, 0.15, { hedef: sahneKap });
        return S.tween(0.6, (e, u) => { if (!b.destroyed) b.rotation = 0.6 + 0.12 * Math.sin(u * 28) * (1 - u); }, S.ease.lin, { ambient: true });
      })
      .then(() => S.wait(3.5, { ambient: true }))
      .then(() => S.tween(0.4, (e) => { if (!b.destroyed) { b.alpha = 1 - e; b.position.y = h.y - 30 * s * e; } }, S.ease.out, { ambient: true }))
      .then(() => sil(b));
  }
  // a cleaver's value on its cell (kept until the next spin)
  function satirEtiketi(w, anim) {
    const et = tahta.etiket(w.c, w.r, 'x' + w.mult, { kalici: true, dy: hucre() * 0.28 }); satirEtiket.push(et);
    if (anim) { const v = et.view, sc = v.scale.x || 1; S.tween(T(0.34), (k, u) => { if (!v.destroyed && v.scale) v.scale.set(sc * (1 + 0.6 * Math.sin(Math.PI * u))); }, S.ease.out); }   // the label may be removed mid-pop (a bonus starts)
  }
  function etiketSil() { for (const e of satirEtiket.splice(0)) e.kaldir(); for (const h of hatEtiket.splice(0)) sil(h.view); }
  // Butcher's Dozen: cleavers stay where they struck (the sticky layer stays over its cell while the reels spin underneath)
  function yapistirW(w, anim) {
    const k = w.c + ',' + w.r; if (yapiskan.has(k)) return;
    tahta.yapistir(w.c, w.r, 'W', { giris: !!anim });
    const et = tahta.etiket(w.c, w.r, 'x' + w.mult, { kalici: true, dy: hucre() * 0.28 });
    yapiskan.set(k, { w, et }); SO.sayac.yapiskan++;
    if (anim) { const p = hucreEf(w.c, w.r); S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 50 * durum.k, renk: 0xbfe8ff, sure: 0.4 }); }
  }
  function yapiskanSil() { for (const y of yapiskan.values()) y.et.kaldir(); yapiskan.clear(); if (tahta) tahta.yapiskanTemizle(); }

  // ---- PRIME CUT badges (free spins): a rosette-stamped chop on the cell's corner; the weigh-in throws them on the scale
  function kesimKoy(cuts) {
    for (const [c, r] of cuts) {
      const p = hucreEf(c, r), b = spr('bonus/prime', hucre() * durum.k * 0.58); b.position.set(p.x + hucre() * durum.k * 0.26, p.y - hucre() * durum.k * 0.24);
      S.katman.efekt.addChild(b); kesimler.push({ c, r, b });
      const sc = b.scale.x; b.scale.set(0.01); S.tween(T(0.28), (e) => b.scale.set(sc * (0.2 + 0.8 * e + 0.25 * Math.sin(Math.PI * e))), S.ease.out);
    }
    if (cuts.length) { sesCal('prime_cut', { vol: 0.8 }); SO.sayac.kesim += cuts.length; }
  }
  function kesimSil() { for (const k of kesimler.splice(0)) sil(k.b); }

  // =====================================================================================================================
  // 4. the event player (math/OLAYLAR.md)
  // =====================================================================================================================
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  const bonusSayisi = ids => ids.filter(Boolean).reduce((n, col) => n + col.filter(x => x === 'S').length, 0);
  const BEKLENTI = { kosul: gorunen => bonusSayisi(gorunen) >= 2, tut: id => id === 'S' };
  // the board the reels run to: a cleaver cell shows an ordinary symbol until the ogre's cleaver strikes it
  function makaraTahtasi(board, hedefler) {
    if (!hedefler.length) return board;
    const dolgu = DOLGU0.filter(id => !durum.kalkan.includes(id) && id[0] === 'L'), b = board.map(col => col.slice());
    for (const w of hedefler) b[w.c][w.r] = dolgu[(w.c * 7 + w.r * 3) % dolgu.length] || 'H4';
    return b;
  }

  // a line cut by the cleaver: a bright slice runs along its cells (left to right) with a meat-chunk spray, its amount appears
  async function hatKes(l, i, toplu) {
    SO.sayac.satir++;
    const pts = l.cells.map(([c, r]) => hucreEf(c, r)), s = durum.k, n = pts.length;
    const iz = S.Efekt.iz({ renk: IZ[l.sym] || 0xfff0c8, kalinlik: 18 * s, uzunluk: 0.2 });
    const sl = spr('fx/slice', 150 * s); sl.blendMode = 'add'; sl.tint = 0xffffff; S.katman.efekt.addChild(sl);
    if (!toplu) sesCal('line_slice', { vol: 0.7, semis: Math.min(6, i) });
    const sure = T(toplu ? 0.24 : 0.32);
    await S.tween(sure, e => { const t = e * (n - 1), j = Math.min(n - 2, Math.floor(t)), u = t - j, x = pts[j].x + (pts[j + 1].x - pts[j].x) * u, y = pts[j].y + (pts[j + 1].y - pts[j].y) * u;
      iz.takip(x, y); sl.position.set(x, y); sl.rotation = Math.atan2(pts[j + 1].y - pts[j].y, pts[j + 1].x - pts[j].x); sl.alpha = 1 - 0.4 * e; }, S.ease.inOut);
    iz.bitir(); sil(sl);
    const son = pts[n - 1]; S.Efekt.patlat('kivilcim', son.x, son.y, { adet: 6, olcek: [0.2, 0.4], renk: [0xffffff, IZ[l.sym] || 0xfff0c8] });
  }
  // a line's amount: painted numerals on its own cell of its own line (kept until the next spin; the scale multiplies them)
  function hatTutar(l) {
    const n = l.cells.length, orta = Math.min(n - 1, 2), sira = l.cells.map((q, j) => j).sort((a, b) => Math.abs(a - orta) - Math.abs(b - orta) || b - a);
    const dolu = new Set(hatEtiket.map(t => t.hucre)), j = sira.find(j => !dolu.has(l.cells[j].join(','))), kaydir = j == null ? 1 : 0;
    const [c, r] = l.cells[j == null ? orta : j], p = tahta.cellIn(c, r, S.katman.efekt), h = Math.round(hucre() * durum.k * 0.3);
    const t = konturSayi(h, { bicim: v => paraMetni(Math.round(v)) }); t.kur(l.win); t.deger0 = l.win; t.hucre = c + ',' + r;
    if (kaydir) p.y += hucre() * durum.k * 0.5 * hatEtiket.filter(e => e.hucre === t.hucre).length;
    t.view.position.set(p.x, p.y + hucre() * durum.k * 0.3); S.katman.efekt.addChild(t.view); hatEtiket.push(t);
    const v = t.view; v.scale.set(0.3); S.tween(T(0.22), e => v.scale.set(0.3 + 0.7 * e), S.ease.out);
    return t;
  }
  const WIN_SES = x => (x >= 10 ? 'win_big' : x >= 2 ? 'win_mid' : 'win_small');

  const OLAY = {
    // Mystery Cut (first event of a Mystery round): NO card (hooks.mystery is never called) and the stage never looks at e.kind.
    // The buy spin tells the result: the BONUS weights land reel by reel; 3 / 4 / 5 start the bonuses and the kit's card names it.
    async mystery() {
      st.mystery = true; SO.sayac.mystery = (SO.sayac.mystery || 0) + 1;
      ogre.tepki('chuckle'); sesCal('chuckle', { delay: 0.1 });
      const p = teraziEf(TERAZI.dial); S.Efekt.hale(p.x, p.y, { yaricap: 110 * durum.k, renk: 0xbfe8ff, nabiz: 1.4, sure: 1.2 });
      await S.wait(T(0.35));
    },
    // a spin: the reels run to the engine's board (cleaver cells still plain); then the ogre chops the cleavers in; prime cuts land
    async reveal(e, sonraki, hooks) {
      const free = e.gameType === 'freegame';
      if (!free) hooks.spinStart({ first: st.ilk, free: false });
      st.ilk = false; st.son = e; st.tahta = e.board; st.bonusN = 0; st.spinAcik = true; st.kazandi = false;
      S.saat.slam(false); st.slam = false;
      hatSondurDur(); etiketSil(); kesimSil(); tahta.kazancTemizle(true);
      const dolgu = DOLGU0.filter(id => !durum.kalkan.includes(id)).join(',');
      if (e.rows !== durum.satir || dolgu !== durum.dolgu) { await degisimBekle(); tahtaKur(e.rows, tahta ? null : e.board); }
      if (free && e.level !== durum.seviye) teraziKoy(e.level, Math.max(durum.agirlik, E().LEVELS.need[e.level]), true);
      for (const w of e.sticky || []) yapistirW(w, false);
      if (ogre.durum === 'idle') ogre.tepki('spin');
      sesCal('reel_start', { vol: 0.8 });
      const yeni = (e.cleavers || []).filter(w => !yapiskan.has(w.c + ',' + w.r));
      st.hedef = e.board;
      await tahta.don(makaraTahtasi(e.board, yeni), { turbo: turboMu(), beklenti: durum.turbo === 2 ? null : BEKLENTI });
      antiDur(0.08);
      ogre.bak(null); SO.sayac.bonusSay.push(st.bonusN);
      if (yeni.length) await chopBaslat(yeni, durum.bonus === 'dozen');
      if (e.cuts && e.cuts.length) { kesimKoy(e.cuts); await S.wait(T(0.3)); }
      if (st.mystery && !free && st.bonusN < 3 && ogre.durum === 'idle') ogre.tepki('sad');
      if (!sonraki || (sonraki.type !== 'lines' && sonraki.type !== 'scaleJump' && sonraki.type !== 'weighIn')) spinBitti(hooks, 0);
    },
    // One Chop: he slams the scale; the needle shoots to the level, the plate turns to its name, the multiplier stamps
    async scaleJump(e) {
      SO.sayac.ziplama = (SO.sayac.ziplama || 0) + 1;
      sesCal('scale_jump'); ogre.tepki('weigh');
      const t = terazi; t.kefeV += 420;
      teraziKoy(0, 0, true, false); await S.wait(T(0.25));
      teraziKoy(e.level, E().LEVELS.need[e.level], true, false); sesCal('needle_tick', { semis: e.level * 2 });
      await seviyeParla(e.level);
      if (e.level >= 3) sesCal('level_up', { semis: e.level });
      await S.wait(T(0.3));
    },
    // the Weigh-In: the ogre reaches over the scale; every prime cut leaves its cell in an arc and drops in the pan, the pan dips,
    // the needle steps through the weight one cut at a time with a rising tick
    async weighIn(e) {
      SO.sayac.tartim++;
      if (ogre.durum !== 'levelUp') ogre.tepki('weigh');
      const t = terazi, pan = teraziEf([TERAZI.pan[0], TERAZI.pan[1] - 6]), w0 = durum.agirlik, sira = kesimler.slice(), n = sira.length || e.cuts.length;
      kesimler.length = 0;
      const isler = sira.map((k, i) => S.wait(i * T(0.14)).then(() => {
        const b = k.b, x0 = b.position.x, y0 = b.position.y, sc = b.scale.x, tepe = Math.min(y0, pan.y) - 110 * durum.k;
        return S.tween(T(0.4), (q) => { const v = 1 - q; b.position.set(v * x0 + q * pan.x, v * v * y0 + 2 * v * q * tepe + q * q * pan.y); b.rotation = q * 5; b.scale.set(sc * (1 - 0.45 * q)); }, S.ease.inOut)
          .then(() => {
            sil(b); t.kefeV += 260; const w = Math.min(e.weight, w0 + i + 1); t.ibreH = ibreAci(w); durum.agirlik = w;
            sesCal('weigh_drop', { semis: Math.min(10, i * 2) }); sesCal('needle_tick', { vol: 0.5, delay: 0.06, semis: Math.min(12, w / 2) });
            S.Efekt.patlat('isilti', pan.x, pan.y, { adet: 6, renk: [0xffffff, 0xffe080], olcek: [0.2, 0.4] });
          });
      }));
      await Promise.all(isler);
      durum.agirlik = e.weight; t.ibreH = ibreAci(e.weight);
      if (!n) await S.wait(T(0.2));
      await S.wait(T(0.25));
    },
    // a level: the pan drops, the dial blazes, the plate turns to the new name, the lowest letter falls off the rail, +3 spins
    async levelUp(e, sonraki, hooks) {
      SO.sayac.seviye++;
      ogre.tepki('levelUp');
      sesCal(e.level >= 5 ? 'feast_gong' : 'level_up', { semis: e.level });
      terazi.kefeV += 500;
      teraziKoy(e.level, e.weight, true);
      await seviyeParla(e.level);
      if (e.removed) { durum.kalkan = durum.kalkan.concat([e.removed]); harfDus(e.removed); }
      if (e.add > 0) { st.kalan = (st.kalan || 0) + e.add; hooks.retrigger({ added: e.add, left: st.kalan }); artiSpin(e.add); }
      await S.wait(T(0.5));
    },
    // the spin's winning lines: they light up and play their win clips; the cleaver cuts them one by one, each shows its amount
    async lines(e, sonraki, hooks) {
      const sw = sonraki && sonraki.type === 'spinWin' ? sonraki : null, x = (sw ? sw.win : e.sum) / 100;
      sesCal(WIN_SES(x), { tier: x >= 10 ? 3 : x >= 2 ? 2 : 1 });
      const specs = e.lines.map(l => ({ hucreler: l.cells, tur: 'hat', renk: IZ[l.sym] || 0xffd24a }));
      const isik = tahta.kazanc(specs, { turbo: turboMu() });
      bakTahta(tahta.cellCenter(2, Math.floor(durum.satir / 2)));
      if (ogre.durum === 'idle' || ogre.durum === 'spin') ogre.tepki(x >= 5 ? 'react_small' : 'slice');
      const toplu = e.lines.length > 5, etiketli = e.lines.length <= 8;
      if (!toplu) for (let i = 0; i < e.lines.length; i++) { await hatKes(e.lines[i], i, false); if (etiketli) hatTutar(e.lines[i]); }
      else { sesCal('line_slice', { vol: 0.8 }); await Promise.all(e.lines.map((l, i) => S.wait(i * T(0.07)).then(() => hatKes(l, i, true)).then(() => { if (etiketli) hatTutar(l); }))); }
      st.kazandi = true;
      await isik;
    },
    // the scale multiplies the spin: the dial flares, its "xN" flies to the board and every line amount counts up
    async spinWin(e, sonraki, hooks) {
      const m = e.levelMult;
      if (m > 1) {
        SO.sayac.carpan = (SO.sayac.carpan || 0) + 1;
        sesCal('spin_bang', { tier: m >= 10 ? 3 : m >= 3 ? 2 : 1 });
        const p = teraziEf(TERAZI.dial), s = durum.k, hedef = tahtaMerkez();
        S.Efekt.sokHalkasi(p.x, p.y, { yaricap: (80 + 6 * e.level * e.level) * s, renk: e.level >= 5 ? 0xffb050 : 0xfff0c0, sure: 0.5 });
        const big = konturSayi(Math.round((40 + 5 * e.level) * s)); big.kur('x' + m); big.view.position.set(p.x, p.y); S.katman.efekt.addChild(big.view);
        await S.tween(T(0.42), (k, u) => { big.view.position.set(p.x + (hedef.x - p.x) * k, p.y + (hedef.y - p.y) * k); big.view.scale.set(0.6 + 0.8 * Math.sin(Math.PI * Math.min(1, u * 1.4)) + 0.4 * k); }, S.ease.inOut);
        S.tween(T(0.3), (k) => { big.view.alpha = 1 - k; big.view.scale.set(1 + 0.4 * k); }).then(() => sil(big.view));
        await Promise.all(hatEtiket.map(t => t.say(t.deger0, t.deger0 * m, { sure: T(0.5), ses: 'count_tick', sesAralik: 80 })));
      }
      st.toplam += e.paid; st.kazandi = true; hooks.win({ total: st.toplam });
      await S.wait(T(0.42));
      spinBitti(hooks, e.paid);
    },
    // BONUS weights that start a bonus: they blaze, the ogre roars, then the game's own intro scene (inside hooks.bonusStart)
    async fsTrigger(e, sonraki, hooks) {
      st.bonus = e.kind; st.tabanKazanc = st.toplam; st.kalan = e.spins;
      const B = BONUS[e.kind] || BONUS.market;
      if (root.Ses && root.Ses.isit) root.Ses.isit(['bonus_trigger', 'bonus_intro', 'bonus_outro', 'roar', 'music:' + B.muzik]);
      sesCal('bonus_trigger');
      ogre.tepki('bonus');
      if (e.bonus && e.bonus.length) await tahta.kazanc({ hucreler: e.bonus, tur: 'kume', renk: 0xffd060, izYap: () => null }, { turbo: turboMu() });
      st.fsOlay = e; st.girisBitti = false;
      await hooks.bonusStart({ kind: e.kind, spins: e.spins });
      if (!st.girisBitti) await bonusGecis(true, e);
    },
    // Ogre's Banquet: the rail drops a sixth row of hooks (6 x 6, 40 lines)
    async expand(e) {
      SO.sayac.genis = (SO.sayac.genis || 0) + 1;
      sesCal('expand'); sesCal('chain_creak', { delay: 0.2 }); ogre.tepki('react_big'); askiSars(2);
      S.Efekt.sarsinti(8 * durum.k, 0.4, { hedef: sahneKap });
      await S.Efekt.gecis.parlama({ renk: 0xffd890, orta: () => degisimBekle().then(() => tahtaKur(e.to)) });
    },
    fsSpin(e, sonraki, hooks) { st.kalan = e.left; hooks.fsSpin({ left: e.left }); hooks.spinStart({ first: false, free: true }); sesCal('fs_spin'); },
    async retrigger(e, sonraki, hooks) {
      if (e.add > 0) { sesCal('retrigger'); st.kalan = e.left; hooks.retrigger({ added: e.add, left: e.left }); artiSpin(e.add); }
      ogre.tepki('react_small');
      const b = st.son && st.son.bonus; if (b && b.length) await tahta.kazanc({ hucreler: b, tur: 'kume', renk: 0xffd060, izYap: () => null }, { turbo: turboMu() });
    },
    // Ogre's Banquet under its floor: the feast is not over, one more spin
    async overtime(e, sonraki, hooks) {
      SO.sayac.uzatma = (SO.sayac.uzatma || 0) + 1;
      sesCal('feast_gong'); sesCal('grunt', { delay: 0.3 }); ogre.tepki('react_big');
      hooks.retrigger({ added: 1, left: 1 });
      const p = teraziEf(TERAZI.dial); S.Efekt.hale(p.x, p.y, { yaricap: 140 * durum.k, renk: 0xffb050, nabiz: 2, sure: 1 });
      await S.wait(T(0.6));
    },
    floorTopUp(e, sonraki, hooks) { st.toplam += e.add; hooks.win({ total: st.toplam }); sesCal('spin_bang'); },
    wincap(e, sonraki, hooks) { st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); S.Efekt.sarsinti(12 * durum.k, 0.5, { hedef: sahneKap }); askiSars(3); sesCal('max_win'); },
    async fsEnd(e, sonraki, hooks) {
      if (st.gec) { S.saat.skip(false); tahta.kazancTemizle(true); if (st.tahta) tahta.koy(st.tahta); teraziKoy(e.level, e.weight, false); }
      sesCal('bonus_outro');
      const kart = hooks.bonusEnd({ kind: e.kind, win: e.win, total: st.toplam, skipped: st.gec, capped: st.tavan });
      await kutla(e.win / 100, kart);
      await bonusGecis(false, e);
      st.bonus = null; st.gec = false; st.kartli = true;
    },
    // the end of the round: the shell counts BIG / MEGA / EPIC on its card; the stage celebrates behind it
    async finalWin(e, sonraki, hooks) {
      const kart = hooks.final({ win: e.win });
      if (st.kartli) await kart; else await kutla(e.win / 100, kart);
      sayimBitir();
      if (!durum.bonus && durum.yazili) { durum.yazili = false; teraziKoy(0, 0, true, true); }
    },
  };
  // the dial blazes for a level (brass glow, sparkles; Feast: warm gold rays)
  async function seviyeParla(lv) {
    const p = teraziEf(TERAZI.dial), s = durum.k, t = terazi;
    durum.yazili = true;
    S.Efekt.sokHalkasi(p.x, p.y, { yaricap: (70 + 12 * lv) * s, renk: lv >= 5 ? 0xffb050 : 0xfff0c0, sure: 0.45 });
    S.Efekt.patlat('isilti', p.x, p.y, { adet: 8 + lv * 3, alan: [120 * s, 120 * s], renk: [0xffffff, lv >= 5 ? 0xffc060 : 0xfff0b0] });
    if (lv >= 4) S.Efekt.isinlar(p.x, p.y, { yaricap: 220 * s, renk: lv >= 5 ? 0xffc060 : 0xfff0c0, alfa: 0.35, sure: T(1.1) });
    const y = t.yazi, sc = y.scale.x; await S.tween(T(0.3), (k, u) => y.scale.set(sc, sc * Math.abs(Math.cos(Math.PI * u))), S.ease.inOut);
    y.scale.set(sc);
    const c = t.carpan.view; if (c.visible) S.tween(T(0.3), (k, u) => c.scale.set(1 + 0.6 * Math.sin(Math.PI * u)), S.ease.out);
  }
  // the lowest letter leaves the rail for the rest of the bonus: a big painted letter drops off its hook and falls away
  function harfDus(id) {
    sesCal('letter_drop', { delay: 0.15 });
    const s = durum.k, p = grupEf(TAHTA_M[0], RAY.y + 30), b = spr('sym/' + id, 130 * s); b.position.set(p.x, p.y); S.katman.efekt.addChild(b);
    S.Efekt.patlat('toz', p.x, p.y, { adet: 6, olcek: [0.12, 0.2] });
    S.tween(T(1.1), (e, u) => { b.position.set(p.x + 90 * s * u, p.y + (560 * u * u) * s); b.rotation = 1.6 * u; b.alpha = 1 - Math.max(0, (u - 0.7) / 0.3); }, S.ease.lin).then(() => sil(b));
  }
  // "+3" springs out of the scale (the kit's spin counter takes the added spins through hooks.retrigger)
  function artiSpin(n) {
    const s = durum.k, p = teraziEf([TERAZI.plate[0], TERAZI.plate[1] + 40]), t = konturSayi(Math.round(42 * s)); t.kur('+' + n); t.view.position.set(p.x, p.y); S.katman.efekt.addChild(t.view);
    S.tween(T(1.0), (e, u) => { t.view.position.y = p.y - 60 * s * e; t.view.scale.set(0.5 + 0.7 * Math.sin(Math.PI * Math.min(1, u * 2)) * (u < 0.5 ? 1 : 0.8) + 0.3 * e); t.view.alpha = u < 0.75 ? 1 : 1 - (u - 0.75) / 0.25; }, S.ease.out).then(() => sil(t.view));
  }
  /* win lines fade after the spin: they hold a moment (1.1 s; 0.5 s in turbo / autoplay), then the trails, the amounts and the
     dimming fade together over 0.4 s. A new spin or the bonus look cancels the fade and clears at once. */
  let hatGen = 0;
  function hatSondurDur() { hatGen++; const iz = tahta && tahta.view.children.find(c => c.label === 'iz'); if (iz) iz.alpha = 1; }
  function hatSondur() {
    const gen = ++hatGen, hizliMi = turboMu() || !!(st && st.ctx && st.ctx.auto), bekle = hizliMi ? 0.5 : 1.1, sure = hizliMi ? 0.3 : 0.4;
    SO.sayac.hatSonme = (SO.sayac.hatSonme || 0) + 1;
    S.wait(bekle, { ambient: true }).then(() => {
      if (gen !== hatGen || !tahta) return;
      const iz = tahta.view.children.find(c => c.label === 'iz'), ets = hatEtiket.slice();
      tahta.kazancTemizle(false);
      return S.tween(sure, k => { if (gen !== hatGen) return; if (iz) iz.alpha = 1 - k; for (const t of ets) if (!t.view.destroyed) t.view.alpha = 1 - k; }, S.ease.sine, { ambient: true })
        .then(() => { if (gen !== hatGen) return; if (iz) iz.alpha = 1; for (const t of ets) { const i = hatEtiket.indexOf(t); if (i >= 0) hatEtiket.splice(i, 1); sil(t.view); } });
    });
  }
  function spinBitti(hooks, win) {
    if (!st.spinAcik) return; st.spinAcik = false;
    if (st.kazandi) hatSondur();
    const free = st.son && st.son.gameType === 'freegame';
    if (!st.kazandi) { hooks.spinEnd({ win: 0, total: st.toplam }); if (!free && Math.random() < 0.2 && ogre.durum === 'idle') ogre.tepki('sad'); }
    else hooks.spinEnd({ win, total: st.toplam });
    if (st.slam) S.saat.slam(false);
  }

  /* oynat(round, hooks, ctx): plays one round's events in order. round.events is the engine's book. */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [];
    st = { toplam: 0, ilk: true, bonus: null, tavan: false, gec: false, slam: false, kartli: false, tabanKazanc: 0, son: null, tahta: null, ctx: ctx || {}, spinAcik: false, kazandi: false, mystery: false, kalan: 0 };
    durum.mesgul = true; SO.sayac.tur++; SO.sayac.bonusSay = []; S.saat.skip(false); S.saat.slam(false);
    try {
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i];
        // a skipped bonus is NOT played faster: what is left is only added up (the board and the scale follow), then the total card
        if (st.gec && st.bonus && e.type !== 'fsEnd') {
          if (e.type === 'spinWin') st.toplam += e.paid;
          else if (e.type === 'floorTopUp') st.toplam += e.add;
          else if (e.type === 'wincap') { st.tavan = true; st.toplam = e.win; }
          else if (e.type === 'levelUp') { if (e.removed) durum.kalkan = durum.kalkan.concat([e.removed]); teraziKoy(e.level, e.weight, false); }
          else if (e.type === 'weighIn') { durum.agirlik = e.weight; kesimSil(); }
          else if (e.type === 'reveal') { st.tahta = e.board; st.son = e; if (e.rows !== durum.satir) { await degisimBekle(); tahtaKur(e.rows, e.board); } if (st.bonus === 'dozen') for (const w of (e.sticky || []).concat(e.cleavers || [])) yapistirW(w, false); }
          else if (e.type === 'expand') { await degisimBekle(); tahtaKur(e.to); }
          continue;
        }
        const h = OLAY[e.type]; say(e.type);
        if (h) await h(e, ev[i + 1], hooks); else console.warn('sahne-oyun: no handler for event "' + e.type + '"');
      }
    } finally {
      durum.mesgul = false; S.saat.skip(false); S.saat.slam(false); if (kutlama) kutlaBitir(); sayimBitir();
      if (antiAcik) antiDur(0.1);
      if (atisBekle) { const a = atisBekle; atisBekle = null; clearTimeout(a.t); a.coz(); }
    }
  }

  // =====================================================================================================================
  // 5. transitions and celebrations
  // =====================================================================================================================
  function muzik(ad) { durum.muzik = ad; SO.sesGunluk['music:' + ad] = (SO.sesGunluk['music:' + ad] || 0) + 1; if (root.Ses && root.Ses.muzik) root.Ses.muzik(ad); }
  // the bonus look of the board (state, music, the scale at the start level), set while something covers the screen
  function bonusGorunum(e) {
    SO.sayac.gecis++;
    const B = BONUS[e.kind] || BONUS.market;
    durum.bonus = e.kind; durum.kalkan = (e.removed || []).slice();
    tahta.kazancTemizle(true); etiketSil(); hatSondurDur(); kesimSil();
    muzik(B.muzik); teraziKoy(e.level || 0, e.weight || 0, false, false);
    if (DOLGU0.filter(id => !durum.kalkan.includes(id)).join(',') !== durum.dolgu) tahtaKur(durum.satir);
  }
  async function bonusGecis(ac, e) {
    const B = BONUS[e.kind] || BONUS.market, m = tahtaMerkez();
    if (ac) {
      sesCal('bonus_intro');
      await S.Efekt.gecis.iris({ x: m.x, y: m.y, renk: B.perde, sure: T(0.5), acSure: T(0.6), bekle: 0.35, orta: () => degisimBekle().then(() => bonusGorunum(e)) });
      S.Efekt.gecis.renk(B.ton[0], { guc: B.ton[1], vinyet: B.ton[2], sure: 0.6 });
      ogre.tepki('bonus'); askiSars(1.4);
    } else {
      SO.sayac.gecis++;
      await S.Efekt.gecis.iris({ x: m.x, y: m.y, renk: 0x0c1a18, sure: T(0.45), acSure: T(0.55), orta: async () => { await degisimBekle();
        durum.bonus = null; durum.kalkan = []; hatSondurDur(); tahta.kazancTemizle(true); yapiskanSil(); etiketSil(); kesimSil(); muzik('base'); teraziKoy(0, 0, false, true);
        tahtaKur(5);
      } });
      S.Efekt.renkKatmani().sifirla(0.5);
    }
  }

  // =====================================================================================================================
  // 6. bonus intro scenes (oyun.bonusGiris): one painted full-screen moment per bonus, each with its own light, place and name.
  //    market  Market Day: the snowy winter market at noon, the big brass scale in the middle; the ogre rises in front of it, sniffs
  //            the air, roars; a cool mint light. The scale starts at SCRAPS.
  //    dozen   Butcher's Dozen: the cold room with thirteen cleavers on the wall rack over the chopping block; the cleavers rattle, he
  //            roars; ice-blue light. The scale starts at HEAVY x3, cleavers stick.
  //    banquet Ogre's Banquet: the great hall, the fire and the feast table: WARM gold (the reward). Starts at BANQUET x10, 6 x 6.
  //    The bonus name (painted), "FREE SPINS" (painted) and the count (the kit's painted digits via ctx.say). Everything is a
  //    function of the scene time t; a tap jumps to the end (ctx.atla); the scene holds its last frame until girisBitti.
  // =====================================================================================================================
  const GIRIS = {
    market: { sure: 2.2, ad: 1.2, sayi: 1.6, isik: 0xbff8e8 },
    dozen: { sure: 2.2, ad: 1.2, sayi: 1.6, isik: 0xcfeeff },
    banquet: { sure: 2.4, ad: 1.35, sayi: 1.75, isik: 0xffd080 },
  };
  let giris = null;
  // a second ogre for the scene: the same puppet as on the rail, neck at (x, y) in kap, scale f
  function girisOgre(kap, x, y, f) {
    const k = S.Kukla.olustur(SO.maskotTanim, { tohum: 38 }); k.boyut(640, 520); k.view.position.set(x, y); k.view.scale.set(f); kap.addChild(k.view);
    return k;
  }
  function girisKur(kind, o) {
    o = o || {};
    const P = PX(), G = GIRIS[kind], B = BONUS[kind], v = Y.gorunen, port = v.h > v.w * 1.05;
    const kok = new P.Container(); kok.label = 'giris'; S.katman.ust.addChild(kok);
    const cam = new P.Container(); cam.pivot.set(v.x + v.w / 2, v.y + v.h / 2); cam.position.set(v.x + v.w / 2, v.y + v.h / 2); kok.addChild(cam);
    const pl = spr(B.zemin, 0, { ax: 0.5, ay: 0.5 }), k = Math.max(v.w / pl.texture.width, v.h / pl.texture.height) * 1.04; pl.scale.set(k); pl.position.set(v.x + v.w / 2, v.y + v.h / 2); cam.addChild(pl);
    const perde = new P.Sprite(P.Texture.WHITE); perde.tint = B.perde; perde.alpha = 0.25; perde.position.set(v.x, v.y); perde.width = v.w; perde.height = v.h; cam.addChild(perde);
    const isin = spr('fx/glow', Math.min(v.w, v.h) * 1.1); isin.blendMode = 'add'; isin.tint = G.isik; isin.alpha = 0; cam.addChild(isin);
    // the ogre: rising from the bottom edge, roaring (his whole figure in any clip fits: ERISIM.g)
    const Eg = (ERISIM && ERISIM.g) || { ust: -270, sol: -500, sag: 345, alt: 320 }, gw = Eg.sag - Eg.sol, f = port ? Math.min(v.w * 0.95 / gw, v.h * 0.42 / (-Eg.ust + 260)) : Math.min(v.w * 0.52 / gw, v.h * 0.6 / (-Eg.ust + 220));
    const ox = port ? v.x + v.w / 2 : v.x + v.w * (o.ogreX || 0.27), oy = v.y + v.h - (port ? 130 : 210) * f;
    const og = girisOgre(cam, ox, oy, f);
    // the title and FREE SPINS with the count
    const ad = spr(B.ad, 0); const aw = Math.min(port ? v.w * 0.86 : v.w * 0.46, ad.texture.width); ad.scale.set(aw / ad.texture.width);
    const ax = port ? v.x + v.w / 2 : v.x + v.w * 0.68, ay = port ? v.y + v.h * 0.16 : v.y + v.h * 0.3; ad.position.set(ax, ay); ad.alpha = 0; cam.addChild(ad);
    const sira = new P.Container(); cam.addChild(sira);
    const fsw = spr('bonus/t_fs', 0); fsw.scale.set(aw * 0.62 / fsw.texture.width); sira.addChild(fsw);
    const sy = sayi(Math.round(aw * 0.2)); sira.addChild(sy.view);
    const siraDiz = () => { const sw = sy.view.width || 0, fw = fsw.width, gap = aw * 0.03, tw = sw + gap + fw; sy.view.position.set(-tw / 2 + sw / 2, 0); fsw.position.set(-tw / 2 + sw + gap + fw / 2, 0); };
    sira.position.set(ax, ay + ad.height * 0.5 + aw * 0.16); sira.alpha = 0;
    const amb = spr(B.amblem, Math.min(v.w, v.h) * 0.16); amb.position.set(ax, ay - ad.height * 0.5 - Math.min(v.w, v.h) * 0.1); amb.alpha = 0; cam.addChild(amb);
    const g = { kind, G, kok, cam, pl, perde, isin, og, ad, adMax: 1.8, sira, siraK: 1, sayi: sy, siraDiz, amb, t: 0, h: 0, son: G.sure, temiz: [], olaylar: [], ogY: oy, f };
    g.ciz = (t, h) => {
      const u = adim(t, 0, 0.6);
      g.perde.alpha = 0.25 + 0.4 * (1 - u);
      g.pl.scale.set(k * (1.08 - 0.06 * S.ease.out(u)));
      g.isin.alpha = 0.35 * adim(t, 0.5, 0.5) * (0.85 + 0.15 * Math.sin(h * 2.2)); g.isin.position.set(ax, ay);
      const r = S.ease.out(adim(t, 0.15, 0.55)); g.og.view.position.y = oy + (1 - r) * 320 * f;
      const a = adim(t, G.ad - 0.4, 0.3); g.amb.alpha = a; g.amb.rotation = 0.05 * Math.sin(h * 1.6 + t * 3); g.amb.scale.set(Math.min(v.w, v.h) * 0.16 / g.amb.texture.width * (0.6 + 0.4 * S.ease.back(a)));
    };
    g.olaylar.push([0.25, () => { g.og.tepki('bonus'); }], [0.55, () => sesCal('roar', { vol: 0.8 })]);
    siraDiz();
    return g;
  }
  function girisCiz(g, t, olayli) {
    const t0 = g.t; g.t = t;
    g.ciz(t, g.h);
    g.cam.scale.set(1 + 0.05 * S.ease.sine(adim(t, 0, g.son)));
    const a = adim(t, g.G.ad, 0.26);
    g.ad.alpha = Math.min(1, a * 3); g.ad.scale.set(g.ad.scale.y = (g.ad0 || (g.ad0 = g.ad.scale.x)) * (1 + (g.adMax - 1) * (1 - S.ease.back(a))));
    const b = adim(t, g.G.sayi, 0.22);
    g.sira.alpha = Math.min(1, b * 2.5); g.sira.scale.set(g.siraK * (0.6 + 0.4 * S.ease.back(b)));
    if (!olayli) return;
    for (const [at, fn] of g.olaylar) if (at > t0 && at <= t) { try { fn(); } catch (e) { console.error(e); } }
    if (g.G.ad > t0 && g.G.ad <= t) {
      sesCal('bonus_intro'); const p = g.ad.position;
      S.Efekt.sokHalkasi(p.x, p.y, { yaricap: g.ad.width * 0.6, renk: g.G.isik, sure: 0.5, katman: g.kok });
      S.Efekt.patlat('isilti', p.x, p.y, { adet: 14, alan: [g.ad.width * 0.9, g.ad.height * 0.8], renk: [0xffffff, g.G.isik], katman: g.kok });
    }
  }
  function girisSil(g) {
    if (!g) return;
    if (g.dur) g.dur();
    for (const h of g.temiz) try { h.kapat(0); } catch (e) {}
    if (g.og) { try { g.og.yokEt(); } catch (e) {} }
    if (g.kok.parent) g.kok.parent.removeChild(g.kok);
    g.kok.destroy({ children: true });
    if (giris === g) giris = null;
  }
  /* SO.giris(ctx) -> Promise: the scene plays and resolves when it holds its last frame (and the count has finished) */
  SO.giris = function (ctx) {
    ctx = ctx || {};
    if (giris) girisSil(giris);
    SO.sayac.giris = (SO.sayac.giris || 0) + 1;
    const kind = GIRIS[ctx.kind] ? ctx.kind : 'market', n = ctx.spins | 0;
    const g = giris = girisKur(kind);
    g.ctx = ctx;
    const sayiYaz = (val, bitti) => { if (g.kok.destroyed) return; g.sayi.kur(String(g.atlandi ? n : val)); g.siraDiz(); if (bitti) g.sayiBitti = true; };
    let coz; const p = new Promise(r => { coz = r; });
    const sayimBasla = () => { if (g.sayimBasladi) return; g.sayimBasladi = true; const q = ctx.say ? ctx.say(sayiYaz) : (sayiYaz(n, true), null); Promise.resolve(q).then(() => { g.sayiBitti = true; }); };
    const son = () => { g.atlandi = true; g.sayi.kur(String(n)); g.siraDiz(); if (!g.sayimBasladi) { g.sayimBasladi = true; g.sayiBitti = true; } girisCiz(g, g.son, false); };
    g.sayi.kur('0'); g.siraDiz();
    if (ctx.atla) ctx.atla(() => { if (giris === g && g.t < g.son) son(); });
    if (ctx.hizli) { sayimBasla(); son(); g.sayiBitti = true; }
    else girisCiz(g, 0, true);
    g.dur = S.every(dt => {
      if (g.kok.destroyed) return;
      if (g.t < g.son) { girisCiz(g, Math.min(g.son, g.t + dt / 1000), true); if (g.t >= g.G.sayi) sayimBasla(); }
      else { g.h += dt / 1000; g.ciz(g.t, g.h); }
      if (g.t >= g.son && g.sayiBitti && coz) { const c = coz; coz = null; c(); }
    }, { ambient: false });
    if (ctx.hizli && coz) { const c = coz; coz = null; c(); }
    return p;
  };
  /* SO.girisBitti({ kind, hizli }) -> Promise: after the player's tap the board switches to the bonus look under the scene, then the
     scene lifts (a push in and a fade, 0.6 s); the ogre on the rail roars */
  SO.girisBitti = async function (o) {
    o = o || {};
    const g = giris, e = st && st.fsOlay;
    if (e && !st.girisBitti) {
      st.girisBitti = true; await degisimBekle(); bonusGorunum(e);
      const B = BONUS[e.kind] || BONUS.market;
      S.Efekt.gecis.renk(B.ton[0], { guc: B.ton[1], vinyet: B.ton[2], sure: o.hizli ? 0 : 0.6 });
    }
    if (!g) return;
    if (o.hizli) { girisSil(g); return; }
    const c0 = g.cam.scale.x;
    await S.tween(0.6, k => { if (g.kok.destroyed) return; g.kok.alpha = 1 - k; g.cam.scale.set(c0 + 0.12 * k); }, S.ease.quadIn);
    girisSil(g);
    if (e) { ogre.tepki('bonus'); askiSars(1.4); const p = teraziEf(TERAZI.dial), B = BONUS[e.kind] || BONUS.market; S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 150 * durum.k, renk: B.renk, sure: 0.6 }); }
  };
  SO.girisDurum = () => giris ? { kind: giris.kind, t: giris.t, son: giris.son, sayiBitti: giris.sayiBitti, atlandi: giris.atlandi } : null;
  SO.girisAdim = t => { if (giris) { if (t >= giris.son) giris.atlandi = true; girisCiz(giris, Math.min(giris.son, t), false); } };

  // =====================================================================================================================
  // 7. The bonus total scene (oyun.sayimSahnesi): the bonus's own plate at its held frame, the ogre laughing beside it, the bonus's
  //    painted name as the title. The KIT writes the amount on the line we give it with ctx.yer (0.62 of the height in 16:9).
  // =====================================================================================================================
  let toplam = null;
  SO.sayimSahnesi = function (tur, ctx) {
    ctx = ctx || {};
    if (tur !== 'bonustotal') return Promise.resolve();
    if (toplam) { girisSil(toplam); toplam = null; }
    SO.sayac.toplam = (SO.sayac.toplam || 0) + 1;
    const kind = GIRIS[ctx.kind] ? ctx.kind : 'market', v0 = Y.gorunen, port = v0.h > v0.w * 1.05;
    try { if (ctx.yer) ctx.yer(port ? 0.5 : 0.62); } catch (e) {}
    const g = toplam = girisKur(kind, { ogreX: 0.2 });
    g.kok.label = 'toplam'; g.t = g.son; g.sayiBitti = true; g.atlandi = true; g.sira.visible = false;
    // the title at the top, the amount line is the kit's
    const v = Y.gorunen; g.ad.position.set(v.x + v.w / 2, v.y + v.h * (port ? 0.14 : 0.2)); g.amb.visible = false;
    const GIR = ctx.otomatik ? 0.7 : 1.2;
    let u = ctx.hizli ? GIR : 0, h = 0, coz;
    const p = new Promise(r => { coz = r; });
    g.u = () => u; g.GIR = GIR;
    const ciz = () => { g.ciz(g.son, h); g.kok.alpha = S.ease.out(adim(u, 0, 0.35)); g.cam.scale.set(1.04 + 0.06 * (1 - S.ease.out(adim(u, 0, GIR))));
      const b = adim(u, GIR * 0.25, 0.3); g.ad.alpha = Math.min(1, b * 3); };
    const olay = (u0, u1) => { const ge = a => a > u0 && a <= u1;
      if (ge(0.12)) { g.og.tepki('react_big'); sesCal('laugh', { delay: 0.05, vol: 0.7 }); }
      if (ctx.capped && ge(0.4)) { const q = g.og.view.position; g.temiz.push(S.Efekt.isinlar(q.x, q.y - 150 * g.f, { yaricap: 520 * g.f, renk: 0xffd890, alfa: 0.4, adet: 14, donus: 0.08, katman: g.cam })); sesCal('max_win'); } };
    if (ctx.sayim) ctx.sayim((tutar, bitti) => { if (!bitti || g.kok.destroyed || toplam !== g) return; g.og.tepki('bonus'); });
    if (ctx.atla) ctx.atla(() => { if (toplam === g && u < GIR) { u = GIR; ciz(); } });
    ciz();
    g.dur = S.every(dt => {
      if (g.kok.destroyed) return;
      const d = dt / 1000; if (u < GIR) { const u0 = u; u = Math.min(GIR, u + d); olay(u0, u); } else h += d;
      ciz();
      if (u >= GIR && coz) { const c = coz; coz = null; c(); }
    }, { ambient: false });
    if (u >= GIR && coz) { const c = coz; coz = null; c(); }
    return p;
  };
  SO.sayimSahnesiBitti = async function (tur, o) {
    o = o || {}; const g = toplam; if (!g) return;
    if (!o.hizli) { const c0 = g.cam.scale.x; await S.tween(0.5, k => { if (g.kok.destroyed) return; g.kok.alpha = 1 - k; g.cam.scale.set(c0 + 0.1 * k); }, S.ease.quadIn); }
    girisSil(g); if (toplam === g) toplam = null;
  };
  // the kit's amount line in design px (its panel, padded by a third of the font): tests check the amount stays in it
  function toplamBant() {
    try { const kat = document.querySelector('[data-ui="bonustotal"]'), pan = kat && (kat.querySelector('[data-ui="bonustotal-panel"]') || kat.querySelector('[data-ui="bonustotal-amount"]'));
      if (!pan || !Y) return null; const r = pan.getBoundingClientRect(), a = kat.querySelector('[data-ui="bonustotal-amount"]'), fs = a ? parseFloat(getComputedStyle(a).fontSize) || 40 : 40, q = fs * 0.35;
      return { x0: (r.left - q - Y.x) / Y.k, x1: (r.right + q - Y.x) / Y.k, y0: (r.top - q - Y.y) / Y.k, y1: (r.bottom + q - Y.y) / Y.k }; } catch (e) { return null; }
  }
  SO.toplamDurum = () => toplam ? { kind: toplam.kind, u: toplam.u(), gir: toplam.GIR, bant: toplamBant() } : null;

  // the shell's tier steps (BIG -> MEGA -> EPIC): the ogre laughs again, the scale flares, the hams swing
  function kademe() {
    if (!kutlama) return; ogre.tepki('react_big'); askiSars(1.6);
    const p = teraziEf(TERAZI.dial); S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 200 * durum.k, renk: 0xfff0c0, sure: 0.6 }); S.Efekt.patlat('isilti', p.x, p.y, { adet: 18, alan: [200, 200] });
  }
  /* kutla(x, kart): while the shell's card is open, the stage celebrates behind it in proportion to the win:
     the ogre laughs with both fists up, light rays behind the rail, meat chunks rain from the board's foot */
  async function kutla(x, kart) {
    if (!(x >= SO.esikler.big)) { await kart; return; }
    if (st.gec) { await kart; return; }
    SO.sayac.kutlama++;
    const m = tahtaMerkez(), alt = ef(tahtaKap, 0, IZGARA_H / 2 + 20);
    ogre.tepki('react_big'); askiSars(2);
    kutlama = { isin: S.Efekt.isinlar(m.x, m.y, { yaricap: 600 * durum.k, renk: durum.bonus === 'banquet' ? 0xffd890 : 0xe0fff4, alfa: 0.4, katman: S.katman.arka }),
      cesme: S.Efekt.paraCesmesi(alt.x, alt.y, { kazanc: x, sure: 30, doku: 'fx/chunk_ham' }) };
    S.Efekt.sarsinti(x >= SO.esikler.epic ? 10 : 5, 0.4, { hedef: sahneKap });
    try { await kart; } finally { kutlaBitir(); }
  }
  function kutlaBitir() { const k = kutlama; kutlama = null; if (!k) return; if (k.cesme && k.cesme.durdur) k.cesme.durdur(); if (k.isin) k.isin.kapat(0.4); }

  /* idle behaviours: every 6-10 s of calm (no round, base state, no bonus) one of the ogre's acts. The CHOP is the game's signature
     (chef note 4): the very first act, 3.5 s after the player enters, is a chop that sticks a cleaver into the rail, and it comes
     back among the acts, so it is seen in the first 30 seconds even when no spin holds a cleaver. */
  const BOSTA = [['chop', 2], ['tap', 3], ['sniff', 3], ['glance', 2], ['chuckle', 2]];
  let bostaKurulu = false, ilkAtis = false;
  function bostaKur() {
    if (bostaKurulu) return; bostaKurulu = true;
    const sec = () => { const top = BOSTA.reduce((a, b) => a + b[1], 0); let r = Math.random() * top; for (const [ad, w] of BOSTA) { r -= w; if (r <= 0) return ad; } return 'tap'; };
    let son = null;
    const dongu = () => S.wait(6 + Math.random() * 4, { ambient: true }).then(() => {
      if (ogre && !durum.mesgul && !durum.bonus && ogre.durum === 'idle') { let ad = sec(); if (ad === son) ad = sec(); son = ad; ogre.tepki(ad); SO.sayac.bostaHal++; }
      dongu();
    });
    dongu();
  }
  function ilkChop() {
    if (ilkAtis) return; ilkAtis = true;
    S.wait(3.5, { ambient: true }).then(() => { if (ogre && !durum.mesgul && ogre.durum === 'idle') { ogre.tepki('chop'); SO.sayac.bostaHal++; } });
  }

  // ---- what the shell tells the stage ----
  function slam() { if (!st || st.slam) return; st.slam = true; tahta.slam(); S.saat.slam(true); antiDur(0.08); }
  function skip() { if (!st || !st.bonus) return; st.gec = true; tahta.slam(); S.saat.skip(true); antiDur(0.08); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; tahta.turbo = turboMu(); S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 1.8 : durum.turbo === 1 ? 1.25 : 1)); }
  function bosta(d) { if (ogre && d === 'bosta' && ogre.durum !== 'idle' && !durum.mesgul) ogre.birak(); }
  // no ambience bed (a steady hiss under everything is a review fault): the shop's sounds are single events
  function basla() { if (root.Ses && root.Ses.ortam) root.Ses.ortam(null); ilkChop(); }

  Object.assign(SO, { yukle, yerlestir, oynat, slam, skip, hiz, bosta, basla, kutu, OLAY, SEMBOLLER, sesKoprusu, kabukSesi, teraziKoy, tahtaKur, chopBaslat });
  Object.defineProperties(SO, { tahta: { get: () => tahta }, maskot: { get: () => ogre }, durum: { get: () => durum }, grup: { get: () => grup }, terazi: { get: () => terazi } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
