cd /c/Users/cifci/Desktop/fizzlab/asteraworks/TarantulaOverture
export CAP=1.48
M=gpt-image-2.6-sunburst
I=art/gen/istem
R=art/gen/raw
node art/gen/gen.mjs b1_semboller $M $I/b1_semboller.txt size=1536x1152 quality=high background=transparent refs=$R/ref_symsheet.jpg > art/gen/b1.log 2>&1 &
node art/gen/gen.mjs b2_cerceve $M $I/b2_cerceve.txt size=1536x1264 quality=high background=transparent refs=$R/ref_frame.png > art/gen/b2.log 2>&1 &
node art/gen/gen.mjs b3_uzak $M $I/b3_uzak.txt aspect=16:9 quality=high refs=$R/ref_k2_small.jpg > art/gen/b3.log 2>&1 &
node art/gen/gen.mjs b4_uzak_dikey $M $I/b4_uzak_dikey.txt size=864x1536 quality=high refs=$R/ref_k2_small.jpg > art/gen/b4.log 2>&1 &
node art/gen/gen.mjs b5_logo $M $I/b5_logo.txt size=1536x768 quality=high background=transparent refs=$R/ref_logo.png > art/gen/b5.log 2>&1 &
node art/gen/gen.mjs b6_dekor $M $I/b6_dekor.txt size=1536x1536 quality=high background=transparent refs=$R/ref_k2_small.jpg > art/gen/b6.log 2>&1 &
wait
cat art/gen/b?.log
