#!/usr/bin/env python3
"""Find the onset time of a phrase in a build dir's words.json.

usage: find-onset.py <build-dir> <phrase> [<phrase> ...]

Captions and beat anchors must line up with the VOICE, not with a guess. This
prints the start time of the first word of each phrase, so a spec can cite a
measured number instead of an estimate.

Whisper splits some words into subword tokens ("id/emp/ot/ency"), so matching is
done over the concatenated character stream with each character mapped back to
the onset of the token it came from — a word-list match misses those entirely.
"""
import json, re, sys

d = sys.argv[1]
words = json.load(open(f'{d}/words.json'))
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())

stream, owner = [], []
for t, w in words:
    for ch in norm(w):
        stream.append(ch)
        owner.append(t)
stream = ''.join(stream)

for phrase in sys.argv[2:]:
    want = norm(phrase)
    i = stream.find(want)
    print(f'  {owner[i]:6.2f}   {phrase}' if i >= 0 else f'   ????   {phrase}  (NOT FOUND)')
