#!/bin/bash
cd "$(dirname "$0")"
export CAP=1.85
M=gpt-image-2.6-sunburst
K2=../k2/k2-stil-karesi.png
KT=../k2/kapak-taslak-3x4.png
Q=raw/m1-quill-tam.png
node gen.mjs b2-oda-dikey $M istem/b2-oda-dikey.txt size=864x1536 quality=high format=png refs=raw/b1-oda-yatay.png &
node gen.mjs c1-kapak-bg-3x4 $M istem/c1-kapak-bg-3x4.txt size=1152x1536 quality=high format=png refs=$K2,$KT &
node gen.mjs c2-kapak-bg-16x9 $M istem/c2-kapak-bg-16x9.txt size=1536x864 quality=high format=png refs=$K2,$KT &
wait
node gen.mjs c3-kapak-fg-3x4 $M istem/c3-kapak-fg-3x4.txt size=1152x1536 quality=high format=png background=transparent refs=$KT,$Q &
node gen.mjs c4-kapak-fg-16x9 $M istem/c4-kapak-fg-16x9.txt size=1536x864 quality=high format=png background=transparent refs=$KT,$Q &
node gen.mjs l1-logo $M istem/l1-logo.txt size=1536x768 quality=high format=png background=transparent refs=$K2 &
wait
echo DONE
