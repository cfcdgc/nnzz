p='game/sahne-oyun.js'
s=open(p,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)

# ---- header
rep("""   The board is the ogre's meat rail in his mint-tiled butcher shop: six chains hang from six trolley wheels, the symbols hang
   on them. The ogre butcher stands BEHIND the rail and leans on it (K2): one kukla puppet (game/assets/maskot.json) with the
   board backing, the board and the rail frame put BETWEEN its parts (Kukla.araya): forearms and fists under the fur mantle,
   the mantle, then the rail, then his head in front, leaning over it. The brass scale (the Weigh-In gauge) stands at the
   rail's right end.""",
"""   The board is the ogre's meat rail in his mint-tiled butcher shop: six chains hang from six trolley wheels, the symbols hang
   on them. v1.1 (chef, 4 Dec): the board is big (frame >= 74 % of the height, cell >= 88 px) and the ogre butcher stands BESIDE it,
   the whole bust in view: one kukla puppet (game/assets/maskot.json) in its own container, drawn mirrored so his cleaver fist is
   on the board's side; his forearms rise out from under the shoulder fur. 16:9: ogre on the left, in front of the rail's left
   post, the board on the right. 9:16: the ogre stands behind the rail, his head and fists over its top beam. The brass scale
   (the Weigh-In gauge) hangs on the rail's right post.""")
rep("     2. SahneOyun.yerlestir()  fits the rail group into the free area the shell reports (16:9 logo top left; 9:16 logo on top)",
    "     2. SahneOyun.yerlestir()  fits the board group and the ogre into the free area the shell reports (16:9 logo top left; 9:16 on top)")
# ---- constants
rep("  const TERAZI = { pan: [1036, 166], dial: [1036, 240], hub: [1037, 257], plate: [1036, 322], hanger: [1036, 362], ibre: 56, yay: [-78, 78] };",
    "  const TERAZI = { pan: [990, 166], dial: [990, 240], hub: [991, 257], plate: [990, 322], hanger: [990, 362], ibre: 56, yay: [-78, 78] };   // on the right post")
rep("  const SOL_DIREK = [334, 168];                                                      // the rail's left post top (where the chop lands)\n  const T_ = (x, y) => [x - NECK[0], y - NECK[1]];                                   // rail-group point -> puppet definition units\n",
    "  const BLOK = { sol: RAY.x, sag: 1060 };                                            // the board group's painted width: rail frame + scale\n  const OGRE = { k: 0.9, sol: -297, sag: 335, ust: -138, alt: 300 };                 // ogre / board scale; his rest box (neck units, unmirrored)\n")
rep("  let Y = null, tahta = null, tahtaAktor = new Set(), degisimler = new Set(), ogre = null, grup = null,",
    "  let Y = null, tahta = null, tahtaAktor = new Set(), degisimler = new Set(), ogre = null, grup = null, ogreKap = null, sahneKap = null, ogreZemin = null,")
# ---- reach measured relative to the neck (the puppet's own units)
rep("const P = PX(), k = S.Kukla.olustur(tanim, { tohum: 37, elle: true }), kap = new P.Container(); k.boyut(640, 520); k.view.position.set(NECK[0], NECK[1]); kap.addChild(k.view);",
    "const P = PX(), k = S.Kukla.olustur(tanim, { tohum: 37, elle: true }), kap = new P.Container(); k.boyut(640, 520); kap.addChild(k.view);")
rep("""      const D_ = { ust: 1e9, sol: 1e9, sag: -1e9 }; k.sifirla(); { const dt = 1 / 30; for (let t = 0; t <= 6; t += dt) { k.guncelle(dt, dt); for (const n of UST) olc(k.parca(n), D_); } }
      E_.dinlen = D_.ust;""",
"""      const D_ = { ust: 1e9, sol: 1e9, sag: -1e9, g: { ust: 1e9, sol: 1e9, sag: -1e9, alt: -1e9 } }; k.sifirla();
      { const dt = 1 / 30; for (let t = 0; t <= 6; t += dt) { k.guncelle(dt, dt); for (const n of UST) olc(k.parca(n), D_); olc(k.view, D_.g, true); } }
      E_.dinlen = D_.ust; E_.dinlenKutu = D_.g;                                        // the whole figure at rest (neck units)""")
# ---- the board group and the ogre in their own containers
rep("""    grup = new P.Container(); grup.label = 'rayGrup'; S.katman.sahne.addChild(grup);
    ogre = S.Kukla.olustur(tanim, { tohum: 37 }); ogre.boyut(640, 520); ogre.on('fx', e => fx(e, ogre));
    ogre.view.position.set(NECK[0], NECK[1]); grup.addChild(ogre.view);
    const zemin = spr('board/backing', IC.w, { ax: 0, ay: 0 }); zemin.label = 'tahtaZemin'; zemin.scale.y = IC.h / zemin.texture.height;
    zemin.position.set(...T_(IC.x, IC.y)); ogre.araya(zemin, 0.5, { uzay: 'tanim' });
    tahtaKap = new P.Container(); tahtaKap.label = 'tahtaKap'; tahtaKap.position.set(...T_(TAHTA_M[0], TAHTA_M[1])); ogre.araya(tahtaKap, 1, { uzay: 'tanim' });
    const cerceve = spr('board/frame', RAY.w, { ax: 0, ay: 0 }); cerceve.label = 'ray'; cerceve.scale.y = RAY.h / cerceve.texture.height;
    cerceve.position.set(...T_(RAY.x, RAY.y)); ogre.araya(cerceve, 3.5, { uzay: 'tanim' }); SO.cerceve = cerceve;
    terazi = new P.Container(); terazi.label = 'terazi'; terazi.position.set(...T_(0, 0)); ogre.araya(terazi, 3.6, { uzay: 'tanim' });
    // cool light breathing on the rail (ambient): a soft glint slides along the beam now and then
    const isik = spr('fx/glow', 380); isik.label = 'rayIsik'; isik.blendMode = 'add'; isik.tint = 0xd8fff0; isik.alpha = 0; isik.scale.y *= 0.25;
    isik.position.set(...T_(RAY.x, RAY.y + 36)); ogre.araya(isik, 3.58, { uzay: 'tanim' });
    S.every((dt, t) => { const s = (t / 1000) % 9, u = s / 2.2; if (u > 1) { isik.alpha = 0; return; }
      isik.alpha = 0.32 * Math.sin(Math.PI * u); isik.position.x = T_(RAY.x + RAY.w * u, 0)[0]; }, { ambient: true });""",
"""    sahneKap = new P.Container(); sahneKap.label = 'sahneKap'; S.katman.sahne.addChild(sahneKap);
    grup = new P.Container(); grup.label = 'rayGrup'; sahneKap.addChild(grup);
    const zemin = spr('board/backing', IC.w, { ax: 0, ay: 0 }); zemin.label = 'tahtaZemin'; zemin.scale.y = IC.h / zemin.texture.height;
    zemin.position.set(IC.x, IC.y); grup.addChild(zemin);
    tahtaKap = new P.Container(); tahtaKap.label = 'tahtaKap'; tahtaKap.position.set(TAHTA_M[0], TAHTA_M[1]); grup.addChild(tahtaKap);
    const cerceve = spr('board/frame', RAY.w, { ax: 0, ay: 0 }); cerceve.label = 'ray'; cerceve.scale.y = RAY.h / cerceve.texture.height;
    cerceve.position.set(RAY.x, RAY.y); grup.addChild(cerceve); SO.cerceve = cerceve;
    // cool light breathing on the rail (ambient): a soft glint slides along the beam now and then
    const isik = spr('fx/glow', 380); isik.label = 'rayIsik'; isik.blendMode = 'add'; isik.tint = 0xd8fff0; isik.alpha = 0; isik.scale.y *= 0.25;
    isik.position.set(RAY.x, RAY.y + 36); grup.addChild(isik);
    S.every((dt, t) => { const s = (t / 1000) % 9, u = s / 2.2; if (u > 1) { isik.alpha = 0; return; }
      isik.alpha = 0.32 * Math.sin(Math.PI * u); isik.position.x = RAY.x + RAY.w * u; }, { ambient: true });
    terazi = new P.Container(); terazi.label = 'terazi'; grup.addChild(terazi);
    // the ogre: his own container (mirrored, scaled by the layout); the bottom of his apron fades into the dark floor
    ogreKap = new P.Container(); ogreKap.label = 'ogreKap'; sahneKap.addChild(ogreKap);
    ogre = S.Kukla.olustur(tanim, { tohum: 37 }); ogre.boyut(640, 520); ogre.on('fx', e => fx(e, ogre)); ogreKap.addChild(ogre.view);
    ogreZemin = new P.Sprite(zeminDoku(1)); ogreZemin.label = 'ogreZemin'; ogreZemin.tint = ZEMIN.renk; sahneKap.addChild(ogreZemin);""")
# floor texture: an optional full-opacity end
rep("""  function zeminDoku() {
    const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    for (let i = 0; i <= 16; i++) { const u = i / 16, e = u * u * (3 - 2 * u); gr.addColorStop(u, 'rgba(255,255,255,' + (e * ZEMIN.alfa).toFixed(3) + ')'); }""",
"""  function zeminDoku(alfa) {
    const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256), A = alfa || ZEMIN.alfa;
    for (let i = 0; i <= 16; i++) { const u = i / 16, e = u * u * (3 - 2 * u); gr.addColorStop(u, 'rgba(255,255,255,' + (e * A).toFixed(3) + ')'); }""")
# ---- the ogre looks at a point of the board (tahtaKap units)
rep("  const tahtaMerkez = () => ef(tahtaKap, 0, 0);\n",
    "  const tahtaMerkez = () => ef(tahtaKap, 0, 0);\n  const bakTahta = p => { if (!ogre || !ogre.view) return; const l = ogre.view.toLocal(tahtaKap.toGlobal(p)); ogre.bak(l.x, l.y); };\n")
rep("const p = tahta.cellCenter(b.c, Math.floor(n / 2)); ogre.bak(p.x + TAHTA_M[0] - NECK[0], p.y + TAHTA_M[1] - NECK[1]); }",
    "bakTahta(tahta.cellCenter(b.c, Math.floor(n / 2))); }")
rep("const p = tahta.cellCenter(c, col.indexOf('S')); ogre.bak(p.x + TAHTA_M[0] - NECK[0], p.y + TAHTA_M[1] - NECK[1]);",
    "bakTahta(tahta.cellCenter(c, col.indexOf('S')));")
rep("const p = tahta.cellCenter(2, Math.floor(durum.satir / 2)); ogre.bak(p.x + TAHTA_M[0] - NECK[0], p.y + TAHTA_M[1] - NECK[1]);",
    "bakTahta(tahta.cellCenter(2, Math.floor(durum.satir / 2)));")
# tap sparks where his cleaver is (the post in 16:9, the beam in 9:16)
rep("case 'tik': { const p = grupEf(...SOL_DIREK); Ef.patlat", "case 'tik': { const p = at('handR'); Ef.patlat")
# shakes move the whole scene (board and ogre)
s=s.replace("{ hedef: grup }", "{ hedef: sahneKap }")
open(p,'w',encoding='utf-8',newline='\n').write(s)
print('ok')
