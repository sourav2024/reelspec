import React from 'react';
import { interpolate, Easing } from 'remotion';
import { C, BLOCK } from './theme.js';

/**
 * One extruded 3D block: front face + top face + right side.
 *
 * All state-driven motion (lift, scale, glow) is computed from a numeric
 * `pulse` and the state string, never from CSS transitions — so the frame is
 * fully determined by its inputs.
 */
export const Block = ({ value, index, state, x, pulse }) => {
  const h = value.h;
  const is = (k) => state.includes(k);

  const lift = is('found') ? -46 : is('mid') ? -34 : is('eliminated') ? 6 : 0;
  const scale = is('found') ? 1.12 : is('mid') ? 1.06 : is('eliminated') ? 0.92 : 1;
  const opacity = is('eliminated') ? 0.28 : 1;
  const sorted = is('sorted');

  // gentle idle breathing keeps in-range blocks alive between steps
  const breathe = is('active') && !is('mid') && !is('found')
    ? 1 + 0.06 * Math.sin(pulse * Math.PI * 2)
    : 1;

  let faceBg, topBg, sideBg, idxColor, glow;
  if (is('found') || sorted) {
    faceBg = `linear-gradient(170deg, ${C.lime}, ${C.limeDp})`;
    topBg = `linear-gradient(180deg, #D9F99D, ${C.lime})`;
    sideBg = `linear-gradient(170deg, ${C.limeDp}, #365314)`;
    idxColor = C.lime;
    glow = sorted ? 0 : 56 + 36 * Math.sin(pulse * Math.PI * 2);
  } else if (is('mid')) {
    faceBg = `linear-gradient(170deg, ${C.rose}, ${C.roseDp})`;
    topBg = `linear-gradient(180deg, #FDA4AF, ${C.rose})`;
    sideBg = `linear-gradient(170deg, ${C.roseDp}, #6B0D2A)`;
    idxColor = C.rose;
    glow = 40 + 22 * Math.sin(pulse * Math.PI * 2);
  } else if (is('scan')) {
    faceBg = `linear-gradient(170deg, ${C.red}, #7F1D3A)`;
    topBg = `linear-gradient(180deg, #FB7185, ${C.red})`;
    sideBg = `linear-gradient(170deg, #7F1D3A, #4A1024)`;
    idxColor = C.red;
    glow = 26;
  } else if (is('eliminated')) {
    faceBg = 'linear-gradient(170deg, #1C1428, #120C1B)';
    topBg = 'linear-gradient(180deg, #261B36, #180F24)';
    sideBg = 'linear-gradient(170deg, #150E1F, #0C0714)';
    idxColor = '#39294F';
    glow = 0;
  } else if (is('active')) {
    faceBg = `linear-gradient(170deg, ${C.violetDp}, #2A1650)`;
    topBg = `linear-gradient(180deg, ${C.violet}, ${C.violetDp})`;
    sideBg = 'linear-gradient(170deg, #3B1F6B, #22103D)';
    idxColor = C.violet;
    glow = 18;
  } else {
    faceBg = `linear-gradient(170deg, ${C.slate}, ${C.slateDp})`;
    topBg = `linear-gradient(180deg, ${C.slateTop}, #3B2B52)`;
    sideBg = 'linear-gradient(170deg, #2A1C3E, #170F22)';
    idxColor = C.dimText;
    glow = 0;
  }

  const faceColor = is('found') || sorted ? '#10240A'
    : is('mid') ? '#2A0410'
    : is('eliminated') ? '#4A3E5C'
    : is('active') ? '#EDE4FF' : C.textHi;

  return (
    <div
      style={{
        position: 'absolute',
        left: x - BLOCK.w / 2,
        // Parent origin sits ON the rail, so offset upward by the block's own
        // height: the base stays planted while taller values rise.
        top: -h,
        width: BLOCK.w,
        transformStyle: 'preserve-3d',
        transform: `translateY(${lift}px) scale(${scale})`,
        opacity,
      }}
    >
      {/* top face */}
      <div style={{
        position: 'absolute', left: 0, top: -BLOCK.topDepth, width: BLOCK.w, height: BLOCK.topDepth,
        transformOrigin: 'center bottom', transform: 'rotateX(66deg)',
        background: topBg, borderRadius: '3px 3px 0 0',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 21, fontWeight: 700, color: is('eliminated') ? '#3D3150' : '#2A1650',
        fontFamily: 'inherit',
      }}>{value.v}</div>

      {/* right side */}
      <div style={{
        position: 'absolute', right: -BLOCK.sideDepth, top: 0, width: BLOCK.sideDepth, height: h,
        transformOrigin: 'left center', transform: 'rotateY(58deg)',
        background: sideBg, borderRadius: '0 4px 4px 0',
      }} />

      {/* front face */}
      <div style={{
        position: 'relative', width: BLOCK.w, height: h, borderRadius: 4,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 40, fontWeight: 800, letterSpacing: -1,
        fontVariantNumeric: 'tabular-nums',
        color: faceColor, background: faceBg,
        filter: `brightness(${breathe})`,
        boxShadow: glow
          ? `0 0 ${glow}px ${is('found') || sorted ? C.lime : is('mid') ? C.rose : C.violet}99, inset 0 1px 0 rgba(255,255,255,.2)`
          : 'inset 0 1px 0 rgba(255,255,255,.10)',
      }}>{value.v}</div>

      {/* contact shadow */}
      <div style={{
        position: 'absolute', left: '50%', bottom: -16, width: 118, height: 20, marginLeft: -59,
        background: 'radial-gradient(ellipse, rgba(0,0,0,.6), transparent 70%)',
        opacity: is('eliminated') ? 0.2 : 1,
      }} />

      {/* index label — sits just under the rail; the LOW/HIGH markers hang
          lower still (Reel's Marker, top:84 below the rail) so they never
          overlap */}
      <div style={{
        position: 'absolute', left: '50%', bottom: -62, transform: 'translateX(-50%)',
        fontSize: 24, fontWeight: 600, color: idxColor,
      }}>{index}</div>
    </div>
  );
};
