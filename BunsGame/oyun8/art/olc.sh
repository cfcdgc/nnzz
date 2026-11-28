#!/bin/bash
# measures the landscape draft (no bar) with the studio's reference script -> qa/olcum_duzen.json
cd "$(dirname "$0")"
B=$(python -c "
import json;m=json.load(open('qa/olcum.json'))['land'];f=m['frame_box'];b=m['board'];print(*[int(round(v)) for v in [f[0],max(f[1],0),f[2],f[3],b[0],b[1],b[2],b[3]]])")
python ../../../../orkestra/referans/bizim-fark-olcum.py qa/layout_land_nobar.png $B 5 4 > qa/olcum_duzen.json
