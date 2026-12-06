/* sahne-oyun.js — Genie Loophole (BG28): everything the player sees under the bar, built on the shared stage core
   (game/sahne/, a copy of kits/sahne) and the definitions in game/assets/semboller/*.json and game/assets/maskot.json.
     1. SahneOyun.yukle()      textures + definitions, the back scene (velvet wall, curtains, lantern, smoke, passing carpet),
                               the block (lamp + its brass sheen, three wish seals, the 6x6 board and the 6x7 Unbottled board,
                               the smoke-ribbon layer, the cushion strip in front, the genie puppet leaning on the lamp)
     2. SahneOyun.yerlestir()  fits the block into the free area the shell reports (landscape: art/sahne.json layout;
                               portrait: the whole lamp, the genie floating over its right shoulder)
     3. SahneOyun.oynat()      the event player: one handler per book event (math/OLAYLAR.md), in the engine's order
     4. transitions (a smoke curtain from the spout), the Unbottled stretch, big-win celebration behind the shell's card
   The stage never touches the bar, the balance or a card: it calls the hooks the shell hands to playRound (ui-core API.md §3).
   It never formats money itself: SahneOyun.para is set by oyun.js (the shell's formatter, sub-cent amounts in full).
   Seal values are always read from the events (seals[].v): nothing on the handle is painted with a fixed x2 / x5 / x10. */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const E = root.Motor;
  const COLS = 6, CELL = 84, AC = [388, 66, 892, 570];                    // the lamp's opening (design px, art/sahne.json)
  const BX = (AC[0] + AC[2]) / 2, BY = (AC[1] + AC[3]) / 2;              // board centre
  const SEAL_L = [[146.8, 460.2], [146.8, 314.4], [158.6, 168.6]];         // seal index 0 = bottom, 2 = top (OLAYLAR.md), in the handle's sockets
  const SEAL_P = [[440, -16], [540, -16], [745, -16]];                       // portrait: the handle is off screen, the seals sit in a row on the lid, either side of the knob
  let SEAL = SEAL_L;
  const LAMP = { x: 72, y: -107.7, w: 1184.7, h: 777.3 };
  const NEAR_Y = 662, SPOUT = [1250.1, 477.3], WAIST = [1112, 352], GK = 0.5333;
  // audit 2 Dec night: the lamp's foot (bottom y 668) stands on the shelf strip (top y 662) and both stay above the bar; the
  // visible box reaches 700 (was 627: foot and shelf were under the bar). 7 rows (Unbottled): the lamp is stretched 7/6 about
  // the board centre, the box grows with it so the whole frame stays on screen.
  const KUTU = { land: { x: 70, y: 0, w: 1200, h: 700 }, port: { x: 330, y: -470, w: 670, h: 1170 },
    land7: { x: 70, y: -56, w: 1200, h: 822 }, port7: { x: 330, y: -470, w: 670, h: 1236 } };
  const AYAK = 668;                                                         // the lamp's foot bottom (lamp.webp alpha)
  // the spout's mouth: the dark hollow at the spout's end (lamp.webp tex (1743, 874) -> block), facing right and a little up;
  // the genie's smoke comes out of it. Portrait: the spout is off screen, the smoke rises from under the lid knob instead.
  const AGIZ = { x: 1236, y: 475, fx: 0.82, fy: -0.57, w: 24 };
  // the spout's opening in lamp.webp (block units), fitted on a 4x crop: the dark hollow (ic) and the gold ring's outer ink (dis)
  const AGIZ_OVAL = { ic: { c: [1238.5, 476.5], a: 23.5, b: 11, tilt: 9 }, dis: { c: [1239, 476], a: 31, b: 18, tilt: 9 } };
  const KAPAK = { x: 585, y: -110, w: 112, h: 68, cx: 641, cy: -58 };          // the lid knob (lamp.webp), block units
  const P_GENIE = { waist: [766, -222], k: 0.8 };                          // portrait: the genie floats over the lamp's right shoulder
  const FILL_TOP = 0xd9388b, FILL_BOT = 0x221125;
  const REG = E.REG, SEMBOLLER = REG.concat(['WILD', 'BONUS']);
  const DOLGU = REG.slice();                                                // the rushing strip never shows WILD or BONUS (no made-up near miss)
  const TEX = { L1: '10', L2: 'J', L3: 'Q', L4: 'K', L5: 'A', H5: 'hourglass', H4: 'briefcase', H3: 'potion', H2: 'carpet', H1: 'ring', WILD: 'wild', BONUS: 'bonus' };
  const DEGER = { WILD: 11, H1: 10, H2: 9, H3: 8, H4: 7, H5: 6, L5: 5, L4: 4, L3: 3, L2: 2, L1: 1 };
  const BONUS_ISIK = { three: 0xff4fb0, master: 0xffc21a, unbottled: 0xff2e63, wish: 0x18d6e0 };
  const SESLER = ['spin_start', 'reel_stop', 'land_high', 'land_wild', 'bonus_land', 'anticipation', 'anticipation_end', 'smoke_ribbon', 'win_small', 'win_mid', 'win_big',
    'seal_light', 'mult_apply', 'genie_snap', 'count_loop', 'count_end', 'tier_up', 'max_win', 'bonus_trigger', 'bonus_card', 'total_card', 'transition_in', 'transition_out',
    'retrigger', 'seal_double', 'contract_sign', 'wish_grant', 'carpet_pass', 'amb_lamp', 'music:base', 'music:bonus', 'music:hidden'];
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));

  const SO = { hazir: false, para: v => String(v), esikler: { big: 20, mega: 50, epic: 100 }, sayac: { tur: 0, olay: {}, kutlama: 0, gecis: 0, serit: 0, muhur: 0, fx: 0 }, sesGunluk: [], SESLER, tepkiSay: {} };
  let tahta6 = null, tahta7 = null, tahta = null, G = null, blok = null, arka = null, zemin = null, port = null, bolge = null, RAKAM = null;
  let sar = {}, muhur = [], seritKat = null, ustKat = null, tutar = null, logo = null;
  let MT = null, LK = null, GRAKAM = null, giris = null, toplamS = null, gosterGen = 0;
  let durum = { bonus: false, tur: null, turbo: 0, hizli: false, mesgul: false, port: false, s: 1, rows: 6 }, st = null, kutlama = null, kayipSeri = 0, antSay = 0;
  const ses = (ad, o) => S.sfx(ad, Object.assign({ _oyun: true }, o));
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  const hucre = (c, r) => { const p = tahta.cellCenter(c, r); return { x: BX + p.x, y: BY + p.y }; };       // cell centre in block units
  const efekt = p => S.katman.efekt.toLocal(blok.toGlobal(p));                                               // block -> effect layer
  const kuklaBlok = (k, ad) => { const p = k.nokta(ad, 0, 0); return p ? blok.toLocal(k.view.toGlobal(p)) : null; };
  const yavas = () => (durum.turbo > 0 || durum.hizli ? 0.55 : 1);

  // =====================================================================================================================
  // 1. loading and building
  // =====================================================================================================================
  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    const PX = root.PIXI;
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: '#2a0f3a' });
    S.saat.setSpeed(HIZ);
    ilerleme(0.1);
    SO.dokular = await S.doku.yukle({ taban: 'assets/art/', dosyalar: [
      'sahne/bg_far', 'sahne/bg_port', 'sahne/bg_near', 'sahne/lamp', 'sahne/curtainL', 'sahne/curtainR', 'sahne/lantern', 'sahne/carpet_cat',
      'sym/10', 'sym/J', 'sym/Q', 'sym/K', 'sym/A', 'sym/ring', 'sym/carpet', 'sym/potion', 'sym/briefcase', 'sym/hourglass', 'sym/wild', 'sym/bonus',
      'fx/sparkle', 'fx/puff', 'fx/flame', 'fx/smoke_ring', 'fx/coin', 'fx/smoke_ribbon', 'fx/seal_on', 'fx/seal_off', 'logo/logo',
      'maskot/torso', 'maskot/head', 'maskot/ponytail', 'maskot/armL', 'maskot/handL', 'maskot/armR', 'maskot/handR', 'maskot/contract', 'maskot/tail1', 'maskot/tail2', 'maskot/tail3',
      'maskot/lidL', 'maskot/lidR', 'maskot/mouth_grin', 'maskot/mouth_o', 'maskot/mouth_laugh',
      'giris/bg_three', 'giris/bg_master', 'giris/bg_unbottled', 'giris/ad_three', 'giris/ad_master', 'giris/ad_unbottled', 'giris/ad_freespins', 'giris/lamba_kucuk'] });
    ilerleme(0.5);
    RAKAM = await rakamKur();
    GRAKAM = await girisRakamKur();
    const oku = async yol => { const r = await fetch(yol); if (!r.ok) throw new Error('not found: ' + yol); return r.json(); };
    const tanim = await Promise.all(SEMBOLLER.map(id => oku('assets/semboller/' + id + '.json')));
    SEMBOLLER.forEach((id, i) => S.Sembol.tanimla(id, tanim[i]));
    const maskotTanim = MT = await oku('assets/maskot.json');
    LK = await oku('assets/art/giris/lamba_kucuk.json');
    ilerleme(0.75);
    zemin = new PX.Container(); zemin.label = 'zemin'; S.katman.arka.addChild(zemin);
    arka = new PX.Container(); arka.label = 'arka'; S.katman.arka.addChild(arka);
    blok = new PX.Container(); blok.label = 'blok'; S.katman.tahta.addChild(blok);
    zeminKur(); arkaKur(); blokKur(maskotTanim); yasamKur();
    S.dinle('fit', diz); diz();
    S.test.kaydet('oyun', () => ({ bonus: durum.bonus, tur: durum.tur, turbo: durum.turbo, mesgul: durum.mesgul, port: durum.port, rows: durum.rows, sayac: SO.sayac,
      maskot: G ? G.durum : null, muhurler: muhur.map(m => ({ v: m.v, lit: m.lit })), muhurKazanc: SO.sonMuhur || null, kutlama: !!kutlama, kutu: kutu(), tahtaKutu: tahtaKutu() }));
    ilerleme(1); SO.hazir = true;
  }

  // the BunsGame painted digits (kit atlas game/ui/gorunum/boya/rakam.*) for every number the stage draws; never a system font
  async function rakamKur() {
    const PX = root.PIXI;
    try {
      const meta = await (await fetch('ui/gorunum/boya/rakam.json')).json(), base = await PX.Assets.load('ui/gorunum/boya/rakam.webp');
      const a = S.Efekt.sayiAtlas(meta, base);
      if (a.dokular['×']) { a.dokular.x = a.dokular['×']; a.adv.x = a.adv['×']; } return a;
    } catch (e) { console.warn('sahne-oyun: painted digits missing', e); return null; }
  }
  const sayiYap = (h, o) => S.Efekt.sayi(RAKAM, Object.assign({ yukseklik: h }, o));
  function sayimDamga(n, k) {
    const PX = root.PIXI, kap = new PX.Container(), r = k.cw * 0.22;
    kap.addChild(new PX.Graphics().circle(0, 0, r).fill(0xfff1d0).stroke({ width: Math.max(3, r * 0.16), color: 0x1a0f2e }));
    kap.addChild(sayiYap(Math.round(r * 1.4)).kur(n).view);
    kap.position.set(k.cw * 0.3, -k.ch * 0.3); return kap;
  }

  // ---- the wall: bg_far with mirrored copies either side (any window shape), flat fills above and below; portrait: bg_port
  function zeminKur() {
    const PX = root.PIXI;
    sar.dolgu = new PX.Graphics(); zemin.addChild(sar.dolgu);
    sar.duvar = new PX.Container(); zemin.addChild(sar.duvar);
    for (const dx of [-1, 0, 1]) { const s = new PX.Sprite(S.doku.al('bg_far')); s.width = 1280; s.height = 720; if (dx) { s.scale.x *= -1; s.x = dx < 0 ? 0 : 2560; } sar.duvar.addChild(s); }
    port = new PX.Sprite(S.doku.al('bg_port')); port.visible = false; S.katman.arka.addChildAt(port, 0);
  }

  // ---- the back scene (block units): smoke, curtains, lantern, the light that wanders over the wall, the passing carpet
  function arkaKur() {
    const PX = root.PIXI, A = arka, sp = (k, L) => { const s = new PX.Sprite(S.doku.al(k)); s.width = L.w; s.height = L.h; return s; };
    sar.isik = new PX.Container(); A.addChild(sar.isik);
    const isik = new PX.Sprite(S.Efekt.doku('bant')); isik.anchor.set(0.5); isik.blendMode = 'add'; isik.tint = 0xfff0c8; isik.alpha = 0.16; isik.width = 220; isik.height = 1100; isik.rotation = 0.42; sar.isik.addChild(isik); sar.isikBant = isik;
    // (2 Dec night audit: the two drifting smoke clouds behind the genie had no source and read as loose scraps: removed)
    const perde = (k, x, w, h) => { const c = new PX.Container(); const s = sp(k, { w, h }); s.anchor.set(0.5, 0); c.addChild(s); c.position.set(x + w / 2, -6); A.addChild(c); return c; };
    sar.perdeL = perde('curtainL', -20, 175, 494.2); sar.perdeR = perde('curtainR', 1125, 175, 493.1);
    sar.fener = new PX.Container(); { const s = sp('lantern', { w: 70, h: 152.8 }); s.anchor.set(0.5, 0); sar.fener.addChild(s); sar.fener.position.set(1045, -4); A.addChild(sar.fener); }
    sar.fenerIsik = S.Efekt.ortam.titrekIsik(1045, 120, { yaricap: 150, renk: 0xffc070, guc: 0.35, tur: 'mum', katman: A });
    sar.halici = new PX.Container(); A.addChild(sar.halici);
  }

  // ---- the block: lamp (+ moving brass sheen) -> seals -> boards -> ribbons -> amounts -> cushion strip -> genie -> logo
  function blokKur(maskotTanim) {
    const PX = root.PIXI, B = blok;
    sar.lamba = new PX.Container(); sar.lamba.position.set(0, BY); B.addChild(sar.lamba);
    const lamp = new PX.Sprite(S.doku.al('lamp')); lamp.width = LAMP.w; lamp.height = LAMP.h; lamp.position.set(LAMP.x, LAMP.y - BY); sar.lamba.addChild(lamp); sar.lampSp = lamp;
    // a warm sheen keeps crossing the brass (the biggest object on screen is never still); masked by the lamp's own silhouette
    const parl = new PX.Container(), m = new PX.Sprite(S.doku.al('lamp')); m.width = LAMP.w; m.height = LAMP.h; m.position.copyFrom(lamp.position);
    const band = new PX.Sprite(S.Efekt.doku('bant')); band.anchor.set(0.5); band.blendMode = 'add'; band.tint = 0xffe6a0; band.alpha = 0.22; band.width = 170; band.height = 1100; band.rotation = 0.35;
    parl.addChild(m, band); parl.mask = m; sar.lamba.addChild(parl); sar.parlak = band;
    // the opening of the lamp: a dark velvet backing that stretches with the Unbottled board
    // seals
    sar.muhurKat = new PX.Container(); B.addChild(sar.muhurKat);
    muhur = SEAL.map(([x, y], i) => muhurKur(x, y, i));
    // boards: 6x6 (every mode) and 6x7 (Unbottled), the same cell size; only one is visible
    // chef 2 Dec night: a dimmed cell keeps >= 65 % of its brightness (tint 0xa6a6ae, the AW31 setting) and the Mystery tension adds
    // at most 0.7 s a reel; owner: the board never goes nearly black
    const yap = rows => { const t = S.Tahta.olustur({ ad: rows === 7 ? 'tahta7' : 'tahta', cols: COLS, rows, cell: [CELL, CELL], gap: 0, mod: 'makara', dolgu: DOLGU,
      karartRenk: 0xa6a6ae, zaman: { makara: { beklentiEk: 0.7 }, makaraTurbo: { beklentiEk: 0.35 } },
      sembolYap: id => S.Sembol.olustur(id),
      etiketYap: (metin, k) => (metin[0] === '#' ? sayimDamga(metin.slice(1), k) : sayiYap(Math.round(k.ch * 0.34)).kur(metin).view) });
      t.view.position.set(BX, BY); B.addChildAt(t.view, B.getChildIndex(seritKat));
      t.dinle('makaraDurdu', makaraDurdu);
      t.dinle('beklenti', b => { if (!G) return; if (b.acik) { tepki('anticipate'); const p = hucre(b.c, 2); G.bak(p.x, p.y); } else { G.birak(); G.bak(null); } });
      return t; };
    seritKat = new PX.Container(); B.addChild(seritKat);
    // the 6x7 board exists only while Unbottled runs (its 42 idle actors would otherwise stay awake for nothing)
    sar.tahtaYap = yap; tahta6 = yap(6); tahta7 = null; tahta = tahta6; tahta6.koy(ilkTahta(6));
    // cushion + plinth strip in front of the lamp foot (the bar islands sit on it); mirrored copies + a flat fill reach any window
    // 6 Dec 2026 (Genie RET "Poor bet UI bar", 3 Dec): the shelf ran on behind the bar (45 % of the bar had scene behind it,
    // gap 0). In landscape the shelf is now cut 14 css px above the bar; behind the bar only the plain dark backdrop (altDolgu).
    sar.altDolgu = new PX.Graphics(); arka.addChildAt(sar.altDolgu, arka.getChildIndex(sar.isik) + 1);   // over the wandering wall light
    sar.yakin = new PX.Container(); B.addChild(sar.yakin);
    sar.yakinMaske = new PX.Graphics(); B.addChild(sar.yakinMaske);
    sar.yakinDolgu = new PX.Graphics(); sar.yakin.addChild(sar.yakinDolgu);
    for (const dx of [-1, 0, 1]) { const s = new PX.Sprite(S.doku.al('bg_near')); s.width = 1280; s.height = 97.3; s.y = NEAR_Y; if (dx) { s.scale.x *= -1; s.x = dx < 0 ? 0 : 2560; } sar.yakin.addChild(s); }
    // the genie: a cut-out puppet leaning on the lamp's right side, her finger on reel 6, her smoke tail down to the spout
    G = S.Kukla.olustur(maskotTanim, {});
    G.boyut(maskotTanim.size[0] * GK, maskotTanim.size[1] * GK);
    sar.cin = new PX.Container(); sar.cin.addChild(G.view); B.addChild(sar.cin); cinYer(WAIST, 1);
    // the smoke tail comes out of the spout's mouth (landscape) or from under the lid knob (portrait) and thickens into the genie
    sar.boyun = kuyrukKur(G, () => {
      if (durum.port) { const c = blok.toGlobal({ x: KAPAK.cx, y: KAPAK.cy + 8 }); return { p: c, f: blok.toGlobal({ x: KAPAK.cx + 6, y: KAPAK.cy - 40 }), w: blok.toGlobal({ x: KAPAK.cx, y: KAPAK.cy + 8 + 30 }) }; }
      const L = sar.lamba, p = { x: AGIZ.x, y: AGIZ.y - BY };
      const lg = (x, y) => L.toGlobal({ x, y: y - BY });
      return { p: L.toGlobal(p), f: L.toGlobal({ x: p.x + AGIZ.fx * 50, y: p.y + AGIZ.fy * 50 }), w: L.toGlobal({ x: p.x, y: p.y + AGIZ.w }), agiz: { ic: oval(lg, AGIZ_OVAL.ic), dis: oval(lg, AGIZ_OVAL.dis) } };
    });
    // portrait: a copy of the lid knob in front of the smoke (the smoke slips out from under it)
    { const t = S.doku.al('lamp'), r = t.width / LAMP.w, fr = new PX.Rectangle((KAPAK.x - LAMP.x) * r, Math.max(0, (KAPAK.y - LAMP.y) * r), KAPAK.w * r, KAPAK.h * r);
      sar.kapak = new PX.Sprite(new PX.Texture({ source: t.source, frame: new PX.Rectangle(t.frame.x + fr.x, t.frame.y + fr.y, fr.width, fr.height) }));
      sar.kapak.position.set(KAPAK.x, Math.max(LAMP.y, KAPAK.y)); sar.kapak.width = KAPAK.w; sar.kapak.height = fr.height / r; sar.kapak.visible = false; B.addChild(sar.kapak); }
    G.on('fx', fxOlay);
    ustKat = new PX.Container(); B.addChild(ustKat);
    logo = new PX.Sprite(S.doku.al('logo')); logo.width = 228; logo.height = 108.3; B.addChild(logo);
  }
  function cinYer(w, k) { sar.cin.scale.set(k); sar.cin.position.set(w[0], w[1]); sar.cinTaban = [w[0], w[1], k]; G.view.position.set(0, 0); }   // the puppet's origin is its waist (maskot.json base)
  const ilkTahta = rows => Array.from({ length: COLS }, (_, c) => Array.from({ length: rows }, (_, r) => REG[(c * 3 + r * 7 + 4) % REG.length]));

  // one wish seal on the handle: the blank painted seal, its value written in painted digits, a soft glow when lit
  function muhurKur(x, y, i) {
    const PX = root.PIXI, kap = new PX.Container(); kap.position.set(x, y); sar.muhurKat.addChild(kap);
    const hale = new PX.Sprite(S.Efekt.doku('yumusak')); hale.anchor.set(0.5); hale.blendMode = 'add'; hale.tint = 0x7ff3ee; hale.width = hale.height = 190; hale.alpha = 0; kap.addChild(hale);
    const sp = new PX.Sprite(S.doku.al('seal_off')); sp.anchor.set(0.5); sp.width = sp.height = 100; kap.addChild(sp);
    const n = sayiYap(32); kap.addChild(n.view);
    const m = { i, kap, sp, hale, n, v: 0, lit: false, nabiz: Math.random() * 6 };
    m.yaz = v => { if (m.v === v && n.metin) return; m.v = v; n.kur('x' + v); const w = n.view.width / (n.view.scale.x || 1); n.view.scale.set(Math.min(1, 74 / Math.max(1, w))); };
    m.ayarla = lit => { m.lit = lit; sp.texture = S.doku.al(lit ? 'seal_on' : 'seal_off'); n.view.alpha = lit ? 1 : 0.62; hale.alpha = lit ? 0.5 : 0; };
    m.yaz(E.T.seals.base[i]); m.ayarla(false);
    return m;
  }
  // the seals as the event says (values and lit state); immediate (start of a spin, entering a bonus)
  function muhurKoy(seals) { if (!seals) return; seals.forEach((s, i) => { muhur[i].yaz(s.v); muhur[i].ayarla(!!s.lit); muhur[i].kap.scale.set(1); }); }
  // lit seals fade back to their idle (dark) look, 0.35 s
  function muhurSondur() {
    for (const m of muhur) { if (!m.lit) continue; m.lit = false; const h0 = m.hale.alpha;
      S.tween(0.35, (e, k) => { m.hale.alpha = h0 * (1 - k); m.n.view.alpha = 1 - 0.38 * k; if (k >= 0.5 && m.sp.texture !== S.doku.al('seal_off')) m.sp.texture = S.doku.al('seal_off'); }, S.ease.lin, { ambient: true })
        .then(() => { if (!m.lit) m.ayarla(false); }); }
    SO.sayac.muhurSondu = (SO.sayac.muhurSondu || 0) + 1;
  }
  // a seal lights: punch, flame, ring, the glow comes up
  async function muhurYak(i, v) {
    const m = muhur[i]; if (!m) return; SO.sayac.muhur++;
    if (v != null) m.yaz(v); m.ayarla(true);
    const p = efekt({ x: SEAL[i][0], y: SEAL[i][1] }), s = durum.s;
    ses('seal_light', { semis: i * 3 });
    S.Efekt.patlat('koz', p.x, p.y, { adet: 10, renk: [0x7ff3ee, 0xffffff] });
    S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 90 * s, renk: 0x7ff3ee, sure: 0.4 });
    await S.tween(0.36 * yavas(), (e, k) => { const q = k < 0.35 ? 1 + 0.4 * (k / 0.35) : 1.4 - 0.4 * S.ease.back((k - 0.35) / 0.65); m.kap.scale.set(q); });
    m.kap.scale.set(1);
  }
  // a seal's value doubles (Unbottled sealUp, a retrigger in Three / Master Wish)
  async function muhurKatla(i, v) {
    const m = muhur[i]; if (!m) return; const p = efekt({ x: SEAL[i][0], y: SEAL[i][1] });
    S.Efekt.patlat('isilti', p.x, p.y, { adet: 8, renk: [0xffffff, 0xffd24a] });
    await S.tween(0.18, (e, k) => m.kap.scale.set(1 + 0.25 * k));
    m.yaz(v);
    await S.tween(0.3, (e, k) => m.kap.scale.set(1.25 - 0.25 * S.ease.back(k)));
    m.kap.scale.set(1);
  }

  // ---- ambient life (on the ambient clock: turbo never speeds it up). Big, slow and readable, no flickering dust.
  function yasamKur() {
    const Ef = S.Efekt;
    Ef.ortam.salinan(sar.perdeL, { genlik: 2.2, periyot: 7.5 });
    Ef.ortam.salinan(sar.perdeR, { genlik: 2.2, periyot: 8.3, faz: 0.4 });
    Ef.ortam.salinan(sar.fener, { genlik: 7, periyot: 5.2 });
    let t = 0;
    S.every(dt => {
      t += dt / 1000;
      // the wall light wanders; the brass sheen crosses the lamp; lit seals glow
      const k1 = (t % 11) / 11; sar.isikBant.x = -250 + 1800 * k1; sar.isikBant.y = 330; sar.isikBant.alpha = 0.16 * Math.sin(Math.PI * k1);
      const k2 = (t % 6.5) / 6.5; sar.parlak.x = LAMP.x - 200 + (LAMP.w + 400) * k2; sar.parlak.y = 0;
      for (const m of muhur) if (m.lit) m.hale.alpha = 0.42 + 0.18 * Math.sin(t * 2.1 + m.nabiz);
      // the genie floats on her smoke tail: a slow bob (+-7 px) and a slight lean, always, under every clip
      if (sar.cinTaban) { const [x0, y0, k0] = sar.cinTaban; sar.cin.position.set(x0 + Math.sin(t * 0.83) * 4 * k0, y0 + Math.sin(t * 1.9) * 7 * k0); sar.cin.rotation = Math.sin(t * 0.83 + 0.6) * 0.018; }
      if (fxSerit.length) seritDalga(t);
      if (sar.boyun) sar.boyun.ciz(t);
    }, { ambient: true });
    // every 7-12 s a flying carpet with a sleeping cat glides in from the right and slips behind the lamp's cheek
    Ef.ortam.yasam({ aralik: [7, 12], ilk: 3, olaylar: [{ agirlik: 1, yap: () => halici() }] });
  }
  function halici() {
    const PX = root.PIXI, s = new PX.Sprite(S.doku.al('carpet_cat')); s.anchor.set(0.5); s.width = 200; s.height = 82; s.scale.x *= -1;
    const y0 = 60 + Math.random() * 60; s.position.set(1400, y0); sar.halici.addChild(s);
    if (!durum.port) ses('carpet_pass', { vol: 0.35 });
    return S.tween(6.5, (e, k) => { if (s.destroyed) return; s.x = 1400 - 560 * k; s.y = y0 + Math.sin(k * Math.PI * 3) * 9; s.rotation = Math.sin(k * Math.PI * 3 + 0.6) * 0.04; s.alpha = k > 0.85 ? (1 - k) / 0.15 : 1; }, S.ease.lin, { ambient: true }).then(() => s.destroy());
  }

  /* kuyrukKur(k, uc): the genie's smoke tail between the lamp and her waist. The painted tail ends (tail2, tail3) are not drawn:
     they hung in front of and past the spout with a loose second tip (audit 2 Dec night). Instead a ribbon in the tail's own cel
     language (ink sides, turquoise body, magenta shadow edge, one hard highlight) runs from inside the spout's mouth, thickening,
     up into the rounded end of tail1, which overlaps it (the ribbon sits between the parts at z 2.5: behind tail1, in front of
     nothing else of the figure). uc() returns { p, f, w } as GLOBAL points: the mouth centre, a point along the way the smoke
     leaves it, a point at the mouth's half height (the ribbon's end width), and optionally agiz { ic, dis }: the mouth's hollow and
     the ring's outer ink as ovals (see oval()); with them the ribbon goes in behind the ring (one mask). Drawn in the puppet's view
     space every frame. */
  // a lamp's mouth opening (an ellipse in its texture, long half-axis a about upright, short half-axis b toward the outside,
  // turned by tilt degrees) as GLOBAL points: c the centre, u the end of the long half-axis, v the end of the short one outside
  function oval(map, e) { const t = e.tilt * Math.PI / 180, co = Math.cos(t), si = Math.sin(t);
    return { c: map(e.c[0], e.c[1]), u: map(e.c[0] - e.a * si, e.c[1] + e.a * co), v: map(e.c[0] + e.b * co, e.c[1] + e.b * si) }; }
  function kuyrukKur(k, uc) {
    const PX = root.PIXI, g = new PX.Graphics(); g.label = 'kuyruk';
    for (const ad of ['tail2', 'tail3']) { const p = k.parca(ad); if (p) p.renderable = false; }
    k.araya(g, 2.5);
    // ONE mask decides where the ribbon shows near the lamp (audit 2 Dec, round 2: the tip ran over the ring, with a see-through
    // wedge and a loose ink end): everywhere except the mouth's gold ring and the spout behind it, but again inside the dark hollow.
    // The ribbon runs on past the mouth centre into the hollow, so its body and both ink sides go in behind the ring; no separate
    // patch, no cap ever shows. Without an opening (the portrait lid knob, which has its own copy in front) nothing is masked.
    const mk = new PX.Graphics(); mk.label = 'kuyruk-maske'; g.parent.addChild(mk);
    const N = 22, B = (a, b, c, d, u) => { const v = 1 - u; return v * v * v * a + 3 * v * v * u * b + 3 * v * u * u * c + u * u * u * d; };
    const T = (a, b, c, d, u) => { const v = 1 - u; return 3 * v * v * (b - a) + 6 * v * u * (c - b) + 3 * u * u * (d - c); };
    const sw0 = sc => Math.max(2, 5.5 * sc);
    // tail1's painted silhouette (its texture's alpha), read once: is a view point on tail1's opaque paint?
    let tAlfa = null;
    const tail1Alfa = () => {
      if (tAlfa !== null) return tAlfa;
      tAlfa = false;
      try {
        const sp = k.parca('tail1'), i = k.rig.index.tail1, p = k.rig.parts[i], tx = sp && sp.texture, res = tx && tx.source && tx.source.resource, fr = tx && tx.frame;
        if (!res || !fr || !p) return tAlfa;
        const W = Math.round(fr.width), H = Math.round(fr.height), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
        const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(res, fr.x, fr.y, fr.width, fr.height, 0, 0, W, H);
        const d = cx.getImageData(0, 0, W, H).data, a = new Uint8Array(W * H); for (let j = 0; j < a.length; j++) a[j] = d[j * 4 + 3];
        tAlfa = { a, W, H, p };
      } catch (e) { tAlfa = false; }
      return tAlfa;
    };
    const nesne = { g, uc, son: null, ciz(t) {
      if (g.destroyed || !k.view || !k.view.parent) return;
      let m = uc && uc(); if (!m) { g.clear(); return; }
      if (m.agiz) { const c = m.agiz.ic.c, ox = c.x - m.p.x, oy = c.y - m.p.y; m = Object.assign({}, m, { p: c, f: { x: m.f.x + ox, y: m.f.y + oy }, w: { x: m.w.x + ox, y: m.w.y + oy } }); }
      const V = k.view, L = q => V.toLocal(q), M = L(m.p), F = L(m.f), Wp = L(m.w);
      const J0 = k.nokta('tail2', 0, 4), D = k.nokta('tail2', 0, 64); if (!J0 || !D) return;
      const sc = Math.hypot(D.x - J0.x, D.y - J0.y) / 60;                         // view units per texture px of the tail
      let w0 = 82 * sc, w1 = Math.max(6, Math.hypot(Wp.x - M.x, Wp.y - M.y) * 1.15);
      // the ribbon starts INSIDE tail1's rounded end (tail1 px 90,120; tail2 hangs from 131.8,122.3 of its 286x212): its open
      // start and both ink ends are behind tail1 in every pose
      const J = k.nokta('tail1', 90, 120) || J0;
      const dl = Math.hypot(M.x - J.x, M.y - J.y);
      // leave the joint along tail2's own direction, arrive at the mouth along its axis
      const dx = (D.x - J0.x) / (60 * sc), dy = (D.y - J0.y) / (60 * sc), fxn = (F.x - M.x), fyn = (F.y - M.y), fn = Math.hypot(fxn, fyn) || 1;
      // the smoke leaves the mouth along its axis and curls back to the genie; that jet never runs past the screen edge (on the
      // phone the Unbottled spout stands a few px from the right edge): its reach is capped by the room left in that direction
      const gx = m.f.x - m.p.x, gy = m.f.y - m.p.y, gn = Math.hypot(gx, gy) || 1, ux = gx / gn, sW = root.innerWidth || 1e9;
      const oda = ux > 0.05 ? (sW - 4 - m.p.x) / ux : ux < -0.05 ? (m.p.x - 4) / -ux : Infinity;
      const uz = Math.min(dl * 0.5, Math.max(0, (oda * fn / gn) / 0.45));
      // it leaves the mouth between the spout's axis and the way to the joint (smoke rises, then bends into tail1): a fixed axis
      // made the ribbon swing out past tail1 and hook back into the mouth (audit 2 Dec, round 2: a flag with a loose ink end)
      let ax = fxn / fn * 0.45 + (J.x - M.x) / (dl || 1) * 0.55, ay = fyn / fn * 0.45 + (J.y - M.y) / (dl || 1) * 0.55; { const an = Math.hypot(ax, ay) || 1; ax /= an; ay /= an; }
      // radius of a mouth ellipse (c, u, v) along a unit direction t: solve t = a U + b V
      const rad = (e, tx, ty) => { const c = L(e.c), u = L(e.u), v = L(e.v), Ux = u.x - c.x, Uy = u.y - c.y, Vx = v.x - c.x, Vy = v.y - c.y, det = Ux * Vy - Uy * Vx || 1e-9;
        const al = (tx * Vy - ty * Vx) / det, be = (Ux * ty - Uy * tx) / det; return 1 / (Math.hypot(al, be) || 1e-9); };
      // at the mouth the ribbon is as wide as the ring band allows: both ink ends land on the ring (under it), never in the hollow
      if (m.agiz) { const sw = sw0(sc), wi = rad(m.agiz.ic, -ay, ax), wo = rad(m.agiz.dis, -ay, ax); w1 = 2 * Math.min(Math.max(w1 / 2, wi + sw), Math.max(wi + sw, wo - sw)); }
      const P0 = J, P1 = { x: J.x + dx * dl * 0.35, y: J.y + dy * dl * 0.35 }, P2 = { x: M.x + ax * Math.min(uz, dl * 0.4), y: M.y + ay * Math.min(uz, dl * 0.4) }, P3 = M;
      // centre line: the curve from the joint to the mouth, then (with an opening) straight on into the mouth, under the ring
      const cl = [];
      const ekle = (a, b, c, d, u, w) => { const x = B(a.x, b.x, c.x, d.x, u), y = B(a.y, b.y, c.y, d.y, u), tx = T(a.x, b.x, c.x, d.x, u), ty = T(a.y, b.y, c.y, d.y, u);
        const ax = 6 * (1 - u) * (c.x - 2 * b.x + a.x) + 6 * u * (d.x - 2 * c.x + b.x), ay = 6 * (1 - u) * (c.y - 2 * b.y + a.y) + 6 * u * (d.y - 2 * c.y + b.y);
        const n = Math.hypot(tx, ty) || 1, kap = Math.abs(tx * ay - ty * ax) / (n * n * n);
        // never wider than the bend allows: an offset past the radius of curvature folds over itself (the loose ink curl)
        cl.push({ x, y, tx: tx / n, ty: ty / n, w: kap > 1e-6 ? Math.min(w, 0.92 / kap) : w }); };
      for (let i = 0; i <= N; i++) { const u = i / N, e = Math.pow(u, 0.85); ekle(P0, P1, P2, P3, u, (w0 + (w1 - w0) * e) / 2 * (1 + 0.05 * Math.sin(t * 2.6 - u * 7) * (1 - u))); }
      const o = m.agiz, wM = w1 / 2;
      nesne.son = { J0, J, M, P1, P2, D, ax, ay, dl, w0, w1 };   // last geometry (qa/dev/kuyruk-sonda.js)
      if (o) {
        // into the mouth: straight on along the arrival axis, narrowing, its tip halfway between the hollow's edge and the ring's
        // outer ink, so the tip is always under the ring; no ink on this part
        const El = 0.5 * (rad(o.ic, -ax, -ay) + rad(o.dis, -ax, -ay));
        for (let i = 1; i <= 6; i++) { const q = i / 6; cl.push({ x: M.x - ax * El * q, y: M.y - ay * El * q, tx: -ax, ty: -ay, w: Math.max(0.5, wM * (1 - 0.9 * q)) }); }
        // the mask: a big field with the ring (swept back along the spout) cut out, plus the hollow
        const dc = L(o.dis.c), du = L(o.dis.u), dv = L(o.dis.v), U = { x: du.x - dc.x, y: du.y - dc.y }, Vd = { x: dv.x - dc.x, y: dv.y - dc.y };
        const vn = Math.hypot(Vd.x, Vd.y) || 1, D = 1.2 * Math.hypot(U.x, U.y), bx = -Vd.x / vn * D, by = -Vd.y / vn * D, H = [];
        for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + Math.PI * i / 16; H.push(dc.x + U.x * Math.sin(a) + Vd.x * Math.cos(a), dc.y + U.y * Math.sin(a) + Vd.y * Math.cos(a)); }
        for (let i = 0; i <= 16; i++) { const a = Math.PI / 2 + Math.PI * i / 16; H.push(dc.x + U.x * Math.sin(a) + Vd.x * Math.cos(a) + bx, dc.y + U.y * Math.sin(a) + Vd.y * Math.cos(a) + by); }
        const ci = L(o.ic.c), vi = L(o.ic.v), ui = L(o.ic.u), Ui = { x: ui.x - ci.x, y: ui.y - ci.y }, Vi = { x: vi.x - ci.x, y: vi.y - ci.y }, I = [];
        for (let i = 0; i < 40; i++) { const a = Math.PI * 2 * i / 40; I.push(ci.x + Ui.x * Math.sin(a) + Vi.x * Math.cos(a), ci.y + Ui.y * Math.sin(a) + Vi.y * Math.cos(a)); }
        const Rb = 2e4; mk.clear().rect(-Rb, -Rb, 2 * Rb, 2 * Rb).fill(0xffffff).poly(H).cut().poly(I).fill(0xffffff);
        if (g.mask !== mk) g.mask = mk;
      } else if (g.mask) { g.mask = null; mk.clear(); }      // not a mask any more (e.g. landscape -> portrait): it must draw nothing
      // While the ribbon still runs under tail1, neither side may leave tail1's paint: the ribbon was a little wider than
      // tail1's rounded end in some poses (cikis, Unbottled peak at 1920) and its side ink stood 2-5 px outside tail1's own
      // ink, a loose second contour (audit 3 Dec, round 3; the band between read as curtain because both are magenta). Each
      // side of a sample whose centre is on tail1 is cut back to the last point (ink included) still on tail1's paint, so the
      // ribbon's edges come out from under tail1's outline across it, never along it.
      const sw = sw0(sc);
      for (const c of cl) { c.wl = c.w; c.wr = c.w; }
      const ta = tail1Alfa(), m1 = ta && k.donusum('tail1');
      if (ta && m1) {
        const det = m1.a * m1.d - m1.b * m1.c;
        const ust = (x, y) => { if (!det) return false;
          const X = x - m1.tx, Y = y - m1.ty, lx = (m1.d * X - m1.c * Y) / det, ly = (-m1.b * X + m1.a * Y) / det;
          const px = Math.floor((lx + ta.p.px * ta.p.w) * ta.W / ta.p.w), py = Math.floor((ly + ta.p.py * ta.p.h) * ta.H / ta.p.h);
          return px >= 0 && py >= 0 && px < ta.W && py < ta.H && ta.a[py * ta.W + px] >= 200; };
        const pay = sw / 2 + Math.max(1, sc);
        for (let i = 0; i <= N; i++) { const c = cl[i]; if (!ust(c.x, c.y)) continue;
          for (const s of [-1, 1]) {                                   // -1: Lf side (-ty, tx), +1: R side (ty, -tx)
            const nx = s * c.ty, ny = -s * c.tx, adim = 14; let son = 0;
            for (let j = 1; j <= adim; j++) { const d = (c.w + pay) * j / adim; if (!ust(c.x + nx * d, c.y + ny * d)) break; son = d; }
            const w = Math.max(0.5, Math.min(c.w, son - pay)); if (s < 0) c.wl = w; else c.wr = w;
          } }
        nesne.son.kesik = cl.slice(0, N + 1).filter(c => c.wl < c.w || c.wr < c.w).length;
        // past the last cut sample a side widens gradually, never in one step (a step drew a short ink bar across the ribbon,
        // the hollow wedge of the 4th audit): the side leaves tail1's outline at an angle with the ribbon's paint between
        for (let i = 1; i < cl.length; i++) { const a = cl[i - 1], c = cl[i], ds = Math.hypot(c.x - a.x, c.y - a.y) * 0.6;
          c.wl = Math.min(c.wl, a.wl + ds); c.wr = Math.min(c.wr, a.wr + ds); }
      }
      const Lf = cl.map(c => ({ x: c.x - c.ty * c.wl, y: c.y + c.tx * c.wl })), R = cl.map(c => ({ x: c.x + c.ty * c.wr, y: c.y - c.tx * c.wr })), K = cl.length - 1;
      if (root.__kuyrukHata) { const gg = q => { const r = V.toGlobal(q); return [Math.round(r.x * 10) / 10, Math.round(r.y * 10) / 10]; }; nesne.son.Lf = Lf.map(gg); nesne.son.R = R.map(gg); nesne.son.w = cl.map(c => Math.round(c.w * 10) / 10); }
      g.clear();
      // fills are built segment by segment (one simple quad per step): one long outline that twists a little (the width
      // change at the mouth, the bend caps) lost pieces in triangulation and left the ink standing apart (audit 2 Dec, round 3)
      const seritler = (A, B2, renk) => { for (let i = 0; i < K; i++) g.poly([A[i].x, A[i].y, A[i + 1].x, A[i + 1].y, B2[i + 1].x, B2[i + 1].y, B2[i].x, B2[i].y]); g.fill(renk); };
      seritler(Lf, R, 0x38e6d8);
      const ic = (A, B2, q) => A.map((p, i) => ({ x: p.x + (B2[i].x - p.x) * q, y: p.y + (B2[i].y - p.y) * q }));
      // the magenta shadow edge is solid (a see-through band read as a wedge over the curtain)
      const gl = ic(R, Lf, 0.3); seritler(R, gl, 0xd21f6e);
      const h1 = ic(Lf, R, 0.16), h2 = ic(Lf, R, 0.3); g.moveTo(h1[2].x, h1[2].y); for (let i = 3; i < 12; i++) g.lineTo(h1[i].x, h1[i].y); for (let i = 11; i >= 2; i--) g.lineTo(h2[i].x, h2[i].y); g.closePath(); g.fill({ color: 0xe9fffb, alpha: 0.85 });
      // ink on the two sides only, from inside tail1 to the mouth centre: both ends sit under tail1 and under the ring
      g.moveTo(Lf[0].x, Lf[0].y); for (let i = 1; i <= N; i++) g.lineTo(Lf[i].x, Lf[i].y); g.stroke({ width: sw, color: 0x1a0f24, join: 'round', cap: 'round' });
      g.moveTo(R[0].x, R[0].y); for (let i = 1; i <= N; i++) g.lineTo(R[i].x, R[i].y); g.stroke({ width: sw, color: 0x1a0f24, join: 'round', cap: 'round' });
    } };
    return nesne;
  }

  // =====================================================================================================================
  // 2. layout
  // =====================================================================================================================
  function diz() {
    const Y = S.yerlesim; if (!Y || !blok) return;
    const V = Y.gorunen;
    let f = { x: V.x, y: V.y, w: V.w, h: V.h * 0.87 };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - Y.x) / Y.k, y: (bolge.free.y - Y.y) / Y.k, w: bolge.free.w / Y.k, h: bolge.free.h / Y.k };
    const prt = V.h > V.w * 1.05; durum.port = prt;
    const yedi = durum.rows === 7, K = prt ? (yedi ? KUTU.port7 : KUTU.port) : (yedi ? KUTU.land7 : KUTU.land);
    const s = Math.min(f.w * (prt ? 0.985 : 0.99) / K.w, f.h / K.h);
    // the shelf strip (under the lamp's foot) ends on the bar: the block is bottom-aligned to the free area
    const ust = f.y + f.h - (K.y + K.h) * s;
    blok.scale.set(s); blok.position.set(f.x + f.w / 2 - (K.x + K.w / 2) * s, ust);
    arka.scale.set(s); arka.position.copyFrom(blok.position); zemin.scale.set(s); zemin.position.copyFrom(blok.position);
    durum.s = s;
    const ax = x => (x - blok.x) / s, ay = y => (y - blok.y) / s;
    const x0 = ax(V.x) - 20, x1 = ax(V.x + V.w) + 20, y0 = ay(V.y) - 20, y1 = ay(V.y + V.h) + 20;
    sar.dolgu.clear().rect(x0, y0, x1 - x0, Math.max(0, 0 - y0)).fill(FILL_TOP).rect(x0, 720, x1 - x0, Math.max(10, y1 - 720)).fill(FILL_BOT);
    // the shelf follows the foot when the lamp is stretched for 7 rows
    const ayak = BY + (AYAK - BY) * (yedi ? 7 / 6 : 1); sar.yakin.y = ayak - AYAK;
    sar.yakinDolgu.clear().rect(x0, NEAR_Y + 90, x1 - x0, Math.max(10, y1 - sar.yakin.y - NEAR_Y - 90)).fill(FILL_BOT);
    // breathing room above the bar (house rule 12 px, bar-nefes.js): the shelf ends 14 css px above the bar's top edge
    const nefes = 14 / ((Y.k || 1) * s), rafAlt = (K.y + K.h) - nefes; SO.rafAlt = rafAlt;
    sar.altDolgu.clear();
    if (!prt) {
      sar.yakinMaske.clear().rect(x0, y0, x1 - x0, rafAlt - y0).fill(0xffffff); sar.yakin.mask = sar.yakinMaske; sar.yakinMaske.visible = true;
      sar.altDolgu.rect(x0, rafAlt - 1, x1 - x0, Math.max(10, y1 - rafAlt + 1)).fill(FILL_BOT);
    } else { sar.yakin.mask = null; sar.yakinMaske.clear(); sar.yakinMaske.visible = false; }
    if (sar.kapak) sar.kapak.visible = prt;
    // portrait: the tall painted wall covers the window; the genie floats over the lamp's shoulder
    port.visible = prt; sar.duvar.visible = !prt; sar.dolgu.visible = !prt;
    if (prt) { const k = Math.max(V.w / 720, V.h / 1280); port.width = 720 * k; port.height = 1280 * k; port.position.set(V.x + (V.w - port.width) / 2, V.y + (V.h - port.height) / 2); }
    cinYer(prt ? P_GENIE.waist : WAIST, prt ? P_GENIE.k : 1);
    SEAL = prt ? SEAL_P : SEAL_L; muhur.forEach((m, i) => m.kap.position.set(SEAL[i][0], SEAL[i][1]));
    // the logo: top-left of the visible area, never over the top seal
    // portrait: 37 % of the window width (was 42 %: the genie's pointing finger touched LOOPHOLE at 390, audit 3 Dec round 4)
    const lk = prt ? Math.min(1.25, (V.w * 0.37) / (228 * s)) : 1;
    logo.scale.set(1); logo.width = 228 * lk; logo.height = 108.3 * lk;
    // a clear margin above and left of it (2 % of the window height, at least 8 design px): the painted letters reach the
    // texture's edge, so a smaller margin reads as a cut "GENIE"; in landscape it shrinks rather than covering the top seal
    const pay = Math.max(V.h * 0.02, 8) / s;
    logo.position.set(ax(V.x) + pay, ay(V.y) + pay);
    const yer = SEAL[2][1] - 52 - logo.y;
    if (!prt && logo.height > yer) { const q = Math.max(0.6, yer / logo.height); logo.width *= q; logo.height *= q; }
    SO.serbest = f;
    if (S.MANUAL) S.ciz();
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  function kutuCss(r) {
    const Y = S.yerlesim; if (!Y || !blok) return null; const s = blok.scale.x * Y.k, x = Y.x + blok.x * Y.k, y = Y.y + blok.y * Y.k;
    return { x: x + r.x * s, y: y + r.y * s, w: r.w * s, h: r.h * s, olcek: s, hucre: CELL * s };
  }
  const kutu = () => kutuCss(durum.port ? (durum.rows === 7 ? KUTU.port7 : KUTU.port) : (durum.rows === 7 ? KUTU.land7 : KUTU.land));
  // the board's frame = the lamp, from its top to its foot (stretched 7/6 about the board centre for 7 rows)
  const tahtaKutu = () => { const k = durum.rows === 7 ? 7 / 6 : 1, y0 = BY + (LAMP.y - BY) * k, y1 = BY + (AYAK - BY) * k; return kutuCss({ x: LAMP.x, y: y0, w: LAMP.w, h: y1 - y0 }); };
  // the lamp's opening (the cells) in CSS px: the brightness measures of the proof frames read this box
  const acikKutu = () => kutuCss({ x: AC[0], y: AC[1], w: AC[2] - AC[0], h: (AC[3] - AC[1]) * (durum.rows / 6) });

  // =====================================================================================================================
  // 3. the event player
  // =====================================================================================================================
  function tepki(d, o) { if (!G) return null; SO.tepkiSay[d] = (SO.tepkiSay[d] || 0) + 1; return G.tepki(d, o); }
  const lambaSay = gorunen => gorunen.filter(Boolean).reduce((n, col) => n + col.filter(x => x === 'BONUS').length, 0);
  // tension only from what is on screen: the reels after the one that shows the 2nd BONUS slow down (reveal.lamps)
  function beklentiKurali(e) {
    const on = []; let n = 0; for (let c = 0; c < COLS; c++) { on.push(n); n += (e.lamps && e.lamps[c]) || 0; }
    return { kosul: (gorunen, c) => (e.lamps ? on[c] >= 2 : lambaSay(gorunen) >= 2), tut: id => id === 'BONUS' };
  }
  function makaraDurdu(ev) {
    if (!st) return; const ids = ev.ids || [], c = ev.c;
    const b = ids.filter(x => x === 'BONUS').length;
    if (b) { st.lamba += b; ses('bonus_land', { semis: (st.lamba - 1) * 2 }); if (st.lamba === 2) tepki('anticipate'); }
    else if (ids.includes('WILD')) ses('land_wild');
    else if (ids.some(x => /^H/.test(x))) ses('land_high', { vol: 0.75, semis: c * 0.5 });
    const p = hucre(c, 2); G.bak(p.x, p.y);
  }

  const OLAY = {
    // One Wish: the three seals come already lit
    async wish(e) {
      st.mult = e.mult; ses('wish_grant'); tepki('carpan');
      for (let i = 0; i < 3; i++) { muhur[i].yaz(e.seals[i].v); muhur[i].ayarla(false); }
      for (let i = 0; i < 3; i++) { muhurYak(i, e.seals[i].v); await S.wait(0.16); }
      S.Efekt.gecis.renk(BONUS_ISIK.wish, { guc: 0.14, vinyet: 0.3, sure: 0.4 });
      await S.wait(0.3);
    },
    async reveal(e, sonraki, hooks) {
      const free = e.gameType === 'freegame';
      if (!free) hooks.spinStart({ first: st.ilk, free: false });
      st.ilk = false; st.sonTahta = e; st.lamba = 0; antSay = 0; gosterGen++;
      tahta.kazancTemizle(true); seritTemizle(); tutarKaldir(); S.saat.slam(false); st.slam = false;
      muhurKoy(e.seals);
      if (G.durum === 'idle' || G.durum === 'react_small') tepki('spin');
      await tahta.don(e.board, { turbo: durum.turbo > 0 || durum.hizli, beklenti: durum.turbo === 2 ? null : beklentiKurali(e) });
      G.bak(null);
      if (!sonraki || sonraki.type !== 'win') {
        if (!free && (!sonraki || sonraki.type === 'finalWin')) { kayipSeri++; if (kayipSeri >= 3 && Math.random() < 0.5) { kayipSeri = 0; tepki('sad'); } }
        hooks.spinEnd({ win: 0, total: st.toplam });
        if (st.slam) S.saat.slam(false);
      }
    },
    // the genie draws a smoke ribbon from her finger along every winning path (right to left) to the seal it lights;
    // the paths' sum shows over the board, then the product of the lit seals stamps it and it counts to the spin win
    async win(e, sonraki, hooks) {
      kayipSeri = 0;
      const x = e.spinWin / 100, paths = e.paths || [], hz = yavas();
      const kz = tahta.kazanc(paths.map(p => ({ hucreler: p.cells, tur: 'kume', renk: 0x7ff3ee, izYap: () => null })), { turbo: durum.turbo > 0 });
      tepki(x >= 10 ? 'react_big' : 'react_small');
      ses(x >= 10 ? 'win_big' : x >= 2 ? 'win_mid' : 'win_small', { tier: x >= 50 ? 4 : x >= 10 ? 3 : x >= 2 ? 2 : 1 });
      const sira = paths.slice(0, 4), kalan = paths.slice(4);
      for (const p of sira) await serit(p, hz);
      if (kalan.length) await Promise.all(kalan.map(p => serit(p, hz * 0.6)));
      // the sum of the paths
      // the paths' sum goes to the bar first, the seals' product stamps it and the bar counts on to the spin win; the board's
      // sign only mirrors the bar (both always show one amount)
      const raw = Math.min(e.raw, E.WINCAP), son = Math.min(E.WINCAP, st.toplam + e.spinWin) - st.toplam, ara = Math.min(raw, son);
      tutarYaz(0, e.mult > 1 ? 44 : 50);
      if (e.mult > 1 && ara > 0 && ara < son) { hooks.win({ total: st.toplam + ara }); await S.wait(0.4 * hz); await carpim(e.mult); }
      st.toplam = Math.min(E.WINCAP, st.toplam + e.spinWin); hooks.win({ total: st.toplam });
      await S.wait(0.4 * hz);
      await kz;
      hooks.spinEnd({ win: e.spinWin, total: st.toplam });
      if (st.slam) S.saat.slam(false);
      SO.sonMuhur = muhur.map(m => ({ v: m.v, lit: m.lit }));       // the seals as the win left them (test record; they fade ~2 s later)
      kazancGoster(paths);
    },
    // BONUS lamps that start the wishes; on the Mystery Lamp spin they are counted 1, 2, 3 ... (the count is the outcome)
    async trigger(e) {
      tepki('bonus'); ses('bonus_trigger', { semis: Math.max(0, e.count - 3) * 2 });
      const vurgu = e.cells.map(([c, r]) => { const p = efekt(hucre(c, r)); return S.Efekt.hale(p.x, p.y, { yaricap: 70 * durum.s, renk: 0xff4fb0, nabiz: 2.2 }); });
      const kz = tahta.kazanc({ hucreler: e.cells, tur: 'kume', renk: 0xff4fb0, izYap: () => null });
      if (st.ctx.mode === 'mysterylamp') await lambaSayim(e.cells);
      await kz; await S.wait(0.3);
      for (const h of vurgu) if (h && h.kapat) h.kapat(0.3);
    },
    // the shell runs the game's own intro scene (SahneOyun.bonusGiris, ui-core 0.3.1); its way out (bonusGirisBitti) switches the
    // board behind the scene. A shell without the scene (or a failed one) still gets the old smoke curtain.
    async fsTrigger(e, sonraki, hooks) {
      st.bonus = e.kind; st.tabanKazanc = st.toplam; durum.tur = e.kind; st.fsBekleyen = e; st.girisGecti = false; gosterGen++;
      if (root.Ses && root.Ses.isit) root.Ses.isit(['bonus_card', 'transition_in', 'transition_out', e.kind === 'unbottled' ? 'music:hidden' : 'music:bonus', 'seal_double', 'wish_grant', 'genie_snap', 'mult_apply', 'bonus_trigger']);
      await hooks.bonusStart({ kind: e.kind, spins: e.spins });
      if (!st.girisGecti) {
        await dumanPerde(BONUS_ISIK[e.kind] || 0xff4fb0, () => { girisKaldir(); tahtaGec(e); });
        muzik(e.kind === 'unbottled' ? 'hidden' : 'bonus');
      }
      st.fsBekleyen = null;
      if (e.kind === 'unbottled') { tepki('cikis', { oncelik: 9 }); ses('seal_double'); for (let i = 0; i < 3; i++) { muhurYak(i, e.seals[i].v); await S.wait(0.12); } }
      else tepki('bonus');
    },
    fsSpin(e, sonraki, hooks) { hooks.fsSpin({ left: e.left }); hooks.spinStart({ first: false, free: true }); },
    // Unbottled: before every free spin one seal doubles
    async sealUp(e) {
      tepki('carpan'); ses('seal_double', { semis: e.seal * 2 });
      await muhurKatla(e.seal, e.to);
      muhurKoy(e.seals);
    },
    // Three / Master Wish: 3+ BONUS add spins and double every seal
    async addSpins(e, sonraki, hooks) {
      ses('retrigger'); tepki('bonus');
      await tahta.kazanc({ hucreler: e.cells, tur: 'kume', renk: 0xff4fb0, izYap: () => null });
      await Promise.all(e.seals.map((s, i) => S.wait(i * 0.12).then(() => muhurKatla(i, s.v))));
      muhurKoy(e.seals);
      if (e.add > 0) hooks.retrigger({ added: e.add, left: e.left });
    },
    // the genie's contract: an Unbottled round below the floor is topped up (the book says by how much)
    async contractFloor(e, sonraki, hooks) {
      tepki('carpan'); ses('contract_sign');
      const p = kuklaBlok(G, 'contractTip'); if (p) { const q = efekt(p); S.Efekt.patlat('isilti', q.x, q.y, { adet: 12, renk: [0xffffff, 0xffd24a] }); }
      tutarYaz(0, 46);
      st.toplam = Math.min(E.WINCAP, st.toplam + e.add); hooks.win({ total: st.toplam });
      await S.wait(0.9);
    },
    wincap(e, sonraki, hooks) { st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); tepki('react_big', { oncelik: 9 }); S.Efekt.sarsinti(12, 0.5); },
    async fsEnd(e, sonraki, hooks) {
      if (st.gec) { S.saat.skip(false); tahta.kazancTemizle(true); seritTemizle(); if (st.sonTahta) tahta.koy(st.sonTahta.board); }
      tutarKaldir();      // the total card counts the bonus win: the board's sign steps aside
      muhurKoy(e.seals);
      const kart = hooks.bonusEnd({ kind: st.bonus, win: e.win, total: st.toplam, skipped: st.gec, capped: st.tavan });
      // ui-core 0.3.3: the total is the game's own scene (sayimSahnesi), which celebrates and brings the base back itself
      await kart;
      if (st.tabanda) { st.tabanda = false; muzik('base'); tepki('idle', { oncelik: 9 }); } else await bonusCikis();
      st.bonus = null; st.gec = false; st.kartli = true;
    },
    async finalWin(e, sonraki, hooks) { const kart = hooks.final({ win: e.win }); if (st.kartli) await kart; else await kutla(e.win / 100, kart); },
  };

  // ---- the smoke ribbon: from the genie's fingertip, right to left through the path's reels, to the seal it lights
  const fxSerit = [];
  function serit(p, hz) {
    const PX = root.PIXI; SO.sayac.serit++;
    const kol = {}; for (const [c, r] of p.cells) (kol[c] = kol[c] || []).push(r);
    const pts = [], uc = kuklaBlok(G, 'finger') || { x: 930, y: 260 };
    pts.push(uc);
    for (let c = p.n - 1; c >= 0; c--) { const rs = kol[c] || [2]; const r = rs.reduce((a, b) => a + b, 0) / rs.length; const q = hucre(c, r); pts.push({ x: q.x, y: q.y }); }
    const hedef = p.light != null ? { x: SEAL[p.light][0], y: SEAL[p.light][1] } : null;
    if (hedef) pts.push(hedef);
    const yol = egri(pts, 9), g = new PX.Graphics(); seritKat.addChild(g);
    const s = { g, yol, k: 0, alfa: 1, vurgu: 1, faz: Math.random() * 6, p }; fxSerit.push(s);
    const bas = new PX.Sprite(S.doku.al('puff')); bas.anchor.set(0.5); bas.width = bas.height = 70; bas.tint = 0x9ff7f2; bas.alpha = 0.9; seritKat.addChild(bas); s.bas = bas;
    ses('smoke_ribbon', { semis: Math.min(6, p.n - 3) });
    const sure = (0.42 + 0.06 * p.n) * hz;
    return S.tween(sure, (e2, k) => { s.k = k; seritCiz(s, 0); const q = yol[Math.min(yol.length - 1, Math.floor(k * (yol.length - 1)))]; bas.position.set(q.x, q.y); bas.rotation += 0.06; }, S.ease.inOut)
      .then(async () => {
        bas.destroy(); s.bas = null;
        if (hedef) await muhurYak(p.light, null);
        else { const q = efekt(yol[yol.length - 1]); S.Efekt.patlat('duman', q.x, q.y, { adet: 4, renk: 0x9ff7f2 }); }
      });
  }
  // Catmull-Rom through the points, n samples per segment
  function egri(P, n) {
    const out = [];
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t;
        out.push({ x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
                   y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3) }); }
    }
    out.push(P[P.length - 1]); return out;
  }
  // three soft strokes (wide translucent turquoise, a lighter body, a thin bright core); the ribbon ripples slowly while it stays
  function seritCiz(s, t) {
    const g = s.g; if (g.destroyed) return; g.clear();
    const n = Math.max(2, Math.floor(s.k * (s.yol.length - 1)) + 1), pts = [];
    for (let i = 0; i < n; i++) { const a = s.yol[i], b = s.yol[Math.min(s.yol.length - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
      const w = Math.sin(t * 1.6 + i * 0.35 + s.faz) * 5; pts.push({ x: a.x - dy / L * w, y: a.y + dx / L * w }); }
    const ciz = () => { g.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y); };
    const a = s.alfa * (s.vurgu == null ? 1 : s.vurgu);
    ciz(); g.stroke({ width: 34, color: 0x18d6e0, alpha: 0.26 * a, cap: 'round', join: 'round' });
    ciz(); g.stroke({ width: 17, color: 0x7ff3ee, alpha: 0.55 * a, cap: 'round', join: 'round' });
    ciz(); g.stroke({ width: 5, color: 0xffffff, alpha: 0.75 * a, cap: 'round', join: 'round' });
  }
  function seritDalga(t) { for (const s of fxSerit) if (!s.bas) seritCiz(s, t); }
  function seritTemizle() {
    const list = fxSerit.splice(0);
    for (const s of list) S.tween(0.35, (e, k) => { s.alfa = 1 - k; seritCiz(s, 0); }, S.ease.lin, { ambient: true }).then(() => { if (!s.g.destroyed) s.g.destroy(); if (s.bas && !s.bas.destroyed) s.bas.destroy(); });
  }

  /* ---- after the spin: the win signs go (owner 2 Dec night: "after the spin the lines stay like that")
     1. every path is already on screen together (ribbons, winners, the dimmed rest, the amount): it holds a moment;
     2. at most ONE round path by path (<= 0.4 s each, skipped when it would make the whole show longer than ~2 s);
     3. then ribbons, amount and dimming fade: the board is back to full brightness at most ~2 s after the spin's end.
     Autoplay and turbo: no round, shorter hold. A new spin (reveal) or a bonus cancels the show (gosterGen).          */
  async function kazancGoster(paths) {
    const gen = ++gosterGen, ok = () => gen === gosterGen && !st.gec;
    const kisa = durum.turbo > 0 || durum.hizli || !!(st && st.ctx && st.ctx.auto);
    const W = t => S.wait(t, { ambient: true });
    SO.sayac.goster = (SO.sayac.goster || 0) + 1;
    await W(kisa ? 0.25 : 0.5); if (!ok()) return;
    const n = paths.length, adim = Math.min(0.4, 1.0 / Math.max(1, n));
    if (!kisa && n >= 2 && adim >= 0.2) {
      for (const p of paths) {
        if (!ok()) return;
        const set = new Set(p.cells.map(([c, r]) => c + ',' + r));
        for (let c = 0; c < COLS; c++) for (let r = 0; r < durum.rows; r++) tahta.karart(c, r, !set.has(c + ',' + r));
        for (const s of fxSerit) s.vurgu = s.p === p ? 1 : 0.18;
        await W(adim);
      }
      if (!ok()) return;
      for (const s of fxSerit) s.vurgu = 1;
    }
    tahta.kazancTemizle(false); seritTemizle(); tutarKaldir();
    // the seals the paths lit go dark with them (audit 2 Dec, round 3): in the base game every seal is dark again before the next
    // spin anyway (math: no carry), so the board is wholly idle ~2 s after the spin. In a bonus lit seals really stay lit.
    if (!st.bonus && !durum.bonus) muhurSondur();
    SO.sayac.sondu = (SO.sayac.sondu || 0) + 1;
  }

  // ---- amounts over the board (painted digits, the shell's money format)
  // the board's own amount sign never shows another amount than the bar (DENETIM-DONGUSU §4, money consistency): it mirrors the
  // bar's visible field (WIN, or TOTAL in a bonus) every frame, so it counts with the bar's own count; the stage only moves the
  // bar on (hooks.win), it never counts a number of its own
  function barMetin() {
    try { const d = root.document, tot = d.querySelector('[data-ui="bar-total"]');
      const alan = tot && tot.getClientRects().length && root.getComputedStyle(tot).display !== 'none' ? 'bar-total-value' : 'bar-win-value';
      const e = d.querySelector('[data-ui="' + alan + '"]'); return e ? ((e.getAttribute('aria-label') || e.textContent || '').replace(/[^0-9.,]/g, '')) : ''; } catch (e) { return ''; }
  }
  function tutarYaz(v, h) {
    tutarKaldir();
    const n = sayiYap(h, { bicim: x => SO.para(Math.round(x)) }); n.kur(barMetin() || ''); n.view.visible = !!barMetin(); n.view.position.set(BX, BY + 40); ustKat.addChild(n.view); tutar = n;
    // the same moment as the bar: a DOM observer on the bar (its count writes the text; the sign follows before the next paint)
    let son = n.metin, gozcu = null;
    // an empty bar field (ui-core 0.3.2: while a card counts) empties the sign too: one amount on screen, the card's own.
    // audit 2 Dec (round 2): the sign lagged the bar by one stage frame (3.87 / $6.60, 0.05 / $0.06): the DOM bar changes at once,
    // the canvas only on its next tick (under the manual test clock: only on Sahne.step). The observer runs before the browser
    // paints, so the stage is drawn right here: canvas and bar reach the screen in the same paint.
    const esle = () => { if (n.view.destroyed) { if (gozcu) gozcu.disconnect(); return; } const m = barMetin(), vis = !!m, deg = n.view.visible !== vis || (m && m !== son);
      n.view.visible = vis; if (m && m !== son) { son = m; n.kur(m); } if (deg && S.app) { try { S.app.render(); } catch (e) {} } };
    try { const bar = root.document.querySelector('[data-ui="bar"]'); if (bar && root.MutationObserver) { gozcu = new root.MutationObserver(esle); gozcu.observe(bar, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'class', 'hidden', 'style'] }); } } catch (e) {}
    const yk = n.yokEt; n.yokEt = () => { if (gozcu) gozcu.disconnect(); yk(); };
    n.view.scale.set(0.4); S.tween(0.22, (e, k) => { if (!n.view.destroyed) n.view.scale.set(0.4 + 0.6 * S.ease.back(k)); });
    return n;
  }
  function tutarKaldir() { const n = tutar; tutar = null; if (n) S.tween(0.2, (e, k) => { if (!n.view.destroyed) n.view.alpha = 1 - k; }, S.ease.lin, { ambient: true }).then(() => n.yokEt()); }
  // the product of the lit seals: rises from the handle, grows with its size, flies onto the amount and stamps it
  async function carpim(mult) {
    const PX = root.PIXI, kap = new PX.Container(), h = Math.min(120, 36 + 13 * Math.log2(mult));
    const n = sayiYap(h).kur('x' + mult); kap.addChild(n.view); ustKat.addChild(kap);
    const from = { x: 230, y: 314 }, to = { x: BX, y: BY - 20 }; kap.position.set(from.x, from.y);
    if (mult >= 10) tepki('carpan');
    await S.tween(0.5 * yavas(), (e, k) => { kap.position.set(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k - Math.sin(Math.PI * k) * 70); kap.scale.set(0.5 + 0.7 * k); }, S.ease.inOut);
    ses('mult_apply', { tier: mult >= 100 ? 4 : mult >= 30 ? 3 : mult >= 10 ? 2 : 1 });
    const p = efekt(to); S.Efekt.patlat('kivilcim', p.x, p.y, { adet: 12 + Math.min(20, Math.log2(mult) * 3), renk: [0xffffff, 0x7ff3ee] });
    S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 120 * durum.s * (1 + Math.log10(mult) * 0.4), renk: 0x7ff3ee, sure: 0.4 });
    if (mult >= 100) S.Efekt.sarsinti(4 + Math.log10(mult) * 2, 0.3);
    S.tween(0.3, (e, k) => { kap.scale.set(1.2 + 0.3 * k); kap.alpha = 1 - k; }).then(() => kap.destroy({ children: true }));
    await S.wait(0.15 * yavas());
  }
  // Mystery Lamp: the lamps that landed are counted on the board, reel by reel, with a rising stamp
  async function lambaSayim(cells) {
    const pos = cells.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), hz = yavas();
    SO.sayac.lambaSay = 0;
    for (let i = 0; i < pos.length; i++) {
      if (st.gec) break; const [c, r] = pos[i];
      tahta.etiket(c, r, '#' + (i + 1), { dy: 0 });
      ses('bonus_land', { semis: i * 2 }); SO.sayac.lambaSay = i + 1;
      const q = efekt(hucre(c, r)); S.Efekt.sokHalkasi(q.x, q.y, { yaricap: 60 * durum.s, renk: 0xff4fb0, sure: 0.3 });
      await S.wait(0.3 * hz);
    }
    if (pos.length >= 5) S.Efekt.sarsinti(7, 0.35);
    await S.wait(0.45 * hz);
  }

  /* oynat(round, hooks, ctx): plays one round's events in order. round.events is the engine's book. */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [];
    st = { toplam: 0, ilk: true, bonus: null, tavan: false, gec: false, slam: false, kartli: false, tabanKazanc: 0, sonTahta: null, ctx: ctx || {}, lamba: 0, mult: 1 };
    durum.mesgul = true; SO.sayac.tur++; S.saat.skip(false); S.saat.slam(false);
    if (st.ctx.mode === 'mysterylamp') { S.Efekt.gecis.renk(BONUS_ISIK.three, { guc: 0.12, vinyet: 0.35, sure: 0.4 }); }
    try {
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i];
        // a skipped bonus is NOT played faster: what is left is only added up, then the total card (shell rule)
        if (st.gec && st.bonus && e.type !== 'fsEnd') {
          if (e.type === 'win') st.toplam = Math.min(E.WINCAP, st.toplam + e.spinWin);
          else if (e.type === 'contractFloor') st.toplam = Math.min(E.WINCAP, st.toplam + e.add);
          else if (e.type === 'wincap') { st.tavan = true; st.toplam = e.win; }
          else if (e.type === 'reveal') st.sonTahta = e;
          continue;
        }
        const h = OLAY[e.type]; say(e.type);
        if (h) await h(e, ev[i + 1], hooks); else console.warn('sahne-oyun: no handler for event "' + e.type + '"');
      }
    } finally {
      durum.mesgul = false; S.saat.skip(false); S.saat.slam(false); if (kutlama) kutlaBitir();
      if (st.ctx.mode === 'mysterylamp' && !durum.bonus) S.Efekt.renkKatmani().sifirla(0.4);
    }
  }

  // =====================================================================================================================
  // 4. transitions and celebrations
  // =====================================================================================================================
  const muzik = ad => { if (root.Ses) root.Ses.muzik(ad); };
  // a smoke curtain: big puffs bloom out of the spout and fill the window, the scene changes behind them, they rise away
  async function dumanPerde(renk, orta) {
    const PX = root.PIXI, V = S.yerlesim.gorunen, kap = new PX.Container(); S.katman.ust.addChild(kap);
    const ort = new PX.Graphics().rect(V.x - 60, V.y - 60, V.w + 120, V.h + 120).fill(0x2a0f3a); ort.alpha = 0; kap.addChild(ort);
    const kaynak = S.katman.ust.toLocal(blok.toGlobal({ x: SPOUT[0], y: SPOUT[1] })), R = Math.hypot(V.w, V.h);
    const puf = []; for (let i = 0; i < 16; i++) { const p = new PX.Sprite(S.doku.al('puff')); p.anchor.set(0.5); p.tint = i % 3 ? 0x9ff7f2 : renk; p.alpha = 0; kap.addChild(p);
      const a = Math.random() * Math.PI * 2, d = (0.15 + 0.5 * Math.random()) * R; puf.push({ p, x: V.x + V.w / 2 + Math.cos(a) * d * 0.6, y: V.y + V.h / 2 + Math.sin(a) * d * 0.45, b: R * (0.35 + 0.25 * Math.random()), r: Math.random() * 6 }); }
    ses('transition_in'); tepki('bonus');
    await S.tween(0.6, (e, k) => { for (const q of puf) { q.p.position.set(kaynak.x + (q.x - kaynak.x) * k, kaynak.y + (q.y - kaynak.y) * k); q.p.width = q.p.height = q.b * (0.2 + 0.8 * k); q.p.alpha = Math.min(1, k * 1.6); q.p.rotation = q.r + k; } ort.alpha = k * 0.92; }, S.ease.out);
    orta && orta(); SO.sayac.gecis++;
    if (S.MANUAL) S.ciz();
    await S.wait(0.12);
    ses('transition_out');
    await S.tween(0.7, (e, k) => { for (const q of puf) { q.p.y = q.y - k * 260; q.p.alpha = 1 - k; q.p.rotation = q.r + 1 + k * 0.6; } ort.alpha = 0.92 * (1 - k); }, S.ease.in);
    kap.destroy({ children: true });
  }
  function bonusSahnesi(kind, rows) {
    durum.bonus = true; durum.tur = kind;
    const yedi = (rows || 6) === 7;
    if (yedi && !tahta7) { tahta7 = sar.tahtaYap(7); tahta7.koy(ilkTahta(7)); tahta7.turbo = tahta6.turbo; }
    tahta6.view.visible = !yedi; if (tahta7) tahta7.view.visible = yedi; tahta = yedi ? tahta7 : tahta6; durum.rows = yedi ? 7 : 6;
    sar.lamba.scale.y = yedi ? 7 / 6 : 1; diz();
    S.Efekt.renkKatmani().gec(BONUS_ISIK[kind] || 0xff4fb0, kind === 'unbottled' ? 0.2 : 0.12, 0.01); S.Efekt.renkKatmani().vinyet(kind === 'unbottled' ? 0.45 : 0.3, 0.01);
  }
  function tabanSahnesi() {
    durum.bonus = false; durum.tur = null; durum.rows = 6;
    if (tahta !== tahta6) tahta6.koy(ilkTahta(6));
    if (tahta7) { tahta7.kazancTemizle(true); tahta7.yokEt(); tahta7 = null; }
    tahta6.view.visible = true; tahta = tahta6; sar.lamba.scale.y = 1; diz();
    muhurKoy(E.T.seals.base.map(v => ({ v, lit: false })));
    S.Efekt.renkKatmani().sifirla(0.01);
  }
  async function bonusCikis() {
    await dumanPerde(0xffffff, () => { tahta.kazancTemizle(true); seritTemizle(); tutarKaldir(); tabanSahnesi(); });
    muzik('base');
    tepki('idle', { oncelik: 9 });
  }
  /* kutla(x, kart): while the shell's card (a promise) is open, the stage celebrates behind it in proportion to the win:
     soft rays behind the lamp, a coin fountain out of the spout, the genie laughs with her arms up. */
  async function kutla(x, kart) {
    if (!(x >= SO.esikler.big) || st.gec) { await kart; return; }
    SO.sayac.kutlama++;
    // the card counts the win: the board's own amount label and smoke lines step aside (audit: two amounts on screen at once)
    tutarKaldir(); seritTemizle();
    const s = durum.s, m = efekt({ x: BX, y: BY }), sp = efekt({ x: SPOUT[0] - 30, y: SPOUT[1] - 10 }), epic = x >= SO.esikler.epic || st.tavan;
    tepki('react_big', { oncelik: 9 });
    kutlama = { isin: S.Efekt.isinlar(m.x, m.y, { yaricap: 560 * s, renk: 0x7ff3ee, alfa: 0.35, katman: S.katman.sahne }),
      // the coins land and bounce on the shelf, 10 px above its cut: none of them falls over the bet bar
      cesme: S.Efekt.paraCesmesi(sp.x, sp.y, { kazanc: x, sure: 30, doku: 'coin', kenar: null, olcek: [0.15 * s, 0.24 * s],
        zemin: SO.rafAlt != null ? efekt({ x: 0, y: SO.rafAlt - 10 }).y : null, sekme: 0.3 }) };
    S.Efekt.sarsinti(epic ? 9 : 5, 0.4);
    try { await kart; } finally { kutlaBitir(); }
  }
  function kutlaBitir() { const k = kutlama; kutlama = null; if (!k) return; if (k.cesme && k.cesme.durdur) k.cesme.durdur(); if (k.isin) k.isin.kapat(0.4); }
  // the shell's big-win tiers arrive through the sound hook: each tier hits the scene again
  function kutlamaKademe(ad) { if (!kutlama) return; S.Efekt.sarsinti(ad === 'max_win' ? 12 : 7, 0.35); tepki('react_big', { oncelik: 9 }); }

  // ---- clip effect events -> particles. Point: the part named in the event.
  function fxOlay(e) {
    if (!e) return; SO.sayac.fx++; const d = e.data || {};
    const parca = d.parca || d.part; if (!parca) return;
    const p = kuklaBlok(G, parca); if (!p) return; const q = efekt(p);
    S.Efekt.patlat(/duman|smoke|puff/.test(e.name) ? 'duman' : 'isilti', q.x, q.y, { adet: 5, renk: [0x9ff7f2, 0xffffff] });
  }

  // =====================================================================================================================
  // 5. the bonus intro scenes (ui-core 0.3.1: oyun.bonusGiris / oyun.bonusGirisBitti). Owner 2 Dec night: "the bonus intro
  //    screen looks very amateur" -> no card: each bonus has its own full-screen moment with its own light, its own painted
  //    name (art/gen raw giris_ad_v1) and the spin count in the game's painted digits (giris_rakam), the genie acting in it.
  //      three      the lounge becomes a little wish theatre: three pink spotlights, a wish seal drops into each, the genie
  //                 rolls in and snaps her fingers
  //      master     the golden contract vault: the camera pushes towards the blazing vault door, coins pour out, a giant
  //                 gold seal slams onto the pedestal while the genie rises with a power gesture
  //      unbottled  the small lamp rattles in the dark under the painted smoke tornado, its lid blows off (painted, top right),
  //                 the tornado stands on its open top and the genie spirals out of its spout in a crimson starburst
  //    Audit 2 Dec night: in every scene the genie comes out of the small painted lamp (giris/lamba_kucuk), standing on the
  //    floor just above the bar; her smoke tail runs without a break into its spout. Nothing sits under the bar.
  //    Each scene is a pure pose of its own time (poz(t)) plus one-shot hits (sounds, particles, clips) at fixed times, so a
  //    tap (ctx.atla) jumps to the held last frame and ctx.hizli resolves at once on it.
  // =====================================================================================================================
  async function girisRakamKur() {
    const PX = root.PIXI;
    try { const meta = await (await fetch('assets/art/giris/rakam.json')).json(), base = await PX.Assets.load('assets/art/giris/rakam.webp'); return S.Efekt.sayiAtlas(meta, base); }
    catch (e) { console.warn('sahne-oyun: intro digits missing', e); return RAKAM; }
  }
  const ar = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  const GIRIS = {
    three: { bg: 'bg_three', ad: 'ad_three', renk: 0xff4fb0, sure: 2.5, odak: [0.47, 0.6] },
    master: { bg: 'bg_master', ad: 'ad_master', renk: 0xffc21a, sure: 2.6, odak: [0.58, 0.45] },
    unbottled: { bg: 'bg_unbottled', ad: 'ad_unbottled', renk: 0xff2e63, sure: 2.8, odak: [0.5, 0.62] },
  };
  // the scene's frame: 1280x720 (landscape) or 720x1280 (portrait) design units around the centre of the visible window
  // Audit 2 Dec night: the genie always comes out of a lamp (the small painted lamp, standing on the floor just above the bar),
  // nothing sits under the bar, and the bottom centre stays free for the shell's "tap to continue".
  function girisYerlesim() {
    const V = S.yerlesim.gorunen, port = V.h > V.w * 1.05, FW = port ? 720 : 1280, FH = port ? 1280 : 720, u = Math.min(V.w / FW, V.h / FH);
    const cx = V.x + V.w / 2, cy = V.y + V.h / 2;
    // the bar's top edge (CSS px = stage global px) in the scene's units
    let alt = (V.y + V.h - cy) / u;
    try { const r = root.document.querySelector('[data-ui="bar"]').getBoundingClientRect(); if (r.height > 0) alt = Math.min(alt, (S.katman.ust.toLocal({ x: 0, y: r.top }).y - cy) / u); } catch (e) {}
    const yw = (V.w / u) / 2;                                            // half the visible width in scene units
    // the shell's "Tap to continue" sits bottom centre just above the bar: nothing of the scene stands in that zone
    let ip = 0;
    try { const W = root.innerWidth, e = root.document.querySelector('[data-ui="bonusintro-tap"] > *'), r = e && e.getBoundingClientRect();
      const sag = r && r.width > 0 ? r.right : W / 2 + Math.max(56, 0.055 * W); ip = (S.katman.ust.toLocal({ x: sag + 14, y: 0 }).x - cx) / u; } catch (e) { ip = 110; }
    // the small lamp: foot on the floor line, on the right, clear of the hint; its mouth (lamba_kucuk.json) and the genie's
    // waist follow from it (on the phone she is held inside the screen, her smoke bends to the spout)
    const lw = port ? 210 : 290, lh = lw * LK.size[1] / LK.size[0], zemin = alt - 8;
    const lx = Math.min(yw - lw / 2 - (port ? 22 : 12), Math.max(port ? 230 : 330, ip + lw / 2 + 4));
    const agiz = { x: lx - lw / 2 + LK.mouth[0] * lw / LK.size[0], y: zemin - lh + LK.mouth[1] * lh / LK.size[1] };
    const ck = port ? 0.85 : 1.0, cinX = port ? Math.min(agiz.x - 122 * ck, yw - 270 * ck - 32) : agiz.x - 122 * ck;
    return { V, port, u, cx, cy, kapla: Math.max(V.w / 1600, V.h / 900) / u, alt, yw, ip,
      lamba: { x: lx, y: zemin, w: lw, h: lh }, agiz,
      ad: port ? { x: 0, y: -470, w: Math.min(560, yw * 2 - 120) } : { x: -170, y: -238, w: 740 },
      sayi: port ? { x: 0, y: -328, h: 140 } : { x: -170, y: -92, h: 150 },
      etiket: port ? { x: 0, y: -222, w: 320 } : { x: -170, y: 12, w: 330 },
      cin: { x: cinX, y: agiz.y - 123 * ck - (port ? 26 : 0), k: ck } };     // phone: a little higher, clear of the hint
  }
  function bonusGiris(ctx) {
    const PX = root.PIXI, kind = GIRIS[ctx.kind] ? ctx.kind : 'three', C = GIRIS[kind], Y = girisYerlesim();
    girisKaldir();
    const kap = new PX.Container(); kap.label = 'giris:' + kind; kap.position.set(Y.cx, Y.cy); kap.scale.set(Y.u); S.katman.ust.addChild(kap);
    const g = giris = { kind, kap, t: 0, son: false, sayiBitti: false, yokEt: [], hz: Math.max(1, Math.min(1.4, +ctx.hiz || 1)) };
    SO.sayac.giris = (SO.sayac.giris || 0) + 1;
    // a dark plate under everything (the board must never show through the cover-scaled painting at odd window shapes)
    const taban = new PX.Graphics().rect(-Y.V.w / Y.u, -Y.V.h / Y.u, Y.V.w * 2 / Y.u, Y.V.h * 2 / Y.u).fill(0x12061a); kap.addChild(taban);
    // camera: the painting and the props that belong to its space
    const kam = g.kam = new PX.Container(); kap.addChild(kam);
    const bg = new PX.Sprite(S.doku.al(C.bg)); bg.anchor.set(0.5); bg.scale.set(Y.kapla * 1.16 * 1600 / bg.texture.width); kam.addChild(bg); g.bg = bg;
    const bgP = (u, v) => ({ x: (u - 0.5) * bg.width, y: (v - 0.5) * bg.height });      // a point of the painting, camera space
    const karanlik = new PX.Graphics().rect(-Y.V.w / Y.u, -Y.V.h / Y.u, Y.V.w * 2 / Y.u, Y.V.h * 2 / Y.u).fill(0x12061a); kap.addChild(karanlik);
    // the genie: her own puppet (the board's genie stays behind the scene)
    const cin = S.Kukla.olustur(MT, {}); cin.boyut(MT.size[0] * GK, MT.size[1] * GK);
    // the small lamp she lives in, on the floor in front of the painting; the smoke runs from its mouth into her tail
    const lamba = new PX.Sprite(S.doku.al('lamba_kucuk')); lamba.anchor.set(0.5, 1); lamba.width = Y.lamba.w; lamba.height = Y.lamba.h; lamba.position.set(Y.lamba.x, Y.lamba.y);
    const lHale = new PX.Sprite(S.Efekt.doku('yumusak')); lHale.anchor.set(0.5); lHale.blendMode = 'add'; lHale.tint = C.renk; lHale.position.set(Y.lamba.x, Y.lamba.y - Y.lamba.h * 0.45); lHale.width = Y.lamba.w * 1.6; lHale.height = Y.lamba.h * 1.4; lHale.alpha = 0.5;
    // smoke and the blow live BEHIND the lamp (audit 2 Dec, round 2: a mist in front hid where the tail goes into the mouth)
    const arka = new PX.Container(); arka.label = 'giris-duman'; kap.addChild(arka, lHale, lamba); g.lamba = lamba; g.lHale = lHale; g.arka = arka;
    const cinKap = new PX.Container(); cinKap.addChild(cin.view); kap.addChild(cinKap); g.cin = cin;
    const LA = { x: (LK.mouth[0] - LK.size[0] / 2) / LK.size[0] * Y.lamba.w / lamba.scale.x, y: (LK.mouth[1] - LK.size[1]) / LK.size[1] * Y.lamba.h / lamba.scale.y };
    const lNokta = (dx, dy) => lamba.toGlobal({ x: LA.x + dx / lamba.scale.x, y: LA.y + dy / lamba.scale.y });
    const tN = (x, y) => lamba.toGlobal({ x: (x / LK.size[0] - 0.5) * lamba.texture.width, y: (y / LK.size[1] - 1) * lamba.texture.height });
    const boyun = kuyrukKur(cin, () => ({ p: lNokta(0, 0), f: lNokta(40, -28), w: lNokta(0, LK.mouthH * Y.lamba.h / LK.size[1] * 0.8), agiz: { ic: oval(tN, LK.agizIc), dis: oval(tN, LK.agizDis) } })); g.boyun = boyun;
    // the painted name, the painted count and the painted FREE SPINS
    const ad = new PX.Sprite(S.doku.al(C.ad)); ad.anchor.set(0.5); const adK = Y.ad.w / ad.texture.width; kap.addChild(ad); g.ad = ad;
    const sayi = S.Efekt.sayi(GRAKAM || RAKAM, { yukseklik: Y.sayi.h }); sayi.kur(String(ctx.spins || 0)); kap.addChild(sayi.view); g.sayi = sayi;
    const etk = new PX.Sprite(S.doku.al('ad_freespins')); etk.anchor.set(0.5); const etkK = Y.etiket.w / etk.texture.width; kap.addChild(etk); g.etk = etk;
    const isik = []; const ust = new PX.Container(); kap.addChild(ust); g.ust = ust;
    const fx = (ad2, x, y, o) => S.Efekt.patlat(ad2, x, y, Object.assign({ katman: ust }, o));
    // short-lived: gone before the peak frame (no mist hangs by the tail's way into the mouth)
    const fxArka = (ad2, p, o) => { const q = arka.toLocal(kap.toGlobal(p)); return S.Efekt.patlat(ad2, q.x, q.y, Object.assign({ katman: arka }, o)); };
    const kamNokta = p => ust.toLocal(kam.toGlobal(p));
    const tepkiG = (d, o) => { try { cin.tepki(d, Object.assign({ oncelik: 9 }, o)); } catch (e) {} };
    // name / count / label poses shared by the three scenes: tAd = when the name lands, tSay = when the count starts
    const yaziPoz = (t, tAd, tSay, stil) => {
      const k = ar(t, tAd, tAd + 0.38);
      if (stil === 'dus') { const e = S.ease.back(k); ad.position.set(Y.ad.x, Y.ad.y - (1 - e) * 520); const sq = k >= 1 ? 1 + 0.12 * Math.sin(Math.min(1, ar(t, tAd + 0.38, tAd + 0.7)) * Math.PI) * (1 - ar(t, tAd + 0.38, tAd + 0.7)) : 1; ad.scale.set(adK * (2 - sq), adK * sq); ad.rotation = 0; }
      else if (stil === 'damga') { const e = S.ease.out(k); ad.position.set(Y.ad.x, Y.ad.y); ad.scale.set(adK * (2.4 - 1.4 * e)); ad.rotation = -0.12 * (1 - e); }
      else { const e = k < 0.6 ? S.ease.out(k / 0.6) * 1.22 : 1.22 - 0.22 * S.ease.sine((k - 0.6) / 0.4); ad.position.set(Y.ad.x + (k < 1 ? Math.sin(t * 60) * 6 * (1 - k) : 0), Y.ad.y); ad.scale.set(adK * e); ad.rotation = (k < 1 ? Math.sin(t * 47) * 0.05 * (1 - k) : 0); }
      ad.alpha = Math.min(1, k * 4); ad.visible = k > 0;
      const ks = ar(t, tSay - 0.15, tSay + 0.2); sayi.view.position.set(Y.sayi.x, Y.sayi.y); sayi.view.alpha = ks; sayi.view.scale.set(0.6 + 0.4 * S.ease.back(ks));
      const ke = ar(t, tSay, tSay + 0.3); etk.position.set(Y.etiket.x, Y.etiket.y + 30 * (1 - ke)); etk.scale.set(etkK); etk.alpha = ke;
    };
    const cinPoz = (x, y, k, rot, a) => { cinKap.position.set(x, y); cinKap.scale.set(k); cinKap.rotation = rot || 0; cinKap.alpha = a == null ? 1 : a; };
    // the genie comes out of the lamp's mouth: k 0 = a wisp at the mouth, 1 = her place; a little arc on the way
    // the genie's right side never leaves the screen on the way out (on the phone the spout stands near the right edge): her
    // drawn half-width is ~280 units at full size, so the path keeps x <= right edge - 280 x scale (her held pose is already inside)
    const cikar = (k, kivrim) => { const e = Math.max(0, Math.min(1, k)), a = Y.agiz, sk = Y.cin.k * (0.18 + 0.82 * e);
      const x = Math.min(a.x + (Y.cin.x - a.x) * e + Math.sin(e * Math.PI) * (kivrim || -90), Y.yw - 8 - 280 * sk);
      cinPoz(x, a.y + (Y.cin.y - a.y) * e, sk, (1 - e) * (kivrim ? -0.9 : -0.35), Math.min(1, e * 5)); };
    const sahne = { three: giris3, master: girisUsta, unbottled: girisCin }[kind]({ g, Y, C, kam, bg, bgP, karanlik, kap, ust, arka, isik, fx, fxArka, kamNokta, tepkiG, yaziPoz, cinPoz, cin, cikar, lamba, lHale, yw: Y.yw });
    g.poz = sahne.poz; g.olaylar = sahne.olaylar.slice().sort((a, b) => a[0] - b[0]); g.tSay = sahne.tSay; g.sure = C.sure;
    // the count: the shell's say() drives the painted digits; the scene holds once both are done
    let sayP = null;
    g.olaylar.push([sahne.tSay, () => { sayP = ctx.say((v, bitti) => { if (!g.sayiBitti) sayi.kur(String(v)); if (bitti) g.sayiBitti = true; }); }]);
    g.olaylar.sort((a, b) => a[0] - b[0]);
    const sonKare = () => { g.t = g.sure; g.son = true; g.olaylar.length = 0; g.sayiBitti = true; sayi.kur(String(ctx.spins || 0)); g.poz(g.t, true); boyun.ciz(g.t); };
    if (ctx.hizli) { sonKare(); SO.sayac.girisSon = (SO.sayac.girisSon || 0) + 1; return Promise.resolve(); }
    g.poz(0, false);
    ses('transition_in', { vol: 0.8 });
    return new Promise(res => {
      g.bitir = () => { if (g.cozuldu) return; g.cozuldu = true; SO.sayac.girisSon = (SO.sayac.girisSon || 0) + 1; res(); };
      ctx.atla(() => { if (g.son) return; sonKare(); g.bitir(); });
      g.dur = S.every(dt => {
        if (kap.destroyed) { g.dur && g.dur(); return; }
        if (!g.son) {
          g.t = Math.min(g.sure, g.t + dt / 1000 * g.hz);
          while (g.olaylar.length && g.olaylar[0][0] <= g.t) { const [, f] = g.olaylar.shift(); try { f(); } catch (e) { console.error(e); } }
          g.poz(g.t, false); boyun.ciz(g.t);
          if (g.t >= g.sure && !g.olaylar.length) { g.son = true; Promise.resolve(sayP).then(() => g.bitir()); }
        } else { g.tamb = (g.tamb || 0) + dt / 1000; if (sahne.yasa) sahne.yasa(g.tamb); boyun.ciz(g.sure + g.tamb); }
      }, { ambient: true });
    });
  }

  // ---- Three Wishes: the wish theatre (pink)
  function giris3(o) {
    const { g, Y, kam, bgP, karanlik, isik, fx, kamNokta, tepkiG, yaziPoz, cinPoz, ust } = o, PX = root.PIXI;
    const KONI = [[0.29, 0.84], [0.455, 0.84], [0.615, 0.84]], tIn = [0.55, 0.8, 1.05];
    // phone: the painted spotlights fall off the narrow screen, so the three seals stand in a row under the label (kam ends at x1.02)
    const yer = (u, v, i) => Y.port ? { x: (i - 1) * 215 / 1.02, y: -95 / 1.02 } : bgP(u, v - 0.27);
    const muh = KONI.map(([u, v], i) => {
      const p = yer(u, v, i), c = new PX.Container(); c.position.set(p.x, p.y); kam.addChild(c);
      const h = new PX.Sprite(S.Efekt.doku('yumusak')); h.anchor.set(0.5); h.blendMode = 'add'; h.tint = 0xff7fc8; h.width = h.height = 260; c.addChild(h);
      const s = new PX.Sprite(S.doku.al('seal_on')); s.anchor.set(0.5); s.width = s.height = 118; c.addChild(s);
      const b = new PX.Sprite(S.Efekt.doku('bant')); b.anchor.set(0.5, 1); b.blendMode = 'add'; b.tint = 0xff9ad6; b.width = 150; b.height = 900; b.position.set(p.x, p.y + 140); kam.addChildAt(b, 1);
      return { c, h, s, b, p };
    });
    const kapla = Y.kapla, sw = Math.max(Y.V.w, Y.V.h) / Y.u;
    return {
      tSay: 1.55,
      poz(t, son) {
        karanlik.alpha = 1 - S.ease.out(ar(t, 0, 0.45));
        const z = 1.13 - 0.11 * S.ease.out(ar(t, 0, 2.3)); kam.scale.set(z); kam.position.set(40 * (1 - ar(t, 0, 2.3)) * (Y.port ? 0 : 1), 18 * (1 - ar(t, 0, 2.3)));
        muh.forEach((m, i) => {
          const k = ar(t, tIn[i] - 0.3, tIn[i]); const e = k < 1 ? S.ease.in(k) : 1, kb = ar(t, tIn[i], tIn[i] + 0.3);
          // it fades in while it falls (audit 3 Dec, round 4: on the phone the first seal stood half cut at the top edge)
          m.c.visible = k > 0; m.c.alpha = Math.min(1, k * 1.8); m.c.y = m.p.y - 620 * (1 - e); m.s.scale.set((118 / m.s.texture.width) * (1 + 0.25 * Math.sin(Math.PI * kb) * (1 - kb)));
          m.c.rotation = (1 - e) * (i - 1) * 0.6; m.h.alpha = 0.35 + 0.45 * kb;
          m.b.alpha = 0.12 + 0.3 * kb + (son ? 0 : 0.05 * Math.sin(t * 5 + i));
        });
        // the genie pours out of the lamp on her smoke and snaps into place
        o.cikar(S.ease.back(ar(t, 0.15, 0.75)));
        yaziPoz(t, 1.25, 1.55, 'dus');
      },
      olaylar: [
        [0.1, () => tepkiG('bonus')],
        [0.15, () => { o.fxArka('duman', Y.agiz, { adet: 6, renk: 0x9ff7f2, omur: [0.5, 0.8], olcekSon: 1.6 }); ses('transition_out', { vol: 0.5 }); }],
        ...tIn.map((x, i) => [x, () => { const q = kamNokta({ x: muh[i].p.x, y: muh[i].p.y }); ses('seal_light', { semis: i * 3 }); fx('koz', q.x, q.y, { adet: 14, renk: [0xff9ad6, 0xffffff] }); fx('isilti', q.x, q.y, { adet: 8, renk: [0xffffff, 0xff4fb0] }); S.Efekt.sokHalkasi(q.x, q.y, { yaricap: 150, renk: 0xff4fb0, sure: 0.4, katman: o.ust }); }]),
        [1.12, () => { tepkiG('carpan'); ses('genie_snap'); }],
        [1.4, () => { ses('wish_grant'); S.Efekt.sarsinti(5, 0.25); }],
      ],
      yasa(tt) { muh.forEach((m, i) => { m.b.alpha = 0.4 + 0.06 * Math.sin(tt * 2.2 + i * 2); m.h.alpha = 0.7 + 0.12 * Math.sin(tt * 3 + i); m.c.y = m.p.y + 4 * Math.sin(tt * 1.6 + i); }); },
    };
  }

  // ---- Master Wish: the golden vault (gold)
  function girisUsta(o) {
    const { g, Y, kam, bgP, karanlik, fx, kamNokta, tepkiG, yaziPoz, cinPoz, ust } = o, PX = root.PIXI;
    const kapi = bgP(0.585, 0.41), kaide = bgP(0.585, 0.71);
    const parl = new PX.Sprite(S.Efekt.doku('yumusak')); parl.anchor.set(0.5); parl.blendMode = 'add'; parl.tint = 0xffd24a; parl.position.set(kapi.x, kapi.y); kam.addChild(parl);
    // the giant seal: between the label and the genie (landscape), on the phone left of her under the label; the camera ends at
    // x1.12 pushed towards the door, so the place is given on screen and taken back into camera space
    const zK = 1.12, ekr = Y.port ? { x: -175, y: 40 } : { x: 85, y: 20 };
    const mY = { x: (ekr.x + kapi.x * 0.12) / zK, y: (ekr.y + kapi.y * 0.12) / zK };
    const muh = new PX.Container(); muh.position.set(mY.x, mY.y); kam.addChild(muh);
    const mh = new PX.Sprite(S.Efekt.doku('yumusak')); mh.anchor.set(0.5); mh.blendMode = 'add'; mh.tint = 0xffd24a; mh.width = mh.height = 340; muh.addChild(mh);
    const ms = new PX.Sprite(S.doku.al('seal_on')); ms.anchor.set(0.5); ms.tint = 0xffd86a; muh.addChild(ms);
    const msK = (Y.port ? 180 : 190) / ms.texture.width;
    let isin = null;
    return {
      tSay: 1.6,
      poz(t, son) {
        karanlik.alpha = 0.85 * (1 - S.ease.out(ar(t, 0, 0.4)));
        // the camera pushes in towards the vault door
        const k = S.ease.inOut(ar(t, 0, 2.4)), z = 1.0 + 0.12 * k; kam.scale.set(z); kam.position.set(-kapi.x * 0.12 * k, -kapi.y * 0.12 * k + 10 * (1 - k));
        parl.width = parl.height = 380 + 260 * ar(t, 0.1, 1.0) + (son ? 0 : 20 * Math.sin(t * 7)); parl.alpha = 0.45 + 0.35 * ar(t, 0.1, 1.0);
        // the giant gold seal slams onto the pedestal
        const ks = ar(t, 0.9, 1.15), kb = ar(t, 1.15, 1.45); muh.visible = ks > 0;
        ms.scale.set(msK * (1 + 2.2 * (1 - S.ease.in(ks))) * (1 + 0.15 * Math.sin(Math.PI * kb) * (1 - kb))); ms.alpha = Math.min(1, ks * 3); mh.alpha = 0.25 + 0.5 * kb;
        // the genie rises out of the lamp with a power gesture
        o.cikar(S.ease.back(ar(t, 0.2, 0.75)), 1e-6);
        yaziPoz(t, 1.3, 1.6, 'damga');
      },
      olaylar: [
        [0.05, () => { const q = kamNokta(kapi); isin = S.Efekt.isinlar(q.x, q.y, { yaricap: 720, renk: 0xffd24a, alfa: 0.55, donus: 0.22, katman: ust }); g.yokEt.push(() => isin && isin.kapat(0.2)); ust.addChildAt(isin.view, 0); }],
        [0.2, () => { tepkiG('carpan'); ses('wish_grant', { semis: -2 }); }],
        [0.4, () => { const q = kamNokta(kapi); const c = S.Efekt.paraCesmesi(q.x, q.y + 20, { yogunluk: 0.55, sure: 1.3, doku: 'coin', kenar: null, olcek: [0.18, 0.28], katman: ust }); g.yokEt.push(() => c && c.durdur && c.durdur()); }],
        [1.15, () => { const q = kamNokta(mY); ses('mult_apply', { tier: 4 }); S.Efekt.sarsinti(11, 0.4); S.Efekt.sokHalkasi(q.x, q.y, { yaricap: 380, renk: 0xffd24a, sure: 0.45, katman: ust }); fx('kivilcim', q.x, q.y, { adet: 26, renk: [0xffffff, 0xffd24a] }); tepkiG('react_big'); }],
        [1.32, () => ses('genie_snap')],
      ],
      yasa(tt) { parl.alpha = 0.8 + 0.1 * Math.sin(tt * 3); mh.alpha = 0.7 + 0.1 * Math.sin(tt * 2.4); },
    };
  }

  // ---- Unbottled: the lamp rattles in the dark, its lid blows off (the painted lid flies top right), the painted smoke
  // tornado rises out of its open top and the genie pours out of the spout (crimson)
  function girisCin(o) {
    const { g, Y, kam, bg, bgP, karanlik, fx, kamNokta, tepkiG, yaziPoz, ust, lamba, lHale } = o, PX = root.PIXI;
    // landscape: the genie stands in front of the title (audit 3 Dec, round 4: her raised hand vanished behind "ED" at 1920);
    // the spin count and the FREE SPINS label stay in front of her
    if (!Y.port && o.cin && o.cin.view.parent && g.ad) { const ck = o.cin.view.parent; o.kap.setChildIndex(ck, o.kap.getChildIndex(g.ad)); }
    // the lamp stands on the floor right under the painted tornado: its open top (the lid) under the tornado's foot
    // the camera pans (and if it must, zooms a little) so the tornado's foot stands right of the "Tap to continue" zone
    // (audit 2 Dec, round 2: the smoke must leave the MOUTH, not the lid: the tornado's foot stands over the spout's mouth)
    const hort = bgP(0.483, 0.6), mo = Y.agiz.x - Y.lamba.x, gW = Y.V.w / Y.u;
    const kayma = z => Math.max(0, (bg.width * z - gW) / 2);
    // the lamp keeps its place of the other two scenes (the genie right above its spout); if the camera cannot bring the
    // tornado that far, lamp and genie move left together (never into the hint zone)
    const ister = Y.lamba.x;
    let z = 1; while (z < 1.35 && hort.x * z + kayma(z) < ister + mo) z += 0.01;
    const lx = Math.max(Y.ip + Y.lamba.w / 2 + 8, Math.min(ister, hort.x * z + kayma(z) - mo)), kamX = s => Math.max(-kayma(s), Math.min(kayma(s), lx + mo - hort.x * s));
    const dx = lx - Y.lamba.x; Y.lamba.x = lx; Y.agiz = { x: Y.agiz.x + dx, y: Y.agiz.y }; Y.cin = { x: Y.cin.x + dx, y: Y.cin.y, k: Y.cin.k };
    lamba.x = lx; lHale.x = lx;
    const lY = lamba.y, ust0 = { x: Y.agiz.x, y: Y.agiz.y };
    const cat = new PX.Sprite(S.Efekt.doku('yumusak')); cat.anchor.set(0.5); cat.blendMode = 'add'; cat.tint = 0xff6b8f; cat.position.set(ust0.x, ust0.y); o.kap.addChildAt(cat, o.kap.getChildIndex(lHale));
    const flas = new PX.Graphics().rect(-Y.V.w / Y.u, -Y.V.h / Y.u, Y.V.w * 2 / Y.u, Y.V.h * 2 / Y.u).fill(0xffffff); flas.alpha = 0; o.kap.addChildAt(flas, o.kap.getChildIndex(ust));
    const BOOM = 0.95, sx = lamba.scale.x, sy = lamba.scale.y;
    return {
      tSay: 1.85,
      poz(t, son) {
        // dark and rattling until the lid blows, then the crimson starburst is lit
        karanlik.alpha = t < BOOM ? 0.78 - 0.18 * ar(t, 0, BOOM) : 0;
        const k = ar(t, 0, BOOM), sh = t < BOOM ? k * k : 0, kb = ar(t, BOOM, BOOM + 0.35);
        lamba.rotation = Math.sin(t * 38) * 0.06 * sh; lamba.x = lx + Math.sin(t * 51) * 7 * sh;
        // a squash on the blow, then it settles on the floor
        const q = Math.sin(Math.PI * kb) * (1 - kb); lamba.scale.set(sx * (1 + 0.06 * sh + 0.1 * q), sy * (1 + 0.04 * sh - 0.12 * q)); lamba.y = lY;
        cat.width = cat.height = 160 + 380 * k + 500 * kb; cat.alpha = t < BOOM ? 0.25 + 0.6 * k : 0.85 * (1 - kb) + 0.25;
        lHale.alpha = 0.35 + 0.4 * k;
        flas.alpha = t >= BOOM ? 0.85 * (1 - ar(t, BOOM, BOOM + 0.3)) : 0;
        const kz = ar(t, BOOM, 2.6), ks = z * (1.08 - 0.08 * S.ease.out(kz) + (t < BOOM ? 0.03 * k : 0)); kam.scale.set(ks); kam.position.set(kamX(ks), 0);
        // the genie spirals out of the spout
        const kc = ar(t, BOOM, BOOM + 0.65);
        if (t < BOOM) o.cinPoz(Y.agiz.x, Y.agiz.y, 0.1, 0, 0); else o.cikar(S.ease.out(kc), -140);
        yaziPoz(t, 1.5, 1.85, 'patla');
      },
      olaylar: [
        [0.25, () => ses('seal_double', { semis: 0 })],
        [0.55, () => ses('seal_double', { semis: 3 })],
        [0.78, () => ses('seal_double', { semis: 6 })],
        ...[0.2, 0.45, 0.7, 0.85].map(x => [x, () => o.fxArka('duman', Y.agiz, { adet: 3, renk: 0x9ff7f2, omur: [0.4, 0.7], olcekSon: 1.6 })]),
        [BOOM, () => { const A = o.arka, q = A.toLocal(o.kap.toGlobal(ust0)); ses('bonus_trigger', { semis: 4 }); S.Efekt.sarsinti(15, 0.5); S.Efekt.sokHalkasi(q.x, q.y, { yaricap: 620, renk: 0xff2e63, sure: 0.5, katman: A });
          o.fxArka('duman', ust0, { adet: 22, renk: 0x9ff7f2, omur: [0.45, 0.75] }); o.fxArka('kivilcim', ust0, { adet: 30, renk: [0xffd24a, 0xff2e63] });
          const is = S.Efekt.isinlar(q.x, q.y - 120, { yaricap: 900, renk: 0xff4f7a, alfa: 0.5, donus: 0.5, katman: A }); A.addChildAt(is.view, 0); g.yokEt.push(() => is.kapat(0.2));
          tepkiG('cikis'); }],
        [1.5, () => { ses('genie_snap'); ses('seal_double', { semis: 9 }); S.Efekt.sarsinti(6, 0.25); }],
      ],
      yasa(tt) { cat.alpha = 0.22 + 0.06 * Math.sin(tt * 2.5); },
    };
  }

  // the way out of the scene (<= 1.2 s): the board behind switches to the bonus at once, then the scene blows apart into
  // smoke and fades while the camera rushes into the lamp
  function tahtaGec(e) { tahta.kazancTemizle(true); seritTemizle(); tutarKaldir(); bonusSahnesi(e.kind, e.rows); muhurKoy(e.seals); }
  async function bonusGirisBitti(o) {
    o = o || {}; const g = giris, e = st && st.fsBekleyen;
    if (e) { tahtaGec(e); st.girisGecti = true; }
    muzik((o.kind || (e && e.kind)) === 'unbottled' ? 'hidden' : 'bonus');
    SO.sayac.gecis++;
    if (!g || o.hizli) { girisKaldir(); return; }
    const PX = root.PIXI, kap = g.kap, C = GIRIS[g.kind], R = Math.max(S.yerlesim.gorunen.w, S.yerlesim.gorunen.h);
    ses('transition_out');
    const puf = []; for (let i = 0; i < 12; i++) { const p = new PX.Sprite(S.doku.al('puff')); p.anchor.set(0.5); p.tint = i % 3 ? 0x9ff7f2 : C.renk; p.alpha = 0; S.katman.ust.addChild(p);
      const a = i / 12 * Math.PI * 2 + Math.random() * 0.4; puf.push({ p, a, b: R * (0.3 + 0.2 * Math.random()) }); }
    const cx = kap.x, cy = kap.y, s0 = kap.scale.x;
    await S.tween(0.85, (k) => {
      if (!kap.destroyed) { kap.scale.set(s0 * (1 + 0.22 * k)); kap.alpha = 1 - S.ease.in(k); }
      for (const q of puf) { const d = R * 0.15 + R * 0.6 * k; q.p.position.set(cx + Math.cos(q.a) * d, cy + Math.sin(q.a) * d * 0.7); q.p.width = q.p.height = q.b * (0.4 + 0.8 * k); q.p.alpha = k < 0.3 ? k / 0.3 : 1 - (k - 0.3) / 0.7; q.p.rotation = q.a + k; }
    }, S.ease.out, { ambient: true });
    for (const q of puf) q.p.destroy();
    girisKaldir();
  }
  function girisKaldir() {
    const g = giris; giris = null; if (!g) return;
    if (g.dur) g.dur();
    for (const f of g.yokEt) { try { f(); } catch (e) {} }
    if (g.cin) { try { g.cin.yokEt(); } catch (e) {} }
    if (!g.kap.destroyed) g.kap.destroy({ children: true });
  }

  // =====================================================================================================================
  // 6. the bonus total scene (ui-core 0.3.3: oyun.sayimSahnesi / sayimSahnesiBitti). The kit's total card is gone: the bonus's
  //    own intro painting comes back (dimmed, a dark soft band behind the amount), the small lamp on the floor, the genie
  //    pops out of its spout and celebrates, the bonus's painted name stamps on top, coins pour from the spout while the kit
  //    counts. The kit writes the amount (and MAX WIN when capped) as text on the line given with ctx.yer(); nothing of the
  //    scene stands on that line: the genie stays right of it, the name above it.
  // =====================================================================================================================
  function toplamYerlesim(Y) {
    const port = Y.port, ck = port ? 0.85 : 0.92;
    // landscape: the lamp a little further right than in the intro, so the genie stays clear of the centred amount
    const lx = port ? Y.lamba.x : Math.min(Y.yw - Y.lamba.w / 2 - 12, Math.max(Y.lamba.x, 420)), dx = lx - Y.lamba.x;
    const agiz = { x: Y.agiz.x + dx, y: Y.agiz.y };
    const cin = { x: Math.min(agiz.x - 122 * ck, Y.yw - 250 * ck - (port ? 32 : 24)), y: agiz.y - 123 * ck - (port ? 26 : 0), k: ck };
    const cinSol = cin.x - 220 * ck;                                       // her drawn left edge (anatomy boxes: ~200-216 x scale)
    return { lamba: { x: lx, y: Y.lamba.y, w: Y.lamba.w, h: Y.lamba.h }, agiz, cin,
      ad: port ? { x: 0, y: -470, w: Math.min(560, Y.yw * 2 - 120) } : { x: 0, y: -262, w: Math.max(300, Math.min(620, 2 * (cinSol - 24))) },
      tutarY: port ? -235 : -70 };                                        // phone: low enough that the kit's MAX WIN line stays under the name
  }
  function sayimSahnesi(tur, ctx) {
    ctx = ctx || {};
    if (tur !== 'bonustotal') return Promise.resolve();
    toplamKaldir();
    const PX = root.PIXI, kind = GIRIS[ctx.kind] ? ctx.kind : 'three', C = GIRIS[kind], Y = girisYerlesim(), T = toplamYerlesim(Y);
    const kap = new PX.Container(); kap.label = 'toplam:' + kind; kap.position.set(Y.cx, Y.cy); kap.scale.set(Y.u); S.katman.ust.addChild(kap);
    const g = toplamS = { kind, kap, t: 0, son: false, yokEt: [], capped: !!ctx.capped, sure: ctx.otomatik ? 0.9 : 1.15 };
    SO.sayac.toplamSahne = (SO.sayac.toplamSahne || 0) + 1;
    const tam = (a) => new PX.Graphics().rect(-Y.V.w / Y.u, -Y.V.h / Y.u, Y.V.w * 2 / Y.u, Y.V.h * 2 / Y.u).fill(a);
    kap.addChild(tam(0x12061a));
    const bg = new PX.Sprite(S.doku.al(C.bg)); bg.anchor.set(0.5); const bgK = Y.kapla * 1.06 * 1600 / bg.texture.width; bg.scale.set(bgK); kap.addChild(bg);
    const los = tam(0x12061a); los.alpha = 0.38; kap.addChild(los);
    // the amount's line: a dark soft band behind it (the painting's bright spots never sit behind the digits)
    const bant = new PX.Sprite(S.Efekt.doku('yumusak')); bant.anchor.set(0.5); bant.tint = 0x0a0610; bant.position.set(0, T.tutarY + 20);
    bant.width = Math.min(Y.yw * 2, 980); bant.height = 330; bant.alpha = 0; kap.addChild(bant);       // fades in with the amount
    // rays behind the genie (her side, not the amount's)
    const isinK = new PX.Container(); kap.addChild(isinK);
    const isin = S.Efekt.isinlar(T.cin.x, T.cin.y - 60, { yaricap: 420, renk: g.capped ? 0xffd24a : C.renk, alfa: g.capped ? 0.42 : 0.3, katman: isinK });
    g.yokEt.push(() => isin.kapat(0.2));
    const cin = S.Kukla.olustur(MT, {}); cin.boyut(MT.size[0] * GK, MT.size[1] * GK); g.cin = cin;
    const lamba = new PX.Sprite(S.doku.al('lamba_kucuk')); lamba.anchor.set(0.5, 1); lamba.width = T.lamba.w; lamba.height = T.lamba.h; lamba.position.set(T.lamba.x, T.lamba.y);
    const lHale = new PX.Sprite(S.Efekt.doku('yumusak')); lHale.anchor.set(0.5); lHale.blendMode = 'add'; lHale.tint = g.capped ? 0xffd24a : C.renk;
    lHale.position.set(T.lamba.x, T.lamba.y - T.lamba.h * 0.45); lHale.width = T.lamba.w * 1.6; lHale.height = T.lamba.h * 1.4; lHale.alpha = 0.5;
    kap.addChild(lHale, lamba);
    // the coins fly between the lamp and the genie: out of the spout, behind her (audit 3 Dec, round 4: on the MAX hold a coin
    // stood over her mouth and glasses)
    const paraK = new PX.Container(); paraK.label = 'toplam-para'; kap.addChild(paraK);
    const cinKap = new PX.Container(); cinKap.addChild(cin.view); kap.addChild(cinKap);
    const LA = { x: (LK.mouth[0] - LK.size[0] / 2) / LK.size[0] * T.lamba.w / lamba.scale.x, y: (LK.mouth[1] - LK.size[1]) / LK.size[1] * T.lamba.h / lamba.scale.y };
    const lNokta = (dx, dy) => lamba.toGlobal({ x: LA.x + dx / lamba.scale.x, y: LA.y + dy / lamba.scale.y });
    const tN = (x, y) => lamba.toGlobal({ x: (x / LK.size[0] - 0.5) * lamba.texture.width, y: (y / LK.size[1] - 1) * lamba.texture.height });
    const boyun = kuyrukKur(cin, () => ({ p: lNokta(0, 0), f: lNokta(40, -28), w: lNokta(0, LK.mouthH * T.lamba.h / LK.size[1] * 0.8), agiz: { ic: oval(tN, LK.agizIc), dis: oval(tN, LK.agizDis) } })); g.boyun = boyun;
    const ad = new PX.Sprite(S.doku.al(C.ad)); ad.anchor.set(0.5); const adK = T.ad.w / ad.texture.width; kap.addChild(ad); g.ad = ad;
    const ust = new PX.Container(); kap.addChild(ust); g.ust = ust;
    const fx = (n, x, y, o) => S.Efekt.patlat(n, x, y, Object.assign({ katman: ust }, o));
    // the kit's amount line, as a share of the count layer's height (CSS px)
    try { const el = root.document.querySelector('[data-ui="bonustotal"]'), r = el && el.getBoundingClientRect(), gy = kap.toGlobal({ x: 0, y: T.tutarY }).y;
      if (r && r.height > 0 && ctx.yer) ctx.yer(Math.max(0.15, Math.min(0.9, (gy - r.top) / r.height))); } catch (e) {}
    const cinPoz = (x, y, k, rot, a) => { cinKap.position.set(x, y); cinKap.scale.set(k); cinKap.rotation = rot || 0; cinKap.alpha = a == null ? 1 : a; };
    const cikar = k => { const e = Math.max(0, Math.min(1, k)), a = T.agiz, sk = T.cin.k * (0.18 + 0.82 * e);
      const x = Math.min(a.x + (T.cin.x - a.x) * e + Math.sin(e * Math.PI) * -90, Y.yw - 8 - 280 * sk);
      cinPoz(x, a.y + (T.cin.y - a.y) * e, sk, (1 - e) * -0.35, Math.min(1, e * 5)); };
    const S2 = g.sure / 1.15;                                              // autoplay: the same moves, shorter
    const poz = (t) => {
      kap.alpha = ar(t, 0, 0.25 * S2);
      bg.scale.set(bgK * (1.05 - 0.05 * S.ease.out(ar(t, 0, g.sure))));
      cikar(S.ease.back(ar(t, 0.12 * S2, 0.62 * S2)));
      const k = ar(t, 0.42 * S2, 0.78 * S2), e = S.ease.out(k), z0 = Math.min(1.9, (Y.yw * 2 - 24) / T.ad.w);     // the stamp never wider than the screen
      ad.position.set(T.ad.x, T.ad.y); ad.scale.set(adK * (z0 - (z0 - 1) * e)); ad.rotation = -0.1 * (1 - e); ad.alpha = Math.min(1, k * 4); ad.visible = k > 0;
    };
    const olaylar = [[0.1 * S2, () => { ses('transition_in', { vol: 0.7 }); const m = kap.toLocal(lNokta(0, 0)); fx('duman', m.x, m.y, { adet: 6, renk: [0xffffff, C.renk] }); }],
      [0.5 * S2, () => { try { cin.tepki('react_big', { oncelik: 9 }); } catch (e) {} ses('wish_grant', { vol: 0.8 }); }],
      [0.78 * S2, () => { ses('seal_double', { vol: 0.7 }); fx('isilti', T.ad.x, T.ad.y, { adet: 16, renk: [0xffffff, 0xffd24a, C.renk] }); S.Efekt.sarsinti(g.capped ? 9 : 4, 0.3); }]];
    // the count: coins pour from the spout while it runs, the genie cheers again when it lands
    let cesme = null;
    if (ctx.sayim) ctx.sayim((v, bitti) => {
      if (kap.destroyed) return;
      if (!g.bantA) { g.bantA = true; S.tween(0.25, q => { if (!bant.destroyed) bant.alpha = 0.85 * q; }); }
      if (!cesme && !bitti && !ctx.hizli) { const m = kap.toLocal(lNokta(0, 0)); cesme = S.Efekt.paraCesmesi(m.x, m.y, { kazanc: Math.max(5, (+ctx.carpan || 0)), sure: 30, doku: 'coin', kenar: null, katman: paraK, olcek: [0.22, 0.34] }); }
      if (bitti) { if (cesme && cesme.durdur) cesme.durdur(); cesme = null; try { cin.tepki(g.capped ? 'react_big' : 'carpan', { oncelik: 9 }); } catch (e) {}
        fx('isilti', T.ad.x, T.ad.y + 40, { adet: g.capped ? 28 : 14, renk: [0xffffff, 0xffd24a] }); if (g.capped) S.Efekt.sarsinti(12, 0.45); }
    });
    g.yokEt.push(() => { if (cesme && cesme.durdur) cesme.durdur(); });
    const yasa = (t) => { ad.scale.set(adK * (1 + 0.025 * Math.sin(t * 2.2))); lHale.alpha = 0.45 + 0.12 * Math.sin(t * 3.1); };
    const sonKare = () => { g.t = g.sure; g.son = true; olaylar.length = 0; poz(g.sure); boyun.ciz(g.sure); };
    if (ctx.hizli) { sonKare(); bant.alpha = 0.85; return Promise.resolve(); }
    poz(0); boyun.ciz(0);
    return new Promise(res => {
      g.bitir = () => { if (g.cozuldu) return; g.cozuldu = true; res(); };
      if (ctx.atla) ctx.atla(() => { if (g.son) return; sonKare(); g.bitir(); });
      g.dur = S.every(dt => {
        if (kap.destroyed) { g.dur && g.dur(); return; }
        if (!g.son) {
          g.t = Math.min(g.sure, g.t + dt / 1000);
          while (olaylar.length && olaylar[0][0] <= g.t) { const [, f] = olaylar.shift(); try { f(); } catch (e) { console.error(e); } }
          poz(g.t); boyun.ciz(g.t);
          if (g.t >= g.sure) { g.son = true; g.bitir(); }
        } else { g.tamb = (g.tamb || 0) + dt / 1000; yasa(g.tamb); boyun.ciz(g.sure + g.tamb); }
      }, { ambient: true });
    });
  }
  // the way out: the base board comes back behind the scene, the scene opens in a puff of the bonus's colour (<= 1 s)
  async function sayimSahnesiBitti(tur, o) {
    o = o || {}; const g = toplamS; if (!g) return;
    tahta.kazancTemizle(true); seritTemizle(); tutarKaldir(); tabanSahnesi(); if (st) st.tabanda = true; SO.sayac.gecis++;
    if (o.hizli) { toplamKaldir(); return; }
    const PX = root.PIXI, kap = g.kap, C = GIRIS[g.kind], R = Math.max(S.yerlesim.gorunen.w, S.yerlesim.gorunen.h);
    ses('transition_out');
    const puf = []; for (let i = 0; i < 12; i++) { const p = new PX.Sprite(S.doku.al('puff')); p.anchor.set(0.5); p.tint = i % 3 ? 0x9ff7f2 : C.renk; p.alpha = 0; S.katman.ust.addChild(p);
      const a = i / 12 * Math.PI * 2 + Math.random() * 0.4; puf.push({ p, a, b: R * (0.3 + 0.2 * Math.random()) }); }
    const cx = kap.x, cy = kap.y, s0 = kap.scale.x;
    await S.tween(0.8, (k) => {
      if (!kap.destroyed) { kap.scale.set(s0 * (1 + 0.2 * k)); kap.alpha = 1 - S.ease.in(k); }
      for (const q of puf) { const d = R * 0.15 + R * 0.6 * k; q.p.position.set(cx + Math.cos(q.a) * d, cy + Math.sin(q.a) * d * 0.7); q.p.width = q.p.height = q.b * (0.4 + 0.8 * k); q.p.alpha = k < 0.3 ? k / 0.3 : 1 - (k - 0.3) / 0.7; q.p.rotation = q.a + k; }
    }, S.ease.out, { ambient: true });
    for (const q of puf) q.p.destroy();
    toplamKaldir();
  }
  function toplamKaldir() {
    const g = toplamS; toplamS = null; if (!g) return;
    if (g.dur) g.dur();
    for (const f of g.yokEt) { try { f(); } catch (e) {} }
    if (g.cin) { try { g.cin.yokEt(); } catch (e) {} }
    if (!g.kap.destroyed) g.kap.destroy({ children: true });
  }

  // ---- what the shell tells the stage ----
  function slam() { if (!st || st.slam) return; st.slam = true; tahta.slam(); S.saat.slam(true); }
  function skip() { if (!st || !st.bonus) return; st.gec = true; tahta.slam(); S.saat.skip(true); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; for (const t of [tahta6, tahta7]) if (t) t.turbo = durum.turbo > 0 || durum.hizli; S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 1.8 : durum.turbo === 1 ? 1.25 : 1)); }
  function bosta(d) { if (G && d === 'bosta' && G.durum === 'anticipate') G.birak(); }
  // the stage's sound filter (Sahne.sfx is bound here by oyun.js): the board's generic names the pack does not have are
  // dropped, the anticipation is a loop that the end call stops, every reel stop gets its own pan and pitch
  const YUT = new Set(['win', 'drop_out', 'drop_land', 'pop', 'transform']);
  const ALAN = ['vol', 'semis', 'rate', 'pan', 'delay', 'dur', 'tier', 'step', 'body', 'send'];
  function sesSuz(ad, op) {
    const Ses = root.Ses; op = op || {};
    if (YUT.has(ad)) return null;
    const o = {}; for (const k of ALAN) if (op[k] != null) o[k] = op[k];
    switch (ad) {
      case 'anticipation': SO.sesGunluk.push(ad); return Ses ? Ses.dongu('anticipation', { rate: antSay++ ? 1.08 : 1 }) : null;
      case 'anticipation_end': if (Ses) Ses.dur('anticipation', 0.08); break;
      case 'reel_stop': { const r = op.reel | 0; o.pan = (r - 2.5) * 0.25; o.semis = r * 0.5; break; }
    }
    SO.sesGunluk.push(ad); if (SO.sesGunluk.length > 600) SO.sesGunluk.shift();
    return Ses ? Ses.cal(ad, o) : null;
  }

  // every element on screen in CSS px (visual audit crops, studio-kit/gorsel-denetim): mascot, decor, logo, lamp, seals
  // getBounds() is global: the root (Sahne.kok) already carries the fit scale/offset, so these are CSS px
  const cssKutu = d => { if (!d || d.destroyed || !d.visible) return null; const b = d.getBounds(); return { x: b.x, y: b.y, w: b.width, h: b.height }; };
  function ogeler() {
    const o = { maskot: cssKutu(G.view), logo: cssKutu(logo), lamba: cssKutu(sar.lampSp), muhurler: cssKutu(sar.muhurKat),
      perdeSol: cssKutu(sar.perdeL), perdeSag: cssKutu(sar.perdeR), fener: cssKutu(sar.fener), kapak: durum.port ? cssKutu(sar.kapak) : null, yastik: cssKutu(sar.yakin), tahta: tahtaKutu(), acik: acikKutu() };
    sar.halici.children.forEach((c, i) => { o['haliKedi' + (i || '')] = cssKutu(c); });
    for (const k of Object.keys(o)) if (!o[k]) delete o[k];
    return o;
  }
  // the logo's box in CSS px (tests: the whole logo stays on screen)
  const logoKutu = () => { const b = logo.getBounds(); return { x: b.x, y: b.y, width: b.width, height: b.height }; };
  Object.assign(SO, { barMetin, kaynak: () => { const m = sar.boyun && sar.boyun.uc && sar.boyun.uc(); return m ? { x: m.p.x, y: m.p.y } : null; }, tutarMetin: () => (tutar && !tutar.view.destroyed ? tutar.metin : null), yukle, logoKutu, yerlestir, oynat, slam, skip, hiz, bosta, kutu, tahtaKutu, OLAY, SEMBOLLER, sesSuz, kutlamaKademe, tepki, bonusGiris, bonusGirisBitti, sayimSahnesi, sayimSahnesiBitti, acikKutu, ogeler });
  // live getters (Object.assign would copy the values of the moment: null before yukle)
  Object.defineProperties(SO, { giris: { get: () => giris }, toplam: { get: () => toplamS }, boyun: { get: () => sar.boyun }, tahta: { get: () => tahta }, maskot: { get: () => G }, durum: { get: () => durum }, st: { get: () => st }, muhurler: { get: () => muhur } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
