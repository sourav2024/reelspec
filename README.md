# reelspec

**Render explainer reels from a spec. No camera, no stock footage, no assets —
every frame is drawn by code, and every caption and gesture lands on a
measured voiceover onset.**

[![License: MIT](https://img.shields.io/badge/License-MIT-A78BFA.svg)](LICENSE)
[![Built with Remotion](https://img.shields.io/badge/Built%20with-Remotion-FB7185.svg)](https://remotion.dev)
[![Sponsor](https://img.shields.io/badge/Sponsor-%E2%9D%A4-A3E635.svg)](https://github.com/sponsors/sourav2024)

Most "faceless video" tools assemble stock clips around a script. This is the
other thing: you describe *what should appear and exactly when*, and a
renderer draws it — total control, perfect reproducibility (same spec, same
video, every time), and zero licensing questions per file.

```text
script.txt ──▶ TTS voiceover ──▶ measured onsets (blocks.json / words.json)
                                        │
specs/your-reel.js  ◀── every t: cites a measured time
        │
        ▼
Remotion draws every frame ──▶ music bed, sidechain-ducked ──▶ final mp4
                                                                   │
                                verify the FINISHED file  ◀───────┘
```

<p align="center">
  <img src="docs/images/demo-measure.png" width="30%" alt="measured onsets driving captions" />
  <img src="docs/images/demo-characters.png" width="30%" alt="code-drawn 3D characters" />
  <img src="docs/images/testsheet-3d.png" width="30%" alt="3D rig pose test sheet" />
</p>

The three frames above are from `pipeline-demo` — a reel that explains how it
was made, built by this pipeline. Its [spec](remotion/src/specs/pipeline-demo.js)
cites only measured times; rebuild it end to end with one command.

## Built with reelspec: 100 reels in 100 days

<p align="center">
  <img src="docs/images/100-days.jpg" width="88%" alt="one frame from each of the 100 reels in the Production Notes 404 series" />
</p>

This pipeline was not designed up front. It was extracted from
**[Production Notes 404](https://www.instagram.com/production.notes404/)**, a
100-day Instagram series on DSA and system design (caching, consensus,
CRDTs, vector search, LLM serving), built with
[Claude Code](https://claude.com/claude-code) as the operator: one spec and
one component per day, every caption timed to a measured voiceover onset.

- **100 reels**, mostly 75–110 seconds each. Days 1–6 were overlays on camera
  footage; days 7–100 are fully synthetic, with no camera and no stock footage.
- **Days 19–100 use the Kokoro neural voice** shipped here as
  `scripts/make-voiceover-kokoro.sh`.
- Every rule in [docs/playbook.md](docs/playbook.md) was learned during the
  series. The rule usually appeared the day after the reel that broke it.

Made something with reelspec? Tag
[@production.notes404](https://www.instagram.com/production.notes404/) or open
a PR adding it to this section.

## What's in the box

| | |
| --- | --- |
| [`remotion/src/shell.jsx`](remotion/src/shell.jsx) | the frame every synthetic reel shares: word-synced captions with hot-word highlights, act banners, series badge, configurable sign-off card |
| [`Reel.jsx`](remotion/src/Reel.jsx) + [`specs/binary-search.js`](remotion/src/specs/binary-search.js) | a generic algorithm-visualization player driven by a step timeline — blocks, range markers, code highlighting, payoff cards |
| [`PipelineDemoReel.jsx`](remotion/src/PipelineDemoReel.jsx) + [`specs/pipeline-demo.js`](remotion/src/specs/pipeline-demo.js) | the reference synthetic reel — copy this pair to make your own |
| [`characters.jsx`](remotion/src/characters.jsx) | 2D SVG character rig — poses are plain data, timed to onsets |
| [`characters3d.jsx`](remotion/src/characters3d.jsx) | stylized low-poly 3D rig, same prop contract, zero model files |
| [`scripts/`](scripts/) | voiceover builders (macOS `say`, or the cross-platform **Kokoro** neural voice), memory-safe whisper transcription, onset finder + collapsed-onset repair, spec retimer, music generator, sidechain mixer, spec verifier, delivered-file preflight |
| [`docs/`](docs/) | the playbook — the expensive lessons, written down |
| [`.claude/skills/reel/`](.claude/skills/reel/SKILL.md) | a Claude Code skill that walks an agent through the whole workflow |

## Quickstart

```sh
cd remotion && npm install

# preview everything (the demo voiceover ships as a small m4a,
# so all compositions render out of the box)
npx remotion studio

# render the demo reel
npx remotion render src/index.js pipeline-demo out/pipeline-demo.mp4 --gl=angle

# or rebuild it end to end — your own voiceover, measured, verified, mixed
cd .. && scripts/build-example.sh          # macOS: uses `say` + ffmpeg
```

Anything that touches the 3D rig needs `--gl=angle` (WebGL fails headless
without it):

```sh
npx remotion still src/index.js chars3d-testsheet out/testsheet.png --gl=angle
```

## Making your own reel

1. **Write `script.txt`** — one narration block per line. Hook first;
   identity/sign-off last, never first.
2. **Build the voiceover**: `scripts/make-voiceover.sh <your-dir>` → audio +
   `blocks.json` (+ `words.json` if whisper-cli is installed). Read the
   readback it prints — pronunciation problems are caught here, not in the
   final video. For a natural voice, use Kokoro instead (below).
3. **Measure your anchors**: `python3 scripts/find-onset.py <your-dir>
   "some phrase"`. Every `t:` in the spec cites a measured time. Never
   estimate.
4. **Write the spec** — copy the shape of
   [`specs/pipeline-demo.js`](remotion/src/specs/pipeline-demo.js) (or
   [`specs/binary-search.js`](remotion/src/specs/binary-search.js) for a
   step-timeline visualization).
5. **Write the component** — copy the shape of
   [`PipelineDemoReel.jsx`](remotion/src/PipelineDemoReel.jsx); the shell owns
   the frame, only the middle is per-topic. Register it in `Root.jsx`.
6. **Verify before rendering**: `npm run verify` catches caption
   gaps/overlaps, dead highlights, and duration drift against the real audio.
7. **Render stills at every beat first** — every visual bug is cheaper at
   seconds per still than minutes per render. Then render, mix
   (`scripts/mix-music.sh`), and run `npm run preflight` against the
   delivered file.

The full craft rules live in [docs/playbook.md](docs/playbook.md) — measured
TTS pronunciation traps, digit verification, emoji rendering pitfalls,
non-Latin script support, and why every rule exists.
[docs/audio.md](docs/audio.md) records the tuned audio numbers;
[docs/characters.md](docs/characters.md) the rig conventions and the
sweep-don't-derive debugging method.

## A natural voice: Kokoro

macOS `say` is fine for prototyping, but it sounds flat. The series switched on
Day 19 to [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), a local
neural TTS. It is free, runs offline, gives the same audio for the same input,
and works on Linux and Windows as well as macOS.

```sh
scripts/setup-kokoro.sh                                # once: venv + ~340MB models in ~/.cache/kokoro
scripts/make-voiceover-kokoro.sh examples/kokoro-voice # vo.json → vo_norm.wav + blocks.json + words.json
```

Kokoro reads a `vo.json` instead of `script.txt`. Captions show the exact
technical text, and `vo.json` holds the version written to be spoken, with an
ellipsis before a reveal, a question mark that lifts the pitch, and a dash
before a turn. Each segment also sets its own `speed` and `pause`. See
[examples/kokoro-voice/vo.json](examples/kokoro-voice/vo.json) and the
[format notes](scripts/tts/synth.py).

**Changing the voice on an existing reel?** Copy the old `words.json` to
`words.v1.json`, rebuild, then run
`python3 scripts/retime-spec.py <dir> remotion/src/specs/<slug>.js`. It aligns
the old and new word streams and remaps every timestamp in the spec. Review
the result with `git diff`, then run `verify-synth`.

## Working with an AI agent

This pipeline was built to be *operated* — measure, verify, render a still,
look at it, adjust. The included Claude Code skill
([`.claude/skills/reel/SKILL.md`](.claude/skills/reel/SKILL.md)) encodes the
workflow; open the repo in Claude Code and ask for a reel.

## Platform notes

- **Voiceover:** `make-voiceover.sh` uses macOS `say`.
  `make-voiceover-kokoro.sh` runs anywhere Python 3.10+ and ffmpeg do. You
  can also record your own narration, since the measuring, verifying and
  rendering stages don't depend on the platform.
- Word-level caption sync wants
  [whisper.cpp](https://github.com/ggml-org/whisper.cpp)
  (`brew install whisper-cpp`) and a model in `~/.cache/whisper/` (default
  `ggml-large-v3-turbo.bin`; point `WHISPER_MODEL` at any other, e.g. the
  smaller `-q5_0` quantization). Without it you still get exact block-level
  timing from `blocks.json`.
- `scripts/transcribe.sh` budgets whisper concurrency from free **memory**
  (macOS `vm_stat`); adapt the `FREE_GB` line for Linux.

## Licensing

This repository is MIT. It builds on [Remotion](https://remotion.dev), which
has its **own license** (free for individuals and small teams, paid for larger
companies) — check [remotion.dev/license](https://remotion.dev/license) before
commercial use.

## Support

If this saves you a render (or a hundred), consider
[sponsoring @sourav2024](https://github.com/sponsors/sourav2024) ❤️

## Design notes

Architecture diagram, request flow, design trade-offs and known limitations: [docs/DESIGN-NOTES.md](docs/DESIGN-NOTES.md).
