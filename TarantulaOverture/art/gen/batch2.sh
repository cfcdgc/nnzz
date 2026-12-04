cd /c/Users/cifci/Desktop/fizzlab/asteraworks/TarantulaOverture
export CAP=1.48
M=gpt-image-2.6-sunburst
I=art/gen/istem
R=art/gen/raw
node art/gen/gen.mjs m1_parcalar $M $I/m1_parcalar.txt size=1536x1536 quality=high background=transparent refs=$R/ref_queen.png,$R/ref_face.png > art/gen/m1.log 2>&1 &
node art/gen/gen.mjs n1_amblemler $M $I/n1_amblemler.txt size=1536x1536 quality=high background=transparent refs=art/k2/three-acts-ani.png > art/gen/n1.log 2>&1 &
node art/gen/gen.mjs n2_yazilar $M $I/n2_yazilar.txt size=1536x1536 quality=high background=transparent refs=$R/ref_logo.png > art/gen/n2.log 2>&1 &
wait
cat art/gen/m1.log art/gen/n1.log art/gen/n2.log
