/* sahne-oyun.js — Underdog (AW17): everything the player sees under the bar, built on the shared stage core (game/sahne/,
   a copy of kits/sahne). Structure from kits/sablon-oyun; content is Underdog's own:
     1. SahneOyun.yukle()      textures (atlases + painted plates), symbol / dog definitions (game/anim, generated, never
                               edited), the cavern background, the gate (frame + board) INSIDE the dog puppet (body, necks and
                               tail behind the frame, heads / paws / tags in front: OKU.md §3), tag numbers, the small base x multiplier gauge (off the board)
     2. SahneOyun.yerlestir()  fits the gate block (dog + frame + board) and the logo into the free area the shell reports
     3. SahneOyun.oynat()      the event player: one handler per book event (math/EVENTS.md), in the order the engine wrote them
     4. transitions (gate opens per bonus), Mystery chest, celebrations behind the shell's big-win card
   The stage never touches the bar, the balance or a card: it calls the hooks the shell hands to playRound (ui-core API.md §3).
   Money text comes from SahneOyun.para (set by oyun.js: the shell's formatter, every decimal the RGS pays).
   Every digit drawn on the stage is the AW kit's painted digit atlas (game/ui/gorunum/boya/rakam.*); no system font.      */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const EN = () => root.UnderdogEngine;
  const COLS = 5, ROWS = 4, CELL = 112;
  // landscape design of the gate (art/layout.py, art/parcalar.json): every composition number below is in these px
  const REEL = { x: 360, y: 168, w: 560, h: 448 }, FRAME = { x: 318.5, y: 102.5, w: 645, h: 528.5 }, DOG = { x: 640, y: 240, w: 840, h: 560 };
  /* v0.2.0 layout (TASARIM §3, qa/BAR-TANI.md): board + frame >= 74 % of a 1280x720 screen. The dog is drawn 0.76x the frame
     scale about the lintel (DOG_K, DOG_P), so the three heads still hang over the middle reels but stay on screen; the frame's
     sill ends ~6 px above the bar and stands on a painted basalt dais that runs on behind the bar. */
  const DOG_K = 0.76, DOG_P = { x: 640, y: 170 }, DOG_DY = 9;
  const DAIS = { x: 640, y: 619, w: 830 };                                                             // centre x, top y, width (design px)
  const KUTU = { land: { x: 262, y: 41.5, w: 756, h: 596 }, port: { x: 300, y: 41.5, w: 680, h: 604 } };   // fitted block (heads to the sill + gap)
  const TAG_X = [528, 640, 752], HEADS = ['snarl', 'chomp', 'snooze'];
  const BONE_BITE = { BONE1: 0.32, BONE2: 0.52, BONE3: 0.66, BONE4: 0.8 }, DOG_BITE = { snarl: 0.235, chomp: 0.38, snooze: 0.67 };
  const SEMBOLLER = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1', 'W', 'S', 'BONE1', 'BONE2', 'BONE3', 'BONE4'];
  const DOLGU = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1'];   // the rushing strip never shows BONUS, WILD or a bone (no made-up near miss)
  const boneDef = n => (n >= 250 ? 'BONE4' : n >= 50 ? 'BONE3' : n >= 10 ? 'BONE2' : 'BONE1');
  const symDef = tok => (/^B\d+$/.test(tok) ? boneDef(+tok.slice(1)) : tok);
  const IZ = { L1: 0xff8a3c, L2: 0xf2e04a, L3: 0xff6aa8, L4: 0xc9a8ff, L5: 0x4fe8d8, H4: 0x5aa8ff, H3: 0x4fd07a, H2: 0xb060ff, H1: 0xff5a40 };
  // each bonus has its own light, plate, title, music and dog stance (TASARIM §6b-9/10)
  const BONUS = {
    dinner: { ton: 0xffc860, bg: 'bg-dinner', baslik: 'title_dinner', muzik: 'bonus', maskot: 'bonus', gecis: 'perde', imza: 'bonus_dinner' },
    frenzy: { ton: 0xff4a8a, bg: 'bg-frenzy', baslik: 'title_frenzy', muzik: 'bonus', maskot: 'bonus', gecis: 'silme', imza: 'bonus_frenzy' },
    leash:  { ton: 0x9fe0ff, bg: 'bg-leash', baslik: 'title_leash', muzik: 'gizli', maskot: 'leash', gecis: 'parlama', imza: 'bonus_leash' },
    bite:   { ton: 0xffa040, bg: 'bg-dinner', baslik: 'title_bite', muzik: 'bonus', maskot: 'bonus', gecis: 'perde', imza: 'bonus_bite' },
  };
  // every sound name the stage itself can ask for (tools/checks.js "ses" proves each one is in a pack)
  const SESLER = ['spin_start', 'reel_spin', 'reel_stop', 'anticipation', 'anticipation_end', 'land_bonus_1', 'land_bonus_2', 'land_bonus_3', 'tag_up_1', 'tag_up_2', 'tag_up_3', 'tag_up_4',
    'tag_fly', 'mult_stamp', 'count_tick', 'count_end', 'win_small', 'win_mid', 'win_big', 'dog_sniff', 'paw_swat', 'gate_open', 'bonus_dinner', 'bonus_frenzy', 'bonus_leash', 'bonus_bite',
    'bonus_total', 'bonus_out', 'add_spins', 'mystery_open', 'mystery_none', 'mystery_dinner', 'mystery_frenzy', 'mystery_leash', 'bigwin_big', 'bigwin_mega', 'bigwin_epic', 'bigwin_max',
    'cave_drip', 'amb_cave', 'chain_rattle', 'music:base', 'music:bonus', 'music:hidden'];
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));

  const SO = { hazir: false, para: v => String(v), esikler: { big: 20, mega: 50, epic: 100 }, SEMBOLLER, SESLER, BONUS,
    sayac: { tur: 0, olay: {}, kutlama: 0, gecis: 0, kapma: 0, ucus: 0, damga: 0, numara: 0, olu: 0, kademe: 0, ses: {}, fx: {} } };
  let tahta = null, maskot = null, komp = null, arada = null, arka = null, bolge = null, logo = null, hud = null, serit = null, kunye = null, zincir = null, ruhlar = null;
  let rakam = null, durum = { bonus: null, turbo: 0, hizli: false, mesgul: false }, st = null, kutlama = null, sonGiris = 0, numaraSira = 0, basladi = false;
  const tags = [0, 0, 0];
  const PX = () => root.PIXI;
  const Ses = () => root.Ses || null;
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  const efektte = (obj, x, y) => S.katman.efekt.toLocal(obj.toGlobal({ x, y }));
  const kompta = (obj, x, y) => komp.toLocal(obj.toGlobal({ x, y }));
  const hucreEfekt = (c, r) => { const p = tahta.cellCenter(c, r); return efektte(tahta.view, p.x, p.y); };
  const olcek = () => (komp ? komp.scale.x : 1);

  // =====================================================================================================================
  // 1. loading and building
  // =====================================================================================================================
  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: 0x0b1416 });
    S.saat.setSpeed(HIZ);
    ilerleme(0.1);
    const A = 'assets/';
    SO.dokular = await S.doku.yukle({ taban: '', atlaslar: [A + 'symbols', A + 'symparts', A + 'fx', A + 'dog'], dosyalar: [
      A + 'bg/bg-main', A + 'bg/bg-dinner', A + 'bg/bg-frenzy', A + 'bg/bg-leash', A + 'frame/frame', A + 'frame/plaque_bone',
      A + 'logo/logo', A + 'logo/title_dinner', A + 'logo/title_frenzy', A + 'logo/title_leash', A + 'logo/title_bite',
      ...['pillar', 'bonebowl', 'rocks', 'stalagmites', 'dais', 'bell_hang', 'rocksL', 'rocksR', 'chainlink1', 'chainlink2', 'bell', 'chest', 'brokenlink', 'emptybowl', 'pawmedal'].map(p => A + 'props/' + p),
      ...['L1_one', 'L1_zero', 'neck_soft', 'soft_dot', 'spark4'].map(p => 'anim/doku/' + p), 'ui/gorunum/boya/rakam'] });
    ilerleme(0.45);
    const oku = async yol => { const r = await fetch(yol); if (!r.ok) throw new Error('not found: ' + yol); return r.json(); };
    const [tanim, maskotTanim, rakamJson] = await Promise.all([Promise.all(SEMBOLLER.map(id => oku('anim/semboller/' + id + '.json'))), oku('anim/maskot.json'), oku('ui/gorunum/boya/rakam.json')]);
    rakam = rakamAtlasi(rakamJson);
    SEMBOLLER.forEach((id, i) => S.Sembol.tanimla(id, duzelt(id, tanim[i])));
    ilerleme(0.75);
    arkaKur(); kompKur(maskotTanim); hudKur();
    S.dinle('fit', diz); diz();
    S.test.kaydet('oyun', testDurum);
    S.every(nabiz);                                      // per-frame upkeep: tag numbers, bone numbers, chain, wisps, idle tricks
    ilerleme(1); SO.hazir = true;
  }

  /* Definitions are generated (game/anim/araclar); the stage only corrects at load time what the anim agent left open:
     L5's light column is the painted orange column multiplied by a turquoise tint, which comes out GREEN. Code makes a
     white (luminance) copy of the column once and points L5's column at it, so the tint gives true turquoise. */
  function duzelt(id, d) {
    if (id !== 'L5') return d;
    const c = d.parts.find(p => p.name === 'column'); if (!c) return d;
    const t = beyazKopya(S.doku.al('column'));
    if (t) { S.doku.koy('column_white', t); c.tex = 'column_white'; c.tint = '#3ff2e6'; }
    return d;
  }
  function beyazKopya(tex) {
    try {
      const src = tex.source && tex.source.resource, f = tex.frame; if (!src || !root.document) return null;
      const cv = root.document.createElement('canvas'); cv.width = f.width; cv.height = f.height;
      const g = cv.getContext('2d'); g.drawImage(src, f.x, f.y, f.width, f.height, 0, 0, f.width, f.height);
      const im = g.getImageData(0, 0, f.width, f.height), a = im.data;
      for (let i = 0; i < a.length; i += 4) { const l = Math.min(255, (0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2]) * 1.35); a[i] = a[i + 1] = a[i + 2] = l; }
      g.putImageData(im, 0, 0); return PX().Texture.from(cv);
    } catch (e) { console.warn('column copy', e); return null; }
  }

  // ---- the AW kit's painted digits as stage textures: 0-9 , . $ € G C S ×; '+' is the painted × turned 45° (still paint)
  function rakamAtlasi(j) {
    const P = PX(), base = S.doku.al('rakam'), map = {};
    if (!base || !base.source) return null;
    for (const [ch, g] of Object.entries(j.glyphs || {})) map[ch] = new P.Texture({ source: base.source, frame: new P.Rectangle(g.x, g.y, g.w, j.line) });
    if (map['×']) {
      map.x = map['×'];
      try { const c = new P.Container(), sp = new P.Sprite(map['×']); sp.anchor.set(0.5); sp.rotation = Math.PI / 4; sp.position.set(j.line / 2, j.line / 2); c.addChild(sp);
        const g = new P.Graphics().rect(0, 0, j.line, j.line).fill({ color: 0, alpha: 0.001 }); c.addChildAt(g, 0); map['+'] = S.app.renderer.generateTexture({ target: c, resolution: 1 }); } catch (e) { map['+'] = map['×']; }
    }
    return map;
  }
  const sayiYap = (yuk, o) => S.Efekt.sayi(rakam, Object.assign({ yukseklik: yuk, aralik: -0.1, esitGenislik: false }, o));

  // ---- the cavern: a cover-fitted plate with props, lava light, fog, chain, soul wisps, embers
  function arkaKur() {
    const P = PX(), E = S.Efekt, K = S.katman.arka;
    arka = { plate: new P.Container(), ic: new P.Container(), huzme: new P.Container(), props: new P.Container(), fx: new P.Container(), bg: {} };
    K.addChild(arka.plate); arka.plate.addChild(arka.ic, arka.huzme, arka.props, arka.fx);
    for (const k of ['bg-main', 'bg-dinner', 'bg-frenzy', 'bg-leash']) { const s = new P.Sprite(S.doku.al(k)); s.width = 1280; s.height = 720; s.alpha = k === 'bg-main' ? 1 : 0; s.visible = k === 'bg-main'; arka.ic.addChild(s); arka.bg[k] = s; }
    arka.aktifBg = 'bg-main';
    // lava light (behind the dog and in the floor cracks); breathing glows keep the far plate alive without blur
    arka.isik = [E.ortam.titrekIsik(640, 230, { yaricap: 420, tur: 'lav', renk: 0xff7a30, guc: 0.32, katman: arka.ic }),
      E.ortam.titrekIsik(250, 690, { yaricap: 230, tur: 'lav', renk: 0xff6020, guc: 0.55, katman: arka.ic }),
      E.ortam.titrekIsik(1010, 700, { yaricap: 240, tur: 'lav', renk: 0xff6020, guc: 0.5, katman: arka.ic }),
      E.ortam.titrekIsik(640, 712, { yaricap: 300, tur: 'lav', renk: 0xff7030, guc: 0.45, katman: arka.ic })];
    // v0.4.0: the two quick-flickering teal lights (90,260 / 1190,230) are gone: the slow light shafts (huzmeKur) light those walls
    const prop = (ad, cx, alt, h, o) => { o = o || {}; const s = new P.Sprite(S.doku.al(ad)); s.anchor.set(0.5, 1); s.scale.set(h / s.texture.height * (o.ayna ? -1 : 1), h / s.texture.height); s.position.set(cx, alt); s.alpha = o.alfa || 0.82; s.tint = o.ton || 0xd8e4e0; arka.props.addChild(s); return s; };
    // v0.2.0: the pillar stands back from the spin button (it touched the bar's right end at 45 px), the bowl left the BUY
    // BONUS shield (it touched it: 0 px) and now sits on the left foreground rocks (qa/BAR-TANI.md)
    arka.prop = { st1: prop('stalagmites', 150, 500, 170, { alfa: 0.6 }), st2: prop('stalagmites', 1228, 470, 130, { ayna: true, alfa: 0.55 }), sutun: prop('pillar', 1222, 610, 300, { alfa: 0.9 }),
      kaya1: prop('rocks', 60, 640, 120), kaya2: prop('rocks', 1235, 668, 110, { ayna: true }) };
    // the dark basalt foreground (painted, art/build_ground.py): two rock piles in the bottom corners, in front of the plate and
    // its floor lava, behind the bar's two ends, so the dark bar sits among dark shapes instead of on milky turquoise mist
    arka.on = new P.Container(); K.addChild(arka.on);
    const kaya = (ad, ax) => { const s = new P.Sprite(S.doku.al(ad)); s.anchor.set(ax, 1); arka.on.addChild(s); return s; };
    arka.onKaya = { L: kaya('rocksL', 0), R: kaya('rocksR', 1) };
    arka.onKap = new P.Sprite(S.doku.al('bonebowl')); arka.onKap.anchor.set(0.5, 1); arka.on.addChild(arka.onKap);
    arka.paralaks = E.ortam.paralaks([{ view: arka.ic, derinlik: 0.45 }, { view: arka.props, derinlik: 1 }], { genlik: [30, 10], periyot: 13 });
    arka.sis = [E.ortam.sis({ y: 20, yukseklik: 300, hiz: -13, alfa: 0.3, renk: 0xb8e6dc, katman: arka.fx }), E.ortam.sis({ y: 330, yukseklik: 300, hiz: 16, alfa: 0.3, renk: 0xa8e0d6, katman: arka.fx }), E.ortam.sis({ y: 560, yukseklik: 230, hiz: -11, alfa: 0.26, renk: 0xc0e8e0, kat: 1, katman: arka.fx })];
    arka.koz = E.yayici('koz', { x: 640, y: 740, oran: 2.5, alan: [1300, 30], doku: 'ember', olcek: [0.12, 0.26], hiz: [30, 80], omur: [3, 5.5], katman: arka.fx });
    arka.koz.baslat();
    arka.kul = E.yayici('koz', { x: 640, y: 420, oran: 1, alan: [1300, 420], doku: 'ember', olcek: [0.06, 0.14], hiz: [12, 40], omur: [2.5, 4.5], renk: [0xffd8a0, 0xff7030], katman: arka.fx });
    arka.kul.baslat();
    ruhlarKur(); zincirKur(); huzmeKur(); canKur();
    /* v0.4.0 (29 Nov, Mimic Overbite's "background too static" with 43 % of the screen flickering): the cave lives in BIG, slow,
       readable moves instead of small flicker: light shafts sweep the walls, the Dinner Bell swings on its ceiling chain, the chain
       to the pillar sways, and every 6-12 s something happens that the dog looks at (a procession of souls, a lava geyser, a gust) */
    arka.olay = E.ortam.yasam({ aralik: [6, 11], ilk: 4, olaylar: [{ agirlik: 3, yap: ruhAlayi }, { agirlik: 2, yap: lavFiskir }, { agirlik: 1.5, yap: ruzgar }] });
    // a drip now and then (sound only; ambience bed is Ses.ortam('amb_cave'))
    arka.damla = E.ortam.yasam({ aralik: [2.5, 7], ilk: 3, olaylar: [{ yap: () => { if (basladi) ses('cave_drip', { semis: Math.round(Math.random() * 6 - 3), pan: Math.random() * 1.2 - 0.6 }); } }] });
  }

  // soul wisps: 4 pale lights drifting on slow loops; a bark scatters them and they gather again (TASARIM §6d-5)
  function ruhlarKur() {
    const P = PX(); ruhlar = [];
    const yerler = [[150, 300, 70, 60], [250, 430, 60, 40], [1060, 240, 70, 60], [1180, 400, 50, 50], [80, 170, 50, 40]];
    for (let i = 0; i < yerler.length; i++) { const [x, y, ax, ay] = yerler[i], s = new P.Sprite(S.doku.al('wisp')); s.anchor.set(0.5, 0.7); s.blendMode = 'add'; s.tint = 0xaef5e6; s.scale.set(0.42 + 0.1 * (i % 3)); arka.fx.addChild(s);
      ruhlar.push({ s, x, y, ax, ay, f1: 0.11 + 0.04 * i, f2: 0.17 + 0.03 * i, p: i * 1.7, dx: 0, dy: 0, vx: 0, vy: 0 }); }
  }
  function ruhlariDagit(guc) { for (const w of ruhlar || []) { const a = Math.random() * Math.PI * 2; w.vx += Math.cos(a) * 260 * (guc || 1); w.vy += Math.sin(a) * 180 * (guc || 1); } }

  // the chain from Snooze's collar to the pillar ring: a verlet rope drawn with the painted links (TASARIM §6d-4)
  function zincirKur() {
    const P = PX(), N = 12; zincir = { v: new P.Container(), n: N, p: [], linkler: [], bagli: true, durt: 0 };
    S.katman.arka.addChild(zincir.v);
    for (let i = 0; i <= N; i++) zincir.p.push({ x: 0, y: 0, ox: 0, oy: 0 });
    for (let i = 0; i < N; i++) { const s = new P.Sprite(S.doku.al(i % 2 ? 'chainlink2' : 'chainlink1')); s.anchor.set(0.5); s.tint = 0xb8c4c8; zincir.v.addChild(s); zincir.linkler.push(s); }
    zincir.ilk = true;
  }
  function zincirUc() {
    const c = maskot && maskot.nokta('snooze_collar', 0, 0), A = c ? S.katman.arka.toLocal(maskot.view.toGlobal(c)) : S.katman.arka.toLocal(komp.toGlobal({ x: 808, y: 118 })), B = S.katman.arka.toLocal(arka.props.toGlobal({ x: (arka.prop ? arka.prop.sutun.x : 1118) - 14, y: arka.prop ? arka.prop.sutun.y - 0.56 * arka.prop.sutun.height : 392 }));
    return { A, B };
  }
  function zincirAdim(dt) {
    if (!zincir || !komp) return; const { A, B } = zincirUc(), Z = zincir, N = Z.n, s = olcek(), boy = Math.max(30, Math.hypot(B.x - A.x, B.y - A.y)) * 1.08 / N;
    if (Z.ilk) { for (let i = 0; i <= N; i++) { const t = i / N; Z.p[i].x = Z.p[i].ox = A.x + (B.x - A.x) * t; Z.p[i].y = Z.p[i].oy = A.y + (B.y - A.y) * t + 60 * s * 4 * t * (1 - t); } Z.ilk = false; }
    const h = Math.min(0.033, dt / 1000), g = 900 * s, ta = S.saat.ambient / 1000;
    // v0.4.0: a slow sway (5.6 s) through the middle links, and the gust of ruzgar() lifting it sideways for ~2 s
    zincirRuzgar = Math.max(0, zincirRuzgar - h / 2.2); const ruz = (120 * Math.sin(ta * 1.12) + 520 * zincirRuzgar * Math.sin(ta * 2.6)) * s;
    for (let i = 1; i <= N; i++) { const q = Z.p[i]; if (i === N && Z.bagli) continue; const vx = (q.x - q.ox) * 0.985, vy = (q.y - q.oy) * 0.985, w = Math.sin(Math.PI * i / N); q.ox = q.x; q.oy = q.y; q.x += vx + ruz * w * h * h; q.y += vy + (g - 260 * zincirRuzgar * s * w) * h * h; }
    Z.p[0].x = A.x; Z.p[0].y = A.y; if (Z.bagli) { Z.p[N].x = B.x; Z.p[N].y = B.y; }
    for (let k = 0; k < 8; k++) for (let i = 0; i < N; i++) { const a = Z.p[i], b = Z.p[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, e = (d - boy) / d * 0.5;
      const ap = i === 0, bp = i + 1 === N && Z.bagli; if (!ap && !bp) { a.x += dx * e; a.y += dy * e; b.x -= dx * e; b.y -= dy * e; } else if (ap && !bp) { b.x -= dx * e * 2; b.y -= dy * e * 2; } else if (!ap && bp) { a.x += dx * e * 2; a.y += dy * e * 2; } }
    for (let i = 0; i < N; i++) { const a = Z.p[i], b = Z.p[i + 1], sp = Z.linkler[i], L = Math.hypot(b.x - a.x, b.y - a.y) * 1.35, k = L / sp.texture.height;
      sp.position.set((a.x + b.x) / 2, (a.y + b.y) / 2); sp.rotation = Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2; sp.scale.set(k, k); }
  }
  function zincirDurt(guc) { if (!zincir) return; for (let i = 2; i < zincir.n - 1; i++) { zincir.p[i].ox -= (Math.random() - 0.3) * 14 * guc * olcek(); zincir.p[i].oy -= (Math.random() * 18 + 6) * guc * olcek(); } }

  // ---- v0.4.0 big background moves --------------------------------------------------------------------------------------
  /* light shafts from cracks in the cave roof: long soft beams (texture made once in code: a soft trapezoid, bright near the
     top, fading to nothing at the floor) that sweep slowly across the side walls (17-23 s) and breathe. Behind the props. */
  function huzmeDoku() {
    const P = PX(), W = 128, H = 512, cv = root.document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    for (let y = 0; y < H; y++) { const v = y / H, half = (0.16 + 0.34 * v) * W, top = Math.min(1, v / 0.12), a = top * Math.pow(1 - v, 1.6);
      for (let x = 0; x < W; x++) { const u = Math.abs(x - W / 2) / half, e = u >= 1 ? 0 : Math.pow(Math.cos(u * Math.PI / 2), 2), i = (y * W + x) * 4;
        d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a * e); } }
    g.putImageData(im, 0, 0); return P.Texture.from(cv);
  }
  const HUZME = [ // plate design px: top x, length, width, rest angle (deg, + = clockwise: the foot swings left), sweep, period, alpha
    { x: 150, boy: 860, en: 300, a0: -14, sal: 10, T: 19, al: 0.5 }, { x: 330, boy: 740, en: 190, a0: 8, sal: 8, T: 23, al: 0.38 },
    { x: 1060, boy: 860, en: 320, a0: 12, sal: 10, T: 21, al: 0.5 }, { x: 1240, boy: 720, en: 200, a0: -6, sal: 7, T: 17, al: 0.36 }];
  function huzmeKur() {
    const P = PX(); let tex = null; try { tex = huzmeDoku(); } catch (e) { tex = S.Efekt.doku('isin'); }
    arka.huzmeler = HUZME.map((h, i) => { const s = new P.Sprite(tex); s.anchor.set(0.5, 0); s.blendMode = 'add'; s.tint = 0xc8fff2; s.position.set(h.x, -30);
      s.scale.set(h.en / tex.width, h.boy / tex.height); arka.huzme.addChild(s); return Object.assign({ s, f: i * 1.9 }, h); });
  }
  function huzmeAdim(t) {
    for (const h of arka.huzmeler || []) { const w = Math.sin(t / h.T * 6.283 + h.f);
      h.s.rotation = (h.a0 + h.sal * w) * Math.PI / 180; h.s.alpha = h.al * (0.65 + 0.35 * Math.sin(t / (h.T * 0.61) * 6.283 + h.f * 2)); }
  }
  /* the Dinner Bell (the painted prop without its bracket, art/build_bell.py) hangs from the cave roof on five links and swings
     like a pendulum: a slow idle swing, kicked wider by the dog's barks, big wins, the bonus howl and gusts; the bell lags its
     chain a little (follow-through). Landscape only (karar: ajan: in portrait the logo takes the top of the screen). */
  const CAN = { x: 1100, y: -40, link: 34, n: 4, olcek: 1.05, idle: 5.5, T: 3.6 };
  function canKur() {
    const P = PX(), v = new P.Container(), zin = new P.Container(); v.position.set(CAN.x, CAN.y); v.addChild(zin);
    for (let i = 0; i < CAN.n; i++) { const l = new P.Sprite(S.doku.al(i % 2 ? 'chainlink2' : 'chainlink1')); l.anchor.set(0.5, 0.12); l.tint = 0xa8b4b8; l.scale.set(0.58);
      l.position.set(0, i * CAN.link); l.rotation = i % 2 ? 0 : 0; zin.addChild(l); }
    const zil = new P.Sprite(S.doku.al('bell_hang')); zil.anchor.set(81 / 152, 6 / 216); zil.scale.set(CAN.olcek); zil.position.set(0, CAN.n * CAN.link - 4); zil.tint = 0xe8e0d0; v.addChild(zil);
    arka.props.addChild(v);
    arka.can = { v, zil, a: CAN.idle, faz: 0, w: 2 * Math.PI / CAN.T };
  }
  function canSalla(derece) { const c = arka && arka.can; if (!c) return; c.a = Math.min(24, c.a + derece); }
  function canAdim(dt) {
    const c = arka.can; if (!c) return; const h = Math.min(0.05, dt / 1000);
    c.a += (CAN.idle - c.a) * (1 - Math.exp(-h / 3.2)); c.faz += c.w * h;
    const th = c.a * Math.sin(c.faz), om = c.a * Math.cos(c.faz);                         // angle and (scaled) angular speed, degrees
    c.v.rotation = th * Math.PI / 180; c.zil.rotation = -0.16 * om * Math.PI / 180;     // the bell trails its chain
  }
  /* every 6-11 s (E.ortam.yasam): something crosses or happens in the cave; when the dog is idle its heads follow it */
  function bakKoy(px, py) { if (!maskot || durum.mesgul || maskot.durum !== 'idle') return; const q = komp.toLocal(arka.fx.toGlobal({ x: px, y: py })); maskot.bak(q.x, q.y); }
  function bakBirak() { if (maskot && !durum.mesgul && maskot.durum === 'idle') maskot.bak(null); }
  // a procession of five souls swoops across the cave (behind the gate: seen on both sides), the leader biggest
  function ruhAlayi() {
    SO.sayac.arka = (SO.sayac.arka || 0) + 1; const P = PX(), sag = Math.random() < 0.5, sure = 6.2;
    const A = sag ? { x: 1360, y: 470 } : { x: -80, y: 470 }, D = sag ? { x: -80, y: 330 } : { x: 1360, y: 330 }, B = { x: sag ? 1020 : 260, y: 90 }, C = { x: sag ? 260 : 1020, y: 120 };
    const bez = k => { const u = 1 - k; return { x: u * u * u * A.x + 3 * u * u * k * B.x + 3 * u * k * k * C.x + k * k * k * D.x, y: u * u * u * A.y + 3 * u * u * k * B.y + 3 * u * k * k * C.y + k * k * k * D.y }; };
    const ruh = [0, 1, 2, 3, 4].map(i => { const s = new P.Sprite(S.doku.al('wisp')); s.anchor.set(0.5, 0.75); s.blendMode = 'add'; s.tint = durum.bonus === 'leash' ? 0xd0f0ff : 0xb8fff0; s.alpha = 0; arka.fx.addChild(s); return { s, gec: i * 0.075, k0: 0.95 - i * 0.12 }; });
    return S.tween(sure, (e, k) => {
      ruh.forEach((r, i) => { const q = Math.max(0, Math.min(1, k - r.gec)), p = bez(q), p2 = bez(Math.min(1, q + 0.01)), dx = (p2.x - p.x) || 0.001, dy = p2.y - p.y;
        r.s.position.set(p.x + Math.sin(k * 19 + i * 2) * 10, p.y + Math.sin(k * 13 + i) * 12); r.s.rotation = Math.atan2(dy, dx) + Math.PI / 2;
        const z = r.k0 * (1 + 0.08 * Math.sin(k * 30 + i)); r.s.scale.set(z * 0.9, z * 1.15); r.s.alpha = (q <= 0 || q >= 1) ? 0 : Math.min(0.85, q * 8, (1 - q) * 8) * (1 - i * 0.1); });
      if (Math.floor(k * 30) % 3 === 0) { const p = ruh[0].s.position; bakKoy(p.x, p.y); }
    }, S.ease.lin, { ambient: true }).then(() => { for (const r of ruh) r.s.destroy(); bakBirak(); });
  }
  // a lava geyser on the far floor, left or right of the gate: the floor glows, a column of light and embers shoots up
  function lavFiskir() {
    SO.sayac.arka = (SO.sayac.arka || 0) + 1; const P = PX(), sol = Math.random() < 0.5, x = sol ? 120 + Math.random() * 110 : 1090 + Math.random() * 110, y = 650;
    const c = new P.Sprite(S.doku.al('column')); c.anchor.set(0.5, 1); c.blendMode = 'add'; c.tint = 0xff8a3a; c.position.set(x, y); c.alpha = 0; arka.fx.addChild(c);
    const g = new P.Sprite(S.Efekt.doku('yumusak')); g.anchor.set(0.5); g.blendMode = 'add'; g.tint = 0xff6a20; g.position.set(x, y - 10); g.alpha = 0; arka.fx.addChild(g);
    bakKoy(x, y - 200);
    let atti = false;
    return S.tween(2.4, (e, k) => {
      const up = Math.min(1, k / 0.28), dn = k < 0.45 ? 1 : 1 - (k - 0.45) / 0.55;
      c.alpha = 0.85 * up * dn; c.scale.set(1.1 - 0.35 * k, (0.25 + 1.75 * S.ease.out(up)) * (0.9 + 0.1 * dn)); g.alpha = 0.75 * Math.sin(Math.PI * Math.min(1, k * 1.2)); g.scale.set(5 + 3 * k, 2.4 + k);
      if (!atti && k > 0.12) { atti = true; const q = S.katman.arka.toLocal(arka.fx.toGlobal({ x, y: y - 20 }));
        S.Efekt.patlat('koz', q.x, q.y, { adet: 26, alan: [50, 10], doku: 'ember', hiz: [220, 460], yon: -90, yercekimi: 260, olcek: [0.2, 0.42], omur: [1.2, 2.0], katman: S.katman.arka, ambient: true }); }
    }, S.ease.lin, { ambient: true }).then(() => { c.destroy(); g.destroy(); bakBirak(); });
  }
  // a gust through the cave: the bell swings wide, the chain to the pillar lifts and swings, the fog runs faster for a moment
  function ruzgar() {
    SO.sayac.arka = (SO.sayac.arka || 0) + 1; canSalla(9); zincirRuzgar = 1;
    return S.wait(2.2, { ambient: true });
  }
  let zincirRuzgar = 0;

  // ---- the gate: the dog puppet holds the frame and the board between its back parts and its front parts
  function kompKur(tanim) {
    const P = PX();
    komp = new P.Container(); komp.label = 'kapi'; S.katman.sahne.addChild(komp);
    maskot = S.Kukla.olustur(tanim, {});
    // v0.2.0: the dog is DOG_K of the frame scale about the lintel point DOG_P (then DOG_DY lower): design point P of the dog
    // box lands on P + (0, DOG_DY); the frame/board block (arada) is scaled back by 1 / DOG_K so it keeps the design px.
    const vx = DOG_P.x - DOG_K * (DOG_P.x - DOG.x), vy = DOG_P.y + DOG_DY - DOG_K * (DOG_P.y - DOG.y);
    maskot.boyut(DOG.w, DOG.h); maskot.view.scale.set(DOG_K); maskot.view.position.set(vx, vy); komp.addChild(maskot.view);
    // between the parts with z <= 0 (tail, body, necks: behind) and the rest (heads, paws, tags: in front): kukla.araya
    // (kits/sahne, 26 Nov). arada lives in the puppet view's own space; with the view scaled it is scaled back to design px.
    arada = new P.Container(); arada.label = 'arada'; arada.scale.set(1 / DOG_K); arada.position.set(-vx / DOG_K, -vy / DOG_K);
    maskot.araya(arada, 0);
    // the basalt dais the gate stands on (painted, art/build_ground.py): its top ledge shows between the sill and the bar, the
    // rest runs on behind the bar
    const dais = new P.Sprite(S.doku.al('dais')); dais.anchor.set(0.5, 0); dais.width = DAIS.w; dais.scale.y = dais.scale.x; dais.position.set(DAIS.x, DAIS.y); arada.addChild(dais); arka.kaide = dais;
    const zemin = new P.Graphics().rect(REEL.x - 4, REEL.y - 4, REEL.w + 8, REEL.h + 8).fill(0x1b1524); arada.addChild(zemin);
    arada.zemin = zemin;
    // lava light reflected on the board floor (under the symbols): two soft warm patches drifting slowly
    arada.yansima = [0, 1].map(i => { const s = new P.Sprite(S.Efekt.doku('yumusak')); s.anchor.set(0.5); s.blendMode = 'add'; s.tint = i ? 0xff6a2a : 0xff9a40; s.alpha = 0.2; s.scale.set(4.2); arada.addChild(s); return s; });
    tahtaKur();
    const fr = new P.Sprite(S.doku.al('frame')); fr.position.set(FRAME.x, FRAME.y); fr.width = FRAME.w; fr.height = FRAME.h; arada.addChild(fr);
    // the frame's lava seams breathe (posts and sill), out of phase
    arada.dikis = [];
    for (const [x, y, sx, sy] of [[333, 230, 1.1, 3.2], [333, 430, 1.1, 3.2], [948, 260, 1.1, 3.2], [948, 470, 1.1, 3.2], [480, 624, 4, 0.8], [800, 624, 4, 0.8], [640, 112, 6, 0.9]]) {
      const s = new P.Sprite(S.Efekt.doku('yumusak')); s.anchor.set(0.5); s.blendMode = 'add'; s.tint = 0xff6a20; s.scale.set(sx, sy); s.position.set(x, y); s.alpha = 0.2; arada.addChild(s); arada.dikis.push(s); }
    // the lintel lights over the reels a win passes (one soft light per head)
    arada.lento = HEADS.map((h, i) => { const s = new P.Sprite(S.Efekt.doku('yumusak')); s.anchor.set(0.5); s.blendMode = 'add'; s.tint = 0xffb050; s.scale.set(3.6, 1.4); s.position.set(TAG_X[i], 136); s.alpha = 0; arada.addChild(s); return s; });
    // tag numbers ride on the tags (in front of everything of the dog)
    kunye = { kat: new P.Container(), b: [] }; maskot.view.addChild(kunye.kat);
    // Snooze's tag hangs from its collar BEHIND the droopy jaw (rig: snooze_tag z 52.5, jaw 53; 26 Nov, it used to cover the
    // mouth), so its number sits in the same place of the draw order (kukla.araya), not on top of the whole figure
    kunye.snooze = maskot.araya(new P.Container(), 52.7);
    for (const h of HEADS) { const g = new P.Sprite(S.Efekt.doku('yumusak')); g.anchor.set(0.5); g.blendMode = 'add'; g.alpha = 0; const n = sayiYap(21, { bicim: v => '×' + Math.round(v) }); n.kur(''); (h === 'snooze' && kunye.snooze ? kunye.snooze : kunye.kat).addChild(g, n.view); kunye.b.push({ h, g, n, deger: 0, kademe: -1 }); }
    // the dog's clip events (sfx go through Sahne.sfx by themselves)
    maskot.on('fx', maskotFx);
    for (const h of HEADS) { const p = maskot.parca(h + '_head'); if (p) { p.eventMode = 'static'; p.cursor = 'pointer'; p.on('pointertap', () => dokun(h)); } }
    if (S.app && S.app.stage) { S.app.stage.eventMode = 'static'; S.app.stage.on('pointermove', e => { sonGiris = S.saat.ambient; if (!durum.mesgul && maskot.durum === 'idle') { const q = maskot.view.parent.toLocal(e.global); maskot.bak(q.x, q.y); clearTimeout(SO._bakT); SO._bakT = setTimeout(() => maskot && maskot.bak(null), 2500); } }); }
    logo = new P.Sprite(S.doku.al('logo')); logo.anchor.set(0.5); S.katman.sahne.addChild(logo); logo.kutu = { x: 0, y: 0, w: 1, h: 1 };
  }

  function tahtaKur() {
    tahta = S.Tahta.olustur({ cols: COLS, rows: ROWS, cell: [CELL, CELL], gap: 0, mod: 'makara', dolgu: DOLGU, vurguRenk: 0xff8a3a,
      sembolYap: id => { const a = S.Sembol.olustur(symDef(id)); a.on('fx', e => sembolFx(a, e)); if (/^B\d+$/.test(id)) kemikRakam(a, +id.slice(1)); return a; },
      etiketYap: (metin, k) => sayiYap(Math.round(k.ch * 0.3)).kur(metin).view });
    tahta.view.position.set(REEL.x + REEL.w / 2, REEL.y + REEL.h / 2); arada.addChild(tahta.view);
    tahta.koy(ilkTahta());
    tahta.dinle('beklenti', b => { if (!maskot) return; if (b.acik) { maskot.tepki('anticipate'); const p = tahta.cellCenter(b.c, 1), q = maskot.view.parent.toLocal(tahta.view.toGlobal(p)); maskot.bak(q.x, q.y); } else { if (maskot.durum === 'anticipate') maskot.birak(); maskot.bak(null); } });
  }
  function ilkTahta() { const b = EN().playRound('base', 101).events[0].board, yedek = ['H3', 'L4', 'H1', 'L1']; let i = 0; return b.map(col => col.map(t => (/^B/.test(t) || t === 'S' ? yedek[i++ % 4] : t))); }

  // the painted number on a bone (x10, +2 in Off the Leash), riding on the bone's invisible `num` part
  const kemikler = new Set();
  function kemikRakam(a, n) { const s = sayiYap(36); a.view.addChild(s.view); kemikler.add({ a, s, n, metin: '' }); }
  function kemikAdim() {
    for (const k of kemikler) {
      const a = k.a; if (!a.view || a.view.destroyed) { kemikler.delete(k); continue; }
      if (!a.view.parent || !a.view.parent.parent) continue;
      const m = (durum.bonus === 'leash' ? '+' : '×') + k.n; if (m !== k.metin) { k.s.kur(m); k.metin = m; const w = k.s.genislik || 1; k.s.view.scale.set(Math.min(1, 78 / w)); }
      const p = a.nokta('num', 0, 0), b = a.parca('bone'); if (!p || !b) continue;
      k.s.view.position.set(p.x, p.y); k.s.view.alpha = b.visible ? b.alpha : 0; k.s.view.rotation = b.rotation || 0;
    }
  }

  // ---- bonus HUD where the logo stands (title + spins-left plaque) and the base x multiplier gauge
  function hudKur() {
    const P = PX();
    hud = { v: new P.Container(), baslik: new P.Sprite(S.doku.al('title_dinner')), plaka: new P.Sprite(S.doku.al('plaque_bone')), n: sayiYap(64) };
    hud.baslik.anchor.set(0.5, 0); hud.plaka.anchor.set(0.5, 0); hud.v.addChild(hud.baslik, hud.plaka, hud.n.view); hud.v.visible = false; S.katman.sahne.addChild(hud.v);
    // v0.3.0 (owner 28 Nov: "şu olayı kaldıralım"): the stone win plaque in the middle of the board is gone. What stays is a
    // small "base × multiplier" gauge OFF the board (under the logo in 16:9, between the logo and the heads in 9:16), no
    // plaque, only painted digits on a soft shadow; it shows only when the tags multiply the win. The amount is on the bar.
    serit = { v: new P.Container(), golge: new P.Sprite(S.Efekt.doku('yumusak')), para: sayiYap(30, { bicim: v => SO.para(Math.round(v)) }), carpan: sayiYap(40), metin: null };
    serit.golge.anchor.set(0.5); serit.golge.tint = 0x000000; serit.golge.alpha = 0.6;
    serit.v.addChild(serit.golge, serit.para.view, serit.carpan.view); serit.v.visible = false; S.katman.sahne.addChild(serit.v);
    serit.para.view.tint = 0xfff2d8; serit.carpan.view.tint = 0xffd27a;
  }

  // =====================================================================================================================
  // 2. layout
  // =====================================================================================================================
  function diz() {
    const Y = S.yerlesim; if (!Y || !komp) return;
    const g = Y.gorunen; let f = { x: g.x, y: g.y, w: g.w, h: g.h * 0.86 };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - Y.x) / Y.k, y: (bolge.free.y - Y.y) / Y.k, w: bolge.free.w / Y.k, h: bolge.free.h / Y.k };
    // v0.6.0: the logo's own size (Hellfetch logo 560x354; the old Underdog logo was 554x391)
    const port = Y.layout === 'port' || f.h > f.w * 1.05, LW = logo.texture.width || 554, LH = logo.texture.height || 391;
    let s, lw;
    if (!port) {
      // the block runs from the heads' top (+ a 6 px margin) to 6 px under the frame sill: it fills the free height, so the
      // sill always ends just above the bar (never behind it, qa/BAR-TANI.md) and the frame is ~74 % of a 16:9 screen
      const B = KUTU.land, fh = f.h - 1.5 / Y.k;                                   // 1.5 CSS px: rounding never puts the sill under the bar
      s = Math.min(f.w * 0.985 / B.w, fh / B.h);
      komp.scale.set(s); komp.position.set(f.x + f.w / 2 - (B.x + B.w / 2) * s, f.y + fh - (B.y + B.h) * s);
      // the logo stands left of the gate, its right edge on the frame's left post (TASARIM §8.2)
      const sol = komp.x + FRAME.x * s, yer = sol - Math.max(g.x, f.x) - 8;
      lw = Math.max(70, Math.min(yer, 262 * s));
      logoKoy(Math.max(Math.max(g.x, f.x) + 6, sol + 4 * s - lw), Math.max(g.y, f.y) + 10 * s, lw, lw * LH / LW);
      // the gauge: under the logo, left of the gate (its right edge never passes the frame's left post)
      const L = logo.kutu, gs = Math.min(1, lw / 262) * s;
      serit.v.scale.set(gs); serit.v.position.set(Math.min(L.x + L.w / 2, sol - 118 * gs), L.y + L.h + 46 * gs);
      serit.maxW = 2 * Math.max(40, Math.min(serit.v.x - Math.max(g.x, f.x) - 6, sol - serit.v.x - 6)) / gs;
    } else {
      // portrait (v0.2.0): the gate block stands on the bar (sill ~6 px above it, the dais in between) and is as wide as the
      // window allows (the tail may leave the edge); the logo is centred in the height left above it
      const B = KUTU.port, minLogo = Math.min(f.w * 0.5, 300) * LH / LW + 12;
      s = Math.min(f.w * 0.995 / B.w, (f.h - minLogo) / B.h);
      komp.scale.set(s); komp.position.set(f.x + f.w / 2 - (B.x + B.w / 2) * s, f.y + f.h - (B.y + B.h) * s);
      const ustBos = komp.y + B.y * s - f.y;                                       // height above the block
      lw = Math.min(f.w * 0.72, 470, (ustBos - 16) * LW / LH); const lh = lw * LH / LW;
      logoKoy(f.x + f.w / 2 - lw / 2, f.y + Math.max(4, (ustBos - lh) / 2), lw, lh);
      // the gauge: in the gap between the logo and the heads; when the gap is thin it sits on the logo's lower edge
      const gs = Math.max(0.6, Math.min(1.1, s * 1.05)), alt = komp.y + B.y * s, logoAlt = logo.kutu.y + lh;
      serit.v.scale.set(gs); serit.v.position.set(f.x + f.w / 2, Math.min(alt - 26 * gs, Math.max(logoAlt - 10 * gs, (logoAlt + alt) / 2)));
      serit.maxW = f.w * 0.9 / gs;
    }
    // the foreground rock piles in the two bottom corners of the window (behind the bar's ends)
    if (arka.onKaya) {
      const { L, R } = arka.onKaya, h = port ? Math.min(g.w * 0.36 * 328 / 640, g.h * 0.16) : g.h * 0.235;
      L.scale.set(h / L.texture.height); R.scale.set(h / R.texture.height * 0.82);
      L.position.set(g.x - 6, g.y + g.h + 4); R.position.set(g.x + g.w + 6, g.y + g.h + 4);
      arka.onKap.scale.set(h * 0.42 / arka.onKap.texture.height); arka.onKap.position.set(g.x + L.width * 0.33, g.y + g.h + 4 - h * 0.72);
    }
    // bonus HUD: the title where the logo is, the spins-left plaque under it
    const L = logo.kutu, bw = L.w; hud.baslik.width = bw; hud.baslik.height = bw * 99 / 472; hud.baslik.position.set(L.x + bw / 2, L.y + L.h * 0.04);
    const pw = bw * 0.62; hud.plaka.width = pw; hud.plaka.height = pw * 184 / 315; hud.plaka.position.set(L.x + bw / 2, hud.baslik.y + hud.baslik.height + 4);
    hud.n.view.position.set(hud.plaka.x, hud.plaka.y + hud.plaka.height * 0.52); hud.n.view.scale.set(pw / 330);
    // the cavern plate covers the whole window (a little bigger: the parallax drift never shows an edge)
    const k = Math.max(g.w / 1280, g.h / 720) * 1.05; arka.plate.scale.set(k); arka.plate.position.set(g.x + g.w / 2 - 640 * k, g.y + g.h / 2 - 360 * k);
    // portrait: the pillar (and the chain's far end) moves in from x 1118 to the visible right edge of the plate
    if (arka.prop && arka.prop.sutun) { const su = arka.prop.sutun; su.x = port ? Math.min(1118, 640 + (g.w / 2) / k - 62) : 1222;
      // portrait: the pillar's foot stays 40 px above the bar (it used to stand in the bar zone)
      su.y = port ? Math.min(610, (f.y + f.h - 40 - arka.plate.y) / k) : 610; }
    if (zincir) { zincir.ilk = true; for (const l of zincir.linkler) l.visible = true; }
    if (arka.can) arka.can.v.visible = !port;
    SO.serbest = f; SO.duzen = port ? 'port' : 'land';
    if (S.MANUAL) S.ciz();
  }
  function logoKoy(x, y, w, h) { logo.kutu = { x, y, w, h }; logo.position.set(x + w / 2, y + h / 2); logo.taban = w / logo.texture.width; logo.scale.set(logo.taban); }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  // the composition's rectangles in CSS px (tests compare them with the shell's free area)
  function kutu() {
    const Y = S.yerlesim; if (!Y || !komp) return null;
    const B = KUTU[SO.duzen || 'land'], s = komp.scale.x, k = Y.k, d = (x, y) => ({ x: Y.x + x * k, y: Y.y + y * k });
    const a = d(komp.x + B.x * s, komp.y + B.y * s), l = d(logo.kutu.x, logo.kutu.y);
    const fr = d(komp.x + FRAME.x * s, komp.y + FRAME.y * s);
    return { x: a.x, y: a.y, w: B.w * s * k, h: B.h * s * k, olcek: s, hucre: CELL * s * k,
      logo: { x: l.x, y: l.y, w: logo.kutu.w * k, h: logo.kutu.h * k },
      cerceve: { x: fr.x, y: fr.y, w: FRAME.w * s * k, h: FRAME.h * s * k },
    };
  }

  // =====================================================================================================================
  // per-frame upkeep (ambient clock): tag numbers follow the swinging tags, bone numbers, chain, wisps, idle tricks
  // =====================================================================================================================
  function nabiz(dt, now) {
    if (!komp) return;
    // tag numbers ride the swinging tags: the part's world matrix (kukla.donusum, kits/sahne 26 Nov) gives place and angle
    for (const b of kunye.b) { const m = maskot.donusum ? maskot.donusum(b.h + '_num') : null;
      if (m) { b.n.view.position.set(m.tx, m.ty); b.g.position.set(m.tx, m.ty); b.n.view.rotation = Math.atan2(m.b, m.a); continue; }
      const p = maskot.nokta(b.h + '_num', 0, 0), q = maskot.nokta(b.h + '_num', 10, 0); if (!p) continue;
      b.n.view.position.set(p.x, p.y); b.g.position.set(p.x, p.y); if (q) b.n.view.rotation = Math.atan2(q.y - p.y, q.x - p.x); }
    kemikAdim(); zincirAdim(dt);
    const t = now / 1000;
    huzmeAdim(t); canAdim(dt);
    arada.yansima.forEach((y, i) => { y.position.set(640 + Math.sin(t * (0.23 + 0.07 * i) + i * 2) * 230, 392 + Math.sin(t * (0.31 + 0.05 * i) + i) * 170); y.alpha = 0.16 + 0.06 * Math.sin(t * 1.3 + i * 3); });
    arada.dikis.forEach((d, i) => { d.alpha = 0.16 + 0.14 * (0.5 + 0.5 * Math.sin(t * (0.9 + 0.13 * i) + i * 1.7)); });
    if (logo.taban) { logo.scale.set(logo.taban * (1 + 0.012 * Math.sin(t * 2.1))); logo.rotation = 0.008 * Math.sin(t * 0.9);
      if (logo.visible && now > (SO._parilti || 0)) { SO._parilti = now + 4000 + Math.random() * 3000; const L = logo.kutu; S.Efekt.patlat('isilti', L.x + L.w * (0.2 + 0.6 * Math.random()), L.y + L.h * (0.2 + 0.6 * Math.random()), { adet: 3, alan: [30, 30], katman: S.katman.sahne, ambient: true }); } }
    for (const w of ruhlar || []) { const h = Math.min(0.05, dt / 1000); w.vx -= w.dx * 6 * h; w.vy -= w.dy * 6 * h; w.vx *= 1 - 2.2 * h; w.vy *= 1 - 2.2 * h; w.dx += w.vx * h; w.dy += w.vy * h;
      w.s.position.set(w.x + Math.sin(t * w.f1 * 6.28 + w.p) * w.ax + w.dx, w.y + Math.sin(t * w.f2 * 6.28 + w.p * 1.3) * w.ay + w.dy);
      w.s.alpha = 0.45 + 0.3 * Math.sin(t * 2.1 + w.p) + 0.15 * Math.sin(t * 5.3 + w.p * 2); w.s.rotation = Math.sin(t * 0.8 + w.p) * 0.25; }
    // ≥ 12 s without a touch: the dog does a trick (in turn: nudge, chew); a spin cuts it (tepki('spin'))
    if (basladi && !durum.mesgul && !durum.bonus && maskot.durum === 'idle' && now - sonGiris > 12000) { sonGiris = now; numaraSira++; SO.sayac.numara++; maskot.tepki(numaraSira % 2 ? 'trick_nudge' : 'trick_chew'); }
  }
  function dokun(h) { sonGiris = S.saat.ambient; if (durum.mesgul || !maskot || maskot.durum !== 'idle') return; maskot.tepki('poke_' + h); }

  // =====================================================================================================================
  // effects bound to clip events
  // =====================================================================================================================
  function fxSay(ad) { SO.sayac.fx[ad] = (SO.sayac.fx[ad] || 0) + 1; }
  function sembolFx(a, e) {
    const d = e.data || {}, pt = a.nokta(d.part || 'glyph', 0, 0) || { x: 0, y: 0 }, p = efektte(a.view, pt.x, pt.y), E = S.Efekt, s = olcek(), renk = d.renk ? parseInt(String(d.renk).replace('#', ''), 16) : null;
    fxSay(e.name);
    switch (e.name) {
      case 'kivilcim': E.patlat('kivilcim', p.x, p.y, { adet: d.adet || 10, renk: renk != null ? [0xffffff, renk] : undefined, olcek: [0.4 * s, 0.8 * s] }); break;
      case 'halka': E.sokHalkasi(p.x, p.y, { yaricap: 70 * s, renk: renk != null ? renk : 0xf2e04a, sure: 0.4 }); break;
      case 'isilti': E.patlat('isilti', p.x, p.y, { adet: d.adet || 7, alan: [60 * s, 60 * s] }); break;
      case 'toz': E.patlat('toz', p.x, p.y, { adet: 6 }); break;
      case 'isin': E.hale(p.x, p.y, { yaricap: 46 * s, renk: renk != null ? renk : 0x4fe8d8, sure: 0.5 }); E.patlat('isilti', p.x, p.y, { adet: 5, alan: [40 * s, 40 * s], renk: [0xffffff, renk != null ? renk : 0x4fe8d8] }); break;
      case 'koz': E.patlat('koz', p.x, p.y, { adet: d.adet || 8, doku: 'ember', olcek: [0.15 * s, 0.3 * s] }); break;
      case 'nota': E.patlat('isilti', p.x, p.y, { adet: 6, renk: [0xc8ffd8, 0x4fd07a], yon: -90, hiz: [40, 90] }); break;
      case 'para': E.patlat('para', p.x, p.y, { adet: 7, olcek: [0.25 * s, 0.4 * s] }); break;
      case 'isirik': E.patlat('kirik', p.x, p.y, { adet: 5, renk: [0xf5e6c8, 0xd9c29a] }); break;
      case 'kirik': E.patlat('kirik', p.x, p.y, { adet: d.adet || 8, renk: [0xf5e6c8, 0xc8a878], olcek: [0.3 * s, 0.6 * s] }); break;
      case 'sarsinti': E.sarsinti(d.guc || 4, 0.3); break;
      default: break;
    }
  }
  const kunyeBekle = { snarl: [], chomp: [], snooze: [] };
  let sonKoklama = 0;
  function maskotFx(e) {
    const d = e.data || {}, E = S.Efekt, s = olcek(), nokta = part => { const q = maskot.nokta(part, 0, 0); return q ? efektte(maskot.view, q.x, q.y) : null; };
    fxSay(e.name);
    switch (e.name) {
      case 'isirik': { const p = nokta(d.part); if (p) { E.patlat('kirik', p.x, p.y, { adet: 7, renk: [0xffffff, 0xf0dcb0] }); E.sokHalkasi(p.x, p.y, { yaricap: 50 * s, renk: 0xffffff, sure: 0.25 }); } break; }
      case 'cigne': { const p = nokta('chomp_mouth'); if (p) E.patlat('kirik', p.x, p.y, { adet: 3, renk: [0xf5e6c8, 0xd9c29a], olcek: [0.2 * s, 0.4 * s] }); break; }
      case 'kunye': { const q = kunyeBekle[d.bas]; if (q && q.length) q.shift()(); break; }
      case 'kunye_bos': { const i = HEADS.indexOf(d.bas); if (i >= 0 && !durum.bonus) kunyeKur(i, 0, false); break; }
      case 'koklama': if (S.saat.ambient - sonKoklama > 1100) { sonKoklama = S.saat.ambient; ses('dog_sniff', { vol: 0.8 }); } break;
      case 'salya': { const p = nokta(d.part || 'chomp_mouth'); if (p) E.patlat('tema', p.x, p.y, { doku: 'drool', adet: 3, olcek: [0.18 * s, 0.3 * s], yercekimi: 700, hiz: [40, 160], cevir: [0, 0] }); break; }
      case 'sarsinti': E.sarsinti(d.guc || 5, 0.35); break;
      case 'pati': { const p = nokta(d.taraf === 'R' ? 'dustR' : 'dustL'); if (p) E.patlat('toz', p.x, p.y, { adet: 8, doku: 'dust', olcek: [0.25 * s, 0.5 * s] }); zincirDurt(0.6); canSalla(2.5); break; }
      case 'uluma': ruhlariDagit(1.4); break;
      case 'lav': lavPatlat(d.guc || 1); break;
      case 'zincir': zincirDurt(d.guc || 1); break;
      case 'irkilme': { const p = nokta('snooze_head'); if (p) E.patlat('toz', p.x, p.y - 30 * s, { adet: 3 }); break; }
      default: break;
    }
  }
  function lavPatlat(guc) {
    const E = S.Efekt, g = S.yerlesim.gorunen;
    E.patlat('koz', g.x + g.w / 2, g.y + g.h, { adet: Math.round(40 * guc), alan: [g.w, 20], doku: 'ember', hiz: [200, 520], yercekimi: 120, olcek: [0.2, 0.45], omur: [1.2, 2.4], katman: S.katman.arka });
    for (const h of arka.isik) if (h.view && !h.view._parliyor) { const v = h.view, a0 = v.alpha; v._parliyor = true; S.tween(0.9, (e2, k) => { v.alpha = a0 * (1 + 1.2 * Math.sin(Math.PI * k)); if (k >= 1) { v.alpha = a0; v._parliyor = false; } }, S.ease.lin, { ambient: true }); }
  }

  // ---- tags: the number is the kit's painted digits; the tier shows in the number's colour and a growing glow
  const KADEME_RENK = [0xe6c48c, 0xffd65a, 0xffa040, 0xfff6e0];
  function kademe(v) { const leash = durum.bonus === 'leash'; return v <= 0 ? -1 : leash ? (v < 4 ? 0 : v < 7 ? 1 : v < 10 ? 2 : 3) : (v < 10 ? 0 : v < 50 ? 1 : v < 250 ? 2 : 3); }
  function kunyeKur(i, v, animasyon) {
    const b = kunye.b[i], eski = b.deger; b.deger = v; tags[i] = v;
    const kd = kademe(v);
    if (v <= 0) { b.n.kur(''); b.g.alpha = 0; b.kademe = -1; return; }
    const m = '×' + v;
    if (animasyon && eski > 0 && !durum.turbo) b.n.say(eski, v, { sure: 0.3, kademe: false }); else b.n.kur(m);
    b.n.view.tint = KADEME_RENK[kd]; const w = Math.max(1, (b.n.genislik || 30)); b.n.view.scale.set(Math.min(1, 40 / w) * (1 + 0.08 * kd));
    b.g.tint = KADEME_RENK[kd]; b.g.alpha = 0.25 + 0.15 * kd; b.g.scale.set((1.2 + 0.45 * kd) * 0.9);
    if (animasyon) { maskot.durt(HEADS[i] + '_tag', 160 + 60 * kd);
      // v0.2.0: the tag flares as its number grows (the glow swells and settles back to its tier level)
      { const a0 = b.g.alpha, s0 = b.g.scale.x; S.tween(0.5, k => { const q = Math.sin(Math.PI * k) * (1 - 0.3 * k); b.g.alpha = a0 + (1 - a0) * q; b.g.scale.set(s0 * (1 + 0.7 * q)); }, S.ease.lin).then(() => { b.g.alpha = a0; b.g.scale.set(s0); }); }
      if (kd > b.kademe) { const q = efektte(maskot.view, b.g.x, b.g.y); S.Efekt.sokHalkasi(q.x, q.y, { yaricap: 40 * olcek() * (1 + kd * 0.3), renk: KADEME_RENK[kd], sure: 0.35 }); } }
    b.kademe = kd;
  }
  // the number formatter for the tag (× in every state; in Off the Leash too: the tags multiply each other)
  function kunyeBicim(b) { return v => '×' + Math.round(v); }

  // =====================================================================================================================
  // sound: the stage's calls (clips, board core, handlers) are routed here (oyun.js binds Sahne.sfx to it)
  // =====================================================================================================================
  let sonLand = 0;
  function ses(ad, op) { const X = Ses(); SO.sayac.ses[ad] = (SO.sayac.ses[ad] || 0) + 1; if (!X) return null; try { return X.cal(ad, op); } catch (e) { return null; } }
  function sesYolla(ad, op) {
    op = op || {}; const X = Ses();
    switch (ad) {
      case 'win': case 'transform': return null;                                  // the stage plays win_small/mid/big and the W stamp itself
      case 'anticipation': SO.sayac.ses[ad] = (SO.sayac.ses[ad] || 0) + 1; return X ? X.dongu('anticipation') : null;
      case 'anticipation_end': if (X) X.dur('anticipation', 0.08); return ses('anticipation_end');
      case 'reel_stop': if (op.reel === COLS - 1 && X) X.dur('reel_spin', 0.12); return ses('reel_stop', { semis: op.reel || 0 });
      case 'land_high': { if (durum.turbo || (st && st.slam)) return null; const t = S.saat.game; if (t - sonLand < 70) return null; sonLand = t; return ses(ad, op); }
      case 'land_bonus_1': { const n = st ? ++st.sSay : 1; return ses(n >= 3 ? 'land_bonus_3' : n === 2 ? 'land_bonus_2' : 'land_bonus_1', { semis: n === 4 ? 2 : n >= 5 ? 4 : 0, tier: Math.min(3, n) }); }
      case 'land_bone': return ses(ad, op.ikinci ? { vol: 0.55, semis: 2 } : op);
      default:
        if (op.birKez && st) { if (st.birKez.has(ad)) return null; st.birKez.add(ad); }
        return ses(ad, op);
    }
  }
  // the shell's UI moments without a sound in the AW interface pack get Underdog's own events (oyun.js maps them to '#...')
  let kademeI = 0;
  function kabukSes(ad, op) {
    if (ad[0] !== '#') return ses(ad, op);
    switch (ad) {
      case '#sayim': kademeI = 0; return ses('bigwin_big', { tier: 2 });
      case '#kademe': kademeGecis(kademeI); return ses(['bigwin_mega', 'bigwin_epic'][Math.min(1, kademeI++)], { tier: 3 + Math.min(1, kademeI - 1) });
      case '#maks': return ses('bigwin_max', { tier: 4 });
      case '#sayimBitti': return ses('count_end', { tier: 2 });
      case '#bonusKart': { const b = BONUS[(st && st.bonus) || 'dinner']; return ses(b.imza, { tier: 3 }); }
      case '#toplamKart': return ses('bonus_total', { tier: st && st.sonBonusX >= 100 ? 4 : st && st.sonBonusX >= 20 ? 3 : 2 });
      case '#mystery': { const k = st && st.mystery; if (k) setTimeout(() => ses('mystery_' + k), 900 / Math.max(1, HIZ)); return null; }
      default: return null;
    }
  }

  // =====================================================================================================================
  // 3. the event player
  // =====================================================================================================================
  function spinBitti(hooks, win) { hooks.spinEnd({ win, total: st.toplam }); if (st.slam) S.saat.slam(false); }
  const sacilan = ids => ids.filter(Boolean).reduce((n, col) => n + col.filter(x => x === 'S').length, 0);
  const BEKLENTI = { kosul: gorunen => sacilan(gorunen) >= 2, tut: id => id === 'S' };     // tension only from what has stopped on screen
  const kademeSes = v => { const leash = durum.bonus === 'leash'; return leash ? (v < 4 ? 1 : v < 7 ? 2 : v < 10 ? 3 : 4) : (v < 10 ? 1 : v < 50 ? 2 : v < 250 ? 3 : 4); };

  const OLAY = {
    /* Mystery Bone (v0.3.0, owner 28 Nov): no card and no chest. The outcome is only seen on the board: the paid spin's BONUS
       symbols land reel by reel, with two on screen the remaining reels slow down (BEKLENTI, what is on screen only), and the
       number of BONUS symbols names the bonus on the shell's bonus card. hooks.mystery is NOT called. (The chest and its
       "open" sound are gone: the sound ends on a bright chord, which would tell the outcome before the reels do.) */
    mystery(e) { st.mystery = e.kind; SO.sayac.mysterySpin = (SO.sayac.mysterySpin || 0) + 1; },
    // a spin: the reels run to the engine's board (bones still B<n>)
    async reveal(e, sonraki, hooks) {
      const free = e.gameType === 'freegame';
      if (!free) hooks.spinStart({ first: st.ilk, free: false });
      st.ilk = false; st.sonTahta = e; st.sSay = 0; st.birKez = new Set(); S.saat.slam(false); st.slam = false; sonGiris = S.saat.ambient;
      tahta.kazancTemizle(true); seritGizle();
      if (!durum.bonus && tags.some(v => v > 0)) kunyeleriBosalt();
      if (['idle', 'trick_nudge', 'trick_chew', 'miss'].includes(maskot.durum) || /^poke_/.test(maskot.durum)) maskot.tepki('spin');
      if (Ses()) { SO.sayac.ses.reel_spin = (SO.sayac.ses.reel_spin || 0) + 1; Ses().dongu('reel_spin', { vol: 0.7 }); }
      await tahta.don(e.board, { turbo: durum.turbo > 0 || durum.hizli, beklenti: durum.turbo === 2 ? null : BEKLENTI });
      if (Ses()) Ses().dur('reel_spin', 0.12);
      if (maskot.durum === 'reels' || maskot.durum === 'spin') maskot.birak();
      if (!sonraki || (sonraki.type !== 'bones' && sonraki.type !== 'win')) {
        // v0.2.0: a dead base spin: every third one the dog shrugs it off (meh), never on a spin that starts something
        if (!free && (!sonraki || sonraki.type === 'finalWin') && ++SO.sayac.olu % 3 === 0 && maskot.durum === 'idle') maskot.tepki('meh');
        spinBitti(hooks, 0);
      }
    },
    // the heads snap the bones up, reel by reel; each tag grows; each bone's cell turns WILD
    async bones(e, sonraki, hooks) {
      let onceki = null; const isler = [];
      for (const g of e.grabs) {
        if (onceki) await Promise.race([onceki.kunye, S.wait(1.6)]);
        onceki = kap(g); isler.push(onceki.bitti);
      }
      await Promise.all(isler);
      e.tags.forEach((v, i) => { if (tags[i] !== v) kunyeKur(i, v, false); });
      if (!sonraki || sonraki.type !== 'win') { if (!durum.bonus) maskot.tepki('miss'); spinBitti(hooks, 0); }
    },
    // the spin pays: winners play their clips along their ways, the passing heads bark, the tags fly to the gauge once
    async win(e, sonraki, hooks) {
      st.toplam += e.spinWin;
      const x = e.spinWin / 100, enCok = Math.max(...e.wins.map(w => w.heads));
      maskot.tepki(enCok >= 3 ? 'bark3' : 'bark2'); ruhlariDagit(0.6); lentoYak(enCok); canSalla(enCok >= 3 ? 5 : 3);
      ses(x >= 5 ? 'win_big' : x >= 1 ? 'win_mid' : 'win_small', { tier: x >= 5 ? 2 : x >= 1 ? 1 : 0 });
      const kz = yollariGoster(e.wins.map(w => ({ hucreler: w.cells, tur: 'yol', renk: IZ[w.sym] || 0xffffff, izYap: yolIzi })));
      await seritOyna(e, hooks);
      await kz;
      spinBitti(hooks, e.spinWin);
    },
    // BONUS symbols that start the bonus: their own win clip, a light column each, the three-voice howl
    async trigger(e) {
      maskot.tepki('bonus_trigger'); canSalla(16);
      for (const [c, r] of e.cells) { const p = hucreEfekt(c, r); S.Efekt.hale(p.x, p.y, { yaricap: 70 * olcek(), renk: 0xffc84a, sure: 1.2 }); }
      await Promise.all([tahta.kazanc({ hucreler: e.cells, tur: 'kume', renk: 0xffc84a }), S.wait(1.5)]);
    },
    async fsTrigger(e, sonraki, hooks) {
      st.bonus = e.kind; st.tabanKazanc = st.toplam;
      if (Ses() && Ses().isit) Ses().isit(['gate_open', 'bonus_dinner', 'bonus_frenzy', 'bonus_leash', 'bonus_bite', 'bonus_total', 'bonus_out', 'add_spins', 'music:bonus']);
      await hooks.bonusStart({ kind: e.kind, spins: e.spins });       // the shell's bonus card; resolves when the player starts
      await bonusGecis(true, e);
    },
    fsSpin(e, sonraki, hooks) { hooks.fsSpin({ left: e.left }); hooks.spinStart({ first: false, free: true }); hudSayi(e.left); },
    async addSpins(e, sonraki, hooks) {
      for (const [c, r] of e.cells) { const p = hucreEfekt(c, r); S.Efekt.hale(p.x, p.y, { yaricap: 60 * olcek(), renk: 0xffc84a, sure: 0.8 }); }
      const kz = tahta.kazanc({ hucreler: e.cells, tur: 'kume', renk: 0xffc84a });
      if (e.add > 0) { ses('add_spins', { tier: 1 }); hooks.retrigger({ added: e.add, left: e.left }); hudSayi(e.left, true); }
      await kz;
    },
    wincap(e, sonraki, hooks) { st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); S.Efekt.sarsinti(12, 0.5); lavPatlat(1.5); },
    async fsEnd(e, sonraki, hooks) {
      if (st.gec) { S.saat.skip(false); tahta.kazancTemizle(true); if (st.sonTahta) tahta.koy(st.sonTahta.board); e.tags.forEach((v, i) => kunyeKur(i, v, false)); }
      st.sonBonusX = e.win / 100;
      maskot.tepki('full');
      const kart = hooks.bonusEnd({ kind: e.kind, win: e.win, total: st.toplam, skipped: st.gec, capped: st.tavan });     // the shell's total card
      await kutla(e.win / 100, kart);
      if (maskot.durum === 'full') maskot.birak();
      await bonusGecis(false, e);
      st.bonus = null; st.gec = false; st.kartli = true;
    },
    // the end of the round: the shell counts BIG / MEGA / EPIC on its card; the stage celebrates behind it
    async finalWin(e, sonraki, hooks) { const kart = hooks.final({ win: e.win }); if (st.kartli) await kart; else await kutla(e.win / 100, kart); },
  };

  /* one bone snatched (game/anim/OKU.md §2/§3): the bone plays its `win` (lifts, vanishes at its bite), a painted copy
     flies along an arc to the head's mouth and arrives exactly when the head's grab clip bites; the tag number changes
     at the clip's `kunye` event; the cell is stamped WILD. On reels 1 / 5 (Feeding Frenzy) a paw swats it first. */
  function kap(g) {
    SO.sayac.kapma++;
    const head = HEADS[g.head], tok = st.sonTahta.board[g.c][g.r], def = symDef(tok), a = tahta.aktor(g.c, g.r), pati = g.c === 0 || g.c === COLS - 1;
    const bB = BONE_BITE[def] || 0.4, dB = DOG_BITE[head], ucus = pati ? 0.34 : 0.16;
    const tB = Math.max(0, dB - (bB + ucus)), tD = tB + bB + ucus - dB;
    let kunyeRes; const kunyeP = new Promise(r => { kunyeRes = r; });
    let tamam = false; const kunyeOldu = () => { if (tamam) return; tamam = true; kunyeKur(g.head, g.tag, true); ses('tag_up_' + kademeSes(g.tag), { tier: kademeSes(g.tag) - 1 }); kunyeRes(); };
    kunyeBekle[head].push(kunyeOldu);
    const bitti = S.seq.cizelge([
      [tB, () => { if (a) a.oyna('win'); if (pati) { maskot.oyna(g.c === 0 ? 'tap_L' : 'tap_R', { ek: true }); ses('paw_swat'); } }],
      [tD, () => { maskot.tepki('grab_' + head); }],
      [tB + bB, () => kemikUcur(g, tok, head, ucus)],
      [tB + bB + 0.1, () => tahta.degistir(g.c, g.r, 'W', { anim: async k => { k.eskiKap.alpha = 0; k.yeniKap.scale.set(1); SO.sayac.damga++; await k.yeni.oyna('stamp'); } })],
      [tD + dB + 1.0, () => { if (!tamam) { const i = kunyeBekle[head].indexOf(kunyeOldu); if (i >= 0) kunyeBekle[head].splice(i, 1); kunyeOldu(); } }],
    ]);
    return { kunye: kunyeP, bitti: Promise.all([bitti, kunyeP]) };
  }
  function kemikUcur(g, tok, head, sure) {
    SO.sayac.ucus++;
    const P = PX(), n = +tok.slice(1), tex = S.doku.al('B' + (n >= 250 ? 4 : n >= 50 ? 3 : n >= 10 ? 2 : 1)), sp = new P.Sprite(tex), s = olcek();
    sp.anchor.set(0.5); const k = CELL * 0.8 * s / tex.width; sp.scale.set(k);
    // homing: the mouth is read again every frame (the head dives while the bone flies), so the bone lands IN the mouth
    const from = hucreEfekt(g.c, g.r), agiz = () => { const m = maskot.nokta(head + '_mouth', 0, 0); return m ? efektte(maskot.view, m.x, m.y) : from; };
    from.y -= 30 * s;
    const t0 = agiz(), yay = (g.c === 0 || g.c === COLS - 1 ? 0.45 : 0.18), dx = t0.x - from.x, dy = t0.y - from.y, d = Math.hypot(dx, dy) || 1;
    let nx = -dy / d, ny = dx / d; if (ny > 0) { nx = -nx; ny = -ny; }
    const ox = nx * d * yay, oy = ny * d * yay, k0 = sp.scale.x, iz = S.Efekt.iz({ renk: 0xffd690, kalinlik: 14 * s, katman: S.katman.efekt });
    S.katman.efekt.addChild(sp); sp.position.set(from.x, from.y);
    // v0.2.0: the bone tumbles end over end along its arc (it turns ~1.3 times, toward the head), swells a little at the top
    // of the arc, sheds crumbs on the way and goes into the mouth small
    const don = (to0 => (to0.x >= from.x ? 1 : -1) * Math.PI * 2.6)(t0), kir = [0.35, 0.62, 0.85]; let ki = 0;
    return S.tween(sure, (e) => {
      if (sp.destroyed) return; const to = agiz(), u = 1 - e, cx = (from.x + to.x) / 2 + ox, cy = (from.y + to.y) / 2 + oy;
      const x = u * u * from.x + 2 * u * e * cx + e * e * to.x, y = u * u * from.y + 2 * u * e * cy + e * e * to.y;
      sp.position.set(x, y); sp.rotation = don * e; sp.scale.set(k0 * (1 + 0.22 * Math.sin(Math.PI * Math.min(1, e * 1.4))) * (1 - 0.55 * e)); if (iz) iz.takip(x, y);
      while (ki < kir.length && e >= kir[ki]) { ki++; S.Efekt.patlat('kirik', x, y, { adet: 2, renk: [0xf5e6c8, 0xd9c29a], olcek: [0.15 * s, 0.3 * s] }); }
    }, S.ease.quadIn).then(() => { if (iz) iz.bitir(); if (!sp.destroyed) sp.destroy(); });
  }
  /* v0.2.0 win presentation: the ways are shown ONE BY ONE (each way lights its own cells, the rest dims, its symbols play their
     own win story), then all of them together. Turbo, a slam or 5+ ways: all together at once. */
  async function yollariGoster(liste) {
    const tek = () => tahta.kazanc(liste, { turbo: durum.turbo > 0 });
    if (durum.turbo > 0 || liste.length < 2 || liste.length > 4) return tek();
    for (const s of liste) { if (st && st.slam) break; await tahta.kazanc(s, { klipSecenek: { hiz: 1.45 } }); }
    return tek();
  }
  /* the way's trace: a soft light in the symbol's colour behind each winning cell, lit reel by reel from left to right (it
     replaces the kit's default stroked frame; the frame was the plain "grey box" look) */
  function yolIzi(spec, board) {
    const P = PX(), kap = new P.Container(), reels = [...new Set(spec.hucreler.map(h => h[0]))].sort((a, b) => a - b);
    const gs = reels.map(c => { const g = new P.Container(); g.alpha = 0;
      for (const [c2, r] of spec.hucreler) if (c2 === c) { const p = board.cellCenter(c, r), s = new P.Sprite(S.Efekt.doku('yumusak')); s.anchor.set(0.5); s.blendMode = 'add'; s.tint = spec.renk; s.position.set(p.x, p.y); s.scale.set(CELL * 2.1 / 64); s.alpha = 0.62; g.addChild(s); }
      kap.addChild(g); return g; });
    return { view: kap, oyna: () => S.seq.kademeli(gs, 0.07, g => S.tween(0.22, k => { g.alpha = Math.min(1, k * 1.6); for (const s of g.children) s.scale.set(CELL * 2.1 / 64 * (0.6 + 0.55 * k - 0.15 * k * k)); }, S.ease.out)) };
  }
  function kunyeleriBosalt() { maskot.oyna('tags_clear', { ek: true }); S.wait(0.35).then(() => { if (!durum.bonus) for (let i = 0; i < 3; i++) if (tags[i]) kunyeKur(i, 0, false); }); }
  function lentoYak(heads) { for (let i = 0; i < 3; i++) { const s = arada.lento[i]; if (i >= heads) continue; S.tween(0.9, (e, k) => { s.alpha = 0.85 * Math.sin(Math.PI * Math.min(1, k * 1.4)); }, S.ease.lin); } }

  /* the "base × multiplier" gauge (v0.3.0; it replaces the stone strip that stood in the middle of the board): only when the
     tags multiply the win. Base win, the tags the win passed fly in (once), the sum (or product) is stamped. The amount
     itself is the bar's WIN (hooks.win). One line per `parts` entry (two in a free spin can happen). */
  function seritGizle() { if (serit) { serit.v.visible = false; serit.metin = null; } }
  async function seritOyna(e, hooks) {
    const rule = (durum.bonus === 'leash') ? 'prod' : 'sum', E = S.Efekt, s = olcek();
    const yerles = () => {
      const pw = serit.para.genislik || 0, cw = serit.carpan.genislik || 0, gap = 12, top = pw + (cw ? gap + cw : 0), k = Math.min(1, (serit.maxW || 400) / Math.max(1, top + 20));
      serit.para.view.position.set((-top / 2 + pw / 2) * k, 2); serit.carpan.view.position.set((-top / 2 + pw + gap + cw / 2) * k, 0);
      serit.para.view.scale.set(k); if (serit.carpan.view.scale.x <= 1.0001) serit.carpan.view.scale.set(k); serit.k = k;
      serit.golge.width = (top + 70) * k; serit.golge.height = 86;
      serit.metin = (serit.para.metin || '') + (serit.carpan.metin ? ' ' + serit.carpan.metin : '');
    };
    for (const part of e.parts) {
      const gecen = [0, 1, 2].slice(0, part.heads), degerler = gecen.map(i => e.tags[i]).filter(v => rule === 'prod' || v > 0);
      if (!(degerler.length && part.mult > 1)) continue;                 // nothing multiplied: the bar alone shows the win
      serit.v.visible = true; serit.v.alpha = 0; serit.kimlik = null;
      serit.para.kur(SO.para(part.base)); serit.carpan.kur(''); yerles();
      S.tween(0.18, (k) => { serit.v.alpha = k; }, S.ease.out);
      {
        const terimler = [];
        for (const i of gecen) {
          const v = e.tags[i]; if (rule === 'sum' && !(v > 0)) continue;
          const b = kunye.b[i], kopya = sayiYap(24); kopya.kur('×' + v); kopya.view.tint = KADEME_RENK[Math.max(0, kademe(v))];
          const from = efektte(maskot.view, b.n.view.x, b.n.view.y), to = efektte(serit.v, serit.carpan.view.x, 0);
          if (durum.turbo === 2) { kopya.yokEt(); } else {
            SO.sayac.ucus++;
            await E.uc(from, to, { sprite: kopya.view, sure: 0.22, yay: 0.35, renk: 0xffb040, olcekSon: 1.3, patlama: { adet: 6 } });
            kopya.yokEt();
          }
          ses('tag_fly'); terimler.push(v);
          serit.carpan.kur(terimler.map(t => '×' + t).join(rule === 'prod' ? '' : '+')); yerles();
          await S.wait(0.06);
        }
        await S.wait(0.12);
        // the stamp: the result multiplier
        serit.carpan.kur('×' + part.mult); yerles(); const k0 = serit.k || 1; serit.carpan.view.scale.set(1.6 * k0);
        S.tween(0.22, k => serit.carpan.view.scale.set((1.6 - 0.6 * k) * k0), S.ease.out);
        ses('mult_stamp', { tier: part.mult < 10 ? 0 : part.mult < 50 ? 1 : part.mult < 250 ? 2 : 3 }); SO.sayac.damga++; SO.sayac.gosterge = (SO.sayac.gosterge || 0) + 1;
        // v0.4.0: the multiplier lands: the dog straightens up with pride (queued after its bark), the bell swings
        if (maskot && !durum.turbo) { maskot.tepki('proud'); SO.sayac.gurur = (SO.sayac.gurur || 0) + 1; } canSalla(4);
        const p = efektte(serit.v, serit.carpan.view.x, 0); E.sokHalkasi(p.x, p.y, { yaricap: 60 * s, renk: 0xffc040, sure: 0.35 });
        await S.wait(durum.turbo ? 0.15 : 0.45);
      }
    }
    // the amount goes to the bar's WIN (the shell counts it there, whole decimals at the end)
    hooks.win({ total: st.toplam });
    ses('count_end', { tier: e.spinWin >= 2000 ? 3 : e.spinWin >= 500 ? 2 : e.spinWin >= 100 ? 1 : 0 });
    if (serit.v.visible) {
      const benim = SO.sayac.ucus + ':' + SO.sayac.tur + ':' + SO.sayac.damga; serit.kimlik = benim;
      S.wait(1.8).then(() => { if (serit.v.visible && serit.kimlik === benim) { S.tween(0.3, k => { serit.v.alpha = 1 - k; }, S.ease.lin).then(() => { if (serit.kimlik === benim) { serit.v.visible = false; serit.v.alpha = 1; } }); } });
    }
  }
  function hudSayi(n, vur) { hud.n.kur(String(n)); if (vur) { hud.n.view.scale.set(hud.n.view.scale.x * 1.4); const k0 = hud.plaka.width / 330; S.tween(0.25, k => hud.n.view.scale.set(k0 * (1.4 - 0.4 * k)), S.ease.out); } }

  /* oynat(round, hooks, ctx): plays one round's events in order. round.events is the engine's book. */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [];
    st = { toplam: 0, ilk: true, bonus: null, tavan: false, gec: false, slam: false, kartli: false, tabanKazanc: 0, sonTahta: null, ctx: ctx || {}, sSay: 0, birKez: new Set(), mystery: null, sonBonusX: 0 };
    durum.mesgul = true; SO.sayac.tur++; S.saat.skip(false); S.saat.slam(false); sonGiris = S.saat.ambient;
    try {
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i];
        // a skipped bonus is NOT played faster: what is left is only added up, then the total card (shell rule)
        if (st.gec && st.bonus && e.type !== 'fsEnd') { if (e.type === 'win') st.toplam += e.spinWin; else if (e.type === 'wincap') { st.tavan = true; st.toplam = e.win; } else if (e.type === 'reveal') st.sonTahta = e; continue; }
        const h = OLAY[e.type]; say(e.type);
        if (h) await h(e, ev[i + 1], hooks); else console.warn('sahne-oyun: no handler for event "' + e.type + '"');
      }
    } finally { durum.mesgul = false; S.saat.skip(false); S.saat.slam(false); if (kutlama) kutlaBitir(); sonGiris = S.saat.ambient; }
  }

  // =====================================================================================================================
  // 4. transitions and celebrations
  // =====================================================================================================================
  /* the gate opens differently per bonus (TASARIM §6b-9): Dinner Bell / One Big Bite two warm gate leaves meet and part,
     Feeding Frenzy a red-violet sweep, Off the Leash a white-blue flash: the chain snaps and the dog leaps out of frame
     and lands back. While the screen is covered the plate, title, music, tags and the dog's stance change. */
  async function bonusGecis(ac, e) {
    SO.sayac.gecis++;
    const kind = e.kind, B = BONUS[kind] || BONUS.dinner, E = S.Efekt;
    if (ac) ses('gate_open', { tier: 3 }); else ses('bonus_out');
    const orta = () => {
      durum.bonus = ac ? kind : null;
      bgGec(ac ? B.bg : 'bg-main');
      logo.visible = !ac; hud.v.visible = ac && kind !== 'bite'; if (ac) { hud.baslik.texture = S.doku.al(B.baslik); hud.n.kur(String(e.spins || 0)); hud.v.visible = true; }
      tahta.kazancTemizle(true); seritGizle();
      for (let i = 0; i < 3; i++) kunyeKur(i, ac ? (e.tags ? e.tags[i] : 0) : 0, false);
      if (Ses()) Ses().muzik(ac ? B.muzik : 'base');
      if (ac) maskot.tepki(B.maskot); else maskot.tepki('shake_off');
      if (zincir) zincir.bagli = !(ac && kind === 'leash');
      for (const w of ruhlar) w.s.tint = ac ? (kind === 'leash' ? 0xc8f0ff : kind === 'frenzy' ? 0xffb0d8 : 0xfff0b0) : 0xaef5e6;
      for (const h of arka.huzmeler || []) h.s.tint = ac ? (kind === 'leash' ? 0xd8eeff : kind === 'frenzy' ? 0xffc8dc : 0xfff0c8) : 0xc8fff2;
    };
    const ortak = { renk: ac ? B.ton : 0x101820, sure: 0.45, acSure: 0.55, orta };
    if (ac && kind === 'leash') {
      zincirDurt(3);
      const kirik = new (PX().Sprite)(S.doku.al('brokenlink')); kirik.anchor.set(0.5); const m = S.katman.efekt.toLocal(komp.toGlobal({ x: 640, y: 380 })); kirik.position.set(m.x, m.y); kirik.scale.set(0.1); S.katman.efekt.addChild(kirik);
      await S.tween(0.35, k => { kirik.scale.set(0.1 + 1.6 * k); kirik.rotation = 0.4 * k; }, S.ease.out);
      const y0 = komp.y; await S.tween(0.25, k => { komp.y = y0 - 120 * olcek() * k; }, S.ease.inOut);
      await E.gecis.parlama(Object.assign({}, ortak, { renk: 0xdff4ff }));
      kirik.destroy(); komp.y = y0 - 120 * olcek();
      await S.tween(0.3, k => { komp.y = y0 - 120 * olcek() * (1 - k); }, S.ease.bounce || S.ease.out); komp.y = y0; E.sarsinti(8, 0.35);
    } else if (B.gecis === 'silme' || !ac) {
      await E.gecis.silme(Object.assign({ yon: ac ? 'asagi' : 'yukari' }, ortak));
    } else {
      // the two leaves are the bonus' own painted cavern (left half of its plate, mirrored on the right), not the kit's cloth
      await E.gecis.perde(Object.assign({ yon: 'yatay', doku: kanatDoku(B.bg) }, ortak));
    }
    if (ac) E.gecis.renk(B.ton, { guc: kind === 'leash' ? 0.26 : 0.16, vinyet: 0.4, sure: 0.5 }); else E.renkKatmani().sifirla(0.5);
  }
  const kanatlar = {}, BONUS_TON_KOYU = { 'bg-dinner': 0x9a7458, 'bg-frenzy': 0x8a5a70, 'bg-leash': 0x6a84a0 };
  function kanatDoku(bg) {
    if (kanatlar[bg]) return kanatlar[bg];
    /* a gate leaf, made once per bonus from painted art only: the left half of the bonus plate, darkened toward the bonus
       light, with the frame's own stone post (lava seam) along the leaf's inner edge. The kit mirrors the right leaf, so the
       two posts meet in the middle. */
    try {
      const P = PX(), t = S.doku.al(bg), f = t.frame, W = Math.round(f.width / 2), H = f.height, c = new P.Container();
      const yari = new P.Sprite(new P.Texture({ source: t.source, frame: new P.Rectangle(f.x, f.y, W, H) })); yari.tint = (BONUS_TON_KOYU[bg] || 0x8a7060); c.addChild(yari);
      const fr = S.doku.al('frame'), ff = fr.frame, pw = Math.round(ff.width * 0.075), post = new P.Sprite(new P.Texture({ source: fr.source, frame: new P.Rectangle(ff.x, ff.y + ff.height * 0.12, pw, ff.height * 0.76) }));
      const k = H / post.texture.height; post.scale.set(k); post.position.set(W - pw * k, 0); c.addChild(post);
      kanatlar[bg] = S.app.renderer.generateTexture({ target: c, resolution: 1, frame: new P.Rectangle(0, 0, W, H) });
      c.destroy({ children: true });
    } catch (e) { console.warn('gate leaf', e); kanatlar[bg] = null; }
    return kanatlar[bg] || undefined;
  }
  function bgGec(ad) {
    if (arka.aktifBg === ad) return; const eski = arka.bg[arka.aktifBg], yeni = arka.bg[ad]; arka.aktifBg = ad;
    yeni.visible = true; yeni.alpha = 1; eski.alpha = 0; eski.visible = false;
  }

  /* kutla(x, kart): while the shell's card (a promise) is open the stage celebrates behind it in proportion to the win
     (x = multiples of the bet): rays behind the gate, a fountain of bones, the lava throws embers; the dog reacts. */
  async function kutla(x, kart) {
    if (!(x >= SO.esikler.big) || st.gec) { await kart; return; }
    SO.sayac.kutlama++;
    const E = S.Efekt, s = olcek(), m = S.katman.efekt.toLocal(komp.toGlobal({ x: 640, y: 380 })), a = S.katman.arka.toLocal(komp.toGlobal({ x: 640, y: 330 })), alt = S.katman.efekt.toLocal(komp.toGlobal({ x: 640, y: 630 }));
    maskot.tepki(x >= SO.esikler.epic ? 'react_epic' : 'react_big');
    kutlama = { isin: E.isinlar(a.x, a.y, { yaricap: 560 * s, renk: 0xffb050, alfa: 0.55, katman: S.katman.arka }),
      cesme: E.paraCesmesi(alt.x, alt.y, { kazanc: x, sure: 30, doku: 'B1', kenar: 'B2', olcek: [0.16, 0.26] }),
      koz: E.yayici('koz', { x: m.x, y: alt.y + 30, oran: 30, alan: [700 * s, 20], doku: 'ember', hiz: [160, 380], olcek: [0.2, 0.4] }) };
    kutlama.koz.baslat(); lavPatlat(x >= SO.esikler.epic ? 1.6 : 1); canSalla(x >= SO.esikler.epic ? 16 : 10);
    E.sarsinti(x >= SO.esikler.epic ? 10 : 5, 0.4);
    try { await kart; } finally { kutlaBitir(); }
  }
  /* v0.2.0: each step of the shell's BIG -> MEGA -> EPIC count is also a beat on the stage: the lava throws harder, the screen
     shakes, the wisps scatter, a ring of light leaves the gate and the dog answers louder (queued after its running reaction) */
  function kademeGecis(i) {
    SO.sayac.kademe++; const E = S.Efekt, s = olcek(), m = S.katman.efekt.toLocal(komp.toGlobal({ x: 640, y: 380 }));
    lavPatlat(1.2 + 0.5 * i); E.sarsinti(6 + 3 * i, 0.32); ruhlariDagit(1 + 0.4 * i); canSalla(6 + 3 * i);
    E.sokHalkasi(m.x, m.y, { yaricap: (420 + 120 * i) * s, renk: i ? 0xffe08a : 0xffb050, sure: 0.6 });
    if (kutlama && kutlama.isin && kutlama.isin.view) { const v = kutlama.isin.view, a0 = v.alpha; S.tween(0.5, k => { v.alpha = a0 * (1 + 0.8 * Math.sin(Math.PI * k)); }, S.ease.lin, { ambient: true }); }
    if (maskot) maskot.tepki(i ? 'react_epic' : 'react_big');
  }
  function kutlaBitir() { const k = kutlama; kutlama = null; if (!k) return; if (k.cesme && k.cesme.durdur) k.cesme.durdur(); if (k.isin) k.isin.kapat(0.4); if (k.koz) k.koz.yokEt(); }

  // ---- what the shell tells the stage ----
  function slam() { if (!st || st.slam) return; st.slam = true; tahta.slam(); S.saat.slam(true); }
  function skip() { if (!st || !st.bonus) return; st.gec = true; tahta.slam(); S.saat.skip(true); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; tahta.turbo = durum.turbo > 0 || durum.hizli; S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 1.8 : durum.turbo === 1 ? 1.25 : 1)); }
  function bosta(d) { if (maskot && d === 'bosta' && ['reels', 'spin', 'anticipate'].includes(maskot.durum)) maskot.birak(); }
  function basla() { basladi = true; sonGiris = S.saat.ambient; }

  function testDurum() {
    const kuyruk = maskot && maskot.parca('tail');
    return { bonus: durum.bonus, turbo: durum.turbo, mesgul: durum.mesgul, sayac: SO.sayac, maskot: maskot ? maskot.durum : null, kutlama: !!kutlama, kutu: kutu(), duzen: SO.duzen,
      kunye: tags.slice(), kunyeMetin: kunye ? kunye.b.map(b => b.n.metin) : null, serit: serit ? serit.metin : null,
      gosterge: serit ? (() => { const b = serit.v.getBounds(), a = komp.toGlobal({ x: REEL.x, y: REEL.y }), c = komp.toGlobal({ x: REEL.x + REEL.w, y: REEL.y + REEL.h });
        return { gorunur: serit.v.visible && serit.v.alpha > 0.05, kutu: { x: b.x, y: b.y, w: b.width, h: b.height }, tahta: { x: a.x, y: a.y, w: c.x - a.x, h: c.y - a.y } }; })() : null, kuyruk: kuyruk ? { rot: kuyruk.rotation, gorunur: kuyruk.visible && kuyruk.alpha > 0.5, x: kuyruk.x, y: kuyruk.y } : null,
      zincir: zincir ? { bagli: zincir.bagli, n: zincir.linkler.length, uc: (() => { try { const q = S.katman.arka.toGlobal(zincirUc().B), r = S.app.screen; return { x: Math.round(q.x), y: Math.round(q.y), w: r.width, h: r.height }; } catch (e) { return null; } })() } : null, bg: arka ? arka.aktifBg : null, logo: logo ? logo.visible : null, hud: hud ? hud.v.visible : null,
      // v0.4.0 background: the bell (visible, angle in degrees, swing amplitude), the light shafts (angles), the chain's middle link
      arka: arka ? { can: arka.can ? { gorunur: arka.can.v.visible && arka.props.visible && arka.plate.visible, aci: arka.can.v.rotation * 180 / Math.PI, genlik: arka.can.a } : null,
        huzme: (arka.huzmeler || []).map(h => +(h.s.rotation * 180 / Math.PI).toFixed(2)), olay: SO.sayac.arka || 0,
        zincirOrta: zincir && zincir.p[6] ? { x: +zincir.p[6].x.toFixed(1), y: +zincir.p[6].y.toFixed(1) } : null } : null };
  }

  Object.assign(SO, { yukle, yerlestir, oynat, slam, skip, hiz, bosta, basla, kutu, OLAY, sesYolla, kabukSes, symDef });
  // live getters (Object.assign would copy the values of the moment: null before yukle)
  Object.defineProperties(SO, { tahta: { get: () => tahta }, maskot: { get: () => maskot }, durum: { get: () => durum }, komp: { get: () => komp }, __arka: { get: () => arka }, __kaide: { get: () => (arka && arka.kaide) || null } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
