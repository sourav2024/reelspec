#!/usr/bin/env python3
"""Kokoro neural TTS renderer — local, free, deterministic.

usage: <kokoro-venv>/bin/python synth.py <build-dir>   (scripts/make-voiceover-kokoro.sh calls this)

Reads <build-dir>/vo.json — the SPOKEN script, kept separate from the caption
text so the voice can be punctuated/paced for delivery while captions stay
technically exact. Shape:

{
  "voice": "af_heart",            # or {"af_heart": 0.6, "af_bella": 0.4} blend
  "pace":  1.0,                   # global multiplier applied to every segment
  "segments": [
    {"text": "spoken text", "speed": 1.0, "pause": 0.30},
    ...                                 # a segment may also carry its own
  ]                                     # "voice" (name or blend) to brighten
}                                       # a hook or a turn without a new take

Segment granularity IS the prosody: Kokoro carries pitch across sentences
inside one segment, so keep a complete thought in one segment and split only
where a controlled pause or a speed change is needed. One thought per
segment, not one sentence per segment.

Per-segment `speed` is RELATIVE delivery: <1 slows an important line, >1
pushes through setup. `pause` is the silence AFTER the segment (seconds).
Kokoro pads each render with silence of its own, so segments are edge-trimmed
to -45 dBFS and the gaps re-inserted exactly — beat boundaries stay measured,
not accidental.

Writes <build-dir>/vo_kokoro.wav (24 kHz mono float) and blocks.json
(per-segment start/dur/text, same contract as make-voiceover.sh).
Deterministic: same vo.json in, same audio out.
"""
import json, sys, os
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

MODELS = os.environ.get('KOKORO_MODELS') or os.path.join(
    os.environ.get('KOKORO_HOME', os.path.expanduser('~/.cache/kokoro')), 'models')
SR = 24000
TRIM_DB = -45.0

d = sys.argv[1]
spec = json.load(open(os.path.join(d, 'vo.json')))
pace = float(spec.get('pace', 1.0))
lang = spec.get('lang', 'en-us')   # Kokoro also speaks Hindi: "hi" with hf_*/hm_* voices

kokoro = Kokoro(os.path.join(MODELS, 'kokoro-v1.0.onnx'),
                os.path.join(MODELS, 'voices-v1.0.bin'))

def resolve_style(v):
    """A voice name, or a blend like {"af_heart": 0.6, "af_bella": 0.4}."""
    if isinstance(v, dict):
        return sum(kokoro.get_voice_style(k) * w for k, w in v.items())
    return kokoro.get_voice_style(v)

style = resolve_style(spec.get('voice', 'af_heart'))

def trim(a):
    """Cut leading/trailing near-silence so pauses are ours, not the model's."""
    amp = 10 ** (TRIM_DB / 20)
    idx = np.where(np.abs(a) > amp)[0]
    if len(idx) == 0:
        return a
    lo = max(0, idx[0] - int(0.02 * SR))       # keep 20ms of breath-in
    hi = min(len(a), idx[-1] + int(0.06 * SR))  # and 60ms of decay
    return a[lo:hi]

parts, blocks, t = [], [], 0.0
for i, seg in enumerate(spec['segments']):
    speed = round(float(seg.get('speed', 1.0)) * pace, 3)
    seg_style = resolve_style(seg['voice']) if 'voice' in seg else style
    audio, sr = kokoro.create(seg['text'], voice=seg_style, speed=speed, lang=lang)
    assert sr == SR, f'unexpected sample rate {sr}'
    audio = trim(np.asarray(audio, dtype=np.float32))
    dur = len(audio) / SR
    blocks.append({'i': i, 'start': round(t, 3), 'dur': round(dur, 3),
                   'speed': speed, 'text': seg['text']})
    parts.append(audio)
    pause = float(seg.get('pause', 0.30))
    if i < len(spec['segments']) - 1 and pause > 0:
        parts.append(np.zeros(int(pause * SR), dtype=np.float32))
    t += dur + (pause if i < len(spec['segments']) - 1 else 0)
    print(f"   {blocks[-1]['start']:6.2f} +{dur:5.2f} @{speed:<5} {seg['text'][:52]}", flush=True)

out = np.concatenate(parts)
sf.write(os.path.join(d, 'vo_kokoro.wav'), out, SR)
json.dump(blocks, open(os.path.join(d, 'blocks.json'), 'w'), indent=1)
print(f'   TOTAL {len(out)/SR:.2f}s -> vo_kokoro.wav', flush=True)

# onnxruntime's thread pool sometimes aborts during interpreter teardown
# ("recursive_mutex lock failed") AFTER the audio is written — a crash here
# would fail the build over nothing. Everything is flushed, so exit hard and
# skip destructors.
sys.stdout.flush()
sys.stderr.flush()
os._exit(0)
