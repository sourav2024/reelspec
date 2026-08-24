#!/bin/bash
# Windowed whisper transcription that will NOT hang the machine.
#
# WHY THIS EXISTS: the obvious way to write this — fan every window out with `&`
# and `wait` — hung a 16 GB Mac. whisper-cli loads its OWN private copy of the
# model per process (they do NOT share it), measured at 1.79 GB resident for
# ggml-large-v3-turbo. Ten parallel windows (the two-pass loop) = ~17.9 GB,
# which exceeds physical RAM before ffmpeg/Chrome are even counted. macOS then
# thrashes the compressor and the UI stalls.
#
# It also bought nothing: whisper is already multi-threaded, so N copies just
# contend for the same cores. One process with -t 8 does a 20s window in ~4.1s;
# a whole 2-minute video is ~25s sequentially.
#
# RULE: cap concurrency by MEMORY, not by core count.
#   JOBS = free_RAM_GB / 2   (2 GB per process, floor 1, cap 3)
#
# usage: transcribe.sh <wav> <lang> <ml> <out-prefix> [duration_s]
set -e
WAV="$1"; LNG="${2:-en}"; ML="${3:-1}"; PREFIX="${4:-w}"
MODEL="${WHISPER_MODEL:-$HOME/.cache/whisper/ggml-large-v3-turbo.bin}"
WINDOW=28
[ -f "$MODEL" ] || { echo "no whisper model at $MODEL (set WHISPER_MODEL)"; exit 1; }

DUR="${5:-$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$WAV" | cut -d. -f1)}"

# Budget jobs from FREE memory, not from nproc.
FREE_GB=$(vm_stat | awk '/Pages free/{f=$3} /Pages inactive/{i=$3} END{gsub(/\./,"",f); gsub(/\./,"",i); print int((f+i)*4096/1073741824)}')
JOBS=$(( FREE_GB / 2 ))
[ "$JOBS" -lt 1 ] && JOBS=1
[ "$JOBS" -gt 3 ] && JOBS=3
THREADS=$(( $(sysctl -n hw.ncpu) / JOBS ))
[ "$THREADS" -lt 2 ] && THREADS=2

echo "free ${FREE_GB}GB -> ${JOBS} parallel job(s), ${THREADS} threads each"

# Throttle by counting live jobs — `wait -n` needs bash 4.3, and macOS ships
# bash 3.2, where it silently degraded to wait-for-all (serial in practice).
for (( off=0; off<DUR*1000; off+=WINDOW*1000 )); do
  while [ "$(jobs -r | wc -l)" -ge "$JOBS" ]; do sleep 0.2; done
  ( whisper-cli -m "$MODEL" -f "$WAV" -l "$LNG" -ml "$ML" -bs 5 -et 2.8 -mc 0 \
      -t "$THREADS" --offset-t "$off" --duration $((WINDOW*1000)) \
      > "${PREFIX}-${off}.log" 2>&1 ) &
done
wait
echo "done -> ${PREFIX}-*.log"
