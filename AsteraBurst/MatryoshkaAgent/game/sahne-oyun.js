/* sahne-oyun.js — Matryoshka Agent's stage (AsteraBurst AB3, verb OPEN), one PixiJS canvas on the shared stage core (game/sahne/).
     1. SahneOyun.yukle()      Sahne.kur + textures + digit atlases + room, lamp, table, the spy puppet, the dolls
     2. SahneOyun.yerlestir()  the composition (spy + table + dolls) is fitted into the free area the shell reports; the table
                               front runs on under the bar, the room covers the whole window
     3. SahneOyun.oynat()      the event player: one handler per event of math/OLAYLAR.md (masa, bebek, tetik, ozelBasla,
                               wincap, ozelBitti, finalWin), in the order the engine wrote them; nothing looks ahead
     4. special rounds (Safehouse / Deep Cover / Red Square: light, colour, FILE counter) and celebrations behind the shell's cards
   The stage never touches the bar, the balance or a card: it calls the hooks the shell hands to playRound (ui-core API.md §3).
   Numbers on the canvas are drawn with the game's painted digit atlases (art/parca/rakam), never a font.
   karar: ajan — the spy is a hand-written cut-out rig (two-bone IK arms reaching for dolls), not a Sahne.Kukla clip
   definition: the hands must follow the lid they lift and the doll they tap, which clip tracks cannot do.                  */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const PX = () => root.PIXI;
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));                 // development: game clock multiplier
  const ORT = 0.245, ICK = 0.82, BUYU = 0.93;     // inner doll rises at 0.82 of its shell, then settles at 0.93 (the table never empties)                                          // doll halves overlap (art/PARCALAR.md §1); inner doll scale
  const YUZ = { general: 'general', balerin: 'balerin', sifreci: 'bilim', kozmonot: 'astronot', siyah: 'siyah', altin: 'altin' };
  const SIRA = ['general', 'balerin', 'casus', 'bilim', 'satranc', 'astronot'];   // inner shells of an ordinary doll follow this order
  const SADE = ['general', 'balerin', 'sifreci', 'kozmonot'];
  const RENK = { kirmizi: 0xc8202c, buz: 0xcfe6ff, amber: 0xffb45a, lacivert: 0x24306e, kizil: 0xff2a22, altin: 0xffcf5a };

  const SO = { hazir: false, para: v => String(v), esikler: { big: 20, mega: 50, epic: 100 },      // x of what the round cost (kit 1.0.1 counts the same way)
    sayac: { tur: 0, olay: {}, kutlama: 0, gecis: 0, acilan: 0, kabuk: 0, ciftAjan: 0, dosya: 0, mikrofilm: 0, masa: 0 } };
  let komp = null, katman = {}, arka = {}, casus = null, slotlar = [], duzenAd = 'n1', bolge = null, dosya = null, logo = null;
  let durum = { ozel: null, turbo: 0, hizli: false, mesgul: false, n: 1, yon: 'land' }, st = null, kutlama = null, ozelGorsel = {};
  const ATLAS = {};

  // =====================================================================================================================
  // geometry of the two design frames (komp space). y of a doll slot = table top + f * table height.
  // =====================================================================================================================
  const MASA_ORAN = 607 / 2048;
  const DUZEN = {
    land: { W: 1280, H: 720, masa: { x: 640, y: 396, w: 1400 }, casusS: 0.31, casusY: 352, lamba: { x: 405, y: -40, w: 185 }, dosya: { x: 1150, y: 92 },
      n1: { casusX: 815, slots: [{ x: 640, f: 0.55, H: 515 }] },
      n5: { casusX: 760, slots: [0, 1, 2, 3, 4].map(i => ({ x: 640 + (i - 2) * 240, f: 0.52, H: 446 })) },
      n10: { casusX: 758, slots: [0, 1, 2, 3, 4].map(i => ({ x: 640 + (i - 2) * 236, f: 0.30, H: 356 })).concat([0, 1, 2, 3, 4].map(i => ({ x: 640 + (i - 2) * 236, f: 0.585, H: 268 }))) },
      // special rounds: 4 dolls at the back with a gap in the middle (the spy stands there), 4 in front between them
      n8: { casusX: 640, slots: [-2, -1, 1, 2].map(i => ({ x: 640 + i * 236, f: 0.30, H: 335 })).concat([-1.5, -0.5, 0.5, 1.5].map(i => ({ x: 640 + i * 236, f: 0.575, H: 300 }))) } },
    port: { W: 720, H: 1280, masa: { x: 360, y: 820, w: 1000 }, casusS: 0.42, casusY: 500, lamba: { x: 130, y: 150, w: 170 }, dosya: { x: 630, y: 215 },
      n1: { casusX: 470, slots: [{ x: 350, f: 0.56, H: 640 }] },
      n5: { casusX: 470, slots: [-1, 0, 1].map(i => ({ x: 360 + i * 232, f: 0.30, H: 440 })).concat([-0.5, 0.5].map(i => ({ x: 360 + i * 232, f: 0.58, H: 400 }))) },
      n10: { casusX: 455, slots: [0, 1, 2, 3, 4].map(i => ({ x: 360 + (i - 2) * 140, f: 0.30, H: 300 })).concat([0, 1, 2, 3, 4].map(i => ({ x: 360 + (i - 2) * 140, f: 0.585, H: 270 }))) },
      n8: { casusX: 360, slots: [-2, -1, 1, 2].map(i => ({ x: 360 + i * 140, f: 0.30, H: 290 })).concat([-1.5, -0.5, 0.5, 1.5].map(i => ({ x: 360 + i * 140, f: 0.58, H: 275 }))) } },
  };
  const D = () => DUZEN[durum.yon];
  const masaH = () => D().masa.w * MASA_ORAN;
  const tabanY = f => D().masa.y + f * masaH();
  const duzenOf = n => (n === 1 ? 'n1' : n === 5 ? 'n5' : n === 8 ? 'n8' : 'n10');

  // ---- small helpers ----
  const tex = ad => S.doku.al(ad);
  const spr = (ad, ax, ay) => { const s = new (PX().Sprite)(tex(ad)); s.anchor.set(ax === undefined ? 0.5 : ax, ay === undefined ? 0.5 : ay); return s; };
  const lerp = (a, b, k) => a + (b - a) * k;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const sfx = (ad, o) => S.sfx(ad, o);
  // a tween whose object was removed meanwhile (the table was re-dealt) just stops drawing it: a destroyed Pixi object has no transform
  const T = (sn, fn, e) => S.tween(sn * (st ? st.tz : 1), (a, b) => { try { fn(a, b); } catch (er) { if (!/null|destroyed/i.test(String(er && er.message))) throw er; } }, e);
  const W8 = sn => S.wait(sn * (st ? st.tz : 1));
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  // value in hundredths of the bet -> 'x0.1', 'x12.35', 'x2.5K'
  function fmtX(v) {
    const x = v / 100;
    if (x >= 10000) return 'x' + trim(x / 1000, 1) + 'K';
    if (x >= 1000) return 'x' + trim(x / 1000, 2) + 'K';
    return 'x' + trim(x, x >= 100 ? 1 : 2);
  }
  const trim = (v, d) => { const p = 10 ** d; return String(Math.floor(v * p + 1e-6) / p); };
  const tierOf = v => (v >= 500 ? 'altin' : v >= 100 ? 'mor' : 'mavi');      // value tier of a plate / a doll total (hundredths)
  const LEVHA = { mavi: 'levha1_mavi', mor: 'levha2_mor', altin: 'levha3_altin' };

  // =====================================================================================================================
  // 1. loading and building
  // =====================================================================================================================
  const DOKULAR = ['disari_169', 'disari_916', 'oda_169', 'oda_916', 'kar_uzak_169', 'kar_uzak_916', 'kar_yakin_169', 'kar_yakin_916',
    'lamba', 'lamba_isik', 'lamba_parilti', 'masa', 'masa_ust_golge', 'bebek_golge', 'bebek_ic', 'mikrofilm', 'mikrofilm_parlak', 'mikrofilm_hale',
    'altin_hale', 'siyah_hale', 'deepcover_huzme', 'deepcover_perde_169', 'deepcover_perde_916', 'redsquare_parilti_169', 'redsquare_parilti_916',
    'redsquare_isinlar', 'amblem_safehouse', 'amblem_deepcover', 'amblem_doubleagents', 'levha1_mavi', 'levha2_mor', 'levha3_altin', 'logo', 'rakam_mavi', 'rakam_mor', 'rakam_altin']
    .concat(...['general', 'balerin', 'casus', 'bilim', 'satranc', 'astronot', 'siyah', 'altin'].map(y => ['bebek_' + y + '_ust', 'bebek_' + y + '_alt']))
    .concat(['govde', 'govde_yaka_on', 'bas_soguk', 'bas_kas', 'bas_sevinc', 'bas_saskin', 'ustkol_sol', 'ustkol_sag', 'onkol_sol', 'onkol_sag',
      'el_tutan_sol', 'el_tutan_sag', 'el_acik_sol', 'el_acik_sag', 'bonus_poz'].map(p => 'casus_' + p));

  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: '#0b1220' });
    S.saat.setSpeed(HIZ);
    ilerleme(0.1);
    SO.dokular = await S.doku.yukle({ taban: 'assets/art/', dosyalar: DOKULAR });
    ilerleme(0.75);
    for (const ad of ['rakam_mavi', 'rakam_mor', 'rakam_altin']) {
      const r = await fetch('assets/art/' + ad + '.json'); if (!r.ok) throw new Error('not found: assets/art/' + ad + '.json');
      atlasKur(ad.replace('rakam_', ''), await r.json(), tex(ad));
    }
    ilerleme(0.85);
    const P = PX();
    for (const ad of ['arka', 'komp', 'on']) katman[ad] = new P.Container();
    S.katman.arka.addChild(katman.arka); S.katman.sahne.addChild(katman.komp); S.katman.ust.addChild(katman.on);
    komp = katman.komp;
    arkaKur(); kompKur(); casusKur(); dosyaKur(); logoKur();
    durum.n = 1; durum.secilen = 1; masaKur(rastgeleYuzler(1), { anlik: true });
    S.dinle('fit', diz); diz();
    S.every(ortamAdim);                       // ambient: breathing, lamp, snow, idle life
    S.every(oyunAdim, { ambient: false });    // game clock: hands follow lids and dolls at turbo speed too
    yasamKur();
    S.test.kaydet('oyun', () => ({ ozel: durum.ozel, turbo: durum.turbo, mesgul: durum.mesgul, sayac: SO.sayac, n: durum.n, duzen: duzenAd, yon: durum.yon,
      casus: casus ? casus.durum : null, kutlama: !!kutlama, kutu: kutu(), dosya: dosya && dosya.view.visible ? dosya.deger : null, etiket: slotlar.map(s => s.etiketDeger) }));
    ilerleme(1); SO.hazir = true;
  }

  // ---- painted digits: one texture per glyph, cut out of the atlas (json scaled by tools/varlik.py) ----
  function atlasKur(ad, js, t) {
    const P = PX(), fr = {};
    for (const [c, f] of Object.entries(js.frames)) fr[c] = { t: new P.Texture({ source: t.source, frame: new P.Rectangle(t.frame.x + f.x, t.frame.y + f.y, f.w, f.h) }), f };
    ATLAS[ad] = { fr, gh: js.glyphHeight, base: js.baseline };
  }
  /* yazi(set, text, h): a container of glyph sprites, centred on (0, 0); h = glyph height in komp px */
  function yazi(set, metin, h) {
    const P = PX(), A = ATLAS[set], k = h / A.gh, c = new P.Container(); let x = 0;
    for (const ch of metin) { const g = A.fr[ch]; if (!g) continue; const s = new P.Sprite(g.t); s.scale.set(k); s.position.set(x, (g.f.y - A.base) * k); c.addChild(s); x += (g.f.w - A.gh * 0.03) * k; }
    for (const s of c.children) { s.x -= x / 2; s.y += h * 0.5; }
    c.genislik = x; return c;
  }

  // ---- the room: outside (parallax drift), far and near snow, the room with transparent glass, a searchlight now and then
  function arkaKur() {
    const P = PX(), K = katman.arka;
    arka.disari = spr('disari_169'); arka.huzme = spr('deepcover_huzme', 0.5, 0); arka.huzme.blendMode = 'add'; arka.huzme.alpha = 0;
    arka.karU = new P.TilingSprite({ texture: tex('kar_uzak_169'), width: 100, height: 100 }); arka.karY = new P.TilingSprite({ texture: tex('kar_yakin_169'), width: 100, height: 100 });
    arka.oda = spr('oda_169'); arka.perde = spr('deepcover_perde_169'); arka.perde.blendMode = 'multiply'; arka.perde.alpha = 0;
    arka.kizil = spr('redsquare_parilti_169'); arka.kizil.blendMode = 'screen'; arka.kizil.alpha = 0;
    arka.karGolge = new P.TilingSprite({ texture: tex('kar_uzak_169'), width: 100, height: 100 }); arka.karGolge.blendMode = 'multiply'; arka.karGolge.tint = 0x5a6a88; arka.karGolge.alpha = 0.55;
    K.addChild(arka.disari, arka.karU, arka.karY, arka.huzme, arka.oda, arka.karGolge, arka.perde, arka.kizil);
    arka.t = 0;
  }
  function arkaCiz() {
    const Y = S.yerlesim; if (!Y) return; const g = Y.gorunen, o = durum.yon === 'port' ? '916' : '169';
    arka.disari.texture = tex('disari_' + o); arka.oda.texture = tex('oda_' + o); arka.perde.texture = tex('deepcover_perde_' + o); arka.kizil.texture = tex('redsquare_parilti_' + o);
    arka.karU.texture = tex('kar_uzak_' + o); arka.karY.texture = tex('kar_yakin_' + o);
    // cover the visible window; the room is anchored to the bottom so the floor never shows a gap under the table
    const ow = o === '169' ? 2048 : 1152, oh = o === '169' ? 1152 : 2048, k = Math.max(g.w / ow, g.h / oh);
    arka.k = k; arka.cx = g.x + g.w / 2; arka.cy = g.y + g.h - oh * k / 2;
    for (const s of [arka.oda, arka.perde, arka.kizil]) { s.scale.set(k * ow / s.texture.width); s.position.set(arka.cx, arka.cy); }
    arka.disari.scale.set(1.08 * k * ow / arka.disari.texture.width); arka.disari.position.set(arka.cx, arka.cy);
    for (const t of [arka.karU, arka.karY, arka.karGolge]) { t.width = ow * k; t.height = oh * k; t.position.set(arka.cx - ow * k / 2, arka.cy - oh * k / 2); t.tileScale.set(k * ow / t.texture.width); }
    // the window: art/PARCALAR.md §6 (16:9 glass x357-1685 y160-623 of 2048x1152; 9:16 x189-962 y200-1001)
    const cam = o === '169' ? [357, 160, 1685, 623] : [189, 200, 962, 1001];
    arka.cam = { x: arka.cx + (cam[0] - ow / 2) * k, y: arka.cy + (cam[1] - oh / 2) * k, w: (cam[2] - cam[0]) * k, h: (cam[3] - cam[1]) * k };
    arka.huzme.scale.set(arka.cam.h * 1.5 / arka.huzme.texture.height); arka.huzme.position.set(arka.cam.x + arka.cam.w * 0.5, arka.cam.y + arka.cam.h * 1.05);
  }

  // ---- the composition: lamp, spy (back half), table, dolls, spy's forearms and hands, light cone, labels
  function kompKur() {
    const P = PX();
    for (const ad of ['casusArka', 'lamba', 'masa', 'bebekler', 'casusOn', 'isik', 'etiket', 'ucan']) { katman[ad] = new P.Container(); komp.addChild(katman[ad]); }
    katman.isik.blendMode = 'add';
    arka.masa = spr('masa', 0.5, 0); arka.masaGolge = spr('masa_ust_golge', 0.5, 0); arka.masaGolge.blendMode = 'multiply';
    arka.masaKar = new P.TilingSprite({ texture: tex('kar_yakin_169'), width: 100, height: 100 }); arka.masaKar.blendMode = 'multiply'; arka.masaKar.tint = 0x3a5a4a; arka.masaKar.alpha = 0.5;
    arka.masaKarMaske = new P.Graphics(); arka.masaKar.mask = arka.masaKarMaske;
    katman.masa.addChild(arka.masa, arka.masaKar, arka.masaKarMaske, arka.masaGolge);
    arka.lamba = new P.Container(); const lb = spr('lamba', 0.5, 0); arka.lamba.addChild(lb);
    arka.koni = spr('lamba_isik', 0.5, 0); arka.koni.alpha = 0.42; arka.parilti = spr('lamba_parilti'); arka.parilti.alpha = 0.7;
    // the lamp's pool of light on the felt (moves with the swing) and the lamp's reflection on the dolls' lacquer
    arka.havuz = spr('lamba_parilti'); arka.havuz.alpha = 0.65; arka.parlak = new P.Container();
    katman.lamba.addChild(arka.lamba); katman.isik.addChild(arka.havuz, arka.koni, arka.parilti, arka.parlak);
    // special round light: rays behind the table (Red Square), a sweeping beam (Deep Cover)
    ozelGorsel.isin = spr('redsquare_isinlar'); ozelGorsel.isin.blendMode = 'add'; ozelGorsel.isin.alpha = 0; katman.casusArka.addChildAt(ozelGorsel.isin, 0);
    ozelGorsel.huzme = spr('deepcover_huzme', 0.5, 0); ozelGorsel.huzme.blendMode = 'add'; ozelGorsel.huzme.alpha = 0; katman.casusArka.addChildAt(ozelGorsel.huzme, 0);
  }
  function kompCiz() {
    const d = D(), m = d.masa;
    arka.masa.scale.set(m.w / arka.masa.texture.width); arka.masa.position.set(m.x, m.y);
    arka.masaGolge.scale.set(m.w / arka.masaGolge.texture.width); arka.masaGolge.position.set(m.x, m.y);
    // the felt only (art/PARCALAR.md §3: the top 58 % of the table picture), inset from the brass corners
    const fh = m.w * MASA_ORAN * 0.56; arka.masaKar.position.set(m.x - m.w * 0.47, m.y + 6); arka.masaKar.width = m.w * 0.94; arka.masaKar.height = fh; arka.masaKar.tileScale.set(0.9);
    arka.masaKarMaske.clear().poly([m.x - m.w * 0.41, m.y + 8, m.x + m.w * 0.41, m.y + 8, m.x + m.w * 0.47, m.y + fh, m.x - m.w * 0.47, m.y + fh]).fill(0xffffff);
    const L = d.lamba, lb = arka.lamba.children[0]; arka.lamba.position.set(L.x, L.y); lb.scale.set(L.w / lb.texture.width);
    arka.lambaBoy = lb.height;
    ozelGorsel.isin.position.set(d.W / 2, m.y - 60); ozelGorsel.isin.scale.set(d.W * 1.1 / ozelGorsel.isin.texture.width);
    ozelGorsel.huzme.position.set(d.W / 2, -60); ozelGorsel.huzme.scale.set(d.H * 1.0 / ozelGorsel.huzme.texture.height);
  }

  // =====================================================================================================================
  // dolls. A doll actor: base centre at (0, 0); bottom half, inner contents (masked under the table line), the bottom half's
  // front lip over them, the top half (lifts). Every pose is set from rest each frame of a tween (no accumulated offsets).
  // =====================================================================================================================
  function bebekYap(yuz, H) {
    const P = PX(), d = YUZ[yuz] || yuz, ut = tex('bebek_' + d + '_ust'), at = tex('bebek_' + d + '_alt');
    const s = H / (ut.height + at.height * (1 - ORT)), view = new P.Container();
    const golge = spr('bebek_golge'); golge.blendMode = 'multiply'; golge.width = at.width * s * 1.15; golge.scale.y = golge.scale.x * 0.8; golge.y = -4;
    const alt = new P.Sprite(at); alt.anchor.set(0.5, 1); alt.scale.set(s);
    const ic = new P.Container(); const maske = new P.Graphics().rect(-H, -H * 3, H * 2, H * 3).fill(0xffffff); ic.mask = maske;
    const dudak = new P.Sprite(new P.Texture({ source: at.source, frame: new P.Rectangle(at.frame.x, at.frame.y + at.frame.height * 0.13, at.frame.width, at.frame.height * 0.87) }));
    dudak.anchor.set(0.5, 1); dudak.scale.set(s);
    const kesik = -(at.height * (1 - ORT)) * s;
    const ustK = new P.Container(); ustK.y = kesik; const ust = new P.Sprite(ut); ust.anchor.set(0.5, 1); ust.scale.set(s); ustK.addChild(ust);
    const temas = spr('bebek_golge'); temas.blendMode = 'multiply'; temas.width = at.width * s * 0.9; temas.scale.y = temas.scale.x * 0.55; temas.y = kesik + 6; temas.alpha = 0;
    view.addChild(golge, alt, maske, ic, dudak, temas, ustK);
    return { uid: ++bebekNo, view, yuz, d, H, s, w: at.width * s, uw: ut.width * s, uh: ut.height * s, kesik, alt, dudak, ic, ustK, ust, golge, temas, acik: false };
  }
  // a slot: a doll position on the table; it owns the current (innermost so far) actor and its label
  function slotYap(tanim, yuz) {
    const P = PX(), view = new P.Container();
    const sl = { view, x: tanim.x, base: tabanY(tanim.f), H0: tanim.H, yuz, cur: null, etiket: null, etiketDeger: 0, toplam: 0, bitti: false, sonuc: null, icerik: null };
    view.position.set(sl.x, sl.base);
    sl.cur = bebekYap(yuz, sl.H0); view.addChild(sl.cur.view);
    return sl;
  }
  // the innermost solid doll (one piece, never opens)
  function icYap(H) {
    const P = PX(), view = new P.Container(), sp = spr('bebek_ic', 0.5, 1); sp.height = H; sp.scale.x = sp.scale.y;
    const golge = spr('bebek_golge'); golge.blendMode = 'multiply'; golge.width = sp.width * 1.2; golge.scale.y = golge.scale.x * 0.8; golge.y = -4;
    view.addChild(golge, sp);
    return { view, H, w: sp.width, kesik: -H * 0.4, ustK: null, kati: true, acik: true };
  }
  let bebekNo = 0;
  const rastgeleYuzler = n => Array.from({ length: n }, () => SADE[Math.floor(Math.random() * SADE.length)]);

  /* masaKur(yuzler, { ozel, anlik }): clears the table and sets the closed dolls of a round (the deal). Resolves when they stand. */
  async function masaKur(yuzler, o) {
    o = o || {}; SO.sayac.masa++;
    const eski = slotlar; slotlar = [];
    duzenAd = duzenOf(yuzler.length); diz(true);
    const d = D()[duzenAd];
    // old dolls slide down behind the table edge and fade
    if (eski.length) {
      if (o.anlik) for (const s of eski) s.view.destroy({ children: true });
      else {
        etiketTemizle(eski);
        T(0.18, k => { for (const s of eski) { s.view.alpha = 1 - k; s.view.y = s.base + 40 * k; } }, S.ease.quadIn).then(() => { for (const s of eski) s.view.destroy({ children: true }); });
        await W8(0.1);
      }
    }
    // back row first (drawn behind), the order of `sira`
    yuzler.forEach((y, i) => { const sl = slotYap(d.slots[i], y); sl.i = i; slotlar.push(sl); });
    for (const sl of slotlar.slice().sort((a, b) => a.base - b.base)) katman.bebekler.addChild(sl.view);
    casusHedefSifirla();
    if (o.anlik) return;
    sfx('deal', { n: slotlar.length });
    // the deal: each doll drops in from above and lands with a squash (its own little delay, left to right)
    await Promise.all(slotlar.map((sl, i) => (async () => {
      const v = sl.view, dy = -sl.H0 * 0.35; v.alpha = 0; v.y = sl.base + dy; sl.inis = true;
      await W8(i * (slotlar.length > 5 ? 0.035 : 0.06));
      await T(0.16, k => { v.alpha = Math.min(1, k * 3); v.y = sl.base + dy * (1 - k); }, S.ease.quadIn);
      await T(0.16, k => { const q = Math.sin(Math.PI * k); v.scale.set(1 + 0.05 * q, 1 - 0.08 * q); }, S.ease.lin);
      if (!v.destroyed) v.scale.set(1); sl.inis = false;
    })()));
  }
  function etiketTemizle(liste) { for (const s of liste) if (s.etiket) { const e = s.etiket; s.etiket = null; T(0.15, k => { e.view.alpha = 1 - k; }).then(() => e.view.destroy({ children: true })); } }

  // ---- the label over a doll: a value plate (its material = the value tier) with the painted number ----
  function etiketYap(sl) {
    const P = PX(), view = new P.Container(), h = Math.max(34, Math.round(sl.H0 * 0.085));
    const plaka = new P.NineSliceSprite({ texture: tex('levha1_mavi'), leftWidth: 48, rightWidth: 48, topWidth: 30, bottomWidth: 30 });
    const yz = new P.Container(); view.addChild(plaka, yz);
    const e = { view, plaka, yz, h, deger: 0, set(v, o) {
      e.deger = v; const t = tierOf(v); plaka.texture = tex(LEVHA[t]);
      yz.removeChildren().forEach(c => c.destroy({ children: true }));
      const y = yazi(t, fmtX(v), h); yz.addChild(y);
      const w = Math.max(h * 2.6, y.genislik + h * 1.1), ph = h * 1.75; plaka.width = w; plaka.height = ph; plaka.position.set(-w / 2, -ph / 2 + h * 0.04);
      if (o && o.bump) T(0.32, k => { const q = Math.sin(Math.PI * k) * (1 - k * 0.4); view.scale.set(1 + 0.22 * q); }, S.ease.lin).then(() => { if (!view.destroyed) view.scale.set(1); });
    } };
    view.position.set(sl.x, etiketY(sl, h)); view.alpha = 0;
    katman.etiket.addChild(view); return e;
  }
  const etiketY = (sl, h) => sl.base - (sl.cur ? sl.cur.H : sl.H0) - h * 1.05;
  function etiketYer(sl, anim) {
    const e = sl.etiket; if (!e) return; const y0 = e.view.y, y1 = etiketY(sl, e.h);
    if (!anim) { e.view.y = y1; return; } T(0.2, k => { if (!e.view.destroyed) e.view.y = lerp(y0, y1, k); }, S.ease.out);
  }
  function etiketGuncelle(sl, v, bump) {
    if (!sl.etiket) { sl.etiket = etiketYap(sl); const e = sl.etiket; T(0.14, k => { e.view.alpha = k; }); }
    sl.etiket.set(v, { bump }); sl.etiketDeger = v;
  }

  /* bebekAc(sl, e, o): one doll opened shell by shell (the book's katmanlar), then the double agent and the FILE multiply.
     o.ozel: special round (the FILE counter steps with each shell; the doll's win is sum x agent x FILE). */
  async function bebekAc(sl, e, o) {
    o = o || {}; const L = e.katmanlar; sl.toplam = 0; sl.mikrofilm = !!e.mikrofilm;
    casusOdak(sl, true);
    if (e.altin || L.length >= 5) casusDurum('ongerilim');
    for (let j = 0; j < L.length; j++) {
      const son = j === L.length - 1;
      await kabukAc(sl, j, L[j], son ? (e.mikrofilm ? 'mikrofilm' : 'ic') : 'bebek', e, o);
      // tension only from what the screen shows: the doll is already 4 shells deep and still opening
      if (!son && j === 3) casusDurum('ongerilim');
    }
    casusOdak(sl, false);
    let v = sl.toplam;
    if (e.ciftAjan > 1 && v > 0) { await ciftAjanAni(sl, e.ciftAjan, v); v *= e.ciftAjan; }
    if (o.ozel && v > 0) { await dosyaCarp(sl, e.dosya); }
    sl.bitti = true; sl.sonuc = e.odeme;
    if (e.odeme > 0) { etiketGuncelle(sl, e.odeme, false); SO.sayac.acilan++; }
    else { const c = sl.cur; T(0.3, k => { c.view.tint = lerpRenk(0xffffff, 0x8a8f9c, k); }); }
    const x = e.odeme / 100;
    if (x >= 20) casusDurum('buyuk'); else if (x >= 2 && !o.ozel) casusDurum('kucuk');
  }
  const lerpRenk = (a, b, k) => { const r = (a >> 16 & 255) + ((b >> 16 & 255) - (a >> 16 & 255)) * k, g = (a >> 8 & 255) + ((b >> 8 & 255) - (a >> 8 & 255)) * k, bl = (a & 255) + ((b & 255) - (a & 255)) * k; return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl); };

  // one shell: prepare (the doll squats, the lid presses) -> lift (the top half rises and tilts, the next doll rises out of the
  // bottom half, the plate pops) -> clear (the shells fade, the inner doll lands on the table). Lateral drift of the doll's base: 0.
  async function kabukAc(sl, j, katmanV, icerik, e, o) {
    const P = PX(), cur = sl.cur, H = cur.H, yon = (sl.i + j) % 2 ? 1 : -1;
    SO.sayac.kabuk++; cur.acik = true;
    let nx = null, y0, yUst, yIn;
    if (icerik === 'bebek') {
      nx = bebekYap(icYuz(sl.yuz, j + 1), H * ICK); y0 = cur.kesik + nx.H * 0.98; yUst = -H * 0.05;
    } else if (icerik === 'ic') {
      nx = icYap(H * ICK * 0.92); y0 = cur.kesik + nx.H * 0.98; yUst = -H * 0.05;
    } else {
      const c = new P.Container(), hale = spr('mikrofilm_hale'), mf = spr('mikrofilm_parlak'); hale.blendMode = 'add';
      mf.width = cur.w * 0.78; mf.scale.y = mf.scale.x; mf.rotation = -0.22; hale.width = cur.w * 1.6; hale.scale.y = hale.scale.x; hale.alpha = 0;
      c.addChild(hale, mf); nx = { view: c, H: mf.height, mikrofilm: true, hale, mf }; y0 = cur.kesik + mf.height; yUst = cur.kesik - mf.height * 0.55;
    }
    nx.view.y = y0; cur.ic.addChild(nx.view);
    const rr = yon * rnd(4, 7) * Math.PI / 180, kalk = H * (durum.n === 1 ? 0.2 : 0.17);
    // 1. prepare: the doll squats a little, the lid presses down
    await T(0.1, k => { const q = Math.sin(Math.PI * k); cur.view.scale.set(1 + 0.02 * q, 1 - 0.035 * q); cur.ustK.y = cur.kesik + 3 * q; }, S.ease.lin);
    sfx('shell_open', { k: j + 1 });
    // 2. lift
    let plaka = null;
    await T(0.24, (k, raw) => {
      cur.ustK.y = cur.kesik - kalk * k; cur.ustK.x = yon * cur.w * 0.16 * k; cur.ustK.rotation = rr * k; cur.temas.alpha = 0.55 * Math.sin(Math.PI * Math.min(1, raw * 1.4));
      nx.view.y = lerp(y0, yUst, S.ease.out(Math.min(1, raw * 1.15)));
      if (!plaka && raw >= 0.35) plaka = plakaCik(sl, cur, katmanV, o);
    }, S.ease.out);
    if (icerik === 'mikrofilm') mikrofilmParla(nx);
    // 3. clear: the top half goes on up and fades; an inner doll lands on the table, the outer bottom half sinks away
    const sonKabuk = icerik === 'mikrofilm';
    await T(0.22, (k, raw) => {
      cur.ustK.y = cur.kesik - kalk - H * 0.06 * k; cur.ustK.x = yon * cur.w * (0.16 + 0.3 * k); cur.ustK.rotation = rr * (1 + 1.2 * k); cur.ustK.alpha = 1 - S.ease.out(k); cur.temas.alpha = 0;
      if (!sonKabuk) { cur.alt.alpha = cur.dudak.alpha = cur.golge.alpha = 1 - k; cur.alt.y = cur.dudak.y = H * 0.03 * k; nx.view.y = lerp(yUst, 0, S.ease.quadIn(raw)); }
    }, S.ease.quadIn);
    if (!sonKabuk) {
      // the inner doll is now the slot's doll: re-parent it at the same place, drop the empty shells
      // the inner doll is now the slot's doll; it settles a little larger than it rose (0.82 -> 0.93 of the shell it came from)
      const yeni = nx.kati ? icYap(H * BUYU * 0.92) : bebekYap(nx.yuz, H * BUYU); sl.view.addChild(yeni.view); cur.view.destroy({ children: true }); sl.cur = yeni;
      const k0 = nx.H / yeni.H; yeni.view.scale.set(k0); etiketYer(sl, true);
      T(0.2, k => { const q = Math.sin(Math.PI * k); yeni.view.scale.set(lerp(k0, 1, S.ease.out(k)) * (1 + 0.03 * q), lerp(k0, 1, S.ease.out(k)) * (1 - 0.05 * q)); }, S.ease.lin).then(() => { if (!yeni.view.destroyed) yeni.view.scale.set(1); });
    } else {
      cur.ustK.visible = false; sl.icerik = nx;
    }
    if (plaka) await plaka;
  }
  const icYuz = (dis, j) => { if (dis === 'siyah' || dis === 'altin') return dis; const i = Math.max(0, SIRA.indexOf(YUZ[dis] || dis)); return SIRA[(i + j) % SIRA.length]; };

  // the shell's plate pops out of the bottom half, flies up into the doll's label; a blank plate is a dull one that fades
  async function plakaCik(sl, cur, kv, o) {
    const P = PX(), v = kv.deger, c = new P.Container(), h = Math.max(33, Math.round(sl.H0 * 0.08));
    const tier = v > 0 ? tierOf(v) : 'mavi', pl = spr(LEVHA[tier]); c.addChild(pl);
    let yz = null;
    if (v > 0) { yz = yazi(tier, fmtX(v), h); c.addChild(yz); }
    pl.width = Math.max(h * 2.4, (yz ? yz.genislik : 0) + h * 1.0); pl.height = h * 1.7;
    if (!(v > 0)) { pl.tint = 0x5c6070; pl.alpha = 0.85; }
    const bas = { x: sl.x, y: sl.base + cur.kesik }, hedef = { x: sl.x, y: sl.etiket ? sl.etiket.view.y : etiketY(sl, Math.max(34, Math.round(sl.H0 * 0.085))) };
    c.position.set(bas.x, bas.y); c.scale.set(0.3); katman.ucan.addChild(c);
    sfx(v > 0 ? 'plate_' + (tier === 'altin' ? 'big' : tier === 'mor' ? 'mid' : 'small') : 'plate_blank', { k: kv.k });
    if (o && o.ozel && kv.dosya) dosyaAdim(kv.dosya);
    if (!(v > 0)) {
      await T(0.36, k => { c.scale.set(lerp(0.3, 0.8, S.ease.out(k))); c.y = bas.y - 70 * S.ease.out(k); c.alpha = 1 - Math.max(0, k - 0.5) * 2; }, S.ease.lin);
      c.destroy({ children: true }); return;
    }
    // up: a short pop over the doll (readable), then into the label
    await T(0.2, k => { c.scale.set(lerp(0.3, 1.08, k)); c.y = lerp(bas.y, bas.y - sl.H0 * 0.3, k); }, S.ease.out);
    await T(0.2, k => { c.x = lerp(bas.x, hedef.x, k); c.y = lerp(bas.y - sl.H0 * 0.3, hedef.y, k); c.scale.set(lerp(1.08, 0.75, k)); c.alpha = 1 - Math.max(0, k - 0.7) * 3; }, S.ease.inOut);
    c.destroy({ children: true });
    sl.toplam += v; etiketGuncelle(sl, sl.toplam, true);
  }

  // the double agent: the black doll's x2 / x3 / x5 stamps onto its label, the label counts to the product
  async function ciftAjanAni(sl, ca, v) {
    SO.sayac.ciftAjan++;
    const P = PX(), hale = spr('siyah_hale'), c = new P.Container(), h = Math.max(46, sl.H0 * 0.15), y = yazi('altin', 'x' + ca, h);
    hale.blendMode = 'add'; hale.width = sl.cur.w * 2.2; hale.scale.y = hale.scale.x; hale.position.set(sl.x, sl.base - sl.cur.H * 0.5); hale.alpha = 0;
    katman.isik.addChild(hale); c.addChild(y); c.position.set(sl.x, sl.base - sl.cur.H * 0.55); katman.ucan.addChild(c);
    sfx('double_agent', { x: ca });
    await T(0.22, k => { hale.alpha = 0.9 * k; c.scale.set(lerp(2.4, 1, S.ease.out(k))); c.alpha = Math.min(1, k * 2); }, S.ease.lin);
    const g = S.katman.efekt.toLocal(c.getGlobalPosition()); S.Efekt.sokHalkasi(g.x, g.y, { yaricap: 120 * komp.scale.x, renk: 0xd8d8e8, sure: 0.35 });
    await W8(0.16);
    const hedef = sl.etiket ? sl.etiket.view.position : { x: sl.x, y: sl.base - sl.H0 };
    const b = { x: c.x, y: c.y };
    await T(0.2, k => { c.x = lerp(b.x, hedef.x, k); c.y = lerp(b.y, hedef.y, k); c.scale.set(lerp(1, 0.6, k)); hale.alpha = 0.9 * (1 - k); }, S.ease.inOut);
    c.destroy({ children: true }); hale.destroy();
    etiketGuncelle(sl, v * ca, true);
  }

  // special round: the FILE multiplier flies from the counter onto the doll's label
  async function dosyaCarp(sl, dv) {
    if (!dosya || !dv) return;
    const P = PX(), c = new P.Container(), y = yazi('altin', 'x' + dv, 40); c.addChild(y);
    const bas = { x: dosya.view.x, y: dosya.view.y + 8 }, hedef = sl.etiket ? sl.etiket.view.position : { x: sl.x, y: sl.base - sl.H0 };
    c.position.set(bas.x, bas.y); katman.ucan.addChild(c); sfx('file_stamp', { x: dv });
    await T(0.26, k => { c.x = lerp(bas.x, hedef.x, k); c.y = lerp(bas.y, hedef.y, k) - 60 * Math.sin(Math.PI * k); c.scale.set(1 + 0.3 * Math.sin(Math.PI * k)); }, S.ease.inOut);
    c.destroy({ children: true });
  }

  function mikrofilmParla(nx) {
    SO.sayac.mikrofilm++; sfx('microfilm');
    T(0.35, k => { nx.hale.alpha = 0.9 * k; nx.hale.scale.set(nx.hale.scale.x); }, S.ease.out);
    nx.nabiz = true; casusDurum('saskin');
  }

  // =====================================================================================================================
  // the spy: back half (upper arms < body < head < fur collar) behind the table, forearms and hands in front of the dolls.
  // Joints and pivots: art/PARCALAR.md §4 (= qa/sanat/kontrol.py PIV, BAG). Arms: two-bone IK to a target, safe arcs.
  // States: bosta (idle), ongerilim (tension), kucuk, buyuk (reactions), hayal (disappointment), ozel (special round pose).
  // =====================================================================================================================
  function casusKur() {
    const P = PX(), A = katman.casusArka, O = katman.casusOn, sp = n => spr('casus_' + n);
    const c = casus = { parca: {}, durum: 'bosta', t: 0, bas: 'bas_soguk', basA: {}, el: {}, sirt: 0, egil: 0, basEg: 0, bak: 0, bakHedef: 0, tepkiBitis: 0, poz: 0 };
    const pv = (s, x, y) => { s.anchor.set(x, y); return s; };
    c.parca.ustkol_sol = pv(sp('ustkol_sol'), 0.62, 0.14); c.parca.ustkol_sag = pv(sp('ustkol_sag'), 0.38, 0.14);
    c.parca.govde = pv(sp('govde'), 0.5, 0.6); c.parca.yaka = pv(sp('govde_yaka_on'), 0.5, 0.6);
    for (const b of ['bas_soguk', 'bas_kas', 'bas_sevinc', 'bas_saskin']) { c.parca[b] = pv(sp(b), 0.46, 0.97); c.basA[b] = b === 'bas_soguk' ? 1 : 0; c.parca[b].alpha = c.basA[b]; }
    c.parca.poz = pv(sp('bonus_poz'), 0.5, 1); c.parca.poz.alpha = 0;
    A.addChild(c.parca.ustkol_sol, c.parca.ustkol_sag, c.parca.govde, c.parca.bas_soguk, c.parca.bas_kas, c.parca.bas_sevinc, c.parca.bas_saskin, c.parca.yaka, c.parca.poz);
    for (const y of ['sol', 'sag']) {
      const e = c.el[y] = { tutan: sp('el_tutan_' + y), acik: sp('el_acik_' + y), onkol: sp('onkol_' + y), mod: 'tutan', a: 1, pos: null, hiz: { x: 0, y: 0 }, hedef: null, sert: 0 };
      if (y === 'sol') { e.tutan.anchor.set(0.08, 0.70); e.acik.anchor.set(0.24, 0.10); e.onkol.anchor.set(0.32, 0.12); }
      else { e.tutan.anchor.set(0.92, 0.70); e.acik.anchor.set(0.76, 0.10); e.onkol.anchor.set(0.68, 0.12); }
      e.acik.alpha = 0;
    }
    // z: hands < forearms (the fur cuff covers the glove's wrist)
    O.addChild(c.el.sol.tutan, c.el.sol.acik, c.el.sag.tutan, c.el.sag.acik, c.el.sol.onkol, c.el.sag.onkol);
  }
  // rig dimensions in komp px for the current scale (the textures are the art at 0.5)
  function casusOlcu() {
    const c = casus, k = D().casusS * 2, p = c.parca, W = s => s.texture.width * k, H = s => s.texture.height * k;
    const g = p.govde, u = { sol: p.ustkol_sol, sag: p.ustkol_sag }, o = { sol: c.el.sol.onkol, sag: c.el.sag.onkol };
    c.k = k;
    c.vu = { sol: { x: (0.30 - 0.62) * W(u.sol), y: (0.86 - 0.14) * H(u.sol) }, sag: { x: (0.70 - 0.38) * W(u.sag), y: (0.86 - 0.14) * H(u.sag) } };
    c.vo = { sol: { x: (0.62 - 0.32) * W(o.sol), y: (0.84 - 0.12) * H(o.sol) }, sag: { x: (0.38 - 0.68) * W(o.sag), y: (0.84 - 0.12) * H(o.sag) } };
    c.gw = W(g); c.gh = H(g);
    for (const s of Object.values(p)) s.scale.set(k);
    for (const y of ['sol', 'sag']) for (const s of [c.el[y].tutan, c.el[y].acik, c.el[y].onkol]) s.scale.set(k);
    p.poz.scale.set(k * 0.86);
  }
  const ac = v => Math.atan2(v.y, v.x);
  const dondur = (v, a) => ({ x: v.x * Math.cos(a) - v.y * Math.sin(a), y: v.x * Math.sin(a) + v.y * Math.cos(a) });
  const ARK = { sol: { u: [-62, 70], o: [-85, 85] }, sag: { u: [-70, 62], o: [-85, 85] } };
  const RAD = Math.PI / 180, nrm = a => Math.atan2(Math.sin(a), Math.cos(a));

  // per frame (ambient clock): breathing, sway, head, expressions, pose cross-fade; then the arms from the hand positions
  function casusCiz(dtA) {
    const c = casus; if (!c || !c.k) return; const p = c.parca, t = c.t += dtA / 1000;
    const nefes = Math.sin(t * 2 * Math.PI / 3.8), salin = Math.sin(t * 2 * Math.PI / 7.3);
    const dur = c.durum;
    // posture targets per state (eased toward)
    const hedefEgil = dur === 'ongerilim' ? 10 : dur === 'hayal' ? 9 : dur === 'buyuk' ? -10 : 0;
    const hedefBasEg = dur === 'hayal' ? 7 : dur === 'ongerilim' ? 4 : dur === 'buyuk' ? -4 : 0;
    const a = 1 - Math.exp(-dtA / 180);
    c.egil += (hedefEgil - c.egil) * a; c.basEg += (hedefBasEg - c.basEg) * a; c.bak += (c.bakHedef - c.bak) * (1 - Math.exp(-dtA / 400));
    let zip = 0; if (c.ziplama) { const q = (performance.now() - c.ziplama.t0) / c.ziplama.ms; if (q >= 1) c.ziplama = null; else zip = -c.ziplama.h * Math.sin(Math.PI * q) * (1 - q * 0.3); }
    const R = { x: c.x + salin * 3, y: c.y + c.egil + zip + nefes * 1.2 };
    c.R = R;
    p.govde.position.set(R.x, R.y); p.govde.scale.set(c.k, c.k * (1 + 0.011 * nefes)); p.yaka.position.set(R.x, R.y); p.yaka.scale.copyFrom(p.govde.scale);
    const boyun = { x: R.x, y: R.y + (0.245 - 0.6) * c.gh * (1 + 0.011 * nefes) };
    const basRot = (c.bak * 5 + c.basEg + Math.sin(t * 2 * Math.PI / 5.3) * 1.2) * RAD;
    for (const b of ['bas_soguk', 'bas_kas', 'bas_sevinc', 'bas_saskin']) {
      const s = p[b], hedef = c.bas === b ? 1 : 0; c.basA[b] += (hedef - c.basA[b]) * (1 - Math.exp(-dtA / 70)); s.alpha = c.basA[b] * (1 - c.poz);
      s.position.set(boyun.x + c.bak * 3, boyun.y + nefes * 0.6); s.rotation = basRot;
    }
    p.govde.alpha = p.yaka.alpha = 1 - c.poz; p.ustkol_sol.alpha = p.ustkol_sag.alpha = 1 - c.poz;
    p.poz.alpha = c.poz; p.poz.position.set(R.x + 10, R.y + 0.4 * c.gh + 20);
    // shoulders from the body (they rise and fall with it)
    c.omuz = { sol: { x: R.x + (0.07 - 0.5) * c.gw, y: R.y + (0.40 - 0.6) * c.gh * (1 + 0.011 * nefes) }, sag: { x: R.x + (0.93 - 0.5) * c.gw, y: R.y + (0.40 - 0.6) * c.gh * (1 + 0.011 * nefes) } };
    // expression timer: reactions go back to the resting face
    if (c.tepkiBitis && performance.now() > c.tepkiBitis) { c.tepkiBitis = 0; c.durum = 'bosta'; c.bas = 'bas_soguk'; }
    for (const y of ['sol', 'sag']) kolCoz(y);
  }
  function kolCoz(y) {
    const c = casus, e = c.el[y], S0 = c.omuz[y]; if (!e.pos) return;
    const vu = c.vu[y], vo = c.vo[y], L1 = Math.hypot(vu.x, vu.y), L2 = Math.hypot(vo.x, vo.y);
    const dx = e.pos.x - S0.x, dy = e.pos.y - S0.y, d = clamp(Math.hypot(dx, dy), Math.abs(L1 - L2) + 1, (L1 + L2) * 0.999);
    const a = Math.atan2(dy, dx), b = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), dis = y === 'sol' ? 1 : -1;
    let E = { x: S0.x + L1 * Math.cos(a + dis * b), y: S0.y + L1 * Math.sin(a + dis * b) };
    let ru = clamp(nrm(ac({ x: E.x - S0.x, y: E.y - S0.y }) - ac(vu)), ARK[y].u[0] * RAD, ARK[y].u[1] * RAD);
    E = (v => ({ x: S0.x + v.x, y: S0.y + v.y }))(dondur(vu, ru));
    let ro = clamp(nrm(Math.atan2(e.pos.y - E.y, e.pos.x - E.x) - ac(vo)), ARK[y].o[0] * RAD, ARK[y].o[1] * RAD);
    const Wr = (v => ({ x: E.x + v.x, y: E.y + v.y }))(dondur(vo, ro));
    const p = c.parca['ustkol_' + y]; p.position.set(S0.x, S0.y); p.rotation = ru;
    e.onkol.position.set(E.x, E.y); e.onkol.rotation = ro; e.onkol.alpha = 1 - c.poz;
    const hr = ro * 0.5;
    for (const [s, m] of [[e.tutan, 'tutan'], [e.acik, 'acik']]) { s.position.set(Wr.x, Wr.y); s.rotation = hr; s.alpha = (m === 'tutan' ? e.a : 1 - e.a) * (1 - c.poz); }
    e.bilek = Wr;
  }
  // game clock: hands spring toward their targets (stiff while gripping a lid), the grip/open cross-fade
  function oyunAdim(dt) {
    if (!casus || !casus.k) return; let kalan = Math.min(dt, 200);
    while (kalan > 0) {
      const h = Math.min(16, kalan) / 1000; kalan -= 16;
      for (const y of ['sol', 'sag']) {
        const e = casus.el[y], hd = elHedef(y); if (!hd) continue;
        if (!e.pos) { e.pos = { x: hd.x, y: hd.y }; continue; }
        const kk = hd.mod === 'tutan' ? 700 : 170, cc = 2 * Math.sqrt(kk);
        e.hiz.x += (kk * (hd.x - e.pos.x) - cc * e.hiz.x) * h; e.hiz.y += (kk * (hd.y - e.pos.y) - cc * e.hiz.y) * h;
        e.pos.x += e.hiz.x * h; e.pos.y += e.hiz.y * h;
        e.a += ((hd.mod === 'tutan' ? 1 : 0) - e.a) * (1 - Math.exp(-h / 0.06));
      }
    }
  }
  /* where a hand wants to be: gripping the lid of the doll being opened by hand (1 doll), tapping the doll that just started,
     else holding the "home" doll (the one nearest to the spy) */
  function elHedef(y) {
    const c = casus, e = c.el[y], now = S.saat.game;
    if (e.dokun && now < e.dokun.bitis) return { x: e.dokun.x + (y === 'sol' ? -8 : 8), y: e.dokun.y, mod: 'acik' };
    const sl = c.ev; if (!sl) return null;
    return tutma(sl, y);
  }
  function tutma(sl, y) {
    const c = casus, cur = sl.cur, hw = c.el[y].tutan.texture.width * c.k, yonu = y === 'sol' ? -1 : 1;
    if (cur && cur.ustK && cur.ustK.visible && cur.ustK.alpha > 0.5) {
      // the lid's side at ~42 % of its height, in komp space (the lid lifts and tilts: follow its own transform)
      const u = cur.ustK, yer = { x: yonu * (cur.uw * 0.43 + hw * 0.62), y: -cur.uh * 0.42 };
      const r = u.rotation, px = yer.x * Math.cos(r) - yer.y * Math.sin(r), py = yer.x * Math.sin(r) + yer.y * Math.cos(r);
      return { x: sl.x + cur.view.x + u.x + px, y: sl.base + cur.view.y + u.y + py, mod: 'tutan' };
    }
    // opened: the hands rest on the bottom half's sides
    const w = cur ? cur.w : sl.H0 * 0.5, ky = cur ? cur.kesik : -sl.H0 * 0.3;
    return { x: sl.x + yonu * (w * 0.5 + hw * 0.45), y: sl.base + ky * 0.7, mod: 'tutan' };
  }
  function casusHedefSifirla() {
    const c = casus; if (!c) return; const d = D()[duzenAd];
    c.x = d.casusX; c.y = D().casusY;
    // home doll: nearest to the spy in the back row (the only row of 1 and 5 dolls)
    const arka = slotlar.filter(s => s.base === Math.min(...slotlar.map(q => q.base)));
    c.ev = arka.slice().sort((a, b) => Math.abs(a.x - c.x) - Math.abs(b.x - c.x))[0] || null;
    for (const y of ['sol', 'sag']) c.el[y].dokun = null;
  }
  // the spy turns to a doll that starts opening; with several dolls the nearer hand taps it (the one doll she opens with both hands)
  function casusOdak(sl, basla) {
    const c = casus; if (!c) return;
    if (basla) {
      c.bakHedef = clamp((sl.x - c.x) / 300, -1, 1);
      if (slotlar.length === 1) { c.ev = sl; return; }
      const y = sl.x < c.x - 10 ? 'sol' : 'sag', cur = sl.cur;
      c.el[y].dokun = { x: sl.x, y: sl.base - (cur ? cur.H : sl.H0) - 30, bitis: S.saat.game + 420 * (st ? st.tz : 1) };
    }
  }
  /* casusDurum(d): bosta | ongerilim | kucuk | buyuk | hayal | saskin | ozel */
  function casusDurum(d) {
    const c = casus; if (!c) return;
    const now = performance.now();
    if (d === 'bosta') { c.durum = 'bosta'; c.bas = 'bas_soguk'; c.tepkiBitis = 0; return; }
    if (d === 'ongerilim') { if (c.durum === 'buyuk' && c.tepkiBitis > now) return; c.durum = 'ongerilim'; c.bas = 'bas_kas'; c.tepkiBitis = now + 1600; return; }
    if (d === 'kucuk') { if (c.durum === 'buyuk' && c.tepkiBitis > now) return; c.durum = 'kucuk'; c.bas = 'bas_sevinc'; c.tepkiBitis = now + 1100; c.ziplama = { t0: now, ms: 380, h: 6 }; return; }
    if (d === 'saskin') { c.durum = 'saskin'; c.bas = 'bas_saskin'; c.tepkiBitis = now + 1200; c.ziplama = { t0: now, ms: 300, h: 8 }; return; }
    if (d === 'buyuk') { c.durum = 'buyuk'; c.bas = 'bas_saskin'; c.tepkiBitis = now + 2200; c.ziplama = { t0: now, ms: 520, h: 16 }; setTimeout(() => { if (c.durum === 'buyuk') c.bas = 'bas_sevinc'; }, 450); return; }
    if (d === 'hayal') { c.durum = 'hayal'; c.bas = 'bas_kas'; c.tepkiBitis = now + 1700; return; }
    if (d === 'ozel') { c.durum = 'ozel'; c.bas = 'bas_sevinc'; c.tepkiBitis = now + 1800; S.tween(0.3, k => { c.poz = k; }, S.ease.out, { ambient: true }).then(() => S.wait(1.3, { ambient: true })).then(() => S.tween(0.35, k => { c.poz = 1 - k; }, S.ease.inOut, { ambient: true })); }
  }

  // =====================================================================================================================
  // FILE counter (special rounds), logo, ambient life
  // =====================================================================================================================
  function dosyaKur() {
    const P = PX(), v = new P.Container(), g = new P.Graphics();
    // a manila case file: back sheet, tab, front cover with a red "classified" band (no lettering)
    g.roundRect(-78, -50, 156, 104, 8).fill(0xb08a4a).roundRect(-78, -62, 64, 22, 6).fill(0xb08a4a)
      .roundRect(-80, -44, 160, 100, 8).fill(0xe2c27e).roundRect(-80, -44, 160, 100, 8).stroke({ width: 3, color: 0x5a3e1a })
      .rect(-80, -30, 160, 16).fill(0xb3242c).circle(52, 36, 10).fill({ color: 0xb3242c, alpha: 0.85 });
    const yz = new P.Container(); v.addChild(g, yz); v.visible = false; katman.etiket.addChild(v);
    dosya = { view: v, yz, deger: 0, set(n, bump) {
      dosya.deger = n; yz.removeChildren().forEach(c => c.destroy({ children: true })); const y = yazi('altin', 'x' + n, 44); y.y = 18; yz.addChild(y);
      if (bump) T(0.26, k => v.scale.set(1 + 0.18 * Math.sin(Math.PI * k)), S.ease.lin).then(() => v.scale.set(1));
    } };
  }
  function dosyaAdim(n) { if (!dosya || !dosya.view.visible || n === dosya.deger) return; SO.sayac.dosya++; dosya.set(n, true); sfx('file_up', { step: n }); }
  function logoKur() { logo = spr('logo', 0, 0); katman.on.addChild(logo); }
  function logoCiz() {
    const g = S.yerlesim.gorunen, port = durum.yon === 'port', w = g.w * (port ? 0.42 : 0.2);
    logo.scale.set(w / logo.texture.width); logo.position.set(g.x + g.w * 0.012, g.y + g.h * (port ? 0.045 : 0.015));
  }

  let lambaIt = 0;
  // a soft highlight on each doll's upper body that slides with the lamp (lacquer reflection), redrawn from rest every frame
  function parlakCiz(sw) {
    const c = arka.parlak; while (c.children.length < slotlar.length) { const s = spr('lamba_parilti'); s.alpha = 0; c.addChild(s); }
    c.children.forEach((s, i) => { const sl = slotlar[i]; if (!sl || !sl.cur || sl.cur.view.destroyed || !sl.view.visible || sl.view.alpha < 0.5 || durum.ozel === 'deepcover') { s.alpha = 0; return; }
      const cur = sl.cur, w = cur.w || sl.H0 * 0.5; s.scale.set(w * 0.8 / s.texture.width); s.position.set(sl.x + w * 0.3 * sw - w * 0.08, sl.base - cur.H * 0.62); s.alpha = 0.24 + 0.06 * sw;
      if (cur.golge && !cur.golge.destroyed) { cur.golge.x = -sw * w * 0.16; cur.golge.skew.x = -sw * 0.35; } });
  }
  function ortamAdim(dt) {
    if (!arka.disari) return; const t = (arka.t += dt / 1000);
    // outside drifts slowly (parallax), the two snow layers fall at their own speeds
    arka.disari.x = arka.cx + Math.sin(t / 23 * 2 * Math.PI) * 14 * arka.k * 2;
    // slow camera drift of the room behind the table (parallax: the room moves, the table and the dolls stay)
    const kx = Math.sin(t * 2 * Math.PI / 17) * 16, ky = Math.sin(t * 2 * Math.PI / 23 + 1.3) * 6;
    arka.oda.position.set(arka.cx + kx, arka.cy + ky); arka.perde.position.set(arka.cx + kx, arka.cy + ky); arka.kizil.position.set(arka.cx + kx, arka.cy + ky);
    arka.disari.y = arka.cy + ky * 0.4;
    arka.karU.tilePosition.y += dt * 0.018; arka.karU.tilePosition.x = Math.sin(t / 9) * 12;
    arka.karY.tilePosition.y += dt * 0.055 * (1 + lambaIt * 2); arka.karY.tilePosition.x = Math.sin(t / 5) * 22;
    arka.karGolge.tilePosition.y += dt * 0.03; arka.karGolge.tilePosition.x = 40 + Math.sin(t / 7) * 30;
    arka.masaKar.tilePosition.y += dt * 0.024; arka.masaKar.tilePosition.x = Math.sin(t / 6) * 26;
    // the lamp swings on its chain; the cone and the bulb glow follow the shade
    lambaIt *= Math.exp(-dt / 2600);
    const r = (Math.sin(t * 2 * Math.PI / 6.4) * 5.5 + Math.sin(t * 2 * Math.PI / 2.3 + 1) * lambaIt * 5) * RAD;
    arka.lamba.rotation = r;
    const L = D().lamba, boy = arka.lambaBoy * 0.8, ax = L.x - Math.sin(r) * boy, ay = L.y + Math.cos(r) * boy;
    arka.koni.position.set(ax, ay); arka.koni.rotation = r; arka.koni.scale.set(D().H * 0.92 / arka.koni.texture.height);
    arka.parilti.position.set(ax, ay); arka.parilti.scale.set(L.w * 1.6 / arka.parilti.texture.width); arka.parilti.alpha = 0.55 + 0.08 * Math.sin(t * 7.1) * Math.sin(t * 3.3);
    const m = D().masa, sw = Math.sin(r) / Math.sin(5.5 * RAD);
    arka.havuz.position.set(L.x + sw * 260 + 120, m.y + masaH() * 0.45); arka.havuz.scale.set(m.w * 0.62 / arka.havuz.texture.width, m.w * 0.62 / arka.havuz.texture.width * 0.42);
    parlakCiz(sw);
    // the dolls' slow breath: a 0.6 % stretch from the base (never sideways, never turned), each on its own phase
    for (const sl of slotlar) if (!sl.inis && !sl.view.destroyed) { const q = Math.sin(t * 2 * Math.PI / 3.7 + sl.i * 1.9); sl.view.scale.set(1 - 0.002 * q, 1 + 0.006 * q); }
    // special round light
    if (ozelGorsel.isin.alpha > 0) ozelGorsel.isin.rotation = t * 0.12;
    if (ozelGorsel.huzme.alpha > 0) ozelGorsel.huzme.rotation = Math.sin(t * 2 * Math.PI / 7) * 0.55;
    // microfilm glows breathe
    for (const sl of slotlar) if (sl.icerik && sl.icerik.nabiz) { const n = sl.icerik; n.hale.alpha = 0.65 + 0.3 * Math.sin(t * 5); n.mf.y = Math.sin(t * 2.4 + sl.i) * 4; }
    casusCiz(dt);
  }
  // every 5-12 s something passes: a searchlight sweeps the snow outside, the lamp is nudged by a draught, a doll's lid rattles
  function yasamKur() {
    arka.yasam = S.Efekt.ortam.yasam({ aralik: [5, 11], ilk: 2.5, olaylar: [
      { agirlik: 3, yap: () => projektor() },
      { agirlik: 2, yap: () => { lambaIt = 1; } },
      { agirlik: 3, yap: () => takirti() },
      { agirlik: 1, yap: () => { if (casus && casus.durum === 'bosta') { casus.bas = 'bas_kas'; casus.durum = 'bakis'; casus.bakHedef = rnd(-1, 1); casus.tepkiBitis = performance.now() + 1400; } } }] });
    S.every((() => { let n = 0, sonraki = 1200; return dt => { n += dt; if (n < sonraki) return; n = 0; sonraki = rnd(900, 1800); takirti(true); }; })());
    // the spy looks around now and then
    S.every((() => { let n = 0; return dt => { n += dt; if (n > 3200) { n = 0; if (casus && !durum.mesgul && casus.durum === 'bosta') casus.bakHedef = rnd(-0.8, 0.8); } }; })());
  }
  function projektor() {
    const h = arka.huzme, yon = Math.random() < 0.5 ? 1 : -1;
    return S.tween(4.2, k => { h.rotation = yon * lerp(-0.75, 0.75, k); h.alpha = 0.28 * Math.sin(Math.PI * k); }, S.ease.inOut, { ambient: true });
  }
  function takirti(kucuk) {
    if (durum.mesgul || !slotlar.length) return;
    const sl = slotlar[Math.floor(Math.random() * slotlar.length)], cur = sl.cur; if (!cur || !cur.ustK || !cur.ustK.visible || cur.acik) return;
    const yon = Math.random() < 0.5 ? 1 : -1, g = kucuk ? 0.6 : 1;
    return S.tween(kucuk ? 0.9 : 0.7, k => { const q = Math.sin(Math.PI * Math.min(1, k * 2)) * (k < 0.5 ? 1 : 0) + Math.sin(Math.PI * Math.max(0, k * 2 - 1)) * 0.45 * (k >= 0.5 ? 1 : 0);
      if (cur.view.destroyed) return; cur.ustK.y = cur.kesik - 6 * g * q; cur.ustK.rotation = yon * 1.6 * g * q * RAD; }, S.ease.lin, { ambient: true });
  }

  // =====================================================================================================================
  // 2. layout
  // =====================================================================================================================
  function diz(yalnizKomp) {
    const Y = S.yerlesim; if (!Y || !komp) return;
    const yon = Y.layout === 'port' ? 'port' : 'land';
    if (yon !== durum.yon) { durum.yon = yon; for (const sl of slotlar) { const t = D()[duzenAd].slots[sl.i]; if (t) { sl.x = t.x; sl.base = tabanY(t.f); sl.view.position.set(sl.x, sl.base); if (sl.etiket) sl.etiket.view.position.set(sl.x, etiketY(sl, sl.etiket.h)); } } }
    const d = D();
    // the free rectangle above the bar, in design px
    let f = { x: Y.gorunen.x, y: Y.gorunen.y, w: Y.gorunen.w, h: Y.gorunen.h * (yon === 'port' ? 0.82 : 0.9) };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - Y.x) / Y.k, y: (bolge.free.y - Y.y) / Y.k, w: bolge.free.w / Y.k, h: bolge.free.h / Y.k };
    // content box in komp px: the spy's head down to the front dolls' feet
    const top = d.casusY - d.casusS * 1008 * 0.6 - d.casusS * 653 * 0.97 - 8, bot = (yon === 'port' ? tabanY(0.6) : tabanY(0.57)) + 10;
    const sc = clamp(Math.min(f.w / d.W, f.h / (bot - top)), 0.3, 1.25);
    komp.scale.set(sc); komp.position.set(f.x + f.w / 2 - d.W / 2 * sc, f.y + f.h - bot * sc);
    SO.serbest = f; SO.olcek = sc;
    if (!yalnizKomp) { arkaCiz(); logoCiz(); }
    kompCiz(); casusOlcu();
    if (dosya) { dosya.view.position.set(d.dosya.x, d.dosya.y); }
    if (casus && slotlar.length) { const dd = d[duzenAd]; if (dd) { casus.x = dd.casusX; casus.y = d.casusY; } }
    if (S.MANUAL) S.step(0);
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  // the composition in CSS px: top of the highest closed doll to the front dolls' feet; tests compare it with the free area
  function kutu() {
    const Y = S.yerlesim; if (!Y || !komp || !slotlar.length) return null;
    const k = komp.scale.x * Y.k, X = x => Y.x + (komp.x + x * komp.scale.x) * Y.k, Yy = y => Y.y + (komp.y + y * komp.scale.y) * Y.k;
    const ust = Math.min(...slotlar.map(s => s.base - s.H0)), alt = Math.max(...slotlar.map(s => s.base)), sol = Math.min(...slotlar.map(s => s.x - s.H0 * 0.3)), sag = Math.max(...slotlar.map(s => s.x + s.H0 * 0.3));
    const casusUst = D().casusY - D().casusS * 1008 * 0.6 - D().casusS * 653 * 0.97;
    return { x: X(sol), y: Yy(ust), w: (sag - sol) * k, h: (alt - ust) * k, olcek: komp.scale.x, bebekUst: Yy(ust), bebekAlt: Yy(alt), casusUst: Yy(casusUst), masaUst: Yy(D().masa.y),
      yuzdeY: (Y.height - Yy(ust)) / Y.height, pencere: [Y.width, Y.height] };
  }

  // =====================================================================================================================
  // 3. the event player (math/OLAYLAR.md)
  // =====================================================================================================================
  const STAGGER = { 1: 0, 5: 0.22, 10: 0.15 };
  function basla(hooks) { if (st.basladi) return; st.basladi = true; hooks.spinStart({ first: true, free: false }); }
  async function tabloBitti(hooks) {
    while (st.bekleyen.length) { const b = st.bekleyen.splice(0); await Promise.all(b); }
    if (!st.spinEndOldu) { st.spinEndOldu = true; hooks.spinEnd({ win: st.toplam, total: st.toplam }); }
  }
  function kazancEkle(e, hooks) {
    if (!(e.odeme > 0)) return;
    st.toplam = Math.min(st.tavanDeger, e.gameType === 'basegame' ? st.toplam + e.odeme : e.kazanc);
    hooks.win({ total: st.toplam });
    sfx(e.odeme >= 2000 ? 'doll_win_big' : 'doll_win', { tier: e.odeme >= 5000 ? 3 : e.odeme >= 1000 ? 2 : e.odeme >= 200 ? 1 : 0 });
  }

  const OLAY = {
    // the deal: the round's closed dolls (faces, black double agents, gold dolls as the book shows them from outside)
    async masa(e, sonraki, hooks) {
      basla(hooks);
      const ozel = e.gameType !== 'basegame';
      st.n = e.bebekler.length; st.dagit = 0; st.ozelSira = 0; if (!ozel) durum.n = durum.secilen = st.n;
      if (e.bebekler.some(b => b.altin)) casusDurum('ongerilim');
      await masaKur(e.bebekler.map(b => b.yuz), { ozel });
      if (ozel && dosya) { dosya.view.visible = true; dosya.set(e.dosya || 1, true); }
    },
    // a doll: on the table the dolls open overlapping (each starts a little after the one before); in a special round one
    // after the other (the FILE multiplier grows with every shell, in order)
    bebek(e, sonraki, hooks) {
      const sl = slotlar[e.i]; if (!sl) return null;
      if (e.gameType === 'basegame') {
        const gecik = st.dagit++ * (STAGGER[st.n] || 0.15);
        st.bekleyen.push(W8(gecik).then(() => bebekAc(sl, e)).then(() => kazancEkle(e, hooks)));
        return null;
      }
      if (st.gec) { bebekAninda(sl, e); st.toplam = Math.min(st.tavanDeger, e.kazanc); return null; }
      return bebekAc(sl, e, { ozel: true }).then(() => kazancEkle(e, hooks));
    },
    // microfilm leads to a special round: every microfilm on the table glows, the deciding one flies to the centre
    async tetik(e, sonraki, hooks) {
      await tabloBitti(hooks);
      if (st.gec) return;
      casusDurum('ozel'); sfx('trigger', { kind: e.kind });
      const kaynak = slotlar[e.kaynak];
      const merkez = { x: D().W / 2, y: D().masa.y - masaH() * 0.6 };
      for (const i of e.bebekler) { const s = slotlar[i]; if (s && s.icerik && s.icerik.hale) T(0.3, k => { s.icerik.hale.alpha = 0.95; s.icerik.view.scale.set(1 + 0.25 * Math.sin(Math.PI * k)); }); }
      if (kaynak && kaynak.icerik && kaynak.icerik.mf) {
        const n = kaynak.icerik, g = n.view.getGlobalPosition(), l = komp.toLocal(g); katman.ucan.addChild(n.view); n.view.position.set(l.x, l.y); n.nabiz = false;
        const b = { x: l.x, y: l.y };
        await T(0.55, k => { n.view.x = lerp(b.x, merkez.x, k); n.view.y = lerp(b.y, merkez.y, k) - 80 * Math.sin(Math.PI * k); n.view.scale.set(lerp(1, 2.6, k)); n.mf.rotation = -0.22 + k * Math.PI * 2; }, S.ease.inOut);
        const gm = S.katman.efekt.toLocal(n.view.getGlobalPosition());
        S.Efekt.sokHalkasi(gm.x, gm.y, { yaricap: 260, renk: e.kind === 'redsquare' ? RENK.kizil : RENK.kirmizi, sure: 0.5 });
        S.Efekt.patlat('kivilcim', gm.x, gm.y, { adet: 40, renk: [0xffe0a0, 0xff4030] });
        await T(0.25, k => { n.view.alpha = 1 - k; n.view.scale.set(2.6 + k); }, S.ease.in);
        n.view.destroy({ children: true }); kaynak.icerik = null;
      } else await W8(0.4);
    },
    async ozelBasla(e, sonraki, hooks) {
      if (!st.basladi) basla(hooks); else await tabloBitti(hooks);
      st.ozel = e.kind; durum.ozel = e.kind; st.tz = e.kind === 'redsquare' ? 0.62 : 0.78;
      if (root.Ses && root.Ses.isit) root.Ses.isit(['special_in', 'special_out', 'redsquare', 'music:bonus', 'music:gizli']);
      if (hooks.ozelTur) hooks.ozelTur({ kind: e.kind, ad: (BASLIK[e.kind] || [])[0] ? BASLIK[e.kind][0].replace(/\b(\w)(\w*)/g, (m, a, b) => a + b.toLowerCase()) : e.kind });
      await ozelGecis(e.kind, true, e.dosya);
      await baslik(e.kind, null);
    },
    wincap(e, sonraki, hooks) { st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); S.Efekt.sarsinti(12, 0.5); casusDurum('buyuk'); },
    async ozelBitti(e, sonraki, hooks) {
      while (st.bekleyen.length) await Promise.all(st.bekleyen.splice(0));
      if (st.gec) { S.saat.skip(false); }
      const zincir = sonraki && sonraki.type === 'tetik';
      // the special round closes on the stage: its name and its win, then the light goes back (no total card)
      await baslik(e.kind, e.win);
      if (hooks.ozelTurBitti) hooks.ozelTurBitti({ kind: e.kind });
      st.gec = false;
      if (!zincir) await ozelGecis(e.kind, false);
      st.ozel = null; durum.ozel = null; st.tz = 1;
    },
    // the end of the round: the shell counts BIG / MEGA / EPIC on its card; the stage celebrates behind it
    async finalWin(e, sonraki, hooks) {
      await tabloBitti(hooks);
      const x = e.win / 100 / (st.maliyet || 1);
      if (!st.kartli) casusDurum(e.win === 0 ? 'hayal' : x >= 5 ? 'buyuk' : x >= 1 ? 'kucuk' : 'bosta');
      const kart = hooks.final({ win: e.win });
      if (st.kartli) await kart; else await kutla(e.win / 100 / (st.maliyet || 1), kart);
    },
  };

  // a skipped special round: the doll is set straight to its end (innermost content, label = its win); nothing animates
  function bebekAninda(sl, e) {
    const cur = sl.cur, son = e.katmanlar.length;
    if (e.mikrofilm) {
      const yeni = son > 1 ? bebekYap(icYuz(sl.yuz, son - 1), sl.H0 * Math.pow(BUYU, son - 1)) : null;
      if (yeni) { sl.view.addChild(yeni.view); cur.view.destroy({ children: true }); sl.cur = yeni; }
      const c = sl.cur; c.ustK.visible = false; c.acik = true;
      const m = spr('mikrofilm_parlak'); m.width = c.w * 0.78; m.scale.y = m.scale.x; m.y = c.kesik - m.height * 0.4; c.ic.addChild(m);
    } else {
      const yeni = icYap(sl.H0 * Math.pow(BUYU, son) * 0.92); sl.view.addChild(yeni.view); cur.view.destroy({ children: true }); sl.cur = yeni;
    }
    sl.bitti = true; sl.sonuc = e.odeme; if (e.odeme > 0) etiketGuncelle(sl, e.odeme, false);
    if (son) dosyaAdim(e.katmanlar[son - 1].dosya);
  }

  /* oynat(round, hooks, ctx): plays one round's events in order. round.events is the engine's book. */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [], E = root.Motor;
    st = { toplam: 0, basladi: false, bekleyen: [], spinEndOldu: false, ozel: null, tavan: false, tavanDeger: (E && E.WINCAP) || 1e9, gec: false, slam: false, kartli: false,
      tz: 1, n: 1, dagit: 0, ctx: ctx || {}, maliyet: (E && E.MODES && E.MODES[round.mode] && E.MODES[round.mode].cost) || 1 };
    durum.mesgul = true; SO.sayac.tur++; S.saat.skip(false); S.saat.slam(false);
    try {
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i], h = OLAY[e.type]; say(e.type);
        if (h) await h(e, ev[i + 1], hooks); else console.warn('sahne-oyun: no handler for event "' + e.type + '"');
      }
    } finally {
      durum.mesgul = false; S.saat.skip(false); S.saat.slam(false); if (kutlama) kutlaBitir();
      if (durum.ozel) { ozelGorunum(null, true); durum.ozel = null; }
      st.tz = 1;
    }
  }

  // =====================================================================================================================
  // 4. special rounds and celebrations
  // =====================================================================================================================
  const OZEL_RENK = { safehouse: RENK.amber, deepcover: RENK.lacivert, redsquare: RENK.kizil };
  async function ozelGecis(kind, gir, dosyaBas) {
    SO.sayac.gecis++;
    const m = S.katman.efekt.toLocal(komp.toGlobal({ x: D().W / 2, y: D().masa.y }));
    sfx(gir ? (kind === 'redsquare' ? 'redsquare' : 'special_in') : 'special_out', { kind });
    if (gir) casusDurum('ozel');
    await S.Efekt.gecis.iris({ x: m.x, y: m.y, renk: gir ? OZEL_RENK[kind] : 0x0b1220, sure: 0.42, acSure: 0.5, orta: () => {
      ozelGorunum(gir ? kind : null);
      if (root.Ses && root.Ses.muzik) root.Ses.muzik(gir ? (kind === 'redsquare' ? 'gizli' : 'bonus') : 'base');
      if (gir) { etiketTemizle(slotlar); for (const s of slotlar) s.view.alpha = 0; if (dosya) { dosya.view.visible = true; dosya.set(dosyaBas || 1, false); } }
      else { if (dosya) dosya.view.visible = false; }
    } });
  }
  // the room's light per special round: Safehouse warm amber; Deep Cover dark navy with a sweeping searchlight; Red Square
  // crimson glow from the window and floor, slow rays behind the table
  function ozelGorunum(kind, anlik) {
    const sure = anlik ? 0.01 : 0.5;
    const hedef = { perde: kind === 'deepcover' ? 0.9 : 0, kizil: kind === 'redsquare' ? 0.85 : 0, isin: kind === 'redsquare' ? 0.5 : 0, huzme: kind === 'deepcover' ? 0.35 : 0, koni: kind === 'deepcover' ? 0.2 : 0.42 };
    const bas = { perde: arka.perde.alpha, kizil: arka.kizil.alpha, isin: ozelGorsel.isin.alpha, huzme: ozelGorsel.huzme.alpha, koni: arka.koni.alpha };
    S.tween(sure, k => { arka.perde.alpha = lerp(bas.perde, hedef.perde, k); arka.kizil.alpha = lerp(bas.kizil, hedef.kizil, k); ozelGorsel.isin.alpha = lerp(bas.isin, hedef.isin, k); ozelGorsel.huzme.alpha = lerp(bas.huzme, hedef.huzme, k); arka.koni.alpha = lerp(bas.koni, hedef.koni, k); }, S.ease.inOut, { ambient: true });
    arka.koni.tint = kind === 'redsquare' ? 0xff8a70 : kind === 'safehouse' ? 0xffd9a0 : 0xffffff;
    if (kind) S.Efekt.gecis.renk(OZEL_RENK[kind], { guc: kind === 'deepcover' ? 0.12 : 0.16, vinyet: 0.4, sure: sure });
    else S.Efekt.renkKatmani().sifirla(sure);
  }
  /* baslik(kind, win): the special round's name on the stage (emblem + painted-look title in the kit font + one line); with a
     win: the name and the round's win in the game's gold digits. ~1.2 s, shorter in turbo; a slam shortens it too. */
  const BASLIK = { safehouse: ['SAFEHOUSE', '8 dolls · FILE starts at ×1', 'amblem_safehouse'], deepcover: ['DEEP COVER', '8 deep dolls · FILE starts at ×3', 'amblem_deepcover'],
    redsquare: ['RED SQUARE', '8 gold dolls · 6 shells each', 'amblem_doubleagents'] };
  async function baslik(kind, win) {
    const P = PX(), b = BASLIK[kind] || [String(kind).toUpperCase(), '', null], d = D(), v = new P.Container();
    try { await Promise.race([document.fonts.load('700 64px "AB Saira"'), new Promise(r => setTimeout(r, 400))]); } catch (e) {}
    const kizil = kind === 'redsquare', renk = kizil ? 0xffd75a : 0xfff4e6;
    const t = new P.Text({ text: b[0], style: { fontFamily: 'AB Saira', fontWeight: '700', fontSize: 92, fill: renk, stroke: { color: 0x3a0a10, width: 10, join: 'round' },
      dropShadow: { color: 0x000000, alpha: 0.55, blur: 0, distance: 6, angle: Math.PI / 2 }, letterSpacing: 4 } });
    t.anchor.set(0.5); t.skew.x = -0.17;
    const bant = new P.Graphics().rect(-d.W * 0.6, -70, d.W * 1.2, 160).fill({ color: kizil ? 0x5a0610 : 0x14182c, alpha: 0.78 }).rect(-d.W * 0.6, -70, d.W * 1.2, 6).fill(RENK.kirmizi).rect(-d.W * 0.6, 84, d.W * 1.2, 6).fill(RENK.kirmizi);
    v.addChild(bant);
    if (b[2]) { const am = spr(b[2]); am.width = 150; am.scale.y = am.scale.x; am.position.set(-t.width / 2 - 100, 0); v.addChild(am); }
    v.addChild(t);
    if (win === null) {
      const alt = new P.Text({ text: b[1], style: { fontFamily: 'AB Saira', fontWeight: '700', fontSize: 30, fill: 0xffd9a0, letterSpacing: 2 } }); alt.anchor.set(0.5); alt.y = 60; t.y = -12; v.addChild(alt);
    } else { t.y = -22; const y = yazi('altin', fmtX(win), 58); y.y = 52; v.addChild(y); }
    v.position.set(d.W / 2, d.masa.y - masaH() * 0.15); v.alpha = 0; katman.ucan.addChild(v); SO.baslik = kind;
    sfx(win === null ? 'title_in' : 'title_out', { kind });
    await T(0.22, k => { v.alpha = k; v.scale.set(lerp(1.25, 1, S.ease.out(k))); }, S.ease.lin);
    await W8(win === null ? 0.9 : 1.1);
    await T(0.25, k => { v.alpha = 1 - k; v.y = d.masa.y - masaH() * 0.15 - 40 * k; }, S.ease.in);
    v.destroy({ children: true }); SO.baslik = null;
  }
  /* kutla(x, kart): while the shell's card is open the stage celebrates behind it, in proportion to the win (x = multiples of the
     base bet): rays from behind the table and a coin fountain from the table's front edge. */
  async function kutla(x, kart) {
    if (!(x >= SO.esikler.big) || (st && st.gec)) { await kart; return; }
    SO.sayac.kutlama++;
    const m = S.katman.efekt.toLocal(komp.toGlobal({ x: D().W / 2, y: D().masa.y - 120 })), a = S.katman.efekt.toLocal(komp.toGlobal({ x: D().W / 2, y: D().masa.y + masaH() * 0.6 }));
    casusDurum('buyuk'); sfx('bigwin', { tier: x >= SO.esikler.epic ? 4 : x >= SO.esikler.mega ? 3 : 2 });
    kutlama = { isin: S.Efekt.isinlar(m.x, m.y, { yaricap: 560 * komp.scale.x, renk: RENK.altin, alfa: 0.5, katman: S.katman.sahne }), cesme: S.Efekt.paraCesmesi(a.x, a.y, { kazanc: x, sure: 30 }) };
    S.Efekt.sarsinti(x >= SO.esikler.epic ? 10 : 5, 0.4);
    try { await kart; } finally { kutlaBitir(); }
  }
  function kutlaBitir() { const k = kutlama; kutlama = null; if (!k) return; if (k.cesme && k.cesme.durdur) k.cesme.durdur(); if (k.isin) k.isin.kapat(0.4); }

  // ---- what the shell tells the stage ----
  function slam() { if (!st || st.slam) return; st.slam = true; S.saat.slam(true); }
  function skip() { if (!st || !st.ozel) return; st.gec = true; S.saat.skip(true); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 3.2 : durum.turbo === 1 ? 2 : durum.hizli ? 1.5 : 1)); }
  function bosta(d) { if (d === 'bosta' && casus && casus.durum === 'ongerilim') casusDurum('bosta'); }
  // the player picked another count: the table shows that many closed dolls (only while idle)
  function secim(n) { if (durum.mesgul || !SO.hazir || n === durum.secilen) return; durum.secilen = n; durum.n = n; etiketTemizle(slotlar); masaKur(rastgeleYuzler(n)); }

  Object.assign(SO, { yukle, yerlestir, oynat, slam, skip, hiz, bosta, secim, kutu, OLAY, DUZEN, casusDurum, fmtX });
  Object.defineProperties(SO, { durum: { get: () => durum }, casus: { get: () => casus }, slotlar: { get: () => slotlar }, komp: { get: () => komp } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
