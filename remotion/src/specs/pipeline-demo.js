/**
 * Pipeline demo — the reel that explains how it was made.
 *
 * This is the reference spec: copy its SHAPE for your own synthetic reels.
 *
 * ── THE VOICEOVER ───────────────────────────────────────────────────────────
 * examples/pipeline-demo/script.txt -> scripts/make-voiceover.sh examples/pipeline-demo
 * Samantha @192wpm. 36.80s. Readback verified clean, word for word.
 *
 * ── THE VISUAL ──────────────────────────────────────────────────────────────
 * The concept is the pipeline itself, so each act shows one stage as a live
 * diagram: the spec file, the measured waveform, captions pinning to a
 * timeline, the render graph — then the 3D cast takes the character beat.
 * The rule that shapes every reel: ANIMATE THE MECHANISM. A diagram captioned
 * "it is synchronized" proves nothing; a caption chip visibly snapping onto a
 * measured tick IS the concept.
 *
 * All times below are measured from the assembled audio via
 *   python3 scripts/find-onset.py examples/pipeline-demo "<phrase>"
 * and from examples/pipeline-demo/blocks.json — never estimated.
 */
const FPS = 30;

// The m4a is COMMITTED so a fresh clone renders out of the box; rebuilding
// via scripts/build-example.sh re-encodes it from your own `say` output.
export const AUDIO = 'pipeline-demo-audio.m4a';

/** Measured from the assembled voiceover. */
export const DURATION = 36.80;

export const ACTS = [
  { key: 'hook',    label: '',                    t: 0.00,  out: 3.98 },
  { key: 'spec',    label: 'ONE SPEC FILE',       t: 3.98,  out: 8.36 },
  { key: 'measure', label: 'STEP 1 · MEASURE',    t: 8.36,  out: 13.44 },
  { key: 'pin',     label: 'STEP 2 · PIN',        t: 13.44, out: 22.54 },
  { key: 'render',  label: 'STEP 3 · RENDER',     t: 22.54, out: 27.84 },
  { key: 'chars',   label: 'CHARACTERS ARE CODE', t: 27.84, out: 33.44 },
  { key: 'outro',   label: '',                    t: 33.44, out: 36.80 },
];

export const MOMENTS = {
  everyFrame: 1.30,   // "every frame you are watching"
  rendered:   2.75,   // "rendered from code"
  captions:   3.98,   // "the captions"
  motion:     5.02,   // "the motion"
  timing:     5.40,   // "the timing"
  oneSpec:    7.30,   // "one spec file"
  step1:      8.36,   // "step one" (block start, blocks.json)
  script:     9.16,   // "a script becomes a voiceover"
  measured:  12.13,   // "measured start time"
  step2:     13.44,   // "step two"
  pins:      14.09,   // "the spec pins"
  toTimes:   16.70,   // "to those measured times"
  noGuess:   18.25,   // "no guessing"
  spoken:    18.94,   // "when a word is spoken"
  already:   20.87,   // "already on screen"
  step3:     22.54,   // "step three" (block start, blocks.json)
  draws:     22.84,   // "the renderer draws"
  sameInput: 25.29,   // "same input"
  charsAre:  27.84,   // "even these characters" (block start)
  noDl:      29.89,   // "no downloads"
  geometry:  31.66,   // "just geometry"
  writeSpec: 33.44,   // "write a spec" (block start)
  pipeline:  33.81,   // "run the pipeline"
  yours:     35.02,   // "and this video is yours"
};

export const CAPTIONS = [
  // ---- the hook ----
  { t: 0.01,  out: 1.30,  text: 'This video was NOT filmed 🎬', hot: 'NOT' },
  { t: 1.30,  out: 2.75,  text: 'every FRAME you are watching', hot: 'FRAME' },
  { t: 2.75,  out: 3.98,  text: 'was RENDERED from code', hot: 'RENDERED' },

  // ---- the spec ----
  { t: 3.98,  out: 6.18,  text: 'The captions, the motion, the TIMING', hot: 'TIMING' },
  { t: 6.18,  out: 8.36,  text: 'all of it comes from ONE spec file 📄', hot: 'ONE' },

  // ---- step 1: measure ----
  { t: 8.36,  out: 11.02, text: 'Step 1 — a script becomes a VOICEOVER 🎙️', hot: 'VOICEOVER' },
  { t: 11.02, out: 13.44, text: 'every line gets a MEASURED start time', hot: 'MEASURED' },

  // ---- step 2: pin ----
  { t: 13.44, out: 16.70, text: 'Step 2 — the spec PINS every caption and animation', hot: 'PINS' },
  { t: 16.70, out: 18.25, text: 'to those MEASURED times', hot: 'MEASURED' },
  { t: 18.25, out: 18.94, text: 'NO guessing', hot: 'NO' },
  { t: 18.94, out: 22.54, text: 'when a word is spoken, its caption is ALREADY on screen', hot: 'ALREADY' },

  // ---- step 3: render ----
  { t: 22.54, out: 25.29, text: 'Step 3 — the renderer DRAWS every frame from the spec', hot: 'DRAWS' },
  { t: 25.29, out: 27.84, text: 'same input, same video, EVERY time ♻️', hot: 'EVERY' },

  // ---- the characters ----
  { t: 27.84, out: 29.89, text: 'even these characters are CODE', hot: 'CODE' },
  { t: 29.89, out: 33.44, text: 'no downloads, no licences, just GEOMETRY', hot: 'GEOMETRY' },

  // ---- outro (suppressed once the sign-off card is up) ----
  { t: 33.44, out: 36.80, text: 'write a spec — this video is YOURS', hot: 'YOURS' },
];

export const BEATS = [
  { kind: 'badge',    t: 0.00,  out: 36.80 },
  { kind: 'hook',     t: 0.20,  out: 3.98 },
  { kind: 'specfile', t: 3.98,  out: 8.36 },
  { kind: 'measure',  t: 8.36,  out: 13.44 },
  { kind: 'pin',      t: 13.44, out: 22.54 },
  { kind: 'render',   t: 22.54, out: 27.84 },
  { kind: 'chars',    t: 27.84, out: 33.44 },
  { kind: 'signoff',  t: 33.44, out: 36.80 },
];

/** The sign-off card — swap every field for your own identity. */
export const SIGNOFF = {
  initial: 'R',
  name: 'REELSPEC',
  role: 'SPEC-DRIVEN VIDEO',
  tagline: 'Write a spec,<br />get a reel.',
  handle: '@your.handle',
  line2At: MOMENTS.pipeline,   // "run the pipeline"
  handleAt: MOMENTS.yours,     // "and this video is yours"
};

/** The spec-file card shown in the 'spec' act — lines appear on onsets. */
export const SPEC_LINES = [
  { text: "slug: 'pipeline-demo',",   t: 3.98 },
  { text: 'duration: 36.80,  // measured', t: 4.60 },
  { text: 'captions: [ /* 16, tiled */ ],', t: 5.02 },
  { text: 'beats: [ /* one per visual */ ],', t: 5.40 },
  { text: "audio: 'pipeline-demo-audio.m4a',", t: 6.18 },
];

/** Onset chips popped over the waveform in the 'measure' act. */
export const ONSET_CHIPS = [
  { label: '9.16s',  at: 9.16 },
  { label: '11.02s', at: 11.02 },
  { label: '12.13s', at: 12.13 },
];

export default {
  slug: 'pipeline-demo',
  audio: AUDIO, duration: DURATION, fps: FPS,
  captions: CAPTIONS, beats: BEATS, acts: ACTS, moments: MOMENTS,
  signoff: SIGNOFF, specLines: SPEC_LINES, onsetChips: ONSET_CHIPS,
  badge: { main: 'REELSPEC', sub: 'DEMO' },

  title: 'HOW THIS VIDEO WAS MADE',
};
