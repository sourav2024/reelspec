#!/bin/bash
# Build a TTS voiceover from a script.txt (macOS `say`).
# For a better, cross-platform voice see make-voiceover-kokoro.sh.
#
# usage:  make-voiceover.sh <build-dir>
#   e.g.  scripts/make-voiceover.sh examples/pipeline-demo
#
# Expects <build-dir>/script.txt — one narration BLOCK per line (blank lines
# ignored). Blocks are rendered separately and concatenated with exact pauses,
# so the reel gets clean beat boundaries AND you get the measured start time of
# every block for free (blocks.json) — no speech recognition needed for
# block-level timing.
#
# Produces in <build-dir>:
#   vo_norm.wav   the deliverable (copy to remotion/public/<slug>-audio.wav)
#   vo16k.wav     16k mono, for whisper
#   blocks.json   per-block start/duration — the source of truth for beat anchors
#   words.json    word-level onsets, for caption timing (needs whisper-cli;
#                 skipped with a warning if it is not installed)
#
# Env overrides: VOICE (default Samantha), RATE (wpm, default 192),
# PAUSE (seconds between blocks, default 0.28).
#
# RULE for anything numeric that matters (phone numbers, amounts, dates):
# speak digits one at a time, comma-separated, at a SLOWER rate than prose —
# then verify them by transcribing the FINISHED mp4. See docs/playbook.md.
set -e
DIR="${1:?usage: make-voiceover.sh <build-dir>}"
VOICE="${VOICE:-Samantha}"
RATE="${RATE:-192}"
PAUSE="${PAUSE:-0.28}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$DIR"
[ -f script.txt ] || { echo "no script.txt in $DIR"; exit 1; }

# Pronunciation traps that transcribe wrong in most `say` voices (verified by
# reading the generated audio back). Warnings, not failures — your voice may
# differ, but check the readback before shipping. Full table: docs/playbook.md.
grep -qE '\bdocs\b'  script.txt && echo "WARN: 'docs' often renders as 'dock' — consider 'documentation'"
grep -q  'NoSQL'     script.txt && echo "WARN: 'NoSQL' often renders as 'NASCAL' — consider 'no-sequel'"
grep -qE '\bnginx\b' script.txt && echo "WARN: 'nginx' mangles — consider 'engine-X'"

# Prove the voice is real: `say` does NOT error on an unknown voice name — it
# silently renders with the default. Compare against the default on the SAME
# sentence (comparing sizes across different sentences gives false positives).
say -v "$VOICE" -o .probe_a.aiff "This is a voice check." 2>/dev/null || { echo "FAIL: say -v $VOICE errored"; exit 1; }
say -o .probe_b.aiff "This is a voice check."
if command -v md5 >/dev/null && [ "$(md5 -q .probe_a.aiff)" = "$(md5 -q .probe_b.aiff)" ]; then
  # Identical output means either the voice fell back to the default, or the
  # requested voice IS the default. Only hard-fail when the name registry
  # positively lacks the voice; otherwise warn (the pref key that names the
  # default is unreliable across macOS versions, and a false FAIL blocks
  # legitimate builds).
  if ! say -v '?' | grep -q "^${VOICE} "; then
    echo "FAIL: voice '$VOICE' is not installed — say fell back to the default voice."
    echo "      List real voices with: say -v '?'"
    exit 1
  fi
  echo "WARN: '$VOICE' output matches the default voice — it is probably the system default. Continuing."
fi
rm -f .probe_a.aiff .probe_b.aiff

echo "==> $VOICE @ ${RATE}wpm, ${PAUSE}s pauses"
rm -f v[0-9]*.aiff w-*.log
python3 - "$VOICE" "$RATE" "$PAUSE" << 'PY'
import subprocess, json, sys
voice, rate, pause = sys.argv[1], sys.argv[2], float(sys.argv[3])
lines=[l.strip() for l in open('script.txt') if l.strip()]
off=[]; t=0.0
for i,l in enumerate(lines):
    f=f'v{i}.aiff'
    subprocess.run(['say','-v',voice,'-r',rate,'-o',f,l],check=True)
    d=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration',
        '-of','csv=p=0',f],capture_output=True,text=True).stdout.strip())
    off.append({'i':i,'start':round(t,3),'dur':round(d,3),'text':l}); t+=d+pause
json.dump(off,open('blocks.json','w'),indent=1)
for o in off: print(f"   {o['start']:6.2f} +{o['dur']:5.2f}  {o['text'][:54]}")
print(f"   TOTAL {off[-1]['start']+off[-1]['dur']:.2f}s")

n=len(lines); parts=[]; inputs=[]
for i in range(n):
    inputs += ['-i', f'v{i}.aiff']
    parts.append(f'[{i}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=mono[a{i}]')
    if i<n-1: parts.append(f'aevalsrc=0:d={pause}:s=48000:c=mono[p{i}]')
seq=''
for i in range(n):
    seq+=f'[a{i}]'
    if i<n-1: seq+=f'[p{i}]'
parts.append(seq+f'concat=n={n*2-1}:v=0:a=1[out]')
open('vo_filter.txt','w').write(';'.join(parts))
open('vo_inputs.txt','w').write(' '.join(inputs))
PY

# inline, not -filter_complex_script: that flag was removed in ffmpeg 8
ffmpeg -y -v error $(cat vo_inputs.txt) -filter_complex "$(cat vo_filter.txt)" -map "[out]" -ac 1 -ar 48000 vo_raw.wav
# No afftdn — synthetic speech has no room tone; denoising only dulls
# consonants. (RECORDED voiceovers do want afftdn before loudnorm.)
ffmpeg -y -v error -i vo_raw.wav \
  -af "highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=11,alimiter=limit=0.95" \
  -c:a pcm_s16le -ar 48000 -ac 2 vo_norm.wav
ffmpeg -y -v error -i vo_norm.wav -ac 1 -ar 16000 vo16k.wav
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 vo_norm.wav)
echo "==> voiceover ${DUR}s"

WHISPER_MODEL="${WHISPER_MODEL:-$HOME/.cache/whisper/ggml-large-v3-turbo.bin}"
if ! command -v whisper-cli >/dev/null || [ ! -f "$WHISPER_MODEL" ]; then
  echo "==> whisper-cli or model not found — skipping readback + word onsets."
  echo "    Block-level timing is in blocks.json. For word-level caption sync,"
  echo "    install whisper-cli (brew install whisper-cpp) and download a model,"
  echo "    then re-run. Set WHISPER_MODEL to point at the model file."
  echo "DONE: $DIR/vo_norm.wav"
  exit 0
fi

echo "==> readback (verify pronunciation — READ THIS OUTPUT)"
whisper-cli -m "$WHISPER_MODEL" -f vo16k.wav -l en -ml 0 \
  -bs 5 -et 2.8 -mc 0 -t 10 2>&1 | grep -E "^\[00:" | sed 's/^\[[^]]*\] */   /'

echo "==> measuring word onsets"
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
# whisper sometimes stamps a whole window's words at ONE time — repair it.
WHISPER_MODEL="$WHISPER_MODEL" python3 "$ROOT/scripts/fix-word-onsets.py" .
echo "DONE: $DIR/vo_norm.wav"
