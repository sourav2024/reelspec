# The playbook

Rules for making spec-driven reels that survive contact with viewers. Every
rule below was learned the expensive way — each one is ordered roughly by how
much it cost to relearn. The tooling enforces the mechanical ones; the rest
you have to actually do.

## 1. Measure every time. Never estimate.

Every `t:` in a spec must come from a measurement of the actual audio:

- **block starts** from `blocks.json` (free — `make-voiceover.sh` writes it);
- **word onsets** from `scripts/find-onset.py <build-dir> "<phrase>"`.

A caption timed by feel reads as lag or as a spoiler. Captions additionally
lead the voice by 90ms (`CAP_LEAD` in `shell.jsx`) so they read as locked —
the eye needs a beat before the ear.

Captions must **tile the runtime**: each caption's `out` is the next one's
`t`, no gaps, no overlaps. `scripts/verify-synth.js` enforces this.

## 2. Verify the CONTENT of the finished file, not just the audio

Transcribe the **finished mp4** — music bed and all — and check every value
the narration claims against what the video shows. Not the raw TTS output:
the finished file. Reasons this exists:

- a narrated value can be wrong while sounding fine (a misspoken number,
  a self-correction that survived the edit);
- a **phone number or any digit string is the deliverable**. One wrong digit
  sends every lead to a stranger. Speak digits one at a time,
  comma-separated, at a SLOWER rate than prose (~160wpm against 190 prose),
  then read them back from the final file, digit by digit;
- natural groupings ("ninety-eight fifty-five") are exactly what TTS gets
  wrong.

Derive the verification offset from `blocks.json` (the block that contains
the number), never from a hardcoded `-ss 30` — scripts change length and a
fixed offset eventually clips into the middle of the digits.

## 3. Render a still before you render a video

Every visual bug so far was caught in a still at seconds per iteration, or
shipped because nobody rendered one. Stills at each beat, then video.
Specifically still-worthy:

- **emoji at display size.** At the SAME fontSize, some glyphs render full
  size and others come out ~40px from a fallback font (👪 🏠 🛡️ are repeat
  offenders; 🛡 without the variation selector is a different glyph that
  also fails). Separately, a full-size glyph can *disappear* because its
  artwork is dark on a dark ground (🎓 🖤 🕶). Two different bugs with the
  same thumbnail symptom — probe ten candidates in bordered boxes at the
  real fontSize in one still;
- **layout collisions** — a three-part marker needs more clearance than it
  looks; sub-labels overlap at the "obviously enough" offset;
- **anything using the character rigs** (see docs/characters.md — the test
  sheets exist for this).

## 4. Sweep a parameter before changing it

When a pose/angle/offset "reads as nothing", don't nudge the number — render
a sweep (one still, the parameter stepped across its range). The 2D rig's
elbow bug looked like a wrong angle; the sweep proved the angle was right all
along and pointed at draw order, which no amount of angle-tweaking would have
found. The 3D rig's arm signs were derived from transform algebra twice, and
the algebra misled twice; the colour-coded sweep settled it in one render.
`chars3d-sweep` is the reference composition.

## 5. Guards live in builders as `exit 1`, not in comments

Any per-video failure mode you discover (a word that mangles, a claim that
must appear, a claim that must NOT appear) becomes a hard `grep -q ... ||
exit 1` in that video's build script. A comment is what gets skimmed while
copying the previous video's directory.

Corollary: **when you scaffold a new video from an old one, re-read every
guard.** Inherited guards fail loudly at worst (annoying, fine) — but a guard
that is merely *irrelevant* rather than *wrong* survives silently and stops
protecting anything.

## 6. TTS pronunciation is an empirical fact, not a spelling question

Always read the generated audio back (whisper) before animating anything.
Verified traps in `say` voices — write the left column:

| write this | not this | because |
| --- | --- | --- |
| `documentation` | `docs` | → "dock" |
| `no-sequel` | `NoSQL` | → "NASCAL" |
| `engine-X` | `nginx` | → mangled |
| `the Raft algorithm` | bare `Raft` | → "REFT"; context fixes what respelling cannot |
| `two milliseconds` | bare `two` | → "too" |
| `p ninety nine` | `p99` | → "page 99" |
| `immediately after a write` | `right after a write` | → "right after a right" |

Two distinct situations when a word transcribes badly:

- **an ordinary word** — swap in a clean synonym, nothing is lost;
- **a proper noun / product name** — keep the correct spelling, prove the TTS
  renders it, and accept the transcriber's wobble. Never "fix" a real name to
  satisfy a transcriber. A **comma** before the seam often fixes a slur
  between two words while keeping the name intact; respelling the mangled
  word is the instinct that never works (the problem is the seam, not the
  spelling).

**Prove a voice exists before building on it.** `say -v "Nonexistent Voice"`
does not error — it silently renders with the default. Compare MD5 of the
same sentence against the default voice (`make-voiceover.sh` does this).
Comparing file sizes across different sentences gives false positives.

## 7. Non-Latin scripts break the Latin assumptions

- The shell's `Caption` normalizer relies on `\w`, which does not match
  Devanagari (and most non-Latin scripts) — every word normalizes to empty,
  matches the hot word, and the whole caption highlights. Write a
  script-aware caption component for those languages.
- Whisper splits some scripts per **glyph**, so word-level onsets are
  garbage (and it emits invalid UTF-8 mid-character — read logs with
  `errors='replace'`). Time captions off **block boundaries** from
  `blocks.json` instead; digits still come through cleanly.
- Set an explicit font stack for the script; the default sans renders
  conjuncts poorly.

## 8. Pick the geometry from what the mechanism actually does

Animate the mechanism, not a metaphor. A counter that refuses to move past 1
while requests keep arriving IS idempotency; a diagram captioned "prevents
duplicates" proves nothing. And don't reuse the previous video's geometry out
of habit: a *length* wants a bar, a *schedule surviving a shock* wants
discrete countable cells with the payoff column drawn still from frame one, an
*absence* wants dashed slots that read as deliberate (same width as the full
row, adjacent, with the payoff spanning both). When one element in a uniform
row is the argument, break the uniformity — make it physically bigger.

## 9. Identity goes at the end

A spoken intro spends the retention-deciding first seconds on who is talking
before any value lands (measured: 4.3s ≈ 12% of a 35s reel). Hook first,
sign-off last. And double-check the on-screen handle character by character —
a handle with one character wrong points every viewer at someone else's
account, and it shipped that way three times before anyone noticed.

## 10. Respect the machine

- Cap concurrency by **memory**, not core count. whisper loads a private
  ~1.8GB model copy per process; ten parallel windows hung a 16GB machine
  while buying nothing (whisper is already multi-threaded).
  `scripts/transcribe.sh` budgets jobs from free RAM.
- Remotion renders with the 3D rig are fine at `--concurrency=4` on 16GB;
  don't raise it. Mount 3D beats only while on screen — most frames then
  render at normal speed.
- `--gl=angle` on every render/still that touches the 3D rig, or WebGL fails
  headless.

## 11. Ship pixel formats players agree on

The default jpeg frame pipeline produces `yuvj420p` (full range), which some
players and platforms re-encode with a visible color/contrast shift.
`remotion.config.js` forces PNG frames + `yuv420p` + bt709. `preflight.js`
checks the delivered file for exactly this.

## 12. Verify the delivered file, not the spec

A perfect spec is no guarantee the mp4 on disk matches it — finished reels
have sat un-copied in a build directory while the specs were flawless, and a
render only carries a shared-shell fix if it happened AFTER the shell was
last edited. Verify with timestamps, never assumption:

```sh
stat -f '%Sm' remotion/src/shell.jsx
stat -f '%Sm' examples/<dir>/render.mp4
```

And never edit the shared shell while a batch re-render is running — that
exact mistake split a 30-video sweep into two inconsistent halves.
