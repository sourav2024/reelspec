#!/bin/bash
# One-time setup for the Kokoro neural voice (scripts/make-voiceover-kokoro.sh).
# Creates a Python venv and downloads ~340MB of model files into $KOKORO_HOME
# (default ~/.cache/kokoro) — outside the repo, shared across checkouts.
#
# Kokoro-82M is Apache-2.0; kokoro-onnx is MIT. Runs fully offline once set up.
set -e
KOKORO_HOME="${KOKORO_HOME:-$HOME/.cache/kokoro}"
REL=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
mkdir -p "$KOKORO_HOME/models"
cd "$KOKORO_HOME"

if [ ! -x .venv/bin/python ]; then
  if command -v uv >/dev/null; then
    uv venv --python 3.12 .venv
    uv pip install --python .venv/bin/python kokoro-onnx soundfile
  else
    python3 -m venv .venv
    .venv/bin/pip install --quiet kokoro-onnx soundfile
  fi
fi

for f in kokoro-v1.0.onnx voices-v1.0.bin; do
  [ -s "models/$f" ] || curl -fL --progress-bar -o "models/$f" "$REL/$f"
done

.venv/bin/python -c "import kokoro_onnx, soundfile" && echo "OK: Kokoro ready in $KOKORO_HOME"
