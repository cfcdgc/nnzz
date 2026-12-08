#!/bin/bash
cd "$(dirname "$0")"
export CAP=1.85
M=gpt-image-2.6-sunburst
K2=../k2/k2-stil-karesi.png
node gen.mjs b1-oda-yatay $M istem/b1-oda-yatay.txt size=1536x864 quality=high format=png refs=$K2 &
node gen.mjs b3-duvar $M istem/b3-duvar.txt size=1536x1152 quality=high format=png background=transparent refs=$K2 &
node gen.mjs b4-sahne-esya $M istem/b4-sahne-esya.txt size=1536x1024 quality=high format=png background=transparent refs=$K2 &
wait
node gen.mjs b5-kucuk-esya $M istem/b5-kucuk-esya.txt size=1536x1024 quality=high format=png background=transparent refs=$K2 &
node gen.mjs m1-quill-tam $M istem/m1-quill-tam.txt size=1024x1536 quality=high format=png background=transparent refs=$K2,../k2/kapak-taslak-3x4.png &
wait
echo DONE
