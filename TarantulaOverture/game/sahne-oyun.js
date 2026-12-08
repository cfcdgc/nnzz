/* sahne-oyun.js — Tarantula Overture (AW44): the stage, built on the shared stage core (game/sahne/, a copy of kits/sahne).
   An abandoned opera house; the board is the stage behind a gold proscenium, a silk web strung across it (7 x 6 cells, the
   threads between the cells, 30 knots where the threads cross). The Spider Queen sits on the arch: one kukla puppet
   (game/assets/maskot.json). Her abdomen and the four legs that grip the pillars are BEHIND the frame; the near legs, collar,
   head, arms and bodice in FRONT of it; the backdrop, the board, the silk glow and the dew drops are put between her parts
   (Kukla.araya). The Queen's Drop (the bonus multiplier) hangs on her corset (slot "pendant").
     1. SahneOyun.yukle()      Sahne.kur + textures + clip definitions + background + the proscenium group + web + drops
     2. SahneOyun.yerlestir()  fits the group into the free area the shell reports (16:9 logo top left; 9:16 logo on top)
     3. SahneOyun.oynat()      the event player: one handler per engine event (math/OLAYLAR.md), in the book's order
     4. the Queen's pluck (the signature event), silk paths, drops joining, the Queen's Drop collecting and growing
     5. transitions, the bonus intro scene (oyun.bonusGiris), the bonus total scene (oyun.sayimSahnesi), big wins
   The stage never touches the bar, the balance or a card: it calls the hooks the shell hands to playRound (ui-core API.md §3).
   It never formats money: SahneOyun.para is set by oyun.js (the shell's formatter, every decimal the RGS pays). */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const PX = () => root.PIXI, E = () => root.Motor;
  const SEMBOLLER = ['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1', 'W', 'S'];
  const DOLGU = ['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1'];     // the rushing strip never shows a COCOON or a WILD
  const COLS = 7, ROWS = 6, C = 76;
  const ORIGIN = [640, 314];                                                        // the puppet's origin in the group (maskot.json origin)
  const GRID = { x: 374, y: 154, w: 532, h: 456 }, TAHTA_M = [640, 382];
  const FRAME = { x: 300, y: 42, w: 680, h: 586 }, BACKDROP = { x: 368, y: 148, w: 544, h: 468 }, OPENING = { x: 368, y: 148, w: 544, h: 468 };
  const PENDANT = [640, 112];
  const V = (x, y) => [x - ORIGIN[0], y - ORIGIN[1]];                              // group point -> puppet view space
  const IZ = { L1: 0x5ab4ff, L2: 0xffa040, L3: 0xc070ff, L4: 0xff5050, L5: 0xffd050, H5: 0xfff0b0, H4: 0xff3050, H3: 0x60ff80, H2: 0xff50c8, H1: 0xffe090 };
  const BONUS = {   // each act: its own light, colour grade and music
    aria:   { renk: 0xffb8d8, ton: [0x9a5a7a, 0.14, 0.34], muzik: 'bonus' },
    duet:   { renk: 0xc890ff, ton: [0x5a2a8a, 0.18, 0.4], muzik: 'bonus' },
    finale: { renk: 0xff4a5a, ton: [0x8a1a2a, 0.22, 0.46], muzik: 'bonus' },
    black:  { renk: 0xa070ff, ton: [0x24103a, 0.3, 0.56], muzik: 'bonus' },
    hidden: { renk: 0xffd870, ton: [0xffe6b0, 0.06, 0.22], muzik: 'hidden' },
  };
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));
  const OLAY_SES = {   // engine event -> the sounds its handler plays (checked against the manifests by tools/checks.js kurulum)
    mystery: ['queen_laugh'], reveal: ['reel_start', 'reel_stop', 'cocoon_land_1', 'cocoon_land_2', 'cocoon_land_3', 'wild_land', 'anticipation', 'pluck', 'drop_land', 'queen_sigh'],
    paths: ['path_glow', 'drop_join', 'win_small', 'win_mid', 'win_big', 'count_tick', 'sym_low', 'sym_glasses', 'sym_rose', 'sym_vial', 'sym_mask', 'sym_chandelier', 'sym_wild', 'sym_cocoon'],
    collect: ['collect_fly', 'queen_tick'], spinWin: ['count_tick'], grow: ['grow'],
    fsTrigger: ['bonus_trigger', 'cocoon_burst', 'queen_inhale', 'bonus_intro', 'curtain_swish', 'diva_high_note', 'playbill_drop', 'music:bonus', 'music:hidden'],
    fsSpin: ['fs_spin'], retrigger: ['retrigger'], overtime: ['encore'], floorTopUp: ['queen_tick'],
    fsEnd: ['bonus_outro', 'fs_end_applause', 'music:base'], wincap: ['max_win'], finalWin: ['bigwin_big', 'bigwin_mega', 'bigwin_epic', 'count_loop', 'count_end'],
    bosta: ['pluck'],
  };

  const SO = { hazir: false, para: v => String(v), esikler: { big: 20, mega: 50, epic: 200 }, OLAY_SES, C, ORIGIN,
    sayac: { tur: 0, olay: {}, kutlama: 0, gecis: 0, pluck: 0, pluckBosta: 0, yol: 0, damla: 0, toplama: 0, buyume: 0, bostaHal: 0, kaybet: 0, ilkPluckMs: null }, sesGunluk: {} };
  let Y = null, tahta = null, kralice = null, grup = null, tahtaKap = null, izKap = null, damlaKap = null, ipKap = null, cerceve = null, logo = null, bolge = null;
  let rakam = null, arka = null, st = null, kutlama = null, sayacK = null, ag = null, onZemin = null;
  const durum = { bonus: null, turbo: 0, hizli: false, mesgul: false, port: false, k: 1, muzik: 'base', kralice: 0, kayip: 0 };
  const damlalar = new Map(), etiketler = [];
  const turboMu = () => durum.turbo > 0 || durum.hizli;
  const T = s => (turboMu() ? s * 0.5 : s);                                // presentation time under turbo
  const ef = (kap, x, y) => S.katman.efekt.toLocal(kap.toGlobal({ x, y }));
  const hucreEf = (c, r) => tahta.cellIn(c, r, S.katman.efekt);
  const tahtaMerkez = () => ef(tahtaKap, 0, 0);
  const sinir = (v, a, b) => Math.max(a, Math.min(b, v)), adim = (t, a, d) => sinir((t - a) / d, 0, 1);
  const anahtar = (i, j) => i + ',' + j;
  const dugum = (i, j) => ({ x: -GRID.w / 2 + j * C, y: -GRID.h / 2 + i * C });   // knot [i, j] in board space (centre 0, 0)
  const merkez = (c, r) => ({ x: -GRID.w / 2 + (c + 0.5) * C, y: -GRID.h / 2 + (r + 0.5) * C });

  // =====================================================================================================================
  // 1. loading and building
  // =====================================================================================================================
  const MASKOT_P = ['abdomen', 'armUpL', 'armUpR', 'collar', 'handOpen', 'handPluck', 'head', 'legNearL1', 'legNearL2', 'legNearR1', 'legNearR2',
    'legPostL1', 'legPostL2', 'legPostR1', 'legPostR2', 'lid', 'mouth', 'torso'];
  const DOSYALAR = ['bg/far_land', 'bg/far_port', 'bg/curtain_L', 'bg/curtain_R', 'bg/chandelier', 'bg/footlights', 'bg/spider_hang',
    'board/frame', 'board/backdrop', 'logo/logo',
    'fx/glow', 'fx/spark', 'fx/petal', 'fx/silk_tuft', 'fx/ring', 'fx/beam',
    'bonus/aria', 'bonus/duet', 'bonus/finale', 'bonus/black', 'bonus/opening', 'bonus/bite', 'bonus/mystery', 'bonus/silk',
    'giris/playbill', 'giris/title_aria', 'giris/title_duet', 'giris/title_finale', 'giris/title_black', 'giris/title_opening', 'giris/title_bite', 'giris/title_fs', 'giris/title_encore',
    'sym/DROP', 'sym/DROP_RED', 'sym/DROP_VIOLET', 'sym/QUEEN_DROP']
    .concat(MASKOT_P.map(p => 'maskot/' + p), SEMBOLLER.map(id => 'sym/' + id),
      ['H1_body', 'H1_flames', 'H2_feathers', 'H2_mask', 'H3_bottle', 'H3_stopper', 'H4_bloom', 'H4_stem', 'H5_body', 'S_cocoon', 'S_heart', 'W_medallion', 'W_spider'].map(k => 'sym/c/' + k));

  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: 0x0c0610 });
    S.saat.setSpeed(HIZ);
    ilerleme(0.1);
    SO.dokular = await S.doku.yukle({ taban: 'assets/art/', dosyalar: DOSYALAR, atlaslar: [] });
    ilerleme(0.55);
    const oku = async yol => { const r = await fetch(yol); if (!r.ok) throw new Error('not found: ' + yol); return r.json(); };
    const [mt, ...defs] = await Promise.all(['assets/maskot.json'].concat(SEMBOLLER.map(id => 'assets/semboller/' + id + '.json')).map(oku));
    SEMBOLLER.forEach((id, i) => S.Sembol.tanimla(id, defs[i]));
    SO.maskotTanim = mt;
    rakam = await rakamAtlasi(o.ui || 'ui/');
    S.Efekt.dokuKoy('para', S.doku.al('sym/DROP'));
    ilerleme(0.75);
    ERISIM = erisimOlc(mt);
    arkaKur(); grupKur(mt); tahtaKur(); hayatKur();
    S.dinle('fit', diz); diz();
    S.test.kaydet('oyun', () => ({ bonus: durum.bonus, turbo: durum.turbo, mesgul: durum.mesgul, sayac: SO.sayac, maskot: kralice ? kralice.durum : null,
      damla: damlalar.size, kralice: durum.kralice, kutlama: !!kutlama, kutu: kutu(), muzik: durum.muzik, port: durum.port }));
    bostaKur();
    ilerleme(1); SO.hazir = true;
  }

  // the kit's painted numerals (ui/gorunum/boya/rakam.webp): digits, x, $, comma and point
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
  /* a number in the painted gold numerals in a thick dark outline (eight dark copies) and a drop shadow, readable on any symbol */
  function konturSayi(yuk, o) {
    const P = PX(), view = new P.Container(), op = Object.assign({ hizala: 0.5 }, o || {});
    const yap = () => sayi(yuk, op);
    const golge = yap(); golge.view.tint = 0x000000; golge.view.alpha = 0.6; golge.view.position.set(yuk * 0.06, yuk * 0.09);
    const kontur = [];
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, k = yap(); k.view.tint = 0x14060e; k.view.position.set(Math.cos(a) * yuk * 0.085, Math.sin(a) * yuk * 0.085); kontur.push(k); }
    const on = yap(), hepsi = [golge, ...kontur, on];
    for (const k of hepsi) view.addChild(k.view);
    const r = { view, get metin() { return on.metin; }, get deger() { return on.deger; },
      kur(v) { for (const k of hepsi) k.kur(v); return r; },
      say(a, b, q) { const q2 = Object.assign({}, q || {}); delete q2.ses; return Promise.all(hepsi.map(k => k.say(a, b, k === on ? q : q2))); } };
    return r;
  }

  /* ---- the opera house behind the stage (layout.json background): big and slow motion, nothing flickers fast
     - the plate drifts slowly (a breathing camera); two spotlight beams (violet, red) sweep slowly from the gallery
     - the chandelier swings like a heavy pendulum, its candle glow breathes; the side curtains sway about their rods
     - the footlights' glow breathes (staggered); dust motes drift up through the beams; now and then a small spider lets
       itself down on a thread and climbs back
     - a calm dark floor band under the bar (the bar sits on a quiet base) */
  const ZEMIN = { renk: 0x0a0509, alfa: 0.8 };
  function arkaKur() {
    const P = PX(), K = S.katman.arka;
    arka = { kap: new P.Container(), plaka: spr('bg/far_land', 1280, { ax: 0, ay: 0 }), x0: 0, y0: 0, k: undefined };
    arka.kap.label = 'arka'; K.addChild(arka.kap); arka.kap.addChild(arka.plaka);
    arka.isik = [[0x9a5cff, 0.2], [0xff3a5a, 0.16], [0xffd8a0, 0.1]].map(([t, a], i) => { const b = spr('fx/beam', 330, { ax: 0.5, ay: 0 }); b.blendMode = 'add'; b.tint = t; b.alpha = a; b.a0 = a; arka.kap.addChild(b); return b; });
    // stage haze: four large soft puffs that drift and breathe over the dark house (the corners never sit still)
    arka.sis = [[0xb070ff, 0.16, 760, 2.7], [0xff5a78, 0.15, 460, 3.1], [0xb070ff, 0.15, 460, 2.9], [0xffb070, 0.12, 640, 3.4]].map(([t, a, w, p]) => {
      const g = spr('fx/glow', w); g.blendMode = 'add'; g.tint = t; g.a0 = a; g.per = p; g.alpha = a * 0.6; g.scale.y *= 0.7; arka.kap.addChild(g); return g;
    });
    arka.avize = spr('bg/chandelier', 251.7, { ax: 0.5, ay: 0 }); arka.avize.label = 'avize';
    arka.avizeIsik = spr('fx/glow', 360); arka.avizeIsik.blendMode = 'add'; arka.avizeIsik.tint = 0xffc070; arka.avizeIsik.alpha = 0.3;
    arka.perde = [spr('bg/curtain_L', 192.4, { ax: 0.5, ay: 0 }), spr('bg/curtain_R', 192.4, { ax: 0.5, ay: 0 })];
    arka.orumcek = new P.Container(); arka.orumcek.label = 'orumcek';
    arka.isiklar = [0, 1].map(() => { const f = spr('bg/footlights', 260, { ax: 0, ay: 0 }); return f; });
    arka.isiklarParla = [0, 1].map(() => { const g = spr('fx/glow', 300); g.blendMode = 'add'; g.tint = 0xffd890; g.alpha = 0.25; g.scale.y *= 0.35; return g; });
    arka.kap.addChild(arka.avizeIsik, arka.avize, arka.perde[0], arka.perde[1], arka.orumcek, ...arka.isiklar, ...arka.isiklarParla);
    arka.zemin = new P.Sprite(zeminDoku()); arka.zemin.label = 'zeminKoyu'; arka.zemin.tint = ZEMIN.renk;
    arka.zeminAlt = new P.Sprite(P.Texture.WHITE); arka.zeminAlt.label = 'zeminKoyuAlt'; arka.zeminAlt.tint = ZEMIN.renk; arka.zeminAlt.alpha = ZEMIN.alfa;
    K.addChild(arka.zemin, arka.zeminAlt);
    S.every((dt, t) => {
      if (arka.k === undefined) return; const s = t / 1000, TAU = Math.PI * 2, port = durum.port, acik = durum.bonus === 'hidden' ? 1.6 : 1;
      // the house drifts on a slow ellipse (never stops: no still second), and the candle-lit house breathes its light
      arka.kap.position.set(arka.x0 + 16 * Math.sin(TAU * s / 15) * arka.k, arka.y0 + 8 * Math.cos(TAU * s / 15) * arka.k);
      const fl = 0.5 * Math.sin(TAU * s * 0.83) + 0.3 * Math.sin(TAU * s * 1.37 + 1) + 0.2 * Math.sin(TAU * s * 2.11 + 2);
      arka.plaka.tint = gri(0.92 + 0.065 * fl);
      if (SO.cerceve) SO.cerceve.tint = gri(0.95 + 0.045 * (0.6 * Math.sin(TAU * s * 0.71 + 2) + 0.4 * Math.sin(TAU * s * 1.63)));
      if (ag && !agTitriyor) agCiz(1.3, s * 1.25);
      arka.isik.forEach((b, i) => { b.rotation = [0.32, -0.3, 0.05][i] + 0.17 * Math.sin(TAU * s / [11, 13.5, 17][i] + i * 2); b.alpha = Math.min(0.5, b.a0 * acik * (0.85 + 0.25 * Math.sin(TAU * s / 7 + i))); });
      arka.sis.forEach((g, i) => {
        const b = g.p0 || [0, 0]; g.alpha = g.a0 * acik * (0.5 + 0.5 * Math.sin(TAU * s / g.per + i * 1.7));
        g.position.set(b[0] + 40 * Math.sin(TAU * s / (9 + i * 2) + i), b[1] + 18 * Math.cos(TAU * s / (11 + i) + i * 2));
      });
      arka.avize.rotation = (2.5 * Math.PI / 180) * Math.sin(TAU * s / 6);
      const aw = arka.avize.position; arka.avizeIsik.position.set(aw.x + Math.sin(arka.avize.rotation) * -150, aw.y + 150);
      arka.avizeIsik.alpha = (0.28 + 0.06 * Math.sin(TAU * s / 2.7) + 0.03 * Math.sin(TAU * s / 1.3 + 1)) * acik;
      arka.perde[0].rotation = (1.5 * Math.PI / 180) * Math.sin(TAU * s / 8); arka.perde[0].skew.x = 0.02 * Math.sin(TAU * s / 8 + 0.6);
      arka.perde[1].rotation = (1.5 * Math.PI / 180) * Math.sin(TAU * s / 8.6 + 2.5); arka.perde[1].skew.x = 0.02 * Math.sin(TAU * s / 8.6 + 3.1);
      arka.isiklarParla.forEach((g, i) => { g.alpha = (0.2 + 0.1 * Math.sin(TAU * s / 3 + i * 1.5)) * acik; });
      // the logo hangs from the proscenium's rail: a slow breath (+-1.8 %) and a small bob, around its centre
      if (logo && logo.b0) {
        const b = logo.b0, f = 1 + 0.018 * Math.sin(TAU * s / 3.6), dy = 3 * (durum.k || 1) * Math.sin(TAU * s / 4.4 + 0.7), w = logo.texture.width * b.s, h = logo.texture.height * b.s;
        logo.scale.set(b.s * f); logo.position.set(b.x - w * (f - 1) / 2, b.y - h * (f - 1) / 2 + dy);
      }
      void port;
    }, { ambient: true });
  }
  function gri(v) { const c = Math.max(0, Math.min(255, Math.round(v * 255))); return (c << 16) | (c << 8) | c; }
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
    if (!port) {
      arka.isik[0].position.set(250, -30); arka.isik[1].position.set(1050, -30); arka.isik[2].position.set(640, -60);
      [[640, 30], [1040, 300], [200, 330], [640, 600]].forEach((q, i) => { arka.sis[i].p0 = q; });
      arka.avize.visible = arka.avizeIsik.visible = true; arka.avize.position.set(1220.85, -6);
      arka.perde[0].position.set(78.2, -24); arka.perde[1].position.set(1201.8, -24); arka.perde.forEach(p => { p.scale.set(192.4 / p.texture.width); });
      arka.isiklar[0].position.set(30, 596); arka.isiklar[1].position.set(990, 596); arka.isiklar.forEach(f => { f.visible = true; });
      arka.isiklarParla[0].position.set(160, 612); arka.isiklarParla[1].position.set(1120, 612); arka.isiklarParla.forEach(f => { f.visible = true; });
    } else {
      arka.isik[0].position.set(120, -30); arka.isik[1].position.set(600, -30); arka.isik[2].position.set(360, -60);
      [[360, 40], [620, 520], [100, 760], [360, 1180]].forEach((q, i) => { arka.sis[i].p0 = q; });
      arka.avize.visible = arka.avizeIsik.visible = false;
      arka.perde[0].position.set(30, -24); arka.perde[1].position.set(690, -24); arka.perde.forEach(p => { p.scale.set(150 / p.texture.width); });
      arka.isiklar.forEach(f => { f.visible = false; }); arka.isiklarParla.forEach(f => { f.visible = false; });
    }
    // the floor band: from just above the bar to the bottom of the screen
    const bk = SO.barKutu, s = durum.k, z0 = bk ? bk.y0 - 40 * s : g.y + g.h * 0.9, z1 = bk ? bk.y0 + 8 * s : g.y + g.h;
    arka.zemin.position.set(g.x - 4, z0); arka.zemin.width = g.w + 8; arka.zemin.height = Math.max(8, z1 - z0);
    const altY = z0 + arka.zemin.height - 0.5; arka.zeminAlt.position.set(g.x - 4, altY); arka.zeminAlt.width = g.w + 8; arka.zeminAlt.height = Math.max(0, g.y + g.h + 8 - altY);
    if (bk && onZemin) { onZemin.visible = true; onZemin.position.set(g.x - 4, bk.y0 - 4 * s); onZemin.width = g.w + 8; onZemin.height = Math.max(8, g.y + g.h + 8 - (bk.y0 - 4 * s)); }
    else if (onZemin) onZemin.visible = false;
    if (SO.hayat) { const h = SO.hayat.toz; h.x = g.x + g.w / 2; h.y = g.y + g.h * 0.55; }
  }
  /* a small spider lets itself down on its thread beside the stage, turns slowly, climbs back (ambient clock) */
  function orumcekIn() {
    if (!arka || !arka.orumcek || arka.k === undefined) return Promise.resolve();
    const P = PX(), port = durum.port, sag = Math.random() < 0.5;
    const x = port ? (sag ? 660 : 60) : (sag ? 1030 + Math.random() * 110 : 140 + Math.random() * 110), yS = port ? 300 + Math.random() * 200 : 200 + Math.random() * 130;
    const ip = new P.Graphics(), o = spr('bg/spider_hang', 68.3, { ax: 0.5, ay: 0 }); const kap = new P.Container(); kap.addChild(ip, o); arka.orumcek.addChild(kap);
    SO.sayac.orumcek = (SO.sayac.orumcek || 0) + 1;
    const sure = 6.5;
    return S.tween(sure, (e, u) => {
      const tt = u * sure, in_ = S.ease.inOut(adim(tt, 0, 2.2)), cik = S.ease.inOut(adim(tt, 4.0, 2.4)), y = -90 + (yS + 90) * in_ * (1 - cik);
      o.position.set(x + 3 * Math.sin(tt * 2.1), y); o.rotation = 0.12 * Math.sin(tt * 1.4) * in_;
      ip.clear().moveTo(x, -30).lineTo(o.x, y + 4).stroke({ width: 1.2, color: 0xe8e0f0, alpha: 0.55 });
    }, S.ease.linear || (k => k), { ambient: true }).then(() => { kap.parent && kap.parent.removeChild(kap); kap.destroy({ children: true }); });
  }
  function hayatKur() {
    const Ef = S.Efekt, K = S.katman.arka;
    SO.hayat = {
      // dust motes drift up through the spotlights (slow, wide; never a flicker)
      toz: Ef.yayici('koz', { x: 640, y: 400, oran: 3, alan: [1100, 520], omur: [4, 7], hiz: [6, 22], renk: [0xffe8c8, 0xd8b8ff], olcek: [0.05, 0.11], katman: K }),
      yasam: Ef.ortam.yasam({ aralik: [3.5, 5.5], ilk: 2, olaylar: [{ agirlik: 2, yap: () => logoParilti() }] }),
      orumcek: (() => { let dur = false; const sonraki = () => { if (dur) return; S.wait(5 + Math.random() * 7, { ambient: true }).then(() => { if (dur) return; orumcekIn().then(sonraki); }); }; S.wait(4, { ambient: true }).then(sonraki); return { dur() { dur = true; } }; })(),
    };
  }
  function logoParilti() {
    if (!logo || !logo.visible) return; const b = logo.getBounds(), p = S.katman.on.toLocal({ x: b.x, y: b.y }), k = S.katman.on.worldTransform.a || 1;
    const m = new (PX().Sprite)(logo.texture); m.anchor.copyFrom(logo.anchor); m.position.copyFrom(logo.position); m.scale.copyFrom(logo.scale); S.katman.on.addChild(m);
    S.Efekt.tarama({ x: p.x, y: p.y, w: b.width / k, h: b.height / k }, { renk: 0xffe8c0, sure: 0.9, aci: 24, alfa: 0.5, katman: S.katman.on, maske: m })
      .then(() => { if (m.parent) m.parent.removeChild(m); m.destroy(); });
  }

  /* ---- the Queen's reach in group units: the painted box of her whole figure over every frame of every clip, measured once
     on a hidden twin posed with poz(). The layout reserves this room, so no reaction pushes her arms past a screen edge. */
  let ERISIM = null;
  function erisimOlc(tanim) {
    const E_ = { ust: 6, sol: FRAME.x, sag: FRAME.x + FRAME.w };
    try {
      const k = S.Kukla.olustur(tanim, { tohum: 44, elle: true }); k.boyut(tanim.size[0], tanim.size[1]);
      for (const ad of Object.keys(tanim.clips || {})) {
        const d = k.klipSuresi(ad) || 1;
        for (let i = 0; i <= 16; i++) { k.poz(ad, d * i / 16); const b = k.view.getLocalBounds(); E_.ust = Math.min(E_.ust, ORIGIN[1] + b.y); E_.sol = Math.min(E_.sol, ORIGIN[0] + b.x); E_.sag = Math.max(E_.sag, ORIGIN[0] + b.x + b.width); }
      }
      k.yokEt();
    } catch (e) { console.error(e); }
    SO.erisim = E_; return E_;
  }

  /* ---- the proscenium group: the Queen puppet with the backdrop, the board, the silk glow, the drops and the frame between
     her parts (z: abdomen 0, pillar legs 0.5 | backdrop 0.6, board 0.75, silk glow 0.8, drops 0.85, frame 1.0 | near legs 2,
     collar 2.9, head 3, the pluck thread 3.95, hands 4, arms 4.2, bodice 5, the Queen's Drop 6) */
  function grupKur(tanim) {
    const P = PX();
    grup = new P.Container(); grup.label = 'sahneGrup'; S.katman.sahne.addChild(grup);
    kralice = S.Kukla.olustur(tanim, { tohum: 44 }); kralice.boyut(tanim.size[0], tanim.size[1]); kralice.on('fx', e => fx(e, kralice));
    kralice.view.position.set(ORIGIN[0], ORIGIN[1]); grup.addChild(kralice.view);
    const fon = spr('board/backdrop', BACKDROP.w, { ax: 0, ay: 0 }); fon.label = 'fon'; fon.scale.y = BACKDROP.h / fon.texture.height;
    fon.position.set(...V(BACKDROP.x, BACKDROP.y)); kralice.araya(fon, 0.6);
    tahtaKap = new P.Container(); tahtaKap.label = 'tahtaKap'; tahtaKap.position.set(...V(TAHTA_M[0], TAHTA_M[1])); kralice.araya(tahtaKap, 0.75);
    izKap = new P.Container(); izKap.label = 'ipekIz'; izKap.position.copyFrom(tahtaKap.position); kralice.araya(izKap, 0.8);
    damlaKap = new P.Container(); damlaKap.label = 'damlalar'; damlaKap.position.copyFrom(tahtaKap.position); kralice.araya(damlaKap, 0.85);
    cerceve = spr('board/frame', FRAME.w, { ax: 0, ay: 0 }); cerceve.label = 'cerceve'; cerceve.scale.y = FRAME.h / cerceve.texture.height;
    cerceve.position.set(...V(FRAME.x, FRAME.y)); kralice.araya(cerceve, tanim.frameZ || 1.0); SO.cerceve = cerceve;
    ipKap = new P.Graphics(); ipKap.label = 'pluckIp'; kralice.araya(ipKap, 3.95);
    // the Queen's Drop on her corset: the jewel always, its "x N" only while it counts (free spins, One Bite)
    sayacK = new P.Container(); sayacK.label = 'kraliceDamlasi';
    sayacK.hale = spr('fx/glow', 130); sayacK.hale.blendMode = 'add'; sayacK.hale.tint = 0xff3050; sayacK.hale.alpha = 0.25;
    sayacK.tas = spr('sym/QUEEN_DROP', 50); sayacK.tas.position.set(0, 4);
    sayacK.etiket = konturSayi(30); sayacK.etiket.view.position.set(0, 46); sayacK.etiket.view.visible = false;
    sayacK.addChild(sayacK.hale, sayacK.tas, sayacK.etiket.view);
    kralice.tak('pendant', sayacK);
    S.every((dt, t) => { const s = t / 1000; sayacK.hale.alpha = (durum.kralice ? 0.45 : 0.22) + 0.08 * Math.sin(s * 2.2); sayacK.tas.rotation = 0.04 * Math.sin(s * 1.3); }, { ambient: true });
    onZemin = new P.Sprite(zeminDoku()); onZemin.label = 'onZemin'; onZemin.tint = ZEMIN.renk; onZemin.alpha = 0.5; S.katman.on.addChild(onZemin);
  }
  function kraliceKoy(v, anim) {
    durum.kralice = v | 0; const e = sayacK.etiket;
    e.view.visible = !!v; if (!v) return;
    e.kur('x' + v);
    if (anim) { const w = e.view, sc = 1; S.tween(T(0.3), (k, u) => w.scale.set(sc * (1 + 0.45 * Math.sin(Math.PI * u))), S.ease.out); }
  }

  // ---- the board: Sahne.Tahta with the real symbol actors, 7 columns, no gap; the silk web is drawn under the symbols
  function tahtaKur() {
    tahta = S.Tahta.olustur({ cols: COLS, rows: ROWS, cell: [C, C], gap: 0, mod: 'makara', dolgu: DOLGU,
      sembolYap: id => { const a = S.Sembol.olustur(id); if (a.on) a.on('fx', e => fx(e, a)); return a; },
      etiketYap: (metin, k) => konturSayi(Math.round(k.ch * 0.34)).kur(metin).view, vurguRenk: 0xff5a8a, karartRenk: 0xa29aae,
      zaman: { makara: { beklentiEk: 0.7 } } });
    tahtaKap.addChild(tahta.view);
    ag = new (PX().Graphics)(); ag.label = 'ag'; tahta.katman.alt.addChild(ag); agCiz(0, 0);
    tahta.koy(ilkTahta());
    tahta.dinle('makaraDurdu', m => makaraDurdu(m.c));
    tahta.dinle('beklenti', b => {
      if (!kralice) return;
      if (b.acik) { SO.sayac.anti = (SO.sayac.anti || 0) + 1; kralice.tepki('anticipate'); const p = tahta.cellCenter(b.c, 3); kralice.bak(p.x + TAHTA_M[0] - ORIGIN[0], p.y + TAHTA_M[1] - ORIGIN[1]); }
      else { kralice.birak(); kralice.bak(null); }
    });
  }
  const ilkTahta = () => [['L5', 'L5', 'H4', 'L2', 'H2', 'L1'], ['H1', 'L5', 'L3', 'L2', 'H5', 'L4'], ['L2', 'L5', 'H3', 'H4', 'L4', 'L3'],
    ['H5', 'L1', 'H1', 'L3', 'H2', 'L4'], ['L4', 'H4', 'L2', 'H3', 'L1', 'H1'], ['H3', 'L5', 'H2', 'L1', 'H5', 'L2'], ['L1', 'H2', 'L4', 'H5', 'L3', 'H4']];

  /* the silk web between the cells: 6 vertical and 5 horizontal threads and the 30 knots. amp > 0: the web trembles (a decaying
     standing wave along every thread), ph = its phase */
  function agCiz(amp, ph) {
    const g = ag, x0 = -GRID.w / 2, y0 = -GRID.h / 2, N = 14; g.clear();
    const renk = durum.bonus === 'hidden' ? 0xfff0c8 : 0xeae0ff, al = 0.32;
    for (let j = 1; j < COLS; j++) {
      const x = x0 + j * C; g.moveTo(x, y0);
      for (let k = 1; k <= N; k++) { const u = k / N; g.lineTo(x + amp * Math.sin(Math.PI * u * 3) * Math.sin(ph + j * 0.9), y0 + u * GRID.h); }
      g.stroke({ width: 1.6, color: renk, alpha: al });
    }
    for (let i = 1; i < ROWS; i++) {
      const y = y0 + i * C; g.moveTo(x0, y);
      for (let k = 1; k <= N; k++) { const u = k / N; g.lineTo(x0 + u * GRID.w, y + amp * Math.sin(Math.PI * u * 4) * Math.sin(ph * 1.13 + i * 1.3)); }
      g.stroke({ width: 1.6, color: renk, alpha: al });
    }
    for (let i = 1; i < ROWS; i++) for (let j = 1; j < COLS; j++) g.circle(x0 + j * C, y0 + i * C, 2.6).fill({ color: renk, alpha: 0.55 });
  }
  // the web trembles (pluck, drops landing, a cocoon): amplitude a px, decaying over d s
  let titreGen = 0, agTitriyor = false;   // while it trembles the idle sway (arkaKur's loop) leaves the web alone
  function agTitret(a, d) {
    const gen = ++titreGen; d = d || 0.9; agTitriyor = true;
    return S.tween(d, (e, u) => { if (gen !== titreGen) return; agCiz(1.3 + a * Math.exp(-u * 3.2) * (1 - u), u * d * 38); }, S.ease.out, { ambient: true }).then(() => { if (gen === titreGen) { agTitriyor = false; agCiz(0, 0); } });
  }

  // =====================================================================================================================
  // 2. layout: the shell reports the free rectangle above the bar
  // =====================================================================================================================
  const KUTU = { alt: 628 };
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
    const f = SO.serbest, port = durum.port, E_ = ERISIM || { ust: 6, sol: FRAME.x, sag: FRAME.x + FRAME.w };
    const L = logo || (logo = (() => { const l = spr('logo/logo', 0, { ax: 0, ay: 0 }); l.label = 'logo'; S.katman.on.addChild(l); return l; })());
    const ust = Math.min(6, E_.ust - 4), sol = Math.min(FRAME.x, E_.sol - 6), sag = Math.max(FRAME.x + FRAME.w, E_.sag + 6);
    if (!port) {
      // the group (frame 300..980 and the Queen above it) centred, the Queen's highest point at the free area's top
      const s = Math.min(f.w / 1280, f.h / (KUTU.alt - ust));
      grup.scale.set(s); grup.position.set(f.x + f.w / 2 - 640 * s, f.y - ust * s);
      const lw = Math.min(f.w * 0.2, (grup.x + sol * s) - f.x - 20 * s);
      L.scale.set(Math.max(40, lw) / L.texture.width); L.position.set(f.x + 16 * s, f.y + 12 * s);
      durum.k = s;
    } else {
      // 9:16: the logo on top in the middle, the stage under it standing on the bar
      const lw = Math.min(f.w * 0.62, 440), lh = lw * L.texture.height / L.texture.width, m = f.w * 0.03, gap = lh * 0.06;
      const s = Math.min(f.w * 0.985 / (sag - sol), (f.h - m - lh - gap) / (KUTU.alt - ust));
      L.scale.set(lw / L.texture.width); L.position.set(f.x + f.w / 2 - lw / 2, f.y + m);
      grup.scale.set(s); grup.position.set(f.x + f.w / 2 - ((sol + sag) / 2) * s, f.y + f.h - KUTU.alt * s);
      durum.k = s;
    }
    L.b0 = { x: L.position.x, y: L.position.y, s: L.scale.x };
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  // the proscenium (its painted box) in CSS px: tests compare it with the shell's free area (board + frame share of Y)
  function kutu() {
    if (!Y || !grup) return null;
    const s = grup.scale.x * Y.k, x0 = Y.x + grup.x * Y.k, y0 = Y.y + grup.y * Y.k, f = bolge && bolge.free;
    const ust = Math.max(y0 + FRAME.y * s, f ? f.y : 0), alt = y0 + (FRAME.y + FRAME.h) * s;
    const bb = o => { const b = o.getBounds(); return { x: b.x, y: b.y, w: b.width, h: b.height }; };
    return { x: x0 + FRAME.x * s, y: ust, w: FRAME.w * s, h: alt - ust, olcek: s, hucre: C * s, grupUst: y0 + Math.min(6, (ERISIM || { ust: 6 }).ust) * s,
      maskot: kralice ? bb(kralice.view) : null, logo: logo ? bb(logo) : null };
  }

  // =====================================================================================================================
  // effect hooks of the clips (symbols and the Queen): one place turns a clip's fx event into particles
  // =====================================================================================================================
  function fx(e, k) {
    const d = e.data || {}, Ef = S.Efekt;
    try {
      if (k === kralice) {
        switch (e.name) {
          case 'pluck': pluckTel(); break;
          case 'note': { const p = ef(kralice.view, ...V(640, 60)); Ef.patlat('isilti', p.x, p.y, { adet: 10, alan: [160 * durum.k, 80 * durum.k], renk: [0xffffff, 0xffc8e8] }); Ef.sokHalkasi(p.x, p.y, { yaricap: 120 * durum.k, renk: 0xffd0f0, sure: 0.45 }); break; }
          case 'eyes_red': { const p = ef(kralice.view, ...V(640, 70)); Ef.hale(p.x, p.y, { yaricap: 40 * durum.k, renk: 0xff2030, nabiz: 3, sure: 0.6 }); break; }
          case 'release': agTitret(2, 0.5); break;
          default: break;
        }
        return;
      }
      if (e.name === 'isilti' && k.view) { const b = k.view.getBounds(), p = S.katman.efekt.toLocal({ x: b.x + b.width / 2, y: b.y + b.height / 2 }); Ef.patlat('isilti', p.x, p.y, { adet: d.adet || 6 }); }
    } catch (x) { console.error(x); }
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
  // one anticipation loop per spin: a reel's anticipation_end only lets it go if no later reel asks for it again within 0.4 s
  let antiSon = null;
  function antiKapat(sure) { if (antiSon) { clearTimeout(antiSon); antiSon = null; } if (root.Ses) { try { root.Ses.dur('anticipation', sure == null ? 0.08 : sure); } catch (e) {} } antiAcik = false; }
  // no sound name starts more than twice in 100 ms (symbol clips land together); reel stops never pile up past three voices
  const sesSon = {}; let reelSesleri = [];
  function sikMi(ad) {
    const t = Date.now(), l = (sesSon[ad] || []).filter(x => t - x < 100);
    if (l.length >= 2) { sesSon[ad] = l; return true; }
    l.push(t); sesSon[ad] = l; return false;
  }
  function sesKoprusu(ad, op) {
    op = op || {};
    switch (ad) {
      case 'spin_start': return;                                  // the bar plays ui_spin; the stage plays reel_start itself
      case 'reel_stop': {
        if (op.slam) { const t = S.saat.game; if (t - sonSlamStop < 200) return; sonSlamStop = t; }
        const t = Date.now(); reelSesleri = reelSesleri.filter(r => t - r.t < 600);
        while (reelSesleri.length >= 2) { const o = reelSesleri.shift(); try { if (o.h && o.h.stop) o.h.stop(0.004); } catch (er) {} }
        const h = sesCal('reel_stop', { pan: ((op.reel || 0) - 3) * 0.13, semis: [0, 2, 3, 5, 7, 8, 10][op.reel || 0] * 0.5 });
        reelSesleri.push({ t, h }); return h;
      }
      case 'anticipation': if (antiSon) { clearTimeout(antiSon); antiSon = null; } if (!antiAcik) { antiAcik = true; SO.sesGunluk.anticipation = (SO.sesGunluk.anticipation || 0) + 1; if (root.Ses) root.Ses.dongu('anticipation'); } return;
      case 'anticipation_end': if (antiAcik && !antiSon) antiSon = setTimeout(() => { antiSon = null; antiKapat(0.15); }, 400); return;
      case 'win': case 'transform': case 'drop_out': case 'drop_land': case 'pop': return;
      default: break;
    }
    if (sikMi(ad)) return null;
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

  // a reel has stopped: its COCOON beats a step higher and the web trembles; its WILD's spider clicks
  function makaraDurdu(c) {
    if (!st || !st.hedef) return; const col = st.hedef[c]; if (!col) return;
    if (col.includes('S')) {
      st.kozaN = (st.kozaN || 0) + 1; const n = st.kozaN;
      sesCal('cocoon_land_' + Math.min(3, n), n > 3 ? { semis: (n - 3) * 2 } : undefined);
      agTitret(2 + n, 0.6);
      const p = tahta.cellCenter(c, col.indexOf('S')); kralice.bak(p.x + TAHTA_M[0] - ORIGIN[0], p.y + TAHTA_M[1] - ORIGIN[1]);
    }
    if (col.includes('W')) sesCal('wild_land', { vol: 0.8 });
  }

  // =====================================================================================================================
  // 4. the Queen's pluck, the dew drops, the silk paths
  // =====================================================================================================================
  /* the pluck: she draws her thread taut from her fingertip down to the web's top knot and lets it go; the thread twangs, the
     whole web trembles. Played by the clip's fx 'pluck' (0.45 s into her pluck clip). */
  let ipGen = 0;
  function pluckTel() {
    SO.sayac.pluck++; if (SO.sayac.ilkPluckMs == null) SO.sayac.ilkPluckMs = Math.round(performance.now());
    const gen = ++ipGen, tip = SO.maskotTanim.pluckTip || { part: 'handPluck', x: 12.9, y: 47.25 };
    sesCal('pluck', { vol: st && st.bostaPluck ? 0.45 : 0.9 });
    agTitret(7, 1.1);
    const hedef = { x: TAHTA_M[0] - ORIGIN[0], y: GRID.y - ORIGIN[1] };
    S.tween(0.9, (e, u) => {
      if (gen !== ipGen) return; const p = kralice.nokta(tip.part, tip.x, tip.y) || { x: 0, y: -200 };
      const a = 9 * Math.exp(-u * 4) * Math.sin(u * 55), mx = (p.x + hedef.x) / 2 + a, my = (p.y + hedef.y) / 2;
      ipKap.clear().moveTo(p.x, p.y).quadraticCurveTo(mx, my, hedef.x, hedef.y).stroke({ width: 1.6, color: 0xf4ecff, alpha: 0.85 * (1 - Math.max(0, (u - 0.7) / 0.3)) });
    }, S.ease.linear || (k => k), { ambient: true }).then(() => { if (gen === ipGen) ipKap.clear(); });
    const p = ef(izKap, 0, -GRID.h / 2); S.Efekt.patlat('isilti', p.x, p.y, { adet: 8, alan: [GRID.w * durum.k, 20 * durum.k], renk: [0xffffff, 0xe8d8ff] });
  }

  // a drop: the dew bead (clear below x5, violet up to x25, red from x25) and its value in the painted numerals
  const damlaDoku = v => (v >= 25 ? 'sym/DROP_RED' : v >= 5 ? 'sym/DROP_VIOLET' : 'sym/DROP');
  function damlaYap(d) {
    const P = PX(), v = new P.Container(), p = dugum(d.i, d.j);
    v.hale = spr('fx/glow', 70); v.hale.blendMode = 'add'; v.hale.tint = d.v >= 25 ? 0xff3040 : d.v >= 5 ? 0xb070ff : 0xd8f0ff; v.hale.alpha = 0.45;
    v.tas = spr(damlaDoku(d.v), 40); v.tas.anchor.set(0.5, 0.6);
    v.et = konturSayi(19); v.et.kur('x' + d.v); v.et.view.position.set(0, 12);
    v.addChild(v.hale, v.tas, v.et.view); v.position.set(p.x, p.y); v.label = 'damla';
    damlaKap.addChild(v);
    const o = { i: d.i, j: d.j, v: d.v, view: v };
    damlalar.set(anahtar(d.i, d.j), o); SO.sayac.damla++;
    return o;
  }
  function damlaSil(o, anim) {
    damlalar.delete(anahtar(o.i, o.j));
    if (!anim) { o.view.parent && o.view.parent.removeChild(o.view); o.view.destroy({ children: true }); return Promise.resolve(); }
    return S.tween(T(0.25), k => { o.view.alpha = 1 - k; o.view.scale.set(1 - 0.4 * k); }, S.ease.out).then(() => { o.view.parent && o.view.parent.removeChild(o.view); o.view.destroy({ children: true }); });
  }
  function damlaDeger(o, v, anim) {
    o.v = v; o.view.et.kur('x' + v); o.view.tas.texture = S.doku.al(damlaDoku(v));
    o.view.hale.tint = v >= 25 ? 0xff3040 : v >= 5 ? 0xb070ff : 0xd8f0ff;
    if (anim) { const w = o.view; S.tween(T(0.34), (k, u) => w.scale.set(1 + 0.5 * Math.sin(Math.PI * u)), S.ease.out); }
  }
  function damlalarTemizle() { for (const o of [...damlalar.values()]) damlaSil(o, false); }
  // new drops run down the threads from the top of the web and settle on their knots (staggered, each a bead-drop sound)
  async function damlaDusur(liste) {
    if (!liste.length) return;
    const isler = liste.map((d, k) => {
      const o = damlaYap(d), p = dugum(d.i, d.j), y0 = -GRID.h / 2 - 40, v = o.view;
      v.position.set(p.x, y0); v.alpha = 0;
      return S.wait(k * T(0.09)).then(() => {
        sesCal('drop_land', { semis: Math.min(8, k), vol: 0.75 });
        return S.tween(T(0.42), (e, u) => { v.alpha = Math.min(1, u * 4); v.position.set(p.x, y0 + (p.y - y0) * e); v.scale.set(1, 1 + 0.12 * Math.sin(Math.PI * u)); }, S.ease.quadIn);
      }).then(() => { v.position.set(p.x, p.y); S.tween(T(0.22), (e, u) => v.scale.set(1 + 0.25 * Math.sin(Math.PI * u), 1 - 0.18 * Math.sin(Math.PI * u)), S.ease.out); });
    });
    await Promise.all(isler);
    agTitret(3, 0.5);
  }

  // a silk path: its cells in the order the silk reaches them (from column 1, or column 7 for the right-hand reading)
  function yolSirasi(p) {
    const set = new Set(p.cells.map(([c, r]) => c + ',' + r)), bas = p.from === 'R' ? COLS - 1 : 0;
    const der = new Map(), kenar = [], kuyruk = [];
    for (const [c, r] of p.cells) if (c === bas) { der.set(c + ',' + r, 0); kuyruk.push([c, r]); }
    while (kuyruk.length) {
      const [c, r] = kuyruk.shift(), d = der.get(c + ',' + r);
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = (c + dc) + ',' + (r + dr); if (!set.has(k) || der.has(k)) continue;
        der.set(k, d + 1); kenar.push({ a: [c, r], b: [c + dc, r + dr], d: d + 1 }); kuyruk.push([c + dc, r + dr]);
      }
    }
    return { basla: p.cells.filter(([c]) => c === bas), kenar, D: Math.max(1, ...kenar.map(k => k.d)) };
  }
  /* the silk glows cell by cell along the path (outer glow in the symbol's colour, a white core), sparks at the head */
  function yolParlat(p, sure) {
    const P = PX(), g = new P.Graphics(), renk = IZ[p.sym] || 0xffe090, Y_ = yolSirasi(p); g.blendMode = 'add'; izKap.addChild(g); SO.sayac.yol++;
    const ciz = q => {
      g.clear();
      for (const [c, r] of Y_.basla) { const m = merkez(c, r); g.circle(m.x, m.y, 7 + 3 * Math.min(1, q)).fill({ color: renk, alpha: 0.55 }); }
      for (const k of Y_.kenar) { const u = sinir(q - (k.d - 1), 0, 1); if (u <= 0) continue; const a = merkez(...k.a), b = merkez(...k.b), x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u;
        g.moveTo(a.x, a.y).lineTo(x, y).stroke({ width: 10, color: renk, alpha: 0.42, cap: 'round' });
        g.moveTo(a.x, a.y).lineTo(x, y).stroke({ width: 3.2, color: 0xffffff, alpha: 0.95, cap: 'round' }); }
    };
    const tum = Y_.D;
    sesCal('path_glow', { semis: Math.min(12, (p.reach - 4) * 3) });
    return { g, p: S.tween(sure, e => ciz(e * tum), S.ease.inOut).then(() => { ciz(tum); const son = merkez(...p.cells.reduce((a, b) => (p.from === 'R' ? (b[0] < a[0] ? b : a) : (b[0] > a[0] ? b : a)))); const q = ef(izKap, son.x, son.y); S.Efekt.patlat('kivilcim', q.x, q.y, { adet: 8, olcek: [0.2, 0.4], renk: [0xffffff, renk] }); }) };
  }
  // the end cell of a path (the furthest column), where its amount is shown
  const yolSonu = p => p.cells.reduce((a, b) => (p.from === 'R' ? (b[0] < a[0] || (b[0] === a[0] && b[1] < a[1]) ? b : a) : (b[0] > a[0] || (b[0] === a[0] && b[1] < a[1]) ? b : a)));
  function etiketKoy(c, r, h, yuk) {
    const m = merkez(c, r), dolu = etiketler.filter(t => t.hucre === c + ',' + r).length;
    const t = konturSayi(yuk || 26, { bicim: v => paraMetni(Math.round(v)) }); t.kur(h); t.deger0 = h; t.hucre = c + ',' + r;
    t.view.position.set(m.x, m.y + 20 + dolu * 26); izKap.addChild(t.view); etiketler.push(t);
    const v = t.view; v.scale.set(0.3); S.tween(T(0.22), e => v.scale.set(0.3 + 0.7 * e), S.ease.out);
    return t;
  }
  function etiketSil() { for (const t of etiketler.splice(0)) { t.view.parent && t.view.parent.removeChild(t.view); t.view.destroy({ children: true }); } }
  function izSil() { for (const c of izKap.removeChildren()) c.destroy({ children: true }); etiketler.length = 0; }
  // a drop joins its path: it shivers on its knot, then runs along the silk to the path's end cell (base: the amount multiplies)
  async function damlaKatil(o, hedefHucre) {
    const v = o.view, p0 = { x: v.x, y: v.y }, m = merkez(...hedefHucre);
    sesCal('drop_join', { semis: Math.min(10, Math.log(o.v) * 2) });
    await S.tween(T(0.22), (e, u) => v.position.set(p0.x + 2.5 * Math.sin(u * 40), p0.y), S.ease.linear || (k => k));
    await S.tween(T(0.3), (e, u) => { v.position.set(p0.x + (m.x - p0.x) * e, p0.y + (m.y - p0.y) * e - 30 * Math.sin(Math.PI * u)); v.scale.set(1 + 0.3 * Math.sin(Math.PI * u)); }, S.ease.inOut);
  }
  // drops near a path that did not join (one cell short): a small shiver (near miss told honestly: they stay where they are)
  function yakinTitre(yollar) {
    const yolHucre = new Set(); for (const p of yollar) for (const [c, r] of p.cells) yolHucre.add(c + ',' + r);
    const katilan = new Set(); for (const p of yollar) for (const [i, j] of p.drops) katilan.add(anahtar(i, j));
    for (const o of damlalar.values()) {
      if (katilan.has(anahtar(o.i, o.j))) continue;
      const n = [[o.j - 1, o.i - 1], [o.j, o.i - 1], [o.j - 1, o.i], [o.j, o.i]].filter(([c, r]) => yolHucre.has(c + ',' + r)).length;
      if (n === 1) { const v = o.view, x0 = v.x; S.tween(T(0.4), (e, u) => { v.x = x0 + 2 * Math.sin(u * 30) * (1 - u); }, S.ease.out).then(() => { v.x = x0; }); }
    }
  }

  // =====================================================================================================================
  // 5. the event player (math/OLAYLAR.md)
  // =====================================================================================================================
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  const kozaSayisi = ids => ids.filter(Boolean).reduce((n, col) => n + col.filter(x => x === 'S').length, 0);
  // tension only from what has stopped on screen: with 2 COCOONS showing the reels still turning slow down
  const BEKLENTI = { kosul: gorunen => kozaSayisi(gorunen) >= 2, tut: id => id === 'S' };
  const WIN_SES = x => (x >= 10 ? 'win_big' : x >= 2 ? 'win_mid' : 'win_small');
  const SYM_SES = { L1: 'sym_low', L2: 'sym_low', L3: 'sym_low', L4: 'sym_low', L5: 'sym_low', H5: 'sym_glasses', H4: 'sym_rose', H3: 'sym_vial', H2: 'sym_mask', H1: 'sym_chandelier' };
  void SYM_SES;

  const OLAY = {
    // Mystery Cocoon (first event of a Mystery round): NO card (hooks.mystery is never called) and the stage never looks at e.kind.
    // The buy spin tells the result: two cocoons land in columns 1 and 2, the rest column by column; 3 / 4 / 5 cocoons start
    // Duet / Black Opera / Opening Night and the bonus intro scene names it.
    async mystery() {
      st.mystery = true; SO.sayac.mystery = (SO.sayac.mystery || 0) + 1;
      kralice.tepki('react_small'); sesCal('queen_laugh', { delay: 0.1, vol: 0.8 });
      const p = ef(kralice.view, ...V(PENDANT[0], PENDANT[1])); S.Efekt.hale(p.x, p.y, { yaricap: 110 * durum.k, renk: 0xff5080, nabiz: 1.4, sure: 1.1 });
      await S.wait(T(0.35));
    },
    // a spin: the reels run to the engine's board (columns land left to right); the Queen plucks the web when the book says so
    // (pluck: base game; One Bite: she plucks the whole web); new drops run down the threads once the reels have stopped
    async reveal(e, sonraki, hooks) {
      const free = e.gameType === 'freegame';
      if (!free) hooks.spinStart({ first: st.ilk, free: false });
      st.ilk = false; st.son = e; st.kozaN = 0; st.spinAcik = true; st.kazandi = false; st.hedef = e.board;
      S.saat.slam(false); st.slam = false;
      hatSondurDur(); izSil(); tahta.kazancTemizle(true);
      // drops: the ones that stay (sticky acts) keep their knot; every other drop is gone
      const kal = new Set(e.drops.filter(d => !d.new).map(d => anahtar(d.i, d.j)));
      for (const o of [...damlalar.values()]) if (!kal.has(anahtar(o.i, o.j))) damlaSil(o, true);
      for (const d of e.drops) if (!d.new) { const o = damlalar.get(anahtar(d.i, d.j)); if (!o) damlaYap(d); else if (o.v !== d.v) damlaDeger(o, d.v, false); }
      if (e.queen != null) kraliceKoy(e.queen, false);
      const yeni = e.drops.filter(d => d.new), cek = e.pluck || (st.mod === 'bite' && yeni.length > 0);
      if (cek) { SO.sayac.pluckSpin = (SO.sayac.pluckSpin || 0) + 1; kralice.tepki('pluck'); }
      else if (kralice.durum === 'idle') kralice.tepki('spin');
      sesCal('reel_start', { vol: 0.8 });
      await tahta.don(e.board, { turbo: turboMu(), beklenti: durum.turbo === 2 ? null : BEKLENTI });
      antiKapat(0.08);
      kralice.bak(null);
      if (yeni.length) await damlaDusur(yeni);
      if (st.mystery && !free && st.kozaN < 3 && kralice.durum === 'idle') { kralice.tepki('sad'); sesCal('queen_sigh', { vol: 0.6 }); }
      if (!sonraki || sonraki.type !== 'paths') spinBitti(hooks, 0);
    },
    // the spin's silk paths: they glow from column 1 cell by cell (book order), the winners play their win clips; base game: the
    // drops on a path run to its end and multiply its amount; free spins / One Bite: the amount is the path pay (the Queen multiplies)
    async paths(e, sonraki, hooks) {
      const free = st.son && st.son.gameType === 'freegame', fsMod = st.son && st.son.queen != null;
      const sw = sonraki && sonraki.type === 'spinWin' ? sonraki : null;
      void free;
      const x = (sw ? sw.win : e.sum) / 100;
      sesCal(WIN_SES(x), { tier: x >= 10 ? 3 : x >= 2 ? 2 : 1 });
      const isik = tahta.kazanc(e.paths.map(p => ({ hucreler: p.cells, tur: 'kume', renk: IZ[p.sym] || 0xffd24a, izYap: () => null })), { turbo: turboMu() });
      yakinTitre(e.paths);
      const toplu = e.paths.length > 4, etiketli = e.paths.length <= 8;
      const bir = async (p, i) => {
        const y = yolParlat(p, T((toplu ? 0.32 : 0.45) + 0.035 * p.cells.length));
        await y.p;
        const son = yolSonu(p);
        const t = etiketli ? etiketKoy(son[0], son[1], p.pay) : null;
        // the drops this path joined
        const katil = p.drops.map(([i2, j2]) => damlalar.get(anahtar(i2, j2))).filter(Boolean);
        if (katil.length && !fsMod) {
          SO.sayac.katilma = (SO.sayac.katilma || 0) + 1;
          for (const o of katil) await damlaKatil(o, son);
          if (t) await t.say(p.pay, p.win, { sure: T(0.55 + 0.1 * Math.log10(Math.max(1, p.mult))), ses: 'count_tick', sesAralik: 80 });
          for (const o of katil) damlaSil(o, true);
          if (p.mult >= 10 && kralice.durum === 'idle') kralice.tepki('react_small');
          const q = hucreEf(son[0], son[1]); S.Efekt.sokHalkasi(q.x, q.y, { yaricap: 60 * durum.k, renk: 0xff4060, sure: 0.4 });
        } else if (katil.length) for (const o of katil) { const v = o.view, sc = v.scale.x; S.tween(T(0.3), (k, u) => v.scale.set(sc * (1 + 0.35 * Math.sin(Math.PI * u))), S.ease.out); sesCal('drop_join', { vol: 0.6, semis: Math.min(8, i) }); }
      };
      if (!toplu) for (let i = 0; i < e.paths.length; i++) await bir(e.paths[i], i);
      else await Promise.all(e.paths.map((p, i) => S.wait(i * T(0.08)).then(() => bir(p, i))));
      st.kazandi = true;
      const p0 = tahta.cellCenter(3, 2); kralice.bak(p0.x + TAHTA_M[0] - ORIGIN[0], p0.y + TAHTA_M[1] - ORIGIN[1]);
      await isik;
    },
    // free spins / One Bite: the joined drops fly in an arc to the Queen's Drop on her corset; each adds its value with a tick
    async collect(e) {
      const hedefG = sayacK.toGlobal({ x: 0, y: 0 }), hedef = damlaKap.toLocal(hedefG);
      let deger = e.from;
      if (e.drops.length) { SO.sayac.toplama++; kralice.tepki('bonus'); }
      const isler = e.drops.map(([i, j, v], k) => {
        const o = damlalar.get(anahtar(i, j)); if (!o) { deger += v; return Promise.resolve(); }
        damlalar.delete(anahtar(i, j));
        const w = o.view, p0 = { x: w.x, y: w.y };
        return S.wait(k * T(0.12)).then(() => {
          sesCal('collect_fly', { vol: 0.7, semis: Math.min(10, k * 2) });
          return S.tween(T(0.5), (q, u) => { w.position.set(p0.x + (hedef.x - p0.x) * q, p0.y + (hedef.y - p0.y) * q - 90 * Math.sin(Math.PI * u)); w.scale.set(1 - 0.35 * q); }, S.ease.inOut);
        }).then(() => {
          deger += v; kraliceKoy(deger, true); sesCal('queen_tick', { semis: Math.min(12, Math.log(deger) * 2) });
          const p = ef(kralice.view, ...V(PENDANT[0], PENDANT[1])); S.Efekt.patlat('isilti', p.x, p.y, { adet: 6, renk: [0xffffff, 0xff7090] }); S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 55 * durum.k, renk: 0xff4060, sure: 0.35 });
          w.parent && w.parent.removeChild(w); w.destroy({ children: true });
        });
      });
      await Promise.all(isler);
      kraliceKoy(e.queen, false);
    },
    // the spin's win: base game, the sum of the paths; free spins / One Bite, the paths' sum x the Queen's Drop (counted at the middle)
    async spinWin(e, sonraki, hooks) {
      if (e.queen > 1 && e.sum > 0 && st.son && st.son.queen != null) {
        const m = { x: 0, y: 0 }, t = konturSayi(44, { bicim: v => paraMetni(Math.round(v)) }); t.kur(e.sum); t.view.position.set(m.x, m.y); izKap.addChild(t.view);
        const x = konturSayi(30); x.kur('x' + e.queen); x.view.position.set(0, -52); izKap.addChild(x.view);
        etiketler.push(t, x);
        const v = t.view; v.scale.set(0.4); await S.tween(T(0.2), k => v.scale.set(0.4 + 0.6 * k), S.ease.out);
        await t.say(e.sum, e.win, { sure: T(0.6), ses: 'count_tick', sesAralik: 80 });
      }
      st.toplam += e.paid; st.kazandi = true; hooks.win({ total: st.toplam });
      const x = e.win / 100;
      if (x >= 20) kralice.tepki('react_big'); else if (x >= 2 && kralice.durum === 'idle') kralice.tepki('react_small');
      await S.wait(T(0.42));
      spinBitti(hooks, e.paid);
    },
    // Black Opera / Opening Night: every drop left on the web swells by its own base value
    async grow(e) {
      SO.sayac.buyume++; sesCal('grow');
      for (const [i, j, v] of e.drops) { const o = damlalar.get(anahtar(i, j)); if (o) damlaDeger(o, v, true); }
      agTitret(3, 0.5);
      await S.wait(T(0.4));
    },
    // cocoons that start a bonus: they beat under a pulsing light, the Queen draws breath, then the game's own intro scene
    async fsTrigger(e, sonraki, hooks) {
      st.bonus = e.kind; st.tabanKazanc = st.toplam;
      const B = BONUS[e.kind] || BONUS.duet;
      if (root.Ses && root.Ses.isit) root.Ses.isit(['bonus_trigger', 'bonus_intro', 'bonus_outro', 'curtain_swish', 'diva_high_note', 'playbill_drop', 'music:' + B.muzik]);
      sesCal('bonus_trigger');
      kralice.tepki('anticipate'); S.wait(T(0.5)).then(() => { if (st && st.bonus) sesCal('queen_inhale', { vol: 0.8 }); });
      if (e.bonus && e.bonus.length) {
        const isik = e.bonus.map(([c, r]) => { const q = tahta.cellRect(c, r), p = hucreEf(c, r), k = grup.scale.x; return S.Efekt.hucreVurgu({ x: p.x - q.w * k / 2, y: p.y - q.h * k / 2, w: q.w * k, h: q.h * k }, { renk: 0xff3050, nabiz: 2.4 }); });
        await tahta.kazanc({ hucreler: e.bonus, tur: 'kume', renk: 0xff3050, izYap: () => null }, { turbo: turboMu() });
        sesCal('cocoon_burst');
        for (const [c, r] of e.bonus) { const p = hucreEf(c, r); S.Efekt.patlat('tema', p.x, p.y, { adet: 8, doku: 'fx/silk_tuft', olcek: [0.12, 0.26].map(q => q * durum.k), hiz: [80, 220], yercekimi: 120 }); }
        for (const h of isik) h.kapat(0.3);
      }
      kralice.birak();
      st.fsOlay = e; st.girisBitti = false;
      await hooks.bonusStart({ kind: e.kind, spins: e.spins });
      if (!st.girisBitti) await bonusGecis(true, e);
    },
    fsSpin(e, sonraki, hooks) { hooks.fsSpin({ left: e.left }); hooks.spinStart({ first: false, free: true }); sesCal('fs_spin'); kraliceKoy(e.queen, false); },
    async retrigger(e, sonraki, hooks) {
      if (e.add > 0) { sesCal('retrigger'); hooks.retrigger({ added: e.add, left: e.left }); }
      kralice.tepki('react_small');
      const b = st.son && st.son.bonus; if (b && b.length) await tahta.kazanc({ hucreler: b, tur: 'kume', renk: 0xff3050, izYap: () => null }, { turbo: turboMu() });
    },
    // Opening Night under its floor: ENCORE, one more spin (the floor is written in the rules)
    async overtime(e, sonraki, hooks) {
      SO.sayac.uzatma = (SO.sayac.uzatma || 0) + 1;
      sesCal('encore'); kralice.tepki('react_big');
      hooks.retrigger({ added: 1, left: 1 });
      const m = tahtaMerkez(), t = spr('giris/title_encore', 360 * durum.k); S.katman.efekt.addChild(t); t.position.set(m.x, m.y);
      S.Efekt.patlat('isilti', m.x, m.y, { adet: 16, alan: [320 * durum.k, 90 * durum.k], renk: [0xffffff, 0xffd870] });
      await S.tween(T(0.9), (k, u) => { t.alpha = u < 0.75 ? Math.min(1, u * 5) : 1 - (u - 0.75) / 0.25; t.scale.set(360 * durum.k / t.texture.width * (0.7 + 0.3 * S.ease.back(Math.min(1, u * 3)))); }, S.ease.linear || (k => k));
      t.parent && t.parent.removeChild(t); t.destroy();
    },
    floorTopUp(e, sonraki, hooks) { st.toplam += e.add; hooks.win({ total: st.toplam }); sesCal('queen_tick'); },
    wincap(e, sonraki, hooks) { st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); S.Efekt.sarsinti(12 * durum.k, 0.5, { hedef: grup }); sesCal('max_win'); },
    async fsEnd(e, sonraki, hooks) {
      if (st.gec) { S.saat.skip(false); tahta.kazancTemizle(true); izSil(); if (st.tahta) tahta.koy(st.tahta); kraliceKoy(e.queen, false); }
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
      if (st.mod === 'bite') kraliceKoy(0, false);
    },
  };
  /* path glow and amounts fade after the spin: they hold a moment (1.1 s; 0.5 s in turbo / autoplay), then fade over 0.4 s */
  let hatGen = 0;
  function hatSondurDur() { hatGen++; izKap.alpha = 1; }
  function hatSondur() {
    const gen = ++hatGen, hizliMi = turboMu() || !!(st && st.ctx && st.ctx.auto), bekle = hizliMi ? 0.5 : 1.1, sure = hizliMi ? 0.3 : 0.4;
    S.wait(bekle, { ambient: true }).then(() => {
      if (gen !== hatGen || !tahta) return;
      tahta.kazancTemizle(false);
      return S.tween(sure, k => { if (gen !== hatGen) return; izKap.alpha = 1 - k; }, S.ease.sine, { ambient: true })
        .then(() => { if (gen !== hatGen) return; izSil(); izKap.alpha = 1; });
    });
  }
  function spinBitti(hooks, win) {
    if (!st.spinAcik) return; st.spinAcik = false;
    if (st.kazandi) hatSondur();
    const free = st.son && st.son.gameType === 'freegame';
    if (!st.kazandi) {
      hooks.spinEnd({ win: 0, total: st.toplam });
      if (!free) { durum.kayip++; if (durum.kayip >= 10 && kralice.durum === 'idle') { durum.kayip = 0; kralice.tepki('sad'); sesCal('queen_sigh', { vol: 0.5 }); } }
    } else { hooks.spinEnd({ win, total: st.toplam }); if (!free) durum.kayip = 0; }
    if (st.slam) S.saat.slam(false);
  }

  /* oynat(round, hooks, ctx): plays one round's events in order. round.events is the engine's book. */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [];
    st = { toplam: 0, ilk: true, bonus: null, tavan: false, gec: false, slam: false, kartli: false, tabanKazanc: 0, son: null, tahta: null, ctx: ctx || {},
      spinAcik: false, kazandi: false, mystery: false, mod: round.mode || (ctx && ctx.mode) || null };
    durum.mesgul = true; SO.sayac.tur++; S.saat.skip(false); S.saat.slam(false);
    if (st.mod === 'bite') kraliceKoy(E() ? E().T.biteQueen : 20, true);
    try {
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i];
        // a skipped bonus is NOT played faster: what is left is only added up (the board, the drops, the Queen's Drop follow)
        if (st.gec && st.bonus && e.type !== 'fsEnd') {
          if (e.type === 'spinWin') st.toplam += e.paid;
          else if (e.type === 'floorTopUp') st.toplam += e.add;
          else if (e.type === 'wincap') { st.tavan = true; st.toplam = e.win; }
          else if (e.type === 'reveal') { st.tahta = e.board; st.son = e; }
          else if (e.type === 'collect') kraliceKoy(e.queen, false);
          continue;
        }
        const h = OLAY[e.type]; say(e.type);
        if (h) await h(e, ev[i + 1], hooks); else console.warn('sahne-oyun: no handler for event "' + e.type + '"');
      }
    } finally {
      durum.mesgul = false; S.saat.skip(false); S.saat.slam(false); if (kutlama) kutlaBitir(); sayimBitir();
      if (antiAcik) antiKapat(0.1);
    }
  }

  // =====================================================================================================================
  // 6. transitions and celebrations
  // =====================================================================================================================
  function muzik(ad) { durum.muzik = ad; SO.sesGunluk['music:' + ad] = (SO.sesGunluk['music:' + ad] || 0) + 1; if (root.Ses && root.Ses.muzik) root.Ses.muzik(ad); }
  // the bonus look of the stage (state, music, colour grade, the Queen's Drop lit), set while something covers the screen
  function bonusGorunum(e) {
    SO.sayac.gecis++;
    const B = BONUS[e.kind] || BONUS.duet;
    durum.bonus = e.kind; tahta.kazancTemizle(true); hatSondurDur(); izSil(); damlalarTemizle();
    muzik(B.muzik); kraliceKoy(e.queen, false); agCiz(0, 0);
  }
  async function bonusGecis(ac, e) {
    const B = BONUS[e.kind] || BONUS.duet;
    if (ac) {
      sesCal('curtain_swish');
      await S.Efekt.gecis.perde({ yon: 'yatay', renk: 0x5a0c1c, sure: T(0.45), acSure: T(0.55), bekle: 0.25, orta: () => bonusGorunum(e) });
      S.Efekt.gecis.renk(B.ton[0], { guc: B.ton[1], vinyet: B.ton[2], sure: 0.6 });
      kralice.tepki('bonus');
    } else {
      SO.sayac.gecis++;
      sesCal('curtain_swish');
      await S.Efekt.gecis.perde({ yon: 'yatay', renk: 0x5a0c1c, sure: T(0.4), acSure: T(0.5), orta: () => {
        durum.bonus = null; hatSondurDur(); tahta.kazancTemizle(true); izSil(); damlalarTemizle(); muzik('base'); kraliceKoy(0, false); agCiz(0, 0);
      } });
      S.Efekt.renkKatmani().sifirla(0.5);
    }
  }

  // =====================================================================================================================
  // 7. The bonus intro scene (kit 0.3.1 oyun.bonusGiris): the same proscenium, larger, with the act's stage behind it.
  //    t 0.0  the house curtains (closed across the opening) part; the Queen draws breath (anticipate)            curtain_swish
  //    t 0.7  the Queen opens her arms and sings her high note; spotlights flare, dew rains on the stage     diva_high_note
  //    t 1.15 the act's playbill drops on two silk threads from under the valance, swings and settles          playbill_drop
  //    t 1.7  the act's painted name stamps on the playbill (ring, sparkle); then the spin count             bonus_intro
  //    Painted name (giris/title_*), the kit's painted digits counted by ctx.say, painted "FREE SPINS" (giris/title_fs).
  //    Everything is a function of the scene time t: a tap jumps t to the end (ctx.atla), ctx.hizli starts there. The scene holds
  //    its last frame (a slow glow breathes) until girisBitti takes it away.
  // =====================================================================================================================
  const GIRIS = { sure: 2.5, perde: [0.0, 0.7], nota: 0.7, afis: [1.15, 0.5], ad: 1.7, sayi: 1.85 };
  const TITLE = { aria: 'giris/title_aria', duet: 'giris/title_duet', finale: 'giris/title_finale', black: 'giris/title_black', hidden: 'giris/title_opening', bite: 'giris/title_bite' };
  let giris = null, toplam = null;
  function sahneKur(kind, mod) {
    const P = PX(), B = BONUS[kind] || BONUS.duet, v = Y.gorunen;
    const kok = new P.Container(); kok.label = mod ? 'toplam' : 'giris'; S.katman.ust.addChild(kok);
    const zemin = new P.Sprite(P.Texture.WHITE); zemin.tint = 0x07030a; zemin.position.set(v.x - 4, v.y - 4); zemin.width = v.w + 8; zemin.height = v.h + 8; kok.addChild(zemin);
    // the opera house plate behind, dimmed and tinted with the act's light
    const port = durum.port, W = port ? 720 : 1280, H = port ? 1280 : 720, pl = spr(port ? 'bg/far_port' : 'bg/far_land', 0, { ax: 0.5, ay: 0.5 });
    const ks = Math.max(v.w / W, v.h / H) * 1.08; pl.scale.set(W * ks / pl.texture.width); pl.position.set(v.x + v.w / 2, v.y + v.h / 2); pl.tint = 0x6a5a70; kok.addChild(pl);
    const cam = new P.Container(); kok.addChild(cam);
    // the composition: the same box as on the play screen (the free area above the bar), a little bigger
    const f = SO.serbest || { x: v.x, y: v.y, w: v.w, h: v.h * 0.87 }, E_ = ERISIM || { ust: 6 }, ust = Math.min(6, E_.ust - 4);
    const s = Math.min(f.w * 0.98 / 760, f.h / (KUTU.alt - ust)) * (port ? 1 : 1.02);
    const grupS = new P.Container(); cam.addChild(grupS); grupS.scale.set(s); grupS.position.set(f.x + f.w / 2 - 640 * s, f.y + f.h - KUTU.alt * s);
    const fo = { x: f.x + f.w / 2, y: f.y + f.h * 0.42 }; cam.pivot.set(fo.x, fo.y); cam.position.set(fo.x, fo.y);
    // beams behind the proscenium
    const isin = [-0.35, 0.35, 0].map((r, i) => { const b = spr('fx/beam', 420 * s, { ax: 0.5, ay: 0 }); b.blendMode = 'add'; b.tint = i === 2 ? 0xfff0d0 : B.renk; b.alpha = 0; b.position.set(fo.x + (i - 1) * 260 * s, v.y - 40); b.rotation = r; cam.addChildAt(b, 0); return b; });
    const k = S.Kukla.olustur(SO.maskotTanim, { tohum: 51 }); k.boyut(SO.maskotTanim.size[0], SO.maskotTanim.size[1]); k.view.position.set(ORIGIN[0], ORIGIN[1]); grupS.addChild(k.view);
    // the stage inside the opening (masked by it): the backdrop in the act's light, the house curtains, the playbill
    const ic = new P.Container(); ic.label = 'sahneIc'; k.araya(ic, 0.6);
    const mask = new P.Graphics().rect(...V(OPENING.x, OPENING.y), OPENING.w, OPENING.h).fill(0xffffff); k.araya(mask, 0.6); ic.mask = mask;
    const fon = spr('board/backdrop', OPENING.w, { ax: 0, ay: 0 }); fon.scale.y = OPENING.h / fon.texture.height; fon.position.set(...V(OPENING.x, OPENING.y)); fon.tint = 0x8a7a90; ic.addChild(fon);
    const sahneIsik = spr('fx/glow', 640); sahneIsik.blendMode = 'add'; sahneIsik.tint = B.renk; sahneIsik.alpha = 0; sahneIsik.position.set(...V(640, 420)); ic.addChild(sahneIsik);
    const yagmur = new P.Container(); ic.addChild(yagmur);
    const afis = new P.Container(); afis.label = 'afis'; ic.addChild(afis);
    const AW = 248, kag = spr('giris/playbill', AW, { ax: 0.5, ay: 0 }), AH = kag.height; afis.addChild(kag);
    const ip = new P.Graphics(); ic.addChildAt(ip, ic.getChildIndex(afis));
    const ad = spr(TITLE[kind] || TITLE.duet, 0); { const t = ad.texture; ad.scale.set(Math.min(196 / t.width, 64 / t.height)); } ad.position.set(0, AH * 0.26); afis.addChild(ad);
    const sayiK = new P.Container(); sayiK.position.set(0, AH * 0.56); afis.addChild(sayiK);
    const sv = S.Efekt.sayi(rakam, { yukseklik: 78, aralik: -0.06, hizala: 0.5 }); sayiK.addChild(sv.view);
    const fsY = spr('giris/title_fs', 0); fsY.scale.set(Math.min(188 / fsY.texture.width, 36 / fsY.texture.height)); fsY.position.set(0, AH * 0.8); afis.addChild(fsY);
    const perde = [spr('bg/curtain_L', 0, { ax: 1, ay: 0 }), spr('bg/curtain_R', 0, { ax: 0, ay: 0 })];
    perde.forEach((p, i) => { p.scale.set((OPENING.h + 40) / p.texture.height * 1.0); p.scale.x = (OPENING.w / 2 + 40) / p.texture.width; p.position.set(...V(640, OPENING.y - 20)); ic.addChild(p); });
    const cer = spr('board/frame', FRAME.w, { ax: 0, ay: 0 }); cer.scale.y = FRAME.h / cer.texture.height; cer.position.set(...V(FRAME.x, FRAME.y)); k.araya(cer, SO.maskotTanim.frameZ || 1.0);
    const fxK = new P.Container(); fxK.label = 'girisFx'; cam.addChild(fxK);
    const flas = new P.Sprite(P.Texture.WHITE); flas.position.set(v.x - 4, v.y - 4); flas.width = v.w + 8; flas.height = v.h + 8; flas.alpha = 0; flas.blendMode = 'add'; kok.addChild(flas);
    const g = { kind, B, kok, cam, grupS, s, v, k, ic, fon, sahneIsik, yagmur, afis, AH, ip, ad, adS: ad.scale.x, sv, sayiK, fsY, perde, isin, fxK, flas, t: 0, h: 0, son: GIRIS.sure, temiz: [], sayiBitti: false, atlandi: false, toplam: !!mod };
    g.afisY = OPENING.y + 18 - ORIGIN[1];
    // dew beads for the rain on the stage (pooled sprites, a function of t)
    g.damla = Array.from({ length: kind === 'hidden' ? 22 : 14 }, (_, i) => { const d = spr(i % 5 === 0 ? 'sym/DROP_RED' : i % 3 === 0 ? 'sym/DROP_VIOLET' : 'sym/DROP', 18 + (i * 7) % 14); d.x0 = -250 + (i * 97) % 500; d.t0 = (i * 0.37) % 1.6; d.alpha = 0; yagmur.addChild(d); return d; });
    sv.kur(String(SO._girisSpins || 0));
    return g;
  }
  // draw the scene at time t (h: the hold clock after the end)
  function sahneCiz(g, t, h) {
    const P0 = GIRIS.perde, u = S.ease.inOut(adim(t, P0[0] + 0.05, P0[1] - 0.05)), Ac = g.toplam ? 1 : u;
    g.perde[0].position.set(...V(640 - 290 * Ac, OPENING.y - 20)); g.perde[1].position.set(...V(640 + 290 * Ac, OPENING.y - 20));
    g.perde[0].skew.x = 0.06 * Math.sin(Math.PI * Ac); g.perde[1].skew.x = -0.06 * Math.sin(Math.PI * Ac);
    const n = adim(t, GIRIS.nota, 0.4), nh = g.toplam ? 1 : n;
    g.fon.tint = lerpRenk(0x4a3a50, g.kind === 'hidden' ? 0xfff0d8 : 0xd8c8e0, S.ease.out(nh));
    g.sahneIsik.alpha = 0.5 * nh + (t >= g.son ? 0.08 * Math.sin(h * 1.6) : 0);
    g.isin.forEach((b, i) => { b.alpha = (i === 2 ? 0.16 : 0.3) * nh * (0.85 + 0.15 * Math.sin(h * 1.3 + i)); b.rotation = [-0.35, 0.35, 0][i] + 0.08 * Math.sin((t + h) * 0.9 + i * 2); });
    for (const d of g.damla) { const q = ((t + h) * 0.55 + d.t0) % 1.6 / 1.6; d.position.set(d.x0 + 10 * Math.sin(q * 6 + d.t0 * 3), -230 + 520 * q); d.alpha = nh * Math.min(1, q * 6) * (1 - Math.max(0, (q - 0.85) / 0.15)) * 0.9; }
    // the playbill: drops from under the valance, swings on its threads, settles
    const A = GIRIS.afis, a = g.toplam ? 1 : adim(t, A[0], A[1]), ae = S.ease.back ? S.ease.back(a) : a;
    const yTop = g.afisY + (g.toplam ? -6 : 0), y = yTop - 560 * (1 - ae), sw = g.toplam ? 0 : 0.06 * Math.exp(-Math.max(0, t - A[0] - A[1]) * 2.2) * Math.sin(Math.max(0, t - A[0] - A[1]) * 7);
    g.afis.position.set(0, y); g.afis.rotation = sw + (t >= g.son || g.toplam ? 0.012 * Math.sin(h * 1.1) : 0);
    const kx = AWH(g) / 2 - 18, c = Math.cos(g.afis.rotation), sn = Math.sin(g.afis.rotation);
    g.ip.clear().moveTo(-kx, OPENING.y - 40 - ORIGIN[1]).lineTo(-kx * c, y - kx * sn + 6).moveTo(kx, OPENING.y - 40 - ORIGIN[1]).lineTo(kx * c, y + kx * sn + 6).stroke({ width: 1.5, color: 0xf0e8ff, alpha: 0.8 });
    const b = g.toplam ? 1 : adim(t, GIRIS.ad, 0.24); g.ad.alpha = Math.min(1, b * 3); g.ad.scale.set(g.adS * (1 + 0.6 * (1 - (S.ease.back ? S.ease.back(b) : b))));
    const cs = g.toplam ? 0 : adim(t, GIRIS.sayi, 0.22); g.sayiK.alpha = g.fsY.alpha = Math.min(1, cs * 2.5); g.sayiK.scale.set((g.nab || 1) * (0.6 + 0.4 * (S.ease.back ? S.ease.back(cs) : cs)));
    g.cam.scale.set(1 + 0.05 * S.ease.sine(adim(t, 0, g.son)));
  }
  const AWH = () => 248;
  const lerpRenk = (a, b, k) => { const c = (x, s) => (x >> s) & 255, m = s => Math.round(c(a, s) + (c(b, s) - c(a, s)) * k) << s; return m(16) | m(8) | m(0); };
  function sahneOlay(g, t0, t1) {
    const ge = a => a > t0 && a <= t1;
    if (ge(0.001) || (t0 <= 0 && t1 >= 0 && !g.ilk)) { g.ilk = true; sesCal('curtain_swish'); g.k.tepki('anticipate'); }
    if (ge(GIRIS.nota)) {
      g.k.birak(); g.k.tepki('bonus'); sesCal('diva_high_note');
      const p = g.fxK.toLocal(g.grupS.toGlobal({ x: 640, y: 70 })); S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 200 * g.s, renk: g.B.renk, sure: 0.6, katman: g.fxK });
      S.Efekt.patlat('isilti', p.x, p.y, { adet: 16, alan: [300 * g.s, 120 * g.s], renk: [0xffffff, g.B.renk], katman: g.fxK });
    }
    if (ge(GIRIS.afis[0])) sesCal('playbill_drop');
    if (ge(GIRIS.ad)) {
      sesCal('bonus_intro'); const p = g.fxK.toLocal(g.ad.toGlobal({ x: 0, y: 0 }));
      S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 160 * g.s, renk: g.B.renk, sure: 0.5, katman: g.fxK });
      S.Efekt.patlat('isilti', p.x, p.y, { adet: 14, alan: [200 * g.s, 70 * g.s], renk: [0xffffff, g.B.renk], katman: g.fxK });
    }
  }
  function sahneSil(g) {
    if (!g) return;
    if (g.dur) g.dur();
    for (const h of g.temiz) try { h.kapat(0); } catch (e) {}
    try { g.k.yokEt(); } catch (e) {}
    if (g.kok.parent) g.kok.parent.removeChild(g.kok);
    g.kok.destroy({ children: true });
  }
  /* SO.giris(ctx) -> Promise: the scene plays and resolves when it holds its last frame (and the count has finished) */
  SO.giris = function (ctx) {
    ctx = ctx || {};
    if (giris) { sahneSil(giris); giris = null; }
    SO.sayac.giris = (SO.sayac.giris || 0) + 1;
    const kind = BONUS[ctx.kind] ? ctx.kind : 'duet', n = ctx.spins | 0;
    SO._girisSpins = n;
    const g = giris = sahneKur(kind);
    g.ctx = ctx;
    const sayiYaz = (val, bitti) => { if (g.kok.destroyed) return; g.sv.kur(String(g.atlandi ? n : val)); if (!bitti && !g.atlandi) g.nab = 1.12; if (bitti) { g.sayiBitti = true; g.nab = 1; } };
    let coz; const p = new Promise(r => { coz = r; });
    const sayimBasla = () => { if (g.sayimBasladi) return; g.sayimBasladi = true; const q = ctx.say ? ctx.say(sayiYaz) : null; Promise.resolve(q).then(() => { g.sayiBitti = true; g.nab = 1; }); };
    const son = () => { g.atlandi = true; g.sv.kur(String(n)); if (!g.sayimBasladi) { g.sayimBasladi = true; g.sayiBitti = true; } g.k.tepki('bonus'); g.t = g.son; sahneCiz(g, g.son, 0); };
    if (ctx.atla) ctx.atla(() => { if (giris === g && g.t < g.son) son(); });
    if (ctx.hizli) { sayimBasla(); son(); g.sayiBitti = true; }
    else sahneCiz(g, 0, 0);
    g.dur = S.every(dt => {
      if (g.kok.destroyed) return;
      const d = dt / 1000;
      if (g.t < g.son) { const t0 = g.t; g.t = Math.min(g.son, g.t + d); sahneOlay(g, t0 === 0 ? -1 : t0, g.t); if (g.t >= GIRIS.sayi) sayimBasla(); if (g.nab > 1) g.nab = Math.max(1, g.nab - d * 1.2); sahneCiz(g, g.t, 0); }
      else { g.h += d; if (g.nab > 1) g.nab = Math.max(1, g.nab - d * 1.2); sahneCiz(g, g.t, g.h); }
      if (g.t >= g.son && g.sayiBitti && coz) { const c = coz; coz = null; c(); }
    }, { ambient: false });
    if (ctx.hizli && coz) { const c = coz; coz = null; c(); }
    return p;
  };
  /* SO.girisBitti({ kind, hizli }) -> Promise: after the player's tap. The board switches to the act's look under the scene, then
     the scene lifts (a push in and a fade, 0.6 s); the Queen on the arch sings, the Queen's Drop lights with its start value. */
  SO.girisBitti = async function (o) {
    o = o || {};
    const g = giris, e = st && st.fsOlay;
    if (e && !st.girisBitti) {
      st.girisBitti = true; bonusGorunum(e);
      const B = BONUS[e.kind] || BONUS.duet;
      S.Efekt.gecis.renk(B.ton[0], { guc: B.ton[1], vinyet: B.ton[2], sure: o.hizli ? 0 : 0.6 });
    }
    if (!g) return;
    if (o.hizli) { sahneSil(g); giris = null; return; }
    const c0 = g.cam.scale.x;
    await S.tween(0.6, k => { if (g.kok.destroyed) return; g.kok.alpha = 1 - k; g.cam.scale.set(c0 + 0.12 * k); }, S.ease.quadIn);
    sahneSil(g); if (giris === g) giris = null;
    if (e) {
      kralice.tepki('bonus');
      const p = ef(kralice.view, ...V(PENDANT[0], PENDANT[1])), B = BONUS[e.kind] || BONUS.duet;
      S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 140 * durum.k, renk: B.renk, sure: 0.6 }); kraliceKoy(e.queen, true);
    }
  };
  SO.girisDurum = () => giris ? { kind: giris.kind, t: giris.t, son: giris.son, sayiBitti: giris.sayiBitti, atlandi: giris.atlandi } : null;
  SO.girisAdim = t => { if (giris) { if (t >= giris.son) giris.atlandi = true; giris.t = Math.min(giris.son, t); sahneCiz(giris, giris.t, 0); } };

  /* ---- the bonus total scene (kit 0.3.3 oyun.sayimSahnesi): the act's stage at its held frame, curtains open, the playbill
     raised to the top of the opening with the act's name; the KIT writes the amount on the line we give it (ctx.yer) over the
     dark stage; the Queen sings when the count ends; applause; MAX WIN adds rays behind her. */
  SO.sayimSahnesi = function (tur, ctx) {
    ctx = ctx || {};
    if (tur !== 'bonustotal') return Promise.resolve();
    if (toplam) { sahneSil(toplam); toplam = null; }
    SO.sayac.toplam = (SO.sayac.toplam || 0) + 1;
    const kind = BONUS[ctx.kind] ? ctx.kind : 'duet';
    const g = toplam = sahneKur(kind, true);
    g.sayiK.visible = g.fsY.visible = false; g.afis.scale.set(0.74); g.afisY = OPENING.y - 4 - ORIGIN[1];
    g.t = g.son;
    // the kit's amount line: the middle of the opening's lower half, in screen fractions
    try { const q = g.grupS.toGlobal({ x: 640, y: 470 }), yy = q.y / (root.innerHeight || 720); if (ctx.yer) ctx.yer(sinir(yy, 0.4, 0.8)); } catch (e) {}
    const GIR = ctx.otomatik ? 0.7 : 1.2; let u = ctx.hizli ? GIR : 0, h = 0, coz;
    const p = new Promise(r => { coz = r; });
    g.u = () => u;
    const ciz = () => { sahneCiz(g, g.son, h); g.kok.alpha = S.ease.out(adim(u, 0, 0.35)); g.cam.scale.set(1.05 + 0.06 * (1 - S.ease.out(adim(u, 0, GIR)))); };
    const olay = (u0, u1) => {
      const ge = a => a > u0 && a <= u1;
      if (ge(0.1)) { g.k.tepki('bonus'); sesCal('fs_end_applause', { vol: 0.8 }); }
      if (ge(0.3)) { const q = g.fxK.toLocal(g.grupS.toGlobal({ x: 640, y: 150 })); S.Efekt.patlat('tema', q.x, q.y, { adet: 22, doku: 'fx/petal', olcek: [0.18, 0.34].map(z => z * g.s), hiz: [60, 200], yercekimi: 160, alan: [520 * g.s, 40 * g.s], katman: g.fxK }); }
      if (ctx.capped && ge(0.4)) { const q = g.fxK.toLocal(g.grupS.toGlobal({ x: 640, y: 90 })); g.temiz.push(S.Efekt.isinlar(q.x, q.y, { yaricap: 520 * g.s, renk: 0xffd890, alfa: 0.4, adet: 14, donus: 0.08, katman: g.fxK })); sesCal('max_win'); }
    };
    if (ctx.sayim) ctx.sayim((tutar, bitti) => {
      if (!bitti || g.kok.destroyed || toplam !== g) return;
      g.k.tepki('react_big'); sesCal('diva_high_note', { vol: 0.7 });
      const q = g.fxK.toLocal(g.grupS.toGlobal({ x: 640, y: 80 })); S.Efekt.sokHalkasi(q.x, q.y, { yaricap: 180 * g.s, renk: g.B.renk, sure: 0.5, katman: g.fxK });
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
  SO.sayimSahnesiBitti = async function (tur, o) {
    o = o || {}; const g = toplam; if (!g) return;
    if (!o.hizli) { const c0 = g.cam.scale.x; await S.tween(0.5, k => { if (g.kok.destroyed) return; g.kok.alpha = 1 - k; g.cam.scale.set(c0 + 0.1 * k); }, S.ease.quadIn); }
    sahneSil(g); if (toplam === g) toplam = null;
  };
  SO.toplamDurum = () => toplam ? { kind: toplam.kind, u: toplam.u() } : null;

  // the shell's tier steps (BIG -> MEGA -> EPIC): the Queen sings again, the Queen's Drop flares
  function kademe() {
    if (!kutlama) return; kralice.tepki('react_big');
    const p = ef(kralice.view, ...V(PENDANT[0], PENDANT[1])); S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 220 * durum.k, renk: 0xffc0e0, sure: 0.6 }); S.Efekt.patlat('isilti', p.x, p.y, { adet: 18, alan: [200, 200] });
  }
  /* kutla(x, kart): while the shell's card is open, the stage celebrates behind it in proportion to the win:
     the Queen sings, spotlights behind the proscenium, dew drops rain from the foot of the stage */
  async function kutla(x, kart) {
    if (!(x >= SO.esikler.big) || st.gec) { await kart; return; }
    SO.sayac.kutlama++;
    const m = tahtaMerkez(), alt = ef(tahtaKap, 0, GRID.h / 2 + 20);
    kralice.tepki('react_big');
    kutlama = { isin: S.Efekt.isinlar(m.x, m.y, { yaricap: 600 * durum.k, renk: 0xffc8e8, alfa: 0.4, katman: S.katman.arka }),
      cesme: S.Efekt.paraCesmesi(alt.x, alt.y, { kazanc: x, sure: 30, doku: 'sym/DROP_RED', kenar: 'sym/DROP_RED', cevir: [0, 0], olcek: [0.26, 0.42], aci: [-0.35, 0.35], donus: [-1.2, 1.2] }) };
    S.Efekt.sarsinti(x >= SO.esikler.epic ? 10 : 5, 0.4, { hedef: grup });
    try { await kart; } finally { kutlaBitir(); }
  }
  function kutlaBitir() { const k = kutlama; kutlama = null; if (!k) return; if (k.cesme && k.cesme.durdur) k.cesme.durdur(); if (k.isin) k.isin.kapat(0.4); }

  /* idle: every 7-12 s of calm (no round, base state) one of the Queen's little acts; the first comes ~3 s after the game opens,
     and it is the pluck (the signature move, seen in the first seconds): she plucks the web, it trembles, no drops fall */
  let bostaKurulu = false;
  function bostaPluck() {
    if (!kralice || durum.mesgul || durum.bonus || kralice.durum !== 'idle') return false;
    SO.sayac.pluckBosta++; st = st || {}; const eski = st.bostaPluck; st.bostaPluck = true; kralice.tepki('pluck');
    S.wait(1.2, { ambient: true }).then(() => { if (st) st.bostaPluck = eski; });
    return true;
  }
  function bostaKur() {
    if (bostaKurulu) return; bostaKurulu = true;
    let n = 0;
    const dongu = () => S.wait(n === 0 ? 3 : 7 + Math.random() * 5, { ambient: true }).then(() => {
      if (kralice && !durum.mesgul && !durum.bonus && kralice.durum === 'idle' && SO.basladi) {
        const sec = n === 0 ? 'pluck' : (n % 3 === 1 ? 'pluck' : Math.random() < 0.5 ? 'react_small' : 'bak');
        if (sec === 'pluck') bostaPluck();
        else if (sec === 'react_small') kralice.tepki('react_small');
        else { const c = Math.floor(Math.random() * COLS), p = tahta.cellCenter(c, 2); kralice.bak(p.x + TAHTA_M[0] - ORIGIN[0], p.y + TAHTA_M[1] - ORIGIN[1]); S.wait(1.6, { ambient: true }).then(() => kralice.bak(null)); }
        SO.sayac.bostaHal++; n++;
      }
      dongu();
    });
    dongu();
  }

  // ---- what the shell tells the stage ----
  function slam() { if (!st || st.slam) return; st.slam = true; antiKapat(0.08); tahta.slam(); S.saat.slam(true); }
  function skip() { if (!st || !st.bonus) return; st.gec = true; antiKapat(0.08); tahta.slam(); S.saat.skip(true); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; tahta.turbo = turboMu(); S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 1.8 : durum.turbo === 1 ? 1.25 : 1)); }
  function bosta(d) { if (kralice && d === 'bosta' && kralice.durum !== 'idle' && !durum.mesgul) kralice.birak(); }
  // no ambience bed (a steady hiss under everything is a review fault): the house's sounds are single events
  function basla() { SO.basladi = true; if (root.Ses && root.Ses.ortam) root.Ses.ortam(null); }

  Object.assign(SO, { yukle, yerlestir, oynat, slam, skip, hiz, bosta, basla, kutu, OLAY, SEMBOLLER, sesKoprusu, kabukSesi, kraliceKoy, agTitret, bostaPluck, pluckTel });
  Object.defineProperties(SO, { tahta: { get: () => tahta }, maskot: { get: () => kralice }, durum: { get: () => durum }, grup: { get: () => grup }, damlalar: { get: () => damlalar } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
