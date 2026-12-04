#!/bin/bash
# bonus intro art (2 Dec 2026 night fix round); CAP = whole game ceiling
export CAP=1.85
M=gpt-image-2.6-sunburst
cd "$(dirname "$0")"
g(){ node gen.mjs "$@" > "log_$1.txt" 2>&1; echo "$1 exit $?"; }
g giris_fifth_v1 $M istem/giris_fifth_v1.txt size=1536x864 quality=medium refs=ref/arkaplan.jpg &
g giris_serpent_v1 $M istem/giris_serpent_v1.txt size=1536x864 quality=medium refs=ref/arkaplan.jpg &
g giris_night_v1 $M istem/giris_night_v1.txt size=1536x864 quality=medium refs=ref/arkaplan.jpg &
g giris_adlar_v1 $M istem/giris_adlar_v1.txt size=1536x1024 quality=high background=transparent refs=ref/logo.jpg &
g giris_rakam_v1 $M istem/giris_rakam_v1.txt size=1536x512 quality=high background=transparent refs=ref/logo.jpg &
wait
