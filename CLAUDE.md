# reelspec — agent notes

Spec-driven reel renderer. Read `docs/playbook.md` before building anything;
every rule in it was paid for. The short version an agent must not violate:

1. **Never estimate a time.** Every `t:` in a spec cites a measured onset —
   `scripts/find-onset.py <build-dir> "<phrase>"` or `blocks.json`. Build the
   voiceover FIRST, measure, then write the spec.
2. **Verify content from the finished mp4**, not the raw TTS — transcribe the
   final file and check every narrated value/digit against what's on screen.
3. **Stills before video.** Render a still at each beat (`npx remotion still
   src/index.js <comp> out.png --frame=N`); every visual bug is caught there
   at seconds per iteration. Anything touching the 3D rig needs `--gl=angle`.
4. **Sweep, don't derive.** If a pose/angle/offset reads wrong, render a
   parameter sweep (`chars3d-sweep` is the pattern), never nudge-and-rerender.
5. **Run the gates**: `node scripts/verify-synth.js <slug>` before rendering,
   `node scripts/preflight.js <slug>` on the delivered file.
6. Colors only from `theme.js` `C`; fonts from `FONT`. The shell owns the
   frame — never reimplement badge/banner/captions/sign-off per reel.
7. Content layout budget: y=380..1560. Caption band owns the bottom ~360px;
   act banner sits at y=168.
8. `--concurrency=4` max for renders on 16GB machines. Never run parallel
   whisper processes yourself — use `scripts/transcribe.sh` (memory-capped).
9. New per-reel failure modes become `exit 1` guards in that reel's build
   script, not comments. When scaffolding from a previous reel, re-read every
   inherited guard.

Workflow for a new reel: script.txt → `scripts/make-voiceover.sh` (or vo.json
→ `scripts/make-voiceover-kokoro.sh`, the shipping voice; read the readback it prints) → measure anchors → spec (copy the shape of
`specs/pipeline-demo.js`) → component (copy `PipelineDemoReel.jsx`, register
in `Root.jsx`) → verify-synth → stills → render → `scripts/mix-music.sh` →
preflight. The skill at `.claude/skills/reel/SKILL.md` has the detailed steps.
