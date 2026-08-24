import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, Easing, spring } from 'remotion';
import { C, FONT, ZONE, BLOCK, blockHeight, slotX } from './theme.js';
import { Block } from './Block.jsx';
import { blocksAt, orderAt, smoothIndex, valueAt, sinceAt, enterT } from './resolve.js';

const EASE = Easing.bezier(0.65, 0, 0.35, 1);

export const Reel = ({ spec }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const steps = spec.steps;
  const n = spec.array.length;
  const min = Math.min(...spec.array);
  const max = Math.max(...spec.array);
  const values = spec.array.map((v) => ({ v, h: blockHeight(v, min, max) }));

  // ---- resolved state at this exact frame ----
  const states = blocksAt(steps, frame, n);
  const slots = orderAt(steps, frame, n, fps);
  const cursor = smoothIndex(steps, frame, 'cursor', fps);
  const low = smoothIndex(steps, frame, 'low', fps);
  const high = smoothIndex(steps, frame, 'high', fps);
  const expr = valueAt(steps, frame, 'expr');
  const exprSince = sinceAt(steps, frame, 'expr');
  const shout = valueAt(steps, frame, 'shout');
  const shoutSince = sinceAt(steps, frame, 'shout');
  const shoutKind = valueAt(steps, frame, 'shoutKind');
  const line = valueAt(steps, frame, 'line');
  const beamFound = valueAt(steps, frame, 'beamFound');

  const pulse = (frame / fps) / 1.5 % 1;          // shared 1.5s pulse phase
  const t = frame / fps;

  // ---- hook overlay ----
  const hookEnd = spec.hooks.length ? spec.hooks[spec.hooks.length - 1].out : 0;
  const hookOpacity = interpolate(t, [hookEnd, hookEnd + 0.4], [1, 0], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });

  // ---- payoff / final cards ----
  const payoffIn = interpolate(t, [spec.payoffAt - 0.35, spec.payoffAt], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const payoffOut = interpolate(t, [spec.finaleAt - 0.35, spec.finaleAt], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const payoffOpacity = Math.min(payoffIn, payoffOut);
  const finalOpacity = interpolate(t, [spec.finaleAt, spec.finaleAt + 0.35], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const stageOpacity = interpolate(t, [spec.payoffAt - 0.8, spec.payoffAt - 0.35], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // slow ambient aurora — guarantees no two frames are identical
  const auroraX = Math.sin(t / 19 * Math.PI * 2) * 3;
  const auroraY = Math.cos(t / 19 * Math.PI * 2) * 2;
  const auroraS = 1 + 0.06 * Math.sin(t / 19 * Math.PI * 2);

  const codeFont = spec.codeFont;

  return (
    <AbsoluteFill style={{ background: C.ground, fontFamily: FONT.mono, overflow: 'hidden' }}>
      {/* ambient aurora */}
      <AbsoluteFill style={{
        left: '-20%', top: '8%', width: '140%', height: '52%',
        background: `radial-gradient(ellipse 50% 60% at 30% 50%, ${C.violetDp}2E, transparent 70%),
                     radial-gradient(ellipse 45% 55% at 72% 45%, ${C.roseDp}22, transparent 70%)`,
        filter: 'blur(38px)',
        transform: `translate(${auroraX}%, ${auroraY}%) scale(${auroraS})`,
      }} />

      {/* ================= MAIN STAGE ================= */}
      <AbsoluteFill style={{ opacity: stageOpacity }}>
        {/* title */}
        <div style={{ position: 'absolute', top: ZONE.titleTop, width, textAlign: 'center', padding: '0 70px' }}>
          <div style={{
            fontFamily: FONT.sans, fontWeight: 800, fontSize: 92, letterSpacing: -2,
            color: C.textHi, textShadow: `0 0 60px ${C.violet}59`, lineHeight: 1,
          }}>{spec.title}</div>
          <div style={{ marginTop: 22, fontFamily: FONT.sans, fontSize: 36, lineHeight: 1.34, color: C.dimText }}>
            {spec.subtitle}
          </div>
          <div style={{ marginTop: 34, display: 'flex', justifyContent: 'center', gap: 26 }}>
            <Chip k="TIME" v={spec.complexity.time} color={C.violet} border={C.violetDp} />
            <Chip k="SPACE" v={spec.complexity.space} color={C.lime} border={C.limeDp} />
          </div>
        </div>

        {/* 3D scene */}
        <div style={{ position: 'absolute', top: ZONE.sceneTop, width, height: ZONE.sceneH, perspective: 1700 }}>
          <div style={{
            position: 'absolute', left: '50%', top: '50%',
            transform: 'translate(-50%,-50%) rotateX(20deg)', transformStyle: 'preserve-3d',
          }}>
            {/* rail */}
            <div style={{
              position: 'absolute', left: '50%', top: 118, width: 1020, height: 10,
              transform: 'translateX(-50%)', borderRadius: 6,
              background: `linear-gradient(90deg, transparent, ${C.dim} 8%, ${C.dim} 92%, transparent)`,
            }} />
            <div style={{
              position: 'absolute', left: '50%', top: 126, width: 1020, height: 2,
              transform: 'translateX(-50%)', filter: 'blur(1px)',
              background: `linear-gradient(90deg, transparent, ${C.violet}55 12%, ${C.violet}55 88%, transparent)`,
            }} />

            {/* ground glow under the inspected block */}
            {cursor.visible && cursor.value != null && (
              <div style={{
                position: 'absolute', left: slotX(cursor.value, n) - 130, top: 104,
                width: 260, height: 120, pointerEvents: 'none',
                background: `radial-gradient(ellipse at 50% 30%, ${beamFound ? C.lime : C.rose}66 0%, ${beamFound ? C.lime : C.rose}22 40%, transparent 72%)`,
              }} />
            )}

            {/* blocks — each Block anchors bottom:0, so put that origin exactly
                on the rail (top:118) or the row appears to float above it */}
            <div style={{ position: 'absolute', left: '50%', top: 118, transformStyle: 'preserve-3d' }}>
              {values.map((val, orig) => (
                <Block key={orig} value={val} index={Math.round(slots[orig])}
                  state={states[orig]} x={slotX(slots[orig], n)} pulse={pulse} />
              ))}
            </div>

            {/* cursor chevron — bobs, and clears a raised mid block */}
            {cursor.visible && cursor.value != null && (
              <div style={{
                position: 'absolute', left: slotX(cursor.value, n), top: -200,
                transform: `translateX(-50%) translateY(${Math.sin(t * 3.5) * 9}px)`,
              }}>
                <div style={{
                  width: 0, height: 0, marginLeft: -19,
                  borderLeft: '19px solid transparent', borderRight: '19px solid transparent',
                  borderTop: `26px solid ${beamFound ? C.lime : C.rose}`,
                  filter: `drop-shadow(0 0 18px ${beamFound ? C.lime : C.rose})`,
                }} />
                <div style={{
                  width: 64, height: 5, marginLeft: -32, marginTop: 10, borderRadius: 3,
                  background: beamFound ? C.lime : C.rose, opacity: 0.55,
                }} />
              </div>
            )}

            {/* markers hang below the index row, which sits at rail+62 */}
            <div style={{ position: 'absolute', left: '50%', top: 118 }}>
              <Marker label={spec.markerLabels.low} idx={low} n={n} color={C.violet} />
              <Marker label={spec.markerLabels.high} idx={high} n={n} color={C.violet} />
            </div>
          </div>
        </div>

        {/* expression */}
        {expr && (
          <div style={{
            position: 'absolute', top: ZONE.exprTop, width, textAlign: 'center',
            fontSize: 54, fontWeight: 700, color: C.textHi, fontVariantNumeric: 'tabular-nums',
            opacity: enterT(exprSince, fps), minHeight: 66,
            transform: `scale(${interpolate(enterT(exprSince, fps), [0, 1], [0.9, 1])})`,
          }} dangerouslySetInnerHTML={{ __html: expr }} />
        )}

        {/* shout */}
        {shout && (
          <div style={{
            position: 'absolute', top: ZONE.shoutTop, width, textAlign: 'center',
            fontFamily: FONT.sans, fontWeight: 800, fontSize: 74, letterSpacing: -1,
            color: shoutKind === 'green' ? C.lime : C.violet,
            opacity: enterT(shoutSince, fps, 0.25),
            transform: `scale(${spring({ frame: shoutSince, fps, config: { damping: 12, mass: 0.6 } })})`,
          }} dangerouslySetInnerHTML={{ __html: shout }} />
        )}

        {/* code */}
        <div style={{
          position: 'absolute', top: ZONE.codeTop, left: 46, width: 988,
          background: C.codeBg, border: `2px solid ${C.dim}`, borderRadius: 18,
          padding: '26px 0 28px', boxShadow: '0 22px 60px rgba(0,0,0,.6)',
        }}>
          {spec.code.map((src, i) => {
            const on = line === i;
            return (
              <div key={i} style={{
                display: 'flex', alignItems: 'flex-start', gap: 26,
                padding: `${codeFont >= 28 ? 5 : 3}px 34px`,
                fontSize: codeFont, lineHeight: 1.46, whiteSpace: 'pre', letterSpacing: -0.4,
                borderLeft: `5px solid ${on ? C.lime : 'transparent'}`,
                background: on ? `${C.lime}1A` : 'transparent',
              }}>
                <span style={{ color: on ? C.lime : C.dimText, fontSize: Math.round(codeFont * 0.84), minWidth: 34, textAlign: 'right', paddingTop: 4 }}>{i + 1}</span>
                <span style={{ color: on ? C.textHi : `${C.text}B3` }}
                  dangerouslySetInnerHTML={{ __html: highlight(src, on) }} />
              </div>
            );
          })}
        </div>
      </AbsoluteFill>

      {/* ================= HOOK OVERLAY ================= */}
      {hookOpacity > 0 && (
        <AbsoluteFill style={{
          opacity: hookOpacity,
          background: spec.hookLead
            ? `linear-gradient(180deg, ${C.ground}F2 0%, ${C.ground}D9 45%, ${C.ground}F2 100%)`
            : C.ground,
        }}>
          {spec.hooks.map((h, i) => {
            const inT = interpolate(t, [h.at, h.at + 0.3], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            const outT = interpolate(t, [h.out - 0.25, h.out], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            const o = Math.min(inT, outT);
            if (o <= 0) return null;
            const s = spring({ frame: Math.max(0, Math.round((t - h.at) * fps)), fps, config: { damping: 13, mass: 0.7 } });
            return (
              <div key={i} style={{
                position: 'absolute', top: h.top, width, textAlign: 'center', padding: '0 60px',
                fontFamily: FONT.sans, fontWeight: 800, fontSize: h.size, letterSpacing: -3,
                lineHeight: 0.96, color: C.textHi, opacity: o,
                transform: `scale(${interpolate(s, [0, 1], [1.25, 1])})`,
              }} dangerouslySetInnerHTML={{ __html: h.html }} />
            );
          })}
        </AbsoluteFill>
      )}

      {/* ================= PAYOFF ================= */}
      {payoffOpacity > 0 && (
        <AbsoluteFill style={{
          opacity: payoffOpacity, background: C.ground,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        }}>
          <div style={{ textAlign: 'center', marginBottom: 100 }}>
            <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: 8, color: C.lime, marginBottom: 26 }}>
              {spec.finale.payoffHead}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22, alignItems: 'center' }}>
              {spec.finale.payoffRows.map((r, i) => {
                const showAt = spec.payoffAt + 0.4 + i * 0.52;
                const o = interpolate(t, [showAt, showAt + 0.3], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
                return <div key={i} style={{ fontSize: 46, fontWeight: 700, color: C.lime, opacity: o }}
                  dangerouslySetInnerHTML={{ __html: r }} />;
              })}
            </div>
          </div>
          {(() => {
            const showAt = spec.payoffAt + 4.1;
            const s = spring({ frame: Math.max(0, Math.round((t - showAt) * fps)), fps, config: { damping: 12 } });
            const o = interpolate(t, [showAt, showAt + 0.2], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return (
              <>
                <div style={{
                  fontFamily: FONT.sans, fontWeight: 800, fontSize: 190, letterSpacing: -6,
                  color: C.violet, textShadow: `0 0 100px ${C.violet}73`,
                  opacity: o, transform: `scale(${interpolate(s, [0, 1], [1.3, 1])})`,
                }}>{spec.complexity.time}</div>
                <div style={{
                  fontSize: 40, fontWeight: 600, color: C.text, marginTop: 10,
                  opacity: interpolate(t, [showAt + 0.6, showAt + 1], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
                }}>{spec.finale.tagline}</div>
              </>
            );
          })()}
        </AbsoluteFill>
      )}

      {/* ================= FINAL ================= */}
      {finalOpacity > 0 && (
        <AbsoluteFill style={{
          opacity: finalOpacity, background: C.ground,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        }}>
          <FinalCard spec={spec} t={t} fps={fps} />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

const Chip = ({ k, v, color, border }) => (
  <div style={{
    display: 'flex', alignItems: 'center', gap: 14, padding: '15px 34px',
    borderRadius: 999, border: `2px solid ${border}`, background: `${C.surface}B3`,
    fontSize: 30, fontWeight: 700, color,
  }}>
    <span style={{ fontSize: 23, letterSpacing: 3, color: C.dimText }}>{k}</span> {v}
  </div>
);

const Marker = ({ label, idx, n, color }) => {
  if (!idx.visible || idx.value == null) return null;
  return (
    <div style={{
      position: 'absolute', left: slotX(idx.value, n), top: 84,
      transform: 'translateX(-50%)', textAlign: 'center',
      fontSize: 25, fontWeight: 800, letterSpacing: 3, color,
    }}>
      <span style={{ display: 'block', fontSize: 28, lineHeight: 1, marginBottom: 2 }}>▲</span>
      {label}
    </div>
  );
};

const FinalCard = ({ spec, t, fps }) => {
  const a = spec.finaleAt;
  const o = (d) => interpolate(t, [a + d, a + d + 0.3], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const ruleW = interpolate(t, [a + 1.05, a + 1.55], [0, 400], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <>
      <div style={{ fontSize: 118, opacity: o(0.15), marginBottom: 18 }}>{spec.finale.emoji}</div>
      <div style={{
        fontFamily: FONT.sans, fontWeight: 800, fontSize: 118, letterSpacing: -4,
        color: C.textHi, textShadow: `0 0 70px ${C.violet}4D`, opacity: o(0.45),
      }}>{spec.title}</div>
      <div style={{ width: ruleW, height: 4, background: C.violet, margin: '42px 0', borderRadius: 2 }} />
      <div style={{ fontSize: 46, fontWeight: 700, letterSpacing: 3, color: C.violet, opacity: o(1.55) }}>
        {spec.finale.formula}
      </div>
      <div style={{
        marginTop: 84, padding: '22px 52px', border: `2px solid ${C.dim}`, borderRadius: 14,
        background: C.surface, fontSize: 34, fontWeight: 600, color: C.text, opacity: o(2.35),
      }} dangerouslySetInnerHTML={{ __html: spec.finale.cta }} />
    </>
  );
};

function highlight(line, on) {
  const esc = line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return esc
    .replace(/\b(int|vector|bool|void|float|double|char|long|auto)\b/g, `<span style="color:#67E8F9">$1</span>`)
    .replace(/\b(while|for|if|else|return|def|break|continue)\b/g, `<span style="color:${C.violet}">$1</span>`)
    .replace(/\b(\d+)\b/g, `<span style="color:${C.rose}">$1</span>`);
}
