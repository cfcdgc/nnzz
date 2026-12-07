/* sahne-oyun.js — Werewolf Curfew (AW27): the stage, built on the shared stage core (game/sahne/, a copy of kits/sahne).
   The board is the barricaded door of an old inn at night. The innkeeper, a werewolf now, stands at the door's right post:
   one whole figure (v2, 2 Dec night): head on the neck, the torso, his right arm hanging from its shoulder with the fist on
   the post, his left arm with the open claw in front of his belly. Two arms, two hands, nothing floating.
   The werewolf is one kukla puppet (game/assets/maskot.json) and the planks, the board, the moon and the door frame are put
   BETWEEN its parts (Kukla.araya): the torso behind the frame, the head, the ruff, both arms and hands in front of it.
     1. SahneOyun.yukle()      Sahne.kur + textures + clip definitions + background + door group + board + moon window
     2. SahneOyun.yerlestir()  fits the door group into the free area the shell reports (16:9 logo top left; 9:16 logo on top)
     3. SahneOyun.oynat()      the event player: one handler per engine event (math/OLAYLAR.md), in the book's order
     4. transitions and celebrations: each bonus its own light and emblem, Unhinged rips the door off its hinges, big wins
   The stage never touches the bar, the balance or a card: it calls the hooks the shell hands to playRound (ui-core API.md §3).
   It never formats money: SahneOyun.para is set by oyun.js (the shell's formatter, every decimal the RGS pays). */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const PX = () => root.PIXI, E = () => root.Motor;
  const SEMBOLLER = ['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1', 'W', 'S'];
  const DOLGU = ['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1'];     // the rushing strip never shows a BONUS or a claw
  const COLS = 6, C = 88, IZGARA_H = 440;                                           // 6 x 5 at 88 px; Unhinged 6 x 6 at 73.3 px
  let NECK = [1110, 252];                                                           // the puppet's origin in the door group (maskot.json neck)
  const TAHTA_M = [640, 353.23], PLANK = { x: 368, y: 125.23, w: 544, h: 456 }, KAPI = { x: 308.76, y: 0, w: 664, h: 622.67 };
  const AY = { cx: 640.9, cy: 65.1, r: 37.7 };
  const T_ = (x, y) => [x - NECK[0], y - NECK[1]];                                  // door-group point -> puppet definition units
  const IZ = { L1: 0x4aa8ff, L2: 0x4ee060, L3: 0xb050ff, L4: 0xff4a30, L5: 0xffb820, H5: 0xa060ff, H4: 0xff8a20, H3: 0xe8f4ff, H2: 0xff2030, H1: 0xcfe8ff, W: 0xff7a20, S: 0x6ab8ff };
  const AY_DOKU = [null, 'fx/moon_p0_new', 'fx/moon_p1_crescent', 'fx/moon_p2_half', 'fx/moon_p3_gibbous', 'fx/moon_p4_full', 'fx/moon_p5_blood'];
  const BONUS = {   // each bonus: its own light, emblem and music
    bell: { renk: 0xffc860, perde: 0x140d05, ton: [0x6a4a20, 0.2, 0.4], amblem: 'bonus/curfewbell', muzik: 'bonus', ses: 'bell_toll' },
    full: { renk: 0x9fd0ff, perde: 0x060c22, ton: [0x203a8a, 0.24, 0.46], amblem: 'bonus/fullmoon', muzik: 'bonus', ses: 'howl' },
    unh: { renk: 0xff4a3a, perde: 0x1c0404, ton: [0x8a1010, 0.3, 0.56], amblem: 'bonus/unhinged', muzik: 'hidden', ses: 'door_rip' },
  };
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));
  const OLAY_SES = {   // engine event -> the sounds its handler plays (checked against the manifests by tools/checks.js kurulum)
    mystery: ['chuckle'], reveal: ['reel_start', 'reel_stop', 'bonus_land_1', 'bonus_land_2', 'bonus_land_3', 'anticipation', 'claw_strike', 'claw_slash', 'moon_up', 'huff'],
    lines: ['win_small', 'win_mid', 'win_big', 'moon_up', 'sym_low', 'sym_bullet', 'sym_hood', 'sym_lamb', 'sym_torch', 'sym_wolfsbane', 'sym_wild'],
    moonWin: ['moon_mult', 'count_tick', 'growl'], fsTrigger: ['bonus_trigger', 'bonus_intro', 'bell_toll', 'howl', 'growl', 'door_rip', 'splinter', 'music:bonus', 'music:hidden'],
    unhinge: ['door_rip', 'splinter'], fsSpin: ['fs_spin'], retrigger: ['retrigger'], overtime: ['bell_toll', 'growl'], floorTopUp: ['moon_mult'],
    fsEnd: ['bonus_outro', 'music:base', 'howl', 'growl'], wincap: ['max_win'], finalWin: ['bigwin_big', 'bigwin_mega', 'bigwin_epic', 'count_loop', 'count_end', 'howl'],
    bosta: ['sign_creak', 'huff', 'growl', 'splinter'],
  };

  const SO = { hazir: false, para: v => String(v), esikler: { big: 20, mega: 50, epic: 200 }, OLAY_SES, C, NECK,
    sayac: { tur: 0, olay: {}, kutlama: 0, gecis: 0, pence: 0, kazima: 0, ay: 0, kapi: 0, yarasa: 0, bostaHal: 0, yapiskan: 0, bonusSay: [] }, sesGunluk: {} };
  let Y = null, tahta = null, kurt = null, grup = null, tahtaKap = null, ayKap = null, ayOn = null, logo = null, bolge = null, onBarikat = null, onZemin = null;
  let rakam = null, arka = null, st = null, kutlama = null;
  const durum = { bonus: null, turbo: 0, hizli: false, mesgul: false, satir: 5, port: false, k: 1, muzik: 'base', ay: 0 };
  const yapiskan = new Map(), pencEtiket = [], hatEtiket = [];
  const turboMu = () => durum.turbo > 0 || durum.hizli;
  const T = s => (turboMu() ? s * 0.5 : s);                                // presentation time under turbo
  const ef = (kap, x, y) => S.katman.efekt.toLocal(kap.toGlobal({ x, y }));
  const hucreEf = (c, r) => tahta.cellIn(c, r, S.katman.efekt);
  const ayEf = () => ef(ayKap, 0, 0);
  const tahtaMerkez = () => ef(tahtaKap, 0, 0);
  const hucre = () => IZGARA_H / durum.satir;

  // =====================================================================================================================
  // 1. loading and building
  // =====================================================================================================================
  const DOSYALAR = ['bg/far_land', 'bg/far_port', 'bg/barricade', 'bg/bracket', 'bg/cloud_a', 'bg/cloud_b', 'bg/fog', 'bg/inn_sign', 'bg/lantern',
    'board/frame', 'board/planks', 'logo/logo',
    'fx/bat_body', 'fx/bat_wingL', 'fx/bat_wingR', 'fx/beam', 'fx/glow_amber', 'fx/glow_red', 'fx/glow_silver', 'fx/moon_disc', 'fx/slash_light', 'fx/spark',
    'fx/splinter_a', 'fx/splinter_b', 'fx/splinter_c', 'fx/moon_p0_new', 'fx/moon_p1_crescent', 'fx/moon_p2_half', 'fx/moon_p3_gibbous', 'fx/moon_p4_full', 'fx/moon_p5_blood',
    'bonus/curfewbell', 'bonus/fullmoon', 'bonus/unhinged', 'fx/bell',
    'giris/bg_bell', 'giris/bell_kiris', 'giris/bell_pervaz', 'giris/bg_full', 'giris/bg_unh', 'giris/unh_on', 'giris/ad_bell', 'giris/ad_full', 'giris/ad_unh', 'giris/ad_fs', 'giris/rakam', 'giris/kapi_0', 'giris/kapi_1', 'giris/kapi_2', 'giris/kapi_3', 'giris/kapi_4', 'giris/kapi_5', 'giris/kapi_6', 'giris/kapi_7', 'giris/kapi_8', 'giris/kapi_9', 'giris/kapi_10', 'giris/kapi_11',
    'maskot/torso', 'maskot/head', 'maskot/earL', 'maskot/earR', 'maskot/jaw', 'maskot/pupil', 'maskot/lid', 'maskot/mane', 'maskot/cap', 'maskot/pompom',
    'maskot/armR', 'maskot/handR', 'maskot/handR_open', 'maskot/armL', 'maskot/handL',
    'sym/H2_gouge', 'sym/H5_blossom']
    .concat(SEMBOLLER.map(id => 'sym/' + id),
      ['H1_casing', 'H1_tip', 'H3_earL', 'H3_earR', 'H3_head', 'H4_handle', 'H4_flame', 'W_medallion', 'W_paw', 'S_medallion', 'S_moon'].map(k => 'sym/c/' + k));

  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: 0x0a0c1a });
    S.saat.setSpeed(HIZ);
    ilerleme(0.1);
    SO.dokular = await S.doku.yukle({ taban: 'assets/art/', dosyalar: DOSYALAR, atlaslar: [] });
    ilerleme(0.55);
    const oku = async yol => { const r = await fetch(yol); if (!r.ok) throw new Error('not found: ' + yol); return r.json(); };
    const [mt, ...defs] = await Promise.all(['assets/maskot.json'].concat(SEMBOLLER.map(id => 'assets/semboller/' + id + '.json')).map(oku));
    SEMBOLLER.forEach((id, i) => S.Sembol.tanimla(id, defs[i]));
    SO.maskotTanim = mt; if (mt.neck) { NECK = mt.neck.slice(); SO.NECK = NECK; }
    SO.girisRakamJson = await oku('assets/art/giris/rakam.json'); SO.girisKapiJson = await oku('assets/art/giris/kapi.json'); SO.girisOnJson = await oku('assets/art/giris/unh_on.json');
    rakam = await rakamAtlasi(o.ui || 'ui/');
    S.Efekt.dokuKoy('para', S.doku.al('sym/c/H1_tip'));
    ilerleme(0.75);
    ERISIM = null;   // 7 Dec 2026: the werewolf is hidden (kurtGizle), the layout fits the door frame alone (was erisimOlc(mt))
    arkaKur(); kapiKur(mt); tahtaKur(5); ayKur(); hayatKur();
    S.dinle('fit', diz); diz();
    S.test.kaydet('oyun', () => ({ bonus: durum.bonus, turbo: durum.turbo, mesgul: durum.mesgul, sayac: SO.sayac, maskot: kurt ? kurt.durum : null,
      satir: durum.satir, ay: durum.ay, yapiskan: yapiskan.size, kutlama: !!kutlama, kutu: kutu(), muzik: durum.muzik, port: durum.port }));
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
  /* a number in the painted gold numerals wrapped in a thick dark outline (eight dark copies) and a drop shadow, readable on any
     symbol, plank or stone; same API as a number view (kur, say, metin) */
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

  /* ---- background (layout.json background): a moonlit village street behind the inn, big and slow motion, no flicker:
     - the plate drifts slowly (a breathing camera); clouds slide across the moonlit sky; two moonbeams sweep from the top
     - the inn sign swings on its bracket (a heavy pendulum, a creak when it is kicked), the lantern's light breathes
     - a low fog bank sways (slow, wide; never a flicker) and every 6-12 s a bat crosses the sky
     - the bottom (the bar's strip and the street) is calm and dark (floor band), so the bar sits on a quiet base */
  const ARKA = { kayma: [16, 8], kaymaP: [26, 31], tabela: { aci: 6, periyot: 5.2 }, isik: { aci: 8, periyot: [10.5, 12.5, 9.3] } };
  // the village windows [x, y, glow width, pane w, pane h] (panes measured on the plate; the far window is unlit in the plate) and
  // chimney tops [x, y, puff scale], plate design coords (7 Dec 2026)
  const KOY = { pencere: [[1185, 312, 150, 38, 58], [1010, 352, 100, 16, 20], [1094, 457, 100, 17, 30], [920, 478, 70, 0, 0]], baca: [[1252, 62, 1.2], [1075, 182, 1], [965, 364, 0.8]],
    sonme: [[11, 2.4, 0], [13, 3, 4], [17, 2.2, 9], [19, 2.8, 14]] };   // per window: cycle s, dark s, phase s
  function arkaKur() {
    const P = PX(), K = S.katman.arka;
    arka = { kap: new P.Container(), plaka: spr('bg/far_land', 1280, { ax: 0, ay: 0 }), kx: 0, ky: 0, kick: 0, kickV: 0 };
    arka.kap.label = 'arka'; K.addChild(arka.kap); arka.kap.addChild(arka.plaka);
    // two big clouds plus two thin high wisps along the top of the sky (3 Dec motion proof: the top strip of sky never moved, 13.5 %
    // still blocks outside the bar against the 12 % target); the four are spread over the 1780 px wrap so the top is never empty
    // 7 Dec 2026 (v0.2.3): the village on the right, where the werewolf stood, comes alive instead (owner: "ekle bana göster"):
    // candle-lit windows that flicker and now and then go dark for the curfew, chimney smoke, a mist band in front of the houses.
    // Plate design coords (1280 x 720, measured on far_land.webp); 16:9 only, the 9:16 plate has other houses.
    arka.koy = new P.Container(); arka.koy.label = 'koy'; arka.kap.addChild(arka.koy);
    // the painted panes are lit in the plate: a soft dark disc over each pane puts the light out for the curfew, the glow on top lights it
    arka.pencere = KOY.pencere.map(([x, y, w, cw, ch]) => {
      // the pane goes dark: a rounded rect the size of the painted pane, softened by a small blur so it reads as unlit glass
      const k = new P.Graphics(); if (cw) k.roundRect(-cw / 2 - 1, -ch / 2 - 1, cw + 2, ch + 2, Math.min(cw, ch) * 0.25).fill(0x161b34);
      k.filters = [new P.BlurFilter({ strength: 1.5 })]; k.alpha = 0; k.position.set(x, y); arka.koy.addChild(k);
      const g = spr('fx/glow_amber', w); g.blendMode = 'add'; g.tint = 0xffb24a; g.position.set(x, y); g.a = 1; g.karart = k; arka.koy.addChild(g); return g; });
    arka.duman = [];
    KOY.baca.forEach(([x, y, olc], j) => { for (let i = 0; i < 4; i++) { const d = spr('bg/cloud_b', 130 * olc); d.tint = 0xc4cbea; d.alpha = 0; d.x0 = x; d.y0 = y; d.olc = olc; d.faz = i / 4 + j * 0.13; arka.koy.addChild(d); arka.duman.push(d); } });
    arka.koySis = spr('bg/fog', 1000, { ax: 0.5, ay: 0.5 }); arka.koySis.position.set(1130, 560); arka.koySis.alpha = 0.4; arka.koy.addChild(arka.koySis);
    arka.bulut = [spr('bg/cloud_a', 420), spr('bg/cloud_b', 360), spr('bg/cloud_b', 300), spr('bg/cloud_a', 330)];
    arka.bulut.forEach((b, i) => { b.alpha = [0.85, 0.85, 0.6, 0.55][i]; b.bx = [300, 980, 1420, 620][i]; b.by = [70, 140, 22, 30][i]; b.hiz = [22, 16, 26, 24][i]; arka.kap.addChild(b); });
    // the moonlight beams come from behind the clouds (3 Dec visual audit 3: a beam crossed in front of a cloud)
    arka.isik = [0, 1, 2].map(i => { const b = spr('fx/beam', 260, { ax: 0.5, ay: 0 }); b.blendMode = 'add'; b.alpha = 0.16; b.position.set([520, 760, 1150][i], -20); arka.kap.addChildAt(b, 1); return b; });
    arka.yarasa = new P.Container(); arka.yarasa.label = 'yarasalar'; arka.kap.addChild(arka.yarasa);
    arka.braket = spr('bg/bracket', 120, { ax: 0, ay: 0.3 }); arka.braket.position.set(0, 150);
    arka.tabela = spr('bg/inn_sign', 170, { ax: 0.5, ay: 0.03 }); arka.tabela.position.set(70, 168);
    arka.fener = spr('bg/lantern', 112, { ax: 0.5, ay: 1 }); arka.fener.position.set(262, 655);
    arka.fenerIsik = spr('fx/glow_amber', 300); arka.fenerIsik.blendMode = 'add'; arka.fenerIsik.tint = 0xffa640; arka.fenerIsik.alpha = 0.45; arka.fenerIsik.position.set(262, 560);
    arka.barikat = spr('bg/barricade', 300, { ax: 0.5, ay: 1 }); arka.barikat.position.set(150, 640);
    arka.sis = spr('bg/fog', 1500, { ax: 0.5, ay: 0.5 }); arka.sis.position.set(640, 690); arka.sis.alpha = 0.65;
    arka.kap.addChild(arka.tabela, arka.braket, arka.fenerIsik, arka.fener, arka.barikat, arka.sis);
    // the floor band: from a little above the bar to the bottom, calm dark (over the plate, under the door group)
    arka.zemin = new P.Sprite(zeminDoku()); arka.zemin.label = 'zeminKoyu'; arka.zemin.tint = ZEMIN.renk;
    arka.zeminAlt = new P.Sprite(P.Texture.WHITE); arka.zeminAlt.label = 'zeminKoyuAlt'; arka.zeminAlt.tint = ZEMIN.renk; arka.zeminAlt.alpha = ZEMIN.alfa;
    K.addChild(arka.zemin, arka.zeminAlt);
    S.every((dt, t) => {
      if (arka.k === undefined) return; const s = t / 1000, TAU = Math.PI * 2;
      arka.kx = ARKA.kayma[0] * Math.sin(TAU * s / ARKA.kaymaP[0]); arka.ky = ARKA.kayma[1] * Math.sin(TAU * s / ARKA.kaymaP[1] + 1);
      arka.kap.position.set(arka.x0 + arka.kx * arka.k, arka.y0 + arka.ky * arka.k);
      arka.bulut.forEach(b => { const w = 1280 + 500; b.position.set(((b.bx + b.hiz * s + 250) % w) - 250, b.by + 6 * Math.sin(TAU * s / 19 + b.bx)); });
      arka.isik.forEach((b, i) => { b.rotation = [0.25, -0.25, -0.15][i] + (ARKA.isik.aci * Math.PI / 180) * Math.sin(TAU * s / ARKA.isik.periyot[i] + i * 2); b.alpha = 0.19 + 0.06 * Math.sin(TAU * s / 7 + i); });
      // the sign hangs still under its bracket (3 Dec visual audit 2, Y4: the swing and the big-win kicks pulled the chains off the
      // bracket and threw the board almost off the screen); no pendulum, no kicks
      arka.tabela.rotation = 0;
      // the sign fades (0.35 s) instead of vanishing when a big-win card opens or closes (audit 3 yellow: it blinked out)
      { const hedef = tabelaHedef() ? 1 : 0, a0 = arka.tabelaA === undefined ? hedef : arka.tabelaA; arka.tabelaA = hedef > a0 ? Math.min(1, a0 + dt / 350) : Math.max(0, a0 - dt / 350);
        arka.tabela.alpha = arka.braket.alpha = arka.tabelaA; arka.tabela.visible = arka.braket.visible = !durum.port && arka.tabelaA > 0; }
      if (arka.koy.visible) {
        // candle flicker (three unrelated sines) times the curfew dimmer: each window goes dark for a few seconds on its own cycle
        arka.pencere.forEach((g, i) => {
          const [P_, kar, faz] = KOY.sonme[i], ic = (s + faz) % P_, hedef = ic < kar ? 0.04 : 1;
          g.a += (hedef - g.a) * Math.min(1, dt / (hedef < g.a ? 180 : 420));
          const titre = 0.5 + 0.12 * Math.sin(TAU * s / 0.61 + i) + 0.08 * Math.sin(TAU * s / 1.37 + 2 * i) + 0.06 * Math.sin(TAU * s / 0.23 + i * 3);
          g.alpha = titre * g.a; g.karart.alpha = (1 - g.a) * (KOY.pencere[i][3] >= 30 ? 1 : 0.5);   // the small far panes sit in the fog: half as dark g.s0 = g.s0 || g.scale.x; g.scale.set(g.s0 * (0.96 + 0.05 * titre));
        });
        // chimney smoke: four puffs per chimney on a 6 s loop, rising 120 px, growing, leaning with the wind, fading in and out
        arka.duman.forEach(d => {
          const u = ((s / 6) + d.faz) % 1, sk = d.olc * (0.45 + 0.9 * u);
          d.position.set(d.x0 + 70 * u * u * d.olc + 8 * Math.sin(TAU * s / 3 + d.faz * 9), d.y0 - 150 * u * d.olc);
          d.scale.set(sk * 130 / d.texture.width); d.alpha = 0.62 * Math.sin(Math.PI * u) * (1 - 0.35 * u);
        });
        arka.koySis.position.x = 1130 + 120 * Math.sin(TAU * s / 9); arka.koySis.alpha = 0.45 + 0.15 * Math.sin(TAU * s / 6 + 1);
      }
      arka.fenerIsik.alpha = 0.42 + 0.08 * Math.sin(TAU * s / 2.9) + 0.03 * Math.sin(TAU * s / 4.7 + 1);
      arka.sis.position.x = 640 + 40 * Math.sin(TAU * s / 14); arka.sis.alpha = 0.675 + 0.125 * Math.sin(TAU * s / 17);
      // the logo hangs from the inn's sign rail: a slow breath (+-1.8 %) and a small bob (+-3 design px), around its centre
      if (logo && logo.b0) {
        const b = logo.b0, f = 1 + 0.018 * Math.sin(TAU * s / 3.6), dy = 3 * (durum.k || 1) * Math.sin(TAU * s / 4.4 + 0.7), w = logo.texture.width * b.s, h = logo.texture.height * b.s;
        logo.scale.set(b.s * f); logo.position.set(b.x - w * (f - 1) / 2, b.y - h * (f - 1) / 2 + dy);
      }
    }, { ambient: true });
  }
  function tabelaSars() { }   // the sign no longer swings (Y4); the old call sites stay quiet
  // the sign and its bracket only on the plain play screen in 16:9: never behind a big-win card (Y4) and never in the intro / total
  // scenes (those draw their own plates)
  let kartAcik = false;
  const tabelaHedef = () => !durum.port && !kutlama && !kartAcik;
  function tabelaGoster() { if (arka && durum.port) arka.tabela.visible = arka.braket.visible = false; }   // the fade itself runs in arkaKur's ambient job
  const ZEMIN = { renk: 0x070912, alfa: 0.82 };
  function zeminDoku() {
    const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    for (let i = 0; i <= 16; i++) { const u = i / 16, e = u * u * (3 - 2 * u); gr.addColorStop(u, 'rgba(255,255,255,' + (e * ZEMIN.alfa).toFixed(3) + ')'); }
    g.fillStyle = gr; g.fillRect(0, 0, 4, 256); return PX().Texture.from(c);
  }
  function arkaCiz() {
    const g = Y.gorunen, port = durum.port;
    arka.plaka.texture = S.doku.al(port ? 'bg/far_port' : 'bg/far_land');
    const W = port ? 720 : 1280, H = port ? 1280 : 720; arka.plaka.scale.set(W / arka.plaka.texture.width);
    arka.k = Math.max(g.w / W, g.h / H) * 1.04; arka.x0 = g.x + g.w / 2 - W / 2 * arka.k; arka.y0 = g.y + g.h / 2 - H / 2 * arka.k;
    arka.kap.scale.set(arka.k); arka.kap.position.set(arka.x0, arka.y0);
    // props: in 9:16 the sign hangs under the logo on the left, the lantern stands bottom left, the barricade is hidden
    arka.braket.position.set(0, port ? 330 : 150); arka.tabela.position.set(70, port ? 348 : 168);
    arka.fener.position.set(port ? 70 : 262, port ? 1150 : 655); arka.fenerIsik.position.set(port ? 70 : 262, port ? 1055 : 560);
    // 9:16: no room beside the door for the inn sign and the lantern post (audit K16 / K17: the sign hid behind the frame, the post
    // stood without its lamp); both stay in 16:9
    arka.fener.visible = arka.fenerIsik.visible = !port; tabelaGoster();
    arka.barikat.visible = !port; arka.sis.position.y = port ? 1180 : 690;
    arka.koy.visible = !port; arka.isik[2].visible = !port;   // the village life and the third beam: 16:9 plate only
    arka.isik[0].position.set(port ? 260 : 330, -20);   // 16:9: over the street beside the door (it hid behind the board at 520) arka.isik[1].position.set(port ? 460 : 760, -20);
    arka.bulut[0].by = port ? 120 : 70; arka.bulut[1].by = port ? 240 : 140; arka.bulut[2].by = port ? 40 : 22; arka.bulut[3].by = port ? 50 : 30;
    // the floor band: from just above the bar to the bottom of the screen
    const bk = SO.barKutu, s = durum.k, z0 = bk ? bk.y0 - 70 * s : g.y + g.h * 0.86, z1 = bk ? bk.y0 + 8 * s : g.y + g.h;
    arka.zemin.position.set(g.x - 4, z0); arka.zemin.width = g.w + 8; arka.zemin.height = Math.max(8, z1 - z0);
    arka.zemin.dolu = { y0: z0, y1: z1 };
    const altY = z0 + arka.zemin.height - 0.5; arka.zeminAlt.position.set(g.x - 4, altY); arka.zeminAlt.width = g.w + 8; arka.zeminAlt.height = Math.max(0, g.y + g.h + 8 - altY);
    // in front of the door group: the same calm dark under the bar (the werewolf's body continues below the screen)
    if (bk) { onZemin.visible = true; onZemin.position.set(g.x - 4, bk.y0 - 10 * s); onZemin.width = g.w + 8; onZemin.height = Math.max(8, g.y + g.h + 8 - (bk.y0 - 10 * s)); }
    else onZemin.visible = false;
    // the lantern's sparks: the emitter lives in the stage layer, the lantern in the scaled plate container (2 Dec night: the plate
    // coordinates were used as they are, so the sparks rose from under the floor band, not from the lamp)
    if (SO.hayat) { const h = SO.hayat.koz; h.x = !port ? arka.x0 + arka.fener.x * arka.k : -999; h.y = !port ? arka.y0 + (arka.fener.y - 92) * arka.k : -999; }
  }

  /* ---- bats: a cut-out bat (body + two wings hinged at the shoulders) flies a slow curve across the sky; the wings flap,
     the body bobs against the stroke and tilts with its path. Ambient clock. */
  function yarasaYap() {
    const P = PX(), kap = new P.Container(), govde = spr('fx/bat_body'), bw = govde.texture.width, bh = govde.texture.height;
    const kanat = [['fx/bat_wingL', [0.96, 0.35], -0.36], ['fx/bat_wingR', [0.04, 0.35], 0.36]].map(([k, p, dx]) => { const w = spr(k); w.anchor.set(p[0], p[1]); w.position.set(dx * bw, -0.12 * bh); return w; });
    kap.addChild(kanat[0], kanat[1], govde);
    return { kap, govde, kanat };
  }
  function yarasaUc(yol, o) {
    o = o || {}; if (!arka || !arka.yarasa) return Promise.resolve();
    const b = yarasaYap(), sure = o.sure || 3.6, hz = o.hz || 4, faz = Math.random() * 6, olc = (o.olcek || 1) * 0.16;
    arka.yarasa.addChild(b.kap); SO.sayac.yarasa++;
    const [p0, p1, p2, p3] = yol, bez = (u, i) => { const v = 1 - u; return v * v * v * p0[i] + 3 * v * v * u * p1[i] + 3 * v * u * u * p2[i] + u * u * u * p3[i]; };
    return S.tween(sure, (e, u) => {
      const x = bez(e, 0), y = bez(e, 1), x2 = bez(Math.min(1, e + 0.02), 0), y2 = bez(Math.min(1, e + 0.02), 1), tt = u * sure, kan = Math.sin(2 * Math.PI * hz * tt + faz);
      b.kap.position.set(x, y + 5 * Math.cos(2 * Math.PI * hz * tt + faz));
      b.kap.rotation = Math.max(-0.3, Math.min(0.3, Math.atan2(y2 - y, Math.abs(x2 - x) + 1e-3) * 0.5));
      b.kap.scale.set(olc * (0.85 + 0.25 * Math.sin(Math.PI * e)) * (x2 < x ? -1 : 1), olc * (0.85 + 0.25 * Math.sin(Math.PI * e)));
      b.kanat[0].rotation = 0.6 * kan; b.kanat[1].rotation = -0.6 * kan;
      b.kanat[0].scale.y = b.kanat[1].scale.y = 1 - 0.3 * Math.max(0, -kan);
    }, S.ease.inOut, { ambient: true }).then(() => { b.kap.parent && b.kap.parent.removeChild(b.kap); b.kap.destroy({ children: true }); });
  }
  let yarasaTur = 0;
  function yarasaRota(tur) {
    const port = durum.port, W = port ? 720 : 1280;
    const R = port ? [[[-60, 260], [200, 120], [480, 330], [W + 60, 180]], [[W + 60, 140], [520, 300], [240, 90], [-60, 230]]]
      : [[[-60, 260], [260, 120], [560, 300], [W + 60, 150]], [[W + 60, 120], [1050, 330], [760, 60], [-60, 200]], [[1100, 360], [1180, 200], [1240, 90], [W + 60, 40]], [[-60, 120], [140, 300], [240, 60], [420, -60]]];
    return R[tur % R.length];
  }
  function yarasaGonder() { return yarasaUc(yarasaRota(yarasaTur++), { sure: 3.4 + Math.random() * 0.8 }); }
  function yarasaSurusu(n) { for (let i = 0; i < n; i++) setTimeout(() => yarasaUc(yarasaRota(yarasaTur++ + i), { sure: 2 + 0.3 * i, hz: 6, olcek: 0.8 + 0.2 * (i % 2) }), i * 170); }
  SO.yarasa = { uc: yarasaGonder, suru: yarasaSurusu };
  // ambient life: a glint on the logo now and then, the lantern's motes, a bat every 6-12 s (its own clock)
  function hayatKur() {
    const Ef = S.Efekt, K = S.katman.arka;
    SO.hayat = {
      // the lantern's sparks rise in the cold air up the street's dark column beside the sign (the idle motion map, 2 Dec night:
      // that column of houses was the largest block that never moved in 4 s)
      koz: Ef.yayici('koz', { x: -999, y: -999, oran: 2.6, alan: [130, 50], omur: [2.6, 4.4], hiz: [30, 80], renk: [0xffd27a, 0xff9a3a], olcek: [0.06, 0.14], katman: K }),
      yasam: Ef.ortam.yasam({ aralik: [3, 5], ilk: 2, olaylar: [{ agirlik: 2, yap: () => logoParilti() }] }),
      yarasa: (() => { let dur = false; const sonraki = () => { if (dur) return; S.wait(6 + Math.random() * 6, { ambient: true }).then(() => { if (dur) return; yarasaGonder().then(sonraki); }); }; S.wait(2.5, { ambient: true }).then(sonraki); return { dur() { dur = true; } }; })(),
    };
  }
  function logoParilti() {
    if (!logo || !logo.visible) return; const b = logo.getBounds(), p = S.katman.on.toLocal({ x: b.x, y: b.y }), k = S.katman.on.worldTransform.a || 1;
    const m = new (PX().Sprite)(logo.texture); m.anchor.copyFrom(logo.anchor); m.position.copyFrom(logo.position); m.scale.copyFrom(logo.scale); S.katman.on.addChild(m);
    S.Efekt.tarama({ x: p.x, y: p.y, w: b.width / k, h: b.height / k }, { renk: 0xdfeaff, sure: 0.9, aci: 24, alfa: 0.5, katman: S.katman.on, maske: m })
      .then(() => { if (m.parent) m.parent.removeChild(m); m.destroy(); });
  }

  /* ---- the werewolf's reach in door-group units: the painted pixels (alpha > 24) of his head, cap and ears over every frame of every clip,
     measured once on a hidden twin posed with poz(). The layout reserves this room, so no reaction can push his cap past a screen edge
     (2 Dec night: react_big / bonus lifted the cap 86 px past the top at 1920x990; the 9:16 scale was a hand-set guess). */
  let ERISIM = null;
  function erisimOlc(tanim) {
    const P = PX(), k = S.Kukla.olustur(tanim, { tohum: 27, elle: true }), kap = new P.Container(); k.boyut(520, 760); k.view.position.set(NECK[0], NECK[1]); kap.addChild(k.view);
    const cv = document.createElement('canvas'), c = cv.getContext('2d', { willReadFrequently: true }), kut = new Map();
    const opak = t => { if (kut.has(t.uid)) return kut.get(t.uid); let r = [0, 0, 1, 1];
      try { const fr = t.frame, sk = (t.source.pixelWidth || t.source.width) / (t.source.width || 1), w = Math.max(1, Math.round(fr.width * sk)), h = Math.max(1, Math.round(fr.height * sk));
        cv.width = w; cv.height = h; c.clearRect(0, 0, w, h); c.drawImage(t.source.resource, fr.x * sk, fr.y * sk, w, h, 0, 0, w, h);
        const d = c.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        r = x1 < 0 ? null : [x0 / w, y0 / h, (x1 + 1) / w, (y1 + 1) / h]; } catch (e) {}
      kut.set(t.uid, r); return r; };
    // E: head, cap and ears; E.g: the whole figure (both hands: the fist and the open claw), for the intro scenes
    const E = { ust: 1e9, sol: 1e9, sag: -1e9, g: { ust: 1e9, sol: 1e9, sag: -1e9, alt: -1e9 } }, BAS = ['head', 'cap', 'pompom', 'earL', 'earR'];
    const olc = (o, Q, hepsi) => { if (!o || (!o.visible && !hepsi)) return; if (o.label && String(o.label).startsWith('araya:')) return;
      if (o.texture && o.anchor) { const u = opak(o.texture); if (u) for (const [ux, uy] of [[u[0], u[1]], [u[2], u[1]], [u[0], u[3]], [u[2], u[3]]]) {
        const g = o.toGlobal({ x: (ux - o.anchor.x) * o.texture.width, y: (uy - o.anchor.y) * o.texture.height }); if (g.y < Q.ust) Q.ustKim = simdi + ' ' + (o.label || ''); Q.ust = Math.min(Q.ust, g.y); Q.sol = Math.min(Q.sol, g.x); Q.sag = Math.max(Q.sag, g.x); if ('alt' in Q) Q.alt = Math.max(Q.alt, g.y); } }
      for (const ch of o.children || []) olc(ch, Q, hepsi); };
    // the twin is RUN, not posed: a static pose missed the breath layer, the ear springs, the gaze and the crossfades
    // (2 Dec night: the head of react_big rose 7.8 px past the top of a 1920x990 screen with a pose-only reach)
    let simdi = '';   // which state and time set the reach (SO.erisim.ustKim: the proof names the pose to look at)
    const hepsi = () => { for (const n of BAS) olc(k.parca(n), E); olc(k.view, E.g, true); };
    const kos = sn => { const dt = 1 / 30; for (let t = 0; t <= sn; t += dt) { k.guncelle(dt, dt); hepsi(); } };
    try {
      const R = k.rig, nefes = R.layers && R.layers.breath ? R.layers.breath.period : 3.4;
      const durumlar = R.states ? Object.keys(R.states) : [], klipler = Object.keys(tanim.clips || {}).filter(c => !durumlar.includes(c));
      const bakis = [null, [-1, 0], [-1, 0.7], [-1, -0.4], [0.3, -1]];
      for (let f = 0; f < 4; f++) {
        for (const ad of durumlar.concat(klipler)) for (const b of (ad === 'anticipate' ? bakis : [null])) {
          k.sifirla(); k.bt = nefes * f / 4; kos(0.2);
          if (b) k.bak(NECK[0] + b[0] * 2000, NECK[1] + b[1] * 2000); else k.bak(null);
          if (durumlar.includes(ad)) k.tepki(ad); else k.oyna(ad);
          simdi = ad + (b ? ' bak' + b.join(',') : '') + ' nefes' + f; kos((k.klipSuresi(ad) || 1) + 0.6);
        }
        k.sifirla(); k.bt = nefes * f / 4; simdi = 'idle nefes' + f; kos(nefes + 6);              // idle with its fidgets
      }
      for (const ad of Object.keys(tanim.clips || {})) { const d = k.klipSuresi(ad) || 1; for (let i = 0; i <= 30; i++) { k.poz(ad, d * i / 30); simdi = 'poz ' + ad; hepsi(); } }
    } catch (e) { console.error(e); }
    try { k.yokEt(); } catch (e) {}
    SO.erisim = E; return E;
  }

  // ---- the door group: the werewolf puppet with the planks, the board, the moon and the frame between its parts
  function kapiKur(tanim) {
    const P = PX();
    grup = new P.Container(); grup.label = 'kapiGrup'; S.katman.sahne.addChild(grup);
    kurt = S.Kukla.olustur(tanim, { tohum: 27 }); kurt.boyut(520, 760); kurt.on('fx', e => fx(e, kurt));
    kurt.view.position.set(NECK[0], NECK[1]); grup.addChild(kurt.view);
    kurtGizle(kurt);   // 7 Dec 2026, owner: no werewolf on screen ("maskotsuz kalsin"); the puppet stays only as the door group's frame of reference
    const tahtalar = spr('board/planks', PLANK.w, { ax: 0, ay: 0 }); tahtalar.label = 'tahtalar'; tahtalar.scale.y = PLANK.h / tahtalar.texture.height;
    tahtalar.position.set(...T_(PLANK.x, PLANK.y)); kurt.araya(tahtalar, 0.5, { uzay: 'tanim' });
    tahtaKap = new P.Container(); tahtaKap.label = 'tahtaKap'; tahtaKap.position.set(...T_(TAHTA_M[0], TAHTA_M[1])); kurt.araya(tahtaKap, 1, { uzay: 'tanim' });
    ayKap = new P.Container(); ayKap.label = 'ayPencere'; ayKap.position.set(...T_(AY.cx, AY.cy)); kurt.araya(ayKap, 2, { uzay: 'tanim' });
    const cerceve = spr('board/frame', KAPI.w, { ax: 0, ay: 0 }); cerceve.label = 'kapi'; cerceve.scale.y = KAPI.h / cerceve.texture.height;
    cerceve.position.set(...T_(KAPI.x, KAPI.y)); kurt.araya(cerceve, 3.5, { uzay: 'tanim' }); SO.cerceve = cerceve;
    ayOn = new P.Container(); ayOn.label = 'ayOn'; ayOn.position.set(...T_(AY.cx, AY.cy)); kurt.araya(ayOn, 3.6, { uzay: 'tanim' });
    // light on the door itself (ambient clock): moonlight through the clouds on the lintel, the lantern flickering on the left post
    const ayIsik = spr('fx/glow_silver', 420); ayIsik.label = 'ayIsik'; ayIsik.blendMode = 'add'; ayIsik.tint = 0xcfe0ff; ayIsik.alpha = 0.1;
    ayIsik.position.set(...T_(AY.cx, AY.cy)); kurt.araya(ayIsik, 3.58, { uzay: 'tanim' });
    const direkIsik = spr('fx/glow_amber', 240); direkIsik.label = 'direkIsik'; direkIsik.blendMode = 'add'; direkIsik.tint = 0xffa640; direkIsik.alpha = 0.1;
    direkIsik.position.set(...T_(KAPI.x + 18, KAPI.y + KAPI.h * 0.78)); kurt.araya(direkIsik, 3.58, { uzay: 'tanim' });
    S.every((dt, t) => { const s = t / 1000, TAU = Math.PI * 2;
      ayIsik.alpha = 0.1 + 0.07 * Math.sin(TAU * s / 3.3) + 0.02 * Math.sin(TAU * s / 1.7 + 2);
      direkIsik.alpha = 0.1 + 0.05 * Math.sin(TAU * s / 2.9) + 0.03 * Math.sin(TAU * s / 4.7 + 1); }, { ambient: true });
    // 9:16 only: a barricade of planks in front of the werewolf's lower body (his body continues below it)
    onBarikat = spr('bg/barricade', 330, { ax: 0.5, ay: 1 }); onBarikat.label = 'onBarikat'; onBarikat.position.set(...T_(1110, 742)); onBarikat.visible = false;
    kurt.araya(onBarikat, 3.55, { uzay: 'tanim' });
    onZemin = new P.Sprite(zeminDoku()); onZemin.label = 'onZemin'; onZemin.tint = ZEMIN.renk; S.katman.on.addChild(onZemin);
  }
  // ---- the moon window: the phase painting behind the frame's round window, a halo and the multiplier in front of the frame
  function ayKur() {
    const D = AY.r * 2.15;
    ayKap.disk = spr('fx/moon_disc', D); ayKap.disk.tint = 0x2a3050; ayKap.disk.alpha = 0.55;
    ayKap.ay = spr('fx/moon_p0_new', D); ayKap.ay.visible = false; ayKap.ay2 = spr('fx/moon_p0_new', D); ayKap.ay2.visible = false;
    ayKap.addChild(ayKap.disk, ayKap.ay, ayKap.ay2);
    ayOn.hale = spr('fx/glow_silver', 190); ayOn.hale.blendMode = 'add'; ayOn.hale.alpha = 0;
    ayOn.etiket = konturSayi(34, { hizala: 0 }); ayOn.etiket.view.position.set(AY.r + 12, 0); ayOn.etiket.view.visible = false;
    ayOn.taban = konturSayi(22, { hizala: 1 }); ayOn.taban.view.position.set(-AY.r - 12, 0); ayOn.taban.view.visible = false; ayOn.taban.view.alpha = 0.85;
    ayOn.addChild(ayOn.hale, ayOn.etiket.view, ayOn.taban.view);
    ayOn.d = D; ayKoy(0, false);
    // the moon breathes slowly (its halo, ambient clock)
    S.every((dt, t) => { const p = durum.ay; if (!p) return; ayOn.hale.alpha = ayOn.haleA * (0.85 + 0.15 * Math.sin(t / 900)); }, { ambient: true });
  }
  /* the phase: 0 dark (no moon), 1 new x1, 2 crescent x2, 3 half x5, 4 gibbous x10, 5 full x25, 6 blood x100. The halo and the
     multiplier grow with the phase; a change cross-fades the painting (0.25 s), pops the moon and rings the moon_up step */
  async function ayKoy(faz, anim) {
    const eski = durum.ay; durum.ay = faz; const mult = E() ? E().MOON[faz] : 1, kan = faz === 6;
    const tex = AY_DOKU[faz] ? S.doku.al(AY_DOKU[faz]) : null, D = ayOn.d;
    ayOn.haleA = faz ? 0.16 + 0.1 * faz : 0; ayOn.hale.tint = kan ? 0xff3030 : faz >= 5 ? 0xfff0c0 : 0xbfd8ff;
    ayOn.hale.scale.set((150 + 26 * faz) / ayOn.hale.texture.width);
    const etiket = () => { const e = ayOn.etiket; e.view.visible = mult >= 2; if (mult >= 2) { e.kur('x' + mult); e.view.scale.set(0.8 + 0.09 * faz); e.view.tint = 0xffffff; } };
    if (!anim || eski === faz || turboMu() && durum.turbo === 2) {
      ayKap.ay.visible = !!tex; if (tex) { ayKap.ay.texture = tex; ayKap.ay.scale.set(D * (1 + 0.025 * faz) / tex.width); ayKap.ay.alpha = 1; }
      ayKap.ay2.visible = false; ayOn.hale.alpha = ayOn.haleA; etiket(); return;
    }
    SO.sayac.ay++;
    if (faz > eski) sesCal('moon_up', { semis: Math.min(12, (faz - 1) * 2) });
    // cross-fade: the new painting fades in over the old one, both swell and settle
    const a = ayKap.ay, b = ayKap.ay2;
    b.texture = tex || a.texture; b.visible = !!tex; b.alpha = 0; const s1 = tex ? D * (1 + 0.025 * faz) / tex.width : 0, s0 = a.scale.x || s1;
    await S.tween(T(0.3), (e, u) => { b.alpha = e; const p = 1 + 0.32 * Math.sin(Math.PI * Math.min(1, u * 1.2)); b.scale.set(s1 * p); a.scale.set(s0 * p); ayOn.hale.alpha = ayOn.haleA * (1 + 1.6 * Math.sin(Math.PI * u)); }, S.ease.out);
    if (tex) { a.texture = tex; a.scale.set(s1); a.alpha = 1; a.visible = true; } else a.visible = false;
    b.visible = false; etiket();
    if (faz >= 2) { const p = ayEf(); S.Efekt.patlat('isilti', p.x, p.y, { adet: 4 + faz * 2, alan: [80 * durum.k, 80 * durum.k], renk: [0xffffff, kan ? 0xff5050 : 0xdfeaff] }); }
    if (faz >= 3) { const e = ayOn.etiket.view, sc = e.scale.x; S.tween(T(0.3), (k, u) => e.scale.set(sc * (1 + 0.45 * Math.sin(Math.PI * u))), S.ease.out); }
  }

  // ---- the board: Sahne.Tahta with the real symbol actors, 6 columns, no gap (the planks are the backing)
  function tahtaKur(n, board) {
    if (tahta) { yapiskanSil(); etiketSil(); tahta.view.parent && tahta.view.parent.removeChild(tahta.view); tahta.yokEt ? tahta.yokEt() : tahta.view.destroy({ children: true }); }
    const c = IZGARA_H / n;
    tahta = S.Tahta.olustur({ cols: COLS, rows: n, cell: [c, c], gap: 0, mod: 'makara', dolgu: DOLGU,
      sembolYap: id => { const a = S.Sembol.olustur(id); if (a.on) a.on('fx', e => fx(e, a)); return a; },
      etiketYap: (metin, k) => konturSayi(Math.round(k.ch * 0.36)).kur(metin).view, vurguRenk: 0x6ab8ff, karartRenk: 0xa6a6ae,
      zaman: { makara: { beklentiEk: 0.7 } } });   // 2 Dec night: the dim is at most 35 % (it was near black in many frames); each slowed reel at most 0.7 s
    tahtaKap.addChild(tahta.view);
    tahta.koy(board || ilkTahta(n));
    tahta.dinle('makaraDurdu', m => makaraDurdu(m.c));
    tahta.dinle('beklenti', b => {
      if (!kurt) return;
      if (b.acik) { SO.sayac.anti = (SO.sayac.anti || 0) + 1; kurt.tepki('anticipate'); const p = tahta.cellCenter(b.c, Math.floor(n / 2)); kurt.bak(p.x + TAHTA_M[0] - NECK[0], p.y + TAHTA_M[1] - NECK[1]); }
      else { kurt.birak(); kurt.bak(null); }
    });
    durum.satir = n;
  }
  const ilkTahta = n => [['L5', 'H4', 'L2', 'H2', 'L1', 'H3'], ['H1', 'L3', 'W', 'L2', 'H5', 'L5'], ['L2', 'H3', 'L5', 'H4', 'L4', 'S'],
    ['H5', 'L1', 'H1', 'L3', 'H2', 'L4'], ['L4', 'H4', 'L2', 'H3', 'L1', 'H1'], ['H3', 'L5', 'H2', 'L1', 'H5', 'L2']].map(col => col.slice(0, n));

  // =====================================================================================================================
  // 2. layout: the shell reports the free rectangle above the bar
  // =====================================================================================================================
  const KUTU = { ust: 0, alt: 628 };                                         // 16:9: the frame 0..622.7 + 5 px to the bar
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
  function yerlesimUygula() {
    const f = SO.serbest, port = durum.port;
    const L = logo || (logo = (() => { const l = spr('logo/logo', 0, { ax: 0, ay: 0 }); l.label = 'logo'; S.katman.on.addChild(l); return l; })());
    if (!port) {
      // the door group (frame 308.8..972.8 and the werewolf to 1254) centred on the frame, the frame's top at the free area's top
      // the group's top is the frame top or the highest painted point of his head in any clip (+ 10 units), whichever is higher
      const ust = Math.min(KUTU.ust, ERISIM ? ERISIM.ust - 10 : KUTU.ust);   // the reach is measured from the live puppet (breath, springs, gaze)
      const s = Math.min(f.w / 1280, f.h / (KUTU.alt - ust));
      grup.scale.set(s); grup.position.set(f.x + f.w / 2 - 640 * s, f.y - ust * s);
      // the logo is a fifth of the width (the studio rule), not tied to the group's scale (which now also holds his head's reach)
      const lw = Math.min(f.w * 0.2, (grup.x + KAPI.x * s) - f.x - 26 * s);
      L.scale.set(Math.max(40, lw) / L.texture.width); L.position.set(f.x + 16 * s, f.y + 14 * s);
      durum.k = s;
    } else {
      // 9:16: the logo on top in the middle, the door under it a little left of centre (his head needs the right side)
      const lw = Math.min(f.w * 0.6, 400), lh = lw * L.texture.height / L.texture.width, gap = lh * 0.04, m = f.w * 0.03;
      // the width from the frame's left edge to the right-most painted point of his head in any clip (+ 12 units) fits the window
      // (was a hand-set f.w / 905; 2 Dec night); where his head is under the logo, the room it rises above the frame is kept too
      // the group stands on the floor: the front barricade's foot (742) on the top of the bar, the logo at the top, the sky between
      // (2 Dec night audit K14: the crates floated in the middle of the screen over an empty band of fog)
      const E = ERISIM || { ust: 0, sol: KAPI.x, sag: KAPI.x + KAPI.w }, gen = E.sag + 12 - KAPI.x, AYAK = 742, ust0 = f.y + m;
      let s = Math.min(f.w * 0.988 / gen, (f.h - m - lh - gap) / (AYAK - KAPI.y));
      const lx0 = f.x + f.w / 2 - lw / 2, lx1 = lx0 + lw, gx = k => f.x + (f.w - KAPI.w * k) / 2 - KAPI.x * k;   // 7 Dec: centred (no werewolf on the right)
      const ek = (gx(s) + E.sol * s < lx1 && gx(s) + E.sag * s > lx0) ? Math.max(0, KAPI.y - (E.ust - 8)) : 0;
      s = Math.min(s, (f.h - m - lh - gap) / (AYAK - KAPI.y + ek));
      L.scale.set(lw / L.texture.width); L.position.set(lx0, ust0);
      grup.scale.set(s); grup.position.set(gx(s), f.y + f.h - AYAK * s);
      durum.k = s;
    }
    L.b0 = { x: L.position.x, y: L.position.y, s: L.scale.x };   // the logo's resting place: the ambient clock breathes it around its centre
    if (onBarikat) onBarikat.visible = port;
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  // the door frame (its painted box) in CSS px: tests compare it with the shell's free area (board + frame share of Y)
  function kutu() {
    if (!Y || !grup) return null;
    const s = grup.scale.x * Y.k, x0 = Y.x + grup.x * Y.k, y0 = Y.y + grup.y * Y.k, f = bolge && bolge.free;
    const ust = Math.max(y0 + KAPI.y * s, f ? f.y : 0), alt = y0 + (KAPI.y + KAPI.h) * s;
    return { x: x0 + KAPI.x * s, y: ust, w: KAPI.w * s, h: alt - ust, olcek: s, hucre: hucre() * s, satir: durum.satir,
      maskot: kurt ? (() => { const b = kurt.view.getBounds(); return { x: b.x, y: b.y, w: b.width, h: b.height }; })() : null,
      logo: logo ? (() => { const b = logo.getBounds(); return { x: b.x, y: b.y, w: b.width, h: b.height }; })() : null };
  }

  // =====================================================================================================================
  // effect hooks of the clips (symbols and the werewolf): one place turns a clip's fx event into particles and shakes
  // =====================================================================================================================
  const KIYMIK = ['fx/splinter_a', 'fx/splinter_b', 'fx/splinter_c'];
  // the werewolf's splinters (2 Dec night audit: they flew over the reels with no visible source): a puff of wood dust where his fist
  // crushes the post, then a few short-lived chips that leave the post outward (away from the board) and fall
  function postKiymik(p, n) {
    const Ef = S.Efekt, s = durum.k, x = p.x + 14 * s, y = p.y + 10 * s;
    Ef.patlat('toz', x, y, { adet: 4, olcek: [0.1, 0.18], renk: [0xc8a070, 0x8a6a48], hiz: [20, 60] });
    Ef.patlat('tema', x, y, { adet: n, doku: KIYMIK, olcek: [0.05, 0.1], hiz: [140, 260], yon: 25, yayilim: 50, omur: [0.35, 0.6], yercekimi: 1100 });
  }
  function fx(e, k) {
    const d = e.data || {}, Ef = S.Efekt, at = part => { const p = (part && k.nokta(part)) || { x: 0, y: 0 }; return ef(k.view, p.x, p.y); };
    const renk = d.renk ? parseInt(String(d.renk).replace('#', ''), 16) : 0xffffff, s = durum.k;
    try {
      switch (e.name) {
        case 'isilti': { const p = at(d.part); Ef.patlat('isilti', p.x, p.y, { adet: d.adet || 6, renk: [0xffffff, renk], olcek: [0.25, 0.5] }); break; }
        case 'halka': { const p = at(d.part); Ef.sokHalkasi(p.x, p.y, { yaricap: 46 * s, renk, sure: 0.35 }); break; }
        case 'toz': { const p = at(d.part); Ef.patlat('toz', p.x, p.y + 30 * s, { adet: d.adet || 5, olcek: [0.12, 0.22], renk: [0xb8b0c8, 0x8a86a0] }); break; }
        case 'sarsinti': Ef.sarsinti((d.guc || 2) * s, 0.2, { hedef: grup }); break;
        case 'kivilcim': { const p = at(d.part); Ef.patlat('kivilcim', p.x, p.y, { adet: d.adet || 8, olcek: [0.25, 0.55], hiz: [160, 380] }); break; }
        case 'yaprak': { const p = at(d.part); Ef.patlat('tema', p.x, p.y, { adet: d.adet || 6, doku: 'sym/H5_blossom', olcek: [0.08, 0.16], hiz: [60, 160], yercekimi: 260 }); break; }
        case 'kiymik': {   // splinters: from a symbol's part, or (the werewolf) from the post under his fist
          if (k !== kurt) { const p = at(d.part); Ef.patlat('tema', p.x, p.y, { adet: d.adet || 6, doku: KIYMIK, olcek: [0.08, 0.16], hiz: [180, 420], yercekimi: 900, renk: [0xffffff, renk] }); break; }
          postKiymik(at('handR'), 5); sesCal('splinter', { vol: 0.6 }); break; }
        case 'kiymikKol': postKiymik(at('handR'), 3); break;
        case 'pence': penceIzi(); break;
        default: break;
      }
    } catch (x) { console.error(x); }
  }
  // the werewolf's swipe: three claw streaks tear across the board (slash light + a spark trail), the door shakes
  function penceIzi() {
    SO.sayac.pence++;
    const m = tahtaMerkez(), s = durum.k, Ef = S.Efekt;
    for (let i = 0; i < 3; i++) {
      const sl = spr('fx/slash_light', 300 * s); sl.blendMode = 'add'; sl.tint = 0xffd8b0; sl.alpha = 0; sl.rotation = -0.5; S.katman.efekt.addChild(sl);
      const x0 = m.x + (150 + i * 24) * s, y0 = m.y - (190 - i * 34) * s, x1 = m.x - (150 - i * 24) * s, y1 = m.y + (130 + i * 34) * s;
      S.wait(i * T(0.05)).then(() => S.tween(T(0.28), (e, u) => { sl.position.set(x0 + (x1 - x0) * e, y0 + (y1 - y0) * e); sl.alpha = Math.sin(Math.PI * u); sl.scale.set(300 * s / sl.texture.width * (0.7 + 0.5 * u)); }, S.ease.out))
        .then(() => { sl.parent && sl.parent.removeChild(sl); sl.destroy(); });
    }
    Ef.patlat('kivilcim', m.x, m.y, { adet: 14, alan: [260 * s, 260 * s], olcek: [0.3, 0.6] });
    Ef.sarsinti(4 * s, 0.25, { hedef: grup });
  }

  // =====================================================================================================================
  // sound: every name passes here (clips, the board and the handlers) on its way to the shared engine
  // =====================================================================================================================
  let antiAcik = false, sonSlamStop = -1, bigTier = 0, sayimT = 0, sayimAcik = false;
  function sesCal(ad, op) {
    SO.sesGunluk[ad] = (SO.sesGunluk[ad] || 0) + 1;
    const Ses = root.Ses; if (!Ses) return null;
    try { return Ses.cal(ad, op); } catch (e) { return null; }
  }
  function sesKoprusu(ad, op) {
    op = op || {};
    switch (ad) {
      case 'spin_start': return;                                  // the bar plays ui_spin; the stage plays reel_start itself
      case 'reel_stop': {
        if (op.slam) { const t = S.saat.game; if (t - sonSlamStop < 200) return; sonSlamStop = t; }
        return sesCal('reel_stop', { pan: ((op.reel || 0) - 2.5) * 0.16, semis: [0, 1, -1, 2, -2, 1][op.reel || 0] * 0.5 });
      }
      case 'anticipation': if (!antiAcik) { antiAcik = true; SO.sesGunluk.anticipation = (SO.sesGunluk.anticipation || 0) + 1; if (root.Ses) root.Ses.dongu('anticipation'); } return;
      case 'anticipation_end': antiAcik = false; if (root.Ses) root.Ses.dur('anticipation', 0.15); return;
      case 'win': case 'transform': case 'drop_out': case 'drop_land': case 'pop': return;
      default: break;
    }
    const o = {}; if (op.vol) o.vol = op.vol; if (op.tier !== undefined) o.tier = op.tier;
    return sesCal(ad, o);
  }
  // the shell's moments (Kabuk.ses): the interface pack has no sound for them, the game's pack has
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

  // a reel has stopped: its BONUS rings a step higher; its claws strike (the value label, a spark burst, the claw sound)
  function makaraDurdu(c) {
    if (!st || !st.hedef) return; const col = st.hedef[c]; if (!col) return;
    if (col.includes('S')) {
      st.bonusN = (st.bonusN || 0) + 1; const n = st.bonusN;
      sesCal('bonus_land_' + Math.min(3, n), n > 3 ? { semis: (n - 3) * 2 } : undefined);
      const p = tahta.cellCenter(c, col.indexOf('S')); kurt.bak(p.x + TAHTA_M[0] - NECK[0], p.y + TAHTA_M[1] - NECK[1]);
    }
    for (const w of (st.son && st.son.claws) || []) if (w.c === c) penceVur(w, true);
  }
  // a claw on the board: its value (x2 / x3 / x5 / x10, from the book) sits on the medallion until the next spin
  function penceVur(w, anim) {
    const k = w.c + ',' + w.r; if (yapiskan.has(k)) return;
    const et = tahta.etiket(w.c, w.r, 'x' + w.mult, { kalici: true, dy: hucre() * 0.06 }); pencEtiket.push(et);
    if (!anim) return;
    SO.sayac.pence++;
    sesCal('claw_strike', { semis: w.mult >= 10 ? 5 : w.mult >= 5 ? 3 : w.mult >= 3 ? 1 : 0 });
    const p = hucreEf(w.c, w.r); S.Efekt.patlat('kivilcim', p.x, p.y, { adet: 6 + w.mult, olcek: [0.25, 0.5] }); S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 52 * durum.k, renk: 0xff8a30, sure: 0.32 });
    const v = et.view, sc = v.scale.x || 1; S.tween(T(0.34), (e, u) => v.scale.set(sc * (1 + 0.6 * Math.sin(Math.PI * u))), S.ease.out);
  }
  function etiketSil() { for (const e of pencEtiket.splice(0)) e.kaldir(); for (const h of hatEtiket.splice(0)) { h.view.parent && h.view.parent.removeChild(h.view); h.view.destroy({ children: true }); } }
  // Full Moon: claws stay where they struck (the sticky layer stays over its cell while the reels spin underneath)
  function yapistirW(w, anim) {
    const k = w.c + ',' + w.r; if (yapiskan.has(k)) return;
    tahta.yapistir(w.c, w.r, 'W', { giris: !!anim });
    const et = tahta.etiket(w.c, w.r, 'x' + w.mult, { kalici: true, dy: hucre() * 0.06 });
    yapiskan.set(k, { w, et }); SO.sayac.yapiskan++;
    if (anim) { const p = hucreEf(w.c, w.r); S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 50 * durum.k, renk: 0x9fd0ff, sure: 0.4 }); }
  }
  function yapiskanSil() { for (const y of yapiskan.values()) y.et.kaldir(); yapiskan.clear(); if (tahta) tahta.yapiskanTemizle(); }

  // =====================================================================================================================
  // 4. the event player (math/OLAYLAR.md)
  // =====================================================================================================================
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  const bonusSayisi = ids => ids.filter(Boolean).reduce((n, col) => n + col.filter(x => x === 'S').length, 0);
  // tension only from what has stopped on screen: with 2 BONUS showing the reels still turning slow down (OLAYLAR.md bonusCols)
  const BEKLENTI = { kosul: gorunen => bonusSayisi(gorunen) >= 2, tut: id => id === 'S' };

  // a line raked by the claw: a light streak runs along its cells (left to right), the moon steps up, its amount appears
  async function hatKazi(l, i, toplu) {
    SO.sayac.kazima++;
    const pts = l.cells.map(([c, r]) => hucreEf(c, r)), s = durum.k, n = pts.length;
    const iz = S.Efekt.iz({ renk: IZ[l.sym] || 0xffd8a0, kalinlik: 20 * s, uzunluk: 0.2 });
    const sl = spr('fx/slash_light', 90 * s); sl.blendMode = 'add'; sl.tint = IZ[l.sym] || 0xffd8a0; S.katman.efekt.addChild(sl);
    const sure = T(toplu ? 0.24 : 0.34);
    await S.tween(sure, e => { const t = e * (n - 1), j = Math.min(n - 2, Math.floor(t)), u = t - j, x = pts[j].x + (pts[j + 1].x - pts[j].x) * u, y = pts[j].y + (pts[j + 1].y - pts[j].y) * u;
      iz.takip(x, y); sl.position.set(x, y); sl.rotation = Math.atan2(pts[j + 1].y - pts[j].y, pts[j + 1].x - pts[j].x) - 0.6; sl.alpha = 1 - 0.4 * e; }, S.ease.inOut);
    iz.bitir(); sl.parent && sl.parent.removeChild(sl); sl.destroy();
    const son = pts[n - 1]; S.Efekt.patlat('kivilcim', son.x, son.y, { adet: 6, olcek: [0.2, 0.4], renk: [0xffffff, IZ[l.sym] || 0xffd8a0] });
    if (l.moon !== durum.ay) ayKoy(l.moon, !st.gec);
    if (l.claw > 1 && i < 6) for (const [c, r] of l.cells) { const w = ((st.son && st.son.claws) || []).concat((st.son && st.son.sticky) || []).find(x => x.c === c && x.r === r); if (w) { const p = hucreEf(c, r); S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 40 * s, renk: 0xff8a30, sure: 0.3 }); } }
  }
  // a line's amount: painted numerals at the line's middle cell (kept until the next spin; the moon multiplies them)
  // each label on its own cell of its own line (2 Dec night audit: two lines of the same symbol ended on the same middle cell and their
  // labels lay on top of each other, so the visible labels added up to less than the bar's WIN): the middle cell first, then the
  // others nearest to it; a cell that already holds a label is skipped (if every cell is taken the label steps down half a cell)
  function hatTutar(l, i) {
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
    // Mystery Moon (first event of a Mystery round): NO card (hooks.mystery is never called) and the stage never looks at e.kind.
    // The buy spin tells the result: the BONUS land column by column; with 2 on screen the reels still turning slow down; 3 / 4 / 5
    // start Curfew Bell / Full Moon / Unhinged and the kit's bonus card names it.
    async mystery() {
      st.mystery = true; SO.sayac.mystery = (SO.sayac.mystery || 0) + 1;
      kurt.tepki('react_small'); sesCal('chuckle', { delay: 0.1 });
      const p = ayEf(); S.Efekt.hale(p.x, p.y, { yaricap: 120 * durum.k, renk: 0x9fd0ff, nabiz: 1.4, sure: 1.2 });
      await S.wait(T(0.35));
    },
    // a spin: the moon shows the phase it starts with, the reels run to the engine's board; BONUS and claws strike as they land
    async reveal(e, sonraki, hooks) {
      const free = e.gameType === 'freegame';
      if (!free) hooks.spinStart({ first: st.ilk, free: false });
      st.ilk = false; st.son = e; st.tahta = e.board; st.bonusN = 0; st.spinAcik = true; st.kazandi = false;
      S.saat.slam(false); st.slam = false;
      hatSondurDur(); etiketSil(); tahta.kazancTemizle(true);
      if (e.rows !== durum.satir) tahtaKur(e.rows, e.board);
      if (e.moon !== durum.ay) ayKoy(e.moon, true);
      for (const w of e.sticky || []) yapistirW(w, false);
      if (kurt.durum === 'idle') kurt.tepki('spin');
      sesCal('reel_start', { vol: 0.8 });
      st.hedef = e.board;
      await tahta.don(e.board, { turbo: turboMu(), beklenti: durum.turbo === 2 ? null : BEKLENTI });
      kurt.bak(null); SO.sayac.bonusSay.push(st.bonusN);
      if (e.claws && e.claws.length) {
        if (kurt.durum === 'idle' || kurt.durum === 'spin') kurt.tepki('slash');
        if (st.bonus === 'full') { await S.wait(T(0.2)); e.claws.forEach(w => yapistirW(w, true)); }
        else await S.wait(T(0.25));
      }
      if (st.mystery && !free && st.bonusN < 3 && kurt.durum === 'idle') kurt.tepki('sad');
      if (!sonraki || sonraki.type !== 'lines') spinBitti(hooks, 0);
    },
    // the spin's winning lines: they light up and play their win clips; the claw rakes them one by one (line order = book order),
    // each rake fills the moon one phase and shows the line's amount (pay x claws)
    async lines(e, sonraki, hooks) {
      const mw = sonraki && sonraki.type === 'moonWin' ? sonraki : null, x = (mw ? mw.win : e.sum) / 100;
      sesCal(WIN_SES(x), { tier: x >= 10 ? 3 : x >= 2 ? 2 : 1 });
      const specs = e.lines.map(l => ({ hucreler: l.cells, tur: 'hat', renk: IZ[l.sym] || 0xffd24a }));
      const isik = tahta.kazanc(specs, { turbo: turboMu() });
      const p = tahta.cellCenter(2, Math.floor(durum.satir / 2)); kurt.bak(p.x + TAHTA_M[0] - NECK[0], p.y + TAHTA_M[1] - NECK[1]);
      if (x >= 5 && kurt.durum === 'idle') kurt.tepki('react_small');
      const toplu = e.lines.length > 5, etiketli = e.lines.length <= 8;
      if (!toplu) for (let i = 0; i < e.lines.length; i++) { await hatKazi(e.lines[i], i, false); if (etiketli) hatTutar(e.lines[i], i); }
      else await Promise.all(e.lines.map((l, i) => S.wait(i * T(0.07)).then(() => hatKazi(l, i, true)).then(() => { if (etiketli) hatTutar(l, i); })));
      st.kazandi = true;
      await isik;
    },
    // the moon multiplies the spin: the moon swells, its "xN" stamps, every line amount counts up to amount x N
    async moonWin(e, sonraki, hooks) {
      const m = e.moonMult;
      if (m > 1) {
        SO.sayac.carpan = (SO.sayac.carpan || 0) + 1;
        sesCal('moon_mult', { tier: m >= 25 ? 3 : m >= 5 ? 2 : 1 });
        if (m >= 5 && (kurt.durum === 'idle' || kurt.durum === 'react_small')) kurt.tepki('multiplier');
        const p = ayEf(), s = durum.k;
        S.Efekt.sokHalkasi(p.x, p.y, { yaricap: (90 + 6 * durum.ay * durum.ay) * s, renk: durum.ay === 6 ? 0xff4040 : 0xdfeaff, sure: 0.5 });
        if (m >= 10) S.Efekt.isinlar(p.x, p.y, { yaricap: 260 * s, renk: 0xdfeaff, alfa: 0.4, sure: T(1.2) });
        // the big "xN": it flies from the moon to the middle of the board and melts into the line amounts
        const big = konturSayi(Math.round((40 + 4 * durum.ay) * s)); big.kur('x' + m); big.view.position.set(p.x, p.y); S.katman.efekt.addChild(big.view);
        const hedef = tahtaMerkez();
        await S.tween(T(0.42), (k, u) => { big.view.position.set(p.x + (hedef.x - p.x) * k, p.y + (hedef.y - p.y) * k); big.view.scale.set(0.6 + 0.8 * Math.sin(Math.PI * Math.min(1, u * 1.4)) + 0.4 * k); }, S.ease.inOut);
        S.tween(T(0.3), (k) => { big.view.alpha = 1 - k; big.view.scale.set(1 + 0.4 * k); }).then(() => { big.view.parent && big.view.parent.removeChild(big.view); big.view.destroy({ children: true }); });
        await Promise.all(hatEtiket.map(t => t.say(t.deger0, t.deger0 * m, { sure: T(0.5), ses: 'count_tick', sesAralik: 80 })));
      }
      st.toplam += e.paid; st.kazandi = true; hooks.win({ total: st.toplam });
      // the bar's WIN runs up to the new total (the kit counts it over 0.35 s) before the round is settled
      await S.wait(T(0.42));
      spinBitti(hooks, e.paid);
    },
    // BONUS that start a bonus: they blaze under a pulsing light, the werewolf howls, then the kit's bonus card
    async fsTrigger(e, sonraki, hooks) {
      st.bonus = e.kind; st.tabanKazanc = st.toplam;
      const B = BONUS[e.kind] || BONUS.bell;
      if (root.Ses && root.Ses.isit) root.Ses.isit(['bonus_trigger', 'bonus_intro', 'bonus_outro', B.ses, 'music:' + B.muzik]);
      sesCal('bonus_trigger');
      kurt.tepki('bonus');
      if (e.bonus && e.bonus.length) await tahta.kazanc({ hucreler: e.bonus, tur: 'kume', renk: 0x6ab8ff, izYap: () => null }, { turbo: turboMu() });
      // the shell plays the game's own intro scene (SO.giris) inside bonusStart; its way out (SO.girisBitti) switches the board
      // to the bonus look. A shell without the scene still gets the old iris.
      st.fsOlay = e; st.girisBitti = false;
      await hooks.bonusStart({ kind: e.kind, spins: e.spins });
      if (!st.girisBitti) await bonusGecis(true, e);
    },
    // Unhinged: he rips the door off its hinges; the board grows to 6 x 6, 50 lines
    async unhinge(e) { await kapiSok(e.to); },
    fsSpin(e, sonraki, hooks) { hooks.fsSpin({ left: e.left }); hooks.spinStart({ first: false, free: true }); sesCal('fs_spin'); },
    async retrigger(e, sonraki, hooks) {
      if (e.add > 0) { sesCal('retrigger'); hooks.retrigger({ added: e.add, left: e.left }); }
      kurt.tepki('react_small');
      const b = st.son && st.son.bonus; if (b && b.length) await tahta.kazanc({ hucreler: b, tur: 'kume', renk: 0x6ab8ff, izYap: () => null }, { turbo: turboMu() });
    },
    // Unhinged under its floor: the night is not over, one more spin (the floor is written in the rules and beside the moon)
    async overtime(e, sonraki, hooks) {
      SO.sayac.uzatma = (SO.sayac.uzatma || 0) + 1;
      sesCal('bell_toll'); sesCal('growl', { delay: 0.3 }); kurt.tepki('react_big');
      hooks.retrigger({ added: 1, left: 1 });
      const p = ayEf(); S.Efekt.hale(p.x, p.y, { yaricap: 150 * durum.k, renk: 0xff4040, nabiz: 2, sure: 1 });
      const v = ayOn.taban.view; S.tween(T(0.5), (k, u) => v.scale.set(1 + 0.5 * Math.sin(Math.PI * u)), S.ease.out);
      await S.wait(T(0.6));
    },
    floorTopUp(e, sonraki, hooks) { st.toplam += e.add; hooks.win({ total: st.toplam }); sesCal('moon_mult'); },
    wincap(e, sonraki, hooks) { st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); S.Efekt.sarsinti(12 * durum.k, 0.5, { hedef: grup }); tabelaSars(2); sesCal('max_win'); },
    async fsEnd(e, sonraki, hooks) {
      if (st.gec) { S.saat.skip(false); tahta.kazancTemizle(true); if (st.tahta) tahta.koy(st.tahta); ayKoy(e.moon, false); }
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
    },
  };
  /* win lines fade after the spin (owner 2 Dec: "they stay on the board"): the lines were shown all together and then one by one
     while the spin played; once the spin is over they hold a moment (1.1 s; 0.5 s in turbo / autoplay), then the trails, the
     amounts and the dimming fade together over 0.4 s, so ~1.5 s after the spin end the board is back to full light.
     A new spin, a fall or the bonus look cancels the fade (hatSondurDur) and clears at once as before. */
  let hatGen = 0;
  function hatSondurDur() { hatGen++; const iz = tahta && tahta.view.children.find(c => c.label === 'iz'); if (iz) iz.alpha = 1; }
  function hatSondur() {
    const gen = ++hatGen, hizliMi = turboMu() || !!(st && st.ctx && st.ctx.auto), bekle = hizliMi ? 0.5 : 1.1, sure = hizliMi ? 0.3 : 0.4;
    SO.sayac.hatSonme = (SO.sayac.hatSonme || 0) + 1;
    S.wait(bekle, { ambient: true }).then(() => {
      if (gen !== hatGen || !tahta) return;
      const iz = tahta.view.children.find(c => c.label === 'iz'), ets = hatEtiket.slice();
      tahta.kazancTemizle(false);                     // the dimming lifts (0.16 s), the winners rest; the trails were copied below
      return S.tween(sure, k => { if (gen !== hatGen) return; if (iz) iz.alpha = 1 - k; for (const t of ets) if (!t.view.destroyed) t.view.alpha = 1 - k; }, S.ease.sine, { ambient: true })
        .then(() => { if (gen !== hatGen) return; if (iz) iz.alpha = 1; for (const t of ets) { const i = hatEtiket.indexOf(t); if (i >= 0) hatEtiket.splice(i, 1); t.view.parent && t.view.parent.removeChild(t.view); t.view.destroy({ children: true }); } });
    });
  }
  function spinBitti(hooks, win) {
    if (!st.spinAcik) return; st.spinAcik = false;
    if (st.kazandi) hatSondur();
    const free = st.son && st.son.gameType === 'freegame';
    if (!st.kazandi) { hooks.spinEnd({ win: 0, total: st.toplam }); if (!free && Math.random() < 0.2 && kurt.durum === 'idle') kurt.tepki('sad'); }
    else hooks.spinEnd({ win, total: st.toplam });
    if (st.slam) S.saat.slam(false);
  }

  /* oynat(round, hooks, ctx): plays one round's events in order. round.events is the engine's book. */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [];
    st = { toplam: 0, ilk: true, bonus: null, tavan: false, gec: false, slam: false, kartli: false, tabanKazanc: 0, son: null, tahta: null, ctx: ctx || {}, spinAcik: false, kazandi: false, mystery: false };
    durum.mesgul = true; SO.sayac.tur++; SO.sayac.bonusSay = []; S.saat.skip(false); S.saat.slam(false);
    try {
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i];
        // a skipped bonus is NOT played faster: what is left is only added up (the board and the moon follow), then the total card
        if (st.gec && st.bonus && e.type !== 'fsEnd') {
          if (e.type === 'moonWin') st.toplam += e.paid;
          else if (e.type === 'floorTopUp') st.toplam += e.add;
          else if (e.type === 'wincap') { st.tavan = true; st.toplam = e.win; }
          else if (e.type === 'reveal') { st.tahta = e.board; st.son = e; if (e.rows !== durum.satir) tahtaKur(e.rows, e.board); if (st.bonus === 'full') for (const w of (e.sticky || []).concat(e.claws || [])) yapistirW(w, false); }
          else if (e.type === 'unhinge') { tahtaKur(e.to); kapiSokuk(true); }
          continue;
        }
        const h = OLAY[e.type]; say(e.type);
        if (h) await h(e, ev[i + 1], hooks); else console.warn('sahne-oyun: no handler for event "' + e.type + '"');
      }
    } finally {
      durum.mesgul = false; S.saat.skip(false); S.saat.slam(false); if (kutlama) kutlaBitir(); sayimBitir();
      if (antiAcik && root.Ses) { root.Ses.dur('anticipation', 0.1); antiAcik = false; }
    }
  }

  // =====================================================================================================================
  // 5. transitions and celebrations
  // =====================================================================================================================
  function muzik(ad) { durum.muzik = ad; SO.sesGunluk['music:' + ad] = (SO.sesGunluk['music:' + ad] || 0) + 1; if (root.Ses && root.Ses.muzik) root.Ses.muzik(ad); }
  // the door off its hinges (Unhinged): he roars and wrenches, the door group shakes, splinters fly, a red flash; behind the flash
  // the board is rebuilt with 6 rows; the frame stays a little crooked for the bonus
  function kapiSokuk(on) { if (SO.cerceve) { SO.cerceve.rotation = on ? -0.012 : 0; } }
  async function kapiSok(n) {
    SO.sayac.kapi++;
    kurt.tepki('react_big'); sesCal('door_rip');
    const m = tahtaMerkez(), s = durum.k;
    for (let i = 0; i < 3; i++) S.wait(i * T(0.18)).then(() => { S.Efekt.sarsinti((6 + 3 * i) * s, 0.3, { hedef: grup }); sesCal('splinter', { vol: 0.6 });
      const p = ef(grup, [400, 900, 650][i], [40, 600, 20][i]); S.Efekt.patlat('tema', p.x, p.y, { adet: 10, doku: KIYMIK, olcek: [0.1, 0.22], hiz: [240, 520], yercekimi: 1000 }); });
    tabelaSars(2.5); yarasaSurusu(4);
    await S.wait(T(0.6));
    await S.Efekt.gecis.parlama({ renk: 0xff5040, orta: () => { tahtaKur(n); kapiSokuk(true); } });
    S.Efekt.patlat('toz', m.x, m.y + 230 * s, { adet: 16, alan: [520 * s, 30 * s] });
  }
  // bonus entry / exit: an iris in the bonus's own colour closes on the board; while the screen is covered the bonus emblem
  // swells in the middle, the colour grade and the music change; then the werewolf howls and the moon takes its start phase
  // the bonus look of the board (state, music, moon, the Unhinged floor), set while something covers the screen
  function bonusGorunum(e) {
    SO.sayac.gecis++;
    const B = BONUS[e.kind] || BONUS.bell;
    durum.bonus = e.kind; tahta.kazancTemizle(true); etiketSil(); hatSondurDur();
    muzik(B.muzik); ayKoy(e.moon, false);
    ayOn.taban.view.visible = e.kind === 'unh';
    if (e.kind === 'unh') ayOn.taban.kur(Math.round(E().T.fs.unh.floor / 100) + 'x');
  }
  async function bonusGecis(ac, e) {
    const B = BONUS[e.kind] || BONUS.bell, m = tahtaMerkez();
    if (ac) {
      sesCal('bonus_intro');
      await S.Efekt.gecis.iris({ x: m.x, y: m.y, renk: B.perde, sure: T(0.5), acSure: T(0.6), bekle: 0.35, orta: () => {
        bonusGorunum(e);
        const P = PX(), g = new P.Container(), hale = spr('fx/glow_silver', 520 * durum.k), a = spr(B.amblem, 300 * durum.k);
        hale.tint = B.renk; hale.blendMode = 'add'; g.addChild(hale, a); g.position.set(m.x, m.y); S.katman.ust.addChild(g);
        S.Efekt.patlat('isilti', m.x, m.y, { adet: 18, alan: [260 * durum.k, 260 * durum.k], renk: [0xffffff, B.renk], katman: S.katman.ust });
        S.tween(0.8, (k, u) => { g.scale.set(0.55 + 0.5 * k); g.alpha = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3; hale.rotation = u * 0.6; }, S.ease.out, { ambient: true }).then(() => { g.parent && g.parent.removeChild(g); g.destroy({ children: true }); });
      } });
      S.Efekt.gecis.renk(B.ton[0], { guc: B.ton[1], vinyet: B.ton[2], sure: 0.6 });
      sesCal(B.ses, { delay: 0.1 }); kurt.tepki('bonus'); yarasaSurusu(3); tabelaSars(1.4);
      if (e.moon) { const p = ayEf(); S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 160 * durum.k, renk: B.renk, sure: 0.6 }); }
    } else {
      SO.sayac.gecis++;
      await S.Efekt.gecis.iris({ x: m.x, y: m.y, renk: 0x0a0c1a, sure: T(0.45), acSure: T(0.55), orta: () => {
        durum.bonus = null; hatSondurDur(); tahta.kazancTemizle(true); yapiskanSil(); etiketSil(); muzik('base'); ayKoy(0, false); ayOn.taban.view.visible = false;
        if (durum.satir !== 5) { tahtaKur(5); } kapiSokuk(false);
      } });
      S.Efekt.renkKatmani().sifirla(0.5);
    }
  }
  // =====================================================================================================================
  // 6. bonus intro scenes (kit 0.3.1 oyun.bonusGiris; owner 2 Dec: "the bonus card looks amateur"): one painted full-screen
  //    moment per bonus, each with its own light, place and name.
  //      bell  Curfew Bell: the belfry at dusk; the bell swings and tolls three times (dust from the beam, an amber pulse on every
  //            toll); the werewolf at his post pricks up (anticipate) and roars on the third toll. Amber.
  //      full  Full Moon: the full moon rises out of the haze over the roofs, silver rays open, he howls at it. Silver-blue.
  //      unh   Unhinged: the blood moon rises over the inn, the boarded door takes two blows, the third bursts it, the planks fly
  //            and he roars in the doorway. Red.
  //    Painted name (giris/ad_*), painted count (giris/rakam, run by the kit's ctx.say), painted "FREE SPINS" (giris/ad_fs).
  //    Everything is a function of the scene time t (ciz): a tap before the end jumps t to the end (ctx.atla), ctx.hizli starts
  //    there. The scene holds its last frame (only a slow glow breathes) until girisBitti takes it away (<= 0.7 s).
  // =====================================================================================================================
  const GIRIS = {
    bell: { sure: 2.3, odak: 445, ad: 1.62, sayi: 1.9, isik: 0xffc070, ses: 'bell_toll' },
    full: { sure: 2.3, odak: 600, ad: 1.45, sayi: 1.75, isik: 0xcfe2ff, ses: 'howl' },
    unh: { sure: 2.5, odak: 645, ad: 1.6, sayi: 1.9, isik: 0xff4030, ses: 'door_rip' },
  };
  // where things go, in fractions of the visible window: ad [x, y, width], sira (count + FREE SPINS row) [x, y, digit height],
  // kurt [neck x, figure height] (bell / full: at the bottom, his post beside him; unh: in the doorway, placed on the plate)
  const GIRIS_YER = {
    land: { bell: { ad: [0.6, 0.14, 0.4], sira: [0.6, 0.32, 0.14], kurt: [0.885, 0.56] },
      full: { ad: [0.4, 0.53, 0.44], sira: [0.4, 0.75, 0.13], kurt: [0.85, 0.66] },
      unh: { ad: [0.81, 0.12, 0.33], sira: [0.81, 0.27, 0.12] } },
    port: { bell: { ad: [0.5, 0.08, 0.86], sira: [0.5, 0.18, 0.075], kurt: [0.7, 0.4] },
      full: { ad: [0.5, 0.08, 0.86], sira: [0.5, 0.18, 0.075], kurt: [0.68, 0.4] },
      unh: { ad: [0.5, 0.07, 0.86], sira: [0.5, 0.155, 0.07] } },
  };
  let giris = null, girisRakam = null, girisZemin = null;
  const sinir = (v, a, b) => Math.max(a, Math.min(b, v)), adim = (t, a, d) => sinir((t - a) / d, 0, 1);
  const lerpRenk = (a, b, k) => { const c = (x, s) => (x >> s) & 255, m = s => Math.round(c(a, s) + (c(b, s) - c(a, s)) * k) << s; return m(16) | m(8) | m(0); };
  // the scene's own painted digits (giris/rakam.webp + .json), cut once into glyph textures for Sahne.Efekt.sayi
  function girisAtlas() {
    if (girisRakam) return girisRakam;
    const P = PX(), t = S.doku.al('giris/rakam'), j = SO.girisRakamJson, k = t.source.height / j.line, at = {};
    for (const [ch, g] of Object.entries(j.glyphs)) at[ch] = new P.Texture({ source: t.source, frame: new P.Rectangle(g.x * k, 0, g.w * k, j.line * k) });
    return (girisRakam = at);
  }
  // a second werewolf for the scene, the same puppet as on the door: neck at (x, y) in kap, scale f (design px per puppet unit).
  // Nothing to grip in these scenes, so the open claw (the swipe's hand) instead of a fist closed on nothing; no copy of the game's
  // door post comes along (2 Dec night audit K7)
  // 7 Dec 2026 (owner): the werewolf is not drawn anywhere. Every painted part of a puppet is made non-renderable; the planks, the
  // board, the moon window and the door frame that the game hangs between its parts (araya) are separate objects and still draw.
  function kurtGizle(k) { for (const p of SO.maskotTanim.parts) { const d = k.parca(p.name); if (d) d.renderable = false; } }
  function girisKurt(kap, x, y, f) {
    const k = S.Kukla.olustur(SO.maskotTanim, { tohum: 41 }); k.boyut(520 * f, 760 * f);
    k.view.position.set(x, y); kap.addChild(k.view);
    k.boya('handR', { goster: false }); k.boya('handR_open', { goster: true });
    kurtGizle(k);
    return k;
  }
  // where a scene werewolf stands (in the camera's space): his whole figure in any clip inside the window by the margin, also at the
  // camera's 6 % push; the painted fade at his waist ends just above the bar (audit K8 / K9: he sank behind the bar, his shoulder
  // was cut by the edge)
  function girisKurtYer(g, k, f, xOran) {
    const v = g.v, m = Math.min(v.w, v.h) * 0.03, E = (ERISIM && ERISIM.g) || { sol: NECK[0] - 260, sag: NECK[0] + 260, ust: NECK[1] - 300 }, z = 1.06;
    const fo = { x: g.cam.pivot.x, y: g.cam.pivot.y }, ic = (u, o) => o + (u - o) / z;    // a window edge mapped back before the push
    const bar = SO.barKutu ? SO.barKutu.y0 : v.y + v.h, alt = ic(bar - 12, fo.y);
    const sol = (E.sol - NECK[0]) * f, sag = (E.sag - NECK[0]) * f;
    const x = sinir(v.x + xOran * v.w, ic(v.x + m, fo.x) - sol, ic(v.x + v.w - m, fo.x) - sag);
    k.view.position.set(x, alt - 361 * f);
  }
  // mod (the bonus total scene, kit 0.3.3): { yer: its own layout, bant: the kit's amount line in design px, ipucu: the hint's data-ui }
  // place a scene werewolf (bell / full; in the total scene every kind). In the total scene he is made smaller until his whole figure
  // (any clip, at the camera's push) keeps off the kit's amount line and the painted title: nothing of ours under or over the amount
  function girisKurtKoy(g, yer) {
    let f = (yer.kurt[1] * g.v.h) / 560;
    const k = girisKurt(g.cam, 0, 0, f); girisKurtYer(g, k, f, yer.kurt[0]);
    const T = g.toplam; if (!T) return k;
    const E = (ERISIM && ERISIM.g) || { sol: NECK[0] - 260, sag: NECK[0] + 260, ust: NECK[1] - 300 }, z = 1.06, fo = { x: g.cam.pivot.x, y: g.cam.pivot.y };
    const ek = (u, o) => o + (u - o) * z, m = Math.min(g.v.w, g.v.h) * 0.03, engel = [T.bant, g.adKutu].filter(Boolean);
    for (let i = 0; i < 14; i++) {
      const x0 = ek(k.view.x + (E.sol - NECK[0]) * f, fo.x), x1 = ek(k.view.x + (E.sag - NECK[0]) * f, fo.x), y0 = ek(k.view.y + (E.ust - NECK[1]) * f, fo.y);
      if (!engel.some(b => x1 > b.x0 - m && x0 < b.x1 + m && y0 < b.y1 + m)) break;
      f *= 0.93; k.boyut(520 * f, 760 * f); girisKurtYer(g, k, f, yer.kurt[0]);
    }
    g.kurtF = f; return k;
  }
  function girisKur(kind, mod) {
    const P = PX(), G = GIRIS[kind] || GIRIS.bell, v = Y.gorunen, port = v.h > v.w * 1.05, yer = (mod && mod.yer) || GIRIS_YER[port ? 'port' : 'land'][kind];
    const kok = new P.Container(); kok.label = 'giris'; S.katman.ust.addChild(kok);
    const zemin = new P.Sprite(P.Texture.WHITE); zemin.tint = 0x05060c; zemin.position.set(v.x - 4, v.y - 4); zemin.width = v.w + 8; zemin.height = v.h + 8; kok.addChild(zemin);
    const cam = new P.Container(); kok.addChild(cam);
    const fo = { x: v.x + v.w / 2, y: v.y + v.h * 0.45 }; cam.pivot.set(fo.x, fo.y); cam.position.set(fo.x, fo.y);
    // the plate covers the window, centred on the scene's point of interest (odak) when the window is narrower than 16:9
    const sc = Math.max(v.w / 1280, v.h / 720), pl = new P.Container(); cam.addChild(pl); pl.scale.set(sc);
    pl.position.set(Math.min(v.x, Math.max(v.x + v.w - 1280 * sc, v.x + v.w / 2 - G.odak * sc)), v.y + (v.h - 720 * sc) / 2);
    const bg = spr('giris/bg_' + kind, 1280, { ax: 0, ay: 0 }); pl.addChild(bg);
    const pv = { x0: (v.x - pl.x) / sc, x1: (v.x + v.w - pl.x) / sc, y0: (v.y - pl.y) / sc, y1: (v.y + v.h - pl.y) / sc };
    const fxK = new P.Container(); fxK.label = 'girisFx';
    const flas = new P.Sprite(P.Texture.WHITE); flas.position.set(v.x - 4, v.y - 4); flas.width = v.w + 8; flas.height = v.h + 8; flas.alpha = 0; flas.blendMode = 'add';
    const g = { kind, G, kok, cam, pl, sc, v, pv, port, fxK, flas, t: 0, h: 0, son: G.sure, olaylar: [], kurt: null, temiz: [], sayiBitti: false, atlandi: false, toplam: mod || null };
    // the painted name and the count row (above the camera: they do not zoom)
    // the name, the count row and the name's slam are placed from their measured size: whole on the screen in every frame
    // (m = margin to each edge), the row under the name, never over it (2 Dec night: the 9:16 Unhinged name was cut by the top edge)
    const m = Math.min(v.w, v.h) * 0.03, bar = SO.barKutu ? SO.barKutu.y0 : v.y + v.h;
    // the kit's "tap to continue" line (bottom middle): nothing of ours sits on it (audit K11: it ran into FREE SPINS)
    let ip = null;
    try { const el = document.querySelector('[data-ui="' + ((mod && mod.ipucu) || 'bonusintro-hint') + '"]'), r = el && el.getBoundingClientRect(); if (r && r.width > 4) ip = { x0: (r.left - Y.x) / Y.k, x1: (r.right - Y.x) / Y.k, y0: (r.top - Y.y) / Y.k }; } catch (e) {}
    if (!ip) ip = { x0: v.x + v.w * 0.3, x1: v.x + v.w * 0.7, y0: bar - Math.min(v.w, v.h) * 0.1 };
    const B = mod && mod.bant;   // the total scene: the kit's amount line is one more thing nothing of ours sits on
    const altSinir = (cx, w2) => Math.min((cx - w2 < ip.x1 + m && cx + w2 > ip.x0 - m ? ip.y0 : bar) - m * 0.5, B && cx - w2 < B.x1 && cx + w2 > B.x0 ? B.y0 - m * 0.5 : 1e9);
    const adK = new P.Container(), ad = spr('giris/ad_' + kind, Math.min(yer.ad[2] * v.w, v.w - 2 * m)); adK.addChild(ad);
    const aw = ad.width, ah = ad.height, ax = sinir(v.x + yer.ad[0] * v.w, v.x + m + aw / 2, v.x + v.w - m - aw / 2), ay = sinir(v.y + yer.ad[1] * v.h, v.y + m + ah / 2, altSinir(ax, aw / 2) - ah / 2);
    adK.position.set(ax, ay);
    g.adKutu = { x0: ax - aw / 2, x1: ax + aw / 2, y0: ay - ah / 2, y1: ay + ah / 2 };
    const ys = yer.sira || [0.5, 0.5, 0.1];   // the total scene has no count row (it is built, never shown)
    const dh = ys[2] * v.h, sayi = S.Efekt.sayi(girisAtlas(), { yukseklik: dh, aralik: -0.04, hizala: 1 });
    const fs = spr('giris/ad_fs', 0, { ax: 0, ay: 0.5 }); fs.scale.set(dh * 0.5 / fs.texture.height);
    const sira = new P.Container(); sira.addChild(sayi.view, fs);
    adK.label = 'girisAd'; sira.label = 'girisSira'; g.ad = adK; g.adS = ad.scale.x; g.sayi = sayi; g.sira = sira; g.fs = fs; g.dh = dh;
    g.siraDiz = () => { const w = sayi.view.width, fw = fs.width, ara = dh * 0.12, top = w + ara + fw; sayi.view.position.set(-top / 2 + w, -dh * 0.5); fs.position.set(-top / 2 + w + ara, dh * 0.02); };
    sayi.kur(String(SO._girisSpins || 0)); g.siraDiz();
    // the row's real extent above and below its origin (the digits hang above it: assuming a centred box put "12" over the name, 2 Dec)
    { const lb = sira.getLocalBounds(), rw = Math.max(lb.width, sayi.view.width + dh * 0.12 + fs.width), k = Math.min(1, (v.w - 2 * m) / (rw * 1.12)), w2 = rw * k * 1.12 / 2;   // 1.12: the count's tick pulse
      const yu = Math.max(0, -lb.y) * k * 1.12, ya = Math.max(0, lb.y + lb.height) * k * 1.12;
      sira.scale.set(k); g.siraK = k;
      const ust = Math.abs(v.x + ys[0] * v.w - ax) < (aw / 2 + w2) ? ay + ah / 2 + yu + m * 0.2 : -1e9;
      const sx = sinir(v.x + ys[0] * v.w, v.x + m + w2, v.x + v.w - m - w2);
      sira.position.set(sx, sinir(Math.max(v.y + ys[1] * v.h, ust), v.y + m + yu, altSinir(sx, w2) - ya)); }
    // the slam starts at most as big as fits the screen around the name's own place
    g.adMax = Math.max(1, Math.min(1.75, (ax - v.x - m / 2) / (aw / 2), (v.x + v.w - m / 2 - ax) / (aw / 2), (ay - v.y - m / 2) / (ah / 2), (v.y + v.h - m / 2 - ay) / (ah / 2)));
    // kind-specific build: fills g.ciz(t, h) and the one-shot events [[time, fn]]
    GIRIS_KUR[kind](g, yer, P);
    cam.addChild(fxK);
    // the game's own floor band under the bar: the werewolf's body ends in the calm dark above the bar, as on the door
    const bk = SO.barKutu;
    if (bk) {
      const z0 = bk.y0 - 90 * durum.k, z1 = bk.y0 + 8 * durum.k;
      const zg = new P.Sprite(girisZemin || (girisZemin = zeminDoku())); zg.label = 'girisZemin'; zg.tint = ZEMIN.renk; zg.position.set(v.x - 4, z0); zg.width = v.w + 8; zg.height = Math.max(8, z1 - z0);
      const za = new P.Sprite(P.Texture.WHITE); za.tint = ZEMIN.renk; za.alpha = ZEMIN.alfa; za.position.set(v.x - 4, z1 - 0.5); za.width = v.w + 8; za.height = Math.max(0, v.y + v.h + 8 - z1 + 0.5);
      kok.addChild(zg, za);
    }
    if (mod) kok.addChild(adK, flas); else kok.addChild(adK, sira, flas);
    return g;
  }
  // the light of the plate: from a dim dusk to its own colour (kind light breathes in the hold)
  const plakaIsik = (g, t, bas, son) => { g.pl.children[0].tint = lerpRenk(bas, son, S.ease.out(adim(t, 0, 0.9))); };
  const GIRIS_KUR = {
    bell(g, yer, P) {
      const { pl, v, pv } = g, s = g.sc;
      // the bell hangs from the belfry beam: its ring goes behind the beam (a cut of the plate's own beam is drawn over the ring) and its
      // lip behind the window sill (a cut of the plate's sill stones); it swings about the ring (2 Dec night audit: it floated in front)
      const PX_ = 1.2;   // plate px per design unit (1536 / 1280)
      const bell = spr('fx/bell', 160, { ax: 0.346, ay: 0.089 }); bell.label = 'girisCan'; bell.position.set(500 / PX_, 262 / PX_); pl.addChild(bell);
      const kesit = (key, x, y) => { const o = spr(key, 0, { ax: 0, ay: 0 }); o.scale.set(1 / PX_); o.position.set(x / PX_, y / PX_); pl.addChild(o); return o; };
      const kiris = kesit('giris/bell_kiris', 462, 215), pervaz = kesit('giris/bell_pervaz', 380, 380);
      const isik = spr('fx/glow_amber', 620); isik.blendMode = 'add'; isik.position.set(440, 270); isik.alpha = 0; pl.addChild(isik);
      const vurus = [0.42, 1.0, 1.58];
      const k = girisKurtKoy(g, yer); g.kurt = k;
      g.ciz = (t, h) => {
        plakaIsik(g, t, 0x5a5668, 0xffffff); kiris.tint = pervaz.tint = g.pl.children[0].tint;
        const amp = t < 0.12 ? 0.2 * t / 0.12 : 0.2 * (t < 1.9 ? 1 : Math.max(0.18, 1 - (t - 1.9) * 1.6));
        bell.rotation = (t >= g.son ? 0.04 * Math.sin(h * 2.4) : amp * Math.sin(Math.PI * 2 * (t - 0.12) / 1.16));
        let p = 0; for (const a of vurus) if (t >= a) p += Math.exp(-(t - a) * 4.5);
        isik.alpha = Math.min(1, 0.22 + 0.55 * p + (t >= g.son ? 0.06 * Math.sin(h * 1.8) : 0)); isik.scale.set(0.97 + 0.08 * p);
      };
      g.olaylar.push([0.1, () => k.tepki('anticipate')]);
      for (const [i, a] of vurus.entries()) g.olaylar.push([a, () => {
        sesCal('bell_toll', { vol: 0.8 + 0.1 * i });
        const ag = { x: pl.x + 440 * s, y: pl.y + 300 * s };
        S.Efekt.sokHalkasi(ag.x, ag.y, { yaricap: (150 + 60 * i) * s, renk: 0xffc070, sure: 0.55, katman: g.fxK });
        S.Efekt.patlat('toz', pl.x + 425 * s, pl.y + 228 * s, { adet: 8 + 4 * i, alan: [120 * s, 10 * s], yercekimi: 60, katman: g.fxK });
        S.Efekt.patlat('isilti', ag.x, ag.y, { adet: 6 + 3 * i, alan: [160 * s, 120 * s], renk: [0xffffff, 0xffc870], katman: g.fxK });
        S.Efekt.sarsinti((3 + 3 * i) * s, 0.3, { hedef: g.cam });
        if (i === 2) { k.tepki('react_big'); sesCal('growl', { delay: 0.12, vol: 0.7 }); }
      }]);
    },
    full(g, yer, P) {
      const { pl, v, pv, port } = g, s = g.sc;
      const mx = 600, my = port ? 250 : 205, mw = port ? 210 : 280;
      const hale = spr('fx/glow_silver', mw * 3.2); hale.blendMode = 'add'; hale.tint = 0xcfe2ff; hale.position.set(mx, my); hale.alpha = 0; pl.addChild(hale);
      const ay = spr('fx/moon_p4_full', mw); ay.label = 'girisAy'; ay.position.set(mx, my + 150); ay.alpha = 0; pl.addChild(ay);
      const k = girisKurtKoy(g, yer); g.kurt = k;
      g.ciz = (t, h) => {
        plakaIsik(g, t, 0x3a4058, 0xeef4ff);
        const u = S.ease.out(adim(t, 0.05, 1.05));
        ay.position.set(mx, my + 150 * (1 - u)); ay.alpha = Math.min(1, u * 1.6); ay.scale.set(mw / ay.texture.width * (0.86 + 0.14 * u));
        const p = t >= 1.0 ? Math.exp(-(t - 1.0) * 2.2) : 0;
        hale.alpha = 0.55 * u + 0.35 * p + (t >= g.son ? 0.06 * Math.sin(h * 1.6) : 0); hale.scale.set(mw * 3.2 / hale.texture.width * (0.9 + 0.1 * u + 0.08 * p));
      };
      g.olaylar.push([0.15, () => k.tepki('anticipate')]);
      g.olaylar.push([1.0, () => {
        const m = { x: pl.x + mx * s, y: pl.y + my * s };
        g.temiz.push(S.Efekt.isinlar(m.x, m.y, { yaricap: mw * 2.1 * s, renk: 0xd8e8ff, alfa: 0.42, adet: 14, donus: 0.08, katman: g.fxK }));
        S.Efekt.sokHalkasi(m.x, m.y, { yaricap: mw * 1.1 * s, renk: 0xdfeaff, sure: 0.6, katman: g.fxK });
        S.Efekt.patlat('isilti', m.x, m.y, { adet: 16, alan: [mw * 1.6 * s, mw * 1.2 * s], renk: [0xffffff, 0xcfe2ff], katman: g.fxK });
        k.tepki('bonus'); sesCal('howl', { delay: 0.05 });
      }]);
    },
    unh(g, yer, P) {
      const { pl, v, pv } = g, s = g.sc;
      const mx = sinir(220, pv.x0 + 90, pv.x1 - 90), my = 118;
      const kirmizi = spr('fx/glow_red', 900); kirmizi.blendMode = 'add'; kirmizi.position.set(mx, my + 60); kirmizi.alpha = 0; pl.addChild(kirmizi);
      const ay = spr('fx/moon_p5_blood', 200); ay.label = 'girisAy'; ay.position.set(mx, my + 140); ay.alpha = 0; pl.addChild(ay);
      // the inn's front (roof, walls, bracket and sign) cut from this same plate (art/tools/unh_on.py) and laid over the moon, so the
      // blood moon rises BEHIND the house; its place is unchanged (3 Dec visual audit 2, Y2: the moon was drawn over the eaves)
      const OJ = SO.girisOnJson || { px: 1.2, x: 34, y: 0 }, on = spr('giris/unh_on', 0, { ax: 0, ay: 0 });
      on.scale.set(1 / OJ.px); on.position.set(OJ.x / OJ.px, OJ.y / OJ.px); pl.addChild(on);
      // the werewolf in the doorway; his body ends (its painted fade) on the doorway floor, above the bar (2 Dec night audit K8/K13)
      // his size follows the window (3 Dec visual audit 2, Y1: at 1.1 on 16:9 his head and cap went past the top edge in the
      // peak and tap frames): the measured reach of his whole figure (any clip, ERISIM) and the camera's 6 % push keep his head
      // and cap inside the window by the margin; the waist's fade stays on the doorway floor
      const bar = SO.barKutu ? (SO.barKutu.y0 - pl.y) / s : 720, ayak = Math.min(640, bar - 12);
      // and sideways the same way (3 Dec visual audit 3, Y7: on the phone his left ear tip was cut by the window's left edge): his
      // reach left and right, the push, and at least 8 CSS px from each edge
      let f = g.port ? 0.72 : 1.1, kx = 652;
      { const E = (ERISIM && ERISIM.g) || { ust: NECK[1] - 300, sol: NECK[0] - 260, sag: NECK[0] + 260 }, z = 1.06, fo = g.cam.pivot;
        const m = Math.max(Math.min(v.w, v.h) * 0.03, 10 / Y.k), ic = (u, o) => o + (u - o) / z;
        const ust = (ic(v.y + m, fo.y) - pl.y) / s;           // the window's top (with the margin, before the push) in plate px
        f = Math.min(f, (ayak - ust) / (361 + (NECK[1] - E.ust)));
        // the whole figure when it fits the width; on the phone it does not (his shoulders frame the doorway, the edge crops an arm),
        // then the head, cap and ears (ERISIM's own box) are what stays inside
        const kenar = Q => [(ic(v.x + m, fo.x) - pl.x) / s - (Q.sol - NECK[0]) * f, (ic(v.x + v.w - m, fo.x) - pl.x) / s - (Q.sag - NECK[0]) * f];
        let [sol, sag] = kenar(E);
        if (sol > sag && ERISIM && ERISIM.sag > ERISIM.sol) {
          // in 9:16 the plate is scaled to the window's height, so at 0.72 even his head with both ears spread (bonus pose) was wider
          // than the window: he is made smaller until the head's own reach fits between the margins
          const ici = (ic(v.x + v.w - m, fo.x) - ic(v.x + m, fo.x)) / s; f = Math.min(f, ici / (ERISIM.sag - ERISIM.sol));
          [sol, sag] = kenar(ERISIM);
        }
        kx = sol <= sag ? sinir(652, sol, sag) : (sol + sag) / 2; }
      let k;
      if (g.toplam) k = girisKurtKoy(g, yer);   // the total scene: beside the burst doorway, the middle is the amount's
      else { k = girisKurt(pl, 0, 0, f); k.view.position.set(kx, ayak - 361 * f); g.kurtF = f; }
      k.view.alpha = 0; g.kurt = k;
      // the inn's painted door, cut to the doorway and split along jagged cracks (art/tools/kapi_unh.py; audit K12: the old door was
      // two copies of the frame post with a seam). The pieces shake under the blows and burst outward, toward the camera.
      const kapi = new P.Container(); pl.addChild(kapi);
      const KJ = SO.girisKapiJson || { px: 1.2, kapi: [441, 248, 849, 628], parca: [] }, kpx = KJ.px, kc = { x: (KJ.kapi[0] + KJ.kapi[2]) / 2, y: (KJ.kapi[1] + KJ.kapi[3]) / 2 }, tah = [];
      for (const [i, [ad, x, y]] of KJ.parca.entries()) {
        const sp = spr('giris/' + ad, 0, { ax: 0.5, ay: 0.5 }); sp.scale.set(1 / kpx);
        const x0 = x / kpx + sp.width / 2, y0 = y / kpx + sp.height / 2; sp.position.set(x0, y0); kapi.addChild(sp);
        const dx = x0 - kc.x, dy = y0 - kc.y, r = Math.hypot(dx, dy) || 1, hz = 520 + 260 * ((i * 37) % 5) / 4;
        tah.push({ sp, x0, y0, vx: dx / r * hz, vy: dy / r * hz * 0.6 - 420, w: ((i % 2) ? 1 : -1) * (2.5 + (i % 3)), ol: 1 / kpx });
      }
      const DARBE = [0.62, 1.02], PAT = 1.4;
      g.ciz = (t, h) => {
        plakaIsik(g, t, 0x4a3a40, 0xffe2dc);
        const u = S.ease.out(adim(t, 0.05, 0.95));
        ay.position.set(mx, my + 140 * (1 - u)); ay.alpha = Math.min(1, u * 1.5);
        let p = 0; for (const a of DARBE.concat([PAT])) if (t >= a) p += Math.exp(-(t - a) * 4);
        kirmizi.alpha = 0.3 * u + 0.35 * p + (t >= g.son ? 0.07 * Math.sin(h * 1.5) : 0);
        const once = t < PAT, pt = g.pl.children[0].tint;
        on.tint = pt;
        for (const [i, q] of tah.entries()) {
          q.sp.tint = pt;
          if (once) { let d = 0; for (const a of DARBE) if (t >= a) d += Math.exp(-(t - a) * 9) * Math.sin((t - a) * 60 + i * 1.7); q.sp.position.set(q.x0 + d * 3, q.y0 + Math.abs(d) * 1.5); q.sp.rotation = d * 0.006; q.sp.scale.set(q.ol); q.sp.alpha = 1; }
          else { const e = t - PAT; q.sp.position.set(q.x0 + q.vx * e, q.y0 + q.vy * e + 0.5 * 2100 * e * e); q.sp.rotation = q.w * e; q.sp.scale.set(q.ol * (1 + 0.9 * e)); q.sp.alpha = sinir(1 - (e - 0.4) / 0.3, 0, 1); }
        }
        k.view.alpha = t < PAT ? 0 : 1;
        g.flas.tint = 0xff5040; g.flas.alpha = t < PAT ? 0 : 0.85 * Math.exp(-(t - PAT) * 7);
      };
      for (const [i, a] of DARBE.entries()) g.olaylar.push([a, () => {
        sesCal('splinter', { vol: 0.8 }); if (i === 1) sesCal('growl', { vol: 0.6 });
        S.Efekt.sarsinti((5 + 4 * i) * s, 0.3, { hedef: g.cam });
        S.Efekt.patlat('tema', pl.x + 645 * s, pl.y + 470 * s, { adet: 6 + 4 * i, doku: KIYMIK, olcek: [0.12, 0.24].map(q => q * s), hiz: [200, 420], yercekimi: 1000, alan: [300 * s, 300 * s], katman: g.fxK });
      }]);
      g.olaylar.push([PAT, () => {
        sesCal('door_rip'); sesCal('howl', { delay: 0.18 });
        k.tepki('react_big'); k.tepki('bonus');
        S.Efekt.sarsinti(16 * s, 0.5, { hedef: g.cam });
        S.Efekt.patlat('tema', pl.x + 645 * s, pl.y + 460 * s, { adet: 18, doku: KIYMIK, olcek: [0.14, 0.3].map(q => q * s), hiz: [380, 900], yercekimi: 1300, alan: [360 * s, 380 * s], katman: g.fxK });
        S.Efekt.patlat('koz', pl.x + 645 * s, pl.y + 520 * s, { adet: 18, alan: [360 * s, 160 * s], renk: [0xff7050, 0xff2a10], katman: g.fxK });
      }]);
    },
  };
  // draw the scene at time t: camera push, name slam, count row; fire the one-shots crossed since the last frame
  function girisCiz(g, t, olayli) {
    const t0 = g.t; g.t = t;
    g.ciz(t, g.h);
    g.cam.scale.set(1 + 0.06 * S.ease.sine(adim(t, 0, g.son)));
    const a = adim(t, g.G.ad, 0.26);
    g.ad.alpha = Math.min(1, a * 3); g.ad.scale.set(1 + (g.adMax - 1) * (1 - S.ease.back(a)));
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
    if (g.kurt) { try { g.kurt.yokEt(); } catch (e) {} }
    if (g.kok.parent) g.kok.parent.removeChild(g.kok);
    g.kok.destroy({ children: true });
    if (giris === g) giris = null;
  }
  /* SO.giris(ctx) -> Promise: the scene plays and resolves when it holds its last frame (and the count has finished) */
  SO.giris = function (ctx) {
    ctx = ctx || {};
    if (giris) girisSil(giris);
    SO.sayac.giris = (SO.sayac.giris || 0) + 1;
    const kind = GIRIS[ctx.kind] ? ctx.kind : 'bell', n = ctx.spins | 0;
    SO._girisSpins = n;
    const g = giris = girisKur(kind);
    g.ctx = ctx;
    const sayiYaz = (val, bitti) => { if (g.kok.destroyed) return; g.sayi.kur(String(g.atlandi ? n : val)); g.siraDiz();
      if (!bitti && !g.atlandi) { g.sira.scale.set(g.siraK * 1.12); } if (bitti) g.sayiBitti = true; };
    let coz; const p = new Promise(r => { coz = r; });
    const sayimBasla = () => { if (g.sayimBasladi) return; g.sayimBasladi = true; const q = ctx.say ? ctx.say(sayiYaz) : null; Promise.resolve(q).then(() => { g.sayiBitti = true; }); };
    const son = () => { g.atlandi = true; g.sayi.kur(String(n)); g.siraDiz(); if (!g.sayimBasladi) { g.sayimBasladi = true; g.sayiBitti = true; } girisCiz(g, g.son, false); };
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
  /* SO.girisBitti({ kind, hizli }) -> Promise: after the player's tap. The board switches to the bonus look under the scene, then the
     scene lifts (a push in and a fade, 0.6 s); the werewolf on the door howls, the moon takes its start phase. */
  SO.girisBitti = async function (o) {
    o = o || {};
    const g = giris, e = st && st.fsOlay;
    if (e && !st.girisBitti) {
      st.girisBitti = true; bonusGorunum(e);
      const B = BONUS[e.kind] || BONUS.bell;
      S.Efekt.gecis.renk(B.ton[0], { guc: B.ton[1], vinyet: B.ton[2], sure: o.hizli ? 0 : 0.6 });
    }
    if (!g) return;
    if (o.hizli) { girisSil(g); return; }
    const c0 = g.cam.scale.x;
    await S.tween(0.6, k => { if (g.kok.destroyed) return; g.kok.alpha = 1 - k; g.cam.scale.set(c0 + 0.12 * k); g.ad.scale.set(1 + (Math.min(1.25, g.adMax) - 1) * k); }, S.ease.quadIn);
    girisSil(g);
    if (e) {
      kurt.tepki('bonus'); yarasaSurusu(3); tabelaSars(1.4);
      if (e.moon) { const p = ayEf(), B = BONUS[e.kind] || BONUS.bell; S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 160 * durum.k, renk: B.renk, sure: 0.6 }); }
    }
  };
  SO.girisDurum = () => giris ? { kind: giris.kind, t: giris.t, son: giris.son, sayiBitti: giris.sayiBitti, atlandi: giris.atlandi } : null;
  SO.girisAdim = t => { if (giris) { if (t >= giris.son) { giris.atlandi = true; } girisCiz(giris, Math.min(giris.son, t), false); } };   // proofs: draw the scene at time t (no sounds)

  // =====================================================================================================================
  // 7. The bonus total scene (kit 0.3.3, oyun.sayimSahnesi; the kit's total card is a red in the visual audit)
  //    The bonus's own intro plate at its held frame (the bell in its belfry, the full moon over the roofs, the burst doorway under
  //    the blood moon), the werewolf howling beside it, the bonus's painted name as the title. The KIT writes the amount and the
  //    multiplier (readable text) on the line we give it with ctx.yer; a dark soft pool sits behind that line, nothing bright, and
  //    the werewolf and the title are placed off it (measured: his whole figure in any clip, the title's box, the kit's panel).
  //    Way in 1.2 s (autoplay 0.7 s; a tap jumps to the held frame), the count's end makes him roar, MAX WIN adds moon rays behind
  //    him. sayimSahnesiBitti lifts it in 0.5 s.
  // =====================================================================================================================
  const TOPLAM_YER = {
    land: { bell: { ad: [0.6, 0.13, 0.36], kurt: [0.885, 0.56], yer: 0.6 },
      full: { ad: [0.22, 0.14, 0.32], kurt: [0.86, 0.6], yer: 0.6 },
      unh: { ad: [0.5, 0.12, 0.34], kurt: [0.86, 0.6], yer: 0.6 } },
    port: { bell: { ad: [0.5, 0.07, 0.8], kurt: [0.62, 0.42] }, full: { ad: [0.5, 0.07, 0.8], kurt: [0.62, 0.42] },
      unh: { ad: [0.5, 0.07, 0.8], kurt: [0.62, 0.42] } },
  };
  let toplam = null;
  // the kit's amount line: we choose its height (ctx.yer), its size comes from the kit's own panel; returned in design px
  function toplamBant(ctx, L, port, kind) {
    const v = Y.gorunen, m = Math.min(v.w, v.h) * 0.03, css = u => (u - Y.y) / Y.k;
    let kat = null, pan = null, tut = null, ip = null;
    try { kat = document.querySelector('[data-ui="bonustotal"]'); pan = kat && kat.querySelector('[data-ui="bonustotal-panel"]'); tut = kat && kat.querySelector('[data-ui="bonustotal-amount"]'); ip = kat && kat.querySelector('[data-ui="bonustotal-hint"]'); } catch (e) {}
    const R = kat && kat.getBoundingClientRect().height > 10 ? kat.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight };
    const fs = tut ? parseFloat(getComputedStyle(tut).fontSize) || 48 : 48;
    let ph = pan ? pan.getBoundingClientRect().height : 0; if (!(ph > fs)) ph = fs * 1.75;
    if (ctx.capped && pan && !(kat.classList.contains('is-max'))) ph += fs * 0.95;
    ph += fs * 0.3;   // the glyphs' own box (~1.2 em with the stroke) stands out of the kit's 1.05 em line: keep that clear too
    let yazi = ''; try { yazi = String(SO.para(Math.round((ctx.carpan || 0) * 100))); } catch (e) {}
    const tw = Math.max(9, yazi.length, ctx.capped ? 8 : 0) * fs * 0.62 + fs * 0.6;
    let yc;   // the line's middle, css px
    if (!port) yc = R.top + L.yer * R.height;
    else {    // under the title: the title's box as girisKur will place it
      const t = S.doku.al('giris/ad_' + kind), aw = Math.min(L.ad[2] * v.w, v.w - 2 * m), ah = aw * t.height / t.width;
      const ay = Math.max(v.y + L.ad[1] * v.h, v.y + m + ah / 2);
      yc = Y.y + (ay + ah / 2 + m * 0.8) * Y.k + ph / 2;
    }
    const ipTop = ip && ip.getBoundingClientRect().height > 2 ? ip.getBoundingClientRect().top : R.top + R.height * 0.9, bar = SO.barKutu ? Y.y + SO.barKutu.y0 * Y.k : R.top + R.height;
    yc = Math.min(yc, Math.min(ipTop, bar) - m * Y.k - ph / 2);
    const y = sinir((yc - R.top) / R.height, 0.15, 0.9);
    try { if (ctx.yer) ctx.yer(y); } catch (e) {}
    yc = R.top + y * R.height;
    const cx = R.left + R.width / 2;
    return { x0: (cx - tw / 2 - Y.x) / Y.k, x1: (cx + tw / 2 - Y.x) / Y.k, y0: css(yc - ph / 2), y1: css(yc + ph / 2), y };
  }
  /* SO.sayimSahnesi(tur, ctx) -> Promise: resolves when the scene holds and the kit may count (0.3.3 calls it for 'bonustotal') */
  SO.sayimSahnesi = function (tur, ctx) {
    ctx = ctx || {};
    if (tur !== 'bonustotal') return Promise.resolve();
    if (toplam) { girisSil(toplam); toplam = null; }
    SO.sayac.toplam = (SO.sayac.toplam || 0) + 1;
    const P = PX(), kind = GIRIS[ctx.kind] ? ctx.kind : 'bell', v0 = Y.gorunen, port = v0.h > v0.w * 1.05, L = TOPLAM_YER[port ? 'port' : 'land'][kind];
    const bant = toplamBant(ctx, L, port, kind);
    const g = toplam = girisKur(kind, { yer: L, bant, ipucu: 'bonustotal-hint' });
    g.kok.label = 'toplam'; g.ctx = ctx; g.t = g.son; g.sayiBitti = true; g.atlandi = true; g.bant = bant;
    const k = g.kurt, bw = bant.x1 - bant.x0, bh = bant.y1 - bant.y0;
    // the dark soft pool behind the kit's amount (over the plate, under the title): the line reads on calm dark, never on light
    // no dark pool behind the amount (3 Dec visual audits 2 and 3, Y6): it was a soft black glow centred on the line the scene keeps
    // for the kit; with MAX WIN that line is taller than the amount, so the pool's dark core sat above the digits, right under
    // (16:9) or on (9:16) the full moon, and read as a stain on the bright sky. The kit's painted digits carry their own dark
    // outline and shadow, which is the only shadow the amount has now.
    const arka = new P.Container(); g.cam.addChildAt(arka, g.cam.getChildIndex(g.pl) + 1);   // behind the werewolf
    const bas = () => ({ x: k.view.x, y: k.view.y - 150 * (g.kurtF || 1) });
    const GIR = ctx.otomatik ? 0.7 : 1.2, AD = GIR * 0.25;
    let u = ctx.hizli ? GIR : 0, h = 0, coz;
    const p = new Promise(r => { coz = r; });
    g.u = () => u; g.GIR = GIR;
    const ciz = () => {
      g.ciz(g.son, h);
      g.kok.alpha = S.ease.out(adim(u, 0, 0.35));
      g.cam.scale.set(1.06 + 0.08 * (1 - S.ease.out(adim(u, 0, GIR))));
      const b = adim(u, AD, 0.3); g.ad.alpha = Math.min(1, b * 3); g.ad.scale.set(1 + (g.adMax - 1) * (1 - S.ease.back(b)));
    };
    const olay = (u0, u1) => {
      const ge = a => a > u0 && a <= u1;
      if (ge(0.12)) { k.tepki('bonus'); sesCal('howl', { delay: 0.05, vol: 0.7 }); }
      if (ge(AD + 0.26)) { const q = g.ad.position; S.Efekt.sokHalkasi(q.x, q.y, { yaricap: g.ad.width * 0.6, renk: g.G.isik, sure: 0.5, katman: g.kok }); }
      if (ctx.capped && ge(0.4)) {
        const q = bas(); g.temiz.push(S.Efekt.isinlar(q.x, q.y, { yaricap: 520 * (g.kurtF || 1), renk: 0xffd890, alfa: 0.4, adet: 14, donus: 0.08, katman: arka }));
        S.Efekt.sokHalkasi(q.x, q.y, { yaricap: 260 * (g.kurtF || 1), renk: 0xffd890, sure: 0.6, katman: arka }); sesCal('max_win');
      }
    };
    if (ctx.sayim) ctx.sayim((tutar, bitti) => {
      if (!bitti || g.kok.destroyed || toplam !== g) return;
      k.tepki('react_big'); sesCal('growl', { delay: 0.05, vol: 0.6 });
      const q = bas(); S.Efekt.sokHalkasi(q.x, q.y, { yaricap: 200 * (g.kurtF || 1), renk: g.G.isik, sure: 0.5, katman: arka });
    });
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
  /* SO.sayimSahnesiBitti(tur, { kind, hizli }) -> Promise: after the closing tap the scene lifts (0.5 s) onto the base board */
  SO.sayimSahnesiBitti = async function (tur, o) {
    o = o || {}; const g = toplam; if (!g) return;
    if (!o.hizli) { const c0 = g.cam.scale.x; await S.tween(0.5, k => { if (g.kok.destroyed) return; g.kok.alpha = 1 - k; g.cam.scale.set(c0 + 0.1 * k); }, S.ease.quadIn); }
    girisSil(g); if (toplam === g) toplam = null;
  };
  SO.toplamDurum = () => toplam ? { kind: toplam.kind, u: toplam.u(), gir: toplam.GIR, bant: toplam.bant, kurtF: toplam.kurtF || null } : null;

  // the shell's tier steps (BIG -> MEGA -> EPIC): the werewolf howls again, the moon flares, the sign swings
  function kademe() {
    if (!kutlama) return; kurt.tepki('react_big'); tabelaSars(1.4);
    const p = ayEf(); S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 220 * durum.k, renk: 0xdfeaff, sure: 0.6 }); S.Efekt.patlat('isilti', p.x, p.y, { adet: 18, alan: [200, 200] });
  }
  /* while the big-win card is open (3 Dec visual audit 2, Y3: on the phone the card's TAP TO CONTINUE fell on the frame's porthole
     and the moon window's gold x25, read as "TA25O CONTINUE"): the moon window's multiplier and halo step back, and a soft dark
     strip sits under the hint wherever the card puts it (its box read each frame), over the board and the falling bullets */
  function kartIpucu() {
    const sp = spr('fx/glow_amber', 100); sp.label = 'kartIpucuHavuz'; sp.tint = 0x05060c; sp.alpha = 0; S.katman.ust.addChild(sp);
    let acik = true, a = 0;
    const dur = S.every(dt => {
      if (sp.destroyed) return;
      const d = Math.min(0.05, dt / 1000); a = sinir(a + (acik ? d : -d) / 0.25, 0, 1);
      if (ayOn) ayOn.alpha = 1 - a;
      let r = null; try { const h = document.querySelector('[data-ui="bigwin-hint"]'); r = h && h.getBoundingClientRect(); } catch (e) {}
      const gor = r && r.width > 4 && r.height > 2;
      if (gor) { sp.position.set((r.left + r.width / 2 - Y.x) / Y.k, (r.top + r.height / 2 - Y.y) / Y.k); sp.width = r.width * 1.5 / Y.k; sp.height = r.height * 3 / Y.k; }
      sp.alpha = gor ? 0.8 * a : 0;
      if (!acik && a <= 0) { dur(); if (ayOn) ayOn.alpha = 1; sp.parent && sp.parent.removeChild(sp); sp.destroy(); }
    }, { ambient: true });
    return { kapat() { acik = false; } };
  }
  /* kutla(x, kart): while the shell's card is open, the stage celebrates behind it in proportion to the win:
     the werewolf howls, moonlight rays behind the door, silver bullets rain from the board's foot, bats burst out */
  async function kutla(x, kart) {
    if (!(x >= SO.esikler.big)) { await kart; return; }
    if (st.gec) { kartAcik = true; tabelaGoster(); const ip = kartIpucu(); try { await kart; } finally { kartAcik = false; tabelaGoster(); ip.kapat(); } return; }
    SO.sayac.kutlama++;
    const m = tahtaMerkez(), alt = ef(tahtaKap, 0, IZGARA_H / 2 + 20);
    kurt.tepki('react_big'); yarasaSurusu(x >= SO.esikler.epic ? 5 : 3);
    kutlama = { isin: S.Efekt.isinlar(m.x, m.y, { yaricap: 600 * durum.k, renk: 0xcfe0ff, alfa: 0.4, katman: S.katman.arka }),
      cesme: S.Efekt.paraCesmesi(alt.x, alt.y, { kazanc: x, sure: 30, doku: 'sym/c/H1_tip' }) };
    tabelaGoster(); kutlama.ipucu = kartIpucu();
    S.Efekt.sarsinti(x >= SO.esikler.epic ? 10 : 5, 0.4, { hedef: grup }); tabelaSars(x >= SO.esikler.epic ? 2.6 : 1.8);
    try { await kart; } finally { kutlaBitir(); }
  }
  function kutlaBitir() { const k = kutlama; kutlama = null; tabelaGoster(); if (!k) return; if (k.ipucu) k.ipucu.kapat(); if (k.cesme && k.cesme.durdur) k.cesme.durdur(); if (k.isin) k.isin.kapat(0.4); }

  // idle behaviours: every 6-10 s of calm (no round, base state, no bonus) one of the werewolf's little acts
  const BOSTA = [['sniff', 3], ['grip', 3], ['glance', 3], ['yawn', 1]];
  let bostaKurulu = false;
  function bostaKur() {
    if (bostaKurulu) return; bostaKurulu = true;
    const sec = () => { const top = BOSTA.reduce((a, b) => a + b[1], 0); let r = Math.random() * top; for (const [ad, w] of BOSTA) { r -= w; if (r <= 0) return ad; } return 'sniff'; };
    let son = null;
    const dongu = () => S.wait(6 + Math.random() * 4, { ambient: true }).then(() => {
      if (kurt && !durum.mesgul && !durum.bonus && kurt.durum === 'idle') { let ad = sec(); if (ad === son) ad = sec(); son = ad; kurt.tepki(ad); SO.sayac.bostaHal++; }
      dongu();
    });
    dongu();
  }

  // ---- what the shell tells the stage ----
  function slam() { if (!st || st.slam) return; st.slam = true; tahta.slam(); S.saat.slam(true); }
  function skip() { if (!st || !st.bonus) return; st.gec = true; tahta.slam(); S.saat.skip(true); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; tahta.turbo = turboMu(); S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 1.8 : durum.turbo === 1 ? 1.25 : 1)); }
  function bosta(d) { if (kurt && d === 'bosta' && kurt.durum !== 'idle' && !durum.mesgul) kurt.birak(); }
  // no ambience bed (a steady hiss under everything is a review fault): the night's sounds are single events
  function basla() { if (root.Ses && root.Ses.ortam) root.Ses.ortam(null); }

  SO.zeminGoster = v => { if (arka && arka.zemin) arka.zemin.visible = arka.zeminAlt.visible = !!v; };
  Object.assign(SO, { yukle, yerlestir, oynat, slam, skip, hiz, bosta, basla, kutu, OLAY, SEMBOLLER, sesKoprusu, kabukSesi, ayKoy, tahtaKur, kapiSok, penceIzi });
  Object.defineProperties(SO, { tahta: { get: () => tahta }, maskot: { get: () => kurt }, durum: { get: () => durum }, grup: { get: () => grup } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
