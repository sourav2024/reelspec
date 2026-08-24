import React from 'react';
import { interpolate } from 'remotion';

/**
 * 2D character rig — flat-vector people, posed from the spec.
 *
 * ── WHY CODE-DRAWN SVG AND NOT ASSETS ───────────────────────────────────────
 * The obvious alternative was Lottie (@remotion/lottie + bought JSON) or GLB
 * models. Both were rejected:
 *
 *   * every asset route adds a licence question per file — a real problem the
 *     moment the output is commercial work;
 *   * rigged photoreal 3D humans with cloth and hair are not a good bet on a
 *     16GB laptop;
 *   * a parametric rig can be POSED FROM THE SPEC, so a character's gesture
 *     lands on a measured voiceover onset exactly the way the diagrams already
 *     do. A baked Lottie clip cannot be re-timed to a 90ms caption lead.
 *
 * So: no binary assets, renders with the existing `npx remotion render` path.
 * Trade-off accepted — this is stylised flat-vector art, not photorealism.
 * (For a stylised 3D look, see characters3d.jsx — same prop contract.)
 *
 * ── THE RIG ─────────────────────────────────────────────────────────────────
 * One `<Person>` component. Every joint is a prop in DEGREES or unit floats, so a
 * pose is plain data and can be interpolated, sprung, or read out of a spec:
 *
 *      headTurn   -1..1   left/right      (also swings the gaze)
 *      headTilt   -1..1   down/up
 *      lean       -1..1   torso sway
 *      armL/armR  deg     shoulder rotation, 0 = hanging down
 *      elbowL/R   deg     forearm bend
 *      blink      0..1    eyelid closure  (driven by `useBlink`)
 *      mouth      0..1    0 closed, 1 open (driven by `useTalk`)
 *      breathe    0..1    chest rise      (driven by `useBreathe`)
 *
 * Skin/hair/clothing come from a PALETTE object so the same rig renders a father,
 * a mother, a child or an advisor without duplicated geometry — the same reason
 * the shell components read palette roles and never literal colours.
 *
 * ── WHAT THIS IS FOR ────────────────────────────────────────────────────────
 * Characters carry the EMOTIONAL beats. The mechanism beats keep their
 * diagrams: a bar chart or a schedule teaches a mechanism in a way a smiling
 * figure cannot, and replacing the diagrams with actors makes an explainer
 * worse. See docs/characters.md, "characters vs diagrams".
 */

/* ────────────────────────────── palettes ────────────────────────────── */

/**
 * Skin/hair/wardrobe sets, warm-toned to sit on a dark ground.
 *
 * These are deliberately a RANGE rather than one tone — a family drawn in a
 * single flat skin colour reads as clip art.
 */
export const SKIN = {
  deep:   { base: '#8D5524', shade: '#70411B' },
  warm:   { base: '#C68642', shade: '#A66C32' },
  light:  { base: '#E0AC69', shade: '#C08F52' },
};

export const CAST = {
  father: {
    skin: SKIN.warm,
    hair: '#1B1410',
    top: '#2F6FB5',        // simple formal shirt
    topShade: '#245789',
    bottom: '#2B3546',
    height: 1.0,
    hairStyle: 'short',
  },
  mother: {
    skin: SKIN.light,
    hair: '#150F0C',
    top: '#C0392B',        // warm red
    topShade: '#96291D',
    bottom: '#8E2A20',
    height: 0.96,
    hairStyle: 'bun',
  },
  child: {
    skin: SKIN.warm,
    hair: '#1B1410',
    top: '#EAF1FB',        // school uniform shirt
    topShade: '#C3D2E6',
    bottom: '#33456B',
    height: 0.66,
    hairStyle: 'short',
  },
  girl: {
    skin: SKIN.light,
    hair: '#150F0C',
    top: '#EAF1FB',
    topShade: '#C3D2E6',
    bottom: '#33456B',
    height: 0.68,
    hairStyle: 'braid',
  },
  advisor: {
    skin: SKIN.deep,
    hair: '#14100D',
    top: '#FFCB05',        // high-vis yellow — reads as "the professional" on sight
    topShade: '#C79F04',
    bottom: '#2B3546',
    height: 1.02,
    hairStyle: 'short',
  },
};

/* ─────────────────────── idle-life drivers ─────────────────────── */

/**
 * Breathing. Every character must have this: a perfectly still figure reads as
 * a dead PNG, and it is the single cheapest thing that makes a drawing feel
 * alive. Period is deliberately per-character so a group does not pulse in
 * unison, which looks mechanical.
 */
export const useBreathe = (t, period = 3.4, phase = 0) =>
  (Math.sin(((t + phase) / period) * Math.PI * 2) + 1) / 2;

/**
 * Blinking. Blinks are FAST (~120ms) and irregular; an even blink on a round
 * number reads as a metronome. `seed` shifts each character's rhythm, and a
 * cheap hash decides how long until the next one so the gaps vary.
 */
export const useBlink = (t, seed = 0) => {
  const CYCLE = 3.1;
  const local = (t + seed * 1.37) % CYCLE;
  // a second, offset blink sometimes — double blinks are very human
  const jitter = Math.abs(Math.sin((Math.floor((t + seed) / CYCLE) + seed) * 12.9898)) * 0.9;
  const openFor = 2.2 + jitter;
  if (local < openFor) return 0;
  const into = local - openFor;
  const DUR = 0.12;
  if (into > DUR) return 0;
  // down then up
  return into < DUR / 2
    ? interpolate(into, [0, DUR / 2], [0, 1])
    : interpolate(into, [DUR / 2, DUR], [1, 0]);
};

/**
 * Mouth shape while speaking.
 *
 * This is NOT lip sync, deliberately. For many TTS voices and languages there
 * are no usable phoneme timings (whisper splits some scripts per glyph, so
 * even the word onsets are unusable). What this does is drive a plausible
 * open/close cadence at speech rate, which at reel scale is indistinguishable
 * from sync and cannot go out of sync with the audio the way bad phoneme data
 * would.
 *
 * Pass `speaking=false` for a listening character; their mouth stays closed.
 */
export const useTalk = (t, speaking, seed = 0) => {
  if (!speaking) return 0;
  const a = Math.sin((t + seed) * 15.5);
  const b = Math.sin((t + seed) * 9.1 + 1.7);
  return Math.max(0, (a * 0.6 + b * 0.4 + 1) / 2) * 0.9;
};

/* ────────────────────────────── the rig ────────────────────────────── */

/**
 * One person, drawn in a 100×220 local viewBox and scaled by `scale`.
 *
 * Geometry is intentionally simple: rounded torso, capsule limbs, circle head.
 * Detail lives in the SHADING (a darker side panel on the torso, a shadow under
 * the chin) rather than in outline complexity, because flat vector at reel scale
 * reads by silhouette and value, not by line work.
 */
export const Person = ({
  cast = CAST.father,
  x = 0, y = 0, scale = 1,
  headTurn = 0, headTilt = 0, lean = 0,
  armL = 8, armR = -8, elbowL = 0, elbowR = 0,
  blink = 0, mouth = 0, breathe = 0.5,
  smile = 0.35,
  flip = false,
  opacity = 1,
}) => {
  const P = cast;
  const H = P.height;

  // breathing lifts the chest and very slightly the head
  const chest = interpolate(breathe, [0, 1], [0, 2.2]);
  const headY = 52 - chest * 0.6;

  // head rotation: turn is yaw (drawn as horizontal offset of features), tilt is pitch
  const yaw = headTurn * 7;
  const pitch = headTilt * 5;

  const eyeY = headY - 4 + pitch;
  const eyeOpen = interpolate(blink, [0, 1], [5.2, 0.5]);
  const mouthH = interpolate(mouth, [0, 1], [1.6, 7.5]);
  const mouthW = interpolate(mouth, [0, 1], [11, 8.5]);

  /** One arm chain. `dir` mirrors it; drawn wherever it is called. */
  const Arm = ({ side }) => {
    const near = side === 'l';
    const ox = near ? 67 : 33;
    const dir = near ? 1 : -1;
    const sh = near ? armL : armR;
    const el = near ? elbowL : elbowR;
    const shoulderY = 104 - chest;
    const UPPER = 32;
    const FORE = 28;
    return (
      <g transform={`rotate(${dir * sh} ${ox} ${shoulderY})`}>
        <rect x={ox - 4.6} y={shoulderY} width="9.2" height={UPPER} rx="4.6" fill={P.top} />
        <g transform={`rotate(${dir * el} ${ox} ${shoulderY + UPPER})`}>
          <rect
            x={ox - 4.2} y={shoulderY + UPPER} width="8.4" height={FORE} rx="4.2"
            fill={P.topShade}
          />
          <circle cx={ox} cy={shoulderY + UPPER + FORE + 3} r="5.6" fill={P.skin.base} />
        </g>
      </g>
    );
  };

  return (
    <div style={{
      position: 'absolute', left: x, bottom: y, opacity,
      transform: `scale(${scale}) ${flip ? 'scaleX(-1)' : ''}`,
      transformOrigin: 'bottom center',
    }}>
      <svg width={100 * 1} height={220 * H} viewBox={`0 0 100 ${220}`} style={{ overflow: 'visible' }}>
        <g transform={`rotate(${lean * 2.2} 50 200)`}>

          {/* ── legs ──
              Start at y=148 so they tuck UNDER the torso's lower edge (which ends
              near 154). The first version started at 150 with the torso drawn on
              top, leaving a visible float gap at the hip. Drawn first so the
              torso overlaps them, which hides the joint. */}
          <rect x="38" y="148" width="10.5" height="60" rx="5.2" fill={P.bottom} />
          <rect x="51.5" y="148" width="10.5" height="60" rx="5.2" fill={P.bottom} />

          {/* far arm: behind the body */}
          <Arm side="r" />

          {/* ── torso ── */}
          <path
            d={`M34 ${96 - chest} q16 -8 32 0 l3 58 q-19 7 -38 0 z`}
            fill={P.top}
          />
          {/* value shading, not an outline: the lit/shadow split that makes a
              flat shape read as a body */}
          <path
            d={`M50 ${92 - chest} q18 -4 18 4 l4 58 q-11 4 -22 4 z`}
            fill={P.topShade}
            opacity="0.55"
          />

          {/* near arm: in FRONT of the body, so a raised forearm is visible

              Rendered as a function so the FAR arm can be drawn BEFORE the torso
              and the NEAR arm AFTER it. Both were behind the torso at first: the
              elbow sweep showed the fold direction was already correct —
              `el:128` does lift the hand to chin height — but the raised
              forearm was hidden INSIDE the body, so only the floating hand showed
              and the pose read as nothing. Draw order was the bug, not the angle.

              Anchored at the shoulder and mirrored per side. 0deg hangs straight
              down; positive `sh` swings outward, positive `el` folds the forearm
              up toward the face. */}
          <Arm side="l" />

          {/* ── neck ──
              Short: 7px, not 12. Adults at 12 read as giraffes on the test sheet.
              Drawn before the head so the head's circle covers its top edge. */}
          <rect x="45" y={headY + 18} width="10" height="8" rx="3.6" fill={P.skin.shade} />

          {/* ── head ── */}
          <g transform={`translate(${yaw} ${pitch})`}>
            <circle cx="50" cy={headY} r="22" fill={P.skin.base} />
            {/* chin/jaw shadow — cheap depth */}
            <path d={`M32 ${headY + 6} q18 14 36 0 q-18 20 -36 0 z`} fill={P.skin.shade} opacity="0.35" />

            {/* hair */}
            {P.hairStyle === 'short' && (
              <path d={`M28 ${headY - 6} q4 -20 22 -20 q18 0 22 20 q-8 -9 -22 -9 q-14 0 -22 9 z`} fill={P.hair} />
            )}
            {P.hairStyle === 'bun' && (
              <>
                <path d={`M28 ${headY - 5} q4 -21 22 -21 q18 0 22 21 q-8 -10 -22 -10 q-14 0 -22 10 z`} fill={P.hair} />
                <circle cx="50" cy={headY - 27} r="9" fill={P.hair} />
              </>
            )}
            {P.hairStyle === 'braid' && (
              <>
                <path d={`M28 ${headY - 5} q4 -21 22 -21 q18 0 22 21 q-8 -10 -22 -10 q-14 0 -22 10 z`} fill={P.hair} />
                <rect x="46" y={headY + 14} width="8" height="26" rx="4" fill={P.hair} />
              </>
            )}

            {/* eyes — the blink closes them by squashing height */}
            <ellipse cx="41" cy={eyeY} rx="3.1" ry={eyeOpen / 2} fill="#1A1206" />
            <ellipse cx="59" cy={eyeY} rx="3.1" ry={eyeOpen / 2} fill="#1A1206" />

            {/* brows — a couple of degrees of tilt carries most of the expression */}
            <rect
              x="36" y={eyeY - 9} width="10" height="2.4" rx="1.2" fill={P.hair}
              transform={`rotate(${-3 - smile * 3} 41 ${eyeY - 8})`}
            />
            <rect
              x="54" y={eyeY - 9} width="10" height="2.4" rx="1.2" fill={P.hair}
              transform={`rotate(${3 + smile * 3} 59 ${eyeY - 8})`}
            />

            {/* mouth: an open ellipse while talking, a smile curve while quiet */}
            {mouth > 0.06 ? (
              <ellipse cx="50" cy={headY + 11} rx={mouthW / 2} ry={mouthH / 2} fill="#5B2118" />
            ) : (
              <path
                d={`M${50 - mouthW / 2} ${headY + 10} q${mouthW / 2} ${4 + smile * 5} ${mouthW} 0`}
                stroke="#5B2118" strokeWidth="2.4" fill="none" strokeLinecap="round"
              />
            )}
          </g>
        </g>
      </svg>
    </div>
  );
};

/* ─────────────────────── composed poses ─────────────────────── */

/**
 * Named poses. A pose is just the joint props, so it can be spread onto
 * <Person> and blended with `blendPose` when a character moves between them.
 *
 * Kept as data rather than components so a spec can name a pose on a measured
 * onset — the same discipline as the diagram beats.
 */
export const POSE = {
  // Both sides take POSITIVE values — the rig mirrors them (see the arms
  // block). 0 = hanging straight down; higher swings the arm outward and up.
  // Elbow positive = forearm folds inward toward the body.
  idle:      { armL: 6,   armR: 6,   elbowL: 6,  elbowR: 6,  lean: 0,     headTurn: 0,     headTilt: 0 },
  // reaching toward the child beside them: near arm out and folded down
  toChild:   { armL: 34,  armR: 8,   elbowL: 30, elbowR: 6,  lean: 0.4,   headTurn: 0.55,  headTilt: -0.35 },
  // presenting/offering — the advisor's pose, forearm level and open
  present:   { armL: 58,  armR: 10,  elbowL: 52, elbowR: 8,  lean: 0.08,  headTurn: 0.2,   headTilt: 0.1 },
  // hand to chin. Needs a BIG shoulder lift plus a near-full elbow fold, or the
  // hand lands on the chest and reads as nothing — the first test sheet showed
  // exactly that at armR:-78/elbowR:-64.
  // hand-to-chin uses the NEAR arm (L). Put it on the far arm and the torso
  // hides the forearm — verified with the elbow sweep. sh 46 / el 128 lands the
  // hand at the chin exactly.
  thinking:  { armL: 46,  armR: 6,   elbowL: 128, elbowR: 6,  lean: -0.08, headTurn: -0.22, headTilt: 0.22 },
  // writing at a desk: both forearms folded forward and down, head bowed
  writing:   { armL: 40,  armR: 40,  elbowL: 74, elbowR: 74, lean: 0.45,  headTurn: 0,     headTilt: -0.6 },
  lookUp:    { armL: 14,  armR: 14,  elbowL: 18, elbowR: 18, lean: 0.1,   headTurn: 0.12,  headTilt: 0.55 },
  celebrate: { armL: 152, armR: 152, elbowL: 26, elbowR: 26, lean: 0,     headTurn: 0,     headTilt: 0.45 },
  // open, reassuring — both arms slightly out, palms forward
  reassure:  { armL: 42,  armR: 42,  elbowL: 34, elbowR: 34, lean: 0.12,  headTurn: -0.2,  headTilt: 0.05 },
  // pointing at the diagram beside them
  pointTo:   { armL: 86,  armR: 8,   elbowL: 6,  elbowR: 6,  lean: 0.16,  headTurn: 0.4,   headTilt: 0.05 },
};

/** Linear blend between two poses. `k` 0..1. */
export const blendPose = (a, b, k) => {
  const out = {};
  for (const key of Object.keys(a)) {
    out[key] = a[key] + (b[key] - a[key]) * k;
  }
  return out;
};

/**
 * A ground shadow. Characters standing on nothing float; one soft ellipse is
 * enough to plant them, and it is much cheaper than any real lighting.
 */
export const Shadow = ({ x, y = 0, w = 90, opacity = 0.4 }) => (
  <div style={{
    position: 'absolute', left: x, bottom: y, width: w, height: w * 0.19,
    transform: 'translateX(-50%)',
    background: 'radial-gradient(ellipse at center, rgba(0,0,0,.55), transparent 70%)',
    opacity,
  }} />
);
