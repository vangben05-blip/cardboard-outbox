#!/bin/bash
# tools/at.sh OUT SECONDS... : stills at exact times
cd "$(dirname "$0")/.."; out=$1; shift; mkdir -p "$out"; npx remotion bundle src/index.jsx --out-dir=out/bundle-at --log=error; BUNDLE=$PWD/out/bundle-at node tools/stills.mjs "$out" "$@"
