# Positions and sizes of the animated actors on the 1280x720 design stage, taken from the layout script (art/kanit.py layout():
# beam top 163.7, feet 174.7, beetle 176 px tall from its bbox top to the ground line, ball left edge at the beetle's hands).
#   python tools/anim/yerlesim.py  -> game/anim/yerlesim.json  (read by the scene and by tools/anim/sahnede.py)
import os, json
from ortak import ANIM
# v1.1.0 (27 Nov 2026): two-storey gantry (art/assemble.py LAND2). The beetle, the ball and the sign stand on the road deck of the
# upper storey (road surface y 124, feet 4 px into the deck at 128); the board is the lower storey (grid x 370-910, y 148-598, cell 90).
FEET = 132.0
S = 104.0 / 465                               # beetle: 108 px from antenna tip to the ground line (465 design units); room for the cheering arm
MX = 376 - 120 * S                            # the beetle's back (design unit ~120) just inside the left post
MY = FEET - 502 * S                           # ground line of the design box (502) on the feet
D = [round(56 + (s - 1) * 54 / 11, 1) for s in range(1, 13)]   # ball 56 px (x1) -> 110 px (x500)
SG = 0.4158 * 110 / 158                       # sign 110 px tall
Y = {
    'not': 'Stage 1280x720 (land). x, y = centre of the definition box (kukla view origin); olcek = stage px per design unit; '
           'boyut = k.boyut(w, h). v1.1.0 layout (two-storey gantry). Portrait: the same composition scaled (sahne-oyun.js diz).',
    'maskot': dict(tanim='maskot.json', x=round(MX + 310 * S, 1), y=round(MY + 260 * S, 1), olcek=round(S, 4), boyut=[round(620 * S, 1), round(520 * S, 1)],
                   ayak_y=FEET, kutu=[round(MX, 1), round(MY, 1), round(MX + 620 * S, 1), round(MY + 520 * S, 1)]),
    'top': dict(tanim='maskot_top.json', sol_x=round(MX + 556 * S, 1), taban_y=FEET - 1, cap_px=D, carpan=[1, 2, 3, 5, 8, 12, 20, 35, 60, 100, 250, 500],
                maskot_sinifi=[0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2],
                formul='d = cap_px[size-1]; view centre = (sol_x + d/2, taban_y - d/2); olcek = d / 280; k.boyut(300 * d / 280, 300 * d / 280)',
                cikartma=dict(boy=0.32, yaricap=0.72, aci=25, en_cok=14, not_='sticker = semboller atlas sym_<id>, child of k.parca("body"), '
                              'random point within 0.72 R of the centre, size 0.32 x d, rot +-25 deg; over 14 the oldest fades out')),
    'tabela': dict(tanim='maskot_tabela.json', x=847.0, y=round(FEET - 1 - 78.8 * SG / 0.4158, 1), olcek=round(SG, 4), boyut=[round(166.3 * SG / 0.4158, 1), round(158.0 * SG / 0.4158, 1)],
                   panel=[round(847 + d * SG / 0.4158, 1) if i % 2 == 0 else round(FEET - 1 - 78.8 * SG / 0.4158 + d * SG / 0.4158, 1) for i, d in enumerate([-61, -47.9, 62, 21.1])]),
    'cerceve': dict(grid=[370, 148, 910, 598], cell=90, road_y=124.0, fit=[314, 0, 652, 600], not_='frame design box from art/parcalar.json cerceve.design'),
    'ucus': dict(sure=0.5, ara=0.04, olcek_son=0.55, tepe_px=90, iz_sikke=4, kolay='quadIn on t, the arc is a quadratic Bezier',
                 not_='start = cell centre; end = the ball contact point (maskot_top part yapisL / yapisU / yapisR via k.nokta()); '
                      'control = (mid x, min(start y, end y) - tepe_px); contact side: start x < ball centre - 0.3 d -> L, > +0.3 d -> R, else U'),
}
if __name__ == '__main__':
    p = os.path.join(ANIM, 'yerlesim.json')
    json.dump(Y, open(p, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print(p)
