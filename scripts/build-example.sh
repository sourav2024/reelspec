#!/bin/bash
# One-shot rebuild of the pipeline-demo example, end to end.
# Run from the repo root. Needs: macOS `say`, ffmpeg, node deps installed
# (cd remotion && npm install). whisper-cli is optional (word-level onsets).
#
# NOTE: if your `say` version renders slightly different durations, the
# measured times in specs/pipeline-demo.js will drift from your audio —
# verify-synth will tell you. Re-measure with scripts/find-onset.py and
# examples/pipeline-demo/blocks.json rather than nudging numbers by eye.
set -e
cd "$(dirname "$0")/.."

echo "== 1/5 voiceover =="
scripts/make-voiceover.sh examples/pipeline-demo
# m4a rather than wav: it is committed, so a fresh clone renders out of the box
ffmpeg -y -v error -i examples/pipeline-demo/vo_norm.wav -c:a aac -b:a 160k remotion/public/pipeline-demo-audio.m4a

echo "== 2/5 verify the spec against the audio =="
node scripts/verify-synth.js pipeline-demo

echo "== 3/5 music bed =="
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 examples/pipeline-demo/vo_norm.wav)
python3 scripts/gen-music.py examples/pipeline-demo/music.wav "$DUR"

echo "== 4/5 render (needs --gl=angle for the 3D beat) =="
cd remotion
npx remotion render src/index.js pipeline-demo ../examples/pipeline-demo/render.mp4 --gl=angle --concurrency=4
cd ..

echo "== 5/5 mix + preflight =="
scripts/mix-music.sh examples/pipeline-demo/render.mp4 examples/pipeline-demo/music.wav examples/pipeline-demo/pipeline-demo-FINAL.mp4
mkdir -p remotion/out
cp examples/pipeline-demo/pipeline-demo-FINAL.mp4 remotion/out/pipeline-demo.mp4
node scripts/preflight.js pipeline-demo

echo "DONE: examples/pipeline-demo/pipeline-demo-FINAL.mp4"
