# Characters

Two rigs, one prop contract. A pose is PLAIN DATA (`POSE.thinking`), so it can
be interpolated, sprung, or read out of a spec — a gesture lands on a measured
voiceover onset exactly the way a diagram beat does. That property is the
reason both rigs are code-drawn rather than assets: a baked Lottie clip or a
GLB animation cannot be re-timed to a 90ms caption lead, and every asset route
adds a licence question per file.

| | `characters.jsx` (2D) | `characters3d.jsx` (3D) |
| --- | --- | --- |
| medium | inline SVG | three.js primitives via `@remotion/three` |
| style | flat vector, value shading | flat-shaded low-poly (7-segment facets — a style, not a compromise) |
| extra props | — | `yaw` (whole-body turn), `z` |
| render flags | none | **`--gl=angle` on every render/still** |
| cost | free | fine at `--concurrency=4` on 16GB; mount only while on screen |

`<Person3D>` takes the same props as `<Person>` (`headTurn, headTilt, lean,
armL/R, elbowL/R, blink, mouth, breathe, smile, flip, cast`), so `POSE`,
`blendPose`, `useBreathe`, `useBlink`, `useTalk` drive both unchanged.

## Conventions worth not relearning

- **0° hangs straight down**; positive shoulder swings outward, positive elbow
  folds the forearm up/inward. Both sides take positive values — the rig
  mirrors them.
- **Everyone breathes.** A still figure reads as a dead PNG; `useBreathe` is
  the cheapest possible life. Give each character a different period, or the
  group pulses in unison and looks mechanical.
- **Blinks are ~120ms and irregular.** An even blink on a round number reads
  as a metronome; `useBlink` jitters the gap per character.
- **`useTalk` is not lip sync, deliberately.** For many voices/languages there
  are no usable phoneme timings. A plausible open/close cadence at speech rate
  is indistinguishable at reel scale and cannot drift the way bad phoneme data
  would. Pass `speaking=false` for listeners.
- **Stage a group facing inward.** Everyone front-on reads as a police lineup.
  The subject of the beat goes centre; `flip` (2D) or `yaw` (3D) turns the
  others toward them.
- **One ground shadow per character.** Without it they float.
- **Characters carry the emotional beats; the mechanism beats keep their
  diagrams.** A bar that outlives a deadline teaches the mechanism in a way a
  smiling figure cannot. Replacing diagrams with actors makes an explainer
  worse — use both.

## The debugging method: stills, sheets, sweeps

Render `chars-testsheet` / `chars3d-testsheet` as a still whenever a rig or a
pose changes. Every rig bug so far was invisible in code and obvious in a
still:

| bug | cause | fix |
| --- | --- | --- |
| only one arm visible per 2D figure | both arms rotated about the same x-origin | mirror per side |
| raised forearm invisible, floating hand | draw order — both arms behind the torso | far arm before the torso, near arm after |
| "thinking" read as nothing | pose used the far arm; torso hid the fold | hand-to-chin uses the NEAR arm |
| 3D figures headless, torso stretched | ThreeCanvas silently ignored the declarative `camera` prop | set camera imperatively via `useThree` (`StageCamera`) |
| 3D poses folded arms INTO the chest | rotation signs derived from SVG transform algebra — wrong twice | **sweep, don't derive**: colour-coded sweep vs the 2D cut settled the signs |
| 3D folded forearm buried in torso | fold plane passed through the chest | elbow pitches forward in proportion to the fold |

The meta-rule: when a pose reads as nothing, render `chars3d-sweep` (or build
the 2D equivalent) — one still with the parameter stepped across its range.
The sweep tells you whether the number is wrong or the geometry is, and those
have completely different fixes.

## Casting

`CAST` entries are palette objects (skin/hair/top/bottom/height/hairStyle);
the same geometry renders every character. Skin tones are deliberately a
range — a group drawn in one flat tone reads as clip art. Add characters by
adding palette objects, not geometry.

## What these rigs are not

Photoreal humans are a different toolchain entirely (AI video generation or an
animation studio) and defeat the point: an external clip cannot be posed from
the spec or re-timed to an onset. If a brief demands photorealism, composite
generated clips for the emotional beats and keep the mechanism beats
code-rendered — don't try to stretch these rigs there.
