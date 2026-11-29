/* sahne-oyun.js — Mimic Overbite (AW21): the stage, built on the shared stage core (game/sahne/, a copy of kits/sahne).
   The board IS the mouth of a purple treasure-chest monster: the lid is its upper jaw with seven teeth (one per column, the
   column's multiplier), the eyes look out through the lid, the chained tongue lives behind the front teeth, the base beam
   with its lower teeth and lock is the lower jaw. The chest is one kukla puppet (game/assets/maskot.json) and the board, the
   mouth floor and the body are put between its parts (Kukla.araya), so the board lives INSIDE the mascot.
     1. SahneOyun.yukle()      Sahne.kur + textures + clip definitions + background + chest + board + teeth
     2. SahneOyun.yerlestir()  fits the scene into the free area the shell reports (16:9: chest centred, logo top left;
                               9:16: logo on top, chest under it, standing over the bar)
     3. SahneOyun.oynat()      the event player: one handler per engine event (math/OLAYLAR.md), in the book's order
     4. transitions and celebrations: each bonus its own light and emblem, Open Wide stretches the jaw, big wins
   The stage never touches the bar, the balance or a card: it calls the hooks the shell hands to playRound (ui-core API.md §3).
   It never formats money: SahneOyun.para is set by oyun.js (the shell's formatter, every decimal the RGS pays). */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const PX = () => root.PIXI, E = () => root.Motor;
  const SEMBOLLER = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1', 'W', 'S'];
  const DOLGU = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1'];     // the rushing strip never shows a padlock or a Wild
  const C = 76, COLS = 7, GT = -3 * C, LIDB = GT - 29, WALL = 36, BASE_H = 21;       // chest-local design px (origin: board centre)
  const LID_TOP = LIDB - 100, KUTU = { w: 1280, h: 603, ust: -10 };                   // 16:9: frame 0..596 + 7 px to the bar
  const IZ = { L1: 0x2fe0d0, L2: 0xb8e02a, L3: 0xff3fa8, L4: 0xff6a2a, L5: 0xffc52a, H4: 0xff3048, H3: 0x2fd36b, H2: 0x4a7dff, H1: 0xdff4ff, W: 0xffd24a, S: 0x2ef0d8 };
  const BONUS = {   // each bonus: its own light, emblem and music
    feed: { renk: 0xff5a8a, perde: 0x3a0e2a, ton: [0x8a2050, 0.22, 0.42], amblem: 'bonus/feeding', muzik: 'bonus' },
    gold: { renk: 0xffc83a, perde: 0x3a2806, ton: [0x8a6010, 0.24, 0.42], amblem: 'bonus/fillings', muzik: 'bonus' },
    open: { renk: 0x6ae0ff, perde: 0x0a1c3a, ton: [0x203a8a, 0.28, 0.5], amblem: 'bonus/openwide', muzik: 'hidden' },
  };
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));
  const OLAY_SES = {   // engine event -> the sounds its handler plays (checked against the manifests by tools/checks.js kurulum)
    mystery: ['chest_chuckle', 'chest_growl'], crown: ['crown_drop', 'tooth_gold'],
    reveal: ['drop_out', 'drop_in', 'lock_land_1', 'lock_land_2', 'lock_land_3', 'anticipation', 'fs_spin'],
    clusterWin: ['cluster_win', 'sum_flow', 'sum_stamp', 'count_tick', 'win_small', 'win_mid', 'win_big', 'sym_low', 'sym_goblet', 'sym_potion', 'sym_gem', 'sym_skull', 'sym_wild'],
    bite: ['bite_lift', 'bite_chomp', 'tooth_up', 'tooth_gold', 'crown_drop', 'tongue_lick'], tumble: ['pop', 'tumble_fall'],
    fsTrigger: ['bonus_trigger', 'sym_lock', 'bonus_intro', 'music:bonus', 'music:hidden'], jawOpen: ['jaw_open'], retrigger: ['retrigger'],
    fsEnd: ['bonus_outro', 'music:base'], wincap: ['max_win'], finalWin: ['bigwin_big', 'bigwin_mega', 'bigwin_epic', 'count_loop', 'count_end', 'chest_burp'],
    bosta: ['ambience', 'chain_creak', 'chest_gulp'],
  };

  const SO = { hazir: false, para: v => String(v), esikler: { big: 20, mega: 50, epic: 200 }, OLAY_SES, C, GT, LIDB,
    sayac: { tur: 0, olay: {}, kutlama: 0, gecis: 0, isirik: 0, dis: 0, akis: 0, cene: 0, yalama: 0, zincir: 0, kilit: [] }, sesGunluk: {} };
  let Y = null, tahta = null, mimik = null, sandik = null, govde = null, cene = null, zemin = null, tahtaKap = null, logo = null, bolge = null;
  let rakam = null, arka = null, disler = [], kilit = null, durum = { bonus: null, turbo: 0, hizli: false, mesgul: false, satir: 6, port: false, k: 1, muzik: 'base' };
  let st = null, kutlama = null;
  const disDeger = [1, 1, 1, 1, 1, 1, 1];
  const turboMu = () => durum.turbo > 0 || durum.hizli;
  const T = s => (turboMu() ? s * 0.5 : s);                                // presentation time under turbo
  const ef = (kap, x, y) => S.katman.efekt.toLocal(kap.toGlobal({ x, y }));
  const hucreEf = (c, r) => tahta.cellIn(c, r, S.katman.efekt);
  const disEf = c => ef(disler[c].kap, 0, disler[c].sayiY);                // the painted number of a tooth, effect layer
  const agizEf = () => ef(sandik, 0, LIDB + 40);
  const tahtaMerkez = () => ef(sandik, 0, GT + durum.satir * C / 2);

  // =====================================================================================================================
  // 1. loading and building
  // =====================================================================================================================
  const DOSYALAR = ['bg/plate_land', 'bg/plate_port', 'bg/chain1', 'bg/chain2', 'bg/coins1', 'bg/coins2', 'logo/logo',
    'fx/beam', 'fx/bubble', 'fx/coin', 'fx/drop_wine', 'fx/dust', 'fx/glint', 'fx/glow_gold', 'fx/glow_teal',
    'chest/lid', 'chest/eye', 'chest/eyelid', 'chest/pupil', 'chest/hinge', 'chest/lock', 'chest/lock_glow', 'chest/crown',
    'chest/tongue_A', 'chest/tongue_B', 'chest/tongue_C', 'chest/teeth_low', 'chest/wall', 'chest/cap', 'chest/beam', 'chest/floor',
    'bonus/feeding', 'bonus/fillings', 'bonus/openwide', 'bonus/crown', 'bonus/mystery',
    'sym/10', 'sym/J', 'sym/Q', 'sym/K', 'sym/A', 'sym/goblet', 'sym/gem', 'sym/potion_body', 'sym/potion_cork', 'sym/skull_head', 'sym/skull_jaw',
    'sym/wild_base', 'sym/wild_top', 'sym/bonus_body', 'sym/bonus_shackle']
    .concat([1, 2, 3, 4, 5, 6, 7].map(i => 'chest/tooth' + i), [1, 2, 3, 4, 5, 6, 7].map(i => 'chest/tooth' + i + '_gold'));

  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: 0x0d0a16 });
    S.saat.setSpeed(HIZ);
    ilerleme(0.1);
    SO.dokular = await S.doku.yukle({ taban: 'assets/', dosyalar: DOSYALAR, atlaslar: [] });
    ilerleme(0.55);
    const oku = async yol => { const r = await fetch(yol); if (!r.ok) throw new Error('not found: ' + yol); return r.json(); };
    const [mt, ...defs] = await Promise.all(['assets/maskot.json'].concat(SEMBOLLER.map(id => 'assets/semboller/' + id + '.json')).map(oku));
    SEMBOLLER.forEach((id, i) => S.Sembol.tanimla(id, defs[i]));
    SO.maskotTanim = mt;
    rakam = await rakamAtlasi(o.ui || 'ui/');
    S.Efekt.dokuKoy('para', S.doku.al('fx/coin'));
    ilerleme(0.75);
    arkaKur(); sandikKur(mt); tahtaKur(6); hayatKur();
    S.dinle('fit', diz); diz();
    S.test.kaydet('oyun', () => ({ bonus: durum.bonus, turbo: durum.turbo, mesgul: durum.mesgul, sayac: SO.sayac, maskot: mimik ? mimik.durum : null,
      disler: disDeger.slice(), satir: durum.satir, kutlama: !!kutlama, kutu: kutu(), muzik: durum.muzik }));
    ilerleme(1); SO.hazir = true;
  }

  // the kit's painted numerals (ui/gorunum/boya/rakam.webp): digits, ×, $, €, G, C, S, comma and point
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

  // ---- background: the vault plate (cover, slow drift), the moonbeam breathing, two chains swaying, gold piles in the corners
  function arkaKur() {
    const P = PX(), K = S.katman.arka, Ef = S.Efekt;
    arka = { kap: new P.Container(), bg: new P.Sprite(S.doku.al('bg/plate_land')) };
    arka.bg.anchor.set(0.5); K.addChild(arka.kap); arka.kap.addChild(arka.bg);
    arka.isik = spr('fx/beam', 300, { ax: 0.5, ay: 0 }); arka.isik.blendMode = 'add'; arka.isik.alpha = 0.3; arka.isik.rotation = 0.42; arka.kap.addChild(arka.isik);
    // the floor band: the lower part of the vault (the bar's strip and the floor under the chest) is calm dark stone, so the
    // bottom never reads as a pale band when a card dims the stage (v0.2.0, the owner: "altlar beyaz")
    // It lives in arka.on, which hayatKur puts on top of the background layer (over the fog strips), with the gold piles on it.
    arka.on = new P.Container(); arka.on.label = 'arkaOn';
    arka.zemin = new P.Sprite(zeminDoku()); arka.zemin.label = 'zeminKoyu'; arka.zemin.tint = ZEMIN.renk;
    arka.zeminAlt = new P.Sprite(P.Texture.WHITE); arka.zeminAlt.label = 'zeminKoyuAlt'; arka.zeminAlt.tint = ZEMIN.renk; arka.zeminAlt.alpha = ZEMIN.alfa;
    arka.on.addChild(arka.zemin, arka.zeminAlt);
    arka.zincir = ['bg/chain1', 'bg/chain2'].map((k, i) => zincirKur(k, i));
    arka.kap.addChild(...arka.zincir.map(z => z.view));
    arka.altin = ['bg/coins1', 'bg/coins2'].map(k => { const a = spr(k, 0, { ax: 0.5, ay: 1 }); arka.on.addChild(a); return a; });
    S.every((dt, t) => {
      if (arka.k === undefined) return; const s = t / 1000;
      arka.bg.position.set(arka.cx + 16 * Math.sin(s / 2.1) + 5 * Math.sin(s / 0.93), arka.cy + 8 * Math.sin(s / 2.7 + 1)); arka.bg.scale.set(arka.k * (1.05 + 0.012 * Math.sin(s / 1.7)));   // the vault drifts slowly (a breathing camera), never stands still
      arka.isik.alpha = 0.22 + 0.1 * (0.5 + 0.5 * Math.sin(s / 4.3)) + 0.04 * Math.sin(s / 1.9);
    });
    S.every(dt => { for (const z of arka.zincir) zincirAdim(z, dt); }, { ambient: true });      // ambient clock: turbo never hurries the chains
  }

  // ---- the floor band: a vertical ramp (transparent at the top, calm dark stone from the chest's foot down), tinted
  // v0.2.1: since ui-core 0.2.5 the kit dims the bar strip under a card too; the band stays as the scene's calm stone floor (part of the v0.2.0 look)
  const ZEMIN = { renk: 0x17111d, alfa: 0.68 };
  function zeminDoku() {
    const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    for (let i = 0; i <= 16; i++) { const u = i / 16, e = u * u * (3 - 2 * u); gr.addColorStop(u, 'rgba(255,255,255,' + (e * ZEMIN.alfa).toFixed(3) + ')'); }
    g.fillStyle = gr; g.fillRect(0, 0, 4, 256); return PX().Texture.from(c);
  }

  /* ---- the hanging chains (v0.2.0): a jointed pendulum. The top link hangs from a fixed point off the top of the screen;
     the chain is cut into links that are nested (each one hangs from the foot of the one above), so nothing can come apart.
     The top swings slowly as a pendulum (period ZINCIR.periyot, +-ZINCIR.genlik deg at the foot); every lower link follows the
     one above it through a damped spring, a little late (follow-through: the chain bends, it never turns as one rigid bar).
     A bite or a big win kicks the pendulum (zincirSars): the swing grows for a moment and dies away with the damping. */
  const ZINCIR = { parca: 6, ust: 0.85, periyot: [3.3, 3.8], genlik: [4.2, 4.8], faz: [0, 2.1], yay: 70, sonum: 7, sarsSonum: 0.25, ort: 3 };
  function zincirKur(key, i) {
    const P = PX(), tex = S.doku.al(key), n = ZINCIR.parca, H = tex.frame.height, W = tex.frame.width, ort = ZINCIR.ort;
    const view = new P.Container(); view.label = 'zincir' + i;
    const z = { view, parcalar: [], i, T: ZINCIR.periyot[i], A: ZINCIR.genlik[i] * Math.PI / 180, faz: ZINCIR.faz[i], t: 0, x: 0, v: 0, aci: [], hiz: [] };
    let ust = view;
    for (let k = 0; k < n; k++) {
      const y0 = Math.round(H * k / n), y1 = k === n - 1 ? H : Math.min(H, Math.round(H * (k + 1) / n) + ort);
      const t = new P.Texture({ source: tex.source, frame: new P.Rectangle(tex.frame.x, tex.frame.y + y0, W, y1 - y0) });
      const kap = new P.Container(), sp = new P.Sprite(t); sp.anchor.set(0.5, 0); kap.addChild(sp);
      kap.position.set(0, k ? Math.round(H * k / n) - Math.round(H * (k - 1) / n) : 0);      // hangs from the foot of the link above
      ust.addChild(kap); ust = kap; z.parcalar.push(kap); z.aci.push(0); z.hiz.push(0);
    }
    z.boy = H; z.w = W; return z;
  }
  // one clock step (ms, game clock): the pendulum of the top, the kick oscillator, the links' follow-through
  function zincirAdim(z, dt) {
    const h = 1 / 240, w = 2 * Math.PI / z.T; let kalan = Math.min(0.1, dt / 1000);
    while (kalan > 1e-6) {
      const d = Math.min(h, kalan); kalan -= d; z.t += d;
      // the kick: a damped oscillator at the pendulum's own frequency, added to the steady swing
      z.v += (-w * w * z.x - 2 * ZINCIR.sarsSonum * w * z.v) * d; z.x += z.v * d;
      const tepe = z.A * ZINCIR.ust * Math.sin(w * z.t + z.faz) + z.x;
      // absolute angle of each link: the top one is the pendulum, every lower one is pulled toward the one above
      let onceki = tepe;
      for (let k = 0; k < z.aci.length; k++) {
        if (k === 0) { z.aci[0] = tepe; onceki = tepe; continue; }
        const a = -ZINCIR.yay * (z.aci[k] - onceki) - ZINCIR.sonum * z.hiz[k];
        z.hiz[k] += a * d; z.aci[k] += z.hiz[k] * d; onceki = z.aci[k];
      }
    }
    // a nested link turns by its angle relative to the link above it
    for (let k = 0; k < z.parcalar.length; k++) z.parcalar[k].rotation = z.aci[k] - (k ? z.aci[k - 1] : 0);
  }
  // a bite / a big win shakes the vault: both chains get a push (guc: 1 = a bite)
  function zincirSars(guc) {
    if (!arka || !arka.zincir) return; SO.sayac.zincir++;
    arka.zincir.forEach((z, i) => { z.v += (0.06 + 0.015 * i) * (guc || 1) * (Math.cos(2 * Math.PI / z.T * z.t + z.faz) >= 0 ? 1 : -1); });   // along the swing: it grows, never stalls
  }
  SO.zincir = () => (arka && arka.zincir ? arka.zincir.map(z => ({ aci: z.aci.map(a => +(a * 180 / Math.PI).toFixed(3)), uc: +(z.aci[z.aci.length - 1] * 180 / Math.PI).toFixed(3), tepe: (() => { const b = z.view.getGlobalPosition(); return [+b.x.toFixed(2), +b.y.toFixed(2)]; })() })) : null);
  function arkaCiz() {
    const g = Y.gorunen, port = durum.port, bg = arka.bg;
    bg.texture = S.doku.al(port ? 'bg/plate_port' : 'bg/plate_land');
    arka.k = Math.max(g.w / bg.texture.width, g.h / bg.texture.height); arka.cx = g.x + g.w / 2; arka.cy = g.y + g.h / 2;
    bg.position.set(arka.cx, arka.cy); bg.scale.set(arka.k * 1.04);
    const f = SO.serbest, s = durum.k;
    // the moonbeam falls from the top right window across the room (behind the chest)
    arka.isik.position.set(g.x + g.w * (port ? 0.86 : 0.83), g.y - 20); arka.isik.scale.set((port ? 1.4 : 1.15) * Math.max(0.6, s));
    arka.zincir[0].view.position.set(port ? g.x + 40 : f.x + f.w * 0.085, g.y - 30); arka.zincir[1].view.position.set(port ? g.x + g.w - 40 : f.x + f.w * 0.915, g.y - 30);
    for (const z of arka.zincir) z.view.scale.set((port ? 0.9 : 1) * 40 / z.w * 1.6 * Math.max(0.7, s));
    // the floor band: from a little above the chest's foot (transparent) to the bottom of the screen (dark stone)
    const ayak = sandik ? sandik.y + (GT + durum.satir * C + BASE_H) * sandik.scale.y : g.y + g.h * 0.8, bk = SO.barKutu;
    const z0 = Math.min(ayak - 70 * s, bk ? bk.y0 - 90 * s : ayak), z1 = bk ? Math.max(ayak + 4 * s, bk.y0 + 6 * s) : ayak + 40 * s;
    arka.zemin.position.set(g.x - 4, z0); arka.zemin.width = g.w + 8; arka.zemin.height = Math.max(8, z1 - z0);
    arka.zemin.dolu = { y0: z0, y1: z1 };
    const altY = z0 + arka.zemin.height - 0.5; arka.zeminAlt.position.set(g.x - 4, altY); arka.zeminAlt.width = g.w + 8; arka.zeminAlt.height = Math.max(0, g.y + g.h + 8 - altY);
    // gold piles: 16:9 only, in the corners beside the bar (they never reach it: x < bar left - 6, x > bar right + 6)
    const bar = SO.barKutu;
    arka.altin.forEach((a, i) => {
      a.visible = !port && !!bar; if (!a.visible) return;
      const w = Math.min(230 * s, (i ? g.x + g.w - bar.x1 : bar.x0 - g.x) - 10); a.scale.set(Math.max(0.05, w) / a.texture.width);
      a.position.set(i ? g.x + g.w - w / 2 : g.x + w / 2, g.y + g.h + 4);
    });
  }
  // ambient life: dust motes in the beam, now and then a glint on the gold piles or a chain creak (calm, no particle fog)
  function hayatKur() {
    const Ef = S.Efekt, K = S.katman.arka;
    SO.hayat = {
      sis: [Ef.ortam.sis({ y: 470, yukseklik: 300, hiz: 16, alfa: 0.16, renk: 0xb9c6f0, kat: 2, katman: K }), Ef.ortam.sis({ y: 120, yukseklik: 240, hiz: -11, alfa: 0.12, renk: 0xc8d4ff, kat: 1, katman: K })],
      // two torches on the vault walls (warm flicker on the stone) and their glow on the chest's sides (front light, faint)
      mesale: [Ef.ortam.titrekIsik(-999, -999, { yaricap: 340, renk: 0xff9a4a, guc: 0.42, katman: K }), Ef.ortam.titrekIsik(-999, -999, { yaricap: 340, renk: 0xff9a4a, guc: 0.42, hiz: 0.9, katman: K })],
      yan: [Ef.ortam.titrekIsik(-999, -999, { yaricap: 210, renk: 0xffa860, guc: 0.16, katman: S.katman.on }), Ef.ortam.titrekIsik(-999, -999, { yaricap: 210, renk: 0xffa860, guc: 0.16, hiz: 1.1, katman: S.katman.on })],
      tozYan: [Ef.yayici('toz', { x: -999, y: -999, oran: 0.9, alan: [260, 520], renk: [0xdfe8ff, 0xffe0b0], olcek: [0.05, 0.1], hiz: [4, 10], yon: -90, yayilim: 60, omur: [4, 7], katman: K }),
        Ef.yayici('toz', { x: -999, y: -999, oran: 0.9, alan: [260, 520], renk: [0xdfe8ff, 0xffe0b0], olcek: [0.05, 0.1], hiz: [4, 10], yon: -90, yayilim: 60, omur: [4, 7], katman: K })],
      toz: Ef.yayici('toz', { x: -999, y: -999, oran: 1.6, alan: [260, 420], renk: [0xdfe8ff, 0xbfd0ff], olcek: [0.06, 0.12], hiz: [3, 9], yon: 70, yayilim: 40, omur: [4, 7], katman: K }),
      yasam: Ef.ortam.yasam({ aralik: [2.2, 4.5], ilk: 1.5, olaylar: [
        { agirlik: 3, yap: () => { const a = arka.altin[Math.random() < 0.5 ? 0 : 1]; if (!a.visible) return; const b = a.getBounds(), p = K.toLocal({ x: b.x + b.width * (0.2 + 0.6 * Math.random()), y: b.y + b.height * (0.3 + 0.4 * Math.random()) });
          Ef.patlat('isilti', p.x, p.y, { adet: 2, renk: [0xffffff, 0xffe08a], olcek: [0.25, 0.4], katman: K, ambient: true }); } },
        { agirlik: 1, yap: () => { if (!durum.mesgul) sesCal('chain_creak', { vol: 0.6 }); } },
        { agirlik: 2, yap: () => { if (!durum.mesgul && !durum.bonus && disDeger.every(v => v === 1)) disParilti(Math.floor(Math.random() * COLS), 0.5); } },
        { agirlik: 2, yap: () => logoParilti() }] }),
    };
    K.addChild(arka.on);      // the floor band and the gold piles over the fog strips
  }

  // a soft light band runs over the logo now and then (ambient clock)
  function logoParilti() {
    if (!logo || !logo.visible) return; const b = logo.getBounds(), p = S.katman.on.toLocal({ x: b.x, y: b.y }), k = S.katman.on.worldTransform.a || 1;
    S.Efekt.tarama({ x: p.x, y: p.y, w: b.width / k, h: b.height / k }, { renk: 0xfff0c0, sure: 0.9, aci: 24, alfa: 0.5, katman: S.katman.on, maske: logo });
  }

  // ---- the chest: the puppet + floor, board, body and lower jaw between its parts; seven teeth on the lid's slots
  function sandikKur(tanim) {
    const P = PX();
    sandik = new P.Container(); sandik.label = 'sandik'; S.katman.sahne.addChild(sandik);
    mimik = S.Kukla.olustur(tanim, { tohum: 21 }); mimik.boyut(700, 720); mimik.on('fx', e => fx(e, mimik)); sandik.addChild(mimik.view);
    zemin = new P.Sprite(S.doku.al('chest/floor')); zemin.label = 'zemin'; mimik.araya(zemin, -10, { uzay: 'tanim' });
    // the tongue lives above the mouth (behind the lid) and slides down out of it: each link is clipped to the mouth, so it
    // never shows over the background and never pops in (masks follow the row count, cerceveCiz)
    SO.dilMaske = ['tongueA', 'tongueB', 'tongueC'].map(n => { const m = new P.Graphics(); m.label = 'dilMaske'; mimik.view.children[0].addChild(m); const d = mimik.parca(n); if (d) d.mask = m; return m; });
    tahtaKap = new P.Container(); tahtaKap.label = 'tahtaKap'; mimik.araya(tahtaKap, 0, { uzay: 'tanim' });
    govde = new P.Container(); govde.label = 'govde'; mimik.araya(govde, 4, { uzay: 'tanim' });
    // the body: two walls cut to height (the long painted plank), copper caps on top, the beam (lower jaw) with teeth and lock
    const duvarTex = S.doku.al('chest/wall');
    govde.duvar = [0, 1].map(i => { const d = new P.Sprite(duvarTex); d.label = 'duvar' + i; if (i) d.scale.x = -1; govde.addChild(d); return d; });
    govde.kapak = [0, 1].map(i => { const k = spr('chest/cap', 0, { ax: 0, ay: 0 }); k.scale.set((i ? -1 : 1) / 1.5, 1 / 1.5); govde.addChild(k); return k; });
    for (const k of govde.kapak) { const w = 54, sc = w / k.texture.width; k.scale.set(Math.sign(k.scale.x) * sc, sc); }
    cene = new P.Container(); cene.label = 'cene'; govde.addChild(cene);
    const kiris = spr('chest/beam', 620, { ax: 0.5, ay: 1 }); kiris.scale.y = BASE_H / kiris.texture.height * 1.0; cene.addChild(kiris);
    const dl = spr('chest/teeth_low', 0, { ax: 1, ay: 1 }), dr = spr('chest/teeth_low', 0, { ax: 1, ay: 1 });
    for (const [d, sx] of [[dl, 1], [dr, -1]]) { d.scale.set(sx * 246 / d.texture.width, 22 / d.texture.height); cene.addChild(d); }
    dl.position.set(-20, -BASE_H + 9); dr.position.set(20, -BASE_H + 9);
    kilit = { kap: new P.Container() }; kilit.govde = spr('chest/lock', 34); kilit.isik = spr('chest/lock_glow', 34); kilit.isik.blendMode = 'add'; kilit.isik.alpha = 0;
    kilit.hale = spr('fx/glow_teal', 110); kilit.hale.blendMode = 'add'; kilit.hale.alpha = 0;
    kilit.kap.addChild(kilit.hale, kilit.govde, kilit.isik); kilit.kap.position.set(0, -BASE_H / 2 - 2); cene.addChild(kilit.kap);
    kilit.hedef = 0; kilit.a = 0;
    S.every(dt => { const k = kilit; k.a += (k.hedef - k.a) * Math.min(1, dt / 160); const n = 0.75 + 0.25 * Math.sin(S.saat.ambient / 140); k.isik.alpha = k.a * n; k.hale.alpha = k.a * 0.7 * n; }, { ambient: true });
    // the teeth: ivory and gold copies of the same painting (the gold one is wiped in from the root down), the number, the crown
    for (let c = 0; c < COLS; c++) {
      const kap = new P.Container(); kap.label = 'dis' + c;
      const fil = spr('chest/tooth' + (c + 1), 0, { ax: 0.5, ay: 0 }), altin = spr('chest/tooth' + (c + 1) + '_gold', 0, { ax: 0.5, ay: 0 });
      for (const s of [fil, altin]) s.scale.set(1 / 1.5);
      const h = fil.texture.height / 1.5, maske = new P.Graphics(); altin.mask = maske; kap.addChild(fil, altin, maske);
      const parilti = spr('fx/glint', 70); parilti.blendMode = 'add'; parilti.alpha = 0; kap.addChild(parilti);
      const sy = 54, n = disRakam(); n.view.position.set(0, sy); kap.addChild(n.view);
      parilti.position.set(0, sy);
      const tac = spr('chest/crown', 46, { ax: 0.5, ay: 1 }); tac.visible = false;
      const tacKap = new P.Container(); tacKap.addChild(tac);
      mimik.tak('tooth' + c, kap);
      const d = { c, kap, fil, altin, maske, h, sayi: n, sayiY: sy, parilti, tac, tacKap, altinK: 0, olcek: 1 };
      disler.push(d); disMaske(d, 0); n.kur(1);
    }
    // crowns ride on the lid in front of it (they sit on the tooth's root, over the lid's copper band)
    const tacKatman = new P.Container(); tacKatman.label = 'taclar'; mimik.araya(tacKatman, 14, { uzay: 'tanim' });
    for (const d of disler) { d.tacKap.position.set((d.c - 3) * C, 4); tacKatman.addChild(d.tacKap); }
    SO.tacKatman = tacKatman;
    const mtx = new P.Matrix(); S.every(() => { const m = mimik.donusum('lid'); if (m) { mtx.set(m.a, m.b, m.c, m.d, m.tx, m.ty); tacKatman.setFromMatrix(mtx); } }, { ambient: false });
    cerceveCiz(6);
  }
  /* a tooth's multiplier (v0.2.0, the owner: "x'ler bi karanlık"): the kit's painted gold numerals untinted, wrapped in a thick
     dark outline (eight dark copies around it) and a drop shadow, as large as the visible tooth allows; a long value ("x500")
     is scaled down to the tooth's width. Same API as a number view (kur, say, metin). */
  const DIS_RAKAM = { yuk: 29, gen: 50, kontur: 2.6, renk: 0x140605, golge: [1.8, 2.6, 0.6] };
  function disRakam() {
    const P = PX(), view = new P.Container(), bicim = v => 'x' + Math.round(v);
    const yap = () => sayi(DIS_RAKAM.yuk, { bicim, aralik: -0.12 });
    const golge = yap(); golge.view.tint = 0x000000; golge.view.alpha = DIS_RAKAM.golge[2]; golge.view.position.set(DIS_RAKAM.golge[0], DIS_RAKAM.golge[1]);
    const kontur = [];
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, k = yap(); k.view.tint = DIS_RAKAM.renk; k.view.position.set(Math.cos(a) * DIS_RAKAM.kontur, Math.sin(a) * DIS_RAKAM.kontur); kontur.push(k); }
    const on = yap(), hepsi = [golge, ...kontur, on];
    for (const k of hepsi) view.addChild(k.view);
    const olc = yap();                                                         // measures a text, never shown
    const genislik = v => { olc.kur(v); return olc.genislik || 1; };
    const sigdir = (...vs) => { const w = Math.max(...vs.map(genislik)); view.scale.set(Math.min(1, DIS_RAKAM.gen / w)); };
    const r = { view, get metin() { return on.metin; }, get deger() { return on.deger; }, get olcek() { return view.scale.x; },
      kur(v) { sigdir(v); for (const k of hepsi) k.kur(v); return r; },
      say(a, b, q) { sigdir(a, b); const q2 = Object.assign({}, q || {}); delete q2.ses; return Promise.all(hepsi.map(k => k.say(a, b, k === on ? q : q2))).then(() => sigdir(b)); } };
    return r;
  }
  // the gold copy shows from the root down to k (0..1) of the tooth's height
  function disMaske(d, k) { d.altinK = k; d.maske.clear(); if (k > 0) d.maske.rect(-60, -2, 120, d.h * k + 2).fill(0xffffff); d.altin.visible = k > 0; }
  // the body for n rows: floor, walls, beam (lower jaw) at the board's foot
  function cerceveCiz(n) {
    const GB = GT + n * C, ust = LIDB - 18, P = PX();
    zemin.position.set(-266, ust); zemin.width = 532; zemin.height = GB - ust;
    for (const m of SO.dilMaske || []) m.clear().rect(-266, LIDB - 12, 532, GB - LIDB + 12).fill(0xffffff);
    const tex = S.doku.al('chest/wall'), boy = Math.min(tex.height / 1.5, GB + BASE_H - 8 - ust);
    govde.duvar.forEach((d, i) => {
      d.texture = new P.Texture({ source: tex.source, frame: new P.Rectangle(tex.frame.x, tex.frame.y, tex.frame.width, Math.round(boy * 1.5)) });
      d.scale.set((i ? -1 : 1) * WALL / d.texture.width, WALL / d.texture.width); d.position.set(i ? 266 + WALL : -266 - WALL, ust);
    });
    govde.kapak.forEach((k, i) => k.position.set(i ? 266 + WALL + 2 : -266 - WALL - 2, ust - 14));
    cene.position.set(0, GB + BASE_H);
  }

  // ---- the board: Sahne.Tahta with the real symbol actors, 7 columns of 76 px, no gap (the mouth floor is the backing)
  function tahtaKur(n, board) {
    if (tahta) { tahta.view.parent && tahta.view.parent.removeChild(tahta.view); tahta.yokEt ? tahta.yokEt() : tahta.view.destroy({ children: true }); }
    tahta = S.Tahta.olustur({ cols: COLS, rows: n, cell: [C, C], gap: 0, mod: 'makara', dolgu: DOLGU,
      sembolYap: id => { const a = S.Sembol.olustur(id); if (a.on) a.on('fx', e => fx(e, a)); return a; },
      etiketYap: (metin, k) => sayi(Math.round(k.ch * 0.36)).kur(metin).view, vurguRenk: 0x2ef0d8, karartRenk: 0x2a2236 });
    tahta.view.position.set(0, GT + n * C / 2); tahtaKap.addChild(tahta.view);
    tahta.koy(board || ilkTahta(n));
    tahta.dinle('makaraDurdu', m => kilitSay(m.c));
    tahta.dinle('beklenti', b => {
      if (!mimik) return;
      if (b.acik) { mimik.tepki('anticipate'); kilit.hedef = 1; const p = tahta.cellCenter(b.c, Math.floor(n / 2)); mimik.bak(p.x, GT + n * C / 2 + p.y); }
      else { mimik.birak(); mimik.bak(null); }
    });
    durum.satir = n;
  }
  const ilkTahta = n => [['L5', 'H4', 'L2', 'H2', 'L1', 'H3', 'L4', 'L3'], ['H1', 'L3', 'W', 'L2', 'H3', 'L5', 'H4', 'L1'], ['L2', 'H3', 'L5', 'H4', 'L4', 'S', 'L2', 'H2'],
    ['H2', 'L1', 'H1', 'L3', 'H2', 'L4', 'L5', 'H3'], ['L4', 'H4', 'L2', 'H3', 'L1', 'H1', 'L3', 'L5'], ['H3', 'L5', 'H2', 'L1', 'S', 'L2', 'H1', 'L4'], ['L1', 'H2', 'L4', 'H1', 'L3', 'H4', 'L2', 'H3']].map(col => col.slice(0, n));

  // =====================================================================================================================
  // 2. layout: the shell reports the free rectangle above the bar
  // =====================================================================================================================
  function chestOlcek(n) { return 606 / (606 + (n - 6) * C); }             // extra rows (Open Wide) shrink the chest to keep it above the bar
  function diz() {
    Y = S.yerlesim; if (!Y || !sandik) return;
    let f = { x: Y.gorunen.x, y: Y.gorunen.y, w: Y.gorunen.w, h: Y.gorunen.h * 0.84 };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - Y.x) / Y.k, y: (bolge.free.y - Y.y) / Y.k, w: bolge.free.w / Y.k, h: bolge.free.h / Y.k };
    const b = bolge && bolge.bar; SO.barKutu = b && b.w > 0 ? { x0: (b.x - Y.x) / Y.k, x1: (b.x + b.w - Y.x) / Y.k, y0: (b.y - Y.y) / Y.k } : null;
    durum.port = Y.layout === 'port' || f.w < f.h * 0.9;
    SO.serbest = f;
    yerlesimUygula(durum.satir, 1);
    arkaCiz();
    if (S.MANUAL) S.ciz();
  }
  // the chest's scale and place for n rows (u = 1: at once; the jaw animation calls it with u in 0..1 between two row counts)
  function yerlesimUygula(n, u, n0) {
    const f = SO.serbest, port = durum.port, kk = n0 ? chestOlcek(n0) + (chestOlcek(n) - chestOlcek(n0)) * u : chestOlcek(n);
    const L = logo || (logo = (() => { const l = spr('logo/logo', 0, { ax: 0, ay: 0 }); l.label = 'logo'; S.katman.on.addChild(l); return l; })());
    if (!port) {
      const s = Math.min(f.w / KUTU.w, f.h / KUTU.h), cx = f.x + f.w / 2;
      sandik.scale.set(s * kk); sandik.position.set(cx, f.y + (KUTU.ust - LID_TOP * kk) * s);
      const lw = Math.min(256 * s, Math.max(120, (sandik.x - 305 * s * kk) - f.x - 30 * s));
      L.scale.set(lw / L.texture.width); L.position.set(f.x + 18 * s, f.y + 14 * s);
      durum.k = s;
    } else {
      // 9:16: the logo on top in the middle, the chest under it; the group stands low in the free area (near the bar)
      const lw = Math.min(f.w * 0.62, 400), lh = lw * L.texture.height / L.texture.width, gap = lh * 0.05;
      const chestH = 616, chestW = 646, s = Math.min(f.w * 0.985 / chestW, (f.h - lh - gap) / chestH);     // kk keeps the frame's height (more rows: a narrower chest)
      const grupH = lh + gap + chestH * s, y0 = f.y + Math.max(0, f.h - grupH) * 0.62;
      L.scale.set(lw / L.texture.width); L.position.set(f.x + f.w / 2 - lw / 2, y0);
      sandik.scale.set(s * kk); sandik.position.set(f.x + f.w / 2, y0 + lh + gap + (-LID_TOP + 6) * s * kk);
      durum.k = s;
    }
    if (SO.hayat) { const H = SO.hayat, h = H.toz, g = Y.gorunen; h.x = g.x + g.w * (port ? 0.78 : 0.8); h.y = g.y + g.h * 0.35;
      const sol = sandik.x - 320 * sandik.scale.x, sag = sandik.x + 320 * sandik.scale.x, orta = sandik.y + (GT + 3 * C) * sandik.scale.x;
      H.mesale[0].view.position.set(port ? g.x + 60 : (g.x + sol) / 2, port ? g.y + g.h * 0.3 : g.y + g.h * 0.36); H.mesale[1].view.position.set(port ? g.x + g.w - 60 : (sag + g.x + g.w) / 2, port ? g.y + g.h * 0.3 : g.y + g.h * 0.36);
      H.yan[0].view.position.set(sol + 10, orta); H.yan[1].view.position.set(sag - 10, orta);
      H.tozYan[0].x = port ? g.x + g.w * 0.2 : (g.x + sol) / 2; H.tozYan[1].x = port ? g.x + g.w * 0.8 : (sag + g.x + g.w) / 2; H.tozYan[0].y = H.tozYan[1].y = g.y + g.h * 0.45; }
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  // the chest frame (lid's visible top to the base) in CSS px: tests compare it with the shell's free area
  function kutu() {
    if (!Y || !sandik) return null;
    const s = sandik.scale.x * Y.k, x0 = Y.x + sandik.x * Y.k, y0 = Y.y + sandik.y * Y.k, f = bolge && bolge.free;
    const ust = Math.max(y0 + LID_TOP * s, f ? f.y : 0), alt = y0 + (GT + durum.satir * C + BASE_H) * s;
    return { x: x0 - (305 + 16) * s, y: ust, w: (305 + 16) * 2 * s, h: alt - ust, olcek: s, hucre: C * s, satir: durum.satir,
      logo: logo ? (() => { const b = logo.getBounds(); return { x: b.x, y: b.y, w: b.width, h: b.height }; })() : null };
  }

  // =====================================================================================================================
  // effect hooks of the clips (symbols and the chest): one place turns a clip's fx event into particles and shakes
  // =====================================================================================================================
  function fx(e, k) {
    const d = e.data || {}, Ef = S.Efekt, at = part => { const p = (part && k.nokta(part)) || { x: 0, y: 0 }; return ef(k.view, p.x, p.y); };
    const renk = d.renk ? parseInt(String(d.renk).replace('#', ''), 16) : 0xffffff;
    try {
      switch (e.name) {
        case 'isilti': { const p = at(d.part); Ef.patlat('isilti', p.x, p.y, { adet: d.adet || 6, renk: [0xffffff, renk], olcek: [0.25, 0.5] }); break; }
        case 'halka': { const p = at(d.part); Ef.sokHalkasi(p.x, p.y, { yaricap: 46 * durum.k, renk, sure: 0.35 }); break; }
        case 'toz': { const p = at(d.part); Ef.patlat('toz', p.x, p.y, { adet: d.adet || 5, olcek: [0.12, 0.22] }); break; }
        case 'sarsinti': Ef.sarsinti((d.guc || 2) * durum.k, 0.2, { hedef: sandik }); break;
        case 'damla': { const p = at(d.part); Ef.patlat('tema', p.x, p.y, { adet: d.adet || 6, doku: 'fx/drop_wine', olcek: [0.25, 0.45], yercekimi: 520, hiz: [80, 180], yon: -90, yayilim: 70 }); break; }
        case 'kopuk': { const p = at(d.part); Ef.patlat('tema', p.x, p.y, { adet: d.adet || 8, doku: 'fx/bubble', olcek: [0.2, 0.45], yercekimi: -60, hiz: [30, 90], yon: -90, yayilim: 80 }); break; }
        // the chest
        case 'chomp': { SO.sayac.isirik++; Ef.sarsinti(5 * durum.k, 0.26, { hedef: sandik }); zincirSars(1);
          for (let i = 0; i < 3; i++) { const p = ef(sandik, (-1 + i) * 180 + (d.tilt || 0) * 30, LIDB + 34); Ef.patlat('toz', p.x, p.y, { adet: 4, olcek: [0.12, 0.2], renk: [0xf2d8e6, 0xffffff] }); }
          break; }
        case 'drool': { const p = ef(sandik, 0, LIDB + 120); Ef.patlat('tema', p.x, p.y, { adet: 4, doku: 'fx/bubble', olcek: [0.15, 0.25], yercekimi: 300, hiz: [20, 60], yon: 90, yayilim: 50, renk: [0xffc8e0, 0xffffff] }); break; }
        case 'spray': { const p = agizEf(); Ef.patlat('para', p.x, p.y + 40, { adet: 14, hiz: [260, 520], yon: -90, yayilim: 120, yercekimi: 900, olcek: [0.22, 0.36] }); Ef.patlat('isilti', p.x, p.y + 30, { adet: 16, alan: [420, 60], renk: [0xffffff, 0xffd34a] }); break; }
        case 'burp': { const p = agizEf(); Ef.patlat('duman', p.x, p.y + 30, { adet: 5, renk: [0xffe0f0, 0xd0b8ff] }); Ef.patlat('para', p.x, p.y + 30, { adet: 8, hiz: [160, 320], yon: -90, yayilim: 90, yercekimi: 900, olcek: [0.2, 0.32] }); break; }
        default: break;
      }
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
  function sesKoprusu(ad, op) {
    op = op || {};
    switch (ad) {
      case 'spin_start': return;                                  // the bar plays ui_spin; the stage plays drop_out itself
      case 'reel_stop': {
        if (op.slam) { const t = S.saat.game; if (t - sonSlamStop < 200) return; sonSlamStop = t; }
        return sesCal('drop_in', { pan: ((op.reel || 0) - 3) * 0.16, semis: [0, 1, -1, 2, -2, 1, 0][op.reel || 0] * 0.5 });
      }
      case 'anticipation': if (!antiAcik) { antiAcik = true; SO.sesGunluk.anticipation = (SO.sesGunluk.anticipation || 0) + 1; if (root.Ses) root.Ses.dongu('anticipation'); } return;
      case 'anticipation_end': antiAcik = false; if (root.Ses) root.Ses.dur('anticipation', 0.15); return;
      case 'drop_land': return sesCal('tumble_fall', { pan: ((op.reel || 0) - 3) * 0.14 });
      case 'pop': return sesCal('pop');
      case 'win': case 'transform': case 'drop_out': return;
      default: break;
    }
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
  // padlocks landing on the opening drop: each one a step louder, the eyes follow it
  function kilitSay(c) {
    if (!st || !st.hedef) return; const col = st.hedef[c]; if (!col || !col.includes('S')) return;
    st.kilit = (st.kilit || 0) + 1; const n = st.kilit;
    sesCal('lock_land_' + Math.min(3, n), n > 3 ? { semis: (n - 3) * 2 } : undefined);
    const p = tahta.cellCenter(c, col.indexOf('S')); mimik.bak(p.x, GT + durum.satir * C / 2 + p.y);
    if (n >= 2) kilit.hedef = Math.min(1, 0.4 + 0.3 * (n - 1));
  }

  // =====================================================================================================================
  // 3. the teeth: value, gold plating, crown, growth
  // =====================================================================================================================
  const basamak = v => Math.max(0, E().LADDER.indexOf(v));
  function disOlcek(d, v) { d.olcek = 1 + 0.015 * basamak(v); d.kap.scale.set(d.olcek); }
  // set at once (new spin, skip, layout): ivory under x10, gold from x10, a crown from x100
  function disKoy(c, v) {
    const d = disler[c]; disDeger[c] = v; d.sayi.kur(v); disMaske(d, v >= 10 ? 1 : 0); disOlcek(d, v);
    d.tac.visible = v >= 100; d.tac.position.set(0, 0); d.tac.alpha = 1; d.tac.tint = v >= 500 ? 0xfff0b0 : 0xffffff;
  }
  function disParilti(c, guc) { const d = disler[c]; d.parilti.alpha = 0; return S.tween(0.5 * (guc || 1), (e, u) => { d.parilti.alpha = Math.sin(Math.PI * u) * (guc || 1); d.parilti.rotation = u * 1.2; d.parilti.scale.set(0.5 + 0.5 * u); }, S.ease.lin, { ambient: !guc || guc < 1 }); }
  // one tooth climbs: it glows, the number counts, it grows, ivory turns to gold from the root down (with a shake), the crown drops
  async function disYukselt(c, to, i) {
    const d = disler[c], from = disDeger[c]; if (to === from) { disParilti(c, 0.8); return; }
    disDeger[c] = to; SO.sayac.dis++;
    sesCal('tooth_up', { delay: (i || 0) * 0.04 });
    disParilti(c, 1);
    const o0 = d.olcek, o1 = 1 + 0.015 * basamak(to);
    const say = d.sayi.say(from, to, { sure: T(0.36), kademe: false });
    const buyu = S.tween(T(0.42), (e, u) => { const p = Math.sin(Math.PI * Math.min(1, u * 1.3)) * 0.12 * (1 - u); d.kap.scale.set((o0 + (o1 - o0) * e) * (1 + p), (o0 + (o1 - o0) * e) * (1 + p * 1.4)); }, S.ease.out);
    const isler = [say, buyu];
    if (from < 10 && to >= 10) {
      sesCal('tooth_gold', { delay: 0.08 });
      isler.push(S.tween(T(0.38), e => disMaske(d, e), S.ease.inOut).then(() => { const p = disEf(c); S.Efekt.patlat('isilti', p.x, p.y, { adet: 8, renk: [0xffffff, 0xffd34a], olcek: [0.25, 0.45] }); S.Efekt.sarsinti(2.5 * durum.k, 0.18, { hedef: sandik }); }));
    }
    if (from < 100 && to >= 100) isler.push(tacDus(d, to));
    else if (to >= 500) d.tac.tint = 0xfff0b0;
    await Promise.all(isler);
    d.olcek = o1; d.kap.scale.set(o1);
  }
  async function tacDus(d, v) {
    await S.wait(T(0.12));
    d.tac.visible = true; d.tac.alpha = 1; d.tac.tint = v >= 500 ? 0xfff0b0 : 0xffffff; sesCal('crown_drop');
    await S.tween(T(0.26), (e, u) => { d.tac.position.y = -46 * (1 - u * u); d.tac.rotation = 0.3 * (1 - u); }, S.ease.lin);
    const p = ef(d.tacKap, 0, -12); S.Efekt.patlat('isilti', p.x, p.y, { adet: 10, renk: [0xffffff, 0xffe27a], olcek: [0.25, 0.45] });
    await S.tween(T(0.24), (e, u) => { d.tac.position.y = -7 * Math.sin(Math.PI * u) * (1 - u * 0.5); }, S.ease.lin);
    d.tac.position.y = 0;
  }
  // a whole new set (spin start in the base game, a bonus start, Gold Crown): changed teeth only, together
  async function dislerKur(arr, anim, sira) {
    const isler = [];
    for (let c = 0; c < COLS; c++) {
      const v = arr[c]; if (v === disDeger[c]) continue;
      if (!anim) { disKoy(c, v); continue; }
      if (v < disDeger[c]) { isler.push(disSifirla(c, v)); continue; }
      isler.push((async () => { if (sira) await S.wait(c * T(0.12)); await disYukselt(c, v, c); })());
    }
    await Promise.all(isler);
  }
  // back to ivory x1 at the start of a base spin: the gold peels from the tip up, the crown lifts away, the tooth shrinks
  async function disSifirla(c, v) {
    const d = disler[c], k0 = d.altinK, o0 = d.olcek; disDeger[c] = v;
    if (d.tac.visible) S.tween(T(0.25), e => { d.tac.alpha = 1 - e; d.tac.position.y = -16 * e; }).then(() => { d.tac.visible = false; d.tac.position.y = 0; d.tac.alpha = 1; });
    d.sayi.kur(v);
    await S.tween(T(0.28), e => { disMaske(d, k0 * (1 - e)); d.kap.scale.set(o0 + (1 + 0.015 * basamak(v) - o0) * e); }, S.ease.inOut);
    disKoy(c, v);
  }

  // =====================================================================================================================
  // 4. the event player (math/OLAYLAR.md)
  // =====================================================================================================================
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  const kilitSayisi = ids => ids.filter(Boolean).reduce((n, col) => n + col.filter(x => x === 'S').length, 0);
  const BEKLENTI = { kosul: gorunen => kilitSayisi(gorunen) >= 2, tut: id => id === 'S' };     // tension only from what has stopped on screen

  // a cluster's sum: a label at the cluster with the base amount, sparks fly from the cells up to the teeth over its columns,
  // the teeth send "x sum" down, the label counts up to base x sum (TASARIM: taban × diş toplamı = kazanç)
  async function kumeToplam(k, i, gec) {
    const cells = k.cells, merkez = cells.reduce((a, [c, r]) => [a[0] + c, a[1] + r], [0, 0]).map(v => v / cells.length);
    const yakin = cells.reduce((b, x) => (Math.hypot(x[0] - merkez[0], x[1] - merkez[1]) < Math.hypot(b[0] - merkez[0], b[1] - merkez[1]) ? x : b), cells[0]);
    const P = PX(), et = new P.Container(), tutar = sayi(26, { hizala: 0.5, bicim: v => paraMetni(Math.round(v)) }), carp = sayi(24, { hizala: 0, bicim: v => 'x' + Math.round(v) });
    et.addChild(tutar.view, carp.view); tutar.kur(k.base); carp.kur(k.mult); carp.view.visible = false;
    const p = hucreEf(yakin[0], yakin[1]); et.position.set(p.x, p.y); S.katman.efekt.addChild(et);
    const o = sandik.scale.x;
    et.scale.set(0.2 * o); S.tween(T(0.2), e => et.scale.set((0.2 + 0.8 * e) * o), S.ease.out);
    try {
      if (gec) { tutar.kur(k.win); await S.wait(T(0.5)); return; }
      await S.wait(T(0.08) + i * T(0.08));
      // energy: one spark per column, from the cluster's highest cell in that column to the tooth
      sesCal('sum_flow', { delay: i * 0.05 }); SO.sayac.akis++;
      await Promise.all(k.cols.map((c, j) => (async () => {
        const top = cells.filter(x => x[0] === c).reduce((a, b) => (b[1] < a[1] ? b : a));
        await S.wait(j * T(0.05));
        await S.Efekt.uc(hucreEf(top[0], top[1]), disEf(c), { renk: IZ[k.sym] || 0xffd24a, sure: T(0.26), yay: 40, olcekSon: 0.6, patlama: { adet: 5 } });
        disParilti(c, 1);
      })()));
      // the teeth answer: the sum flies down to the label and stamps next to the amount
      const hedef = ef(et, 0, 0);
      await Promise.all(k.cols.map((c, j) => S.wait(j * T(0.03)).then(() => S.Efekt.uc(disEf(c), hedef, { renk: 0xffd24a, sure: T(0.22), yay: -30, olcekSon: 0.5 }))));
      const w = tutar.genislik || tutar.view.getLocalBounds().width;
      carp.view.position.set(w / 2 + 6, 0); carp.view.visible = true; sesCal('sum_stamp', { tier: k.mult >= 25 ? 3 : k.mult >= 5 ? 2 : 1 });
      S.tween(T(0.22), (e, u) => carp.view.scale.set(1.5 - 0.5 * e), S.ease.out);
      await S.wait(T(0.14));
      // base x sum: the amount counts up, the "x sum" folds into it
      S.tween(T(0.3), e => { carp.view.alpha = 1 - e; carp.view.position.x = (w / 2 + 6) * (1 - e); });
      await tutar.say(k.base, k.win, { sure: T(k.mult >= 25 ? 0.55 : 0.3), ses: 'count_tick', sesAralik: 70 });
      await S.wait(T(k.mult >= 25 ? 0.3 : 0.12));
    } finally {
      S.tween(T(0.2), e => { et.alpha = 1 - e; }).then(() => { et.parent && et.parent.removeChild(et); et.destroy({ children: true }); });
    }
  }
  const WIN_SES = { L1: 'sym_low', L2: 'sym_low', L3: 'sym_low', L4: 'sym_low', L5: 'sym_low', H4: 'sym_goblet', H3: 'sym_potion', H2: 'sym_gem', H1: 'sym_skull', W: 'sym_wild' };

  const OLAY = {
    // Mystery Chest (first event of a Mystery round), v0.2.0, the owner: no card row. The kit's Mystery card is NOT shown
    // (hooks.mystery is never called) and the stage never looks at e.kind: the result is told by the buy spin itself. The
    // padlocks land column by column; with 2 on screen the columns still turning slow down (the board's anticipation, from
    // what has stopped only); 3 / 4 / 5+ start Feeding Time / Gold Fillings / Open Wide and the kit's bonus card names it.
    async mystery() {
      st.mystery = true; SO.sayac.mystery = (SO.sayac.mystery || 0) + 1;
      mimik.tepki('react_small'); sesCal('chest_chuckle', { delay: 0.1 });
      await S.wait(T(0.35));
    },
    // Gold Crown (first event): seven crowns drop onto the teeth one by one, the teeth turn gold to their value
    async crown(e) {
      mimik.tepki('react_small');
      await dislerKur(e.teeth, true, true);
      await S.wait(T(0.25));
    },
    // a spin: the board's reels run to the engine's board; padlocks count up; base-game teeth go back to x1 first
    async reveal(e, sonraki, hooks) {
      const free = e.gameType === 'freegame';
      if (!free) hooks.spinStart({ first: st.ilk, free: false });
      st.ilk = false; st.son = e; st.tahta = e.board; st.kilit = 0; st.spinAcik = true; st.kazandi = false;
      S.saat.slam(false); st.slam = false;
      if (e.rows !== durum.satir) await ceneAc(durum.satir, e.rows, true);
      const geri = dislerKur(e.teeth, true);
      if (mimik.durum === 'idle') mimik.tepki('spin');
      sesCal('drop_out', { vol: 0.8 });
      st.hedef = e.board;
      await Promise.all([geri, tahta.don(e.board, { turbo: turboMu(), beklenti: durum.turbo === 2 ? null : BEKLENTI })]);
      kilit.hedef = st.kilit >= 3 ? 1 : 0; mimik.bak(null); SO.sayac.kilit.push(st.kilit);
      if (st.mystery && !free && st.kilit < 3 && mimik.durum === 'idle') mimik.tepki('sad');
      if (!sonraki || sonraki.type !== 'clusterWin') spinBitti(hooks, 0);
    },
    // the clusters of one drop: they light up and play their win clip, each shows base x (sum of its teeth) = win
    async clusterWin(e, sonraki, hooks) {
      const x = e.stepWin / 100, tier = x >= 50 ? 4 : x >= 10 ? 3 : x >= 2 ? 2 : 1;
      const specs = e.clusters.map(k => ({ hucreler: k.cells, tur: 'kume', renk: IZ[k.sym] || 0xffd24a }));
      sesCal('cluster_win', { tier });
      sesCal(x >= 10 ? 'win_big' : x >= 2 ? 'win_mid' : 'win_small', { tier, delay: 0.15 });
      [...new Set(e.clusters.map(k => k.sym))].slice(0, 3).forEach((s, i) => { if (WIN_SES[s]) sesCal(WIN_SES[s], { delay: 0.3 + i * 0.1 }); });
      const cols = [...new Set(e.clusters.flatMap(k => k.cols))].sort((a, b) => a - b), mc = cols.reduce((a, b) => a + b, 0) / cols.length;
      const p = tahta.cellCenter(Math.round(mc), Math.floor(durum.satir / 2)); mimik.bak(p.x, GT + durum.satir * C / 2 + p.y);
      if (x >= 5 && mimik.durum === 'idle') mimik.tepki('react_small');
      await Promise.all([tahta.kazanc(specs, { turbo: turboMu() }), ...e.clusters.map((k, i) => kumeToplam(k, i, st.gec))]);
      st.toplam += e.stepWin; st.kazandi = true; hooks.win({ total: st.toplam });
      st.sonKume = e;
    },
    // the bite: the lid lifts (pre-tension) and slams on the winning columns; at the slam the cluster is eaten (pops) and every
    // column under it climbs its rungs
    async bite(e, sonraki) {
      const cols = e.ups.map(u => u.col), mc = cols.reduce((a, b) => a + b, 0) / cols.length;
      mimik.tepki(mc < 2.5 ? 'bite_L' : mc > 3.5 ? 'bite_R' : 'bite');
      await S.wait(T(0.34));
      if (sonraki && sonraki.type === 'tumble') st.yenmis = tahta.patlat(sonraki.removed, { turbo: turboMu(), parca: kirik });
      await Promise.all(e.ups.map((u, i) => S.wait(i * T(0.05)).then(() => disYukselt(u.col, u.to, i))));
      for (let c = 0; c < COLS; c++) if (e.teeth[c] !== disDeger[c]) disKoy(c, e.teeth[c]);
      // a lick after a good bite (big step or a gold tooth)
      if ((st.sonKume && st.sonKume.stepWin >= 500) || e.ups.some(u => u.to >= 25 && u.from < 25)) { if (mimik.durum === 'idle') { mimik.tepki('lick'); SO.sayac.yalama++; } }
      await S.wait(T(0.12));
    },
    // the eaten cells are gone (popped at the slam): the rest falls, new symbols drop in from above
    async tumble(e) {
      const yeni = E().tumbleBoard(st.tahta, e.removed, e.drop);
      if (st.yenmis) { await st.yenmis; st.yenmis = null; } else await tahta.patlat(e.removed, { turbo: turboMu(), parca: kirik });
      await tahta.doldur(yeni, { turbo: turboMu() });
      st.tahta = yeni;
    },
    spinEnd(e, sonraki, hooks) { spinBitti(hooks, e.win); },
    // padlocks that start a bonus: they spring open under a pulsing light, the chest gapes, then the kit's bonus card
    async fsTrigger(e, sonraki, hooks) {
      st.bonus = e.kind; st.tabanKazanc = st.toplam;
      if (root.Ses && root.Ses.isit) root.Ses.isit(['bonus_trigger', 'bonus_intro', 'bonus_outro', 'jaw_open', 'music:' + (BONUS[e.kind] || BONUS.feed).muzik]);
      sesCal('bonus_trigger'); kilit.hedef = 1;
      mimik.tepki('anticipate');
      if (e.locks && e.locks.length) await tahta.kazanc({ hucreler: e.locks, tur: 'kume', renk: 0x2ef0d8, izYap: () => null }, { turbo: turboMu() });
      mimik.birak();
      await hooks.bonusStart({ kind: e.kind, spins: e.spins });
      await bonusGecis(true, e);
      kilit.hedef = 0;
    },
    // Open Wide: the jaw opens one more row (between spins only)
    async jawOpen(e) { await ceneAc(e.from, e.to, false); },
    fsSpin(e, sonraki, hooks) { hooks.fsSpin({ left: e.left }); hooks.spinStart({ first: false, free: true }); sesCal('fs_spin'); },
    async retrigger(e, sonraki, hooks) {
      if (e.add > 0) { sesCal('retrigger'); hooks.retrigger({ added: e.add, left: e.left }); }
      mimik.tepki('react_small');
      if (e.locks && e.locks.length) await tahta.kazanc({ hucreler: e.locks, tur: 'kume', renk: 0x2ef0d8, izYap: () => null }, { turbo: turboMu() });
    },
    wincap(e, sonraki, hooks) { st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); S.Efekt.sarsinti(12 * durum.k, 0.5, { hedef: sandik }); zincirSars(3); sesCal('max_win'); },
    async fsEnd(e, sonraki, hooks) {
      if (st.gec) { S.saat.skip(false); tahta.kazancTemizle(true); if (st.tahta) tahta.koy(st.tahta); dislerKur(e.teeth, false); }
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
    },
  };
  // the eaten cells: shards of the symbol's own painting, a pink spray of the bite
  function kirik({ global, id, aktor }) {
    const p = S.katman.efekt.toLocal(global), Ef = S.Efekt;
    Ef.patlat('kirik', p.x, p.y, { adet: 5, renk: [IZ[id] || 0xffffff, 0xffffff], olcek: [0.18, 0.32] });
    Ef.patlat('isilti', p.x, p.y, { adet: 2, renk: [0xffffff, IZ[id] || 0xffffff], olcek: [0.2, 0.32] });
  }
  function spinBitti(hooks, win) {
    if (!st.spinAcik) return; st.spinAcik = false;
    const free = st.son && st.son.gameType === 'freegame';
    if (!st.kazandi) { hooks.spinEnd({ win: 0, total: st.toplam }); if (!free && Math.random() < 0.25 && mimik.durum === 'idle') mimik.tepki('sad'); }
    else hooks.spinEnd({ win, total: st.toplam });
    if (st.slam) S.saat.slam(false);
  }

  /* oynat(round, hooks, ctx): plays one round's events in order. round.events is the engine's book. */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [];
    st = { toplam: 0, ilk: true, bonus: null, tavan: false, gec: false, slam: false, kartli: false, tabanKazanc: 0, son: null, tahta: null, ctx: ctx || {}, spinAcik: false, kazandi: false, yenmis: null, sonKume: null };
    durum.mesgul = true; SO.sayac.tur++; SO.sayac.kilit = []; S.saat.skip(false); S.saat.slam(false);
    try {
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i];
        // a skipped bonus is NOT played faster: what is left is only added up (the board and the teeth follow), then the total card
        if (st.gec && st.bonus && e.type !== 'fsEnd') {
          if (e.type === 'clusterWin') st.toplam += e.stepWin;
          else if (e.type === 'wincap') { st.tavan = true; st.toplam = e.win; }
          else if (e.type === 'reveal') { st.tahta = e.board; if (e.rows !== durum.satir) { tahtaKur(e.rows, e.board); cerceveCiz(e.rows); yerlesimUygula(e.rows, 1); } }
          else if (e.type === 'tumble' && st.tahta) st.tahta = E().tumbleBoard(st.tahta, e.removed, e.drop);
          else if (e.type === 'bite') for (let c = 0; c < COLS; c++) disDeger[c] = e.teeth[c];
          continue;
        }
        const h = OLAY[e.type]; say(e.type);
        if (h) await h(e, ev[i + 1], hooks); else console.warn('sahne-oyun: no handler for event "' + e.type + '"');
      }
    } finally {
      durum.mesgul = false; S.saat.skip(false); S.saat.slam(false); if (kutlama) kutlaBitir(); sayimBitir(); kilit.hedef = 0;
      if (antiAcik && root.Ses) { root.Ses.dur('anticipation', 0.1); antiAcik = false; }
    }
  }

  // =====================================================================================================================
  // 5. transitions and celebrations
  // =====================================================================================================================
  function muzik(ad) { durum.muzik = ad; SO.sesGunluk['music:' + ad] = (SO.sesGunluk['music:' + ad] || 0) + 1; if (root.Ses && root.Ses.muzik) root.Ses.muzik(ad); }
  // the jaw opens (Open Wide) or closes: the lower jaw slides down/up a row at a time while the walls stretch and the chest
  // scales to stay above the bar; the board is rebuilt with the new row count when the jaw has moved
  async function ceneAc(n0, n1, sessiz) {
    if (n0 === n1) return; SO.sayac.cene++;
    const acil = n1 > n0;
    if (acil) { mimik.tepki('bonus'); if (!sessiz) sesCal('jaw_open'); } else sesCal('bite_lift');
    const eski = tahta.tahta(), yeni = Array.from({ length: COLS }, (_, c) => Array.from({ length: n1 }, (_, r) => (eski[c] && eski[c][r]) || DOLGU[(c * 3 + r * 5) % DOLGU.length]));
    if (!acil) tahtaKur(n1, yeni);
    await S.tween(T(acil ? 0.9 : 0.6), (e, u) => {
      const n = n0 + (n1 - n0) * e; cerceveCiz(n); yerlesimUygula(n1, e, n0);
      tahta.view.position.y = GT + (acil ? n0 : n1) * C / 2;
    }, acil ? S.ease.out : S.ease.inOut);
    if (acil) { tahtaKur(n1, yeni); S.Efekt.sarsinti(6 * durum.k, 0.3, { hedef: sandik }); zincirSars(1.6); const p = ef(sandik, 0, GT + n1 * C); S.Efekt.patlat('toz', p.x, p.y, { adet: 14, alan: [520, 20] }); }
    cerceveCiz(n1); yerlesimUygula(n1, 1);
  }
  // bonus entry / exit: an iris in the bonus's own colour closes on the mouth; while the screen is covered the bonus emblem
  // flashes in the middle, the colour grade and the music change; then the chest gapes, gold sprays and the teeth take their start
  async function bonusGecis(ac, e) {
    SO.sayac.gecis++;
    const B = BONUS[e.kind] || BONUS.feed, m = tahtaMerkez();
    if (ac) {
      sesCal('bonus_intro');
      await S.Efekt.gecis.iris({ x: m.x, y: m.y, renk: B.perde, sure: T(0.5), acSure: T(0.6), bekle: 0.35, orta: () => {
        durum.bonus = e.kind; tahta.kazancTemizle(true);
        // the bonus's emblem swells in its own light while the screen is covered, and is gone before the iris opens
        const P = PX(), g = new P.Container(), hale = spr('fx/glow_gold', 520 * durum.k), a = spr(B.amblem, 240 * durum.k);
        hale.tint = B.renk; hale.blendMode = 'add'; g.addChild(hale, a); g.position.set(m.x, m.y); S.katman.ust.addChild(g);
        S.Efekt.patlat('isilti', m.x, m.y, { adet: 18, alan: [260 * durum.k, 260 * durum.k], renk: [0xffffff, B.renk], katman: S.katman.ust });
        S.tween(0.75, (k, u) => { g.scale.set(0.55 + 0.5 * k); g.alpha = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3; hale.rotation = u * 0.6; }, S.ease.out, { ambient: true }).then(() => { g.parent && g.parent.removeChild(g); g.destroy({ children: true }); });
        muzik(B.muzik);
      } });
      S.Efekt.gecis.renk(B.ton[0], { guc: B.ton[1], vinyet: B.ton[2], sure: 0.6 });
      mimik.tepki('bonus');
      // Gold Fillings: the teeth are plated one by one; the others take their start values together
      await dislerKur(e.teeth, true, e.kind !== 'feed');
    } else {
      await S.Efekt.gecis.iris({ x: m.x, y: m.y, renk: 0x0d0a16, sure: T(0.45), acSure: T(0.55), orta: () => { durum.bonus = null; tahta.kazancTemizle(true); muzik('base'); } });
      S.Efekt.renkKatmani().sifirla(0.5);
      if (durum.satir !== 6) await ceneAc(durum.satir, 6, false);
      await dislerKur([1, 1, 1, 1, 1, 1, 1], true);
    }
  }
  // the shell's tier steps (BIG -> MEGA -> EPIC): the chest chomps once more, gold sprays, the teeth flash
  function kademe() {
    if (!kutlama) return; mimik.tepki('react_big'); fx({ name: 'spray', data: {} }, mimik); zincirSars(1.4);
    for (let c = 0; c < COLS; c++) disParilti(c, 1);
  }
  /* kutla(x, kart): while the shell's card is open, the stage celebrates behind it in proportion to the win:
     the chest licks and chomps, gold sprays from the mouth, rays behind the chest, a coin fountain at its foot */
  async function kutla(x, kart) {
    if (!(x >= SO.esikler.big) || st.gec) { await kart; return; }
    SO.sayac.kutlama++;
    const m = tahtaMerkez(), alt = ef(sandik, 0, GT + durum.satir * C + 10);
    mimik.tepki('react_big'); SO.sayac.yalama++;
    kutlama = { isin: S.Efekt.isinlar(m.x, m.y, { yaricap: 560 * sandik.scale.x, renk: 0xffd24a, alfa: 0.42, katman: S.katman.arka }),
      cesme: S.Efekt.paraCesmesi(alt.x, alt.y, { kazanc: x, sure: 30 }) };
    fx({ name: 'spray', data: {} }, mimik);
    for (let c = 0; c < COLS; c++) disParilti(c, 1);
    S.Efekt.sarsinti(x >= SO.esikler.epic ? 10 : 5, 0.4, { hedef: sandik }); zincirSars(x >= SO.esikler.epic ? 2.6 : 1.8);
    try { await kart; } finally { kutlaBitir(); }
  }
  function kutlaBitir() { const k = kutlama; kutlama = null; if (!k) return; if (k.cesme && k.cesme.durdur) k.cesme.durdur(); if (k.isin) k.isin.kapat(0.4); }

  // ---- what the shell tells the stage ----
  function slam() { if (!st || st.slam) return; st.slam = true; tahta.slam(); S.saat.slam(true); }
  function skip() { if (!st || !st.bonus) return; st.gec = true; tahta.slam(); S.saat.skip(true); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; tahta.turbo = turboMu(); S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 1.8 : durum.turbo === 1 ? 1.25 : 1)); }
  function bosta(d) { if (mimik && d === 'bosta' && mimik.durum !== 'idle' && !durum.mesgul) mimik.birak(); }
  function basla() { if (root.Ses && root.Ses.ortam) root.Ses.ortam('ambience'); }

  // test hooks (tools/kareler.js): the floor band on/off for a before/after frame, a chain kick
  SO.zeminGoster = v => { if (arka && arka.zemin) arka.zemin.visible = arka.zeminAlt.visible = !!v; };
  SO.zincirSars = zincirSars;
  Object.assign(SO, { yukle, yerlestir, oynat, slam, skip, hiz, bosta, basla, kutu, OLAY, SEMBOLLER, sesKoprusu, kabukSesi, dislerKur, disKoy, ceneAc });
  Object.defineProperties(SO, { tahta: { get: () => tahta }, maskot: { get: () => mimik }, durum: { get: () => durum }, sandik: { get: () => sandik }, disler: { get: () => disler } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
