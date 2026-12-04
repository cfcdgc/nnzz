/* sahne-oyun.js — Pachinko Oyabun (AsteraBurst AB2): the stage under the shell, on the shared stage core (game/sahne/).
   The board is the glass front of a giant pachinko machine in a yakuza parlour. One DROP = 5 silver balls: each ball's path
   through the pins is solved from the book's seed (tohum) so it ends in the book's pocket (cep); a ball with lale: true falls
   into the Start tulip and the machine's three digital lights spin to the book's result. The oyabun thumps the glass and turns
   the lever (show only, the result is already in the book), kicks the machine for Oyabun's Jackpot.
     1. SahneOyun.yukle()      Sahne.kur + textures + definitions + background + machine + puppet
     2. SahneOyun.yerlestir()  fits machine + oyabun into the free area the shell reports (16:9 and portrait machines)
     3. SahneOyun.oynat()      one handler per book event (math/OLAYLAR.md): drop, bonusStart, bonusBall, wincap, bonusEnd, finalWin
     4. feature looks (Fever / Kakuhen / Jackpot), celebrations behind the shell's cards
   The stage never touches the bar, balance or cards; it calls the hooks of playRound (ui-core API.md §3). Money: SahneOyun.para. */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));
  const DEG = Math.PI / 180;
  const SO = { inis: [], isikLog: [], hazir: false, para: v => String(v), esikler: { big: 20, mega: 50, epic: 100 }, sayac: { tur: 0, olay: {}, kutlama: 0, gecis: 0, top: 0, lale: 0, yumruk: 0, tekme: 0 } };

  // ---------------------------------------------------------------------------------------------------------------------
  // geometry: machine space M = source pixels of the cabinet picture (govde_genis 1536x1424, govde_dikey 1024x1536)
  // ---------------------------------------------------------------------------------------------------------------------
  const DUZEN = {
    land: { govde: 'govde_genis', neon: 'govde_genis_neon', zemin: 'civi_zemin_genis', cam: 'cam_yansima_genis', bg: '16x9',
      W: 1536, H: 1424, win: [137, 322, 1398, 1063], tepsi: [677, 1262, 0.92], kolYuva: [1347, 1240],
      cols: 18, satirAra: 50, pad: 36, ustBos: 24, cepH: 0.16, top: 58, civi: [21, 36], ekranG: 0.36, laleG: 196, plaka: [768, 150],
      // oyabun: torso bottom-centre (X, Y) in M, scale p (M px per source px), rest angles (deg) of the arms
      pup: { p: 1.15, X: 1785, Y: 1735, kolUstY: 55, kolAltY: 0, kolAltK: -20, yumrukCam: true } },
    port: { govde: 'govde_dikey', neon: 'govde_dikey_neon', zemin: 'civi_zemin_dikey', cam: 'cam_yansima_dikey', bg: '9x16',
      W: 1024, H: 1536, win: [116, 272, 903, 1184], tepsi: [448, 1368, 0.84], kolYuva: [864, 1368],
      cols: 18, satirAra: 58, pad: 22, ustBos: 22, cepH: 0.085, top: 40, civi: [12, 21], ekranG: 0.50, laleG: 120, plaka: [512, 128],
      pup: { p: 0.5, X: 990, Y: 1640, kolUstY: 60, kolAltY: 10, kolAltK: 6, yumrukCam: false } },
  };
  const KUTU = { C: 'kutu_cam', M: 'kutu_mor', Y: 'kutu_yesil', A: 'kutu_altin', R: 'kutu_kirmizi', B: 'kutu_mavi', W: 'kutu_beyaz', '0': 'kutu_kapali' };
  const SERIT = ['C', 'R', 'M', 'Y', 'B', 'A', 'W', 'C', 'M', 'R', 'Y', 'B', 'M', 'A'];      // the lights' strip (never stops on R/B/W)
  const ISIK_RENK = { C: 0x34f2ff, M: 0xff2fd0, Y: 0xb6ff3a, A: 0xffd34a };

  let lay = 'land', D = DUZEN.land, G = null, kurulan = null;
  let komp = null, mak = null, arka = null, kukla = null, kuklaTanim = null, ekran = null, lale = null, cepler = [], civiler = [], plaka = null;
  let durum = { bonus: null, turbo: 0, hizli: false, mesgul: false, bekleyenKur: false }, st = null, bolge = null, kutlama = null;
  let ekranSira = Promise.resolve(), tablo = 'medium', cepKatGoster = 1;

  // ---------------------------------------------------------------------------------------------------------------------
  // 1. loading
  // ---------------------------------------------------------------------------------------------------------------------
  const DOSYALAR = [
    'arka/bg_16x9', 'arka/bg_9x16', 'arka/bg_fever_16x9', 'arka/bg_fever_9x16', 'arka/bg_kakuhen_16x9', 'arka/bg_kakuhen_9x16',
    'arka/isik_jackpot_16x9', 'arka/isik_jackpot_9x16', 'arka/fener_kirmizi', 'arka/fener_magenta', 'arka/fener_lila',
    'arka/neon_ok', 'arka/neon_yildiz', 'arka/neon_halka', 'arka/neon_boynuz_sol', 'arka/neon_boynuz_sag', 'arka/neon_simsek', 'arka/yagmur', 'arka/sis',
    'makine/govde_genis', 'makine/govde_genis_neon', 'makine/govde_dikey', 'makine/govde_dikey_neon', 'makine/civi_zemin_genis', 'makine/civi_zemin_dikey',
    'makine/cam_yansima_genis', 'makine/cam_yansima_dikey', 'makine/civi', 'makine/ekran_cerceve', 'makine/kutu_kapali', 'makine/kutu_cam', 'makine/kutu_mor',
    'makine/kutu_yesil', 'makine/kutu_altin', 'makine/kutu_kirmizi', 'makine/kutu_mavi', 'makine/kutu_beyaz', 'makine/lale_govde', 'makine/lale_yaprak_sol',
    'makine/lale_yaprak_sag', 'makine/cep_celik', 'makine/cep_cam', 'makine/cep_neon', 'makine/ray', 'makine/bolme', 'makine/tepsi', 'makine/kol_taban', 'makine/kol_kadran',
    'top/top_gumus', 'top/top_altin', 'top/top_altin_hale', 'top/top_parlama', 'top/iz_altin', 'top/iz_gumus', 'efekt/civi_isik', 'efekt/cam_halka',
    'kukla/govde', 'kukla/govde_kol_agzi', 'kukla/kol_ust_yumruk', 'kukla/kol_alt_yumruk', 'kukla/kol_alt_kol', 'kukla/bacak_tekme',
    'kukla/bas_sirit', 'kukla/bas_gergin', 'kukla/bas_ofke', 'kukla/bas_kahkaha', 'kukla/bas_fever',
    'arayuz/kart_fever', 'arayuz/kart_kakuhen', 'arayuz/kart_jackpot'];
  const TANIMLAR = ['CEP_CELIK', 'CEP_CAM', 'CEP_NEON', 'LALE'];

  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: 0x0b0514 });
    S.saat.setSpeed(HIZ);
    ilerleme(0.1);
    SO.dokular = await S.doku.yukle({ taban: 'assets/art/', dosyalar: DOSYALAR.map(f => f + '.webp'), atlaslar: ['rakam/rakam_neon', 'rakam/rakam_cam', 'rakam/rakam_celik'] });
    ilerleme(0.7);
    const oku = async yol => { const r = await fetch(yol); if (!r.ok) throw new Error('not found: ' + yol); return r.json(); };
    const tanimlar = await Promise.all(TANIMLAR.map(id => oku('assets/semboller/' + id + '.json')));
    TANIMLAR.forEach((id, i) => S.Sembol.tanimla(id, tanimlar[i]));
    kuklaTanim = await oku('assets/maskot.json');
    ilerleme(0.85);
    // a cold tint keeps the brass pins apart from the gold ball (sanat: kusur.md)
    arkaKur();
    komp = new root.PIXI.Container(); komp.label = 'komp'; S.katman.sahne.addChild(komp);
    S.dinle('fit', diz);
    S.every(ortamTik);
    diz();
    S.test.kaydet('oyun', () => ({ bonus: durum.bonus, turbo: durum.turbo, mesgul: durum.mesgul, sayac: SO.sayac, maskot: kukla ? kukla.durum : null,
      kutlama: !!kutlama, kutu: kutu(), duzen: lay, tablo, ekran: ekran ? ekran.son.slice() : null, kakuhen: plaka ? plaka.deger : null, toplar: aktifToplar.size }));
    ilerleme(1); SO.hazir = true;
  }

  // ---------------------------------------------------------------------------------------------------------------------
  // background: the rainy parlour (design space, arka layer). Slow, large motion: rain sheets, drifting haze, swinging lanterns,
  // breathing neon signs, a car's headlights sweeping the room now and then.
  // ---------------------------------------------------------------------------------------------------------------------
  function arkaKur() {
    const PX = root.PIXI, K = S.katman.arka;
    arka = { kok: new PX.Container(), bg: new PX.Sprite(), bgOzel: new PX.Sprite(), isik: new PX.Sprite(), uzak: new PX.Container(), yakin: new PX.Container(), fenerler: [], tabelalar: [], t0: 0 };
    arka.bgOzel.alpha = 0; arka.isik.alpha = 0; arka.isik.blendMode = 'add'; arka.isik.anchor.set(0.5);
    K.addChild(arka.kok); arka.kok.addChild(arka.bg, arka.bgOzel, arka.uzak);
    arka.sis = S.Efekt.ortam.sis({ y: 470, yukseklik: 300, hiz: 9, alfa: 0.22, renk: 0xe2b8ff, doku: 'sis', katman: arka.kok, kat: 2 });
    arka.kok.addChild(arka.yakin);
    arka.yagmur = [0, 1].map(i => { const t = new PX.TilingSprite({ texture: S.doku.al('yagmur'), width: 2000, height: 2000 }); t.alpha = i ? 0.22 : 0.13; t.tileScale.set(i ? 0.9 : 0.55); t.blendMode = 'add'; arka.kok.addChild(t); return t; });
    arka.kok.addChild(arka.isik);
    // headlight beam (a life event): a wide soft band crossing the room
    arka.far = new PX.Sprite(S.Efekt.doku('bant')); arka.far.anchor.set(0.5); arka.far.blendMode = 'add'; arka.far.alpha = 0; arka.far.tint = 0xcfe8ff; arka.kok.addChild(arka.far);
    arka.yasam = S.Efekt.ortam.yasam({ aralik: [5, 11], ilk: 3, olaylar: [
      { agirlik: 2, yap: farGec }, { agirlik: 2, yap: ruzgar }, { agirlik: 1, yap: tabelaCiz }, { agirlik: 2, yap: () => ekran && !durum.mesgul && ekran.gosteri() }] });
    arkaDiz();
  }
  function arkaDiz() {
    const PX = root.PIXI, port = lay === 'port';
    arka.bg.texture = S.doku.al('bg_' + D.bg);
    arka.bgOzel.texture = S.doku.al('bg_fever_' + D.bg);
    arka.isik.texture = S.doku.al('isik_jackpot_' + D.bg);
    for (const f of arka.fenerler) f.sp.destroy(); for (const t of arka.tabelalar) t.sp.destroy();
    arka.fenerler = []; arka.tabelalar = [];
    const F = port ? [['fener_kirmizi', 70, 0.24], ['fener_lila', 250, 0.18], ['fener_magenta', 470, 0.2], ['fener_kirmizi', 660, 0.25]]
                   : [['fener_magenta', 46, 0.24], ['fener_kirmizi', 210, 0.2], ['fener_lila', 1075, 0.2], ['fener_kirmizi', 1236, 0.26]];
    F.forEach(([k, x, s], i) => { const sp = new PX.Sprite(S.doku.al(k)); sp.anchor.set(0.5, 0); sp.scale.set(s / 0.55); sp.position.set(x, -14); arka.yakin.addChild(sp); arka.fenerler.push({ sp, faz: i * 1.7, per: 4.2 + i * 0.7, gust: 0, gt: -99 }); });
    const T = port ? [['neon_ok', 610, 330, 0.5], ['neon_yildiz', 110, 300, 0.45], ['neon_boynuz_sol', 300, 120, 0.5], ['neon_boynuz_sag', 420, 120, 0.5]]
                   : [['neon_ok', 90, 330, 0.6], ['neon_halka', 150, 470, 0.5], ['neon_yildiz', 1195, 250, 0.55], ['neon_simsek', 1150, 470, 0.55], ['neon_boynuz_sol', 70, 140, 0.55], ['neon_boynuz_sag', 1215, 140, 0.55]];
    T.forEach(([k, x, y, s], i) => { const sp = new PX.Sprite(S.doku.al(k)); sp.anchor.set(0.5); sp.scale.set(s / 0.7); sp.position.set(x, y); sp.blendMode = 'add'; arka.uzak.addChild(sp); arka.tabelalar.push({ sp, faz: i * 1.3, per: 3.4 + (i % 3) * 0.9, kapali: 0 }); });
  }
  function arkaKapla() {
    const g = S.yerlesim.gorunen;
    for (const sp of [arka.bg, arka.bgOzel]) { const tx = sp.texture; const k = Math.max(g.w / tx.width, g.h / tx.height) * 1.04; sp.scale.set(k); sp.anchor.set(0.5); sp.position.set(g.x + g.w / 2, g.y + g.h / 2); }
    for (const t of arka.yagmur) { t.position.set(g.x - 100, g.y - 100); t.width = g.w + 200; t.height = g.h + 200; }
    const tx = arka.isik.texture; arka.isik.scale.set(Math.max(g.w / tx.width, g.h / tx.height) * 1.1);
  }
  // ambient tick (ambient clock: never faster with turbo)
  function ortamTik(dt, now) {
    const t = now / 1000, s = dt / 1000;
    if (arka) {
      for (const [i, y] of arka.yagmur.entries()) { y.tilePosition.x -= (i ? 70 : 40) * s; y.tilePosition.y += (i ? 760 : 430) * s; }
      for (const f of arka.fenerler) { const g = f.gust * Math.exp(-(t - f.gt) / 1.6) * Math.sin((t - f.gt) * 3.1); f.sp.rotation = (2.2 * Math.sin(t * 2 * Math.PI / f.per + f.faz) + g) * DEG; }
      for (const n of arka.tabelalar) n.sp.alpha = n.kapali > t ? 0.12 : 0.62 + 0.3 * Math.sin(t * 2 * Math.PI / n.per + n.faz);
      arka.kok.x = 6 * Math.sin(t * 2 * Math.PI / 26); arka.uzak.x = 4 * Math.sin(t * 2 * Math.PI / 19 + 1);
      if (arka.isik.alpha > 0) { arka.isik.rotation = t * 0.05; }
    }
    if (mak) {
      mak.neon.alpha = (durum.bonus ? 0.8 : 0.66) + (durum.bonus ? 0.2 : 0.3) * Math.sin(t * 2 * Math.PI / (durum.bonus ? 1.1 : 1.9));
      camSupurTik(t);
      if (durum.bonus) { const h = (t * 0.5) % 1; mak.neon.tint = durum.bonus === 'kakuhen' ? karis(0x40e8ff, 0x8a5cff, 0.5 + 0.5 * Math.sin(t * 3)) : durum.bonus === 'jackpot' ? karis(0xffd34a, 0xff8a2a, 0.5 + 0.5 * Math.sin(t * 4)) : karis(0xff2fd0, 0xff5a5a, 0.5 + 0.5 * Math.sin(h * 6.28)); }
      else mak.neon.tint = 0xffffff;
      if (mak.halo) mak.halo.alpha = 0.2 + 0.16 * Math.sin(t * 2.1);
    }
  }
  const karis = (a, b, k) => { const r = ((a >> 16) & 255) * (1 - k) + ((b >> 16) & 255) * k, g = ((a >> 8) & 255) * (1 - k) + ((b >> 8) & 255) * k, bl = (a & 255) * (1 - k) + (b & 255) * k; return (r << 16) | (g << 8) | bl; };
  async function farGec() {
    const g = S.yerlesim.gorunen, f = arka.far, sol = Math.random() < 0.5;
    f.width = g.h * 0.55; f.height = g.h * 2.4; f.rotation = 0.35; f.position.set(sol ? g.x - 300 : g.x + g.w + 300, g.y + g.h * 0.45);
    await S.tween(3.2, (k, r) => { f.x = sol ? g.x - 300 + (g.w + 600) * r : g.x + g.w + 300 - (g.w + 600) * r; f.alpha = 0.16 * Math.sin(Math.PI * r); }, S.ease.lin, { ambient: true });
    f.alpha = 0;
  }
  function ruzgar() { const t = S.saat.ambient / 1000; arka.fenerler.forEach((f, i) => { f.gust = 6 + i; f.gt = t + i * 0.15; }); }
  function tabelaCiz() { const n = arka.tabelalar[Math.floor(Math.random() * arka.tabelalar.length)]; if (!n) return; const t = S.saat.ambient / 1000; n.kapali = t + 0.25; setTimeout(() => { n.kapali = S.saat.ambient / 1000 + 0.12; }, 520); }

  // ---------------------------------------------------------------------------------------------------------------------
  // the machine (M space): pin field, pockets, Start tulip, digital lights, glass, cabinet, neon, tray, lever, oyabun
  // ---------------------------------------------------------------------------------------------------------------------
  function makineKur() {
    const PX = root.PIXI;
    if (mak) { aktifToplar.forEach(b => b.yokEt()); aktifToplar.clear(); if (kukla) { kukla.yokEt(); kukla = null; } if (lale) lale.yokEt(); for (const cp of cepler) if (cp.aktor) cp.aktor.yokEt(); if (ekran && ekran.yokEt) ekran.yokEt(); komp.removeChildren().forEach(c => c.destroy({ children: true })); }
    D = DUZEN[lay]; kurulan = lay;
    G = geometri(D);
    mak = { kok: new PX.Container() }; komp.addChild(mak.kok);
    const [x0, y0, x1, y1] = D.win, ww = x1 - x0, wh = y1 - y0;
    const add = (c, p) => { (p || mak.kok).addChild(c); return c; };
    // pin board (under everything), with a soft magenta glow behind the lights
    mak.zemin = add(new PX.Sprite(S.doku.al(D.zemin))); mak.zemin.position.set(x0 - 4, y0 - 4); mak.zemin.width = ww + 8; mak.zemin.height = wh + 8;
    mak.halo = add(new PX.Sprite(S.doku.al('civi_isik'))); mak.halo.anchor.set(0.5); mak.halo.blendMode = 'add'; mak.halo.tint = 0xff3fd0; mak.halo.width = G.ekran.w * 1.9; mak.halo.height = G.ekran.h * 2.6; mak.halo.position.set(G.cx, G.ekran.y + G.ekran.h / 2);
    mak.alan = add(new PX.Container());                       // glass-inside container (masked to the window)
    const maske = new PX.Graphics().rect(x0, y0, ww, wh).fill(0xffffff); mak.kok.addChild(maske); mak.alan.mask = maske;
    // pins
    mak.civi = add(new PX.Container(), mak.alan); civiler = [];
    const ct = S.doku.al('civi');
    for (const row of G.rows) for (const p of row.pins) { const sp = new PX.Sprite(ct); sp.anchor.set(0.5, 0.2); sp.width = D.civi[0]; sp.height = D.civi[1]; sp.tint = 0xc9dcf2; sp.position.set(p.x, p.y); mak.civi.addChild(sp); p.sp = sp; civiler.push(p); }
    mak.civiIsik = add(new PX.Container(), mak.alan);
    // pockets: rail, plates (symbol actors with painted digits in their slot), dividers
    cepler = [];
    const ray = add(new PX.Sprite(S.doku.al('ray')), mak.alan); ray.anchor.set(0.5, 0); ray.width = ww - 10; ray.height = G.cep.h * 0.16; ray.position.set(G.cx, G.cep.y + G.cep.h * 0.86);
    for (let c = 0; c < 9; c++) {
      const kap = add(new PX.Container(), mak.alan); kap.position.set(G.cep.x[c], G.cep.y + G.cep.h * 0.47);
      cepler.push({ c, kap, aktor: null, mat: null, yazi: null });
    }
    for (let c = 1; c < 9; c++) { const b = add(new PX.Sprite(S.doku.al('bolme')), mak.alan); b.anchor.set(0.5, 1); b.height = G.cep.h * 1.02; b.width = b.height * 73 / 169; b.position.set(G.x0 + c * G.cepW, G.cep.y + G.cep.h * 0.98); }
    cepleriYaz(tablo, cepKatGoster, true);
    // Start tulip
    lale = S.Sembol.olustur('LALE'); lale.boyut(D.laleG * 400 / 300 * 0.75 * 1.33, D.laleG * 1.0); add(lale.view, mak.alan); lale.view.position.set(G.cx, G.lale.y);
    lale.oyna('idle', { loop: true });
    // the three digital lights
    ekran = ekranKur(add(new PX.Container(), mak.alan));
    // balls fly over everything inside the glass
    mak.toplar = add(new PX.Container(), mak.alan);
    // glass reflection + a slow light sweep across the glass
    mak.cam = add(new PX.Sprite(S.doku.al(D.cam))); mak.cam.position.set(x0, y0); mak.cam.width = ww; mak.cam.height = wh; mak.cam.alpha = 0.8;
    mak.supur = add(new PX.Sprite(S.Efekt.doku('bant')), mak.alan); mak.supur.anchor.set(0.5); mak.supur.blendMode = 'add'; mak.supur.alpha = 0; mak.supur.rotation = 0.5; mak.supur.width = ww * 0.3; mak.supur.height = wh * 2.4;
    // cabinet + neon + Kakuhen plaque + tray + lever
    mak.govde = add(new PX.Sprite(S.doku.al(D.govde))); mak.govde.width = D.W; mak.govde.height = D.H;
    mak.neon = add(new PX.Sprite(S.doku.al(D.neon))); mak.neon.width = D.W; mak.neon.height = D.H; mak.neon.blendMode = 'add';
    plaka = plakaKur(add(new PX.Container()));
    const tp = add(new PX.Sprite(S.doku.al('tepsi'))); tp.anchor.set(0.5, 0.7); tp.scale.set(D.tepsi[2] * (lay === 'port' ? 0.84 : 1)); tp.position.set(D.tepsi[0], D.tepsi[1]); mak.tepsi = tp;
    mak.kolTaban = add(new PX.Sprite(S.doku.al('kol_taban'))); mak.kolTaban.anchor.set(0.5);
    mak.kolKadran = add(new PX.Sprite(S.doku.al('kol_kadran'))); mak.kolKadran.anchor.set(0.32, 0.5);
    // the oyabun (over the cabinet's right edge in 16:9, at its foot in portrait)
    kuklaKur();
    mak.efekt = add(new PX.Container());
    if (durum.bonus) bonusGorunum(durum.bonus, true);
  }

  function geometri(D) {
    const [x0, y0, x1, y1] = D.win, ww = x1 - x0, wh = y1 - y0, cx = (x0 + x1) / 2;
    const ix0 = x0 + D.pad, iw = ww - 2 * D.pad, sp = iw / D.cols, cepW = iw / 9;
    const cepH = wh * D.cepH, cepY = y1 - cepH - wh * 0.012;
    const eW = ww * D.ekranG, eH = eW * 253 / 565, eY = y0 + D.ustBos;
    const ekr = { x: cx - eW / 2, y: eY, w: eW, h: eH };
    const laleY = eY + eH + D.satirAra * 1.9, laleAgiz = laleY - D.laleG * 0.18, laleAlt = laleY + D.laleG * 0.42;
    const top = Math.max(16, D.top), r = top / 2;
    const ust = y0 + D.ustBos + 8, alt = cepY - D.satirAra * 0.55;
    const n = Math.floor((alt - ust) / D.satirAra) + 1, ara = (alt - ust) / (n - 1);
    const rows = [];
    for (let i = 0; i < n; i++) {
      const y = ust + i * ara, odd = (n - 1 - i) % 2 === 1, pins = [];    // the last row has pins on the pocket centres
      for (let j = 0; j <= D.cols; j++) {
        const x = ix0 + (odd ? j : j + 0.5) * sp; if (x < ix0 + sp * 0.2 || x > ix0 + iw - sp * 0.2) continue;
        if (y > ekr.y - 14 && y < ekr.y + ekr.h + 12 && x > ekr.x - sp * 0.55 && x < ekr.x + ekr.w + sp * 0.55) continue;        // the lights' box
        if (y > laleAgiz - 4 && y < laleAlt + 10 && Math.abs(x - cx) < D.laleG * 0.62) continue;                                 // the tulip
        pins.push({ x, y, r: i });
      }
      rows.push({ y, pins });
    }
    const cepX = Array.from({ length: 9 }, (_, c) => ix0 + (c + 0.5) * cepW);
    return { x0: ix0, iw, sp, cx, rows, ara, r, top, cepW, cep: { x: cepX, y: cepY, h: cepH }, ekran: ekr, lale: { y: laleY, agiz: laleAgiz, alt: laleAlt } };
  }

  // painted digits ('x', '.', 0-9) from the three material atlases, overlapping a little (thick contours)
  function rakam(mat, metin, h) {
    const PX = root.PIXI, c = new PX.Container(); let x = 0; const parca = [];
    for (const ch of String(metin)) { const k = mat + '_' + (ch === '.' ? 'dot' : ch); if (!S.doku.var(k)) continue; const t = S.doku.al(k), sp = new PX.Sprite(t), k2 = h / t.height; sp.scale.set(k2); sp.x = x; x += t.width * k2 * 0.94; parca.push(sp); c.addChild(sp); }
    const w = x; for (const sp of parca) sp.x -= w / 2; c.pivot.set(0, h / 2); c.genislik = w; return c;
  }
  const fmtX = v => { const s = (Math.round(v * 100) / 100).toString(); return 'x' + s; };
  const malzeme = v => (v < 1 ? 'celik' : v < 10 ? 'cam' : 'neon');
  const AKTOR = { celik: 'CEP_CELIK', cam: 'CEP_CAM', neon: 'CEP_NEON' };
  /* the pockets show the table's value x the round's pocket multiplier (Fever/Kakuhen x2, Jackpot x30) */
  function cepleriYaz(tb, kat, hemen) {
    tablo = tb; cepKatGoster = kat;
    const vals = root.Motor.T.val[tb] || root.Motor.T.val.medium;
    for (const cp of cepler) {
      const v = vals[cp.c] * kat / 100, mat = malzeme(v);
      if (cp.mat !== mat) { if (cp.aktor) cp.aktor.yokEt(); cp.aktor = S.Sembol.olustur(AKTOR[mat]); const w = G.cepW * 0.92; cp.aktor.boyut(w, w * 170 / 260); cp.kap.addChild(cp.aktor.view); cp.mat = mat; cp.aktor.oyna('idle', { loop: true, faz: Math.random() }); cp.yazi = null; }
      if (cp.deger !== v || !cp.yazi) {
        if (cp.yazi) cp.aktor.ayir(cp.yazi), cp.yazi.destroy({ children: true });
        const fit = cp.aktor.fit || 1, h = G.cepW * 0.46 / fit, y = rakam(mat, fmtX(v), h), maxW = 226;
        if (y.genislik > maxW) y.scale.set(maxW / y.genislik);
        cp.aktor.tak('yazi', y); cp.yazi = y; cp.deger = v;
        if (!hemen) cp.aktor.oyna('land');
      }
    }
  }

  // ---- the digital lights: three windows, a strip of light boxes scrolling behind each (masked) ----
  function ekranKur(kap) {
    const PX = root.PIXI, E = G.ekran, k = E.w / 565;
    kap.position.set(E.x, E.y);
    const pencereler = [[58, 57, 188, 200], [216, 57, 346, 200], [374, 57, 503, 200]];
    const arkaG = new PX.Graphics(); kap.addChild(arkaG);
    for (const [a, b, c, d] of pencereler) arkaG.rect(a * k, b * k, (c - a) * k, (d - b) * k).fill(0x12081c);
    const reels = pencereler.map(([a, b, c, d], i) => {
      const w = (c - a) * k, h = (d - b) * k, m = new PX.Graphics().rect(a * k, b * k, w, h).fill(0xffffff), box = new PX.Container();
      kap.addChild(box, m); box.mask = m;
      const adim = w * 151 / 210 * 1.02, sp = [0, 1, 2, 3].map(() => { const s = new PX.Sprite(S.doku.al('kutu_kapali')); s.anchor.set(0.5); box.addChild(s); return s; });
      const carp = [3, 5, 9][i], serit = SERIT.map((_, j) => SERIT[(j * carp + i * 5) % SERIT.length]);      // multipliers coprime with 14: every light is on every strip
      return { box, sp, w, h, cx: (a * k + c * k) / 2, cy: (b * k + d * k) / 2, adim, serit, pos: 0, hiz: 0, sabit: '0', isik: 1 };
    });
    const cer = new PX.Sprite(S.doku.al('ekran_cerceve')); cer.scale.set(k); kap.addChild(cer);
    const parla = new PX.Sprite(S.doku.al('civi_isik')); parla.anchor.set(0.5); parla.blendMode = 'add'; parla.width = E.w * 1.5; parla.height = E.h * 2; parla.position.set(E.w / 2, E.h / 2); parla.alpha = 0; kap.addChild(parla);
    const e = { kap, reels, parla, son: ['0', '0', '0'], calisiyor: false };
    const ciz = () => { for (const r of reels) { const base = Math.floor(r.pos); for (let q = 0; q < 4; q++) { const idx = base - 1 + q, s = r.sp[q], key = r.sabit !== null ? (q === 1 ? r.sabit : r.serit[((idx % r.serit.length) + r.serit.length) % r.serit.length]) : r.serit[((idx % r.serit.length) + r.serit.length) % r.serit.length];
      s.texture = S.doku.al(KUTU[key]); const kk = r.w * 0.98 / s.texture.width; s.scale.set(kk); s.position.set(r.cx, r.sabit !== null ? r.cy + (q - 1) * r.adim : r.cy + (idx - r.pos) * r.adim); s.alpha = r.sabit !== null && q !== 1 ? 0.35 : r.isik; } } };
    e.ciz = ciz;
    const durdur = S.every((dt) => { for (const r of reels) if (r.hiz) r.pos += r.hiz * dt / 1000; if (e.calisiyor) ciz(); }, { ambient: false });
    e.yokEt = durdur;
    e.goster = (son) => { e.son = son.slice(); reels.forEach((r, i) => { r.sabit = son[i]; r.hiz = 0; }); ciz(); };
    // spin to the book's lights; stops left, right, middle (OLAYLAR.md): a Reach (left = right) slows the middle down
    e.cevir = async (isik, o) => {
      o = o || {}; e.calisiyor = true; if (root.Ses && root.Ses.dongu && !S.saat.skipping) root.Ses.dongu('reel_spin', { vol: 0.8 });
      reels.forEach((r, i) => { const idx = r.serit.indexOf(r.sabit); r.pos = idx >= 0 ? idx : 0; r.sabit = null; r.hiz = 16 + i * 2; r.isik = 1; });
      await S.wait(o.hizli ? 0.18 : 0.3);
      const dur = async (i) => {
        const r = reels[i], hedef = isik[i], L = r.serit.length; let k = Math.ceil(r.pos) + 2; for (let g = 0; g < L && r.serit[((k % L) + L) % L] !== hedef; g++) k++;
        const a = r.pos; r.hiz = 0;
        await S.tween(0.26, (v) => { r.pos = a + (k - a) * v; }, S.ease.back);
        r.pos = k; S.sfx('reel_stop', { reel: i }); e.son[i] = hedef;
      };
      await dur(0); await S.wait(o.hizli ? 0.04 : 0.08); await dur(2);
      if (isik[0] === isik[2]) {
        // Reach: the frame pulses, the middle reel slows (only what is on screen: left = right)
        SO.sayac.olay.reach = (SO.sayac.olay.reach || 0) + 1;
        S.sfx('reach', {}); if (kukla) kukla.tepki('anticipate');
        const r = reels[1]; const nab = S.tween(o.hizli ? 0.4 : 0.75, (v, raw) => { parla.alpha = 0.55 * Math.abs(Math.sin(raw * Math.PI * 4)); parla.tint = ISIK_RENK[isik[0]] || 0xff2fd0; r.hiz = 16 - 10 * raw; }, S.ease.lin);
        await nab;
      }
      await dur(1);
      reels.forEach(r => { r.sabit = e.son[reels.indexOf(r)]; r.hiz = 0; });
      e.calisiyor = false; ciz();
      if (root.Ses && root.Ses.dur) root.Ses.dur('reel_spin', 0.08);
      if (kukla && kukla.durum === 'anticipate') kukla.birak();
    };
    e.vurgula = async (renk, guc) => { parla.tint = renk; await S.tween(0.9, (v, raw) => { parla.alpha = guc * Math.sin(Math.PI * raw); reels.forEach(r => { r.sp[1].scale.set(r.w * 0.98 / r.sp[1].texture.width * (1 + 0.08 * Math.sin(Math.PI * raw * 2))); }); }, S.ease.lin); parla.alpha = 0; ciz(); };
    // idle attract pattern: the lights wake one after the other and go dark again (never a result)
    e.gosteri = async () => {
      if (e.calisiyor) return; const renk = ['C', 'M', 'Y'];
      for (let i = 0; i < 3; i++) { reels[i].sabit = renk[(i + Math.floor(S.saat.ambient / 1000)) % 3]; ciz(); await S.wait(0.22, { ambient: true }); }
      await S.wait(0.6, { ambient: true }); if (e.calisiyor || durum.mesgul) return;
      e.goster(e.son);
    };
    e.goster(['0', '0', '0']);
    return e;
  }

  // ---- Kakuhen multiplier plaque on the crown ----
  function plakaKur(kap) {
    const PX = root.PIXI, [x, y] = D.plaka, w = lay === 'port' ? 300 : 360, h = lay === 'port' ? 110 : 130;
    kap.position.set(x, y); kap.visible = false;
    const g = new PX.Graphics().roundRect(-w / 2, -h / 2, w, h, h * 0.3).fill({ color: 0x14061f, alpha: 0.92 }).roundRect(-w / 2, -h / 2, w, h, h * 0.3).stroke({ width: 8, color: 0x40e8ff });
    const isik = new PX.Sprite(S.doku.al('civi_isik')); isik.anchor.set(0.5); isik.blendMode = 'add'; isik.tint = 0x40e8ff; isik.width = w * 1.8; isik.height = h * 2.6; isik.alpha = 0.5;
    kap.addChild(isik, g);
    const p = { kap, deger: 1, yazi: null, h };
    p.kur = (v, vurgu) => {
      if (p.yazi) p.yazi.destroy({ children: true });
      p.yazi = rakam('neon', 'x' + v, h * 0.78); kap.addChild(p.yazi); p.deger = v;
      if (vurgu) { S.tween(0.5, (k, raw) => { const s = 1 + 0.35 * Math.sin(Math.PI * raw) * (1 - raw * 0.5); p.yazi.scale.set(s); isik.alpha = 0.5 + 0.5 * Math.sin(Math.PI * raw); }, S.ease.lin); }
    };
    p.kur(1);
    return p;
  }

  // ---- the oyabun: cut-out puppet; the lever sits under his lever hand ----
  function kuklaKur() {
    const P = D.pup, t = JSON.parse(JSON.stringify(kuklaTanim));
    for (const pr of t.parts) if (P[pr.name] !== undefined && typeof P[pr.name] === 'number') pr.rot = P[pr.name];
    kukla = S.Kukla.olustur(t, {});
    kukla.boyut(t.size[0] * P.p, t.size[1] * P.p);
    mak.kok.addChild(kukla.view);
    kukla.view.position.set(P.X - t.base[0] * P.p, P.Y - t.base[1] * P.p);
    kukla.on('*', e => kuklaOlay(e));
    kolYerlestir(); S.wait(0.05, { ambient: true }).then(() => { if (kukla) kolYerlestir(); });
  }
  const noktaM = (parca, lx, ly) => { const n = kukla.nokta(parca, lx, ly); return n ? { x: kukla.view.x + n.x, y: kukla.view.y + n.y } : null; };
  const yumrukNoktasi = () => noktaM('kolAltY', -432, -9);
  const topuzNoktasi = () => noktaM('kolAltK', -441, 76);
  function kolYerlestir() {
    const k = topuzNoktasi() || { x: D.kolYuva[0], y: D.kolYuva[1] }, s = lay === 'port' ? 0.5 : 0.62;
    mak.kolTaban.position.set(k.x, k.y); mak.kolTaban.scale.set(s); mak.kolKadran.position.set(k.x, k.y); mak.kolKadran.scale.set(s);
    // the dial turns behind the hand; the knob in the hand covers its ball
    mak.kolKadran.rotation = -0.2;
  }
  function kuklaOlay(e) {
    const ad = e && e.name, tur = e && e.type;
    if (tur === 'sfx') return;
    if (ad === 'yumruk') yumrukVur();
    else if (ad === 'kol') kolCevir();
    else if (ad === 'tekme') tekmeVur();
    else if (ad === 'maske') { kukla.boya('bas', { goster: false }); kukla.boya('basFever', { goster: true }); }
  }
  function yumrukVur() {
    SO.sayac.yumruk++;
    const p = D.pup.yumrukCam ? yumrukNoktasi() : { x: D.win[2] + 30, y: D.win[3] + 40 };
    if (!p) return;
    const h = new root.PIXI.Sprite(S.doku.al('cam_halka')); h.anchor.set(0.5); h.blendMode = 'add'; h.position.set(p.x, p.y); mak.efekt.addChild(h);
    S.tween(0.45, (k, raw) => { h.scale.set(0.4 + 1.2 * k); h.alpha = 0.9 * (1 - raw); }).then(() => h.destroy());
    // the glass shivers, every pin flickers once (show only)
    const o = mak.kok.position, ox = 0;
    S.tween(0.32, (k, raw) => { mak.kok.x = ox + Math.sin(raw * Math.PI * 6) * 7 * (1 - raw); }, S.ease.lin).then(() => { mak.kok.x = ox; });
    void o;
  }
  function kolCevir() { S.sfx('lever', {}); const a = mak.kolKadran.rotation; S.tween(0.5, (k, raw) => { mak.kolKadran.rotation = a - 0.9 * Math.sin(Math.PI * raw); }, S.ease.lin); }
  function tekmeVur() {
    SO.sayac.tekme++;
    S.Efekt.sarsinti(22, 0.7);
    const ox = mak.kok.x; S.tween(0.6, (k, raw) => { mak.kok.x = ox - 26 * Math.sin(raw * Math.PI * 5) * (1 - raw); mak.kok.rotation = -0.012 * Math.sin(raw * Math.PI * 4) * (1 - raw); }, S.ease.lin).then(() => { mak.kok.x = ox; mak.kok.rotation = 0; });
  }

  // ---------------------------------------------------------------------------------------------------------------------
  // 2. layout
  // ---------------------------------------------------------------------------------------------------------------------
  function diz() {
    const Y = S.yerlesim; if (!Y || !komp) return;
    const yeniLay = Y.layout === 'port' ? 'port' : 'land';
    if (yeniLay !== lay || !mak) { if (durum.mesgul && mak) durum.bekleyenKur = true; else { lay = yeniLay; makineKur(); arkaDiz(); } }
    arkaKapla();
    let f = { x: Y.gorunen.x, y: Y.gorunen.y, w: Y.gorunen.w, h: Y.gorunen.h * 0.86 };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - Y.x) / Y.k, y: (bolge.free.y - Y.y) / Y.k, w: bolge.free.w / Y.k, h: bolge.free.h / Y.k };
    const P = D.pup, sag = Math.max(D.W, P.X + 331.5 * P.p + 10);
    let s, cx;
    if (kurulan === 'land') {
      s = Math.min(f.h * 0.985 / D.H, f.w * 0.98 / (sag + 40));
      cx = f.x + f.w / 2; const sagKenar = cx + (sag - D.W / 2) * s, sinir = f.x + f.w - 6; if (sagKenar > sinir) cx -= sagKenar - sinir;
    } else { s = Math.min(f.w * 0.98 / D.W, f.h * 0.99 / D.H); cx = f.x + f.w / 2; }
    komp.scale.set(s); komp.position.set(cx - D.W / 2 * s, f.y + (f.h - D.H * s) / 2);
    SO.serbest = f;
    if (S.MANUAL) S.ciz && S.ciz();
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  // the machine's rectangle (cabinet) in CSS px; the tests compare it with the shell's free area
  function kutu() {
    const Y = S.yerlesim; if (!Y || !komp) return null; const s = komp.scale.x * Y.k;
    return { x: Y.x + komp.x * Y.k, y: Y.y + komp.y * Y.k, w: D.W * s, h: D.H * s, olcek: s, cep: G ? G.cepW * s : 0, pencereY: Y.height };
  }

  // ---------------------------------------------------------------------------------------------------------------------
  // ball paths: from the seed, a believable bounce through the pins that ends in the book's pocket (and through the tulip)
  // ---------------------------------------------------------------------------------------------------------------------
  function prng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const ADIM = 2.6;                                          // the furthest a bounce carries, in pin spacings
  const agirlik = dx => (dx < 0.7 ? 1 : dx < 1.7 ? 0.42 : 0.1);
  function erisim(r0, r1, hedef, yasak) {
    const R = G.rows, ok = [];
    ok[r1] = R[r1].pins.map(p => hedef(p) && !(yasak && yasak(p)));
    for (let r = r1 - 1; r >= r0; r--) ok[r] = R[r].pins.map(p => !(yasak && yasak(p)) && R[r + 1].pins.some((q, j) => ok[r + 1][j] && Math.abs(q.x - p.x) <= ADIM * G.sp));
    return ok;
  }
  function sec(rnd, liste, w) { let s = 0; for (const x of w) s += x; let v = rnd() * s; for (let i = 0; i < liste.length; i++) { v -= w[i]; if (v <= 0) return liste[i]; } return liste[liste.length - 1]; }
  function yuru(rnd, r0, r1, ok, basX) {
    const R = G.rows, yol = []; let x = basX;
    for (let r = r0; r <= r1; r++) {
      const ad = R[r].pins.filter((p, j) => ok[r][j] && (x === null || Math.abs(p.x - x) <= ADIM * G.sp));
      if (!ad.length) return null;
      const p = x === null ? ad[Math.floor(rnd() * ad.length)] : sec(rnd, ad, ad.map(q => agirlik(Math.abs(q.x - x) / G.sp)));
      yol.push(p); x = p.x;
    }
    return yol;
  }
  function yolCoz(ball) {
    const rnd = prng(ball.tohum >>> 0), R = G.rows, son = R.length - 1, pcx = G.cep.x[ball.cep];
    const cepte = p => Math.abs(p.x - pcx) <= G.sp * 0.62;
    let rA = -1; for (let r = 0; r < R.length; r++) if (R[r].y < G.lale.agiz - G.r * 0.8) rA = r;
    let rB = R.length; for (let r = R.length - 1; r >= 0; r--) if (R[r].y > G.lale.alt + G.r * 0.6) rB = r;
    let pinler = [];
    if (ball.lale) {
      // the last pin row above the tulip mouth: the nearest pins on either side (they may sit beside the lights' box)
      // the last pin row above the tulip mouth: the nearest pins that can be reached from the top (they may sit beside the lights' box)
      let okA = null;
      for (const k of [1.8, 2.6, 3.4, 4.2, 5, 6, 7]) { okA = erisim(0, rA, p => Math.abs(p.x - G.cx) <= k * G.sp && Math.abs(p.x - G.cx) >= 0.4 * G.sp); if (okA[0].some(Boolean)) break; }
      const a = yuru(rnd, 0, rA, okA, null);
      const okB = erisim(rB, son, cepte);
      const b = yuru(rnd, rB, son, okB, G.cx);
      if (!a || !b) return yolYedek(ball, rnd);
      pinler = a.concat([{ lale: true, x: G.cx, y: G.lale.agiz }], b);
    } else {
      // a ball that misses the tulip never hovers right over its mouth
      const yasak = p => p.r === rA && Math.abs(p.x - G.cx) < 0.7 * G.sp;
      const ok = erisim(0, son, cepte, yasak);
      pinler = yuru(rnd, 0, son, ok, null) || [];
      if (!pinler.length) return yolYedek(ball, rnd);
    }
    return dugumler(pinler, pcx, rnd, ball);
  }
  // fallback (never expected): straight fall into the pocket
  function yolYedek(ball, rnd) { return dugumler([{ x: G.cep.x[ball.cep], y: G.rows[G.rows.length - 1].y }], G.cep.x[ball.cep], rnd, ball); }
  // nodes with times: rail entry, pin contacts (ball resting on top of the pin), tulip, pocket
  function dugumler(pinler, pcx, rnd, ball) {
    const [x0, y0] = D.win, n = [], br = G.r, ilk = pinler[0];
    const cy = p => p.y - br - D.civi[0] * 0.35;
    let t = 0;
    n.push({ x: x0 + 34, y: y0 + (D.win[3] - y0) * 0.42, t, tip: 'ray', k1: { x: x0 + 6, y: y0 - 70 }, k2: { x: ilk.x - (ilk.x - x0) * 0.25, y: y0 - 10 } });
    t += 0.22 + 0.1 * Math.abs(ilk.x - x0) / D.W;
    let onceki = null;
    for (const p of pinler) {
      if (p.lale) { const dx = onceki ? Math.abs(p.x - onceki.x) / G.sp : 1; t += 0.16 + 0.04 * dx; n.push({ x: p.x, y: p.y, t, tip: 'lale', hop: G.ara * (0.35 + 0.12 * dx) }); t += 0.14; n.push({ x: p.x, y: G.lale.alt, t, tip: 'cikis' }); onceki = { x: p.x, y: G.lale.alt }; continue; }
      const dx = onceki ? Math.abs(p.x - onceki.x) / G.sp : 0;
      if (onceki) t += 0.066 + 0.028 * dx + 0.016 * rnd();
      n.push({ x: p.x + (rnd() - 0.5) * G.sp * 0.12, y: cy(p), t, tip: 'civi', pin: p, hop: onceki ? G.ara * (0.18 + 0.1 * dx) : 0 });
      onceki = p;
    }
    t += 0.16; n.push({ x: pcx, y: G.cep.y + G.cep.h * 0.18, t, tip: 'cep', hop: G.ara * 0.15 });
    t += 0.1; n.push({ x: pcx, y: G.cep.y + G.cep.h * 0.42, t, tip: 'batis' });
    return n;
  }
  function konum(n, t) {
    if (t <= n[0].t) return { x: n[0].x, y: n[0].y };
    for (let i = 0; i < n.length - 1; i++) {
      const a = n[i], b = n[i + 1]; if (t > b.t) continue;
      const u = (t - a.t) / Math.max(1e-6, b.t - a.t);
      if (a.tip === 'ray') { const v = 1 - u, x = v * v * v * a.x + 3 * v * v * u * a.k1.x + 3 * v * u * u * a.k2.x + u * u * u * b.x, y = v * v * v * a.y + 3 * v * v * u * a.k1.y + 3 * v * u * u * a.k2.y + u * u * u * b.y; return { x, y }; }
      const hop = b.hop || 0;
      return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u * u * 0.6 + (b.y - a.y) * u * 0.4 - 4 * hop * u * (1 - u) };
    }
    const z = n[n.length - 1]; return { x: z.x, y: z.y };
  }

  // ---------------------------------------------------------------------------------------------------------------------
  // a ball in flight
  // ---------------------------------------------------------------------------------------------------------------------
  const aktifToplar = new Set();
  function topYap(altin) {
    const PX = root.PIXI, v = new PX.Container(), d = G.top * (altin ? 1.18 : 1);
    const iz = new PX.Sprite(S.doku.al(altin ? 'iz_altin' : 'iz_gumus')); iz.anchor.set(0.5, 1); iz.alpha = altin ? 0.85 : 0.5; iz.blendMode = 'add';
    const hale = altin ? new PX.Sprite(S.doku.al('top_altin_hale')) : null;
    if (hale) { hale.anchor.set(0.5); hale.blendMode = 'add'; hale.width = hale.height = d * 2.6; v.addChild(hale); }
    const sp = new PX.Sprite(S.doku.al(altin ? 'top_altin' : 'top_gumus')); sp.anchor.set(0.5); sp.width = sp.height = d;
    const pr = new PX.Sprite(S.doku.al('top_parlama')); pr.anchor.set(0.5); pr.blendMode = 'add'; pr.width = pr.height = d * 0.7; pr.position.set(-d * 0.15, -d * 0.18); pr.alpha = 0.8;
    v.addChild(iz, sp, pr); mak.toplar.addChild(v);
    const o = { v, iz, sp, pr, hale, d, altin, etiket: null, yokEt() { aktifToplar.delete(o); if (!v.destroyed) v.destroy({ children: true }); } };
    aktifToplar.add(o); return o;
  }
  function koy(o, p, onceki, t) {
    o.v.position.set(p.x, p.y);
    const vx = p.x - onceki.x, vy = p.y - onceki.y, hiz = Math.hypot(vx, vy);
    o.iz.rotation = Math.atan2(vy, vx) - Math.PI / 2; o.iz.height = Math.min(o.d * 3.2, hiz * 2.2 + 2); o.iz.width = o.d * 0.8;
    if (o.hale) { const k = 1 + 0.12 * Math.sin(t * 9); o.hale.width = o.hale.height = o.d * 2.6 * k; }
    o.pr.alpha = 0.65 + 0.25 * Math.sin(t * 13 + o.d);
  }
  function civiParla(pin, altin) {
    const PX = root.PIXI, s = new PX.Sprite(S.doku.al('civi_isik')); s.anchor.set(0.5); s.blendMode = 'add'; s.tint = altin ? 0xffd34a : 0xcfe9ff; s.position.set(pin.x, pin.y + 4); s.width = s.height = G.sp * 1.1; mak.civiIsik.addChild(s);
    S.tween(0.28, (k, raw) => { s.alpha = 0.9 * (1 - raw); }, S.ease.lin).then(() => s.destroy());
    if (pin.sp) { const y0 = pin.y; S.tween(0.12, (k, raw) => { pin.sp.y = y0 + 2.5 * Math.sin(Math.PI * raw); }, S.ease.lin).then(() => { pin.sp.y = y0; }); }
  }
  /* one ball from launch to pocket. ball: the book's Ball. opts.isikla(ball, top): awaited while the ball sits in the tulip.
     Resolves after the ball sinks into its pocket (its win is reported by the caller). */
  async function topOynat(ball, opts) {
    if (!mak) return;
    const n = yolCoz(ball), o = topYap(!!ball.altin), son = n[n.length - 1].t;
    SO.sayac.top++;
    S.sfx(ball.altin ? 'gold_ball' : 'launch', {});
    let i = 0, onceki = { x: n[0].x, y: n[0].y };
    const parca = async (t0, t1) => {
      await S.tween(t1 - t0, (k, raw) => {
        if (o.v.destroyed) return; const t = t0 + (t1 - t0) * raw, p = konum(n, t); koy(o, p, onceki, t); onceki = p;
        while (i < n.length && n[i].t <= t) { const d = n[i]; if (d.tip === 'civi') { civiParla(d.pin, ball.altin); if (Math.random() < 0.55) S.sfx('pin', { vol: 0.5 }); } i++; }
      }, S.ease.lin);
    };
    const laleI = n.findIndex(d => d.tip === 'lale');
    if (laleI > 0) {
      await parca(0, n[laleI].t);
      // into the cup: the leaves throw open, the ball sits in the tulip while the lights spin
      SO.sayac.lale++; lale.oyna('win'); S.sfx('tulip_in', {});
      o.v.position.set(G.cx, G.lale.y - G.r * 0.2); o.iz.height = 1;
      if (opts && opts.isikla) await opts.isikla(ball, o);
      await parca(n[laleI].t, son);
    } else await parca(0, son);
    // into the pocket
    if (!o.v.destroyed) { await S.tween(0.1, (k) => { o.v.scale.set(1 - 0.5 * k); o.v.alpha = 1 - k; }, S.ease.lin); }
    o.yokEt();
    return true;
  }
  function cepCal(ball, deger) {
    const cp = cepler[ball.cep]; if (!cp || !cp.aktor) return;
    const v = cp.deger;
    if (deger > 0) { cp.aktor.oyna('win'); S.sfx(v >= 10 ? 'pocket_high' : v >= 1 ? 'pocket_mid' : 'pocket_low', { tier: deger >= 1000 ? 3 : deger >= 200 ? 2 : 1 }); }
    else { cp.aktor.oyna('land'); S.sfx('pocket_out', {}); }
    // a flash of light out of the pocket
    const PX = root.PIXI, s = new PX.Sprite(S.doku.al('civi_isik')); s.anchor.set(0.5); s.blendMode = 'add'; s.tint = ball.altin ? 0xffd34a : v >= 10 ? 0xff3fd0 : v >= 1 ? 0x34f2ff : 0xcfe0ff;
    s.position.set(G.cep.x[ball.cep], G.cep.y + G.cep.h * 0.3); s.width = G.cepW * 1.6; s.height = G.cepW * 1.2; mak.efekt.addChild(s);
    S.tween(deger > 0 ? 0.6 : 0.3, (k, raw) => { s.alpha = (deger > 0 ? 0.95 : 0.4) * (1 - raw); }, S.ease.lin).then(() => s.destroy());
  }
  // a painted "x5" / "x10" tag that rides the ball from the tulip to its pocket, then stamps there
  function etiketTak(o, metin, renk) {
    const y = rakam('neon', metin, G.top * 1.1); y.position.set(0, -G.top * 1.05); o.v.addChild(y); o.etiket = y;
    S.tween(0.3, (k) => y.scale.set(0.3 + 0.7 * k), S.ease.back); void renk;
  }
  function damga(x, y, metin, mat, h) {
    const r = rakam(mat || 'neon', metin, h || G.cepW * 0.5); r.position.set(x, y); mak.efekt.addChild(r);
    return S.tween(1.1, (k, raw) => { r.scale.set(raw < 0.2 ? 0.4 + 3.4 * raw : 1.08 - 0.08 * Math.min(1, (raw - 0.2) * 3)); r.y = y - 26 * raw; r.alpha = raw > 0.7 ? (1 - raw) / 0.3 : 1; }, S.ease.lin).then(() => r.destroy({ children: true }));
  }

  // ---------------------------------------------------------------------------------------------------------------------
  // 3. the event player
  // ---------------------------------------------------------------------------------------------------------------------
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  // the lights for one tulip entry; queued in ball order so the Kakuhen multiplier always counts in the book's order
  function isikSirasi(ozel) {
    return (ball, o) => {
      const is = ekranSira.then(() => isikGoster(ball, o, ozel));
      ekranSira = is.catch(() => {});
      return is;
    };
  }
  async function isikGoster(ball, o, ozel) {
    if (st && st.gec) { if (ozel === 'kakuhen' && plaka) plaka.kur(ball.carpan); ekran.goster(ball.makara || ekran.son); return; }
    const hizli = durum.turbo > 0 || durum.hizli;
    await ekran.cevir(ball.makara || ['C', 'M', 'Y'], { hizli });
    SO.isikLog.push([ball.i, ekran.son.join(''), ozel === 'kakuhen' ? ball.carpan : null]);
    const s = ball.sonuc;
    if (s === 'reach') { S.sfx('reach_win', {}); etiketTak(o, 'x5'); ekran.vurgula(0xff2fd0, 0.7); }
    else if (s === 'uc') { S.sfx('three_same', {}); etiketTak(o, 'x10'); ekran.vurgula(ISIK_RENK[ball.makara[0]] || 0xff2fd0, 1); if (kukla) kukla.tepki('react_small'); }
    else if (s === 'fever') { S.sfx('fever_hit', {}); ekran.vurgula(0xff2fd0, 1.2); isinPatla(0xff2fd0); if (kukla) kukla.tepki('react_big'); st.tetik = (st.tetik || 0) + 1; }
    else if (s === 'kakuhen') { S.sfx('kakuhen_hit', {}); ekran.vurgula(0xffd34a, 1.3); isinPatla(0xffd34a); if (kukla) kukla.tepki('react_big'); if (ozel === 'fever') etiketTak(o, 'x10'); }
    else if (s === 'altin') { S.sfx('kakuhen_hit', {}); ekran.vurgula(0xffd34a, 1.3); isinPatla(0x40e8ff); }
    else ekran.vurgula(0x8a7aa0, 0.25);
    if (ozel === 'kakuhen' && plaka && ball.carpan !== plaka.deger) { S.sfx('mult_up', { tier: ball.carpan >= 20 ? 3 : 1 }); plaka.kur(ball.carpan, true); }
    await S.wait(hizli ? 0.05 : 0.1);
  }
  function isinPatla(renk) {
    const E = G.ekran, gl = mak.kok.toGlobal(new root.PIXI.Point(E.x + E.w / 2, E.y + E.h / 2)), p = S.katman.efekt.toLocal(gl);
    const h = S.Efekt.isinlar(p.x, p.y, { yaricap: 260 * komp.scale.x / 0.45, renk, alfa: 0.55, sure: 1.4 });
    S.Efekt.patlat('kivilcim', p.x, p.y, { adet: 26, renk: [0xffffff, renk] });
    return h;
  }
  async function topGrubu(balls, ozel, hooks, araSn) {
    const isikla = isikSirasi(ozel);
    const isler = balls.map((b, k) => (async () => {
      await S.wait(k * araSn);
      if (ozel && (k % 4 === 0) && kukla && kukla.durum === 'idle') kukla.tepki('kol');
      await topOynat(b.ball, { isikla });
      SO.inis.push([b.ball.i, b.ball.cep, !!b.ball.lale]);
      cepCal(b.ball, b.ball.deger);
      if (b.ball.deger > 0) {
        st.toplam = Math.min(root.Motor.WINCAP, st.toplam + b.ball.deger); hooks.win({ total: st.toplam });
        const x = b.ball.deger / 100;
        if (kukla && x >= 10) kukla.tepki('react_big'); else if (kukla && x >= 2 && kukla.durum === 'idle') kukla.tepki('react_small');
      }
    })());
    await Promise.all(isler);
  }

  const OLAY = {
    // one DROP: the oyabun thumps the glass and turns the lever, 5 balls go in a short burst
    async drop(e, sonraki, hooks) {
      hooks.spinStart({ first: true, free: false });
      SO.sayac.drop = (SO.sayac.drop || 0) + 1;
      if (kukla) { kukla.bak(G.cx, G.rows[2].y); kukla.tepki('drop'); }
      await S.wait(0.26);
      await topGrubu(e.balls.map(ball => ({ ball })), null, hooks, durum.turbo === 2 ? 0.1 : 0.16);
      if (kukla) kukla.bak(null);
      if (st.toplam === 0 && !e.balls.some(b => b.sonuc !== 'yok' && b.sonuc !== 'reach') && kukla) kukla.tepki('sad');
      hooks.spinEnd({ win: e.win, total: st.toplam });
    },
    /* a special round is shown INSIDE the scene (owner, 1 Dec: "it turns into a slot"): no intro card and no counter. The light
       changes, the oyabun reacts, the round's picture flashes on the glass and its name shows for a moment; the live TOTAL x keeps
       counting. The shell's bonus hooks are not used (no free-spin session); slam still hurries the whole round. */
    async bonusStart(e, sonraki, hooks) {
      st.ozel = { kind: e.kind, tablo: e.tablo, toplam: 0 }; st.tabanKazanc = st.toplam;
      if (root.Ses && root.Ses.isit) root.Ses.isit(['bonus_intro', 'music:' + (e.kind === 'jackpot' ? 'gizli' : 'bonus')]);
      if (e.kind === 'jackpot') {
        // the oyabun kicks the machine: the biggest moment of the game
        if (kukla) kukla.tepki('kick');
        await S.wait(0.6); S.sfx('jackpot', {});
      }
      await bonusGecis(e, true);
    },
    bonusBall(e, sonraki, hooks) {
      // collected: a feature's balls fly together (launched in order), see oynat()
    },
    wincap(e, sonraki, hooks) { st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); S.Efekt.sarsinti(14, 0.6); },
    async bonusEnd(e, sonraki, hooks) {
      if (e.tamamlama > 0) {
        // Oyabun's Jackpot top-up to 300x (written in the rules): the oyabun slaps the difference on
        st.toplam = Math.min(root.Motor.WINCAP, st.toplam + e.tamamlama);
        if (kukla) kukla.tepki('react_big'); S.sfx('topup', {}); await damga(G.cx, G.ekran.y + G.ekran.h + G.ara, 'x300', 'neon', G.cepW * 0.9);
        hooks.win({ total: st.toplam });
      }
      say('ozelSon');
      // the closing beat of the round: rays out of the lights, the oyabun reacts to the size of the special round
      if (!S.saat.slamming) { isinPatla(RENK[e.kind]); if (kukla) kukla.tepki(e.win >= 5000 ? 'react_big' : 'react_small'); await S.wait(0.5); }
      await bonusGecis(e, false, sonraki);
      st.ozel = null;
    },
    async finalWin(e, sonraki, hooks) { const kart = hooks.final({ win: e.win }); if (st.kartli) await kart; else await kutla(e.win / 100, kart); },
  };

  async function oynat(round, hooks, ctx) {
    const ev = round.events || [];
    st = { toplam: 0, ozel: null, tavan: false, gec: false, kartli: false, ctx: ctx || {} };
    durum.mesgul = true; SO.sayac.tur++; SO.inis = []; SO.isikLog = []; S.saat.skip(false); S.saat.slam(false); ekranSira = Promise.resolve();
    try {
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i];
        if (e.type === 'bonusBall') {
          // the run of bonusBall events of this feature: launched in book order, flying together
          const grup = []; let j = i;
          while (j < ev.length && ev[j].type === 'bonusBall') { grup.push({ ball: ev[j].ball }); j++; }
          say('bonusBall');
          const kind = e.kind, ara = kind === 'jackpot' ? 0.2 : 0.3;
          await topGrubu(grup, kind, hooks, (durum.turbo === 2 ? 0.5 : durum.turbo || durum.hizli ? 0.7 : 1) * ara);
          i = j - 1; continue;
        }
        const h = OLAY[e.type]; say(e.type);
        if (h) await h(e, ev[i + 1], hooks); else console.warn('sahne-oyun: no handler for event "' + e.type + '"');
      }
    } finally {
      durum.mesgul = false; S.saat.skip(false); S.saat.slam(false); if (kutlama) kutlaBitir();
      for (const o of [...aktifToplar]) o.yokEt();
      if (kukla && kukla.durum === 'anticipate') kukla.birak();
      if (durum.bekleyenKur) { durum.bekleyenKur = false; diz(); }
    }
  }

  // ---------------------------------------------------------------------------------------------------------------------
  // 4. feature looks and celebrations
  // ---------------------------------------------------------------------------------------------------------------------
  const RENK = { fever: 0xff2fd0, kakuhen: 0x40e8ff, jackpot: 0xffc83a };
  async function bonusGecis(e, ac, sonraki) {
    const kind = e.kind;
    if (!(!ac && sonraki && sonraki.type === 'bonusStart')) SO.sayac.gecis++;
    if (ac) {
      S.sfx('bonus_intro', {});
      if (kukla && kind !== 'jackpot') kukla.tepki('bonus');
      await S.Efekt.gecis.parlama({ renk: RENK[kind], orta: () => { bonusGorunum(kind, false); if (root.Ses && root.Ses.muzik) root.Ses.muzik(kind === 'jackpot' ? 'gizli' : 'bonus'); } });
      if (SO.duyur) SO.duyur(kind);
      await kartParla(kind);
    } else {
      const devam = sonraki && sonraki.type === 'bonusStart';
      if (devam) return;                                   // Fever -> Kakuhen: the next feature's entry changes the look
      S.sfx('bonus_outro', {});
      await S.Efekt.gecis.parlama({ renk: 0x1a0b26, orta: () => { tabanGorunum(); if (root.Ses && root.Ses.muzik) root.Ses.muzik('base'); } });
    }
  }
  // the special round's own picture flashes on the glass for a moment (no text, no counter, no button)
  async function kartParla(kind) {
    const PX = root.PIXI, tx = S.doku.al('kart_' + kind), sp = new PX.Sprite(tx), [x0, y0, x1, y1] = D.win, h = (y1 - y0) * 0.8;
    sp.anchor.set(0.5); sp.position.set((x0 + x1) / 2, (y0 + y1) / 2); mak.efekt.addChild(sp);
    const k = h / tx.height, isin = isinPatla(RENK[kind]);
    await S.tween(1.25, (v, raw) => { const a = raw < 0.18 ? raw / 0.18 : raw > 0.75 ? (1 - raw) / 0.25 : 1; sp.alpha = a; sp.scale.set(k * (raw < 0.18 ? 0.6 + 0.45 * (raw / 0.18) : 1.05 - 0.05 * Math.min(1, (raw - 0.18) / 0.3))); }, S.ease.lin);
    sp.destroy(); void isin;
  }
  function bonusGorunum(kind, yeniden) {
    durum.bonus = kind;
    const bgk = kind === 'kakuhen' ? 'bg_kakuhen_' + D.bg : kind === 'fever' ? 'bg_fever_' + D.bg : 'bg_fever_' + D.bg;
    arka.bgOzel.texture = S.doku.al(bgk); arka.bgOzel.alpha = kind === 'jackpot' ? 0.55 : 1; arkaKapla();
    arka.isik.alpha = kind === 'jackpot' ? 0.8 : 0; if (kind === 'jackpot') { arka.isik.tint = 0xffffff; const g = S.yerlesim.gorunen; arka.isik.position.set(g.x + g.w / 2, g.y + g.h * 0.45); }
    const tb = st && st.ozel ? st.ozel.tablo : 'medium', kat = kind === 'jackpot' ? 30 : 2;
    cepleriYaz(tb, kat, !!yeniden);
    lale.oyna('acik', { loop: true, gecis: 0.4 });
    if (plaka) { plaka.kap.visible = kind === 'kakuhen'; plaka.kur(1); }
    mak.halo.tint = RENK[kind];
    if (kukla && kind !== 'jackpot') { kukla.boya('bas', { goster: false }); kukla.boya('basFever', { goster: true }); }
    if (!yeniden) S.Efekt.gecis.renk(RENK[kind], { guc: 0.1, vinyet: 0.35, sure: 0.4 });
  }
  function tabanGorunum() {
    durum.bonus = null;
    arka.bgOzel.alpha = 0; arka.isik.alpha = 0;
    cepleriYaz(st && st.ctx && st.ctx.mode ? riskOf(st.ctx.mode) : tablo, 1, false);
    lale.oyna('idle', { loop: true, gecis: 0.4 });
    if (plaka) plaka.kap.visible = false;
    mak.halo.tint = 0xff3fd0;
    if (kukla) { kukla.boya('bas', { goster: null }); kukla.boya('basFever', { goster: null }); }
    S.Efekt.renkKatmani().sifirla(0.4);
    ekran.goster(['0', '0', '0']);
  }
  const riskOf = mode => (/^low/.test(mode) ? 'low' : /^high/.test(mode) ? 'high' : 'medium');
  // the pockets follow the player's choice of risk while idle (oyun.js calls this from oyun.secildi)
  function risk(mode) { if (durum.mesgul || durum.bonus) return; const r = riskOf(mode); if (r !== tablo || cepKatGoster !== 1) cepleriYaz(r, 1, false); }

  /* kutla(x, kart): behind the shell's card, the tray spills silver balls and soft rays rise behind the machine */
  async function kutla(x, kart) {
    if (!(x >= SO.esikler.big) || st.gec) { await kart; return; }
    SO.sayac.kutlama++;
    const tgl = mak.kok.toGlobal(new root.PIXI.Point(D.tepsi[0], D.tepsi[1] - 60)), tp = S.katman.efekt.toLocal(tgl);
    const mgl = mak.kok.toGlobal(new root.PIXI.Point(D.W / 2, (D.win[1] + D.win[3]) / 2)), m = S.katman.sahne.toLocal(mgl);
    if (kukla) kukla.tepki('react_big'); S.sfx('bigwin', { tier: x >= SO.esikler.epic ? 4 : x >= SO.esikler.mega ? 3 : 2 });
    kutlama = { isin: S.Efekt.isinlar(m.x, m.y, { yaricap: 560 * komp.scale.x / 0.45, renk: 0xff6ad8, alfa: 0.45, katman: S.katman.arka }), cesme: S.Efekt.paraCesmesi(tp.x, tp.y, { kazanc: x, sure: 30, doku: 'top_gumus', kenar: 'top_gumus' }) };
    S.Efekt.sarsinti(x >= SO.esikler.epic ? 10 : 5, 0.4);
    try { await kart; } finally { kutlaBitir(); }
  }
  function kutlaBitir() { const k = kutlama; kutlama = null; if (!k) return; if (k.cesme && k.cesme.durdur) k.cesme.durdur(); if (k.isin) k.isin.kapat(0.4); }

  // ---- what the shell tells the stage ----
  function slam() { if (!st || st.slam) return; st.slam = true; S.saat.slam(true); }
  function skip() { if (!st || !st.ozel) return; st.gec = true; S.saat.skip(true); }
  function hiz(carpanK, durumNo, quick) {
    durum.turbo = durumNo | 0; durum.hizli = !!quick;
    S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 3.4 : durum.turbo === 1 ? 1.7 : 1) * (quick && !durum.turbo ? 1.25 : 1));
  }
  function bosta(d) { if (kukla && d === 'bosta' && kukla.durum !== 'idle' && kukla.durum !== 'react_big') kukla.birak(); }

  // the glass light sweep (the machine is the largest thing on screen: it must live): a broad soft band crosses the glass,
  // 2.6 s of every 4 s, on the ambient clock (in ortamTik)
  function camSupurTik(t) {
    if (!mak || !mak.supur || mak.supur.destroyed) return;
    const [x0, y0, x1, y1] = D.win, s = mak.supur, f = (t % 4) / 2.6;
    if (f >= 1) { s.alpha = 0; return; }
    s.position.set(x0 - 160 + (x1 - x0 + 320) * f, (y0 + y1) / 2); s.alpha = 0.2 * Math.sin(Math.PI * f);
  }

  Object.assign(SO, { yenidenKur: () => { makineKur(); diz(); }, yumruk: () => yumrukNoktasi(), topuz: () => topuzNoktasi(), yukle, yerlestir, oynat, slam, skip, hiz, bosta, kutu, risk, OLAY, DUZEN, yolCoz: b => yolCoz(b), topOynat, cepleriYaz });
  Object.defineProperties(SO, { maskot: { get: () => kukla }, kukla: { get: () => kukla }, durum: { get: () => durum }, ekran: { get: () => ekran }, lale: { get: () => lale },
    geo: { get: () => G }, duzen: { get: () => lay }, cepler: { get: () => cepler }, plaka: { get: () => plaka }, mak: { get: () => mak } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
