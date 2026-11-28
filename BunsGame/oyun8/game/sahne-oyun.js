/* sahne-oyun.js — Vampire Teller (BunsGame #22): everything the player sees under the bar, on the shared stage core
   (game/sahne/ = kits/sahne). The shell (bar, cards, menus) never touches this; this never touches the bar or a card.
     1. SahneOyun.yukle()      Sahne.kur + painted textures + symbol / mascot definitions + the blood bank + board + bat
     2. SahneOyun.yerlestir()  fits the block (pipe + bat + vault frame + board) into the free area the shell reports
     3. SahneOyun.oynat()      the event player: one handler per book event (math/OLAYLAR.md), in the engine's order
     4. transitions (cold-room door, bat swarm, per-bonus light) and the big-win celebration behind the shell's card
   Composition units: one cell = 116 units (the art's scale: art/out/LISTE.md); the block is scaled as a whole.
   Money is never formatted here: SahneOyun.para is set by oyun.js (the shell's formatter, every decimal the RGS pays). */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const E = () => root.Motor;
  const PX = () => root.PIXI;
  const COLS = 5, ROWS = 4, CELL = 116;
  // vault frame (art/out/cerceve/cerceve.json, cell 116): inner opening = the board, lamp sockets in the header
  const FR = { w: 747.4, h: 650.3, ic: [66.6, 122, 646.6, 586.2], soket: [[408.4, 59.8, 42.9], [473.0, 61.0, 36.1], [537.4, 59.6, 42.9]] };
  const TM = { x: (FR.ic[0] + FR.ic[2]) / 2, y: (FR.ic[1] + FR.ic[3]) / 2 };       // board centre in block units
  // the bat (art scale x BAT_K): hands grip the header just above the board (their centre fixed), feet hook the pipe
  const BAT_K = 1.15, ELLER = { x: 187, y: 87.9 };
  const BAT = { x: ELLER.x - 10 * BAT_K, y: ELLER.y - 45.9 * BAT_K };   // torso centre (block units)
  const BAT_VIEW = { x: -1.25, y: 47.5 };   // the puppet view's origin in torso space (game/assets/maskot.json: box centre)
  const BORU_Y = BAT.y - 81.4 * BAT_K - 6;  // pipe centre line (the claws hook over it)
  const YARIM = Math.max(TM.x - (BAT.x - 192 * BAT_K), FR.w - TM.x) + 2;
  const KUTU = { ust: BORU_Y, alt: FR.h, sol: TM.x - YARIM, sag: TM.x + YARIM };         // what must stay inside the free area
  const SEMBOLLER = ['COIN', 'GOBLET', 'MOON', 'GAR', 'STK', 'HOL', 'MIR'];
  const BOSLAR = ['GAR', 'STK', 'HOL', 'MIR'];
  const DOLGU = ['GAR', 'STK', 'HOL', 'MIR', 'GAR', 'STK', 'HOL', 'MIR', 'C20', 'C50', 'C100', 'C30', 'G1'];   // the rushing strip: no moon (no made-up near miss)
  const RENK = { kan: 0xe0182d, altin: 0xffc21a, ay: 0xff8a1e, kobalt: 0x2f6bff, turkuaz: 0x3fe3d2, buz: 0xbdf0ee, zemin: 0x0c1c20, murekkep: 0x16070c };
  const BONUS_ISIK = { shift: { renk: 0x2f6bff, guc: 0.24, vin: 0.4, koni: 0x9fc4ff }, compound: { renk: 0xffc21a, guc: 0.18, vin: 0.3, koni: 0xffe08a }, blood: { renk: 0xe0182d, guc: 0.3, vin: 0.55, koni: 0xff6070 } };
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));
  const ART = 'assets/art/';
  const DOKULAR = [
    'sym/coin_body', 'sym/coin_drained', 'sym/coin_frost', 'sym/coin_drop', 'sym/goblet_body', 'sym/goblet_blood', 'sym/bonus_moon', 'sym/bonus_bat',
    'sym/bonus_ribbon', 'sym/garlic_body', 'sym/stake_body', 'sym/holy_body', 'sym/holy_cork', 'sym/mirror_body', 'sym/mirror_glint',
    'fx/drop', 'fx/glint', 'fx/bat', 'fx/frost_ring',
    'sahne/bg_land', 'sahne/bg_port', 'sahne/door', 'sahne/teller_window', 'sahne/warn_off', 'sahne/warn_on', 'sahne/fluoro', 'sahne/light_cone',
    'sahne/blood_bag', 'sahne/pipe', 'sahne/pipe_tile', 'sahne/steam_big', 'sahne/steam_mid', 'sahne/steam_small',
    'cerceve/frame', 'cerceve/frost_clump', 'cerceve/lamp_off', 'cerceve/lamp_on', 'logo/logo',
  ].concat(['belly', 'earL', 'earR', 'footL', 'footR', 'handL', 'handR', 'head', 'lidL', 'lidR', 'pupilL', 'pupilR', 'straw', 'strawBend', 'tag', 'tongue', 'torso', 'visor', 'wingL', 'wingR'].map(p => 'maskot/bat_' + p));

  const SO = { hazir: false, para: v => (v / 100).toFixed(2), esikler: { big: 20, mega: 50, epic: 150 }, sayac: { tur: 0, olay: {}, kutlama: 0, gecis: 0, icme: 0, kilit: 0, tepki: 0, mystery: 0 }, iz: [], my: null };
  let tahta = null, maskot = null, blok = null, arka = null, bolge = null, atlas = null, plakalar = null, pipet = null, sayacPlaka = null;
  let lambalar = [], etiket = null, logo = null, batKap = null;
  let durum = { bonus: false, tur: null, turbo: 0, hizli: false, mesgul: false, port: false, gobek: 1, gobekOlcek: 1 }, st = null, kutlama = null;
  const degerler = new Set();                        // coin / goblet actors with their value view (refreshed when the bet changes)
  const gri = (renk, k) => { const r = (renk >> 16) & 255, g = (renk >> 8) & 255, b = renk & 255; return (Math.round(r * k) << 16) | (Math.round(g * k) << 8) | Math.round(b * k); };
  const efektNokta = (c, r) => tahta.cellIn(c, r, S.katman.efekt);
  const blokNokta = p => S.katman.efekt.toLocal(blok.toGlobal(p));

  // =====================================================================================================================
  // 1. loading and building
  // =====================================================================================================================
  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: '#0b2a2a' });
    S.saat.setSpeed(HIZ);
    ilerleme(0.1);
    const ui = root.__UI || 'ui/';
    const [, , rakamJson] = await Promise.all([
      S.doku.yukle({ taban: ART, dosyalar: DOKULAR }),
      S.doku.yukle({ taban: ui + 'gorunum/boya/', dosyalar: ['rakam.webp'] }),
      fetch(ui + 'gorunum/boya/rakam.json').then(r => r.json()).catch(() => null),
    ]);
    ilerleme(0.55);
    atlas = rakamJson ? S.Efekt.sayiAtlas(rakamJson, 'rakam') : null;
    if (atlas) artiGlif();
    const oku = async yol => { const r = await fetch(yol); if (!r.ok) throw new Error('not found: ' + yol); return r.json(); };
    const tanim = await Promise.all(SEMBOLLER.map(id => oku('assets/semboller/' + id + '.json')));
    SEMBOLLER.forEach((id, i) => S.Sembol.tanimla(id, tanim[i]));
    const maskotTanim = await oku('assets/maskot.json');
    ilerleme(0.8);
    arkaKur(); blokKur(maskotTanim);
    S.dinle('fit', diz); diz();
    S.test.kaydet('oyun', () => ({ bonus: durum.bonus, tur: durum.tur, turbo: durum.turbo, mesgul: durum.mesgul, port: durum.port, sayac: SO.sayac, my: SO.my, maskot: maskot ? maskot.durum : null,
      gobek: durum.gobek, lamba: lambalar.map(l => l.acikMi), pipet: !!(pipet && pipet.uc), kilit: plakalar ? plakalar.children.length : 0, kutlama: !!kutlama, kutu: kutu(), eksikDoku: S.doku.eksikler() }));
    ilerleme(1); SO.hazir = true;
  }

  // a '+' for the goblets: the painted '×' turned by 45 degrees (the kit atlas has no plus)
  function artiGlif() {
    const t = atlas.dokular['×']; if (!t) return;
    const PIXI = PX(), c = new PIXI.Container(), sp = new PIXI.Sprite(t); sp.anchor.set(0.5); sp.rotation = Math.PI / 4; c.addChild(sp);
    const g = new PIXI.Graphics().rect(-t.width / 2, -t.height / 2, t.width, t.height).fill({ color: 0, alpha: 0.001 }); c.addChildAt(g, 0);
    try { atlas.dokular['+'] = S.app.renderer.generateTexture({ target: c, resolution: 1 }); atlas.adv['+'] = atlas.adv['×'] || 93; } catch (e) { /* the label falls back to digits only */ }
  }
  const sayiYap = (yuk, bicim) => S.Efekt.sayi(atlas, { yukseklik: yuk, bicim: bicim || (v => String(v)) });

  // ---- the blood bank: a wall plate (far), fluorescent lamps with soft cones, the cold-room door with a warning beacon,
  // the teller's window, blood bags, a cold floor mist and steam from under the door. Calm, but every part of it lives.
  function arkaKur() {
    const PIXI = PX(), K = S.katman.arka, Ef = S.Efekt, sp = (k, ax, ay) => { const s = new PIXI.Sprite(S.doku.al(k)); s.anchor.set(ax === undefined ? 0.5 : ax, ay === undefined ? 0.5 : ay); return s; };
    arka = { duvar: sp('bg_land', 0, 0), kap: new PIXI.Container(), isik: new PIXI.Container(), lamba: [], koni: [], torba: [] };
    K.addChild(arka.duvar, arka.isik, arka.kap);
    // the beacon on the door: two soft beams turning slowly over the wall (ambient clock), red-orange, additive
    arka.fener = new PIXI.Container(); arka.isik.addChild(arka.fener);
    // the beacon's beam: the kit's soft light stretched into a long ellipse from the lamp (no hard edge anywhere)
    arka.kapi = sp('door', 0.5, 1); arka.uyari = sp('warn_off'); arka.uyariAcik = sp('warn_on'); arka.uyariAcik.blendMode = 'normal';
    arka.vezne = sp('teller_window', 0.5, 1);
    arka.kap.addChild(arka.vezne, arka.kapi, arka.uyari, arka.uyariAcik);
    for (let i = 0; i < 2; i++) { const kon = sp('light_cone', 0.5, 0); kon.blendMode = 'add'; kon.alpha = 0.55; kon.tint = 0xe8fffb; arka.isik.addChild(kon); arka.koni.push(kon); const l = sp('fluoro'); arka.kap.addChild(l); arka.lamba.push(l); }
    for (let i = 0; i < 2; i++) { const t = sp('blood_bag', 0.5, 0.04); arka.kap.addChild(t); arka.torba.push(t); Ef.ortam.salinan(t, { genlik: 2.2 + i, periyot: 4.6 + i * 1.3, faz: i * 0.4 }); }
    arka.buhar = new PIXI.Container(); arka.kap.addChild(arka.buhar);
    arka.sis = Ef.ortam.sis({ y: 600, yukseklik: 190, hiz: 9, alfa: 0.22, renk: 0xdaf6f4, kat: 2, katman: arka.kap });
    // beacon + fluorescent flicker + breathing cones on the ambient clock; never sped up by turbo
    let t0 = 0, titre = 0, sonraki = 1.5, titreme = null;
    S.every(dt => {
      t0 += dt / 1000; const hiz = durum.bonus ? 1.1 : 0.55;
      arka.fener.rotation += hiz * dt / 1000;
      const nabiz = 0.5 + 0.5 * Math.sin(arka.fener.rotation * 3);
      arka.uyariAcik.alpha = 0.35 + 0.65 * nabiz;
      // the fluorescent tubes flicker now and then (2.2-3.4 s apart, 0.2 s, sometimes twice): the whole room dips, the cold light
      // inside the vault blinks on; the rest of the time the room is still (calm, but no part of it is dead)
      if (t0 >= sonraki) { const cift = Math.random() < 0.3; titreme = [t0, cift]; sonraki = t0 + 2.2 + Math.random() * 1.2; }
      let dip = 0; if (titreme) { const u = t0 - titreme[0], parca = x => (x < 0 ? 0 : x < 0.04 ? x / 0.04 : x < 0.16 ? 1 : x < 0.22 ? 1 - (x - 0.16) / 0.06 : 0); dip = Math.max(parca(u), titreme[1] ? parca(u - 0.3) : 0); if (u > 0.6) titreme = null; }
      S.katman.arka.tint = gri(0xffffff, 1 - 0.13 * dip); if (arka.cerceve) arka.cerceve.tint = gri(arka.cerTint || 0xffffff, 1 - 0.12 * dip);
      if (arka.ic) arka.ic.alpha = 0.08 * dip; if (dip > 0.9 && !arka.vizSes) { arka.vizSes = true; S.sfx('fluoro_buzz', { vol: 0.25 }); } if (dip === 0) arka.vizSes = false;
      if (titre > 0) titre -= dt / 1000;
      arka.koni.forEach((k, i) => { const nefes = 0.5 + 0.08 * Math.sin(t0 * 1.3 + i * 2.1); k.alpha = titre > 0 && i === 0 ? nefes * (0.35 + 0.65 * (Math.sin(t0 * 70) > 0 ? 1 : 0)) : nefes; });
    });
    arka.yasam = Ef.ortam.yasam({ aralik: [2.2, 4.5], ilk: 1, olaylar: [
      { agirlik: 3, yap: () => buharPuf(false) },
      { agirlik: 1, yap: () => { titre = 0.45; S.sfx('fluoro_buzz', { vol: 0.5 }); } },
    ] });
  }
  // a puff of cold steam from under the door (ambient), or a blast when the door opens (bonus entry)
  function buharPuf(blast) {
    if (!arka || !arka.kapi.visible) return null;
    const PIXI = PX(), k = arka.kapi, n = blast ? 9 : 1 + Math.floor(Math.random() * 2), isler = [];
    if (!blast && Math.random() < 0.5) S.sfx('steam_hiss', { vol: 0.35 });
    for (let i = 0; i < n; i++) {
      const s = new PIXI.Sprite(S.doku.al(['steam_small', 'steam_mid', 'steam_big'][blast ? 1 + (i % 2) : Math.floor(Math.random() * 2)]));
      s.anchor.set(0.5); s.alpha = 0; arka.buhar.addChild(s);
      const x0 = k.x - k.width * (0.3 - Math.random() * 0.25), y0 = k.y - 12, dx = (blast ? -260 : -60) * (0.4 + Math.random()), dy = -(blast ? 220 : 120) * (0.5 + Math.random() * 0.6), sc = k.scale.y * (blast ? 1.2 : 0.8);
      const sure = blast ? 1.1 + Math.random() * 0.6 : 3 + Math.random() * 1.5;
      isler.push(S.tween(sure, (e, u) => { if (s.destroyed) return; s.position.set(x0 + dx * e, y0 + dy * e); s.scale.set(sc * (0.5 + 0.9 * e)); s.alpha = (blast ? 0.9 : 0.55) * Math.sin(Math.PI * Math.min(1, u * 1.15)); }, S.ease.out, { ambient: !blast })
        .then(() => s.destroy()));
    }
    return Promise.all(isler);
  }

  // ---- the block: pipe, board backing, vault frame, the board, locked-cell plates, drop lamps, the bat, the straw, the counter
  function blokKur(maskotTanim) {
    const PIXI = PX();
    blok = new PIXI.Container(); S.katman.tahta.addChild(blok);
    // the cold pipe the bat hangs from: the flanged piece under its feet, the plain tile across the whole width
    arka.boru = new PIXI.TilingSprite({ texture: S.doku.al('pipe_tile'), width: 2000, height: 30 }); arka.boru.anchor.set(0, 0.5); arka.boru.y = BORU_Y;
    const flans = new PIXI.Sprite(S.doku.al('pipe')); flans.anchor.set(0.5); flans.position.set(BAT.x + 2, BORU_Y); flans.width = 97; flans.height = 30;
    blok.addChild(arka.boru, flans);
    // the board backing: the dark vault panel inside the opening, a slow cold haze drifting over it (behind the symbols)
    const zemin = new PIXI.Graphics().rect(FR.ic[0] - 4, FR.ic[1] - 4, FR.ic[2] - FR.ic[0] + 8, FR.ic[3] - FR.ic[1] + 8).fill(RENK.zemin);
    for (let c = 1; c < COLS; c++) zemin.rect(FR.ic[0] + c * CELL - 1, FR.ic[1] + 6, 2, ROWS * CELL - 12).fill({ color: 0x1e3a40, alpha: 0.9 });
    const pus = new PIXI.Container(); pus.position.set(FR.ic[0], FR.ic[1]);
    const pusMaske = new PIXI.Graphics().rect(0, 0, COLS * CELL, ROWS * CELL).fill(0xffffff); pus.addChild(pusMaske); pus.mask = pusMaske;
    const pusK = [];
    for (let i = 0; i < 4; i++) { const p = new PIXI.Sprite(S.Efekt.doku('yumusak')); p.anchor.set(0.5); p.tint = 0x9fe9e2; p.blendMode = 'add'; p.alpha = 0.2; p.width = 360; p.height = 240; pus.addChild(p); pusK.push(p); }
    let pt = 0; S.every(dt => { pt += dt / 1000; pusK.forEach((p, i) => { p.x = COLS * CELL * (0.5 + 0.6 * Math.sin(pt * (0.32 + i * 0.07) + i * 1.7)); p.y = ROWS * CELL * (0.5 + 0.5 * Math.sin(pt * (0.41 + i * 0.06) + i * 2.4)); p.alpha = (durum.bonus ? 0.24 : 0.19) * (0.8 + 0.2 * Math.sin(pt * 0.9 + i)); }); });
    const cerceve = new PIXI.Sprite(S.doku.al('frame')); cerceve.width = FR.w; cerceve.height = FR.h; arka.cerceve = cerceve;
    arka.zemin = zemin; arka.ic = new PIXI.Graphics().rect(FR.ic[0], FR.ic[1], COLS * CELL, ROWS * CELL).fill(0xdffcff); arka.ic.alpha = 0;
    blok.addChild(zemin, pus, arka.ic, cerceve);
    // the board (cell 116, no gap: the opening is exactly 5 x 116 by 4 x 116)
    tahta = S.Tahta.olustur({ cols: COLS, rows: ROWS, cell: [CELL, CELL], gap: 0, mod: 'makara', dolgu: DOLGU, sembolYap,
      etiketYap: (metin, k) => { const n = sayiYap(Math.round(k.ch * 0.3)); n.kur(metin); return n.view; } });
    tahta.view.position.set(TM.x, TM.y); blok.addChild(tahta.view);
    // locked-cell plates sit between the spinning strip and the sticky actors: a locked cell never shows the strip under it
    plakalar = new PIXI.Container(); tahta.view.addChildAt(plakalar, tahta.view.getChildIndex(tahta.katman.yapiskan));
    tahta.koy(ilkTahta());
    tahta.dinle('beklenti', b => { if (b.acik && st && st.mystery && SO.my) { SO.my.beklenti.push(b.c); SO.my.karartilan = Math.max(SO.my.karartilan, tahta.durum().karartilan); } if (!maskot) return; if (b.acik) { maskot.tepki('anticipate'); maskotBak(tahta.cellCenter(b.c, 1)); } else { maskot.birak(); maskot.bak(null); } });
    // the three drop lamps of the respin counter, in the header sockets
    lambalar = FR.soket.map(([x, y, d]) => {
      const kap = new PIXI.Container(); kap.position.set(x, y);
      const hale = new PIXI.Sprite(S.Efekt.doku('yumusak')); hale.anchor.set(0.5); hale.width = hale.height = d * 2.4; hale.tint = RENK.kan; hale.blendMode = 'add'; hale.alpha = 0;
      const kapali = new PIXI.Sprite(S.doku.al('lamp_off')), acik = new PIXI.Sprite(S.doku.al('lamp_on'));
      for (const s of [kapali, acik]) { s.anchor.set(0.5, 0.64); s.width = d * 0.95; s.height = d * 0.95 * 99 / 66; }
      acik.alpha = 0; kap.addChild(hale, kapali, acik); blok.addChild(kap);
      return { kap, hale, acik, acikMi: false };
    });
    // the bat: a cut-out puppet, its torso centre at BAT; wrapped so a big win can swing it from one foot
    batKap = new PIXI.Container(); blok.addChild(batKap);
    maskot = S.Kukla.olustur(maskotTanim, {});
    maskot.boyut(maskotTanim.size[0] * BAT_K, maskotTanim.size[1] * BAT_K);
    batKap.addChild(maskot.view);
    batKap.pivot.set(BAT.x + 30 * BAT_K, BAT.y - 38.5 * BAT_K); batKap.position.set(batKap.pivot.x, batKap.pivot.y);
    maskot.view.position.set(BAT.x + BAT_VIEW.x * BAT_K, BAT.y + BAT_VIEW.y * BAT_K);
    // the multiplier on the belly tag: painted digits riding the tag part (z between the tag and the hands)
    etiket = { kap: new PIXI.Container(), n: sayiYap(23, v => '×' + v) };
    etiket.kap.addChild(etiket.n.view); etiket.n.kur(1);
    maskot.araya(etiket.kap, 4);
    S.every(() => { if (!maskot || etiket.kap.destroyed) return; const m = maskot.donusum('tag'); if (!m) return; etiket.kap.setFromMatrix(new PIXI.Matrix(m.a, m.b, m.c, m.d, m.tx, m.ty)); etiket.n.view.position.set(0, 25); });
    // the straw the bat stretches from coin to coin (drawn along a curve; the puppet's own straw hides while it drinks)
    pipet = { g: new PIXI.Graphics(), uc: null, kan: 0, kayma: 0 }; blok.addChild(pipet.g);
    // the counter plaque: small sum x big belly
    sayacPlaka = { kap: new PIXI.Container(), zemin: new PIXI.Graphics(), n: sayiYap(44) };
    sayacPlaka.kap.addChild(sayacPlaka.zemin, sayacPlaka.n.view); sayacPlaka.kap.position.set(TM.x, (FR.ic[3] + FR.h) / 2 - 2); sayacPlaka.kap.visible = false;
    blok.addChild(sayacPlaka.kap);
    // the bat's eyes follow the pointer now and then (it looks at the board while spinning)
    S.app.stage.eventMode = 'static';
    S.app.stage.on('pointermove', ev => { if (!maskot || durum.mesgul || maskot.durum !== 'idle') return; const p = maskot.view.parent.toLocal(ev.global); maskot.bak(p.x, p.y); });
    // the logo plaque
    logo = new PIXI.Sprite(S.doku.al('logo')); logo.anchor.set(0.5, 0.02); S.katman.sahne.addChild(logo); S.Efekt.ortam.salinan(logo, { genlik: 1.6, periyot: 3.8 });
  }
  const maskotBak = p => { if (!maskot || !p) return; const g = tahta.view.toGlobal(p), l = maskot.view.parent.toLocal(g); maskot.bak(l.x, l.y); };
  const ilkTahta = () => [['GAR', 'C50', 'HOL', 'MIR'], ['STK', 'MIR', 'G1', 'GAR'], ['C100', 'HOL', 'STK', 'C20'], ['MIR', 'GAR', 'C30', 'HOL'], ['HOL', 'STK', 'MIR', 'GAR']];

  // ---- symbol actors: the engine's tokens straight on the board ('C150' = a coin worth 1.5x, 'G2' = a +2 goblet)
  function sembolYap(tok) {
    const Mt = E(), id = Mt ? Mt.symbolOf(tok) : tok, a = S.Sembol.olustur(SEMBOLLER.includes(id) ? id : 'GAR');
    if (id === 'COIN' || id === 'GOBLET') {
      const v = Mt.valueOf(tok), n = sayiYap(id === 'COIN' ? 50 : 56);
      const d = { a, n, id, v, kur() { if (n.view.destroyed) return; n.kur(id === 'COIN' ? SO.para(v) : '+' + v); const w = n.genislik || 1, sinir = id === 'COIN' ? 124 : 100; n.view.scale.set(Math.min(1, sinir / w)); } };
      d.kur(); a.tak('val', n.view); degerler.add(d);
      const yok = a.yokEt.bind(a); a.yokEt = () => { degerler.delete(d); yok(); };
    }
    return a;
  }
  function degerTazele() { for (const d of degerler) d.kur(); }

  // =====================================================================================================================
  // 2. layout
  // =====================================================================================================================
  function diz() {
    const Y = S.yerlesim; if (!Y || !blok) return;
    const port = Y.layout === 'port' || (Y.design && Y.design[1] > Y.design[0]); durum.port = port;
    const G = Y.gorunen;
    let f = { x: G.x, y: G.y, w: G.w, h: G.h * 0.86 };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - Y.x) / Y.k, y: (bolge.free.y - Y.y) / Y.k, w: bolge.free.w / Y.k, h: bolge.free.h / Y.k };
    // the wall plate covers the whole visible window
    const duvar = arka.duvar; duvar.texture = S.doku.al(port ? 'bg_port' : 'bg_land');
    const bw = port ? 720 : 1280, bh = port ? 1280 : 720, bs = Math.max(G.w / bw, G.h / bh);
    duvar.scale.set(bs * bw / duvar.texture.width); duvar.position.set(G.x + (G.w - bw * bs) / 2, G.y + (G.h - bh * bs) / 2);
    const zeminY = duvar.y + bh * bs * 0.86;                  // where the floor tiles start on the wall plate
    // the block: as large as the free area allows, the board centred left-right, a breath of floor above the bar
    const nefes = Math.max(6, f.h * 0.012), kw = KUTU.sag - KUTU.sol, kh = KUTU.alt - KUTU.ust;
    let logoH = 0, logoW = 0;
    if (port) { logoW = Math.min(f.w * 0.5, 330); logoH = logoW * 473 / 768; }
    const ustPay = port ? logoH + 14 : 0;
    const s = Math.min(f.w * 0.985 / kw, (f.h - nefes - ustPay - 2) / kh);
    const cx = port ? f.x + f.w / 2 : G.x + G.w / 2;
    const kutuH = kh * s, bosY = f.h - nefes - ustPay - kutuH;
    const ust = f.y + ustPay + (port ? bosY * 0.45 : Math.max(0, bosY) * 0.2);
    blok.scale.set(s); blok.position.set(cx - TM.x * s, ust - KUTU.ust * s);
    arka.boru.x = (G.x - blok.x) / s - 40; arka.boru.width = G.w / s + 80;
    const frSol = blok.x, frSag = blok.x + FR.w * s, frUst = blok.y, frAlt = blok.y + FR.h * s;
    // the logo plaque: top left in landscape (about 20 % of the width, never over the block), top centre in portrait
    if (port) { logo.visible = true; logo.width = logoW; logo.height = logoH; logo.position.set(cx, f.y + 6); }
    else { const yer = frSol - G.x - 24; logoW = Math.min(256, yer); logo.visible = logoW > 90; logo.width = logoW; logo.height = logoW * 473 / 768; logo.position.set(G.x + 14 + logoW / 2, G.y + 10); }
    // props in the side gaps (landscape): teller's window under the logo, the cold-room door right of the vault
    const solBos = frSol - G.x, sagBos = G.x + G.w - frSag;
    const kapiS = Math.min(1, (sagBos - 20) / 243, (zeminY - frUst - 40) / 430);
    arka.kapi.visible = arka.uyari.visible = arka.uyariAcik.visible = !port && kapiS > 0.45;
    arka.kapi.scale.set(kapiS * 243 / arka.kapi.texture.width); arka.kapi.position.set(frSag + sagBos / 2 + 6, zeminY + 8);
    for (const u of [arka.uyari, arka.uyariAcik]) { u.scale.set(kapiS * 46 / u.texture.width); u.position.set(arka.kapi.x, arka.kapi.y - 430 * kapiS - 20 * kapiS); }
    arka.fener.position.set(arka.uyari.x, arka.uyari.y); arka.fener.visible = arka.kapi.visible || port;
    if (port) arka.fener.position.set(G.x + G.w - 40, frUst + 20);
    const vezneS = Math.min(1, (solBos - 24) / 202);
    arka.vezne.visible = !port && vezneS > 0.45;
    arka.vezne.scale.set(vezneS * 202 / arka.vezne.texture.width); arka.vezne.position.set(G.x + solBos / 2, zeminY + 6);
    // fluorescent lamps high on the wall, one in each gap (portrait: beside the logo)
    const lampY = port ? f.y + logoH * 0.55 : Math.max(G.y + 150, logo.visible ? logo.y + logo.height + 40 : 0);
    const lx = port ? [cx - logoW / 2 - 90, cx + logoW / 2 + 90] : [G.x + solBos / 2, frSag + sagBos / 2];
    const lampS = port ? 0.55 : Math.min(1, (Math.min(solBos, sagBos) - 16) / 230);
    arka.lamba.forEach((l, i) => { l.visible = lampS > 0.3; l.scale.set(lampS * 230 / l.texture.width); l.position.set(lx[i], lampY); const k = arka.koni[i]; k.visible = l.visible; k.position.set(lx[i], lampY + 12 * lampS); k.scale.set(lampS * 1.25, lampS * 1.15); });
    // blood bags on hooks: one beside the teller, one beside the door
    const torbaY = port ? f.y + logoH + 4 : lampY + 60;
    arka.torba[0].position.set(port ? G.x + 40 : G.x + Math.max(30, solBos * 0.16), torbaY); arka.torba[1].position.set(port ? G.x + G.w - 40 : frSag + Math.min(sagBos - 30, sagBos * 0.88), torbaY + 30);
    for (const t of arka.torba) { t.visible = port || solBos > 120; t.scale.set((port ? 0.9 : 1) * 31 / t.texture.width * 2 * 0.5 * 2); }
    if (arka.sis && arka.sis.view) arka.sis.view.y = zeminY - 600 - 40;
    SO.serbest = f; SO.yer = { s, frSol, frSag, frUst, frAlt, zeminY };
    if (S.MANUAL && S.ciz) S.ciz();
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  // the block's rectangle in CSS px (tests compare it with the shell's free area): bat top to frame bottom, frame sides
  function kutu() {
    const Y = S.yerlesim; if (!Y || !blok) return null; const s = blok.scale.x * Y.k;
    const x0 = Y.x + blok.x * Y.k, y0 = Y.y + blok.y * Y.k;
    return { x: x0 + Math.min(0, BAT.x - 192 * BAT_K) * s, y: y0 + KUTU.ust * s, w: (FR.w - Math.min(0, BAT.x - 192 * BAT_K)) * s, h: (KUTU.alt - KUTU.ust) * s, olcek: s, hucre: CELL * s,
      tahta: { x: x0 + FR.ic[0] * s, y: y0 + FR.ic[1] * s, w: COLS * CELL * s, h: ROWS * CELL * s }, cerceve: { x: x0, y: y0, w: FR.w * s, h: FR.h * s } };
  }

  // =====================================================================================================================
  // 3. pieces of the story
  // =====================================================================================================================
  const turbo = () => durum.turbo > 0 || durum.hizli;
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  const anah = (c, r) => c + ',' + r;
  const isCoin = s => /^C\d+$/.test(s), isGob = s => /^G\d+$/.test(s);

  // belly: the multiplier sets its size (x1 -> 1.0, x10 -> 1.2, x50+ -> 1.35); a drink swells it for a moment on top
  const gobekBoy = b => 1 + 0.35 * Math.min(1, Math.log(Math.max(1, b)) / Math.log(50));
  function gobekBoya(k) { durum.gobekOlcek = k; if (maskot) maskot.boya('belly', { sx: k, sy: 1 + (k - 1) * 0.9 }); }
  async function gobekAyarla(b, o) {
    o = o || {};
    const eski = durum.gobekOlcek, hedef = gobekBoy(b) + (o.ek || 0), degisti = b !== durum.gobek; durum.gobek = b;
    if (degisti) { etiket.n.kur(b); if (o.damga !== false) { S.sfx('tag_stamp', { tier: Math.min(4, 1 + Math.floor(Math.log10(b + 1) * 2)) }); etiketZipla(); } }
    if (o.hemen) { gobekBoya(hedef); return; }
    // overshoot, settle, then the juicy wobble (the puppet's additive clip)
    if (Math.abs(hedef - eski) > 0.004) {
      if (hedef > eski && o.ses !== false) S.sfx('belly_inflate', { vol: 0.8, semis: Math.min(6, (hedef - 1) * 14) });
      const asma = (hedef - eski) * 0.35;
      await S.tween(0.16, e => gobekBoya(eski + (hedef + asma - eski) * e), S.ease.out);
      await S.tween(0.14, e => gobekBoya(hedef + asma * (1 - e)), S.ease.inOut);
      if (maskot) maskot.oyna('belly_jiggle', { ek: true });
    }
  }
  function etiketZipla() { const v = etiket.n.view; S.tween(0.32, (e, u) => { if (!v.destroyed) v.scale.set(1 + 0.5 * Math.sin(Math.PI * u) * (1 - u * 0.4)); }, S.ease.lin); }

  // the drop lamps of the respin counter
  function lambaAyarla(n, o) {
    o = o || {};
    lambalar.forEach((l, i) => {
      const ac = i < n; if (ac === l.acikMi) return; l.acikMi = ac;
      if (o.ses !== false) S.sfx(ac ? 'lamp_on' : 'lamp_off', { delay: (o.kademe || 0) * i, semis: ac ? i * 2 : -i });
      const gec = (o.kademe || 0) * i;
      S.wait(gec).then(() => S.tween(ac ? 0.18 : 0.32, e => { const k = ac ? e : 1 - e; l.acik.alpha = k; l.hale.alpha = 0.55 * k; l.kap.scale.set(1 + (ac ? 0.25 : 0.1) * Math.sin(Math.PI * e)); }, ac ? S.ease.out : S.ease.inOut));
    });
  }

  // lock a cell: a plate under it (icy rim for coins), the sticky actor over it, the frost ring snaps on
  function plakaKoy(c, r, buz) {
    const PIXI = PX(), p = tahta.cellCenter(c, r), g = new PIXI.Graphics(), w = CELL - 6;
    g.roundRect(-w / 2, -w / 2, w, w, 14).fill(buz ? 0x14323a : 0x102830).roundRect(-w / 2, -w / 2, w, w, 14).stroke({ width: 3, color: buz ? 0x9fe9e2 : 0x2c5560, alpha: buz ? 0.85 : 0.7 });
    const kap = new PIXI.Container(); kap.position.set(p.x, p.y); kap.addChild(g); kap.etiket = anah(c, r);
    if (buz) for (const [dx, dy, rot] of [[-1, -1, 0], [1, 1, Math.PI]]) { const k = new PIXI.Sprite(S.doku.al('frost_clump')); k.anchor.set(0.2, 0.2); k.width = 44; k.height = 41; k.position.set(dx * (w / 2 - 2), dy * (w / 2 - 2)); k.rotation = rot; k.alpha = 0; kap.addChild(k); S.tween(0.5, e => { k.alpha = 0.85 * e; k.scale.set(k.scale.x, k.scale.y); }, S.ease.out); }
    plakalar.addChild(kap); return kap;
  }
  function plakaKaldir(keep) {
    for (const k of plakalar.children.slice()) if (!keep || !keep.has(k.etiket)) k.destroy({ children: true });
  }
  function kilitle(c, r, tok, o) {
    o = o || {};
    if (tahta.yapiskanAl(c, r)) return tahta.yapiskanAl(c, r);
    plakaKoy(c, r, isCoin(tok));
    const a = tahta.yapistir(c, r, tok, { ort: true, giris: false });
    if (isCoin(tok) && o.buz !== false) { SO.sayac.kilit++; a.oyna('lock').then(() => { a.boya('frost', { goster: true }); a.oyna('idle', { loop: true, faz: Math.random() }); }); }
    else if (a.klipVar && a.klipVar('idle')) a.oyna('idle', { loop: true, faz: Math.random() });
    return a;
  }

  // the straw: from the bend at the bat's mouth, a bendy curve down to a coin; blood climbs it from the tip
  function pipetBas() { const p = maskot.nokta('strawBend', 0.8, 35.2); return blok.toLocal(maskot.view.toGlobal(p)); }
  function pipetCiz() {
    const g = pipet.g; g.clear(); if (!pipet.uc) return;
    const a = pipetBas(), b = pipet.uc, kx = a.x + (b.x - a.x) * 0.12, ky = a.y + Math.max(30, (b.y - a.y) * 0.55);
    const N = 28, pts = [];
    for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t; pts.push([u * u * a.x + 2 * u * t * kx + t * t * b.x, u * u * a.y + 2 * u * t * ky + t * t * b.y]); }
    const yol = (w, renk, bas, son) => { g.moveTo(pts[bas][0], pts[bas][1]); for (let i = bas + 1; i <= son; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke({ width: w, color: renk, cap: 'round', join: 'round' }); };
    yol(13, RENK.murekkep, 0, N); yol(8.5, 0xfff4ec, 0, N);
    let L = 0; const seg = []; for (let i = 0; i < N; i++) { const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); seg.push([L, d]); L += d; }
    for (let i = 0; i < N; i++) if (Math.floor((seg[i][0] + pipet.kayma) / 11) % 2 === 0) { g.moveTo(pts[i][0], pts[i][1]); g.lineTo(pts[i + 1][0], pts[i + 1][1]); g.stroke({ width: 8.5, color: RENK.kan }); }
    if (pipet.kan > 0) { const son = N, bas = Math.max(0, Math.round(N * (1 - pipet.kan))); if (bas < son) yol(5, 0x8e0717, bas, son); }
  }
  async function pipetUzat(hedef, sure) {
    const bas = pipet.uc ? { x: pipet.uc.x, y: pipet.uc.y } : pipetBas();
    if (!pipet.uc) { maskot.boya('straw', { goster: false }); pipet.uc = { x: bas.x, y: bas.y + 20 }; }
    const b0 = { x: pipet.uc.x, y: pipet.uc.y };
    await S.tween(sure, e => { pipet.uc = { x: b0.x + (hedef.x - b0.x) * e, y: b0.y + (hedef.y - b0.y) * e }; pipetCiz(); }, S.ease.inOut);
  }
  async function pipetCek(sure) {
    if (!pipet.uc) return;
    const b0 = { x: pipet.uc.x, y: pipet.uc.y }, a = pipetBas(), h = { x: a.x + 1, y: a.y + 70 };
    await S.tween(sure, e => { pipet.uc = { x: b0.x + (h.x - b0.x) * e, y: b0.y + (h.y - b0.y) * e }; pipet.kan = Math.max(0, pipet.kan - e); pipetCiz(); }, S.ease.inOut);
    pipet.uc = null; pipet.kan = 0; pipet.g.clear(); maskot.boya('straw', { goster: null });
  }
  async function kanAkit(sure) {
    pipet.kan = 0;
    await S.tween(sure, e => { pipet.kan = e; pipet.kayma = e * 22; pipetCiz(); }, S.ease.in);
  }

  // the counter plaque over the board
  function plakaGoster(metin, genis) {
    const p = sayacPlaka; p.n.kur(metin); const w = Math.max(140, (p.n.genislik || 100) + 50), h = 60;
    p.zemin.clear().roundRect(-w / 2, -h / 2, w, h, 22).fill({ color: 0x0a1416, alpha: 0.88 }).roundRect(-w / 2, -h / 2, w, h, 22).stroke({ width: 5, color: genis ? RENK.altin : 0x9fe9e2 });
    if (!p.kap.visible) { p.kap.visible = true; p.kap.alpha = 1; S.tween(0.22, e => p.kap.scale.set(0.6 + 0.4 * e), S.ease.back); }
  }
  function plakaGizle(sure) { const p = sayacPlaka; if (!p.kap.visible) return Promise.resolve(); return S.tween(sure || 0.25, e => { p.kap.alpha = 1 - e; }, S.ease.in).then(() => { p.kap.visible = false; p.kap.alpha = 1; }); }

  // drinking order: from the bat's straw (top left) through the board, column by column, snaking
  function icmeSirasi(coins) {
    return coins.slice().sort((a, b) => (a.c - b.c) || (a.c % 2 ? b.r - a.r : a.r - b.r));
  }

  // =====================================================================================================================
  // 4. the event player
  // =====================================================================================================================
  // which spin ends with a drink (so a spin without coins is closed at its reveal)
  function spinBolumleri(ev) {
    const out = new Map(); let bas = -1;
    for (let i = 0; i < ev.length; i++) { const t = ev[i].type; if (t === 'reveal') bas = i; if (t === 'drink' && bas >= 0) out.set(bas, i); }
    return out;
  }
  const BEKLENTI = { kosul: gorunen => gorunen.filter(Boolean).reduce((n, col) => n + col.filter(x => x === 'M').length, 0) >= 2, tut: id => id === 'M' };

  function spinTemizle(sticky) {
    const keep = new Set((sticky || []).map(([c, r]) => anah(c, r)));
    // sticky deposits (Compound Interest, Blood Moon) stay; everything else leaves its lock
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (!keep.has(anah(c, r)) && tahta.yapiskanAl(c, r)) tahta.yapiskanKaldir(c, r);
    plakaKaldir(keep);
    if (sayacPlaka.kap.visible) { sayacPlaka.kap.visible = false; }
  }

  const OLAY = {
    // Mystery Donor (v0.2.0, owner 28 Nov): no card, no row of outcomes. The RGS drew the bonus; the opening spin shows it as
    // the number of BONUS moons that land (3 Night Shift, 4 Compound Interest, 5 Blood Moon). The kit's hooks.mystery is
    // never called. Tension comes only from what is on the board: once two moons are visible, the remaining reels slow
    // down (the kit board's anticipation, kept on in every speed for this spin), the other cells dim and the bat's eyes
    // go wide. The bonus name is shown by the shell's bonus intro card after the moons are counted.
    mystery(e) { st.mystery = e.pick; SO.sayac.mystery++; },

    async reveal(e, sonraki, hooks) {
      const free = e.gameType === 'freegame';
      if (!free) hooks.spinStart({ first: st.ilk, free: false });
      st.ilk = false; st.lives = 0; st.son = e; st.tahta = e.board.map(col => col.slice());
      spinTemizle(e.sticky); S.saat.slam(false); st.slam = false; lambaAyarla(0, { ses: false });
      if (e.belly !== durum.gobek) gobekAyarla(e.belly, { damga: !free || e.belly > 1, ses: false });
      if (maskot.durum === 'idle') maskot.tepki('spin');
      // a refill of the sticky deposits: drained coins fill up again before the new reveal lands
      if (e.sticky && e.sticky.length) for (const [c, r] of e.sticky) { const a = tahta.yapiskanAl(c, r); if (a) { a.boya('drained', { goster: null }); a.oyna('land'); } }
      const myAcilis = !free && !!st.mystery;
      if (myAcilis) SO.my = { pick: st.mystery, ay: e.board.reduce((n, col) => n + col.filter(x => x === 'M').length, 0), beklenti: [], karartilan: 0 };
      await tahta.don(e.board, { turbo: turbo(), beklenti: free || (durum.turbo === 2 && !myAcilis) ? null : BEKLENTI });
      // coins on the board: the bat licks its lips before it drinks
      if (st.icmeli.has(st.i) && sonraki && sonraki.type !== 'holdStart' && maskot.durum !== 'drink') { maskot.tepki('lick'); maskotBak(tahta.cellCenter(2, 1)); }
      if (!st.icmeli.has(st.i)) {
        // no coin: the bat makes a face at the blanks (now and then) and the spin closes here
        const bos = []; for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (BOSLAR.includes(e.board[c][r])) bos.push([c, r]);
        const sonrakiTur = sonraki && sonraki.type;
        if (bos.length && sonrakiTur !== 'fsTrigger' && Math.random() < (free ? 0.25 : 0.45)) {
          const [c, r] = bos[Math.floor(Math.random() * bos.length)]; const a = tahta.aktor(c, r);
          SO.sayac.tepki++; maskotBak(tahta.cellCenter(c, r)); if (a) a.oyna('win').then(() => tahta.aktor(c, r) === a && a.oyna('idle', { loop: true, faz: Math.random() }));
          await S.wait(0.32); maskot.tepki('disgust'); S.sfx('bat_disgust', { delay: 0.05 });
        } else if (!free && Math.random() < 0.15) maskot.tepki('sad');
        hooks.spinEnd({ win: 0, total: st.toplam });
      }
    },

    // a goblet tips its blood into the belly: the stream flies, the belly swells, the tag stamps the new multiplier
    async gobletAdd(e) {
      const a = tahta.yapiskanAl(e.c, e.r) || tahta.aktor(e.c, e.r);
      maskotBak(tahta.cellCenter(e.c, e.r));
      const klip = a ? a.oyna('win') : null;
      S.sfx('goblet_pour', { delay: 0.25 });
      await S.wait(0.45);
      const from = efektNokta(e.c, e.r), to = blokNokta(maskot.view.parent.toLocal(maskot.view.toGlobal(maskot.nokta('belly', 0, 50))));
      const drop = new (PX().Sprite)(S.doku.al('drop')); drop.anchor.set(0.5); drop.scale.set(0.22 * blok.scale.x);
      await S.Efekt.uc(from, to, { sprite: drop, renk: RENK.kan, sure: 0.42, yay: -0.35, olcekSon: 0.6 });
      await gobekAyarla(e.belly, {});
      if (klip) await klip;
      if (a && a.klipVar('idle')) a.oyna('idle', { loop: true, faz: Math.random() });
    },

    // hold and respin starts: every coin locks in an ice ring, goblets and moons hold their cells, the three drop lamps light up
    async holdStart(e) {
      st.lives = e.lives; maskot.tepki('react_small');
      const liste = []; for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) { const s = st.tahta[c][r]; if (isCoin(s) || isGob(s) || s === 'M') liste.push([c, r, s]); }
      S.sfx('frost_spread', { delay: 0.1 });
      await S.seq.kademeli(liste, turbo() ? 0.03 : 0.07, ([c, r, s]) => { kilitle(c, r, s); if (isCoin(s)) S.sfx('lock_ice', { vol: 0.8 }); });
      lambaAyarla(e.lives, { kademe: 0.12 });
      await S.wait(turbo() ? 0.25 : 0.55);
    },
    // open cells spin again; a respin with no coin puts a lamp out; the last chance makes the locked coins tremble
    async respin(e) {
      for (const x of e.cells) st.tahta[x.c][x.r] = x.s;
      const sonSans = st.lives === 1;
      if (sonSans) { maskot.tepki('anticipate'); for (const a of kilitliCoinler()) a.oyna('anticipate', { loop: true }); }
      S.sfx('respin');
      await tahta.don(st.tahta, { turbo: !sonSans || turbo() });
      if (sonSans) { maskot.birak(); for (const a of kilitliCoinler()) a.oyna('idle', { loop: true, faz: Math.random() }); }
      if (e.lives < st.lives) { lambaAyarla(e.lives); await S.wait(turbo() ? 0.12 : 0.3); }
      // goblets that landed lock too (their gobletAdd events follow)
      for (const x of e.cells) if (isGob(x.s)) kilitle(x.c, x.r, x.s);
      st.lives = e.lives;
    },
    async lock(e) {
      await S.seq.kademeli(e.cells, turbo() ? 0.03 : 0.08, x => { kilitle(x.c, x.r, 'C' + x.v); S.sfx('lock_ice', { vol: 0.85 }); });
      lambaAyarla(e.lives, { kademe: 0.06 }); st.lives = e.lives;
      maskot.tepki('lick');
      await S.wait(turbo() ? 0.2 : 0.45);
    },
    // the whole board is locked: the belly doubles (the big moment of a hold)
    async fullBoard(e) {
      SO.sayac.fullBoard = (SO.sayac.fullBoard || 0) + 1;
      S.sfx('full_board'); maskot.tepki('full_board');
      const m = blokNokta({ x: TM.x, y: TM.y });
      S.Efekt.sokHalkasi(m.x, m.y, { yaricap: 420 * blok.scale.x, renk: RENK.altin, sure: 0.6 });
      S.Efekt.sarsinti(8, 0.45);
      const isin = S.Efekt.isinlar(m.x, m.y, { yaricap: 460 * blok.scale.x, renk: RENK.altin, alfa: 0.35, katman: S.katman.sahne });
      for (const a of kilitliCoinler()) a.oyna('win');
      await S.wait(0.5);
      await gobekAyarla(e.belly, { ek: 0.08 });
      plakaGoster('×' + e.belly, true); await S.wait(0.7); plakaGizle(0.2);
      isin.kapat(0.4);
    },
    async holdEnd() { lambaAyarla(0, { ses: false }); await S.wait(turbo() ? 0.05 : 0.15); },

    // the heart of the game: the bat drinks every coin through its straw, the sum climbs, the belly multiplies it
    async drink(e, sonraki, hooks) {
      SO.sayac.icme++;
      const liste = icmeSirasi(e.coins), T = turbo() ? 0.55 : 1, tb = durum.turbo === 2 ? 0.5 : 1;
      for (const x of liste) kilitle(x.c, x.r, 'C' + x.v, { buz: false });
      maskot.tepki('drink');
      let toplam = 0;
      for (let i = 0; i < liste.length; i++) {
        const x = liste[i], a = tahta.yapiskanAl(x.c, x.r), hedef = tahta.view.toGlobal(tahta.cellCenter(x.c, x.r)), h = blok.toLocal(hedef);
        const hiz = (i === 0 ? 1 : i < 5 ? 0.6 : 0.4) * T * tb;
        maskotBak(tahta.cellCenter(x.c, x.r));
        await pipetUzat({ x: h.x - 6, y: h.y + 4 }, (i === 0 ? 0.36 : 0.2) * hiz);
        S.sfx('drink_slurp', { vol: i === 0 ? 1 : 0.75, semis: Math.min(5, i * 0.5) });
        if (a) a.oyna('drain');
        S.sfx('coin_drain', { vol: 0.6, delay: 0.08 });
        await kanAkit(0.3 * hiz);
        if (a) a.boya('drained', { goster: true });
        toplam += x.v; plakaGoster(SO.para(toplam));
        const sisme = Math.min(0.12, 0.018 * (i + 1)); SO.iz.push({ tur: durum.tur, kilit: plakalar.children.length, gobek: e.belly, sticky: !!(st.son && st.son.sticky) });
        gobekAyarla(durum.gobek, { ek: sisme, ses: i % 2 === 0 });
      }
      await pipetCek(0.28 * T);
      maskot.birak();
      // small sum x big belly
      await S.wait(0.12 * T);
      if (e.belly > 1) {
        plakaGoster(SO.para(e.sum) + ' ×' + e.belly, true); etiketZipla(); S.sfx('tag_stamp', { tier: Math.min(4, 1 + Math.floor(Math.log10(e.belly) * 2)) });
        await S.wait(0.5 * T);
      }
      plakaGoster(SO.para(e.win), e.win >= 1000);
      st.toplam += e.win; hooks.win({ total: st.toplam });
      const x = e.win / 100;
      S.sfx(x >= 5 ? 'win_mid' : 'win_small', { tier: x >= 20 ? 4 : x >= 5 ? 3 : x >= 1 ? 2 : 1 });
      gobekAyarla(durum.gobek, { ses: false });
      if (x >= 10) maskot.tepki('react_big'); else if (Math.random() < 0.3) { maskot.tepki('burp'); } else maskot.tepki('react_small');
      await S.wait((x >= 5 ? 0.75 : 0.5) * T);
      plakaGizle(0.25);
      hooks.spinEnd({ win: e.win, total: st.toplam });
      if (st.slam) S.saat.slam(false);
    },

    // 3 / 4 / 5 moons: they shine, the bat's eyes go wide, the shell's bonus card, then the cold-room door opens
    async fsTrigger(e, sonraki, hooks) {
      st.bonus = e.kind; durum.tur = e.kind;
      if (root.Ses && root.Ses.isit) root.Ses.isit(['bonus_enter', 'bat_swarm', e.kind === 'blood' ? 'music:hidden' : 'music:bonus']);
      maskot.tepki('bonus');
      // the moons are counted one by one, reel by reel (1, 2, 3 ...): the count is what picks the bonus
      const sira = e.moons.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), isik = [], rakam = [], k = blok.scale.x, ara = turbo() ? 0.16 : 0.34;
      for (let i = 0; i < sira.length; i++) {
        const [c, r] = sira[i], q = tahta.cellRect(c, r), p = efektNokta(c, r);
        isik.push(S.Efekt.hucreVurgu({ x: p.x - q.w * k / 2, y: p.y - q.h * k / 2, w: q.w * k, h: q.h * k }, { renk: RENK.ay, nabiz: 2.4 }));
        const n = sayiYap(Math.round(q.h * k * 0.34)); n.kur(i + 1); n.view.position.set(p.x + q.w * k * 0.3, p.y - q.h * k * 0.3); n.view.scale.set(0.2);
        S.katman.efekt.addChild(n.view); rakam.push(n.view);
        S.tween(0.26, u => { if (!n.view.destroyed) n.view.scale.set(0.2 + 0.8 * u); }, S.ease.back);
        S.sfx('moon_hit', { n: i + 1, semis: i * 2 }); SO.sayac.aySay = i + 1;
        await S.wait(ara);
      }
      if (SO.my && st.mystery) SO.my.sayilan = sira.length;
      await tahta.kazanc({ hucreler: e.moons, tur: 'kume', renk: RENK.ay, izYap: () => null }, { sure: 1.0 });
      for (const h of isik) h.kapat(0.25);
      for (const v of rakam) S.tween(0.22, (u) => { if (!v.destroyed) v.alpha = 1 - u; }).then(() => v.destroy());
      await hooks.bonusStart({ kind: e.kind, spins: e.spins });
      await bonusGecis(true, e.kind);
    },
    async fsSpin(e, sonraki, hooks) {
      hooks.fsSpin({ left: e.left }); hooks.spinStart({ first: false, free: true });
      if (st.bonus === 'compound' && durum.gobek !== e.belly) await gobekAyarla(e.belly, { damga: false });
    },
    wincap(e, sonraki, hooks) { st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); S.Efekt.sarsinti(12, 0.5); },
    async fsEnd(e, sonraki, hooks) {
      if (st.gec) { S.saat.skip(false); tahta.kazancTemizle(true); spinTemizle(); if (st.son) tahta.koy(st.son.board); }
      const kart = hooks.bonusEnd({ kind: e.kind, win: e.win, total: st.toplam, skipped: st.gec, capped: st.tavan });
      await kutla(e.win / 100, kart);
      await bonusGecis(false, e.kind);
      st.bonus = null; durum.tur = null; st.gec = false; st.kartli = true;
    },
    async finalWin(e, sonraki, hooks) { const kart = hooks.final({ win: e.win }); if (st.kartli) await kart; else await kutla(e.win / 100, kart); },
  };
  function kilitliCoinler() { const out = []; for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) { const a = tahta.yapiskanAl(c, r); if (a && st && isCoin(st.tahta[c][r])) out.push(a); } return out; }

  /* oynat(round, hooks, ctx): plays one round's events in order (round.events is the engine's book) */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [];
    st = { mystery: null, toplam: 0, ilk: true, bonus: null, tavan: false, gec: false, slam: false, kartli: false, son: null, tahta: null, lives: 0, ctx: ctx || {}, i: 0, icmeli: spinBolumleri(ev) };
    durum.mesgul = true; SO.sayac.tur++; S.saat.skip(false); S.saat.slam(false);
    if (ctx && (ctx.mode === 'snack')) durum.tur = 'snack';
    try {
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i]; st.i = i;
        // a skipped bonus is NOT played faster: what is left is only added up, then the total card (shell rule)
        if (st.gec && st.bonus && e.type !== 'fsEnd') {
          if (e.type === 'drink') st.toplam += e.win; else if (e.type === 'wincap') { st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); }
          else if (e.type === 'reveal') st.son = e; else if (e.type === 'fsSpin') { hooks.fsSpin({ left: e.left }); }
          continue;
        }
        const h = OLAY[e.type]; say(e.type);
        if (h) await h(e, ev[i + 1], hooks); else console.warn('sahne-oyun: no handler for event "' + e.type + '"');
      }
    } finally {
      durum.mesgul = false; S.saat.skip(false); S.saat.slam(false); if (kutlama) kutlaBitir();
      if (pipet.uc) { pipet.uc = null; pipet.kan = 0; pipet.g.clear(); maskot.boya('straw', { goster: null }); }
      if (durum.tur === 'snack') durum.tur = null;
    }
  }

  // =====================================================================================================================
  // 5. transitions and celebrations
  // =====================================================================================================================
  // a swarm of bats crosses the screen (game clock: skip and turbo apply)
  function suru(n, yon) {
    const PIXI = PX(), Y = S.yerlesim, G = Y.gorunen, K = S.katman.efekt, isler = [];
    for (let i = 0; i < n; i++) {
      const b = new PIXI.Sprite(S.doku.al('bat')); b.anchor.set(0.5); K.addChild(b);
      const y0 = G.y + G.h * (0.1 + 0.8 * Math.random()), y1 = y0 + (Math.random() - 0.5) * G.h * 0.5, sc = 0.35 + Math.random() * 0.55, gec = Math.random() * 0.55, sure = 0.9 + Math.random() * 0.5;
      const x0 = yon > 0 ? G.x - 120 : G.x + G.w + 120, x1 = yon > 0 ? G.x + G.w + 120 : G.x - 120, faz = Math.random() * 6;
      b.scale.set(sc * (yon > 0 ? 1 : -1), sc); b.visible = false;
      isler.push(S.wait(gec).then(() => S.tween(sure, (e, u) => { if (b.destroyed) return; b.visible = true; b.position.set(x0 + (x1 - x0) * u, y0 + (y1 - y0) * e + Math.sin(u * 9 + faz) * 26); b.scale.y = sc * (0.55 + 0.45 * Math.abs(Math.sin(u * 30 + faz))); }, S.ease.lin)).then(() => b.destroy()));
    }
    return Promise.all(isler);
  }
  async function bonusGecis(ac, kind) {
    SO.sayac.gecis++;
    const isik = BONUS_ISIK[kind] || BONUS_ISIK.shift, m = blokNokta({ x: TM.x, y: TM.y });
    if (ac) {
      S.sfx('steam_hiss'); S.sfx('bonus_enter', { delay: 0.1 }); S.sfx('bat_swarm', { delay: 0.35 });
      buharPuf(true);
    } else { S.sfx('bonus_exit'); }
    const sur = suru(ac ? 26 : 12, ac ? 1 : -1);
    await S.Efekt.gecis.iris({ x: m.x, y: m.y, renk: ac ? 0x0a0f18 : 0x0b2a2a, sure: 0.45, acSure: 0.55, orta: () => {
      durum.bonus = ac; tahta.kazancTemizle(true); spinTemizle();
      if (!ac) { gobekAyarla(1, { hemen: true, damga: false }); etiket.n.kur(1); durum.gobek = 1; }
      arka.koni.forEach(k => { k.tint = ac ? isik.koni : 0xe8fffb; });
      arka.cerTint = ac && kind === 'blood' ? 0xffb0b8 : ac && kind === 'compound' ? 0xfff0c8 : ac ? 0xd8e6ff : 0xffffff;
      if (root.Ses && root.Ses.muzik) root.Ses.muzik(ac ? (kind === 'blood' ? 'gizli' : 'bonus') : 'base');
      maskot.tepki(ac ? 'bonus' : 'react_small');
    } });
    if (ac) S.Efekt.gecis.renk(isik.renk, { guc: isik.guc, vinyet: isik.vin, sure: 0.5 }); else S.Efekt.renkKatmani().sifirla(0.5);
    if (!ac) { for (const l of lambalar) l.acik.alpha = 0; }
    await sur;
  }
  /* kutla(x, kart): while the shell's card is open the bat swings from one foot with a belly about to burst,
     coins rain into it, rays turn behind the board */
  async function kutla(x, kart) {
    if (!(x >= SO.esikler.big) || st.gec) { await kart; return; }
    SO.sayac.kutlama++;
    const m = blokNokta({ x: TM.x, y: TM.y }), k = blok.scale.x;
    maskot.tepki('react_big'); S.sfx('wings_flap');
    const eski = durum.gobekOlcek;
    gobekBoya(Math.min(1.5, gobekBoy(durum.gobek) + 0.2)); maskot.oyna('belly_jiggle', { ek: true });
    let dur = false;
    const salla = (async () => { let t = 0; while (!dur) { await S.tween(1.1, (e, u) => { if (dur) return; batKap.rotation = (6 * Math.PI / 180) * Math.sin(u * Math.PI * 2) * (t ? 0.7 : 1); }, S.ease.lin); t++; } batKap.rotation = 0; })();
    kutlama = { isin: S.Efekt.isinlar(m.x, m.y, { yaricap: 560 * k, renk: RENK.altin, alfa: 0.45, katman: S.katman.sahne }), dur: () => { dur = true; } };
    kutlama.cesme = S.Efekt.kazancYagmuru(x, { sure: 30, doku: kucukPara() });
    S.Efekt.sarsinti(x >= SO.esikler.epic ? 10 : 5, 0.4);
    try { await kart; } finally { kutlaBitir(); gobekBoya(eski); await salla; }
  }
  // the painted blood coin at rain size (the texture is a whole cell; the rain wants a small coin)
  let kucukParaT = null;
  function kucukPara() {
    if (kucukParaT) return kucukParaT;
    const PIXI = PX(), sp = new PIXI.Sprite(S.doku.al('coin_body')); sp.scale.set(0.24);
    try { kucukParaT = S.app.renderer.generateTexture({ target: sp, resolution: 2 }); } catch (e) { kucukParaT = S.doku.al('coin_body'); }
    return kucukParaT;
  }
  function kutlaBitir() { const k = kutlama; kutlama = null; if (!k) return; if (k.dur) k.dur(); if (k.cesme && k.cesme.durdur) k.cesme.durdur(); if (k.isin) k.isin.kapat(0.4); }

  // ---- what the shell tells the stage ----
  function slam() { if (!st || st.slam) return; st.slam = true; tahta.slam(); S.saat.slam(true); }
  function skip() { if (!st || !st.bonus) return; st.gec = true; tahta.slam(); S.saat.skip(true); }
  function hiz(carpan, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; tahta.turbo = durum.turbo > 0 || durum.hizli; S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 1.8 : durum.turbo === 1 ? 1.3 : 1)); }
  function bosta(d) { if (maskot && d === 'bosta' && maskot.durum !== 'idle' && !durum.mesgul) maskot.birak(); }

  // sound filter: one landing sound per reel (the most telling symbol), the board's own 'win' swallowed (the drink pays)
  const INIS_ONCELIK = { land_moon: 4, land_coin: 3, land_goblet: 2, land_blank: 1 };
  let inisBekleyen = null, ayInis = 0;
  function sesSuz(ad, op) {
    const Ses = root.Ses; if (!Ses) return null;
    if (ad === 'win' || ad === 'drop_land' || ad === 'drop_out' || ad === 'pop' || ad === 'transform') return null;
    if (ad === 'spin_start') ayInis = 0;
    if (INIS_ONCELIK[ad]) {
      if (!inisBekleyen) { inisBekleyen = { ad, op }; setTimeout(() => { const b = inisBekleyen; inisBekleyen = null; if (!b) return; if (b.ad === 'land_moon') { ayInis++; b.op = Object.assign({}, b.op, { semis: (ayInis - 1) * 2 }); } Ses.cal(b.ad, b.op); }, 0); }
      else if (INIS_ONCELIK[ad] > INIS_ONCELIK[inisBekleyen.ad]) inisBekleyen = { ad, op };
      return null;
    }
    return Ses.cal(ad, op);
  }

  Object.assign(SO, { yukle, yerlestir, oynat, slam, skip, hiz, bosta, kutu, sesSuz, degerTazele, OLAY, SEMBOLLER, kutlamaKademe: () => {} });
  Object.defineProperties(SO, { tahta: { get: () => tahta }, maskot: { get: () => maskot }, durum: { get: () => durum }, blok: { get: () => blok }, arka: { get: () => arka } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
