/* sahne-oyun.js — Medusa Statuary (AW31): the stage, built on the shared stage core (game/sahne/, a copy of kits/sahne).
   A marble temple terrace at golden dusk. The board is a marble statue plinth (frame.webp, 6 x 5 cells of 88 px). Medusa
   (one kukla puppet, game/assets/maskot.json) lies over its top-right corner: her tail runs BEHIND the plinth, her arms,
   body and head are in front (the frame and the board are put between her parts with Kukla.araya, z -20).
   The mechanic the player must read on the first spin (math/OLAYLAR.md):
     a line (row or column) pays its best run of 3-6  ->  the run lights as a band, the amount on it
     Medusa looks  ->  her eyes glow gold, two snakes strike toward the board, a gold gaze flies from her eyes to ONE symbol
     of every paying run, which turns to stone: the coloured picture cross-fades into its stone twin while it shrinks onto
     a plinth that rises under it; the plinth carries the multiplier in big painted numerals (x2 ... x1000)
     old statues in a paying run climb a rung: their number punches up, bigger and hotter the higher it is
     the rest of the board re-spins while new statues are made; statues stay (sticky, on an opaque niche)
     1. SahneOyun.yukle()      Sahne.kur + textures + clip definitions + background + Medusa + plinth board
     2. SahneOyun.yerlestir()  fits the scene into the free area the shell reports (16:9 as composed by the art agent;
                               9:16: the board low and wide, Medusa above its top-right corner, the logo top-left)
     3. SahneOyun.oynat()      the event player: one handler per engine event, in the book's order
   The stage never touches the bar, the balance or a card: it calls the hooks the shell hands to playRound (ui-core API.md §3).
   It never formats money: SahneOyun.para is set by oyun.js (the shell's formatter, every decimal the RGS pays). */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const PX = () => root.PIXI, E = () => root.Motor;
  const SEMBOLLER = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1', 'W', 'S'];
  const DOLGU = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1', 'L1', 'L3', 'L5'];   // the spinning strip never shows a Wild or a Bonus
  const ART = { L1: 'ten', L2: 'j', L3: 'q', L4: 'k', L5: 'a', H4: 'grapes', H3: 'mirror', H2: 'lyre', H1: 'helmet', W: 'wild', S: 'bonus' };
  const IZ = { L1: 0x5fc8ff, L2: 0xb8f03a, L3: 0xff4fc0, L4: 0xff8a2a, L5: 0xffd23a, H4: 0xb05cff, H3: 0xd8f6ff, H2: 0xffcf5a, H1: 0xff6a4a, W: 0x3fe08a, S: 0xc28cff };
  const COLS = 6, ROWS = 5, C = 88, ZEMIN = 0x01312d, ALTIN = 0xffd257;
  // the composition (design px of the 1280 x 720 picture the art agent composed; game/assets/art/sahne.json)
  const CER = { x: 328, y: 34, w: 623, h: 600 }, REEL = { x: 381, y: 122, w: 528, h: 440 }, MERKEZ = { x: 645, y: 342 };
  const MO = { x: 1082.5, y: 211 }, MBOX = [894, 6, 1271, 416];                 // Medusa's origin (centre of her rest box) and box
  const LOGO = { x: 14, y: 8, w: 275 };
  const BONUS = {   // each bonus its own light, emblem and music
    garden: { renk: 0x7fe0a0, perde: 0x0b2a22, ton: [0x1e5a48, 0.18, 0.38], amblem: 'bonus/stone_garden', muzik: 'bonus', gece: false },
    glare: { renk: 0xffd257, perde: 0x2a1a08, ton: [0x5a3a10, 0.26, 0.48], amblem: 'bonus/gorgon_glare', muzik: 'bonus', gece: true },
    unveiled: { renk: 0xff7ad8, perde: 0x2a0a26, ton: [0x6a1a5a, 0.3, 0.52], amblem: 'bonus/unveiled', muzik: 'hidden', gece: true },
  };
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));
  const OLAY_SES = {   // engine event -> the sounds its handler plays (tools/checks.js kurulum compares them with the manifests)
    mystery: ['mystery_stare'], glance: ['glance_sweep', 'gaze'],
    reveal: ['reel_stop', 'respin_go', 'eye_land_a', 'eye_land_b', 'eye_land_c', 'anticipation', 'fs_spin', 'counter_reset'],
    win: ['line_win', 'win_small', 'win_mid', 'win_big', 'mult_show', 'sym_helmet', 'sym_lyre', 'sym_mirror', 'sym_grapes', 'sym_wild', 'count_tick'],
    petrify: ['gaze', 'petrify', 'plinth_up', 'hiss'], spinEnd: ['crumble'], trigger: ['bonus_trigger'],
    fsTrigger: ['bonus_intro', 'music:bonus', 'music:hidden', 'petrify'], floor: ['floor_up'], wincap: ['max_win'],
    fsEnd: ['bonus_outro', 'crumble', 'music:base'], finalWin: ['bigwin_big', 'bigwin_mega', 'bigwin_epic', 'count_loop', 'count_end', 'laugh'],
    bosta: ['hiss', 'ambience'],
  };

  const SO = { hazir: false, para: v => String(v), esikler: { big: 20, mega: 50, epic: 200 }, OLAY_SES, C,
    sayac: { tur: 0, olay: {}, kutlama: 0, gecis: 0, taslasma: 0, tirmanis: 0, ufalanma: 0, bakis: 0, pegasus: 0, bonusGoz: [] }, sesGunluk: {} };
  let Y = null, tahta = null, medusa = null, komp = null, grup = null, cerceve = null, logo = null, bolge = null, rakam = null, arka = null;
  let durum = { bonus: null, turbo: 0, hizli: false, mesgul: false, port: false, k: 1, muzik: 'base', heykel: 0 };
  let st = null, kutlama = null;
  const heykeller = new Map();                                     // 'c,r' -> statue actor
  const anah = (c, r) => c + ',' + r;
  const turboMu = () => durum.turbo > 0 || durum.hizli;
  const T = s => (turboMu() ? s * 0.5 : s);                      // presentation time under turbo
  const hucreEf = (c, r) => tahta.cellIn(c, r, S.katman.efekt);
  const ef = (kap, x, y) => S.katman.efekt.toLocal(kap.toGlobal({ x, y }));
  const tahtaMerkez = () => ef(grup, MERKEZ.x, MERKEZ.y);
  const gozEf = () => { const p = medusa.nokta('glowL'), q = medusa.nokta('glowR'); return ef(medusa.view, (p.x + q.x) / 2, (p.y + q.y) / 2); };

  // =====================================================================================================================
  // 1. loading and building
  // =====================================================================================================================
  const DOSYALAR = ['bg/far.jpg', 'bg/far_night.jpg', 'bg/mid', 'bg/cypress0', 'bg/cypress1', 'bg/cypress2', 'bg/cloud0', 'bg/cloud1', 'bg/cloud2',
    'bg/pegasus_body', 'bg/pegasus_wing', 'bg/tail_tip', 'frame', 'logo',
    'bonus/one_glance', 'bonus/stone_garden', 'bonus/gorgon_glare', 'bonus/unveiled', 'bonus/mystery_stare', 'bonus/petrify_burst',
    'sym/plinth', 'sym/helmet_body', 'sym/helmet_crest', 'sym/wild_body', 'sym/wild_head', 'sym/bonus_body', 'sym/bonus_eye']
    .concat(Object.values(ART).map(a => 'sym/' + a), Object.values(ART).filter(a => a !== 'bonus').map(a => 'sym/' + a + '_stone'), [0, 1, 2, 3, 4, 5, 6, 7].map(i => 'sym/chip' + i),
      ['torso', 'head', 'head_hiss', 'head_laugh', 'armL', 'armR', 'lidL', 'lidR', 'pupilL', 'pupilR', 'glowL', 'glowR', 'tail'].concat(Array.from({ length: 12 }, (_, i) => 'snake' + String(i).padStart(2, '0'))).map(n => 'maskot/' + n));

  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: 0x1a1024 });
    S.saat.setSpeed(HIZ);
    ilerleme(0.1);
    SO.dokular = await S.doku.yukle({ taban: 'assets/art/', dosyalar: DOSYALAR, atlaslar: [] });
    // soft light, star and ring sprites of the clips (aux parts "fx/...") come from the effect module's own textures
    S.doku.koy('fx/glow', S.Efekt.doku('yumusak')); S.doku.koy('fx/star', S.Efekt.doku('yildiz')); S.doku.koy('fx/ring', S.Efekt.doku('halka'));
    ilerleme(0.55);
    const oku = async yol => { const r = await fetch(yol); if (!r.ok) throw new Error('not found: ' + yol); return r.json(); };
    const [mt, ...defs] = await Promise.all(['assets/maskot.json'].concat(SEMBOLLER.map(id => 'assets/semboller/' + id + '.json')).map(oku));
    SEMBOLLER.forEach((id, i) => S.Sembol.tanimla(id, defs[i]));
    SO.maskotTanim = mt;
    rakam = await rakamAtlasi(o.ui || 'ui/');
    ilerleme(0.75);
    arkaKur(); kompKur(mt); tahtaKur();
    S.dinle('fit', diz); diz();
    S.test.kaydet('oyun', () => ({ bonus: durum.bonus, turbo: durum.turbo, mesgul: durum.mesgul, sayac: SO.sayac, maskot: medusa ? medusa.durum : null,
      heykel: [...heykeller.values()].map(h => [h.c, h.r, h.id, h.carpan]), kutlama: !!kutlama, kutu: kutu(), muzik: durum.muzik, port: durum.port,
      rozet: heykeller.size, gece: arka ? +arka.gece.alpha.toFixed(2) : 0 }));
    bostaKur();
    ilerleme(1); SO.hazir = true;
  }

  // the kit's painted numerals (ui/gorunum/boya/rakam.webp): digits, x, $, EUR, G, C, S, comma and point
  async function rakamAtlasi(ui) {
    try { const j = await (await fetch(ui + 'gorunum/boya/rakam.json')).json(), t = await PX().Assets.load(ui + 'gorunum/boya/rakam.webp'); const a = S.Efekt.sayiAtlas(j, t); if (a.dokular && a.dokular['×']) a.dokular.x = a.dokular['×']; return a; }
    catch (e) { console.warn('sahne-oyun: painted numerals missing', e); return null; }
  }
  const sayi = (yuk, o) => S.Efekt.sayi(rakam, Object.assign({ yukseklik: yuk, hizala: 0.5 }, o));
  const paraMetni = h => String(SO.para(h)).replace(/[^0-9.,$€GCS ]/g, '').trim();
  const spr = (key, w, o) => { const s = new (PX().Sprite)(S.doku.al(key)); s.anchor.set((o && o.ax != null) ? o.ax : 0.5, (o && o.ay != null) ? o.ay : 0.5); if (w) s.scale.set(w / s.texture.width); return s; };
  const yokEt = d => { if (d && !d.destroyed) { if (d.parent) d.parent.removeChild(d); d.destroy({ children: true }); } };

  /* ---- background: golden dusk over the temple terrace. Big, slow, readable motion (no flicker):
     - the far sky and the colonnade drift slowly at two depths (a breathing camera, parallax .15 / .45 of the art)
     - soft sun rays turn slowly around the low sun behind the far statues
     - three cypress trees sway from their foot, each in its own slow period; three clouds drift across the sky
     - now and then (6-14 s) a small pegasus crosses the sky, its wing flapping
     - in Gorgon Glare and Unveiled the sky cross-fades to the night version */
  const SUN = { x: 180, y: 375 };
  function arkaKur() {
    const P = PX(), K = S.katman.arka;
    arka = { kap: new P.Container(), uzak: new P.Container(), yakin: new P.Container() };
    K.addChild(arka.kap); arka.kap.addChild(arka.uzak, arka.yakin);
    arka.far = spr('bg/far.jpg', 0, { ax: 0, ay: 0 }); arka.gece = spr('bg/far_night.jpg', 0, { ax: 0, ay: 0 }); arka.gece.alpha = 0;
    arka.uzak.addChild(arka.far, arka.gece);
    arka.isin = new P.Container(); arka.uzak.addChild(arka.isin);
    for (let i = 0; i < 7; i++) { const b = spr('fx/glow', 0, { ax: 0.5, ay: 0 }); b.texture = S.Efekt.doku('isin'); b.anchor.set(0.5, 0); b.blendMode = 'add'; b.tint = 0xffc070; b.alpha = 0.13; b.scale.set(1.6, 3.2); b.rotation = i * Math.PI * 2 / 7; arka.isin.addChild(b); }
    arka.isin.position.set(SUN.x, SUN.y);
    arka.bulut = [0, 1, 2].map(i => { const c = spr('bg/cloud' + i, 0, { ax: 0.5, ay: 0.5 }); c.scale.set(0.5); c.alpha = 0.85; arka.uzak.addChild(c); return { s: c, y: [70, 150, 40][i], v: [7, 5, 9][i], x0: [200, 700, 1100][i] }; });
    arka.peg = pegasusKur(); arka.uzak.addChild(arka.peg.kap);
    arka.serv = [[0, 1155, 520, 0.62, 7.3], [1, 1245, 560, 0.7, 9.1], [2, 92, 545, 0.66, 8.2]].map(([i, x, y, k, per]) => { const s = spr('bg/cypress' + i, 0, { ax: 0.5, ay: 1 }); s.scale.set(k * 0.5); arka.uzak.addChild(s); return { s, x, y, per, faz: i * 1.7 }; });
    arka.mid = spr('bg/mid', 0, { ax: 0, ay: 0 }); arka.yakin.addChild(arka.mid);
    S.every((dt, t) => {
      if (!arka.k) return; const s = t / 1000, TAU = Math.PI * 2;
      const kx = 16 * Math.sin(TAU * s / 27), ky = 6 * Math.sin(TAU * s / 33 + 1);
      arka.uzak.position.set(arka.ox + kx * 0.15 * 3, arka.oy + ky * 0.15 * 3); arka.yakin.position.set(arka.ox + kx * 0.45 * 3, arka.oy + ky * 0.45 * 3);
      arka.isin.rotation = s * 0.035; arka.isin.alpha = 0.85 + 0.15 * Math.sin(TAU * s / 11);
      for (const b of arka.bulut) { b.s.position.set(((b.x0 + s * b.v) % 1700) - 210, b.y + 4 * Math.sin(TAU * s / 19 + b.v)); }
      for (const v of arka.serv) { v.s.position.set(v.x, v.y); v.s.rotation = 0.016 * Math.sin(TAU * s / v.per + v.faz) + 0.006 * Math.sin(TAU * s / (v.per * 0.43)); }
    });
  }
  // the pegasus: body + one wing that flaps around its shoulder; crosses the sky every 6-14 s (ambient clock)
  function pegasusKur() {
    const P = PX(), kap = new P.Container(), govde = spr('bg/pegasus_body', 0, { ax: 0.5, ay: 0.5 }), kanat = spr('bg/pegasus_wing', 0, { ax: 0.78, ay: 0.86 });
    kanat.position.set(-10, -28); kap.addChild(kanat, govde); kap.visible = false; kap.label = 'pegasus';
    const peg = { kap, aktif: false };
    peg.uc = async () => {
      if (peg.aktif) return; peg.aktif = true; SO.sayac.pegasus++;
      const sag = Math.random() < 0.5, y0 = 70 + Math.random() * 120, k = 0.12 + Math.random() * 0.06, sure = 9 + Math.random() * 4;
      kap.visible = true; kap.scale.set(sag ? -k : k, k);
      await S.tween(sure, (e, u) => { const x = sag ? 1380 - u * 1600 : -100 + u * 1600; kap.position.set(x, y0 - 40 * Math.sin(Math.PI * u) + 8 * Math.sin(u * 22)); kanat.rotation = 0.45 * Math.sin(u * sure * 2 * Math.PI * 1.4); }, S.ease.lin, { ambient: true });
      kap.visible = false; peg.aktif = false;
    };
    return peg;
  }
  function arkaCiz() {
    if (!arka || !Y) return;
    const g = Y.gorunen, k = Math.max(g.w / 1280, g.h / 720) * 1.06;     // cover the visible window (plus the drift)
    arka.k = k; arka.kap.scale.set(k);
    arka.ox = (g.x + g.w / 2) / k - 640; arka.oy = (g.y + g.h) / k - 720 * 1.0 + 12;
  }

  // ---- Medusa + the plinth board (the frame and the board between her parts: tail behind, arms and body in front)
  function kompKur(mt) {
    const P = PX();
    komp = new P.Container(); komp.label = 'kompozisyon'; S.katman.sahne.addChild(komp);
    medusa = S.Kukla.olustur(mt, { tohum: 31 }); medusa.on('fx', e => fx(e, medusa));
    komp.addChild(medusa.view); medusa.view.position.set(MO.x, MO.y);
    grup = new P.Container(); grup.label = 'tahtaGrup';
    // the tail tip of the back art wraps the plinth's lower right edge, behind the frame; it sways slowly from its root
    arka.kuyruk = spr('bg/tail_tip', 0, { ax: 0.08, ay: 0.3 }); arka.kuyruk.scale.set(0.5); arka.kuyruk.position.set(CER.x + CER.w - 26, CER.y + CER.h - 150); grup.addChild(arka.kuyruk);
    cerceve = spr('frame', 0, { ax: 0, ay: 0 }); cerceve.position.set(CER.x, CER.y); grup.addChild(cerceve);
    const z = new P.Graphics(); z.rect(REEL.x - 2, REEL.y - 2, REEL.w + 4, REEL.h + 4).fill({ color: ZEMIN }); z.label = 'zemin'; grup.addChildAt(z, 1);
    medusa.araya(grup, -20);
    grup.position.set(-MO.x, -MO.y);
    S.every((dt, t) => { if (arka.kuyruk) arka.kuyruk.rotation = 0.1 * Math.sin(t / 1000 * Math.PI * 2 / 4.6); });
    logo = spr('logo', 0, { ax: 0, ay: 0 }); logo.label = 'logo'; S.katman.on.addChild(logo);
  }

  function tahtaKur() {
    // chef 2 Dec (AW31-mystery.jpg): during the tension the stopped columns dim at most ~35 % (kit option karartRenk: tint 0xa6a6ae
    // = x0.65; the kit default 0x4b4b58 left the board nearly black) and each slowed column adds 0.7 s, not 1.2 s (cfg.zaman.makara)
    tahta = S.Tahta.olustur({ cols: COLS, rows: ROWS, cell: [C, C], gap: 0, mod: 'makara', dolgu: DOLGU, bosta: true,
      karartRenk: 0xa6a6ae, zaman: { makara: { beklentiEk: 0.7 }, makaraTurbo: { beklentiEk: 0.35 } },
      sembolYap: id => { const a = S.Sembol.olustur(id); if (a.on) a.on('fx', e => fx(e, a)); return a; },
      etiketYap: m => { const n = sayi(30, { bicim: () => m }); n.kur(m); return n.view; } });
    tahta.view.position.set(MERKEZ.x, MERKEZ.y); grup.addChild(tahta.view);
    tahta.koy(ilkTahta());
    // the bonus medallions of the paid spin: each one landing is a step louder and Medusa's eyes follow it
    tahta.dinle('makaraDurdu', b => { if (!st || !st.hedef || st.adim !== 0) return; const col = b.ids || st.hedef[b.c]; if (!col || !col.includes('S')) return;
      st.goz = (st.goz || 0) + 1; const n = st.goz; sesCal(n >= 3 ? 'eye_land_c' : n === 2 ? 'eye_land_b' : 'eye_land_a', n > 3 ? { semis: (n - 3) * 2 } : undefined);
      const p = hucreKomp(b.c, col.indexOf('S')); medusa.bak(p.x, p.y);
      if (n >= 3) { const q = hucreEf(b.c, col.indexOf('S')); S.Efekt.sokHalkasi(q.x, q.y, { yaricap: 70 * durum.k, renk: IZ.S, sure: 0.4 }); } });
    tahta.dinle('beklenti', b => { if (!medusa) return; if (b.acik) { medusa.tepki('anticipate'); const p = hucreKomp(b.c, 2); medusa.bak(p.x, p.y); } else { medusa.birak(); } });
  }
  const hucreKomp = (c, r) => { const p = tahta.cellCenter(c, r); return komp.toLocal(tahta.view.toGlobal(p)); };
  const ilkTahta = () => [['L5', 'H4', 'L2', 'H2', 'L1'], ['H1', 'L3', 'W', 'L2', 'H3'], ['L2', 'H3', 'L5', 'S', 'L4'], ['H2', 'L1', 'H1', 'L3', 'H4'], ['L4', 'H4', 'L2', 'H3', 'L1'], ['H3', 'L5', 'H2', 'L1', 'L3']];

  // =====================================================================================================================
  // 2. layout: the shell reports the free rectangle above the bar
  // =====================================================================================================================
  // 9:16: Medusa sits above the plinth's top-right corner (her rest box ends 20 px right of the frame and overlaps its header
  // by 80 px, never a cell); her tail is hidden (it only reads when it wraps the plinth's side). karar: ajan (SEF-NOTLARI)
  const PORT_MO = { x: CER.x + CER.w + 20 - (MBOX[2] - MBOX[0]) / 2, y: CER.y + 80 - (MBOX[3] - MBOX[1]) / 2 };
  function diz() {
    Y = S.yerlesim; if (!Y || !komp) return;
    let f = { x: Y.gorunen.x, y: Y.gorunen.y, w: Y.gorunen.w, h: Y.gorunen.h * 0.86 };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - Y.x) / Y.k, y: (bolge.free.y - Y.y) / Y.k, w: bolge.free.w / Y.k, h: bolge.free.h / Y.k };
    durum.port = Y.layout === 'port' || f.w < f.h * 0.9;
    SO.serbest = f;
    if (!durum.port) {
      // the composed picture: design box 0..1280 x 0..634 (the frame's foot = the bar's top) into the free area
      const s = Math.min(f.w / 1280, f.h / 634), x0 = f.x + (f.w - 1280 * s) / 2, y0 = f.y + (f.h - 634 * s);
      komp.scale.set(s); komp.position.set(x0, y0);
      medusa.view.position.set(MO.x, MO.y); grup.position.set(-MO.x, -MO.y); medusa.boya('tail', { goster: null }); arka.kuyruk.visible = true;
      const lw = Math.min(LOGO.w * s * 1.08, Math.max(140, (CER.x - 6) * s + x0 - f.x - 10));
      logo.scale.set(lw / logo.texture.width); logo.position.set(Math.max(f.x + 8, x0 + LOGO.x * s), f.y + Math.max(4, LOGO.y * s));
      durum.k = s;
    } else {
      // the board low and wide (about 97 % of the width), Medusa above its top-right corner, the logo top-left beside her
      const genis = CER.x + CER.w + 20 - CER.x, yuk = CER.y + CER.h - (PORT_MO.y + MBOX[1] - MO.y);
      const s = Math.min(f.w * 0.985 / genis, f.h / yuk), x0 = f.x + (f.w - genis * s) / 2 - CER.x * s, y0 = f.y + f.h - (CER.y + CER.h) * s;
      komp.scale.set(s); komp.position.set(x0, y0);
      medusa.view.position.set(PORT_MO.x, PORT_MO.y); grup.position.set(-PORT_MO.x, -PORT_MO.y); medusa.boya('tail', { goster: false }); arka.kuyruk.visible = false;
      const solM = x0 + (PORT_MO.x - (MBOX[2] - MBOX[0]) / 2) * s;           // Medusa's left edge on screen
      const lw = Math.min(f.w * 0.5, Math.max(150, solM - f.x - 12));
      logo.scale.set(lw / logo.texture.width); logo.position.set(f.x + 10, Math.max(f.y + 6, y0 + (PORT_MO.y - (MBOX[3] - MBOX[1]) / 2) * s));
      durum.k = s;
    }
    arkaCiz();
    if (S.MANUAL) S.ciz && S.ciz();
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  // the composition (frame + Medusa's rest box) and the board in CSS px: tests compare it with the shell's free area
  function kutu() {
    if (!Y || !komp) return null;
    const s = komp.scale.x * Y.k, X = v => Y.x + (komp.x + v * komp.scale.x) * Y.k, Yy = v => Y.y + (komp.y + v * komp.scale.y) * Y.k;
    const mo = durum.port ? PORT_MO : MO, mx0 = mo.x - (MBOX[2] - MBOX[0]) / 2, my0 = mo.y - (MBOX[3] - MBOX[1]) / 2;
    const x0 = Math.min(CER.x, mx0), x1 = Math.max(CER.x + CER.w, mx0 + MBOX[2] - MBOX[0]), y0 = Math.min(CER.y, my0 + 2), y1 = CER.y + CER.h;
    const lb = logo ? logo.getBounds() : null, f = bolge && bolge.free;
    const k = { x: X(x0), y: Math.max(Yy(y0), f ? f.y : -1e9), w: (x1 - x0) * s, h: 0, olcek: s, hucre: C * s,
      tahta: { x: X(CER.x), y: Yy(CER.y), w: CER.w * s, h: CER.h * s }, reel: { x: X(REEL.x), y: Yy(REEL.y), w: REEL.w * s, h: REEL.h * s },
      logo: lb ? { x: lb.x, y: lb.y, w: lb.width, h: lb.height } : null };
    k.h = Yy(y1) - k.y;
    return k;
  }

  // =====================================================================================================================
  // 3. statues: the stone twin on a plinth over an opaque niche (so the reel turning under it never shows)
  // =====================================================================================================================
  const BASAMAK = v => Math.max(0, E().LADDER.indexOf(v));
  /* heykelYap(id, mult) -> actor for Tahta.yapistir: { view, boyut, oyna, dur, sifirla, yokEt, klipVar, carpanKoy, tasla }
     200-unit cell, origin = cell centre (sym.json "statue"): plinth 124 x 104 with its foot at y 97, the stone twin x0.74 with
     its foot on the plinth top (y 11.4), the multiplier in painted numerals in the plinth's face (box centre y 44.7) */
  function heykelYap(id, mult) {
    const P = PX(), view = new P.Container(), ic = new P.Container(); view.addChild(ic); view.label = 'heykel';
    const sy = SY().symbols[ART[id]], ss = SY().stone[ART[id]] || sy, st_ = SY().statue;
    const nis = new P.Graphics(); nis.rect(-100, -100, 200, 200).fill({ color: ZEMIN }); nis.rect(-92, -92, 184, 184).fill({ color: 0x02403a, alpha: 0.35 }); ic.addChild(nis);
    const hale = spr('fx/glow', 0); hale.blendMode = 'add'; hale.tint = ALTIN; hale.width = 190; hale.height = 120; hale.position.set(0, 50); hale.alpha = 0; ic.addChild(hale);
    const kaide = spr('sym/plinth', 0, { ax: 0.5, ay: 1 }); kaide.width = st_.plinth.size[0]; kaide.height = st_.plinth.size[1]; kaide.position.set(0, st_.plinth.y + st_.plinth.size[1] - 100); ic.addChild(kaide);
    const tas = new P.Container(); tas.position.set(0, st_.symbol.bottom - 100); ic.addChild(tas);
    const tasS = spr('sym/' + ART[id] + (id === 'S' ? '' : '_stone'), 0, { ax: 0.5, ay: 1 }); tasS.width = ss.size[0]; tasS.height = ss.size[1]; tas.addChild(tasS); tas.scale.set(st_.symbol.scale);
    const renkli = spr('sym/' + ART[id], 0, { ax: 0.5, ay: 1 }); renkli.width = sy.size[0]; renkli.height = sy.size[1]; renkli.alpha = 0; tas.addChild(renkli);
    const yazi = new P.Container(); yazi.position.set(0, st_.text.box[1] + st_.text.box[3] / 2 - 100); ic.addChild(yazi);
    let n = null, gen = 0, tgen = 0;
    const a = { view, id, carpan: mult, c: -1, r: -1, klip: null,
      boyut(cw, ch) { view.scale.set(Math.min(cw, ch) / 200); },
      klipVar: () => false,
      carpanKoy(v) {
        a.carpan = v; if (n) { n.yokEt(); n = null; }
        const b = BASAMAK(v), h = 60 + 3 * b;                                      // the higher the rung, the bigger the number
        n = sayi(h, { bicim: x => 'x' + Math.round(x) }); n.kur(v); yazi.addChild(n.view);
        const w = n.view.getLocalBounds().width, maxW = st_.text.box[2] + 10 + 6 * b; if (w > maxW) n.view.scale.set(maxW / w);
        hale.alpha = Math.min(0.9, b * 0.11); hale.tint = b >= 6 ? 0xff9a3a : ALTIN;
        return n;
      },
      // the climb: the old number swells and fades, the new one stamps in big and settles; a light ring and sparks
      async tirman(v) {
        SO.sayac.tirmanis++; const g = ++gen, eski = n ? n.view : null;
        if (eski) { n = null; S.tween(T(0.22), e => { eski.alpha = 1 - e; eski.scale.set(eski.scale.x * (1 + 0.04)); }).then(() => yokEt(eski)); }
        const yeni = a.carpanKoy(v), k0 = yeni.view.scale.x;
        const p = ef(yazi, 0, 0); S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 46 * durum.k, renk: ALTIN, sure: 0.35 }); S.Efekt.patlat('isilti', p.x, p.y, { adet: 6 + BASAMAK(v), renk: [0xffffff, ALTIN], olcek: [0.2, 0.4] });
        await S.tween(T(0.34), e => { if (g === gen && !yeni.view.destroyed) yeni.view.scale.set(k0 * (1.9 - 0.9 * e)); }, S.ease.back);
      },
      oyna(klip) {
        if (klip !== 'win') return Promise.resolve(false);
        a.klip = 'win'; const g = ++gen;
        const p = ef(tas, 0, -60); S.Efekt.patlat('isilti', p.x, p.y, { adet: 4, renk: [0xffffff, ALTIN], olcek: [0.18, 0.32] });
        return S.tween(T(0.9), (e, u) => { if (g !== gen) return; const b = Math.sin(Math.PI * Math.min(1, u / 0.5)); ic.scale.set(1 + 0.07 * b); ic.position.y = -6 * b; hale.alpha = Math.min(1, BASAMAK(a.carpan) * 0.11 + 0.5 * Math.sin(Math.PI * u)); if (n) n.view.alpha = 1; }).then(() => { a.klip = null; return true; });
      },
      dur() { gen++; ic.scale.set(1); ic.position.y = 0; a.klip = null; hale.alpha = Math.min(0.9, BASAMAK(a.carpan) * 0.11); },
      sifirla() { a.dur(); },
      yokEt() { gen++; if (n) n.yokEt(); n = null; yokEt(view); },
      // the petrify: the coloured picture shrinks onto the rising plinth and cross-fades into its stone twin under stone dust
      async tasla(o) {
        o = o || {}; const g = ++tgen, d = T(o.sure || 0.62), kRest = st_.symbol.scale;
        const ayak = (sy.y + sy.size[1]) - 100;                                     // the coloured picture's foot in the cell
        renkli.alpha = 1; tasS.alpha = 0; kaide.alpha = 0; nis.alpha = 0; yazi.alpha = 0;
        const k0 = 1, y0 = ayak, y1 = st_.symbol.bottom - 100, kaY = kaide.position.y;
        tas.scale.set(k0); tas.position.y = y0;
        const p = ef(tas, 0, -sy.size[1] / 2);
        const burst = spr('bonus/petrify_burst', 150 * durum.k); burst.blendMode = 'add'; burst.alpha = 0; burst.position.set(p.x, p.y); S.katman.efekt.addChild(burst);
        S.Efekt.patlat('tema', p.x, p.y, { adet: 7, doku: [0, 1, 2, 3, 4, 5, 6, 7].map(i => 'sym/chip' + i), olcek: [0.25, 0.45], hiz: [120, 260], yon: -90, yayilim: 160, yercekimi: 900, donus: [-6, 6] });
        S.Efekt.patlat('toz', p.x, p.y + 20 * durum.k, { adet: 6, renk: [0xd8d0c0, 0xffffff], olcek: [0.2, 0.36] });
        await S.tween(d, (e, u) => {
          if (g !== tgen) return;
          nis.alpha = Math.min(1, u / 0.25);
          const m = S.ease.inOut(Math.min(1, u / 0.75));
          tas.scale.set(k0 + (kRest - k0) * m); tas.position.y = y0 + (y1 - y0) * m;
          renkli.alpha = 1 - Math.min(1, Math.max(0, (u - 0.1) / 0.45)); tasS.alpha = Math.min(1, Math.max(0, (u - 0.05) / 0.4));
          const kp = Math.min(1, Math.max(0, (u - 0.2) / 0.6)); kaide.alpha = kp; kaide.position.y = kaY + 36 * (1 - S.ease.out(kp));
          burst.alpha = u < 0.2 ? u / 0.2 * 0.9 : 0.9 * (1 - (u - 0.2) / 0.8); burst.scale.set((0.6 + 0.8 * u) * 150 * durum.k / burst.texture.width);
        });
        yokEt(burst);
        if (g !== tgen) return;
        tas.scale.set(kRest); tas.position.y = y1; renkli.alpha = 0; tasS.alpha = 1; kaide.alpha = 1; kaide.position.y = kaY; nis.alpha = 1;
        yazi.alpha = 1; const nn = a.carpanKoy(a.carpan), k1 = nn.view.scale.x;
        await S.tween(T(0.26), e => { if (!nn.view.destroyed) nn.view.scale.set(k1 * (1.8 - 0.8 * e)); }, S.ease.back);
      },
      // the statue crumbles at the end of the round: it sinks, shakes, dust and chips, gone
      async ufala() {
        const g = ++gen, p = ef(tas, 0, -40); SO.sayac.ufalanma++;
        S.Efekt.patlat('tema', p.x, p.y, { adet: 4, doku: ['sym/chip2', 'sym/chip4', 'sym/chip6', 'sym/chip7'], olcek: [0.2, 0.36], hiz: [60, 160], yon: -90, yayilim: 140, yercekimi: 800 });
        S.Efekt.patlat('toz', p.x, p.y + 30 * durum.k, { adet: 4, renk: [0xc8c0b0, 0xffffff], olcek: [0.18, 0.3] });
        await S.tween(T(0.38), (e, u) => { if (g !== gen) return; ic.alpha = 1 - e; ic.position.set(2.5 * Math.sin(u * 60) * (1 - u), 14 * e); ic.scale.set(1, 1 - 0.12 * e); });
      },
    };
    a.carpanKoy(mult);
    return a;
  }
  let SY_ = null; const SY = () => SY_;

  function heykelKoy(c, r, id, mult, anim) {
    const eski = heykeller.get(anah(c, r)); if (eski) { tahta.yapiskanKaldir(c, r); heykeller.delete(anah(c, r)); }
    const h = heykelYap(id, mult); h.c = c; h.r = r;
    tahta.yapistir(c, r, h, { giris: false }); heykeller.set(anah(c, r), h); durum.heykel = heykeller.size;
    return h;
  }
  async function heykelleriUfala(anim) {
    const hs = [...heykeller.values()]; if (!hs.length) return;
    if (anim && !st.gec) { sesCal('crumble'); await Promise.all(hs.map((h, i) => S.wait(i * T(0.025)).then(() => h.ufala()))); }
    for (const h of hs) tahta.yapiskanKaldir(h.c, h.r);
    heykeller.clear(); durum.heykel = 0;
  }
  // a sticky medallion (base respins: the bonus symbols stay put): the Bonus actor on the niche
  function madalyonKoy(c, r) {
    const k = anah(c, r); if (heykeller.has(k)) return;
    const P = PX(), view = new P.Container(), nis = new P.Graphics(); nis.rect(-100, -100, 200, 200).fill({ color: ZEMIN }); view.addChild(nis);
    const s = S.Sembol.olustur('S'); s.boyut(200, 200); view.addChild(s.view);
    const a = { view, id: 'S', carpan: 0, c, r, madalyon: true, boyut(cw, ch) { view.scale.set(Math.min(cw, ch) / 200); }, klipVar: n => s.klipVar(n),
      oyna: (kl, o) => s.oyna(kl, o), dur: () => s.dur(), sifirla: () => s.sifirla(), yokEt: () => { s.yokEt(); yokEt(view); }, ufala: () => Promise.resolve() };
    s.oyna('idle', { loop: true, faz: Math.random() });
    tahta.yapistir(c, r, a, { giris: false }); heykeller.set(k, a);
  }

  // =====================================================================================================================
  // effect hooks of the clips (symbols and Medusa): one place turns a clip's fx event into particles and shakes
  // =====================================================================================================================
  function fx(e, k) {
    const d = e.data || {}, Ef = S.Efekt, at = part => { const p = (part && k.nokta(part)) || { x: 0, y: 0 }; return ef(k.view, p.x, p.y); };
    const renk = d.renk ? parseInt(String(d.renk).replace('#', ''), 16) : 0xffffff;
    try {
      switch (e.name) {
        case 'isilti': { const p = at(d.part); Ef.patlat('isilti', p.x, p.y, { adet: d.adet || 6, renk: [0xffffff, renk], olcek: [0.22, 0.45] }); break; }
        case 'halka': { const p = at(d.part); Ef.sokHalkasi(p.x, p.y, { yaricap: 42 * durum.k, renk, sure: 0.35 }); break; }
        case 'toz': { const p = at(d.part); Ef.patlat('toz', p.x, p.y, { adet: d.adet || 4, olcek: [0.12, 0.22], renk: [0xe8e0d0, 0xffffff] }); break; }
        case 'sarsinti': Ef.sarsinti((d.guc || 2) * durum.k, 0.18, { hedef: komp }); break;
        case 'damla': { const p = at(d.part); Ef.patlat('kivilcim', p.x, p.y, { adet: d.adet || 5, renk: [renk, 0xffffff], hiz: [60, 140], yon: 90, yayilim: 80, yercekimi: 420 }); break; }
        case 'nota': { const p = at(d.part); Ef.patlat('koz', p.x, p.y, { adet: d.adet || 4, renk: [renk, 0xffffff], olcek: [0.3, 0.5] }); break; }
        case 'bakis': { SO.sayac.bakis++; const p = gozEf(); Ef.patlat('isilti', p.x, p.y, { adet: 6, renk: [0xffffff, ALTIN], olcek: [0.25, 0.45] }); break; }
        default: break;
      }
    } catch (x) { console.warn('fx', e.name, x); }
  }

  // =====================================================================================================================
  // idle life: Medusa glances around, hisses now and then; the pegasus; the snakes are always swaying (her idle clip)
  // =====================================================================================================================
  function bostaKur() {
    S.Efekt.ortam.yasam({ olaylar: [
      { agirlik: 3, yap: () => arka.peg.uc() },
      { agirlik: 2, yap: () => { if (!durum.mesgul && medusa.durum === 'idle') { const c = Math.floor(Math.random() * COLS), p = hucreKomp(c, 2); medusa.bak(p.x, p.y); return S.wait(1.6, { ambient: true }).then(() => medusa.bak(null)); } } },
      { agirlik: 1, yap: () => { if (!durum.mesgul && medusa.durum === 'idle') { medusa.tepki('react_small'); } } },
    ], aralik: [6, 14], ilk: 3 });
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
      case 'spin_start': return;
      case 'reel_stop': {
        if (op.slam) { const t = S.saat.game; if (t - sonSlamStop < 200) return; sonSlamStop = t; }
        if (st && st.adim > 0) return;                                   // respins: one stony knock for the whole board (respin_go)
        return sesCal('reel_stop', { pan: ((op.reel || 0) - 2.5) * 0.16 });
      }
      case 'anticipation': if (!antiAcik) { antiAcik = true; SO.sesGunluk.anticipation = (SO.sesGunluk.anticipation || 0) + 1; if (root.Ses) root.Ses.dongu('anticipation'); } return;
      case 'anticipation_end': antiAcik = false; if (root.Ses) root.Ses.dur('anticipation', 0.15); return;
      case 'win': case 'transform': case 'drop_out': case 'drop_land': case 'pop': return;
      default: break;
    }
    const o = {}; if (op.vol) o.vol = op.vol; if (op.tier !== undefined) o.tier = op.tier;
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
      default: return sesCal(ad, op);
    }
  }
  function sayimBitir() { clearTimeout(sayimT); if (root.Ses && sayimAcik) { root.Ses.dur('count_loop', 0.1); sesCal('count_end'); } sayimAcik = false; }
  function muzik(ad) { durum.muzik = ad; SO.sesGunluk['music:' + ad] = (SO.sesGunluk['music:' + ad] || 0) + 1; if (root.Ses && root.Ses.muzik) root.Ses.muzik(ad); }

  // =====================================================================================================================
  // 4. the event player (math/OLAYLAR.md)
  // =====================================================================================================================
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  const bonusSayisi = ids => ids.filter(Boolean).reduce((n, col) => n + col.filter(x => x === 'S').length, 0);
  const BEKLENTI = { kosul: gorunen => bonusSayisi(gorunen) >= 2, tut: id => id === 'S' };     // tension only from what has stopped on screen
  const WIN_SES = { H4: 'sym_grapes', H3: 'sym_mirror', H2: 'sym_lyre', H1: 'sym_helmet', W: 'sym_wild' };
  const kademeOf = x => (x >= 10 ? 3 : x >= 2 ? 2 : 1);

  // the statues of the board as the book says (skip, replay jump, bonus start): no animation
  function heykelleriKur(plinths, board) {
    for (const h of [...heykeller.values()]) if (!h.madalyon) { const p = plinths[h.c] && plinths[h.c][h.r]; if (!(p > 0)) { tahta.yapiskanKaldir(h.c, h.r); heykeller.delete(anah(h.c, h.r)); } }
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) { const p = plinths[c][r]; if (p > 0) { const h = heykeller.get(anah(c, r)); if (h && !h.madalyon && h.carpan === p) continue; heykelKoy(c, r, board[c][r], p); } }
    durum.heykel = heykeller.size;
  }
  // one line run: a band, the amount on it; with statues in it the plinth sum stamps above the band, bigger the bigger it is
  async function carpanGoster(l) {
    const P = PX(), m = l.cells[Math.floor((l.cells.length - 1) / 2)], p = hucreEf(m[0], m[1]);
    const n = sayi(34 + 7 * Math.log10(l.mult), { bicim: v => 'x' + Math.round(v) }); n.kur(l.mult);
    const kap = new P.Container(); kap.addChild(n.view); kap.position.set(p.x, p.y - 36 * durum.k); kap.scale.set(durum.k); S.katman.efekt.addChild(kap);
    sesCal('mult_show', { tier: l.mult >= 25 ? 3 : 2 });
    for (const [c, r] of l.cells) { const h = heykeller.get(anah(c, r)); if (h && !h.madalyon) { const q = hucreEf(c, r); S.Efekt.uc(q, { x: kap.x, y: kap.y }, { renk: ALTIN, sure: T(0.24), yay: 30, olcekSon: 0.5 }); } }
    if (l.mult >= 10 && medusa.durum === 'idle') medusa.tepki('multiplier');
    await S.tween(T(0.34), e => kap.scale.set(durum.k * (0.4 + 0.8 * e)), S.ease.back);
    await S.wait(T(0.5));
    await S.tween(T(0.2), e => { kap.alpha = 1 - e; kap.position.y -= 1; });
    yokEt(kap);
  }

  const OLAY = {
    // Mystery Stare (first event): no card (the owner, 28 Nov): the result is told by the paid spin itself. The medallions
    // land column by column; with 2 on screen the columns still turning slow down (the board's anticipation, from what has
    // stopped only); 3 / 4 / 5 start Stone Garden / Gorgon Glare / Unveiled and the kit's bonus card names it.
    async mystery() {
      st.mystery = true; SO.sayac.mystery = (SO.sayac.mystery || 0) + 1;
      medusa.tepki('anticipate'); sesCal('mystery_stare');
      const p = gozEf(); S.Efekt.hale(p.x, p.y, { yaricap: 60 * durum.k, renk: IZ.S, nabiz: 2, sure: T(0.8) });
      await S.wait(T(0.45)); medusa.birak();
    },
    // One Glance (first event): Medusa's glare sweeps along one row; the paid spin shows that row as Wilds
    async glance(e) {
      st.glance = e.row; medusa.tepki('petrify'); sesCal('glance_sweep');
      await S.wait(T(0.32));
      const a = tahta.cellIn(0, e.row, S.katman.efekt), b = tahta.cellIn(COLS - 1, e.row, S.katman.efekt), h = C * durum.k;
      await S.Efekt.tarama({ x: a.x - h / 2, y: a.y - h / 2, w: b.x - a.x + h, h }, { renk: ALTIN, sure: T(0.5) });
    },
    // a spin: the paid spin (step 0) turns every reel; a respin turns the cells that are not statues (statues are sticky)
    async reveal(e, sonraki, hooks) {
      const free = e.gameType === 'freegame';
      st.adim = e.step; st.son = e; st.tahta = e.board; st.goz = 0; st.hedef = e.board;
      if (e.step === 0 && !free) {
        hooks.spinStart({ first: true, free: false });
        st.spinAcik = true; st.kazandi = false; st.tabanKazanc = 0;
        if (heykeller.size) await heykelleriUfala(false);
        if (medusa.durum === 'idle') medusa.tepki('spin');
      } else if (free) {
        hooks.fsSpin({ left: e.left }); hooks.spinStart({ first: false, free: true }); sesCal('fs_spin');
        if (st.sonLeft !== undefined && e.left > st.sonLeft - 1 && e.step > 0) { sesCal('counter_reset'); }
        st.sonLeft = e.left;
      } else {
        sesCal('respin_go');
        // base respins: the bonus medallions of the paid spin stay too (they do not turn)
        for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (e.board[c][r] === 'S' && !(e.plinths[c][r] > 0)) madalyonKoy(c, r);
      }
      S.saat.slam(false); st.slam = false;
      heykelleriKur(e.plinths, e.board);
      const respin = e.step > 0;
      await tahta.don(e.board, { turbo: turboMu() || respin, beklenti: respin || free || durum.turbo === 2 ? null : BEKLENTI });
      medusa.bak(null);
      if (!free && e.step === 0) SO.sayac.bonusGoz.push(bonusSayisi(e.board));
      if (st.glance !== undefined && e.step === 0) { const cells = Array.from({ length: COLS }, (_, c) => [c, st.glance]); await tahta.kazanc({ hucreler: cells, tur: 'dizi', renk: IZ.W, izYap: () => null }, { turbo: turboMu(), sure: T(0.5) }); tahta.kazancTemizle(); st.glance = undefined; }
      if (st.mystery && !free && e.step === 0 && bonusSayisi(e.board) < 3 && medusa.durum === 'idle') medusa.tepki('sad');
    },
    // the paying runs of one spin, all together: bands, amounts; the plinth sums stamp above the runs that hold statues
    async win(e, sonraki, hooks) {
      const x = e.spinWin / 100, tier = kademeOf(x);
      const specs = e.lines.map(l => ({ hucreler: l.cells, tur: 'dizi', renk: IZ[l.sym] || ALTIN, etiket: paraMetni(l.win) }));
      sesCal(x >= 10 ? 'win_big' : x >= 2 ? 'win_mid' : 'win_small', { tier, delay: 0.12 });
      [...new Set(e.lines.map(l => l.sym))].filter(s => WIN_SES[s]).slice(0, 2).forEach((s, i) => sesCal(WIN_SES[s], { delay: 0.3 + i * 0.12 }));
      const ms = e.lines.filter(l => l.mult > 1);
      const mc = e.lines.reduce((a, l) => a + l.cells.reduce((b, c) => b + c[0], 0) / l.cells.length, 0) / e.lines.length;
      const p = hucreKomp(Math.round(mc), 2); medusa.bak(p.x, p.y);
      if (x >= 5 && medusa.durum === 'idle') medusa.tepki('react_small');
      await Promise.all([tahta.kazanc(specs, { turbo: turboMu() }), ...ms.slice(0, 4).map((l, i) => S.wait(T(0.12) + i * T(0.1)).then(() => carpanGoster(l)))]);
      st.toplam = e.total; st.kazandi = true; hooks.win({ total: st.toplam });
    },
    // Medusa looks: a gold gaze from her eyes to one symbol of every paying run, which turns to stone on a rising plinth;
    // the old statues of the paying runs climb their rung
    async petrify(e) {
      tahta.kazancTemizle();
      medusa.tepki('petrify'); SO.sayac.taslasma += e.cells.length;
      await S.wait(T(0.3));
      const goz = gozEf();
      sesCal('gaze');
      await Promise.all(e.cells.map((h, i) => (async () => {
        await S.wait(i * T(0.07));
        const q = hucreEf(h.c, h.r);
        await S.Efekt.uc(goz, q, { renk: ALTIN, sure: T(0.26), yay: -40, olcekSon: 0.6, patlama: { adet: 6 } });
        sesCal('petrify', { delay: 0 });
        const s = heykelKoy(h.c, h.r, h.sym, h.mult); await s.tasla();
      })()));
      if (e.climbs.length) {
        await S.wait(T(0.08));
        await Promise.all(e.climbs.map((u, i) => S.wait(i * T(0.08)).then(() => { const h = heykeller.get(anah(u.c, u.r)); sesCal('plinth_up', { tier: BASAMAK(u.to) >= 4 ? 3 : 2 }); return h && h.tirman ? h.tirman(u.to) : null; })));
        if (e.climbs.some(u => u.to >= 25) && medusa.durum === 'idle') medusa.tepki('multiplier');
      }
      await S.wait(T(0.12));
    },
    // the base round is over: the statues crumble
    async spinEnd(e, sonraki, hooks) { await spinBitti(hooks, e.win, true); },
    // 3+ medallions: they glow and stare, Medusa beckons
    async trigger(e, sonraki, hooks) {
      await spinBitti(hooks, st.tabanKazanc, false);
      if (root.Ses && root.Ses.isit) root.Ses.isit(['bonus_trigger', 'bonus_intro', 'bonus_outro', 'music:' + ((BONUS[e.kind] || BONUS.garden).muzik)]);
      sesCal('bonus_trigger'); medusa.tepki('bonus');
      await tahta.kazanc({ hucreler: e.cells, tur: 'kume', renk: IZ.S, izYap: () => null }, { turbo: turboMu() });
    },
    // the bonus: the kit's card, then the transition; the board is emptied of statues and the opening stone Wilds are made
    async fsTrigger(e, sonraki, hooks) {
      st.bonus = e.kind; st.bonusTaban = st.toplam; st.sonLeft = undefined;
      await hooks.bonusStart({ kind: e.kind, spins: e.respins });
      await bonusGecis(true, e);
      if (!st.gec) {
        medusa.tepki('petrify'); await S.wait(T(0.3));
        const goz = gozEf();
        await Promise.all(e.statues.map((h, i) => (async () => {
          await S.wait(i * T(0.06)); const q = hucreEf(h.c, h.r);
          await S.Efekt.uc(goz, q, { renk: (BONUS[e.kind] || BONUS.garden).renk, sure: T(0.24), yay: -30, olcekSon: 0.6 });
          sesCal('petrify'); const s = heykelKoy(h.c, h.r, 'W', h.mult); await s.tasla({ sure: 0.5 });
        })()));
      } else for (const h of e.statues) heykelKoy(h.c, h.r, 'W', h.mult);
    },
    // Unveiled ends under 300x: the rules' floor tops it up, shown honestly on the board
    async floor(e, sonraki, hooks) {
      st.toplam += e.to - e.from; hooks.win({ total: st.toplam });
      if (st.gec) return;
      sesCal('floor_up'); const m = tahtaMerkez();
      const P = PX(), kap = new P.Container(), n = sayi(64, { bicim: v => 'x' + Math.round(v) }); n.kur(e.to / 100); kap.addChild(n.view); kap.position.set(m.x, m.y); S.katman.efekt.addChild(kap);
      S.Efekt.isinlar(m.x, m.y, { adet: 10, yaricap: 260 * durum.k, renk: BONUS.unveiled.renk, sure: T(1.2), alfa: 0.4 });
      await S.tween(T(0.4), e2 => kap.scale.set(durum.k * (0.3 + 0.9 * e2)), S.ease.back); await S.wait(T(0.6));
      await S.tween(T(0.25), e2 => { kap.alpha = 1 - e2; }); yokEt(kap);
    },
    wincap(e, sonraki, hooks) { st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); S.Efekt.sarsinti(12 * durum.k, 0.5, { hedef: komp }); sesCal('max_win'); },
    async fsEnd(e, sonraki, hooks) {
      if (st.gec) { S.saat.skip(false); tahta.kazancTemizle(true); if (st.tahta) tahta.koy(st.tahta); if (st.son && st.son.plinths) heykelleriKur(st.son.plinths, st.son.board); }
      sesCal('bonus_outro');
      const kart = hooks.bonusEnd({ kind: e.kind, win: e.win, total: st.toplam, skipped: st.gec, capped: st.tavan });
      await kutla(e.win / 100, kart);
      await bonusGecis(false, e);
      st.bonus = null; st.gec = false; st.kartli = true;
    },
    // the end of the round: the shell counts BIG / MEGA / EPIC on its card; the stage celebrates behind it
    async finalWin(e, sonraki, hooks) {
      if (st.spinAcik) await spinBitti(hooks, st.tabanKazanc, true);
      const kart = hooks.final({ win: e.win });
      if (st.kartli) await kart; else await kutla(e.win / 100, kart);
      sayimBitir();
    },
  };
  async function spinBitti(hooks, win, ufala) {
    if (!st.spinAcik) return; st.spinAcik = false;
    if (st.kazandi) hooks.spinEnd({ win: win || 0, total: st.toplam }); else hooks.spinEnd({ win: 0, total: st.toplam });
    if (!st.kazandi && Math.random() < 0.2 && medusa.durum === 'idle' && !st.mystery) medusa.tepki('sad');
    if (ufala) await heykelleriUfala(true);
    if (st.slam) S.saat.slam(false);
  }

  /* oynat(round, hooks, ctx): plays one round's events in order. round.events is the engine's book. */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [];
    st = { toplam: 0, bonus: null, tavan: false, gec: false, slam: false, kartli: false, tabanKazanc: 0, son: null, tahta: null, ctx: ctx || {}, spinAcik: false, kazandi: false, adim: 0 };
    durum.mesgul = true; SO.sayac.tur++; S.saat.skip(false); S.saat.slam(false);
    try {
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i];
        if (e.type === 'spinEnd' || (e.type === 'win' && !st.bonus)) st.tabanKazanc = e.type === 'win' ? e.total : st.tabanKazanc;
        // a skipped bonus is NOT played faster: what is left is only added up (the board and the statues follow), then the card
        if (st.gec && st.bonus && e.type !== 'fsEnd') {
          if (e.type === 'win') st.toplam = e.total;
          else if (e.type === 'wincap') { st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); }
          else if (e.type === 'floor') st.toplam += e.to - e.from;
          else if (e.type === 'reveal') { st.tahta = e.board; st.son = e; }
          continue;
        }
        const h = OLAY[e.type]; say(e.type);
        if (h) await h(e, ev[i + 1], hooks); else console.warn('sahne-oyun: no handler for event "' + e.type + '"');
      }
    } finally {
      durum.mesgul = false; S.saat.skip(false); S.saat.slam(false); if (kutlama) kutlaBitir(); sayimBitir();
      if (antiAcik && root.Ses) { root.Ses.dur('anticipation', 0.1); antiAcik = false; }
      if (medusa && medusa.durum === 'anticipate') medusa.birak();
    }
  }

  // =====================================================================================================================
  // 5. transitions and celebrations
  // =====================================================================================================================
  // bonus entry / exit: an iris in the bonus's own colour closes on Medusa's eyes; while the screen is covered the emblem
  // flashes, the sky turns (night for Gorgon Glare and Unveiled), the colour grade and the music change
  async function bonusGecis(ac, e) {
    SO.sayac.gecis++;
    const B = BONUS[e.kind] || BONUS.garden, m = gozEf();
    if (ac) {
      sesCal('bonus_intro');
      await S.Efekt.gecis.iris({ x: m.x, y: m.y, renk: B.perde, sure: T(0.5), acSure: T(0.6), bekle: 0.3, orta: () => {
        durum.bonus = e.kind; tahta.kazancTemizle(true);
        for (const h of [...heykeller.values()]) tahta.yapiskanKaldir(h.c, h.r); heykeller.clear();
        arka.gece.alpha = B.gece ? 1 : 0;
        const P = PX(), g = new P.Container(), hale = spr('fx/glow', 520 * durum.k), a = spr(B.amblem, 300 * durum.k), t = tahtaMerkez();
        hale.tint = B.renk; hale.blendMode = 'add'; g.addChild(hale, a); g.position.set(t.x, t.y); S.katman.ust.addChild(g);
        S.Efekt.patlat('isilti', t.x, t.y, { adet: 18, alan: [260 * durum.k, 260 * durum.k], renk: [0xffffff, B.renk], katman: S.katman.ust });
        S.tween(0.8, (k, u) => { g.scale.set(0.55 + 0.5 * k); g.alpha = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3; hale.rotation = u * 0.6; }, S.ease.out, { ambient: true }).then(() => yokEt(g));
        muzik(B.muzik);
      } });
      S.Efekt.gecis.renk(B.ton[0], { guc: B.ton[1], vinyet: B.ton[2], sure: 0.6 });
      medusa.tepki('bonus'); arka.peg.uc();
    } else {
      await S.Efekt.gecis.iris({ x: m.x, y: m.y, renk: 0x1a1024, sure: T(0.45), acSure: T(0.55), orta: () => {
        durum.bonus = null; tahta.kazancTemizle(true);
        for (const h of [...heykeller.values()]) tahta.yapiskanKaldir(h.c, h.r); heykeller.clear(); durum.heykel = 0;
        arka.gece.alpha = 0; muzik('base');
      } });
      S.Efekt.renkKatmani().sifirla(0.5);
    }
  }
  // the shell's tier steps (BIG -> MEGA -> EPIC): Medusa laughs again, gold bursts from the plinth
  function kademe() {
    if (!kutlama) return; medusa.tepki('react_big');
    const m = tahtaMerkez(); S.Efekt.patlat('isilti', m.x, m.y, { adet: 24, alan: [500 * durum.k, 300 * durum.k], renk: [0xffffff, ALTIN] });
    S.Efekt.sarsinti(6 * durum.k, 0.3, { hedef: komp });
  }
  /* kutla(x, kart): while the shell's card is open, the stage celebrates behind it in proportion to the win:
     Medusa laughs, gold rays behind the plinth, a fountain of gold and stone chips at its foot */
  async function kutla(x, kart) {
    if (!(x >= SO.esikler.big) || st.gec) { await kart; return; }
    SO.sayac.kutlama++;
    const m = tahtaMerkez(), alt = ef(grup, MERKEZ.x, CER.y + CER.h - 10);
    medusa.tepki('react_big');
    kutlama = { isin: S.Efekt.isinlar(m.x, m.y, { yaricap: 560 * durum.k, renk: ALTIN, alfa: 0.42, katman: S.katman.arka }),
      cesme: S.Efekt.paraCesmesi(alt.x, alt.y, { kazanc: x, sure: 30 }) };
    S.Efekt.patlat('tema', m.x, m.y, { adet: 10, doku: [0, 1, 2, 3, 4, 5, 6, 7].map(i => 'sym/chip' + i), olcek: [0.3, 0.55], hiz: [200, 420], yon: -90, yayilim: 140, yercekimi: 900 });
    S.Efekt.sarsinti(x >= SO.esikler.epic ? 10 : 5, 0.4, { hedef: komp });
    try { await kart; } finally { kutlaBitir(); }
  }
  function kutlaBitir() { const k = kutlama; kutlama = null; if (!k) return; if (k.cesme && k.cesme.durdur) k.cesme.durdur(); if (k.isin) k.isin.kapat(0.4); }

  // ---- what the shell tells the stage ----
  function slam() { if (!st || st.slam) return; st.slam = true; tahta.slam(); S.saat.slam(true); }
  function skip() { if (!st || !st.bonus) return; st.gec = true; tahta.slam(); S.saat.skip(true); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; tahta.turbo = turboMu(); S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 1.8 : durum.turbo === 1 ? 1.25 : 1)); }
  function bosta(d) { if (medusa && d === 'bosta' && medusa.durum !== 'idle' && !durum.mesgul) medusa.birak(); }
  function basla() { if (root.Ses && root.Ses.ortam) root.Ses.ortam('ambience'); }

  // sym.json is read once (statue geometry); oyun.js does not need it
  const _yukle = yukle;
  async function yukleSY(o, ilerleme) { SY_ = await (await fetch('assets/art/sym/sym.json')).json(); return _yukle(o, ilerleme); }

  Object.assign(SO, { yukle: yukleSY, yerlestir, oynat, slam, skip, hiz, bosta, basla, kutu, OLAY, SEMBOLLER, sesKoprusu, kabukSesi, heykelKoy, heykelleriKur });
  Object.defineProperties(SO, { tahta: { get: () => tahta }, maskot: { get: () => medusa }, durum: { get: () => durum }, komp: { get: () => komp }, heykeller: { get: () => heykeller } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
