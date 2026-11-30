#!/bin/bash
cd /c/Users/cifci/Desktop/fizzlab/asteraworks/BunsGame/oyun6
for id in L1 L2 L3 L4 L5 H4 H3 H2 H1 W S X1 X2; do
  node /c/Users/cifci/Desktop/fizzlab/studio-kit/kits/sahne/kanit/klip-serit.js game/anim/semboller/$id.json win,land qa/anim-serit/$id.png --n 10 --cell 150 --doku qa/anim-doku --port 8631 || echo "FAIL $id"
done
echo DONE
