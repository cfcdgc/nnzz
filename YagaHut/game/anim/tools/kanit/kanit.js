/* QA page for the Bonelegs animation proofs (not shipped). Served by tools/kanit/kanit-al.js:
     /sahne/  -> studio-kit/kits/sahne (read only)   /anim/ -> game/anim   /assets/ -> game/assets
   window.K = { hazir, hata, frame(spec) -> PNG data URL }
   spec = { mascot: 'maskot.json', clip, t, crop: [x, y, w, h], scene: true|false, lanterns: { clip, t } | null, grid: true }
   It also shows how the scene should put the board between the hut's floor and its frame (see OKU.md "board inside the hut"). */
(async function () {
  'use strict';
  const S = window.Sahne, K = window.K = { hazir: false, hata: null };
  try {
    const J = async u => (await fetch(u, { cache: 'no-store' })).json();
    const PARCA = await J('/art/parcalar.json');
    const tex = {};
    const load = async key => { if (tex[key] !== undefined) return tex[key]; try { tex[key] = await PIXI.Assets.load('/anim/qa/doku/' + key + '.webp'); } catch (e) { tex[key] = null; } return tex[key]; };
    const defs = {};
    const def = async f => { if (!defs[f]) { defs[f] = await J('/anim/' + f); for (const p of defs[f].parts) if (typeof p.tex === 'string') await load(p.tex); } return defs[f]; };
    const IDS = ['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1', 'W', 'We', 'S', 'X'];
    for (const id of IDS) await def('semboller/' + id + '.json');
    for (const f of ['maskot.json', 'maskot-bonus.json', 'maskot-atli.json', 'fener.json', 'fener-b.json']) await def(f);
    const bg = await PIXI.Assets.load('/assets/bg/orman.jpg'), logo = await PIXI.Assets.load('/assets/logo.webp');
    // scenery parts (trunks, ferns, mounds) as three static layers around the lanterns and the hut, like art/kanit.py compose()
    for (const p of PARCA.sahne.parts) await load(p.tex);
    const sceneDef = (lo, hi) => ({ name: 'sahne' + lo, size: [1280, 720], parts: PARCA.sahne.parts.filter(p => p.z >= lo && p.z < hi && p.name !== 'crow').map(p => {
      const o = { name: p.name, x: p.x, y: p.y, size: p.size, pivot: p.pivot, z: p.z, tex: p.tex }; if (p.sx) o.sx = p.sx; return o; }), clips: { idle: { dur: 1, loop: true, tracks: {} } } });

    const app = new PIXI.Application();
    await app.init({ width: 1280, height: 720, background: '#20232b', antialias: true, autoStart: false, preference: 'webgl', preserveDrawingBuffer: true });
    document.body.appendChild(app.canvas);
    const opts = { dokular: tex, elle: true, canli: false, otomatik: false, tohum: 1 };
    const GRID = [['L5', 'H1', 'L1', 'H2', 'L4'], ['H5', 'L3', 'W', 'L2', 'H3'], ['L4', 'H4', 'L5', 'S', 'L1'], ['H2', 'L2', 'H3', 'L3', 'H1'], ['L1', 'S', 'L4', 'H5', 'H4']];
    const B = PARCA.kulube.board;                                    // x 390, y 92, cell 100: the 5 x 5 opening

    /* step a puppet through a clip with springs simulated at 120 Hz, from 0 to t */
    function run(k, clip, t, loop) { k.oyna(clip, { gecis: 0, loop: !!loop }); let u = 0; const h = 1 / 120; k.guncelle(0, 0); while (u < t - 1e-9) { const d = Math.min(h, t - u); k.guncelle(d, d); u += d; } }

    K.frame = async function (o) {
      const root = new PIXI.Container(), made = [], mk = (d, op) => { const k = S.Kukla.olustur(d, op || opts); made.push(k); return k; };
      if (o.scene) {
        const sp = new PIXI.Sprite(bg), k = Math.max(1280 / bg.width, 720 / bg.height); sp.scale.set(k); sp.anchor.set(0.5); sp.position.set(640, 360); root.addChild(sp);
        const back = mk(sceneDef(0, 5)); back.boyut(1280, 720); back.view.position.set(640, 360); run(back, 'idle', 0); root.addChild(back.view);
        PARCA.fener.yerler16x9.forEach((L, i) => {
          const f = mk(defs[i % 3 === 1 ? 'fener-b.json' : 'fener.json'], Object.assign({}, opts, { tohum: 3 + i })); f.boyut(160, 460);
          f.view.position.set(L.origin[0] + 80, L.origin[1] + 230);
          const lc = o.lanterns && (typeof o.lanterns.clip === 'function' ? o.lanterns.clip(i) : o.lanterns.clip);
          if (lc) run(f, lc, o.lanterns.t + i * 0.07, /^lit_|^idle/.test(lc)); else run(f, 'idle', 0.5 + i * 0.4, true);
          root.addChild(f.view);
        });
        const mid = mk(sceneDef(5, 30)); mid.boyut(1280, 720); mid.view.position.set(640, 360); run(mid, 'idle', 0); root.addChild(mid.view);
      }
      const m = mk(defs[o.mascot]); m.boyut(1280, 720); m.view.position.set(640, 360);
      run(m, o.clip, o.t, o.loop);
      if (o.grid !== false) {
        // the board lives INSIDE the hut: a container between the floor and the frame, carried by the floor's transform
        const fig = m.view.children[0], floor = m.parca('floor'), frame = m.parca('frame'), board = new PIXI.Container();
        const seams = new PIXI.Graphics(); for (let c = 1; c < 5; c++) seams.rect(B.x - 640 + c * B.cell - 1, B.y - 614, 2, 500).fill(0x211a2a); board.addChild(seams);
        GRID.forEach((row, r) => row.forEach((id, c) => {
          const s = mk(defs['semboller/' + id + '.json']); s.boyut(B.cell, B.cell);
          s.view.position.set(B.x - 640 + (c + 0.5) * B.cell, B.y - 614 + (r + 0.5) * B.cell); run(s, 'idle', 0.01 + (r * 5 + c) * 0.13); board.addChild(s.view); }));
        board.visible = o.board !== false;
        fig.addChildAt(board, fig.getChildIndex(frame)); floor.updateLocalTransform(); board.setFromMatrix(floor.localTransform);  // localTransform is lazy in Pixi 8: refresh it first
      }
      root.addChild(m.view);
      if (o.scene) {
        const front = mk(sceneDef(30, 99)); front.boyut(1280, 720); front.view.position.set(640, 360); run(front, 'idle', 0); root.addChild(front.view);
        const lg = new PIXI.Sprite(logo); lg.scale.set(256 / logo.width); lg.position.set(20, 14); root.addChild(lg);
      }
      const c = o.crop || [0, 0, 1280, 720], rt = PIXI.RenderTexture.create({ width: c[2], height: c[3], resolution: 1 });
      root.position.set(-c[0], -c[1]);
      app.renderer.render({ container: root, target: rt, clear: true, clearColor: o.scene ? [0, 0, 0, 1] : [0.125, 0.137, 0.17, 1] });
      const cv = app.renderer.extract.canvas(rt), url = cv.toDataURL('image/png');
      rt.destroy(true); for (const k of made) k.yokEt(); root.destroy({ children: true });
      return url;
    };
    K.hazir = true;
  } catch (e) { K.hata = String(e && e.stack || e); console.error(e); }
})();
