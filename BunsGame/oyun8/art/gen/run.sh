#!/bin/bash
# usage: bash run.sh name aspect [refs]
cd "$(dirname "$0")"
n=$1; a=$2; r=$3
args=("$n" openai/gpt-5.4-image-2 "prompts/$n.txt" quality=high "aspect=$a")
[ -n "$r" ] && args+=("refs=$r")
env -u OPENROUTER_API_KEY CAP=1.642 node gen.mjs "${args[@]}" > "log/$n.log" 2>&1
echo "$n exit $?" >> log/done.txt
