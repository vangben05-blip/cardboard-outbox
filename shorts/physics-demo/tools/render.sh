#!/bin/bash
# Renders in PARTS separate browsers (software GL uses one core per browser), then joins.
# CHROME=/path/to/chrome-headless-shell is optional.
set -e
cd "$(dirname "$0")/.."; P=${PARTS:-4}; N=240; mkdir -p out/parts; B=${CHROME:+--browser-executable=$CHROME}
npx remotion bundle src/index.jsx --out-dir=out/bundle --log=error
pids=(); : > out/parts/list.txt
for ((i=0;i<P;i++)); do
  npx remotion render out/bundle Physics out/parts/$i.mp4 --frames=$((N*i/P))-$((N*(i+1)/P-1)) --muted --concurrency=1 --log=error $B & pids+=($!)
  echo "file '$i.mp4'" >> out/parts/list.txt
done
for p in "${pids[@]}"; do wait "$p"; done
ffmpeg -v error -y -f concat -safe 0 -i out/parts/list.txt -c:v copy -movflags +faststart out/physics-demo.mp4
