/* sahne-oyun.js — Krampus Hamper (AW35): the stage (kits/sahne) and the event player.
     1. loading and building     the ice cave, the blood-red wicker hamper (frame), the board (Sahne.Tahta drop mode), Krampus
                                 (Sahne.Kukla cut-out puppet, game/assets/maskot.json) leaning on the hamper's right side, the lid tag(s)
     2. layout                   16:9: logo left, hamper, Krampus right; 9:16: logo on top, the same group under it
     3. sound bridge             board core names -> the game's pack (game/assets/ses), the shell's moments (Kabuk.ses)
     4. SahneOyun.oynat()        one handler per engine event (math/OLAYLAR.md), in the book's order
     5. transitions, The Hamper collect, celebrations
     6. bonus intro / total scenes (oyun.bonusGiris, oyun.sayimSahnesi; ui-core API.md section 3)
   Amounts are 1/100 of the bet. Money on the stage is written only through SahneOyun.para (the shell's formatter, wins exact).
   Development switches: sahneHiz=<n> (stage clock x n).                                                                  */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const PX = () => root.PIXI, E = () => root.Motor;
  const SEMBOLLER = ['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1', 'S', 'C1', 'C2', 'C3', 'X'];
  const COLS = 8;
  // the hamper (group units = the 16:9 stage at group scale 1): frame 290..990 x 30..624, grid 332..948 x 118..580 (8 x 6 at 77)
  const CER = { x0: 290, x1: 990, top: 30, rimH: 93, wallW: 50, botH: 48, gx: 332, gy: 118, gw: 616, gh: 462 };
  const ICERIK = { x0: 268, x1: 1278, y0: 0, y1: 628 };          // everything of the group (frame + Krampus) in group units
  const NECK = [1125, 215];                                       // Krampus's puppet origin (art/maskot.py)
  const TAG_X = { tek: [640], cift: [492, 788] }, TAG_Y = 26, TAG_W = 150;
  const IZ = { L1: 0x5fe0ff, L2: 0x7dff6a, L3: 0xc47bff, L4: 0xff5040, L5: 0xffc93a, H5: 0xf0d6ff, H4: 0xffa24a, H3: 0xff4a5a, H2: 0x5aff9a, H1: 0x6ab0ff, S: 0xffd36a };
  const WIN_SES = { H5: 'win_birch', H4: 'win_ginger', H3: 'win_stocking', H2: 'win_gift', H1: 'win_soldier' };
  const BONUS = {   // each bonus: its own light, plate, name and music
    night: { renk: 0xff7a3a, ton: [0x6a2010, 0.16, 0.38], muzik: 'bonus', ses: 'sig_night', bg: 'bg_night', ad: 'ad_night' },
    sleigh: { renk: 0xb070ff, ton: [0x2a1050, 0.24, 0.46], muzik: 'bonus', ses: 'sig_sleigh', bg: 'bg_sleigh', ad: 'ad_sleigh' },
    long: { renk: 0x9fb0ff, ton: [0x201050, 0.3, 0.5], muzik: 'hidden', ses: 'sig_long', bg: 'bg_long', ad: 'ad_long' },
  };
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));
  const OLAY_SES = {   // engine event -> the sounds its handler plays (tools/checks.js kurulum checks them against the manifests)
    lash: ['sig_lash', 'krampus_laugh'], mystery: ['sig_mystery'],
    reveal: ['spin_start', 'col_stop', 'coal_land', 'hamper_land', 'bell_land_1', 'bell_land_2', 'bell_land_3', 'antic_loop', 'antic_miss', 'krampus_ooh'],
    clusterWin: ['cluster_mark', 'win_low_1', 'win_low_2', 'win_low_3', 'win_birch', 'win_ginger', 'win_stocking', 'win_gift', 'win_soldier', 'pop_ice'],
    tumble: ['tumble_fall'], tagUp: ['tag_up', 'tag_tier'], collect: ['collect_swipe', 'coal_fly', 'hamper_thud', 'collect_total', 'tag_up', 'tag_tier', 'krampus_growl'],
    spinEnd: ['coal_fizzle'], fsTrigger: ['bonus_trigger', 'bonus_wipe', 'sig_night', 'sig_sleigh', 'sig_long', 'music:bonus', 'music:hidden'],
    fsSpin: [], retrigger: ['retrigger'], overtime: ['overtime'], floorTopUp: ['collect_total'], fsEnd: ['bonus_exit', 'music:base'], wincap: ['max_win'],
    finalWin: ['bigwin_1', 'bigwin_2', 'bigwin_3', 'count_loop', 'count_end'],
  };
  const SO = { hazir: false, para: v => String(v), esikler: { big: 20, mega: 50, epic: 200 }, OLAY_SES, CER, NECK,
    sayac: { tur: 0, olay: {}, kutlama: 0, gecis: 0, toplama: 0, sonen: 0, tagUp: 0, kor: 0, beklenti: 0, bosta: 0, kayip: 0, kuzgun: 0, lash: 0, mystery: 0, sondur: 0 }, sesGunluk: {} };
  let Y = null, tahta = null, krampus = null, grup = null, cerceve = null, zemin = null, tahtaKap = null, logo = null, bolge = null;
  let rakam = null, arka = null, st = null, kutlama = null, etiketler = [];
  const durum = { bonus: null, turbo: 0, hizli: false, mesgul: false, satir: 6, port: false, k: 1, muzik: 'base', lid: null };
  const turboMu = () => durum.turbo > 0 || durum.hizli;
  const T = s => (turboMu() ? s * 0.5 : s);
  const ZIL_NOKTA = [-150, -125];                                             // the bell's centre in armBell's part units
  const ef = (kap, x, y) => S.katman.efekt.toLocal(kap.toGlobal({ x, y }));
  const grupEf = (x, y) => ef(grup, x, y);
  const hucreEf = (c, r) => tahta.cellIn(c, r, S.katman.efekt);
  const kopya = b => b.map(c => c.slice());
  // the board after a tumble: per column the new symbols (top to bottom) above the survivors (OLAYLAR.md "tumble")
  const dusmeTahtasi = (onceki, kalkan, drop) => onceki.map((col, c) => (drop[c] || []).concat(col.filter((id, r) => !kalkan.has(c * 10 + r))));
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  const spr = (key, w, o) => { const s = new (PX().Sprite)(S.doku.al(key)); s.anchor.set((o && o.ax != null) ? o.ax : 0.5, (o && o.ay != null) ? o.ay : 0.5); if (w) s.scale.set(w / s.texture.width); return s; };
  const kat = v => { const x = v / 100; return (Math.round(x * 100) / 100).toString(); };      // 1/100 bet -> "0.2", "25"

  // =====================================================================================================================
  // 1. loading and building
  // =====================================================================================================================
  const DOSYALAR = ['bg/far', 'bg/lantern', 'bg/icicles_a', 'bg/icicles_b', 'bg/raven_sit', 'bg/raven_fly', 'bg/gifts_a', 'bg/gifts_b', 'bg/sleigh', 'bg/frost_puff', 'bg/ember', 'bg/snowflake',
    'board/rim', 'board/bottom', 'board/wallL', 'board/wallR', 'board/cornerL', 'board/cornerR', 'board/tag', 'logo/logo',
    'fx/glow_ember', 'fx/glow_violet', 'fx/ice', 'fx/slash', 'fx/smoke', 'fx/spark', 'fx/star', 'amblem/moon']
    .concat(SEMBOLLER.filter(id => id[0] !== 'C' || id === 'C1').map(id => 'sym/' + id), ['sym/C2', 'sym/C3', 'sym/TAG'],
      ['torso', 'chain', 'armBell', 'upR', 'birch', 'handR', 'upL', 'furL', 'furR', 'head', 'jaw', 'jaw_laugh', 'jaw_closed', 'lidL', 'lidR', 'browL', 'browR', 'handL'].map(n => 'maskot/' + n));

  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: 0x0c1420 });
    S.saat.setSpeed(HIZ);
    ilerleme(0.1);
    SO.dokular = await S.doku.yukle({ taban: 'assets/art/', dosyalar: DOSYALAR, atlaslar: [] });
    ilerleme(0.55);
    const oku = async yol => { const r = await fetch(yol); if (!r.ok) throw new Error('not found: ' + yol); return r.json(); };
    const [mt, ...defs] = await Promise.all(['assets/maskot.json'].concat(SEMBOLLER.map(id => 'assets/semboller/' + id + '.json')).map(oku));
    SEMBOLLER.forEach((id, i) => S.Sembol.tanimla(id, defs[i]));
    SO.maskotTanim = mt;
    rakam = await rakamAtlasi(o.ui || 'ui/');
    S.Efekt.dokuKoy('para', S.doku.al('ember'));
    ilerleme(0.75);
    arkaKur(); grupKur(mt); tahtaKur(6); bostaSira(); hayatKur();
    S.dinle('fit', diz); diz();
    S.test.kaydet('oyun', () => ({ bonus: durum.bonus, turbo: durum.turbo, mesgul: durum.mesgul, sayac: SO.sayac, maskot: krampus ? krampus.durum : null,
      satir: durum.satir, lid: durum.lid, kutlama: !!kutlama, kutu: kutu(), muzik: durum.muzik, port: durum.port, etiket: etiketler.map(e => e.deger) }));
    ilerleme(1); SO.hazir = true;
    girisYukle();
  }

  // the kit's painted numerals (ui/gorunum/boya/rakam.webp): digits, x, $, comma, point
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
  /* a number in the painted numerals with a thick dark outline (eight dark copies) and a drop shadow: readable on coal, wicker,
     parchment and snow. Same API as a number view (kur, say, metin) */
  function konturSayi(yuk, o) {
    const P = PX(), view = new P.Container(), op = Object.assign({ hizala: 0.5 }, o || {});
    const yap = () => sayi(yuk, op);
    const golge = yap(); golge.view.tint = 0x000000; golge.view.alpha = 0.6; golge.view.position.set(yuk * 0.06, yuk * 0.09);
    const kontur = [];
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, k = yap(); k.view.tint = 0x1a0806; k.view.position.set(Math.cos(a) * yuk * 0.09, Math.sin(a) * yuk * 0.09); kontur.push(k); }
    const on = yap(), hepsi = [golge, ...kontur, on];
    for (const k of hepsi) view.addChild(k.view);
    const r = { view, on, get metin() { return on.metin; }, get deger() { return on.deger; },
      kur(v) { for (const k of hepsi) k.kur(v); return r; },
      say(a, b, q) { const q2 = Object.assign({}, q || {}); delete q2.ses; return Promise.all(hepsi.map(k => k.say(a, b, k === on ? q : q2))); },
      yokEt() { if (!view.destroyed) view.destroy({ children: true }); } };
    return r;
  }
  const paraMetni = h => String(SO.para(h)).replace(/[^0-9.,$€GCS ]/g, '').trim();

  /* ---- background: the frosted ice cave, big and slow motion, no flicker
     - the plate drifts and breathes slowly (a floating camera); a wide pale light band sweeps the ice arch every ~14 s
     - icicles hang in front (deeper parallax), a lantern sways at the left; snow drifts down; ember glows breathe on the floor
     - every 8-15 s a raven: flies across the cave, or lands on the hamper's left corner, sits and flies off
     - the bottom (the bar's strip) is a calm dark floor band so the bar sits on a quiet base */
  const ZEMIN = { renk: 0x0a0d16, alfa: 0.86 };
  function zeminDoku() {
    const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    for (let i = 0; i <= 16; i++) { const u = i / 16, e = u * u * (3 - 2 * u); gr.addColorStop(u, 'rgba(255,255,255,' + (e * ZEMIN.alfa).toFixed(3) + ')'); }
    g.fillStyle = gr; g.fillRect(0, 0, 4, 256); return PX().Texture.from(c);
  }
  function arkaKur() {
    const P = PX(), K = S.katman.arka;
    arka = { kap: new P.Container(), plaka: spr('far', 1280, { ax: 0, ay: 0 }) };
    arka.kap.label = 'arka'; K.addChild(arka.kap); arka.kap.addChild(arka.plaka);
    // the light band across the ice arch (behind the props)
    arka.bant = new P.Sprite(S.Efekt.doku('bant') || S.Efekt.doku('yumusak')); arka.bant.anchor.set(0.5); arka.bant.blendMode = 'add'; arka.bant.tint = 0xcfefff; arka.bant.alpha = 0.16;
    arka.bant.width = 260; arka.bant.height = 900; arka.bant.rotation = 0.35; arka.kap.addChild(arka.bant);
    // ember glows on the cave floor (left and right heaps)
    arka.kor = [[110, 560, 230], [1180, 600, 210], [700, 690, 170]].map(([x, y, w]) => { const g = spr('glow_ember', w); g.blendMode = 'add'; g.alpha = 0.35; g.position.set(x, y); arka.kap.addChild(g); return g; });
    arka.fener = spr('lantern', 92, { ax: 0.5, ay: 0.02 }); arka.fener.position.set(120, -6);
    arka.fenerIsik = spr('glow_ember', 240); arka.fenerIsik.blendMode = 'add'; arka.fenerIsik.alpha = 0.4; arka.fenerIsik.position.set(120, 150);
    arka.kap.addChild(arka.fenerIsik, arka.fener);
    arka.buz = [spr('icicles_a', 520, { ax: 0.5, ay: 0 }), spr('icicles_b', 200, { ax: 0.5, ay: 0 })];
    arka.buz[0].position.set(980, -14); arka.buz[1].position.set(330, -10); arka.buz.forEach(b => { b.alpha = 0.92; arka.kap.addChild(b); });
    arka.hediye = [spr('gifts_b', 230, { ax: 0.5, ay: 1 })]; arka.hediye[0].position.set(120, 650); arka.kap.addChild(arka.hediye[0]);
    arka.kuzgun = new P.Container(); arka.kuzgun.label = 'kuzgun'; arka.kap.addChild(arka.kuzgun);
    arka.zemin = new P.Sprite(zeminDoku()); arka.zemin.label = 'zeminKoyu'; arka.zemin.tint = ZEMIN.renk;
    arka.zeminAlt = new P.Sprite(P.Texture.WHITE); arka.zeminAlt.label = 'zeminKoyuAlt'; arka.zeminAlt.tint = ZEMIN.renk; arka.zeminAlt.alpha = ZEMIN.alfa;
    // cold cave mist: two broad strips drifting across the cave walls behind the hamper (big, slow background motion)
    arka.sis = [S.Efekt.ortam.sis({ y: 130, yukseklik: 300, hiz: 17, alfa: 0.3, renk: 0xd8efff, katman: arka.kap }),
      S.Efekt.ortam.sis({ y: 380, yukseklik: 240, hiz: -13, alfa: 0.26, renk: 0xc4e2ff, kat: 1, katman: arka.kap })];
    arka.kap.addChild(arka.kuzgun);
    K.addChild(arka.zemin, arka.zeminAlt);
    arka.ruh = S.Efekt.renkKatmani();
    S.every((dt, t) => {
      if (arka.k === undefined) return; const s = t / 1000, TAU = Math.PI * 2;
      const f = 1 + 0.018 * Math.sin(TAU * s / 23), kx = 14 * Math.sin(TAU * s / 27), ky = 7 * Math.sin(TAU * s / 31 + 1);
      arka.kap.scale.set(arka.k * f); arka.kap.position.set(arka.x0 - (f - 1) * 640 * arka.k + kx * arka.k, arka.y0 - (f - 1) * 360 * arka.k + ky * arka.k);
      const u = (s % 14) / 14; arka.bant.position.set(-200 + 1700 * u, 300); arka.bant.alpha = 0.16 * Math.sin(Math.PI * u);
      arka.fener.rotation = 0.07 * Math.sin(TAU * s / 4.6); arka.fenerIsik.alpha = 0.36 + 0.07 * Math.sin(TAU * s / 2.7) + 0.03 * Math.sin(TAU * s / 4.1);
      arka.fenerIsik.position.set(120 + Math.sin(arka.fener.rotation) * -150, 150);
      arka.kor.forEach((g, i) => { g.alpha = 0.3 + 0.1 * Math.sin(TAU * s / (3.1 + i) + i * 2); });
      arka.buz[0].position.x = 980 + 10 * Math.sin(TAU * s / 19); arka.buz[1].position.x = 330 + 8 * Math.sin(TAU * s / 21 + 2);
      if (logo && logo.b0) {
        const b = logo.b0, g2 = 1 + 0.016 * Math.sin(TAU * s / 3.8), dy = 3 * durum.k * Math.sin(TAU * s / 4.6 + 0.7), w = logo.texture.width * b.s, h = logo.texture.height * b.s, pop = logo.pop || 1;
        logo.scale.set(b.s * g2 * pop); logo.position.set(b.x - w * (g2 * pop - 1) / 2, b.y - h * (g2 * pop - 1) / 2 + dy);
      }
    }, { ambient: true });
  }
  function arkaCiz() {
    const g = Y.gorunen;
    arka.k = Math.max(g.w / 1280, g.h / 720) * 1.05; arka.x0 = g.x + g.w / 2 - 640 * arka.k; arka.y0 = g.y + g.h / 2 - 360 * arka.k;
    if (durum.port) { arka.k = Math.max(g.w / 1280, g.h / 720) * 1.02; arka.x0 = g.x + g.w / 2 - 640 * arka.k; arka.y0 = g.y + g.h / 2 - 360 * arka.k; }
    arka.kap.scale.set(arka.k); arka.kap.position.set(arka.x0, arka.y0);
    const bk = SO.barKutu, s = durum.k, z0 = bk ? bk.y0 - 64 * s : g.y + g.h * 0.86, z1 = bk ? bk.y0 + 8 * s : g.y + g.h;
    arka.zemin.position.set(g.x - 4, z0); arka.zemin.width = g.w + 8; arka.zemin.height = Math.max(8, z1 - z0);
    const altY = z0 + arka.zemin.height - 0.5; arka.zeminAlt.position.set(g.x - 4, altY); arka.zeminAlt.width = g.w + 8; arka.zeminAlt.height = Math.max(0, g.y + g.h + 8 - altY);
    if (grup && grup.onZemin) { const oz = grup.onZemin; if (bk) { oz.visible = true; oz.position.set(g.x - 4, bk.y0 - 8 * s); oz.width = g.w + 8; oz.height = Math.max(8, g.y + g.h + 8 - (bk.y0 - 8 * s)); } else oz.visible = false; }
    if (grup && grup.zeminSis) grup.zeminSis.view.y = bk ? bk.y0 - 8 * s : z1;
  }
  // the ambient life of the cave: snow, the raven (fly-by or a visit on the hamper's corner), coal glints
  function hayatKur() {
    const P = PX();
    SO.hayat = { kar: S.Efekt.yayici('toz', { x: 640, y: -20, oran: 5, ambient: true, alan: [1500, 10], doku: S.doku.al('snowflake'), olcek: [0.035, 0.08], yon: 95, yayilim: 25, hiz: [24, 55], omur: [9, 14], renk: 0xffffff, alfa: 0.75, salinim: [18, 0.3], katman: S.katman.arka, harman: 'normal' }) };
    try { SO.hayat.kar.baslat(); } catch (e) { /* the emitter may start itself */ }
    SO.hayat.yasam = S.Efekt.ortam.yasam({ aralik: [8, 15], ilk: 3.5, olaylar: [
      { agirlik: 2, yap: () => kuzgunUc() },
      { agirlik: 2, yap: () => kuzgunKon() },
      { agirlik: 1, yap: () => { if (krampus && krampus.durum === 'idle' && !durum.mesgul) krampus.tepki('react_small'); } },
    ] });
  }
  function kuzgunUc() {
    if (!arka || durum.port) return; SO.sayac.kuzgun++;
    const sag = Math.random() < 0.5, y = 120 + Math.random() * 160;
    const s = spr('raven_fly', 120); s.scale.x *= sag ? 1 : -1; arka.kuzgun.addChild(s);
    const x0 = sag ? 1420 : -140, x1 = sag ? -140 : 1420;
    return S.tween(6.5, (e, u) => { s.position.set(x0 + (x1 - x0) * u, y - 60 * u + 14 * Math.sin(u * Math.PI * 2 * 3.9)); s.rotation = 0.06 * Math.sin(u * 40); }, S.ease.lin, { ambient: true }).then(() => { if (!s.destroyed) s.destroy(); });
  }
  // the raven lands on the hamper's left corner bracket, looks around, flies off (in the group: it stands on the frame)
  async function kuzgunKon() {
    if (!grup || durum.mesgul || grup.kuzgun) return; SO.sayac.kuzgun++;
    const P = PX(), k = new P.Container(); grup.kuzgun = k; grup.addChild(k);
    const otur = spr('raven_sit', 74, { ax: 0.5, ay: 1 }), uc = spr('raven_fly', 120); otur.visible = false; k.addChild(otur, uc);
    const hedef = { x: CER.x0 + 18, y: CER.top + 16 };
    await S.tween(1.8, (e, u) => { uc.position.set(-260 + (hedef.x + 260) * e, -120 + (hedef.y + 120) * e - Math.sin(u * Math.PI) * 50); uc.rotation = 0.2 * (1 - e); }, S.ease.out, { ambient: true });
    uc.visible = false; otur.visible = true; otur.position.set(hedef.x, hedef.y + 4);
    for (let i = 0; i < 3; i++) { await S.wait(0.9 + Math.random() * 0.8, { ambient: true }); otur.scale.x = -otur.scale.x; await S.tween(0.18, (e) => { otur.y = hedef.y + 4 - 5 * Math.sin(e * Math.PI); }, S.ease.out, { ambient: true }); }
    await S.wait(0.6, { ambient: true });
    otur.visible = false; uc.visible = true;
    await S.tween(1.6, (e) => { uc.position.set(hedef.x - 300 * e, hedef.y - 200 * e); }, S.ease.in, { ambient: true });
    k.destroy({ children: true }); grup.kuzgun = null;
  }

  // ---- the group: the dark board floor, the board, the hamper frame (between Krampus's parts), the lid tags, the logo
  function grupKur(mt) {
    const P = PX();
    grup = new P.Container(); grup.label = 'grup'; S.katman.tahta.addChild(grup);
    // the hamper's dark inside: soot black, faint column seams, a slow ember sheen crossing it
    zemin = new P.Container(); zemin.label = 'tahtaZemin'; grup.addChild(zemin);
    const zg = new P.Graphics().rect(CER.x0 + 30, CER.top + 60, CER.x1 - CER.x0 - 60, 560 - CER.top).fill(0x1a1012);
    zemin.addChild(zg);
    zemin.derz = new P.Graphics(); zemin.addChild(zemin.derz); derzCiz(6);
    zemin.parlak = new P.Sprite(S.Efekt.doku('bant') || S.Efekt.doku('yumusak')); zemin.parlak.anchor.set(0.5); zemin.parlak.blendMode = 'add'; zemin.parlak.tint = 0xff7a3a; zemin.parlak.alpha = 0.07;
    zemin.parlak.width = 200; zemin.parlak.height = 760; zemin.parlak.rotation = 0.3;
    const pm = new P.Graphics().rect(CER.gx - 6, CER.gy, CER.gw + 12, CER.gh).fill(0xffffff); zemin.addChild(pm, zemin.parlak); zemin.parlak.mask = pm;
    S.every((dt, t) => { const u = ((t / 1000) % 11) / 11; zemin.parlak.position.set(CER.gx - 160 + (CER.gw + 320) * u, CER.gy + CER.gh / 2); }, { ambient: true });
    tahtaKap = new P.Container(); tahtaKap.label = 'tahtaKap'; grup.addChild(tahtaKap);
    // the frame: walls, bottom band, the thick rim on top, iron corner brackets; it sits between Krampus's parts (araya)
    cerceve = new P.Container(); cerceve.label = 'cerceve';
    const W = CER.x1 - CER.x0, gy1 = CER.gy + CER.gh;
    const parca = (key, x, y, w, h) => { const s = spr(key, 0, { ax: 0, ay: 0 }); s.position.set(x, y); s.width = w; s.height = h; cerceve.addChild(s); return s; };
    parca('wallL', CER.x0, CER.top + 40, CER.wallW, gy1 - CER.top - 40);
    parca('wallR', CER.x1 - CER.wallW, CER.top + 40, CER.wallW, gy1 - CER.top - 40);
    parca('bottom', CER.x0, gy1 - 4, W, CER.botH);
    parca('rim', CER.x0, CER.top, W, CER.rimH);
    parca('cornerL', CER.x0 - 14, CER.top + 8, 76, 70); parca('cornerR', CER.x1 - 62, CER.top + 8, 76, 70);
    SO.cerceve = cerceve;
    // Krampus: the cut-out puppet; the frame goes between his parts (everything but the claw on the hamper's side is behind it)
    krampus = S.Kukla.olustur(mt, {});
    // the bell's ring flashes sit BEHIND Krampus (around him, never over his head)
    grup.krArka = new P.Container(); grup.krArka.label = 'krampusArka'; grup.addChild(grup.krArka);
    krampus.view.position.set(NECK[0], NECK[1]); grup.addChild(krampus.view);
    krampus.araya(cerceve, 5); cerceve.position.set(-NECK[0], -NECK[1]);
    krampus.on('fx', ev => krampusFx(ev));
    // the lid tag(s) on the rim: The Hamper's multiplier
    grup.tagKap = new P.Container(); grup.tagKap.label = 'etiketler'; grup.addChild(grup.tagKap);
    etiketKur(1, null);
    // in front of the group, the calm dark under the bar (Krampus's body continues below the screen)
    grup.onZemin = new P.Sprite(P.Texture.WHITE); grup.onZemin.tint = ZEMIN.renk; grup.onZemin.alpha = ZEMIN.alfa; grup.onZemin.label = 'onZemin';
    S.katman.on.addChild(grup.onZemin);
    // a faint cold mist creeping over the dark floor around the bar (keeps it dark and calm, never quite still)
    grup.zeminSis = S.Efekt.ortam.sis({ y: 0, yukseklik: 130, hiz: 22, alfa: 0.3, renk: 0x9cc4ea, kat: 2, katman: S.katman.on });
    // a heap of presents in front of his belly (the torso ends there)
    grup.hediye = spr('gifts_a', 330, { ax: 0.5, ay: 1 }); grup.hediye.position.set(1150, 640); grup.addChild(grup.hediye);
    logo = spr('logo', 0, { ax: 0, ay: 0 }); logo.label = 'logo'; S.katman.on.addChild(logo);
  }
  function derzCiz(rows) {
    const g = zemin.derz, c = CER.gw / COLS; g.clear();
    for (let i = 1; i < COLS; i++) g.moveTo(CER.gx + i * c, CER.gy + 4).lineTo(CER.gx + i * c, CER.gy + CER.gh - 4);
    g.stroke({ width: 2, color: 0x2c1c1e, alpha: 0.9 });
  }

  // ---- the lid tags (parchment on the rim, the number painted in code): one, or two in The Long Night
  function etiketKur(n, degerler) {
    for (const e of etiketler) e.kap.destroy({ children: true }); etiketler = [];
    const xs = n === 2 ? TAG_X.cift : TAG_X.tek;
    for (let i = 0; i < n; i++) {
      const P = PX(), kap = new P.Container(), t = spr('tag', TAG_W, { ax: 0.5, ay: 0.08 });
      kap.position.set(xs[i], TAG_Y); kap.addChild(t);
      const sy = konturSayi(44); sy.view.position.set(0, 58); kap.addChild(sy.view);
      const e = { kap, tag: t, sayi: sy, deger: null, salla: 0, faz: Math.random() * 6 };
      grup.tagKap.addChild(kap); etiketler.push(e);
      etiketYaz(e, degerler ? degerler[i] : null, false);
    }
    if (!SO.etiketTik) { SO.etiketTik = true; S.every((dt, t) => { const s = t / 1000; for (const e of etiketler) { e.salla *= Math.pow(0.04, dt / 1000); e.kap.rotation = 0.03 * Math.sin(s * 1.3 + e.faz) + e.salla * Math.sin(s * 14); } }, { ambient: true }); }
  }
  const TAG_RENK = v => (v >= 100 ? 0xff5cf0 : v >= 50 ? 0xff5050 : v >= 25 ? 0xffa030 : v >= 10 ? 0xffe060 : 0xffffff);
  function etiketYaz(e, v, anim) {
    e.deger = v;
    if (v == null) { e.sayi.view.visible = false; return; }
    e.sayi.view.visible = true; e.sayi.kur('×' + v); e.sayi.on.view.tint = TAG_RENK(v);
    const w = e.sayi.view.width || 1; e.sayi.view.scale.set(Math.min(1, TAG_W * 0.78 / w));
    if (anim) { e.salla = 0.12; const s0 = e.sayi.view.scale.x; S.tween(0.32, (k, u) => { e.kap.scale.set(1 + 0.22 * Math.sin(u * Math.PI)); }, S.ease.out); }
  }
  const etiketEf = i => { const e = etiketler[i] || etiketler[0]; return ef(e.kap, 0, 58); };

  // =====================================================================================================================
  // 2. layout: the shell reports the free area; 16:9 = logo at the left, the hamper, Krampus at the right (one group);
  //    9:16 = the logo on top in the middle, the group under it standing on the bar
  // =====================================================================================================================
  function diz() {
    Y = S.yerlesim; if (!Y || !grup) return;
    let f = { x: Y.gorunen.x, y: Y.gorunen.y, w: Y.gorunen.w, h: Y.gorunen.h * 0.87 };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - Y.x) / Y.k, y: (bolge.free.y - Y.y) / Y.k, w: bolge.free.w / Y.k, h: bolge.free.h / Y.k };
    const b = bolge && bolge.bar; SO.barKutu = b && b.w > 0 ? { x0: (b.x - Y.x) / Y.k, x1: (b.x + b.w - Y.x) / Y.k, y0: (b.y - Y.y) / Y.k } : null;
    durum.port = Y.layout === 'port' || f.w < f.h * 0.9;
    SO.serbest = f;
    const L = logo, I = ICERIK, gw = I.x1 - I.x0, gh = I.y1 - I.y0;
    if (!durum.port) {
      const s = Math.min(f.w / 1280, f.h / gh);
      grup.scale.set(s); grup.position.set(f.x + f.w / 2 - 640 * s, f.y + f.h - I.y1 * s);
      const lw = Math.max(60, Math.min(f.w * 0.2, (grup.x + (CER.x0 - 14) * s) - f.x - 22 * s));
      L.scale.set(lw / L.texture.width); L.position.set(f.x + 14 * s, f.y + 12 * s);
      durum.k = s;
    } else {
      const lw = Math.min(f.w * 0.62, 420), lh = lw * L.texture.height / L.texture.width, m = f.w * 0.02;
      let s = Math.min((f.w - 2 * m) / gw, (f.h - lh - 3 * m) / gh);
      L.scale.set(lw / L.texture.width); L.position.set(f.x + f.w / 2 - lw / 2, f.y + m);
      grup.scale.set(s); grup.position.set(f.x + f.w / 2 - (I.x0 + gw / 2) * s, f.y + f.h - I.y1 * s);
      durum.k = s;
    }
    L.b0 = { x: L.position.x, y: L.position.y, s: L.scale.x };
    arkaCiz();
    if (S.MANUAL) S.ciz();
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  const cssK = () => (S.yerlesim ? S.yerlesim.k : 1);
  // the hamper frame (its painted box) in CSS px: tests compare it with the shell's free area (board + frame share of the height)
  function kutu() {
    if (!Y || !grup) return null;
    const s = grup.scale.x * Y.k, x0 = Y.x + grup.x * Y.k, y0 = Y.y + grup.y * Y.k;
    const bx = o => { if (!o) return null; const b = o.getBounds(); return { x: b.x * cssK() + 0, y: b.y * cssK(), w: b.width * cssK(), h: b.height * cssK() }; };
    const css = o => { const b = o.getBounds(), k = cssK(); return { x: Y.x + b.x * k, y: Y.y + b.y * k, w: b.width * k, h: b.height * k }; };
    const cer = { x: x0 + (CER.x0 - 14) * s, y: y0 + CER.top * s, w: (CER.x1 - CER.x0 + 28) * s, h: (CER.gy + CER.gh + CER.botH - 4 - CER.top) * s };
    return { x: cer.x, y: cer.y, w: cer.w, h: cer.h, cerceve: cer, olcek: s, hucre: (tahta ? tahta.cell.w : 77) * s, satir: durum.satir,
      maskot: krampus ? css(krampus.view) : null, logo: logo ? css(logo) : null, tahta: tahta ? css(tahta.view) : null };
  }

  // =====================================================================================================================
  // the board: Sahne.Tahta (drop presentation) with the real symbol actors; coals and hampers carry their painted value
  // =====================================================================================================================
  const komurDef = v => (v >= 2500 ? 'C3' : v >= 300 ? 'C2' : 'C1');
  function sembolYap(id) {
    if (id === '_') return bosAktor();
    let def = id, deger = null;
    if (/^C\d+$/.test(id)) { deger = +id.slice(1); def = komurDef(deger); }
    else if (/^X\d+$/.test(id)) { deger = +id.slice(1); def = 'X'; }
    const a = S.Sembol.olustur(def); a.__id = id; a.__def = def; a.on('fx', ev => sembolFx(a, ev));
    if (deger != null) {
      const yazi = def === 'X' ? '×' + deger : kat(deger) + '×';
      const n = konturSayi(def === 'X' ? 84 : 96); n.kur(yazi);
      const w = n.view.width || 1, maxW = 192; if (w > maxW) n.view.scale.set(maxW / w);
      if (def === 'X') n.on.view.tint = TAG_RENK(deger);
      a.tak('val', n.view); a.__deger = deger;
    }
    return a;
  }
  function bosAktor() { const v = new (PX().Container)(); return { view: v, __id: '_', boyut() {}, oyna: () => Promise.resolve(false), dur() {}, sifirla() {}, yokEt() { v.destroy(); }, klipVar: () => false }; }
  function tahtaKur(rows, board) {
    const eski = tahta; durum.satir = rows;
    const cell = rows === 7 ? Math.floor(CER.gh / 7) : 77;
    tahta = S.Tahta.olustur({ cols: COLS, rows, cell: [cell, cell], gap: 0, mod: 'dusme', sembolYap, bosta: false, havuz: 14,
      karartRenk: 0xa6a6ae, maskePay: 2,
      etiketYap: (metin, k) => { const n = konturSayi(Math.round(k.ch * 0.34)); n.kur(metin); return n.view; } });
    tahta.view.position.set(CER.gx + CER.gw / 2, CER.gy + CER.gh / 2); tahtaKap.addChild(tahta.view);
    tahta.koy(board || ilkTahta(rows));
    if (eski) { try { eski.view.parent && eski.view.parent.removeChild(eski.view); eski.yokEt ? eski.yokEt() : eski.view.destroy({ children: true }); } catch (e) { /* */ } }
    derzCiz(rows);
    if (S.MANUAL) S.ciz();
  }
  const ilkTahta = rows => { try { const pk = root.OYUN_PAKET, id = pk && pk.modes && pk.modes.base ? pk.modes.base[11] : 15; const b = E().playRound('base', id).events.find(e => e.type === 'reveal').board; return rows === 7 ? b.map(c => c.concat([c[0]])) : kopya(b); } catch (e) { return Array.from({ length: COLS }, (_, c) => Array.from({ length: rows }, (_, r) => E().REG[(c * 3 + r) % 10])); } };
  // idle life: one random symbol plays its idle once every 0.14 s (a board that loops all 48 at once "boils")
  function bostaSira() {
    let son = 0, sira = [];
    S.every((dt, t) => {
      if (!tahta || durum.mesgul || tahta.mesgul || t - son < 140) return; son = t;
      const n0 = COLS * durum.satir;
      if (!sira.length) { sira = Array.from({ length: n0 }, (_, i) => i); for (let i = sira.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [sira[i], sira[j]] = [sira[j], sira[i]]; } }
      const n = sira.pop(), c = Math.floor(n / durum.satir), r = n % durum.satir, a = tahta.aktor(c, r);
      if (a && a.klipVar && a.klipVar('idle') && !a.klip) { a.oyna('idle'); SO.sayac.bosta++; }
    }, { ambient: true });
  }

  // ---- clip effects of the symbols: one place turns a clip's fx event into particles
  function sembolFx(a, ev) {
    const d = ev.data || {};
    if (st && st.gec) return;
    const p = ef(a.view, ...(() => { const q = a.nokta ? a.nokta(d.part || '$root', d.x || 0, d.y || 0) : null; return q ? [q.x, q.y] : [0, 0]; })()), k = durum.k * (tahta ? tahta.cell.w / 77 : 1), L = S.katman.efekt;
    const renk = IZ[a.__def] || 0xffe08a;
    switch (ev.name) {
      case 'kivilcim': S.Efekt.patlat('kivilcim', p.x, p.y, { adet: d.adet || 6, katman: L, renk: [0xffffff, renk], olcek: [0.3 * k, 0.6 * k] }); break;
      case 'toz': S.Efekt.patlat('toz', p.x, p.y, { adet: d.adet || 5, katman: L, renk: d.renk ? parseInt(String(d.renk).slice(1), 16) : 0xdfe8f0, olcek: [0.25 * k, 0.5 * k] }); break;
      case 'halka': S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 52 * k, renk, sure: 0.4, katman: L }); break;
      case 'isilti': S.Efekt.patlat('isilti', p.x, p.y, { adet: d.adet || 6, katman: L, renk: [0xffffff, renk], alan: [40 * k, 40 * k] }); break;
      case 'buz': S.Efekt.patlat('tema', p.x, p.y - 20 * k, { adet: d.adet || 4, doku: S.doku.al('ice'), olcek: [0.08 * k, 0.16 * k], hiz: [160, 320], yon: -90, yayilim: 150, yercekimi: 900, katman: L }); break;
      case 'kor': SO.sayac.kor++; S.Efekt.patlat('koz', p.x, p.y, { adet: d.adet || 4, katman: L, renk: [0xffd27a, 0xff5a1a], olcek: [0.2 * k, 0.4 * k] }); break;
      case 'duman': S.Efekt.patlat('duman', p.x, p.y - 10 * k, { adet: 3, katman: L, renk: 0x6a6a72, olcek: [0.3 * k, 0.6 * k] }); break;
      case 'sarsinti': S.Efekt.sarsinti((d.amp || 1.2) * durum.k, 0.2, { hedef: grup }); break;
    }
  }

  // =====================================================================================================================
  // Krampus: the puppet's reactions and its clip effects
  // =====================================================================================================================
  function mT(ad) { if (!krampus) return null; SO.sayac.krampus = SO.sayac.krampus || {}; SO.sayac.krampus[ad] = (SO.sayac.krampus[ad] || 0) + 1; return krampus.tepki(ad); }
  function maskotDinlen() { if (krampus) krampus.birak(); }
  let supurCoz = null;
  function cerceveSars(g) {
    if (!cerceve || (st && st.gec)) return; const k = durum.k;
    S.Efekt.sarsinti(3 * g * k, 0.25, { hedef: cerceve });
    for (const e of etiketler) e.salla = Math.max(e.salla, 0.08 * g);
  }
  function krampusFx(ev) {
    const d = ev.data || {}, k = durum.k, L = S.katman.efekt;
    const nk = (part, x, y) => { const q = krampus.nokta(part, x || 0, y || 0); return ef(krampus.view, q.x, q.y); };
    switch (ev.name) {
      case 'tik': { const p = nk('handL', 0, 80); S.Efekt.patlat('kivilcim', p.x, p.y, { adet: 3, katman: L, renk: [0xffffff, 0xffc070], olcek: [0.15 * k, 0.3 * k] }); break; }
      case 'sars': cerceveSars(d.g || 1); break;
      case 'sweep': if (supurCoz) { const c = supurCoz; supurCoz = null; c(); } break;
      case 'jab': { const p = nk('handL', 0, 80); S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 40 * k, renk: 0xffd36a, sure: 0.3, katman: L }); break; }
      case 'puff': { const p = nk('furR', 0, 30); S.Efekt.patlat('duman', p.x, p.y, { adet: 4, katman: L, renk: 0xe8f4ff, olcek: [0.3 * k, 0.55 * k], hiz: [30, 80] }); break; }
      case 'zil': {
        // at the bell itself (it hangs in front of his right horn), drawn behind the puppet so it never lies over his head
        const A = grup.krArka, q = krampus.nokta('armBell', ZIL_NOKTA[0], ZIL_NOKTA[1]), p = A.toLocal(krampus.view.toGlobal(q));
        S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 70, renk: 0xffd36a, sure: 0.45, katman: A });
        S.Efekt.patlat('isilti', p.x, p.y, { adet: 5, katman: A, renk: [0xffffff, 0xffd36a], alan: [50, 50] });
        const g = S.yerlesim.gorunen; S.Efekt.patlat('toz', g.x + g.w * (0.3 + 0.4 * Math.random()), g.y + 8, { adet: 6, alan: [g.w * 0.5, 4], yon: 90, yayilim: 30, hiz: [40, 120], katman: L, renk: 0xffffff, olcek: [0.15 * k, 0.3 * k] });
        break;
      }
    }
  }

  // =====================================================================================================================
  // 3. sound: every name passes here (clips, the board and the handlers) on its way to the shared engine
  // =====================================================================================================================
  let antiAcik = false, sonSlamStop = -1, bigTier = 0, sayimT = 0, sayimAcik = false;
  // one sound name never piles up: at most 2 starts in 100 ms and 3 in 450 ms (8 columns landing together = a few clacks, not a storm)
  const sesIz = {};
  function sesSinir(ad) {
    const t = root.performance ? root.performance.now() : Date.now(), iz = (sesIz[ad] = (sesIz[ad] || []).filter(x => t - x < 450));
    if (iz.length >= 3 || iz.filter(x => t - x < 100).length >= 2) return false;
    iz.push(t); return true;
  }
  function cal(ad, op) {
    SO.sesGunluk[ad] = (SO.sesGunluk[ad] || 0) + 1;
    const Ses = root.Ses; if (!Ses) return null;
    if (!sesSinir(ad)) return null;
    try { return Ses.cal(ad, op); } catch (e) { return null; }
  }
  function beklentiKapat(sure) { antiAcik = false; if (root.Ses && root.Ses.dur) { root.Ses.dur('antic_loop', sure == null ? 0.08 : sure); root.Ses.dur('anticipation', sure == null ? 0.08 : sure); } }
  function sesKoprusu(ad, op) {
    op = op || {};
    switch (ad) {
      case 'drop_land': {
        if (!st || st.faz !== 'reveal' || (st.sessizKolon && st.sessizKolon.has(op.reel))) return;
        if (st.slam) { const t = S.saat.game; if (t - sonSlamStop < 200) return; sonSlamStop = t; return cal('slam_stop'); }
        const c = op.reel | 0; return cal('col_stop', { semis: [0, 2, 3, 5, 7, 8, 10, 12][c] || 0, pan: (c - 3.5) / 5 });
      }
      case 'drop_out': return st && st.faz === 'reveal' && !st.bonus ? null : null;
      case 'reel_stop': return cal('col_stop', op);
      case 'anticipation': if (!antiAcik) { antiAcik = true; SO.sesGunluk.antic_loop = (SO.sesGunluk.antic_loop || 0) + 1; if (root.Ses) root.Ses.dongu('antic_loop'); } return;
      case 'anticipation_end': beklentiKapat(0.15); return;
      case 'win': case 'transform': case 'pop': case 'spin_start': return;
      default: break;
    }
    const o = {}; if (op.vol) o.vol = op.vol; if (op.semis) o.semis = op.semis;
    return cal(ad, o);
  }
  // the shell's moments (Kabuk.ses): the interface pack has no sound for them, the game's pack has
  function kabukSesi(ad, op) {
    const Ses = root.Ses;
    switch (ad) {
      case 'sayim': bigTier = 0; cal('bigwin_1'); SO.sesGunluk.count_loop = (SO.sesGunluk.count_loop || 0) + 1; if (Ses) Ses.dongu('count_loop'); sayimAcik = true; clearTimeout(sayimT);
        sayimT = setTimeout(sayimBitir, Math.max(400, ((op && op.sure) || 2) * 1000)); return;
      case 'kademe': bigTier++; kademe(); return cal(bigTier === 1 ? 'bigwin_2' : 'bigwin_3');
      case 'maks': return cal('max_win');
      case 'bonusKart': return cal('bonus_card');
      case 'toplamKart': return cal('total_card');
      case 'mystery': return cal('mystery_card', op);
      default: return cal(ad, op);
    }
  }
  function sayimBitir() { clearTimeout(sayimT); if (root.Ses && sayimAcik) { root.Ses.dur('count_loop', 0.1); cal('count_end'); } sayimAcik = false; }

  // a column of the opening drop has landed: its bell rings a step higher, a coal hisses, a hamper thumps
  function kolonIndi(c) {
    if (!st || !st.hedef || st.landKolon.has(c)) return; st.landKolon.add(c);
    const col = st.hedef[c] || [];
    if (col.includes('S')) { st.zilN = (st.zilN || 0) + 1; const n = st.zilN; cal('bell_land_' + Math.min(3, n), n > 3 ? { semis: (n - 3) * 2 } : undefined); }
    if (col.some(id => id[0] === 'X')) cal('hamper_land', { semis: c % 3 });
    else if (col.some(id => id[0] === 'C')) cal('coal_land', { semis: (c % 4) - 1, vol: 0.8 });
  }

  // =====================================================================================================================
  // 4. the event player (math/OLAYLAR.md)
  // =====================================================================================================================
  const BEKLE_ARA = 0.22;
  const SPIN_ICI = new Set(['clusterWin', 'tumble', 'tagUp', 'collect', 'spinEnd']);
  const zilSay = b => b.filter(id => id === 'S').length;
  const OLAY = {
    // One Lash: Krampus cracks his birch over the hamper; the spin that follows carries a hamper and 8 coals
    async lash(e, sonraki, hooks) {
      hooks.spinStart({ first: true, free: false }); st.basladi = true; st.lash = true; SO.sayac.lash++;
      cal('sig_lash'); ruhRenk(0xff3a1a, 0.12, 0.35, 0.3);
      mT('react_big');
      await S.wait(0.3);
      if (!st.gec) {
        const k = durum.k, a = grupEf(CER.x0 + 40, CER.gy + 30), b = grupEf(CER.x1 - 40, CER.gy + CER.gh - 40), s = spr('slash', 720 * k);
        s.blendMode = 'add'; s.position.set((a.x + b.x) / 2, (a.y + b.y) / 2); s.rotation = Math.atan2(b.y - a.y, b.x - a.x); s.alpha = 0; S.katman.efekt.addChild(s);
        S.Efekt.sarsinti(7 * k, 0.3, { hedef: grup }); cerceveSars(1.4);
        await yaziUcur('ad_lash', 0.5);
        await S.tween(0.32, (e2, u) => { s.alpha = Math.sin(u * Math.PI); s.scale.x = (720 * k / s.texture.width) * (0.4 + 0.6 * u); }, S.ease.out);
        s.destroy();
      }
    },
    // Mystery Hamper: no card, no plaque. The outcome is the number of bells that land on this very spin
    mystery(e) { st.mystery = true; SO.sayac.mystery++; cal('sig_mystery'); ruhRenk(0x7a3cff, 0.14, 0.35, 0.4); if (krampus.durum === 'idle') mT('react_small'); },

    async reveal(e, sonraki, hooks) {
      if (!st.bonus && !st.basladi) hooks.spinStart({ first: st.ilk, free: false });
      st.basladi = false; st.ilk = false; st.slam = false; S.saat.slam(false); sonGen++;
      st.spinAcik = true; st.toplandi = false; st.spinWin = 0; st.zilN = 0;
      st.faz = 'reveal'; st.landKolon = new Set();
      if (!st.bonus && etiketler[0] && etiketler[0].deger != null) etiketYaz(etiketler[0], null, false);
      if (e.rows !== durum.satir) tahtaKur(e.rows);
      const board = kopya(e.board); st.tahtaDizi = board; st.hedef = board;
      if (krampus.durum === 'idle' || !krampus.durum) mT('spin');
      // tension only from what has landed: 2 bells down and columns left -> the rest come one by one
      let bas = -1, n = 0;
      for (let c = 0; c < COLS; c++) { n += zilSay(board[c]); if (n >= 2 && c < COLS - 1) { bas = c + 1; break; } }
      if (durum.turbo === 2 && !st.mystery) bas = -1;
      if (bas < 0) await tahta.dusur(board, { turbo: turboMu() });
      else await beklentiDusur(board, bas);
      beklentiKapat(0.08);
      for (let c = 0; c < COLS; c++) kolonIndi(c);
      st.faz = 'spin';
    },

    // a winning step: the clusters are outlined with their amounts, every symbol plays its own win, then they shatter like ice
    async clusterWin(e, sonraki, hooks) {
      const kumeler = e.clusters;
      st.kalkan = new Set(kumeler.flatMap(k => k.cells.map(h => h[0] * 10 + h[1])));
      kumeler.forEach((k, i) => cal('cluster_mark', { delay: i * 0.06 }));
      const top = kumeler.reduce((a, k) => (E().REG.indexOf(k.sym) > E().REG.indexOf(a.sym) ? k : a), kumeler[0]);
      cal(WIN_SES[top.sym] || ('win_low_' + Math.min(3, 1 + Math.floor(e.stepWin / 60))), { delay: 0.08 });
      const specs = kumeler.map(k => { const m = k.cells[Math.floor((k.cells.length - 1) / 2)]; return { hucreler: k.cells.map(h => [h[0], h[1]]), tur: 'kume', renk: IZ[k.sym] || 0xffe08a, etiket: { metin: SO.para(k.win), c: m[0], r: m[1] } }; });
      if (e.stepWin >= 300 && !turboMu()) mT('react_small');
      await tahta.kazanc(specs, { turbo: turboMu() });
      cal('pop_ice');
      await tahta.patlat(kumeler.flatMap(k => k.cells.map(h => [h[0], h[1]])), { turbo: turboMu() });
      st.spinWin = e.spinWin;
      hooks.win({ total: st.toplam + e.spinWin });
    },

    async tumble(e) {
      st.faz = 'tumble';
      const yeni = dusmeTahtasi(st.tahtaDizi, st.kalkan || new Set(), e.drop); st.tahtaDizi = yeni;
      cal('tumble_fall', { delay: 0.1 });
      await tahta.doldur(yeni, { turbo: turboMu() });
      st.faz = 'spin';
    },

    // free spins: every hamper on the board jabs its tag up into the lid tag (Long Night: left half -> left tag, right -> right)
    async tagUp(e) {
      SO.sayac.tagUp++;
      mT('tagUp');
      const deger = e.from.slice();
      for (const [c, r, t] of e.hampers) {
        if (st.gec) break;
        const i = e.from.length === 2 && c >= COLS / 2 ? 1 : 0, a = tahta.aktor(c, r);
        if (a && a.klipVar('collect')) a.oyna('collect');
        await yaziUcus('×' + t, hucreEf(c, r), etiketEf(i), 44, TAG_RENK(t), turboMu() ? 0.28 : 0.42);
        const once = TAG_RENK(deger[i]); deger[i] += t;
        etiketYaz(etiketler[i], deger[i], true); etiketEf2(i, 0xffd36a);
        cal('tag_up', { semis: Math.min(10, deger[i] / 5) });
        if (TAG_RENK(deger[i]) !== once) cal('tag_tier');
      }
      e.to.forEach((v, i) => { if (etiketler[i] && etiketler[i].deger !== v) etiketYaz(etiketler[i], v, false); });
      durum.lid = e.to.slice();
    },

    // THE HAMPER, second by second:
    //   0.0  Krampus reaches over the hamper (collect clip), the swipe
    //   0.4  base: every hamper's tag flies up onto the lid tag, which adds them up (x2 ... x7)
    //   +    every coal leaves its cell in an ember arc into the hamper; the coal sum under the lid counts up (0.2x, 0.7x ...)
    //   +    the lid tag's multiplier drops onto the sum: the sum turns into the win (stamp, shake, embers)
    //   +    free spins: the lid tag grows by one (x6 -> x7) for the next collect
    async collect(e, sonraki, hooks) {
      SO.sayac.toplama++; st.toplandi = true;
      const fs = !!st.bonus, k = durum.k, hz = turboMu() ? 0.55 : 1, L = S.katman.efekt;
      supurCoz = null;
      const supur = new Promise(r => { supurCoz = r; });
      mT('collect'); cal('collect_swipe');
      await Promise.race([supur, S.wait(0.5)]); supurCoz = null;
      const n2 = etiketler.length;
      if (!fs) {
        let m = 0;
        for (const [c, r, t] of e.hampers) {
          if (st.gec) break;
          const a = tahta.aktor(c, r); if (a && a.klipVar('collect')) a.oyna('collect');
          await yaziUcus('×' + t, hucreEf(c, r), etiketEf(0), 44, TAG_RENK(t), 0.4 * hz);
          const once = TAG_RENK(m); m += t; etiketYaz(etiketler[0], m, true); etiketEf2(0, 0xffd36a);
          cal('tag_up', { semis: Math.min(10, m / 3) }); if (m > t && TAG_RENK(m) !== once) cal('tag_tier');
        }
        if (!st.gec && etiketler[0].deger !== e.mult) etiketYaz(etiketler[0], e.mult, true);
      }
      // the coals: one by one into the hamper, the sum counts up under the lid
      const toplamYer = grupEf(640, CER.gy + 92), sumN = konturSayi(62); sumN.view.scale.set(k); sumN.view.position.set(toplamYer.x, toplamYer.y); sumN.view.alpha = 0; L.addChild(sumN.view);
      let sum = 0;
      if (!st.gec) {
        await S.tween(0.15, (x, u) => { sumN.view.alpha = u; }, S.ease.out);
        const ara = Math.max(0.05, Math.min(0.14, 1.3 / Math.max(1, e.coals.length))) * hz;
        const ucuslar = e.coals.map(([c, r, v], i) => (async () => {
          await S.wait(i * ara); if (st.gec) return;
          const a = tahta.aktor(c, r), p0 = hucreEf(c, r), sp = spr(komurDef(v), 62 * k); sp.position.set(p0.x, p0.y); L.addChild(sp);
          if (a) a.view.visible = false;
          cal('coal_fly', { vol: 0.7, semis: (i % 5) * 1.5 });
          const iz = S.Efekt.iz({ renk: 0xff7a2a, kalinlik: 16 * k, uzunluk: 0.18 });
          await S.tween(0.42 * hz, (x, u) => { const xx = p0.x + (toplamYer.x - p0.x) * x, yy = p0.y + (toplamYer.y - p0.y) * x - Math.sin(x * Math.PI) * 110 * k; sp.position.set(xx, yy); sp.rotation = x * 4; sp.scale.set(62 * k / sp.texture.width * (1 - 0.45 * x)); iz.takip(xx, yy); }, S.ease.inOut);
          iz.bitir(); sp.destroy();
          if (a) { a.view.visible = true; if (a.klipVar('dim')) a.oyna('dim'); else tahta.karart(c, r, true); }
          S.Efekt.patlat('koz', toplamYer.x, toplamYer.y, { adet: 4, katman: L, renk: [0xffd27a, 0xff5a1a], olcek: [0.15 * k, 0.3 * k] });
          sum += v; sumN.kur(kat(sum) + '×'); sumN.view.scale.set(k * 1.12); S.tween(0.12, (x) => { sumN.view.scale.set(k * (1.12 - 0.12 * x)); }, S.ease.out);
        })());
        await Promise.all(ucuslar);
        sumN.kur(kat(e.coalSum) + '×');
        await S.wait(0.12 * hz);
      }
      // the lid tag's multiplier drops onto the sum: the win
      if (!st.gec) {
        for (let i = 0; i < n2; i++) { const v = fs ? e.lidFrom[i] : e.mult; await yaziUcus('×' + v, etiketEf(i), toplamYer, 50, TAG_RENK(v), 0.32 * hz); }
        cal('hamper_thud'); cal('collect_total', { delay: 0.05 });
        const tier = e.mult >= 50 ? 3 : e.mult >= 20 ? 2 : e.mult >= 5 ? 1 : 0;
        sumN.kur(paraMetni(e.win)); sumN.on.view.tint = 0xffe08a;
        S.Efekt.sokHalkasi(toplamYer.x, toplamYer.y, { yaricap: (130 + tier * 50) * k, renk: 0xff9a3a, sure: 0.45, katman: L });
        S.Efekt.patlat('kivilcim', toplamYer.x, toplamYer.y, { adet: 8 + tier * 5, katman: L, renk: [0xfff2b0, 0xff7a2a], olcek: [0.25 * k, 0.5 * k] });
        S.Efekt.sarsinti((3 + tier * 2) * k, 0.3, { hedef: grup }); cerceveSars(0.6 + tier * 0.3);
        await S.tween(0.2, (x, u) => { sumN.view.scale.set(k * (1 + 0.35 * Math.sin(u * Math.PI))); }, S.ease.out);
        await S.wait(0.5 * hz);
        await S.tween(0.25, (x, u) => { sumN.view.alpha = 1 - u; sumN.view.y = toplamYer.y - 30 * k * u; }, S.ease.in);
      }
      sumN.yokEt();
      st.spinWin = e.spinWin;
      hooks.win({ total: st.toplam + e.spinWin });
      if (fs && e.lidTo) {
        e.lidTo.forEach((v, i) => { if (etiketler[i]) etiketYaz(etiketler[i], v, !st.gec); });
        if (!st.gec) { cal('tag_up', { semis: 4 }); if (TAG_RENK(e.lidTo[0]) !== TAG_RENK(e.lidFrom[0])) cal('tag_tier'); }
        durum.lid = e.lidTo.slice();
      }
    },

    async spinEnd(e, sonraki, hooks) { await spinKapat(hooks, e.win, sonraki); },

    // 3 / 4 / 5 bells: the bells ring on the board, Krampus raises his bell (out from under the fur), the shell's intro scene
    async fsTrigger(e, sonraki, hooks) {
      st.bonus = e.kind; SO.sonBonus = e.kind; st.bazTahta = kopya(st.tahtaDizi || e.board || []);
      if (root.Ses && root.Ses.isit) root.Ses.isit(['bonus_trigger', 'bonus_wipe', BONUS[e.kind].ses, 'total_screen', 'bonus_exit', 'retrigger', 'music:' + BONUS[e.kind].muzik]);
      const pos = zilHucre(e.bells);
      cal('bonus_trigger');
      for (const [c, r] of pos) { const a = tahta.aktor(c, r); if (a && a.klipVar('trigger')) a.oyna('trigger'); }
      mT('bonus');
      await tahta.kazanc({ hucreler: pos, tur: 'kume', renk: 0xffd36a, izYap: () => null }, { turbo: turboMu() });
      if (st.mystery) await zilSayim(pos);
      st.girisE = e; st.girisGecti = false;
      await hooks.bonusStart({ kind: e.kind, spins: e.spins });
      if (!st.girisGecti) await bonusGecis(true, e);
      st.girisGecti = false; maskotDinlen();
    },
    fsSpin(e, sonraki, hooks) {
      hooks.fsSpin({ left: e.left }); hooks.spinStart({ first: false, free: true });
      if (etiketler.length !== e.lid.length || etiketler.some((t, i) => t.deger !== e.lid[i])) etiketKur(e.lid.length, e.lid);
      durum.lid = e.lid.slice();
    },
    async retrigger(e, sonraki, hooks) {
      cal('retrigger'); mT('react_big');
      const pos = zilHucre(e.bells);
      if (!st.gec) {
        for (const [c, r] of pos) { const a = tahta.aktor(c, r); if (a && a.klipVar('trigger')) a.oyna('trigger'); }
        await tahta.kazanc({ hucreler: pos, tur: 'kume', renk: 0xffd36a, izYap: () => null, etiket: { metin: '+' + e.add, c: pos[0][0], r: pos[0][1] } }, { turbo: turboMu() });
        tahta.kazancTemizle();
      }
      hooks.retrigger({ added: e.add, left: e.left });
    },
    // The Long Night never pays under 300x: one more spin, again and again, until the round reaches it
    async overtime(e, sonraki, hooks) {
      cal('overtime'); mT('react_small');
      hooks.retrigger({ added: 1, left: 1 });
      if (!st.gec) await yaziDamga('+1', grupEf(640, CER.gy + CER.gh / 2), 80);
    },
    async floorTopUp(e, sonraki, hooks) {
      st.toplam += e.add; hooks.win({ total: st.toplam });
      cal('collect_total'); mT('react_big');
      if (!st.gec) await yaziDamga('+' + paraMetni(e.add), grupEf(640, CER.gy + CER.gh / 2), 64);
    },
    wincap(e, sonraki, hooks) {
      st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); hooks.win({ total: st.toplam });
      S.Efekt.sarsinti(12 * durum.k, 0.5, { hedef: grup }); cerceveSars(2); mT('bonus');
    },
    async fsEnd(e, sonraki, hooks) {
      if (st.gec) { S.saat.skip(false); tahta.kazancTemizle(true); if (st.tahtaDizi && st.tahtaDizi[0] && st.tahtaDizi[0].length === durum.satir) tahta.koy(st.tahtaDizi); etiketKur(e.lid.length, e.lid); }
      cal('total_screen');
      const kart = hooks.bonusEnd({ kind: st.bonus, win: st.toplam, total: st.toplam, skipped: st.gec, capped: st.tavan });
      await kutla(e.win / 100, kart);
      await bonusGecis(false);
      st.bonus = null; st.gec = false; st.kartli = true; maskotDinlen();
    },
    async finalWin(e, sonraki, hooks) {
      const kart = hooks.final({ win: e.win });
      if (st.kartli) await kart; else await kutla(e.win / 100, kart);
    },
  };

  // the end of a spin (the book says spinEnd only when the spin paid; otherwise the stage closes it with 0)
  async function spinKapat(hooks, win, sonraki) {
    if (!st.spinAcik) return; st.spinAcik = false;
    st.toplam += win; hooks.spinEnd({ win, total: st.toplam });
    const tetik = sonraki && sonraki.type === 'fsTrigger';
    // base: coals that found no hamper burn out (the Hamper needs a hamper)
    if (!st.bonus && !st.toplandi && st.tahtaDizi && !st.gec) {
      const komur = []; st.tahtaDizi.forEach((col, c) => col.forEach((id, r) => { if (id && id[0] === 'C') komur.push([c, r]); }));
      if (komur.length) { SO.sayac.sonen++; cal('coal_fizzle'); for (const [c, r] of komur) { const a = tahta.aktor(c, r); if (a && a.klipVar('dim')) a.oyna('dim'); } if (komur.length >= 3 && krampus.durum === 'idle' && !tetik) mT('shrug'); }
    }
    if (!tetik) sondur();
    const x = win / 100;
    if (!win) { SO.sayac.kayip++; if (SO.sayac.kayip % 4 === 0 && !tetik && krampus.durum !== 'collect') mT('sad'); else if (krampus.durum === 'anticipate') maskotDinlen(); }
    else if (x < SO.esikler.big && !st.toplandi) mT(x >= 5 ? 'react_big' : 'react_small');
  }

  let sonGen = 0;
  function sondur() {
    const gen = ++sonGen, canli = () => gen === sonGen && !!tahta, kisa = turboMu() || !!(st && st.ctx && st.ctx.auto), k = kisa ? 0.55 : 1;
    SO.sayac.sondur++;
    return (async () => {
      await S.wait(0.8 * k, { ambient: true }); if (!canli()) return;
      const d = tahta.durum(); if (d.mesgul) return;
      if (d.iz || d.etiket || d.karartilan || d.kazanan) tahta.kazancTemizle(false);
    })();
  }
  function ruhRenk(renk, guc, vinyet, sure) { if (!arka || !arka.ruh) return; arka.ruh.gec(renk, guc, sure); arka.ruh.vinyet(vinyet, sure); }
  function ruhSifirla(sure) { if (arka && arka.ruh) arka.ruh.sifirla(sure); }

  // a painted value flying from one point to another on the effect layer (tag values, multipliers)
  async function yaziUcus(metin, p0, p1, yuk, renk, sure) {
    if (st && st.gec) return;
    const k = durum.k, n = konturSayi(yuk); n.kur(metin); if (renk != null) n.on.view.tint = renk; n.view.scale.set(k); n.view.position.set(p0.x, p0.y); S.katman.efekt.addChild(n.view);
    await S.tween(sure, (e, u) => { n.view.position.set(p0.x + (p1.x - p0.x) * e, p0.y + (p1.y - p0.y) * e - Math.sin(e * Math.PI) * 60 * k); n.view.scale.set(k * (1 + 0.3 * Math.sin(u * Math.PI))); }, S.ease.inOut);
    n.yokEt();
  }
  function etiketEf2(i, renk) { const p = etiketEf(i), k = durum.k; S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 70 * k, renk, sure: 0.3, katman: S.katman.efekt }); }
  async function yaziDamga(metin, p, yuk) {
    if (st && st.gec) return; const k = durum.k, n = konturSayi(yuk); n.kur(metin); n.view.position.set(p.x, p.y); S.katman.efekt.addChild(n.view);
    await S.tween(0.22, (e, u) => { n.view.scale.set(k * (0.5 + 0.6 * u)); n.view.alpha = Math.min(1, u * 2.5); }, S.ease.out);
    await S.tween(0.12, (e, u) => { n.view.scale.set(k * (1.1 - 0.1 * u)); }, S.ease.lin);
    await S.wait(turboMu() ? 0.15 : 0.45);
    await S.tween(0.2, (e, u) => { n.view.alpha = 1 - u; n.view.y = p.y - 24 * u * k; }, S.ease.in);
    n.yokEt();
  }
  // a painted name (ad_lash) stamped over the board for a moment
  async function yaziUcur(key, sure) {
    const k = durum.k, p = grupEf(640, CER.gy + CER.gh * 0.42), s = spr(key, 520 * k); s.position.set(p.x, p.y); s.alpha = 0; S.katman.efekt.addChild(s);
    const s0 = s.scale.x;
    S.tween(0.25, (e, u) => { s.alpha = u; s.scale.set(s0 * (1.5 - 0.5 * e)); }, S.ease.back).then(() => S.wait(sure)).then(() => S.tween(0.25, (e, u) => { s.alpha = 1 - u; }, S.ease.in)).then(() => s.destroy());
    await S.wait(0.25);
  }

  // the bell cells as the board stands now (bells fall with the tumbles; the event's cells only if the counts differ)
  function zilHucre(bells) {
    const b = [], T0 = st.tahtaDizi || [];
    for (let c = 0; c < T0.length; c++) for (let r = 0; r < (T0[c] || []).length; r++) if (T0[c][r] === 'S') b.push([c, r]);
    return b.length === bells.length ? b : bells.map(q => [q[0], q[1]]);
  }
  // Mystery Hamper: the landed bells are counted 1, 2, 3... on the board; that count is the outcome (3 / 4 / 5)
  async function zilSayim(yer) {
    const pos = yer.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), hz = turboMu() ? 0.4 : 1;
    SO.sayac.zilSay = 0;
    for (let i = 0; i < pos.length; i++) {
      if (st.gec) break;
      tahta.etiket(pos[i][0], pos[i][1], String(i + 1));
      const a = tahta.aktor(pos[i][0], pos[i][1]); if (a && a.klipVar('anticipate')) a.oyna('anticipate');
      cal('bell_land_' + Math.min(i + 1, 3), { semis: i * 2 }); SO.sayac.zilSay = i + 1;
      await S.wait(0.3 * hz);
    }
    if (pos.length >= 5) S.Efekt.sarsinti(6 * durum.k, 0.3, { hedef: grup });
    await S.wait(0.4 * hz);
  }

  // the tension drop: columns before the tension land together; the rest come one by one (<= ~0.7 s each) with a light strip on
  // the next column, the landed ones dimmed (bells stay lit and ring), Krampus leans in, a rising loop. Only after 2 bells landed.
  async function beklentiDusur(board, bas) {
    const R = durum.satir; SO.sayac.beklenti++;
    const ilk = board.map((col, c) => (c < bas ? col.slice() : Array(R).fill('_')));
    st.sessizKolon = new Set(); for (let c = bas; c < COLS; c++) st.sessizKolon.add(c);
    await tahta.dusur(ilk, { turbo: turboMu() });
    for (let c = 0; c < bas; c++) kolonIndi(c);
    st.sessizKolon = null;
    mT('anticipate'); cal('krampus_ooh', { vol: 0.8 });
    antiAcik = true; SO.sesGunluk.antic_loop = (SO.sesGunluk.antic_loop || 0) + 1; if (root.Ses && root.Ses.dongu) root.Ses.dongu('antic_loop', { rate: 1 });
    const simdi = ilk.map(c => c.slice());
    let rate = 1;
    for (let c = bas; c < COLS; c++) {
      if (st.slam) { simdi[c] = board[c].slice(); continue; }
      for (let cc = 0; cc < c; cc++) for (let r = 0; r < R; r++) if (simdi[cc][r] !== 'S') tahta.karart(cc, r, true);
      const v = tahta.vurgula({ makara: c }, { renk: 0xffd36a });
      for (let cc = 0; cc < c; cc++) for (let r = 0; r < R; r++) if (simdi[cc][r] === 'S') { const a = tahta.aktor(cc, r); if (a && a.klipVar('anticipate') && a.klip !== 'anticipate') a.oyna('anticipate', { loop: true }); }
      await S.wait(BEKLE_ARA);
      v.kaldir();
      if (st.slam) { simdi[c] = board[c].slice(); continue; }
      simdi[c] = board[c].slice();
      tahta.koy(simdi.map((col, cc) => (cc <= c ? col : Array(R).fill('_'))));
      for (let cc = 0; cc < c; cc++) for (let r = 0; r < R; r++) { if (simdi[cc][r] !== 'S') tahta.karart(cc, r, true, true); else { const a = tahta.aktor(cc, r); if (a && a.klipVar('anticipate')) a.oyna('anticipate', { loop: true }); } }
      const hh = tahta.cell.h;
      await Promise.all(simdi[c].map((_, r) => (async () => {
        const a = tahta.aktor(c, r), w = a && a.view; if (!w) return;
        w.alpha = 0; w.y = -0.55 * hh; const ara = (R - 1 - r) * 0.02; if (ara) await S.wait(ara);
        await S.tween(0.26, (e, u) => { w.y = -0.55 * hh * (1 - e); w.alpha = Math.min(1, u * 3); }, S.ease.quadIn);
        w.y = 0; w.alpha = 1; if (a.klipVar && a.klipVar('land')) a.oyna('land');
      })()));
      cal('col_stop', { semis: 2 + (c - bas) * 2 }); kolonIndi(c);
      rate += 0.06; if (root.Ses && root.Ses.dongu && antiAcik) root.Ses.dongu('antic_loop', { rate });
    }
    if (st.slam) { tahta.koy(board); }
    beklentiKapat(0.12);
    for (let c = 0; c < COLS; c++) for (let r = 0; r < R; r++) { tahta.karart(c, r, false); const a = tahta.aktor(c, r); if (a && a.klip === 'anticipate') a.dur(); }
    const zil = board.flat().filter(x => x === 'S').length;
    maskotDinlen();
    if (zil < 3) { cal('antic_miss'); if (!st.bonus) mT('sad'); }
  }

  /* oynat(round, hooks, ctx): plays one round's events in order */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [];
    st = { toplam: 0, ilk: true, bonus: null, tavan: false, gec: false, slam: false, kartli: false, basladi: false, mystery: false, lash: false, faz: 'spin',
      tahtaDizi: null, hedef: null, kalkan: null, landKolon: new Set(), spinAcik: false, toplandi: false, spinWin: 0, ctx: ctx || {} };
    durum.mesgul = true; SO.sayac.tur++; S.saat.skip(false); S.saat.slam(false);
    try {
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i];
        if (st.spinAcik && !SPIN_ICI.has(e.type)) { if (st.gec) { st.spinAcik = false; } else await spinKapat(hooks, 0, e); }
        if (st.gec && st.bonus && e.type !== 'fsEnd') { gecTopla(e); continue; }
        const h = OLAY[e.type]; say(e.type);
        if (h) await h(e, ev[i + 1], hooks); else console.warn('sahne-oyun: no handler for event "' + e.type + '"');
      }
    } finally {
      durum.mesgul = false; S.saat.skip(false); S.saat.slam(false); if (kutlama) kutlaBitir(); beklentiKapat(0.1);
      if (!st.bonus) { ruhSifirla(0.4); if (durum.satir !== 6) tahtaKur(6, st.bazTahta); if (etiketler.length !== 1) etiketKur(1, null); }
    }
  }
  // a skipped bonus is not played faster: the rest is only added up and the board followed, then the total
  function gecTopla(e) {
    if (e.type === 'spinEnd') st.toplam += e.win;
    else if (e.type === 'floorTopUp') st.toplam += e.add;
    else if (e.type === 'wincap') { st.tavan = true; st.toplam = e.win; }
    else if (e.type === 'reveal') { st.tahtaDizi = kopya(e.board); st.spinAcik = false; }
    else if (e.type === 'clusterWin') st.kalkan = new Set(e.clusters.flatMap(k => k.cells.map(h => h[0] * 10 + h[1])));
    else if (e.type === 'tumble') st.tahtaDizi = dusmeTahtasi(st.tahtaDizi, st.kalkan || new Set(), e.drop);
    else if (e.type === 'collect' && e.lidTo) durum.lid = e.lidTo.slice();
    else if (e.type === 'tagUp') durum.lid = e.to.slice();
    else if (e.type === 'fsSpin') durum.lid = e.lid.slice();
  }

  // =====================================================================================================================
  // 5. transitions and celebrations
  // =====================================================================================================================
  // bonus entry / exit: an iris closes on the lid tag (black ice), the hamper changes under it (rows, lid tags, light, music)
  async function bonusGecis(ac, e, ortu) {
    SO.sayac.gecis++;
    const p = etiketEf(0);
    cal(ac ? 'bonus_wipe' : 'bonus_exit');
    await S.Efekt.gecis.iris({ x: p.x, y: p.y, renk: 0x05070c, sure: 0.45, acSure: 0.55, orta: () => {
      tahta.kazancTemizle(true); sonGen++;
      if (ortu) ortu();
      if (ac) bonusKur(e); else bazaDon();
    } });
    if (!ac) maskotDinlen();
  }
  function bonusKur(e) {
    const B = BONUS[e.kind]; durum.bonus = e.kind;
    if (e.rows !== durum.satir) tahtaKur(e.rows);
    etiketKur(e.lid.length, e.lid); durum.lid = e.lid.slice();
    durum.muzik = B.muzik; if (root.Ses && root.Ses.muzik) root.Ses.muzik(B.muzik);
    ruhRenk(B.ton[0], B.ton[1], B.ton[2], 0.3);
  }
  function bazaDon() {
    durum.bonus = null;
    if (durum.satir !== 6) tahtaKur(6, st && st.bazTahta && st.bazTahta[0] && st.bazTahta[0].length === 6 ? st.bazTahta : null);
    etiketKur(1, null); durum.lid = null;
    durum.muzik = 'base'; if (root.Ses && root.Ses.muzik) root.Ses.muzik('base'); ruhSifirla(0.3);
  }
  /* kutla(x, kart): while the shell's card is open the stage celebrates behind it: rays behind the hamper, embers fountaining from
     the lid tag, Krampus laughing and shaking the hamper; the shell's count passing MEGA / EPIC escalates (kademe) */
  async function kutla(x, kart) {
    if (!(x >= SO.esikler.big) || st.gec) { await kart; return; }
    SO.sayac.kutlama++;
    const k = durum.k, m = grupEf(640, CER.gy + CER.gh / 2), tp = etiketEf(0);
    mT('react_big'); if (logo) logo.pop = 1.1;
    kutlama = { kademe: 0, isin: S.Efekt.isinlar(m.x, m.y, { yaricap: 600 * k, renk: 0xff9a3a, alfa: 0.4, katman: S.katman.sahne }), cesme: S.Efekt.paraCesmesi(tp.x, tp.y, { kazanc: x, sure: 30 }) };
    S.Efekt.sarsinti((x >= SO.esikler.epic ? 8 : 4) * k, 0.4, { hedef: grup }); cerceveSars(1.4);
    try { await kart; } finally { kutlaBitir(); }
  }
  function kademe() {
    const kk = kutlama; if (!kk || (st && st.gec)) return; kk.kademe++;
    const k = durum.k, tp = etiketEf(0);
    S.Efekt.patlat('para', tp.x, tp.y, { adet: 16, yon: -90, yayilim: 140, katman: S.katman.efekt, olcek: [0.14 * k, 0.24 * k] });
    S.Efekt.sokHalkasi(tp.x, tp.y, { yaricap: 170 * k, renk: 0xffb04a, sure: 0.5, katman: S.katman.efekt });
    mT(kk.kademe === 1 ? 'react_big' : 'bonus'); cerceveSars(2);           // EPIC: he raises his bell (from under the shoulder fur)
    if (kk.kademe >= 2) { S.Efekt.sarsinti(6 * k, 0.35, { hedef: grup }); if (kk.isin && kk.isin.view) S.tween(0.5, e => { kk.isin.view.scale.set(1 + 0.35 * e); }, S.ease.out); }
  }
  function kutlaBitir() { const kk = kutlama; kutlama = null; if (!kk) return; if (logo) logo.pop = 1; if (kk.cesme && kk.cesme.durdur) kk.cesme.durdur(); if (kk.isin) kk.isin.kapat(0.4); }

  // =====================================================================================================================
  // 6. the bonus intro and total scenes (ui-core API.md section 3). One full-screen moment per bonus: the bonus's painted plate
  //    (art/gen/istem/son_giris_*), its painted name, the painted spin count, Krampus himself (a second puppet of the same
  //    definition) ringing his bell: the arm comes up from under the shoulder fur (clip 'bonus'), three rings, a laugh.
  //    Krampusnacht: embers rise from the burning cave floor. Black Sleigh: the black sleigh crosses the moon, violet sparks.
  //    The Long Night: a blizzard, the cold moon. The scene is a pure function of its time (poz): playing, skipping and the held
  //    last frame are the same code; it runs on the ambient clock (2.7-2.9 s). The kit keeps the tap layer and the count.
  // =====================================================================================================================
  const GIRIS = {
    night: { T: 2.7, isik: 0xff7a3a, ton: 0x140604, parc: [0xffd27a, 0xff5a1a], adAn: 0.62, sayAn: 1.25 },
    sleigh: { T: 2.7, isik: 0xc08aff, ton: 0x0a0618, parc: [0xffffff, 0xc08aff], adAn: 0.62, sayAn: 1.25 },
    long: { T: 2.9, isik: 0xa8c0ff, ton: 0x04081a, parc: [0xffffff, 0xcfe4ff], adAn: 0.7, sayAn: 1.35 },
  };
  const ZIL_AN = [0.44, 0.8, 1.16];
  let G0 = null, girisYuk = null, girisCoz = null;
  function girisYukle() {
    if (!girisYuk) girisYuk = S.doku.yukle({ taban: 'assets/art/giris/', dosyalar: ['bg_night', 'bg_sleigh', 'bg_long', 'ad_night', 'ad_sleigh', 'ad_long', 'ad_fs', 'ad_lash'] })
      .catch(e => { console.warn('sahne-oyun: intro art missing', e); });
    return girisYuk;
  }
  const ar = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  function girisKur(kind, opt) {
    opt = opt || {};
    const P = PX(), D = GIRIS[kind] || GIRIS.night, B = BONUS[kind] || BONUS.night, V = S.yerlesim ? S.yerlesim.gorunen : { x: 0, y: 0, w: 1280, h: 720 };
    const port = V.h > V.w * 1.05, cx = V.x + V.w / 2, cy = V.y + V.h / 2;
    const F = SO.serbest && SO.serbest.h > 0 ? SO.serbest : { y: V.y, h: V.h * 0.86 }, altY = Math.min(V.y + V.h, F.y + F.h);
    const g = { kind, D, B, V, port, cx, cy, altY, t: 0, isaret: new Set(), toplam: !!opt.toplam, capped: !!opt.capped };
    g.kap = new P.Container(); g.kap.label = 'bonusGiris'; S.katman.ust.addChild(g.kap);
    g.kap.addChild(new P.Graphics().rect(V.x - 80, V.y - 80, V.w + 160, V.h + 160).fill(D.ton));
    g.kam = new P.Container(); g.kam.pivot.set(cx, altY); g.kam.position.set(cx, altY); g.kap.addChild(g.kam);
    const bt = S.doku.al(B.bg); g.bg = new P.Sprite(bt); g.bg.anchor.set(0.5); g.bgK = Math.max(V.w / bt.width, V.h / bt.height) * 1.04; g.bg.scale.set(g.bgK); g.bg.position.set(cx, cy); g.kam.addChild(g.bg);
    g.isik = new P.Sprite(S.Efekt.doku('yumusak')); g.isik.anchor.set(0.5); g.isik.blendMode = 'add'; g.isik.tint = D.isik; g.isik.alpha = 0; g.kam.addChild(g.isik);
    if (kind === 'sleigh') { g.kizak = spr('sleigh', 260); g.kizak.alpha = 0; g.kam.addChild(g.kizak); }
    // Krampus: the same puppet, posed by time; the gift heap in front of his belly as in the base game (his torso ends there)
    const M = g.M = S.Kukla.olustur(SO.maskotTanim, { elle: true, otomatik: false });
    g.arkaParc = new P.Container(); g.kam.addChild(g.arkaParc);                 // the bell's ring flashes: behind Krampus
    g.kral = new P.Container(); g.kral.addChild(M.view); g.kam.addChild(g.kral);
    g.hediye = spr('gifts_a', 330, { ax: 0.5, ay: 1 }); g.hediye.position.set(1150 - NECK[0], 640 - NECK[1]); g.kral.addChild(g.hediye);
    const birlesik = () => { const b = g.kral.getLocalBounds(); return { x0: b.x, y0: b.y, x1: b.x + b.width, y1: b.y + b.height }; };
    M.poz('idle', 0); const b1 = birlesik(); M.poz(g.toplam ? 'react_big' : 'bonus', 1.0); const b2 = birlesik();   // fit the pose this scene plays (the bell arm only in the intro)
    const lb = { x0: Math.min(b1.x0, b2.x0), y0: Math.min(b1.y0, b2.y0), x1: Math.max(b1.x1, b2.x1), y1: 640 - NECK[1] };
    const lw = lb.x1 - lb.x0, lh = lb.y1 - lb.y0;
    // the painted name and count (outside the camera: sharp and still once landed)
    const adTex = S.doku.al(B.ad), rakH = port ? 0.068 * V.h : 0.12 * V.h; g.rakH = rakH;
    let s, kx, ky, adW, adX, adY;
    if (!port) {
      s = (V.h * 0.94) / lh; kx = V.x + V.w * 0.76 - ((lb.x0 + lb.x1) / 2) * s; ky = V.y + V.h * 1.0 + 0.02 * V.h - lb.y1 * s;
      if (kx + lb.x1 * s > V.x + V.w * 0.99) kx = V.x + V.w * 0.99 - lb.x1 * s;
      const sol = kx + lb.x0 * s - 0.03 * V.w;
      adW = Math.min(0.9 * (sol - V.x), 720); adX = (V.x + sol) / 2; adY = V.y + V.h * (g.toplam ? 0.2 : 0.26);
    } else {
      adW = Math.min(0.9 * V.w, 640); adX = cx; adY = V.y + 0.07 * V.h + adTex.height * (adW / adTex.width) / 2;
      const ust = adY + adTex.height * (adW / adTex.width) / 2 + (g.toplam ? 0.2 : 0.17) * V.h;
      s = Math.min((V.y + V.h * 1.02 - ust) / lh, 0.96 * V.w / lw); kx = cx - ((lb.x0 + lb.x1) / 2) * s; ky = V.y + V.h * 1.02 - lb.y1 * s;
    }
    g.kral.scale.set(s); g.kralPos = { x: kx, y: ky }; g.kral.position.set(kx, ky); g.kS = s;
    g.isik.position.set(kx + ((lb.x0 + lb.x1) / 2) * s, ky + (lb.y0 + lh * 0.3) * s); g.isik.width = lw * s * 2.2; g.isik.height = lh * s * 1.6;
    g.ad = new P.Sprite(adTex); g.ad.anchor.set(0.5); g.adS = adW / adTex.width; g.ad.scale.set(g.adS); g.ad.alpha = 0; g.adPos = { x: adX, y: adY }; g.ad.position.set(adX, adY); g.kap.addChild(g.ad);
    g.say = new P.Container(); g.kap.addChild(g.say);
    g.sayi = konturSayi(rakH); g.say.addChild(g.sayi.view);
    g.fs = spr('ad_fs', 0, { ax: 0.5, ay: 0 }); g.fs.scale.set(rakH * 0.62 / g.fs.texture.height); g.fs.y = rakH * 0.6; g.say.addChild(g.fs);
    g.sayPos = { x: adX, y: adY + adTex.height * g.adS * 0.5 + rakH * 0.7 }; g.say.position.set(g.sayPos.x, g.sayPos.y); g.say.alpha = 0;
    if (g.toplam) { g.say.visible = false; g.cizgiY = adY + adTex.height * g.adS * 0.5 + (port ? 0.08 : 0.13) * V.h + (g.capped ? 0.06 * V.h : 0); }
    g.parc = new P.Container(); g.kap.addChild(g.parc);
    g.ort = new P.Graphics().rect(V.x - 80, V.y - 80, V.w + 160, V.h + 160).fill(0x000000); g.kap.addChild(g.ort);
    return g;
  }
  function rakamYaz(g, v) { if (g.deger === v) return; g.deger = v; g.sayi.kur(String(v)); g.pop = g.t; }
  function isaret(g, ad, an, fn) { if (g.t >= an && !g.isaret.has(ad)) { g.isaret.add(ad); if (!g.sessiz) fn(); } }
  function poz(g, t) {
    const D = g.D, V = g.V, k = g.kS;
    g.ort.alpha = 1 - ar(t, 0, 0.28);
    const z = 1.08 - 0.08 * S.ease.out(ar(t, 0, D.T)) + (g.zoomEk || 0); g.kam.scale.set(z);
    // Krampus rises into the light, rings three times (the arm out from under the fur), laughs; then breathes (idle)
    const giris = S.ease.out(ar(t, 0, 0.42));
    g.kral.position.set(g.kralPos.x, g.kralPos.y + (1 - giris) * 0.25 * V.h);
    const klip = g.toplam ? 'react_big' : 'bonus', kd = SO.maskotTanim.clips[klip].dur;
    if (t < kd) g.M.poz(klip, t); else g.M.poz('idle', (t - kd) % SO.maskotTanim.clips.idle.dur);
    g.isik.alpha = (0.35 + 0.12 * Math.sin(t * 3.1)) * ar(t, 0.1, 0.6);
    if (!g.toplam) ZIL_AN.forEach((an, i) => isaret(g, 'zil' + i, an, () => {
      cal('bell_land_' + (i + 1), { semis: i * 2 });
      const q = g.M.nokta('armBell', ZIL_NOKTA[0], ZIL_NOKTA[1]), p = g.arkaParc.toLocal(g.M.view.toGlobal(q));
      S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 160 * k, renk: 0xffd36a, sure: 0.45, katman: g.arkaParc, ambient: true });
      S.Efekt.patlat('isilti', p.x, p.y, { adet: 7, katman: g.arkaParc, renk: [0xffffff, 0xffd36a], alan: [80 * k, 80 * k], ambient: true });
    }));
    isaret(g, 'ses', 0.02, () => cal(g.B.ses));
    isaret(g, 'gul', g.toplam ? 0.36 : 0.5, () => cal('krampus_laugh', { vol: 0.9 }));
    // the name lands (a heavy stamp: the camera knocks), the count comes under it
    const a = ar(t, D.adAn, D.adAn + 0.3);
    g.ad.alpha = Math.min(1, a * 2.5); g.ad.scale.set(g.adS * (1 + 0.7 * (1 - S.ease.back(a))));
    isaret(g, 'ad', D.adAn + 0.28, () => { g.vurus = t; S.Efekt.patlat('toz', g.adPos.x, g.adPos.y + 20, { adet: 10, alan: [g.ad.width * 0.8, 10], katman: g.parc, renk: 0xffffff, olcek: [0.2, 0.45], ambient: true }); });
    const vu = g.vurus != null ? Math.max(0, 1 - (t - g.vurus) / 0.3) : 0; g.kam.y = g.altY + Math.sin(t * 70) * 6 * vu;
    if (!g.toplam) {
      g.say.alpha = ar(t, D.sayAn, D.sayAn + 0.25);
      const pp = g.pop != null ? ar(t, g.pop, g.pop + 0.18) : 1; g.say.scale.set(1 + 0.18 * Math.sin(pp * Math.PI));
    }
    // per bonus: embers / the sleigh over the moon / the blizzard (particles only while playing, not on a skip)
    if (g.kizak) { const u = ar(t, 0.1, 2.4); g.kizak.alpha = Math.sin(u * Math.PI) * 0.95; g.kizak.position.set(V.x + V.w * (1.1 - 1.2 * u), V.y + V.h * (0.2 - 0.08 * Math.sin(u * Math.PI))); g.kizak.rotation = -0.08; }
    if (!g.sessiz && t - (g.parcT || -1) > 0.12 && t < D.T + 30) {
      g.parcT = t;
      if (g.kind === 'night') S.Efekt.patlat('koz', V.x + Math.random() * V.w, V.y + V.h * 0.95, { adet: 3, yon: -90, yayilim: 30, hiz: [60, 160], katman: g.parc, renk: D.parc, olcek: [0.2, 0.45], ambient: true });
      else if (g.kind === 'sleigh') S.Efekt.patlat('isilti', V.x + Math.random() * V.w, V.y + Math.random() * V.h * 0.6, { adet: 2, katman: g.parc, renk: D.parc, alan: [40, 40], ambient: true });
      else S.Efekt.patlat('tema', V.x + V.w * 1.02, V.y + Math.random() * V.h * 0.8, { adet: 4, doku: S.doku.al('snowflake'), yon: 170, yayilim: 20, hiz: [260, 520], olcek: [0.03, 0.07], omur: [2, 3], yercekimi: 40, katman: g.parc, ambient: true });
    }
    if (g.sonAlfa != null) g.kap.alpha = g.sonAlfa;
  }
  function girisTik(dt) {
    const g = G0; if (!g || g.bitti) return;
    g.t += dt / 1000; poz(g, g.t); if (g.sayKontrol) g.sayKontrol();
    if (g.t >= g.D.T && girisCoz && (g.sayildi || g.atlandi)) { const c = girisCoz; girisCoz = null; c(); }
  }
  /* oyun.bonusGiris(ctx) -> Promise: resolves on the held last frame (name and count standing) */
  async function bonusGiris(ctx) {
    ctx = ctx || {}; await girisYukle();
    if (G0) girisSil();
    if (!SO.girisTikVar) { SO.girisTikVar = true; S.every(dt => girisTik(dt), { ambient: true }); }
    const kind = GIRIS[ctx.kind] ? ctx.kind : 'night';
    const g = G0 = girisKur(kind); SO.sayac.girisTur = Object.assign(SO.sayac.girisTur || {}, { [kind]: ((SO.sayac.girisTur || {})[kind] || 0) + 1 });
    SO.girisKayit = { kind, spins: ctx.spins, sosyal: !!ctx.sosyal };
    const n = ctx.spins || 0, say = () => {
      if (g.sayBasladi) return; g.sayBasladi = true;
      Promise.resolve(ctx.say ? ctx.say((v, done) => { if (g.atlandi && !done) return; rakamYaz(g, done ? n : v); if (!done && !g.atlandi) cal('count_tick', { vol: 0.5, semis: Math.min(8, v) }); }) : null).then(() => { g.sayildi = true; rakamYaz(g, n); });
    };
    rakamYaz(g, 1); poz(g, 0);
    if (ctx.hizli) { g.sessiz = true; g.t = g.D.T; rakamYaz(g, n); g.sayildi = true; say(); poz(g, g.t); return; }
    if (ctx.atla) ctx.atla(() => { if (g.bitti) return; g.atlandi = true; g.sessiz = true; g.t = Math.max(g.t, g.D.T); rakamYaz(g, n); say(); poz(g, g.t); g.sessiz = false; });
    g.sayKontrol = () => { if (g.t >= g.D.sayAn) say(); };
    return new Promise(res => { girisCoz = res; });
  }
  /* oyun.bonusGirisBitti({ kind, hizli }): the camera pushes on while the iris closes; under it the bonus hamper is set */
  async function bonusGirisBitti(o) {
    o = o || {}; const g = G0, e = st && st.girisE;
    if (g && !o.hizli) S.tween(0.45, u => { if (!g.bitti) g.zoomEk = 0.12 * u; }, S.ease.in, { ambient: true });
    if (st && e) { st.girisGecti = true; if (o.hizli) { SO.sayac.gecis++; girisSil(); tahta.kazancTemizle(true); sonGen++; bonusKur(e); } else await bonusGecis(true, e, girisSil); }
    else girisSil();
  }
  /* oyun.sayimSahnesi(tur, ctx): the bonus total is the bonus's own scene again (plate, name, Krampus laughing); the kit writes the
     amount on the line ctx.yer gives (a dark pool behind it keeps it readable). Resolves on the held frame. */
  async function sayimSahnesi(tur, ctx) {
    ctx = ctx || {}; if (tur !== 'bonustotal') return;
    await girisYukle(); if (G0) girisSil();
    if (!SO.girisTikVar) { SO.girisTikVar = true; S.every(dt => girisTik(dt), { ambient: true }); }
    const kind = GIRIS[ctx.kind] ? ctx.kind : (st && GIRIS[st.bonus] ? st.bonus : (GIRIS[SO.sonBonus] ? SO.sonBonus : 'night'));
    const g = G0 = girisKur(kind, { toplam: true, capped: !!ctx.capped }); g.sayildi = true;
    const V = g.V, yer = Math.max(0.15, Math.min(0.9, (g.cizgiY - V.y) / V.h));
    if (ctx.yer) ctx.yer(yer);
    const hedef = yer, duzelt = () => { try {
      const a = document.querySelector('[data-ui="bonustotal-amount"]'), pn = document.querySelector('[data-ui="bonustotal-panel"]');
      const ra = a && a.getBoundingClientRect(), rp = pn && pn.getBoundingClientRect(); if (!ra || !rp || !ra.height || !rp.height || g.bitti) return;
      const kb = (pn.offsetParent || document.documentElement).getBoundingClientRect(), off = (ra.top + ra.bottom) / 2 - (rp.top + rp.bottom) / 2;
      const y2 = Math.max(0.15, Math.min(0.9, (hedef * innerHeight - off - kb.top) / Math.max(1, kb.height)));
      if (SO.toplam && Math.abs(y2 - SO.toplam.yer) > 0.002) { ctx.yer(y2); SO.toplam.yer = +y2.toFixed(3); } } catch (e) { /* no kit layout: the line stays */ } };
    const P = PX(), h = new P.Sprite(S.Efekt.doku('yumusak')); h.anchor.set(0.5); h.tint = 0x000000; h.alpha = 0.6;
    const sag = g.port ? V.x + V.w : g.kralPos.x + (g.kral.getLocalBounds().x) * g.kS;
    h.width = Math.min(V.w * 0.92, 980, g.port ? 1e9 : Math.max(0.3 * V.w, 2 * (sag - V.x - V.w / 2))); h.height = g.rakH * (g.capped ? 3.4 : 2.6); h.position.set(V.x + V.w / 2, V.y + yer * V.h);
    g.kap.addChildAt(h, g.kap.getChildIndex(g.ad));
    SO.sayac.toplamSahne = (SO.sayac.toplamSahne || 0) + 1; SO.toplam = { kind, capped: g.capped, yer: +yer.toFixed(3), hedef: +yer.toFixed(3), otomatik: !!ctx.otomatik, sosyal: !!ctx.sosyal };
    if (ctx.yer && typeof document !== 'undefined') duzelt();
    if (ctx.sayim) ctx.sayim((v, bitti) => { if (!g.duzeldi && ctx.yer) { g.duzeldi = true; duzelt(); } if (!bitti || g.bitti || g.sevindi) return; g.sevindi = true; cal('krampus_laugh', { vol: 0.9 });
      S.Efekt.patlat('isilti', V.x + V.w / 2, V.y + yer * V.h, { adet: 18, alan: [V.w * 0.4, g.rakH], renk: [0xffd27a, 0xffffff], katman: g.parc, ambient: true }); });
    poz(g, 0);
    if (ctx.hizli) { g.sessiz = true; g.t = g.D.T; poz(g, g.t); return; }
    if (ctx.otomatik) { g.sessiz = true; g.t = Math.max(0, g.D.T - 1.3); poz(g, g.t); g.sessiz = false; }
    if (ctx.atla) ctx.atla(() => { if (g.bitti) return; g.atlandi = true; g.sessiz = true; g.t = Math.max(g.t, g.D.T); poz(g, g.t); g.sessiz = false; });
    return new Promise(res => { girisCoz = () => { if (ctx.yer) duzelt(); res(); }; });
  }
  async function sayimSahnesiBitti(tur, o) {
    o = o || {}; const g = G0; if (!g || !g.toplam) return;
    if (o.hizli) { girisSil(); return; }
    await S.tween(0.45, (e, u) => { if (!g.bitti) g.sonAlfa = 1 - u; }, S.ease.in, { ambient: true });
    if (G0 === g) girisSil();
  }
  // test views: the running intro scene, and the total scene's clear line (stage units) where the kit writes the amount
  function girisDurum() { const g = G0; return g && !g.toplam && !g.bitti ? { kind: g.kind, t: +g.t.toFixed(2) } : null; }
  function toplamDurum() {
    const g = G0; if (!g || !g.toplam || g.bitti) return null;
    const V = g.V, y = V.y + (SO.toplam ? SO.toplam.hedef : 0.5) * V.h, sag = g.port ? V.x + V.w * 0.99 : g.kralPos.x + (g.kral.getLocalBounds().x) * g.kS;
    return { kind: g.kind, bant: { x0: V.x + V.w * 0.01, x1: sag, y0: y - g.rakH * 1.5, y1: y + g.rakH * 1.5 } };
  }
  function girisSil() { const g = G0; G0 = null; girisCoz = null; if (!g) return; g.bitti = true; try { g.M.yokEt(); } catch (e) { /* */ } if (!g.kap.destroyed) g.kap.destroy({ children: true }); }

  // ---- what the shell tells the stage ----
  function slam() { if (!st || st.slam) return; st.slam = true; tahta.slam(); S.saat.slam(true); beklentiKapat(0.08); cal('slam_stop'); }
  function skip() { if (!st || !st.bonus) return; st.gec = true; tahta.slam(); S.saat.skip(true); beklentiKapat(0.08); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; if (tahta) tahta.turbo = turboMu(); S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 1.8 : durum.turbo === 1 ? 1.25 : 1)); }
  function bosta(d) { if (d === 'bosta' && !durum.mesgul) maskotDinlen(); }
  // the first seconds: Krampus greets the player (a chuckle and a lick), the raven comes to the hamper soon after
  function basla() {
    S.wait(1.2, { ambient: true }).then(() => { if (!durum.mesgul && krampus && krampus.durum === 'idle') mT('react_small'); });
    S.wait(9, { ambient: true }).then(() => { if (!durum.mesgul) kuzgunKon(); });
  }

  Object.assign(SO, { yukle, yerlestir, oynat, slam, skip, hiz, bosta, basla, kutu, kademe, OLAY, SEMBOLLER, GIRIS, BONUS, sesKoprusu, kabukSesi, dusmeTahtasi, mT, tahtaKur, etiketKur, etiketYaz,
    bonusGiris, bonusGirisBitti, sayimSahnesi, sayimSahnesiBitti, girisDurum, toplamDurum, giris: bonusGiris, girisBitti: bonusGirisBitti, CER, ICERIK, TAG_RENK, komurDef });
  Object.defineProperties(SO, { tahta: { get: () => tahta }, maskot: { get: () => krampus }, durum: { get: () => durum }, st: { get: () => st }, sahneGiris: { get: () => G0 }, etiketler: { get: () => etiketler }, grup: { get: () => grup } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
