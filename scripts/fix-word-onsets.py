#!/usr/bin/env python3
"""Repair collapsed word onsets in a build dir's words.json.

usage: fix-word-onsets.py <build-dir>

whisper-cli sometimes emits a whole window's words at ONE timestamp instead of
per-word onsets (one 100-reel run hit 24 words all stamped 35.72). The words are right, the
times are garbage, and anything derived from them — caption anchors, a retime
warp — is silently wrong in that region.

It is window-alignment dependent, not a property of the audio: re-running the
same span with a shifted --offset-t produces correct per-word timings. So find
each collapsed cluster, re-transcribe a padded span around it with a different
boundary, and splice the repaired onsets back in.
"""
import json, re, subprocess, sys, os
from collections import Counter

d = sys.argv[1]
path = os.path.join(d, 'words.json')
words = [tuple(w) for w in json.load(open(path))]

MODEL = os.environ.get('WHISPER_MODEL') or os.path.expanduser('~/.cache/whisper/ggml-large-v3-turbo.bin')
COLLAPSE = 4          # >N words sharing one timestamp is a failure, not speech
PAD = 3.0             # seconds of context around a bad cluster

counts = Counter(t for t, _ in words)
bad = sorted(t for t, n in counts.items() if n > COLLAPSE)
if not bad:
    print('   word onsets OK, nothing to repair')
    raise SystemExit(0)

# group adjacent bad timestamps into regions
regions, cur = [], [bad[0], bad[0]]
for t in bad[1:]:
    if t - cur[1] < 8.0:
        cur[1] = t
    else:
        regions.append(tuple(cur)); cur = [t, t]
regions.append(tuple(cur))

def transcribe(lo, dur):
    out = subprocess.run(
        ['whisper-cli', '-m', MODEL, '-f', os.path.join(d, 'vo16k.wav'),
         '-l', 'en', '-ml', '1', '-bs', '5', '-et', '2.8', '-mc', '0', '-t', '8',
         '--offset-t', str(int(lo * 1000)), '--duration', str(int(dur * 1000))],
        capture_output=True, text=True).stdout
    got = []
    for line in out.splitlines():
        m = re.match(r'\[(\d+):(\d+):([\d.]+) --> [^\]]+\]\s+(.*)', line)
        if not m:
            continue
        st = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))
        w = m.group(4).strip()
        if w and w not in ('.', ',', '?', '!', "'"):
            got.append((st, w))
    return got

for lo, hi in regions:
    span_lo, span_hi = max(0.0, lo - PAD), hi + PAD + 12.0
    print(f'   repairing {span_lo:.1f}-{span_hi:.1f}s', flush=True)
    fixed = [(t, w) for t, w in transcribe(span_lo, span_hi - span_lo)
             if span_lo <= t < span_hi]
    still = Counter(t for t, _ in fixed)
    if not fixed or max(still.values()) > COLLAPSE:
        print('   WARNING: re-transcribe still collapsed; leaving as-is')
        continue
    words = [(t, w) for t, w in words if not (span_lo <= t < span_hi)] + fixed

words.sort()
clean = []
for st, w in words:
    if clean and clean[-1][1].lower() == w.lower() and st - clean[-1][0] < 0.7:
        continue
    clean.append((st, w))
json.dump(clean, open(path, 'w'))
worst = Counter(t for t, _ in clean).most_common(1)[0]
print(f'   {len(clean)} onsets after repair; largest cluster {worst[1]} @ {worst[0]}')
