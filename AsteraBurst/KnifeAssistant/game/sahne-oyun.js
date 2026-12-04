/* sahne-oyun.js — Knife Assistant's stage (one PixiJS canvas under the shell), built on the shared stage core (game/sahne/).
     1. SahneOyun.yukle()      textures, layout data (assets/art/yerlesim.json), the circus tent, the wheel, the two puppets
     2. SahneOyun.yerlestir()  the composition (wheel + stand + thrower) fitted into the free area the shell reports
     3. SahneOyun.oynat()      the event player: one handler per book event (math/OLAYLAR.md), finalWin last
     4. acts (Blindfold Act, Fire Wheel, Death Wheel), celebrations
   The wheel is the board: its face (slices, the Close Shave band, the assistant, the stuck knives) turns on a fixed rim. The
   turning is a pure function of the game clock planned per round so the wheel stops exactly at the book's carkDur angle; knives
   fly from the thrower's hand to a point ON the face and land where the book says (ring, slice, offset). The stage never
   touches the bar, the balance or a card: it calls the hooks the shell hands to playRound (ui-core API.md §3).            */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));
  const RAD = Math.PI / 180;
  const SO = { hazir: false, para: v => String(v), esikler: { big: 50, mega: 250, epic: 1000 }, sayac: { tur: 0, olay: {}, kutlama: 0, gecis: 0, bicak: 0, act: 0 } };
  let Y = null, PX = null, E = null, M = null;
  // display tree (filled in kur*)
  let komp, salla, yuz, bicakKat, jantKat, levhaKat, ucusKat, onKat, asistan, atici, alkisG, bolge = null, logo = null;
  const arka = {}, ampul = [], kpParca = [], ortuler = [], etiketler = [], parlak = [];
  let durum = { act: null, turbo: 0, hizli: false, mesgul: false, serbest: false }, st = null, kutlama = null;
  const cark = { aci: 0, plan: null, bitti: null, sway: 0, swayGuc: 1 };
  let levhalar = new Map();                      // 'halka:dilim' -> plate
  let saplananlar = [];                          // stuck knives of the current round / act

  // ---------- small helpers ----------
  const tex = k => S.doku.al(k);
  function spr(k, ax, ay, olc) { const s = new PX.Sprite(tex(k)); s.anchor.set(ax == null ? 0.5 : ax, ay == null ? 0.5 : ay); if (olc) s.scale.set(olc); return s; }
  const K15 = 1 / 1.5;                           // textures are kept at 1.5x of their shown size
  const efx = p => S.katman.efekt.toLocal(komp.toGlobal(p));
  const yuzdenKomp = p => komp.toLocal(yuz.toGlobal(p));
  const polar = (a, r) => ({ x: r * Math.sin(a * RAD), y: -r * Math.cos(a * RAD) });
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  const sfx = (ad, o) => S.sfx(ad, o);
  const simdi = () => S.saat.game;
  const bekleKadar = async t => { const ms = t - simdi(); if (ms > 1) await S.wait(ms / 1000); };
  const fmt = v => { const n = v / 100; if (n >= 10000) return (Math.round(n / 100) / 10) + 'K'; return String(Number(n.toFixed(2))); };

  // painted digit atlases (dusuk: emerald-black on ivory; orta: ivory-chrome on ruby; kilpayi: gold)
  const ATLAS = {};
  function atlasKur() {
    for (const t of ['dusuk', 'orta', 'kilpayi']) {
      const a = Y.atlas[t], base = tex('rakam/' + t), g = {};
      for (const [ch, f] of Object.entries(a.frames)) g[ch] = new PX.Texture({ source: base.source, frame: new PX.Rectangle(f[0], f[1], f[2], f[3]) });
      ATLAS[t] = { g, h: a.h, ov: a.overlap };
    }
  }
  /* yazi(tier, text, h): a centred container of painted glyphs (never a font) */
  function yazi(tier, metin, h) {
    const A = ATLAS[tier], c = new PX.Container(), k = h / A.h; let x = 0;
    for (const ch of metin) { const t = A.g[ch === '×' ? 'x' : ch]; if (!t) continue; const s = new PX.Sprite(t); s.scale.set(k); s.x = x; c.addChild(s); x += t.width * k - A.ov * k * 2.2; }
    const w = x + A.ov * k * 2.2; for (const s of c.children) { s.x -= w / 2; s.y = -h / 2; }
    c.genislik = w; return c;
  }

  // =====================================================================================================================
  // 1. loading and building
  // =====================================================================================================================
  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {}); PX = root.PIXI; E = S.Efekt; M = root.Motor;
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: '#0d2a2c' });
    S.saat.setSpeed(HIZ);
    ilerleme(0.08);
    Y = await (await fetch('assets/art/yerlesim.json')).json();
    const dosyalar = Object.keys(Y.dosyalar).filter(k => !k.startsWith('ui/')).concat(['rakam/dusuk', 'rakam/orta', 'rakam/kilpayi', 'ui/logo']);
    SO.dokular = await S.doku.yukle({ taban: 'assets/art/', dosyalar });
    ilerleme(0.6);
    const oku = async yol => { const r = await fetch(yol); if (!r.ok) throw new Error('not found: ' + yol); return r.json(); };
    const [tanimA, tanimT] = await Promise.all([oku('assets/maskot.json'), oku('assets/anim/atici.json')]);
    ilerleme(0.75);
    atlasKur(); arkaKur(); carkKur(); kuklaKur(tanimA, tanimT); onKur();
    S.every(carkAdim, { ambient: false });
    S.every(ortamAdim);
    S.dinle('fit', diz); diz();
    S.test.kaydet('oyun', () => ({ act: durum.act, turbo: durum.turbo, mesgul: durum.mesgul, sayac: SO.sayac, maskot: asistan ? asistan.durum : null, atici: atici ? atici.durum : null,
      aci: Math.round(cark.aci * 10) / 10, bicak: saplananlar.length, levha: levhalar.size, kutlama: !!kutlama, serbest: durum.serbest, kutu: kutu() }));
    ilerleme(1); SO.hazir = true;
  }

  // ---- the circus tent: painted plate, two crowds in parallax, swaying spot beams, garlands with twinkling bulbs, haze, life
  function arkaKur() {
    const K = S.katman.arka;
    arka.tent = spr('arka/tent_16x9'); arka.tentP = spr('arka/tent_9x16');
    arka.uzak = spr('arka/crowd_far', 0.5, 1); arka.yakin = spr('arka/crowd_near', 0.5, 1);
    arka.uzak.alpha = 0.6; arka.yakin.alpha = 0.85;
    arka.isinlar = [spr('isik/beam_violet', 0.5, 0.04), spr('isik/beam_blue', 0.5, 0.04)];
    for (const b of arka.isinlar) { b.blendMode = 'add'; b.alpha = 0.5; }
    arka.girlandlar = [spr('arka/garland_1', 0.5, 0), spr('arka/garland_2', 0.5, 0), spr('arka/garland_3', 0.5, 0)];
    arka.parilti = [];
    arka.ton = { fire: spr('arka/grade_fire_16x9'), fireP: spr('arka/grade_fire_9x16'), death: spr('arka/grade_death_16x9'), deathP: spr('arka/grade_death_9x16') };
    for (const t of Object.values(arka.ton)) t.alpha = 0;
    arka.ip = spr('arka/rope', 0.5, 1);
    arka.supurge = spr('isik/cone_white', 0.5, 0.02); arka.supurge.blendMode = 'add'; arka.supurge.alpha = 0;
    K.addChild(arka.tent, arka.tentP, arka.supurge, arka.uzak, ...arka.isinlar, ...arka.girlandlar, arka.yakin);
    // three big soft stage lights roam over the tent canvas (slow; the tent is never a still picture)
    arka.gezen = [];
    for (let i = 0; i < 4; i++) { const h = new PX.Sprite(E.doku('yumusak')); h.anchor.set(0.5); h.blendMode = 'add'; h.tint = [0xb9f2ff, 0xd9c2ff, 0xfff0d8, 0xc8ffe8][i]; h.alpha = 0.2; h.faz = i * 2.1; K.addChildAt(h, K.getChildIndex(arka.uzak)); arka.gezen.push(h); }
    for (let i = 0; i < 14; i++) { const p = spr('isik/lamp_flare', 0.5, 0.5, 0.11); p.blendMode = 'add'; p.faz = i * 1.37; arka.parilti.push(p); K.addChild(p); }
    K.addChild(arka.ton.fire, arka.ton.fireP, arka.ton.death, arka.ton.deathP);
    arka.paralaks = E.ortam.paralaks([{ view: arka.uzak, derinlik: 0.45 }, { view: arka.yakin, derinlik: 1 }], { genlik: [34, 6], periyot: 15 });
    arka.sis = E.ortam.sis({ y: 470, yukseklik: 260, hiz: 12, alfa: 0.2, renk: 0xcfeef5, katman: K });
    arka.sis2 = E.ortam.sis({ y: 150, yukseklik: 300, hiz: 7, alfa: 0.13, renk: 0xe8f6ff, katman: K });
    arka.sis3 = E.ortam.sis({ y: 330, yukseklik: 220, hiz: 10, alfa: 0.1, renk: 0xd9f0ff, katman: K });
    // soft light pools drift across the stage floor (slow, wide; the spots wander over the boards)
    arka.havuz = [];
    for (let i = 0; i < 4; i++) { const h = new PX.Sprite(E.doku('yumusak')); h.anchor.set(0.5); h.blendMode = 'add'; h.tint = [0xbfe8ff, 0xd8c4ff, 0xbfe8ff, 0xffe2f0][i]; h.alpha = 0.2; h.faz = i * 1.9; h.hizi = 0.11 + i * 0.03; K.addChild(h); arka.havuz.push(h); }
    arka.sallar = arka.girlandlar.map((g, i) => E.ortam.salinan(g, { genlik: 2.2, periyot: 5.5 + i * 1.7, faz: i * 0.4 }));
    // something passes every 5-12 s: a white spot sweeps the tent, the near crowd ripples, the post lamps flicker
    arka.yasam = E.ortam.yasam({ aralik: [3, 7], ilk: 1.2, olaylar: [
      { agirlik: 3, yap: () => supur() },
      { agirlik: 2, yap: () => kalabalikDalga(0.6) },
      { agirlik: 1, yap: () => lambaTitret() }] });
  }
  async function supur() {
    const g = S.yerlesim ? S.yerlesim.gorunen : { x: 0, y: 0, w: 1280, h: 720 }, s = arka.supurge, sag = Math.random() < 0.5;
    s.y = g.y - 10; s.scale.set(g.h / 560); s.alpha = 0;
    await S.tween(4.2, (k, r) => { s.x = g.x + g.w * (sag ? 1.1 - 1.2 * r : -0.1 + 1.2 * r); s.rotation = (sag ? 1 : -1) * (0.35 - 0.5 * r); s.alpha = 0.28 * Math.sin(Math.PI * r); }, S.ease.lin, { ambient: true });
    s.alpha = 0;
  }
  function kalabalikDalga(guc) {
    const v = arka.yakin, y0 = v.baseY || v.y;
    return S.tween(1.1, (k, r) => { v.y = y0 - Math.sin(Math.PI * r) * 7 * guc * (1 + 0.4 * Math.sin(r * 18)); }, S.ease.lin, { ambient: true }).then(() => { v.y = y0; });
  }
  function lambaTitret() { for (const l of arka.lambalar || []) S.tween(0.6, (k, r) => { l.alpha = l.taban * (0.55 + 0.45 * Math.abs(Math.cos(r * 14))); }, S.ease.lin, { ambient: true }).then(() => { l.alpha = l.taban; }); }
  function arkaDiz() {
    const g = S.yerlesim.gorunen, land = S.yerlesim.layout !== 'port';
    const kap = (s, w, h) => { const k = Math.max(g.w / w, g.h / h); s.scale.set(k); s.position.set(g.x + g.w / 2, g.y + g.h / 2); };
    arka.tent.visible = land; arka.tentP.visible = !land;
    kap(land ? arka.tent : arka.tentP, land ? 1280 : 720, land ? 720 : 1280);
    arka.tent.scale.set(arka.tent.scale.x * 1280 / arka.tent.texture.width); arka.tentP.scale.set(arka.tentP.scale.x * 720 / arka.tentP.texture.width);
    for (const tp of [arka.tent, arka.tentP]) { tp.scale.set(tp.scale.x * 1.06); tp.tabanOlcek = tp.scale.x; tp.tabanX = tp.x; }
    for (const [s, sp] of [[arka.ton.fire, arka.ton.fireP], [arka.ton.death, arka.ton.deathP]]) { s.visible = land; sp.visible = !land; const t = land ? s : sp; t.scale.set(Math.max(g.w / t.texture.width, g.h / t.texture.height)); t.position.set(g.x + g.w / 2, g.y + g.h / 2); }
    const W = Math.max(g.w, land ? 1280 : 720), yer = land ? 0.78 : 0.6;
    arka.uzak.scale.set(W / 1536 * 1.05); arka.uzak.position.set(g.x + g.w / 2, g.y + g.h * (yer - 0.02));
    arka.yakin.scale.set(W / 1536 * 1.08); arka.yakin.position.set(g.x + g.w / 2, g.y + g.h * (yer + 0.06)); arka.yakin.baseY = arka.yakin.y;
    const gy = g.y + (land ? 0.05 : 0.07) * g.h, gk = W / 1400;
    arka.girlandlar[0].scale.set(gk * 0.95); arka.girlandlar[0].position.set(g.x + g.w / 2, gy);
    arka.girlandlar[1].scale.set(gk * 0.8); arka.girlandlar[1].position.set(g.x + g.w * 0.22, gy + 70 * gk);
    arka.girlandlar[2].scale.set(gk * 0.8); arka.girlandlar[2].position.set(g.x + g.w * 0.8, gy + 64 * gk);
    arka.parilti.forEach((p, i) => { const u = (i + 0.5) / arka.parilti.length; p.position.set(g.x + g.w * (0.04 + 0.92 * u), gy + (16 + 26 * Math.sin(Math.PI * u)) * gk); });
    arka.isinlar[0].position.set(g.x + g.w * 0.22, g.y - 10); arka.isinlar[1].position.set(g.x + g.w * 0.78, g.y - 10);
    for (const b of arka.isinlar) b.scale.set(g.h / 900);
    arka.isinlar[0].tabanRot = -0.32; arka.isinlar[1].tabanRot = 0.32;
    for (const h of arka.gezen) { h.gw = g.w; h.gh = g.h; h.gx = g.x; h.gy = g.y; h.scale.set(g.w / 1280 * 9); }
    for (const h of arka.havuz) { h.zemin = g.y + g.h * (land ? 0.78 : 0.62); h.gw = g.w; h.gx = g.x; h.scale.set(g.w / 1280 * 7, g.w / 1280 * 1.6); }
  }

  // ---- the wheel: stand (plinth, two posts with lamps), the turning face, the fixed rim with 22 bulbs, the knives above the rim
  function carkKur() {
    const C = Y.cark, F = C.olcek / K15;          // F: sprite scale of a wheel texture so it shows at the wheel's design size
    komp = new PX.Container(); komp.label = 'komp'; S.katman.tahta.addChild(komp);
    const kaide = spr('cark/plinth', 0.5, 1); kaide.y = 343; kaide.scale.set(775 / Y.dosyalar['cark/plinth'][0]);
    const dl = spr('cark/post_l', 0.5, 1), dr = spr('cark/post_r', 0.5, 1); const ps = 640 / Y.dosyalar['cark/post_l'][1];
    dl.scale.set(ps); dr.scale.set(ps); dl.position.set(-425, 440); dr.position.set(425, 440);
    // the posts stand outside the bigger wheel, their lamps at the wheel's upper third (clear of the logo); cut at the plinth's foot
    const dMaske = new PX.Graphics().rect(-700, -400, 1400, 745).fill(0xffffff); komp.addChild(dMaske); dl.mask = dMaske; const dMaske2 = new PX.Graphics().rect(-700, -400, 1400, 745).fill(0xffffff); komp.addChild(dMaske2); dr.mask = dMaske2;
    komp.addChild(dl, dr, kaide);
    // the post lamps light the board: two soft cones that breathe
    arka.lambalar = [];
    for (const sx of [-1, 1]) { const c = spr('isik/cone_white', 0.5, 0.04); c.blendMode = 'add'; c.position.set(sx * 425, -179); c.rotation = -sx * 0.62; c.scale.set(0.95); c.alpha = c.taban = 0.22; komp.addChild(c); arka.lambalar.push(c);
      const f = spr('isik/lamp_flare', 0.5, 0.5, 0.42); f.blendMode = 'add'; f.position.set(sx * 425, -181); f.alpha = f.taban = 0.75; komp.addChild(f); arka.lambalar.push(f); }
    for (const sx of [-1, 1]) for (let j = 0; j < 2; j++) { const g = new PX.Sprite(E.doku('yumusak')); g.anchor.set(0.5); g.blendMode = 'add'; g.scale.set(1.5, 4); g.x = sx * 425 + (j ? 22 : -26) * sx; g.tint = 0xdff8ff; g.faz = sx + j * 2.2; g.hizi = 0.35 + j * 0.12; komp.addChild(g); parlak.push(g); }
    // glints slide along the plinth front and over the knife case (the stand catches the roaming light)
    for (let j = 0; j < 3; j++) { const g = new PX.Sprite(E.doku('yumusak')); g.anchor.set(0.5); g.blendMode = 'add'; g.scale.set(4, 1.4); g.tint = 0xe6fbff; g.kayan = true; g.faz = j * 2.3; g.hizi = 0.27 + j * 0.05; g.y = 290 + j * 16; komp.addChild(g); parlak.push(g); }
    salla = new PX.Container(); komp.addChild(salla);
    yuz = new PX.Container(); yuz.label = 'yuz';
    const face = spr('cark/face_full', 0.5, 0.5, F);
    yuz.addChild(face);
    // covers for the x0 slices during an act (the wedge mask tinted to the wheel's dark lacquer)
    const dis = M.CARK.dis, orta = M.CARK.orta;
    for (let i = 0; i < dis.length; i++) if (dis[i] === 0) { const c = kamaSprite('dis', i); c.tint = 0x0a2321; c.alpha = 0; c.blendMode = 'normal'; yuz.addChild(c); ortuler.push(c); }
    // hit flashes of every slice (add): kept in a map, invisible until a knife lands
    yuz.flas = {};
    for (let i = 0; i < dis.length; i++) { const f = kamaSprite('dis', i); f.alpha = 0; yuz.addChild(f); yuz.flas['dis:' + i] = f; }
    for (let i = 0; i < orta.length; i++) { const f = kamaSprite('orta', i); f.alpha = 0; yuz.addChild(f); yuz.flas['orta:' + i] = f; }
    // the Close Shave band: base + one glowing copy per segment (add)
    const bo = Y.kilpayi.bantOfset, band = spr('cark/kp_band', 0, 0, K15); band.position.set(bo[0], bo[1]); yuz.addChild(band);
    for (let k = 0; k < 8; k++) { const o = Y.kilpayi.parcaOfset[k], s = spr('cark/kp' + k, 0, 0, K15); s.position.set(o[0], o[1]); s.blendMode = 'add'; s.alpha = 0; yuz.addChild(s); kpParca.push(s); yuz.flas['ic:' + k] = s; }
    yuz.gobek = spr('cark/hub_cap', 0.5, 0.5, F); yuz.gobek.alpha = 0; yuz.addChild(yuz.gobek);
    // the values painted on the slices (digits from the atlas, radial; moved off her outline when needed)
    for (let i = 0; i < dis.length; i++) if (dis[i] > 0) etiketKoy('dis', i, 'x' + fmt(dis[i]), 23);
    for (let i = 0; i < orta.length; i++) etiketKoy('orta', i, 'x' + fmt(orta[i]), 22);
    yuz.asistanYeri = new PX.Container(); yuz.addChild(yuz.asistanYeri);       // the assistant goes here (kuklaKur)
    for (let k = 0; k < 8; k++) { const p = Y.kilpayi.etiket[k], t = yazi('kilpayi', 'x' + fmt(M.CARK.ic[k]), 19); t.position.set(p[0], p[1]); yuz.addChild(t); etiketler.push(t); }
    const jant = spr('cark/rim', 0.5, 0.5, F);
    jantKat = new PX.Container(); jantKat.addChild(jant);
    for (let i = 0; i < 22; i++) { const p = polar(8.5 + i * 360 / 22, 276), b = spr('isik/lamp_flare', 0.5, 0.5, 0.2); b.blendMode = 'add'; b.position.set(p.x, p.y); b.alpha = 0.3; jantKat.addChild(b); ampul.push(b); }
    jantKat.ates = spr('isik/fire_ring', 0.5, 0.5, 690 / Y.dosyalar['isik/fire_ring'][0]); jantKat.ates.blendMode = 'add'; jantKat.ates.alpha = 0; jantKat.addChild(jantKat.ates);
    jantKat.diller = [];
    for (let i = 0; i < 12; i++) { const p = polar(i * 30 + 15, 300), d = spr('isik/fire_tongue', 0.5, 0.95, 0.42); d.blendMode = 'add'; d.position.set(p.x, p.y); d.rotation = (i * 30 + 15) * RAD; d.alpha = 0; d.faz = i * 0.7; jantKat.addChild(d); jantKat.diller.push(d); }
    bicakKat = new PX.Container(); bicakKat.label = 'bicaklar';
    salla.addChild(yuz, jantKat, bicakKat);
    levhaKat = new PX.Container(); ucusKat = new PX.Container(); komp.addChild(levhaKat);
  }
  function kamaSprite(halka, i) {
    const n = M.CARK[halka].length, adim = 360 / n, F = Y.cark.olcek / K15, ad = halka === 'dis' ? 'cark/wedge_outer_flash' : 'cark/wedge_mid_flash';
    const s = spr(ad, 0.5, 0, F); const piv = halka === 'dis' ? [123, 615] : [120, 457];
    // the mask is a wedge at 12 o'clock whose pivot (the wheel centre) lies piv px below its top edge
    s.anchor.set(0.5, piv[1] / (halka === 'dis' ? 172 : 163)); s.rotation = i * adim * RAD; s.blendMode = 'add'; return s;
  }
  function etiketKoy(halka, i, metin, h) {
    const n = M.CARK[halka].length, adim = 360 / n, r0 = Y.cark[halka][0], r1 = halka === 'dis' ? Y.cark.jantIc : Y.cark[halka][1];
    const t = yazi('orta', metin, h), p = serbestNokta(i * adim, (r0 + r1) / 2, adim / 2 - 3, r0 + h * 0.6, r1 - h * 0.6, 10 + t.genislik * 0.3);
    const a = Math.atan2(p.x, -p.y); t.position.set(p.x, p.y); t.rotation = a; yuz.addChild(t); etiketler.push(t);
  }
  /* serbestNokta(a, r, yarim, rmin, rmax, pay): the point of the slice nearest (a, r) that is clear of her outline and the band */
  function yasakMi(a, r, pay) {
    for (let d = -1; d <= 1; d++) { const row = Y.yasak[(((Math.round(a) + d * Math.round(pay / Math.max(30, r) / RAD)) % 360) + 360) % 360]; for (const [r0, r1] of row) if (r >= r0 - pay * 0.4 && r <= r1 + pay * 0.4) return true; }
    return false;
  }
  function serbestNokta(a, r, yarim, rmin, rmax, pay) {
    if (!yasakMi(a, r, pay || 0)) return polar(a, r);
    let best = null;
    for (let da = 0; da <= yarim; da += 0.5) for (const sa of da ? [1, -1] : [1]) for (let rr = rmin; rr <= rmax; rr += 3) {
      const aa = a + sa * da; if (yasakMi(aa, rr, pay || 0)) continue;
      const c = Math.abs(da) * (Math.PI / 180) * r + Math.abs(rr - r) * 0.7; if (!best || c < best.c) best = { c, aa, rr };
    }
    return best ? polar(best.aa, best.rr) : polar(a, r);
  }

  // ---- the puppets: the assistant strapped to the face (turns with it), the masked thrower at the rim handle
  function kuklaKur(tA, tT) {
    asistan = S.Kukla.olustur(tA, {}); asistan.view.scale.set(Y.asistan.olcek); asistan.view.position.set(0, Y.asistan.oy);
    yuz.asistanYeri.addChild(asistan.view);
    atici = S.Kukla.olustur(tT, {}); komp.addChild(atici.view);
    arka.canta2 = spr('arka/knife_case', 0.5, 1); komp.addChild(arka.canta2);
    komp.addChild(ucusKat);
    aticiDiz('land');
  }
  function aticiDiz(layout) {
    const A = Y.atici, port = layout === 'port', k = port ? 0.92 : 1.0, g = port ? [-188, 628] : [262, 196];
    // the rig origin keeps the same offset from the grip point, scaled
    atici.view.scale.set(A.olcek * k);
    atici.view.position.set(g[0] + (A.x - A.tutma[0]) * k, g[1] + (A.y - A.tutma[1]) * k);
    SO.aticiKutu = [g[0] + (A.kutu[0] - A.tutma[0]) * k, g[1] + (A.kutu[1] - A.tutma[1]) * k, g[0] + (A.kutu[2] - A.tutma[0]) * k, g[1] + (A.kutu[3] - A.tutma[1]) * k];
    // his painted figure ends at the thighs: he stands behind his open knife case on the stage floor (it hides the cut)
    if (arka.canta2) { const cx = (SO.aticiKutu[0] + SO.aticiKutu[2]) / 2 + 12 * k; arka.canta2.position.set(cx, port ? 700 : 350); arka.canta2.scale.set(0.5 * k); }
  }

  // ---- over the board: plates (upright, following their slice), the applause counter, the logo
  function onKur() {
    alkisG = new PX.Container(); alkisG.visible = false;
    alkisG.hale = spr('isik/halo_ring', 0.5, 0.5, 0.62); alkisG.hale.blendMode = 'add'; alkisG.hale.alpha = 0.55;
    alkisG.levha = spr('levha/plate_top_s', 0.5, 0.5, 92 / Y.dosyalar['levha/plate_top_s'][1]);
    alkisG.addChild(alkisG.hale, alkisG.levha); alkisG.deger = 0; alkisG.yazi = null;
    komp.addChild(alkisG);
    logo = spr('ui/logo', 0, 0); S.katman.on.addChild(logo);
  }

  // =====================================================================================================================
  // 2. layout: the composition box (wheel + stand + thrower) is fitted into the shell's free area, horizontally centred
  // =====================================================================================================================
  let kompKutu = null;
  function diz() {
    const L = S.yerlesim; if (!L || !komp) return;
    const land = L.layout !== 'port';
    aticiDiz(land ? 'land' : 'port');
    arkaDiz();
    let f = { x: L.gorunen.x, y: L.gorunen.y, w: L.gorunen.w, h: L.gorunen.h * 0.86 };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - L.x) / L.k, y: (bolge.free.y - L.y) / L.k, w: bolge.free.w / L.k, h: bolge.free.h / L.k };
    // land: symmetric about the wheel so the wheel stays in the middle; the thrower is inside. port: the wheel and stand fill
    // the width and the thrower stands in front of the plinth, cut by the right edge on purpose (a foreground figure)
    const yari = land ? Math.max(Math.abs(SO.aticiKutu[2]), 560) + 6 : 330, ust = land ? -360 : -340, alt = land ? 345 : 702;   // land: 40 units over the rim for the shell's TOTAL strip
    kompKutu = { x0: -yari, x1: yari, y0: ust, y1: alt };
    const s = Math.min(f.w * 0.99 / (2 * yari), f.h * 0.99 / (alt - ust));
    komp.scale.set(s); komp.position.set(f.x + f.w / 2, f.y + (f.h - (alt - ust) * s) / 2 - ust * s);
    // the applause counter: left of the wheel (land) or over its top left (port); her free spot in the Death Wheel likewise
    if (land) { alkisG.position.set(-600, -130); SO.serbestYer = { x: -630, y: 224, k: 0.8 }; } else { alkisG.position.set(-238, -300); SO.serbestYer = { x: -238, y: 120, k: 0.62 }; }
    // props in front: rope and knife case at the bottom left of the window
    const g = L.gorunen;
    if (!arka.ip.parent) S.katman.arka.addChild(arka.ip);
    const pk = land ? 0.42 : 0.36; arka.ip.scale.set(pk);
    arka.ip.position.set(g.x + 120 * pk / 0.42, g.y + g.h * (land ? 0.9 : 0.7));
    arka.ip.visible = land;
    // the logo: top left, about a fifth of the width
    const lw = land ? Math.min(0.17 * g.w, 260) : 0.34 * g.w; logo.anchor.set(0.5); logo.scale.set(lw / logo.texture.width); logo.tabanOlcek = logo.scale.x; logo.position.set(g.x + 14 + lw / 2, g.y + (land ? 10 : 0.05 * g.h) + lw * logo.texture.height / logo.texture.width / 2);
    SO.serbest = f;
    levhaGuncelle();
    if (S.MANUAL) S.ciz && S.ciz();
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  // the composition's rectangle in CSS px (tests compare it with the shell's free area)
  function kutu() {
    const L = S.yerlesim; if (!L || !komp || !kompKutu) return null; const s = komp.scale.x * L.k, cx = L.x + komp.x * L.k, cy = L.y + komp.y * L.k;
    return { x: cx + kompKutu.x0 * s, y: cy + kompKutu.y0 * s, w: (kompKutu.x1 - kompKutu.x0) * s, h: (kompKutu.y1 - kompKutu.y0) * s, olcek: s, cark: 620 * s };
  }

  // =====================================================================================================================
  // 3. the wheel's motion (game clock) and the ambient life on the board (ambient clock)
  // =====================================================================================================================
  /* carkPlanla(firstRelease, gap, n, flight, aciSon, yon): the turn of this round, a pure function of the game time: speed up over
     ta, cruise until the last knife has landed, slow down over td; the cruise speed is chosen so the wheel stops on aciSon */
  function carkPlanla(o) {
    const ta = 0.45, td = o.td || 0.95, tc = o.ilk + Math.max(0, o.n - 1) * o.ara + o.ucus + 0.12, yon = o.yon || 1;
    const D0 = ((((o.aciSon - cark.aci) * yon) % 360) + 360) % 360, den = tc - ta / 2 + td / 2;
    let best = null; for (let k = 0; k < 14; k++) { const w = (D0 + 360 * k) / den; if (w < 150) continue; const c = Math.abs(w - 300); if (!best || c < best.c) best = { c, w, D: D0 + 360 * k }; }
    cark.plan = { g0: simdi(), ta, tc, td, w: best.w, D: best.D, yon, a0: cark.aci, son: o.aciSon };
    return new Promise(res => { cark.bitti = res; });
  }
  function carkTheta(p, t) {
    if (t <= p.ta) return p.w * t * t / (2 * p.ta);
    if (t <= p.tc) return p.w * p.ta / 2 + p.w * (t - p.ta);
    const u = Math.min(t - p.tc, p.td); return p.w * p.ta / 2 + p.w * (p.tc - p.ta) + p.w * u - p.w * u * u / (2 * p.td);
  }
  /* carkCevir(hedef, sure): a plain eased turn (act start: back upright) */
  function carkCevir(hedef, sure, yon) {
    const a0 = cark.aci, y = yon || 1, d = ((((hedef - a0) * y) % 360) + 360) % 360;
    cark.plan = null; return S.tween(sure, k => { cark.aci = a0 + y * d * k; carkUygula(); }, S.ease.inOut).then(() => { cark.aci = hedef; carkUygula(); });
  }
  function carkAdim() {
    const p = cark.plan; if (!p) return;
    const t = (simdi() - p.g0) / 1000;
    if (t >= p.tc + p.td) { cark.aci = p.son; cark.plan = null; carkUygula(); const r = cark.bitti; cark.bitti = null; if (r) r(); return; }
    cark.aci = p.a0 + p.yon * carkTheta(p, t); carkUygula();
  }
  function carkUygula() { const r = (cark.aci + cark.sway) * RAD; yuz.rotation = r; bicakKat.rotation = r; levhaGuncelle(); }
  const carkHizi = () => { const p = cark.plan; if (!p) return 0; const t = (simdi() - p.g0) / 1000; return t < p.ta ? p.w * t / p.ta : t < p.tc ? p.w : Math.max(0, p.w * (1 - (t - p.tc) / p.td)); };
  // ambient: rim bulbs chase (faster while the wheel turns), band segments breathe, garland bulbs twinkle, beams sway, fire licks
  function ortamAdim(dt, now) {
    if (!komp) return;
    const t = now / 1000, v = carkHizi(), hiz = 0.9 + v / 60;
    ampul.forEach((b, i) => { const ph = (t * hiz * 3 - i * 0.55) % (Math.PI * 2); b.alpha = (durum.yakis ? 0.95 : 0.22) + 0.5 * Math.max(0, Math.cos(ph)) ** 3; });
    kpParca.forEach((s, k) => { if (!s.flasta) s.alpha = 0.08 + 0.1 * Math.max(0, Math.sin(t * 1.3 - k * 0.78)); });
    arka.parilti.forEach(p => { p.alpha = 0.25 + 0.6 * Math.max(0, Math.sin(t * 2.1 + p.faz)) ** 4; });
    arka.isinlar.forEach((b, i) => { b.rotation = b.tabanRot + 0.17 * Math.sin(t * 0.62 + i * 2.1); b.alpha = 0.45 + 0.15 * Math.sin(t * 0.8 + i); });
    // the tent breathes: a slow push in and out of the painted plate (large, slow; never a jitter)
    for (const tp of [arka.tent, arka.tentP]) if (tp.tabanOlcek) { const k = 1 + 0.05 * (0.5 + 0.5 * Math.sin(t * 0.5)); tp.scale.set(tp.tabanOlcek * k); tp.x = tp.tabanX + 26 * Math.sin(t * 0.31); }
    for (const h of arka.havuz || []) if (h.gw) { h.x = h.gx + h.gw * (0.5 + 0.48 * Math.sin(t * h.hizi + h.faz)); h.y = h.zemin + 18 * Math.sin(t * 0.3 + h.faz); h.alpha = 0.16 + 0.08 * Math.sin(t * 0.5 + h.faz); }
    for (const h of arka.gezen || []) if (h.gw) { h.x = h.gx + h.gw * (0.5 + 0.45 * Math.sin(t * 0.17 + h.faz)); h.y = h.gy + h.gh * (0.42 + 0.25 * Math.sin(t * 0.13 + h.faz * 1.7)); h.alpha = 0.16 + 0.07 * Math.sin(t * 0.4 + h.faz); }
    for (const p of parlak) { const u = 0.5 + 0.5 * Math.sin(t * p.hizi + p.faz); if (p.kayan) { p.x = -440 + 1100 * u; p.alpha = 0.3 + 0.15 * Math.sin(t * 0.7 + p.faz); continue; } p.y = -180 + 500 * u; p.alpha = 0.4 + 0.2 * Math.sin(t * 0.9 + p.faz); }
    // the idle wheel rocks gently on its axle (the thrower's hand rests on it); a round fades the rocking out
    cark.swayGuc += ((cark.plan || durum.mesgul ? 0 : 1) - cark.swayGuc) * 0.04;
    cark.sway = cark.swayGuc * 2.4 * Math.sin(t * 0.95);
    if (!cark.plan) carkUygula();
    for (const l of arka.lambalar || []) if (l.alpha === l.taban || Math.abs(l.alpha - l.taban) < 0.02) l.alpha = l.taban * (0.92 + 0.08 * Math.sin(t * 1.7 + l.x));
    const ates = durum.act === 'fire';
    jantKat.ates.alpha += ((ates ? 0.85 + 0.15 * Math.sin(t * 9) : 0) - jantKat.ates.alpha) * 0.12; jantKat.ates.rotation = t * 0.6;
    jantKat.diller.forEach(d => { const hedef = ates ? 0.7 + 0.3 * Math.sin(t * 11 + d.faz) : 0; d.alpha += (hedef - d.alpha) * 0.15; d.scale.set(0.42, 0.42 * (0.85 + 0.3 * Math.abs(Math.sin(t * 7 + d.faz)))); });
    if (logo && logo.tabanOlcek) { logo.scale.set(logo.tabanOlcek * (1 + 0.025 * Math.sin(t * 1.1))); logo.rotation = 0.012 * Math.sin(t * 0.7); }
    if (arka.ip && arka.ip.visible) arka.ip.rotation = 0.02 * Math.sin(t * 0.8);
    if (alkisG.visible) { alkisG.hale.rotation = t * 0.5; alkisG.hale.alpha = 0.45 + 0.15 * Math.sin(t * 3); }
  }

  // =====================================================================================================================
  // 4. knives: where a book's knife lands on the face, the flight, the landing, plates
  // =====================================================================================================================
  function hedefNokta(e) {
    if (e.sekme) {                                // a bounce hits the fixed rim: somewhere on the upper rim, from the book's seed
      const a = -95 + (((e.tohum % 997) / 997) * 190); return { rim: true, a, r: 286, ...polar(a, 286) };
    }
    if (e.halka === 'ic') {
      const pts = Y.kilpayi.noktalar[e.dilim], fa = (e.sapma + 0.8) / 1.6, fd = Math.min(1, Math.max(0, (e.yaricap - 0.25) / 0.5));
      let best = pts[0], bc = 9; for (const p of pts) { const c = (p[2] - fa) ** 2 + 0.6 * (p[3] - fd) ** 2; if (c < bc) { bc = c; best = p; } }
      return { x: best[0], y: best[1], halka: 'ic' };
    }
    const n = M.CARK[e.halka].length, adim = 360 / n, r0 = Y.cark[e.halka][0] + 6, r1 = (e.halka === 'dis' ? Y.cark.jantIc : Y.cark[e.halka][1]) - 8;
    const a = e.dilim * adim + e.sapma * adim / 2, r = r0 + (0.1 + 0.8 * e.yaricap) * (r1 - r0);
    return Object.assign(serbestNokta(a, r, adim / 2 - 1.5, r0, r1, 12), { halka: e.halka });
  }
  function bicakDokusu(e) {
    if (e.altin) return 'bicak/knife_gold_stuck';
    if (e.act === 'fire') return 'bicak/knife_fire_stuck';
    return ['bicak/knife_stuck_l', 'bicak/knife_stuck_c', 'bicak/knife_stuck_r'][e.tohum % 3];
  }
  // the hand the knife leaves from, in composition coordinates
  function elNoktasi(kim) {
    if (kim === 'asistan') { const p = asistan.nokta('freeArmKnife', 118, -183); return komp.toLocal(asistan.view.toGlobal(p)); }
    const p = atici.nokta('throwFore', 4, -300); return komp.toLocal(atici.view.toGlobal(p));
  }
  /* firlat(e): the knife leaves the hand, spins end over end along a curve and meets its point ON the turning face (the target
     is re-read every frame, so it lands exactly where the face is when it arrives); then inis(e) */
  async function firlat(e, kim) {
    const bas = elNoktasi(kim), h = hedefNokta(e), sure = 0.3 * (kim === 'asistan' ? 1.15 : 1);
    const k = new PX.Sprite(tex(e.altin ? 'bicak/knife_gold_fly' : e.act === 'fire' ? 'bicak/knife_fire_fly' : 'bicak/knife_fly'));
    k.anchor.set(0.82, 0.5); k.scale.set(K15 * 0.95); ucusKat.addChild(k);
    const iz = E.iz({ renk: e.altin ? 0xffd66b : e.act === 'fire' ? 0xff7a2a : 0xe8f4ff, kalinlik: e.altin ? 16 : 9, uzunluk: 0.12 });
    const donus = (kim === 'asistan' ? -1 : 1) * (2 + (e.tohum % 2)) * Math.PI * 2;
    sfx(e.altin ? 'throw_gold' : 'throw_whoosh', { pan: kim === 'asistan' ? -0.4 : 0.4 });
    await S.tween(sure, (q, r) => {
      const hp = h.rim ? h : yuzdenKomp(h), cx = (bas.x + hp.x) / 2, cy = Math.min(bas.y, hp.y) - 70 - 40 * Math.abs(bas.x - hp.x) / 600;
      const x = (1 - r) * (1 - r) * bas.x + 2 * (1 - r) * r * cx + r * r * hp.x, y = (1 - r) * (1 - r) * bas.y + 2 * (1 - r) * r * cy + r * r * hp.y;
      k.position.set(x, y); k.rotation = Math.PI + donus * r; k.scale.set(K15 * (0.95 - 0.15 * r));
      const g = efx({ x, y }); iz.takip(g.x, g.y);
    }, S.ease.lin);
    iz.bitir(); k.destroy();
    if (h.rim) return sekme(e, h);
    return inis(e, h);
  }
  async function sekme(e, h) {
    const p = efx(h); E.patlat('kivilcim', p.x, p.y, { adet: 16 }); sfx('knife_ping', {});
    const k = spr('bicak/knife_fly', 0.5, 0.5, K15 * 0.85); k.position.set(h.x, h.y); ucusKat.addChild(k);
    const vx = (h.x > 0 ? 1 : -1) * (120 + (e.tohum % 80)), r0 = Math.random() * 6;
    await S.tween(0.75, (q, r) => { k.position.set(h.x + vx * r, h.y - 140 * r + 900 * r * r); k.rotation = r0 + 14 * r; k.alpha = 1 - Math.max(0, r - 0.6) / 0.4; }, S.ease.lin);
    k.destroy();
  }
  // the landing: the knife sticks (quiver about its tip, a crack under it, chips), the slice flashes, the plate shows the slice total
  async function inis(e, h) {
    SO.sayac.bicak++;
    const c = new PX.Container(); c.position.set(h.x, h.y); c.rotation = 0;
    const iz = spr(e.halka === 'ic' ? 'bicak/crack_1' : 'bicak/crack_2', 0.5, 0.62, e.halka === 'ic' ? 0.42 : 0.38); iz.rotation = (e.tohum % 360) * RAD; iz.alpha = 0.9;
    const b = spr(bicakDokusu(e), 0.5, 0.95, K15); b.rotation = ((e.tohum % 21) - 10) * RAD * 0.6;
    c.addChild(iz, b); c.bicak = b; c.e = e; bicakKat.addChild(c); saplananlar.push(c);
    // un-rotate so the knife stands in screen space at the moment it lands (it then turns with the face)
    c.rotation = -yuz.rotation;
    const p = efx(yuzdenKomp(h));
    sfx(e.altin ? 'knife_gold' : e.halka === 'ic' ? 'closeshave_hit' : 'knife_thud', { tier: e.halka === 'ic' ? 3 : e.halka === 'orta' ? 1 : 0 });
    E.patlat('toz', p.x, p.y, { adet: 6, olcek: [0.12, 0.24] });
    E.patlat('kirik', p.x, p.y, { adet: e.halka === 'ic' ? 10 : 5, renk: [0x2c6b4e, 0xe9dcc0], olcek: [0.12, 0.28], hiz: [80, 260] });
    if (e.altin) { E.sokHalkasi(p.x, p.y, { yaricap: 120, renk: 0xffd66b, sure: 0.6 }); E.patlat('isilti', p.x, p.y, { adet: 14, alan: [40, 40] }); }
    // quiver: a decaying swing about the tip
    const a0 = b.rotation, amp = (e.halka === 'ic' ? 14 : 9) * RAD;
    S.tween(0.55, (q, r) => { b.rotation = a0 + amp * Math.exp(-5 * r) * Math.sin(r * 34); b.scale.y = K15 * (1 - 0.12 * Math.exp(-14 * r)); }, S.ease.lin);
    E.sarsinti(e.halka === 'ic' ? 5 : 1.6, e.halka === 'ic' ? 0.32 : 0.14, { hedef: salla });
    // the slice lights up; the plate shows the slice's total (a second knife in the same slice: the plate grows, x2 / x4 chip)
    if (!e.sekme && e.deger > 0) {
      dilimFlas(e);
      levhaGoster(e, h);
    }
    // the assistant reacts to how close it came; the thrower to the result
    if (e.act !== 'death') {
      if (e.halka === 'ic') { yuzIfade('closeshave', 1.4); asistan.tepki('kilpayi'); flas(0xfff2f6, 0.5); sfx('crowd_ooh', {}); kalabalikDalga(1); }
      else if (e.halka === 'orta' && !(e.tohum % 2)) asistan.tepki('react_small');
      else if (e.altin) { yuzIfade('brow', 1.2); asistan.tepki('react_small'); }
    }
    if (e.kazanc > 0 && e.act) { sfx('crowd_applause', { tier: Math.min(4, Math.floor(e.alkis / 6)) }); kalabalikDalga(0.7); }
    else if (e.kazanc > 0) sfx(e.kazanc >= 1000 ? 'win_mid' : 'win_small', { tier: e.kazanc >= 10000 ? 3 : e.kazanc >= 1000 ? 2 : 1 });
  }
  function dilimFlas(e) {
    const key = e.halka + ':' + e.dilim, f = yuz.flas[key]; if (!f) return;
    const guc = Math.min(1, 0.55 + 0.2 * Math.log2(Math.max(1, e.katSayisi)));
    f.flasta = true;
    S.tween(e.katSayisi > 1 ? 0.8 : 0.5, (q, r) => { f.alpha = guc * (1 - r) * (e.katSayisi > 1 ? 0.65 + 0.35 * Math.cos(r * 18) : 1); }, S.ease.lin).then(() => { f.flasta = false; });
  }
  function levhaYap(tier, metin) {
    // the short plate, stretched a little for a 4-5 character value; the wide plate only when the value is long
    const base = 'levha/plate_' + ({ dis: 'low', orta: 'mid', ic: 'top' }[tier]);
    const t = yazi({ dis: 'dusuk', orta: 'orta', ic: 'kilpayi' }[tier], metin, 34);
    const ps = 60 / Y.dosyalar[base + '_s'][1], ws = Y.dosyalar[base + '_s'][0] * ps;
    const gerek = (t.genislik + 30) / (ws * 0.86), wide = gerek > 1.5, ad = base + (wide ? '_w' : '_s');
    const c = new PX.Container(), p = spr(ad, 0.5, 0.5, 60 / Y.dosyalar[ad][1]);
    if (!wide && gerek > 1) p.scale.x *= gerek;
    const maxw = p.width * 0.8; if (t.genislik > maxw) t.scale.set(maxw / t.genislik);
    t.y = tier === 'dis' ? 0 : 2; c.addChild(p, t); c.genislik = p.width; return c;
  }
  function levhaGoster(e, h) {
    const key = e.halka + ':' + e.dilim; let L = levhalar.get(key);
    const metin = 'x' + fmt(e.dilimToplam);
    if (L) { levhaKat.removeChild(L.view); L.view.destroy({ children: true }); }
    else { L = { nokta: { x: h.x, y: h.y } }; levhalar.set(key, L); }
    L.view = levhaYap(e.halka, metin); L.kat = e.katSayisi; levhaKat.addChild(L.view);
    const olc = Math.min(1.35, 1 + 0.12 * Math.log2(Math.max(1, e.katSayisi)));
    S.tween(0.36, (q, r) => { const s = r < 0.45 ? 0.5 + 0.75 * (r / 0.45) : 1.25 - 0.25 * ((r - 0.45) / 0.55); L.view.scale.set(olc * s * (r < 0.45 ? 1 : 1 + 0.06 * Math.sin((r - 0.45) * 20) * (1 - r))); }, S.ease.lin);
    if (e.katSayisi > 1) {
      const chip = levhaYap('orta', 'x' + e.katSayisi); chip.scale.set(0.62); L.view.addChild(chip); chip.position.set(L.view.children[0].width / 2 / olc + 6, -34);
      sfx('stack_up', { semis: Math.min(12, 3 * Math.log2(e.katSayisi)) });
    }
    levhaGuncelle();
  }
  function levhaGuncelle() {
    if (!levhaKat) return;
    for (const L of levhalar.values()) { const p = yuzdenKomp(L.nokta); L.view.position.set(p.x, p.y - 58); }
  }
  async function temizleCark(hizli) {
    const eski = saplananlar.splice(0), lv = [...levhalar.values()]; levhalar = new Map();
    if (!eski.length && !lv.length) return;
    if (!hizli) sfx('knives_pull', {});
    const sure = hizli ? 0.01 : 0.32;
    await Promise.all(eski.map((c, i) => S.wait(hizli ? 0 : i * 0.02).then(() => S.tween(sure, (q, r) => { c.bicak.y = -40 * r; c.alpha = 1 - r; }, S.ease.in)))
      .concat(lv.map(L => S.tween(sure, (q, r) => { L.view.alpha = 1 - r; L.view.scale.set(L.view.scale.x * (1 - 0.02)); }, S.ease.in))));
    for (const c of eski) c.destroy({ children: true });
    for (const L of lv) L.view.destroy({ children: true });
  }
  function flas(renk, guc) { E.gecis.parlama && E.gecis.parlama({ renk, harman: 'add', guc }); }
  let ifadeJeton = 0;
  function yuzIfade(ad, sure) {
    const j = ++ifadeJeton, heads = ['head', 'head_brow', 'head_closeshave', 'head_wink'], hedef = ad ? 'head_' + ad : 'head';
    for (const h of heads) asistan.boya(h, { goster: h === hedef });
    if (sure) S.wait(sure, { ambient: true }).then(() => { if (j === ifadeJeton) for (const h of heads) asistan.boya(h, { goster: h === 'head' }); });
  }
  let aticiYuz = 'head';
  function aticiIfade(ad) { const heads = ['head', 'head_focus', 'head_delight', 'head_blindfold'], h = ad ? 'head_' + ad : 'head'; aticiYuz = h; for (const x of heads) atici.boya(x, { goster: x === h }); }
  function alkisGoster(v, ilk) {
    alkisG.visible = true;
    if (alkisG.yazi) { alkisG.removeChild(alkisG.yazi); alkisG.yazi.destroy({ children: true }); }
    alkisG.yazi = yazi('kilpayi', 'x' + v, 50); alkisG.yazi.y = 3; alkisG.addChild(alkisG.yazi);
    const w = Math.max(1, alkisG.yazi.genislik / (alkisG.levha.width * 0.72)); if (w > 1) alkisG.yazi.scale.set(1 / w);
    const b = 1 + Math.min(0.5, v / 60);
    S.tween(ilk ? 0.5 : 0.34, (q, r) => { const s = r < 0.4 ? 0.7 + 0.8 * (r / 0.4) : 1.5 - 0.5 * ((r - 0.4) / 0.6); alkisG.scale.set(b * s); }, S.ease.lin);
    alkisG.deger = v;
  }

  // =====================================================================================================================
  // 5. the event player
  // =====================================================================================================================
  function blokSay(ev, i) {        // knives of this block (until carkDur) and the stop angle
    let n = 0, aci = 0; for (let j = i + 1; j < ev.length; j++) { if (ev[j].type === 'bicak') n++; if (ev[j].type === 'carkDur') { aci = ev[j].aci; break; } }
    return { n, aci };
  }
  const ARA = { 1: 0.3, 5: 0.36, 10: 0.27 };
  const OLAY = {
    // a round of knives: the thrower cranks, the wheel spins up; every knife has its release time on the wheel's plan
    async tur(e, i, ev, hooks) {
      hooks.spinStart({ first: true, free: false });
      const b = blokSay(ev, i);
      st.blok = { ilk: e.bicakSayisi === 1 ? 0.6 : 0.4, ara: ARA[e.bicakSayisi] || 0.3, ucus: 0.3, n: b.n, kim: 'atici' };
      st.blok.g0 = simdi();
      st.carkBitti = carkPlanla({ ilk: st.blok.ilk, ara: st.blok.ara, n: b.n, ucus: st.blok.ucus, aciSon: b.aci, yon: e.yon });
      atici.oyna('crank'); sfx('wheel_spin', {}); sfx('crank', {});
      aticiIfade('focus');
      st.ucuslar = []; st.sira = 0;
    },
    async bicak(e, i, ev, hooks) {
      const B = st.blok, r = B.g0 + (B.ilk + st.sira * B.ara) * 1000; st.sira++;
      if (e.act && e.alkis !== alkisG.deger) { alkisGoster(e.alkis); sfx('applause_up', { semis: Math.min(12, e.alkis / 3) }); }
      await bekleKadar(r - (B.kim === 'asistan' ? 300 : 260));
      if (B.kim === 'asistan') asistan.oyna('throw_free'); else atici.oyna('throw');
      await bekleKadar(r);
      const p = firlat(e, B.kim).then(() => { if (e.toplam > st.bildirilen) { st.bildirilen = e.toplam; hooks.win({ total: st.bildirilen }); } });
      st.toplam = e.toplam; st.ucuslar.push(p);
    },
    async carkDur(e) {
      await Promise.all(st.ucuslar); st.ucuslar = [];
      await st.carkBitti; sfx('wheel_stop', {});
      if (!durum.act) aticiIfade(null);
    },
    async turKazanc(e, i, ev, hooks) {
      hooks.spinEnd({ win: e.win, total: st.toplam });
      const x = e.win / 100;
      if (e.win === 0 && !ev.some(o => o.type === 'actTetik')) { asistan.tepki('sad'); yuzIfade('brow', 1.3); }
      else if (x >= 5) { atici.tepki('delight'); asistan.tepki('react_big'); yuzIfade('wink', 1.2); }
      else if (x > 0) atici.tepki('delight');
      if (st.slam) S.saat.slam(false);
    },
    // golden knives open acts: each one glows and the crowd gasps before the first act card
    async actTetik(e) {
      sfx('act_trigger', {}); durum.yakis = true;
      for (const a of e.acts) {
        const c = saplananlar.find(s => s.e.sira === a.sira && s.e.altin);
        if (c) { const p = efx(komp.toLocal(c.toGlobal({ x: 0, y: -30 }))); E.sokHalkasi(p.x, p.y, { yaricap: 200, renk: 0xffd66b, sure: 0.8 }); E.patlat('isilti', p.x, p.y, { adet: 22, alan: [60, 60] }); const h = E.hale(p.x, p.y, { yaricap: 90, renk: 0xffd66b, nabiz: 3, sure: 1.2 }); }
      }
      asistan.tepki('bonus'); yuzIfade('brow', 1.6); atici.tepki('delight'); aticiIfade('delight'); kalabalikDalga(1);
      await S.wait(1.1); durum.yakis = false;
    },
    async actBasla(e, i, ev, hooks) {
      SO.sayac.act++;
      if (e.satin && !st.spinBasladi) { hooks.spinStart({ first: true, free: false }); st.spinBasladi = true; }
      if (root.Ses && root.Ses.isit) root.Ses.isit(['act_' + e.kind, 'music:' + (e.kind === 'death' ? 'gizli' : 'bonus')]);
      st.act = { kind: e.kind, once: st.toplam, actSayisi: e.actSayisi };
      // an act is part of the round, not a session of free rounds: no card, no counter. The light changes, the characters take
      // their roles and the shell shows its name for a moment (hooks.ozelTur)
      if (hooks.ozelTur) hooks.ozelTur({ kind: e.kind, ad: SO.actAdi ? SO.actAdi(e.kind) : e.kind });   // ui-core 0.3.0: no card, no counter; a short title strip, autoplay may stop here
      // no picture card over the wheel (owner, 1 Dec): the act enters with the stage itself (light, blindfold, fire, her cuffs)
      await actGecis(e.kind, true); SO.sayac.baslik = (SO.sayac.baslik || 0) + 1;
      const b = blokSay(ev, i);
      const kim = e.kind === 'death' ? 'asistan' : 'atici';
      st.blok = { ilk: 0.5, ara: e.kind === 'death' ? 0.6 : 0.5, ucus: 0.3, n: b.n, kim };
      alkisGoster(e.alkisBas, true);
      st.blok.g0 = simdi();
      st.carkBitti = carkPlanla({ ilk: st.blok.ilk, ara: st.blok.ara, n: b.n, ucus: st.blok.ucus * 1.15, aciSon: b.aci, yon: e.sira % 2 ? 1 : -1, td: 1.0 });
      if (kim === 'atici') atici.oyna('crank'); sfx('wheel_spin', {});
      st.ucuslar = []; st.sira = 0; st.bildirilen = Math.max(st.bildirilen, st.toplam);
    },
    async taban(e, i, ev, hooks) {
      // the Death Wheel is topped up to its floor, on screen: a big gold plate stamps the floor value over the wheel
      const ek = e.yeni - e.onceki; st.toplam += ek; st.bildirilen = st.toplam;
      const L = levhaYap('ic', 'x' + fmt(e.yeni)); L.scale.set(0.2); levhaKat.addChild(L);
      sfx('taban_stamp', { tier: 3 });
      await S.tween(0.45, (q, r) => L.scale.set(0.2 + 1.9 * S.ease.back(r)), S.ease.lin);
      E.sarsinti(8, 0.35, { hedef: komp }); hooks.win({ total: st.toplam });
      await S.wait(0.7); await S.tween(0.3, (q, r) => { L.alpha = 1 - r; }); L.destroy({ children: true });
    },
    async actSon(e, i, ev, hooks) {
      // the act closes on the stage: its total stamps over the wheel on a gold plate (the live TOTAL x above keeps counting)
      hooks.win({ total: st.toplam }); st.bildirilen = st.toplam;
      await actKapanis(e);
      if (hooks.ozelTurBitti) hooks.ozelTurBitti({ kind: e.kind });
      await actGecis(e.kind, false);
      st.act = null;
    },
    wincap(e, i, ev, hooks) { st.tavan = true; st.toplam = e.win; st.bildirilen = e.win; hooks.wincap({ win: e.win }); E.sarsinti(12, 0.5, { hedef: komp }); },
    async finalWin(e, i, ev, hooks) { const kart = hooks.final({ win: e.win }); await kutla(e.win / 100 / st.bedel, kart, ev.some(o => o.type === 'actBasla' && o.kind === 'death')); },
  };

  /* actGecis(kind, ac): into an act the wheel is cleared (knives pulled out, plates gone), its x0 slices are covered, the light
     and colour of the tent change and the characters take their act roles; out of an act everything returns */
  async function actGecis(kind, ac) {
    SO.sayac.gecis++;
    if (ac) {
      sfx('act_' + kind, {});
      await temizleCark(false);
      durum.act = kind;
      if (root.Ses && root.Ses.muzik) root.Ses.muzik(kind === 'death' ? 'gizli' : 'bonus');
      S.tween(0.5, (q, r) => { for (const c of ortuler) c.alpha = 0.86 * r; });
      const renk = { blindfold: 0x6c3cff, fire: 0xff5a1e, death: 0x7a1240 }[kind];
      E.gecis.renk(renk, { guc: kind === 'death' ? 0.4 : 0.24, vinyet: 0.55, sure: 0.6 });
      const ton = kind === 'fire' ? 'fire' : kind === 'death' ? 'death' : null;
      if (ton) S.tween(0.7, (q, r) => { arka.ton[ton].alpha = r; arka.ton[ton + 'P'].alpha = r; });
      if (kind === 'blindfold') { aticiIfade('blindfold'); atici.tepki('delight'); asistan.tepki('react_small'); yuzIfade('brow', 1.8); }
      if (kind === 'fire') { aticiIfade('focus'); asistan.tepki('kilpayi'); yuzIfade('closeshave', 1.2); sfx('fire_ignite', {}); E.patlat('koz', efx({ x: 0, y: 260 }).x, efx({ x: 0, y: 260 }).y, { adet: 30 }); }
      if (kind === 'death') await serbestBirak(true);
    } else {
      await temizleCark(false);
      S.tween(0.5, (q, r) => { for (const c of ortuler) c.alpha = 0.86 * (1 - r); });
      E.renkKatmani().sifirla(0.6);
      for (const t of ['fire', 'death']) if (arka.ton[t].alpha > 0) S.tween(0.6, (q, r) => { arka.ton[t].alpha = 1 - r; arka.ton[t + 'P'].alpha = 1 - r; });
      if (kind === 'death') await serbestBirak(false);
      durum.act = null; alkisG.visible = false; alkisG.deger = 0; aticiIfade(null);
      if (root.Ses && root.Ses.muzik) root.Ses.muzik('base');
    }
  }
  /* actKapanis(e): the act total on a big gold plate over the wheel, rays behind it for a big one */
  async function actKapanis(e) {
    const L = levhaYap('ic', 'x' + fmt(e.win)); L.scale.set(0.2); levhaKat.addChild(L);
    const p = efx({ x: 0, y: 0 }), buyuk = e.win / 100 >= 50;
    const isin = buyuk ? E.isinlar(p.x, p.y, { yaricap: 420 * komp.scale.x, renk: e.kind === 'death' ? 0xff4d7a : 0xfff0c8, alfa: 0.5, katman: S.katman.sahne }) : null;
    sfx('act_total', { tier: buyuk ? 3 : 1 }); SO.sayac.kapanis = (SO.sayac.kapanis || 0) + 1; kalabalikDalga(1.2); sfx('crowd_applause', { tier: buyuk ? 4 : 2 });
    atici.tepki('delight'); if (!durum.serbest) { asistan.tepki('react_big'); yuzIfade('wink', 1.4); }
    await S.tween(0.42, (q, r) => L.scale.set(0.2 + 1.8 * S.ease.back(r)), S.ease.lin);
    E.patlat('isilti', p.x, p.y, { adet: 24, alan: [160, 60] });
    await S.wait(buyuk ? 1.2 : 0.8);
    await S.tween(0.3, (q, r) => { L.alpha = 1 - r; }); L.destroy({ children: true });
    if (isin) isin.kapat(0.4);
  }
  /* serbestBirak(ac): Death Wheel. The wheel turns upright, her cuffs break, she hops off to the stage and takes a knife;
     at the end she hops back and is cuffed again. The thrower cowers at the rim. */
  async function serbestBirak(ac) {
    const kollar = ['upperArmL', 'upperArmR', 'forearmL', 'forearmR', 'cuffL', 'cuffR', 'ankleCuff'];
    await carkCevir(0, 0.8, 1);
    const v = asistan.view, yer = SO.serbestYer;
    if (ac) {
      durum.serbest = true;
      sfx('death_break', {});
      for (const n of ['cuffL', 'cuffR', 'ankleCuff']) { const p = efx(komp.toLocal(v.toGlobal(asistan.nokta(n, 0, 0)))); E.patlat('kirik', p.x, p.y, { adet: 8, renk: [0xd8dde8, 0x8a8f9c], olcek: [0.12, 0.3] }); E.patlat('kivilcim', p.x, p.y, { adet: 8 }); }
      for (const n of kollar) asistan.boya(n, { goster: false });
      asistan.boya('freeArmKnife', { goster: true }); asistan.boya('freeArmHip', { goster: true });
      yuzIfade('brow');
      const g = komp.toLocal(v.toGlobal({ x: 0, y: 0 })); komp.addChildAt(v, komp.getChildIndex(ucusKat)); v.position.set(g.x, g.y);
      const s0 = Y.asistan.olcek, s1 = s0 * yer.k;
      S.tween(0.5, (q, r) => { yuz.gobek.alpha = r; });
      await S.tween(0.75, (q, r) => { v.position.set(g.x + (yer.x - g.x) * r, g.y + (yer.y - g.y) * r - 120 * Math.sin(Math.PI * r)); v.scale.set(s0 + (s1 - s0) * r); }, S.ease.inOut);
      E.patlat('toz', efx(yer).x, efx({ x: yer.x, y: yer.y + 260 * yer.k }).y, { adet: 10 });
      asistan.tepki('free_idle'); atici.tepki('cower'); aticiIfade('focus'); E.ortam && sfx('crowd_ooh', {});
    } else {
      asistan.birak(); atici.birak();
      const g = { x: v.x, y: v.y }, hedef = komp.toLocal(yuz.toGlobal({ x: 0, y: Y.asistan.oy })), s0 = v.scale.x, s1 = Y.asistan.olcek;
      await S.tween(0.7, (q, r) => { v.position.set(g.x + (hedef.x - g.x) * r, g.y + (hedef.y - g.y) * r - 110 * Math.sin(Math.PI * r)); v.scale.set(s0 + (s1 - s0) * r); }, S.ease.inOut);
      yuz.asistanYeri.addChild(v); v.position.set(0, Y.asistan.oy); v.scale.set(s1);
      for (const n of kollar) asistan.boya(n, { goster: null });
      asistan.boya('freeArmKnife', { goster: null }); asistan.boya('freeArmHip', { goster: null });
      sfx('death_break', { semis: 4, vol: 0.7 }); yuzIfade('wink', 1.2); asistan.tepki('react_big');
      S.tween(0.4, (q, r) => { yuz.gobek.alpha = 1 - r; });
      durum.serbest = false;
    }
  }

  /* oynat(round, hooks, ctx): plays one round's events in order. round.events is the engine's book. */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [];
    st = { bedel: Math.max(1, (M.MODES[round.mode] && M.MODES[round.mode].cost) || 1), toplam: 0, bildirilen: 0, act: null, tavan: false, gec: false, slam: false, kartli: false, spinBasladi: false, ucuslar: [], carkBitti: null, blok: null, ctx: ctx || {} };
    durum.mesgul = true; SO.sayac.tur++; S.saat.skip(false); S.saat.slam(false);
    await temizleCark(!!(ctx && (ctx.turbo || ctx.quick)) || durum.turbo > 0);
    try {
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i];
        // a skipped act is NOT played faster: what is left of it is only added up, then the act's total card (shell rule)
        if (st.gec && st.act && e.type !== 'actSon') {
          if (e.type === 'bicak') { st.toplam = e.toplam; st.sira++; }
          else if (e.type === 'taban') st.toplam += e.yeni - e.onceki;
          else if (e.type === 'wincap') { st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); }
          else if (e.type === 'carkDur') { await Promise.all(st.ucuslar); st.ucuslar = []; cark.plan = null; cark.aci = e.aci; carkUygula(); const r = cark.bitti; cark.bitti = null; if (r) r(); }
          continue;
        }
        if (st.gec && e.type === 'actSon') { hooks.win({ total: st.toplam }); st.bildirilen = st.toplam; }
        const h = OLAY[e.type]; say(e.type);
        if (h) await h(e, i, ev, hooks); else console.warn('sahne-oyun: no handler for event "' + e.type + '"');
      }
    } finally {
      durum.mesgul = false; S.saat.skip(false); S.saat.slam(false); if (kutlama) kutlaBitir();
      if (cark.plan && cark.bitti) { cark.aci = cark.plan.son; cark.plan = null; carkUygula(); const r = cark.bitti; cark.bitti = null; r(); }
      if (durum.act) { durum.act = null; alkisG.visible = false; }
    }
  }

  // =====================================================================================================================
  // 6. celebrations: while the shell's card is open the tent celebrates behind it, in proportion to the win
  // =====================================================================================================================
  async function kutla(x, kart, jackpot) {
    if (!(x >= SO.esikler.big) || st.gec) { await kart; return; }
    SO.sayac.kutlama++;
    const m = efx({ x: 0, y: 0 }), k = komp.scale.x * (S.yerlesim ? 1 : 1);
    asistan.tepki(durum.serbest ? 'throw_free' : 'react_big'); yuzIfade('wink', 2); atici.tepki('delight');
    sfx('bigwin', { tier: x >= SO.esikler.epic ? 4 : x >= SO.esikler.mega ? 3 : 2 });
    durum.yakis = true;
    kutlama = { isin: E.isinlar(m.x, m.y, { yaricap: 560 * k, renk: jackpot ? 0xff4d7a : 0xfff0c8, alfa: jackpot ? 0.6 : 0.45, katman: S.katman.sahne }), parilti: E.yayici('isilti', { x: m.x, y: m.y, oran: 18, alan: [500 * k, 420 * k], ambient: false }) };
    E.sarsinti(x >= SO.esikler.epic || jackpot ? 10 : 5, 0.45, { hedef: komp });
    kalabalikDalga(1.2); sfx('crowd_applause', { tier: 4 });
    try { await kart; } finally { kutlaBitir(); }
  }
  function kutlaBitir() { const k = kutlama; kutlama = null; durum.yakis = false; if (!k) return; if (k.parilti) k.parilti.yokEt && k.parilti.yokEt(); if (k.isin) k.isin.kapat(0.4); }

  // ---- what the shell tells the stage ----
  function slam() { if (!st || st.slam) return; st.slam = true; S.saat.slam(true); }
  function skip() { if (!st || !st.act) return; st.gec = true; S.saat.skip(true); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 2.7 : durum.turbo === 1 ? 1.7 : 1) * (quick ? 1.3 : 1)); }
  function bosta(d) { if (d === 'bosta' && asistan && asistan.durum !== 'idle' && !durum.serbest) asistan.birak(); }
  function secildi(s) { if (!atici || durum.mesgul) return; atici.tepki('crank'); if (+s.etiket >= 10) { yuzIfade('brow', 1); asistan.tepki('react_small'); } }

  Object.assign(SO, { yukle, yerlestir, oynat, slam, skip, hiz, bosta, secildi, kutu, OLAY, hedefNokta, carkPlanla, elNoktasi });
  Object.defineProperties(SO, { maskot: { get: () => asistan }, atici: { get: () => atici }, durum: { get: () => durum }, cark: { get: () => cark }, komp: { get: () => komp } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
