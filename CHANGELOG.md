# Changelog

## 0.2.0 — 2026-11-28

Changes carried back from finishing the 100-reel
[Production Notes 404](https://www.instagram.com/production.notes404/) series.

### Added
- **Kokoro neural voice.** `scripts/setup-kokoro.sh` sets it up and
  `scripts/make-voiceover-kokoro.sh` builds the voiceover from a `vo.json`
  spoken script (`scripts/tts/synth.py`). It is local, deterministic, and
  works on Linux and Windows too. It voiced days 19–100 of the series.
  The example is in `examples/kokoro-voice/vo.json`.
- `scripts/fix-word-onsets.py` repairs whisper windows that stamp many words
  with a single timestamp. Both voiceover builders now run it automatically.
- `scripts/retime-spec.py` moves every timestamp in a spec from an old
  voiceover to a rebuilt one, so you can change the voice without
  re-measuring each anchor.
- `docs/audio.md` has a new Kokoro section covering pacing and a table of
  pronunciation traps (plural acronyms lose their final s).
- The README has a "Built with reelspec" section with a contact sheet of all
  100 reels.

### Fixed
- `make-voiceover.sh` (and so `build-example.sh`) failed on ffmpeg 8 and
  later because `-filter_complex_script` was removed. The filter is now
  passed inline, which works on every ffmpeg version.

### Changed
- Both voiceover builders honour `WHISPER_MODEL`, so the quantized
  `ggml-large-v3-turbo-q5_0.bin` model works as well.

## 0.1.0 — 2026-11-25

First public release, containing the spec-driven renderer, the shell, the 2D
and 3D character rigs, the measurement and verification tooling, the
playbook, the pipeline-demo reel and the promo reel.
