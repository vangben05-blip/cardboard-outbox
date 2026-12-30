#!/bin/bash
# Renders in PARTS separate browsers (software GL uses one core per browser), then joins and adds sound.
# CHROME=/path/to/chrome-headless-shell is optional.
set -e
cd "$(dirname "$0")/.."; P=${PARTS:-4}; N=2082; mkdir -p out/parts; B=${CHROME:+--browser-executable=$CHROME}
npx remotion bundle src/index.jsx --out-dir=out/bundle --log=error
pids=(); : > out/parts/list.txt
for ((i=0;i<P;i++)); do
  npx remotion render out/bundle Film out/parts/$i.mp4 --frames=$((N*i/P))-$((N*(i+1)/P-1)) --muted --concurrency=1 --log=error $B & pids+=($!)
  echo "file '$i.mp4'" >> out/parts/list.txt
done
for p in "${pids[@]}"; do wait "$p"; done
ffmpeg -v error -y -f concat -safe 0 -i out/parts/list.txt -i public/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart out/punch-monkey.mp4
# a copy under 50 MB for the posting queue
ffmpeg -v error -y -i out/punch-monkey.mp4 -c:v libx264 -preset medium -b:v 5200k -pass 1 -passlogfile out/pass -an -f null -
ffmpeg -v error -y -i out/punch-monkey.mp4 -c:v libx264 -preset medium -b:v 5200k -maxrate 11M -bufsize 16M -pass 2 -passlogfile out/pass -pix_fmt yuv420p -c:a copy -movflags +faststart out/punch-monkey-post.mp4
