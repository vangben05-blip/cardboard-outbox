#!/bin/bash
# tools/render.sh             draws the whole film (no captions) into out/film.mp4, then adds captions and public/mix.wav
# tools/render.sh from FRAME  redraws the film from FRAME to the end and keeps what comes before
# tools/render.sh captions    keeps the drawn film, redoes captions and sound
# PARTS browsers run at once (software GL uses one core each). CHROME=/path/to/chrome-headless-shell is optional.
set -e
cd "$(dirname "$0")/.."; P=${PARTS:-4}; N=$(node --input-type=module -e "import {DURATION} from './src/scene.js'; console.log(Math.round(30 * DURATION))"); mkdir -p out/parts; B=${CHROME:+--browser-executable=$CHROME}
npx remotion bundle src/index.jsx --out-dir=out/bundle --log=error
run() { # run LAYER PREFIX EXT FIRST extra options
  local l=$1 f=$2 x=$3 a=$4 pids=() M; shift 4; M=$((N-a)); : > out/parts/$f.txt
  for ((i=0;i<P;i++)); do
    npx remotion render out/bundle Film out/parts/$f$i.$x --props="{\"layer\":\"$l\"}" --frames=$((a+M*i/P))-$((a+M*(i+1)/P-1)) --muted --concurrency=1 --log=error "$@" $B & pids+=($!)
    echo "file '$f$i.$x'" >> out/parts/$f.txt
  done
  for p in "${pids[@]}"; do wait "$p"; done; }
case "$1" in
  captions) ;;
  from) run film g mp4 $2; ffmpeg -v error -y -i out/film.mp4 -f concat -safe 0 -i out/parts/g.txt -filter_complex "[0:v]trim=end_frame=$2,setpts=PTS-STARTPTS[a];[a][1:v]concat=n=2:v=1[v]" -map "[v]" -c:v libx264 -crf 10 -preset veryfast -r 30 out/film-new.mp4; mv out/film-new.mp4 out/film.mp4 ;;
  *) run film f mp4 0; ffmpeg -v error -y -f concat -safe 0 -i out/parts/f.txt -c copy out/film.mp4 ;;
esac
run captions c mov 0 --codec=prores --prores-profile=4444 --pixel-format=yuva444p10le --image-format=png
ffmpeg -v error -y -i out/film.mp4 -f concat -safe 0 -i out/parts/c.txt -i public/mix.wav -filter_complex "[0:v]scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709[a];[a][1:v]overlay=format=yuv420,format=yuv420p[v]" -map "[v]" -map 2:a -c:v libx264 -crf 12 -preset veryfast -r 30 -c:a aac -b:a 192k -shortest out/master.mp4
# the posting script needs a file under 50 MB
for n in 1 2; do ffmpeg -v error -y -i out/master.mp4 -c:v libx264 -preset medium -b:v 5200k -pass $n -passlogfile out/2pass -color_primaries bt709 -color_trc bt709 -colorspace bt709 $([ $n = 1 ] && echo "-an -f null /dev/null" || echo "-c:a aac -b:a 192k -movflags +faststart out/jack-the-baboon.mp4"); done
