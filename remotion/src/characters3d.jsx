import React, { useMemo } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CAST } from './characters.jsx';

/**
 * 3D character rig — the stylised low-poly upgrade of `characters.jsx`.
 *
 * ── WHY PROCEDURAL PRIMITIVES AND NOT GLB MODELS ────────────────────────────
 * The 2D rig's constraints still hold: modest hardware, possibly commercial
 * output, and the whole pipeline's discipline is that a pose is PLAIN DATA
 * timed to a measured voiceover onset. So the 3D rig keeps all three
 * properties:
 *
 *   * no binary assets, no downloads, no licence question per file — every
 *     body part is a three.js primitive built in code;
 *   * flat-shaded low-poly (7-segment spheres/cylinders), which is a deliberate
 *     STYLE — the crisp facet look — not a compromise; photoreal is a job for
 *     an entirely different toolchain;
 *   * <Person3D> takes THE SAME PROPS as <Person> (headTurn, headTilt, lean,
 *     armL/R, elbowL/R, blink, mouth, breathe, smile, flip, cast), so POSE,
 *     blendPose, useBreathe, useBlink and useTalk from characters.jsx drive it
 *     unchanged. The reel code that poses the 2D family poses this one.
 *
 * What 3D adds over the SVG rig: real perspective, a body that can actually
 * YAW toward another figure (the `yaw` prop — the one prop with no 2D
 * equivalent), and lighting that models the figures instead of a painted
 * shade panel.
 *
 * RENDERING: pass `--gl=angle` to every `remotion render` and `remotion still`
 * or WebGL fails headless.
 *
 * ── COORDINATES ─────────────────────────────────────────────────────────────
 * 1 unit = 100px of the 2D rig's viewBox, so an adult is ~2.2 units tall and
 * every length below is the 2D measurement /100 (UPPER arm 32px -> 0.32).
 * y up, ground at y=0, camera looks down -z.
 *
 * Arm sign convention was established EMPIRICALLY (colour-coded sweep vs the
 * 2D rig), not derived from SVG transform algebra — the algebra misled twice.
 * See the comment on Arm3D for the semantics.
 */

const D2R = Math.PI / 180;

/* ────────────────────────── materials ────────────────────────── */

// Flat shading is the low-poly look; DoubleSide so `flip` (scale.x = -1,
// which inverts winding) never culls a character inside-out.
const mat = (color) =>
  new THREE.MeshStandardMaterial({
    color, flatShading: true, side: THREE.DoubleSide, roughness: 0.85, metalness: 0,
  });

/** One material set per cast member, memoised — geometry is shared anyway. */
const useCastMats = (P) => useMemo(() => ({
  skin: mat(P.skin.base),
  skinShade: mat(P.skin.shade),
  hair: mat(P.hair),
  top: mat(P.top),
  topShade: mat(P.topShade),
  bottom: mat(P.bottom),
  dark: mat('#1A1206'),
  mouth: mat('#5B2118'),
}), [P]);

/* ────────────────────────── shared geometry ────────────────────────── */
/* Built once at module scope; scale/position vary per use. Segment counts are
   the style: 7 around, 5 up — enough to read as a body, few enough to facet. */

const GEO = {
  head: new THREE.SphereGeometry(0.30, 8, 6),
  hairCap: new THREE.SphereGeometry(0.325, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.52),
  bun: new THREE.SphereGeometry(0.10, 6, 4),
  braid: new THREE.CylinderGeometry(0.05, 0.035, 0.42, 5),
  eye: new THREE.SphereGeometry(0.034, 6, 4),
  brow: new THREE.BoxGeometry(0.11, 0.024, 0.02),
  mouthOpen: new THREE.SphereGeometry(0.05, 6, 4),
  smile: new THREE.TorusGeometry(0.062, 0.013, 4, 8, Math.PI * 0.85),
  neck: new THREE.CylinderGeometry(0.055, 0.06, 0.10, 6),
  torso: new THREE.CylinderGeometry(0.21, 0.165, 0.72, 7),
  hip: new THREE.CylinderGeometry(0.165, 0.14, 0.16, 7),
  upperArm: new THREE.CylinderGeometry(0.047, 0.042, 0.32, 6),
  foreArm: new THREE.CylinderGeometry(0.042, 0.038, 0.28, 6),
  hand: new THREE.SphereGeometry(0.056, 6, 4),
  leg: new THREE.CylinderGeometry(0.055, 0.05, 0.62, 6),
  foot: new THREE.BoxGeometry(0.12, 0.06, 0.17),
  shadow: new THREE.CircleGeometry(0.5, 16),
};

/* ────────────────────────── one arm chain ────────────────────────── */

const Arm3D = ({ dir, sh, el, mats }) => {
  // Sign semantics established with the colour-coded sweep against the 2D
  // rig: positive sh swings the arm OUTWARD (reassure opens both arms),
  // positive el folds the forearm back INWARD — the opposite sense — which is
  // what lands thinking's hand at the chin instead of behind the back.
  //
  // The elbow also pitches forward in proportion to the fold (rotation.x), so
  // a big fold arcs the forearm IN FRONT of the chest — the 3D answer to the
  // 2D rig's draw-order bug, where the folded forearm vanished inside the
  // torso. A real hand-to-chin is in front of the face anyway.
  return (
    <group
      position={[dir * 0.235, 1.42, 0.05]}
      rotation={[-0.10, 0, dir * sh * D2R]}
    >
      <mesh geometry={GEO.upperArm} material={mats.top} position={[0, -0.16, 0]} />
      <group position={[0, -0.32, 0]} rotation={[-el * D2R * 0.22, 0, -dir * el * D2R]}>
        <mesh geometry={GEO.foreArm} material={mats.topShade} position={[0, -0.14, 0]} />
        <mesh geometry={GEO.hand} material={mats.skin} position={[0, -0.30, 0]} />
      </group>
    </group>
  );
};

/* ────────────────────────── the rig ────────────────────────── */

/**
 * Same prop contract as the 2D <Person> (spread a POSE straight in), plus:
 *   x, z      world position on the ground plane
 *   yaw       whole-body turn in radians — the reason to be in 3D at all
 *   scale     overall size; multiplied by cast.height like the 2D rig
 */
export const Person3D = ({
  cast = CAST.father,
  x = 0, z = 0, yaw = 0, scale = 1,
  headTurn = 0, headTilt = 0, lean = 0,
  armL = 8, armR = -8, elbowL = 0, elbowR = 0,
  blink = 0, mouth = 0, breathe = 0.5, smile = 0.35,
  flip = false,
}) => {
  const mats = useCastMats(cast);
  const s = scale * cast.height;

  const chest = breathe * 0.022;          // 2D: 2.2px of chest rise
  const headY = 1.68 + chest * 0.6;
  const eyeOpen = 1 - blink * 0.88;
  const mouthH = 0.35 + mouth * 1.3;      // scales GEO.mouthOpen
  const mouthW = 1.1 - mouth * 0.25;

  return (
    <group position={[x, 0, z]} rotation={[0, yaw, 0]} scale={[flip ? -s : s, s, s]}>
      <group rotation={[0, 0, lean * 2.2 * D2R]}>

        {/* legs + feet */}
        <mesh geometry={GEO.leg} material={mats.bottom} position={[-0.095, 0.36, 0]} />
        <mesh geometry={GEO.leg} material={mats.bottom} position={[0.095, 0.36, 0]} />
        <mesh geometry={GEO.foot} material={mats.dark} position={[-0.095, 0.03, 0.03]} />
        <mesh geometry={GEO.foot} material={mats.dark} position={[0.095, 0.03, 0.03]} />

        {/* hips + torso; the torso lifts with breath like the 2D chest path */}
        <mesh geometry={GEO.hip} material={mats.bottom} position={[0, 0.72, 0]} />
        <mesh
          geometry={GEO.torso} material={mats.top}
          position={[0, 1.10 + chest, 0]} scale={[1, 1 + chest, 1]}
        />

        {/* arms — no draw-order dance in 3D; depth does it */}
        <Arm3D dir={1} sh={armL} el={elbowL} mats={mats} />
        <Arm3D dir={-1} sh={armR} el={elbowR} mats={mats} />

        {/* neck, short for the same giraffe reason as the 2D rig */}
        <mesh geometry={GEO.neck} material={mats.skinShade} position={[0, 1.46, 0]} />

        {/* head — real yaw and pitch, not a feature offset */}
        <group position={[0, headY, 0]} rotation={[-headTilt * 0.35, headTurn * 0.55, 0]}>
          <mesh geometry={GEO.head} material={mats.skin} />

          {/* hair */}
          {cast.hairStyle === 'short' && (
            <mesh geometry={GEO.hairCap} material={mats.hair} position={[0, 0.015, -0.03]} rotation={[-0.22, 0, 0]} />
          )}
          {cast.hairStyle === 'bun' && (
            <>
              <mesh geometry={GEO.hairCap} material={mats.hair} position={[0, 0.015, -0.03]} rotation={[-0.22, 0, 0]} />
              <mesh geometry={GEO.bun} material={mats.hair} position={[0, 0.30, -0.12]} />
            </>
          )}
          {cast.hairStyle === 'braid' && (
            <>
              <mesh geometry={GEO.hairCap} material={mats.hair} position={[0, 0.015, -0.03]} rotation={[-0.22, 0, 0]} />
              <mesh geometry={GEO.braid} material={mats.hair} position={[0, -0.16, -0.24]} rotation={[0.25, 0, 0]} />
            </>
          )}

          {/* eyes — blink squashes them, same as the 2D ellipse */}
          <mesh geometry={GEO.eye} material={mats.dark} position={[-0.105, 0.02, 0.265]} scale={[1, eyeOpen, 0.6]} />
          <mesh geometry={GEO.eye} material={mats.dark} position={[0.105, 0.02, 0.265]} scale={[1, eyeOpen, 0.6]} />

          {/* brows carry the expression, a few degrees each */}
          <mesh geometry={GEO.brow} material={mats.hair} position={[-0.105, 0.115, 0.27]} rotation={[0, 0, (3 + smile * 3) * D2R]} />
          <mesh geometry={GEO.brow} material={mats.hair} position={[0.105, 0.115, 0.27]} rotation={[0, 0, -(3 + smile * 3) * D2R]} />

          {/* mouth: open ellipsoid while talking, a torus-arc smile while quiet */}
          {mouth > 0.06 ? (
            <mesh
              geometry={GEO.mouthOpen} material={mats.mouth}
              position={[0, -0.115, 0.255]} scale={[mouthW, mouthH, 0.5]}
            />
          ) : (
            <mesh
              geometry={GEO.smile} material={mats.mouth}
              position={[0, -0.075 - smile * 0.02, 0.262]}
              rotation={[0, 0, Math.PI + (Math.PI - Math.PI * 0.85) / 2]}
              scale={[1, 0.55 + smile * 0.7, 0.5]}
            />
          )}
        </group>
      </group>

      {/* ground shadow — a flat dark disc plants the figure, same job as
          the 2D <Shadow>, and reads right in the faceted style */}
      <mesh
        geometry={GEO.shadow} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}
        scale={[0.65, 0.35, 1]}
      >
        <meshBasicMaterial color="#000000" transparent opacity={0.32} depthWrite={false} />
      </mesh>
    </group>
  );
};

/* ────────────────────────── the stage ────────────────────────── */

/**
 * A ready-lit stage: canvas, camera, and a three-light setup tuned for a dark
 * navy-ish ground. Children are Person3D figures (and any prop meshes).
 *
 * Camera sits at chest height a few units back with a mild lens (34°), which
 * keeps three figures in frame without wide-angle stretch at the edges.
 *
 * Camera is set imperatively every render: the declarative `camera` prop was
 * silently NOT applied through ThreeCanvas (the pose test sheet showed every
 * figure framed from y=0 with the head cropped above the canvas), so the
 * position/fov are forced here where nothing can drop them.
 */
const StageCamera = ({ y = 1.12, z = 5.0, lookY = 1.0, fov = 34 }) => {
  const { camera } = useThree();
  camera.position.set(0, y, z);
  camera.fov = fov;
  camera.near = 0.1;
  camera.far = 50;
  camera.lookAt(0, lookY, 0);
  camera.updateProjectionMatrix();
  return null;
};

export const Stage3D = ({ width, height, camY, camZ, lookY, fov, children }) => (
  <ThreeCanvas
    width={width} height={height}
    style={{ width, height }}
  >
    <StageCamera y={camY} z={camZ} lookY={lookY} fov={fov} />
    {/* warm key from front-left, cool ambient so shadow sides stay blue-ish
        instead of black — the 3D version of the 2D palette's warm-on-dark */}
    <ambientLight intensity={0.85} color="#cdd8ee" />
    <directionalLight position={[-2.5, 4, 4]} intensity={2.1} color="#ffe9cf" />
    <directionalLight position={[3, 2, -2]} intensity={0.7} color="#8fb2e8" />
    {children}
  </ThreeCanvas>
);
