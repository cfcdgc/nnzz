#!/bin/bash
# batch 1 of the final art (2 Dec 2026); CAP = whole game ceiling
export CAP=1.85
M=gpt-image-2.6-sunburst
cd "$(dirname "$0")"
g(){ node gen.mjs "$@" > "log_$1.txt" 2>&1; echo "$1 exit $?"; }
g semboller_v2 $M istem/semboller_v2.txt size=1536x1152 quality=high background=transparent refs=ref/semboller_v1.jpg &
g maskot_govde_v1 $M istem/maskot_govde_v1.txt size=1536x1536 quality=high background=transparent refs=ref/maskot.jpg &
g maskot_bas_v1 $M istem/maskot_bas_v1.txt size=1536x1152 quality=high background=transparent refs=ref/maskot.jpg &
g piramit_v2 $M istem/piramit_v2.txt size=1536x864 quality=high background=transparent &
wait
g disk_v1 $M istem/disk_v1.txt size=1536x768 quality=high background=transparent &
g arkaplan_v2 $M istem/arkaplan_v2.txt size=1536x864 quality=high &
g sahne_nesne_v1 $M istem/sahne_nesne_v1.txt size=1536x1536 quality=high background=transparent &
g fx_v1 $M istem/fx_v1.txt size=1536x640 quality=medium &
wait
g logo_v1 $M istem/logo_v1.txt size=1536x768 quality=high background=transparent &
g bonus_giris_v1 $M istem/bonus_giris_v1.txt size=1536x1024 quality=high background=transparent &
g kapak_fg_3x4 $M istem/kapak_fg_3x4.txt size=1152x1536 quality=high refs=ref/kapak.jpg &
g kapak_fg_16x9 $M istem/kapak_fg_16x9.txt size=1536x864 quality=high refs=ref/kapak.jpg &
wait
g kapak_bg_3x4 $M istem/kapak_bg_3x4.txt size=1152x1536 quality=medium &
g kapak_bg_16x9 $M istem/kapak_bg_16x9.txt size=1536x864 quality=medium &
wait
echo done
