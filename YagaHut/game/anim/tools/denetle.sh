#!/usr/bin/env bash
# Regenerate and audit (run from anywhere):  bash game/anim/tools/denetle.sh [extra klip-denetim args]
cd "$(dirname "$0")/../../.." || exit 2
node game/anim/tools/uret.js >/dev/null || exit 2
K=../../studio-kit/kits/sahne/kanit/klip-denetim.js
node $K game/anim/semboller/*.json game/anim/maskot*.json --out game/anim/klip-denetim.txt --json game/anim/klip-denetim.json "$@" || exit 1
node $K game/anim/fener.json game/anim/fener-b.json game/anim/havan.json game/anim/atli.json --out game/anim/klip-denetim-diger.txt "$@"
