/* Sahne.Tahta — the board (PixiJS 8). Loads after saat.js and cekirdek.js (kukla.js is optional: the board only needs the
   actor interface { view, boyut(cw, ch), oyna(clip, opts) -> Promise, dur(), sifirla(), yokEt() }).
   A variable grid (rows may differ per column) with two presentations that can be mixed on one board:
     reel  : pull back -> start -> a strip of REAL symbols rushing past (no blur) -> reel by reel stop with overshoot and
             settle -> every landed symbol plays 'land'. Anticipation, slam and turbo included.
     drop  : winners play 'pop' -> survivors fall in a cascade -> squash and stretch on landing + 'land' -> new symbols
             fall in from above. Chain API for tumbles.
   plus the win presentation (dim the losers, 'win' on the winners, a trail per win type, value label hook), cell
   coordinates, symbol replacement with an animation hook, a sticky layer and reel / cell highlights.
   Rules kept here: every pose is computed from the rest pose (nothing accumulates), symbols only ever move along their own
   column, everything runs on the game clock (Sahne.tween / Sahne.wait / Sahne.every(.., { ambient: false })), the board
   never looks at a symbol to decide tension: anticipation comes only from the caller's rule over reels that have stopped.
   API: API-cekirdek-tahta.md.                                                                                           */
(function (root) {
  'use strict';
  const S = root.Sahne;
  if (!S || !S.seq) throw new Error('tahta.js: load saat.js and cekirdek.js first');
  const E = S.ease, sn = () => S.saat.game / 1000;
  const lerp = (a, b, k) => a + (b - a) * k;
  const lerpRenk = (a, b, k) => (Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, k)) << 16) | (Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, k)) << 8) | Math.round(lerp(a & 255, b & 255, k));

  /* Timings (seconds; distances in cells; speeds in cells per second). Override per board with cfg.zaman.{makara,...}. */
  const ZAMAN = {
    makara:      { basAra: 0.04, cekme: 0.11, cekmeYol: 0.2, kalkis: 0.16, hiz: 26, enAz: 0.62, ara: 0.17, yaklas: 0.4, tasma: 0.16, otur: 0.26, uzat: 0.1, beklentiEk: 1.2, beklentiHiz: 0.5, beklentiYaklas: 0.7, slam: 0.12 },
    makaraTurbo: { basAra: 0, cekme: 0, cekmeYol: 0, kalkis: 0.06, hiz: 34, enAz: 0.2, ara: 0.03, yaklas: 0.2, tasma: 0.1, otur: 0.14, beklentiEk: 0.45, beklentiHiz: 0.6, beklentiYaklas: 0.32, slam: 0.1 },
    dusme:       { cikis: 0.26, taban: 0.1, kat: 0.11, kolonAra: 0.04, satirAra: 0.03, ez: 0.14, otur: 0.22, uzat: 0.12, popAra: 0, popHiz: 1, popYedek: 0.24, slamKat: 0.2 },
    dusmeTurbo:  { cikis: 0.14, taban: 0.05, kat: 0.07, kolonAra: 0.012, satirAra: 0.01, otur: 0.12, popHiz: 1.5, popYedek: 0.14 },
    kazanc:      { karart: 0.16, iz: 0.28, yolAra: 0.07, etiket: 0.22, enAz: 0.5, klipHiz: 1, slamBekle: 0.12 },
    kazancTurbo: { enAz: 0.25, klipHiz: 1.6 },
  };

  // ---------------- grey-box actor (used when no sembolYap is given) ----------------
  // keyframes: [u, scaleX, scaleY, y (cells, + is down), alpha]; cosine interpolation; the pose is rebuilt every frame
  const kf = keys => u => {
    let i = 0; while (i < keys.length - 2 && u > keys[i + 1][0]) i++;
    const A = keys[i], B = keys[i + 1], t = Math.min(1, Math.max(0, (u - A[0]) / (B[0] - A[0]))), s = 0.5 - 0.5 * Math.cos(Math.PI * t);
    return { sx: lerp(A[1], B[1], s), sy: lerp(A[2], B[2], s), y: lerp(A[3], B[3], s), a: lerp(A[4], B[4], s) };
  };
  const GRI_KLIP = {
    // squash against the cell floor, one small rebound
    land: { sure: 0.3, poz: u => { const s = 0.08 * (1 - u) * (1 - u) * Math.cos(1.5 * Math.PI * u); return { sx: 1 + s * 0.6, sy: 1 - s, y: s * 0.44, a: 1 }; } },
    // anticipation (crouch) -> action (hop and stretch) -> settle
    win: { sure: 1.1, poz: kf([[0, 1, 1, 0, 1], [0.2, 1.1, 0.86, 0.06, 1], [0.42, 0.93, 1.16, -0.13, 1], [0.6, 1.02, 1.04, -0.02, 1], [0.72, 1.07, 0.92, 0.035, 1], [0.86, 0.985, 1.025, -0.008, 1], [1, 1, 1, 0, 1]]) },
    pop: { sure: 0.28, poz: kf([[0, 1, 1, 0, 1], [0.35, 1.22, 1.22, 0, 1], [1, 0.05, 0.05, 0, 0]]) },
    anticipate: { sure: 0.5, poz: u => { const s = 0.05 * Math.sin(Math.PI * u); return { sx: 1 + s, sy: 1 + s, y: 0, a: 1 }; } },
  };
  function griKutu(id, o) {
    o = o || {}; const PX = root.PIXI;
    const view = new PX.Container(), govde = new PX.Container(); view.addChild(govde);
    const spr = new PX.Sprite(S.doku.yerTutucu('gk:' + id, 128, 128, { etiket: String(id) })); spr.anchor.set(0.5); govde.addChild(spr);
    let ch = 100, gen = 0, coz = null;
    const a = { view, id, klip: null, oynanan: {} };
    const poz = p => { govde.scale.set(p.sx, p.sy); govde.y = p.y * ch; govde.alpha = p.a; };
    a.boyut = (w, h) => { ch = h; spr.scale.set(Math.min(w, h) * (o.oran || 0.88) / 128); };
    a.sifirla = () => { poz({ sx: 1, sy: 1, y: 0, a: 1 }); };
    a.dur = () => { gen++; a.klip = null; if (coz) { const c = coz; coz = null; c(); } };
    a.oyna = (klip, op) => {
      a.dur(); const K = GRI_KLIP[klip]; if (!K) return Promise.resolve();
      const g = gen, hiz = (op && op.hiz) || 1; a.klip = klip; a.oynanan[klip] = (a.oynanan[klip] || 0) + 1;
      return new Promise(res => {
        coz = res;
        const tur = () => S.tween(K.sure / hiz, (e, u) => { if (gen === g) poz(K.poz(u)); }, E.lin).then(() => {
          if (gen !== g) return; if (op && op.loop) return tur(); a.klip = null; coz = null; res(); });
        tur();
      });
    };
    a.yokEt = () => { a.dur(); view.destroy({ children: true }); };
    a.boyut(100, 100);
    return a;
  }
  // any display object as an actor (sticky badges and the like)
  const sarmala = d => ({ view: d, boyut() {}, oyna: () => Promise.resolve(), dur() {}, sifirla() {}, yokEt() { d.destroy({ children: true }); } });

  // ---------------- the board ----------------
  function olustur(cfg) {
    cfg = cfg || {}; const PX = root.PIXI;
    const cols = cfg.cols || 5;
    const rowsOf = Array.isArray(cfg.rows) ? cfg.rows.slice(0, cols) : Array(cols).fill(cfg.rows || 3);
    const maxRows = Math.max.apply(null, rowsOf), duz = rowsOf.every(r => r === maxRows);
    const yap = cfg.sembolYap || (id => griKutu(id));
    const hizK = cfg.hizala === 'ust' ? 0 : cfg.hizala === 'alt' ? 1 : 0.5;
    const karartRenk = cfg.karartRenk !== undefined ? cfg.karartRenk : 0x4b4b58;
    const maskeMod = cfg.maske || 'hareket';             // 'hareket' (only while symbols travel) | 'hep' | 'yok'
    const havuzSinir = cfg.havuz !== undefined ? cfg.havuz : 10;
    let cw, ch, gx, gy, W, H;
    const ikili = (v, d) => (Array.isArray(v) ? v : v === undefined ? [d, d] : [v, v]);
    const olcuAl = (cell, gap) => { [cw, ch] = ikili(cell, 100); [gx, gy] = ikili(gap, 0); W = cols * cw + (cols - 1) * gx; H = maxRows * ch + (maxRows - 1) * gy; };
    olcuAl(cfg.cell, cfg.gap);
    // geometry: the view's origin is the centre of the board
    const colTop = c => -H / 2 + hizK * (maxRows - rowsOf[c]) * (ch + gy);
    const cx = c => -W / 2 + c * (cw + gx) + cw / 2;
    const cy = (c, r) => colTop(c) + r * (ch + gy) + ch / 2;
    const hucreRect = (c, r) => ({ x: cx(c) - cw / 2, y: cy(c, r) - ch / 2, w: cw, h: ch });
    const anah = (c, r) => c + ',' + r;

    const view = new PX.Container(); view.label = cfg.ad || 'tahta';
    const K = {};
    for (const ad of ['alt', 'hucreler', 'iz', 'kazanan', 'yapiskan', 'etiket', 'vurgu']) { K[ad] = new PX.Container(); K[ad].label = ad; view.addChild(K[ad]); }
    const maskG = new PX.Graphics(); maskG.visible = false; view.addChild(maskG);
    let maskeAcik = false, maskeSayac = 0;
    function maskeCiz() {
      const pay = cfg.maskePay !== undefined ? cfg.maskePay : Math.min(gx, gy) / 2; maskG.clear();
      for (let c = 0; c < cols; c++) maskG.rect(cx(c) - cw / 2 - pay, colTop(c) - pay, cw + 2 * pay, rowsOf[c] * (ch + gy) - gy + 2 * pay).fill(0xffffff);
    }
    function maskeAc(on) {
      if (maskeMod === 'yok') return;
      maskeSayac = Math.max(0, maskeSayac + (on ? 1 : -1)); const ac = maskeMod === 'hep' || maskeSayac > 0;
      if (ac === maskeAcik) return; maskeAcik = ac;
      if (ac) { maskG.visible = true; K.hucreler.mask = maskG; } else { K.hucreler.mask = null; maskG.visible = false; }
    }
    maskeCiz(); if (maskeMod === 'hep') { maskeAcik = true; maskG.visible = true; K.hucreler.mask = maskG; }

    // local events: donBasladi, makaraDurdu, beklenti, donBitti, indi, patladi, dustu, kazanc
    const subs = {};
    const dinle = (ad, fn) => { (subs[ad] = subs[ad] || new Set()).add(fn); return () => subs[ad].delete(fn); };
    const yay = (ad, v) => { for (const fn of [...(subs[ad] || [])]) { try { fn(v); } catch (e) { console.error(e); } } };

    const zaman = (tur, turbo) => Object.assign({}, ZAMAN[tur], cfg.zaman && cfg.zaman[tur], turbo ? ZAMAN[tur + 'Turbo'] : null, turbo && cfg.zaman ? cfg.zaman[tur + 'Turbo'] : null);
    const turboMu = o => (o && o.turbo !== undefined ? !!o.turbo : !!api.turbo);

    // ---- cells: a wrapper container (moved, squashed, dimmed by the board) around the actor's own view (left to its clips)
    let grid = Array.from({ length: cols }, (_, c) => Array(rowsOf[c]).fill(null));
    const havuz = new Map(), tanidik = new Set();
    const sayac = { don: 0, slam: 0, beklenti: 0, dusme: 0, pop: 0, kazanc: 0, degisim: 0, yapilan: 0 };
    function al(id) {
      const p = havuz.get(id); let h = p && p.pop();
      if (!h) { const aktor = yap(id); const kap = new PX.Container(); kap.addChild(aktor.view); h = { kap, aktor, id }; sayac.yapilan++; }
      h.aktor.boyut(cw, ch); h.kap.scale.set(1); h.kap.alpha = 1; h.kap.visible = true; h.kap.tint = 0xffffff;
      h.kararti = 0; h.karartK = 0; h.kGen = (h.kGen || 0) + 1; h.cGen = (h.cGen || 0) + 1; h.c = -1; h.r = -1;
      return h;
    }
    function birak(h) {
      if (!h || h.birakildi) return;
      h.aktor.dur(); h.aktor.sifirla(); h.kGen++; h.cGen = (h.cGen || 0) + 1; if (h.kap.parent) h.kap.parent.removeChild(h.kap);
      const p = havuz.get(h.id) || havuz.set(h.id, []).get(h.id);
      if (p.length < havuzSinir) p.push(h); else { h.birakildi = true; h.aktor.yokEt(); h.kap.destroy(); }
    }
    // ---- idle life and tension (actors with clips only: an actor without klipVar, like the grey box, is left alone).
    // A symbol at rest loops its 'idle' slot from a random phase; whatever the board plays next (land, win, pop,
    // anticipate) replaces it. cfg.bosta: false turns this off (the game then calls the slots itself).
    const klipli = (h, ad) => !!(h && h.aktor.klipVar && h.aktor.klipVar(ad));
    function dinlen(h) {
      if (cfg.bosta === false || !h || h.birakildi || !h.kap.parent || !klipli(h, 'idle')) return;
      h.aktor.oyna('idle', { loop: true, faz: Math.random() });
    }
    function inisOyna(h) {
      const n = h.cGen = (h.cGen || 0) + 1, p = h.aktor.oyna('land');
      if (cfg.bosta !== false && klipli(h, 'idle')) Promise.resolve(p).then(tamam => { if (tamam !== false && h.cGen === n) dinlen(h); });
      return p;
    }
    const pozla = (h, c, r, sx, sy, dy) => { h.kap.position.set(cx(c), cy(c, r) + (dy || 0)); h.kap.scale.set(sx === undefined ? 1 : sx, sy === undefined ? 1 : sy); };
    const kayit = () => { for (let c = 0; c < cols; c++) for (let r = 0; r < rowsOf[c]; r++) { const h = grid[c][r]; if (h) { h.c = c; h.r = r; } } };
    const herHucre = fn => { for (let c = 0; c < cols; c++) for (let r = 0; r < rowsOf[c]; r++) if (grid[c][r]) fn(grid[c][r], c, r); };

    let tohum = cfg.tohum || 12345; const rnd = () => { tohum = (tohum * 16807) % 2147483647; return tohum / 2147483647; };
    const dolguId = c => { const d = cfg.dolgu; if (typeof d === 'function') return d(c, rnd); const l = d && d.length ? d : [...tanidik]; return l.length ? l[Math.floor(rnd() * l.length)] : '?'; };

    let mesgul = 0, faz = 'bos', hizli = false;
    const basla = f => { mesgul++; faz = f; };
    const bitti = () => { mesgul = Math.max(0, mesgul - 1); if (!mesgul) { faz = 'bos'; hizli = false; slamS = sinyal(); } };
    const sinyal = () => { const o = {}; o.p = new Promise(res => { o.coz = res; }); return o; };
    let slamS = sinyal();                                // resolves when slam() is called while the board is busy (re-armed at rest)
    const kat = Z => (hizli ? Z.slamKat || 0.2 : 1);

    /* koy(board): put a board on screen at once. board[c][r] = symbol id (r = 0 is the top row). */
    function koy(board) {
      if (spin) throw new Error('Sahne.Tahta.koy: a spin is running');
      kazancTemizle(true); herHucre(h => birak(h));
      grid = Array.from({ length: cols }, (_, c) => Array.from({ length: rowsOf[c] }, (_, r) => {
        const id = board[c][r]; if (id === null || id === undefined) return null;
        tanidik.add(id); const h = al(id); pozla(h, c, r); K.hucreler.addChild(h.kap); return h; }));
      kayit(); herHucre(dinlen);
    }

    // ---- dimming (wrapper tint; the actor's own colours are left alone)
    function karart(h, on, hemen) {
      const hedef = on ? 1 : 0; if (h.kararti === hedef && !hemen) return;
      const bas = h.karartK || 0, gen = h.kGen = (h.kGen || 0) + 1; h.kararti = hedef;
      const uygula = k => { h.karartK = k; h.kap.tint = lerpRenk(0xffffff, karartRenk, k); };
      if (hemen) { uygula(hedef); return; }
      S.tween(ZAMAN.kazanc.karart, e => { if (h.kGen === gen) uygula(lerp(bas, hedef, e)); }, E.out);
    }

    // =====================================================================================================
    // REEL presentation. Each reel's strip position is a pure function of game time (cells travelled down);
    // index i of the strip sits at row (i + pos). Symbols are created only while they are inside the window.
    // =====================================================================================================
    let spin = null;
    const kalkisFn = (ts, Z) => t => {
      const a = t - ts; if (a <= 0) return 0;
      if (a < Z.cekme) { const u = a / Z.cekme; return -Z.cekmeYol * (1 - (1 - u) * (1 - u)); }       // pull back (up)
      const b = a - Z.cekme; if (b < Z.kalkis) return -Z.cekmeYol + 0.5 * Z.hiz * b * b / Z.kalkis;    // accelerate
      return -Z.cekmeYol + 0.5 * Z.hiz * Z.kalkis + Z.hiz * (b - Z.kalkis);                            // cruise
    };
    function serit(sp, reel, pos, frac) {
      const c = reel.c, lo = Math.floor(-1 - pos + 1e-6) + 1, hi = Math.ceil(reel.rows - pos - 1e-6) - 1;
      for (const [i, h] of reel.hs) if (i < lo || i > hi) { reel.hs.delete(i); birak(h); }
      for (let i = lo; i <= hi; i++) if (!reel.hs.has(i)) { const h = al(reel.fixed.has(i) ? reel.fixed.get(i) : dolguId(c)); h.c = c; K.hucreler.addChild(h.kap); reel.hs.set(i, h); }
      const sy = 1 + sp.Z.uzat * frac;
      for (const [i, h] of reel.hs) { h.kap.position.set(cx(c), cy(c, i + pos)); h.kap.scale.set(1, sy); }
      reel.pos = pos;
    }
    function makaraGuncelle(sp) {
      const t = sn();
      for (const reel of sp.reels) {
        if (reel.faz === 'durdu') continue;
        const pos = reel.f(t), v = Math.max(0, (pos - reel.f(t - 0.016)) / 0.016);
        if (reel.faz === 'kalkis' && t >= reel.tc) reel.faz = 'don';
        serit(sp, reel, pos, Math.min(1, v / sp.Z.hiz));
      }
    }
    /* donBaslat({ turbo }) -> { durdur(board, { beklenti, sira }), slam() }: the reels start and keep spinning until
       durdur() gives them the result (use this while the round request is on its way). */
    function donBaslat(o) {
      o = o || {};
      if (spin) throw new Error('Sahne.Tahta: a spin is already running');
      kazancTemizle(true); basla('donuyor'); sayac.don++;
      const turbo = turboMu(o), Z = zaman('makara', turbo), t0 = sn();
      maskeAc(true);
      const sp = spin = { Z, turbo, t0, reels: [], slammed: false, planli: false, hedef: null, karartilan: new Set(), gergin: new Set() };
      sp.slamP = new Promise(res => { sp.slamRes = res; });
      for (let c = 0; c < cols; c++) {
        const hs = new Map(); grid[c].forEach((h, r) => { if (h) { hs.set(r, h); K.hucreler.addChild(h.kap); } });
        const ts = t0 + c * Z.basAra;
        sp.reels.push({ c, rows: rowsOf[c], hs, fixed: new Map(), P: null, faz: 'kalkis', pos: 0, tc: ts + Z.cekme + Z.kalkis, f: kalkisFn(ts, Z), vurgu: null });
        grid[c] = Array(rowsOf[c]).fill(null);
      }
      sp.job = S.every(() => makaraGuncelle(sp), { ambient: false });
      S.sfx('spin_start', { turbo }); yay('donBasladi', { turbo });
      makaraGuncelle(sp);
      return { durdur: (board, oo) => durdur(sp, board, Object.assign({}, o, oo)), slam };
    }
    /* The approach: from the reel's current position and speed to (target + overshoot) exactly at time ti, then settle
       back. The exponent n matches the reel's speed at the start, so there is no jump in velocity. */
    function yaklas(sp, reel, ids, ti, p) {
      const Z = sp.Z, ts = sn(), ps = reel.f(ts), v = Math.max(0, (ps - reel.f(ts - 0.01)) / 0.01), ov = Z.tasma, otur = Z.otur, yeni = reel.P === null;
      if (yeni) {
        reel.P = Math.ceil(ps + reel.rows + 0.06);                                       // the result enters from above, never swapped in view
        ids.forEach((id, r) => reel.fixed.set(r - reel.P, id));
        for (const [i, id] of reel.fixed) { const h = reel.hs.get(i); if (h && h.id !== id) { reel.hs.delete(i); birak(h); } }
      }
      const Pp = reel.P, D = Pp - ps, Tr = Math.max(0.001, ti - ts), n = Math.min(3, Math.max(1, v * Tr / Math.max(0.01, D + ov)));
      reel.ti = ti; reel.faz = 'yaklas'; reel.slam = !!p.slam; reel.sessiz = !!p.sessiz;
      reel.f = t => {
        if (t < ti) { const u = Math.max(0, (t - ts) / Tr); return ps + (D + ov) * (1 - Math.pow(1 - u, n)); }
        const u = Math.min(1, (t - ti) / otur); return Pp + ov * (1 - u) * (1 - u) * Math.cos(1.5 * Math.PI * u);      // overshoot -> small rebound -> rest
      };
      if (!yeni) { if (reel.uyan) reel.uyan(); return; }
      reel.bitis = (async () => {
        for (;;) { const d = reel.ti - sn(); if (d <= 1e-6) break; await Promise.race([S.wait(d), new Promise(res => { reel.uyan = res; })]); }
        carp(sp, reel);
        await S.wait(otur);
        reel.faz = 'durdu';
      })();
    }
    function carp(sp, reel) {                       // the reel hits its stop: sound, 'land' on every symbol of the result
      reel.faz = 'otur'; serit(sp, reel, reel.f(sn()), 0);
      if (!reel.sessiz) S.sfx('reel_stop', { reel: reel.c, slam: reel.slam, turbo: sp.turbo });
      for (let r = 0; r < reel.rows; r++) { const h = reel.hs.get(r - reel.P); if (h) inisOyna(h); }
      if (reel.vurgu) { reel.vurgu.kaldir(); reel.vurgu = null; S.sfx('anticipation_end', { reel: reel.c }); yay('beklenti', { c: reel.c, acik: false }); }
      yay('makaraDurdu', { c: reel.c, ids: sp.hedef[reel.c].slice(), slam: reel.slam });
    }
    function beklentiAc(sp, p, bek, plan) {
      const reel = sp.reels[p.c], Z = sp.Z, tA = sn(), pA = reel.f(tA), v0 = Z.hiz, v1 = Z.hiz * Z.beklentiHiz, ramp = Math.min(0.3, Z.beklentiEk * 0.4);
      reel.f = t => { const a = Math.max(0, t - tA); return a < ramp ? pA + v0 * a + (v1 - v0) * a * a / (2 * ramp) : pA + (v0 + v1) / 2 * ramp + v1 * (a - ramp); };   // slows down
      reel.vurgu = vurgula({ makara: p.c }, { tur: 'beklenti' });
      // darken what has already stopped, except the symbols the caller wants kept bright (the ones the tension is about)
      for (const q of plan) if (q.k < p.k) { const r2 = sp.reels[q.c]; for (let r = 0; r < r2.rows; r++) { const h = r2.hs.get(r - r2.P); if (!h) continue; if (!(bek.tut && bek.tut(h.id, q.c, r))) { karart(h, true); sp.karartilan.add(h); }
        else if (klipli(h, 'anticipate') && !sp.gergin.has(h)) { h.cGen = (h.cGen || 0) + 1; h.aktor.oyna('anticipate', { loop: true }); sp.gergin.add(h); } } }
      sayac.beklenti++; S.sfx('anticipation', { reel: p.c }); yay('beklenti', { c: p.c, acik: true });
    }
    async function durdur(sp, board, o) {
      if (sp.planli) throw new Error('Sahne.Tahta: durdur was already called for this spin');
      sp.planli = true; sp.hedef = board; faz = 'duruyor'; board.forEach(col => col.forEach(id => tanidik.add(id)));
      const Z = sp.Z, sira = o.sira || Array.from({ length: cols }, (_, i) => i), bek = o.beklenti || cfg.beklenti || null;
      // The plan is made from the caller's board, but the anticipation rule only ever sees the reels that stop earlier,
      // which is exactly what is on screen when that reel's tension begins.
      const plan = [], gorunen = Array(cols).fill(null); let ti = 0;
      sira.forEach((c, k) => {
        const reel = sp.reels[c];
        const ant = !!bek && (bek.makaralar ? bek.makaralar.includes(c) : !!(bek.kosul && bek.kosul(gorunen.map(x => (x ? x.slice() : null)), c)));
        const T = ant ? Z.beklentiYaklas : Z.yaklas, enErken = Math.max(sn(), reel.tc) + T + 0.01;
        ti = k === 0 ? Math.max(sp.t0 + Z.enAz, enErken) : Math.max(ti + Z.ara + (ant ? Z.beklentiEk : 0), enErken);
        plan.push({ c, k, ant, T, ti }); gorunen[c] = board[c];
      });
      sp.plan = plan;
      const bekle = async t => { const d = t - sn(); if (d > 0 && !sp.slammed) await Promise.race([S.wait(d), sp.slamP]); };
      for (const p of plan) {
        if (p.ant) { if (p.k > 0) await bekle(plan[p.k - 1].ti); if (sp.slammed) break; beklentiAc(sp, p, bek, plan); }
        await bekle(p.ti - p.T); if (sp.slammed) break;
        yaklas(sp, sp.reels[p.c], board[p.c], p.ti, p);
      }
      if (sp.slammed) {                             // slam: every reel that has not landed stops together, now
        const tS = sn() + Z.slam; let ilk = true; sayac.slam++;
        for (const reel of sp.reels) {
          if (reel.vurgu) { reel.vurgu.kaldir(); reel.vurgu = null; S.sfx('anticipation_end', { reel: reel.c, slam: true }); yay('beklenti', { c: reel.c, acik: false }); }
          if (reel.P === null || (reel.faz === 'yaklas' && reel.ti > tS)) { yaklas(sp, reel, board[reel.c], tS, { slam: true, sessiz: !ilk }); ilk = false; }
        }
      }
      await Promise.all(sp.reels.map(r => r.bitis));
      sp.job();
      for (const reel of sp.reels) {
        serit(sp, reel, reel.P, 0);
        for (let r = 0; r < reel.rows; r++) { const h = reel.hs.get(r - reel.P); reel.hs.delete(r - reel.P); grid[reel.c][r] = h; pozla(h, reel.c, r); }
        for (const h of reel.hs.values()) birak(h); reel.hs.clear();
      }
      kayit(); for (const h of sp.karartilan) karart(h, false);
      for (const h of sp.gergin) { if (klipli(h, 'idle') && cfg.bosta !== false) dinlen(h); else h.aktor.dur(); }      // the tension ends with the spin
      maskeAc(false); spin = null; bitti();
      yay('donBitti', { tahta: tahtaAl(), slam: sp.slammed });
      return { slam: sp.slammed };
    }
    /* don(board, { turbo, beklenti: { kosul(gorunen, c), tut(id, c, r), makaralar }, sira }) -> Promise: a whole spin */
    const don = (board, o) => donBaslat(o).durdur(board);
    /* slam(): finish now. Reels: everything still moving stops together. Drops: the rest of the fall runs at 5x. */
    function slam() {
      if (spin && !spin.slammed) { spin.slammed = true; spin.slamRes(); }
      else if (mesgul && !spin) { if (!hizli) sayac.slam++; hizli = true; slamS.coz(); }
    }

    // =====================================================================================================
    // DROP presentation
    // =====================================================================================================
    async function dus(h, c, r0, r1, gecikme, Z, inis) {
      h.c = c; pozla(h, c, r0);
      if (gecikme > 0) { if (r0 < 0) h.kap.visible = false; await S.wait(gecikme * kat(Z)); h.kap.visible = true; }
      const d = r1 - r0, T = (Z.taban + Z.kat * Math.sqrt(Math.max(0.2, d))) * kat(Z);
      await S.tween(T, (e, u) => pozla(h, c, r0 + d * u * u, 1 - Z.uzat * 0.35 * u, 1 + Z.uzat * u), E.lin);           // gravity: stretches as it speeds up
      if (!inis) return;
      inis(h); inisOyna(h);
      const ez = Z.ez * Math.min(1, 0.45 + d / 4);
      await S.tween(Z.otur * kat(Z), (e, u) => { const s = ez * (1 - u) * (1 - u) * Math.cos(1.5 * Math.PI * u), sy = 1 - s; pozla(h, c, r1, 1 + s * 0.6, sy, (1 - sy) * ch / 2); }, E.lin);   // squash on the cell floor
      pozla(h, c, r1);
    }
    /* doldur(board, { turbo }): survivors fall into the holes (bottom first, column by column), new symbols come in from
       above. board is the full board after the fall; the new ids are read from the top of each column. */
    async function doldur(board, o) {
      const Z = zaman('dusme', turboMu(o)); basla('dusuyor'); sayac.dusme++; maskeAc(true);
      const isler = [], yeni = [];
      for (let c = 0; c < cols; c++) {
        const rows = rowsOf[c], kalan = []; for (let r = 0; r < rows; r++) if (grid[c][r]) kalan.push({ h: grid[c][r], r });
        const k = rows - kalan.length, col = Array(rows).fill(null); let sira = 0, indi = false;
        const inis = h => { if (!indi) { indi = true; S.sfx('drop_land', { reel: c }); } yay('indi', { c, id: h.id }); };
        for (let j = kalan.length - 1; j >= 0; j--) {                    // survivors, the lowest first
          let { h, r } = kalan[j]; const r1 = k + j;
          if (h.id !== board[c][r1]) { console.warn('Sahne.Tahta.doldur: board mismatch at ' + c + ',' + r1 + ' (' + h.id + ' -> ' + board[c][r1] + ')'); birak(h); h = al(board[c][r1]); K.hucreler.addChild(h.kap); }
          col[r1] = h;
          if (r1 !== r) isler.push(dus(h, c, r, r1, c * Z.kolonAra + sira++ * Z.satirAra, Z, inis)); else pozla(h, c, r1);
        }
        for (let j = k - 1; j >= 0; j--) {                               // new symbols, stacked above the top edge
          tanidik.add(board[c][j]); const h = al(board[c][j]); K.hucreler.addChild(h.kap); col[j] = h;
          isler.push(dus(h, c, j - k - 0.3, j, c * Z.kolonAra + sira++ * Z.satirAra, Z, inis));
        }
        yeni.push(col);
      }
      grid = yeni; kayit();
      await Promise.all(isler);
      maskeAc(false); bitti(); yay('dustu', { tahta: tahtaAl() });
    }
    /* dusur(board, { turbo }): a whole new board: the old symbols fall out of the bottom, the new ones fall in */
    async function dusur(board, o) {
      const Z = zaman('dusme', turboMu(o)); kazancTemizle(true); basla('dusuyor'); maskeAc(true);
      const cikis = [];
      herHucre((h, c, r) => {
        const rows = rowsOf[c], d = rows - r + 0.2;
        cikis.push((async () => {
          const g = c * Z.kolonAra + (rows - 1 - r) * Z.satirAra; if (g > 0) await S.wait(g * kat(Z));
          await S.tween(Z.cikis * Math.sqrt(d / (rows + 0.2)) * kat(Z), (e, u) => pozla(h, c, r + d * u * u, 1, 1 + Z.uzat * u), E.lin);
          birak(h);
        })());
      });
      grid = Array.from({ length: cols }, (_, c) => Array(rowsOf[c]).fill(null));
      if (cikis.length) { S.sfx('drop_out', {}); await Promise.all(cikis); }
      await doldur(board, o);
      maskeAc(false); bitti();
    }
    /* patlat(cells, { parca }): the cells play 'pop' and leave the board. parca({ c, r, id, x, y, global, aktor, tahta })
       is the particle hook (x, y in the board's own coordinates). An actor without a 'pop' clip gets a plain shrink. */
    async function patlat(hucreler, o) {
      o = o || {}; const Z = zaman('dusme', turboMu(o)), parca = o.parca || cfg.parca; basla('patliyor');
      izTemizle(); herHucre(h => karart(h, false));
      S.sfx('pop', { n: hucreler.length });
      await Promise.all(hucreler.map(([c, r], i) => (async () => {
        const h = grid[c][r]; if (!h) return;
        grid[c][r] = null; const ki = kz.kazananlar.indexOf(h); if (ki >= 0) kz.kazananlar.splice(ki, 1);
        if (Z.popAra > 0 && i) await S.wait(i * Z.popAra * kat(Z));
        const m = { x: cx(c), y: cy(c, r) };
        if (parca) { try { parca({ c, r, id: h.id, x: m.x, y: m.y, global: view.toGlobal(m), aktor: h.aktor, tahta: api }); } catch (e) { console.error(e); } }
        yay('patladi', { c, r, id: h.id });
        const t0 = S.saat.game; await h.aktor.oyna('pop', { hiz: Z.popHiz / kat(Z) });
        if (S.saat.game - t0 < 30) await S.tween(Z.popYedek * kat(Z), (e, u) => { const s = u < 0.35 ? 1 + 0.2 * (u / 0.35) : 1.2 * (1 - (u - 0.35) / 0.65); h.kap.scale.set(Math.max(0.001, s)); h.kap.alpha = u < 0.5 ? 1 : 2 * (1 - u); }, E.lin);
        birak(h); sayac.pop++;
      })()));
      bitti();
    }
    /* zincir([{ kazanan: [[c, r], ...], tahta: boardAfter, tur, etiket, renk }, ...], { adimBasi, adimSonu, parca, turbo, kazancSure })
       A tumble chain: for every step show the win, pop the winners, let the board fall. Hooks may return promises. */
    async function zincir(adimlar, o) {
      o = o || {}; basla('zincir');                      // busy for the whole chain, so one slam() carries through every step
      try {
        for (let i = 0; i < adimlar.length; i++) {
          const a = adimlar[i];
          if (o.adimBasi) await o.adimBasi(a, i);
          if (a.kazanan && a.kazanan.length) {
            if (a.sunum !== false) await kazanc({ hucreler: a.kazanan, tur: a.tur || 'kume', etiket: a.etiket, renk: a.renk }, { sure: o.kazancSure, turbo: o.turbo });
            await patlat(a.kazanan, o);
          }
          if (a.tahta) await doldur(a.tahta, o);
          if (o.adimSonu) await o.adimSonu(a, i);
        }
      } finally { bitti(); }
    }
    /* oynat(board, opts): the board's own way of bringing a new board in (cfg.mod) */
    const oynat = (board, o) => (cfg.mod === 'dusme' ? dusur(board, o) : don(board, o));

    // =====================================================================================================
    // WIN presentation
    // =====================================================================================================
    const kz = { kazananlar: [], izler: [], etiketler: [] };
    const renkAl = s => (s.renk !== undefined ? s.renk : cfg.izRenk !== undefined ? cfg.izRenk : 0xffd24a);
    const KOYU = 0x1a1208;
    const cerceve = (g, rc, renk, pay) => {
      const rad = Math.min(cw, ch) * 0.14, a = [rc.x + pay, rc.y + pay, rc.w - 2 * pay, rc.h - 2 * pay, rad];
      g.roundRect(...a).stroke({ width: 8, color: KOYU, alpha: 0.85 }); g.roundRect(...a).stroke({ width: 4, color: renk });
    };
    // line: a painted ribbon through the cell centres, drawn on from the first cell to the last
    function izHat(s) {
      const pts = s.hucreler.map(([c, r]) => ({ x: cx(c), y: cy(c, r) })), seg = []; let top = 0;
      for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); seg.push(d); top += d; }
      const g = new PX.Graphics(), w = s.kalinlik || Math.max(6, Math.min(cw, ch) * 0.1), renk = renkAl(s);
      const ciz = k => {
        g.clear(); if (pts.length < 2 || k <= 0.001) return;
        const yol = () => { g.moveTo(pts[0].x, pts[0].y); let kalan = top * k; for (let i = 1; i < pts.length && kalan > 0; i++) { const t = Math.min(1, kalan / seg[i - 1]); g.lineTo(lerp(pts[i - 1].x, pts[i].x, t), lerp(pts[i - 1].y, pts[i].y, t)); kalan -= seg[i - 1]; } };
        yol(); g.stroke({ width: w + 6, color: KOYU, alpha: 0.85, cap: 'round', join: 'round' });
        yol(); g.stroke({ width: w, color: renk, cap: 'round', join: 'round' });
        yol(); g.stroke({ width: Math.max(1.5, w * 0.28), color: 0xffffff, alpha: 0.5, cap: 'round', join: 'round' });
      };
      ciz(0);
      return { view: g, oyna: () => S.tween(ZAMAN.kazanc.iz, e => ciz(e), E.out) };
    }
    // ways: reel by reel, a frame around each winning cell
    function izYol(s) {
      const kap = new PX.Container(), renk = renkAl(s), reels = [...new Set(s.hucreler.map(x => x[0]))].sort((a, b) => a - b);
      const gs = reels.map(c => { const g = new PX.Graphics(); for (const [c2, r] of s.hucreler) if (c2 === c) cerceve(g, hucreRect(c, r), renk, 3); g.alpha = 0; kap.addChild(g); return g; });
      return { view: kap, oyna: () => S.seq.kademeli(gs, ZAMAN.kazanc.yolAra, g => S.tween(0.14, e => { g.alpha = e; })) };
    }
    // cluster: the outer outline of the group (inner holes too)
    function izKume(s) {
      const g = new PX.Graphics(), renk = renkAl(s);
      if (!duz) { for (const [c, r] of s.hucreler) cerceve(g, hucreRect(c, r), renk, 3); }
      else {
        const set = new Set(s.hucreler.map(([c, r]) => anah(c, r))), varMi = (c, r) => set.has(anah(c, r)), kenar = new Map();
        const ekle = (a, b) => { const k = a[0] + ',' + a[1]; (kenar.get(k) || kenar.set(k, []).get(k)).push(b); };
        for (const [c, r] of s.hucreler) {                               // clockwise edges on the grid corners
          if (!varMi(c, r - 1)) ekle([c, r], [c + 1, r]); if (!varMi(c + 1, r)) ekle([c + 1, r], [c + 1, r + 1]);
          if (!varMi(c, r + 1)) ekle([c + 1, r + 1], [c, r + 1]); if (!varMi(c - 1, r)) ekle([c, r + 1], [c, r]);
        }
        const X = c => -W / 2 - gx / 2 + c * (cw + gx), Y = r => -H / 2 - gy / 2 + r * (ch + gy), rad = Math.min(cw, ch) * 0.16, loops = [];
        while (kenar.size) {
          let p = kenar.keys().next().value.split(',').map(Number); const loop = [];
          for (;;) { const k = p[0] + ',' + p[1], l = kenar.get(k); if (!l) break; const q = l.pop(); if (!l.length) kenar.delete(k); loop.push(p); p = q; }
          const sade = loop.filter((q, i) => { const a = loop[(i + loop.length - 1) % loop.length], b = loop[(i + 1) % loop.length]; return (q[0] - a[0]) * (b[1] - q[1]) !== (q[1] - a[1]) * (b[0] - q[0]); });
          if (sade.length >= 4) loops.push(sade.map(q => ({ x: X(q[0]), y: Y(q[1]) })));
        }
        const yol = L => { const n = L.length, orta = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }), m0 = orta(L[n - 1], L[0]); g.moveTo(m0.x, m0.y);
          for (let i = 0; i < n; i++) { const m = orta(L[i], L[(i + 1) % n]); g.arcTo(L[i].x, L[i].y, m.x, m.y, rad); g.lineTo(m.x, m.y); } g.closePath(); };
        for (const L of loops) { yol(L); g.fill({ color: renk, alpha: 0.12 }); yol(L); g.stroke({ width: 9, color: KOYU, alpha: 0.85, join: 'round' }); yol(L); g.stroke({ width: 5, color: renk, join: 'round' }); }
        g.halkalar = loops.length;
      }
      g.alpha = 0;
      return { view: g, oyna: () => S.tween(0.2, e => { g.alpha = e; }) };
    }
    // runs: a band over every run of 2+ winning cells in a row or in a column; a lone cell gets a frame
    function izDizi(s) {
      const g = new PX.Graphics(), renk = renkAl(s), set = new Set(s.hucreler.map(([c, r]) => anah(c, r))), varMi = (c, r) => set.has(anah(c, r)), kapli = new Set(), bantlar = [];
      for (const [c, r] of s.hucreler) {
        if (!varMi(c - 1, r)) { let n = 1; while (varMi(c + n, r)) n++; if (n >= 2) { bantlar.push([c, r, c + n - 1, r]); for (let i = 0; i < n; i++) kapli.add(anah(c + i, r)); } }
        if (!varMi(c, r - 1)) { let n = 1; while (varMi(c, r + n)) n++; if (n >= 2) { bantlar.push([c, r, c, r + n - 1]); for (let i = 0; i < n; i++) kapli.add(anah(c, r + i)); } }
      }
      for (const [c0, r0, c1, r1] of bantlar) {
        const a = hucreRect(c0, r0), b = hucreRect(c1, r1), pay = 4, rc = [a.x + pay, a.y + pay, b.x + b.w - a.x - 2 * pay, b.y + b.h - a.y - 2 * pay, Math.min(cw, ch) * 0.3];
        g.roundRect(...rc).fill({ color: renk, alpha: 0.14 }); g.roundRect(...rc).stroke({ width: 9, color: KOYU, alpha: 0.85 }); g.roundRect(...rc).stroke({ width: 5, color: renk });
      }
      for (const [c, r] of s.hucreler) if (!kapli.has(anah(c, r))) cerceve(g, hucreRect(c, r), renk, 3);
      g.bantlar = bantlar.length; g.alpha = 0;
      return { view: g, oyna: () => S.tween(0.2, e => { g.alpha = e; }) };
    }
    const IZ = { hat: izHat, yol: izYol, kume: izKume, dizi: izDizi };
    function izYap(s) {
      const f = s.izYap || cfg.izYap;                        // hook: (spec, board) -> { view, oyna() } | display object | null | undefined (= default)
      if (f) { const r = f(s, api); if (r !== undefined) return r ? (r.view ? r : { view: r }) : null; }
      return IZ[s.tur] ? IZ[s.tur](s) : null;
    }
    /* etiket(c, r, text, { kalici, dy }) -> { view, kaldir() }: a value label over a cell. cfg.etiketYap(text, ctx) supplies
       the display object (painted numerals); the default is plain text for the grey-box stage. */
    function etiket(c, r, metin, o) {
      o = o || {};
      const d = (cfg.etiketYap || ((m, ctx) => { const t = new PX.Text({ text: m, style: { fontFamily: 'Arial, sans-serif', fontWeight: 'bold', fontSize: Math.round(ctx.ch * 0.26), fill: 0xffffff, stroke: { color: 0x111111, width: 5 } } }); t.anchor.set(0.5); return t; }))(String(metin), { c, r, cw, ch, tahta: api });
      const kap = new PX.Container(); kap.addChild(d); kap.position.set(cx(c), cy(c, r) + (o.dy !== undefined ? o.dy : ch * 0.3)); K.etiket.addChild(kap);
      const e = { view: kap, c, r, kaldir() { const i = kz.etiketler.indexOf(e); if (i >= 0) kz.etiketler.splice(i, 1); if (!kap.destroyed) kap.destroy({ children: true }); } };
      if (!o.kalici) kz.etiketler.push(e);
      e.bitti = S.tween(ZAMAN.kazanc.etiket, k => { if (kap.destroyed) return; kap.scale.set(0.5 + 0.5 * k); kap.alpha = Math.min(1, k * 2.5); }, E.back);
      return e;
    }
    /* kazanc(spec | [spec, ...], { klip, sure, turbo }) -> Promise (resolves when the win clips and trails have finished;
       slam() ends the wait at once, the picture stays)
       spec: { hucreler: [[c, r], ...], tur: 'hat' | 'yol' | 'kume' | 'dizi', renk, etiket: text | { metin, c, r }, izYap }
       Everything stays on screen until kazancTemizle() (a new spin or fall clears it too). */
    async function kazanc(spec, o) {
      o = o || {}; const liste = [].concat(spec), Z = zaman('kazanc', turboMu(o));
      kazancTemizle(true); basla('kazanc'); sayac.kazanc++;
      const set = new Set(); liste.forEach(s => s.hucreler.forEach(([c, r]) => set.add(anah(c, r))));
      const isler = [];
      herHucre((h, c, r) => { if (set.has(anah(c, r))) { kz.kazananlar.push(h); K.kazanan.addChild(h.kap); } else karart(h, true); });
      for (const s of liste) {
        const iz = izYap(s); if (iz) { K.iz.addChild(iz.view); kz.izler.push(iz); if (iz.oyna) isler.push(iz.oyna()); }
        if (s.etiket !== undefined && s.etiket !== null) { const e = typeof s.etiket === 'object' ? s.etiket : { metin: s.etiket }, [c, r] = e.c !== undefined ? [e.c, e.r] : s.hucreler[Math.floor((s.hucreler.length - 1) / 2)]; isler.push(etiket(c, r, e.metin).bitti); }
      }
      S.sfx('win', { n: set.size, tur: liste[0].tur || null }); yay('kazanc', { hucreler: [...set] });
      const ks = o.klipSecenek || { hiz: Z.klipHiz };
      for (const h of kz.kazananlar) { const y = yapiskan.get(anah(h.c, h.r)); isler.push((y ? y.aktor : h.aktor).oyna(o.klip || 'win', ks)); }
      const t0 = sn(), tam = Promise.all(isler).then(() => { const kalan = (o.sure !== undefined ? o.sure : Z.enAz) - (sn() - t0); return kalan > 0 ? S.wait(kalan) : null; });
      if (hizli) await S.wait(Z.slamBekle); else await Promise.race([tam, slamS.p]);
      bitti();
    }
    function izTemizle() {
      for (const iz of kz.izler) if (!iz.view.destroyed) iz.view.destroy({ children: true });
      kz.izler = []; for (const e of kz.etiketler.slice()) e.kaldir(); kz.etiketler = [];
    }
    /* kazancTemizle(hemen): winners go back to their layer and rest pose, the dimming lifts, trails and labels go */
    function kazancTemizle(hemen) {
      for (const h of kz.kazananlar) { if (h.kap.parent === K.kazanan) K.hucreler.addChild(h.kap); h.aktor.dur(); h.aktor.sifirla(); h.cGen = (h.cGen || 0) + 1; dinlen(h); const y = yapiskan.get(anah(h.c, h.r)); if (y) { y.aktor.dur(); y.aktor.sifirla(); } }
      kz.kazananlar = []; herHucre(h => karart(h, false, hemen)); izTemizle();
    }

    // ---- highlights: a whole reel or cells. cfg.vurguYap(rects, target, opts) may supply { view, guncelle(seconds) }.
    const vurgular = new Set();
    function vurgula(hedef, o) {
      o = o || {}; const rects = [], renk = o.renk !== undefined ? o.renk : cfg.vurguRenk !== undefined ? cfg.vurguRenk : 0xffd98a;
      if (hedef.makara !== undefined) { const c = hedef.makara; rects.push({ x: cx(c) - cw / 2, y: colTop(c), w: cw, h: rowsOf[c] * (ch + gy) - gy, c }); }
      for (const [c, r] of (hedef.hucreler || (hedef.hucre ? [hedef.hucre] : []))) rects.push(Object.assign(hucreRect(c, r), { c, r }));
      let obj = (o.yap || cfg.vurguYap) ? (o.yap || cfg.vurguYap)(rects, hedef, o) : null;
      if (!obj) { const g = new PX.Graphics(); for (const rc of rects) { const a = [rc.x - 2, rc.y - 2, rc.w + 4, rc.h + 4, Math.min(cw, ch) * 0.12]; g.roundRect(...a).fill({ color: renk, alpha: 0.1 }); g.roundRect(...a).stroke({ width: 9, color: KOYU, alpha: 0.8 }); g.roundRect(...a).stroke({ width: 5, color: renk }); } obj = { view: g }; }
      if (!obj.view) obj = { view: obj };
      K.vurgu.addChild(obj.view);
      const durJ = S.every((dt, t) => { if (obj.guncelle) obj.guncelle(t / 1000); else obj.view.alpha = 0.8 + 0.2 * Math.sin(t / 1000 * 7); });   // ambient: never sped up
      const tut = { view: obj.view, hedef, kaldir() { if (tut.bitti) return; tut.bitti = true; durJ(); vurgular.delete(tut); if (!obj.view.destroyed) obj.view.destroy({ children: true }); } };
      vurgular.add(tut); return tut;
    }
    const vurguTemizle = () => { for (const v of [...vurgular]) v.kaldir(); };

    // ---- symbol replacement. anim({ eski, yeni, eskiKap, yeniKap, c, r, x, y, cw, ch, tahta }) -> Promise is the hook.
    const donusumVars = async k => {
      k.yeniKap.scale.set(0.001);
      await S.tween(0.14, e => { k.eskiKap.scale.set(1 + 0.15 * e); }, E.out);
      await S.tween(0.2, (e, u) => { k.eskiKap.scale.set(Math.max(0.001, 1.15 * (1 - u))); k.eskiKap.alpha = 1 - u; k.yeniKap.scale.set(0.4 + 0.6 * e); }, E.back);
    };
    async function degistir(c, r, id, o) {
      o = o || {}; const eski = grid[c][r]; tanidik.add(id); basla('degisim'); sayac.degisim++;
      const yeni = al(id); yeni.c = c; yeni.r = r; pozla(yeni, c, r); ((eski && eski.kap.parent) || K.hucreler).addChild(yeni.kap);
      grid[c][r] = yeni; const ki = eski ? kz.kazananlar.indexOf(eski) : -1; if (ki >= 0) kz.kazananlar[ki] = yeni;
      S.sfx('transform', { c, r, id });
      if (eski) { try { await (o.anim || cfg.donusum || donusumVars)({ eski: eski.aktor, yeni: yeni.aktor, eskiKap: eski.kap, yeniKap: yeni.kap, c, r, x: cx(c), y: cy(c, r), cw, ch, tahta: api }); } catch (e) { console.error(e); } birak(eski); }
      pozla(yeni, c, r); yeni.kap.alpha = 1; bitti();
      return yeni.aktor;
    }
    /* degistirCok([{ c, r, id }, ...], { kademe, anim }) */
    const degistirCok = (liste, o) => S.seq.kademeli(liste, (o && o.kademe) || 0, x => degistir(x.c, x.r, x.id, o));

    // ---- sticky layer: stays over its cell while the reels spin or the board falls underneath
    const yapiskan = new Map();
    function yapistir(c, r, ne, o) {
      o = o || {}; yapiskanKaldir(c, r);
      const aktor = ne && ne.view ? ne : ne && typeof ne === 'object' ? sarmala(ne) : yap(ne); aktor.boyut(cw, ch);
      const kap = new PX.Container(); kap.addChild(aktor.view); kap.position.set(cx(c), cy(c, r)); K.yapiskan.addChild(kap);
      const y = { aktor, kap, c, r, id: typeof ne === 'object' ? (ne.id !== undefined ? ne.id : null) : ne, ort: !!o.ort }; yapiskan.set(anah(c, r), y);
      if (y.ort && grid[c][r]) grid[c][r].kap.visible = false;
      if (o.giris !== false) S.tween(0.22, e => { if (!kap.destroyed) kap.scale.set(0.6 + 0.4 * e); }, E.back);
      return aktor;
    }
    function yapiskanKaldir(c, r) {
      const y = yapiskan.get(anah(c, r)); if (!y) return false; yapiskan.delete(anah(c, r));
      if (y.ort && grid[c][r]) grid[c][r].kap.visible = true;
      y.aktor.dur(); y.aktor.yokEt(); if (!y.kap.destroyed) y.kap.destroy(); return true;
    }
    async function yapiskanTasi(c, r, c2, r2, o) {
      const y = yapiskan.get(anah(c, r)); if (!y) return; yapiskan.delete(anah(c, r)); yapiskanKaldir(c2, r2);
      y.c = c2; y.r = r2; yapiskan.set(anah(c2, r2), y);
      const x0 = cx(c), y0 = cy(c, r), x1 = cx(c2), y1 = cy(c2, r2);
      await S.tween((o && o.sure) || 0.3, e => y.kap.position.set(lerp(x0, x1, e), lerp(y0, y1, e)), (o && o.ease) || E.inOut);
    }
    const yapiskanTemizle = () => { for (const y of [...yapiskan.values()]) yapiskanKaldir(y.c, y.r); };

    /* boyutla({ cell, gap }): new cell size (layout change). Not while a round is moving. */
    function boyutla(o) {
      if (mesgul) throw new Error('Sahne.Tahta.boyutla: the board is busy');
      kazancTemizle(true); vurguTemizle(); olcuAl(o.cell !== undefined ? o.cell : [cw, ch], o.gap !== undefined ? o.gap : [gx, gy]); maskeCiz();
      herHucre((h, c, r) => { h.aktor.boyut(cw, ch); pozla(h, c, r); });
      for (const y of yapiskan.values()) { y.aktor.boyut(cw, ch); y.kap.position.set(cx(y.c), cy(y.c, y.r)); }
    }

    // ---- state and measurements for tests
    const tahtaAl = () => grid.map(col => col.map(h => (h ? h.id : null)));
    /* olc() -> { n, yan, yanSinir, dik }: the largest sideways distance of any live symbol from its column centre, as a
       share of the cell width (by actor origin and by drawn bounds); dik: off-centre vertically, only when at rest. */
    function olc() {
      const g0 = view.toGlobal({ x: 0, y: 0 }), g1 = view.toGlobal({ x: 1, y: 0 }), sc = Math.hypot(g1.x - g0.x, g1.y - g0.y) || 1;
      let yan = 0, yanSinir = 0, dik = 0, n = 0;
      const bak = (h, c, r) => {
        n++; const e = view.toGlobal({ x: cx(c), y: r === null ? 0 : cy(c, r) }), p = h.aktor.view.getGlobalPosition();
        yan = Math.max(yan, Math.abs(p.x - e.x) / (cw * sc));
        const b = h.kap.getBounds(); if (b.width > 0) yanSinir = Math.max(yanSinir, Math.abs(b.x + b.width / 2 - e.x) / (cw * sc));
        if (r !== null) dik = Math.max(dik, Math.abs(p.y - e.y) / (ch * sc));
      };
      if (spin) for (const reel of spin.reels) for (const h of reel.hs.values()) bak(h, reel.c, null);
      herHucre((h, c, r) => bak(h, c, mesgul ? null : r));
      return { n, yan: +yan.toFixed(4), yanSinir: +yanSinir.toFixed(4), dik: +dik.toFixed(4) };
    }
    function durum() {
      let karartilan = 0, havuzN = 0; herHucre(h => { if (h.kararti) karartilan++; }); if (spin) for (const reel of spin.reels) for (const h of reel.hs.values()) if (h.kararti) karartilan++;
      for (const p of havuz.values()) havuzN += p.length;
      return { mod: cfg.mod || 'makara', mesgul: mesgul > 0, faz, turbo: !!api.turbo, tahta: tahtaAl(),
        makara: spin ? spin.reels.map(r => ({ faz: r.faz, pos: +r.pos.toFixed(3) })) : null, sayac: Object.assign({}, sayac),
        karartilan, kazanan: kz.kazananlar.length, iz: kz.izler.length, etiket: kz.etiketler.length, yapiskan: yapiskan.size, vurgu: vurgular.size, maske: maskeAcik, havuz: havuzN };
    }
    const testCoz = S.test ? S.test.kaydet(cfg.ad || 'tahta', durum) : null;
    function yokEt() {
      if (spin) { spin.job(); spin = null; }
      kazancTemizle(true); vurguTemizle(); yapiskanTemizle(); if (testCoz) testCoz();
      herHucre(h => { h.aktor.yokEt(); }); for (const p of havuz.values()) for (const h of p) h.aktor.yokEt(); havuz.clear();
      view.destroy({ children: true });
    }

    const api = {
      view, cols, rows: rowsOf, mod: cfg.mod || 'makara', turbo: !!cfg.turbo, katman: K,
      get bounds() { return { x: -W / 2, y: -H / 2, w: W, h: H }; },
      get cell() { return { w: cw, h: ch, gx, gy }; },
      get mesgul() { return mesgul > 0; },
      cellCenter: (c, r) => ({ x: cx(c), y: cy(c, r) }),
      cellRect: hucreRect,
      cellGlobal: (c, r) => view.toGlobal({ x: cx(c), y: cy(c, r) }),
      cellIn: (c, r, kap) => kap.toLocal({ x: cx(c), y: cy(c, r) }, view),       // the cell centre in another container's coordinates
      koy, tahta: tahtaAl, aktor: (c, r) => (grid[c] && grid[c][r] ? grid[c][r].aktor : null),
      oynat, don, donBaslat, slam, dusur, patlat, doldur, zincir,
      kazanc, kazancTemizle, etiket, vurgula, vurguTemizle, karart: (c, r, on, hemen) => { const h = grid[c][r]; if (h) karart(h, on !== false, hemen); },
      degistir, degistirCok, yapistir, yapiskanKaldir, yapiskanTasi, yapiskanTemizle, yapiskanAl: (c, r) => { const y = yapiskan.get(anah(c, r)); return y ? y.aktor : null; },
      boyutla, dinle, durum, olc, yokEt,
    };
    return api;
  }

  S.Tahta = { olustur, griKutu, ZAMAN };
})(typeof window !== 'undefined' ? window : globalThis);
