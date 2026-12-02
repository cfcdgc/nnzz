/* sahne-oyun.js — Werewolf Curfew (AW27): the stage, built on the shared stage core (game/sahne/, a copy of kits/sahne).
   The board is the barricaded door of an old inn at night. The innkeeper, a werewolf now, is locked inside: his head leans out
   of the smashed top-right corner, his arm punches through the door post, his body stands behind the door's right edge.
   The werewolf is one kukla puppet (game/assets/maskot.json) and the planks, the board, the moon and the door frame are put
   BETWEEN its parts (Kukla.araya): torso behind the door, head, ruff, splinters, forearm and the hole's rim in front of it.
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
  const NECK = [1000, 214];                                                         // the puppet's origin in the door group (art/out/layout.json)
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
    moonWin: ['moon_mult', 'count_tick', 'growl'], fsTrigger: ['bonus_trigger', 'bonus_intro', 'bell_toll', 'howl', 'music:bonus', 'music:hidden'],
    unhinge: ['door_rip', 'splinter'], fsSpin: ['fs_spin'], retrigger: ['retrigger'], overtime: ['bell_toll', 'growl'], floorTopUp: ['moon_mult'],
    fsEnd: ['bonus_outro', 'music:base'], wincap: ['max_win'], finalWin: ['bigwin_big', 'bigwin_mega', 'bigwin_epic', 'count_loop', 'count_end', 'howl'],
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
    'bonus/curfewbell', 'bonus/fullmoon', 'bonus/unhinged',
    'maskot/torso', 'maskot/head', 'maskot/earL', 'maskot/earR', 'maskot/jaw', 'maskot/pupil', 'maskot/lid', 'maskot/mane', 'maskot/cap', 'maskot/pompom',
    'maskot/forearm', 'maskot/hand', 'maskot/hand_open', 'maskot/hole_rim',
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
    SO.maskotTanim = mt;
    rakam = await rakamAtlasi(o.ui || 'ui/');
    S.Efekt.dokuKoy('para', S.doku.al('sym/c/H1_tip'));
    ilerleme(0.75);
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
  const ARKA = { kayma: [16, 8], kaymaP: [26, 31], tabela: { aci: 6, periyot: 5.2 }, isik: { aci: 8, periyot: [10.5, 12.5] } };
  function arkaKur() {
    const P = PX(), K = S.katman.arka;
    arka = { kap: new P.Container(), plaka: spr('bg/far_land', 1280, { ax: 0, ay: 0 }), kx: 0, ky: 0, kick: 0, kickV: 0 };
    arka.kap.label = 'arka'; K.addChild(arka.kap); arka.kap.addChild(arka.plaka);
    arka.bulut = [spr('bg/cloud_a', 420), spr('bg/cloud_b', 360)]; arka.bulut.forEach((b, i) => { b.alpha = 0.85; b.bx = [300, 980][i]; b.by = [70, 140][i]; b.hiz = [11, 8][i]; arka.kap.addChild(b); });
    arka.isik = [0, 1].map(i => { const b = spr('fx/beam', 260, { ax: 0.5, ay: 0 }); b.blendMode = 'add'; b.alpha = 0.16; b.position.set(i ? 760 : 520, -20); arka.kap.addChild(b); return b; });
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
      arka.isik.forEach((b, i) => { b.rotation = (i ? -0.25 : 0.25) + (ARKA.isik.aci * Math.PI / 180) * Math.sin(TAU * s / ARKA.isik.periyot[i] + i * 2); b.alpha = 0.14 + 0.05 * Math.sin(TAU * s / 7 + i); });
      // the sign: a slow pendulum plus the kick oscillator (a big win, the door ripped)
      arka.kickV += (-Math.pow(TAU / ARKA.tabela.periyot, 2) * arka.kick - 0.5 * arka.kickV) * Math.min(0.05, dt / 1000); arka.kick += arka.kickV * Math.min(0.05, dt / 1000);
      arka.tabela.rotation = (ARKA.tabela.aci * Math.PI / 180) * Math.sin(TAU * s / ARKA.tabela.periyot) + arka.kick;
      arka.fenerIsik.alpha = 0.42 + 0.08 * Math.sin(TAU * s / 2.9) + 0.03 * Math.sin(TAU * s / 4.7 + 1);
      arka.sis.position.x = 640 + 40 * Math.sin(TAU * s / 14); arka.sis.alpha = 0.675 + 0.125 * Math.sin(TAU * s / 17);
      // the logo hangs from the inn's sign rail: a slow breath (+-1.8 %) and a small bob (+-3 design px), around its centre
      if (logo && logo.b0) {
        const b = logo.b0, f = 1 + 0.018 * Math.sin(TAU * s / 3.6), dy = 3 * (durum.k || 1) * Math.sin(TAU * s / 4.4 + 0.7), w = logo.texture.width * b.s, h = logo.texture.height * b.s;
        logo.scale.set(b.s * f); logo.position.set(b.x - w * (f - 1) / 2, b.y - h * (f - 1) / 2 + dy);
      }
    }, { ambient: true });
  }
  function tabelaSars(guc) { if (!arka) return; arka.kickV += 0.6 * (guc || 1); sesCal('sign_creak', { vol: 0.5 }); }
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
    arka.barikat.visible = !port; arka.sis.position.y = port ? 1180 : 690;
    arka.isik[0].position.set(port ? 260 : 520, -20); arka.isik[1].position.set(port ? 460 : 760, -20);
    arka.bulut[0].by = port ? 120 : 70; arka.bulut[1].by = port ? 240 : 140;
    // the floor band: from just above the bar to the bottom of the screen
    const bk = SO.barKutu, s = durum.k, z0 = bk ? bk.y0 - 70 * s : g.y + g.h * 0.86, z1 = bk ? bk.y0 + 8 * s : g.y + g.h;
    arka.zemin.position.set(g.x - 4, z0); arka.zemin.width = g.w + 8; arka.zemin.height = Math.max(8, z1 - z0);
    arka.zemin.dolu = { y0: z0, y1: z1 };
    const altY = z0 + arka.zemin.height - 0.5; arka.zeminAlt.position.set(g.x - 4, altY); arka.zeminAlt.width = g.w + 8; arka.zeminAlt.height = Math.max(0, g.y + g.h + 8 - altY);
    // in front of the door group: the same calm dark under the bar (the werewolf's body continues below the screen)
    if (bk) { onZemin.visible = true; onZemin.position.set(g.x - 4, bk.y0 - 10 * s); onZemin.width = g.w + 8; onZemin.height = Math.max(8, g.y + g.h + 8 - (bk.y0 - 10 * s)); }
    else onZemin.visible = false;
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
      koz: Ef.yayici('koz', { x: -999, y: -999, oran: 0.5, alan: [60, 30], renk: [0xffd27a, 0xff9a3a], olcek: [0.06, 0.14], katman: K }),
      yasam: Ef.ortam.yasam({ aralik: [3, 5], ilk: 2, olaylar: [{ agirlik: 2, yap: () => logoParilti() }, { agirlik: 1, yap: () => { if (!durum.mesgul) tabelaSars(0.5); } }] }),
      yarasa: (() => { let dur = false; const sonraki = () => { if (dur) return; S.wait(6 + Math.random() * 6, { ambient: true }).then(() => { if (dur) return; yarasaGonder().then(sonraki); }); }; S.wait(2.5, { ambient: true }).then(sonraki); return { dur() { dur = true; } }; })(),
    };
  }
  function logoParilti() {
    if (!logo || !logo.visible) return; const b = logo.getBounds(), p = S.katman.on.toLocal({ x: b.x, y: b.y }), k = S.katman.on.worldTransform.a || 1;
    const m = new (PX().Sprite)(logo.texture); m.anchor.copyFrom(logo.anchor); m.position.copyFrom(logo.position); m.scale.copyFrom(logo.scale); S.katman.on.addChild(m);
    S.Efekt.tarama({ x: p.x, y: p.y, w: b.width / k, h: b.height / k }, { renk: 0xdfeaff, sure: 0.9, aci: 24, alfa: 0.5, katman: S.katman.on, maske: m })
      .then(() => { if (m.parent) m.parent.removeChild(m); m.destroy(); });
  }

  // ---- the door group: the werewolf puppet with the planks, the board, the moon and the frame between its parts
  function kapiKur(tanim) {
    const P = PX();
    grup = new P.Container(); grup.label = 'kapiGrup'; S.katman.sahne.addChild(grup);
    kurt = S.Kukla.olustur(tanim, { tohum: 27 }); kurt.boyut(520, 760); kurt.on('fx', e => fx(e, kurt));
    kurt.view.position.set(NECK[0], NECK[1]); grup.addChild(kurt.view);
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
      etiketYap: (metin, k) => konturSayi(Math.round(k.ch * 0.36)).kur(metin).view, vurguRenk: 0x6ab8ff, karartRenk: 0x161a2a });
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
      const s = Math.min(f.w / 1280, f.h / (KUTU.alt - KUTU.ust));
      grup.scale.set(s); grup.position.set(f.x + f.w / 2 - 640 * s, f.y - KUTU.ust * s);
      const lw = Math.min(256 * s, (grup.x + KAPI.x * s) - f.x - 26 * s);
      L.scale.set(Math.max(40, lw) / L.texture.width); L.position.set(f.x + 16 * s, f.y + 14 * s);
      durum.k = s;
    } else {
      // 9:16: the logo on top in the middle, the door under it a little left of centre (his head needs the right side)
      const lw = Math.min(f.w * 0.6, 400), lh = lw * L.texture.height / L.texture.width, gap = lh * 0.04;
      const s = Math.min(f.w / 830, (f.h - lh - gap) / 650), grupH = lh + gap + 640 * s, y0 = f.y + Math.max(0, f.h - grupH) * 0.45;
      L.scale.set(lw / L.texture.width); L.position.set(f.x + f.w / 2 - lw / 2, y0);
      grup.scale.set(s); grup.position.set(f.x + f.w * 0.012 - KAPI.x * s, y0 + lh + gap);
      durum.k = s;
    }
    L.b0 = { x: L.position.x, y: L.position.y, s: L.scale.x };   // the logo's resting place: the ambient clock breathes it around its centre
    if (onBarikat) onBarikat.visible = port;
    if (SO.hayat) { const h = SO.hayat.koz; h.x = arka ? arka.fener.x : -999; h.y = arka ? arka.fener.y - 80 : -999; }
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
        case 'kiymik': {   // splinters: from a symbol's part, or (the werewolf) from the smashed corner by his neck
          const p = k === kurt ? ef(kurt.view, ...T_(950, 200)) : at(d.part);
          Ef.patlat('tema', p.x, p.y, { adet: d.adet || 6, doku: KIYMIK, olcek: [0.08, 0.16], hiz: [180, 420], yercekimi: 900, renk: [0xffffff, renk] });
          if (k === kurt) sesCal('splinter', { vol: 0.6 }); break; }
        case 'kiymikKol': { const p = ef(kurt.view, ...T_(936, 296)); Ef.patlat('tema', p.x, p.y, { adet: 4, doku: KIYMIK, olcek: [0.06, 0.12], hiz: [120, 260], yercekimi: 900 }); break; }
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
  function hatTutar(l, i) {
    const [c, r] = l.cells[Math.min(l.cells.length - 1, 2)], p = tahta.cellIn(c, r, S.katman.efekt), h = Math.round(hucre() * durum.k * 0.3);
    const t = konturSayi(h, { bicim: v => paraMetni(Math.round(v)) }); t.kur(l.win); t.deger0 = l.win;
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
      etiketSil(); tahta.kazancTemizle(true);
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
      await hooks.bonusStart({ kind: e.kind, spins: e.spins });
      await bonusGecis(true, e);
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
  function spinBitti(hooks, win) {
    if (!st.spinAcik) return; st.spinAcik = false;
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
  async function bonusGecis(ac, e) {
    SO.sayac.gecis++;
    const B = BONUS[e.kind] || BONUS.bell, m = tahtaMerkez();
    if (ac) {
      sesCal('bonus_intro');
      await S.Efekt.gecis.iris({ x: m.x, y: m.y, renk: B.perde, sure: T(0.5), acSure: T(0.6), bekle: 0.35, orta: () => {
        durum.bonus = e.kind; tahta.kazancTemizle(true); etiketSil();
        const P = PX(), g = new P.Container(), hale = spr('fx/glow_silver', 520 * durum.k), a = spr(B.amblem, 300 * durum.k);
        hale.tint = B.renk; hale.blendMode = 'add'; g.addChild(hale, a); g.position.set(m.x, m.y); S.katman.ust.addChild(g);
        S.Efekt.patlat('isilti', m.x, m.y, { adet: 18, alan: [260 * durum.k, 260 * durum.k], renk: [0xffffff, B.renk], katman: S.katman.ust });
        S.tween(0.8, (k, u) => { g.scale.set(0.55 + 0.5 * k); g.alpha = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3; hale.rotation = u * 0.6; }, S.ease.out, { ambient: true }).then(() => { g.parent && g.parent.removeChild(g); g.destroy({ children: true }); });
        muzik(B.muzik); ayKoy(e.moon, false);
        ayOn.taban.view.visible = e.kind === 'unh';
        if (e.kind === 'unh') ayOn.taban.kur(Math.round(E().T.fs.unh.floor / 100) + 'x');
      } });
      S.Efekt.gecis.renk(B.ton[0], { guc: B.ton[1], vinyet: B.ton[2], sure: 0.6 });
      sesCal(B.ses, { delay: 0.1 }); kurt.tepki('bonus'); yarasaSurusu(3); tabelaSars(1.4);
      if (e.moon) { const p = ayEf(); S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 160 * durum.k, renk: B.renk, sure: 0.6 }); }
    } else {
      await S.Efekt.gecis.iris({ x: m.x, y: m.y, renk: 0x0a0c1a, sure: T(0.45), acSure: T(0.55), orta: () => {
        durum.bonus = null; tahta.kazancTemizle(true); yapiskanSil(); etiketSil(); muzik('base'); ayKoy(0, false); ayOn.taban.view.visible = false;
        if (durum.satir !== 5) { tahtaKur(5); } kapiSokuk(false);
      } });
      S.Efekt.renkKatmani().sifirla(0.5);
    }
  }
  // the shell's tier steps (BIG -> MEGA -> EPIC): the werewolf howls again, the moon flares, the sign swings
  function kademe() {
    if (!kutlama) return; kurt.tepki('react_big'); tabelaSars(1.4);
    const p = ayEf(); S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 220 * durum.k, renk: 0xdfeaff, sure: 0.6 }); S.Efekt.patlat('isilti', p.x, p.y, { adet: 18, alan: [200, 200] });
  }
  /* kutla(x, kart): while the shell's card is open, the stage celebrates behind it in proportion to the win:
     the werewolf howls, moonlight rays behind the door, silver bullets rain from the board's foot, bats burst out */
  async function kutla(x, kart) {
    if (!(x >= SO.esikler.big) || st.gec) { await kart; return; }
    SO.sayac.kutlama++;
    const m = tahtaMerkez(), alt = ef(tahtaKap, 0, IZGARA_H / 2 + 20);
    kurt.tepki('react_big'); yarasaSurusu(x >= SO.esikler.epic ? 5 : 3);
    kutlama = { isin: S.Efekt.isinlar(m.x, m.y, { yaricap: 600 * durum.k, renk: 0xcfe0ff, alfa: 0.4, katman: S.katman.arka }),
      cesme: S.Efekt.paraCesmesi(alt.x, alt.y, { kazanc: x, sure: 30, doku: 'sym/c/H1_tip' }) };
    S.Efekt.sarsinti(x >= SO.esikler.epic ? 10 : 5, 0.4, { hedef: grup }); tabelaSars(x >= SO.esikler.epic ? 2.6 : 1.8);
    try { await kart; } finally { kutlaBitir(); }
  }
  function kutlaBitir() { const k = kutlama; kutlama = null; if (!k) return; if (k.cesme && k.cesme.durdur) k.cesme.durdur(); if (k.isin) k.isin.kapat(0.4); }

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
