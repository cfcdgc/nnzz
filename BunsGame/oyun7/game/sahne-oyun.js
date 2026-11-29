/* sahne-oyun.js — Roll Model (BunsGame game 7): the stage. Everything the player sees under the bar, built on the shared
   stage core (game/sahne/, a copy of kits/sahne) with the game's painted art (game/assets atlases) and the animation
   definitions of game/anim/ (symbols, the dung beetle, the coin ball, the marquee sign; never rewritten here, only wired).
     1. SahneOyun.yukle()      Sahne.kur + atlases + definitions + background life + billboard board + beetle, ball and sign
     2. SahneOyun.yerlestir()  fits the composition (billboard + the beetle's road on its top beam) into the shell's free area,
                               landscape and portrait (9:16); the logo takes the space that is left
     3. SahneOyun.oynat()      the event player: one handler per engine event (math/EVENTS.md), in the book's order
     4. the ball: stickers, plate digits, ring gauge, size ups, the roll into the sign, burst and new ball
     5. transitions (the ball wipes the screen into and out of a bonus) and the big-win celebration behind the shell's card
   The stage never touches the bar, the balance or a card: it calls the hooks the shell hands to playRound (ui-core API.md §3).
   It never formats money itself: SahneOyun.para is set by oyun.js (the shell's formatter). Sounds go through Sahne.sfx and
   SahneOyun.cal (oyun.js binds both to the one sound engine); SahneOyun.sesCevir maps the board core's names to the pack's. */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const E = root.RollModelEngine;
  const COLS = 6, ROWS = 5, CELL = 90;
  const KAR = { 1: 'L1', 2: 'L2', 3: 'L3', 4: 'L4', 5: 'L5', 6: 'H4', 7: 'H3', 8: 'H2', 9: 'H1', W: 'W', S: 'S', N: 'N' };
  const SEMBOLLER = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1', 'W', 'S', 'N'];
  const YUKSEK = new Set(['H1', 'H2', 'H3', 'H4']);
  const IZ = { L1: 0x2ee0d0, L2: 0xc8f030, L3: 0xa35cff, L4: 0x3a8dff, L5: 0xffd21a, H4: 0xff8a1f, H3: 0x2fd05a, H2: 0xff5fb0, H1: 0xff3a4a, W: 0x14b8a6 };   // v1.3.0: the v1.1.0 art's colours
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));
  const ASAGI = 0;                                    // v1.1.0: the beetle stands on the gantry's road deck (yerlesim.json); no offset
  const UCUS = 0;                                     // EPIC lift-off height: the bonus clip's own jump uses the 32 px room; 14 px put the antennae 9 px off a 1280x720 screen, 5 px 1 px (checks maskot)
  // v1.1.0 two-storey gantry (art/parcalar.json cerceve.design): canopy y 0-31, open upper storey with the road deck at y 124
  // (beetle, ball, sign), the board below (grid y 148-598, cell 90); the base hangs under the bar
  const GRID = { x: 370, y: 148, w: 540, h: 450 };
  const FRAME = { x: 314, y: 0, w: 652, h: 636.7 };
  const FIT = { x: 314, y: 0, w: 652, h: 600 };       // the composition box fitted into the free area (the grid bottom sits on the bar's top)
  const BEAM_Y = 136, ROAD_Y = 124, BULB = { xs: [353.3, 926.7], y0: 48.4, dy: 26.11, n: 21, top: { x0: 378, dx: 25.9, n: 21, y: 18.4 } };
  const GLIF = { '.': 'g_dot', ',': 'g_comma', x: 'g_mul', '+': 'g_plus' }; for (let d = 0; d < 10; d++) GLIF[d] = 'g_' + d;
  const PALET = { base: 'bg', night: 'bg_night', suite: 'bg_suite', mile: 'bg_gold', roll: 'bg_dark' };
  const DURUS = { night: 'gece', suite: 'suite', mile: 'altin' };
  // lit windows of the painted skyline [u, v from the bottom, colour] (bright saturated clusters measured on the sprite, 26 Nov)
  const PENCERE = [[0.068, 0.275, 0x8d99c9], [0.072, 0.098, 0xefd48b], [0.121, 0.207, 0xe161b2], [0.171, 0.203, 0xe66ab6], [0.250, 0.351, 0xe8a59f], [0.254, 0.214, 0xda58af],
    [0.337, 0.410, 0xe069bb], [0.359, 0.211, 0xecc587], [0.412, 0.510, 0xeed385], [0.475, 0.383, 0x7ed2ec], [0.552, 0.084, 0x94d0b4], [0.599, 0.403, 0xe359a8],
    [0.599, 0.214, 0xe35daa], [0.642, 0.491, 0x48c5e8], [0.666, 0.034, 0xf0d677], [0.693, 0.765, 0xe8c56b], [0.744, 0.455, 0x4cd3e0], [0.796, 0.110, 0xdf66b7],
    [0.798, 0.277, 0xe264b3], [0.858, 0.383, 0xedc776], [0.911, 0.295, 0xeccc76], [0.959, 0.282, 0x84abcf]];

  const SO = { hazir: false, para: v => String(v), cal: () => null, sonBonus: null, esikler: { big: 20, mega: 60, epic: 200 },
    sayac: { tur: 0, olay: {}, kutlama: 0, gecis: 0, ucus: 0, cikartma: 0, boy: 0, beklenti: 0, bosta: 0, kayip: 0, bonusSay: 0, bonusSayKind: null } };
  let YER = null, tahta = null, maskot = null, top = null, tabela = null, komp = null, arka = null, logo = null, pano = null, bolge = null;
  let durum = { bonus: false, turbo: 0, hizli: false, mesgul: false, palet: 'base' }, st = null, kutlama = null, ampul = null, kiris = null;
  const tanimlar = {};
  const cal = (ad, op) => SO.cal(ad, op);
  const turboMu = () => durum.turbo > 0 || durum.hizli;
  const hucre = i => [Math.floor(i / ROWS), i % ROWS];
  const tahtaCoz = s => Array.from({ length: COLS }, (_, c) => Array.from({ length: ROWS }, (_, r) => KAR[s[c * ROWS + r]]));
  // the board after a tumble: per column the new symbols (top to bottom) above the survivors (EVENTS.md "tumble")
  const dusmeTahtasi = (onceki, kalkan, drop) => onceki.map((col, c) => [...(drop[c] || '')].map(ch => KAR[ch]).concat(col.filter((id, r) => !kalkan.has(c * ROWS + r))));
  const efekteGore = (obj, p) => S.katman.efekt.toLocal(obj.toGlobal(p || { x: 0, y: 0 }));
  const kompGore = p => S.katman.efekt.toLocal(komp.toGlobal(p));
  const olcek = () => (komp ? komp.scale.x : 1);

  // =====================================================================================================================
  // 1. loading and building
  // =====================================================================================================================
  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: 0x1a0f22 });
    S.saat.setSpeed(HIZ);
    ilerleme(0.1);
    SO.dokular = await S.doku.yukle({ taban: 'assets/', dosyalar: ['cerceve.webp', 'hero.webp', 'bg/bg.jpg', 'bg/bg_night.jpg', 'bg/bg_suite.jpg', 'bg/bg_gold.jpg', 'bg/bg_dark.jpg'],
      atlaslar: ['semboller', 'sembol-parca', 'maskot', 'top', 'efekt', 'glif', 'sahne', 'logo'] });
    ilerleme(0.5);
    const oku = async yol => { const r = await fetch(yol); if (!r.ok) throw new Error('not found: ' + yol); return r.json(); };
    const [sem, mk, tp, tb, yer] = await Promise.all([Promise.all(SEMBOLLER.map(id => oku('anim/semboller/' + id + '.json'))), oku('anim/maskot.json'), oku('anim/maskot_top.json'), oku('anim/maskot_tabela.json'), oku('anim/yerlesim.json')]);
    SEMBOLLER.forEach((id, i) => { tanimlar[id] = sem[i]; S.Sembol.tanimla(id, sem[i]); });
    YER = yer;
    ilerleme(0.75);
    S.Efekt.dokuKoy('para', S.doku.al('coin')); S.Efekt.dokuKoy('paraKenar', S.doku.al('coin_tilt'));
    arkaKur(); kompKur(); tahtaKur(); topKur(tp); tabelaKur(tb); maskotKur(mk); logoKur(); bostaSira();
    S.dinle('fit', diz); diz();
    if (o.host && o.host.addEventListener) o.host.addEventListener('pointerdown', dokunus);
    S.test.kaydet('oyun', () => ({ bonus: durum.bonus, palet: durum.palet, turbo: durum.turbo, mesgul: durum.mesgul, sayac: SO.sayac, maskot: maskot ? maskot.durum : null,
      top: top ? { boy: top.boy, count: top.count, cikartma: top.cikartmalar.length, rakam: top.dig ? top.dig.metin : null, durum: top.k.durum } : null,
      tabela: tabela ? tabela.sayi.metin : null, tabelaSayiyor: !!(tabela && tabela.hedef !== null), kutlama: !!kutlama, baslik: logo ? logo.baslikAd || null : null, ucus: kutlama && kutlama.ucus ? +kutlama.ucus.h.toFixed(1) : 0, kutu: kutu(), logo: logoKutu() }));
    ilerleme(1); SO.hazir = true;
  }

  // ---- background: the painted desert plate (re-graded per bonus), drifting cloud bands, a neon city on the horizon with
  // twinkling windows, stars and shooting stars, swaying desert plants, wind-blown sand and a tumbleweed now and then.
  // v1.3.0 (29 Nov, "the background is too static" on Mimic Overbite): BIG, SLOW, READABLE motion instead of small flicker:
  // casino searchlights sweep the sky from the city (and one from beyond the mesas), the layers drift wider (parallax), and
  // something crosses the scene every 5-9 s (a big tumbleweed, a trio of bats, a shooting star); window/star twinkle and the
  // sand haze were slowed down and faded
  function arkaKur() {
    const PX = root.PIXI, K = S.katman.arka, Ef = S.Efekt;
    arka = { kap: new PX.Container(), uzak: new PX.Container(), bulut: new PX.Container(), sehir: new PX.Container(), on: new PX.Container(), flas: new PX.Graphics() };
    arka.bg = new PX.Sprite(S.doku.al('bg')); arka.bgAlt = new PX.Sprite(S.doku.al('bg'));
    arka.uzak.addChild(arka.bg, arka.bgAlt);
    arka.huzme = new PX.Container();                                                   // v1.3.0: searchlights (behind the clouds and the skyline)
    arka.kap.addChild(arka.uzak, arka.huzme, arka.bulut, arka.sehir, arka.on, arka.flas); K.addChild(arka.kap);
    const hd = [huzmeDoku(0.05), huzmeDoku(0.3)];
    // [u on the skyline (or, negative, x as a share of the visible width: a casino beyond the mesas), centre angle, swing (rad),
    // period (s), phase, tint, strength]. They sweep the sky the board leaves visible: left of the billboard and right of it.
    arka.huzmeler = [[0.3, -0.3, 0.26, 11.0, 0.0, 0xfff1c8, 1], [0.7, -0.04, 0.3, 13.6, 2.2, 0xff9ad8, 0.9], [-0.8, 0.06, 0.3, 9.4, 4.1, 0xa8ecff, 0.85], [-0.95, -0.24, 0.26, 15.2, 1.3, 0xffe2a0, 0.8]]
      .map(([u, c, a, p, f, renk, g]) => { const s = new PX.Sprite(hd[u < 0 ? 1 : 0]); s.anchor.set(0.5, 1); s.blendMode = 'add'; s.tint = renk; s.__h = { u, c, a, p, f, g }; arka.huzme.addChild(s); return s; });
    // two cloud bands, different speeds (6 and 10 px/s), ambient clock
    const bt = S.doku.al('cloud');
    arka.bulutlar = [0.55, 0.38, 0.3, 0.5].map((a, i) => { const t = new PX.TilingSprite({ texture: bt, width: 2600, height: bt.height }); t.alpha = a; t.tileScale.set([0.85, 0.6, 0.5, 0.45][i]); t.__hiz = [6, 10, 4, 13][i]; t.__v = [0.1, 0.26, -0.02, 0.5][i]; arka.bulut.addChild(t); return t; });   // v1.1.0: a 4th low band over the horizon glow
    // the city: painted skyline on the horizon + window lights that blink on their own cycles
    arka.skyline = new PX.Sprite(S.doku.al('skyline')); arka.skyline.anchor.set(0, 1); arka.sehir.addChild(arka.skyline);
    const yum = Ef.doku('yumusak'), yil = Ef.doku('yildiz');
    arka.isiklar = PENCERE.map(([u, v, renk], i) => { const s = new PX.Sprite(yum); s.anchor.set(0.5); s.blendMode = 'add'; s.tint = renk;
      s.__u = u; s.__v = v; s.__p = 2.2 + (i * 0.53) % 3.6; s.__f = i * 1.7; arka.sehir.addChild(s); return s; });   // v1.3.0: slow (was 0.6-2.4 s: a twinkle)
    // highway traffic on the painted road (bg plate, right): headlights come in on the left lane, tail lights drive away on the right
    arka.yol = new PX.Container(); arka.uzak.addChildAt(arka.yol, 2);
    arka.araclar = Array.from({ length: 5 }, (_, i) => { const gel = i % 2 === 0, a = { gel, p: 6 + (i * 1.9) % 4, f: i * 0.37, isik: [] };
      for (let j = 0; j < 2; j++) { const s = new PX.Sprite(yum); s.anchor.set(0.5); s.blendMode = 'add'; s.tint = gel ? 0xfff2c8 : 0xff3a2e; arka.yol.addChild(s); a.isik.push(s); }
      return a; });
    arka.yildizlar = Array.from({ length: 56 }, (_, i) => { const s = new PX.Sprite(yil); s.anchor.set(0.5); s.blendMode = 'add'; s.tint = 0xfff6dc;
      s.__u = (i * 0.618) % 1; s.__v = ((i * 0.377) % 1) * 0.5; s.__p = 2.6 + (i % 5) * 0.8; s.__f = i * 0.9; arka.uzak.addChild(s); return s; });
    // foreground plants (in front of the plate, behind the billboard), swaying from their base (background only: allowed)
    arka.bitki = ['saguaro', 'barrel', 'shrub', 'shrub', 'rock'].map((k, i) => { const s = new PX.Sprite(S.doku.al(k)); s.anchor.set(0.5, 1); arka.on.addChild(s);
      if (k !== 'rock') Ef.ortam.salinan(s, { genlik: k === 'saguaro' ? 1.2 : 3, periyot: 3.2 + i * 0.7, faz: i * 0.4 }); return s; });
    arka.paralaks = Ef.ortam.paralaks([{ view: arka.uzak, derinlik: 0.45 }, { view: arka.huzme, derinlik: 0.7 }, { view: arka.bulut, derinlik: 0.6 }, { view: arka.sehir, derinlik: 0.7 }, { view: arka.on, derinlik: 1 }], { genlik: [50, 10], periyot: 18 });   // v1.3.0: wider (was 36 px)
    arka.sayac = S.every((dt, t) => arkaYasa(t / 1000), { ambient: true });
    // v1.3.0: something crosses every 5-9 s (the wait starts when the last one has left), the tumbleweed most often
    arka.yasam = Ef.ortam.yasam({ aralik: [5, 9], ilk: 2.5, olaylar: [
      { agirlik: 3, yap: () => yuvarlakCali() },
      { agirlik: 1, yap: () => kayanYildiz() },
      { agirlik: 2, yap: () => yarasalar() },
    ] });
  }
  // a searchlight beam: bright and narrow at its foot, wide and faint at its far end, soft edges (canvas texture, made once)
  function huzmeDoku(dip) {
    const W = 96, H = 512, c = root.document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), im = g.createImageData(W, H);
    for (let y = 0; y < H; y++) {
      const v = y / (H - 1), w = 0.1 + 0.9 * (1 - v), boy = (0.3 + 0.7 * Math.pow(v, 1.2)) * Math.min(1, (1 - v) / dip) * Math.min(1, v / 0.06);   // v: 0 top .. 1 foot; dip = the faded foot
      for (let x = 0; x < W; x++) { const u = (x / (W - 1) - 0.5) * 2 / w, a = Math.max(0, 1 - u * u) ** 1.6 * boy; const i = (y * W + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * a); }
    }
    g.putImageData(im, 0, 0); return root.PIXI.Texture.from(c);
  }
  // beams in place: feet on the skyline (behind it), the far one rises from behind the mesas at the right; long enough to
  // reach the top of the visible area at any angle of the swing
  function huzmeCiz(hy, sw, sh) {
    const g = S.yerlesim.gorunen, L = (hy - g.y) * 1.35;
    for (const s of arka.huzmeler) { const h = s.__h, uzak = h.u < 0;
      s.position.set(uzak ? g.x + g.w * -h.u : arka.skyline.x + h.u * sw, uzak ? hy + 4 : hy + 6 - sh * 0.35);
      s.scale.set(L * 0.3 / s.texture.width, L / s.texture.height); }
  }
  function arkaYasa(t) {
    for (const b of arka.bulutlar) b.tilePosition.x = -t * b.__hiz;
    // searchlights: a slow sweep each (9-15 s periods, never in step), brighter at night
    const hg = { night: 0.6, roll: 0.5, suite: 0.5, mile: 0.25 }[durum.palet] || 0.42;
    for (const s of arka.huzmeler) { const h = s.__h; s.rotation = h.c + h.a * Math.sin(t * 2 * Math.PI / h.p + h.f); s.alpha = hg * h.g * (0.8 + 0.2 * Math.sin(t * 0.7 + h.f)); }
    for (const s of arka.isiklar) { const k = 0.5 + 0.5 * Math.sin((t + s.__f) * 2 * Math.PI / s.__p); s.alpha = (durum.palet === 'night' ? 0.55 : 0.35) + 0.6 * k * k; }
    for (const s of arka.yildizlar) { const k = 0.5 + 0.5 * Math.sin((t + s.__f) * 2 * Math.PI / s.__p); s.alpha = (durum.palet === 'night' || durum.palet === 'roll' ? 0.9 : 0.45) * k; s.scale.set(s.__o * (0.7 + 0.5 * k)); }
    if (arka.bgT) trafik(t);
    if (ampul) ampulYasa(t);
    if (komp && komp.parlak) { const u = (t % 7) / 7; komp.parlak.position.set(GRID.x - 120 + (GRID.w + 240) * u, GRID.y + GRID.h / 2); const v = (t % 2.6) / 2.6; komp.isilti.position.set(330 + 620 * v, BEAM_Y); komp.isilti.alpha = 0.55 * Math.sin(Math.PI * v); }
    if (komp && komp.lamba) for (const l of komp.lamba) l.alpha = 0.32 + 0.22 * Math.sin((t + l.__f) * 2.1);
    if (komp && komp.kelebek && YER) { const T = YER.tabela; for (const m of komp.kelebek) { const u = t * 0.9 + m.__f; m.position.set(T.x - 10 + m.__r * 1.6 * Math.sin(u * 1.3), T.y - 6 + m.__r * 0.8 * Math.sin(u * 2.1 + 0.7)); m.alpha = 0.6 + 0.25 * Math.sin(u * 2.2); } }
    if (logo) { const k = 1 + 0.015 * Math.sin(t * 2 * Math.PI / 4); logo.spr.scale.set(logo.olcek * k, logo.olcek / k);
      if (logo.baslik.visible) { const bk = logo.w / logo.baslik.texture.width * (logo.pop || 1); logo.baslik.scale.set(bk * k, bk / k); } }
    if (kutlama && kutlama.ucus) { const h = kutlama.ucus.h * (0.8 + 0.2 * Math.sin(t * 2 * Math.PI / 1.1)); maskot.view.y = kutlama.ucus.my - h; top.k.view.y = kutlama.ucus.ty - h; }
  }
  // the painted road in bg-plate units (u, v of the 1536x864 plate): centre line and half width, far (horizon) to near
  const YOL = [[0.775, 0.835, 0.008], [0.80, 0.82, 0.02], [0.83, 0.81, 0.045], [0.86, 0.82, 0.08], [0.90, 0.845, 0.145], [0.95, 0.84, 0.21], [1.02, 0.83, 0.30]];
  function yolNokta(v) {
    let i = 0; while (i < YOL.length - 2 && v > YOL[i + 1][0]) i++;
    const a = YOL[i], b = YOL[i + 1], k = Math.max(0, Math.min(1, (v - a[0]) / (b[0] - a[0])));
    return { c: a[1] + (b[1] - a[1]) * k, hw: a[2] + (b[2] - a[2]) * k };
  }
  function trafik(t) {
    const T = arka.bgT, gece = durum.palet === 'night' || durum.palet === 'roll';
    for (const a of arka.araclar) {
      const u = ((t / a.p + a.f) % 1 + 1) % 1, v = a.gel ? 0.775 + 0.245 * u * u : 0.775 + 0.245 * (1 - u) * (1 - u), y = yolNokta(v);
      const serit = y.c + (a.gel ? -0.5 : 0.5) * y.hw, ara = 0.16 * y.hw, cap = Math.max(4, 0.14 * y.hw * T.W * T.s) * 2.2;   // glow diameter in px (soft sprite: x2.2)
      const sis = Math.min(1, (v - 0.775) / 0.03);                      // lights fade in at the horizon
      a.isik.forEach((s, j) => { s.position.set(T.x + (serit + (j ? ara : -ara)) * T.W * T.s, T.y + v * T.H * T.s); s.scale.set(cap / s.texture.width); s.alpha = sis * (gece ? 0.95 : 0.75); });
    }
  }
  // v1.3.0: bigger, a little faster, a puff of sand on every bounce, rolling the way it travels (alternating sides)
  let caliYon = 1;
  function yuvarlakCali() {
    const PX = root.PIXI, g = S.yerlesim.gorunen, s = new PX.Sprite(S.doku.al('tumbleweed')); s.anchor.set(0.5); const k = Math.min(g.w, g.h) / 720 * 0.62; s.scale.set(k);
    arka.on.addChild(s); const y0 = g.y + g.h - 30 * k * 2, w = g.w + 360, yon = caliYon; caliYon = -caliYon; let sek = 0;
    const r = s.texture.width * k / 2, ziplama = 6;
    return S.tween(7.5, (e, u) => { if (s.destroyed) return; const x = yon > 0 ? g.x - 150 + w * u : g.x + g.w + 150 - w * u;
      s.x = x; s.y = y0 - Math.abs(Math.sin(u * Math.PI * ziplama)) * 70 * k; s.rotation = yon * (w * u) / r;
      const n = Math.floor(u * ziplama); if (n > sek) { sek = n; kumPufu(s.x, s.y + s.texture.height * k / 2, k); } }, S.ease.lin, { ambient: true }).then(() => s.destroy());
  }
  // a sand puff where the tumbleweed lands: two soft sprites of the background layer that swell and fade on the ambient clock
  // (not the particle pool: the pool is for the round; checks 'temizlik' expects it empty between rounds)
  function kumPufu(x, y, k) {
    const PX = root.PIXI;
    for (const yon of [-1, 1]) { const p = new PX.Sprite(S.Efekt.doku('duman') || S.Efekt.doku('yumusak')); p.anchor.set(0.5, 0.7); p.tint = 0xe8b27a; arka.on.addChild(p);
      S.tween(0.7, (e, u) => { if (p.destroyed) return; p.position.set(x + yon * 40 * k * u, y - 10 * k * u); p.scale.set((0.3 + 0.5 * u) * k); p.alpha = 0.55 * (1 - u); }, S.ease.out, { ambient: true }).then(() => p.destroy()); }
  }
  // three bats cross the sky together (a loose V), alternating direction
  let yarasaYon = 1;
  function yarasalar() {
    const g = S.yerlesim.gorunen, yon = yarasaYon, K = S.katman.arka; yarasaYon = -yarasaYon;
    return Promise.all([0, 1, 2].map(i => S.wait(i * 0.32).then(() => S.Efekt.ortam.ucus('yarasa', { from: { x: yon > 0 ? g.x - 80 : g.x + g.w + 80, y: g.y + g.h * (0.2 + 0.05 * i) }, to: { x: yon > 0 ? g.x + g.w + 80 : g.x - 80, y: g.y + g.h * (0.08 + 0.05 * i) },
      sure: 6.5 - i * 0.4, olcek: 0.62 - i * 0.1, dalga: [18 + i * 6, 0.9 + i * 0.2], renk: 0x2a1530, katman: K }))));
  }
  function kayanYildiz() {
    const PX = root.PIXI, g = S.yerlesim.gorunen, s = new PX.Sprite(S.Efekt.doku('kivilcim')); s.anchor.set(0.5); s.blendMode = 'add'; s.tint = 0xfff6dc;
    arka.uzak.addChild(s); const x0 = g.x + g.w * (0.2 + 0.5 * Math.random()), y0 = g.y + g.h * 0.06;
    s.rotation = Math.atan2(80, -260); s.scale.set(1.6, 0.5);
    return S.tween(0.9, (e, u) => { if (s.destroyed) return; s.x = x0 - 260 * u; s.y = y0 + 80 * u; s.alpha = Math.sin(Math.PI * u); }, S.ease.lin, { ambient: true }).then(() => s.destroy());
  }
  // the plate covers the visible area; in portrait its horizon sits on the billboard's top beam and a mirrored copy carries
  // the sand on below it (no flat fill)
  function arkaCiz() {
    const g = S.yerlesim.gorunen, bt = arka.bg.texture, W = bt.width, H = bt.height, hz = 0.705, port = S.yerlesim.layout === 'port';
    let k, x0, y0;
    if (port && komp) { const beam = komp.y + BEAM_Y * komp.scale.y; k = Math.max(g.w / W, (beam - g.y) / (hz * H)); y0 = beam - hz * H * k; }
    else { k = Math.max(g.w / W, g.h / H); y0 = g.y + (g.h - H * k) * 0.7; }
    x0 = g.x + (g.w - W * k) / 2;
    const pay = 34 * k, B = 1.06;                                      // room for the parallax drift (v1.3.0: 50 px at depth 1, the plate x0.45)
    arka.bg.scale.set(k * B); arka.bg.position.set(x0 - pay, y0 - pay * 0.4);
    arka.bgAlt.scale.set(k * B, -k * B); arka.bgAlt.position.set(x0 - pay, y0 - pay * 0.4 + 2 * H * k * B - 1);
    arka.bgAlt.visible = y0 + H * k < g.y + g.h;
    arka.bgT = { x: x0 - pay, y: y0 - pay * 0.4, s: k * B, W, H };
    const hy = y0 + hz * H * k;                                         // horizon in design px
    for (const b of arka.bulutlar) { b.position.set(g.x - 200, Math.max(g.y - 10, y0 + H * k * b.__v)); b.height = b.texture.height * b.tileScale.y; }
    const sk = Math.min(1.4, g.w / 1280 * (port ? 1.1 : 0.62)) * (durum.palet === 'night' ? 1.35 : 1);
    arka.skyline.scale.set(sk); arka.skyline.position.set(g.x + g.w * (port ? 0.0 : 0.02), hy + 6);
    const sw = arka.skyline.texture.width * sk, sh = arka.skyline.texture.height * sk;
    for (const s of arka.isiklar) { s.scale.set(0.16 * sk); s.position.set(arka.skyline.x + s.__u * sw, hy + 6 - sh * s.__v); }
    huzmeCiz(hy, sw, sh);
    for (const s of arka.yildizlar) { s.__o = 0.22 * Math.max(0.6, k); s.position.set(g.x + s.__u * g.w, y0 + H * k * s.__v); }
    const z = Math.min(g.w, g.h) / 720, alt = g.y + g.h + 8;
    const yerler = port ? [[0.1, 0.62], [0.9, 0.42], [0.8, 0.5], [0.22, 0.4], [0.62, 0.5]] : [[0.06, 0.6], [0.93, 0.55], [0.86, 0.62], [0.17, 0.5], [0.96, 0.55]];
    arka.bitki.forEach((s, i) => { s.scale.set(yerler[i][1] * z); s.position.set(g.x + g.w * yerler[i][0], alt); });
    arka.flas.clear().rect(g.x - 50, g.y - 50, g.w + 100, (hy - g.y) + 60).fill({ color: 0xffffff }); arka.flas.alpha = 0;
    if (arka.kum) arka.kum.yokEt();
    arka.kum = S.Efekt.ortam.sis({ y: hy - 30, yukseklik: Math.max(160, (g.y + g.h - hy) * 1.1), hiz: 12, alfa: 0.1, renk: 0xf2b27a, katman: arka.on });   // v1.3.0: slower, fainter
  }
  function paletKur(p) {
    durum.palet = p; arka.bg.texture = arka.bgAlt.texture = S.doku.al(PALET[p] || 'bg'); arkaCiz();
    if (top) top.k.boya('body', { tex: S.doku.al(p === 'mile' ? 'ball_gold' : 'ball') });   // the kit's resting-look API (was a direct texture write)
    if (komp) { komp.hali.visible = p === 'suite'; komp.tas.visible = p === 'mile'; }
  }

  // ---- the composition: flat board panel, the board, the painted billboard frame, bulb chase, beetle, ball and sign
  function kompKur() {
    const PX = root.PIXI; komp = new PX.Container(); komp.label = 'komp'; S.katman.tahta.addChild(komp);
    const panel = new PX.Graphics().rect(GRID.x - 6, GRID.y - 2, GRID.w + 12, GRID.h + 10).fill(0x140b2a);
    // thin column separators (TASARIM 3.1: hair-thin lines only)
    for (let c = 1; c < COLS; c++) panel.rect(GRID.x + c * CELL - 0.75, GRID.y, 1.5, GRID.h).fill({ color: 0x2a1c4a, alpha: 0.9 });
    komp.panel = panel; komp.addChild(panel);
    komp.tahtaKap = new PX.Container(); komp.addChild(komp.tahtaKap);
    const f = new PX.Sprite(S.doku.al('cerceve')); f.position.set(FRAME.x, FRAME.y); f.width = FRAME.w; f.height = FRAME.h; komp.cerceve = f; komp.addChild(f);
    // bulb glow over the painted bulbs of both posts: a chase, slow at rest, fast during a chain
    const PXg = S.Efekt.doku('yumusak'); ampul = { hiz: 0.6, list: [] };
    for (const x of BULB.xs) for (let i = 0; i < BULB.n; i++) { const s = new PX.Sprite(PXg); s.anchor.set(0.5); s.blendMode = 'add'; s.tint = 0xffd36a; s.scale.set(0.18); s.position.set(x, BULB.y0 + i * BULB.dy); s.__i = x < 640 ? i : BULB.n - 1 - i; komp.addChild(s); ampul.list.push(s); }
    for (let i = 0; i < BULB.top.n; i++) { const s = new PX.Sprite(PXg); s.anchor.set(0.5); s.blendMode = 'add'; s.tint = 0xffd36a; s.scale.set(0.16); s.position.set(BULB.top.x0 + i * BULB.top.dx, BULB.top.y); s.__i = (i * 0.5) % BULB.n; komp.addChild(s); ampul.list.push(s); }
    // beam props for the bonuses: the red carpet (High Roller Suite) and the gold milestone (Golden Mile)
    komp.hali = new PX.Sprite(S.doku.al('carpet')); komp.hali.anchor.set(0.5, 1); komp.hali.position.set(470, ROAD_Y + 6); komp.hali.scale.set(0.36, 0.18); komp.hali.visible = false; komp.addChild(komp.hali);
    komp.tas = new PX.Sprite(S.doku.al('milestone')); komp.tas.anchor.set(0.5, 1); komp.tas.position.set(392, ROAD_Y + 4); komp.tas.scale.set(0.2); komp.tas.visible = false; komp.addChild(komp.tas);
    // the lit billboard: a faint sheen crosses the board panel, a glint runs along the top beam (ambient, never sped up)
    const bant = S.Efekt.doku('bant') || S.Efekt.doku('yumusak');
    komp.parlak = new PX.Sprite(bant); komp.parlak.anchor.set(0.5); komp.parlak.blendMode = 'add'; komp.parlak.tint = 0xb98cff; komp.parlak.alpha = 0.15;
    komp.parlak.width = 200; komp.parlak.height = GRID.h * 1.5; komp.parlak.rotation = 0.35;
    const pm = new PX.Graphics().rect(GRID.x, GRID.y, GRID.w, GRID.h).fill(0xffffff); komp.addChild(pm); komp.parlak.mask = pm; komp.tahtaKap.addChildAt(komp.parlak, 0);
    komp.isilti = new PX.Sprite(S.Efekt.doku('yumusak')); komp.isilti.anchor.set(0.5); komp.isilti.blendMode = 'add'; komp.isilti.tint = 0xffe08a; komp.isilti.scale.set(1.1, 0.22); komp.isilti.alpha = 0.6; komp.addChild(komp.isilti);
    // the three spot lamps under the billboard breathe (their light falls on the sand in front)
    komp.lamba = [481, 632, 781].map((x, i) => { const l = new PX.Sprite(S.Efekt.doku('yumusak')); l.anchor.set(0.5, 0.2); l.blendMode = 'add'; l.tint = 0xffd9a0; l.scale.set(0.9, 1.3); l.position.set(x, 640); l.__f = i * 0.9; komp.addChildAt(l, 0); return l; });
    kiris = new PX.Graphics(); komp.addChild(kiris);
    komp.kelebek = [0, 1, 2].map(i => { const m = new PX.Sprite(S.Efekt.doku('yumusak')); m.anchor.set(0.5); m.blendMode = 'add'; m.tint = 0xffe2a0; m.scale.set(0.07); m.__f = i * 2.1; m.__r = 26 + i * 9; komp.addChild(m); return m; });
    komp.sahneKap = new PX.Container(); komp.addChild(komp.sahneKap);              // sign, ball, beetle (in this order)
  }
  function ampulYasa(t) {
    const v = ampul.hiz * (durum.palet === 'suite' ? 2.2 : 1);
    for (const s of ampul.list) { const u = ((s.__i / BULB.n - t * v * 0.25) % 1 + 1) % 1, k = Math.max(0, 1 - Math.abs(u - 0.5) * 6); s.alpha = 0.18 + 0.7 * k; }
  }

  // ---- the board: Sahne.Tahta (drop presentation) with the real symbol actors; idle life is the stage's queue (one
  // random symbol every 0.3 s plays its idle once: TASARIM 6a, a board that loops all 30 at once "boils")
  function sembolYap(id) {
    if (id === '_') return bosAktor();
    const a = S.Sembol.olustur(id); a.__id = id; a.on('fx', ev => sembolFx(a, ev)); return a;
  }
  function bosAktor() { const v = new root.PIXI.Container(); return { view: v, __id: '_', boyut() {}, oyna: () => Promise.resolve(false), dur() {}, sifirla() {}, yokEt() { v.destroy(); }, klipVar: () => false }; }
  function tahtaKur() {
    tahta = S.Tahta.olustur({ cols: COLS, rows: ROWS, cell: [CELL, CELL], gap: 0, mod: 'dusme', sembolYap, bosta: false, havuz: 14,
      karartRenk: 0x55556a, maskePay: 2,
      etiketYap: (metin, k) => { const n = S.Efekt.sayi(GLIF, { yukseklik: Math.round(k.ch * 0.28) }); n.kur(metin); return n.view; } });
    tahta.view.position.set(GRID.x + GRID.w / 2, GRID.y + GRID.h / 2); komp.tahtaKap.addChild(tahta.view);
    tahta.koy(ilkTahta());
  }
  const ilkTahta = () => { const b = E.playRound('base', 77841).events[0].board; return tahtaCoz(b); };
  function bostaSira() {
    let son = 0, sira = [];
    S.every((dt, t) => {
      if (!tahta || durum.mesgul || tahta.mesgul || t - son < 130) return; son = t;
      if (!sira.length) { sira = Array.from({ length: COLS * ROWS }, (_, i) => i); for (let i = sira.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [sira[i], sira[j]] = [sira[j], sira[i]]; } }
      const n = sira.pop(), c = Math.floor(n / ROWS), r = n % ROWS, a = tahta.aktor(c, r);   // v1.1.0: every cell in turn (shuffled), none twice in a row
      if (a && a.klipVar && a.klipVar('idle') && !a.klip) { a.oyna('idle'); SO.sayac.bosta++; }
    }, { ambient: true });
  }

  // ---- symbol clip hooks: sounds once per cluster / column, particles at the clip's own frame, the flight to the ball
  function sembolFx(a, ev) {
    const d = ev.data || {};
    if (ev.name === 'ucus') { ucusBaslat(a); return; }
    if (ev.name === 'ses') { sembolSes(a, d.ad); return; }
    const p = efekteGore(a.view, a.nokta(d.part || '$root', d.x || 0, d.y || 0) || { x: 0, y: 0 }), k = olcek(), L = S.katman.efekt;
    if (st && st.gec) return;
    switch (ev.name) {
      case 'kivilcim': S.Efekt.patlat('kivilcim', p.x, p.y, { adet: d.adet || 6, katman: L, renk: [0xffffff, IZ[a.__id] || 0xffe08a], olcek: [0.3 * k, 0.6 * k] }); break;
      case 'toz': S.Efekt.patlat('toz', p.x, p.y, { adet: d.adet || 5, katman: L, renk: 0xe8b27a, olcek: [0.25 * k, 0.5 * k] }); break;
      case 'halka': S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 60 * k, renk: IZ[a.__id] || 0xffffff, sure: 0.4, katman: L }); break;
      case 'sarsinti': S.Efekt.sarsinti(d.amp || 1.5, 0.2, { eksen: d.eksen || 'y' }); break;
      case 'damla': S.Efekt.patlat('kivilcim', p.x, p.y, { adet: d.adet || 4, doku: 'drop', yon: -90, yayilim: 70, yercekimi: 900, katman: L, olcek: [0.2 * k, 0.32 * k], harman: 'normal', renk: 0xffffff }); break;
      case 'banknot': S.Efekt.patlat('tema', p.x, p.y, { adet: d.adet || 3, doku: 'note', yon: -90, yayilim: 60, katman: L, olcek: [0.25 * k, 0.35 * k] }); break;
      case 'para': if (d.adet) S.Efekt.patlat('para', p.x, p.y, { adet: d.adet, katman: L, yon: -90, yayilim: 70, olcek: [0.16 * k, 0.28 * k] }); break;   // v1.3.0: cell-sized coins (the kit's default coin covered the board)
    }
  }
  function aktorHucre(a) { for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (tahta.aktor(c, r) === a) return [c, r]; return null; }
  function sembolSes(a, ad) {
    if (!st || st.gec || !ad) return;
    if (ad === 'land_high') { const h = aktorHucre(a); if (!h || st.landKolon.has(h[0])) return; st.landKolon.add(h[0]); cal('land_high', { vol: 0.8 }); return; }
    if (ad === 'scatter_land') { if (st.faz !== 'reveal' || st.sacilan.has(a)) return; st.sacilan.add(a); const n = st.sacilan.size; cal('scatter_land_' + Math.min(n, 3), n > 3 ? { semis: (n - 3) * 2 } : {}); maskotAnten(); return; }
    if (ad === 'bonus_trigger') { if (st.tetikSes) return; st.tetikSes = true; cal('bonus_trigger'); return; }
    const k = st.kumeSes && st.kumeSes.get(a); if (!k || k.calan.has(ad)) return; k.calan.add(ad);
    if (ad === 'win_low') { const n = k.n; cal(n >= 13 ? 'win_low_3' : n >= 8 ? 'win_low_2' : 'win_low_1', { tier: n >= 13 ? 2 : n >= 8 ? 1 : 0 }); }
    else if (ad === 'win_wild') cal('win_wild', { vol: 0.8, delay: 0.12 });
    else cal(ad, { tier: ad === 'win_scarab' ? 2 : k.n >= 13 ? 2 : 1 });
  }
  function maskotAnten() { if (maskot && maskot.durt) { try { maskot.durt('antL', 30); maskot.durt('antR', -30); } catch (e) {} } }

  // =====================================================================================================================
  // 4. the ball: definition maskot_top.json, sized by the stage (cap_px), stickers on its body, digits and ring on its plate
  // =====================================================================================================================
  function topYer(boy) { const T = YER.top, d = T.cap_px[boy - 1]; return { x: T.sol_x + d / 2, y: T.taban_y + ASAGI - d / 2, d }; }
  function topKur(def) {
    const PX = root.PIXI, k = S.Kukla.olustur(def, {});
    top = { k, boy: 1, count: 0, dx: 0, cikartmalar: [], dig: null, halka: null };
    k.on('fx', ev => topFx(ev));
    const v = new PX.Container(); v.addChild(k.view); top.v = v; komp.sahneKap.addChild(v);
    topBoyAyarla(1);
    // the plate: painted digits (glyph atlas) and the 8-slice ring gauge, children of the plate part (it never turns)
    const plate = k.parca('plate'), pw = plate.texture.width;
    top.halka = new PX.Graphics(); plate.addChild(top.halka); top.pw = pw;
    top.dig = S.Efekt.sayi(GLIF, { yukseklik: pw * 0.34, bicim: v => 'x' + Math.round(v) }); top.dig.view.position.set(0, pw * 0.02); plate.addChild(top.dig.view);
    top.dig.kur(1); halkaCiz();
  }
  function topBoyAyarla(boy) {
    top.boy = Math.max(1, Math.min(12, boy)); const p = topYer(top.boy);
    top.k.boyut(300 * p.d / 280, 300 * p.d / 280); top.k.view.position.set(p.x + top.dx, p.y);
    if (top.dig) top.dig.kur(YER.top.carpan[top.boy - 1]);
  }
  // the ring: real progress of the stuck symbols to the next size (EVENTS.md); Golden Mile grows per step, the ring stays empty
  function halkaCiz() {
    const g = top.halka, R = top.pw * 0.56, w = top.pw * 0.075; if (!g) return;
    const T = E.T.steps; let k = 0; for (let i = 0; i < T.length; i++) if (top.count >= T[i]) k = i;
    const ilerleme = st && st.bonus === 'mile' ? 0 : top.boy >= 12 ? 1 : k + 1 < T.length ? (top.count - T[k]) / (T[k + 1] - T[k]) : 1;
    const dolu = Math.floor(Math.max(0, Math.min(1, ilerleme)) * 8 + 1e-9);
    g.clear();
    for (let i = 0; i < 8; i++) {
      const a0 = -Math.PI / 2 + i * Math.PI / 4 + 0.09, a1 = a0 + Math.PI / 4 - 0.18;
      g.moveTo(R * Math.cos(a0), R * Math.sin(a0)).arc(0, 0, R, a0, a1).stroke({ width: w + 5, color: 0x1a1208, cap: 'round' });
      g.moveTo(R * Math.cos(a0), R * Math.sin(a0)).arc(0, 0, R, a0, a1).stroke({ width: w, color: i < dolu ? 0xffc21a : 0x4a3a5a, cap: 'round' });
    }
    top.dolu = dolu;
  }
  function cikartmaEkle(id, global) {
    const PX = root.PIXI, body = top.k.parca('body'), bw = body.texture.width, s = new PX.Sprite(S.doku.al('sym_' + id));
    s.anchor.set(0.5); s.scale.set(0.32 * bw / s.texture.width);
    let p = body.toLocal(global); const R = 0.72 * bw / 2, L = Math.hypot(p.x, p.y) || 1; if (L > R) p = { x: p.x / L * R, y: p.y / L * R };
    s.position.set(p.x, p.y); s.rotation = (Math.random() * 50 - 25) * Math.PI / 180; body.addChild(s);
    top.cikartmalar.push(s); SO.sayac.cikartma++;
    if (top.cikartmalar.length > YER.top.cikartma.en_cok) { const eski = top.cikartmalar.shift(); S.tween(0.3, e => { if (!eski.destroyed) eski.alpha = 1 - e; }).then(() => eski.destroy()); }
  }
  function cikartmaTemizle(yavas) {
    const list = top.cikartmalar; top.cikartmalar = [];
    if (!yavas) { for (const s of list) s.destroy(); return; }
    S.tween(0.3, e => { for (const s of list) if (!s.destroyed) s.alpha = 1 - e; }).then(() => { for (const s of list) if (!s.destroyed) s.destroy(); });
  }
  function topSifirla(boy, count) { cikartmaTemizle(false); top.count = count || 0; topBoyAyarla(boy); halkaCiz(); top.k.birak && top.k.birak(); }
  let topGitCoz = null;
  function topFx(ev) {
    const d = ev.data || {}, k = olcek();
    switch (ev.name) {
      case 'toz': { const p = kompGore({ x: top.k.view.x, y: YER.top.taban_y + ASAGI }); S.Efekt.patlat('toz', p.x, p.y, { adet: 6, renk: 0xe8b27a, olcek: [0.3 * k, 0.55 * k], katman: S.katman.efekt }); break; }
      case 'sarsinti': S.Efekt.sarsinti((d.amp || 3) * k, 0.25); if (top.boy >= 10) gokFlas(); break;
      case 'kiris_cizgi': kirisCizgi(0.55); break;
      case 'tabela_carp': tabela.k.tepki('carp'); cal('ball_hit', { tier: topTier() }); break;
      case 'para_cesmesi': { const p = efekteGore(top.k.view); S.Efekt.patlat('para', p.x, p.y, { adet: 14 + top.boy * 2, yon: -90, yayilim: 120, katman: S.katman.efekt, olcek: [0.22 * k, 0.4 * k] }); break; }
    }
  }
  const topTier = () => { const m = YER.top.carpan[top.boy - 1]; return m >= 250 ? 4 : m >= 35 ? 3 : m >= 8 ? 2 : 1; };
  function gokFlas() { arka.flas.alpha = 0.55; S.tween(0.12, e => { arka.flas.alpha = 0.55 * (1 - e); }); for (const s of arka.isiklar) s.alpha = 1; }
  // the yellow dashes of the beam run under the rolling ball
  function kirisCizgi(sure) {
    return S.tween(sure, (e, u) => { kiris.clear(); if (u >= 1) return; for (let x = 320; x < 960; x += 34) { const xx = x + (u * 140) % 34; kiris.rect(xx, BEAM_Y - 1.5, 16, 3).fill({ color: 0xffd23a, alpha: 0.9 * Math.sin(Math.PI * u) }); } }, S.ease.lin);
  }
  // roll the ball along the beam to x (its own 'don' loop at the matching speed; the plate never turns)
  async function topYuvarla(hedefDx, sure) {
    const bas = top.dx, d = topYer(top.boy).d, yol = Math.abs(hedefDx - bas), v = yol / sure, r = d / 2;
    top.k.tepki('don'); try { top.k.oyna('don', { loop: true, hiz: (v / r) / (2 * Math.PI / 0.6) * Math.sign(hedefDx - bas || 1) }); } catch (e) {}
    cal('ball_roll_' + (top.boy < 5 ? 's' : top.boy < 9 ? 'm' : 'l')); kirisCizgi(sure);
    await S.tween(sure, (e, u) => { top.dx = bas + (hedefDx - bas) * u; top.k.view.x = topYer(top.boy).x + top.dx; }, S.ease.inOut);
    top.k.birak && top.k.birak();
  }

  // ---- the sign: marquee with the spin's win in painted digits (child of the sign part: it squashes with the sign)
  function tabelaKur(def) {
    const T = YER.tabela, k = S.Kukla.olustur(def, {}); k.boyut(T.boyut[0], T.boyut[1]); k.view.position.set(T.x, T.y);
    komp.sahneKap.addChild(k.view);
    k.on('fx', ev => { if (ev.name === 'ampul_cak') for (const s of ampul.list) s.alpha = 1; else if (ev.name === 'para') { const p = kompGore({ x: T.x, y: T.y }); S.Efekt.patlat('para', p.x, p.y, { adet: 8, katman: S.katman.efekt, olcek: [0.2 * olcek(), 0.35 * olcek()] }); } });
    // v1.2.0 (owner 28 Nov): a running count shows the currency's own decimals; the final value keeps every decimal
    const sayi = S.Efekt.sayi(GLIF, { yukseklik: 30, bicim: v => SO.para(Math.round(v), !!(tabela && tabela.hedef !== null && v !== tabela.hedef)) });
    tabela = { k, sayi, bagli: false, hedef: null };
    sayi.view.position.set((T.panel[0] + T.panel[2]) / 2, (T.panel[1] + T.panel[3]) / 2); sayi.view.visible = false; komp.sahneKap.addChild(sayi.view);
  }
  // first use: move the digits under the sign part, keeping their place and size (the part's transform is live by then)
  function tabelaBagla() {
    if (tabela.bagli) return; const part = tabela.k.parca('sign'); if (!part) return;
    const T = YER.tabela, c = { x: (T.panel[0] + T.panel[2]) / 2, y: (T.panel[1] + T.panel[3]) / 2 };
    const a = part.toLocal(komp.toGlobal(c)), b = part.toLocal(komp.toGlobal({ x: c.x + 100, y: c.y }));
    const k = Math.hypot(b.x - a.x, b.y - a.y) / 100; if (!(k > 0) || !isFinite(k)) return;
    part.addChild(tabela.sayi.view); tabela.sayi.view.position.set(a.x, a.y); tabela.sayi.view.scale.set(k); tabela.k2 = k; tabela.bagli = true;
  }
  function tabelaYaz(v) {
    tabelaBagla(); const n = tabela.sayi; n.view.visible = v != null; if (v == null) return; n.kur(v); tabelaSigdir();
  }
  function tabelaSigdir() { const n = tabela.sayi, T = YER.tabela, en = (T.panel[2] - T.panel[0]) * 0.9, w = (n.genislik || 1); const k = Math.min(1, en / w) * (tabela.k2 || 1); n.view.scale.set(k); }

  // ---- the beetle: cut-out puppet standing on the beam, pushing the ball (game/anim/maskot.json)
  function maskotKur(def) {
    const M = YER.maskot; maskot = S.Kukla.olustur(def, {}); maskot.boyut(M.boyut[0], M.boyut[1]);
    maskot.view.position.set(M.x, M.y + ASAGI); komp.sahneKap.addChild(maskot.view);
    maskot.on('fx', ev => maskotFx(ev));
    try { maskot.view.eventMode = 'static'; maskot.view.cursor = 'pointer'; maskot.view.on('pointertap', () => { if (!durum.mesgul) mT('dokun'); }); } catch (e) {}
  }
  function dokunus(e) {
    if (!maskot || durum.mesgul || kutlama) return;
    if (e.target && e.target.closest && e.target.closest('[data-ui="bar"], .ui-sheet, .ui-moment, [data-ui="intro"], button, a, input')) return;
    const c = S.app.renderer.canvas || S.app.renderer.view, r = c.getBoundingClientRect(), b = maskotKutu(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (x < b.x || x > b.x + b.w || y < b.y || y > b.y + b.h) return;
    SO.sayac.dokun = (SO.sayac.dokun || 0) + 1; mT('dokun');            // the clip plays bug_tap itself
  }
  const sinif = () => YER.top.maskot_sinifi[Math.max(0, Math.min(11, top.boy - 1))];
  function mT(ad) { if (!maskot) return null; const tam = /_\d$/.test(ad) ? ad : ad + '_' + sinif(); return maskot.tepki(tam); }
  // rest: the idle of the ball's size class, or the bonus's own pose (held)
  function maskotDinlen() {
    if (!maskot) return;
    if (st && st.bonus && DURUS[st.bonus]) { mT(DURUS[st.bonus]); return; }
    if (sinif() > 0) mT('bosta'); else maskot.birak();
  }
  function maskotFx(ev) {
    const d = ev.data || {}, k = olcek(), L = S.katman.efekt;
    if (ev.name === 'top_git') { if (topGitCoz) { const c = topGitCoz; topGitCoz = null; c(); } return; }
    if (ev.name === 'top_geri') { top.k.tepki('geri'); return; }
    if (ev.name === 'top_patla') { if (top.k.durum !== 'patla') top.k.tepki('patla'); return; }
    if (ev.name === 'yeni_top') { yeniTop(); return; }
    if (st && st.gec) return;
    const p = efekteGore(maskot.view, maskot.nokta(d.part || '$root', d.x || 0, d.y || 0) || { x: 0, y: 0 });
    switch (ev.name) {
      case 'ayak': case 'adim': S.Efekt.patlat('toz', p.x, p.y, { adet: 2, renk: 0xe8b27a, olcek: [0.12 * k, 0.22 * k], katman: L }); break;
      case 'toz': case 'kanat': S.Efekt.patlat('toz', p.x, p.y, { adet: 6, renk: 0xe8b27a, olcek: [0.25 * k, 0.45 * k], katman: L }); break;
      case 'cakil': S.Efekt.patlat('tema', p.x, p.y, { adet: 3, doku: 'pebble', yon: -60, yayilim: 40, yercekimi: 900, olcek: [0.12 * k, 0.2 * k], katman: L }); break;
      case 'para': S.Efekt.patlat('para', p.x, p.y, { adet: 5, katman: L, olcek: [0.2 * k, 0.32 * k] }); break;
      case 'kutlama': case 'kivilcim': case 'tabanca': case 'alkis': case 'parmak': case 'yumruk':
        S.Efekt.patlat('isilti', p.x, p.y, { adet: ev.name === 'kutlama' ? 12 : 4, katman: L, olcek: [0.2 * k, 0.4 * k] }); break;
    }
  }
  // the beetle pulls a fresh x1 ball from behind its back (base game, after the payout)
  function yeniTop() { topSifirla(1, 0); top.dx = 0; topBoyAyarla(1); top.k.tepki('dogus'); if (yeniTopCoz) { const c = yeniTopCoz; yeniTopCoz = null; c(); } }
  let yeniTopCoz = null;

  // ---- logo (top-left in landscape, top centre in portrait) and the Steamroller board (High Roller Suite only)
  function logoKur() {
    const PX = root.PIXI, kap = new PX.Container(), spr = new PX.Sprite(S.doku.al('logo')); spr.anchor.set(0.5);
    const baslik = new PX.Sprite(S.doku.al('title_on_a_roll')); baslik.anchor.set(0.5); baslik.visible = false;
    kap.addChild(spr, baslik); S.katman.sahne.addChild(kap); logo = { kap, spr, baslik, olcek: 1 };
    const pk = new PX.Container(), lev = new PX.Sprite(S.doku.al('roadsign')); lev.anchor.set(0.5); pk.addChild(lev);
    const ikon = ['L1', 'L2', 'L3'].map((id, i) => { const s = new PX.Sprite(S.doku.al('sym_' + id)); s.anchor.set(0.5); s.scale.set(lev.texture.width * 0.22 / s.texture.width); s.position.set((i - 1) * lev.texture.width * 0.27, -lev.texture.height * 0.2); pk.addChild(s); return s; });
    const cizik = new PX.Graphics(); pk.addChild(cizik); pk.visible = false; S.katman.sahne.addChild(pk);
    pano = { kap: pk, lev, ikon, cizik, cizili: [] };
  }
  function panoCiz() {
    const g = pano.cizik, w = pano.lev.texture.width; g.clear();
    for (const i of pano.cizili) { const s = pano.ikon[i], h = w * 0.11; g.moveTo(s.x - h, s.y - h).lineTo(s.x + h, s.y + h).stroke({ width: w * 0.05, color: 0x1a1208, cap: 'round' }).moveTo(s.x - h, s.y - h).lineTo(s.x + h, s.y + h).stroke({ width: w * 0.028, color: 0xff3a2e, cap: 'round' }); s.tint = 0x6a6a7a; }
  }

  // =====================================================================================================================
  // 2. layout: the shell reports the free rectangle above the bar; the composition is fitted into it, bottom-aligned
  // =====================================================================================================================
  function diz() {
    const Y = S.yerlesim; if (!Y || !komp) return;
    let f = { x: Y.gorunen.x, y: Y.gorunen.y, w: Y.gorunen.w, h: Y.gorunen.h * 0.84 };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - Y.x) / Y.k, y: (bolge.free.y - Y.y) / Y.k, w: bolge.free.w / Y.k, h: bolge.free.h / Y.k };
    const port = Y.layout === 'port' || f.h > f.w * 1.15;
    const s = Math.min(f.w * (port ? 0.985 : 0.97) / FIT.w, f.h / FIT.h);
    komp.scale.set(s); komp.position.set(f.x + f.w / 2 - (FIT.x + FIT.w / 2) * s, f.y + f.h - (port ? 12 : 0) - (FIT.y + FIT.h) * s);   // portrait: a margin over the two-row bar
    // logo: landscape = the column left of the billboard (top), portrait = the space above the beetle
    const lt = logo.spr.texture, kx = komp.x + FIT.x * s, ky = komp.y + FIT.y * s;
    let lw, lx, ly;
    if (!port) { const bos = kx - f.x; lw = Math.min(bos * 0.9, Y.gorunen.w * 0.2); if (lw < Y.gorunen.w * 0.1) lw = Math.min(Y.gorunen.w * 0.14, 230); lx = f.x + Math.max(lw / 2 + 8, bos / 2); ly = f.y + lw * lt.height / lt.width / 2 + f.h * 0.03; }
    else { const bos = ky - f.y; const lh = Math.max(40, bos * 0.86); lw = Math.min(f.w * 0.62, lh * lt.width / lt.height); lx = f.x + f.w / 2; ly = f.y + Math.max(bos, lw * lt.height / lt.width) / 2; }
    logo.olcek = lw / lt.width; logo.spr.scale.set(logo.olcek); logo.kap.position.set(lx, ly); logo.w = lw; logo.h = lw * lt.height / lt.width;
    // Steamroller board: under the logo (landscape) or at the left of the beetle's road (portrait)
    const pw = pano.lev.texture.width, pz = port ? (FIT.w * s * 0.2) / pw : Math.min(logo.w * 0.8, 200) / pw;
    pano.kap.scale.set(pz); pano.kap.position.set(port ? kx + pw * pz * 0.5 : lx, port ? ky + pano.lev.texture.height * pz * 0.7 : ly + logo.h / 2 + pano.lev.texture.height * pz * 0.7);
    if (arka) arkaCiz();
    SO.serbest = f;
    if (S.MANUAL) S.ciz();
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  // the composition's rectangle in CSS px (tests compare it with the shell's free area)
  function kutu() {
    const Y = S.yerlesim; if (!Y || !komp) return null; const s = komp.scale.x * Y.k, x0 = Y.x + komp.x * Y.k, y0 = Y.y + komp.y * Y.k;
    return { x: x0 + FIT.x * s, y: y0 + FIT.y * s, w: FIT.w * s, h: FIT.h * s, olcek: s, hucre: CELL * s,
      tahta: { x: x0 + FRAME.x * s, y: y0 + FRAME.y * s, w: FRAME.w * s, h: (GRID.y + GRID.h + 2 - FRAME.y) * s /* the visible gantry; its base runs on under the bar */ }, izgara: { x: x0 + GRID.x * s, y: y0 + GRID.y * s, w: GRID.w * s, h: GRID.h * s } };
  }
  function logoKutu() { const Y = S.yerlesim; if (!Y || !logo) return null; return { x: Y.x + (logo.kap.x - logo.w / 2) * Y.k, y: Y.y + (logo.kap.y - logo.h / 2) * Y.k, w: logo.w * Y.k, h: logo.h * Y.k }; }
  // the beetle's on-screen box (CSS px; checks: nothing of it leaves the screen, it touches the board)
  function maskotKutu() { const b = maskot.view.getBounds(); const r = S.app.renderer, c = r.canvas || r.view, k = c.getBoundingClientRect().width / (r.width / (r.resolution || 1)) || 1; return { x: b.x * k, y: b.y * k, w: b.width * k, h: b.height * k }; }

  // =====================================================================================================================
  // 3. the event player
  // =====================================================================================================================
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  const BEKLE_ARA = 0.45;

  const OLAY = {
    // One Big Roll: the beetle pushes the mystery ball in from the left; the plate spins like a reel and stops on the size
    async bigRoll(e, sonraki, hooks) {
      hooks.spinStart({ first: true, free: false }); st.basladi = true; st.roll = true;
      paletKur('roll'); cal('sig_roll'); if (root.Ses && root.Ses.kis) root.Ses.kis(3, 0.35);
      topSifirla(1, 0); top.dx = -140; topBoyAyarla(1); maskot.view.x = YER.maskot.x - 140;
      const isik = S.Efekt.hale(0, 0, { yaricap: 140 * olcek(), renk: 0xfff1c0, nabiz: 0.8 });
      const isikYer = () => { const p = efekteGore(top.k.view); isik.view.position.set(p.x, p.y); };
      // the push: the beetle's view is mirrored (its push loop has the ball behind it); the flip happens inside a dust puff
      const toz = () => { const p = efekteGore(maskot.view, { x: 0, y: 60 }); S.Efekt.patlat('toz', p.x, p.y, { adet: 10, renk: 0xe8b27a, olcek: [0.4 * olcek(), 0.7 * olcek()], katman: S.katman.efekt }); };
      toz(); maskot.view.scale.x = -1; mT('iterek'); top.k.tepki('don'); maskot.view.x = YER.maskot.x - 140; top.dx = -140;
      await ayakKilidi(140, 2.4, () => { top.dx = maskot.view.x - YER.maskot.x; top.k.view.x = topYer(top.boy).x + top.dx; isikYer(); });
      toz(); maskot.view.scale.x = 1; maskot.birak(); top.k.birak && top.k.birak(); top.dx = 0;
      // the plate spins through the possible sizes, then stops on the dealt one
      if (root.Ses && root.Ses.dongu) root.Ses.dongu('drum_roll'); top.k.tepki('bekle');
      const boylar = E.T.roll.sizes; let i = 0;
      await S.tween(turboMu() ? 0.6 : 1.4, () => { i++; top.dig.kur(E.T.mults[boylar[i % boylar.length] - 1]); }, S.ease.lin);
      if (root.Ses && root.Ses.dur) root.Ses.dur('drum_roll', 0.05);
      topBoyAyarla(e.size); top.k.tepki('buyu_buyuk'); cal(e.size >= 11 ? 'size_up_3' : 'size_up_2', { semis: e.size >= 11 ? (e.size === 12 ? 2 : 0) : e.size - 7, tier: e.size >= 11 ? 4 : 3 });
      isikYer(); mT('buyu'); SO.sayac.boy++;
      await S.wait(0.6); isik.kapat(0.6);
    },

    // a spin's opening drop. Tension only from what has landed: with 2 BONUS on screen and columns left, the rest come one by one
    async reveal(e, sonraki, hooks) {
      if (!st.bonus && !st.basladi) hooks.spinStart({ first: st.ilk, free: false });
      st.basladi = false; st.ilk = false; st.slam = false; S.saat.slam(false);
      st.faz = 'reveal'; st.landKolon = new Set(); st.sacilan = new Set(); st.tetikSes = false;
      const board = tahtaCoz(e.board); st.tahtaDizi = board;
      if (top.boy !== e.size || top.count !== e.count) { if (!st.bonus && !st.roll) cikartmaTemizle(true); top.count = e.count; topBoyAyarla(e.size); halkaCiz(); }
      if (maskot.durum && /^(bosta|gece|suite|altin)/.test(maskot.durum)) mT('spin');
      tabelaYaz(null); ampul.hiz = 1.4;
      // where does the tension start? the first column after the one that shows the 2nd BONUS (never in super turbo)
      let bas = -1, n = 0;
      for (let c = 0; c < COLS; c++) { n += board[c].filter(x => x === 'S').length; if (n >= 2 && c < COLS - 1) { bas = c + 1; break; } }
      if (durum.turbo === 2) bas = -1;
      if (st.ctx.mode === 'mystery' && !st.bonus) S.Efekt.gecis.renk(0x8a4dff, { guc: 0.16, vinyet: 0.35, sure: 0.4 });
      if (bas < 0) await tahta.dusur(board, { turbo: turboMu() });
      else await beklentiDusur(board, bas);
      st.faz = 'spin';
      if (st.ctx.mode === 'mystery' && !st.bonus) S.Efekt.renkKatmani().sifirla(0.4);
      if (!sonraki || sonraki.type !== 'win') {
        // a spin without a win: the symbols dim for a beat, the beetle shrugs or kicks a pebble on every third one
        SO.sayac.kayip++;
        if (!st.bonus) { for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) tahta.karart(c, r, true); await S.wait(0.18); for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) tahta.karart(c, r, false); }
        if (SO.sayac.kayip % 3 === 0 && (!sonraki || sonraki.type !== 'fsTrigger')) mT((SO.sayac.kayip / 3) % 2 ? 'kayip' : 'kayip_b');
        hooks.spinEnd({ win: 0, total: st.toplam }); ampul.hiz = 0.6;
      }
    },

    // a winning step: clusters outlined, every symbol plays its own win clip, then pops and flies to the ball and sticks;
    // nuggets play theirs and fly too (each one whole size); the ball grows when a step is passed
    async win(e, sonraki, hooks) {
      const kumeler = e.clusters.map(k => ({ sym: k.sym, pay: k.pay, hucre: k.cells.map(hucre) })), kulce = e.nuggets.map(hucre);
      st.kalkan = new Set(e.clusters.flatMap(k => k.cells).concat(e.nuggets));
      st.kumeSes = new Map(); kumeler.forEach((k, ki) => { const bilgi = { ki, n: k.hucre.length, sym: k.sym, calan: new Set() }; k.hucre.forEach(([c, r]) => { const a = tahta.aktor(c, r); if (a && !st.kumeSes.has(a)) st.kumeSes.set(a, bilgi); }); });
      kumeler.forEach((k, i) => cal('cluster_mark', { delay: i * 0.06 }));
      mT('yakala');
      tabelaYaz(e.pays);
      const specs = kumeler.map(k => ({ hucreler: k.hucre, tur: 'kume', renk: IZ[k.sym] || 0xffe08a, etiket: kumeler.length > 1 || k.pay ? { metin: SO.para(k.pay), c: k.hucre[Math.floor((k.hucre.length - 1) / 2)][0], r: k.hucre[Math.floor((k.hucre.length - 1) / 2)][1] } : undefined }));
      if (kulce.length) specs.push({ hucreler: kulce, tur: 'kume', izYap: () => null });
      await tahta.kazanc(specs, { turbo: turboMu() });
      // flights: cluster cells first (column by column), nuggets last; 40 ms apart (yerlesim.json ucus.ara)
      const once = top.boy;
      st.ucus = { sira: [], bekleyen: [], kulceSet: new Set(kulce.map(([c, r]) => tahta.aktor(c, r)).filter(Boolean)), atilan: new Set(), son: 0, kulceVar: 0 };
      const hucreler = kumeler.flatMap(k => k.hucre).concat(kulce), gor = new Set(), tek = [];
      for (const h of hucreler) { const key = h[0] * ROWS + h[1]; if (!gor.has(key)) { gor.add(key); tek.push(h); } }
      for (const [c, r] of tek) { const a = tahta.aktor(c, r); if (a) st.ucus.sira.push(a); }
      st.ucus.sayac = 0;
      await tahta.patlat(tek, { turbo: turboMu() });
      for (const a of st.ucus.sira) if (!st.ucus.atilan.has(a)) ucusBaslat(a);          // a pop that never reached its frame (slam)
      await Promise.all(st.ucus.bekleyen);
      // size ups: first what the symbols reached, then one size per nugget
      const kulceN = st.ucus.kulceVar, ara = Math.max(once, Math.min(12, e.size - kulceN));
      top.count = e.count; halkaCiz();
      if (ara > top.boy) await topBuyut(ara, false);
      for (let i = 0; i < kulceN && top.boy < e.size; i++) await topBuyut(top.boy + 1, true);
      if (top.boy !== e.size) { topBoyAyarla(e.size); }
      halkaCiz();
    },

    // the winners have left: what is above falls, new symbols drop in (the board is rebuilt from the book: EVENTS.md)
    async tumble(e) {
      st.faz = 'tumble'; st.landKolon = new Set();
      const yeni = dusmeTahtasi(st.tahtaDizi, st.kalkan || new Set(), e.drop); st.tahtaDizi = yeni;
      cal('tumble_fall');
      await tahta.doldur(yeni, { turbo: turboMu() });
      st.faz = 'spin';
    },

    // the chain is over and there is a win: the beetle kicks the ball, it rolls into the sign, the sign counts pays -> pays x mult;
    // in the base game the ball bursts into coins and the beetle pulls out a new one, in a bonus it rolls back home
    async spinEnd(e, sonraki, hooks) {
      const win = e.win, x = win / 100;
      if (e.mult > 1) {
        const git = new Promise(res => { topGitCoz = res; }); mT('it');
        await Promise.race([git, S.wait(0.5)]); topGitCoz = null;
        const hedef = (YER.tabela.panel[0] - 6) - (YER.top.sol_x + topYer(top.boy).d);
        await topYuvarla(hedef, 0.55);
        top.k.tepki('carp'); await S.wait(0.2);
      }
      tabelaYaz(e.pays); tabela.k.tepki('say');
      const sure = Math.max(0.6, Math.min(1.4, 0.6 + Math.log10(1 + x) * 0.45));
      const sy = root.Ses && root.Ses.sayim ? root.Ses.sayim('count_tick') : null;
      let tikSon = 0; const tikDur = S.every((dt, t) => { if (t - tikSon > 80) { tikSon = t; if (sy) sy.tik(); } }, { ambient: false });
      tabela.hedef = win; await tabela.sayi.say(e.pays, win, { sure, kademe: false }); tabela.hedef = null; tabelaSigdir();
      tikDur(); if (sy && sy.bitir) sy.bitir();
      cal('count_end', { tier: x < 5 ? 0 : x < 20 ? 1 : 2 }); tabela.k.tepki('bitis');
      st.toplam += win; hooks.win({ total: st.toplam }); hooks.spinEnd({ win, total: st.toplam });
      ampul.hiz = 0.6;
      if (!st.bonus) {
        if (e.mult > 1) {
          top.k.tepki('patla'); await S.wait(0.45);
          const yeni = new Promise(res => { yeniTopCoz = res; }); mT('yenile');
          await Promise.race([yeni, S.wait(1.1)]); if (yeniTopCoz) yeniTop();
        } else { cikartmaTemizle(true); if (x < SO.esikler.big) mT('kazanc'); }
      } else {
        if (e.mult > 1) { top.k.tepki('geri'); await topYuvarla(0, 0.5); }
        if (x < SO.esikler.big) mT('kazanc');
      }
    },

    // 3 / 4 / 5+ BONUS: they play their trigger clip, the beetle jumps, the ball wipes the screen into the bonus's own palette,
    // the shell's bonus card, then the bonus pose. Mystery Ride (v1.2.0, owner 28 Nov): NO Mystery card (hooks.mystery is never
    // called); the BONUS that landed are counted 1, 2, 3... on the board and that count is the outcome (3 Night Drive, 4 High
    // Roller Suite, 5 Golden Mile: engine T.need), named on the shell's bonus card that follows
    async fsTrigger(e, sonraki, hooks) {
      st.bonus = e.kind; SO.sonBonus = e.kind; st.tetikSes = false;
      if (root.Ses && root.Ses.isit) root.Ses.isit(['bonus_trigger', 'bonus_wipe', 'sig_night', 'sig_suite', 'sig_mile', 'total_screen', 'bonus_exit', 'retrigger', 'steamroll', 'music:bonus']);
      mT('bonus');
      await tahta.kazanc({ hucreler: e.pos.map(p => [p[0], p[1]]), tur: 'kume', renk: 0x2f49ff, izYap: () => null }, { turbo: turboMu() });
      if (st.ctx.mode === 'mystery') await bonusSay(e);
      await bonusGecis(true, e);
      await hooks.bonusStart({ kind: e.kind, spins: e.spins });
      maskotDinlen();
    },
    fsSpin(e, sonraki, hooks) { hooks.fsSpin({ left: e.left }); hooks.spinStart({ first: false, free: true }); cal('sign_tick'); maskotDinlen(); },
    // High Roller Suite: the steamroller crosses the beam and the symbol is crossed out on the board by the logo
    async steamroll(e) {
      const i = ['L1', 'L2', 'L3'].indexOf(e.sym); cal('steamroll');
      const PX = root.PIXI, r = new PX.Sprite(S.doku.al('roller')); r.anchor.set(0.5, 1); r.scale.set(0.26); komp.sahneKap.addChild(r);
      await S.tween(turboMu() ? 0.6 : 1.2, (k) => { r.position.set(330 + 620 * k, ROAD_Y + 4); }, S.ease.inOut);
      r.destroy(); if (i >= 0 && !pano.cizili.includes(i)) { pano.cizili.push(i); panoCiz(); cal('sign_tick'); }
    },
    async retrigger(e, sonraki, hooks) {
      cal('retrigger');
      await tahta.kazanc({ hucreler: e.pos.map(p => [p[0], p[1]]), tur: 'kume', renk: 0x2f49ff, izYap: () => null, etiket: { metin: '+' + e.add, c: e.pos[0][0], r: e.pos[0][1] } }, { turbo: turboMu() });
      tahta.kazancTemizle();
      hooks.retrigger({ added: e.add, left: e.left });
    },
    wincap(e, sonraki, hooks) {
      const once = st.toplam; st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); hooks.win({ total: st.toplam });
      if (!st.bonus) hooks.spinEnd({ win: e.win - once, total: st.toplam });
      S.Efekt.sarsinti(12 * olcek(), 0.5); mT('buyuk');
    },
    async fsEnd(e, sonraki, hooks) {
      if (st.gec) { S.saat.skip(false); tahta.kazancTemizle(true); if (st.tahtaDizi) tahta.koy(st.tahtaDizi); top.dx = 0; top.count = 0; topBoyAyarla(e.size); halkaCiz(); }
      const kart = hooks.bonusEnd({ kind: st.bonus, win: e.win, total: st.toplam, skipped: st.gec, capped: st.tavan });
      await kutla(e.win / 100, kart);
      await bonusGecis(false);
      st.bonus = null; st.gec = false; st.kartli = true; maskotDinlen();
    },
    // the end of the round: the shell counts BIG / MEGA / EPIC on its card; the stage celebrates behind it
    async finalWin(e, sonraki, hooks) {
      const kart = hooks.final({ win: e.win });
      if (st.kartli) await kart; else await kutla(e.win / 100, kart);
      if (st.roll) { paletKur('base'); st.roll = false; }
    },
  };

  // ---- Mystery Ride: the landed BONUS counted on the board, column by column, each number a rising neon ping
  async function bonusSay(e) {
    const pos = e.pos.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), hiz = turboMu() ? 0.35 : 1;
    SO.sayac.bonusSay = 0; SO.sayac.bonusSayKind = e.kind;
    for (let i = 0; i < pos.length; i++) {
      if (st.gec) break;
      tahta.etiket(pos[i][0], pos[i][1], String(i + 1));
      const a = tahta.aktor(pos[i][0], pos[i][1]); if (a && a.klipVar && a.klipVar('anticipate')) a.oyna('anticipate');
      cal('neon_ping', { semis: i * 2 }); SO.sayac.bonusSay = i + 1;
      await S.wait(0.26 * hiz);
    }
    if (pos.length >= 5) S.Efekt.sarsinti(6 * olcek(), 0.3);
    await S.wait(0.45 * hiz);
  }

  // ---- the anticipation drop: columns before the tension land together; the rest come one by one, 0.45 s apart, with a
  // neon strip behind the next column, the others dimmed, the beetle leaning over the edge and a rising loop
  async function beklentiDusur(board, bas) {
    SO.sayac.beklenti++;
    const ilk = board.map((col, c) => (c < bas ? col.slice() : Array(ROWS).fill('_')));
    st.sessizKolon = new Set(); for (let c = bas; c < COLS; c++) st.sessizKolon.add(c);
    await tahta.dusur(ilk, { turbo: turboMu() });
    st.sessizKolon = null;
    if (st.ctx.mode === 'mystery' && !st.bonus) cal('mystery_open');
    mT('bekle'); cal('bug_ooh');
    if (root.Ses && root.Ses.dongu) root.Ses.dongu('antic_loop', { rate: 1 });
    const simdi = ilk.map(c => c.slice());
    let rate = 1;
    for (let c = bas; c < COLS; c++) {
      if (st.slam) { simdi[c] = board[c].slice(); continue; }
      for (let cc = 0; cc < c; cc++) for (let r = 0; r < ROWS; r++) if (simdi[cc][r] !== 'S') tahta.karart(cc, r, true);
      const v = tahta.vurgula({ makara: c }, { renk: 0xff4fd2 });
      cal('neon_ping', { semis: (c - bas) * 2 });
      for (let cc = 0; cc < c; cc++) for (let r = 0; r < ROWS; r++) if (simdi[cc][r] === 'S') { const a = tahta.aktor(cc, r); if (a && a.klipVar('anticipate') && a.klip !== 'anticipate') a.oyna('anticipate', { loop: true }); }
      await S.wait(BEKLE_ARA);
      v.kaldir();
      await tahta.patlat(simdi[c].map((_, r) => [c, r]), {});
      simdi[c] = board[c].slice();
      const ara = simdi.map((col, cc) => (cc <= c ? col : Array(ROWS).fill('_')));
      await tahta.doldur(ara, {});
      rate += 0.06; if (root.Ses && root.Ses.dongu) root.Ses.dongu('antic_loop', { rate });
    }
    if (st.slam) { const ara = simdi.map(col => col.slice()); for (let c = bas; c < COLS; c++) if (tahta.aktor(c, 0) && tahta.aktor(c, 0).__id === '_') { await tahta.patlat([0, 1, 2, 3, 4].map(r => [c, r]), {}); } await tahta.doldur(ara, { turbo: true }); }
    if (root.Ses && root.Ses.dur) root.Ses.dur('antic_loop', 0.12);
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) { tahta.karart(c, r, false); const a = tahta.aktor(c, r); if (a && a.klip === 'anticipate') a.dur(); }
    const sac = board.flat().filter(x => x === 'S').length;
    maskot.birak();
    if (sac < 3) { cal('antic_miss'); mT('kayip'); }
  }

  // ---- the stick: a small gold shock ring and sparks on the ball where the symbol hits; the ring gauge slice flashes
  function yapisIz(p, id) {
    if (st && st.gec) return; const k = olcek(), d = topYer(top.boy).d;
    S.Efekt.sokHalkasi(p.x, p.y, { yaricap: d * 0.45 * k, renk: IZ[id] || 0xffc21a, sure: 0.26, katman: S.katman.efekt });
    S.Efekt.patlat('kivilcim', p.x, p.y, { adet: 3, katman: S.katman.efekt, renk: [0xfff2b0, 0xffc21a], olcek: [0.22 * k, 0.4 * k] });
    if (top.halka) { top.halka.alpha = 1.6; S.tween(0.22, e => { if (top.halka) top.halka.alpha = 1.6 - 0.6 * e; }); }
  }
  // ---- foot lock for the push walk (One Big Roll): the beetle walks on its hands, hind legs on the ball (the view is mirrored).
  // Every frame the lower hand is the planted one; the view moves exactly as far as that hand slides back, so it never skates.
  // The loop speed is raised until the walk covers the distance in about `sure` seconds; a short ease closes any rest.
  function ayakKilidi(mesafe, sure, her) {
    const x0 = maskot.view.x, hedef = x0 + mesafe, eller = [['handNear', 0, 18], ['handFar', 0, 18]];
    const yer = () => eller.map(([n, x, y]) => { const q = maskot.nokta(n, x, y); return q ? komp.toLocal(maskot.view.toGlobal(q)) : null; });
    let son = null, bitti = false; SO.sayac.ayakYol = 0; SO.sayac.ayakKayma = 0;
    try { maskot.oyna && maskot.oyna('iterek_' + sinif(), { loop: true, hiz: 2.1 }); } catch (e) {}
    return new Promise(res => {
      const t0 = S.saat.game;
      const dur = S.every(() => {
        if (bitti) return; const n = yer(); if (!n[0] || !n[1]) return;
        const i = n[0].y >= n[1].y ? 0 : 1;
        if (son && son.i === i) { const dx = son.x - n[i].x; if (dx > 0) { maskot.view.x += dx; SO.sayac.ayakYol += dx; } else { SO.sayac.ayakKayma = Math.max(SO.sayac.ayakKayma, -dx); son.x = n[i].x; } }
        else son = { i, x: n[i].x };
        if (maskot.view.x > hedef) maskot.view.x = hedef;
        her();
        if (maskot.view.x >= hedef - 0.5 || (S.saat.game - t0) / 1000 > sure) {
          bitti = true; dur && dur(); const kalan = hedef - maskot.view.x, xa = maskot.view.x;
          (kalan > 0.5 ? S.tween(Math.min(0.5, kalan / 200), e => { maskot.view.x = xa + kalan * e; her(); }, S.ease.out) : Promise.resolve()).then(res);
        }
      });
    });
  }

  // ---- flights: a copy of the symbol arcs from its cell to the ball's contact side (L / U / R) and sticks there
  function ucusBaslat(a) {
    const U = st && st.ucus; if (!U || U.atilan.has(a) || !U.sira.includes(a)) return;
    U.atilan.add(a); SO.sayac.ucus++;
    const PX = root.PIXI, id = a.__id, k = olcek(), kulceMi = U.kulceSet.has(a);
    const from = efekteGore(a.view), d = topYer(top.boy).d, merkez = top.k.view.x;
    const cell = aktorHucre(a), hx = cell ? GRID.x + (cell[0] + 0.5) * CELL : merkez;
    const yan = hx < merkez - 0.3 * d ? 'L' : hx > merkez + 0.3 * d ? 'R' : 'U';
    const temas = () => efekteGore(top.k.view, top.k.nokta('yapis' + yan, 0, 0) || { x: 0, y: 0 });
    const spr = new PX.Sprite(S.doku.al('sym_' + id)); spr.anchor.set(0.5); spr.scale.set(CELL * 0.9 * k / spr.texture.width);
    if (!(st && st.gec)) { S.Efekt.patlat('kivilcim', from.x, from.y, { adet: 5, katman: S.katman.efekt, renk: [0xffffff, IZ[id] || 0xffe08a], olcek: [0.3 * k, 0.55 * k] }); S.Efekt.patlat('toz', from.x, from.y, { adet: 3, renk: 0xc9a2ff, olcek: [0.2 * k, 0.4 * k], katman: S.katman.efekt }); }
    const gecik = Math.max(0, U.son + YER.ucus.ara - S.saat.game / 1000); U.son = S.saat.game / 1000 + gecik;
    const is = (async () => {
      if (gecik > 0) await S.wait(gecik);
      await S.Efekt.uc(from, temas(), { sprite: spr, sure: YER.ucus.sure, yay: YER.ucus.tepe_px * k, olcekSon: YER.ucus.olcek_son, renk: kulceMi ? 0xffc21a : 0xffe9b0, iz: { kalinlik: 14 * k }, patlama: { adet: 6 }, katman: S.katman.efekt });
      spr.destroy();
      if (kulceMi) { U.kulceVar++; return; }
      top.k.tepki('yapis_' + yan); cikartmaEkle(id, S.katman.efekt.toGlobal(temas()));
      yapisIz(temas(), id);
      top.count++; halkaCiz(); cal('stick');
    })();
    U.bekleyen.push(is);
  }
  // one size up: the plate rolls to the new number, the ball swells past its new size, the beetle is pushed back
  async function topBuyut(yeni, kulceMi) {
    const eskiSinif = sinif(), eski = top.boy; if (yeni <= eski) return;
    SO.sayac.boy++;
    topBoyAyarla(yeni); top.dig.kur(YER.top.carpan[eski - 1]); top.dig.say(YER.top.carpan[eski - 1], YER.top.carpan[yeni - 1], { sure: 0.35, kademe: false });
    top.k.tepki(kulceMi ? 'kulce' : yeni >= 7 ? 'buyu_buyuk' : 'buyu');
    if (!kulceMi || yeni >= 7) cal(yeni <= 6 ? 'size_up_1' : yeni <= 10 ? 'size_up_2' : 'size_up_3', yeni <= 6 ? { semis: yeni - 2, tier: yeni > 4 ? 1 : 0 } : yeni <= 10 ? { semis: yeni - 7, tier: yeni > 8 ? 3 : 2 } : { semis: yeni === 12 ? 2 : 0, tier: 4 });
    const ys = sinif(); maskot.view.x = YER.maskot.x;
    if (ys !== eskiSinif && ys > 0) mT('gec_' + ys); else mT('buyu');
    if (st && st.bonus === 'mile') { const p = kompGore({ x: 392, y: ROAD_Y - 14 }); S.Efekt.patlat('isilti', p.x, p.y, { adet: 8, katman: S.katman.efekt }); }
    await S.wait(kulceMi ? 0.72 : yeni >= 7 ? 0.62 : 0.5);
  }

  /* oynat(round, hooks, ctx): plays one round's events in order. round.events is the engine's book. */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [];
    st = { toplam: 0, ilk: true, bonus: null, tavan: false, gec: false, slam: false, kartli: false, basladi: false, roll: false, faz: 'spin', tahtaDizi: null, kalkan: null,
      landKolon: new Set(), sacilan: new Set(), kumeSes: null, ucus: null, ctx: ctx || {} };
    durum.mesgul = true; SO.sayac.tur++; S.saat.skip(false); S.saat.slam(false);
    try {
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i];
        // a skipped bonus is NOT played faster: what is left is only added up (and the board followed), then the total card
        if (st.gec && st.bonus && e.type !== 'fsEnd') { gecTopla(e); continue; }
        const h = OLAY[e.type]; say(e.type);
        if (h) await h(e, ev[i + 1], hooks); else console.warn('sahne-oyun: no handler for event "' + e.type + '"');
      }
    } finally {
      durum.mesgul = false; S.saat.skip(false); S.saat.slam(false); if (kutlama) kutlaBitir(); ampul.hiz = 0.6;
      if (st.roll) { paletKur('base'); st.roll = false; }
      maskot.view.scale.x = 1; maskot.view.x = YER.maskot.x; top.dx = 0; topBoyAyarla(top.boy);
    }
  }
  function gecTopla(e) {
    if (e.type === 'spinEnd') st.toplam += e.win;
    else if (e.type === 'wincap') { st.tavan = true; st.toplam = e.win; }
    else if (e.type === 'reveal') st.tahtaDizi = tahtaCoz(e.board);
    else if (e.type === 'win') st.kalkan = new Set(e.clusters.flatMap(k => k.cells).concat(e.nuggets));
    else if (e.type === 'tumble') st.tahtaDizi = dusmeTahtasi(st.tahtaDizi, st.kalkan || new Set(), e.drop);
    else if (e.type === 'steamroll') { const i = ['L1', 'L2', 'L3'].indexOf(e.sym); if (i >= 0 && !pano.cizili.includes(i)) { pano.cizili.push(i); panoCiz(); } }
  }

  // =====================================================================================================================
  // 5. transitions and celebrations
  // =====================================================================================================================
  // bonus entry / exit: the beetle sends the ball at the camera, it grows over the whole screen while rolling, the scene
  // changes under it, it rolls on and off (exit: the other way). The bonus keeps its palette, music and the beetle's pose.
  async function bonusGecis(ac, e) {
    SO.sayac.gecis++;
    const PX = root.PIXI, g = S.yerlesim.gorunen, b = new PX.Sprite(S.doku.al(ac && e && e.kind === 'mile' ? 'ball_gold' : 'ball')); b.anchor.set(0.5);
    const p0 = efekteGore(top.k.view), r0 = topYer(top.boy).d * olcek() / b.texture.width, cx = g.x + g.w / 2, cy = g.y + g.h / 2;
    const Rk = Math.hypot(g.w, g.h) / (b.texture.width * 0.9), yon = ac ? 1 : -1;
    S.katman.ust.addChild(b); b.position.set(p0.x, p0.y); b.scale.set(r0);
    cal(ac ? 'bonus_wipe' : 'bonus_exit');
    if (ac) mT('bonus');
    await S.tween(ac ? 0.55 : 0.4, (k) => { b.position.set(p0.x + (cx - p0.x) * k, p0.y + (cy - p0.y) * k); b.scale.set(r0 + (Rk - r0) * k * k); b.rotation = yon * k * 6; }, S.ease.inOut);
    // covered: change the scene
    durum.bonus = ac; tahta.kazancTemizle(true);
    if (ac) { paletKur(e.kind); topSifirla(e.size, 0); top.dx = 0; topBoyAyarla(e.size); pano.cizili = []; panoCiz(); pano.kap.visible = e.kind === 'suite'; for (const s of pano.ikon) s.tint = 0xffffff;
      if (root.Ses && root.Ses.muzik) root.Ses.muzik(e.kind === 'mile' ? 'gizli' : 'bonus');
      if (e.kind === 'mile') S.Efekt.gecis.renk(0xffb21a, { guc: 0.3, vinyet: 0.45, sure: 0.3 }); else if (e.kind === 'night') S.Efekt.gecis.renk(0x3a4cff, { guc: 0.12, vinyet: 0.35, sure: 0.3 }); }
    else { paletKur('base'); pano.kap.visible = false; topSifirla(1, 0); if (root.Ses && root.Ses.muzik) root.Ses.muzik('base'); S.Efekt.renkKatmani().sifirla(0.3); }
    await S.wait(0.06);
    await S.tween(ac ? 0.5 : 0.4, (k) => { b.position.set(cx + yon * (g.w / 2 + Rk * b.texture.width * 0.5) * k, cy); b.scale.set(Rk * (1 - 0.15 * k)); b.rotation = yon * (6 + k * 6); }, S.ease.inOut);
    b.destroy();
    if (!ac) { top.k.tepki('dogus'); maskotDinlen(); }
  }
  /* kutla(x, kart): while the shell's card (a promise) is open, the stage celebrates behind it in proportion to the win
     (x = multiples of the bet): soft rays behind the billboard, a coin fountain from the ball, the sign flashing, the beetle
     cheering. Ends with the card. */
  async function kutla(x, kart) {
    if (!(x >= SO.esikler.big) || st.gec) { await kart; return; }
    SO.sayac.kutlama++;
    const m = kompGore({ x: 640, y: 380 }), k = olcek(), tp = efekteGore(top.k.view);
    mT('buyuk'); tabela.k.tepki('buyuk'); ampul.hiz = 2.4; baslikGoster(0);
    kutlama = { kademe: 0, isin: S.Efekt.isinlar(m.x, m.y, { yaricap: 560 * k, renk: 0xffd36a, alfa: 0.45, katman: S.katman.sahne }), cesme: S.Efekt.paraCesmesi(tp.x, tp.y, { kazanc: x, sure: 30 }) };
    S.Efekt.sarsinti((x >= SO.esikler.epic ? 8 : 4) * k, 0.4);
    try { await kart; } finally { kutlaBitir(); }
  }
  // the shell's count passes a tier (MEGA, EPIC): the stage escalates behind the card
  function kademe() {
    const k = kutlama; if (!k || st && st.gec) return; k.kademe++; SO.sayac.kademe = (SO.sayac.kademe || 0) + 1;
    const z = olcek(), p = efekteGore(maskot.view, maskot.nokta('$root', 0, 0) || { x: 0, y: 0 });
    tabela.k.tepki('carp'); S.Efekt.patlat('para', p.x, p.y, { adet: 16, yon: -90, yayilim: 140, katman: S.katman.efekt, olcek: [0.22 * z, 0.4 * z] });
    baslikGoster(k.kademe);
    const tp = efekteGore(top.k.view), d = topYer(top.boy).d;
    S.Efekt.sokHalkasi(tp.x, tp.y, { yaricap: d * 1.1 * z, renk: 0xffd36a, sure: 0.5, katman: S.katman.efekt });
    if (k.kademe === 1) { mT('buyuk'); top.k.tepki('buyu'); S.Efekt.patlat('para', tp.x, tp.y, { adet: 12, yon: -90, yayilim: 100, katman: S.katman.efekt, olcek: [0.22 * z, 0.4 * z] }); }
    else { mT('bonus'); gokFlas(); top.k.tepki('buyu_buyuk'); S.Efekt.sarsinti(6 * z, 0.35); if (k.isin && k.isin.view) S.tween(0.5, e => { k.isin.view.scale.set(1 + 0.35 * e); }, S.ease.out); }   // wings out, the sky flashes, rays grow
  }
  // 0 ON A ROLL, 1 HIGH ROLLER, 2 ROLL MODEL (= the logo itself), -1 back to the logo
  function baslikGoster(n) {
    if (!logo) return; const ad = n === 0 ? 'title_on_a_roll' : n === 1 ? 'title_high_roller' : null;
    logo.baslik.visible = !!ad; logo.spr.visible = !ad; logo.baslikAd = n >= 0 ? ad || 'logo' : null; if (ad) logo.baslik.texture = S.doku.al(ad);
    if (n >= 0) { logo.pop = 1.25; S.tween(0.35, e => { logo.pop = 1.25 - 0.25 * e; }, S.ease.back || S.ease.out); }
  }
  function kutlaBitir() { const k = kutlama; kutlama = null; if (!k) return; baslikGoster(-1); logo.pop = 1;
    if (k.ucus) { maskot.view.y = k.ucus.my; top.k.view.y = k.ucus.ty; maskotDinlen(); } if (k.cesme && k.cesme.durdur) k.cesme.durdur(); if (k.isin) k.isin.kapat(0.4); if (tabela) tabela.k.birak && tabela.k.birak(); ampul.hiz = 0.6; }

  // ---- what the shell tells the stage ----
  function slam() { if (!st || st.slam) return; st.slam = true; tahta.slam(); S.saat.slam(true); cal('slam_stop'); }
  function skip() { if (!st || !st.bonus) return; st.gec = true; tahta.slam(); S.saat.skip(true); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; tahta.turbo = turboMu(); S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 1.8 : durum.turbo === 1 ? 1.25 : 1)); }
  function bosta(d) { if (d === 'bosta' && !durum.mesgul) maskotDinlen(); }

  // ---- the board core's sound names -> the pack's (a null is a deliberate silence: the stage plays its own there)
  function sesCevir(ad, op) {
    op = op || {};
    if (ad === 'drop_land') { if (st && st.faz === 'reveal' && !(st.sessizKolon && st.sessizKolon.has(op.reel))) { const c = op.reel | 0; return ['col_stop', { semis: [0, 2, 4, 5, 7, 9][c] || 0, pan: (c - 2.5) / 4 }]; } return null; }
    if (ad === 'drop_out') return st && st.faz === 'reveal' ? ['spin_start', {}] : null;
    if (ad === 'reel_stop') return ['col_stop', op];
    if (['pop', 'win', 'anticipation', 'anticipation_end', 'transform'].includes(ad)) return null;
    return [ad, op];
  }
  SO.SES_CEVIR = { drop_land: 'col_stop', drop_out: 'spin_start', reel_stop: 'col_stop', spin_start: 'spin_start', pop: null, win: null, anticipation: null, anticipation_end: null, transform: null };

  Object.assign(SO, { yukle, yerlestir, oynat, slam, skip, hiz, bosta, kademe, kutu, logoKutu, maskotKutu, sesCevir, OLAY, SEMBOLLER, tahtaCoz, dusmeTahtasi, mT, topBuyut, topBoy: n => { topBoyAyarla(n); halkaCiz(); } });
  // live getters (Object.assign would copy the values of the moment: null before yukle)
  Object.defineProperties(SO, { tahta: { get: () => tahta }, maskot: { get: () => maskot }, top: { get: () => top }, tabela: { get: () => tabela }, durum: { get: () => durum }, komp: { get: () => komp } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
