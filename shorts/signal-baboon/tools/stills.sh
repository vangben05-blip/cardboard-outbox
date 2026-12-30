#!/bin/bash
# tools/stills.sh OUT SHARE [ids...] : one still per shot, SHARE (0..1) of the way through, in 3 browsers at once
set -e; cd "$(dirname "$0")/.."; out=$1; u=$2; shift 2; mkdir -p "$out"
npx remotion bundle src/index.jsx --out-dir=out/bundle --log=error
ts=$(node --input-type=module -e "import { SHOTS } from './src/scene.js'; const w = process.argv.slice(2); SHOTS.filter((s) => !w.length || w.includes(s.id)).forEach((s) => console.log((s.t + (s.end - s.t) * +process.argv[1]).toFixed(2)));" "$u" "$@")
for j in 0 1 2; do BUNDLE=$PWD/out/bundle node tools/stills.mjs "$out" $(echo "$ts" | awk "NR%3==$j") & done; wait
