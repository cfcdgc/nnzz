p='tools/checks.js'; s=open(p,encoding='utf-8').read()
R=[
("""    // the ogre (rule 29, chef note 3): torso behind the rail frame (z 3.5 on the board), head on the torso, both arms behind the""",
 """    // the ogre (rule 29, chef note 3): head on the torso, both arms behind the"""),
("""    t('ogre assembly: torso behind the frame, arms behind the torso (under the fur), hands on their arms, head parts on the head, two arms, nothing loose',
      [z('torso') < 3.5, z('armR') < z('torso'),""",
 """    t('ogre assembly: arms behind the torso (under the fur), hands on their arms, head parts on the head, two arms, nothing loose',
      [z('armR') < z('torso'),"""),
("""      [true, true, true, 'torso', 'torso',""", """      [true, true, 'torso', 'torso',"""),
("""    ok('the composition (board + mascot) lies inside the free area the shell reports',""",
 """    ok('the rail frame lies inside the free area the shell reports',"""),
("""    // karar: ajan (SEF-NOTLARI, yerleşim): the ogre's head over the rail costs height; the template's 30 % is not reached, 24 % is the floor here
    ok('the board is large: it takes at least 24 % of the window (template 30 %)', (k.w * k.h) / (1280 * 720) >= 0.24, ((k.w * k.h) / (1280 * 720) * 100).toFixed(1) + ' %');""",
 """    ok('the board is large: the rail frame alone takes at least 30 % of the window', (k.w * k.h) / (1280 * 720) >= 0.30, ((k.w * k.h) / (1280 * 720) * 100).toFixed(1) + ' %');"""),
]
for a,b in R:
    assert s.count(a)==1,a[:60]; s=s.replace(a,b)
i0=s.index("    // karar: ajan (SEF-NOTLARI): the ogre's head and cap stand on the rail's top beam as one block")
i1=s.index("    ok('16:9: the frame ends above the bar")
s=s[:i0]+"""    // chef 4 Dec: the rail frame ALONE >= 74 % of the height, the cell >= 88 px; the ogre beside the board, mirrored, in front of it,
    // seen from the waist up at >= 55 % of the height (his rest figure, cleaver included, clipped to the screen), not over the opening
    ok('16:9: rail frame alone >= 74 % of the height (' + (k.h / 720 * 100).toFixed(1) + ' %)', k.h / 720 >= 0.74, k);
    ok('16:9: the cell is at least 88 px (' + k.hucre.toFixed(1) + ')', k.hucre >= 88 - 0.01, k.hucre);
    const md = k.maskotDinlen, mGor = md ? Math.min(md.y + md.h, 720) - Math.max(md.y, 0) : 0;
    ok('16:9: the ogre at rest is seen large: >= 55 % of the height (' + (mGor / 720 * 100).toFixed(1) + ' %), his box on screen', !!md && mGor / 720 >= 0.55 && md.x >= -1 && md.y >= -1, md);
    ok('16:9: the ogre stands beside the board: left of it, mirrored to face it, in front of the rail, his rest figure off the symbol opening (' + (md ? (k.acik.x - (md.x + md.w)).toFixed(1) : '-') + ' px)',
      !!md && md.x + md.w / 2 < k.x && k.ayna === true && k.maskotOn === true && md.x + md.w <= k.acik.x + 1, { md, acik: k.acik, ayna: k.ayna, on: k.maskotOn });
"""+s[i1:]
open(p,'w',encoding='utf-8',newline='\n').write(s); print('ok')
