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
  const SEAL_P = [[430, -16], [550, -16], [670, -16]];                       // portrait: the handle is off screen, the seals sit in a row on the lid
  let SEAL = SEAL_L;
  const LAMP = { x: 72, y: -107.7, w: 1184.7, h: 777.3 };
  const NEAR_Y = 622.7, SPOUT = [1250.1, 477.3], WAIST = [1112, 352], GK = 0.5333;
  const KUTU = { land: { x: 70, y: 0, w: 1200, h: 627 }, port: { x: 330, y: -470, w: 670, h: 1097 } };
  const P_GENIE = { waist: [855, -240], k: 0.8 };                          // portrait: the genie floats over the lamp's right shoulder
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
      'sahne/bg_far', 'sahne/bg_port', 'sahne/bg_near', 'sahne/lamp', 'sahne/curtainL', 'sahne/curtainR', 'sahne/lantern', 'sahne/smoke_big', 'sahne/smoke_small', 'sahne/carpet_cat',
      'sym/10', 'sym/J', 'sym/Q', 'sym/K', 'sym/A', 'sym/ring', 'sym/carpet', 'sym/potion', 'sym/briefcase', 'sym/hourglass', 'sym/wild', 'sym/bonus',
      'fx/sparkle', 'fx/puff', 'fx/flame', 'fx/smoke_ring', 'fx/coin', 'fx/smoke_ribbon', 'fx/seal_on', 'fx/seal_off', 'logo/logo',
      'maskot/torso', 'maskot/head', 'maskot/ponytail', 'maskot/armL', 'maskot/handL', 'maskot/armR', 'maskot/handR', 'maskot/contract', 'maskot/tail1', 'maskot/tail2', 'maskot/tail3',
      'maskot/lidL', 'maskot/lidR', 'maskot/mouth_grin', 'maskot/mouth_o', 'maskot/mouth_laugh'] });
    ilerleme(0.5);
    RAKAM = await rakamKur();
    const oku = async yol => { const r = await fetch(yol); if (!r.ok) throw new Error('not found: ' + yol); return r.json(); };
    const tanim = await Promise.all(SEMBOLLER.map(id => oku('assets/semboller/' + id + '.json')));
    SEMBOLLER.forEach((id, i) => S.Sembol.tanimla(id, tanim[i]));
    const maskotTanim = await oku('assets/maskot.json');
    ilerleme(0.75);
    zemin = new PX.Container(); zemin.label = 'zemin'; S.katman.arka.addChild(zemin);
    arka = new PX.Container(); arka.label = 'arka'; S.katman.arka.addChild(arka);
    blok = new PX.Container(); blok.label = 'blok'; S.katman.tahta.addChild(blok);
    zeminKur(); arkaKur(); blokKur(maskotTanim); yasamKur();
    S.dinle('fit', diz); diz();
    S.test.kaydet('oyun', () => ({ bonus: durum.bonus, tur: durum.tur, turbo: durum.turbo, mesgul: durum.mesgul, port: durum.port, rows: durum.rows, sayac: SO.sayac,
      maskot: G ? G.durum : null, muhurler: muhur.map(m => ({ v: m.v, lit: m.lit })), kutlama: !!kutlama, kutu: kutu(), tahtaKutu: tahtaKutu() }));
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
    sar.dumanB = sp('smoke_big', { w: 200, h: 167.1 }); sar.dumanB.anchor.set(0.5); sar.dumanB.position.set(1100, 233); sar.dumanB.alpha = 0.85; A.addChild(sar.dumanB);
    sar.dumanK = sp('smoke_small', { w: 110, h: 118 }); sar.dumanK.anchor.set(0.5); sar.dumanK.position.set(1205, 99); sar.dumanK.alpha = 0.8; A.addChild(sar.dumanK);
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
    const yap = rows => { const t = S.Tahta.olustur({ ad: rows === 7 ? 'tahta7' : 'tahta', cols: COLS, rows, cell: [CELL, CELL], gap: 0, mod: 'makara', dolgu: DOLGU,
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
    sar.yakin = new PX.Container(); B.addChild(sar.yakin);
    sar.yakinDolgu = new PX.Graphics(); sar.yakin.addChild(sar.yakinDolgu);
    for (const dx of [-1, 0, 1]) { const s = new PX.Sprite(S.doku.al('bg_near')); s.width = 1280; s.height = 97.3; s.y = NEAR_Y; if (dx) { s.scale.x *= -1; s.x = dx < 0 ? 0 : 2560; } sar.yakin.addChild(s); }
    // the genie: a cut-out puppet leaning on the lamp's right side, her finger on reel 6, her smoke tail down to the spout
    G = S.Kukla.olustur(maskotTanim, {});
    G.boyut(maskotTanim.size[0] * GK, maskotTanim.size[1] * GK);
    sar.cin = new PX.Container(); sar.cin.addChild(G.view); B.addChild(sar.cin); cinYer(WAIST, 1);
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
      // smoke drifts sideways and breathes; the wall light wanders; the brass sheen crosses the lamp; lit seals glow
      sar.dumanB.x = 1100 + Math.sin(t * 0.42) * 46; sar.dumanB.y = 233 + Math.sin(t * 0.31) * 14; sar.dumanB.scale.set(0.98 + 0.06 * Math.sin(t * 0.5)); sar.dumanB.alpha = 0.7 + 0.15 * Math.sin(t * 0.37);
      sar.dumanK.x = 1205 + Math.sin(t * 0.55 + 1) * 30; sar.dumanK.y = 99 + Math.sin(t * 0.4 + 2) * 12; sar.dumanK.scale.set(1 + 0.08 * Math.sin(t * 0.6 + 1));
      const k1 = (t % 11) / 11; sar.isikBant.x = -250 + 1800 * k1; sar.isikBant.y = 330; sar.isikBant.alpha = 0.16 * Math.sin(Math.PI * k1);
      const k2 = (t % 6.5) / 6.5; sar.parlak.x = LAMP.x - 200 + (LAMP.w + 400) * k2; sar.parlak.y = 0;
      for (const m of muhur) if (m.lit) m.hale.alpha = 0.42 + 0.18 * Math.sin(t * 2.1 + m.nabiz);
      // the genie floats on her smoke tail: a slow bob (+-7 px) and a slight lean, always, under every clip
      if (sar.cinTaban) { const [x0, y0, k0] = sar.cinTaban; sar.cin.position.set(x0 + Math.sin(t * 0.83) * 4 * k0, y0 + Math.sin(t * 1.9) * 7 * k0); sar.cin.rotation = Math.sin(t * 0.83 + 0.6) * 0.018; }
      if (fxSerit.length) seritDalga(t);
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

  // =====================================================================================================================
  // 2. layout
  // =====================================================================================================================
  function diz() {
    const Y = S.yerlesim; if (!Y || !blok) return;
    const V = Y.gorunen;
    let f = { x: V.x, y: V.y, w: V.w, h: V.h * 0.87 };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - Y.x) / Y.k, y: (bolge.free.y - Y.y) / Y.k, w: bolge.free.w / Y.k, h: bolge.free.h / Y.k };
    const prt = V.h > V.w * 1.05; durum.port = prt;
    const K = prt ? KUTU.port : KUTU.land;
    const s = Math.min(f.w * (prt ? 0.985 : 0.99) / K.w, f.h / K.h);
    // the cushion strip (y 622.7) sits on the bar: the block is bottom-aligned to the free area
    const ust = f.y + f.h - (K.y + K.h) * s;
    blok.scale.set(s); blok.position.set(f.x + f.w / 2 - (K.x + K.w / 2) * s, ust);
    arka.scale.set(s); arka.position.copyFrom(blok.position); zemin.scale.set(s); zemin.position.copyFrom(blok.position);
    durum.s = s;
    const ax = x => (x - blok.x) / s, ay = y => (y - blok.y) / s;
    const x0 = ax(V.x) - 20, x1 = ax(V.x + V.w) + 20, y0 = ay(V.y) - 20, y1 = ay(V.y + V.h) + 20;
    sar.dolgu.clear().rect(x0, y0, x1 - x0, Math.max(0, 0 - y0)).fill(FILL_TOP).rect(x0, 720, x1 - x0, Math.max(10, y1 - 720)).fill(FILL_BOT);
    sar.yakinDolgu.clear().rect(x0, NEAR_Y + 90, x1 - x0, Math.max(10, y1 - NEAR_Y - 90)).fill(FILL_BOT);
    // portrait: the tall painted wall covers the window; the genie floats over the lamp's shoulder
    port.visible = prt; sar.duvar.visible = !prt; sar.dolgu.visible = !prt;
    if (prt) { const k = Math.max(V.w / 720, V.h / 1280); port.width = 720 * k; port.height = 1280 * k; port.position.set(V.x + (V.w - port.width) / 2, V.y + (V.h - port.height) / 2); }
    cinYer(prt ? P_GENIE.waist : WAIST, prt ? P_GENIE.k : 1);
    SEAL = prt ? SEAL_P : SEAL_L; muhur.forEach((m, i) => m.kap.position.set(SEAL[i][0], SEAL[i][1]));
    // the logo: top-left of the visible area, never over the top seal
    const lk = prt ? Math.min(1.25, (V.w * 0.42) / (228 * s)) : 1;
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
  const kutu = () => kutuCss(durum.port ? KUTU.port : KUTU.land);
  // the board's frame = the lamp, from its visible top to the bottom edge the cushion leaves visible (y 627)
  const tahtaKutu = () => kutuCss({ x: LAMP.x, y: LAMP.y, w: LAMP.w, h: 627 - LAMP.y });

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
      st.ilk = false; st.sonTahta = e; st.lamba = 0; antSay = 0;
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
      const raw = Math.min(e.raw, E.WINCAP), son = Math.min(E.WINCAP, st.toplam + e.spinWin) - st.toplam;
      const T = tutarYaz(raw, e.mult > 1 ? 44 : 50);
      if (e.mult > 1) await carpim(e.mult, T, raw, son);
      st.toplam = Math.min(E.WINCAP, st.toplam + e.spinWin); hooks.win({ total: st.toplam });
      await kz;
      hooks.spinEnd({ win: e.spinWin, total: st.toplam });
      if (st.slam) S.saat.slam(false);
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
    async fsTrigger(e, sonraki, hooks) {
      st.bonus = e.kind; st.tabanKazanc = st.toplam; durum.tur = e.kind;
      if (root.Ses && root.Ses.isit) root.Ses.isit(['bonus_card', 'transition_in', 'transition_out', e.kind === 'unbottled' ? 'music:hidden' : 'music:bonus', 'seal_double']);
      await hooks.bonusStart({ kind: e.kind, spins: e.spins });
      await dumanPerde(BONUS_ISIK[e.kind] || 0xff4fb0, () => {
        tahta.kazancTemizle(true); seritTemizle(); tutarKaldir();
        bonusSahnesi(e.kind, e.rows);
        muhurKoy(e.seals);
      });
      muzik(e.kind === 'unbottled' ? 'hidden' : 'bonus');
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
      const T = tutarYaz(e.from, 46);
      await T.say(e.from, e.to, { sure: 0.8 });
      st.toplam = Math.min(E.WINCAP, st.toplam + e.add); hooks.win({ total: st.toplam });
      await S.wait(0.5);
    },
    wincap(e, sonraki, hooks) { st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); tepki('react_big', { oncelik: 9 }); S.Efekt.sarsinti(12, 0.5); },
    async fsEnd(e, sonraki, hooks) {
      if (st.gec) { S.saat.skip(false); tahta.kazancTemizle(true); seritTemizle(); tutarKaldir(); if (st.sonTahta) tahta.koy(st.sonTahta.board); }
      muhurKoy(e.seals);
      const kart = hooks.bonusEnd({ kind: st.bonus, win: e.win, total: st.toplam, skipped: st.gec, capped: st.tavan });
      await kutla(e.win / 100, kart);
      await bonusCikis();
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
    const s = { g, yol, k: 0, alfa: 1, faz: Math.random() * 6 }; fxSerit.push(s);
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
    ciz(); g.stroke({ width: 34, color: 0x18d6e0, alpha: 0.26 * s.alfa, cap: 'round', join: 'round' });
    ciz(); g.stroke({ width: 17, color: 0x7ff3ee, alpha: 0.55 * s.alfa, cap: 'round', join: 'round' });
    ciz(); g.stroke({ width: 5, color: 0xffffff, alpha: 0.75 * s.alfa, cap: 'round', join: 'round' });
  }
  function seritDalga(t) { for (const s of fxSerit) if (!s.bas) seritCiz(s, t); }
  function seritTemizle() {
    const list = fxSerit.splice(0);
    for (const s of list) S.tween(0.35, (e, k) => { s.alfa = 1 - k; seritCiz(s, 0); }, S.ease.lin, { ambient: true }).then(() => { if (!s.g.destroyed) s.g.destroy(); if (s.bas && !s.bas.destroyed) s.bas.destroy(); });
  }

  // ---- amounts over the board (painted digits, the shell's money format)
  function tutarYaz(v, h) {
    tutarKaldir();
    const n = sayiYap(h, { bicim: x => SO.para(Math.round(x)) }); n.kur(v); n.view.position.set(BX, BY + 40); ustKat.addChild(n.view); tutar = n;
    n.view.scale.set(0.4); S.tween(0.22, (e, k) => { if (!n.view.destroyed) n.view.scale.set(0.4 + 0.6 * S.ease.back(k)); });
    return n;
  }
  function tutarKaldir() { const n = tutar; tutar = null; if (n) S.tween(0.2, (e, k) => { if (!n.view.destroyed) n.view.alpha = 1 - k; }, S.ease.lin, { ambient: true }).then(() => n.yokEt()); }
  // the product of the lit seals: rises from the handle, grows with its size, flies onto the amount and stamps it
  async function carpim(mult, T, a, b) {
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
    await T.say(a, b, { sure: Math.min(1.2, 0.35 + 0.15 * Math.log2(mult)) * yavas() });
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
    sar.lamba.scale.y = yedi ? 7 / 6 : 1;
    S.Efekt.renkKatmani().gec(BONUS_ISIK[kind] || 0xff4fb0, kind === 'unbottled' ? 0.2 : 0.12, 0.01); S.Efekt.renkKatmani().vinyet(kind === 'unbottled' ? 0.45 : 0.3, 0.01);
  }
  function tabanSahnesi() {
    durum.bonus = false; durum.tur = null; durum.rows = 6;
    if (tahta !== tahta6) tahta6.koy(ilkTahta(6));
    if (tahta7) { tahta7.kazancTemizle(true); tahta7.yokEt(); tahta7 = null; }
    tahta6.view.visible = true; tahta = tahta6; sar.lamba.scale.y = 1;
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
    const s = durum.s, m = efekt({ x: BX, y: BY }), sp = efekt({ x: SPOUT[0] - 30, y: SPOUT[1] - 10 }), epic = x >= SO.esikler.epic || st.tavan;
    tepki('react_big', { oncelik: 9 });
    kutlama = { isin: S.Efekt.isinlar(m.x, m.y, { yaricap: 560 * s, renk: 0x7ff3ee, alfa: 0.35, katman: S.katman.sahne }),
      cesme: S.Efekt.paraCesmesi(sp.x, sp.y, { kazanc: x, sure: 30, doku: 'coin', kenar: null, olcek: [0.15 * s, 0.24 * s] }) };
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

  // the logo's box in CSS px (tests: the whole logo stays on screen)
  const logoKutu = () => { const b = logo.getBounds(), Y = S.yerlesim; return { x: Y.x + b.x * Y.k, y: Y.y + b.y * Y.k, width: b.width * Y.k, height: b.height * Y.k }; };
  Object.assign(SO, { yukle, logoKutu, yerlestir, oynat, slam, skip, hiz, bosta, kutu, tahtaKutu, OLAY, SEMBOLLER, sesSuz, kutlamaKademe, tepki });
  // live getters (Object.assign would copy the values of the moment: null before yukle)
  Object.defineProperties(SO, { tahta: { get: () => tahta }, maskot: { get: () => G }, durum: { get: () => durum }, st: { get: () => st }, muhurler: { get: () => muhur } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
