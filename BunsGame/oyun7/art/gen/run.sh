#!/bin/bash
# usage: bash run.sh name [ref]   -> one sheet, 16:9, quality=high, hard stop at CAP (game ceiling 2.60 minus 0.20 reserve)
cd "$(dirname "$0")"
n=$1; r=$2
if [ -n "$r" ]; then
  CAP=2.40 node gen.mjs "$n" openai/gpt-5.4-image-2 "prompts/$n.txt" quality=high aspect=16:9 "refs=$r" > "../../qa/tmp/gen_$n.log" 2>&1
else
  CAP=2.40 node gen.mjs "$n" openai/gpt-5.4-image-2 "prompts/$n.txt" quality=high aspect=16:9 > "../../qa/tmp/gen_$n.log" 2>&1
fi
tail -1 "../../qa/tmp/gen_$n.log"
