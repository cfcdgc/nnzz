/* sahne-oyun.js — Chameleon Showcase: everything the player sees under the bar, built on the shared stage core (game/sahne/,
   a copy of kits/sahne) and the clip definitions in game/assets/semboller + game/assets/maskot.json (tools/anim-uret.js).
     1. SahneOyun.yukle()      textures + definitions; the back scene (the night boutique: painted wall, big slow security lasers,
                               a patrolling flashlight, the camera on the wall) and the block: the brass display case (7 alarm lamps
                               on its header, the glass sheen) with the 7x5 velvet board, the chameleon standing beside it
     2. SahneOyun.yerlestir()  fits the block into the free area the shell reports (landscape: case + chameleon on its right;
                               portrait: the chameleon stands on the case's header)
     3. SahneOyun.oynat()      the event player: one handler per book event (math/OLAYLAR.md), in the engine's order
     4. Smash Round, the three bonus looks, the game's own bonus intro and total scenes, big wins
   The tongue, the tail, the pupils and the eyelids are drawn by code (TASARIM §5: one curve for the tongue, never pieces).
   The stage never touches the bar, the balance or a card: it calls the hooks the shell hands to playRound (ui-core API.md §3). */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const E = root.Motor;
  const COLS = 7, ROWS = 5, CELL = 104;
  // the case (cerceve.webp 1536 x 1270, velvet interior at 40,131 1456 x 1040 texture px) drawn at 0.5
  const CER = [200, 0, 768, 635], IC = [220, 65.5, 728, 520];
  const BX = IC[0] + IC[2] / 2, BY = IC[1] + IC[3] / 2;
  const KUTU = { land: { x: 0, y: -6, w: 1330, h: 646 }, port: { x: 186, y: -486, w: 796, h: 1127 } };
  const MASKOT_OLCEK = 0.42;
  const MASKOT_YER = { land: [1120, 402], port: [842, -232] };            // the torso centre (the feet are 554 texture px lower)
  const SEMBOLLER = E.SYMBOLS.slice().concat(['E']);                       // T J Q K A P S H C W B D + E (an emptied cell in the Smash Round)
  const DEGER = { B: 30, D: 20, C: 9, H: 8, S: 7, P: 6, A: 5, K: 4, Q: 3, J: 2, T: 1 };
  const INIS = { B: 'siren_land', D: 'diamond_land', C: 'jewel_land', H: 'jewel_land', S: 'jewel_land', P: 'jewel_land' };
  const IZ = { T: 0x35e0e8, J: 0xff9a2a, Q: 0xff4fa8, K: 0x3a7bff, A: 0xb05cff, P: 0xfff0d8, S: 0x2fd46a, H: 0xff3048, C: 0xffc21a, W: 0xc8ff3a };
  const DERI = 0xb7f21e, MUREKKEP = 0x14101a;
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));
  const tahtaDiz = b => Array.from({ length: COLS }, (_, c) => Array.from({ length: ROWS }, (_, r) => b[c * ROWS + r]));
  const hucre = (c, r) => ({ x: IC[0] + CELL / 2 + c * CELL, y: IC[1] + CELL / 2 + r * CELL });
  const anahtar = (c, r) => c + ',' + r;

  const SO = { hazir: false, para: v => String(v), esikler: { big: 20, mega: 50, epic: 150 }, sayac: { tur: 0, olay: {}, kutlama: 0, gecis: 0, fx: 0, dil: 0, yala: 0, smash: 0, lazer: 0 },
    sesGunluk: [], muzikGunluk: [], klipSay: {}, tepkiSay: {} };
  let tahta = null, M = null, blok = null, arka = null, sar = {}, bolge = null, RAKAM = null, maskotTanimi = null;
  let durum = { bonus: false, tur: null, turbo: 0, hizli: false, mesgul: false, port: false, s: 1, ante: false }, st = null, kutlama = null;
  let tutarSayi = null, bosSure = 0, spinSes = new Set(), antSay = 0, sonGen = 0, sonTik = 0;
  const degerler = new Map();               // actor -> painted value on a diamond's tag
  const efektNokta = (x, y) => S.katman.efekt.toLocal(blok.toGlobal({ x, y }));
  const hucreEfekt = (c, r) => { const p = hucre(c, r); return efektNokta(p.x, p.y); };
  const ses = (ad, o) => S.sfx(ad, Object.assign({ _oyun: true }, o));
  const Ses = () => root.Ses || { dur() {}, cal() {}, dongu() {}, muzik() {}, ortam() {} };
  const muzik = ad => { SO.muzikGunluk.push(ad); if (SO.muzikGunluk.length > 50) SO.muzikGunluk.shift(); if (root.Ses) root.Ses.muzik(ad); };
  const hizK = () => (durum.turbo === 2 ? 0.45 : durum.turbo === 1 || durum.hizli ? 0.65 : 1);
  const ar = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  const mixRenk = (a, b, k) => (Math.round(((a >> 16) & 255) + ((((b >> 16) & 255) - ((a >> 16) & 255)) * k)) << 16) | (Math.round(((a >> 8) & 255) + ((((b >> 8) & 255) - ((a >> 8) & 255)) * k)) << 8) | Math.round((a & 255) + (((b & 255) - (a & 255)) * k));

  // =====================================================================================================================
  // 1. loading and building
  // =====================================================================================================================
  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: '#2a1030' });
    S.saat.setSpeed(HIZ);
    ilerleme(0.1);
    const P = 'sym/parca/', MK = 'maskot/', ES = 'esya/';
    SO.dokular = await S.doku.yukle({ taban: 'assets/art/', dosyalar: ['sahne/arka', 'cerceve/cerceve', 'logo/logo',
      'sym/T', 'sym/J', 'sym/Q', 'sym/K', 'sym/A', 'sym/P', 'sym/S', 'sym/H_k2', 'sym/C', 'sym/W', 'sym/D',
      P + 'etiket', P + 'kubbe', P + 'taban', P + 'bocek', P + 'kabukL', P + 'kabukR', P + 'yildiz',
      MK + 'alt', MK + 'govde', MK + 'bas', MK + 'bas_acik', MK + 'kol_ust', MK + 'kol_alt', MK + 'el_acik', MK + 'el_yumruk', MK + 'cekic', MK + 'dil_uc',
      ES + 'lamba', ES + 'lamba_yanik', ES + 'zil', ES + 'kamera', ES + 'cam', ES + 'kaide1', ES + 'para', ES + 'mavi_kalp', ES + 'fener', ES + 'ip',
      'yazi/smash'] });
    ilerleme(0.5);
    RAKAM = await rakamKur();
    const oku = async yol => { const r = await fetch(yol); if (!r.ok) throw new Error('not found: ' + yol); return r.json(); };
    const tanim = await Promise.all(E.SYMBOLS.map(id => oku('assets/semboller/' + id + '.json')));
    E.SYMBOLS.forEach((id, i) => S.Sembol.tanimla(id, tanim[i]));
    // an emptied cell of the Smash Round: a faint velvet socket where the jewel stood
    S.Sembol.tanimla('E', { name: 'E', size: [200, 200], parts: [{ name: 'g', x: 0, y: 0, size: [96, 96], z: 1, ph: { shape: 'ellipse', color: '#3a1446', stroke: '#8a4aa0', sw: 3, alpha: 0.55 } }],
      clips: { land: { dur: 0.3, tracks: { g: { sx: [[0, 0.6], [0.3, 1, 'out']], sy: [[0, 0.6], [0.3, 1, 'out']] } } } } });
    maskotTanimi = await oku('assets/maskot.json');
    ilerleme(0.75);
    arka = new root.PIXI.Container(); arka.label = 'arka'; S.katman.arka.addChild(arka);
    blok = new root.PIXI.Container(); blok.label = 'blok'; S.katman.tahta.addChild(blok);
    arkaKur(); blokKur(); yasamKur();
    S.dinle('fit', diz); diz();
    S.every(dt => { cizKuyruk(dt); cizGozler(dt); bostaSay(dt); });
    S.every(dt => girisTik(dt), { ambient: true });
    maskotDokunus();
    S.test.kaydet('oyun', () => ({ bonus: durum.bonus, tur: durum.tur, turbo: durum.turbo, mesgul: durum.mesgul, port: durum.port, sayac: SO.sayac,
      maskot: M ? M.durum : null, kutlama: !!kutlama, kutu: kutu(), tahtaKutu: tahtaKutu() }));
    ilerleme(1); SO.hazir = true;
    girisYukle();
  }

  // the BunsGame painted digits (game/ui/gorunum/boya/rakam.*) for Sahne.Efekt.sayi; never a system font
  async function rakamKur() {
    try {
      const meta = await (await fetch('ui/gorunum/boya/rakam.json')).json(), base = await root.PIXI.Assets.load('ui/gorunum/boya/rakam.webp');
      const at = S.Efekt.sayiAtlas(meta, base); at.dokular.x = at.dokular['×']; if (at.adv) at.adv.x = at.adv['×']; at.dokular['+'] = at.dokular['+'] || null; return at;
    } catch (e) { console.warn('sahne-oyun: painted digits missing', e); return null; }
  }
  const sayiYap = (h, o) => S.Efekt.sayi(RAKAM, Object.assign({ yukseklik: h }, o));

  // ---- the back scene: the painted boutique wall covers the window; over it the security lasers (big, slow), the flashlight
  //      of the night guard passing now and then, the camera on the wall panning; the logo top-left
  function arkaKur() {
    const PX = root.PIXI, A = arka;
    sar.dolgu = new PX.Graphics(); A.addChild(sar.dolgu);
    sar.duvar = new PX.Sprite(S.doku.al('arka')); sar.duvar.anchor.set(0.5); A.addChild(sar.duvar);
    sar.fener = new PX.Sprite(S.Efekt.doku('yumusak')); sar.fener.anchor.set(0.5); sar.fener.blendMode = 'add'; sar.fener.tint = 0xfff2c8; sar.fener.alpha = 0; A.addChild(sar.fener);
    sar.lazer = new PX.Graphics(); sar.lazer.blendMode = 'add'; A.addChild(sar.lazer);
    sar.lazerUc = new PX.Graphics(); A.addChild(sar.lazerUc);
    sar.kamera = new PX.Sprite(S.doku.al('kamera')); sar.kamera.anchor.set(0.85, 0.3); sar.kamera.width = 104; sar.kamera.height = 104 * 280 / 340; A.addChild(sar.kamera);
    sar.led = new PX.Graphics().circle(0, 0, 4).fill(0xff2a2a); A.addChild(sar.led);
    sar.kaide = new PX.Sprite(S.doku.al('kaide1')); sar.kaide.anchor.set(0.5, 1); sar.kaide.width = 118; sar.kaide.height = 118 * 378 / 246; A.addChild(sar.kaide);
    sar.logo = new PX.Sprite(S.doku.al('logo')); sar.logo.anchor.set(0.5, 0); A.addChild(sar.logo);
    sar.vinyet = new PX.Sprite(S.Efekt.doku('vinyet')); sar.vinyet.anchor.set(0.5); sar.vinyet.alpha = 0; A.addChild(sar.vinyet);
    // laser emitters: [x, y] in block px per layout (on the wall, left and right of the case), base angle, swing, period
    sar.lazerler = [
      { o: { land: [-30, 140], port: [140, -520] }, a: 0.28, s: 0.22, p: 13, f: 0 },
      { o: { land: [1360, 90], port: [1010, -380] }, a: Math.PI - 0.22, s: 0.2, p: 17, f: 2 },
      { o: { land: [-30, 520], port: [150, 300] }, a: -0.16, s: 0.16, p: 11, f: 4 },
      { o: { land: [1360, 600], port: [1000, 620] }, a: Math.PI + 0.3, s: 0.18, p: 19, f: 1, gece: true },
      { o: { land: [640, -60], port: [584, -560] }, a: Math.PI / 2 + 0.4, s: 0.35, p: 15, f: 3, gece: true },
    ];
  }

  // ---- the block: the case (frame + velvet), the board on the velvet, the glass sheen, the alarm lamps on the header, the
  //      chameleon (his tail behind his legs, the tongue over everything), the Smash Round's cracks and panel
  function blokKur() {
    const PX = root.PIXI, B = blok;
    sar.cerceve = new PX.Sprite(S.doku.al('cerceve')); sar.cerceve.position.set(CER[0], CER[1]); sar.cerceve.width = CER[2]; sar.cerceve.height = CER[3]; B.addChild(sar.cerceve);
    // the losing cells dim at most ~35 % (chef rule, kurallar §11); one slowed reel lasts at most ~0.8 s
    tahta = S.Tahta.olustur({ cols: COLS, rows: ROWS, cell: [CELL, CELL], gap: 0, mod: 'makara', dolgu: E.REG,
      karartRenk: 0xb4aabf, zaman: { makara: { beklentiEk: 0.8 }, makaraTurbo: { beklentiEk: 0.4 } },
      sembolYap: id => { const a = S.Sembol.olustur(id); a.on && a.on('fx', fxOlay); klipSayaci(a, id); return a; },
      etiketYap: (metin, k) => sayiYap(Math.round(k.ch * 0.34)).kur(metin).view,
      izYap: s => (s.tur === 'kosu' ? kosuIz(s) : undefined) });
    tahta.view.position.set(BX, BY); B.addChild(tahta.view);
    // the glass: a slow diagonal sheen over the velvet, masked to the case's interior
    sar.cam = new PX.Container(); B.addChild(sar.cam);
    const m = new PX.Graphics().rect(IC[0], IC[1], IC[2], IC[3]).fill(0xffffff); sar.cam.addChild(m); sar.cam.mask = m;
    sar.parilti = new PX.Sprite(S.Efekt.doku('bant')); sar.parilti.anchor.set(0.5); sar.parilti.blendMode = 'add'; sar.parilti.tint = 0xe8f4ff; sar.parilti.alpha = 0.1; sar.parilti.width = 120; sar.parilti.height = 1100; sar.parilti.rotation = 0.5; sar.cam.addChild(sar.parilti);
    sar.catlak = new PX.Graphics(); sar.cam.addChild(sar.catlak);
    // seven alarm lamps on the header, one over each column
    sar.lambalar = [];
    for (let c = 0; c < COLS; c++) {
      const x = hucre(c, 0).x, k = new PX.Container(); k.position.set(x, 30);
      const hale = new PX.Sprite(S.Efekt.doku('yumusak')); hale.anchor.set(0.5); hale.blendMode = 'add'; hale.tint = 0xff2a20; hale.width = 150; hale.height = 110; hale.alpha = 0;
      const sn = new PX.Sprite(S.doku.al('lamba')); sn.anchor.set(0.5, 0.62); sn.width = 50; sn.height = 50 * 216 / 242;
      const yn = new PX.Sprite(S.doku.al('lamba_yanik')); yn.anchor.set(0.5, 0.62); yn.width = 50; yn.height = 50 * 216 / 242; yn.alpha = 0;
      k.addChild(hale, sn, yn); B.addChild(k); sar.lambalar.push({ k, hale, yn, v: 0, hedef: 0 });
    }
    // the chameleon
    M = S.Kukla.olustur(maskotTanimi, {}); M.boyut(maskotTanimi.size[0] * MASKOT_OLCEK, maskotTanimi.size[1] * MASKOT_OLCEK);
    B.addChild(M.view); M.on('fx', fxOlay);
    sar.kuyruk = new PX.Graphics(); M.araya(sar.kuyruk, 0.5);                  // behind the lower body (z 1): it leaves from under the coat
    sar.gozler = {};
    for (const ad of ['gozR', 'gozL']) { const g = new PX.Graphics(); M.tak(ad, g); sar.gozler[ad] = { g, x: 0, y: 0, hx: 0, hy: 0, kapak: 0, sonraki: 1 + Math.random() * 3, t: 0, hedef: null }; }
    sar.dil = new PX.Container(); sar.dil.label = 'dil'; B.addChild(sar.dil);
    sar.dilG = new PX.Graphics(); sar.dilUc = new PX.Sprite(S.doku.al('dil_uc')); sar.dilUc.anchor.set(0.1, 0.5); sar.dilUc.visible = false; sar.dil.addChild(sar.dilG, sar.dilUc);
    // the Smash Round panel and the bell (Crown Room, Blue Heart) live in the free wall left of the case (portrait: above it)
    sar.panel = smashPanelKur(); B.addChild(sar.panel.kap);
    sar.zil = zilKur(); B.addChild(sar.zil.kap);
    tahta.koy(tahtaDiz('TJQKAPSHCQKAJTPCSHQAJKTSPHCAJQTKSPHC'.slice(0, 35)));
    tahta.dinle('makaraDurdu', makaraDurdu);
    tahta.dinle('beklenti', b => {
      if (b.acik) { tepki('anticipate'); gozHedef(hucre(b.c, 2), 9); }
      else { M.birak(); gozHedef(null); }
    });
  }
  function klipSayaci(a, id) { const o = a.oyna.bind(a); a.oyna = (k, op) => { const n = id + '.' + k; SO.klipSay[n] = (SO.klipSay[n] || 0) + 1; return o(k, op); }; }
  // a run: a rounded band round the run's cells in the jewel's colour with an ink edge, drawn from one end to the other
  function kosuIz(s) {
    const g = new root.PIXI.Graphics(), H = s.hucreler, a = tahta.cellCenter(H[0][0], H[0][1]), b = tahta.cellCenter(H[H.length - 1][0], H[H.length - 1][1]), col = s.renk == null ? 0xffffff : s.renk, r = CELL * 0.46;
    const ciz = k => { g.clear(); const x1 = a.x + (b.x - a.x) * k, y1 = a.y + (b.y - a.y) * k;
      const x0 = Math.min(a.x, x1) - r, y0 = Math.min(a.y, y1) - r, w = Math.abs(x1 - a.x) + 2 * r, h = Math.abs(y1 - a.y) + 2 * r;
      g.roundRect(x0, y0, w, h, r * 0.7).stroke({ width: 11, color: MUREKKEP, alpha: 0.85 }); g.roundRect(x0, y0, w, h, r * 0.7).stroke({ width: 5.5, color: col }); };
    ciz(0);
    return { view: g, oyna: () => S.tween(0.24, k => { if (!g.destroyed) ciz(k); }) };
  }

  // =====================================================================================================================
  // the code-drawn parts of the chameleon: the tail (one curve from under the coat, a curl at the tip), the pupils and the
  // turret eyelids (the eyes move on their own, like a chameleon's), the tongue (one curve from the mouth, a sticky tip)
  // =====================================================================================================================
  function catmull(P, n) {
    const out = []; if (P.length < 2) return P.slice();
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t;
        out.push({ x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
                   y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3) }); }
    }
    out.push({ x: P[P.length - 1].x, y: P[P.length - 1].y }); return out;
  }
  function kivir(pts, R, yon, tur) {
    const a = pts[pts.length - 1], b = pts[pts.length - 2]; let ang = Math.atan2(a.y - b.y, a.x - b.x), x = a.x, y = a.y;
    const n = 18, top = (tur || 1) * Math.PI * 2;
    for (let i = 1; i <= n; i++) { const k = i / n, r = R * (1 - 0.72 * k), da = top / n * yon; ang += da; x += Math.cos(ang) * r * Math.abs(da); y += Math.sin(ang) * r * Math.abs(da); pts.push({ x, y }); }
    return pts;
  }
  const uzunluk = pts => { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)); return L; };
  /* serit(g, pts, w0, w1, renk): one continuous body along pts drawn as convex pieces (never a self-intersecting polygon): ink
     outline, fill, a darker underside, a light top stripe, optional cross bands (the tail's stripes). */
  function serit(g, pts, w0, w1, R, o) {
    o = o || {}; const n = pts.length; if (n < 2) return;
    const L = uzunluk(pts), top = L[n - 1] || 1, W = [], SN = [];
    for (let i = 0; i < n; i++) W.push(w0 + (w1 - w0) * Math.pow(L[i] / top, 0.9));
    for (let i = 0; i < n - 1; i++) { const dx = pts[i + 1].x - pts[i].x, dy = pts[i + 1].y - pts[i].y, d = Math.hypot(dx, dy) || 1; SN.push({ x: -dy / d, y: dx / d }); }
    const bant = (k0, k1, ek) => {
      const ofs = (i, nn, k) => { const w = (W[i] / 2 + (ek || 0)) * k; return [pts[i].x + nn.x * w, pts[i].y + nn.y * w]; };
      for (let i = 0; i < n - 1; i++) { const nn = SN[i], a = ofs(i, nn, k0), b = ofs(i, nn, k1), c = ofs(i + 1, nn, k1), d = ofs(i + 1, nn, k0); g.poly([a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1]]); }
      for (let i = 1; i < n - 1; i++) { const n0 = SN[i - 1], n1 = SN[i]; if (n0.x * n1.x + n0.y * n1.y > 0.9995) continue;
        const a = ofs(i, n0, k0), b = ofs(i, n0, k1), c = ofs(i, n1, k1), d = ofs(i, n1, k0); g.poly([a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1]]); }
    };
    const kontur = Math.max(2.2, w0 * 0.12), uc = pts[n - 1], bas = pts[0];
    bant(-1, 1, kontur); g.fill(MUREKKEP); g.circle(uc.x, uc.y, W[n - 1] / 2 + kontur).fill(MUREKKEP); if (o.kok !== false) g.circle(bas.x, bas.y, W[0] / 2 + kontur).fill(MUREKKEP);
    bant(-1, 1); g.fill(R.dolgu); g.circle(uc.x, uc.y, W[n - 1] / 2).fill(R.dolgu); if (o.kok !== false) g.circle(bas.x, bas.y, W[0] / 2).fill(R.dolgu);
    bant(0.25, 1); g.fill(R.golge);
    if (o.cizgi) {       // cross bands every ~1.1 widths (the painted tail's darker stripes)
      let s = top * 0.08;
      for (let guard = 0; guard < 40 && s < top * 0.9; guard++) {
        let i = 1; while (i < n - 1 && L[i] < s) i++;
        const nn = SN[i - 1], w = W[i] * 0.5, f = (s - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]), px = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f, py = pts[i - 1].y + (pts[i].y - pts[i - 1].y) * f;
        const tx = -nn.y, ty = nn.x, bw = W[i] * 0.22;
        g.poly([px + nn.x * w - tx * bw, py + nn.y * w - ty * bw, px + nn.x * w + tx * bw, py + nn.y * w + ty * bw, px - nn.x * w + tx * bw * 0.6, py - nn.y * w + ty * bw * 0.6, px - nn.x * w - tx * bw * 0.6, py - nn.y * w - ty * bw * 0.6]).fill({ color: R.cizgi, alpha: 0.85 });
        s += Math.max(6, W[i] * 1.15);
      }
    }
    bant(-0.62, -0.3); g.fill(R.isik);
  }
  const KUYRUK = { dolgu: DERI, golge: 0x6fae12, isik: 0xe2ff8a, cizgi: 0x4f8a10 };
  let kuyrukT = 0, kuyrukHeyecan = 1;
  // the tail: from under the coat-tails (lower body texture px), down behind the legs and out to the case side, curled on the floor
  function cizKuyruk(dt) {
    if (!M) return; kuyrukT += dt / 1000 * (0.6 + 0.4 * kuyrukHeyecan);
    const p0 = M.nokta('alt', 0, 120); if (!p0) return;
    const t = kuyrukT, sw = (a, per, f) => Math.sin(t * 2 * Math.PI / per + f) * a;
    // in the puppet's view space (definition units x MASKOT_OLCEK)
    const k = MASKOT_OLCEK, P = [{ x: p0.x, y: p0.y }, { x: p0.x - 70 * k + sw(6, 5.1, 0), y: p0.y + 170 * k }, { x: p0.x - 230 * k + sw(10, 6.3, 1), y: p0.y + 330 * k + sw(4, 4.4, 2) },
      { x: p0.x - 330 * k + sw(14, 5.7, 2), y: p0.y + 320 * k + sw(10, 4.9, 1) }];
    let pts = catmull(P, 7); pts = kivir(pts, (64 + sw(10, 3.3, 0)) * k, 1, 1.25);
    sar.kuyruk.clear(); serit(sar.kuyruk, pts, 82 * k, 18 * k, KUYRUK, { cizgi: true, kok: false });
  }
  // eyes: each eye wanders on its own (a chameleon), locks on a target when asked; the turret lid closes from the top to blink
  const GOZ = { gozR: { rx: 50, ry: 35, pr: 15 }, gozL: { rx: 38, ry: 27, pr: 11 } };
  function gozHedef(p, sure) { for (const ad in sar.gozler) { const g = sar.gozler[ad]; g.hedef = p; g.kilit = sure || 0; } }
  function cizGozler(dt) {
    if (!M) return; const s = dt / 1000;
    for (const ad in sar.gozler) {
      const g = sar.gozler[ad], D = GOZ[ad];
      g.t += s; g.kilit = Math.max(0, (g.kilit || 0) - s);
      if (g.hedef) {
        // the target in the eye's own space: direction from the eye in block px, mapped to the eyeball's ellipse
        const m = M.donusum(ad), ex = M.view.x + (m ? m.tx : 0), ey = M.view.y + (m ? m.ty : 0), dx = g.hedef.x - ex, dy = g.hedef.y - ey, d = Math.hypot(dx, dy) || 1;
        g.hx = dx / d * (D.rx - D.pr - 3); g.hy = dy / d * (D.ry - D.pr - 2);
        if (g.kilit <= 0 && !durum.mesgul) g.hedef = null;
      } else if (g.t > g.sonraki) {
        g.t = 0; g.sonraki = 0.8 + Math.random() * 2.6;
        const a = Math.random() * Math.PI * 2, r = 0.35 + Math.random() * 0.65; g.hx = Math.cos(a) * r * (D.rx - D.pr - 3); g.hy = Math.sin(a) * r * (D.ry - D.pr - 2);
        if (Math.random() < 0.28) g.kirp = 0.001;
      }
      const f = Math.min(1, s * (g.hedef ? 18 : 9)); g.x += (g.hx - g.x) * f; g.y += (g.hy - g.y) * f;
      // blink: each eye on its own clock, the lid comes down and goes back up (0.18 s)
      if (g.kirp) { g.kirp += s; if (g.kirp > 0.18) g.kirp = 0; }
      const kap = g.kirp ? Math.sin(Math.PI * g.kirp / 0.18) : (M.durum === 'sad' ? 0.45 : 0);
      const G = g.g; G.clear();
      G.circle(g.x, g.y, D.pr).fill(0x1a1020); G.circle(g.x - D.pr * 0.35, g.y - D.pr * 0.35, D.pr * 0.32).fill(0xffffff);
      if (kap > 0.02) { const h = (2 * D.ry + 4) * kap; G.ellipse(0, -D.ry - 2 + h / 2, D.rx + 3, h / 2 + 1).fill(DERI).stroke({ width: 4, color: MUREKKEP }); }
    }
  }
  /* the tongue: one curve from the mouth to (x, y) in block px; k 0..1 = how far it is out. A whip arc that rises and drops onto
     the cell, thick at the mouth, thinner at the sticky tip (the painted ball). */
  function dilCiz(hx, hy, k) {
    const g = sar.dilG; g.clear();
    if (k <= 0.01) { sar.dilUc.visible = false; return; }
    const mp = M.nokta('agiz', 0, 0); if (!mp) return;
    const x0 = M.view.x + mp.x, y0 = M.view.y + mp.y, d = Math.hypot(hx - x0, hy - y0);
    const c1 = { x: x0 + (hx - x0) * 0.25, y: Math.min(y0, hy) - 40 - d * 0.18 }, c2 = { x: x0 + (hx - x0) * 0.7, y: Math.min(y0, hy) - 30 - d * 0.12 };
    const N = 30, pts = [];
    for (let i = 0; i <= N; i++) { const t = (i / N) * k, u = 1 - t; pts.push({ x: u * u * u * x0 + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * hx, y: u * u * u * y0 + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * hy }); }
    serit(g, pts, 17, 11, { dolgu: 0xff5c9e, golge: 0xd8306e, isik: 0xffb0d2 });
    const a = pts[pts.length - 2], b = pts[pts.length - 1];
    sar.dilUc.visible = true; sar.dilUc.position.set(b.x, b.y); sar.dilUc.rotation = Math.atan2(b.y - a.y, b.x - a.x); const sc = 40 / 259; sar.dilUc.scale.set(sc);
  }

  // =====================================================================================================================
  // ambient life (ambient clock: turbo never speeds it up): lasers sweep, the camera pans, the glass sheen passes,
  // the lamps breathe, the night guard's flashlight crosses the wall now and then
  // =====================================================================================================================
  function yasamKur() {
    let t = 0;
    S.every(dt => {
      t += dt / 1000; SO.sayac.lazer++;
      const L = sar.lazer, U = sar.lazerUc; L.clear(); U.clear();
      const gece = durum.tur === 'lights', yo = durum.port ? 'port' : 'land';
      for (const z of sar.lazerler) {
        if (z.gece && !gece && !st) { if (!durum.ante) continue; }
        const [ox, oy] = z.o[yo], a = z.a + Math.sin(t * 2 * Math.PI / z.p + z.f) * z.s, x1 = ox + Math.cos(a) * 2600, y1 = oy + Math.sin(a) * 2600;
        const g = gece ? 1.4 : 1;
        L.moveTo(ox, oy).lineTo(x1, y1).stroke({ width: 16, color: 0xff1830, alpha: 0.16 * g });
        L.moveTo(ox, oy).lineTo(x1, y1).stroke({ width: 6, color: 0xff3048, alpha: 0.42 * g });
        L.moveTo(ox, oy).lineTo(x1, y1).stroke({ width: 2, color: 0xffd0d8, alpha: 0.9 });
        U.circle(ox, oy, 9).fill(0x2a1a22).circle(ox, oy, 4.5).fill(0xff3048);
      }
      // the wall pushes in and out and drifts (26 s / 31 s / 23 s; the 4 % overscan hides its edges), the logo breathes, the case's
      // display lights hum (a 2.7 s swell on the frame); with the symbols' own idle breath no block of the scene stays still for long
      const P = Math.PI * 2;
      if (sar.duvarK) { const w = sar.duvarK, z = 1 + 0.035 * (0.5 + 0.5 * Math.sin(t * P / 26)); sar.duvar.scale.set(w.k * z); sar.duvar.position.set(w.x + Math.sin(t * P / 31) * 14, w.y + Math.sin(t * P / 23) * 8); }
      if (sar.logoK) { const z = 1 + 0.025 * Math.sin(t * P / 2.9); sar.logo.scale.set(sar.logoK.sx * z, sar.logoK.sy * z); }
      { const v = Math.round(255 * (0.93 + 0.07 * Math.sin(t * P / 2.7))); sar.cerceve.tint = (v << 16) | (v << 8) | v; }
      // the camera on the wall pans slowly, its LED blinks
      sar.kamera.rotation = Math.sin(t * 2 * Math.PI / 9) * 0.22; sar.led.alpha = (t % 1.4) < 0.25 ? 1 : 0.2;
      // the glass sheen runs over the case every ~8 s
      const k = (t % 8.5) / 8.5; sar.parilti.visible = k < 0.42; sar.parilti.position.set(IC[0] - 120 + (IC[2] + 240) * (k / 0.42), BY);
      // the alarm lamps breathe: Inside Job red, Lights Out off but a faint red, Smash Round as the alarm level says
      for (let c = 0; c < COLS; c++) { const l = sar.lambalar[c]; let h = l.hedef; if (!st || !st.smash) h = durum.ante ? 0.55 + 0.25 * Math.sin(t * 3 + c * 0.6) : 0;
        l.v += (h - l.v) * Math.min(1, dt / 120); l.yn.alpha = l.v; l.hale.alpha = l.v * 0.8; }
      if (sar.zil.kap.visible) sar.zil.sallan(t);
    }, { ambient: true });
    // the night guard's flashlight crosses the wall (big, slow), or a laser flickers
    S.Efekt.ortam.yasam({ aralik: [6, 12], ilk: 3, olaylar: [{ agirlik: 2, yap: () => fenerGecer() }, { agirlik: 1, yap: () => (M && !durum.mesgul && M.durum === 'idle' ? gosteriDili() : null) }] });
  }
  function fenerGecer() {
    const f = sar.fener, ters = Math.random() < 0.5, Y = durum.port ? [-380, 240] : [120, 520], y = Y[0] + Math.random() * (Y[1] - Y[0]);
    const x0 = durum.port ? 100 : -200, x1 = durum.port ? 1080 : 1520;
    f.width = 420; f.height = 300; SO.sayac.fener = (SO.sayac.fener || 0) + 1;
    return S.tween(5.5, (e, kk) => { if (f.destroyed) return; const q = ters ? 1 - kk : kk; f.position.set(x0 + (x1 - x0) * q, y + Math.sin(kk * 6) * 20); f.alpha = 0.32 * Math.sin(Math.PI * kk); }, S.ease.lin, { ambient: true });
  }
  /* a show lick when idle (first time ~3 s after the start, then every 6-12 s at most): the chameleon flicks his tongue at the
     glass of the case and pulls it back; nothing on the board changes (decoration: it shows the game's idea in the first
     seconds, TASARIM §6, chef note 4). */
  let gosteriSay = 0;
  async function gosteriDili() {
    if (!M || durum.mesgul || dilAcik) return; gosteriSay++; SO.sayac.gosteri = gosteriSay;
    const c = 3 + Math.floor(Math.random() * 4), r = Math.floor(Math.random() * ROWS), p = hucre(c, r);
    gozHedef(p, 1.2); M.oyna('lick'); await S.wait(0.16, { ambient: true });
    if (durum.mesgul) { gozHedef(null); return; }
    dilAcik = true; ses('tongue_out', { vol: 0.6 });
    await S.tween(0.2, e => dilCiz(p.x, p.y, e), S.ease.out, { ambient: true });
    S.Efekt.patlat('isilti', efektNokta(p.x, p.y).x, efektNokta(p.x, p.y).y, { adet: 6, ambient: true });
    ses('tongue_lick', { vol: 0.5 });
    await S.wait(0.08, { ambient: true });
    await S.tween(0.22, e => dilCiz(p.x, p.y, 1 - e), S.ease.inOut, { ambient: true });
    dilCiz(0, 0, 0); dilAcik = false; ses('tongue_back', { vol: 0.5 });
  }
  let dilAcik = false;

  // =====================================================================================================================
  // 2. layout: the shell reports the free rectangle above (or beside) the bar; the block is fitted into it
  // =====================================================================================================================
  function diz() {
    const Y = S.yerlesim; if (!Y || !blok) return;
    const G = Y.gorunen;
    let f = { x: G.x, y: G.y, w: G.w, h: G.h * 0.86 };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - Y.x) / Y.k, y: (bolge.free.y - Y.y) / Y.k, w: bolge.free.w / Y.k, h: bolge.free.h / Y.k };
    const port = G.h > G.w * 1.05; durum.port = port;
    const K = KUTU[port ? 'port' : 'land'];
    const s = Math.min(f.w * 0.99 / K.w, f.h / K.h), top = f.y + Math.max(0, (f.h - K.h * s) * (port ? 0.8 : 0.5));
    blok.scale.set(s); blok.position.set(f.x + f.w / 2 - (K.x + K.w / 2) * s, top - K.y * s);
    arka.scale.set(s); arka.position.copyFrom(blok.position);
    const my = MASKOT_YER[port ? 'port' : 'land']; M.view.position.set(my[0], my[1]);
    // the visible rectangle in block units: the wall covers it (cover fit), the fill behind it
    const x0 = (G.x - arka.x) / s, x1 = (G.x + G.w - arka.x) / s, y0 = (G.y - arka.y) / s, y1 = (G.y + G.h - arka.y) / s;
    sar.dolgu.clear().rect(x0 - 20, y0 - 20, x1 - x0 + 40, y1 - y0 + 40).fill(0x2a1030);
    const ws = Math.max((x1 - x0) / 1536, (y1 - y0) / 864) * 1.04; sar.duvar.scale.set(ws); sar.duvar.position.set((x0 + x1) / 2, (y0 + y1) / 2); sar.duvarK = { k: ws, x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
    sar.vinyet.width = (x1 - x0) * 1.3; sar.vinyet.height = (y1 - y0) * 1.3; sar.vinyet.position.set((x0 + x1) / 2, (y0 + y1) / 2);
    // logo: landscape in the free wall left of the case (as wide as it allows), portrait above the case's left half
    if (port) { const lw = 400; sar.logo.width = lw; sar.logo.height = lw * 376 / 900; sar.logo.position.set(420, Math.max(y0 + 16, -470)); }
    else { const lw = Math.min(250, Math.max(150, CER[0] - Math.max(x0, -60) - 12)); sar.logo.width = lw; sar.logo.height = lw * 376 / 900; sar.logo.position.set(Math.max(x0 + 8 + lw / 2, CER[0] - 8 - lw / 2), Math.max(y0 + 10, 4)); }
    sar.logoK = { sx: sar.logo.scale.x, sy: sar.logo.scale.y };
    // the camera high on the wall (landscape: above the chameleon; portrait: top right), the necklace pedestal on the floor left
    if (port) { sar.kamera.position.set(Math.min(x1 - 20, 990), Math.max(y0 + 30, -470)); sar.kaide.visible = false; }
    else { sar.kamera.position.set(Math.min(x1 - 14, 1320), 26); sar.kaide.visible = true; sar.kaide.position.set(Math.max(x0 + 70, CER[0] - 80), 636); }
    sar.led.position.set(sar.kamera.x - 70, sar.kamera.y + 4);
    sar.panel.yerles(port); sar.zil.yerles(port);
    durum.s = s; SO.serbest = f;
    if (S.MANUAL) S.ciz();
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  function kutuCss(r) {
    const Y = S.yerlesim; if (!Y || !blok) return null; const s = blok.scale.x * Y.k, x = Y.x + blok.x * Y.k, y = Y.y + blok.y * Y.k;
    return { x: x + r.x * s, y: y + r.y * s, w: r.w * s, h: r.h * s, olcek: s, hucre: CELL * s };
  }
  const kutu = () => kutuCss(KUTU[durum.port ? 'port' : 'land']);
  const tahtaKutu = () => kutuCss({ x: CER[0], y: CER[1], w: CER[2], h: CER[3] });

  // =====================================================================================================================
  // the Smash Round panel (SMASH ROUND title, three respin lamps, the alarm multiplier, the collected sum) and the bell
  // =====================================================================================================================
  function smashPanelKur() {
    const PX = root.PIXI, kap = new PX.Container(); kap.visible = false;
    const zemin = new PX.Graphics(); kap.addChild(zemin);
    const ad = new PX.Sprite(S.doku.al('smash')); ad.anchor.set(0.5); kap.addChild(ad);
    const pipler = [0, 1, 2].map(i => { const k = new PX.Container(); const sn = new PX.Sprite(S.doku.al('lamba')); sn.anchor.set(0.5); sn.width = 44; sn.height = 39;
      const yn = new PX.Sprite(S.doku.al('lamba_yanik')); yn.anchor.set(0.5); yn.width = 44; yn.height = 39; k.addChild(sn, yn); kap.addChild(k); return { k, yn }; });
    const carp = sayiYap(46); kap.addChild(carp.view);
    const top = sayiYap(34); kap.addChild(top.view);
    const api = { kap, ad, pipler, carp, top, zemin, port: false,
      yerles(port) {
        api.port = port; zemin.clear();
        if (port) { kap.position.set(420, -330); ad.width = 300; ad.height = 300 * 185 / 900; ad.position.set(0, -60);
          pipler.forEach((p, i) => p.k.position.set(-150 + i * 50, 10)); carp.view.position.set(60, 12); top.view.position.set(0, 80);
          zemin.roundRect(-190, -110, 380, 230, 26).fill({ color: 0x1a0a22, alpha: 0.72 }).stroke({ width: 4, color: 0xd9a640 }); }
        else { kap.position.set(100, 330); ad.width = 186; ad.height = 186 * 185 / 900; ad.position.set(0, -110);
          pipler.forEach((p, i) => p.k.position.set(-52 + i * 52, -40)); carp.view.position.set(0, 30); top.view.position.set(0, 100);
          zemin.roundRect(-96, -150, 192, 300, 24).fill({ color: 0x1a0a22, alpha: 0.72 }).stroke({ width: 4, color: 0xd9a640 }); }
      },
      kalan(n) { pipler.forEach((p, i) => { p.yn.alpha = i < n ? 1 : 0.0; }); },
    };
    return api;
  }
  function zilKur() {
    const PX = root.PIXI, kap = new PX.Container(); kap.visible = false;
    const hale = new PX.Sprite(S.Efekt.doku('yumusak')); hale.anchor.set(0.5); hale.blendMode = 'add'; hale.tint = 0xffd27a; hale.width = 260; hale.height = 260; hale.alpha = 0.3; kap.addChild(hale);
    const zil = new PX.Sprite(S.doku.al('zil')); zil.anchor.set(0.5, 0.1); zil.width = 150; zil.height = 150 * 300 / 320; kap.addChild(zil);
    const n = sayiYap(50); kap.addChild(n.view);
    const api = { kap, zil, n, hale, vur: 0, deger: 1,
      yerles(port) { if (port) { kap.position.set(270, -250); } else { kap.position.set(100, 250); } n.view.position.set(0, 160); hale.position.set(0, 70); },
      sallan(t) { api.vur = Math.max(0, api.vur - 0.012); zil.rotation = Math.sin(t * 9) * 0.32 * api.vur + Math.sin(t * 1.3) * 0.03; hale.alpha = 0.25 + api.vur * 0.6; },
      yaz(v) { api.deger = v; n.kur('×' + v); },
    };
    return api;
  }

  // =====================================================================================================================
  // 3. the event player
  // =====================================================================================================================
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  function tepki(d, o) { if (!M) return; SO.tepkiSay[d] = (SO.tepkiSay[d] || 0) + 1; return M.tepki(d, o); }

  // one landing sound per reel (the most valuable symbol); a diamond shows its value as soon as its reel stops
  function makaraDurdu(ev) {
    if (!st) return; const ids = ev.ids || [], c = ev.c;
    let best = null; for (const id of ids) if (!best || (DEGER[id] || 0) > (DEGER[best] || 0)) best = id;
    if (best && best !== 'B' && best !== 'D') ses(INIS[best] || 'letter_land', { vol: INIS[best] ? 0.8 : 0.6, semis: c * 0.5 });
    for (let r = 0; r < ids.length; r++) {
      if (ids[r] === 'D' && st.dia) { const v = st.dia.get(anahtar(c, r)); if (v != null) degerYaz(tahta.aktor(c, r), v); st.diaSay++; }
      if (ids[r] === 'B') { st.siren++; if (st.siren === 2 && !st.bonus) { tepki('anticipate'); gozHedef(hucre(c, r), 1.2); } }
    }
  }
  // the value on a diamond's tag: the shell's money format (bet x value / 100), painted digits fitted into the tag
  function degerYaz(aktor, v) {
    if (!aktor || !aktor.tak) return; degerSil(aktor);
    const n = sayiYap(40).kur(SO.para(v)); const w = n.view.width || 1, k = Math.min(1, 80 / w); n.view.scale.set(k);
    aktor.tak('deger', n.view); degerler.set(aktor, n);
  }
  function degerSil(aktor) { const n = degerler.get(aktor); if (!n) return; try { aktor.ayir && aktor.ayir(n.view); } catch (e) { /* */ } n.yokEt(); degerler.delete(aktor); }
  function degerTemizle() { for (const a of [...degerler.keys()]) degerSil(a); }

  /* sondur(groups): the win picture goes out after the spin: all runs together, at most one round run by run, then the bands,
     the labels and the dimming fade; the board is back to full brightness by ~1.7 s after the spin ended. */
  function sondur(gruplar, o = {}) {
    const gen = ++sonGen, canli = () => gen === sonGen && !!tahta, kisa = durum.turbo > 0 || durum.hizli || !!(st && st.ctx && st.ctx.auto), k = kisa ? 0.55 : 1;
    const birlikte = (o.bekle != null ? o.bekle : 0.45) * k, sonme = 0.3 * k, kalan = 1.7 * k - birlikte - sonme - 0.1, n = gruplar.length;
    const tek = n > 1 ? Math.min(0.4 * k, kalan / n) : 0, turVar = o.tur !== false && tek >= 0.2 * k;
    const izler = () => (tahta.katman && tahta.katman.iz ? tahta.katman.iz.children.slice() : []), etiketler = () => (tahta.katman && tahta.katman.etiket ? tahta.katman.etiket.children.slice() : []);
    const hepsi = []; for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) hepsi.push([c, r]);
    SO.sayac.sondur = (SO.sayac.sondur || 0) + 1;
    return (async () => {
      await S.wait(birlikte); if (!canli()) return;
      if (turVar) for (let i = 0; i < n; i++) {
        const ic = new Set(gruplar[i].map(([c, r]) => anahtar(c, r)));
        for (const [c, r] of hepsi) tahta.karart(c, r, !ic.has(anahtar(c, r)));
        izler().forEach((v, j) => { if (!v.destroyed) v.alpha = j === i ? 1 : 0.16; });
        await S.wait(tek); if (!canli()) return;
      }
      for (const [c, r] of hepsi) tahta.karart(c, r, false);
      const a0 = izler().map(v => v.alpha), b = etiketler(), b0 = b.map(v => v.alpha);
      await S.tween(sonme, e => { if (!canli()) return; izler().forEach((v, j) => { if (!v.destroyed) v.alpha = (a0[j] == null ? 1 : a0[j]) * (1 - e); }); b.forEach((v, j) => { if (!v.destroyed) v.alpha = b0[j] * (1 - e); }); });
      if (!canli()) return;
      tahta.kazancTemizle(false); SO.sayac.sonen = (SO.sayac.sonen || 0) + 1;
    })();
  }
  // the spin is over when the next event belongs to another spin (or the round ends)
  const DEVAM = new Set(['tongue', 'win', 'smashStart', 'smashSpin', 'smashEnd', 'fsTrigger', 'retrigger', 'wincap']);
  function spinBitti(sonraki, hooks, win) {
    if (sonraki && DEVAM.has(sonraki.type)) return false;
    hooks.spinEnd({ win: win || 0, total: st.toplam }); if (st.slam) S.saat.slam(false);
    return true;
  }

  const OLAY = {
    async reveal(e, sonraki, hooks) {
      if (!st.bonus) hooks.spinStart({ first: st.ilk, free: false });
      st.ilk = false; st.sonTahta = e; st.siren = 0; st.diaSay = 0; spinSes = new Set(); antSay = 0;
      st.dia = new Map((e.diamonds || []).map(([c, r, v]) => [anahtar(c, r), v]));
      sonGen++; tahta.kazancTemizle(true); S.saat.slam(false); st.slam = false; degerTemizle();
      if (M.durum === 'idle') tepki('spin');
      ses('spin_start');
      // anticipation comes from the engine (opening spin only: earlier reels show 2+ sirens); free spins: no slowdown.
      // The fastest speed skips it, except on the Mystery Case spin (the rules promise the slow reels there at every speed).
      const sayim = st.ctx.mode === 'mystery' && !st.bonus;
      const ant = (e.anticipation || []).map((v, c) => (v ? c : -1)).filter(c => c >= 0);
      await tahta.don(tahtaDiz(e.board), { turbo: durum.turbo > 0 || durum.hizli, beklenti: ant.length && (durum.turbo !== 2 || sayim) ? { makaralar: ant, tut: id => id === 'B' || id === 'W' } : null });
      Ses().dur('anticipation', 0.08);
      M.birak(); gozHedef(null);
      for (const [k, v] of st.dia) { const [c, r] = k.split(',').map(Number), a = tahta.aktor(c, r); if (a && !degerler.has(a)) degerYaz(a, v); }
      spinBitti(sonraki, hooks, 0);
    },
    // the signature: the chameleon licks 1-3 jewels, each turns into a WILD (sticky in Lights Out and Blue Heart; rings the bell
    // in Crown Room and Blue Heart)
    async tongue(e, sonraki, hooks) {
      const yapiskan = st.bonus === 'lights' || st.bonus === 'blue', zil = st.bonus === 'crown' || st.bonus === 'blue';
      let adim = e.bell ? E.T.bell.indexOf(e.bell.from) : -1;
      for (let i = 0; i < e.wilds.length; i++) {
        const [c, r] = e.wilds[i];
        await yala(c, r, { yapiskan, ilk: i === 0 });
        if (zil && e.bell) { adim = Math.min(E.T.bell.length - 1, adim + 1); zilCal(i === e.wilds.length - 1 ? e.bell.to : E.T.bell[adim]); }
      }
      if (e.bell) zilCal(e.bell.to, true);
      if (!sonraki || sonraki.type !== 'win') { if (!st.bonus) tepki('react_small'); spinBitti(sonraki, hooks, 0); }
    },
    // runs: the bands draw, a WILD run gets its ×N badge, the amount counts from the plain pay to the real win
    async win(e, sonraki, hooks) {
      const kosular = e.runs.map(r => Object.assign({}, r, { cells: E.runCells(r) }));
      const carpan = kosular.filter(k => k.mult > 1), x = e.win / 100;
      const iyi = kosular.reduce((a, k) => (k.win > a.win ? k : a), kosular[0]), orta = iyi.cells[Math.floor((iyi.cells.length - 1) / 2)];
      hooks.win({ total: Math.min(E.WINCAP, st.toplam + (carpan.length ? e.pays : e.win)) });
      ses(x >= 5 ? 'win_big' : x >= 1 ? 'win_mid' : 'win_small', { semis: Math.min(kosular.length - 1, 4) });
      const goster = kosular.length > 12 ? kosular.slice().sort((a, b) => b.win - a.win).slice(0, 12) : kosular;
      const kzP = tahta.kazanc(goster.map(k => ({ hucreler: k.cells, tur: 'kosu', renk: IZ[k.sym] || 0xffffff, etiket: k === iyi ? { metin: SO.para(carpan.length ? e.pays : e.win), c: orta[0], r: orta[1] } : null })), { turbo: durum.turbo > 0 });
      if (sonraki && (sonraki.type === 'fsTrigger' || sonraki.type === 'smashStart')) sondur(goster.map(k => k.cells), { tur: false, bekle: 0.9 });
      await kzP;
      if (carpan.length) await carpanSay(e, carpan, iyi, orta, hooks);
      else tepki(x >= 10 ? 'react_big' : 'react_small');
      st.toplam = Math.min(E.WINCAP, st.toplam + e.win); if (carpan.length) hooks.win({ total: st.toplam });   // the plain pay was already reported
      if (spinBitti(sonraki, hooks, e.win) || (sonraki && sonraki.type === 'retrigger')) sondur(goster.map(k => k.cells));
      if (st.slam) S.saat.slam(false);
    },
    smashStart: (e, sonraki, hooks) => smashBasla(e, hooks),
    smashSpin: (e, sonraki, hooks) => smashDon(e, hooks),
    smashEnd: (e, sonraki, hooks) => smashBitir(e, sonraki, hooks),
    async fsTrigger(e, sonraki, hooks) {
      st.bonus = e.kind; durum.tur = e.kind; if (st.smash) smashKapat();
      if (root.Ses && root.Ses.isit) root.Ses.isit(['bonus_enter', 'bonus_card', 'lights_out', 'blue_heart_open', 'bell_ring', 'music:bonus']);
      sonGen++; tahta.kazancTemizle(true);
      ses('alarm_wail', { semis: e.bonus.length - 3 });
      if (st.ctx.mode === 'mystery') S.Efekt.renkKatmani().sifirla(0.3);
      const kume = tahta.kazanc({ hucreler: e.bonus, tur: 'kume', renk: 0xff3a30, izYap: () => null }), siren = new Set(e.bonus.map(([c, r]) => anahtar(c, r)));
      for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (!siren.has(anahtar(c, r))) tahta.karart(c, r, false, true);
      await kume;
      tepki('bonus'); kuyrukHeyecan = 2;
      if (st.ctx.mode === 'mystery') await S.wait(0.5 * hizK());
      // the lights go out (Lights Out) / the case's curtain of light closes; the bonus look is set behind it; the game's intro
      const h = perdeH = await S.Efekt.gecis.perde({ yon: 'yatay', renk: 0x1c0824, tut: true, sure: 0.5 });
      ses('bonus_enter');
      tahta.kazancTemizle(true); degerTemizle();
      bonusSahnesi(e.kind);
      if (e.bell) { sar.zil.yaz(e.bell); }
      await hooks.bonusStart({ kind: e.kind, spins: e.spins });
      perdeH = null; await h.ac(0.55); SO.sayac.gecis++;
      muzik('bonus');
      // Blue Heart: the heart diamond opens (+100x), then the tongue licks its three sticky WILDs
      if (e.kind === 'blue') {
        if (e.prize) await maviKalp(e.prize, hooks);
        for (const [c, r] of e.wilds || []) await yala(c, r, { yapiskan: true });
      }
      kuyrukHeyecan = 1.3;
    },
    fsSpin(e, sonraki, hooks) { hooks.fsSpin({ left: e.left }); hooks.spinStart({ first: false, free: true }); },
    async retrigger(e, sonraki, hooks) {
      ses('retrigger'); tepki('react_big');
      await tahta.kazanc({ hucreler: e.bonus, tur: 'kume', renk: 0xff3a30, izYap: () => null });
      hooks.retrigger({ added: e.add, left: e.left });
      spinBitti(sonraki, hooks, 0); sondur([e.bonus]);
    },
    // Blue Heart floor: the bonus total is raised to the Mystery Case price (rule written in the game info)
    async floor(e, sonraki, hooks) { st.toplam = Math.min(E.WINCAP, st.toplam + (e.to - e.from)); hooks.win({ total: st.toplam }); ses('floor_topup'); await S.wait(0.4); },
    wincap(e, sonraki, hooks) { st.tavan = true; st.toplam = e.win; hooks.wincap({ win: e.win }); tepki('react_big', { oncelik: 9 }); S.Efekt.sarsinti(12, 0.5); },
    async fsEnd(e, sonraki, hooks) {
      if (st.gec) { S.saat.skip(false); tahta.kazancTemizle(true); if (st.sonTahta) tahta.koy(tahtaDiz(st.sonTahta.board)); }
      const kart = hooks.bonusEnd({ kind: st.bonus, win: e.win, total: st.toplam, skipped: st.gec, capped: st.tavan });
      await kart;
      await bonusCikis();
      st.bonus = null; st.gec = false; st.kartli = true;
    },
    async finalWin(e, sonraki, hooks) { const kart = hooks.final({ win: e.win }); if (st.kartli) await kart; else await kutla(e.win / 100, kart); },
  };

  // one lick: an eye locks on, the head darts, the tongue whips out to the jewel, the jewel turns lime-cyan and becomes the
  // masked WILD, the chameleon's skin flashes the jewel's colour, the tongue snaps back
  async function yala(c, r, o) {
    o = o || {}; const hz = hizK(), p = hucre(c, r), eski = tahta.aktor(c, r), id = (st && st.sonTahta && st.sonTahta.board[c * ROWS + r]) || 'T';
    SO.sayac.yala++; while (dilAcik) await S.wait(0.05);
    dilAcik = true;
    try {
      gozHedef(p, 1.5); ses('eye_swivel', { vol: 0.7 });
      tepki('lick', { oncelik: 3 });
      await S.wait(0.14 * hz);
      ses('tongue_out');
      await S.tween(0.18 * hz, e => dilCiz(p.x, p.y, e), S.ease.out);
      ses('tongue_lick'); SO.sayac.dil++;
      const ef = efektNokta(p.x, p.y);
      S.Efekt.patlat('isilti', ef.x, ef.y, { adet: 10, renk: [0xc8ff3a, 0x6ff6ff] });
      deriRengi(IZ[id] || 0xff4fa8);
      const geri = (async () => { await S.wait(0.06 * hz); await S.tween(0.2 * hz, e => dilCiz(p.x, p.y, 1 - e), S.ease.inOut); dilCiz(0, 0, 0); ses('tongue_back', { vol: 0.7 }); })();
      ses('wild_transform', { semis: (c + r) % 4 });
      if (eski && degerler.has(eski)) degerSil(eski);
      let aktor;
      if (o.yapiskan) { aktor = tahta.yapistir(c, r, 'W', { ort: true, giris: false }); aktor.view.scale.set(0.2); await S.tween(0.22 * hz, e => { aktor.view.scale.set(0.2 + 0.8 * e); }, S.ease.back); }
      else aktor = await tahta.degistir(c, r, 'W', { anim: async ({ eskiKap, yeniKap }) => {
        yeniKap.scale.set(0.2); yeniKap.alpha = 0;
        await S.tween(0.22 * hz, e => { eskiKap.alpha = 1 - e; eskiKap.scale.set(1 - 0.5 * e); yeniKap.alpha = Math.min(1, e * 2); yeniKap.scale.set(0.2 + 0.8 * S.ease.back(e)); });
      } });
      if (aktor && aktor.oyna) aktor.oyna('land');
      S.Efekt.sokHalkasi(ef.x, ef.y, { yaricap: 70 * durum.s, renk: 0xc8ff3a, sure: 0.35 });
      await geri;
    } finally { dilAcik = false; dilCiz(0, 0, 0); }
  }
  // the near half of the chameleon (head and hands) shifts to the licked jewel's colour and back (hue filter on the skin parts)
  let deriF = null;
  function deriRengi(renk) {
    if (!M || !root.PIXI.ColorMatrixFilter) return;
    const parcalar = ['bas', 'basA', 'elR', 'elL'].map(n => M.parca(n)).filter(Boolean);
    if (!deriF) deriF = new root.PIXI.ColorMatrixFilter();
    const r = (renk >> 16) & 255, g = (renk >> 8) & 255, b = renk & 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    let h = 0; if (mx !== mn) { const d = mx - mn; h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
    const fark = ((h - 78) + 540) % 360 - 180;                  // from the lime skin (~78 degrees) to the jewel's hue
    for (const p of parcalar) p.filters = [deriF];
    SO.sayac.renk = (SO.sayac.renk || 0) + 1;
    return S.tween(0.9, (e, k) => { const a = Math.sin(Math.PI * Math.min(1, k * 1.4)) * (k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3); deriF.hue(fark * Math.max(0, a), false); }, S.ease.lin)
      .then(() => { for (const p of parcalar) p.filters = null; });
  }
  function zilCal(v, son) {
    const z = sar.zil; if (!z.kap.visible) return;
    if (!son) { z.vur = 1; ses('bell_ring', { semis: Math.min(12, E.T.bell.indexOf(v)) }); const p = efektNokta(z.kap.x, z.kap.y + 70); S.Efekt.patlat('isilti', p.x, p.y, { adet: 8, renk: [0xffe48a, 0xffffff] }); }
    z.yaz(v); z.n.view.scale.set(1.25); S.tween(0.25, e => { if (!z.n.view.destroyed) z.n.view.scale.set(1.25 - 0.25 * e); }, S.ease.out);
  }
  // the multiplied runs: the ×N badge flies from the run onto the amount, the amount counts to the real win
  async function carpanSay(e, carpan, iyi, orta, hooks) {
    const s = durum.s, hedef = hucreEfekt(orta[0], orta[1]), m = iyi.mult > 1 ? iyi.mult : Math.max(...carpan.map(k => k.mult)), buyuk = m >= 8;
    const k0 = iyi.mult > 1 ? iyi : carpan.reduce((a, k) => (k.mult > a.mult ? k : a), carpan[0]);
    const wc = k0.cells.filter(([c, r]) => st.sonTahta && (tahta.aktor(c, r) && tahta.aktor(c, r).id === 'W')).concat(k0.cells).slice(0, 1)[0];
    for (const [c, r] of k0.cells) { const a = tahta.yapiskanAl(c, r); if (a) a.oyna('win'); }
    await S.wait(0.25 * hizK());
    const uc = sayiYap(44 * s).kur('×' + m);
    try { await S.Efekt.uc(hucreEfekt(wc[0], wc[1]), hedef, { sprite: uc.view, sure: 0.34 * hizK(), olcekSon: 1.3, renk: 0xc8ff3a }); } finally { uc.yokEt(); }
    ses('mult_x2', { semis: Math.min(8, Math.log2(m) * 2) });
    tepki(buyuk ? 'react_big' : 'react_small');
    S.Efekt.patlat('kivilcim', hedef.x, hedef.y, { adet: buyuk ? 26 : 14, renk: [0xffffff, 0xc8ff3a] });
    S.Efekt.sokHalkasi(hedef.x, hedef.y, { yaricap: 90 * s * (buyuk ? 1.5 : 1), renk: 0xc8ff3a, sure: 0.4 });
    if (buyuk) S.Efekt.sarsinti(6, 0.3);
    if (tutarSayi) tutarSayi.yokEt();
    const n = tutarSayi = sayiYap(46 * s, { bicim: v => SO.para(Math.round(v)) }); n.kur(e.pays); n.view.position.set(hedef.x, hedef.y + 34 * s); S.katman.efekt.addChild(n.view);
    let son = -1; const ayna = S.every(() => { const v = Math.min(E.WINCAP, st.toplam + Math.round(n.deger || 0)); if (v !== son && hooks) { son = v; hooks.win({ total: v }); } }, { ambient: false });
    try { await n.say(e.pays, e.win, { sure: (buyuk ? 0.9 : 0.55) / (durum.turbo ? 2 : 1), ses: 'count_tick', sesAralik: 60 }); } finally { ayna(); }
    ses('count_end', { tier: buyuk ? 3 : 1 });
    S.wait(0.9).then(() => { if (tutarSayi === n) S.tween(0.25, k => { if (!n.view.destroyed) n.view.alpha = 1 - k; }).then(() => { if (tutarSayi === n) { n.yokEt(); tutarSayi = null; } }); });
  }

  // =====================================================================================================================
  // the Smash Round (hold & win): second by second as TASARIM §4.2
  // =====================================================================================================================
  function lambaYak(seviyeKolonlari) { for (let c = 0; c < COLS; c++) sar.lambalar[c].hedef = seviyeKolonlari.has(c) ? 1 : 0.06; }
  function doluKolonlar() { const s = new Set(); for (let c = 0; c < COLS; c++) { let f = true; for (let r = 0; r < ROWS; r++) if (!st.smash.hucre.has(anahtar(c, r))) { f = false; break; } if (f) s.add(c); } return s; }
  async function smashBasla(e, hooks) {
    const hz = hizK(); SO.sayac.smash++;
    st.smash = { hucre: new Map(e.diamonds.map(([c, r, v]) => [anahtar(c, r), v])), left: e.left, level: e.level, mult: e.mult, sum: 0 };
    sonGen++; tahta.kazancTemizle(true);
    if (root.Ses && root.Ses.isit) root.Ses.isit(['glass_smash', 'alarm_wail', 'respin_tick', 'diamond_lock', 'collect_tick']);
    // 0.0 the diamonds flare, the lamps flash red, the siren wails
    for (const [c, r] of e.diamonds) { const a = tahta.aktor(c, r); if (a) a.oyna('win'); }
    ses('alarm_wail');
    for (let i = 0; i < 3; i++) S.wait(i * 0.2 * hz).then(() => { for (const l of sar.lambalar) l.hedef = 1; S.wait(0.1 * hz).then(() => { for (const l of sar.lambalar) l.hedef = 0.1; }); });
    st.smash.ac = true;
    // 0.6 the chameleon swings the hammer onto the glass: it cracks from the blow and falls away
    tepki('smash', { oncelik: 9 });
    gozHedef({ x: hucre(5, 1).x, y: hucre(5, 1).y }, 1.5);
    await S.wait(0.66 * hz);
    const vp = { x: IC[0] + IC[2] - 40, y: IC[1] + 120 };
    ses('glass_smash'); S.Efekt.sarsinti(11, 0.4); catlakCiz(vp);
    const ef = efektNokta(vp.x, vp.y);
    S.Efekt.patlat('tema', ef.x, ef.y, { adet: 18, doku: S.doku.al('cam'), olcek: [0.12, 0.26], hiz: [260, 720], yon: 200, yayilim: 140, yercekimi: 1200 });
    S.Efekt.patlat('isilti', ef.x, ef.y, { adet: 16, renk: [0xffffff, 0xbff4ff] });
    await S.wait(0.35 * hz);
    S.tween(0.4 * hz, k => { sar.catlak.alpha = 1 - k; }).then(() => { sar.catlak.clear(); sar.catlak.alpha = 1; });
    // 1.0 every cell without a diamond falls and empties; the diamonds lock with their values; the respin lamps light
    const bos = [];
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (!st.smash.hucre.has(anahtar(c, r))) bos.push([c, r]);
    await Promise.all(bos.map(([c, r], i) => S.wait((c * 0.03 + r * 0.01) * hz).then(() => tahta.degistir(c, r, 'E', { anim: async ({ eskiKap, yeniKap }) => {
      yeniKap.alpha = 0; const y0 = eskiKap.y; await S.tween(0.32 * hz, k => { eskiKap.y = y0 + 90 * k * k; eskiKap.alpha = 1 - k; eskiKap.rotation = (c - 3) * 0.08 * k; yeniKap.alpha = k; }); eskiKap.y = y0; eskiKap.rotation = 0;
    } }))));
    for (const [c, r, v] of e.diamonds) { const a = tahta.aktor(c, r); if (a && !degerler.has(a)) degerYaz(a, v); }
    smashPanelAc(e);
    lambaYak(doluKolonlar());
    ses('diamond_lock', { semis: 2 });
  }
  function catlakCiz(p) {
    const g = sar.catlak; g.clear(); g.alpha = 1;
    // radial cracks from the blow, then rings joining them (a broken pane), white with a faint blue edge
    const kollar = 13, uz = [];
    for (let i = 0; i < kollar; i++) { const a = Math.PI * 0.45 + (i / kollar) * Math.PI * 1.25 + (Math.random() - 0.5) * 0.2, L = 260 + Math.random() * 520; uz.push([a, L]);
      let x = p.x, y = p.y; g.moveTo(x, y); for (let s = 1; s <= 6; s++) { const d = L * s / 6, j = (Math.random() - 0.5) * 22; x = p.x + Math.cos(a) * d - Math.sin(a) * j; y = p.y + Math.sin(a) * d + Math.cos(a) * j; g.lineTo(x, y); } }
    g.stroke({ width: 5, color: 0x9fdcff, alpha: 0.45 }); g.stroke({ width: 2, color: 0xffffff, alpha: 0.95 });
    for (const R of [50, 120, 220]) { g.moveTo(p.x + Math.cos(uz[0][0]) * R, p.y + Math.sin(uz[0][0]) * R); for (const [a] of uz) g.lineTo(p.x + Math.cos(a) * R * (0.85 + Math.random() * 0.3), p.y + Math.sin(a) * R * (0.85 + Math.random() * 0.3)); }
    g.stroke({ width: 2, color: 0xffffff, alpha: 0.75 });
  }
  function smashPanelAc(e) {
    const P = sar.panel; P.kap.visible = true; sar.logo.visible = durum.port ? false : sar.logo.visible; P.kalan(e.left); P.carp.kur('×' + e.mult); P.top.kur(SO.para(0)); P.top.view.alpha = 0;
    P.kap.alpha = 0; P.kap.scale.set(0.8); S.tween(0.3, k => { P.kap.alpha = k; P.kap.scale.set(0.8 + 0.2 * S.ease.back(k)); });
  }
  async function smashDon(e, hooks) {
    const hz = hizK(), sm = st.smash; if (!sm) return;
    ses('respin_tick', { semis: e.n % 3 });
    // every empty cell glints for a moment (the case is "spun"), then new diamonds drop into their cells
    const bos = []; for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (!sm.hucre.has(anahtar(c, r))) bos.push([c, r]);
    for (const [c, r] of bos) { const a = tahta.aktor(c, r); if (a) { const v = a.view; S.tween(0.4 * hz, k => { if (!v.destroyed) v.alpha = 0.55 + 0.45 * Math.cos(k * Math.PI * 2); }); } }
    const tr = efektNokta(IC[0], IC[1]), br = efektNokta(IC[0] + IC[2], IC[1] + IC[3]);
    S.Efekt.tarama({ x: tr.x, y: tr.y, w: br.x - tr.x, h: br.y - tr.y }, { renk: 0xbff4ff, sure: 0.45 * hz });
    await S.wait(0.45 * hz);
    for (const [c, r, v] of e.add) {
      sm.hucre.set(anahtar(c, r), v);
      const a = await tahta.degistir(c, r, 'D', { anim: async ({ eskiKap, yeniKap }) => { const y0 = yeniKap.y; yeniKap.y = y0 - 160; eskiKap.alpha = 0;
        await S.tween(0.24 * hz, k => { yeniKap.y = y0 - 160 * (1 - k * k); }); yeniKap.y = y0; } });
      if (a) { degerYaz(a, v); a.oyna('land'); }
      const p = hucreEfekt(c, r); S.Efekt.patlat('isilti', p.x, p.y, { adet: 8, renk: [0xffffff, 0x9ff4ff] });
      ses('diamond_lock', { semis: Math.min(8, sm.hucre.size / 5) });
    }
    if (e.add.length) { sar.panel.kalan(3); ses('counter_reset'); tepki('react_small'); } else sar.panel.kalan(e.left);
    if (e.level != null) {
      sm.level = e.level; sm.mult = e.mult; ses('alarm_wail', { semis: e.level * 1.5 }); tepki('alarm', { oncelik: 4 });
      lambaYak(doluKolonlar()); sar.panel.carp.kur('×' + e.mult);
      const cv = sar.panel.carp.view; S.tween(0.35, k => { if (!cv.destroyed) cv.scale.set(1 + 0.5 * Math.sin(Math.PI * k)); });
      for (const k of sm.hucre.keys()) { const [c, r] = k.split(',').map(Number), a = tahta.aktor(c, r); if (a) a.oyna('titre'); }
      S.Efekt.sarsinti(5, 0.25);
    }
    await S.wait(0.2 * hz);
  }
  async function smashBitir(e, sonraki, hooks) {
    const hz = hizK(), sm = st.smash; if (!sm) return;
    const P = sar.panel, hedef = efektNokta(P.kap.x + P.top.view.x * P.kap.scale.x, P.kap.y + P.top.view.y), s = durum.s;
    P.top.view.alpha = 1;
    // the diamonds fly one by one to the panel, column by column; the sum counts up with them
    const liste = [...sm.hucre.entries()].map(([k, v]) => { const [c, r] = k.split(',').map(Number); return { c, r, v }; }).sort((a, b) => a.c - b.c || a.r - b.r);
    const ara = Math.max(0.025, Math.min(0.08, 1.6 / liste.length)) * hz;
    let toplam = 0;
    await Promise.all(liste.map((d, i) => S.wait(i * ara).then(async () => {
      const a = tahta.aktor(d.c, d.r); if (a) a.oyna('titre');
      const n = sayiYap(30 * s).kur(SO.para(d.v));
      try { await S.Efekt.uc(hucreEfekt(d.c, d.r), hedef, { sprite: n.view, sure: 0.3 * hz, olcekSon: 0.8, renk: 0x9ff4ff }); } finally { n.yokEt(); }
      toplam += d.v; P.top.kur(SO.para(toplam)); ses('collect_tick', { semis: Math.min(12, i * 0.3) });
    })));
    // Crown Jewel: a full case adds the prize before the alarm
    if (e.jewel) { ses('crown_jewel'); tepki('react_big', { oncelik: 9 }); const p = efektNokta(BX, BY); S.Efekt.isinlar(p.x, p.y, { yaricap: 520 * s, renk: 0xffd24a, alfa: 0.4, sure: 1.6 });
      S.Efekt.patlat('isilti', p.x, p.y, { adet: 40, alan: [500 * s, 300 * s], renk: [0xffe48a, 0xffffff] }); toplam += e.jewel; P.top.kur(SO.para(toplam)); await S.wait(0.8 * hz); }
    // x alarm: the multiplier flies onto the sum, the sum counts to the round's win (the bar's WIN counts with it)
    if (e.mult > 1) {
      const cv = P.carp.view, from = efektNokta(P.kap.x + cv.x * P.kap.scale.x, P.kap.y + cv.y), uc = sayiYap(46 * s).kur('×' + e.mult);
      try { await S.Efekt.uc(from, hedef, { sprite: uc.view, sure: 0.32 * hz, olcekSon: 1.3, renk: 0xff4a40 }); } finally { uc.yokEt(); }
      ses('mult_x2', { semis: Math.min(10, e.level * 1.5) }); S.Efekt.sokHalkasi(hedef.x, hedef.y, { yaricap: 120 * s, renk: 0xff4a40, sure: 0.4 });
      const n = P.top; let son = -1;
      const ayna = S.every(() => { const v = Math.min(E.WINCAP, st.toplam + Math.round(n.deger || 0)); if (v !== son) { son = v; hooks.win({ total: v }); } }, { ambient: false });
      try { await n.say(toplam, Math.min(e.win, E.WINCAP - st.toplam), { sure: 0.9 / (durum.turbo ? 2 : 1), ses: 'count_tick', sesAralik: 60 }); } finally { ayna(); }
      ses('count_end', { tier: e.win >= 2000 ? 3 : 2 });
    }
    st.toplam = Math.min(E.WINCAP, st.toplam + e.win); hooks.win({ total: st.toplam });
    tepki(e.count <= 6 && e.win < 1000 ? 'sad' : e.win >= 2000 ? 'react_big' : 'react_small');
    await S.wait(0.6 * hz);
    // +1.2 the glass comes back down, the case is normal again
    await smashKapat(true);
    spinBitti(sonraki, hooks, e.win);
  }
  async function smashKapat(anim) {
    const P = sar.panel;
    if (anim) { await S.tween(0.3, k => { P.kap.alpha = 1 - k; }); const p = efektNokta(BX, IC[1]); S.Efekt.tarama && S.Efekt.tarama({ x: efektNokta(IC[0], IC[1]).x, y: p.y, w: efektNokta(IC[0] + IC[2], 0).x - efektNokta(IC[0], 0).x, h: efektNokta(0, IC[1] + IC[3]).y - p.y }, { renk: 0xe8f4ff, sure: 0.4 }); }
    P.kap.visible = false; P.kap.alpha = 1; sar.logo.visible = true;
    for (const l of sar.lambalar) l.hedef = 0;
    if (st && st.sonTahta) { degerTemizle(); tahta.koy(tahtaDiz(st.sonTahta.board)); for (const [k, v] of st.dia || []) { const [c, r] = k.split(',').map(Number), a = tahta.aktor(c, r); if (a) degerYaz(a, v); } }
    if (st) st.smash = null;
  }

  // Blue Heart: the giant blue heart diamond drops onto the case, opens in light and pays its prize
  async function maviKalp(prize, hooks) {
    const PX = root.PIXI, hz = hizK(), s = durum.s, k = new PX.Sprite(S.doku.al('mavi_kalp')); k.anchor.set(0.5); k.width = 300; k.height = 300 * 277 / 300; blok.addChild(k);
    ses('blue_heart_open'); tepki('bonus', { oncelik: 9 });
    await S.tween(0.5 * hz, e => { k.position.set(BX, BY - 420 * (1 - e)); k.rotation = (1 - e) * 0.4; }, S.ease.out);
    const p = efektNokta(BX, BY); const is = S.Efekt.isinlar(p.x, p.y, { yaricap: 480 * s, renk: 0x6ab8ff, alfa: 0.45 });
    S.Efekt.patlat('isilti', p.x, p.y, { adet: 30, alan: [260 * s, 220 * s], renk: [0xbfe4ff, 0xffffff] });
    const n = sayiYap(70 * s).kur('+' + SO.para(prize)); n.view.position.set(p.x, p.y + 140 * s); S.katman.efekt.addChild(n.view);
    st.toplam = Math.min(E.WINCAP, st.toplam + prize); hooks.win({ total: st.toplam });
    await S.wait(1.1 * hz);
    is.kapat(0.4);
    await S.tween(0.35 * hz, e => { k.alpha = 1 - e; k.scale.set(k.scale.x * (1 + 0.02)); n.view.alpha = 1 - e; });
    k.destroy(); n.yokEt();
  }

  /* oynat(round, hooks, ctx): plays one round's events in order. round.events is the engine's book. */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [];
    st = { toplam: 0, ilk: true, bonus: null, tavan: false, gec: false, slam: false, kartli: false, sonTahta: null, ctx: ctx || {}, siren: 0, dia: null, smash: null };
    durum.mesgul = true; SO.sayac.tur++; S.saat.skip(false); S.saat.slam(false); bosSure = 0; kuyrukHeyecan = 1.3;
    durum.ante = st.ctx.mode === 'ante';
    if (st.ctx.mode === 'mystery') { S.Efekt.gecis.renk(0x7a3cff, { guc: 0.07, vinyet: 0.16, sure: 0.4 }); ses('diamond_lock', { semis: -5 }); }
    if (st.ctx.mode === 'onesmash') tepki('react_small');
    try {
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i];
        // a skipped bonus is NOT played faster: what is left is only added up, then the total card (shell rule)
        if (st.gec && st.bonus && e.type !== 'fsEnd') { if (e.type === 'win') st.toplam = Math.min(E.WINCAP, st.toplam + e.win); else if (e.type === 'floor') st.toplam += e.to - e.from; else if (e.type === 'wincap') { st.tavan = true; st.toplam = e.win; } else if (e.type === 'reveal') st.sonTahta = e; continue; }
        const h = OLAY[e.type]; say(e.type);
        if (h) await h(e, ev[i + 1], hooks); else console.warn('sahne-oyun: no handler for event "' + e.type + '"');
      }
    } finally {
      durum.mesgul = false; S.saat.skip(false); S.saat.slam(false); if (kutlama) kutlaBitir(); kuyrukHeyecan = 1;
      if (st.ctx.mode === 'mystery' && !durum.bonus) S.Efekt.renkKatmani().sifirla(0.4);
      if (st.smash) smashKapat(false);
      Ses().dur('anticipation', 0.08);
    }
  }

  // =====================================================================================================================
  // 4. transitions and celebrations
  // =====================================================================================================================
  const BONUS_TON = { lights: { renk: 0x1a1450, guc: 0.42, duvar: 0x3a3070, vinyet: 0.55 }, crown: { renk: 0xffb040, guc: 0.12, duvar: 0xffd6a0, vinyet: 0.3 }, blue: { renk: 0x2a6aff, guc: 0.2, duvar: 0x9ab8ff, vinyet: 0.4 } };
  function bonusSahnesi(kind) {
    const T = BONUS_TON[kind] || BONUS_TON.crown; durum.bonus = true; durum.tur = kind;
    sar.duvar.tint = T.duvar; sar.vinyet.alpha = T.vinyet;
    S.Efekt.renkKatmani().gec(T.renk, T.guc, 0.01);
    sar.zil.kap.visible = kind === 'crown' || kind === 'blue'; if (sar.zil.kap.visible) sar.zil.yaz(kind === 'blue' ? 2 : 1);
    if (kind === 'lights') ses('lights_out');
  }
  function tabanSahnesi() {
    durum.bonus = false; durum.tur = null; kuyrukHeyecan = 1;
    sar.duvar.tint = 0xffffff; sar.vinyet.alpha = 0; sar.zil.kap.visible = false;
    S.Efekt.renkKatmani().sifirla(0.01);
  }
  async function bonusCikis() {
    const h = await S.Efekt.gecis.perde({ yon: 'yatay', renk: 0x1c0824, tut: true, sure: 0.45 });
    sonGen++; tahta.yapiskanTemizle(); tahta.kazancTemizle(true); tabanSahnesi(); ses('bonus_exit');
    if (st && st.sonTahta) { const b = st.sonTahta.board.replace(/W/g, 'K'); tahta.koy(tahtaDiz(b)); }
    muzik('base');
    await h.ac(0.4); SO.sayac.gecis++;
    tepki('idle', { oncelik: 9 });
  }
  /* kutla(x, kart): while the shell's card is open the stage celebrates behind it: gold rays from the case, coins and diamonds
     rain, the chameleon jumps */
  async function kutla(x, kart) {
    if (!(x >= SO.esikler.big) || st.gec) { await kart; return; }
    SO.sayac.kutlama++;
    const s = durum.s, epic = x >= SO.esikler.epic || st.tavan, m = efektNokta(BX, BY);
    tepki('react_big', { oncelik: 9 }); kuyrukHeyecan = 2.6;
    kutlama = { isin: S.Efekt.isinlar(m.x, m.y, { yaricap: 560 * s, renk: 0xffd24a, alfa: 0.38, katman: S.katman.sahne }),
      yagmur: S.Efekt.kazancYagmuru(x, { doku: S.doku.al('para'), sure: 30 }) };
    S.Efekt.sarsinti(epic ? 9 : 5, 0.4);
    try { await kart; } finally { kutlaBitir(); }
  }
  function kutlaBitir() { const k = kutlama; kutlama = null; kuyrukHeyecan = durum.bonus ? 1.3 : 1; if (!k) return; if (k.yagmur && k.yagmur.durdur) k.yagmur.durdur(); if (k.isin) k.isin.kapat(0.4); }
  function kutlamaKademe(ad) {
    if (!kutlama || ad === 'bigwin_1') return;
    S.Efekt.sarsinti(ad === 'bigwin_max' ? 12 : 7, 0.35); tepki(ad === 'bigwin_2' ? 'react_big' : 'bonus', { oncelik: 9 });
  }

  // =====================================================================================================================
  // 5. the bonus intro scenes (ui-core 0.3.1+ oyun.bonusGiris): one full-screen moment per bonus, never the kit's card.
  //    A painted plate (giris/plaka_*), the painted name (yazi/*), the painted count (kit digits + FREE SPINS), the chameleon
  //    puppet in role, light and particles, a camera push. Lights Out: the skylight; he slides down a rope into the spotlight
  //    over the empty case. Crown Room: the crown on its cushion; he steps in and the alarm bell swings down. Blue Heart: the
  //    vault door; the blue heart floats out glowing and he jumps for joy. The scene is a pure function of its time (poz):
  //    playing, skipping (ctx.atla) and the held last frame are the same code; it runs on the ambient clock (2.4-2.6 s).
  // =====================================================================================================================
  const GIRIS = {
    lights: { T: 2.5, bg: 'plaka_lights', ad: 'lights', ton: 0x05041a, isik: 0xbfd0ff, adAn: 1.15, sayAn: 1.5, maskX: 0.5, zemin: 0.86 },
    crown: { T: 2.4, bg: 'plaka_crown', ad: 'crown', ton: 0x1c0804, isik: 0xffd27a, adAn: 1.05, sayAn: 1.4, maskX: 0.78, zemin: 0.92 },
    blue: { T: 2.6, bg: 'plaka_blue', ad: 'blue', ton: 0x020a24, isik: 0x9fd4ff, adAn: 1.2, sayAn: 1.55, maskX: 0.8, zemin: 0.92 },
  };
  let G0 = null, girisYuk = null, perdeH = null, girisCoz = null;
  function girisYukle() {
    if (!girisYuk) girisYuk = (async () => {
      await S.doku.yukle({ taban: 'assets/art/', dosyalar: ['giris/plaka_lights', 'giris/plaka_crown', 'giris/plaka_blue', 'yazi/lights', 'yazi/crown', 'yazi/blue', 'yazi/fs'] });
      try { await S.doku.yukle({ taban: 'ui/gorunum/boya/', dosyalar: ['baslik-total'] }); } catch (e) { /* */ }
    })().catch(e => { console.warn('sahne-oyun: intro art missing', e); });
    return girisYuk;
  }
  function girisKur(kind) {
    const PX = root.PIXI, D = GIRIS[kind] || GIRIS.lights, Y = S.yerlesim, V = Y ? Y.gorunen : { x: 0, y: 0, w: 1280, h: 720 };
    const port = V.h > V.w * 1.05, cx = V.x + V.w / 2, cy = V.y + V.h / 2;
    const g = { kind, D, V, port, cx, cy, t: 0, isaret: new Set(), hazir: false };
    g.kap = new PX.Container(); g.kap.label = 'bonusGiris'; S.katman.ust.addChild(g.kap);
    g.kap.addChild(new PX.Graphics().rect(V.x - 60, V.y - 60, V.w + 120, V.h + 120).fill(D.ton));
    g.kam = new PX.Container(); g.kam.pivot.set(cx, cy); g.kam.position.set(cx, cy); g.kap.addChild(g.kam);
    const F = SO.serbest && SO.serbest.h > 0 ? SO.serbest : { y: V.y, h: V.h * 0.86 }; g.altY = Math.min(V.y + V.h, F.y + F.h);
    g.bg = new PX.Sprite(S.doku.al(D.bg)); g.bg.anchor.set(0.5); const k = Math.max(V.w / 1280, V.h / 720) * 1.04; g.bgK = k; g.bg.scale.set(k);
    const pay = Math.max(0, (1280 * k - V.w) / 2); g.bg.position.set(cx + (port ? Math.max(-pay, Math.min(pay, (0.5 - D.maskX) * 1280 * k * 0.6)) : 0), cy); g.kam.addChild(g.bg);
    g.nok = (u, v) => ({ x: g.bg.x + (u - 0.5) * 1280 * k, y: g.bg.y + (v - 0.5) * 720 * k });
    g.arka = new PX.Container(); g.kam.addChild(g.arka);
    g.isik = new PX.Sprite(S.Efekt.doku('yumusak')); g.isik.anchor.set(0.5); g.isik.blendMode = 'add'; g.isik.tint = D.isik; g.isik.alpha = 0; g.arka.addChild(g.isik);
    // the chameleon: a second puppet of the same definition, big; feet on the plate's floor line, never behind the bar
    const h = g.h = Math.min((port ? 0.38 : 0.62) * V.h, (port ? 0.8 : 0.5) * V.w);
    g.P = S.Kukla.olustur(maskotTanimi, {}); const ks = h / 1108; g.P.boyut(900 * ks, 1300 * ks); g.ks = ks;
    g.zeminY = Math.min(g.nok(0.5, D.zemin).y, g.altY - 0.02 * V.h);
    g.maskX = port ? cx + (kind === 'lights' ? 0 : 0.18 * V.w) : V.x + V.w * D.maskX;
    g.P.view.position.set(g.maskX, g.zeminY - 554 * ks);
    if (kind === 'lights') { g.ip = new PX.Graphics(); g.kam.addChild(g.ip); }
    if (kind === 'crown') { g.zil = new PX.Sprite(S.doku.al('zil')); g.zil.anchor.set(0.5, 0.05); g.zil.width = 0.22 * Math.min(V.h, V.w); g.zil.height = g.zil.width * 300 / 320; g.kam.addChild(g.zil); }
    if (kind === 'blue') { g.kalp = new PX.Sprite(S.doku.al('mavi_kalp')); g.kalp.anchor.set(0.5); g.kalp.width = 0.3 * Math.min(V.h, V.w * 0.8); g.kalp.height = g.kalp.width * 277 / 300; g.kam.addChild(g.kalp); }
    g.kam.addChild(g.P.view);
    g.parc = new PX.Container(); g.kam.addChild(g.parc);
    // the painted name and the painted count (not inside the camera: they stay sharp once landed)
    const adTex = S.doku.al(D.ad), adW = Math.min(port ? 0.9 * V.w : 0.5 * V.w, 720);
    g.ad = new PX.Sprite(adTex); g.ad.anchor.set(0.5); g.adS = adW / adTex.width; g.ad.scale.set(g.adS); g.ad.alpha = 0;
    g.adPos = port ? { x: cx, y: V.y + 0.1 * V.h } : { x: kind === 'lights' ? V.x + 0.27 * V.w : V.x + 0.33 * V.w, y: V.y + 0.2 * V.h };
    g.ad.position.set(g.adPos.x, g.adPos.y); g.kap.addChild(g.ad);
    g.say = new PX.Container(); g.rak = new PX.Container(); g.say.addChild(g.rak);
    g.fs = new PX.Sprite(S.doku.al('fs')); g.fs.anchor.set(0.5, 0); g.say.addChild(g.fs);
    const rakH = port ? 0.075 * V.h : 0.15 * V.h; g.rakH = rakH; g.fs.scale.set(rakH * 0.42 / g.fs.texture.height); g.fs.y = rakH * 0.5;
    g.sayPos = { x: g.adPos.x, y: g.adPos.y + adTex.height * g.adS * 0.5 + rakH * 0.65 }; g.say.position.set(g.sayPos.x, g.sayPos.y); g.say.alpha = 0; g.kap.addChild(g.say);
    g.deger = null; g.pop = 0;
    return g;
  }
  function rakamYaz(g, v) {
    if (!RAKAM || g.deger === v) return; g.deger = v; g.pop = 1;
    for (const c of g.rak.children.slice()) c.destroy({ children: true });
    const n = sayiYap(g.rakH).kur(String(v)); n.view.position.set(0, 0); g.rak.addChild(n.view);
  }
  function poz(g, t) {
    const D = g.D, T = D.T, V = g.V, P = g.P, son = t >= T, u = g.h;
    const bir = (ad, at, fn) => { if (t >= at && !g.isaret.has(ad)) { g.isaret.add(ad); if (!g.sessiz) fn(); } };
    g.kap.alpha = ar(t, 0, 0.22);
    const it = S.ease.out(ar(t, 0, T)); g.kam.scale.set(1 + 0.07 * it); g.kam.position.set(g.cx, g.cy + 8 * it);
    const by = g.zeminY - 554 * g.ks, ib = son ? Math.sin((t - T) * 2.2) * 4 : 0;
    if (g.kind === 'lights') {
      // the skylight's beam brightens; he slides down the rope into it, lands in a crouch, stands up
      const ac = ar(t, 0, 0.6); g.bg.tint = mixRenk(0x202040, 0xffffff, S.ease.out(ac));
      const sp = g.nok(0.5, 0.45); g.isik.position.set(sp.x, sp.y); g.isik.width = 0.5 * V.w; g.isik.height = 0.9 * V.h; g.isik.alpha = 0.35 * ac;
      const in_ = S.ease.out(ar(t, 0.15, 0.9)), y = by - (1 - in_) * V.h * 0.9;
      P.view.position.set(g.maskX, y + ib);
      g.ip.clear(); const el = P.nokta('elR', 0, 0) || { x: 0, y: -u * 0.4 }; g.ip.moveTo(g.maskX + el.x, V.y - 40).lineTo(g.maskX + el.x, y + el.y).stroke({ width: 6, color: 0x2a1a10 }).stroke({ width: 3, color: 0x8a6a3a });
      g.ip.alpha = 1 - ar(t, 1.0, 1.4);
      bir('in', 0.88, () => { ses('lights_out'); P.tepki('react_big'); S.Efekt.patlat('toz', g.maskX, g.zeminY, { adet: 16, katman: g.parc, ambient: true }); });
      bir('ad', D.adAn, () => { ses('alarm_wail'); S.Efekt.patlat('isilti', g.adPos.x, g.adPos.y, { adet: 16, alan: [g.ad.width * 0.8, g.ad.height * 0.5], katman: g.kap, ambient: true }); });
    } else if (g.kind === 'crown') {
      // the spotlight bangs on the crown; he steps in from the right; the bell swings down from above and rings
      const ac = ar(t, 0.2, 0.3); g.bg.tint = mixRenk(0x4a2a20, 0xffffff, ac);
      const cr = g.nok(0.5, 0.42); g.isik.position.set(cr.x, cr.y); g.isik.width = 0.6 * V.w; g.isik.height = 0.8 * V.h; g.isik.alpha = 0.4 * ac;
      const gir = S.ease.out(ar(t, 0.3, 0.9)); P.view.position.set(g.maskX + (1 - gir) * V.w * 0.35, by + ib);
      const zx = g.port ? V.x + 0.25 * V.w : V.x + 0.12 * V.w, zy = g.port ? V.y + 0.2 * V.h : V.y + 0.04 * V.h, zi = S.ease.back(ar(t, 0.7, 1.2));
      g.zil.position.set(zx, zy - (1 - zi) * V.h * 0.5); g.zil.rotation = Math.sin(t * 7) * 0.25 * Math.max(0, 1 - ar(t, 1.2, T + 1.5)) + (son ? Math.sin(t * 1.4) * 0.04 : 0);
      bir('isik', 0.2, () => ses('crown_jewel'));
      bir('zil', 1.1, () => { ses('bell_ring', { semis: 5 }); P.tepki('react_small'); });
      bir('ad', D.adAn, () => { S.Efekt.patlat('isilti', g.adPos.x, g.adPos.y, { adet: 22, alan: [g.ad.width * 0.8, g.ad.height * 0.5], renk: [0xffe48a, 0xffffff], katman: g.kap, ambient: true }); });
    } else {
      // the vault glows; the blue heart floats out of it and turns; he jumps for joy
      const ac = ar(t, 0, 0.6); g.bg.tint = mixRenk(0x10204a, 0xffffff, S.ease.out(ac));
      const kp = g.port ? { x: g.cx - 0.12 * V.w, y: V.y + 0.36 * V.h } : g.nok(0.42, 0.5), ki = S.ease.out(ar(t, 0.3, 1.0));
      g.kalp.position.set(kp.x - (1 - ki) * 80, kp.y + Math.sin(t * 2) * 8); g.kalp.alpha = ki; g.kalp.scale.set(g.kalp.scale.y * 0 + (g.kalp.width / g.kalp.texture.width) * 0 + (0.3 * Math.min(V.h, V.w * 0.8) / 300) * (0.6 + 0.4 * ki));
      g.isik.position.set(kp.x, kp.y); g.isik.width = g.isik.height = 0.6 * Math.min(V.w, V.h) * (1 + 0.05 * Math.sin(t * 3)); g.isik.alpha = 0.55 * ki;
      P.view.position.set(g.maskX, by + ib);
      bir('kalp', 0.35, () => ses('blue_heart_open'));
      bir('zipla', 1.0, () => { P.tepki('bonus'); S.Efekt.patlat('isilti', kp.x, kp.y, { adet: 24, alan: [180, 160], renk: [0xbfe4ff, 0xffffff], katman: g.parc, ambient: true }); });
      bir('ad', D.adAn, () => { S.Efekt.patlat('isilti', g.adPos.x, g.adPos.y, { adet: 18, alan: [g.ad.width * 0.8, g.ad.height * 0.5], renk: [0xbfe4ff, 0xffffff], katman: g.kap, ambient: true }); });
    }
    // the name lands (drops in, overshoots, settles)
    const ak = ar(t, D.adAn - 0.05, D.adAn + 0.45), ae = S.ease.back(ak);
    g.ad.scale.set(g.adS * (1.6 - 0.6 * S.ease.out(ak))); g.ad.rotation = (1 - ak) * -0.12; g.ad.alpha = Math.min(1, ak * 4);
    g.ad.position.set(g.adPos.x, g.adPos.y + (son ? Math.sin((t - T) * 1.6) * 3 : 0) - (1 - ae) * 20);
    const sk = S.ease.back(ar(t, D.sayAn, D.sayAn + 0.35)); g.say.alpha = Math.min(1, ar(t, D.sayAn, D.sayAn + 0.12)); g.say.scale.set(0.6 + 0.4 * sk);
    g.pop = Math.max(0, g.pop - 0.12); g.rak.scale.set(1 + 0.22 * g.pop);
    if (son && !g.hazir) { g.hazir = true; SO.sayac.giris = (SO.sayac.giris || 0) + 1; }
  }
  function girisTik(dt) {
    const g = G0; if (!g || g.bitti) return;
    if (g.toplam) { g.t += dt / 1000; toplamPoz(g, g.t); if (g.t >= 0.9 && girisCoz) { const c = girisCoz; girisCoz = null; c(); } return; }
    g.t += dt / 1000; poz(g, g.t); if (g.sayKontrol) g.sayKontrol();
    if (g.t >= g.D.T && girisCoz && (g.sayildi || g.atlandi)) { const c = girisCoz; girisCoz = null; c(); }
  }
  async function bonusGiris(ctx) {
    ctx = ctx || {}; await girisYukle();
    if (G0) girisSil();
    const g = G0 = girisKur(ctx.kind); SO.sayac.girisTur = Object.assign(SO.sayac.girisTur || {}, { [ctx.kind]: ((SO.sayac.girisTur || {})[ctx.kind] || 0) + 1 });
    SO.giris = { kind: ctx.kind, ad: g.D.ad, spins: ctx.spins };
    const n = ctx.spins || 0, say = () => {
      if (g.sayBasladi) return; g.sayBasladi = true;
      Promise.resolve(ctx.say ? ctx.say((v, done) => { if (g.atlandi && !done) return; rakamYaz(g, done ? n : v); if (!done && !g.atlandi) ses('count_tick', { vol: 0.5, semis: Math.min(8, v) }); }) : null).then(() => { g.sayildi = true; rakamYaz(g, n); });
    };
    rakamYaz(g, 1);
    if (ctx.hizli) { g.sessiz = true; g.t = g.D.T; rakamYaz(g, n); g.sayildi = true; say(); poz(g, g.t); return; }
    ctx.atla && ctx.atla(() => { if (g.bitti) return; g.atlandi = true; g.sessiz = true; g.t = Math.max(g.t, g.D.T); rakamYaz(g, n); say(); poz(g, g.t); g.sessiz = false; });
    g.sayKontrol = () => { if (g.t >= g.D.sayAn) say(); };
    return new Promise(res => { girisCoz = res; });
  }
  async function bonusGirisBitti(o) {
    const g = G0; o = o || {};
    if (g && !o.hizli) { const k0 = g.kam.scale.x; await S.tween(0.4, e => { if (g.bitti) return; g.kap.alpha = 1 - e; g.kam.scale.set(k0 + 0.18 * e); }, S.ease.in, { ambient: true }); }
    girisSil();
    if (perdeH) { const h = perdeH; perdeH = null; await h.ac(o.hizli ? 0.01 : 0.55); }
  }
  /* the bonus total is the game's own scene: the intro's plate held on its last frame, the chameleon to the side, the kit's
     painted TOTAL WIN title (ui/gorunum/boya/baslik-total) on top; the kit writes and counts the amount on the line we give */
  async function sayimSahnesi(tur, ctx) {
    ctx = ctx || {}; if (tur !== 'bonustotal') return;
    await girisYukle(); if (G0) girisSil();
    const kind = GIRIS[ctx.kind] ? ctx.kind : 'lights', g = G0 = girisKur(kind), V = g.V, PX = root.PIXI;
    g.toplam = true; g.sessiz = true; g.capped = !!ctx.capped; SO.sayac.toplamSahne = (SO.sayac.toplamSahne || 0) + 1;
    SO.toplamSahne = { kind, capped: g.capped };
    g.maskX = g.port ? g.cx + 0.2 * V.w : V.x + V.w * 0.8;
    const tex = S.doku.var && S.doku.var('baslik-total') ? S.doku.al('baslik-total') : S.doku.al(g.D.ad), adW = Math.min(g.port ? 0.86 * V.w : 0.44 * V.w, 640);
    g.ad.texture = tex; g.adS = adW / tex.width; g.adPos = { x: g.port ? g.cx : V.x + V.w * 0.42, y: V.y + (g.port ? 0.11 : 0.17) * V.h };
    g.ad.visible = !g.capped; g.say.visible = false;
    const yer = g.port ? 0.27 : 0.44; g.yer = yer; if (ctx.yer) ctx.yer(yer);
    g.bant = new PX.Sprite(S.Efekt.doku('yumusak')); g.bant.anchor.set(0.5); g.bant.tint = 0x000000; g.bant.alpha = 0;
    g.bant.width = g.port ? V.w * 1.3 : V.w * 0.62; g.bant.height = V.h * (g.port ? 0.2 : 0.24); g.bant.position.set(V.x + V.w * (g.port ? 0.5 : 0.42), V.y + yer * V.h); g.kap.addChildAt(g.bant, 2);
    if (g.capped) g.isinlar = S.Efekt.isinlar(g.maskX, g.zeminY - g.h * 0.5, { yaricap: g.h * 1.1, renk: 0xffd24a, alfa: 0.4, katman: g.arka, ambient: true });
    g.pop1 = -9;
    ctx.sayim && ctx.sayim((v, bitti) => { if (bitti && g.pop1 < 0 && !g.bitti) { g.pop1 = g.t; ses('count_end', { tier: 3 }); g.P.tepki('react_big');
      S.Efekt.patlat('isilti', V.x + V.w * 0.42, V.y + g.yer * V.h, { adet: 20, alan: [V.w * 0.3, V.h * 0.08], renk: [0xffe48a, 0xffffff], katman: g.parc, ambient: true }); } });
    toplamPoz(g, 0);
    if (ctx.hizli) { g.t = 0.9; toplamPoz(g, g.t); return; }
    ctx.atla && ctx.atla(() => { if (g.bitti) return; g.t = Math.max(g.t, 0.9); toplamPoz(g, g.t); });
    g.P.tepki('react_big'); ses('total_card');
    S.Efekt.patlat('tema', g.maskX, V.y + V.h * 0.1, { adet: 22, doku: S.doku.al('para'), olcek: [0.12, 0.22], hiz: [120, 380], yon: 90, yayilim: 160, yercekimi: 500, katman: g.parc, ambient: true });
    return new Promise(res => { girisCoz = res; });
  }
  function toplamPoz(g, tt) {
    poz(g, g.D.T + 0.6 + tt);
    const gel = S.ease.back(ar(tt, 0.1, 0.55));
    g.kap.alpha = ar(tt, 0, 0.3); g.say.alpha = 0; g.bant.alpha = 0.42 * ar(tt, 0.1, 0.5);
    g.P.view.position.set(g.maskX, g.zeminY - 554 * g.ks + Math.sin(tt * 2.2) * 3);
    if (g.zil) g.zil.alpha = 0; if (g.kalp) g.kalp.alpha = 0.5; if (g.ip) g.ip.visible = false;
    g.ad.position.set(g.adPos.x, g.adPos.y + Math.sin(tt * 1.6) * 3); g.ad.rotation = 0; g.ad.scale.set(g.adS * (0.3 + 0.7 * gel)); g.ad.alpha = ar(tt, 0.1, 0.25);
  }
  async function sayimSahnesiBitti(tur, o) {
    o = o || {}; const g = G0;
    if (g && g.toplam && !o.hizli) await S.tween(0.4, e => { if (g.bitti) return; g.kap.alpha = 1 - e; }, S.ease.in, { ambient: true });
    if (G0 && G0.toplam) { if (G0.isinlar && G0.isinlar.kapat) G0.isinlar.kapat(0.01); girisSil(); }
  }
  function girisSil() { const g = G0; G0 = null; girisCoz = null; if (!g) return; g.bitti = true; try { g.P.yokEt(); } catch (e) { /* */ } if (!g.kap.destroyed) g.kap.destroy({ children: true }); }

  // clip effect events -> particles / the hammer's blow
  function fxOlay(e, aktor) {
    if (!e) return; SO.sayac.fx++;
    if (e.name === 'vur') return;                                       // the Smash Round times the glass itself
    const f = { kivilcim: ['kivilcim', 8], toz: ['toz', 5], isilti: ['isilti', 4] }[e.name]; if (!f || !aktor || !aktor.nokta) return;
    const p0 = aktor.nokta((e.data && e.data.part) || '$root', 0, 0); if (!p0) return; const p = S.katman.efekt.toLocal(aktor.view.toGlobal(p0));
    S.Efekt.patlat(f[0], p.x, p.y, { adet: f[1] });
  }

  // ---- what the shell tells the stage ----
  function slam() { Ses().dur('anticipation', 0.08); if (!st || st.slam) return; st.slam = true; tahta.slam(); S.saat.slam(true); }
  function skip() { Ses().dur('anticipation', 0.08); if (!st || !st.bonus) return; st.gec = true; tahta.slam(); S.saat.skip(true); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; tahta.turbo = durum.turbo > 0 || durum.hizli; S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 1.8 : durum.turbo === 1 ? 1.25 : 1)); }
  function bosta(d) { if (M && d === 'bosta' && /anticipate/.test(M.durum || '')) M.birak(); }
  function ante(acik) { durum.ante = !!acik; }
  // 3 s after the start and then every ~14 s without a round: the show lick
  let ilkGosteri = false;
  function bostaSay(dt) { if (!M) return; if (durum.mesgul) { bosSure = 0; return; } bosSure += dt; if ((!ilkGosteri && bosSure > 3000) || bosSure > 14000) { ilkGosteri = true; bosSure = 0; gosteriDili(); } }
  function maskotDokunus() {
    root.addEventListener && root.addEventListener('pointerdown', ev => {
      if (!M || !blok || durum.mesgul) return; const cv = S.app && S.app.canvas; if (!cv) return; const r = cv.getBoundingClientRect();
      const g = blok.toLocal({ x: ev.clientX - r.left, y: ev.clientY - r.top });
      if (Math.hypot(g.x - M.view.x, g.y - (M.view.y - 120)) < 110) { tepki('react_small'); bosSure = 0; }
    }, { passive: true });
  }
  // the stage's sound filter (Sahne.sfx is bound here by oyun.js): the board's generic names mapped or swallowed, symbol win
  // sounds once per kind per spin, the clips' fields turned into engine options
  const YUT = new Set(['win', 'drop_out', 'drop_land', 'pop', 'transform']);
  const ALAN = ['vol', 'semis', 'rate', 'pan', 'delay', 'dur', 'tier', 'step', 'body', 'send'];
  function sesSuz(ad, op) {
    const Sx = root.Ses; op = op || {};
    if (YUT.has(ad)) return null;
    const o = {}; for (const k of ALAN) if (op[k] != null) o[k] = op[k];
    switch (ad) {
      case 'anticipation': SO.sesGunluk.push(ad); return Sx ? Sx.dongu('anticipation', { rate: antSay++ ? 1.08 : 1 }) : null;
      // one anticipation loop for the whole slowed stretch: a reel's end does not stop it (the next slowed reel would restart it);
      // the reveal stops it when the reels are down, slam and skip at once
      case 'anticipation_end': if (Sx && op.slam) Sx.dur('anticipation', 0.08); break;
      // counters may overlap (a run's count and the bar's): at most one tick per 75 ms, so no more than 3 sound at once
      case 'count_tick': { const t = root.performance.now(); if (t - sonTik < 75) return null; sonTik = t; break; }
      case 'reel_stop': { const r = op.reel | 0; o.pan = (r - 3) * 0.2; o.semis = r * 0.4; break; }
      case 'sym_letter': case 'sym_crown': case 'sym_heart': case 'sym_scarab': case 'sym_pearl': if (spinSes.has(ad)) return null; spinSes.add(ad); o.delay = 0.05; break;
      case 'siren_land': if (!op._oyun) { if (spinSes.has('siren_win')) return null; spinSes.add('siren_win'); } break;
      case 'diamond_land': if (!op._oyun && durum.mesgul && st && st.diaSay > 3) return null; break;
      case 'tongue_lick': if (!op._oyun) { if (spinSes.has('wild_win')) return null; spinSes.add('wild_win'); o.vol = 0.6; } break;
      case 'alarm_wail': if (!op._oyun) { if (spinSes.has('alarm_win')) return null; spinSes.add('alarm_win'); o.vol = 0.5; } break;
      case 'diamond_lock': if (!op._oyun) { if (spinSes.has('dia_win')) return null; spinSes.add('dia_win'); } break;
    }
    SO.sesGunluk.push(ad); if (SO.sesGunluk.length > 600) SO.sesGunluk.shift();
    return Sx ? Sx.cal(ad, o) : null;
  }

  Object.assign(SO, { bonusGiris, bonusGirisBitti, sayimSahnesi, sayimSahnesiBitti, yukle, yerlestir, oynat, slam, skip, hiz, bosta, ante, kutu, tahtaKutu, OLAY, SEMBOLLER, sesSuz, kutlamaKademe, tepki, gosteriDili, yala });
  Object.defineProperties(SO, { tahta: { get: () => tahta }, maskot: { get: () => M }, durum: { get: () => durum }, st: { get: () => st }, sahneGiris: { get: () => G0 },
    dekor: { get: () => ({ sar, blok, arka }) } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
