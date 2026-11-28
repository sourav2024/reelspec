#!/usr/bin/env python3
"""Warp a spec's timestamps from an old voiceover to a rebuilt one.

usage: retime-spec.py <build-dir> <spec-file> [<query-time> ...]

Reads <build-dir>/words.v1.json (the OLD voice's word onsets — back it up
before rebuilding!) and <build-dir>/words.json (the new voice's), aligns the
two word streams with difflib, and builds a monotonic piecewise-linear time
map. Then rewrites, in the spec file, every bare numeric literal of the form
`key: N.NN` plus `DURATION = N.NN`, mapping old seconds to new seconds.
DURATION (and any value within 20ms of the old duration) maps to the new
audio's exact duration.

Only `key: N.NN` object values and DURATION are touched — two-decimal floats
elsewhere (opacity, scale, springs in components) are NOT, which is why this
tool takes the spec, not the component. Warp a component's stray hardcoded
time by passing it as a query arg: the mapped value is printed, edit by hand.

Every replacement is printed; review with git diff, then verify-synth.
"""
import difflib, json, re, subprocess, sys

d, spec_path = sys.argv[1], sys.argv[2]
queries = [float(q) for q in sys.argv[3:]]
norm = lambda w: re.sub(r'[^a-z0-9]', '', w.lower())

old = [(t, norm(w)) for t, w in json.load(open(f'{d}/words.v1.json')) if norm(w)]
new = [(t, norm(w)) for t, w in json.load(open(f'{d}/words.json')) if norm(w)]

# Align over the CHARACTER stream, not the word list: whisper splits long
# words inconsistently between runs ("memtable" -> "mem table" one time,
# "memtable" the next), which silently drops whole regions from a word-level
# alignment (one reel aligned only 76% that way, and the warp collapsed captions).
def stream(words):
    chars, owners = [], []
    for t, w in words:
        for ch in w:
            chars.append(ch)
            owners.append(t)
    return ''.join(chars), owners

o_str, o_own = stream(old)
n_str, n_own = stream(new)
sm = difflib.SequenceMatcher(a=o_str, b=n_str, autojunk=False)
pairs = []
for i, j, n in sm.get_matching_blocks():
    for k in range(n):
        pairs.append((o_own[i + k], n_own[j + k]))
pairs.sort()
# Enforce a non-decreasing map. Several characters share one word's onset, so
# requiring strictly increasing OLD times would throw most pairs away; dedupe
# on the old time instead (keeping the first, smallest new time) and drop only
# pairs that would move backwards.
mono = []
for ot, nt in pairs:
    if mono and nt < mono[-1][1]:
        continue          # never let the map run backwards
    if mono and ot == mono[-1][0]:
        mono[-1] = (ot, nt)  # same old onset: keep the LAST new time, so a
        continue             # region does not flatten onto one instant
    mono.append((ot, nt))
# Drop any anchor that duplicates its predecessor's NEW time for a different
# OLD time — those are what made distinct captions collapse onto one moment.
dedup = [mono[0]]
for ot, nt in mono[1:]:
    if nt == dedup[-1][1]:
        continue
    dedup.append((ot, nt))
mono = dedup
assert len(mono) > 20, f'alignment too thin: {len(mono)} pairs'
pct = len(mono) / len(old) * 100
# Coverage percent is a weak signal (a word whisper tokenizes differently in
# the two runs simply drops out). What actually breaks a warp is a long stretch
# of old time with NO anchor, since everything inside it gets interpolated
# across a single wide span — that is what once collapsed a whole reel's captions.
gaps = [(b[0] - a[0], a[0], b[0]) for a, b in zip(mono, mono[1:])]
worst = max(gaps) if gaps else (0, 0, 0)
print(f'   {len(mono)} anchors ({pct:.0f}% of old onsets), largest gap '
      f'{worst[0]:.2f}s at {worst[1]:.1f}-{worst[2]:.1f}')
assert worst[0] <= 4.0, (
    f'unanchored {worst[0]:.1f}s gap at {worst[1]:.1f}-{worst[2]:.1f}s — '
    'warp unreliable there; check the readback for a changed phrase')

dur = lambda f: float(subprocess.run(
    ['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f],
    capture_output=True, text=True).stdout.strip())
new_dur = round(dur(f'{d}/vo_norm.wav'), 2)

src = open(spec_path).read()
m = re.search(r'DURATION\s*=\s*(\d+\.\d+)', src)
assert m, 'no DURATION in spec'
old_dur = float(m.group(1))

def warp(t):
    if abs(t - old_dur) < 0.02:
        return new_dur
    if t <= mono[0][0]:
        return round(max(0.0, mono[0][1] - (mono[0][0] - t)), 2)
    if t >= mono[-1][0]:
        return round(min(new_dur, mono[-1][1] + (t - mono[-1][0])), 2)
    import bisect
    i = bisect.bisect_right([p[0] for p in mono], t)
    (o0, n0), (o1, n1) = mono[i - 1], mono[i]
    f = (t - o0) / (o1 - o0) if o1 > o0 else 0
    return round(n0 + f * (n1 - n0), 2)

for q in queries:
    print(f'   query {q:7.2f} -> {warp(q):7.2f}')

count = 0
def sub(m):
    global count
    key, val = m.group(1), float(m.group(2))
    if key in ('tempo', 'fps', 'rows', 'pace', 'speed', 'pause'):
        return m.group(0)
    w = warp(val)
    count += 1
    print(f'   {key:14s} {val:7.2f} -> {w:7.2f}')
    return f'{key}: {w:.2f}'

src = re.sub(r'\b(\w+):\s*(\d+\.\d{2})\b', sub, src)
src = re.sub(r'(DURATION\s*=\s*)\d+\.\d+', lambda m: f'{m.group(1)}{new_dur:.2f}', src)
open(spec_path, 'w').write(src)
print(f'   {count} timestamps warped, DURATION {old_dur} -> {new_dur} in {spec_path}')
