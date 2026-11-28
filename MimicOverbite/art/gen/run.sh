#!/bin/bash
# usage: run.sh <name> <promptfile> [key=value ...]   Refuses a call that could push total spend (K2 0.432 + art cap 1.45) past LIMIT.
cd "$(dirname "$0")"
LIMIT=1.88; EST=${EST:-0.19}
SPENT=$(node -e "const fs=require('fs');const s=fs.readFileSync('spend.jsonl','utf8').trim().split('\n').filter(Boolean).map(l=>JSON.parse(l)).reduce((a,r)=>a+(r.cost||0),0);console.log(s.toFixed(4))")
OK=$(node -e "console.log(($SPENT+$EST)<=$LIMIT?1:0)")
if [ "$OK" != "1" ]; then echo "REFUSED: spent $SPENT + est $EST > $LIMIT"; exit 3; fi
name=$1; pf=$2; shift 2
CAP=$LIMIT node gen.mjs "$name" openai/gpt-5.4-image-2 "$pf" quality=high "$@"
