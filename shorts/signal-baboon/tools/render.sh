#!/bin/bash
# tools/render.sh            draws the film in PARTS browsers (software GL uses one core each), then the captions, then joins them with public/mix.wav
# tools/render.sh captions   keeps the drawn film and only redoes the captions and the sound
# CHROME=/path/to/chrome-headless-shell is optional.
set -e
cd "$(dirname "$0")/.."; P=${PARTS:-4}; N=$(node --input-type=module -e "import {DURATION} from './src/scene.js'; console.log(Math.round(30 * DURATION))"); mkdir -p out/parts; B=${CHROME:+--browser-executable=$CHROME}
npx remotion bundle src/index.jsx --out-dir=out/bundle --log=error
run() { # run LAYER PREFIX EXT extra options
  local l=$1 f=$2 x=$3 pids=(); shift 3; : > out/parts/$f.txt
  for ((i=0;i<P;i++)); do
    npx remotion render out/bundle Film out/parts/$f$i.$x --props="{\"layer\":\"$l\"}" --frames=$((N*i/P))-$((N*(i+1)/P-1)) --muted --concurrency=1 --log=error "$@" $B & pids+=($!)
    echo "file '$f$i.$x'" >> out/parts/$f.txt
  done
  for p in "${pids[@]}"; do wait "$p"; done; }
[ "$1" = captions ] || run film f mp4
run captions c mov --codec=prores --prores-profile=4444 --pixel-format=yuva444p10le --image-format=png
ffmpeg -v error -y -f concat -safe 0 -i out/parts/f.txt -f concat -safe 0 -i out/parts/c.txt -i public/mix.wav -filter_complex "[0:v]scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709[a];[a][1:v]overlay=format=yuv420,format=yuv420p[v]" -map "[v]" -map 2:a -c:v libx264 -crf 20 -preset veryfast -r 30 -c:a aac -b:a 192k -shortest -movflags +faststart out/jack-the-baboon.mp4
