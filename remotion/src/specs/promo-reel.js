/**
 * Promo reel — reelspec announcing itself.
 *
 * The meta payoff is the point: this reel was produced by the pipeline it
 * describes (script -> say -> measured onsets -> this spec -> Remotion), and
 * the finished pipeline-demo mp4 plays inside it as the centrepiece.
 *
 * ── THE VOICEOVER ───────────────────────────────────────────────────────────
 * examples/promo-reel/script.txt -> scripts/make-voiceover.sh examples/promo-reel
 * Samantha @192wpm. 34.08s. Readback verified: the only wobble is whisper
 * hearing "Claude Code" as "cloud code"; the TTS renders it correctly (proved
 * by md5/duration against a deliberate "cloud code" render), which is the
 * playbook's "suspect whisper, not the TTS" case.
 *
 * ── WHERE THE TIMES COME FROM ───────────────────────────────────────────────
 * Block seams from examples/promo-reel/blocks.json (exact by construction):
 *     0.00  4.62  8.24  14.48  18.30  24.04  27.01  31.45   (end 34.08)
 * Anchors inside a block from whisper word onsets:
 *     python3 scripts/find-onset.py examples/promo-reel "<phrase>"
 *
 * ── THE VISUAL ──────────────────────────────────────────────────────────────
 * Eight acts, one idea each, none held longer than ~6s:
 *   hook     the claim, typed into a terminal
 *   pain     the manual workflow, each step struck through
 *   reveal   the name, then the pipeline chain drawn link by link
 *   spec     the real spec file, the ACTS table highlighted
 *   render   the finished pipeline-demo mp4 playing inside a phone frame
 *   verify   the real terminal output of npm run verify / preflight
 *   claude   the committed skill file
 *   cta      the repo URL
 * Screenshots in public/promo/ are real captures of the public repo, not mockups.
 *
 * ── REBUILDING THIS ONE ─────────────────────────────────────────────────────
 * Scenes 5 and 8 play the finished demo reel, which is gitignored like every
 * other mp4. Stage it before rendering:
 *     scripts/build-example.sh                       # if you have no demo mp4 yet
 *     cp examples/pipeline-demo/pipeline-demo-FINAL.mp4 remotion/public/promo/pipeline-demo.mp4
 * then: scripts/make-voiceover.sh examples/promo-reel && (encode m4a) && render.
 */
const FPS = 30;

export const AUDIO = 'promo-audio.m4a';

/** Measured from the assembled voiceover. */
export const DURATION = 34.08;

/**
 * Act windows map 1:1 onto the narration blocks (blocks.json seams), so the
 * visual on screen is always the thing being said. An earlier cut had every
 * act one block late — the "it verifies timing" line played over the render
 * scene and the meta reveal played over the Claude Code screenshot. Caught by
 * cross-checking each caption's `t` against its act window; worth re-running
 * that check whenever a script line moves:
 *     block seams: 0.00  4.62  8.24  14.48  18.30  24.04  27.01  31.45
 */
export const ACTS = [
  { key: 'hook',   label: '',                      t: 0.00,  out: 4.62 },  // "I got tired…"
  { key: 'pain',   label: 'THE OLD WAY',           t: 4.62,  out: 8.24 },  // "reelspec turns a script into a reel"
  // the reveal block also narrates the measured-timing idea, so it carries
  // BOTH the name/chain and the real spec file (split at "measured timings")
  { key: 'reveal', label: '',                      t: 8.24,  out: 10.36 },
  { key: 'spec',   label: 'MEASURED, NOT GUESSED', t: 10.36, out: 14.48 },
  // no banner on 'render': the scene carries its own overlay copy, and two
  // near-identical lines stacked at the top read as a mistake (caught in a still)
  { key: 'render', label: '',                      t: 14.48, out: 18.30 }, // "Remotion renders every frame"
  { key: 'verify', label: 'IT CHECKS ITSELF',      t: 18.30, out: 24.04 }, // "verifies timing, drift, the video"
  { key: 'claude', label: 'AGENT-OPERATED',        t: 24.04, out: 27.01 }, // "operated through Claude Code"
  { key: 'meta',   label: '',                      t: 27.01, out: 31.45 }, // "the reel you're watching…"
  { key: 'cta',    label: '',                      t: 31.45, out: 34.08 },
];

export const MOMENTS = {
  manually:    0.67,   // "manually making developer reels"
  built:       2.54,   // "so I built something different"
  reelspec:    4.62,   // block 2 start
  turnsScript: 4.82,   // "turns a script into an explainer reel"
  usingCode:   6.98,   // "using code"
  becomesVo:   7.90,   // "the script becomes a voiceover"
  measured:   10.36,   // "gets measured timings"
  driveAnim:  12.54,   // "drive the entire animation"
  remotion:   14.48,   // block 4 start
  everyFrame: 14.77,   // "renders every frame"
  visuals:    15.93,   // "the visuals"
  captions:   16.66,   // "and the captions"
  verifies:   18.56,   // "even verifies caption timing"
  drift:      20.47,   // "duration drift"
  delivery:   22.91,   // "before delivery"
  claudeCode: 25.03,   // "operated through"
  byTheWay:   27.01,   // block 7 start
  rightNow:   28.42,   // "watching right now"
  thisExact:  29.90,   // "this exact pipeline"
  openSource: 31.54,   // "open source"
  buildLike:  32.63,   // "build reels like software"
};

export const CAPTIONS = [
  { t: 0.01,  out: 2.54,  text: 'Tired of MANUALLY editing developer reels', hot: 'MANUALLY' },
  { t: 2.54,  out: 4.62,  text: 'so I built something DIFFERENT', hot: 'DIFFERENT' },

  { t: 4.62,  out: 6.98,  text: 'REELSPEC turns a script into an explainer reel', hot: 'REELSPEC' },
  { t: 6.98,  out: 8.24,  text: 'using CODE', hot: 'CODE' },

  { t: 8.24,  out: 10.36, text: 'The SCRIPT becomes a voiceover', hot: 'SCRIPT' },
  { t: 10.36, out: 12.54, text: 'the voiceover gets MEASURED timings', hot: 'MEASURED' },
  { t: 12.54, out: 14.48, text: 'and those timings drive the entire ANIMATION', hot: 'ANIMATION' },

  { t: 14.48, out: 16.66, text: 'REMOTION renders every frame', hot: 'REMOTION' },
  { t: 16.66, out: 18.30, text: 'the visuals, and the CAPTIONS', hot: 'CAPTIONS' },

  { t: 18.30, out: 20.47, text: 'It VERIFIES caption timing', hot: 'VERIFIES' },
  { t: 20.47, out: 22.91, text: 'duration DRIFT', hot: 'DRIFT' },
  { t: 22.91, out: 24.04, text: 'and the finished video before DELIVERY', hot: 'DELIVERY' },

  { t: 24.04, out: 27.01, text: 'The whole workflow runs in CLAUDE CODE', hot: 'CLAUDE' },

  // The meta act puts its own big lines on screen ("Wait…" / "This reel was
  // generated by reelspec."), so the caption band stays short here — two
  // near-identical texts at once is noise, not emphasis.
  { t: 27.01, out: 29.90, text: 'the reel you are WATCHING right now', hot: 'WATCHING' },
  { t: 29.90, out: 31.45, text: 'came out of THIS pipeline 🤯', hot: 'THIS' },

  { t: 31.45, out: 34.08, text: "It's OPEN SOURCE", hot: 'OPEN' },
];

export const BEATS = [
  { kind: 'badge',  t: 0.00,  out: 31.45 },
  { kind: 'hook',   t: 0.10,  out: 4.62 },
  { kind: 'pain',   t: 4.62,  out: 8.24 },
  { kind: 'reveal', t: 8.24,  out: 10.36 },
  { kind: 'spec',   t: 10.36, out: 14.48 },
  { kind: 'render', t: 14.48, out: 18.30 },
  { kind: 'verify', t: 18.30, out: 24.04 },
  { kind: 'claude', t: 24.04, out: 27.01 },
  { kind: 'meta',   t: 27.01, out: 31.45 },
  { kind: 'cta',    t: 31.45, out: 34.08 },
];

/** Scene 1 — the claim, typed. Characters reveal on a per-frame cadence. */
export const HOOK = {
  line: 'I BUILT A TOOL THAT MAKES REELS…',
  line2: 'WITH CODE.',
  typeFrom: 0.15, typeTo: 1.85,
  line2At: MOMENTS.manually,
  subAt: 2.54,           // "so I built something different"
  sub: 'No camera. No stock footage.',
  chain: [
    { label: 'script.txt', at: 2.90 },
    { label: 'voiceover',  at: 3.24 },
    { label: 'Remotion',   at: 3.58 },
    { label: 'MP4',        at: 3.92 },
  ],
};

/** Scene 2 — the manual workflow, struck through step by step. */
export const PAIN = [
  { label: 'Write script',  at: 4.70 },
  { label: 'Record voice',  at: 5.05 },
  { label: 'Find visuals',  at: 5.40 },
  { label: 'Edit timeline', at: 5.75 },
  { label: 'Sync captions', at: 6.10 },
  { label: 'Fix timing',    at: 6.45 },
  { label: 'Render',        at: 6.80 },
];
/** Everything above gets struck once "using code" lands. */
export const PAIN_STRIKE = 6.98;

/**
 * Scene 3 — the pipeline, drawn link by link. The reveal act is short (2.1s),
 * so the chain builds fast and the last three links land while the spec shot
 * is already up, which keeps the diagram readable as context.
 */
export const CHAIN = [
  { label: 'SCRIPT',          at: 8.30 },
  { label: 'TTS',             at: 8.80 },
  { label: 'MEASURED ONSETS', at: 9.30 },
  { label: 'REEL SPEC',       at: 9.65 },
  { label: 'REMOTION',        at: 9.95 },
  { label: 'FINAL MP4',       at: 10.20 },
];

/** Scene 4 — the real spec file, with the ACTS table called out. */
export const SPEC_SHOT = {
  src: 'promo/gh-spec-moments.png',
  // crop (fractions of the source image) onto the ACTS table + header comment
  crop: { x: 0.225, y: 0.13, w: 0.70, h: 0.80 },
  callouts: [
    { text: 'every visual has a timeline', at: 10.80 },
    { text: 'every caption tied to measured audio', at: 12.54 },
  ],
};

/** Scene 5 — the finished demo reel, playing inside the promo. */
export const RENDER_SHOT = {
  src: 'promo/pipeline-demo.mp4',
  // Start inside the demo's own 'measure' act (8.76s) so the phone shows a
  // waveform with onset chips popping — motion that reads at thumbnail size.
  // The 5.74s this scene lasts carries it through the demo's 'pin' act too.
  startFrom: 9.0,
  overlay1: { text: 'Rendered entirely from code.', at: 14.77 },  // "renders every frame"
  overlay2: { text: 'Same spec → same video.', at: 16.66 },       // "and the captions"
};

/**
 * Scene 8 — the meta payoff. The same demo mp4 returns, now with the reveal
 * copy over it: what you have been watching came out of this pipeline.
 * Starting at 0 shows the demo's own "this video was NOT filmed" hook, which
 * is the perfect thing to be looking at while the line lands.
 */
export const META_SHOT = {
  src: 'promo/pipeline-demo.mp4',
  startFrom: 0,
  line1: { text: 'Wait…', at: 27.20 },
  line2: { text: 'This reel was generated by reelspec.', at: 29.90 },
};

/** Scene 6 — real terminal output (examples/promo-reel/terminal-capture.txt). */
export const VERIFY_LINES = [
  { text: '$ npm run verify',                     at: 18.40, kind: 'cmd' },
  { text: '✓ pipeline-demo  36.8s  16 captions',  at: 19.10, kind: 'ok' },
  { text: '$ npm run preflight',                  at: 20.47, kind: 'cmd' },  // "duration drift"
  { text: '✓ 1080x1920   ✓ 30 fps   ✓ h264',      at: 21.10, kind: 'ok' },
  { text: '✓ peak -3.6 dB   ✓ duration matches',  at: 21.80, kind: 'ok' },
  { text: '✓ all reels publishable',              at: 22.91, kind: 'hi' },   // "before delivery"
];

/** Scene 7 — the committed Claude Code skill. */
export const CLAUDE_SHOT = {
  src: 'promo/gh-skill.png',
  crop: { x: 0.23, y: 0.17, w: 0.70, h: 0.62 },
  caption: '.claude/skills/reel/SKILL.md',
  at: 24.10,
};

export const CTA = {
  name: 'reelspec',
  line1: 'Open source.',      line1At: MOMENTS.openSource,
  line2: 'Build reels like software.', line2At: MOMENTS.buildLike,
  url: 'github.com/sourav2024/reelspec',
  urlAt: 32.20,
  star: '⭐ Star it if you want to try it',
  starAt: 33.10,
};

export default {
  slug: 'promo-reel',
  audio: AUDIO, duration: DURATION, fps: FPS,
  captions: CAPTIONS, beats: BEATS, acts: ACTS, moments: MOMENTS,
  hook: HOOK, pain: PAIN, painStrike: PAIN_STRIKE, chain: CHAIN,
  specShot: SPEC_SHOT, renderShot: RENDER_SHOT, metaShot: META_SHOT,
  verifyLines: VERIFY_LINES, claudeShot: CLAUDE_SHOT, cta: CTA,
  badge: { main: 'REELSPEC', sub: 'OPEN SOURCE' },

  title: 'BUILD REELS LIKE SOFTWARE',
};
