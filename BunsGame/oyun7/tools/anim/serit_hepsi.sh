#!/bin/bash
# Regenerates every strip of qa/serit with kits/sahne/kanit/klip-serit.js (real textures from qa/anim-doku; run tools/anim/doku_ayir.py first), then: python tools/anim/kontrol_sayfasi.py
cd /c/Users/cifci/Desktop/fizzlab/asteraworks/BunsGame/oyun7
KS=../../../studio-kit/kits/sahne/kanit/klip-serit.js
for s in L1 L2 L3 L4 L5 H4 H3 H2 H1 W S N; do
  node $KS game/anim/semboller/$s.json win,land qa/serit/$s.png --n 10 --cell 150 --doku qa/anim-doku --port 8641 || echo "FAIL $s"
done
node $KS game/anim/maskot.json bosta_0,spin_0,yakala_0,buyu_0,gec_1,it_1,kayip_0,kayip_b_0,bekle_0,kazanc_0,buyuk_1,bonus_0,gece_1,suite_1,altin_1,yenile_1,dokun_0,iterek_1 qa/serit/maskot.png --n 8 --cell 235 --doku qa/anim-doku --port 8641 || echo "FAIL maskot"
node $KS game/anim/maskot_top.json buyu,kulce,yapis_U,don,carp,patla,dogus,geri qa/serit/top.png --n 8 --cell 104 --doku qa/anim-doku --port 8641 || echo "FAIL top"
node $KS game/anim/maskot_tabela.json carp,bitis qa/serit/tabela.png --n 8 --cell 166 --doku qa/anim-doku --port 8641 || echo "FAIL tabela"
echo ALLDONE
