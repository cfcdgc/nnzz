p='game/sahne-oyun.js'
s=open(p,encoding='utf-8').read()
i0=s.index("  const KUTU = { ust: 0, alt: RAY.y + RAY.h + 5 }, SAG = 1110;")
i1=s.index("  function yerlestir(b) { bolge = b || bolge; diz(); }")
eski=s[i0:i1]
yeni_diz_i=eski.index("  function diz() {"); yeni_uy_i=eski.index("  function yerlesimUygula() {")
diz=eski[yeni_diz_i:yeni_uy_i]
yeni = """  const KUTU = { ust: 0, alt: RAY.y + RAY.h + 5 };                                   // the rail's sill + 5 px to the bar
""" + diz + """  /* 16:9 (karar: ajan, chef 4 Dec): the board group at the right, its sill 4 px over the bar; one scale s for the board (s = 1 is the
     88 px cell; the frame then takes 80 % of 720) and OGRE.k * s for the ogre at the left, mirrored, his fur's lower edge just under
     the bar line fading into the dark floor, his ham fist 4 px in from the edge, his cleaver fist resting on the rail's left post.
     Widths in board units: the board group 313..1060 (frame + scale), the ogre's rest box -297..335; his cleaver side overlaps the
     post by up to 48 units. s takes the smaller of height and width. On a wider screen the pair is centred. */
  const OGRE_POST = 48;
  function yerlesimUygula() {
    const f = SO.serbest, port = durum.port;
    const L = logo || (logo = (() => { const l = spr('logo/logo', 0, { ax: 0, ay: 0 }); l.label = 'logo'; S.katman.on.addChild(l); return l; })());
    const Er = ERISIM || {}, R0 = Er.dinlenKutu && Er.dinlenKutu.sol < 0 ? Er.dinlenKutu : { sol: OGRE.sol, sag: OGRE.sag, ust: -226, alt: OGRE.alt };
    const og = OGRE.k, bw = BLOK.sag - BLOK.sol;
    if (!port) {
      const genis = s => 4 + ((R0.sag - R0.sol) * og + bw - OGRE_POST) * s + 6;
      const s = Math.min((f.h - 4 - 4) / RAY.h, (f.w - 10) / ((R0.sag - R0.sol) * og + bw - OGRE_POST));
      const x0 = f.x + Math.max(0, (f.w - genis(s)) / 2);                               // the pair, centred when there is room
      const k = og * s, cx = x0 + 4 + R0.sag * k;                                          // mirrored: his +x (ham side) goes left
      grup.scale.set(s); grup.position.set(cx + (-R0.sol) * k - OGRE_POST * s - BLOK.sol * s, f.y + f.h - 4 - (RAY.y + RAY.h) * s);
      sahneKap.removeChild(ogreKap); sahneKap.addChildAt(ogreKap, sahneKap.getChildIndex(grup) + 1);
      ogreKap.scale.set(-k, k); ogreKap.position.set(cx, f.y + f.h + 14 * s - R0.alt * k);
      // the fade: from 64 px over the bar line to the screen's bottom, across his figure only
      const g = Y.gorunen, zx0 = g.x - 4, zx1 = Math.min(grup.x + (RAY.x + 40) * s, cx + (-R0.sol) * k + 20 * s), z0 = f.y + f.h - 64 * s;
      ogreZemin.visible = true; ogreZemin.position.set(zx0, z0); ogreZemin.width = zx1 - zx0; ogreZemin.height = g.y + g.h + 8 - z0;
      sahneKap.removeChild(ogreZemin); sahneKap.addChildAt(ogreZemin, sahneKap.getChildIndex(ogreKap) + 1);
      L.scale.set(Math.max(40, Math.min(f.w * 0.2, 256 * Math.max(1, f.w / 1280))) / L.texture.width); L.position.set(f.x + 16 * s, f.y + 14 * s);
      durum.k = s;
    } else {
      // 9:16: the logo on top in the middle; the board group standing on the bar; the ogre BEHIND the rail, centred on the board,
      // his shoulders behind the top beam, head and fists above it
      const lw = Math.min(f.w * 0.6, 400), lh = lw * L.texture.height / L.texture.width, gap = lh * 0.04, m = f.w * 0.03, kp = 0.86;
      const ustO = (-(R0.ust) + 26) * kp;                                                  // the ogre over the beam, in board units
      const s = Math.min(f.w * 0.97 / bw, (f.h - m - lh - gap) / (RAY.h + 5 + ustO));
      L.scale.set(lw / L.texture.width); L.position.set(f.x + f.w / 2 - lw / 2, f.y + m);
      grup.scale.set(s); grup.position.set(f.x + (f.w - bw * s) / 2 - BLOK.sol * s, f.y + f.h - KUTU.alt * s);
      sahneKap.removeChild(ogreKap); sahneKap.addChildAt(ogreKap, sahneKap.getChildIndex(grup));
      const k = kp * s; ogreKap.scale.set(-k, k); ogreKap.position.set(grup.x + TAHTA_M[0] * s, grup.y + (RAY.y + 26) * s);
      ogreZemin.visible = false;
      durum.k = s;
    }
    L.b0 = { x: L.position.x, y: L.position.y, s: L.scale.x };
  }
"""
s=s[:i0]+yeni+s[i1:]
# kutu(): the frame box, the ogre's live bounds and his rest box on screen
a="""    return { x: x0 + RAY.x * s, y: ust, w: RAY.w * s, h: alt - ust, olcek: s, hucre: hucre() * s, satir: durum.satir, grupUst: y0 + Math.min(0, (ERISIM ? ERISIM.ust : 0)) * s,
      blokUst: Math.max(f ? f.y : 0, y0 + Math.min(RAY.y, ERISIM && ERISIM.dinlen != null ? ERISIM.dinlen : RAY.y) * s),
      maskot: ogre ? (() => { const b = ogre.view.getBounds(); return { x: b.x, y: b.y, w: b.width, h: b.height }; })() : null,"""
b="""    const ic = { x: x0 + IC.x * s, y: y0 + IC.y * s, w: IC.w * s, h: IC.h * s };      // the frame's opening (the symbols' area)
    const dk = ERISIM && ERISIM.dinlenKutu, ok = ogreKap ? ogreKap.worldTransform : null, ekr = (x, y) => ({ x: Y.x + (ok.a * x + ok.c * y + ok.tx), y: Y.y + (ok.b * x + ok.d * y + ok.ty) });
    const dinlen = dk && ok ? (() => { const a = ekr(dk.sol, dk.ust), b = ekr(dk.sag, dk.alt); return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) }; })() : null;
    return { x: x0 + RAY.x * s, y: ust, w: RAY.w * s, h: alt - ust, olcek: s, hucre: hucre() * s, satir: durum.satir, acik: ic,
      maskot: ogre ? (() => { const b = ogre.view.getBounds(); return { x: b.x, y: b.y, w: b.width, h: b.height }; })() : null, maskotDinlen: dinlen,
      maskotOn: ogreKap && grup ? sahneKap.getChildIndex(ogreKap) > sahneKap.getChildIndex(grup) : null, ayna: ogreKap ? ogreKap.scale.x < 0 : null,"""
assert s.count(a)==1; s=s.replace(a,b)
open(p,'w',encoding='utf-8',newline='\n').write(s)
print('ok')
