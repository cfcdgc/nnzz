/* sahne-oyun.js — Banshee Keening (AW42): the stage, built on the shared stage core (game/sahne/, a copy of kits/sahne).
   The board is a ruined chapel window on a cliff above a moonlit turquoise sea: 6 columns of dark stained glass (5-6-6-6-6-5,
   The Last Keen 6-7-7-7-7-6) inside a wide mossy stone arch, the rose window (the bonus multiplier) at the arch's apex.
   The banshee (one kukla puppet, game/assets/maskot.json) floats beside the window in 16:9 and rises behind its arch in 9:16.
   When a banshee lands on the board she screams: her column turns into a walking ghost column (x2) that moves one column left
   after every spin (+1 each step, up to x20); out of the window it flies into the rose window in free spins (The Keen).
     1. SahneOyun.yukle()      Sahne.kur + textures + clip definitions + background + window group + board + rose window
     2. SahneOyun.yerlestir()  fits the window group into the free area the shell reports (16:9 logo top left; 9:16 logo on top)
     3. SahneOyun.oynat()      the event player: one handler per engine event (math/OLAYLAR.md), in the book's order
     4. transitions, bonus intro and total scenes, celebrations
   The stage never touches the bar, the balance or a card: it calls the hooks the shell hands to playRound (ui-core API.md §3).
   It never formats money: SahneOyun.para is set by oyun.js (the shell's formatter, every decimal the RGS pays). */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const PX = () => root.PIXI, E = () => root.Motor;
  const SEMBOLLER = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1', 'W', 'S'];
  const DOLGU = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1'];           // the rushing strip never shows a BONUS or a banshee
  const COLS = 6;
  // the window group, in its own units: the painted frame (1328 x 929 px) drawn 0.85 wide; the opening's columns and the sill
  const CER = { w: 1128.8, h: 929 };
  const TAHTA = { x0: 135.2, cw: 141.8, alt: 772, h: 672 };                      // 6 columns of 141.8; 6 rows of 112 (7 of 96)
  // the underside of the painted arch (group units, measured on board/frame's alpha): the dark glass follows it and every column's
  // top cell stays below it (reels 2 and 5 are the tightest: arch at y 91-93 over their outer edges, their top at y 100)
  const KEMER = [[135, 200], [140, 174], [165, 136], [190, 122], [215, 112], [240, 102], [265, 94], [290, 87], [315, 81], [340, 76], [365, 72], [390, 68], [415, 65],
    [440, 62], [465, 59], [490, 55], [515, 50], [540, 43], [565, 34], [590, 45], [615, 51], [640, 56], [665, 61], [690, 64], [715, 67], [740, 71], [765, 75],
    [790, 79], [815, 85], [840, 92], [865, 100], [890, 108], [915, 117], [940, 128], [965, 142], [985, 177], [987, 200]];
  const DUZEN = [[5, 6, 6, 6, 6, 5], [6, 7, 7, 7, 7, 6]];
  const TAHTA_M = [TAHTA.x0 + 3 * TAHTA.cw, TAHTA.alt - TAHTA.h / 2];
  const GUL = { x: 564.4, y: 4, d: 116 };                                        // the rose window at the arch's apex
  const NECK_LAND = [1300, 245], NECK_PORT = [564.4, -64];                       // where the banshee's neck goes (group units)
  const KUTU_LAND = { sol: 0, sag: 1525, ust: -64, alt: CER.h + 4 }, KUTU_PORT = { sol: 0, sag: CER.w, ust: -318, alt: CER.h + 4 };
  const IZ = { L1: 0x4aa8ff, L2: 0x4ee070, L3: 0xb45cff, L4: 0xff4a4a, L5: 0xffb21e, H4: 0xff8a2a, H3: 0x30f0e0, H2: 0xffd23a, H1: 0xff2a40, W: 0x40f0ff, S: 0xd040ff };
  const BONUS = {   // each bonus: its own light, colour grade and music
    wake: { renk: 0x5ff0ff, perde: 0x04121a, ton: [0x10506a, 0.18, 0.4], muzik: 'bonus', ad: 'bonus/ad_wake' },
    storm: { renk: 0xc070ff, perde: 0x0e0618, ton: [0x40207a, 0.22, 0.46], muzik: 'bonus', ad: 'bonus/ad_storm' },
    lastkeen: { renk: 0xff5a8a, perde: 0x18040c, ton: [0x7a1030, 0.26, 0.52], muzik: 'bonus', ad: 'bonus/ad_lastkeen' },
  };
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));
  const OLAY_SES = {   // engine event -> the sounds its handler plays (checked against the manifests by tools/checks.js kurulum)
    mystery: ['sigh'], roseJump: ['rose_lock', 'rose_mult', 'scream'],
    reveal: ['reel_start', 'reel_stop', 'comb_one', 'comb_two', 'comb_three', 'anticipation', 'scream', 'sym_wild'],
    ways: ['win_small', 'win_mid', 'win_big', 'sym_low', 'sym_bell', 'sym_lantern', 'sym_harp', 'sym_brooch', 'sym_wild'],
    spinWin: ['rose_mult', 'count_end'], walk: ['walk_step', 'rose_whoosh', 'rose_lock', 'sigh'],
    fsTrigger: ['bonus_trigger', 'bonus_intro', 'scream', 'music:bonus'], expand: ['expand', 'scream'], fsSpin: ['fs_spin'],
    retrigger: ['retrigger', 'rose_lock'], overtime: ['rose_lock', 'sigh'], floorTopUp: ['rose_mult'],
    fsEnd: ['bonus_outro', 'music:base', 'scream'], wincap: ['max_win'], finalWin: ['bigwin_big', 'bigwin_mega', 'bigwin_epic', 'count_loop', 'count_end', 'total_card'],
    bosta: ['sigh'],
  };
  const SYM_SES = { L1: 'sym_low', L2: 'sym_low', L3: 'sym_low', L4: 'sym_low', L5: 'sym_low', H4: 'sym_bell', H3: 'sym_lantern', H2: 'sym_harp', H1: 'sym_brooch' };

  const SO = { hazir: false, para: v => String(v), esikler: { big: 20, mega: 50, epic: 200 }, OLAY_SES, NECK: NECK_LAND.slice(),
    sayac: { tur: 0, olay: {}, kutlama: 0, gecis: 0, ciglik: 0, yuruyus: 0, gul: 0, sutun: 0, bostaHal: 0, bonusSay: [], kazanc: 0 }, sesGunluk: {} };
  let Y = null, tahta = null, kukla = null, grup = null, pencere = null, tahtaKap = null, zeminKap = null, sutunKap = null, gulKap = null, cerceve = null, logo = null, bolge = null;
  let rakam = null, arka = null, st = null, kutlama = null, onZemin = null;
  const durum = { bonus: null, turbo: 0, hizli: false, mesgul: false, duzen: 0, port: false, k: 1, muzik: 'base', gul: 1 };
  const sutunlar = new Map();            // column -> { kap, hayalet, rozet, mult } : the walking ghost columns on the board
  const yolEtiket = [];
  const turboMu = () => durum.turbo > 0 || durum.hizli;
  const T = s => (turboMu() ? s * 0.5 : s);
  const ef = (kap, x, y) => S.katman.efekt.toLocal(kap.toGlobal({ x, y }));
  const hucreEf = (c, r) => tahta.cellIn(c, r, S.katman.efekt);
  const gulEf = () => ef(gulKap, 0, 0);
  const tahtaMerkez = () => ef(tahtaKap, 0, 0);
  const satirlar = () => DUZEN[durum.duzen];
  const hucreH = () => TAHTA.h / Math.max(...satirlar());
  const sutunX = c => TAHTA.x0 + (c + 0.5) * TAHTA.cw;                     // a column's middle (group units)
  const sutunUst = c => TAHTA.alt - satirlar()[c] * hucreH();              // a column's top edge (group units)

  // =====================================================================================================================
  // 1. loading and building
  // =====================================================================================================================
  const DOSYALAR = ['bg/far_land', 'bg/far_port', 'bg/ruin_l', 'bg/ruin_r', 'bg/hawthorn', 'bg/cloud_a', 'bg/cloud_b', 'bg/mist',
    'board/frame', 'logo/logo', 'fx/glow_white', 'fx/glow_soft', 'fx/spark', 'fx/ray', 'fx/rose', 'fx/badge', 'fx/keen_column',
    'bonus/ad_wake', 'bonus/ad_storm', 'bonus/ad_lastkeen', 'bonus/ad_freespins',
    'maskot/hair', 'maskot/head', 'maskot/head_scream', 'maskot/dress', 'maskot/shawl', 'maskot/sleeveL', 'maskot/sleeveR', 'maskot/armL', 'maskot/armR',
    'sym/H4_clapper', 'sym/H3_flame', 'sym/S_medallion', 'sym/S_comb'].concat(SEMBOLLER.map(id => 'sym/' + id));

  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: 0x06101a });
    S.saat.setSpeed(HIZ);
    ilerleme(0.1);
    SO.dokular = await S.doku.yukle({ taban: 'assets/art/', dosyalar: DOSYALAR, atlaslar: [] });
    ilerleme(0.55);
    const oku = async yol => { const r = await fetch(yol); if (!r.ok) throw new Error('not found: ' + yol); return r.json(); };
    const [mt, ...defs] = await Promise.all(['assets/maskot.json'].concat(SEMBOLLER.map(id => 'assets/semboller/' + id + '.json')).map(oku));
    SEMBOLLER.forEach((id, i) => S.Sembol.tanimla(id, defs[i]));
    SO.maskotTanim = mt;
    rakam = await rakamAtlasi(o.ui || 'ui/');
    S.Efekt.dokuKoy('para', S.doku.al('sym/H1'));
    ilerleme(0.75);
    arkaKur(); pencereKur(mt); tahtaKur(0); gulKur(); hayatKur();
    S.dinle('fit', diz); diz();
    S.test.kaydet('oyun', () => ({ bonus: durum.bonus, turbo: durum.turbo, mesgul: durum.mesgul, sayac: SO.sayac, maskot: kukla ? kukla.durum : null,
      duzen: durum.duzen, gul: durum.gul, sutun: [...sutunlar.keys()], kutlama: !!kutlama, kutu: kutu(), muzik: durum.muzik, port: durum.port }));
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
  // a way's amount is in thousandths of the bet (math/OLAYLAR.md ways.win): shown in full, never rounded to a cent
  const milliMetni = m => String(SO.paraMilli ? SO.paraMilli(m) : SO.para(m / 10)).replace(/[^0-9.,$€GCS ]/g, '').trim();
  const spr = (key, w, o) => { const s = new (PX().Sprite)(S.doku.al(key)); s.anchor.set((o && o.ax != null) ? o.ax : 0.5, (o && o.ay != null) ? o.ay : 0.5); if (w) s.scale.set(w / s.texture.width); return s; };
  // a number in the painted numerals wrapped in a dark outline (eight dark copies) and a drop shadow, readable on glass or stone
  function konturSayi(yuk, o) {
    const P = PX(), view = new P.Container(), op = Object.assign({ hizala: 0.5 }, o || {});
    const yap = () => sayi(yuk, op);
    const golge = yap(); golge.view.tint = 0x000000; golge.view.alpha = 0.6; golge.view.position.set(yuk * 0.06, yuk * 0.09);
    const kontur = [];
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, k = yap(); k.view.tint = 0x06101a; k.view.position.set(Math.cos(a) * yuk * 0.085, Math.sin(a) * yuk * 0.085); kontur.push(k); }
    const on = yap(), hepsi = [golge, ...kontur, on];
    for (const k of hepsi) view.addChild(k.view);
    const r = { view, get metin() { return on.metin; }, get deger() { return on.deger; },
      kur(v) { for (const k of hepsi) k.kur(v); return r; },
      say(a, b, q) { const q2 = Object.assign({}, q || {}); delete q2.ses; return Promise.all(hepsi.map(k => k.say(a, b, k === on ? q : q2))); } };
    return r;
  }

  /* ---- background: the moonlit cliff and the turquoise sea, big and slow motion, no flicker:
     - the plate drifts slowly (a breathing camera); clouds slide across the sky; two moonbeams sweep from the moon
     - the sea shimmers (two soft light bands sway over the water), a low mist bank drifts over the grass
     - ruins and the hawthorn stand at the sides (the hawthorn's crown sways a little), petals drift
     - the bottom (the bar's strip) is calm and dark (floor band), so the bar sits on a quiet base */
  const ARKA = { kayma: [16, 8], kaymaP: [26, 31] };
  const ZEMIN = { renk: 0x050b12, alfa: 0.84 };
  function arkaKur() {
    const P = PX(), K = S.katman.arka;
    arka = { kap: new P.Container(), plaka: spr('bg/far_land', 1280, { ax: 0, ay: 0 }) };
    arka.kap.label = 'arka'; K.addChild(arka.kap); arka.kap.addChild(arka.plaka);
    arka.isik = [0, 1].map(i => { const b = spr('fx/ray', 200, { ax: 0.5, ay: 0 }); b.blendMode = 'add'; b.tint = 0xfff4d8; b.alpha = 0.16; b.scale.y = 1.6; arka.kap.addChild(b); return b; });
    arka.bulut = [spr('bg/cloud_a', 420), spr('bg/cloud_b', 380), spr('bg/cloud_a', 300), spr('bg/cloud_b', 330)];
    arka.bulut.forEach((b, i) => { b.alpha = [0.8, 0.75, 0.55, 0.6][i]; b.bx = [260, 900, 1400, 620][i]; b.by = [60, 120, 26, 170][i]; b.hiz = [10, 7, 13, 9][i]; arka.kap.addChild(b); });
    arka.deniz = [0, 1].map(i => { const g = spr('fx/glow_soft', 900); g.blendMode = 'add'; g.tint = i ? 0x9ffff0 : 0x60ffe8; g.alpha = 0.12; g.scale.y = g.scale.x * 0.12; arka.kap.addChild(g); return g; });
    arka.harabeL = spr('bg/ruin_l', 300, { ax: 0.5, ay: 1 }); arka.harabeR = spr('bg/ruin_r', 330, { ax: 0.5, ay: 1 });
    arka.agac = spr('bg/hawthorn', 380, { ax: 0.5, ay: 1 });
    arka.sis = spr('bg/mist', 1500); arka.sis.alpha = 0.7;
    arka.sis2 = spr('bg/mist', 1100); arka.sis2.alpha = 0.45;
    arka.kap.addChild(arka.harabeL, arka.harabeR, arka.agac, arka.sis2, arka.sis);
    arka.zemin = new P.Sprite(zeminDoku()); arka.zemin.label = 'zeminKoyu'; arka.zemin.tint = ZEMIN.renk;
    arka.zeminAlt = new P.Sprite(P.Texture.WHITE); arka.zeminAlt.label = 'zeminKoyuAlt'; arka.zeminAlt.tint = ZEMIN.renk; arka.zeminAlt.alpha = ZEMIN.alfa;
    K.addChild(arka.zemin, arka.zeminAlt);
    S.every((dt, t) => {
      if (arka.k === undefined) return; const s = t / 1000, TAU = Math.PI * 2, W = durum.port ? 720 : 1280;
      arka.kap.position.set(arka.x0 + ARKA.kayma[0] * Math.sin(TAU * s / ARKA.kaymaP[0]) * arka.k, arka.y0 + ARKA.kayma[1] * Math.sin(TAU * s / ARKA.kaymaP[1] + 1) * arka.k);
      arka.bulut.forEach(b => { const w = W + 500; b.position.set(((b.bx + b.hiz * s + 250) % w) - 250, b.by + 6 * Math.sin(TAU * s / 19 + b.bx)); });
      arka.isik.forEach((b, i) => { b.rotation = (i ? -0.32 : 0.18) + 0.12 * Math.sin(TAU * s / (11 + i * 2.5) + i * 2); b.alpha = 0.15 + 0.06 * Math.sin(TAU * s / 7 + i); });
      arka.deniz.forEach((g, i) => { g.x = arka.denizX + (i ? -1 : 1) * 70 * Math.sin(TAU * s / (13 + 4 * i)); g.alpha = 0.1 + 0.06 * Math.sin(TAU * s / (5 + 2 * i) + i); });
      arka.agac.rotation = 0.012 * Math.sin(TAU * s / 6.5);
      arka.sis.position.x = arka.sisX + 50 * Math.sin(TAU * s / 15); arka.sis.alpha = 0.62 + 0.12 * Math.sin(TAU * s / 17);
      arka.sis2.position.x = arka.sisX - 60 * Math.sin(TAU * s / 21 + 1); arka.sis2.alpha = 0.4 + 0.1 * Math.sin(TAU * s / 12);
      if (logo && logo.b0) {
        const b = logo.b0, f = 1 + 0.018 * Math.sin(TAU * s / 3.6), dy = 3 * (durum.k || 1) * Math.sin(TAU * s / 4.4 + 0.7), w = logo.texture.width * b.s, h = logo.texture.height * b.s;
        logo.scale.set(b.s * f); logo.position.set(b.x - w * (f - 1) / 2, b.y - h * (f - 1) / 2 + dy);
      }
    }, { ambient: true });
  }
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
    // the moon is top right on the 16:9 plate, top middle on the 9:16 plate: the beams come from it
    arka.isik[0].position.set(port ? 480 : 1150, port ? 150 : 60); arka.isik[1].position.set(port ? 520 : 1190, port ? 150 : 60);
    arka.denizX = W / 2; arka.deniz[0].position.set(W / 2, port ? 820 : 430); arka.deniz[1].position.set(W / 2, port ? 900 : 500);
    arka.harabeL.position.set(port ? 90 : 120, port ? 1150 : 660); arka.harabeR.position.set(port ? 640 : 1180, port ? 1160 : 668);
    arka.agac.position.set(port ? 620 : 70, port ? 1040 : 520); arka.agac.visible = true;
    arka.sisX = W / 2; arka.sis.position.set(W / 2, port ? 1180 : 690); arka.sis2.position.set(W / 2, port ? 1050 : 610);
    arka.bulut[0].by = port ? 120 : 60; arka.bulut[1].by = port ? 230 : 120; arka.bulut[2].by = port ? 40 : 26; arka.bulut[3].by = port ? 320 : 170;
    const bk = SO.barKutu, s = durum.k, z0 = bk ? bk.y0 - 70 * s : g.y + g.h * 0.86, z1 = bk ? bk.y0 + 8 * s : g.y + g.h;
    arka.zemin.position.set(g.x - 4, z0); arka.zemin.width = g.w + 8; arka.zemin.height = Math.max(8, z1 - z0);
    const altY = z0 + arka.zemin.height - 0.5; arka.zeminAlt.position.set(g.x - 4, altY); arka.zeminAlt.width = g.w + 8; arka.zeminAlt.height = Math.max(0, g.y + g.h + 8 - altY);
    if (bk) { onZemin.visible = true; onZemin.position.set(g.x - 4, bk.y0 - 10 * s); onZemin.width = g.w + 8; onZemin.height = Math.max(8, g.y + g.h + 8 - (bk.y0 - 10 * s)); }
    else onZemin.visible = false;
  }
  // ambient life: a glint on the logo now and then, hawthorn petals drifting over the cliff, motes of ghost light round the window
  function hayatKur() {
    const Ef = S.Efekt, K = S.katman.arka;
    SO.hayat = {
      ruh: Ef.yayici('koz', { x: -999, y: -999, oran: 2.2, alan: [600, 80], omur: [3, 5], hiz: [18, 50], renk: [0x9ffff4, 0x60f0ff], olcek: [0.05, 0.12], katman: K }),
      yasam: Ef.ortam.yasam({ aralik: [3, 5], ilk: 2, olaylar: [{ agirlik: 2, yap: () => logoParilti() }] }),
    };
  }
  function hayatYer() {
    if (!SO.hayat || !tahtaKap) return; const m = tahtaMerkez(), p = S.katman.arka.toLocal(S.katman.efekt.toGlobal(m));
    const h = SO.hayat.ruh; h.x = p.x; h.y = p.y + 330 * durum.k;
    // motes of ghost light drifting over the window frame (pillars, arch, sill) and over the ground of the cliff, so that no part
    // of the picture stands still for long (kanit hareket: still blocks outside the bar <= 12 %); rebuilt when the layout changes
    const Ef = S.Efekt, L = S.katman.efekt, A = S.katman.arka, port = durum.port;
    if (cerceve && !cerceve.destroyed) {
      const b = cerceve.getBounds(), a = L.toLocal({ x: b.x, y: b.y }), z = L.toLocal({ x: b.x + b.width, y: b.y + b.height });
      const w = z.x - a.x, hh = z.y - a.y, key = Math.round(w) + 'x' + Math.round(hh);
      if (SO.hayat.cerKey !== key) {
        if (SO.hayat.cer) SO.hayat.cer.yokEt();
        SO.hayat.cer = Ef.yayici('koz', { x: (a.x + z.x) / 2, y: (a.y + z.y) / 2, oran: 4, alan: [w * 1.06, hh], omur: [2.5, 4], hiz: [8, 26], renk: [0x9ffff4, 0xdffcff], olcek: [0.035, 0.08], katman: L });
        SO.hayat.cerKey = key;
      }
    }
    const yk = port ? 'p' : 'l';
    if (SO.hayat.yerKey !== yk) {
      if (SO.hayat.yer) SO.hayat.yer.yokEt();
      SO.hayat.yer = Ef.yayici('koz', { x: port ? 360 : 640, y: port ? 1150 : 610, oran: 3, alan: [port ? 720 : 1280, 200], omur: [3, 5], hiz: [10, 30], renk: [0x9ffff4, 0xc8fff8], olcek: [0.04, 0.09], katman: A });
      SO.hayat.yerKey = yk;
    }
  }
  function logoParilti() {
    if (!logo || !logo.visible) return; const b = logo.getBounds(), p = S.katman.on.toLocal({ x: b.x, y: b.y }), k = S.katman.on.worldTransform.a || 1;
    const m = new (PX().Sprite)(logo.texture); m.anchor.copyFrom(logo.anchor); m.position.copyFrom(logo.position); m.scale.copyFrom(logo.scale); S.katman.on.addChild(m);
    S.Efekt.tarama({ x: p.x, y: p.y, w: b.width / k, h: b.height / k }, { renk: 0xdffcff, sure: 0.9, aci: 24, alfa: 0.5, katman: S.katman.on, maske: m })
      .then(() => { if (m.parent) m.parent.removeChild(m); m.destroy(); });
  }

  // ---- the window group: the dark glass, the board, the ghost columns, the frame, the rose window; the banshee beside or behind
  function pencereKur(tanim) {
    const P = PX();
    grup = new P.Container(); grup.label = 'pencereGrup'; S.katman.sahne.addChild(grup);
    pencere = new P.Container(); pencere.label = 'pencere'; grup.addChild(pencere);
    zeminKap = new P.Graphics(); zeminKap.label = 'cam'; pencere.addChild(zeminKap);
    const camIsik = spr('fx/glow_soft', 900); camIsik.label = 'camIsik'; camIsik.blendMode = 'add'; camIsik.tint = 0x2ad8ff; camIsik.alpha = 0.08; camIsik.position.set(TAHTA_M[0], TAHTA_M[1]); pencere.addChild(camIsik);
    tahtaKap = new P.Container(); tahtaKap.label = 'tahtaKap'; tahtaKap.position.set(TAHTA_M[0], TAHTA_M[1]); pencere.addChild(tahtaKap);
    sutunKap = new P.Container(); sutunKap.label = 'sutunlar'; pencere.addChild(sutunKap);
    cerceve = spr('board/frame', CER.w, { ax: 0, ay: 0 }); cerceve.label = 'cerceve'; cerceve.scale.y = CER.h / cerceve.texture.height; pencere.addChild(cerceve); SO.cerceve = cerceve;
    gulKap = new P.Container(); gulKap.label = 'gul'; gulKap.position.set(GUL.x, GUL.y); pencere.addChild(gulKap);
    kukla = S.Kukla.olustur(tanim, { tohum: 42 }); kukla.boyut(700, 900); kukla.on('fx', e => fx(e, kukla)); kukla.view.label = 'banshee';
    grup.addChild(kukla.view);
    S.every((dt, t) => { const s = t / 1000; camIsik.alpha = 0.07 + 0.04 * Math.sin(Math.PI * 2 * s / 4.2); }, { ambient: true });
    onZemin = new P.Sprite(zeminDoku()); onZemin.label = 'onZemin'; onZemin.tint = ZEMIN.renk; S.katman.on.addChild(onZemin);
  }
  // the dark stained glass behind the board: one panel per column (its own height), lead lines between the columns
  function camCiz() {
    const g = zeminKap; g.clear();
    // one pane of dark glass the shape of the window (tucked 6 units under the arch's stones), then a lighter pane per column
    g.poly(KEMER.map(([x, y]) => [x, y - 6]).flat().concat([987, TAHTA.alt + 6, 135, TAHTA.alt + 6])).fill({ color: 0x08141f, alpha: 1 });
    for (let c = 0; c < COLS; c++) { const x = TAHTA.x0 + c * TAHTA.cw, y = sutunUst(c); g.rect(x + 2, y, TAHTA.cw - 4, TAHTA.alt - y).fill({ color: c % 2 ? 0x0c1b29 : 0x0e2031, alpha: 1 }); }
    for (let c = 1; c < COLS; c++) { const x = TAHTA.x0 + c * TAHTA.cw, y = Math.min(sutunUst(c - 1), sutunUst(c)); g.rect(x - 1.5, y, 3, TAHTA.alt - y).fill({ color: 0x1e3442, alpha: 1 }); }
  }
  // ---- the rose window: the painted rose over the apex, a halo, and its multiplier in the empty middle
  function gulKur() {
    gulKap.hale = spr('fx/glow_soft', GUL.d * 2.6); gulKap.hale.blendMode = 'add'; gulKap.hale.tint = 0xff7ab0; gulKap.hale.alpha = 0.18;
    gulKap.gul = spr('fx/rose', GUL.d);
    gulKap.etiket = konturSayi(38); gulKap.etiket.view.position.set(0, 0);
    gulKap.addChild(gulKap.hale, gulKap.gul, gulKap.etiket.view);
    gulKoy(1, false);
    S.every((dt, t) => { gulKap.hale.alpha = gulKap.haleA * (0.85 + 0.15 * Math.sin(t / 800)); gulKap.gul.rotation = 0.03 * Math.sin(t / 2600); }, { ambient: true });
  }
  function gulKoy(v, anim) {
    const eski = durum.gul; durum.gul = v;
    gulKap.haleA = v > 1 ? Math.min(0.75, 0.25 + 0.1 * Math.log2(v)) : 0.16; gulKap.hale.tint = v >= 50 ? 0xffd0e8 : 0xff7ab0;
    gulKap.etiket.kur('x' + v); gulKap.etiket.view.scale.set(v >= 100 ? 0.78 : 1);
    gulKap.etiket.view.alpha = v > 1 || durum.bonus ? 1 : 0.55;
    if (!anim || eski === v) return;
    SO.sayac.gul++;
    const sc = gulKap.gul.scale.x, e = gulKap.etiket.view, es = e.scale.x, p = gulEf();
    S.tween(T(0.45), (k, u) => { const q = 1 + 0.35 * Math.sin(Math.PI * u); gulKap.gul.scale.set(sc * q); e.scale.set(es * (1 + 0.5 * Math.sin(Math.PI * u))); gulKap.hale.alpha = gulKap.haleA * (1 + 1.6 * Math.sin(Math.PI * u)); }, S.ease.out)
      .then(() => { gulKap.gul.scale.set(sc); e.scale.set(es); });
    S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 110 * durum.k, renk: 0xff8ac0, sure: 0.45 });
    S.Efekt.patlat('isilti', p.x, p.y, { adet: 10, alan: [90 * durum.k, 90 * durum.k], renk: [0xffffff, 0xff9ad0] });
  }

  // ---- the board: Sahne.Tahta with the real symbol actors, 6 columns, no gap (the dark glass is the backing)
  function tahtaKur(duzen, board) {
    if (tahta) { sutunTemizle(); yolEtiketSil(); tahta.view.parent && tahta.view.parent.removeChild(tahta.view); tahta.yokEt ? tahta.yokEt() : tahta.view.destroy({ children: true }); }
    durum.duzen = duzen;
    const R = DUZEN[duzen], h = TAHTA.h / Math.max(...R);
    tahta = S.Tahta.olustur({ cols: COLS, rows: R.slice(), hizala: 'alt', cell: [TAHTA.cw, h], gap: 0, mod: 'makara', dolgu: DOLGU,
      sembolYap: id => { const a = S.Sembol.olustur(id); if (a.on) a.on('fx', e => fx(e, a)); return a; },
      etiketYap: (metin, k) => konturSayi(Math.round(k.ch * 0.34)).kur(metin).view, vurguRenk: 0x40f0ff, karartRenk: 0x9aa6b4,
      zaman: { makara: { beklentiEk: 0.8 } } });
    tahtaKap.addChild(tahta.view);
    tahta.koy(board || ilkTahta(R));
    tahta.dinle('makaraDurdu', m => makaraDurdu(m.c));
    tahta.dinle('beklenti', b => {
      if (!kukla) return;
      if (b.acik) { SO.sayac.anti = (SO.sayac.anti || 0) + 1; kukla.tepki('anticipate'); }
      else { kukla.birak(); }
    });
    camCiz();
  }
  const ILK = [['L5', 'H4', 'L2', 'H2', 'L1', 'H3', 'L3'], ['H1', 'L3', 'L4', 'L2', 'H3', 'L5', 'H4'], ['L2', 'H3', 'L5', 'H4', 'L4', 'S', 'L1'],
    ['H2', 'L1', 'H1', 'L3', 'H2', 'L4', 'L2'], ['L4', 'H4', 'L2', 'H3', 'L1', 'H1', 'L5'], ['H3', 'L5', 'H2', 'L1', 'L3', 'L2', 'H1']];
  const ilkTahta = R => ILK.map((col, c) => col.slice(0, R[c]));

  // =====================================================================================================================
  // 2. layout: the shell reports the free rectangle above the bar
  // =====================================================================================================================
  function diz() {
    Y = S.yerlesim; if (!Y || !grup) return;
    let f = { x: Y.gorunen.x, y: Y.gorunen.y, w: Y.gorunen.w, h: Y.gorunen.h * 0.87 };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - Y.x) / Y.k, y: (bolge.free.y - Y.y) / Y.k, w: bolge.free.w / Y.k, h: bolge.free.h / Y.k };
    const b = bolge && bolge.bar; SO.barKutu = b && b.w > 0 ? { x0: (b.x - Y.x) / Y.k, x1: (b.x + b.w - Y.x) / Y.k, y0: (b.y - Y.y) / Y.k } : null;
    durum.port = Y.layout === 'port' || f.w < f.h * 0.9;
    SO.serbest = f;
    yerlesimUygula();
    arkaCiz(); hayatYer();
    if (S.MANUAL) S.ciz();
  }
  function yerlesimUygula() {
    const f = SO.serbest, port = durum.port;
    const L = logo || (logo = (() => { const l = spr('logo/logo', 0, { ax: 0, ay: 0 }); l.label = 'logo'; S.katman.on.addChild(l); return l; })());
    // 16:9: the banshee floats in front of the window's right side; 9:16: she rises behind the arch (the window covers her body)
    const N = port ? NECK_PORT : NECK_LAND; SO.NECK = N.slice();
    kukla.view.position.set(N[0], N[1]);
    if (port) grup.setChildIndex(kukla.view, 0); else grup.setChildIndex(kukla.view, grup.children.length - 1);
    if (!port) {
      const K = KUTU_LAND, s = Math.min(f.w / (K.sag - K.sol), f.h / (K.alt - K.ust));
      grup.scale.set(s); grup.position.set(f.x + f.w - 8 - K.sag * s, f.y - K.ust * s);
      const lw = Math.max(40, Math.min(f.w * 0.2, grup.x - f.x - 26));
      L.scale.set(lw / L.texture.width); L.position.set(f.x + 14, f.y + 14);
      durum.k = s;
    } else {
      const K = KUTU_PORT, lw = Math.min(f.w * 0.62, 420), lh = lw * L.texture.height / L.texture.width, m = f.w * 0.03, gap = lh * 0.04;
      const s = Math.min(f.w * 0.98 / (K.sag - K.sol), (f.h - m - lh - gap) / (K.alt - K.ust));
      L.scale.set(lw / L.texture.width); L.position.set(f.x + f.w / 2 - lw / 2, f.y + m);
      grup.scale.set(s); grup.position.set(f.x + f.w / 2 - (K.sag + K.sol) / 2 * s, f.y + f.h - K.alt * s);
      durum.k = s;
    }
    L.b0 = { x: L.position.x, y: L.position.y, s: L.scale.x };
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  // the window (its painted frame and the rose on top) in CSS px: tests compare it with the shell's free area (board + frame share of Y)
  function kutu() {
    if (!Y || !grup) return null;
    const s = grup.scale.x * Y.k, x0 = Y.x + grup.x * Y.k, y0 = Y.y + grup.y * Y.k, f = bolge && bolge.free;
    const ust = Math.max(y0 + (GUL.y - GUL.d / 2) * s, f ? f.y : 0), alt = y0 + CER.h * s;
    const bb = o => { const b = o.getBounds(); return { x: Y.x + b.x * Y.k, y: Y.y + b.y * Y.k, w: b.width * Y.k, h: b.height * Y.k }; };
    return { x: x0, y: ust, w: CER.w * s, h: alt - ust, olcek: s, hucre: TAHTA.cw * s, hucreH: hucreH() * s, satir: satirlar().slice(),
      maskot: kukla ? bb(kukla.view) : null, logo: logo ? bb(logo) : null };
  }

  // =====================================================================================================================
  // effect hooks of the clips (symbols and the banshee): one place turns a clip's fx event into particles
  // =====================================================================================================================
  function fx(e, k) {
    const d = e.data || {}, Ef = S.Efekt, at = part => { const p = (part && k.nokta(part)) || { x: 0, y: 0 }; return ef(k.view, p.x, p.y); };
    const renk = d.renk ? parseInt(String(d.renk).replace('#', ''), 16) : 0xffffff, s = durum.k;
    try {
      switch (e.name) {
        case 'isilti': { const p = at(d.part); Ef.patlat('isilti', p.x, p.y, { adet: d.adet || 6, renk: [0xffffff, renk], olcek: [0.25, 0.5] }); break; }
        case 'halka': { const p = at(d.part); Ef.sokHalkasi(p.x, p.y, { yaricap: 46 * s, renk, sure: 0.35 }); break; }
        case 'toz': { const p = at(d.part); Ef.patlat('toz', p.x, p.y + 24 * s, { adet: d.adet || 4, olcek: [0.1, 0.2], renk: [0xc8d8e0, 0x8aa0b0] }); break; }
        case 'kivilcim': { const p = at(d.part); Ef.patlat('kivilcim', p.x, p.y, { adet: d.adet || 8, olcek: [0.25, 0.5], hiz: [140, 340], renk: [0xffffff, renk] }); break; }
        case 'nota': { const p = at(d.part); Ef.patlat('isilti', p.x, p.y - 20 * s, { adet: d.adet || 4, renk: [0xfff4c0, 0xffd23a], olcek: [0.3, 0.55], hiz: [40, 110], yercekimi: -120 }); break; }
        case 'ciglik': { if (k !== kukla) break; const p = at('head'); SO.sayac.ciglik++;
          Ef.sokHalkasi(p.x, p.y, { yaricap: 160 * s, renk: 0x60f8ff, sure: 0.5 }); Ef.sokHalkasi(p.x, p.y, { yaricap: 260 * s, renk: 0x40e0ff, sure: 0.7 });
          Ef.patlat('isilti', p.x, p.y, { adet: 10, alan: [140 * s, 100 * s], renk: [0xffffff, 0x80ffff] }); break; }
        default: break;
      }
    } catch (x) { console.error(x); }
  }

  // =====================================================================================================================
  // sound: every name passes here (clips, the board and the handlers) on its way to the shared engine
  // =====================================================================================================================
  let antiAcik = false, sonSlamStop = -1, bigTier = 0, sayimT = 0, sayimAcik = false, sonCiglik = -1;
  function sesCal(ad, op) {
    SO.sesGunluk[ad] = (SO.sesGunluk[ad] || 0) + 1;
    const Ses = root.Ses; if (!Ses) return null;
    // a start more than 0.12 s ahead is held by a timer, not queued in the audio graph (ses-cakisma: nothing queued > 150 ms ahead)
    if (op && op.delay > 0.12) { const o = Object.assign({}, op); delete o.delay; root.setTimeout(() => { try { Ses.cal(ad, o); } catch (e) {} }, op.delay * 1000); return null; }
    try { return Ses.cal(ad, op); } catch (e) { return null; }
  }
  function antiKapat(sure) { if (antiAcik && root.Ses) root.Ses.dur('anticipation', sure === undefined ? 0.08 : sure); else if (root.Ses) root.Ses.dur('anticipation', 0.08); antiAcik = false; }
  // two screams never sound at once (the second one waits 0.15 s and takes another take)
  function ciglikSesi(op) { const t = S.saat.game; if (t - sonCiglik < 150) return sesCal('scream', Object.assign({ delay: 0.15 }, op)); sonCiglik = t; return sesCal('scream', op); }
  function sesKoprusu(ad, op) {
    op = op || {};
    switch (ad) {
      case 'spin_start': return;                                  // the bar plays ui_spin; the stage plays reel_start itself
      case 'reel_stop': {
        if (op.slam) { const t = S.saat.game; if (t - sonSlamStop < 200) return; sonSlamStop = t; }
        // each stop is faded out after 0.3 s: reels stop ~150 ms apart, so at most three stops ring together (ses-cakisma)
        const h = sesCal('reel_stop', { pan: ((op.reel || 0) - 2.5) * 0.16, semis: [0, 1, -1, 2, -2, 1][op.reel || 0] * 0.5 });
        if (h && h.take > 0 && h.stop) root.setTimeout(() => { try { h.stop(0.04); } catch (e) {} }, 300);
        return h;
      }
      case 'anticipation': if (!antiAcik) { antiAcik = true; SO.sesGunluk.anticipation = (SO.sesGunluk.anticipation || 0) + 1; if (root.Ses) root.Ses.dongu('anticipation'); } return;
      case 'anticipation_end': return;                            // the loop runs on across the slowed reels; reveal/slam/skip close it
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
      case 'bonusKart': return sesCal('bonus_intro');
      case 'toplamKart': return sesCal('total_card');
      case 'mystery': return null;                                   // no Mystery card in this game
      default: return sesCal(ad, op);
    }
  }
  function sayimBitir() { clearTimeout(sayimT); if (root.Ses && sayimAcik) { root.Ses.dur('count_loop', 0.1); sesCal('count_end'); } sayimAcik = false; }

  // a reel has stopped: its BONUS (the silver comb) rings a step higher; a banshee landing in it is shown after the spin
  function makaraDurdu(c) {
    if (!st || !st.hedef) return; const col = st.hedef[c]; if (!col) return;
    if (col.includes('S')) {
      st.bonusN = (st.bonusN || 0) + 1; const n = st.bonusN;
      sesCal(['comb_one', 'comb_two', 'comb_three'][Math.min(3, n) - 1], n > 3 ? { semis: (n - 3) * 2 } : undefined);
    }
  }

  // =====================================================================================================================
  // 3. the ghost columns (The Keen): a landed banshee's scream turns its column into a walking wild with a multiplier
  // =====================================================================================================================
  function sutunYap(c, mult) {
    const P = PX(), kap = new P.Container(); kap.label = 'hayalet' + c;
    const H = satirlar()[c] * hucreH(), top = sutunUst(c);
    const isik = spr('fx/glow_soft', TAHTA.cw * 2); isik.blendMode = 'add'; isik.tint = 0x30e8ff; isik.alpha = 0.35; isik.scale.y = isik.scale.x * H / TAHTA.cw * 0.55;
    const hayalet = spr('fx/keen_column', 0); hayalet.scale.set(TAHTA.cw * 1.02 / hayalet.texture.width, H * 1.0 / hayalet.texture.height); hayalet.alpha = 0.9;
    const rozet = new P.Container(), rz = spr('fx/badge', TAHTA.cw * 0.62), et = konturSayi(TAHTA.cw * 0.26); rozet.addChild(rz, et.view);
    rozet.position.set(0, -H / 2 + TAHTA.cw * 0.3); et.kur('x' + mult);
    kap.addChild(isik, hayalet, rozet); kap.position.set(sutunX(c), top + H / 2);
    sutunKap.addChild(kap);
    const o = { c, kap, hayalet, isik, rozet, et, mult, H };
    o.dur = S.every((dt, t) => { if (kap.destroyed) return; const s = t / 1000; hayalet.alpha = 0.82 + 0.1 * Math.sin(s * 2.6 + c); isik.alpha = 0.3 + 0.12 * Math.sin(s * 1.9 + c); hayalet.skew.x = 0.02 * Math.sin(s * 1.3 + c); }, { ambient: true });
    return o;
  }
  function sutunSil(o) { if (!o) return; try { o.dur && o.dur(); } catch (e) {} if (o.kap.parent) o.kap.parent.removeChild(o.kap); o.kap.destroy({ children: true }); }
  function yapiskanSutun(c, on) {
    const n = satirlar()[c];
    for (let r = 0; r < n; r++) { try { if (on) tahta.yapistir(c, r, 'W', { giris: false }); else tahta.yapiskanKaldir(c, r); } catch (e) {} }
  }
  function sutunTemizle() { for (const o of sutunlar.values()) { sutunSil(o); try { yapiskanSutun(o.c, false); } catch (e) {} } sutunlar.clear(); if (tahta && tahta.yapiskanTemizle) tahta.yapiskanTemizle(); }
  // the ghost columns exactly as the book says (no animation): after a skip, a rebuild, a bonus entry
  function sutunEsitle(walkers) {
    const ist = new Map((walkers || []).map(w => [w.c, w]));
    for (const [c, o] of [...sutunlar]) if (!ist.has(c)) { sutunSil(o); yapiskanSutun(c, false); sutunlar.delete(c); }
    for (const [c, w] of ist) { const o = sutunlar.get(c); if (o) { o.mult = w.mult; o.et.kur('x' + w.mult); } else { sutunlar.set(c, sutunYap(c, w.mult)); yapiskanSutun(c, true); } }
  }
  // a banshee lands at (c, r) and screams: the ghost rises out of her cell and fills the column, x2 badge
  async function ciglik(l, i) {
    SO.sayac.sutun++;
    const o = sutunYap(l.c, l.mult); sutunlar.set(l.c, o);
    const hy = o.hayalet, sy = hy.scale.y, rY = sutunUst(l.c) + (l.r + 0.5) * hucreH() - (o.kap.y);
    hy.pivot.y = 0; o.isik.alpha = 0; o.rozet.alpha = 0;
    if (i === 0) { kukla.tepki('scream'); }
    ciglikSesi({ delay: i ? 0.15 : 0 });
    const p = hucreEf(l.c, l.r); S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 70 * durum.k, renk: 0x60f8ff, sure: 0.4 });
    S.Efekt.patlat('isilti', p.x, p.y, { adet: 10, alan: [60 * durum.k, 60 * durum.k], renk: [0xffffff, 0x80ffff] });
    await S.tween(T(0.42), (k) => { hy.scale.y = sy * (0.08 + 0.92 * k); hy.y = rY * (1 - k); hy.alpha = 0.4 + 0.5 * k; o.isik.alpha = 0.35 * k; }, S.ease.out);
    hy.scale.y = sy; hy.y = 0;
    yapiskanSutun(l.c, true);
    o.rozet.alpha = 1; const rs = o.rozet.scale.x;
    await S.tween(T(0.24), (k, u) => o.rozet.scale.set(rs * (1 + 0.6 * Math.sin(Math.PI * u))), S.ease.out);
  }
  // one walk step: the column glides to its new place (+1), bounces at the edge, or leaves the window (into the rose in free spins)
  async function adim(sp) {
    const o = sutunlar.get(sp.from); if (!o) return;
    sutunlar.delete(sp.from); yapiskanSutun(sp.from, false);
    sesCal('walk_step', { semis: Math.min(12, sp.mult - 2) });
    if (sp.to === null || sp.to === undefined) {
      const x0 = o.kap.x, x1 = x0 + (sp.dir < 0 ? -1 : 1) * TAHTA.cw * 1.2;
      await S.tween(T(0.38), k => { o.kap.x = x0 + (x1 - x0) * k; o.kap.alpha = 1 - k; }, S.ease.in);
      const p0 = ef(sutunKap, x0, o.kap.y - o.H / 2 + 40);
      sutunSil(o);
      if (sp.rose > 0) {   // free spins: its multiplier flies into the rose window
        SO.sayac.gul++; kukla.tepki('absorb'); sesCal('rose_whoosh');
        const q = gulEf(), et = konturSayi(Math.round(44 * durum.k)); et.kur('x' + sp.mult); et.view.position.set(p0.x, p0.y); S.katman.efekt.addChild(et.view);
        const iz = S.Efekt.iz({ renk: 0x80ffff, kalinlik: 16 * durum.k, uzunluk: 0.25 });
        await S.tween(T(0.5), (k, u) => { const x = p0.x + (q.x - p0.x) * k, y = p0.y + (q.y - p0.y) * k - Math.sin(Math.PI * k) * 80 * durum.k; et.view.position.set(x, y); iz.takip(x, y); et.view.scale.set(1 - 0.4 * k); }, S.ease.inOut);
        iz.bitir(); et.view.parent && et.view.parent.removeChild(et.view); et.view.destroy({ children: true });
        sesCal('rose_lock'); gulKoy(sp.rose, true);
      }
      return;
    }
    const x0 = o.kap.x, x1 = sutunX(sp.to), H1 = satirlar()[sp.to] * hucreH(), y1 = sutunUst(sp.to) + H1 / 2, y0 = o.kap.y, sy0 = o.hayalet.scale.y, sy1 = H1 / o.hayalet.texture.height;
    await S.tween(T(0.42), (k, u) => { o.kap.x = x0 + (x1 - x0) * k; o.kap.y = y0 + (y1 - y0) * k; o.hayalet.scale.y = sy0 + (sy1 - sy0) * k; o.hayalet.skew.x = -0.18 * Math.sin(Math.PI * u) * Math.sign(x1 - x0 || 1); }, S.ease.inOut);
    o.hayalet.skew.x = 0; o.c = sp.to; o.H = H1; o.mult = sp.mult; o.et.kur('x' + sp.mult);
    o.rozet.y = -H1 / 2 + TAHTA.cw * 0.3;
    sutunlar.set(sp.to, o); yapiskanSutun(sp.to, true);
    const rs = o.rozet.scale.x; S.tween(T(0.26), (k, u) => o.rozet.scale.set(rs * (1 + 0.5 * Math.sin(Math.PI * u))), S.ease.out);
    if (sp.bounced) { const p = ef(sutunKap, x1, y1); S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 80 * durum.k, renk: 0x80ffff, sure: 0.35 }); }
  }
  function yolEtiketSil() { for (const h of yolEtiket.splice(0)) { h.view.parent && h.view.parent.removeChild(h.view); h.view.destroy({ children: true }); } }

  // =====================================================================================================================
  // 4. the event player (math/OLAYLAR.md)
  // =====================================================================================================================
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  const bonusSayisi = ids => ids.filter(Boolean).reduce((n, col) => n + col.filter(x => x === 'S').length, 0);
  // tension only from what has stopped on screen: with 2 BONUS showing the reels still turning slow down (OLAYLAR.md bonusCols)
  const BEKLENTI = { kosul: gorunen => bonusSayisi(gorunen) >= 2, tut: id => id === 'S' };
  // the cells of a ways win: the winning symbol or a banshee in each of the first n columns
  const yolHucre = (board, w) => { const h = []; for (let c = 0; c < w.n; c++) board[c].forEach((id, r) => { if (id === w.sym || id === 'W') h.push([c, r]); }); return h; };
  const WIN_SES = x => (x >= 10 ? 'win_big' : x >= 2 ? 'win_mid' : 'win_small');

  const OLAY = {
    // Mystery Omen (first event of a Mystery round): NO card (hooks.mystery is never called) and the stage never looks at e.kind.
    // The buy spin tells the result: reels 1 and 2 always show a BONUS, so reels 3-6 slow down under tension; 3 / 4 / 5 BONUS start
    // Wake / Storm of Wails / The Last Keen and the kit's bonus card names it.
    async mystery() {
      st.mystery = true; SO.sayac.mystery = (SO.sayac.mystery || 0) + 1;
      kukla.tepki('react_small'); sesCal('sigh', { delay: 0.1, vol: 0.7 });
      const p = gulEf(); S.Efekt.hale(p.x, p.y, { yaricap: 120 * durum.k, renk: 0xc070ff, nabiz: 1.4, sure: 1.2 });
      await S.wait(T(0.35));
    },
    // One Scream: the rose window jumps to its level before the spin; it multiplies every win of the round
    async roseJump(e) {
      kukla.tepki('react_big'); ciglikSesi(); sesCal('rose_lock', { delay: 0.2 });
      await S.wait(T(0.25)); gulKoy(e.rose, true); sesCal('rose_mult', { delay: 0.05 });
      await S.wait(T(0.5));
    },
    // a spin: the reels run to the engine's board; BONUS rings as it lands; landed banshees scream after the stop
    async reveal(e, sonraki, hooks) {
      const free = e.gameType === 'freegame';
      if (!free && !e.respin) hooks.spinStart({ first: st.ilk, free: false });
      st.ilk = false; st.son = e; st.tahta = e.board; st.bonusN = 0; st.spinAcik = true; st.kazandi = false;
      S.saat.slam(false); st.slam = false;
      hatSondurDur(); yolEtiketSil(); tahta.kazancTemizle(true);
      const duz = e.rows && e.rows[1] === 7 ? 1 : 0; if (duz !== durum.duzen) tahtaKur(duz, e.board);
      if (e.rose && e.rose !== durum.gul) gulKoy(e.rose, false);
      // walkers that came here by walking are already on the board; those that land now are shown after the stop
      const inen = new Set((e.landed || []).map(l => l.c));
      sutunEsitle((e.walkers || []).filter(w => !inen.has(w.c)));
      if (kukla.durum === 'idle') kukla.tepki('spin');
      sesCal(e.respin ? 'fs_spin' : 'reel_start', { vol: 0.8 });
      // a landing banshee arrives in ONE cell (her scream fills the column afterwards): the column shows fillers around her
      const gos = e.board.map(col => col.slice());
      for (const l of e.landed || []) gos[l.c] = gos[l.c].map((id, r) => (r === l.r ? 'W' : DOLGU[(l.c * 3 + r * 5 + (st.tur || 0)) % 5]));
      st.hedef = gos;
      const bek = durum.turbo === 2 || e.respin ? null : BEKLENTI;
      await tahta.don(gos, { turbo: turboMu(), beklenti: bek });
      antiKapat(0.08);
      kukla.birak(); SO.sayac.bonusSay.push(st.bonusN);
      if ((e.landed || []).length) {
        for (let i = 0; i < e.landed.length; i++) await ciglik(e.landed[i], i);
        try { await tahta.degistirCok(e.landed.flatMap(l => e.board[l.c].map((id, r) => ({ c: l.c, r, id: 'W' })).filter(q => q.r !== l.r)), { anim: async () => {} }); } catch (x) {}
      }
      if (st.mystery && !free && (e.bonus || []).length < 3 && kukla.durum === 'idle') { kukla.tepki('sad'); sesCal('sigh', { vol: 0.6 }); }
      if (!sonraki || sonraki.type !== 'ways') spinBitti(hooks, 0);
    },
    // the spin's winning ways: they light up (column by column frames), their win clips play, amounts appear
    async ways(e, sonraki, hooks) {
      const sw = sonraki && sonraki.type === 'spinWin' ? sonraki : null, x = (sw ? sw.win : e.milli / 10) / 100;
      sesCal(WIN_SES(x), { tier: x >= 10 ? 3 : x >= 2 ? 2 : 1 }); SO.sayac.kazanc++;
      const b = st.tahta, wins = e.wins.slice().sort((a, c) => c.win - a.win);
      const specs = wins.map(w => ({ hucreler: yolHucre(b, w), tur: 'yol', renk: IZ[w.sym] || 0xffd24a }));
      const en = wins[0]; if (en && SYM_SES[en.sym]) sesCal(SYM_SES[en.sym], { delay: 0.12, vol: 0.85 });
      if (wins.some(w => w.mult > 1)) { sesCal('sym_wild', { delay: 0.2, vol: 0.8 }); for (const o of sutunlar.values()) { const rs = o.rozet.scale.x; S.tween(T(0.34), (k, u) => o.rozet.scale.set(rs * (1 + 0.45 * Math.sin(Math.PI * u))), S.ease.out); } }
      if (x >= 5 && kukla.durum === 'idle') kukla.tepki('react_small');
      const isik = tahta.kazanc(specs, { turbo: turboMu() });
      // the amount of each of the (at most 4) best wins on its last column's first winning cell
      wins.slice(0, 4).forEach((w, i) => { const h = yolHucre(b, w).filter(q => q[0] === w.n - 1), q = h[Math.min(i, h.length - 1)] || [w.n - 1, 0];
        const p = hucreEf(q[0], q[1]), t = konturSayi(Math.round(hucreH() * durum.k * 0.3), { bicim: v => milliMetni(v) }); t.kur(w.win); t.deger0 = w.win;
        t.view.position.set(p.x, p.y + hucreH() * durum.k * 0.28 * (i % 2 ? -1 : 1)); S.katman.efekt.addChild(t.view); yolEtiket.push(t);
        const v = t.view; v.scale.set(0.3); S.wait(T(0.12 * i)).then(() => S.tween(T(0.22), k => v.scale.set(0.3 + 0.7 * k), S.ease.out)); });
      st.kazandi = true;
      await isik;
    },
    // the spin's total: the rose window multiplies it (its "xN" flies to the board and the amounts count up), the bar's WIN runs up
    async spinWin(e, sonraki, hooks) {
      if (e.rose > 1 && e.milli > 0) {
        SO.sayac.carpan = (SO.sayac.carpan || 0) + 1;
        sesCal('rose_mult', { tier: e.rose >= 25 ? 3 : e.rose >= 5 ? 2 : 1 });
        const p = gulEf(), s = durum.k;
        S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 140 * s, renk: 0xff8ac0, sure: 0.5 });
        if (e.rose >= 10) S.Efekt.isinlar(p.x, p.y, { yaricap: 300 * s, renk: 0xffc0e0, alfa: 0.4, sure: T(1.2) });
        const big = konturSayi(Math.round(52 * s)); big.kur('x' + e.rose); big.view.position.set(p.x, p.y); S.katman.efekt.addChild(big.view);
        const hedef = tahtaMerkez();
        await S.tween(T(0.42), (k, u) => { big.view.position.set(p.x + (hedef.x - p.x) * k, p.y + (hedef.y - p.y) * k); big.view.scale.set(0.6 + 0.8 * Math.sin(Math.PI * Math.min(1, u * 1.4)) + 0.4 * k); }, S.ease.inOut);
        S.tween(T(0.3), k => { big.view.alpha = 1 - k; big.view.scale.set(1 + 0.4 * k); }).then(() => { big.view.parent && big.view.parent.removeChild(big.view); big.view.destroy({ children: true }); });
        await Promise.all(yolEtiket.map(t => t.say(t.deger0, t.deger0 * e.rose, { sure: T(0.5) })));
      }
      st.toplam += e.paid; st.kazandi = true; hooks.win({ total: st.toplam });
      await S.wait(T(0.42));
      spinBitti(hooks, e.paid);
    },
    // The Keen: the ghost columns walk one column (her arm sweeps toward the board); out of the window they feed the rose
    async walk(e) {
      SO.sayac.yuruyus++;
      hatSondurDur(); yolEtiketSil(); tahta.kazancTemizle(true);
      if (kukla.durum === 'idle' || kukla.durum === 'spin') kukla.tepki('walk');
      const steps = e.steps.slice().sort((a, b) => (a.dir < 0 ? a.from - b.from : b.from - a.from));
      await Promise.all(steps.map((sp, i) => S.wait(T(0.08 * i)).then(() => adim(sp))));
      sutunEsitle(e.walkers);
      if (e.rose && e.rose !== durum.gul) gulKoy(e.rose, true);
      await S.wait(T(0.12));
    },
    // BONUS that start a bonus: they blaze, the banshee keens, then the game's own intro scene (bonusStart plays it)
    async fsTrigger(e, sonraki, hooks) {
      st.bonus = e.kind; st.tabanKazanc = st.toplam;
      if (root.Ses && root.Ses.isit) root.Ses.isit(['bonus_trigger', 'bonus_intro', 'bonus_outro', 'scream', 'music:bonus']);
      sesCal('bonus_trigger');
      kukla.tepki('bonus');
      if (e.bonus && e.bonus.length) await tahta.kazanc({ hucreler: e.bonus, tur: 'kume', renk: 0xd040ff, izYap: () => null }, { turbo: turboMu() });
      st.fsOlay = e; st.girisBitti = false;
      await hooks.bonusStart({ kind: e.kind, spins: e.spins });
      if (!st.girisBitti) await bonusGecis(true, e);
    },
    // The Last Keen: the arch opens, one more cell in every column (86,436 ways)
    async expand(e) {
      SO.sayac.kemer = (SO.sayac.kemer || 0) + 1;
      kukla.tepki('expand'); sesCal('expand');
      const m = tahtaMerkez(), s = durum.k;
      S.Efekt.sarsinti(6 * s, 0.5, { hedef: grup });
      await S.wait(T(0.5));
      await S.Efekt.gecis.parlama({ renk: 0xff7ab0, orta: () => { tahtaKur(1); } });
      S.Efekt.patlat('toz', m.x, m.y + 330 * s, { adet: 16, alan: [520 * s, 30 * s] });
      ciglikSesi({ delay: 0.1, vol: 0.8 });
    },
    fsSpin(e, sonraki, hooks) { hooks.fsSpin({ left: e.left }); hooks.spinStart({ first: false, free: true }); sesCal('fs_spin'); if (e.rose && e.rose !== durum.gul) gulKoy(e.rose, false); },
    async retrigger(e, sonraki, hooks) {
      if (e.add > 0) { sesCal('retrigger'); hooks.retrigger({ added: e.add, left: e.left }); }
      kukla.tepki('react_small');
      const b = st.son && st.son.bonus; if (b && b.length) await tahta.kazanc({ hucreler: b, tur: 'kume', renk: 0xd040ff, izYap: () => null }, { turbo: turboMu() });
      if (e.rose !== durum.gul) { sesCal('rose_lock', { delay: 0.1 }); gulKoy(e.rose, true); }
    },
    // The Last Keen under its floor: one more spin (the floor is written in the rules)
    async overtime(e, sonraki, hooks) {
      SO.sayac.uzatma = (SO.sayac.uzatma || 0) + 1;
      sesCal('rose_lock'); sesCal('sigh', { delay: 0.3, vol: 0.7 }); kukla.tepki('react_big');
      hooks.retrigger({ added: 1, left: 1 });
      const p = gulEf(); S.Efekt.hale(p.x, p.y, { yaricap: 150 * durum.k, renk: 0xff4080, nabiz: 2, sure: 1 });
      await S.wait(T(0.6));
    },
    floorTopUp(e, sonraki, hooks) { st.toplam += e.add; hooks.win({ total: st.toplam }); sesCal('rose_mult'); },
    wincap(e, sonraki, hooks) { st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); S.Efekt.sarsinti(12 * durum.k, 0.5, { hedef: grup }); sesCal('max_win'); },
    async fsEnd(e, sonraki, hooks) {
      if (st.gec) { S.saat.skip(false); tahta.kazancTemizle(true); if (st.tahta) tahta.koy(st.tahta); }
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
      if (!durum.bonus && sutunlar.size) sutunEsitle([]);
    },
  };
  /* win frames fade after the spin: they hold a moment (1.1 s; 0.5 s in turbo / autoplay), then the trails, the amounts and the
     dimming fade together over 0.4 s. A new spin, a walk or the bonus look cancels the fade and clears at once. */
  let hatGen = 0;
  function hatSondurDur() { hatGen++; const iz = tahta && tahta.view.children.find(c => c.label === 'iz'); if (iz) iz.alpha = 1; }
  function hatSondur() {
    const gen = ++hatGen, hizliMi = turboMu() || !!(st && st.ctx && st.ctx.auto), bekle = hizliMi ? 0.5 : 1.1, sure = hizliMi ? 0.3 : 0.4;
    SO.sayac.hatSonme = (SO.sayac.hatSonme || 0) + 1;
    S.wait(bekle, { ambient: true }).then(() => {
      if (gen !== hatGen || !tahta) return;
      const iz = tahta.view.children.find(c => c.label === 'iz'), ets = yolEtiket.slice();
      tahta.kazancTemizle(false);
      return S.tween(sure, k => { if (gen !== hatGen) return; if (iz) iz.alpha = 1 - k; for (const t of ets) if (!t.view.destroyed) t.view.alpha = 1 - k; }, S.ease.sine, { ambient: true })
        .then(() => { if (gen !== hatGen) return; if (iz) iz.alpha = 1; for (const t of ets) { const i = yolEtiket.indexOf(t); if (i >= 0) yolEtiket.splice(i, 1); t.view.parent && t.view.parent.removeChild(t.view); t.view.destroy({ children: true }); } });
    });
  }
  function spinBitti(hooks, win) {
    if (!st.spinAcik) return; st.spinAcik = false;
    if (st.kazandi) hatSondur();
    const free = st.son && st.son.gameType === 'freegame';
    if (!st.kazandi) { hooks.spinEnd({ win: 0, total: st.toplam }); if (!free && Math.random() < 0.15 && kukla.durum === 'idle') kukla.tepki('sad'); }
    else hooks.spinEnd({ win, total: st.toplam });
    if (st.slam) S.saat.slam(false);
  }

  /* oynat(round, hooks, ctx): plays one round's events in order. round.events is the engine's book. */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [];
    st = { toplam: 0, ilk: true, bonus: null, tavan: false, gec: false, slam: false, kartli: false, tabanKazanc: 0, son: null, tahta: null, ctx: ctx || {}, spinAcik: false, kazandi: false, mystery: false, tur: SO.sayac.tur };
    durum.mesgul = true; SO.sayac.tur++; SO.sayac.bonusSay = []; S.saat.skip(false); S.saat.slam(false);
    if (!durum.bonus && durum.gul !== 1) gulKoy(1, false);
    try {
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i];
        // a skipped bonus is NOT played faster: what is left is only added up (the board, the columns and the rose follow), then the total
        if (st.gec && st.bonus && e.type !== 'fsEnd') {
          if (e.type === 'spinWin') st.toplam += e.paid;
          else if (e.type === 'floorTopUp') st.toplam += e.add;
          else if (e.type === 'wincap') { st.tavan = true; st.toplam = e.win; }
          else if (e.type === 'reveal') { st.tahta = e.board; st.son = e; const duz = e.rows && e.rows[1] === 7 ? 1 : 0; if (duz !== durum.duzen) tahtaKur(duz, e.board); sutunEsitle(e.walkers); if (e.rose) gulKoy(e.rose, false); }
          else if (e.type === 'walk') { sutunEsitle(e.walkers); if (e.rose) gulKoy(e.rose, false); }
          else if (e.type === 'retrigger') gulKoy(e.rose, false);
          else if (e.type === 'expand') tahtaKur(1);
          continue;
        }
        const h = OLAY[e.type]; say(e.type);
        if (h) await h(e, ev[i + 1], hooks); else console.warn('sahne-oyun: no handler for event "' + e.type + '"');
      }
    } finally {
      durum.mesgul = false; S.saat.skip(false); S.saat.slam(false); if (kutlama) kutlaBitir(); sayimBitir();
      antiKapat(0.1);
    }
  }

  // =====================================================================================================================
  // 5. transitions and celebrations
  // =====================================================================================================================
  function muzik(ad) { durum.muzik = ad; SO.sesGunluk['music:' + ad] = (SO.sesGunluk['music:' + ad] || 0) + 1; if (root.Ses && root.Ses.muzik) root.Ses.muzik(ad); }
  // the bonus look of the board (state, music, rose, empty window), set while something covers the screen
  function bonusGorunum(e) {
    SO.sayac.gecis++;
    const B = BONUS[e.kind] || BONUS.wake;
    durum.bonus = e.kind; tahta.kazancTemizle(true); yolEtiketSil(); hatSondurDur(); sutunEsitle([]);
    muzik(B.muzik); gulKoy(e.rose || 1, false);
    if ((e.rows && e.rows[1] === 7) !== (durum.duzen === 1)) tahtaKur(e.rows && e.rows[1] === 7 ? 1 : 0);
  }
  async function bonusGecis(ac, e) {
    const B = BONUS[e.kind] || BONUS.wake, m = tahtaMerkez();
    if (ac) {
      sesCal('bonus_intro');
      await S.Efekt.gecis.iris({ x: m.x, y: m.y, renk: B.perde, sure: T(0.5), acSure: T(0.6), bekle: 0.35, orta: () => bonusGorunum(e) });
      S.Efekt.gecis.renk(B.ton[0], { guc: B.ton[1], vinyet: B.ton[2], sure: 0.6 });
      kukla.tepki('bonus'); ciglikSesi({ delay: 0.1, vol: 0.8 });
    } else {
      SO.sayac.gecis++;
      await S.Efekt.gecis.iris({ x: m.x, y: m.y, renk: 0x06101a, sure: T(0.45), acSure: T(0.55), orta: () => {
        durum.bonus = null; hatSondurDur(); tahta.kazancTemizle(true); sutunEsitle([]); yolEtiketSil(); muzik('base'); gulKoy(1, false);
        if (durum.duzen !== 0) tahtaKur(0);
      } });
      S.Efekt.renkKatmani().sifirla(0.5);
    }
  }

  // =====================================================================================================================
  // 6. bonus intro scenes (oyun.bonusGiris): one full-screen moment per bonus, each with its own light and name.
  //      wake      Wake: dusk over the sea turns to moonlight; three ghost columns rise out of the mist one by one. Cyan.
  //      storm     Storm of Wails: violet storm clouds race, lightning flashes twice, ghost columns sweep across. Violet.
  //      lastkeen  The Last Keen: the rose window swells huge in the sky, rays open, the banshee's long keen. Rose-red.
  //    The painted name (bonus/ad_*), the count in the kit's painted numerals, the painted "FREE SPINS" (bonus/ad_freespins).
  //    Everything is a function of the scene time t: a tap jumps t to the end (ctx.atla), ctx.hizli starts there.
  // =====================================================================================================================
  const GIRIS = {
    wake: { sure: 2.3, ad: 1.5, sayi: 1.8, isik: 0x7ff6ff },
    storm: { sure: 2.3, ad: 1.45, sayi: 1.75, isik: 0xd090ff },
    lastkeen: { sure: 2.5, ad: 1.6, sayi: 1.9, isik: 0xff7ab0 },
  };
  const GIRIS_YER = {
    land: { ad: [0.36, 0.2, 0.46], sira: [0.36, 0.42, 0.12], kukla: [0.78, 0.6] },
    port: { ad: [0.5, 0.1, 0.86], sira: [0.5, 0.21, 0.07], kukla: [0.5, 0.42] },
  };
  let giris = null;
  const sinir = (v, a, b) => Math.max(a, Math.min(b, v)), adimT = (t, a, d) => sinir((t - a) / d, 0, 1);
  const lerpRenk = (a, b, k) => { const c = (x, s) => (x >> s) & 255, m = s => Math.round(c(a, s) + (c(b, s) - c(a, s)) * k) << s; return m(16) | m(8) | m(0); };
  // a second banshee for the scene (the same puppet): neck at (x, y), scale f
  function girisKukla(kap, x, y, f) { const k = S.Kukla.olustur(SO.maskotTanim, { tohum: 51 }); k.boyut(700 * f, 900 * f); k.view.position.set(x, y); kap.addChild(k.view); return k; }
  function girisKur(kind, mod) {
    const P = PX(), G = GIRIS[kind] || GIRIS.wake, B = BONUS[kind] || BONUS.wake, v = Y.gorunen, port = v.h > v.w * 1.05, yer = (mod && mod.yer) || GIRIS_YER[port ? 'port' : 'land'];
    const kok = new P.Container(); kok.label = 'giris'; S.katman.ust.addChild(kok);
    const zemin = new P.Sprite(P.Texture.WHITE); zemin.tint = 0x04080c; zemin.position.set(v.x - 4, v.y - 4); zemin.width = v.w + 8; zemin.height = v.h + 8; kok.addChild(zemin);
    const cam = new P.Container(); kok.addChild(cam);
    const fo = { x: v.x + v.w / 2, y: v.y + v.h * 0.45 }; cam.pivot.set(fo.x, fo.y); cam.position.set(fo.x, fo.y);
    const W = port ? 720 : 1280, H = port ? 1280 : 720, sc = Math.max(v.w / W, v.h / H), pl = new P.Container(); cam.addChild(pl); pl.scale.set(sc);
    pl.position.set(v.x + v.w / 2 - W / 2 * sc, v.y + v.h / 2 - H / 2 * sc);
    const bg = spr(port ? 'bg/far_port' : 'bg/far_land', W, { ax: 0, ay: 0 }); pl.addChild(bg);
    const fxK = new P.Container(); fxK.label = 'girisFx';
    const flas = new P.Sprite(P.Texture.WHITE); flas.position.set(v.x - 4, v.y - 4); flas.width = v.w + 8; flas.height = v.h + 8; flas.alpha = 0; flas.blendMode = 'add';
    const g = { kind, G, B, kok, cam, pl, sc, v, port, W, H, fxK, flas, bg, t: 0, h: 0, son: G.sure, olaylar: [], kukla: null, temiz: [], sayiBitti: false, atlandi: false, toplam: mod || null };
    const m = Math.min(v.w, v.h) * 0.03, bar = SO.barKutu ? SO.barKutu.y0 : v.y + v.h;
    let ip = null;
    try { const el = document.querySelector('[data-ui="' + ((mod && mod.ipucu) || 'bonusintro-hint') + '"]'), r = el && el.getBoundingClientRect(); if (r && r.width > 4) ip = { x0: (r.left - Y.x) / Y.k, x1: (r.right - Y.x) / Y.k, y0: (r.top - Y.y) / Y.k }; } catch (e) {}
    if (!ip) ip = { x0: v.x + v.w * 0.3, x1: v.x + v.w * 0.7, y0: bar - Math.min(v.w, v.h) * 0.1 };
    const BT = mod && mod.bant;
    const altSinir = (cx, w2) => Math.min((cx - w2 < ip.x1 + m && cx + w2 > ip.x0 - m ? ip.y0 : bar) - m * 0.5, BT && cx - w2 < BT.x1 && cx + w2 > BT.x0 ? BT.y0 - m * 0.5 : 1e9);
    const adK = new P.Container(), ad = spr(B.ad, Math.min(yer.ad[2] * v.w, v.w - 2 * m)); adK.addChild(ad);
    const aw = ad.width, ah = ad.height, ax = sinir(v.x + yer.ad[0] * v.w, v.x + m + aw / 2, v.x + v.w - m - aw / 2), ay = sinir(v.y + yer.ad[1] * v.h, v.y + m + ah / 2, altSinir(ax, aw / 2) - ah / 2);
    adK.position.set(ax, ay); g.adKutu = { x0: ax - aw / 2, x1: ax + aw / 2, y0: ay - ah / 2, y1: ay + ah / 2 };
    const ys = yer.sira || [0.5, 0.5, 0.1];
    const dh = ys[2] * v.h, sayiV = konturSayi(dh, { hizala: 1 });
    const fs = spr('bonus/ad_freespins', 0, { ax: 0, ay: 0.5 }); fs.scale.set(dh * 0.62 / fs.texture.height);
    const sira = new P.Container(); sira.addChild(sayiV.view, fs);
    adK.label = 'girisAd'; sira.label = 'girisSira'; g.ad = adK; g.sayi = sayiV; g.sira = sira; g.fs = fs; g.dh = dh;
    g.siraDiz = () => { const w = sayiV.view.width, fw = fs.width, ara = dh * 0.14, top = w + ara + fw; sayiV.view.position.set(-top / 2 + w, -dh * 0.5); fs.position.set(-top / 2 + w + ara, 0); };
    sayiV.kur(String(SO._girisSpins || 0)); g.siraDiz();
    { const lb = sira.getLocalBounds(), rw = Math.max(lb.width, sayiV.view.width + dh * 0.14 + fs.width), k = Math.min(1, (v.w - 2 * m) / (rw * 1.12)), w2 = rw * k * 1.12 / 2;
      const yu = Math.max(0, -lb.y) * k * 1.12, ya = Math.max(0, lb.y + lb.height) * k * 1.12;
      sira.scale.set(k); g.siraK = k;
      const ust = Math.abs(v.x + ys[0] * v.w - ax) < (aw / 2 + w2) ? ay + ah / 2 + yu + m * 0.2 : -1e9;
      const sx = sinir(v.x + ys[0] * v.w, v.x + m + w2, v.x + v.w - m - w2);
      sira.position.set(sx, sinir(Math.max(v.y + ys[1] * v.h, ust), v.y + m + yu, altSinir(sx, w2) - ya)); }
    g.adMax = Math.max(1, Math.min(1.75, (ax - v.x - m / 2) / (aw / 2), (v.x + v.w - m / 2 - ax) / (aw / 2), (ay - v.y - m / 2) / (ah / 2), (v.y + v.h - m / 2 - ay) / (ah / 2)));
    // the banshee: whole figure inside the window, her dress ending above the bar
    const kf = Math.min(1.0, (bar - m - v.y - m) / 900 * 0.95) * (port ? 0.85 : 1), kx = sinir(v.x + yer.kukla[0] * v.w, v.x + m + 300 * kf, v.x + v.w - m - 300 * kf);
    const k = girisKukla(cam, kx, Math.max(v.y + m + 300 * kf, bar - m - 640 * kf), kf); g.kukla = k; g.kuklaF = kf;
    GIRIS_KUR[kind](g, P);
    cam.addChild(fxK);
    const bk = SO.barKutu;
    if (bk) {
      const z0 = bk.y0 - 90 * durum.k, z1 = bk.y0 + 8 * durum.k;
      const zg = new P.Sprite(zeminDoku()); zg.label = 'girisZemin'; zg.tint = ZEMIN.renk; zg.position.set(v.x - 4, z0); zg.width = v.w + 8; zg.height = Math.max(8, z1 - z0);
      const za = new P.Sprite(P.Texture.WHITE); za.tint = ZEMIN.renk; za.alpha = ZEMIN.alfa; za.position.set(v.x - 4, z1 - 0.5); za.width = v.w + 8; za.height = Math.max(0, v.y + v.h + 8 - z1 + 0.5);
      kok.addChild(zg, za);
    }
    if (mod) kok.addChild(adK, flas); else kok.addChild(adK, sira, flas);
    return g;
  }
  const plakaIsik = (g, t, bas, son) => { g.bg.tint = lerpRenk(bas, son, S.ease.out(adimT(t, 0, 0.9))); };
  // ghost columns for the scenes (keen_column sprites drifting up out of the mist)
  function girisHayalet(g, x, w, renk) { const h = spr('fx/keen_column', w); h.anchor.set(0.5, 1); h.blendMode = 'add'; h.tint = renk; h.alpha = 0; h.position.set(x, g.H + 40); g.pl.addChild(h); return h; }
  const GIRIS_KUR = {
    wake(g) {
      const xs = g.port ? [140, 360, 580] : [260, 560, 860], hs = xs.map((x, i) => girisHayalet(g, x, g.port ? 120 : 150, 0x9ffff4)), cik = [0.3, 0.62, 0.94];
      const hale = spr('fx/glow_soft', g.port ? 700 : 1000); hale.blendMode = 'add'; hale.tint = 0x60f0ff; hale.alpha = 0; hale.position.set(g.W / 2, g.H * 0.55); g.pl.addChildAt(hale, 1);
      g.ciz = (t, h) => {
        plakaIsik(g, t, 0x3a4a5a, 0xffffff);
        hs.forEach((q, i) => { const u = S.ease.out(adimT(t, cik[i], 0.7)); q.alpha = 0.85 * u * (t >= g.son ? 0.9 + 0.1 * Math.sin(h * 2 + i) : 1); q.y = g.H + 40 - (g.H * 0.42) * u; q.scale.y = q.scale.x * (0.6 + 0.4 * u); });
        hale.alpha = 0.3 * S.ease.out(adimT(t, 0.2, 1.2)) + (t >= g.son ? 0.05 * Math.sin(h * 1.6) : 0);
      };
      g.olaylar.push([0.1, () => g.kukla.tepki('anticipate')]);
      cik.forEach((a, i) => g.olaylar.push([a + 0.2, () => { sesCal('walk_step', { semis: i * 3, vol: 0.8 }); const p = { x: g.pl.x + xs[i] * g.sc, y: g.pl.y + g.H * 0.6 * g.sc }; S.Efekt.patlat('isilti', p.x, p.y, { adet: 8, alan: [120 * g.sc, 200 * g.sc], renk: [0xffffff, 0x9ffff4], katman: g.fxK }); }]));
      g.olaylar.push([1.05, () => { g.kukla.tepki('bonus'); ciglikSesi({ vol: 0.9 }); }]);
    },
    storm(g) {
      const xs = g.port ? [120, 600] : [180, 1100], hs = xs.map(x => girisHayalet(g, x, g.port ? 130 : 160, 0xe0a8ff));
      const sim = [0.55, 1.15];
      g.ciz = (t, h) => {
        plakaIsik(g, t, 0x342a4a, 0xf0e4ff);
        hs.forEach((q, i) => { const u = S.ease.inOut(adimT(t, 0.2 + 0.25 * i, 1.4)); q.alpha = 0.8 * Math.min(1, u * 3); q.y = g.H * 0.86; q.x = xs[i] + (i ? -1 : 1) * (g.port ? 180 : 330) * u; });
        let f = 0; for (const a of sim) if (t >= a) f += Math.exp(-(t - a) * 9); g.flas.tint = 0xe8d8ff; g.flas.alpha = Math.min(0.8, f * 0.75);
      };
      g.olaylar.push([0.1, () => g.kukla.tepki('anticipate')]);
      sim.forEach((a, i) => g.olaylar.push([a, () => { S.Efekt.sarsinti((5 + 4 * i) * g.sc, 0.3, { hedef: g.cam }); if (i === 1) { g.kukla.tepki('bonus'); ciglikSesi(); } else sesCal('walk_step', { semis: 5 }); }]));
    },
    lastkeen(g) {
      const mx = g.W / 2, my = g.port ? 330 : 210, d = g.port ? 300 : 260;
      const hale = spr('fx/glow_soft', d * 3.4); hale.blendMode = 'add'; hale.tint = 0xff7ab0; hale.alpha = 0; hale.position.set(mx, my); g.pl.addChild(hale);
      const gul = spr('fx/rose', d); gul.label = 'girisGul'; gul.position.set(mx, my + 120); gul.alpha = 0; g.pl.addChild(gul);
      g.ciz = (t, h) => {
        plakaIsik(g, t, 0x4a3040, 0xffe8f0);
        const u = S.ease.out(adimT(t, 0.05, 1.05));
        gul.position.set(mx, my + 120 * (1 - u)); gul.alpha = Math.min(1, u * 1.6); gul.scale.set(d / gul.texture.width * (0.8 + 0.2 * u)); gul.rotation = 0.4 * (1 - u) + (t >= g.son ? 0.02 * Math.sin(h) : 0);
        const p = t >= 1.0 ? Math.exp(-(t - 1.0) * 2.2) : 0;
        hale.alpha = 0.6 * u + 0.35 * p + (t >= g.son ? 0.06 * Math.sin(h * 1.6) : 0);
      };
      g.olaylar.push([0.15, () => g.kukla.tepki('anticipate')]);
      g.olaylar.push([1.0, () => {
        const m = { x: g.pl.x + mx * g.sc, y: g.pl.y + my * g.sc };
        g.temiz.push(S.Efekt.isinlar(m.x, m.y, { yaricap: d * 2.2 * g.sc, renk: 0xffc0dc, alfa: 0.42, adet: 14, donus: 0.08, katman: g.fxK }));
        S.Efekt.sokHalkasi(m.x, m.y, { yaricap: d * 1.1 * g.sc, renk: 0xff9ac8, sure: 0.6, katman: g.fxK });
        g.kukla.tepki('bonus'); ciglikSesi(); sesCal('rose_lock', { delay: 0.1 });
      }]);
    },
  };
  function girisCiz(g, t, olayli) {
    const t0 = g.t; g.t = t;
    g.ciz(t, g.h);
    g.cam.scale.set(1 + 0.06 * S.ease.sine(adimT(t, 0, g.son)));
    const a = adimT(t, g.G.ad, 0.26);
    g.ad.alpha = Math.min(1, a * 3); g.ad.scale.set(1 + (g.adMax - 1) * (1 - S.ease.back(a)));
    const b = adimT(t, g.G.sayi, 0.22);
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
    if (g.kukla) { try { g.kukla.yokEt(); } catch (e) {} }
    if (g.kok.parent) g.kok.parent.removeChild(g.kok);
    g.kok.destroy({ children: true });
    if (giris === g) giris = null;
  }
  SO.giris = function (ctx) {
    ctx = ctx || {};
    if (giris) girisSil(giris);
    SO.sayac.giris = (SO.sayac.giris || 0) + 1;
    const kind = GIRIS[ctx.kind] ? ctx.kind : 'wake', n = ctx.spins | 0;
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
  SO.girisBitti = async function (o) {
    o = o || {};
    const g = giris, e = st && st.fsOlay;
    if (e && !st.girisBitti) {
      st.girisBitti = true; bonusGorunum(e);
      const B = BONUS[e.kind] || BONUS.wake;
      S.Efekt.gecis.renk(B.ton[0], { guc: B.ton[1], vinyet: B.ton[2], sure: o.hizli ? 0 : 0.6 });
    }
    if (!g) return;
    if (o.hizli) { girisSil(g); return; }
    const c0 = g.cam.scale.x;
    await S.tween(0.6, k => { if (g.kok.destroyed) return; g.kok.alpha = 1 - k; g.cam.scale.set(c0 + 0.12 * k); g.ad.scale.set(1 + (Math.min(1.25, g.adMax) - 1) * k); }, S.ease.quadIn);
    girisSil(g);
    if (e) { kukla.tepki('bonus'); const p = gulEf(), B = BONUS[e.kind] || BONUS.wake; S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 160 * durum.k, renk: B.renk, sure: 0.6 }); }
  };
  SO.girisDurum = () => giris ? { kind: giris.kind, t: giris.t, son: giris.son, sayiBitti: giris.sayiBitti, atlandi: giris.atlandi } : null;
  SO.girisAdim = t => { if (giris) { if (t >= giris.son) { giris.atlandi = true; } girisCiz(giris, Math.min(giris.son, t), false); } };

  // ---- 7. the bonus total scene (oyun.sayimSahnesi): the intro plate at its held frame, the banshee keening beside it, the bonus's
  //      painted name as the title; the KIT writes the amount on the line we give it (ctx.yer)
  const TOPLAM_YER = { land: { ad: [0.5, 0.13, 0.4], sira: [0.5, 0.5, 0.1], kukla: [0.86, 0.6], yer: 0.58 }, port: { ad: [0.5, 0.07, 0.8], sira: [0.5, 0.5, 0.07], kukla: [0.5, 0.42], yer: 0.42 } };
  let toplam = null;
  function toplamBant(ctx, L) {
    const m = Math.min(Y.gorunen.w, Y.gorunen.h) * 0.03, css = u => (u - Y.y) / Y.k;
    let kat = null, pan = null, tut = null, ip = null;
    try { kat = document.querySelector('[data-ui="bonustotal"]'); pan = kat && kat.querySelector('[data-ui="bonustotal-panel"]'); tut = kat && kat.querySelector('[data-ui="bonustotal-amount"]'); ip = kat && kat.querySelector('[data-ui="bonustotal-hint"]'); } catch (e) {}
    const R = kat && kat.getBoundingClientRect().height > 10 ? kat.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight };
    const fs = tut ? parseFloat(getComputedStyle(tut).fontSize) || 48 : 48;
    let ph = pan ? pan.getBoundingClientRect().height : 0; if (!(ph > fs)) ph = fs * 1.75;
    if (ctx.capped && pan && !(kat.classList.contains('is-max'))) ph += fs * 0.95;
    ph += fs * 0.3;
    let yazi = ''; try { yazi = String(SO.para(Math.round((ctx.carpan || 0) * 100))); } catch (e) {}
    const tw = Math.max(9, yazi.length, ctx.capped ? 8 : 0) * fs * 0.62 + fs * 0.6;
    let yc = R.top + L.yer * R.height;
    const ipTop = ip && ip.getBoundingClientRect().height > 2 ? ip.getBoundingClientRect().top : R.top + R.height * 0.9, bar = SO.barKutu ? Y.y + SO.barKutu.y0 * Y.k : R.top + R.height;
    yc = Math.min(yc, Math.min(ipTop, bar) - m * Y.k - ph / 2);
    const y = sinir((yc - R.top) / R.height, 0.15, 0.9);
    try { if (ctx.yer) ctx.yer(y); } catch (e) {}
    yc = R.top + y * R.height;
    const cx = R.left + R.width / 2;
    return { x0: (cx - tw / 2 - Y.x) / Y.k, x1: (cx + tw / 2 - Y.x) / Y.k, y0: css(yc - ph / 2), y1: css(yc + ph / 2), y };
  }
  SO.sayimSahnesi = function (tur, ctx) {
    ctx = ctx || {};
    if (tur !== 'bonustotal') return Promise.resolve();
    if (toplam) { girisSil(toplam); toplam = null; }
    SO.sayac.toplam = (SO.sayac.toplam || 0) + 1;
    const kind = GIRIS[ctx.kind] ? ctx.kind : 'wake', v0 = Y.gorunen, port = v0.h > v0.w * 1.05, L = TOPLAM_YER[port ? 'port' : 'land'];
    const bant = toplamBant(ctx, L);
    const g = toplam = girisKur(kind, { yer: L, bant, ipucu: 'bonustotal-hint' });
    g.kok.label = 'toplam'; g.ctx = ctx; g.t = g.son; g.sayiBitti = true; g.atlandi = true; g.bant = bant;
    // the banshee stays off the kit's amount line: smaller until her box clears it
    const k = g.kukla; for (let i = 0; i < 12; i++) { const b = k.view.getBounds(), q = { x0: b.x, x1: b.x + b.width, y1: b.y + b.height }; if (!(q.x1 > bant.x0 && q.x0 < bant.x1 && b.y < bant.y1)) break; g.kuklaF *= 0.9; k.boyut(700 * g.kuklaF, 900 * g.kuklaF); k.view.x = Math.min(k.view.x + 20, v0.x + v0.w - 300 * g.kuklaF); }
    const GIR = ctx.otomatik ? 0.7 : 1.2, AD = GIR * 0.25;
    let u = ctx.hizli ? GIR : 0, h = 0, coz;
    const p = new Promise(r => { coz = r; });
    g.u = () => u; g.GIR = GIR;
    const ciz = () => {
      g.ciz(g.son, h);
      g.kok.alpha = S.ease.out(adimT(u, 0, 0.35));
      g.cam.scale.set(1.06 + 0.08 * (1 - S.ease.out(adimT(u, 0, GIR))));
      const b = adimT(u, AD, 0.3); g.ad.alpha = Math.min(1, b * 3); g.ad.scale.set(1 + (g.adMax - 1) * (1 - S.ease.back(b)));
    };
    const olay = (u0, u1) => {
      const ge = a => a > u0 && a <= u1;
      if (ge(0.12)) { k.tepki('bonus'); ciglikSesi({ delay: 0.05, vol: 0.7 }); }
      if (ge(AD + 0.26)) { const q = g.ad.position; S.Efekt.sokHalkasi(q.x, q.y, { yaricap: g.ad.width * 0.6, renk: g.G.isik, sure: 0.5, katman: g.kok }); }
      if (ctx.capped && ge(0.4)) { const b = k.view.getBounds(); g.temiz.push(S.Efekt.isinlar(b.x + b.width / 2, b.y + b.height * 0.3, { yaricap: 420, renk: 0xffd8f0, alfa: 0.4, adet: 14, donus: 0.08, katman: g.fxK })); sesCal('max_win'); }
    };
    if (ctx.sayim) ctx.sayim((tutar, bitti) => { if (!bitti || g.kok.destroyed || toplam !== g) return; k.tepki('react_big'); sesCal('sigh', { delay: 0.05, vol: 0.6 }); });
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
  SO.toplamDurum = () => toplam ? { kind: toplam.kind, u: toplam.u(), gir: toplam.GIR, bant: toplam.bant } : null;

  // the shell's tier steps (BIG -> MEGA -> EPIC): the banshee keens again, the rose flares
  function kademe() {
    if (!kutlama) return; kukla.tepki('react_big');
    const p = gulEf(); S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 220 * durum.k, renk: 0xffc0dc, sure: 0.6 }); S.Efekt.patlat('isilti', p.x, p.y, { adet: 18, alan: [200, 200] });
  }
  /* kutla(x, kart): while the shell's card is open, the stage celebrates behind it in proportion to the win:
     the banshee keens, moonlight rays behind the window, silver brooches rain from the window's foot */
  async function kutla(x, kart) {
    if (!(x >= SO.esikler.big)) { await kart; return; }
    if (st.gec) { await kart; return; }
    SO.sayac.kutlama++;
    const m = tahtaMerkez(), alt = ef(pencere, TAHTA_M[0], TAHTA.alt + 20);
    kukla.tepki('react_big');
    kutlama = { isin: S.Efekt.isinlar(m.x, m.y, { yaricap: 600 * durum.k, renk: 0xc8fff8, alfa: 0.4, katman: S.katman.arka }),
      cesme: S.Efekt.paraCesmesi(alt.x, alt.y, { kazanc: x, sure: 30, doku: 'sym/H1' }) };
    S.Efekt.sarsinti(x >= SO.esikler.epic ? 10 : 5, 0.4, { hedef: grup });
    try { await kart; } finally { kutlaBitir(); }
  }
  function kutlaBitir() { const k = kutlama; kutlama = null; if (!k) return; if (k.cesme && k.cesme.durdur) k.cesme.durdur(); if (k.isin) k.isin.kapat(0.4); }

  // idle behaviours: every 6-10 s of calm (no round, base state, no bonus) one of the banshee's little acts; a sigh now and then
  const BOSTA = [['toss', 3], ['beckon', 3], ['react_small', 1], ['sad', 1]];
  let bostaKurulu = false;
  function bostaKur() {
    if (bostaKurulu) return; bostaKurulu = true;
    const sec = () => { const top = BOSTA.reduce((a, b) => a + b[1], 0); let r = Math.random() * top; for (const [ad, w] of BOSTA) { r -= w; if (r <= 0) return ad; } return 'toss'; };
    let son = null;
    const dongu = () => S.wait(6 + Math.random() * 4, { ambient: true }).then(() => {
      if (kukla && !durum.mesgul && !durum.bonus && kukla.durum === 'idle') { let ad = sec(); if (ad === son) ad = sec(); son = ad; if (kukla.rig.clips[ad] || (kukla.rig.states && kukla.rig.states[ad])) kukla.tepki(ad); else kukla.oyna(ad); SO.sayac.bostaHal++; if (ad === 'sad') sesCal('sigh', { vol: 0.45 }); }
      dongu();
    });
    dongu();
  }

  // ---- what the shell tells the stage ----
  function slam() { if (!st || st.slam) return; st.slam = true; antiKapat(0.08); tahta.slam(); S.saat.slam(true); }
  function skip() { if (!st || !st.bonus) return; st.gec = true; antiKapat(0.08); tahta.slam(); S.saat.skip(true); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; tahta.turbo = turboMu(); S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 1.8 : durum.turbo === 1 ? 1.25 : 1)); }
  function bosta(d) { if (kukla && d === 'bosta' && kukla.durum !== 'idle' && !durum.mesgul) kukla.birak(); }
  // no ambience bed (a steady hiss under everything is a review fault): the night's sounds are single events
  function basla() { if (root.Ses && root.Ses.ortam) root.Ses.ortam(null); }

  SO.zeminGoster = v => { if (arka && arka.zemin) arka.zemin.visible = arka.zeminAlt.visible = !!v; };
  Object.assign(SO, { yukle, yerlestir, oynat, slam, skip, hiz, bosta, basla, kutu, OLAY, SEMBOLLER, sesKoprusu, kabukSesi, gulKoy, tahtaKur, sutunEsitle });
  Object.defineProperties(SO, { tahta: { get: () => tahta }, maskot: { get: () => kukla }, durum: { get: () => durum }, grup: { get: () => grup } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
