"""Isolated test root for the Spider Queen puppet (eklem-denetim needs a game root; the stage of the game is the chef's).

  python art/tools/kukla_deneme.py      -> qa/kukla-deneme/game/{index.html, engine.js, sahne/*, assets/...}
  node <root>/studio-kit/orkestra/araclar/eklem-denetim/eklem-denetim.js qa/kukla-deneme --cikti qa/eklem

The page draws the far background, the board backdrop, the puppet at its scene place (k.boyut(800, 628) at the origin of
maskot.json) and the proscenium frame inserted between the parts with k.araya(frame, def.frameZ), exactly as layout.json says.
"""
import json, os, shutil

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
G = os.path.join(ROOT, 'game')
D = os.path.join(ROOT, 'qa', 'kukla-deneme', 'game')

PAGE = r"""<!doctype html><html><head><meta charset="utf-8"><title>AW44 queen puppet test</title>
<style>html,body{margin:0;background:#000;overflow:hidden}</style></head><body>
<script src="sahne/lib/pixi.min.js"></script><script src="sahne/saat.js"></script><script src="sahne/kukla.js"></script>
<script>
(async () => {
  const S = window.Sahne;
  const def = await (await fetch('assets/maskot.json')).json();
  const L = await (await fetch('assets/layout.json')).json();
  const dokular = {};
  for (const p of def.parts) if (p.tex) dokular[p.tex] = await PIXI.Assets.load('assets/art/' + p.tex + '.webp');
  const app = new PIXI.Application();
  await app.init({ width: 1280, height: 720, background: '#2c1e34', antialias: true, preference: 'webgl', preserveDrawingBuffer: true });
  document.body.appendChild(app.canvas); S.app = app;
  const sp = async (tex, x, y, w, h) => { const s = new PIXI.Sprite(await PIXI.Assets.load('assets/art/' + tex)); s.position.set(x, y); s.width = w; s.height = h; return s; };
  app.stage.addChild(await sp('bg/far_land.webp', 0, 0, 1280, 720));
  const b = L.backdrop; app.stage.addChild(await sp(b.tex, b.x, b.y, b.w, b.h));
  const k = S.Kukla.olustur(def, { dokular });
  app.stage.addChild(k.view); k.boyut(def.size[0], def.size[1]); k.view.position.set(def.origin[0], def.origin[1]);
  const f = L.frame, fr = await sp(f.tex, 0, 0, f.w, f.h);
  k.araya(fr, def.frameZ); fr.position.set(f.x - k.view.x, f.y - k.view.y);
  window.__k = k; window.__app = app;
  const q = new URLSearchParams(location.search).get('klip'); if (q) k.tepki(q);
})();
</script></body></html>
"""

if __name__ == '__main__':
    os.makedirs(os.path.join(D, 'sahne', 'lib'), exist_ok=True)
    for f in ('saat.js', 'kukla.js', 'cekirdek.js'):
        shutil.copy(os.path.join(G, 'sahne', f), os.path.join(D, 'sahne', f))
    shutil.copy(os.path.join(G, 'sahne', 'lib', 'pixi.min.js'), os.path.join(D, 'sahne', 'lib', 'pixi.min.js'))
    shutil.copy(os.path.join(G, 'engine.js'), os.path.join(D, 'engine.js'))
    A = os.path.join(D, 'assets')
    if os.path.exists(A):
        shutil.rmtree(A)
    shutil.copytree(os.path.join(G, 'assets', 'art', 'maskot'), os.path.join(A, 'art', 'maskot'))
    for rel in ('board/frame.webp', 'board/backdrop.webp', 'bg/far_land.webp'):
        os.makedirs(os.path.dirname(os.path.join(A, 'art', rel)), exist_ok=True)
        shutil.copy(os.path.join(G, 'assets', 'art', rel), os.path.join(A, 'art', rel))
    shutil.copy(os.path.join(G, 'assets', 'maskot.json'), os.path.join(A, 'maskot.json'))
    shutil.copy(os.path.join(ROOT, 'art', 'out', 'layout.json'), os.path.join(A, 'layout.json'))
    with open(os.path.join(D, 'index.html'), 'w', encoding='utf-8') as fh:
        fh.write(PAGE)
    print('ok', D)
