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
  let st = null, kutlama = null, kuyrukMaske = null;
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
      ['torso', 'head', 'head_hiss', 'head_laugh', 'armL', 'armR', 'lidL', 'lidR', 'pupilL', 'pupilR', 'glowL', 'glowR', 'tail', 'tailEnd'].concat(Array.from({ length: 12 }, (_, i) => 'snake' + String(i).padStart(2, '0'))).map(n => 'maskot/' + n));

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
    S.every(girisTik); S.every(toplamTik);
    ilerleme(1); SO.hazir = true;
    girisYukle();                                                    // the intro scenes' art loads in the background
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
      const sag = Math.random() < 0.5, k = 0.12 + Math.random() * 0.06, sure = 9 + Math.random() * 4;
      // audit 2 Dec night (red 10): the whole figure stays under the window's top (a wide window shows less sky): its highest
      // point (wing tip at the top of the flap) is measured from the textures, the window's top is read in this layer's space
      const ust = kap.parent ? kap.parent.toLocal({ x: 0, y: 0 }).y : 0, yukari = (kanat.texture.height * 0.86 + 28 + govde.texture.height * 0.5) * k;
      const y0 = Math.max(70, ust + 14 + yukari + 48) + Math.random() * 110;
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
    // audit 2 Dec night (red 1): the torso's tail must END at the pillar, never on it: mask = everything right of the pillar's
    // right edge (design x 950) plus everything above y 318 (arms, hands, snakes reach up there; the tail is lower, y 340-414)
    kuyrukMaske = new P.Graphics().rect(950, -4000, 8000, 12000).fill(0xffffff).rect(-4000, -4000, 8000, 4318).fill(0xffffff);
    kuyrukMaske.label = 'kuyrukMaske'; komp.addChild(kuyrukMaske);
    S.every((dt, t) => { if (arka.kuyruk) arka.kuyruk.rotation = 0.1 * Math.sin(t / 1000 * Math.PI * 2 / 4.6); });
    logo = spr('logo', 0, { ax: 0, ay: 0 }); logo.label = 'logo'; S.katman.on.addChild(logo);
  }

  // portrait: no pillar to go behind; the tail ends in its own painted curl (tailEnd), so the torso is not masked
  function kuyrukMaskeKoy(ac) { const d = medusa && medusa.parca('torso'); if (!d || !kuyrukMaske) return; d.mask = ac ? kuyrukMaske : null; kuyrukMaske.visible = !!ac; }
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
      medusa.view.position.set(MO.x, MO.y); grup.position.set(-MO.x, -MO.y); medusa.boya('tail', { goster: null }); medusa.boya('tailEnd', { goster: false }); arka.kuyruk.visible = true; kuyrukMaskeKoy(true);
      const lw = Math.min(LOGO.w * s * 1.08, Math.max(140, (CER.x - 6) * s + x0 - f.x - 10));
      logo.scale.set(lw / logo.texture.width); logo.position.set(Math.max(f.x + 8, x0 + LOGO.x * s), f.y + Math.max(4, LOGO.y * s));
      durum.k = s;
    } else {
      // the board low and wide (about 97 % of the width), Medusa above its top-right corner, the logo top-left beside her
      const genis = CER.x + CER.w + 20 - CER.x, yuk = CER.y + CER.h - (PORT_MO.y + MBOX[1] - MO.y);
      const s = Math.min(f.w * 0.985 / genis, f.h / yuk), x0 = f.x + (f.w - genis * s) / 2 - CER.x * s, y0 = f.y + f.h - (CER.y + CER.h) * s;
      komp.scale.set(s); komp.position.set(x0, y0);
      medusa.view.position.set(PORT_MO.x, PORT_MO.y); grup.position.set(-PORT_MO.x, -PORT_MO.y); medusa.boya('tail', { goster: false }); medusa.boya('tailEnd', { goster: true }); arka.kuyruk.visible = false; kuyrukMaskeKoy(false);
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
        S.Efekt.patlat('tema', p.x, p.y, { omur: [0.45, 0.85], surtunme: 0.3, salinim: [0, 0], adet: 7, doku: [0, 1, 2, 3, 4, 5, 6, 7].map(i => 'sym/chip' + i), olcek: [0.25, 0.45], hiz: [120, 260], yon: -90, yayilim: 160, yercekimi: 1400, donus: [-6, 6] });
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
        S.Efekt.patlat('tema', p.x, p.y, { omur: [0.45, 0.85], surtunme: 0.3, salinim: [0, 0], adet: 4, doku: ['sym/chip2', 'sym/chip4', 'sym/chip6', 'sym/chip7'], olcek: [0.2, 0.36], hiz: [60, 160], yon: -90, yayilim: 140, yercekimi: 1400 });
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
  // audit 2 Dec night (red 2): a gaze beam leaves her EYES while they glow. bakisBekle() forces the petrify reaction (it outranks
  // react_big, whose eyes are shut) and resolves on the clip's own 'bakis' moment; each beam takes the eye point of its frame.
  let bakisBek = [];
  function bakisBekle() {
    return new Promise(res => { let bitti = false; const f = () => { if (!bitti) { bitti = true; res(); } }; bakisBek.push(f); medusa.tepki('petrify', { oncelik: 4 }); S.wait(T(0.7)).then(f); });
  }
  const bakisAralik = n => Math.min(T(0.07), T(0.5) / Math.max(1, n));
  function fx(e, k) {
    if (k === medusa && e.name === 'bakis' && bakisBek.length) { const w = bakisBek; bakisBek = []; w.forEach(f => f()); }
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
        hooks.spinStart({ first: true, free: false }); sonGen++;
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
      SO.sayac.taslasma += e.cells.length;
      await bakisBekle();
      sesCal('gaze');
      const ara = bakisAralik(e.cells.length);
      await Promise.all(e.cells.map((h, i) => (async () => {
        await S.wait(i * ara);
        const q = hucreEf(h.c, h.r);
        await S.Efekt.uc(gozEf(), q, { renk: ALTIN, sure: T(0.26), yay: -40, olcekSon: 0.6, patlama: { adet: 6 } });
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
      st.bonus = e.kind; st.bonusTaban = st.toplam; st.sonLeft = undefined; st.fsOlay = e; st.girisSahne = false; st.ortaYapildi = false; sonGen++;
      await hooks.bonusStart({ kind: e.kind, spins: e.respins });          // the game's own intro scene plays in here (bonusGiris)
      await bonusGecis(true, e);
      if (!st.gec) {
        await bakisBekle();
        const ara = bakisAralik(e.statues.length);
        await Promise.all(e.statues.map((h, i) => (async () => {
          await S.wait(i * ara); const q = hucreEf(h.c, h.r);
          await S.Efekt.uc(gozEf(), q, { renk: (BONUS[e.kind] || BONUS.garden).renk, sure: T(0.24), yay: -30, olcekSon: 0.6 });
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
      // the total scene shows what the bar's BONUS WIN shows: the round's total (the trigger spin's win included), never a second figure
      const kart = hooks.bonusEnd({ kind: e.kind, win: st.toplam, total: st.toplam, skipped: st.gec, capped: st.tavan });
      await kart;                                     // ui-core 0.3.3: the game's own total scene (§7) covers the board and celebrates
      await bonusGecis(false, e);
      st.bonus = null; st.gec = false; st.kartli = true;
    },
    // the end of the round: the shell counts BIG / MEGA / EPIC on its card; the stage celebrates behind it
    async finalWin(e, sonraki, hooks) {
      if (st.spinAcik) await spinBitti(hooks, st.tabanKazanc, true);
      if (!st.bonus) sondur();
      const kart = hooks.final({ win: e.win });
      if (st.kartli) await kart; else await kutla(e.win / 100, kart);
      sayimBitir();
    },
  };
  /* sondur(): the win picture goes out after the spin (owner 2 Dec night: "after the spin the lines just stay on"). The runs of a
     spin are shown all together (win); the statues then take the place of the bands (petrify clears them) and the next respin
     starts, so there is no line-by-line cycle. Whatever is still lit when the round's spin ends (a capped win, the medallions'
     glow, a statue's halo) fades ~0.9 s later (turbo, autoplay: 0.45 s); the board is back to full brightness within ~1.1 s.
     A new spin or a bonus cancels it (sonGen). */
  let sonGen = 0;
  function sondur() {
    const gen = ++sonGen, k = turboMu() || (st && st.ctx && st.ctx.auto) ? 0.5 : 1;
    SO.sayac.sondur = (SO.sayac.sondur || 0) + 1;
    S.wait(0.9 * k, { ambient: true }).then(() => { if (gen !== sonGen || !tahta) return; tahta.kazancTemizle(); SO.sayac.sonen = (SO.sayac.sonen || 0) + 1; });
  }
  async function spinBitti(hooks, win, ufala) {
    if (!st.spinAcik) return; st.spinAcik = false;
    if (st.kazandi) hooks.spinEnd({ win: win || 0, total: st.toplam }); else hooks.spinEnd({ win: 0, total: st.toplam });
    if (!st.kazandi && Math.random() < 0.2 && medusa.durum === 'idle' && !st.mystery) medusa.tepki('sad');
    if (ufala) await heykelleriUfala(true);
    if (st.slam) S.saat.slam(false);
    sondur();
  }

  /* oynat(round, hooks, ctx): plays one round's events in order. round.events is the engine's book. */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [];
    st = { fsOlay: null, girisSahne: false, ortaYapildi: false, toplam: 0, bonus: null, tavan: false, gec: false, slam: false, kartli: false, tabanKazanc: 0, son: null, tahta: null, ctx: ctx || {}, spinAcik: false, kazandi: false, adim: 0 };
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
      if (!st.girisSahne) sesCal('bonus_intro');
      if (!st.girisSahne) await S.Efekt.gecis.iris({ x: m.x, y: m.y, renk: B.perde, sure: T(0.5), acSure: T(0.6), bekle: 0.3, orta: () => bonusOrta(e) });
      else if (!st.ortaYapildi) bonusOrta(e);
      S.Efekt.gecis.renk(B.ton[0], { guc: B.ton[1], vinyet: B.ton[2], sure: 0.6 });
      medusa.tepki('bonus'); arka.peg.uc();
    } else if (st && st.tabanHazir) {
      // the game's total scene (§7) made the base ready under its cover and faded out over it: no second transition
      st.tabanHazir = false;
    } else {
      await S.Efekt.gecis.iris({ x: m.x, y: m.y, renk: 0x1a1024, sure: T(0.45), acSure: T(0.55), orta: tabanaDon });
      S.Efekt.renkKatmani().sifirla(0.5);
    }
  }
  // the base made ready after a bonus while something covers the screen (the iris, or the game's own total scene)
  function tabanaDon() {
    durum.bonus = null; tahta.kazancTemizle(true);
    for (const h of [...heykeller.values()]) tahta.yapiskanKaldir(h.c, h.r); heykeller.clear(); durum.heykel = 0;
    arka.gece.alpha = 0; muzik('base');
  }
  // the board made ready for a bonus while something covers the screen (the iris, or the game's own intro scene)
  function bonusOrta(e) {
    const B = BONUS[e.kind] || BONUS.garden; if (st) st.ortaYapildi = true;
    sonGen++; durum.bonus = e.kind; tahta.kazancTemizle(true);
    for (const h of [...heykeller.values()]) tahta.yapiskanKaldir(h.c, h.r); heykeller.clear();
    arka.gece.alpha = B.gece ? 1 : 0;
    muzik(B.muzik);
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
    S.Efekt.patlat('tema', m.x, m.y, { omur: [0.45, 0.85], surtunme: 0.3, salinim: [0, 0], adet: 10, doku: [0, 1, 2, 3, 4, 5, 6, 7].map(i => 'sym/chip' + i), olcek: [0.3, 0.55], hiz: [200, 420], yon: -90, yayilim: 140, yercekimi: 1400 });
    S.Efekt.sarsinti(x >= SO.esikler.epic ? 10 : 5, 0.4, { hedef: komp });
    try { await kart; } finally { kutlaBitir(); }
  }
  function kutlaBitir() { const k = kutlama; kutlama = null; if (!k) return; if (k.cesme && k.cesme.durdur) k.cesme.durdur(); if (k.isin) k.isin.kapat(0.4); }

  // =====================================================================================================================
  // 6. the game's own bonus intro scenes (ui-core 0.3.1, API.md §3; owner 2 Dec night: "the bonus intro screen looks amateur").
  //    Each bonus has its own full-screen moment with its own painted plate, light, painted name and painted count; Medusa is in
  //    it (a second puppet of the same definition, coiled round a free-standing marble column: the board frame's right pillar,
  //    so her tail goes behind it exactly as it goes behind the frame in the game) and her stare makes the bonus's opening
  //    stone Wilds (Stone Garden 2, Gorgon Glare 5, Unveiled 6) with their plinth multipliers:
  //      garden    green dusk over the hedge maze: her eyes glow, two snakes strike, green gazes raise two stone serpents
  //      glare     night on the temple steps: the golden glow swells, five coloured Wilds stand, a gold sweep turns them to stone
  //      unveiled  midnight dais: dark clouds part from a pink moon, Medusa laughs, six statues rise in a row
  //    The scene is a pure function of its time (poz): playing, skipping (ctx.atla) and the held last frame are the same code.
  //    It runs on the ambient clock (turbo does not shorten it: 2.5-2.8 s). The kit keeps the tap layer, the hint and the count.
  // =====================================================================================================================
  const GIRIS = {
    garden: { T: 2.5, ad: 'giris/ad_garden', bg: 'giris/garden', ton: 0x06241c, isik: 0x7fe0a0, adAn: 1.25, sayAn: 1.6, fx: 0.4 },
    glare: { T: 2.6, ad: 'giris/ad_glare', bg: 'giris/glare', ton: 0x120a24, isik: 0xffd257, adAn: 1.4, sayAn: 1.75, fx: 0.45 },
    unveiled: { T: 2.8, ad: 'giris/ad_unveiled', bg: 'giris/unveiled', ton: 0x1a0620, isik: 0xff7ad8, adAn: 1.55, sayAn: 1.9, fx: 0.42 },
  };
  // Medusa's extent in her view space (design px minus MO) with the tail curl shown: hair top, hip hand, the curl's left end
  // and its foot (tailEnd: x -279 .. , bottom y 211). No column any more (audit 2 Dec night, red 5): she floats, as in the game
  const M_UST = 6 - MO.y, M_SAG = 1288 - MO.x, M_SOL = -279, M_ALT = 211;   // M_SOL: the left of the curled tip (art/kuyruk-ucu.py, audit 2 red 1)
  let G0 = null, girisYuk = null, GR = null, girisCoz = null;
  const ar = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  const mix = (a, b, k) => (Math.round(((a >> 16) & 255) + ((((b >> 16) & 255) - ((a >> 16) & 255)) * k)) << 16) | (Math.round(((a >> 8) & 255) + ((((b >> 8) & 255) - ((a >> 8) & 255)) * k)) << 8) | Math.round((a & 255) + (((b & 255) - (a & 255)) * k));
  function girisYukle() {
    if (!girisYuk) girisYuk = (async () => {
      await S.doku.yukle({ taban: 'assets/art/', dosyalar: ['giris/garden', 'giris/glare', 'giris/unveiled', 'giris/ad_garden', 'giris/ad_glare', 'giris/ad_unveiled', 'giris/respins'] });
      const meta = await (await fetch('assets/art/giris/rakam.json')).json(), base = await PX().Assets.load('assets/art/giris/rakam.webp');
      GR = S.Efekt.sayiAtlas(meta, base); GR.line = meta.line;
    })().catch(e => { console.warn('sahne-oyun: intro art missing', e); });
    return girisYuk;
  }
  // a statue of the scene: plinth (foot at 0,0), the stone serpent on it (and for Gorgon Glare its coloured twin), plinth number
  function girisHeykel(u, mult, renkli) {
    const P = PX(), kap = new P.Container(), ic = new P.Container(), st_ = SY().statue, k = u / 200;
    // contact shadow (audit 3): a soft dark ellipse where the plinth meets the ground, under the plinth's foot
    const golge = new P.Sprite(S.Efekt.doku('yumusak')); golge.anchor.set(0.5); golge.tint = 0x000000; golge.alpha = 0.7; golge.width = 1.0 * u; golge.height = 0.2 * u; golge.y = 0.01 * u; kap.addChild(golge);
    kap.addChild(ic);
    const kaide = spr('sym/plinth', 0, { ax: 0.5, ay: 1 }); kaide.width = st_.plinth.size[0] * k; kaide.height = st_.plinth.size[1] * k; ic.addChild(kaide);
    const ayak = (st_.symbol.bottom - st_.plinth.y - st_.plinth.size[1]) * k, ss = SY().stone.wild, sy = SY().symbols.wild;
    const tas = spr('sym/wild_stone', 0, { ax: 0.5, ay: 1 }); tas.width = ss.size[0] * st_.symbol.scale * k; tas.height = ss.size[1] * st_.symbol.scale * k; tas.y = ayak; ic.addChild(tas);
    let renk = null; if (renkli) { renk = spr('sym/wild', 0, { ax: 0.5, ay: 1 }); renk.width = sy.size[0] * st_.symbol.scale * k; renk.height = sy.size[1] * st_.symbol.scale * k; renk.y = ayak; ic.addChild(renk); tas.alpha = 0; }
    const n = sayi((60 + 3 * BASAMAK(mult)) * k, { bicim: v => 'x' + Math.round(v) }); n.kur(mult); n.view.y = (st_.text.box[1] + st_.text.box[3] / 2 - st_.plinth.y - st_.plinth.size[1]) * k; ic.addChild(n.view);
    const w = n.view.getLocalBounds().width, maxW = (st_.text.box[2] + 10) * k; if (w > maxW) n.view.scale.set(n.view.scale.x * maxW / w);
    return { kap, ic, tas, renk, n, u, tasYap: 0, durdu: false };
  }
  // portrait statues (audit 2, red 2: a back row straight behind the front one stood on the serpents' heads): every plinth on the
  // floor. 4+ statues stand in one zigzag across the width, every second one a step further back (0.3 u higher on screen,
  // 0.84 the size); a statue is 0.62 u wide, so with u <= step / 0.58 a back plinth never overlaps its front neighbours and its
  // foot is always seen on the floor between them. 1-3 statues: one row.
  function portStatu(n, V) {
    const iki = n >= 4, ad = V.w * 0.92 / Math.max(1, n), arkaK = 0.84, geri = 0.3;
    const u = Math.min(iki ? ad / ((0.62 + 0.62 * arkaK) / 2 + 0.01) : ad * 0.92, 0.16 * V.h, 260);
    return { iki, ad, u, arkaK, geri, sol: V.x + V.w * 0.04, tepe: iki ? Math.max(1.05, geri + arkaK * 1.05) : 1.05 };
  }
  // a marble step cut from the intro plate's own floor rim (plate v 0.845-0.95, centred): its floor surface is the top fifth, where
  // the feet stand (feet at y), the gold meander face below; h = the sprite's height; aspect kept (wider crop) up to 40 % of the plate
  function teras(g, y, h, ton) {
    const P = PX(), src = S.doku.al(g.D.bg), fr = src.frame, v0 = 0.845, v1 = 0.95, ch = (v1 - v0) * fr.height, s = h / ch;
    const cw = Math.min(0.4 * fr.width, g.V.w * 1.06 / s), tx = new P.Texture({ source: src.source, frame: new P.Rectangle(fr.x + fr.width * 0.5 - cw / 2, fr.y + v0 * fr.height, cw, ch) });
    const sp = new P.Sprite(tx); sp.anchor.set(0.5, 0); sp.height = h; sp.width = g.V.w * 1.06; sp.position.set(g.cx, y - 0.2 * h); sp.tintTaban = ton; sp.tint = ton;
    return sp;
  }
  function girisKur(kind, mults) {
    const P = PX(), D = GIRIS[kind] || GIRIS.garden, V = Y ? Y.gorunen : { x: 0, y: 0, w: 1280, h: 720 };
    const port = V.h > V.w * 1.05, cx = V.x + V.w / 2, cy = V.y + V.h / 2;
    const F = SO.serbest && SO.serbest.h > 0 ? SO.serbest : { y: V.y, h: V.h * 0.86 }, altY = Math.min(V.y + V.h, F.y + F.h);
    const g = { kind, D, V, port, cx, cy, altY, t: 0, isaret: new Set(), hazir: false, heykel: [] };
    g.kap = new P.Container(); g.kap.label = 'bonusGiris'; S.katman.ust.addChild(g.kap);
    g.kap.addChild(new P.Graphics().rect(V.x - 80, V.y - 80, V.w + 160, V.h + 160).fill(D.ton));
    g.kam = new P.Container(); g.kam.pivot.set(cx, cy); g.kam.position.set(cx, cy); g.kap.addChild(g.kam);
    // the plate covers the window; a portrait window keeps the plate's focal column (fx) on screen
    g.bg = spr(D.bg, 0); const k = g.bgK = Math.max(V.w / 1536, V.h / 864) * 1.05; g.bg.scale.set(k);
    const pay = Math.max(0, (1536 * k - V.w) / 2); g.bg.position.set(cx + Math.max(-pay, Math.min(pay, (0.5 - D.fx) * 1536 * k * (port ? 1 : 0.25))), cy); g.kam.addChild(g.bg);
    // the camera push moves only the backdrop (plate + light/moon/clouds), about the window's centre; Medusa, the statues,
    // the name and the count keep their layout, so the push never carries them past the window's edge
    g.bg0 = { x: g.bg.x, y: g.bg.y };
    g.nok = (u, v) => ({ x: g.bg0.x + (u - 0.5) * 1536 * k, y: g.bg0.y + (v - 0.5) * 864 * k });
    g.arka = new P.Container(); g.arka.pivot.set(cx, cy); g.arka.position.set(cx, cy); g.kam.addChild(g.arka);
    g.isik = new P.Sprite(S.Efekt.doku('yumusak')); g.isik.anchor.set(0.5); g.isik.blendMode = 'add'; g.isik.tint = D.isik; g.isik.alpha = 0; g.arka.addChild(g.isik);
    // Medusa: her hair top 4 % under the window's top; her tail curl ends above the floor band where the tap hint sits.
    // Portrait (audit of the re-shoot: the painted name sat over her face): the name and the count take the top of the window,
    // Medusa stands centred between the count and the statues' heads; nothing of her reaches below their heads (audit 2, red 2:
    // the middle x50 plinth stood over her tail)
    const bant = (port ? 0.075 : 0.1) * V.h, adTex = S.doku.al(D.ad);
    const pAd = port ? (() => { const w = Math.min(0.8 * V.w, 620), sc = w / adTex.width, h = adTex.height * sc, y = Math.max(V.y + 0.1 * V.h, V.y + 0.02 * V.h + 1.2 * h / 2 + 0.04 * w + 3), rH = 0.085 * V.h;
      return { y, alt: y + h * 0.5 + rH * 0.72 + rH * 0.62 }; })() : null;
    const ust = port ? pAd.alt + 0.01 * V.h : V.y + 0.04 * V.h;
    let ms;
    if (port) {   // the statues' heads: the same layout as below (portStatu); a statue is ~1.05 u tall
      const P0 = portStatu(mults.length, V), tepe = altY - bant - P0.u * P0.tepe;
      ms = Math.min((tepe - ust) / (M_ALT - M_UST), 0.92 * V.w / (M_SAG - M_SOL)); }
    else ms = Math.min((altY - bant - 0.06 * V.h - ust) / (M_ALT - M_UST), 0.5 * V.w / (M_SAG - M_SOL));
    const MY = ust - M_UST * ms, MX = port ? V.x + V.w / 2 - ((M_SAG + M_SOL) / 2) * ms : V.x + V.w * 0.975 - M_SAG * ms;
    g.ms = ms; g.MX = MX; g.MY = MY;
    const M = g.M = S.Kukla.olustur(SO.maskotTanim, { tohum: 47 }); M.view.scale.set(ms); M.view.position.set(MX, MY); M.boya('tail', { goster: false }); M.boya('tailEnd', { goster: true });
    M.on('fx', e => { try { const d = e.data || {}; if (e.name === 'isilti' || e.name === 'toz') { const p = M.nokta(d.part) || { x: 0, y: 0 }, q = g.parc.toLocal(M.view.toGlobal(p)); S.Efekt.patlat(e.name, q.x, q.y, { adet: d.adet || 5, katman: g.parc }); } } catch (x) { /* */ } });
    g.kam.addChild(M.view);
    g.parc = new P.Container(); g.kam.addChild(g.parc);
    // the statues, on the floor left of Medusa (portrait: a front row under her)
    const n = mults.length, yer = altY - bant, sol = V.x + V.w * (port ? 0.06 : 0.05), sag = port ? V.x + V.w * 0.64 : Math.min(MX + M_SOL * ms - 0.02 * V.w, V.x + 0.62 * V.w);
    // Unveiled, landscape (audit 3, red 1: the plinths floated 25-30 px above the floor): the feet stand on the plate's round marble
    // floor, measured in plate units (its back edge is v 0.72, the rim v 0.885), every second statue a step further back; the row
    // ends left of the kit's tap hint, which lies on that floor. The floor moves with the camera push, so the statues follow it (poz)
    const zemV = kind === 'unveiled' && !port, ZOOM = 1.06;
    let sagS = sag;
    if (zemV) { let ipSol = cx - 0.1 * V.w; try { const r = root.document.querySelector('[data-ui="bonusintro-hint"]').getBoundingClientRect(), ww = root.innerWidth || 0; if (r.width > 0 && ww > 0) ipSol = V.x + r.left / ww * V.w; } catch (e) { /* */ }
      sagS = Math.min(sag, ipSol - 0.02 * V.w); }
    const zemY = v => g.nok(0.5, v).y, tutY = y => g.cy + (y - g.cy) * ZOOM;   // plate y at z = 1 -> on screen at the held push
    const aralik = (sagS - sol) / n, u = Math.min(aralik * (zemV ? 1.45 : n <= 2 ? 0.62 : 1.02), (yer - (V.y + V.h * (port ? 0.42 : 0.4))) * (n <= 2 ? 1 : 0.8), 230);
    const PS = port ? portStatu(n, V) : null;
    mults.forEach((m, i) => {
      if (port) {
        const arka = PS.iki && i % 2 === 1;
        const h = girisHeykel(PS.u * (arka ? PS.arkaK : 1), m, kind === 'glare');
        const x = PS.sol + PS.ad * (i + 0.5), y = yer - (arka ? PS.u * PS.geri : 0);
        h.kap.position.set(x, y); h.x = x; h.y = y; h.t0 = kind === 'garden' ? 0.92 + i * 0.16 : kind === 'glare' ? 0.18 + Math.abs(i - 2) * 0.06 : 1.05 + i * 0.09;
        h.kap.alpha = 0; g.heykel.push(h); return;
      }
      if (zemV) {
        const geri = i % 2 === 1, h = girisHeykel(u * (geri ? 0.92 : 1), m, false), x = sol + aralik * (i + 0.5);
        let z0 = zemY(geri ? 0.745 : 0.775); const enAlt = altY - 0.012 * V.h; if (tutY(z0) > enAlt) z0 = g.cy + (enAlt - g.cy) / ZOOM;
        const y = tutY(z0); h.zem = z0;
        h.kap.position.set(x, y); h.x = x; h.y = y; h.t0 = 1.05 + i * 0.09; h.kap.alpha = 0; g.heykel.push(h); return;
      }
      const h = girisHeykel(u * (kind === 'glare' ? (i === 2 ? 1.08 : 0.92) : 1), m, kind === 'glare');
      const x = sol + aralik * (i + 0.5), y = yer - (kind === 'glare' ? (i === 2 ? 0 : (i === 1 || i === 3 ? 0.035 : 0.07) * V.h) : 0);
      h.kap.position.set(x, y); h.x = x; h.y = y; h.t0 = kind === 'garden' ? 0.92 + i * 0.16 : kind === 'glare' ? 0.18 + Math.abs(i - 2) * 0.06 : 1.05 + i * 0.09;
      h.kap.alpha = 0; g.heykel.push(h);
    });
    // glare statues stand in depth order: the far (higher) ones first
    // Unveiled, portrait (audit 3, red 1: the back row hung over the sea): the plate's floor is only a thin strip under the tap hint,
    // so both rows stand on a two-tier marble terrace cut from the plate's own rim (floor surface + gold meander): the back tier's top
    // at the back row's feet, the front tier's top at the front row's feet, its face running under the bar
    const terasli = port && kind === 'unveiled';
    if (terasli) {
      const yOn = yer, yAr = PS.iki ? yer - PS.u * PS.geri : yer;
      g.teras = [teras(g, yAr, (yOn - yAr) / 0.6 + 0.02 * V.h, 0xd8cce0), teras(g, yOn, (altY + 0.03 * V.h - yOn) / 0.8, 0xffffff)];
      g.kam.addChild(g.teras[0]);
    }
    if (kind === 'glare' || port || zemV) [...g.heykel].sort((a, b) => a.y - b.y).forEach(h => { if (terasli && h.y >= yer - 0.5 && g.teras[1].parent !== g.kam) g.kam.addChild(g.teras[1]); g.kam.addChild(h.kap); });
    else g.heykel.forEach(h => g.kam.addChild(h.kap));
    if (terasli && g.teras[1].parent !== g.kam) g.kam.addChild(g.teras[1]);
    g.kam.addChild(g.parc);
    if (kind === 'glare') { g.isinlar = S.Efekt.isinlar(g.nok(0.5, 0.5).x, g.nok(0.5, 0.5).y, { adet: 12, yaricap: 700 * k, renk: 0xffd257, alfa: 0, katman: g.arka }); g.supur = new P.Sprite(S.Efekt.doku('bant')); g.supur.anchor.set(0.5); g.supur.blendMode = 'add'; g.supur.tint = 0xffe48a; g.supur.alpha = 0; g.kam.addChild(g.supur); }
    if (kind === 'unveiled') {
      g.ay = new P.Sprite(S.Efekt.doku('yumusak')); g.ay.anchor.set(0.5); g.ay.blendMode = 'add'; g.ay.tint = 0xff9ae0; g.arka.addChild(g.ay);
      g.bulut = [[0, -1, 0.3, 0.2], [1, 1, 0.66, 0.16], [2, -1, 0.44, 0.34], [0, 1, 0.56, 0.36], [1, -1, 0.2, 0.42]].map(([i, yon, u0, v0]) => { const c = new P.Sprite(S.Efekt.doku('yumusak')); c.anchor.set(0.5); c.tint = [0x2a1236, 0x341640, 0x24102e][i]; c.width = (620 + 90 * i) * k; c.height = (300 + 40 * i) * k; g.arka.addChild(c); return { s: c, yon, u0, v0 }; });
    }
    // painted name and painted count: outside the camera (sharp and still once landed)
    const alanX = port ? cx : (sol + sag) / 2, adW = Math.min(port ? 0.8 * V.w : (sag - sol) * 0.95, port ? 620 : 700);
    g.ad = new P.Sprite(adTex); g.ad.anchor.set(0.5); g.adS = adW / adTex.width; g.ad.scale.set(g.adS); g.ad.alpha = 0;
    // the name's centre leaves room for its largest frame (glare zooms in from 1.2x, garden tilts 0.08 rad, a 3 px float): its top stays inside the window
    // landscape (audit 3, red 2: Glare's "3 RESPINS" covered a serpent's head and touched two crowns): the count's foot stays
    // 2.5 % of the window above the highest head; first the name rises to its least margin, then name and count shrink together
    let adY = Math.max(V.y + (port ? 0.1 : 0.15) * V.h, V.y + 0.02 * V.h + 1.2 * g.adS * adTex.height / 2 + 0.04 * adW + 3), rakH = (port ? 0.085 : 0.13) * V.h;
    if (!port && g.heykel.length) {
      const tepeH = Math.min(...g.heykel.map(h => h.y - 1.02 * h.u)) - 0.025 * V.h, S0 = g.adS;
      const ayak = (y, f) => y + adTex.height * S0 * f * 0.5 + 0.13 * V.h * f * (0.72 + 0.6);
      for (let f = 1; f >= 0.6 - 1e-9; f -= 0.04) {
        const enUst = V.y + 0.02 * V.h + 1.2 * S0 * f * adTex.height / 2 + 0.04 * adW * f + 3;
        let y = Math.max(V.y + 0.15 * V.h, enUst); if (ayak(y, f) > tepeH) y = enUst;
        adY = y; rakH = 0.13 * V.h * f; g.adS = S0 * f; if (ayak(y, f) <= tepeH) break;
      }
      g.ad.scale.set(g.adS);
    }
    g.adPos = { x: alanX, y: adY }; g.ad.position.set(g.adPos.x, g.adPos.y); g.kap.addChild(g.ad);
    g.say = new P.Container(); g.rak = new P.Container(); g.say.addChild(g.rak);
    g.rakH = rakH;
    g.rs = spr('giris/respins', 0); g.rs.anchor.set(0, 0.5); g.rs.scale.set(g.rakH * 0.5 / g.rs.texture.height); g.say.addChild(g.rs);
    g.sayPos = { x: alanX, y: g.adPos.y + adTex.height * g.adS * 0.5 + g.rakH * 0.72 }; g.say.position.set(g.sayPos.x, g.sayPos.y); g.say.alpha = 0; g.kap.addChild(g.say);
    g.deger = null; g.pop = 0;
    return g;
  }
  function rakamYaz(g, v) {
    if (!GR || g.deger === v) return; g.deger = v; g.pop = 1;
    for (const c of g.rak.children.slice()) c.destroy();
    const s = String(v), H = g.rakH, k = H / (GR.line || 241); let x = 0; const sp = [];
    for (const ch of s) { const t = GR.dokular[ch]; if (!t) continue; const p = new (PX().Sprite)(t); p.scale.set(k); p.x = x; p.y = -H / 2; sp.push(p); g.rak.addChild(p); x += ((GR.adv && GR.adv[ch]) || t.width) * k; }
    const w = sp.length ? sp[sp.length - 1].x + sp[sp.length - 1].width : 0, ara = H * 0.18, top = w + ara + g.rs.width;
    g.rak.pivot.set(w / 2, 0); g.rak.x = -top / 2 + w / 2; g.rs.x = -top / 2 + w + ara;
  }
  const girisSes = (g, ad, op) => { if (!g.sessiz) sesCal(ad, op); };
  // the pose of the scene at time t (s); one-shot events fire once when t passes their mark (silent when skipped)
  function poz(g, t) {
    const D = g.D, T = D.T, V = g.V, M = g.M, son = t >= T, sar = Math.sin;
    const bir = (ad, at, fn) => { if (t >= at && !g.isaret.has(ad)) { g.isaret.add(ad); if (!g.sessiz) fn(); } };
    g.kap.alpha = ar(t, 0, 0.22);
    // camera: a slow push towards the statues, then it holds and breathes
    const it = S.ease.out(ar(t, 0, T)), nf = son ? sar((t - T) * 1.3) * 0.004 : 0;
    const z = 1 + 0.06 * it + nf; if (!g.cikis) { g.bg.scale.set(g.bgK * z); g.bg.position.set(g.cx + (g.bg0.x - g.cx) * z, g.cy + (g.bg0.y - g.cy) * z); g.arka.scale.set(z); }
    // statues standing on the plate's floor follow it through the push; the terrace takes the plate's light (its tint, times its own)
    if (!g.cikis) for (const h of g.heykel) if (h.zem != null) { h.y = g.cy + (h.zem - g.cy) * z; h.kap.y = h.y; }
    if (g.teras) { const b = g.bg.tint; for (const s of g.teras) { const c = s.tintTaban; s.tint = (Math.round(((b >> 16) & 255) * ((c >> 16) & 255) / 255) << 16) | (Math.round(((b >> 8) & 255) * ((c >> 8) & 255) / 255) << 8) | Math.round((b & 255) * (c & 255) / 255); } }
    const goz = () => { const p = M.nokta('glowL'), q = M.nokta('glowR'); return g.parc.toLocal(M.view.toGlobal({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 })); };
    g.isik.position.set(g.MX - 40 * g.ms, g.MY - 60 * g.ms); g.isik.width = 620 * g.ms; g.isik.height = 760 * g.ms;
    bir('ses', 0.02, () => girisSes(g, 'bonus_intro'));
    if (g.kind === 'garden') {
      g.bg.tint = mix(0x2a4a50, 0xffffff, S.ease.out(ar(t, 0, 0.7)));
      g.isik.alpha = 0.28 * ar(t, 0.3, 0.9) * (0.9 + 0.1 * sar(t * 3));
      bir('koz', 0.15, () => S.Efekt.patlat('koz', V.x + V.w * 0.35, V.y + V.h * 0.55, { adet: 26, alan: [V.w * 0.6, V.h * 0.4], renk: [0xb8ffb0, 0x7fe0a0], katman: g.parc, ambient: true }));
      bir('bak', 0.3, () => { M.tepki('petrify'); girisSes(g, 'hiss'); });
      g.heykel.forEach((h, i) => bir('gaz' + i, h.t0 - 0.22, () => { girisSes(g, 'gaze'); S.Efekt.uc(goz(), { x: h.x, y: h.y - h.u * 0.55 }, { renk: 0x9dffb0, sure: 0.24, yay: -60, olcekSon: 0.6, patlama: { adet: 10 }, katman: g.parc }); }));
      bir('gul', 1.75, () => M.tepki('react_small'));
    } else if (g.kind === 'glare') {
      const ac = S.ease.inOut(ar(t, 0.05, 0.95)); g.bg.tint = mix(0x3a2a58, 0xffffff, ac);
      if (g.isinlar && g.isinlar.view) { g.isinlar.view.alpha = 0.5 * ac; g.isinlar.view.rotation = t * 0.12; }
      g.isik.alpha = 0.35 * ac;
      bir('isik', 0.1, () => { M.tepki('multiplier'); girisSes(g, 'glance_sweep'); });
      bir('bak', 0.7, () => { M.tepki('petrify'); girisSes(g, 'gaze'); const p = goz(); S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 150 * g.ms, renk: 0xffd257, sure: 0.5, katman: g.parc }); });
      // the gold sweep: from Medusa's side to the far left, turning each coloured Wild to stone as it passes
      const sw = ar(t, 0.95, 1.4), x0 = g.MX + M_SOL * g.ms, x1 = V.x - 0.05 * V.w, sx = x0 + (x1 - x0) * S.ease.inOut(sw);
      const hs = g.heykel; g.supur.position.set(sx, (hs.length ? hs[2 % hs.length].y : g.altY) - (hs.length ? hs[0].u * 0.5 : 0)); g.supur.width = 0.42 * V.h; g.supur.height = 0.9 * V.h; g.supur.rotation = Math.PI / 2; g.supur.alpha = sw > 0 && sw < 1 ? 0.75 : 0;
      for (const h of hs) { const k2 = sw > 0 ? ar(x0 - sx, x0 - h.x - h.u * 0.1, x0 - h.x + h.u * 0.25) : 0; h.renk.alpha = 1 - k2; h.tas.alpha = k2;
        bir('tas' + h.x, sw > 0 && k2 > 0.3 ? 0 : 99, () => { girisSes(g, 'petrify'); S.Efekt.patlat('tema', h.x, h.y - h.u * 0.55, { omur: [0.45, 0.85], surtunme: 0.3, salinim: [0, 0], adet: 6, doku: [0, 1, 2, 3, 4, 5, 6, 7].map(i => 'sym/chip' + i), olcek: [0.22, 0.4], hiz: [120, 260], yon: -90, yayilim: 160, yercekimi: 1400, katman: g.parc }); S.Efekt.patlat('toz', h.x, h.y - h.u * 0.3, { adet: 5, katman: g.parc }); }); }
      bir('sars', 1.0, () => S.Efekt.sarsinti(8, 0.4, { hedef: g.kam }));
      bir('gul', 1.5, () => { M.tepki('react_big'); girisSes(g, 'laugh'); });
    } else {
      const ac = S.ease.inOut(ar(t, 0.2, 1.05)); g.bg.tint = mix(0x6a4a8c, 0xffffff, ac);
      const ay = g.nok(0.5, 0.2); g.ay.position.set(ay.x, ay.y); g.ay.width = g.ay.height = 520 * g.bgK * (0.8 + 0.2 * ac) * (1 + 0.03 * sar(t * 1.6)); g.ay.alpha = 0.55 * ac;
      for (const b of g.bulut) { const p = g.nok(b.u0 + b.yon * 0.42 * S.ease.in(ar(t, 0.25, 1.1)), b.v0); b.s.position.set(p.x + 6 * sar(t * 0.8 + b.u0 * 9), p.y); b.s.alpha = 0.97 * (1 - ar(t, 0.7, 1.15)); }
      g.isik.alpha = 0.32 * ac * (0.9 + 0.1 * sar(t * 2.4));
      bir('perde', 0.25, () => { M.tepki('bonus'); girisSes(g, 'hiss'); });
      bir('bak', 0.95, () => { M.tepki('petrify'); girisSes(g, 'gaze'); const p = goz(); S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 170 * g.ms, renk: 0xff7ad8, sure: 0.5, katman: g.parc }); S.Efekt.patlat('isilti', V.x + V.w * 0.35, V.y + V.h * 0.45, { adet: 22, alan: [V.w * 0.6, V.h * 0.5], renk: [0xffffff, 0xff9ae0], katman: g.parc }); });
      bir('gul', 1.95, () => { M.tepki('react_big'); girisSes(g, 'laugh'); });
    }
    // statues rise from the floor (garden, unveiled) or pop onto the steps (glare): overshoot and settle, dust at the foot
    for (const h of g.heykel) {
      const a = ar(t, h.t0, h.t0 + 0.38), e = S.ease.back(a);
      h.kap.alpha = Math.min(1, a * 5); h.ic.scale.set(0.7 + 0.3 * Math.min(1.08, e), Math.max(0, e)); h.ic.y = 0;
      bir('cik' + h.x, h.t0, () => { girisSes(g, g.kind === 'glare' ? 'plinth_up' : 'petrify', { delay: 0 }); S.Efekt.patlat('toz', h.x, h.y - 6, { adet: 6, renk: [0xe8e0d0, 0xffffff], katman: g.parc }); if (g.kind !== 'glare') S.Efekt.patlat('tema', h.x, h.y - h.u * 0.4, { omur: [0.45, 0.85], surtunme: 0.3, salinim: [0, 0], adet: 5, doku: [0, 2, 4, 6].map(i => 'sym/chip' + i), olcek: [0.2, 0.34], hiz: [100, 220], yon: -90, yayilim: 140, yercekimi: 1400, katman: g.parc }); });
      if (son) h.ic.y = -1.5 * sar((t - T) * 2 + h.x * 0.01);
    }
    // the name: lands on its mark (drops / stamps / rises out of the moonlight), overshoots, settles; then floats a little
    const ak = ar(t, D.adAn - 0.05, D.adAn + 0.45), ae = S.ease.back(ak);
    if (g.kind === 'garden') { g.ad.scale.set(g.adS); g.ad.rotation = (1 - ak) * -0.08; g.ad.position.set(g.adPos.x, Math.max(g.adPos.y - (1 - ae) * 0.05 * V.h, V.y + 0.012 * V.h + g.ad.height / 2 + Math.abs(Math.sin(g.ad.rotation)) * g.ad.width / 2)); }
    else if (g.kind === 'glare') { g.ad.position.set(g.adPos.x, g.adPos.y); g.ad.scale.set(g.adS * (1.2 - 0.2 * S.ease.out(ak))); g.ad.rotation = 0; }
    else { g.ad.position.set(g.adPos.x, g.adPos.y + (1 - ae) * 0.06 * V.h); g.ad.scale.set(g.adS * (0.6 + 0.4 * ae)); g.ad.rotation = 0; }
    g.ad.alpha = Math.min(1, ak * 4);
    bir('ad', D.adAn, () => { girisSes(g, 'mult_show', { tier: 3 }); S.Efekt.patlat('isilti', g.adPos.x, g.adPos.y, { adet: 16, alan: [g.ad.width * 0.8, g.ad.height * 0.5], renk: [0xffffff, D.isik], katman: g.kap }); if (g.kind === 'glare') S.Efekt.sokHalkasi(g.adPos.x, g.adPos.y, { yaricap: 300, renk: 0xffd257, sure: 0.45, katman: g.kap }); });
    if (son) g.ad.y = g.adPos.y + sar((t - T) * 1.6) * 3;
    // the count: the painted number counts with the kit and pops on every step, RESPINS beside it
    const sk = S.ease.back(ar(t, D.sayAn, D.sayAn + 0.35)); g.say.alpha = Math.min(1, ar(t, D.sayAn, D.sayAn + 0.12)); g.say.scale.set(0.6 + 0.4 * sk);
    g.pop = Math.max(0, g.pop - 0.12); g.rak.scale.set(1 + 0.22 * g.pop);
    if (son && !g.hazir) { g.hazir = true; SO.sayac.giris = (SO.sayac.giris || 0) + 1; }
  }
  function girisTik(dt) {
    const g = G0; if (!g || g.bitti) return;
    g.t += dt / 1000; poz(g, g.t); if (g.sayKontrol) g.sayKontrol();
    if (g.t >= g.D.T && girisCoz && (g.sayildi || g.atlandi)) { const c = girisCoz; girisCoz = null; c(); }
  }
  /* oyun.bonusGiris(ctx) -> Promise: resolves on the held last frame (name and count standing). ctx: ui-core API.md §3 */
  async function bonusGiris(ctx) {
    ctx = ctx || {}; await girisYukle();
    if (G0) girisSil();
    const e = st && st.fsOlay && st.fsOlay.kind === ctx.kind ? st.fsOlay : null;
    const mults = e && e.statues && e.statues.length ? e.statues.map(h => h.mult) : (ctx.kind === 'garden' ? [2, 2] : ctx.kind === 'glare' ? [2, 2, 2, 2, 2] : [2, 2, 2, 2, 2, 2]);
    const g = G0 = girisKur(ctx.kind, mults); SO.sayac.girisTur = Object.assign(SO.sayac.girisTur || {}, { [ctx.kind]: ((SO.sayac.girisTur || {})[ctx.kind] || 0) + 1 });
    SO.giris = { kind: ctx.kind, ad: g.D.ad, spins: ctx.spins, heykel: mults.length };
    if (root.Ses && root.Ses.isit) root.Ses.isit(['gaze', 'petrify', 'laugh', 'hiss']);
    const n = ctx.spins || 0, say = () => {
      if (g.sayBasladi) return; g.sayBasladi = true;
      Promise.resolve(ctx.say ? ctx.say((v, done) => { if (g.atlandi && !done) return; rakamYaz(g, done ? n : v); if (!done && !g.atlandi) girisSes(g, 'count_tick', { vol: 0.5 }); }) : null).then(() => { g.sayildi = true; rakamYaz(g, n); });
    };
    rakamYaz(g, 0);
    if (ctx.hizli) { g.sessiz = true; g.t = g.D.T; rakamYaz(g, n); g.sayildi = true; say(); poz(g, g.t); return; }
    if (ctx.atla) ctx.atla(() => { if (g.bitti) return; g.atlandi = true; g.sessiz = true; g.t = Math.max(g.t, g.D.T); rakamYaz(g, n); say(); poz(g, g.t); g.sessiz = false; });
    g.sayKontrol = () => { if (g.t >= g.D.sayAn) say(); };
    return new Promise(res => { girisCoz = res; });
  }
  /* oyun.bonusGirisBitti({ kind, hizli }): onto the bonus board. Under the still-covering scene the board is made ready (the
     bonus's sky, colour, music, statues cleared), then the camera pushes into the stone statues while the scene fades: 0.6 s. */
  async function bonusGirisBitti(o) {
    const g = G0; o = o || {};
    if (st && st.fsOlay) { bonusOrta(st.fsOlay); st.girisSahne = true; }
    // the way out: the backdrop pushes on (same centre as the scene's push), everything fades; the foreground keeps its layout
    if (g && !o.hizli) { const z0 = g.arka.scale.x; g.cikis = true; await S.tween(0.6, e => { if (g.bitti) return; const z = z0 + 0.22 * e; g.kap.alpha = 1 - S.ease.in(e); g.bg.scale.set(g.bgK * z); g.bg.position.set(g.cx + (g.bg0.x - g.cx) * z, g.cy + (g.bg0.y - g.cy) * z); g.arka.scale.set(z); g.ad.alpha = 1 - e; g.say.alpha = 1 - e; }, S.ease.out, { ambient: true }); }
    girisSil();
  }
  function girisSil() { const g = G0; G0 = null; girisCoz = null; if (!g) return; g.bitti = true; try { if (g.isinlar) g.isinlar.kapat(0); } catch (e) { /* */ } try { g.M.yokEt(); } catch (e) { /* */ } if (!g.kap.destroyed) g.kap.destroy({ children: true }); }

  // =====================================================================================================================
  // 7. the game's own bonus total scene (ui-core 0.3.3, API.md §3 "Oyunun kendi sayım sahnesi"; the kit's total card is a red
  //    in the visual audit). It reuses the bonus's intro art: the same painted plate, lit to full, the bonus's painted name as
  //    the title, Medusa (a second puppet) laughing beside it. The kit writes the amount, the multiplier and MAX WIN on the line
  //    handed with ctx.yer; nothing bright sits behind or beside that line (the light and the rays stay round Medusa).
  //      landscape  name centred at the top, the amount line under it (0.5 of the height), Medusa on the right
  //      portrait   name at the top, Medusa under it, the amount line under her (0.74)
  //    Capped: gold rays behind Medusa, a shake and her 'multiplier' glare (the kit's MAX WIN sits on the amount line's panel).
  //    Way in 1.2 s (autoplay 0.8 s); the held frame breathes; way out 0.6 s, the base board made ready under the cover.
  // =====================================================================================================================
  const TOPLAM = { T: 1.2, Toto: 0.8, adAn: 0.25 };
  let T0 = null, toplamCoz = null;
  function toplamKur(kind, o) {
    const P = PX(), D = GIRIS[kind] || GIRIS.garden, V = Y ? Y.gorunen : { x: 0, y: 0, w: 1280, h: 720 };
    const port = V.h > V.w * 1.05, cx = V.x + V.w / 2, cy = V.y + V.h / 2;
    const g = { kind, D, V, port, cx, cy, t: 0, T: o.otomatik ? TOPLAM.Toto : TOPLAM.T, isaret: new Set(), capped: !!o.capped, toplam: true };
    g.kap = new P.Container(); g.kap.label = 'bonusToplam'; S.katman.ust.addChild(g.kap);
    g.kap.addChild(new P.Graphics().rect(V.x - 80, V.y - 80, V.w + 160, V.h + 160).fill(D.ton));
    g.kam = new P.Container(); g.kam.pivot.set(cx, cy); g.kam.position.set(cx, cy); g.kap.addChild(g.kam);
    g.bg = spr(D.bg, 0); const k = g.bgK = Math.max(V.w / 1536, V.h / 864) * 1.05; g.bg.scale.set(k);
    const pay = Math.max(0, (1536 * k - V.w) / 2); g.bg.position.set(cx + Math.max(-pay, Math.min(pay, (0.5 - D.fx) * 1536 * k * (port ? 1 : 0.25))), cy); g.kam.addChild(g.bg);
    g.bg0 = { x: g.bg.x, y: g.bg.y };
    g.arka = new P.Container(); g.arka.pivot.set(cx, cy); g.arka.position.set(cx, cy); g.kam.addChild(g.arka);
    // the amount line (kit text) and the band it needs; the title sits above it, Medusa beside (landscape) or above it (portrait)
    g.yer = port ? 0.74 : 0.5;
    // the kit lays its line out in its own moment layer (the window above the bet bar): measured, not assumed
    let fY = g.yer; try { const r = root.document.querySelector('[data-ui="bonustotal"]').getBoundingClientRect(), wh = root.innerHeight || 0; if (r.height > 0 && wh > 0) fY = (r.top + g.yer * r.height) / wh; } catch (e) { /* */ }
    const satirY = V.y + fY * V.h, bantY = (port ? 0.11 : g.capped ? 0.19 : 0.15) * V.h;   // half height of amount + multiplier (+ the kit's MAX WIN)
    g.satirY = satirY;
    // Medusa: landscape in the right column, her hair top 5 % under the window top, her tail curl above the floor;
    // her left end (the tail curl, level with the amount) stays right of the amount line (0.11 W either side of the centre,
    // the kit's widest amount + multiplier measured at 1280x720 and 1920x990); portrait: centred between the title and the line
    let ms, MX, MY;
    if (!port) {
      const ust = V.y + 0.05 * V.h, alt = V.y + 0.9 * V.h;
      ms = Math.min((alt - ust) / (M_ALT - M_UST), (V.x + V.w * 0.985 - (cx + (g.capped ? 0.25 : 0.11) * V.w)) / (M_SAG - M_SOL));   // capped: clear of MAX WIN
      MX = V.x + V.w * 0.985 - M_SAG * ms; MY = ust - M_UST * ms;
    }
    // painted name (title): landscape centred over the amount line, between the window's left side and Medusa
    const adTex = S.doku.al(D.ad);
    const adW = port ? Math.min(0.84 * V.w, 620) : Math.min(0.4 * V.w, 640);
    g.adS = adW / adTex.width; const adH = adTex.height * g.adS;
    g.adPos = { x: cx, y: port ? V.y + 0.035 * V.h + adH * 0.6 : Math.min(satirY - bantY - adH * 0.62, V.y + 0.2 * V.h) };
    g.adPos.y = Math.max(g.adPos.y, V.y + 0.02 * V.h + 1.15 * adH / 2 + 3);
    if (port) {
      const ust = g.adPos.y + adH * 0.62, alt = satirY - bantY - 0.01 * V.h;
      ms = Math.min((alt - ust) / (M_ALT - M_UST), 0.9 * V.w / (M_SAG - M_SOL));
      MX = cx - ((M_SAG + M_SOL) / 2) * ms; MY = ust - M_UST * ms;
    }
    g.ms = ms; g.MX = MX; g.MY = MY;
    // the amount line is framed by a soft shade of the plate's night colour (the Gorgon Glare sun sits right behind it)
    g.golge = new P.Sprite(S.Efekt.doku('yumusak')); g.golge.anchor.set(0.5); g.golge.tint = D.ton; g.golge.alpha = 0;
    g.golge.position.set(cx, satirY); g.golge.width = (port ? 1.2 : 0.7) * V.w; g.golge.height = 3 * bantY; g.kam.addChild(g.golge);
    g.isik = new P.Sprite(S.Efekt.doku('yumusak')); g.isik.anchor.set(0.5); g.isik.blendMode = 'add'; g.isik.tint = D.isik; g.isik.alpha = 0; g.arka.addChild(g.isik);
    g.isik.position.set(MX + ((M_SAG + M_SOL) / 2 + 40) * ms, MY + (M_UST + 160) * ms); g.isik.width = 700 * ms; g.isik.height = 760 * ms;
    if (g.capped) g.isinlar = S.Efekt.isinlar(g.isik.x, g.isik.y, { adet: 12, yaricap: 420 * ms, renk: 0xffd257, alfa: 0, katman: g.arka });
    if (kind === 'unveiled') { const ay = new P.Sprite(S.Efekt.doku('yumusak')); ay.anchor.set(0.5); ay.blendMode = 'add'; ay.tint = 0xff9ae0; ay.alpha = 0.4; const q = { x: g.bg0.x, y: g.bg0.y + (0.2 - 0.5) * 864 * k }; ay.position.set(q.x, q.y); ay.width = ay.height = 460 * k; g.arka.addChild(ay); g.ay = ay; }
    const M = g.M = S.Kukla.olustur(SO.maskotTanim, { tohum: 53 }); M.view.scale.set(ms); M.view.position.set(MX, MY); M.boya('tail', { goster: false }); M.boya('tailEnd', { goster: true });
    g.kam.addChild(M.view);
    g.parc = new P.Container(); g.kam.addChild(g.parc);
    g.ad = new P.Sprite(adTex); g.ad.anchor.set(0.5); g.ad.scale.set(g.adS); g.ad.alpha = 0; g.ad.position.set(g.adPos.x, g.adPos.y); g.kap.addChild(g.ad);
    g.ust = new P.Container(); g.kap.addChild(g.ust);                          // sparkles over the name
    return g;
  }
  function toplamPoz(g, t) {
    const T = g.T, son = t >= T, sar = Math.sin, M = g.M, V = g.V;
    const bir = (ad, at, fn) => { if (t >= at && !g.isaret.has(ad)) { g.isaret.add(ad); if (!g.sessiz) fn(); } };
    g.kap.alpha = ar(t, 0, 0.18);
    // the plate settles from a slight push (the intro's camera ended pushed in) and breathes once it holds
    const it = S.ease.out(ar(t, 0, T)), z = 1.05 - 0.05 * it + (son ? sar((t - T) * 1.3) * 0.004 : 0);
    if (!g.cikis) { g.bg.scale.set(g.bgK * z); g.bg.position.set(g.cx + (g.bg0.x - g.cx) * z, g.cy + (g.bg0.y - g.cy) * z); g.arka.scale.set(z); }
    g.bg.tint = mix(0x8a8098, 0xffffff, S.ease.out(ar(t, 0, 0.5)));
    g.isik.alpha = (g.capped ? 0.42 : 0.3) * ar(t, 0.05, 0.5) * (0.9 + 0.1 * sar(t * 2.6));
    // the shade behind the amount comes with the amount (the kit shows it on the held frame, at T); before it, it read as a dark
    // blob in the middle of the scene (audit 2, yellow)
    g.golge.alpha = 0.8 * ar(t, T - 0.15, T + 0.25);
    if (g.isinlar && g.isinlar.view) { g.isinlar.view.alpha = 0.5 * ar(t, 0.1, 0.6); g.isinlar.view.rotation = t * 0.1; }
    bir('gul', 0.02, () => { M.tepki(g.capped ? 'multiplier' : 'react_big', { oncelik: 3 }); girisSes(g, 'laugh'); });
    if (g.capped) bir('maks', 0.15, () => { S.Efekt.sarsinti(8, 0.4, { hedef: g.kam }); S.Efekt.patlat('isilti', g.isik.x, g.isik.y, { adet: 26, alan: [520 * g.ms, 520 * g.ms], renk: [0xffffff, 0xffd257], katman: g.parc }); });
    // the name: zooms in from 1.25x onto its mark, overshoots, settles; then floats a little
    const ak = ar(t, TOPLAM.adAn, TOPLAM.adAn + 0.45), ae = S.ease.back(ak);
    g.ad.scale.set(g.adS * (1.15 - 0.15 * ae)); g.ad.alpha = Math.min(1, ak * 4);
    g.ad.position.set(g.adPos.x, g.adPos.y + (son ? sar((t - T) * 1.6) * 3 : 0));
    bir('ad', TOPLAM.adAn + 0.1, () => { girisSes(g, 'mult_show', { tier: 3 }); S.Efekt.patlat('isilti', g.adPos.x, g.adPos.y, { adet: 16, alan: [g.ad.width * 0.8, g.ad.height * 0.5], renk: [0xffffff, g.D.isik], katman: g.ust }); });
    if (son && !g.hazir) { g.hazir = true; SO.sayac.toplamHazir = (SO.sayac.toplamHazir || 0) + 1; }
  }
  function toplamTik(dt) {
    const g = T0; if (!g || g.bitti) return;
    g.t += dt / 1000; toplamPoz(g, g.t);
    if (g.t >= g.T && toplamCoz) { const c = toplamCoz; toplamCoz = null; c(); }
  }
  /* oyun.sayimSahnesi(tur, ctx) -> Promise: resolves on the held frame. 0.3.3 calls it for 'bonustotal' only; other kinds resolve at once */
  async function sayimSahnesi(tur, ctx) {
    ctx = ctx || {}; if (tur !== 'bonustotal') return;
    await girisYukle(); if (T0) toplamSil();
    const g = T0 = toplamKur(ctx.kind, ctx);
    SO.toplam = { kind: ctx.kind, capped: !!ctx.capped, yer: g.yer, ad: g.D.ad }; SO.sayac.toplam = (SO.sayac.toplam || 0) + 1;
    if (ctx.yer) ctx.yer(g.yer);
    if (root.Ses && root.Ses.isit) root.Ses.isit(['laugh']);
    // when the kit's count lands: Medusa laughs once more, a sparkle over the name (never behind the amount)
    if (ctx.sayim) ctx.sayim((v, bitti) => { if (!bitti || g.bitti) return; g.sayildi = true; if (g.sessiz) return; toplamSevin(g); });
    if (ctx.hizli) { g.sessiz = true; g.t = g.T; toplamPoz(g, g.t); return; }
    if (ctx.atla) ctx.atla(() => { if (g.bitti) return; g.sessiz = true; g.t = Math.max(g.t, g.T); toplamPoz(g, g.t); g.sessiz = false; g.M.tepki(g.capped ? 'multiplier' : 'react_big', { oncelik: 3 }); });
    return new Promise(res => { toplamCoz = res; });
  }
  function toplamSevin(g) { g.M.tepki('react_big', { oncelik: 3 }); girisSes(g, 'laugh'); S.Efekt.patlat('isilti', g.adPos.x, g.adPos.y, { adet: 20, alan: [g.ad.width * 0.9, g.ad.height * 0.6], renk: [0xffffff, 0xffd257], katman: g.ust }); }
  /* oyun.sayimSahnesiBitti(tur, { kind, hizli }): back to the base game. Under the still-covering scene the base is made ready
     (no statue, base sky and music, the bonus tint off), then the plate pushes on while the scene fades: 0.6 s (kit cap 2.5 s) */
  async function sayimSahnesiBitti(tur, o) {
    const g = T0; o = o || {};
    if (tur !== 'bonustotal') return;
    if (durum.bonus) { tabanaDon(); S.Efekt.renkKatmani().sifirla(0); if (st) st.tabanHazir = true; }
    if (g && !o.hizli) { const z0 = g.arka.scale.x; g.cikis = true; await S.tween(0.6, e => { if (g.bitti) return; const z = z0 + 0.18 * e; g.kap.alpha = 1 - S.ease.in(e); g.bg.scale.set(g.bgK * z); g.bg.position.set(g.cx + (g.bg0.x - g.cx) * z, g.cy + (g.bg0.y - g.cy) * z); g.arka.scale.set(z); }, S.ease.out, { ambient: true }); }
    toplamSil();
  }
  function toplamSil() { const g = T0; T0 = null; toplamCoz = null; if (!g) return; g.bitti = true; try { if (g.isinlar) g.isinlar.kapat(0); } catch (e) { /* */ } try { g.M.yokEt(); } catch (e) { /* */ } if (!g.kap.destroyed) g.kap.destroy({ children: true }); }

  // ---- what the shell tells the stage ----
  function slam() { if (!st || st.slam) return; st.slam = true; tahta.slam(); S.saat.slam(true); }
  function skip() { if (!st || !st.bonus) return; st.gec = true; tahta.slam(); S.saat.skip(true); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; tahta.turbo = turboMu(); S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 1.8 : durum.turbo === 1 ? 1.25 : 1)); }
  function bosta(d) { if (medusa && d === 'bosta' && medusa.durum !== 'idle' && !durum.mesgul) medusa.birak(); }
  function basla() { if (root.Ses && root.Ses.ortam) root.Ses.ortam('ambience'); }

  // sym.json is read once (statue geometry); oyun.js does not need it
  const _yukle = yukle;
  async function yukleSY(o, ilerleme) { SY_ = await (await fetch('assets/art/sym/sym.json')).json(); return _yukle(o, ilerleme); }

  Object.assign(SO, { bonusGiris, bonusGirisBitti, sayimSahnesi, sayimSahnesiBitti, GIRIS, yukle: yukleSY, yerlestir, oynat, slam, skip, hiz, bosta, basla, kutu, OLAY, SEMBOLLER, sesKoprusu, kabukSesi, heykelKoy, heykelleriKur });
  Object.defineProperties(SO, { sahneGiris: { get: () => G0 }, sahneToplam: { get: () => T0 }, dekor: { get: () => ({ logo, cerceve, kuyruk: arka && arka.kuyruk, serviler: arka ? arka.serv.map(v => v.s) : [], bulutlar: arka ? arka.bulut.map(v => v.s) : [], pegasus: arka && arka.peg.kap, orta: arka && arka.mid }) }, tahta: { get: () => tahta }, maskot: { get: () => medusa }, durum: { get: () => durum }, komp: { get: () => komp }, heykeller: { get: () => heykeller } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
