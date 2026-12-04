#!/bin/bash
# stage B wave 1 (see istem/): sprites on transparent ground, K2 as the style reference
cd "$(dirname "$0")"
REF=../k2/K2-stil-karesi.jpg
g() { CAP=1.85 node gen.mjs "$1" gpt-image-2.6-sunburst "istem/$1.txt" quality=high refs=$REF "${@:2}" || echo "FAIL $1"; }
g b1_oda aspect=16:9 &
g t1_tahta aspect=3:2 background=transparent &
g t2_isaret aspect=3:2 background=transparent &
wait
g m1_madame aspect=3:2 background=transparent &
g m2_bas aspect=2:1 background=transparent &
g p1_planset aspect=3:2 background=transparent &
wait
g r1_ruhlar aspect=3:2 background=transparent &
g r2_cerceve aspect=3:2 background=transparent &
g t3_tebesir aspect=3:2 background=transparent &
wait
g l1_logo aspect=3:2 background=transparent &
g f1_efekt aspect=3:2 background=transparent &
g b2_perde aspect=3:2 background=transparent &
wait
echo DONE
