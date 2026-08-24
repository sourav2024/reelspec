#!/bin/sh
# Mix a music bed under a rendered reel, ducked against the voice.
#
# usage: mix-music.sh <in-video.mp4> <music.wav> <out.mp4>
#
# One shared copy on purpose — per-video copies with baked-in filenames are how
# a mixing fix fails to reach half a series.
#
# The tuned settings, recorded so the numbers are reproducible. The first pass
# used gain=0.22 / release=340 / ratio=9 and the music was too loud: a fast
# release let the bed swell 13dB into every breath, peaking at -31.7dB in
# pauses. Measured alternatives (pause median / p90 / max, and how far the bed
# sits under speech):
#     0.22 rel340  r9    -36.8 / -33.7 / -31.7   -30.4 dB   <- too loud
#     0.16 rel700  r8    -46.7 / -40.1 / -37.1   -34.6 dB
#  >> 0.15 rel800  r10   -49.0 / -42.5 / -37.7   -36.0 dB   <- chosen
#     0.12 rel1200 r14   -54.6 / -49.2 / -42.4   -39.3 dB   <- too subtle
# Lower gain AND a slower release both matter: the release is what stops the
# swell, the gain sets the floor. Threshold 0.02 so quieter speech still
# triggers ducking. Don't retune per video.
set -e
IN_VIDEO="${1:?usage: mix-music.sh <in-video.mp4> <music.wav> <out.mp4>}"
MUSIC="${2:?usage: mix-music.sh <in-video.mp4> <music.wav> <out.mp4>}"
OUT="${3:?usage: mix-music.sh <in-video.mp4> <music.wav> <out.mp4>}"
ffmpeg -y -v error -i "$IN_VIDEO" -i "$MUSIC" \
 -filter_complex "[0:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,asplit=2[v1][vkey];\
[1:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,volume=0.15[m];\
[m][vkey]sidechaincompress=threshold=0.02:ratio=10:attack=5:release=800:makeup=1[mduck];\
[v1][mduck]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95,\
aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[aout]" \
 -map 0:v:0 -map "[aout]" -c:v copy -c:a aac -b:a 192k -movflags +faststart "$OUT"
echo "wrote $OUT"
