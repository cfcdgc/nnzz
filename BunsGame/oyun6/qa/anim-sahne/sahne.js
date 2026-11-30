/* BG6 mascot proof page (QA only, not part of the game). Builds the 1280x720 layout from the real cut art (qa/anim-doku), puts the
   three mascot puppets (maskot behind the frame, maskot_on in front of it, maskot_lup on top) and the scene puppets in it, and
   renders frames with a manual clock:
     Cap.durum(state, { n, crop, lup })      -> PNG data URL: n frames of one mascot state at 1:1 (crop = [x, y, w, h])
     Cap.lup(from, to, { n, crop, ek })      -> PNG data URL: the loupe travelling from one lens state to another
     Cap.sahne([{ durum, t, lup }])          -> PNG data URL: full 1280x720 frames stacked
   Served by qa/anim-sahne/cek.js: /sahne/ = kits/sahne, /oyun/ = the game folder. */
(async () => {
  'use strict';
  const S = window.Sahne, Cap = window.Cap = { hazir: false, hata: null };
  try {
    const J = u => fetch(u, { cache: 'no-store' }).then(r => r.json());
    const DEF = { maskot: await J('/oyun/game/anim/maskot.json'), on: await J('/oyun/game/anim/maskot_on.json'), lup: await J('/oyun/game/anim/maskot_lup.json') };
    for (const n of ['lamba', 'neon', 'pervane', 'logo', 'kasa', 'yazarkasa', 'fis_mili']) DEF[n] = await J('/oyun/game/anim/sahne/' + n + '.json');
    const PJ = await J('/oyun/art/parcalar.json');
    const keys = new Set(['bg_duvar', 'bg_tezgah', 'cerceve_yatay', 'demir', 'L1', 'L2', 'L3', 'L4', 'L5', 'H1', 'H2', 'H3', 'H4', 'W', 'S']);
    for (const d of Object.values(DEF)) for (const p of d.parts) if (typeof p.tex === 'string') keys.add(p.tex);
    const tex = {}, missing = [];
    for (const k of keys) { try { tex[k] = await PIXI.Assets.load('/oyun/qa/anim-doku/' + k + '.webp'); } catch (e) { missing.push(k); } }
    Cap.eksik = missing;
    S.Kukla.dokuCoz = k => tex[k] || null;

    const app = new PIXI.Application();
    await app.init({ width: 1280, height: 720, background: '#16112a', antialias: true, autoStart: false, preference: 'webgl', preserveDrawingBuffer: true });
    document.body.appendChild(app.canvas);
    const T = PJ.tasarim, root = new PIXI.Container();
    const spr = (k, x, y, w, h, ax = 0, ay = 0) => { const s = new PIXI.Sprite(tex[k]); s.anchor.set(ax, ay); s.position.set(x, y); s.width = w; s.height = h; return s; };
    const sc = Object.fromEntries(PJ.sahne.map(p => [p.ad, p]));
    // static background
    root.addChild(spr('bg_duvar', 0, 0, 1280, sc.bg_duvar.boyut[1]));
    const layer = { arka: new PIXI.Container(), maskot: new PIXI.Container(), tezgah: new PIXI.Container(), tahta: new PIXI.Container(), on: new PIXI.Container(), lup: new PIXI.Container() };
    root.addChild(layer.arka); root.addChild(layer.maskot); root.addChild(layer.tezgah); root.addChild(layer.tahta); root.addChild(layer.on); root.addChild(layer.lup);
    layer.tezgah.addChild(spr('bg_tezgah', 0, sc.bg_tezgah.konum[1], 1280, sc.bg_tezgah.boyut[1]));
    // board: flat floor, brass bars, a fixed board, the frame on top
    const ia = T.ic_alan, g = new PIXI.Graphics(); g.rect(ia[0], ia[1], ia[2] - ia[0], ia[3] - ia[1]).fill(T.tahta_rengi); layer.tahta.addChild(g);
    for (const b of PJ.tahta.filter(p => /^demir/.test(p.ad))) layer.tahta.addChild(spr('demir', b.konum[0], b.konum[1], b.boyut[0], b.boyut[1]));
    const REG = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1'], board = '283412414225S46632W5';
    for (let c = 0; c < 5; c++) for (let r = 0; r < 4; r++) {
      const ch = board[c * 4 + r], id = ch === 'S' ? 'S' : ch === 'W' ? 'W' : REG[+ch - 1], t = tex[id]; if (!t) continue;
      const k = 104 / Math.max(t.width, t.height), s = new PIXI.Sprite(t); s.anchor.set(0.5); s.scale.set(k);
      s.position.set(T.mercek.sutun_merkez_x[c], T.mercek.satir_merkez_y[r]); layer.tahta.addChild(s);
    }
    const cf = PJ.cerceve.yatay; layer.tahta.addChild(spr('cerceve_yatay', T.cerceve_dis[0], T.cerceve_dis[1], cf.boyut[0], cf.boyut[1]));

    const mk = (name, parent) => { const k = S.Kukla.olustur(DEF[name], { elle: true, canli: false, tohum: 1 }); k.boyut(1280, 720); k.view.position.set(640, 360); parent.addChild(k.view); return k; };
    let P = null;
    function build() {
      for (const L of Object.values(layer)) for (const c of [...L.children]) if (c.label && c.label.startsWith('kukla:')) { L.removeChild(c); c.destroy({ children: true }); }
      P = { lamba: mk('lamba', layer.arka), neon: mk('neon', layer.arka), pervane: mk('pervane', layer.arka), logo: mk('logo', layer.arka),
            kasa: mk('kasa', layer.tezgah), yazarkasa: mk('yazarkasa', layer.tezgah), fis_mili: mk('fis_mili', layer.tezgah),
            maskot: mk('maskot', layer.maskot), on: mk('on', layer.on), lup: mk('lup', layer.lup) };
    }
    const all = () => Object.values(P);
    const step = (sec) => { const h = 1 / 120; let t = 0; while (t < sec - 1e-9) { const d = Math.min(h, sec - t); for (const k of all()) k.guncelle(d, d); t += d; } };
    const rt = PIXI.RenderTexture.create({ width: 1280, height: 720, resolution: 1 });
    const frame = () => { app.renderer.render({ container: root, target: rt, clear: true, clearColor: [0.086, 0.067, 0.165, 1] }); return app.renderer.extract.canvas(rt); };
    const clipDur = (k, st) => { const s = k.rig.states[st]; const c = k.rig.clips[s ? s.clip : st]; return c ? c.dur : 1; };
    function sheet(frames, cols, cw, ch, title, labels) {
      const rows = Math.ceil(frames.length / cols), cv = document.createElement('canvas'); cv.width = cols * cw + (cols - 1) * 4; cv.height = rows * (ch + 18) + 26;
      const g2 = cv.getContext('2d'); g2.fillStyle = '#0e0b18'; g2.fillRect(0, 0, cv.width, cv.height);
      g2.fillStyle = '#f2e9ff'; g2.font = 'bold 15px Consolas, monospace'; g2.fillText(title, 6, 18);
      frames.forEach((f, i) => { const x = (i % cols) * (cw + 4), y = 26 + Math.floor(i / cols) * (ch + 18);
        g2.drawImage(f, x, y + 16); g2.fillStyle = '#c8bce0'; g2.font = '12px Consolas, monospace'; g2.fillText(labels[i], x + 4, y + 12); });
      return cv;
    }
    const crop = (cv, c) => { const o = document.createElement('canvas'); o.width = c[2]; o.height = c[3]; o.getContext('2d').drawImage(cv, c[0], c[1], c[2], c[3], 0, 0, c[2], c[3]); return o; };

    // one mascot state: both mascot puppets get the same tepki at t = 0 (the scene's helper does exactly this)
    Cap.durum = (st, o = {}) => {
      build(); const n = o.n || 8, c = o.crop || [330, 0, 470, 205];
      if (o.lup) { P.lup.tepki(o.lup); step(1.0); }
      step(0.5);
      P.maskot.tepki(st); P.on.tepki(st);
      const d = clipDur(P.maskot, st), held = P.maskot.rig.states[st] && P.maskot.rig.states[st].hold;
      const frames = [], labels = []; let t = 0;
      for (let i = 0; i < n; i++) { const ti = d * i / (n - 1); step(ti - t); t = ti; frames.push(crop(frame(), c)); labels.push(st + ' ' + ti.toFixed(2) + ' s'); }
      return sheet(frames, o.cols || 4, c[2], c[3], 'maskot + maskot_on: ' + st + ' (' + d + ' s' + (held ? ', held loop' : '') + ')  1:1, crop x' + c[0] + ' y' + c[1], labels).toDataURL('image/png');
    };
    // loupe: hold `from`, then go to `to`; frames over the travel (+ settle) and optionally an additive clip at the end
    Cap.lup = (from, to, o = {}) => {
      build(); const n = o.n || 8, c = o.crop || [330, 140, 950, 480];
      P.lup.tepki(from); step(1.0);
      P.lup.tepki(to, { oncelik: 9 });
      const d = o.dur || (clipDur(P.lup, to) + 0.1), frames = [], labels = []; let t = 0;
      for (let i = 0; i < n; i++) { const ti = d * i / (n - 1); step(ti - t); t = ti; frames.push(crop(frame(), c)); labels.push(from + ' -> ' + to + ' ' + ti.toFixed(2) + ' s'); }
      return sheet(frames, o.cols || 2, c[2], c[3], 'maskot_lup: ' + from + ' -> ' + to + '  1:1, crop x' + c[0] + ' y' + c[1], labels).toDataURL('image/png');
    };
    // whole-scene frames
    Cap.sahne = (list) => {
      const frames = [], labels = [];
      for (const it of list) { build(); P.lup.tepki(it.lup || 'h21'); step(1.2); step(it.once || 0.3);
        if (it.durum) { P.maskot.tepki(it.durum); P.on.tepki(it.durum); if (it.sahne) for (const [p, s] of it.sahne) P[p].tepki(s); }
        step(it.t || 0); frames.push(frame()); labels.push((it.ad || it.durum || 'idle') + (it.t ? ' t=' + it.t + ' s' : '') + ' · loupe ' + (it.lup || 'h21')); }
      return sheet(frames, 1, 1280, 720, 'BG6 mascot in the layout (1280x720, real art)', labels).toDataURL('image/jpeg', 0.9);
    };
    Cap.durumlar = () => Object.keys(DEF.maskot.states);
    Cap.hazir = true; document.getElementById('msg').textContent = 'ready, missing textures: ' + (missing.join(', ') || 'none');
  } catch (e) { Cap.hata = String(e && e.stack || e); document.getElementById('msg').textContent = Cap.hata; }
})();
