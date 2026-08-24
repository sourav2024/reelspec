#!/usr/bin/env python3
"""
Music bed generator — a warm maj7 pad, pure stdlib.

usage: gen-music.py <out.wav> <duration-seconds>
  e.g. python3 scripts/gen-music.py examples/pipeline-demo/music.wav 36.80

One shared, parameterized generator on purpose: an earlier life of this file
existed as fourteen near-identical per-video copies differing only in DUR and
the filename, so a fix to the synthesis had to be made in fourteen places.

Same pad voice for every video, so a channel keeps one sonic identity across
uploads. Pure stdlib because a stock macOS python3 is externally managed with
no numpy (PEP 668) — the synthesis walks samples in a loop instead of
vectorizing. ~40s of compute for ~80s of stereo audio. Seeded RNG, so the same
duration always produces the same file.

Mixed in later at very low level with sidechain ducking against the voice (see
mix-music.sh), so it never competes with the narration.
"""
import wave, struct, math, random, sys

SR = 48000
OUT = sys.argv[1]
DUR = float(sys.argv[2])  # measured voiceover length, seconds
midi = lambda m: 440.0 * 2 ** ((m - 69) / 12)

# warm maj7-flavored loop: Cmaj7 - Am7 - Fmaj7 - G6
chords = [
    [48, 55, 59, 64],  # Cmaj7
    [45, 55, 60, 64],  # Am7
    [53, 57, 60, 64],  # Fmaj7
    [55, 59, 62, 64],  # G6
] * 6
seg = DUR / len(chords)
fade = 1.2  # crossfade between chords

N = int(SR * DUR)
L = [0.0] * N
R = [0.0] * N

# few, soft upper harmonics — this plays under speech
harm = [(1, 1.0), (2, 0.26), (3, 0.08), (4, 0.03)]
rng = random.Random(7)

for ci, ch in enumerate(chords):
    s = ci * seg
    e = min((ci + 1) * seg + fade, DUR)
    i0, i1 = int(s * SR), int(e * SR)
    n = i1 - i0
    if n <= 0:
        continue
    a = int(fade * SR)          # attack ramp length
    r = int(fade * SR)          # release ramp length
    for note in ch:
        f = midi(note)
        vib_ph = rng.uniform(0, 6.28)
        # precompute the partials that stay under the 9kHz roll-off
        for det, side in ((1.0008, L), (0.9992, R)):
            parts = []
            for h, amp in harm:
                if f * h * det > 9000:
                    break
                parts.append((f * h * det, amp, rng.uniform(0, 6.28)))
            gain = 1.0 / len(ch)
            for k in range(n):
                t = k / SR
                # envelope: attack in, release out
                env = 1.0
                if k < a:
                    env *= k / a
                if k > n - r:
                    env *= max(0.0, (n - k) / r)
                if env == 0.0:
                    continue
                vib = 1 + 0.0015 * math.sin(2 * math.pi * 0.27 * t + vib_ph)
                w = 0.0
                for fr, amp, ph in parts:
                    w += amp * math.sin(2 * math.pi * fr * vib * t + ph)
                side[i0 + k] += w * env * gain

# global fade in/out so it never starts or ends abruptly
fi = int(2.0 * SR)
fo = int(3.0 * SR)
for k in range(min(fi, N)):
    g = k / fi
    L[k] *= g; R[k] *= g
for k in range(min(fo, N)):
    g = k / fo
    L[N - 1 - k] *= g; R[N - 1 - k] *= g

peak = max(max(abs(x) for x in L), max(abs(x) for x in R)) or 1.0
scale = 0.5 / peak

frames = bytearray()
for a_, b_ in zip(L, R):
    frames += struct.pack('<hh',
                          int(max(-1.0, min(1.0, a_ * scale)) * 32767),
                          int(max(-1.0, min(1.0, b_ * scale)) * 32767))

with wave.open(OUT, 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(bytes(frames))

print(f'wrote {OUT}  {DUR}s  {len(chords)} chords')
