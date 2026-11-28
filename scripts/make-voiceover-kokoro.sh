#!/bin/bash
# Build a voiceover with the KOKORO neural voice — local, free, deterministic,
# and not tied to macOS. Days 19–100 of the "Production Notes 404" series
# shipped with this voice (see README → Built with reelspec).
#
# usage:  make-voiceover-kokoro.sh <build-dir>
#   e.g.  scripts/make-voiceover-kokoro.sh examples/pipeline-demo
#
# Expects <build-dir>/vo.json — the SPOKEN script (per-segment text, speed,
# pause). Deliberately a different file from script.txt / the spec's CAPTIONS:
# captions stay technically exact, the spoken text is punctuated and paced for
# delivery. Format: scripts/tts/synth.py. Voice rationale: docs/audio.md.
#
# Produces in <build-dir>, the same contract as make-voiceover.sh:
#   vo_norm.wav   the deliverable (copy to remotion/public/<slug>-audio.wav)
#   vo16k.wav     16k mono, for whisper
#   blocks.json   per-segment start/duration — exact by construction
#   words.json    word-level onsets (needs whisper-cli; skipped if missing)
#
# One-time setup: scripts/setup-kokoro.sh  (venv + ~340MB of models in
# $KOKORO_HOME, default ~/.cache/kokoro)
set -e
DIR="${1:?usage: make-voiceover-kokoro.sh <build-dir>}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
KOKORO_HOME="${KOKORO_HOME:-$HOME/.cache/kokoro}"
PY="$KOKORO_HOME/.venv/bin/python"
[ -f "$DIR/vo.json" ] || { echo "FAIL: no vo.json in $DIR (see scripts/tts/synth.py for the format)"; exit 1; }
[ -x "$PY" ] || { echo "FAIL: no Kokoro venv at $KOKORO_HOME — run scripts/setup-kokoro.sh"; exit 1; }

echo "==> kokoro synth"
KOKORO_HOME="$KOKORO_HOME" "$PY" "$ROOT/scripts/tts/synth.py" "$DIR"

cd "$DIR"
# 24k -> 48k, then the shipping chain. No afftdn (synthetic speech has no room
# tone; denoising dulls consonants). No presence/air EQ either: +1.2dB@4k /
# +1.5dB shelf@8k was A/B'd and lost — Kokoro's native top end sounds better.
ffmpeg -y -v error -i vo_kokoro.wav \
  -af "aresample=48000,highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=11,alimiter=limit=0.95" \
  -c:a pcm_s16le -ar 48000 -ac 2 vo_norm.wav
ffmpeg -y -v error -i vo_norm.wav -ac 1 -ar 16000 vo16k.wav
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 vo_norm.wav)
echo "==> voiceover ${DUR}s"

export WHISPER_MODEL="${WHISPER_MODEL:-$HOME/.cache/whisper/ggml-large-v3-turbo.bin}"
if ! command -v whisper-cli >/dev/null || [ ! -f "$WHISPER_MODEL" ]; then
  echo "==> whisper-cli or model not found — skipping readback + word onsets."
  echo "    Segment-level timing is in blocks.json. For word-level caption sync,"
  echo "    install whisper-cli and a model (see README → Platform notes)."
  echo "DONE: $DIR/vo_norm.wav"
  exit 0
fi

echo "==> readback (verify pronunciation — READ THIS OUTPUT)"
whisper-cli -m "$WHISPER_MODEL" -f vo16k.wav -l en -ml 0 \
  -bs 5 -et 2.8 -mc 0 -t 10 2>&1 | grep -E "^\[00:" | sed 's/^\[[^]]*\] */   /'

echo "==> measuring word onsets"
rm -f w-*.log
"$ROOT/scripts/transcribe.sh" vo16k.wav en 1 w "${DUR%.*}" >/dev/null
python3 - << 'PY'
import re,json,glob
def parse(f, lo, hi):
    out=[]
    for line in open(f, errors='replace'):
        m=re.match(r'\[(\d+):(\d+):([\d.]+) --> (\d+):(\d+):([\d.]+)\]\s+(.*)',line)
        if not m: continue
        st=int(m.group(1))*3600+int(m.group(2))*60+float(m.group(3))
        w=m.group(7).strip()
        if not w or w in ('.',',','?','!',"'"): continue
        if st < lo-0.01 or st >= hi: continue
        out.append((st,w))
    return out
words=[]
for f in sorted(glob.glob('w-*.log'), key=lambda s:int(re.search(r'w-(\d+)',s).group(1))):
    o=int(re.search(r'w-(\d+)',f).group(1))/1000.0
    words += parse(f,o,o+28.0)
words.sort()
clean=[]
for st,w in words:
    if clean and clean[-1][1].lower()==w.lower() and st-clean[-1][0]<0.7: continue
    clean.append((st,w))
json.dump(clean,open('words.json','w'))
print(f'   {len(clean)} word onsets -> words.json')
PY
# whisper sometimes stamps a whole window's words at ONE time (window-alignment
# dependent, not an audio problem). Left alone it silently corrupts every
# caption anchor in that region.
WHISPER_MODEL="$WHISPER_MODEL" python3 "$ROOT/scripts/fix-word-onsets.py" .
echo "DONE: $DIR/vo_norm.wav"
