/* sahne-oyun.js — Hyena Overdue (BG38): everything the player sees under the bar, built on the shared stage core (game/sahne/,
   a copy of kits/sahne) and the definitions in game/assets/semboller/*.json and game/assets/maskot.json.
     1. SahneOyun.yukle()      textures + definitions; the night yard (slow pan, sweeping beacon light, floodlights), the block: the
                               tow truck's bed as the board (header rail with the seizure ladder tags, the Overdue rate badge, the
                               SEIZED tag counter, steel posts and dividers, the deck), the lever and the hyena puppet holding it
     2. SahneOyun.yerlestir()  fits the block into the free area the shell reports (landscape: the hyena right of the bed;
                               portrait: the hyena stands on the header rail)
     3. SahneOyun.oynat()      the event player: one handler per book event (math/OLAYLAR.md), in the engine's order
     4. the extra bonus on screen (seize -> seized): tags fly to the rail, the hyena pulls the lever, chains drop from the rail,
        hooks lift every symbol of the seized kind off the board, the rail tag is stamped SEIZED and the rate badge grows
     5. bonus intro scenes (oyun.bonusGiris), the bonus total scene (oyun.sayimSahnesi), big-win celebration behind the card
   The stage never touches the bar, the balance or a card: it calls the hooks the shell hands to playRound (ui-core API.md §3).
   It never formats money itself: SahneOyun.para is set by oyun.js (the shell's formatter, sub-cent amounts in full). */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const E = root.Motor;
  const COLS = 6, ROWS = 5, CELL = 92, GX = 12, GY = 2;
  const BW = COLS * CELL + (COLS - 1) * GX, BH = ROWS * CELL + (ROWS - 1) * GY;       // 612 x 468
  const BX = 610, BY = 364;                                                          // board centre (block units)
  const HEAD = { x: BX - 372, y: 4, w: 744, h: 125.1 };                              // header rail (header.webp 916x154)
  const POST = { y: 100, h: 510, dx: BW / 2 + 26 };                                  // side posts (post.webp 81x630)
  const DECK = { x: BX - 390, y: 596, w: 780, h: 104 };                              // the truck deck (deck.webp 915x122)
  const IC = { x: BX - BW / 2 - 8, y: 116, w: BW + 16, h: 490 };                     // the bed's dark flat floor
  const GROUND = 700;
  // landscape: the hyena right of the bed, his left hand on the lever knob (rest pose, maskot.json); portrait: on the rail
  const HY = { land: { x: 1150, y: GROUND, k: 0.465 }, port: { x: BX + 238, y: 8, k: 0.3 } };
  const LEVER = { tex: [99, 314], piv: [50, 272], knob: [50, 35], k: 0.93 / 0.465 };  // scale per hyena scale
  const KUTU = { land: { x: 0, y: 0, w: 1280, h: 714 }, port: { x: 226, y: -384, w: 768, h: 1098 } };
  const REG = E.REG, SEMBOLLER = REG.concat(['WILD', 'BONUS', 'TAG']);
  const TEX = { L1: '10', L2: 'J', L3: 'Q', L4: 'K', L5: 'A', H5: 'tub', H4: 'gramophone', H3: 'chandelier', H2: 'record', H1: 'collar', WILD: 'wild', BONUS: 'bonus', TAG: 'seized' };
  const AD = { L1: '10s', L2: 'Jacks', L3: 'Queens', L4: 'Kings', L5: 'Aces', H5: 'Tubs' };
  const RENK = { tow: 0xffb21e, impound: 0xe8323c, repo: 0xffc928, notice: 0xffd21e };
  const SESLER = ['spin_start', 'reel_stop', 'land_high', 'land_wild', 'bonus_land', 'anticipation', 'anticipation_end', 'win_small', 'win_mid', 'win_big',
    'stamp_slam', 'tag_land', 'tag_fly', 'tag_count', 'lever_pull', 'chain_drop', 'hook_lift', 'refill_thud', 'rate_up', 'hyena_cackle', 'hyena_giggle',
    'keys_jingle', 'truck_engine', 'topup_cash', 'count_loop', 'count_end', 'tier_up', 'max_win', 'bonus_trigger', 'bonus_card', 'total_card',
    'transition_in', 'transition_out', 'retrigger', 'amb_yard', 'music:base', 'music:bonus', 'music:hidden'];
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));

  const SO = { hazir: false, para: v => String(v), esikler: { big: 20, mega: 50, epic: 100 },
    sayac: { tur: 0, olay: {}, kutlama: 0, gecis: 0, damga: 0, haciz: 0, kanca: 0, etiket: 0, tease: 0, fx: 0 }, sesGunluk: [], SESLER, tepkiSay: {} };
  let tahta = null, G = null, blok = null, zemin = null, bolge = null, RAKAM = null, MT = null;
  let sar = {}, ustKat = null, rozetKat = null, vincKat = null, tutar = null, logo = null, giris = null, toplamS = null, gosterGen = 0;
  let durum = { bonus: false, tur: null, turbo: 0, hizli: false, mesgul: false, port: false, s: 1, level: 0, rate: 1, need: 0, got: 0, maxLevel: 0 };
  let st = null, kutlama = null, kayipSeri = 0, bosSay = 0, antSay = 0, sonCackle = -1e9;
  const ses = (ad, o) => S.sfx(ad, Object.assign({ _oyun: true }, o));
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  const hucre = (c, r) => { const p = tahta.cellCenter(c, r); return { x: BX + p.x, y: BY + p.y }; };
  const efekt = p => S.katman.efekt.toLocal(blok.toGlobal(p));
  const kuklaBlok = (k, ad) => { const p = k.nokta(ad, 0, 0); return p ? blok.toLocal(k.view.toGlobal(p)) : null; };
  const yavas = () => (durum.turbo > 0 || durum.hizli ? 0.55 : 1);
  const ar = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  const sp = (k, w, h) => { const s = new root.PIXI.Sprite(S.doku.al(k)); s.anchor.set(0.5); if (w) { s.width = w; s.height = h || w * s.texture.height / s.texture.width; } return s; };

  // =====================================================================================================================
  // 1. loading and building
  // =====================================================================================================================
  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: '#3a4a66' });
    S.saat.setSpeed(HIZ);
    ilerleme(0.1);
    SO.dokular = await S.doku.yukle({ taban: 'assets/art/', dosyalar: [
      'sahne/bg', 'sahne/header', 'sahne/deck', 'sahne/post', 'sahne/lever', 'sahne/tag', 'sahne/badge', 'sahne/stamp', 'sahne/hook', 'sahne/trolley', 'sahne/mast', 'sahne/boom',
      'sym/10', 'sym/J', 'sym/Q', 'sym/K', 'sym/A', 'sym/tub', 'sym/gramophone', 'sym/chandelier', 'sym/record', 'sym/collar', 'sym/wild', 'sym/bonus', 'sym/seized',
      'fx/sparkle', 'fx/dust', 'fx/coin', 'fx/key', 'fx/ink', 'fx/envelope', 'fx/speed', 'logo/logo',
      'maskot/tail', 'maskot/armB_lo', 'maskot/armB_up', 'maskot/earR', 'maskot/earL', 'maskot/legs', 'maskot/jaw', 'maskot/armF_lo', 'maskot/armF_up',
      'maskot/torso', 'maskot/keys', 'maskot/head', 'maskot/eyes',
      'giris/bg_tow', 'giris/bg_impound', 'giris/bg_repo', 'giris/ad_tow', 'giris/ad_impound', 'giris/ad_repo', 'giris/ad_freespins', 'giris/ad_seized', 'giris/ad_notice'] });
    ilerleme(0.5);
    RAKAM = await rakamKur();
    const oku = async yol => { const r = await fetch(yol); if (!r.ok) throw new Error('not found: ' + yol); return r.json(); };
    const tanim = await Promise.all(SEMBOLLER.map(id => oku('assets/semboller/' + id + '.json')));
    SEMBOLLER.forEach((id, i) => S.Sembol.tanimla(id, tanim[i]));
    MT = await oku('assets/maskot.json');
    ilerleme(0.75);
    zemin = new root.PIXI.Container(); zemin.label = 'zemin'; S.katman.arka.addChild(zemin);
    blok = new root.PIXI.Container(); blok.label = 'blok'; S.katman.tahta.addChild(blok);
    zeminKur(); blokKur(); yasamKur();
    S.dinle('fit', diz); diz();
    S.test.kaydet('oyun', () => ({ bonus: durum.bonus, tur: durum.tur, turbo: durum.turbo, mesgul: durum.mesgul, port: durum.port, level: durum.level, rate: durum.rate,
      got: durum.got, need: durum.need, sayac: SO.sayac, maskot: G ? G.durum : null, kutlama: !!kutlama, kutu: kutu(), tahtaKutu: tahtaKutu() }));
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
    kap.addChild(new PX.Graphics().circle(0, 0, r).fill(0xfff1d0).stroke({ width: Math.max(3, r * 0.16), color: 0x1a1414 }));
    kap.addChild(sayiYap(Math.round(r * 1.4)).kur(n).view);
    kap.position.set(k.cw * 0.3, -k.ch * 0.3); return kap;
  }

  // ---- the night yard: one painting covering the window (cover-scaled), panning slowly; portrait uses the same painting
  function zeminKur() {
    const PX = root.PIXI;
    sar.bg = new PX.Sprite(S.doku.al('bg')); sar.bg.anchor.set(0.5); zemin.addChild(sar.bg);
    // the beacon light: two hard-edged amber wedges sweep slowly over the yard (no blur, add blend, low alpha)
    sar.isik = new PX.Container(); zemin.addChild(sar.isik);
    for (let i = 0; i < 2; i++) { const b = new PX.Sprite(S.Efekt.doku('bant')); b.anchor.set(0.5, 1); b.blendMode = 'add'; b.tint = 0xffc45c; b.alpha = 0.13; b.width = 260; b.height = 1400; sar.isik.addChild(b); }
    sar.flood = [];
  }

  // ---- the block: header rail, bed floor, posts, dividers, deck, board, badges, hooks, lever, hyena, logo
  function blokKur() {
    const PX = root.PIXI, B = blok;
    sar.arkaKat = new PX.Container(); B.addChild(sar.arkaKat);           // floodlight glows behind the bed
    const ic = new PX.Graphics().roundRect(IC.x, IC.y, IC.w, IC.h, 10).fill(0x1c2438); B.addChild(ic); sar.ic = ic;
    // a soft sheen keeps crossing the floor (the biggest thing on screen is never still), masked by the floor
    const icM = new PX.Graphics().roundRect(IC.x, IC.y, IC.w, IC.h, 10).fill(0xffffff); B.addChild(icM);
    const sheen = new PX.Sprite(S.Efekt.doku('bant')); sheen.anchor.set(0.5); sheen.blendMode = 'add'; sheen.tint = 0x6f86b8; sheen.alpha = 0.16; sheen.width = 200; sheen.height = 900; sheen.rotation = 0.38;
    sheen.mask = icM; B.addChild(sheen); sar.sheen = sheen;
    // column dividers: rust-red steel slats with ink edges in the gaps
    const div = new PX.Graphics();
    for (let c = 0; c < COLS - 1; c++) { const x = BX - BW / 2 + (c + 1) * CELL + c * GX + GX / 2; div.rect(x - 4, IC.y + 6, 8, IC.h - 12).fill(0x9a2e24).stroke({ width: 2, color: 0x1a1414 }); }
    B.addChild(div);
    // the board
    tahta = S.Tahta.olustur({ ad: 'tahta', cols: COLS, rows: ROWS, cell: [CELL, CELL], gap: [GX, GY], mod: 'makara', dolgu: (c, rnd) => dolguId(rnd),
      karartRenk: 0xa6a6ae, zaman: { makara: { beklentiEk: 0.7 }, makaraTurbo: { beklentiEk: 0.35 } },
      sembolYap: id => S.Sembol.olustur(id),
      etiketYap: (metin, k) => (metin[0] === '#' ? sayimDamga(metin.slice(1), k) : sayiYap(Math.round(k.ch * 0.34)).kur(metin).view) });
    tahta.view.position.set(BX, BY); B.addChild(tahta.view);
    tahta.dinle('makaraDurdu', makaraDurdu);
    tahta.dinle('beklenti', b => { if (!G) return; if (b.acik) { tepki('anticipate'); const p = hucre(b.c, 2); G.bak(p.x, p.y); } else { G.birak(); G.bak(null); } });
    tahta.koy(ilkTahta());
    rozetKat = new PX.Container(); rozetKat.label = 'rozet'; B.addChild(rozetKat);       // stamp multiplier badges over the cells
    // posts and deck in front of the board edges
    // a glint of the yard lights runs down each painted post and along the deck (masked by the painting itself, add blend)
    const parlama = (tex, yer, en, boy, rot) => { const m = new PX.Sprite(S.doku.al(tex)); yer(m); B.addChild(m);
      const g = new PX.Sprite(S.Efekt.doku('bant')); g.anchor.set(0.5); g.blendMode = 'add'; g.tint = 0xffd89a; g.alpha = 0.3; g.width = en; g.height = boy; g.rotation = rot; g.mask = m; B.addChild(g); return g; };
    sar.parlama = [];
    for (const s of [-1, 1]) {
      const yer = p => { p.anchor.set(0.5, 0); p.height = POST.h; p.width = POST.h * 81 / 630; p.position.set(BX + s * POST.dx, POST.y); };
      const p = new PX.Sprite(S.doku.al('post')); yer(p); B.addChild(p);
      sar.parlama.push({ g: parlama('post', yer, 70, 260, 1.2), yon: 'y', x: BX + s * POST.dx, a: POST.y - 120, b: POST.y + POST.h + 120, faz: s > 0 ? 0.5 : 0 });
    }
    const deckYer = d => { d.position.set(DECK.x, DECK.y); d.width = DECK.w; d.height = DECK.h; };
    const deck = new PX.Sprite(S.doku.al('deck')); deckYer(deck); B.addChild(deck); sar.deck = deck;
    sar.parlama.push({ g: parlama('deck', deckYer, 90, 300, 0.45), yon: 'x', y: DECK.y + DECK.h / 2, a: DECK.x - 150, b: DECK.x + DECK.w + 150, faz: 0.25 });
    // two amber tow-truck beacons on the post tops; their light turns slowly round the yard behind the truck
    sar.isaretci = [];
    for (const s of [-1, 1]) {
      const x = BX + s * (POST.dx + 2), y = POST.y - 6;
      const huzme = new PX.Sprite(S.Efekt.doku('bant')); huzme.anchor.set(0.5, 1); huzme.blendMode = 'add'; huzme.tint = 0xffa62e; huzme.alpha = 0.2;
      huzme.width = 300; huzme.height = 1100; huzme.position.set(x, y); sar.arkaKat.addChild(huzme);
      const lamba = new PX.Graphics().roundRect(-15, -22, 30, 24, 8).fill(0xffa21e).stroke({ width: 4, color: 0x1a1414 }).rect(-19, 0, 38, 8).fill(0x3a3a46).stroke({ width: 3, color: 0x1a1414 });
      lamba.position.set(x, y); B.addChild(lamba);
      const ic = new PX.Sprite(S.Efekt.doku('bant')); ic.anchor.set(0.5); ic.blendMode = 'add'; ic.tint = 0xffe2a0; ic.width = 40; ic.height = 40; ic.position.set(x, y - 10); B.addChild(ic);
      sar.isaretci.push({ huzme, ic, faz: s > 0 ? Math.PI : 0 });
    }
    // header rail with the ladder tags, the rate badge and the tag counter
    const head = new PX.Sprite(S.doku.al('header')); head.position.set(HEAD.x, HEAD.y); head.width = HEAD.w; head.height = HEAD.h; B.addChild(head); sar.head = head;
    sar.ray = new PX.Container(); B.addChild(sar.ray);
    rayKur(5);
    rozetKur(); sayacKur();
    vincKat = new PX.Container(); vincKat.label = 'vinc'; B.addChild(vincKat);       // chains, hooks, flying tags
    // the lever on the truck's tail and the hyena holding it
    sar.lever = new PX.Sprite(S.doku.al('lever')); sar.lever.anchor.set(LEVER.piv[0] / LEVER.tex[0], LEVER.piv[1] / LEVER.tex[1]); B.addChild(sar.lever);
    G = S.Kukla.olustur(MT, {}); G.boyut(MT.size[0], MT.size[1]);
    sar.hy = new PX.Container(); sar.hy.addChild(G.view); B.addChild(sar.hy);
    G.on('fx', fxOlay);
    ustKat = new PX.Container(); B.addChild(ustKat);
    logo = new PX.Sprite(S.doku.al('logo')); logo.width = 228; logo.height = 228 * 329 / 760; B.addChild(logo);
  }
  function hyYer(p) { sar.hy.position.set(p.x, p.y); sar.hy.scale.set(p.k); sar.hyTaban = p;
    // the lever stands on the deck's right end (on the truck, above the bar's zone); the resting palm lies on the deck beside it
    const lb = { x: DECK.x + DECK.w - 24, y: DECK.y + 10 }; sar.leverB = lb; sar.lever.position.set(lb.x, lb.y); sar.lever.scale.set(LEVER.k * HY.land.k * 0.62);
    sar.leverRest = 0.32; }
  // the symbols the rushing strip may show: never WILD/BONUS/TAG (no made-up near miss), never a seized symbol
  function dolguId(rnd) { const l = REG.slice(durum.level); return l[Math.floor(rnd() * l.length)]; }
  const ilkTahta = () => Array.from({ length: COLS }, (_, c) => Array.from({ length: ROWS }, (_, r) => REG[(c * 3 + r * 7 + 4) % REG.length]));

  // ---- the seizure ladder on the header rail: manila tags with the symbol painted small, stamped SEIZED once towed
  function rayKur(n) {
    const PX = root.PIXI; sar.ray.removeChildren().forEach(c => c.destroy({ children: true }));
    sar.etiketler = [];
    const ids = REG.slice(0, n), w = 82, gap = 96, x0 = BX + 28 - (n - 1) * gap / 2;
    ids.forEach((id, i) => {
      const kap = new PX.Container(); kap.position.set(x0 + i * gap - w * 0.44, HEAD.y + 46); sar.ray.addChild(kap);
      const t = new PX.Sprite(S.doku.al('tag')); t.anchor.set(0.06, 0.5); t.width = w; t.height = w * 207 / 333; kap.addChild(t);
      const s = sp(TEX[id], 40); s.position.set(w * 0.52, 0); kap.addChild(s);
      const dmg = sp('stamp', 74); dmg.position.set(w * 0.48, 2); dmg.rotation = -0.22; dmg.visible = false; kap.addChild(dmg);
      kap.rotation = 0.05; const sal = S.Efekt.ortam.salinan(kap, { genlik: 3.2, periyot: 2.6 + i * 0.37 });
      sar.etiketler.push({ id, kap, t, s, dmg, sal, cx: x0 + i * gap, seized: false });
    });
    rayYaz(durum.level, false);
  }
  function rayYaz(level, anim) {
    for (let i = 0; i < sar.etiketler.length; i++) { const e = sar.etiketler[i], on = i < level; if (e.seized === on) continue; e.seized = on; e.dmg.visible = on; e.s.alpha = on ? 0.45 : 1; e.t.tint = on ? 0xc9b89a : 0xffffff;
      if (on && anim) { e.dmg.scale.set(e.dmg.scale.x * 2.2); const k0 = e.dmg.scale.x / 2.2; S.tween(0.22, (x, k) => e.dmg.scale.set(k0 * (2.2 - 1.2 * S.ease.in(k)))); } }
  }
  // the Overdue rate badge (left end of the rail): the round red badge with the rate in painted digits; it grows with each seizure
  function rozetKur() {
    const PX = root.PIXI, kap = new PX.Container(); kap.position.set(HEAD.x + 52, HEAD.y + 60); blok.addChild(kap);
    const hale = new PX.Sprite(S.Efekt.doku('yumusak')); hale.anchor.set(0.5); hale.blendMode = 'add'; hale.tint = 0xffb21e; hale.width = hale.height = 210; hale.alpha = 0; kap.addChild(hale);
    const b = sp('badge', 104); kap.addChild(b);
    const n = sayiYap(40); kap.addChild(n.view);
    sar.rozet = { kap, b, hale, n, v: 0 };
    rozetYaz(1, false);
  }
  function rozetYaz(v, anim) {
    const r = sar.rozet; if (!r) return; r.v = v; r.n.kur('x' + v); const w = r.n.view.width / (r.n.view.scale.x || 1); r.n.view.scale.set(Math.min(1, 70 / Math.max(1, w)));
    r.n.view.alpha = v > 1 ? 1 : 0.7; r.b.tint = v > 1 ? 0xffffff : 0xc8c8d0; r.hale.alpha = v > 1 ? 0.35 : 0;
    if (anim) { const p = efekt(r.kap.position); S.Efekt.patlat('kivilcim', p.x, p.y, { adet: 16, renk: [0xffffff, 0xffb21e] }); S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 110 * durum.s, renk: 0xffb21e, sure: 0.4 });
      return S.tween(0.5, (e, k) => r.kap.scale.set(k < 0.3 ? 1 + 0.6 * (k / 0.3) : 1.6 - 0.6 * S.ease.back((k - 0.3) / 0.7))).then(() => r.kap.scale.set(1)); }
    return Promise.resolve();
  }
  // the SEIZED tag counter (right end of the rail): one small red tag per tag needed, lit as they are collected
  function sayacKur() {
    const PX = root.PIXI, kap = new PX.Container(); kap.position.set(HEAD.x + HEAD.w - 60, HEAD.y + 60); kap.visible = false; blok.addChild(kap);
    sar.sayac = { kap, pips: [] };
  }
  function sayacYaz(got, need, anim) {
    const c = sar.sayac; if (!c) return; durum.got = got; durum.need = need;
    if (c.pips.length !== need) { c.kap.removeChildren().forEach(x => x.destroy()); c.pips = [];
      for (let i = 0; i < need; i++) { const s = sp('seized', 46); s.position.set(0, (i - (need - 1) / 2) * 30); s.rotation = -0.18 + 0.12 * i; c.kap.addChild(s); c.pips.push(s); } }
    c.kap.visible = need > 0 && durum.bonus && durum.level < durum.maxLevel;
    c.pips.forEach((s, i) => { const on = i < got; s.tint = on ? 0xffffff : 0x55505a; s.alpha = on ? 1 : 0.55;
      if (on && anim && i === got - 1) { const k0 = 46 / s.texture.width; S.tween(0.3, (e, k) => s.scale.set(k0 * (1 + 0.5 * Math.sin(Math.PI * k)))); } });
  }
  const sayacNokta = i => { const c = sar.sayac, s = c.pips[i]; return s ? { x: c.kap.x + s.x, y: c.kap.y + s.y } : { x: c.kap.x, y: c.kap.y }; };

  // ---- stamp multiplier badges over the cells (WILD x2 .. x25); sticky ones stay until the bonus ends
  const rozetler = new Map();
  function damgaRozet(c, r, m, kalici) {
    const PX = root.PIXI, k = c + ',' + r; let o = rozetler.get(k);
    if (!o) { const kap = new PX.Container(); const p = hucre(c, r); kap.position.set(p.x + CELL * 0.27, p.y - CELL * 0.3); rozetKat.addChild(kap);
      const g = new PX.Graphics().circle(0, 0, 19).fill(0xe23b2e).stroke({ width: 4, color: 0x1a1414 }); kap.addChild(g);
      const n = sayiYap(22); kap.addChild(n.view); o = { kap, n, m: 0, kalici: false }; rozetler.set(k, o); }
    o.kalici = o.kalici || !!kalici;
    if (o.m !== m) { o.m = m; o.n.kur('x' + m); const w = o.n.view.width / (o.n.view.scale.x || 1); o.n.view.scale.set(Math.min(1, 30 / Math.max(1, w)));
      const k0 = 1; S.tween(0.26, (e, q) => { if (!o.kap.destroyed) o.kap.scale.set(k0 * (1 + 0.6 * Math.sin(Math.PI * q))); }); }
    return o;
  }
  function rozetTemizle(hepsi) { for (const [k, o] of [...rozetler]) if (hepsi || !o.kalici) { rozetler.delete(k); o.kap.destroy({ children: true }); } }

  // ---- ambient life (on the ambient clock: turbo never speeds it up). Big, slow and readable.
  function yasamKur() {
    let t = 0;
    S.every(dt => {
      t += dt / 1000;
      // the yard pans slowly; the beacon wedges sweep; a sheen crosses the bed floor
      if (sar.bgTaban) { const b = sar.bgTaban; sar.bg.position.set(b.x + Math.sin(t / 23 * Math.PI * 2) * 22 * b.k, b.y + Math.sin(t / 31 * Math.PI * 2) * 6 * b.k); sar.bg.scale.set(b.s * (1.04 + 0.015 * Math.sin(t / 29 * Math.PI * 2))); }
      sar.isik.children.forEach((b, i) => { const a = t * 0.35 + i * Math.PI; b.rotation = Math.sin(a) * 0.9; b.alpha = 0.08 + 0.06 * (0.5 + 0.5 * Math.cos(a * 2)); });
      const k2 = (t % 7.5) / 7.5; sar.sheen.x = IC.x - 220 + (IC.w + 440) * k2; sar.sheen.y = BY;
      if (sar.rozet && sar.rozet.v > 1) sar.rozet.hale.alpha = 0.3 + 0.12 * Math.sin(t * 2.4);
      // beacons turn once every 3.6 s (opposite phases); glints cross the posts and the deck; the logo breathes
      for (const b of sar.isaretci) { const a = t / 3.6 * Math.PI * 2 + b.faz; b.huzme.rotation = a; b.ic.alpha = 0.35 + 0.45 * Math.max(0, Math.cos(a)); }
      for (const g of sar.parlama) { const k = ((t / 3.4 + g.faz) % 1), v = g.a + (g.b - g.a) * k; if (g.yon === 'y') g.g.position.set(g.x, v); else g.g.position.set(v, g.y); }
      if (logo && sar.logoS) { const q = 1 + 0.03 * Math.sin(t / 3.2 * Math.PI * 2); logo.scale.set(sar.logoS[0] * q, sar.logoS[1] * q); logo.rotation = 0.012 * Math.sin(t / 4.1 * Math.PI * 2); }
      leverTakip();
    }, { ambient: true });
    // floodlight glows behind the bed flicker softly
    sar.flood.push(S.Efekt.ortam.titrekIsik(160, 300, { yaricap: 190, renk: 0xffc070, guc: 0.32, katman: sar.arkaKat }));
    sar.flood.push(S.Efekt.ortam.titrekIsik(1110, 210, { yaricap: 170, renk: 0xffc070, guc: 0.25, katman: sar.arkaKat }));
    // every 8-14 s something happens in the yard: a stray tag flutters across, or the hyena tosses his keys
    S.Efekt.ortam.yasam({ aralik: [8, 14], ilk: 4, olaylar: [{ agirlik: 1, yap: () => ucanEtiket() }] });
  }
  function ucanEtiket() {
    const PX = root.PIXI, s = sp('seized', 46); const y0 = 170 + Math.random() * 120; s.position.set(-60, y0); sar.arkaKat.addChild(s);
    return S.tween(7, (e, k) => { if (s.destroyed) return; s.x = -60 + 1400 * k; s.y = y0 + Math.sin(k * Math.PI * 4) * 26 - 60 * k; s.rotation = Math.sin(k * Math.PI * 6) * 0.5; s.alpha = Math.min(1, k * 8, (1 - k) * 8); }, S.ease.lin, { ambient: true })
      .then(() => s.destroy());
  }
  // the lever's knob follows the hyena's palm while the hand is on it; when the hand leaves, the lever springs back
  function leverTakip() {
    if (!G || !sar.leverB || G.view.destroyed) return;
    const p = kuklaBlok(G, 'palm'), B = sar.leverB, L = (LEVER.piv[1] - LEVER.knob[1]) * sar.lever.scale.y;
    if (!p) return;
    const a = Math.atan2(p.x - B.x, -(p.y - B.y)), d = Math.hypot(p.x - B.x, p.y - B.y);
    // a pull (fx 'lever' of the seize clip) overrides; else the knob follows a palm within reach, else the lever rests
    const hedef = sar.leverCek != null ? sar.leverCek : Math.abs(d - L) < L * 0.22 && a > -0.75 && a < 0.75 ? a : sar.leverRest;
    sar.lever.rotation += (hedef - sar.lever.rotation) * 0.35;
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
    blok.scale.set(s); blok.position.set(f.x + f.w / 2 - (K.x + K.w / 2) * s, f.y + f.h - (K.y + K.h) * s);
    durum.s = s;
    // the yard painting covers the whole window (its own pan never shows an edge: +6 % margin)
    const bs = Math.max(V.w / 1536, V.h / 864) * 1.08; sar.bgTaban = { x: V.x + V.w / 2, y: V.y + V.h / 2, s: bs, k: bs };
    sar.bg.scale.set(bs); sar.bg.position.set(sar.bgTaban.x, sar.bgTaban.y);
    sar.isik.position.set(V.x + V.w * 0.5, V.y + V.h * 0.98); sar.isik.scale.set(Math.max(V.w, V.h) / 1280);
    hyYer(prt ? HY.port : HY.land);
    sar.deck.visible = true;
    // the logo: top-left of the visible area, a clear margin, never over the rail
    const ax = x => (x - blok.x) / s, ay = y => (y - blok.y) / s;
    const pay = Math.max(V.h * 0.02, 8) / s;
    const lk = prt ? Math.min(1.3, (V.w * 0.42) / (228 * s)) : 1;
    logo.width = 228 * lk; logo.height = 228 * 329 / 760 * lk;
    logo.position.set(ax(V.x) + pay, ay(V.y) + pay);
    if (!prt) { const yer = HEAD.x - 10 - logo.x; if (logo.width > yer) { const q = Math.max(0.55, yer / logo.width); logo.width *= q; logo.height *= q; } }
    sar.logoS = [logo.scale.x, logo.scale.y];
    SO.serbest = f;
    if (S.MANUAL) S.ciz();
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  function kutuCss(r) {
    const Y = S.yerlesim; if (!Y || !blok) return null; const s = blok.scale.x * Y.k, x = Y.x + blok.x * Y.k, y = Y.y + blok.y * Y.k;
    return { x: x + r.x * s, y: y + r.y * s, w: r.w * s, h: r.h * s, olcek: s, hucre: CELL * s };
  }
  const kutu = () => kutuCss(durum.port ? KUTU.port : KUTU.land);
  // the board's frame = the truck bed, from the rail's top to the deck's bottom
  const tahtaKutu = () => kutuCss({ x: DECK.x, y: HEAD.y, w: DECK.w, h: DECK.y + DECK.h - HEAD.y });
  const acikKutu = () => kutuCss({ x: BX - BW / 2, y: BY - BH / 2, w: BW, h: BH });

  // =====================================================================================================================
  // 3. the event player
  // =====================================================================================================================
  function tepki(d, o) { if (!G) return null; SO.tepkiSay[d] = (SO.tepkiSay[d] || 0) + 1; return G.tepki(d, o); }
  const lambaSay = gorunen => gorunen.filter(Boolean).reduce((n, col) => n + col.filter(x => x === 'BONUS').length, 0);
  // tension only from what is on screen: the reels after the one that shows the 2nd BONUS slow down (reveal.lamps)
  function beklentiKurali(e) {
    if (e.gameType === 'freegame' && st.bonus === 'repo') return null;
    const on = []; let n = 0; for (let c = 0; c < COLS; c++) { on.push(n); n += (e.lamps && e.lamps[c]) || 0; }
    return { kosul: (gorunen, c) => (e.lamps ? on[c] >= 2 : lambaSay(gorunen) >= 2), tut: id => id === 'BONUS' };
  }
  function makaraDurdu(ev) {
    if (!st) return; const ids = ev.ids || [], c = ev.c;
    const b = ids.filter(x => x === 'BONUS').length;
    if (b) { st.lamba += b; ses('bonus_land', { semis: (st.lamba - 1) * 2 }); if (st.lamba === 2 && !durum.bonus) tepki('anticipate'); }
    else if (ids.includes('WILD')) ses('land_wild');
    else if (ids.includes('TAG')) ses('tag_land', { vol: 0.8 });
    else if (ids.some(x => /^H/.test(x))) ses('land_high', { vol: 0.7, semis: c * 0.5 });
    const p = hucre(c, 2); G.bak(p.x, p.y);
  }
  const cackle = () => { const t = S.saat.ambient; if (t - sonCackle < 8000) return false; sonCackle = t; return true; };

  const OLAY = {
    // Final Notice: the envelope flies in, 10 and J are seized on the rail, three reels are marked for the big stamps
    async notice(e) {
      ses('transition_in', { vol: 0.7 }); tepki('bonus');
      const PX = root.PIXI, env = sp('envelope', 150); vincKat.addChild(env); env.position.set(BX, -120);
      await S.tween(0.5 * yavas(), (x, k) => { env.y = -120 + (BY - 40 + 120) * S.ease.back(k); env.rotation = (1 - k) * 0.6; });
      const ad = sp('ad_notice', 420); ad.position.set(BX, BY + 70); ustKat.addChild(ad); ad.alpha = 0;
      S.tween(0.3, (x, k) => { ad.alpha = k; ad.scale.set((420 / ad.texture.width) * (1.6 - 0.6 * k)); });
      ses('stamp_slam'); S.Efekt.sarsinti(5, 0.25);
      durum.level = e.level; rayYaz(e.level, true);
      const isaret = (e.reels || []).map(c => { const p = efekt(hucre(c, 2)); return S.Efekt.hale(p.x, p.y, { yaricap: 120 * durum.s, renk: 0xe23b2e, nabiz: 2.4 }); });
      await S.wait(0.9 * yavas());
      S.tween(0.3, (x, k) => { env.alpha = 1 - k; ad.alpha = 1 - k; }).then(() => { env.destroy(); ad.destroy(); });
      st.isaret = isaret;
    },
    async reveal(e, sonraki, hooks) {
      const free = e.gameType === 'freegame';
      if (!free) hooks.spinStart({ first: st.ilk, free: false });
      st.ilk = false; st.sonTahta = e; st.lamba = 0; antSay = 0; gosterGen++;
      tahta.kazancTemizle(true); tutarKaldir(); rozetTemizle(false); S.saat.slam(false); st.slam = false;
      antSifir(); if (root.Ses) root.Ses.dur('anticipation', 0.08);
      if (e.level != null && e.level !== durum.level) { durum.level = e.level; rayYaz(e.level, false); }
      if (G.durum === 'idle' || G.durum === 'react_small') tepki('spin');
      ses('spin_start', { vol: 0.6 });
      await tahta.don(e.board, { turbo: durum.turbo > 0 || durum.hizli, beklenti: durum.turbo === 2 ? null : beklentiKurali(e) });
      antSifir(); if (root.Ses) root.Ses.dur('anticipation', 0.08);
      G.bak(null);
      if (st.isaret) { for (const h of st.isaret) if (h && h.kapat) h.kapat(0.3); st.isaret = null; }
      // the LATE FEE stamps: the hyena slams every new stamp onto the board (the signature event); sticky ones keep their badge
      const yeni = (e.wilds || []).filter(w => !w[3]);
      if (yeni.length) await damgala(yeni);
      for (const w of e.wilds || []) if (w[3]) damgaRozet(w[0], w[1], w[2], true);
      if (!sonraki || sonraki.type !== 'win') {
        if (!free && (!sonraki || sonraki.type === 'finalWin')) {
          kayipSeri++; bosSay++;
          if (kayipSeri >= 4 && Math.random() < 0.4) { kayipSeri = 0; tepki('sad'); }
          // the first minute shows what the bonus does: every 5th empty spin the hyena reaches for a symbol with a SEIZED tag,
          // the tag flutters down onto it and slips off (decoration: nothing on the board changes)
          else if (bosSay % 5 === 3) tease(e.board);
        }
        hooks.spinEnd({ win: 0, total: st.toplam });
        if (st.slam) S.saat.slam(false);
      }
    },
    // every path lights up; in a bonus the Overdue rate badge flies onto the paths' sum and stamps it
    async win(e, sonraki, hooks) {
      kayipSeri = 0;
      const x = e.spinWin / 100, paths = e.paths || [];
      const kz = tahta.kazanc(paths.map(p => ({ hucreler: p.cells, tur: 'kume', renk: p.n >= 5 ? 0xffd21e : 0xffb21e, izYap: () => null })), { turbo: durum.turbo > 0 });
      tepki(x >= 20 ? 'react_big' : 'react_small');
      ses(x >= 20 ? 'win_big' : x >= 2 ? 'win_mid' : 'win_small', { tier: x >= 50 ? 4 : x >= 20 ? 3 : x >= 2 ? 2 : 1 });
      const raw = Math.min(e.raw, E.WINCAP), son = Math.min(E.WINCAP, st.toplam + e.spinWin) - st.toplam, ara = Math.min(raw, son);
      tutarYaz(0, e.rate > 1 ? 44 : 50);
      if (e.rate > 1 && ara > 0 && ara < son) { hooks.win({ total: st.toplam + ara }); await S.wait(0.45 * yavas()); await oranUygula(e.rate); }
      st.toplam = Math.min(E.WINCAP, st.toplam + e.spinWin); hooks.win({ total: st.toplam });
      await S.wait(0.35 * yavas());
      await kz;
      hooks.spinEnd({ win: e.spinWin, total: st.toplam });
      if (st.slam) S.saat.slam(false);
      kazancGoster(paths);
    },
    // BONUS beacons that start the night; on the Mystery Lot spin they are counted 1, 2, 3 ... (the count is the outcome)
    async trigger(e) {
      tepki('bonus'); ses('bonus_trigger', { semis: Math.max(0, e.count - 3) * 2 });
      const vurgu = e.cells.map(([c, r]) => { const p = efekt(hucre(c, r)); return S.Efekt.hale(p.x, p.y, { yaricap: 70 * durum.s, renk: 0xffb21e, nabiz: 2.2 }); });
      const kz = tahta.kazanc({ hucreler: e.cells, tur: 'kume', renk: 0xffb21e, izYap: () => null });
      if (st.ctx.mode === 'mysterylot') await lambaSayim(e.cells);
      await kz; await S.wait(0.3);
      for (const h of vurgu) if (h && h.kapat) h.kapat(0.3);
    },
    async fsTrigger(e, sonraki, hooks) {
      st.bonus = e.kind; durum.tur = e.kind; st.fsBekleyen = e; st.girisGecti = false; gosterGen++;
      if (root.Ses && root.Ses.isit) root.Ses.isit(['bonus_card', 'transition_in', 'transition_out', e.kind === 'repo' ? 'music:hidden' : 'music:bonus', 'lever_pull', 'chain_drop', 'hook_lift', 'rate_up', 'tag_fly', 'tag_count', 'hyena_cackle', 'truck_engine']);
      await hooks.bonusStart({ kind: e.kind, spins: e.spins });
      if (!st.girisGecti) { await perde(RENK[e.kind] || 0xffb21e, () => { girisKaldir(); tahtaGec(e); }); muzik(e.kind === 'repo' ? 'hidden' : 'bonus'); }
      st.fsBekleyen = null;
      tepki('bonus');
    },
    fsSpin(e, sonraki, hooks) { hooks.fsSpin({ left: e.left }); hooks.spinStart({ first: false, free: true }); },
    // Impound / Repo King: the sticky stamps gain interest (+1 each): the hyena taps the board, every badge ticks up
    async interest(e) {
      tepki('interest');
      await S.wait(0.28 * yavas());
      ses('tag_count', { semis: 5, vol: 0.8 });
      for (let i = 0; i < e.stamps.length; i++) { const [c, r, m] = e.stamps[i]; damgaRozet(c, r, m, true); const p = efekt(hucre(c, r)); S.Efekt.patlat('isilti', p.x, p.y, { adet: 6, renk: [0xffffff, 0xe23b2e] }); }
      await S.wait(0.3 * yavas());
    },
    // new stamps of this spin stay where they landed
    async stick(e) {
      for (const [c, r, m] of e.stamps) { tahta.yapistir(c, r, 'WILD'); damgaRozet(c, r, m, true); const p = efekt(hucre(c, r)); S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 60 * durum.s, renk: 0xe23b2e, sure: 0.3 }); }
      ses('stamp_slam', { vol: 0.6, semis: -3 });
      await S.wait(0.25 * yavas());
    },
    // SEIZED tags landed: they fly to the rail's counter
    async seize(e) {
      sayacYaz(Math.max(0, e.got - e.cells.length), e.need, false); sar.sayac.kap.visible = true;
      const isler = e.cells.map(([c, r], i) => S.wait(i * 0.12 * yavas()).then(async () => {
        const PX = root.PIXI, s = sp('seized', 60), p = hucre(c, r); vincKat.addChild(s); s.position.set(p.x, p.y);
        ses('tag_fly', { semis: i * 2 });
        const hedef = sayacNokta(Math.min(e.need, e.got - e.cells.length + i + 1) - 1);
        await S.tween(0.5 * yavas(), (x, k) => { const u = S.ease.inOut(k); s.x = p.x + (hedef.x - p.x) * u; s.y = p.y + (hedef.y - p.y) * u - Math.sin(Math.PI * k) * 120; s.rotation = k * 1.2; s.scale.set((60 / s.texture.width) * (1 - 0.25 * k)); });
        s.destroy(); ses('tag_count', { semis: i * 2 }); SO.sayac.etiket++;
        sayacYaz(Math.min(e.need, e.got - e.cells.length + i + 1), e.need, true);
      }));
      await Promise.all(isler);
    },
    // the extra bonus: the hyena pulls the lever, the chains drop, every symbol of the seized kind is hooked and lifted away
    async seized(e, sonraki, hooks) { await haciz(e); },
    async addSpins(e, sonraki, hooks) {
      ses('retrigger'); tepki('bonus');
      await tahta.kazanc({ hucreler: e.cells, tur: 'kume', renk: 0xffb21e, izYap: () => null });
      if (e.add > 0) hooks.retrigger({ added: e.add, left: e.left });
    },
    // Repo King / Final Notice floor: the debt is collected in full (the book says how much is added)
    async topUp(e, sonraki, hooks) {
      tepki('react_small'); ses('topup_cash');
      const p = kuklaBlok(G, 'palm'); if (p) { const q = efekt(p); S.Efekt.patlat('kivilcim', q.x, q.y, { adet: 14, renk: [0xffffff, 0xffd21e] }); }
      tutarYaz(0, 46);
      st.toplam = Math.min(E.WINCAP, st.toplam + e.add); hooks.win({ total: st.toplam });
      await S.wait(0.9);
    },
    wincap(e, sonraki, hooks) { st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); tepki('react_big', { oncelik: 9 }); S.Efekt.sarsinti(12, 0.5); },
    async fsEnd(e, sonraki, hooks) {
      if (st.gec) { S.saat.skip(false); tahta.kazancTemizle(true); if (st.sonTahta) tahta.koy(st.sonTahta.board); }
      tutarKaldir();
      const kart = hooks.bonusEnd({ kind: st.bonus, win: e.win, total: st.toplam, skipped: st.gec, capped: st.tavan });
      await kart;
      if (st.tabanda) { st.tabanda = false; muzik('base'); tepki('idle', { oncelik: 9 }); } else await bonusCikis();
      st.bonus = null; st.gec = false; st.kartli = true;
    },
    async finalWin(e, sonraki, hooks) { const kart = hooks.final({ win: e.win }); if (st.kartli) await kart; else await kutla(e.win / 100, kart); },
  };

  // ---- the LATE FEE stamp: the hyena's hand slams down at the board's right edge, the stamp flies from his palm onto its cell
  async function damgala(wilds) {
    SO.sayac.damga += wilds.length;                                         // counts stamps, not stamp calls
    const hz = yavas();
    tepki('stamp', { oncelik: 5 });
    await S.wait(0.4 * hz);
    const el = kuklaBlok(G, 'palm') || { x: 900, y: 420 };
    await Promise.all(wilds.map(([c, r, m], i) => S.wait(i * 0.1 * hz).then(async () => {
      const p = hucre(c, r), s = sp('stamp', 90); vincKat.addChild(s); s.rotation = -0.2;
      const a = efekt(el), b = efekt(p);
      await S.Efekt.uc(a, b, { sprite: s, sure: 0.28 * hz, yay: 60, renk: 0xe23b2e, patlama: false, katman: S.katman.efekt });
      s.destroy();
      ses('stamp_slam', { semis: i }); S.Efekt.sarsinti(4, 0.18);
      S.Efekt.patlat('toz', b.x, b.y, { adet: 6, renk: 0xd8cbb4 }); S.Efekt.sokHalkasi(b.x, b.y, { yaricap: 70 * durum.s, renk: 0xe23b2e, sure: 0.3 });
      damgaRozet(c, r, m, false);
    })));
    await S.wait(0.2 * hz);
  }

  // ---- the first-minute tease: a SEIZED tag flutters onto a symbol and slips off (decoration only)
  function tease(board) {
    if (durum.bonus || !board) return; SO.sayac.tease++;
    tepki('tease');
    const c = 5, r = 1 + Math.floor(Math.random() * 3), p = hucre(c, r), s = sp('seized', 58); vincKat.addChild(s);
    const a = kuklaBlok(G, 'palm') || { x: 930, y: 400 };
    S.wait(0.55).then(() => S.tween(0.5, (x, k) => { if (s.destroyed) return; s.x = a.x + (p.x - a.x) * k; s.y = a.y + (p.y - a.y) * k - Math.sin(Math.PI * k) * 50; s.rotation = k * 0.8; }, S.ease.inOut, { ambient: true }))
      .then(() => S.tween(0.9, (x, k) => { if (s.destroyed) return; s.y = p.y + 140 * k * k; s.rotation = 0.8 + k * 2; s.alpha = 1 - k; }, S.ease.lin, { ambient: true }))
      .then(() => s.destroy());
  }

  /* ---- the extra bonus on screen (TASARIM §5): lever, chains, hooks, removal, refill, rail stamp, rate badge, caption.
     Normal ~2.6 s; turbo ~1.2 s; super turbo / slam: the rail stamp and the badge only. Visual only: the book already moved on. */
  async function haciz(e) {
    SO.sayac.haciz++;
    const hz = yavas(), hizli = durum.turbo === 2 || st.slam || st.gec;
    const board = st.sonTahta && st.sonTahta.board, hedef = [];
    if (board) for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (board[c][r] === e.sym) hedef.push([c, r]);
    st.levelYeni = e.level;
    if (!hizli) {
      tepki('seize', { oncelik: 9 });
      await S.wait(0.42 * hz);
      ses('lever_pull'); if (cackle()) S.wait(0.18).then(() => ses('hyena_cackle'));
      await S.wait(0.2 * hz);
      ses('chain_drop');
      // one chain per column, left to right 60 ms apart; the hook goes down to the lowest target, every target of the column is
      // hooked on the way up and rides off the top of the screen
      const kol = {}; for (const [c, r] of hedef) (kol[c] = kol[c] || []).push(r);
      const kolonlar = Object.keys(kol).map(Number).sort((a, b) => a - b);
      const doldur = REG.slice(e.level);
      await Promise.all(kolonlar.map((c, i) => S.wait(i * 0.06 * hz).then(() => kanca(c, kol[c], hz, doldur))));
      ses('refill_thud', { vol: 0.7 });
    }
    durum.level = e.level; rayYaz(e.level, true); ses('stamp_slam', { semis: 2 });
    const eski = durum.rate; durum.rate = e.rate;
    if (e.rate !== eski) { ses('rate_up', { semis: Math.min(8, e.level * 2) }); await rozetYaz(e.rate, true); }
    sayacYaz(e.got, durum.need, false);
    if (durum.level >= durum.maxLevel) sar.sayac.kap.visible = false;
    if (!hizli) await yazi(e.sym, e.rate, hz);
  }
  // one chain + hook for a column: down to the lowest target, the symbols ride up with it and leave the screen
  async function kanca(c, satirlar, hz, doldur) {
    SO.sayac.kanca++;
    const PX = root.PIXI, x = hucre(c, 0).x, y0 = HEAD.y + HEAD.h - 8, alt = Math.max(...satirlar), yA = hucre(c, alt).y - CELL * 0.18;
    const zincir = new PX.Graphics(); vincKat.addChild(zincir);
    const hk = new PX.Sprite(S.doku.al('hook')); hk.anchor.set(0.5, 0.08); hk.width = 46; hk.height = 46 * 336 / 189; vincKat.addChild(hk);
    const ciz = y => { zincir.clear(); for (let yy = y0; yy < y - 6; yy += 13) zincir.ellipse(x, yy + 6, (Math.floor((yy - y0) / 13) % 2) ? 3 : 6, 7).stroke({ width: 3.5, color: 0x1a1414 }).ellipse(x, yy + 6, (Math.floor((yy - y0) / 13) % 2) ? 1.5 : 4, 5).stroke({ width: 1.6, color: 0xc8d0dc }); hk.position.set(x, y - 6); };
    ciz(y0);
    await S.tween(0.3 * hz, (e, k) => ciz(y0 + (yA - y0) * S.ease.quadIn(k)));
    ses('hook_lift', { semis: c });
    // each target cell is swapped for a refill symbol; the old symbol's container rides the hook up and out
    const ucan = [];
    await Promise.all(satirlar.map(r => tahta.degistir(c, r, doldur[Math.floor(Math.random() * doldur.length)], { anim: async ({ eskiKap, yeniKap }) => {
      const ex = eskiKap.x, ey = eskiKap.y; yeniKap.alpha = 0; ucan.push({ k: eskiKap, ey, r });
      await S.tween(0.5 * hz, (e, k) => { const u = S.ease.quadIn(k), d = (yA - y0 + 260) * u; eskiKap.y = ey - d; eskiKap.rotation = Math.sin(k * 9 + r) * 0.08 * k; ciz(yA - d); });
      eskiKap.y = ey; eskiKap.rotation = 0;
      // the refill drops in from the rail
      yeniKap.alpha = 1; const yy = yeniKap.y; yeniKap.y = yy - 120;
      await S.tween(0.22 * hz, (e, k) => { yeniKap.y = yy - 120 * (1 - S.ease.quadIn(k)); });
      yeniKap.y = yy;
    } })));
    zincir.destroy(); hk.destroy();
    const p = efekt({ x, y: y0 }); S.Efekt.patlat('isilti', p.x, p.y, { adet: 6, renk: [0xffffff, 0xffd21e] });
  }
  // the caption: the painted SEIZED! stamp with the towed symbol and the new rate in painted digits
  async function yazi(sym, rate, hz) {
    const PX = root.PIXI, kap = new PX.Container(); kap.position.set(BX, BY); ustKat.addChild(kap);
    const band = new PX.Sprite(S.Efekt.doku('yumusak')); band.anchor.set(0.5); band.tint = 0x0a0e18; band.width = 640; band.height = 260; band.alpha = 0.6; kap.addChild(band);
    const ad = sp('ad_seized', 330); ad.position.set(-40, -20); ad.rotation = -0.08; kap.addChild(ad);
    const ic = sp(TEX[sym], 96); ic.position.set(190, -24); kap.addChild(ic);
    const n = sayiYap(56).kur('x' + rate); n.view.position.set(10, 74); kap.addChild(n.view);
    await S.tween(0.25, (e, k) => { kap.alpha = k; kap.scale.set(1.5 - 0.5 * S.ease.out(k)); });
    S.Efekt.sarsinti(5, 0.2);
    await S.wait(0.75 * hz);
    await S.tween(0.25, (e, k) => { kap.alpha = 1 - k; });
    kap.destroy({ children: true });
  }

  /* ---- after the spin: the win signs go within ~2 s (one round path by path when there are several, then fade) */
  async function kazancGoster(paths) {
    const gen = ++gosterGen, ok = () => gen === gosterGen && !st.gec;
    const kisa = durum.turbo > 0 || durum.hizli || !!(st && st.ctx && st.ctx.auto);
    const W = t => S.wait(t, { ambient: true });
    await W(kisa ? 0.25 : 0.5); if (!ok()) return;
    const n = paths.length, adim = Math.min(0.4, 1.0 / Math.max(1, n));
    if (!kisa && n >= 2 && adim >= 0.2) {
      for (const p of paths) {
        if (!ok()) return;
        const set = new Set(p.cells.map(([c, r]) => c + ',' + r));
        for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) tahta.karart(c, r, !set.has(c + ',' + r));
        await W(adim);
      }
      if (!ok()) return;
    }
    tahta.kazancTemizle(false); tutarKaldir();
  }

  // ---- the board's amount sign: mirrors the bar's visible field (WIN, or TOTAL in a bonus) every frame
  function barMetin() {
    try { const d = root.document, tot = d.querySelector('[data-ui="bar-total"]');
      const alan = tot && tot.getClientRects().length && root.getComputedStyle(tot).display !== 'none' ? 'bar-total-value' : 'bar-win-value';
      const e = d.querySelector('[data-ui="' + alan + '"]'); return e ? ((e.getAttribute('aria-label') || e.textContent || '').replace(/[^0-9.,]/g, '')) : ''; } catch (e) { return ''; }
  }
  function tutarYaz(v, h) {
    tutarKaldir();
    const n = sayiYap(h, { bicim: x => SO.para(Math.round(x)) }); n.kur(barMetin() || ''); n.view.visible = !!barMetin(); n.view.position.set(BX, BY + 40); ustKat.addChild(n.view); tutar = n;
    let son = n.metin, gozcu = null;
    const esle = () => { if (n.view.destroyed) { if (gozcu) gozcu.disconnect(); return; } const m = barMetin(), vis = !!m, deg = n.view.visible !== vis || (m && m !== son);
      n.view.visible = vis; if (m && m !== son) { son = m; n.kur(m); } if (deg && S.app) { try { S.app.render(); } catch (e) {} } };
    try { const bar = root.document.querySelector('[data-ui="bar"]'); if (bar && root.MutationObserver) { gozcu = new root.MutationObserver(esle); gozcu.observe(bar, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'class', 'hidden', 'style'] }); } } catch (e) {}
    const yk = n.yokEt; n.yokEt = () => { if (gozcu) gozcu.disconnect(); yk(); };
    n.view.scale.set(0.4); S.tween(0.22, (e, k) => { if (!n.view.destroyed) n.view.scale.set(0.4 + 0.6 * S.ease.back(k)); });
    return n;
  }
  function tutarKaldir() { const n = tutar; tutar = null; if (n) S.tween(0.2, (e, k) => { if (!n.view.destroyed) n.view.alpha = 1 - k; }, S.ease.lin, { ambient: true }).then(() => n.yokEt()); }
  // the Overdue rate: a copy of the badge rises off the rail, flies onto the amount and stamps it
  async function oranUygula(rate) {
    const PX = root.PIXI, kap = new PX.Container(), r = sar.rozet; kap.addChild(sp('badge', 104)); const n = sayiYap(40).kur('x' + rate); kap.addChild(n.view); ustKat.addChild(kap);
    const from = { x: r.kap.x, y: r.kap.y }, to = { x: BX, y: BY - 20 }; kap.position.set(from.x, from.y);
    await S.tween(0.45 * yavas(), (e, k) => { kap.position.set(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k - Math.sin(Math.PI * k) * 80); kap.scale.set(1 + 0.4 * k); }, S.ease.inOut);
    ses('stamp_slam', { semis: 4 });
    const p = efekt(to); S.Efekt.patlat('kivilcim', p.x, p.y, { adet: 16, renk: [0xffffff, 0xffb21e] });
    S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 130 * durum.s, renk: 0xffb21e, sure: 0.4 });
    S.tween(0.3, (e, k) => { kap.scale.set(1.4 + 0.3 * k); kap.alpha = 1 - k; }).then(() => kap.destroy({ children: true }));
    await S.wait(0.15 * yavas());
  }
  // Mystery Lot: the beacons that landed are counted on the board, reel by reel, with a rising stamp
  async function lambaSayim(cells) {
    const pos = cells.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), hz = yavas();
    SO.sayac.lambaSay = 0;
    for (let i = 0; i < pos.length; i++) {
      if (st.gec) break; const [c, r] = pos[i];
      tahta.etiket(c, r, '#' + (i + 1), { dy: 0 });
      ses('bonus_land', { semis: i * 2 }); SO.sayac.lambaSay = i + 1;
      const q = efekt(hucre(c, r)); S.Efekt.sokHalkasi(q.x, q.y, { yaricap: 60 * durum.s, renk: 0xffb21e, sure: 0.3 });
      await S.wait(0.3 * hz);
    }
    if (pos.length >= 5) S.Efekt.sarsinti(7, 0.35);
    await S.wait(0.45 * hz);
  }

  /* oynat(round, hooks, ctx): plays one round's events in order. round.events is the engine's book. */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [];
    st = { toplam: 0, ilk: true, bonus: null, tavan: false, gec: false, slam: false, kartli: false, sonTahta: null, ctx: ctx || {}, lamba: 0 };
    durum.mesgul = true; SO.sayac.tur++; S.saat.skip(false); S.saat.slam(false);
    if (!durum.bonus && durum.level) { durum.level = 0; rayYaz(0, false); }
    if (st.ctx.mode === 'mysterylot') S.Efekt.gecis.renk(0x7a3fd0, { guc: 0.12, vinyet: 0.35, sure: 0.4 });
    try {
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i];
        // a skipped bonus is NOT played faster: what is left is only added up, then the total card (shell rule)
        if (st.gec && st.bonus && e.type !== 'fsEnd') {
          if (e.type === 'win') st.toplam = Math.min(E.WINCAP, st.toplam + e.spinWin);
          else if (e.type === 'topUp') st.toplam = Math.min(E.WINCAP, st.toplam + e.add);
          else if (e.type === 'wincap') { st.tavan = true; st.toplam = e.win; }
          else if (e.type === 'reveal') st.sonTahta = e;
          else if (e.type === 'seized') { durum.level = e.level; durum.rate = e.rate; rayYaz(e.level, false); rozetYaz(e.rate, false); }
          continue;
        }
        const h = OLAY[e.type]; say(e.type);
        if (h) await h(e, ev[i + 1], hooks); else console.warn('sahne-oyun: no handler for event "' + e.type + '"');
      }
    } finally {
      durum.mesgul = false; S.saat.skip(false); S.saat.slam(false); if (kutlama) kutlaBitir();
      if (st.ctx.mode === 'mysterylot' && !durum.bonus) S.Efekt.renkKatmani().sifirla(0.4);
      if (st.isaret) { for (const h of st.isaret) if (h && h.kapat) h.kapat(0.3); st.isaret = null; }
    }
  }

  // =====================================================================================================================
  // 4. transitions and celebrations
  // =====================================================================================================================
  const muzik = ad => { if (root.Ses) root.Ses.muzik(ad); };
  // a dust curtain: the truck's dust blooms from the deck and fills the window, the scene changes behind it, it blows away
  async function perde(renk, orta) {
    const PX = root.PIXI, V = S.yerlesim.gorunen, kap = new PX.Container(); S.katman.ust.addChild(kap);
    const ort = new PX.Graphics().rect(V.x - 60, V.y - 60, V.w + 120, V.h + 120).fill(0x2c3850); ort.alpha = 0; kap.addChild(ort);
    const kaynak = S.katman.ust.toLocal(blok.toGlobal({ x: BX, y: DECK.y + 40 })), R = Math.hypot(V.w, V.h);
    const puf = []; for (let i = 0; i < 16; i++) { const p = new PX.Sprite(S.doku.al('dust')); p.anchor.set(0.5); p.tint = i % 3 ? 0xd8cbb4 : renk; p.alpha = 0; kap.addChild(p);
      const a = Math.random() * Math.PI * 2, d = (0.15 + 0.5 * Math.random()) * R; puf.push({ p, x: V.x + V.w / 2 + Math.cos(a) * d * 0.6, y: V.y + V.h / 2 + Math.sin(a) * d * 0.45, b: R * (0.35 + 0.25 * Math.random()), r: Math.random() * 6 }); }
    ses('transition_in'); ses('truck_engine', { vol: 0.7 });
    await S.tween(0.6, (e, k) => { for (const q of puf) { q.p.position.set(kaynak.x + (q.x - kaynak.x) * k, kaynak.y + (q.y - kaynak.y) * k); q.p.width = q.p.height = q.b * (0.2 + 0.8 * k); q.p.alpha = Math.min(1, k * 1.6); q.p.rotation = q.r + k; } ort.alpha = k * 0.92; }, S.ease.out);
    orta && orta(); SO.sayac.gecis++;
    if (S.MANUAL) S.ciz();
    await S.wait(0.12);
    ses('transition_out');
    await S.tween(0.7, (e, k) => { for (const q of puf) { q.p.x = q.x + k * 420; q.p.y = q.y - k * 120; q.p.alpha = 1 - k; q.p.rotation = q.r + 1 + k * 0.6; } ort.alpha = 0.92 * (1 - k); }, S.ease.in);
    kap.destroy({ children: true });
  }
  function bonusSahnesi(e) {
    durum.bonus = true; durum.tur = e.kind; durum.level = e.level || 0; durum.maxLevel = e.maxLevel || 0; durum.need = e.need || 0; durum.rate = e.rate || 1; durum.got = 0;
    rayKur(Math.max(5, durum.maxLevel)); rozetYaz(durum.rate, false); sayacYaz(0, durum.need, false); sar.sayac.kap.visible = durum.level < durum.maxLevel;
    S.Efekt.renkKatmani().gec(RENK[e.kind] || 0xffb21e, e.kind === 'repo' ? 0.16 : 0.1, 0.01); S.Efekt.renkKatmani().vinyet(0.3, 0.01);
  }
  function tabanSahnesi() {
    durum.bonus = false; durum.tur = null; durum.level = 0; durum.rate = 1; durum.need = 0; durum.got = 0; durum.maxLevel = 0;
    tahta.yapiskanTemizle(); rozetTemizle(true); tahta.koy(ilkTahta());
    rayKur(5); rozetYaz(1, false); sar.sayac.kap.visible = false;
    S.Efekt.renkKatmani().sifirla(0.01);
  }
  async function bonusCikis() {
    await perde(0xffffff, () => { tahta.kazancTemizle(true); tutarKaldir(); tabanSahnesi(); });
    muzik('base'); tepki('idle', { oncelik: 9 });
  }
  /* kutla(x, kart): while the shell's card is open, the stage celebrates behind it in proportion to the win: amber rays behind
     the bed, gold coins and car keys rain from the rail, the hyena cackles with his fist up. */
  async function kutla(x, kart) {
    if (!(x >= SO.esikler.big) || st.gec) { await kart; return; }
    SO.sayac.kutlama++;
    tutarKaldir();
    const s = durum.s, m = efekt({ x: BX, y: BY }), sp0 = efekt({ x: BX, y: HEAD.y + 40 }), epic = x >= SO.esikler.epic || st.tavan;
    tepki('react_big', { oncelik: 9 });
    kutlama = { isin: S.Efekt.isinlar(m.x, m.y, { yaricap: 560 * s, renk: 0xffb21e, alfa: 0.33, katman: S.katman.sahne }),
      cesme: S.Efekt.paraCesmesi(sp0.x, sp0.y, { kazanc: x, sure: 30, doku: 'coin', kenar: null, olcek: [0.13 * s, 0.2 * s] }) };
    S.Efekt.sarsinti(epic ? 9 : 5, 0.4);
    try { await kart; } finally { kutlaBitir(); }
  }
  function kutlaBitir() { const k = kutlama; kutlama = null; if (!k) return; if (k.cesme && k.cesme.durdur) k.cesme.durdur(); if (k.isin) k.isin.kapat(0.4); }
  function kutlamaKademe(ad) { if (!kutlama) return; S.Efekt.sarsinti(ad === 'max_win' ? 12 : 7, 0.35); tepki('react_big', { oncelik: 9 }); }
  // clip effect events -> particles and the lever's clank
  // the lever thrown: knob pulled toward the hyena and back (the hook chains drop on it)
  const knob = () => { const L = (LEVER.piv[1] - LEVER.knob[1]) * sar.lever.scale.y, r = sar.lever.rotation; return { x: sar.leverB.x + Math.sin(r) * L, y: sar.leverB.y - Math.cos(r) * L }; };
  function leverCek() {
    const r0 = sar.leverRest;
    S.tween(0.14, (e, k) => { sar.leverCek = r0 + (0.7 - r0) * k; }, S.ease.lin)
      .then(() => S.wait(0.18)).then(() => S.tween(0.45, (e, k) => { sar.leverCek = 0.7 + (r0 - 0.7) * k; }))
      .then(() => { sar.leverCek = null; });
  }
  function fxOlay(e) {
    if (!e) return; SO.sayac.fx++; const d = e.data || {};
    const parca = d.parca || d.part; if (!parca) return;
    const p = kuklaBlok(G, parca === 'armF_lo' ? 'palm' : parca === 'armB_lo' ? 'fist' : parca); if (!p) return; const q = efekt(p);
    if (e.name === 'lever') { ses('lever_pull', { vol: 0.5 }); leverCek(); const k = efekt(knob()); S.Efekt.patlat('kivilcim', k.x, k.y, { adet: 6, renk: [0xffffff, 0xffd21e] }); }
    else if (e.name === 'slam' || e.name === 'tap') S.Efekt.patlat('toz', q.x, q.y, { adet: 5, renk: 0xd8cbb4 });
    else S.Efekt.patlat('isilti', q.x, q.y, { adet: 5, renk: [0xffffff, 0xffd21e] });
  }

  // =====================================================================================================================
  // 5. the bonus intro scenes (ui-core: oyun.bonusGiris / oyun.bonusGirisBitti). Each bonus has its own full-screen moment:
  //      tow      the mansion street at night: the tow truck's beacon wedges sweep in, the engine roars, the hyena struts in
  //      impound  the locked impound gate: the giant padlock rattles and snaps open in a burst of sparks, red hazard flash
  //      repo     the treasure throne room: gold rays spin up behind the throne, coins pour, the hyena hops in to claim it
  //    Each scene is a pure pose of its own time (poz(t)) plus one-shot hits at fixed times: a tap jumps to the held last frame.
  //    Nothing sits under the bar, and the bottom centre stays free for the shell's "tap to continue".
  // =====================================================================================================================
  const GIRIS = {
    tow: { bg: 'bg_tow', ad: 'ad_tow', renk: 0xffb21e, sure: 2.4 },
    impound: { bg: 'bg_impound', ad: 'ad_impound', renk: 0xe8323c, sure: 2.6 },
    repo: { bg: 'bg_repo', ad: 'ad_repo', renk: 0xffc928, sure: 2.8 },
  };
  function girisYerlesim() {
    const V = S.yerlesim.gorunen, port = V.h > V.w * 1.05, FW = port ? 720 : 1280, FH = port ? 1280 : 720, u = Math.min(V.w / FW, V.h / FH);
    const cx = V.x + V.w / 2, cy = V.y + V.h / 2;
    let alt = (V.y + V.h - cy) / u;
    try { const r = root.document.querySelector('[data-ui="bar"]').getBoundingClientRect(); if (r.height > 0) alt = Math.min(alt, (S.katman.ust.toLocal({ x: 0, y: r.top }).y - cy) / u); } catch (e) {}
    const yw = (V.w / u) / 2;
    let ip = 110;
    try { const W = root.innerWidth, e = root.document.querySelector('[data-ui="bonusintro-tap"] > *'), r = e && e.getBoundingClientRect();
      const sag = r && r.width > 0 ? r.right : W / 2 + Math.max(56, 0.055 * W); ip = (S.katman.ust.toLocal({ x: sag + 14, y: 0 }).x - cx) / u; } catch (e) {}
    const hk = port ? 0.3 : 0.4, zemin = alt - 6;
    // the hyena: feet on the floor line, right side, his reaching hand clear of the tap hint
    const hx = Math.min(yw - 190 * hk / 0.4, Math.max(ip + 300 * hk / 0.4, port ? 200 : 400));
    return { V, port, u, cx, cy, kapla: Math.max(V.w / 1536, V.h / 864) / u, alt, yw, ip, hy: { x: hx, y: zemin, k: hk },
      ad: port ? { x: 0, y: -470, w: Math.min(560, yw * 2 - 100) } : { x: -170, y: -230, w: 680 },
      sayi: port ? { x: 0, y: -330, h: 140 } : { x: -170, y: -86, h: 150 },
      etiket: port ? { x: 0, y: -222, w: 320 } : { x: -170, y: 18, w: 320 } };
  }
  function bonusGiris(ctx) {
    const PX = root.PIXI, kind = GIRIS[ctx.kind] ? ctx.kind : 'tow', C = GIRIS[kind], Y = girisYerlesim();
    girisKaldir();
    const kap = new PX.Container(); kap.label = 'giris:' + kind; kap.position.set(Y.cx, Y.cy); kap.scale.set(Y.u); S.katman.ust.addChild(kap);
    const g = giris = { kind, kap, t: 0, son: false, sayiBitti: false, yokEt: [], hz: Math.max(1, Math.min(1.4, +ctx.hiz || 1)) };
    SO.sayac.giris = (SO.sayac.giris || 0) + 1;
    const tam = col => new PX.Graphics().rect(-Y.V.w / Y.u, -Y.V.h / Y.u, Y.V.w * 2 / Y.u, Y.V.h * 2 / Y.u).fill(col);
    kap.addChild(tam(0x1a2440));
    const kam = new PX.Container(); kap.addChild(kam);
    const bg = new PX.Sprite(S.doku.al(C.bg)); bg.anchor.set(0.5); bg.scale.set(Y.kapla * 1.14 * 1536 / bg.texture.width); kam.addChild(bg);
    const fxK = new PX.Container(); kam.addChild(fxK);                       // scene props in the painting's space
    const karanlik = tam(0x0c1222); kap.addChild(karanlik);
    const hy = S.Kukla.olustur(MT, {}); hy.boyut(MT.size[0], MT.size[1]); const hyK = new PX.Container(); hyK.addChild(hy.view); kap.addChild(hyK); g.hy = hy;
    const ad = new PX.Sprite(S.doku.al(C.ad)); ad.anchor.set(0.5); const adK = Y.ad.w / ad.texture.width; kap.addChild(ad);
    const sayi = sayiYap(Y.sayi.h); sayi.kur(String(ctx.spins || 0)); kap.addChild(sayi.view);
    const etk = new PX.Sprite(S.doku.al('ad_freespins')); etk.anchor.set(0.5); const etkK = Y.etiket.w / etk.texture.width; kap.addChild(etk);
    const ust = new PX.Container(); kap.addChild(ust);
    const fx = (n, x, y, o) => S.Efekt.patlat(n, x, y, Object.assign({ katman: ust }, o));
    const tepkiG = (d) => { try { hy.tepki(d, { oncelik: 9 }); } catch (e) {} };
    // the hyena struts in from the right edge to his place (k 0 = off screen, 1 = in place) with a little hop
    const hyPoz = k => { const e = Math.max(0, Math.min(1, k)), x0 = Y.yw + 260; hyK.position.set(x0 + (Y.hy.x - x0) * e, Y.hy.y - Math.abs(Math.sin(e * Math.PI * 3)) * 18 * (1 - e)); hyK.scale.set(Y.hy.k); };
    const yaziPoz = (t, tAd, tSay) => {
      const k = ar(t, tAd, tAd + 0.38), e = S.ease.out(k);
      ad.position.set(Y.ad.x, Y.ad.y); ad.scale.set(adK * (2.2 - 1.2 * e)); ad.rotation = -0.1 * (1 - e); ad.alpha = Math.min(1, k * 4); ad.visible = k > 0;
      const ks = ar(t, tSay - 0.15, tSay + 0.2); sayi.view.position.set(Y.sayi.x, Y.sayi.y); sayi.view.alpha = ks; sayi.view.scale.set(0.6 + 0.4 * S.ease.back(ks));
      const ke = ar(t, tSay, tSay + 0.3); etk.position.set(Y.etiket.x, Y.etiket.y + 30 * (1 - ke)); etk.scale.set(etkK); etk.alpha = ke;
    };
    const kamNokta = (u, v) => ust.toLocal(kam.toGlobal({ x: (u - 0.5) * bg.width, y: (v - 0.5) * bg.height }));
    let sahne;
    if (kind === 'tow') {
      const kama = []; for (let i = 0; i < 3; i++) { const b = new PX.Sprite(S.Efekt.doku('bant')); b.anchor.set(0.5, 1); b.blendMode = 'add'; b.tint = 0xffc45c; b.width = 320; b.height = 1600; b.position.set(bg.width * 0.32, bg.height * 0.5); fxK.addChild(b); kama.push(b); }
      sahne = { tSay: 1.45,
        poz(t) { karanlik.alpha = 0.85 * (1 - S.ease.out(ar(t, 0, 0.5))); const z = 1.1 - 0.08 * S.ease.out(ar(t, 0, 2.2)); kam.scale.set(z); kam.position.set(-30 * (1 - ar(t, 0, 2.2)), 0);
          kama.forEach((b, i) => { b.rotation = -1.4 + i * 0.5 + t * 1.6; b.alpha = 0.22 * ar(t, 0.1, 0.5); }); hyPoz(S.ease.out(ar(t, 0.3, 0.95))); yaziPoz(t, 1.1, 1.45); },
        olaylar: [[0.05, () => ses('truck_engine')], [0.35, () => tepkiG('bonus')], [1.1, () => { ses('stamp_slam'); S.Efekt.sarsinti(5, 0.25); }], [1.3, () => { if (cackle()) ses('hyena_cackle'); }]],
        yasa(tt) { kama.forEach((b, i) => { b.rotation = -1.4 + i * 0.5 + (2.4 + tt) * 1.6; }); } };
    } else if (kind === 'impound') {
      const kilit = kamNokta(0.5, 0.62), flas = tam(0xff3030); flas.alpha = 0; kap.addChildAt(flas, kap.getChildIndex(hyK));
      sahne = { tSay: 1.65,
        poz(t) { karanlik.alpha = 0.8 * (1 - S.ease.out(ar(t, 0, 0.4))); const sh = t < 0.9 ? ar(t, 0.2, 0.9) : 0; kam.position.set(Math.sin(t * 47) * 8 * sh, Math.sin(t * 39) * 4 * sh);
          const z = 1.0 + 0.1 * S.ease.inOut(ar(t, 0, 2.4)); kam.scale.set(z); flas.alpha = t >= 0.9 ? 0.45 * (1 - ar(t, 0.9, 1.25)) : 0;
          hyPoz(S.ease.out(ar(t, 0.95, 1.5))); yaziPoz(t, 1.25, 1.65); },
        olaylar: [[0.2, () => ses('chain_drop', { vol: 0.8 })], [0.5, () => ses('chain_drop', { semis: 3 })], [0.9, () => { const q = kilit; ses('lever_pull'); ses('bonus_trigger', { semis: 2 }); S.Efekt.sarsinti(12, 0.4);
          fx('kivilcim', q.x, q.y, { adet: 30, renk: [0xffffff, 0xffd21e, 0xe8323c] }); S.Efekt.sokHalkasi(q.x, q.y, { yaricap: 420, renk: 0xe8323c, sure: 0.45, katman: ust }); }],
          [1.0, () => tepkiG('bonus')], [1.25, () => { ses('stamp_slam'); }], [1.5, () => { if (cackle()) ses('hyena_cackle'); }]],
        yasa() {} };
    } else {
      const merkez = kamNokta(0.42, 0.4);
      let isin = null;
      sahne = { tSay: 1.8,
        poz(t) { karanlik.alpha = 0.85 * (1 - S.ease.out(ar(t, 0, 0.6))); const z = 1.12 - 0.1 * S.ease.out(ar(t, 0, 2.6)); kam.scale.set(z); kam.position.set(0, 20 * (1 - ar(t, 0, 2.6)));
          hyPoz(S.ease.back(ar(t, 0.7, 1.3))); yaziPoz(t, 1.4, 1.8); },
        olaylar: [[0.1, () => { isin = S.Efekt.isinlar(merkez.x, merkez.y, { yaricap: 760, renk: 0xffc928, alfa: 0.5, donus: 0.3, katman: ust }); ust.addChildAt(isin.view, 0); g.yokEt.push(() => isin && isin.kapat(0.2)); ses('bonus_trigger', { semis: 5 }); }],
          [0.4, () => { const c = S.Efekt.paraCesmesi(merkez.x, merkez.y - 120, { yogunluk: 0.55, sure: 1.4, doku: 'coin', kenar: null, olcek: [0.16, 0.26], katman: ust }); g.yokEt.push(() => c && c.durdur && c.durdur()); ses('topup_cash'); }],
          [0.75, () => tepkiG('react_big')], [1.4, () => { ses('stamp_slam', { semis: 3 }); S.Efekt.sarsinti(8, 0.3); }]],
        yasa() {} };
    }
    g.poz = sahne.poz; g.olaylar = sahne.olaylar.slice(); g.sure = C.sure;
    let sayP = null;
    g.olaylar.push([sahne.tSay, () => { sayP = ctx.say((v, bitti) => { if (!g.sayiBitti) sayi.kur(String(v)); if (bitti) g.sayiBitti = true; }); }]);
    g.olaylar.sort((a, b) => a[0] - b[0]);
    const sonKare = () => { g.t = g.sure; g.son = true; g.olaylar.length = 0; g.sayiBitti = true; sayi.kur(String(ctx.spins || 0)); g.poz(g.t, true); };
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
          g.poz(g.t, false);
          if (g.t >= g.sure && !g.olaylar.length) { g.son = true; Promise.resolve(sayP).then(() => g.bitir()); }
        } else { g.tamb = (g.tamb || 0) + dt / 1000; if (sahne.yasa) sahne.yasa(g.tamb); }
      }, { ambient: true });
    });
  }
  function tahtaGec(e) { tahta.kazancTemizle(true); tutarKaldir(); rozetTemizle(true); bonusSahnesi(e); }
  async function bonusGirisBitti(o) {
    o = o || {}; const g = giris, e = st && st.fsBekleyen;
    if (e) { tahtaGec(e); st.girisGecti = true; }
    muzik((o.kind || (e && e.kind)) === 'repo' ? 'hidden' : 'bonus');
    SO.sayac.gecis++;
    if (!g || o.hizli) { girisKaldir(); return; }
    const kap = g.kap, s0 = kap.scale.x;
    ses('transition_out');
    await S.tween(0.7, (k) => { if (!kap.destroyed) { kap.scale.set(s0 * (1 + 0.2 * k)); kap.alpha = 1 - S.ease.in(k); } }, S.ease.out, { ambient: true });
    girisKaldir();
  }
  function girisKaldir() {
    const g = giris; giris = null; if (!g) return;
    if (g.dur) g.dur();
    for (const f of g.yokEt) { try { f(); } catch (e) {} }
    if (g.hy) { try { g.hy.yokEt(); } catch (e) {} }
    if (!g.kap.destroyed) g.kap.destroy({ children: true });
  }

  // =====================================================================================================================
  // 6. the bonus total scene (oyun.sayimSahnesi / sayimSahnesiBitti): the bonus's intro painting dimmed, a dark band behind the
  //    amount, the hyena cheering at the right with his fist up, the bonus name stamped on top, coins raining while the kit counts.
  // =====================================================================================================================
  function sayimSahnesi(tur, ctx) {
    ctx = ctx || {};
    if (tur !== 'bonustotal') return Promise.resolve();
    toplamKaldir();
    const PX = root.PIXI, kind = GIRIS[ctx.kind] ? ctx.kind : 'tow', C = GIRIS[kind], Y = girisYerlesim();
    const kap = new PX.Container(); kap.label = 'toplam:' + kind; kap.position.set(Y.cx, Y.cy); kap.scale.set(Y.u); S.katman.ust.addChild(kap);
    const g = toplamS = { kind, kap, t: 0, son: false, yokEt: [], capped: !!ctx.capped, sure: ctx.otomatik ? 0.9 : 1.15 };
    SO.sayac.toplamSahne = (SO.sayac.toplamSahne || 0) + 1;
    const tam = col => new PX.Graphics().rect(-Y.V.w / Y.u, -Y.V.h / Y.u, Y.V.w * 2 / Y.u, Y.V.h * 2 / Y.u).fill(col);
    kap.addChild(tam(0x1a2440));
    const bg = new PX.Sprite(S.doku.al(C.bg)); bg.anchor.set(0.5); const bgK = Y.kapla * 1.06 * 1536 / bg.texture.width; bg.scale.set(bgK); kap.addChild(bg);
    const los = tam(0x0c1222); los.alpha = 0.4; kap.addChild(los);
    const tutarY = Y.port ? -235 : -60;
    const bant = new PX.Sprite(S.Efekt.doku('yumusak')); bant.anchor.set(0.5); bant.tint = 0x0a0e18; bant.position.set(0, tutarY + 20); bant.width = Math.min(Y.yw * 2, 980); bant.height = 330; bant.alpha = 0; kap.addChild(bant);
    const isinK = new PX.Container(); kap.addChild(isinK);
    const isin = S.Efekt.isinlar(Y.hy.x, Y.hy.y - 260, { yaricap: 420, renk: g.capped ? 0xffd24a : C.renk, alfa: g.capped ? 0.42 : 0.3, katman: isinK }); g.yokEt.push(() => isin.kapat(0.2));
    const paraK = new PX.Container(); kap.addChild(paraK);
    const hy = S.Kukla.olustur(MT, {}); hy.boyut(MT.size[0], MT.size[1]); g.hy = hy; const hyK = new PX.Container(); hyK.addChild(hy.view); kap.addChild(hyK);
    const adW = Y.port ? Math.min(560, Y.yw * 2 - 100) : Math.min(620, Math.max(300, 2 * (Y.hy.x - 220 * Y.hy.k / 0.4 - 30)));
    const ad = new PX.Sprite(S.doku.al(C.ad)); ad.anchor.set(0.5); const adK = adW / ad.texture.width; kap.addChild(ad);
    const adY = Y.port ? -470 : -250;
    const ust = new PX.Container(); kap.addChild(ust);
    const fx = (n, x, y, o) => S.Efekt.patlat(n, x, y, Object.assign({ katman: ust }, o));
    try { const el = root.document.querySelector('[data-ui="bonustotal"]'), r = el && el.getBoundingClientRect(), gy = kap.toGlobal({ x: 0, y: tutarY }).y;
      if (r && r.height > 0 && ctx.yer) ctx.yer(Math.max(0.15, Math.min(0.9, (gy - r.top) / r.height))); } catch (e) {}
    const S2 = g.sure / 1.15;
    const poz = t => {
      kap.alpha = ar(t, 0, 0.25 * S2);
      bg.scale.set(bgK * (1.05 - 0.05 * S.ease.out(ar(t, 0, g.sure))));
      const e = S.ease.out(ar(t, 0.1 * S2, 0.6 * S2)), x0 = Y.yw + 260; hyK.position.set(x0 + (Y.hy.x - x0) * e, Y.hy.y); hyK.scale.set(Y.hy.k);
      const k = ar(t, 0.42 * S2, 0.78 * S2), ee = S.ease.out(k), z0 = Math.min(1.9, (Y.yw * 2 - 24) / adW);
      ad.position.set(0, adY); ad.scale.set(adK * (z0 - (z0 - 1) * ee)); ad.rotation = -0.1 * (1 - ee); ad.alpha = Math.min(1, k * 4); ad.visible = k > 0;
    };
    const olaylar = [[0.1 * S2, () => ses('transition_in', { vol: 0.7 })], [0.5 * S2, () => { try { hy.tepki('react_big', { oncelik: 9 }); } catch (e) {} }],
      [0.78 * S2, () => { ses('stamp_slam', { vol: 0.7 }); fx('isilti', 0, adY, { adet: 16, renk: [0xffffff, 0xffd24a, C.renk] }); S.Efekt.sarsinti(g.capped ? 9 : 4, 0.3); }]];
    let cesme = null;
    if (ctx.sayim) ctx.sayim((v, bitti) => {
      if (kap.destroyed) return;
      if (!g.bantA) { g.bantA = true; S.tween(0.25, q => { if (!bant.destroyed) bant.alpha = 0.85 * q; }); }
      if (!cesme && !bitti && !ctx.hizli) cesme = S.Efekt.paraCesmesi(Y.hy.x - 120, Y.hy.y - 420 * Y.hy.k / 0.4, { kazanc: Math.max(5, (+ctx.carpan || 0)), sure: 30, doku: 'coin', kenar: null, katman: paraK, olcek: [0.2, 0.3] });
      if (bitti) { if (cesme && cesme.durdur) cesme.durdur(); cesme = null; try { hy.tepki(g.capped ? 'react_big' : 'bonus', { oncelik: 9 }); } catch (e) {}
        fx('isilti', 0, adY + 40, { adet: g.capped ? 28 : 14, renk: [0xffffff, 0xffd24a] }); if (g.capped) S.Efekt.sarsinti(12, 0.45); }
    });
    g.yokEt.push(() => { if (cesme && cesme.durdur) cesme.durdur(); });
    const yasa = t => { ad.scale.set(adK * (1 + 0.025 * Math.sin(t * 2.2))); };
    const sonKare = () => { g.t = g.sure; g.son = true; olaylar.length = 0; poz(g.sure); };
    if (ctx.hizli) { sonKare(); bant.alpha = 0.85; return Promise.resolve(); }
    poz(0);
    return new Promise(res => {
      g.bitir = () => { if (g.cozuldu) return; g.cozuldu = true; res(); };
      if (ctx.atla) ctx.atla(() => { if (g.son) return; sonKare(); g.bitir(); });
      g.dur = S.every(dt => {
        if (kap.destroyed) { g.dur && g.dur(); return; }
        if (!g.son) {
          g.t = Math.min(g.sure, g.t + dt / 1000);
          while (olaylar.length && olaylar[0][0] <= g.t) { const [, f] = olaylar.shift(); try { f(); } catch (e) { console.error(e); } }
          poz(g.t);
          if (g.t >= g.sure) { g.son = true; g.bitir(); }
        } else { g.tamb = (g.tamb || 0) + dt / 1000; yasa(g.tamb); }
      }, { ambient: true });
    });
  }
  async function sayimSahnesiBitti(tur, o) {
    o = o || {}; const g = toplamS; if (!g) return;
    tahta.kazancTemizle(true); tutarKaldir(); tabanSahnesi(); if (st) st.tabanda = true; SO.sayac.gecis++;
    if (o.hizli) { toplamKaldir(); return; }
    const kap = g.kap, s0 = kap.scale.x;
    ses('transition_out');
    await S.tween(0.7, (k) => { if (!kap.destroyed) { kap.scale.set(s0 * (1 + 0.2 * k)); kap.alpha = 1 - S.ease.in(k); } }, S.ease.out, { ambient: true });
    toplamKaldir();
  }
  function toplamKaldir() {
    const g = toplamS; toplamS = null; if (!g) return;
    if (g.dur) g.dur();
    for (const f of g.yokEt) { try { f(); } catch (e) {} }
    if (g.hy) { try { g.hy.yokEt(); } catch (e) {} }
    if (!g.kap.destroyed) g.kap.destroy({ children: true });
  }

  // ---- what the shell tells the stage ----
  function slam() { if (!st || st.slam) return; st.slam = true; antSifir(); if (root.Ses) root.Ses.dur('anticipation', 0.08); tahta.slam(); S.saat.slam(true); }
  function skip() { if (!st || !st.bonus) return; st.gec = true; antSifir(); if (root.Ses) root.Ses.dur('anticipation', 0.08); tahta.slam(); S.saat.skip(true); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; tahta.turbo = durum.turbo > 0 || durum.hizli; S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 1.8 : durum.turbo === 1 ? 1.25 : 1)); }
  function bosta(d) { if (G && d === 'bosta' && G.durum === 'anticipate') G.birak(); }
  // the stage's sound filter (Sahne.sfx is bound here by oyun.js): generic board names the pack does not have are dropped, the
  // anticipation is a loop that the end call stops, every reel stop gets its own pan and pitch
  const YUT = new Set(['win', 'drop_out', 'drop_land', 'pop', 'transform']);
  const ALAN = ['vol', 'semis', 'rate', 'pan', 'delay', 'dur', 'tier', 'step', 'body', 'send'];
  let antT = null, antAcik = false, landHigh = [];
  const antSifir = () => { if (antT) clearTimeout(antT); antT = null; antAcik = false; };
  function sesSuz(ad, op) {
    const Ses = root.Ses; op = op || {};
    if (YUT.has(ad)) return null;
    const o = {}; for (const k of ALAN) if (op[k] != null) o[k] = op[k];
    switch (ad) {
      // one loop over consecutive anticipating reels: a reel's end only schedules the stop; the next reel's start cancels it
      case 'anticipation': SO.sesGunluk.push(ad); antSay++;
        if (antT) { clearTimeout(antT); antT = null; if (antAcik) return null; }
        antAcik = true; return Ses ? Ses.dongu('anticipation', { rate: antSay > 1 ? 1.08 : 1 }) : null;
      case 'anticipation_end': if (antT) clearTimeout(antT); antT = setTimeout(() => { antT = null; antAcik = false; if (root.Ses) root.Ses.dur('anticipation', 0.08); }, 450); return null;
      // a high symbol on several reels in a row: at most three takes sounding at once (each rings 0.6 s)
      case 'land_high': { const t = performance.now(); landHigh = landHigh.filter(x => t - x < 620); if (landHigh.length >= 3) return null; landHigh.push(t); break; }
      case 'reel_stop': { const r = op.reel | 0; o.pan = (r - 2.5) * 0.25; o.semis = r * 0.5; break; }
      // the rate limit was already passed by a caller that asked cackle() itself (up to 1.5 s ago)
      case 'hyena_cackle': if (S.saat.ambient - sonCackle > 1500 && !cackle()) return null; break;
    }
    SO.sesGunluk.push(ad); if (SO.sesGunluk.length > 600) SO.sesGunluk.shift();
    return Ses ? Ses.cal(ad, o) : null;
  }

  // every element on screen in CSS px (visual audit crops): mascot, logo, bed, rail, badge, lever
  const cssKutu = d => { if (!d || d.destroyed || !d.visible) return null; const b = d.getBounds(); return { x: b.x, y: b.y, w: b.width, h: b.height }; };
  function ogeler() {
    const o = { maskot: cssKutu(G.view), logo: cssKutu(logo), ray: cssKutu(sar.head), rozet: cssKutu(sar.rozet && sar.rozet.kap), sayac: cssKutu(sar.sayac && sar.sayac.kap),
      kol: cssKutu(sar.lever), kasa: cssKutu(sar.deck), tahta: tahtaKutu(), acik: acikKutu() };
    for (const k of Object.keys(o)) if (!o[k]) delete o[k];
    return o;
  }
  const logoKutu = () => { const b = logo.getBounds(); return { x: b.x, y: b.y, width: b.width, height: b.height }; };
  Object.assign(SO, { barMetin, tutarMetin: () => (tutar && !tutar.view.destroyed ? tutar.metin : null), yukle, logoKutu, yerlestir, oynat, slam, skip, hiz, bosta, kutu, tahtaKutu,
    OLAY, SEMBOLLER, sesSuz, kutlamaKademe, tepki, bonusGiris, bonusGirisBitti, sayimSahnesi, sayimSahnesiBitti, acikKutu, ogeler });
  Object.defineProperties(SO, { giris: { get: () => giris }, toplam: { get: () => toplamS }, tahta: { get: () => tahta }, maskot: { get: () => G }, durum: { get: () => durum }, st: { get: () => st } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
