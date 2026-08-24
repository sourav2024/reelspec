import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring } from 'remotion';
import { C, FONT } from './theme.js';
import {
  win, Backdrop, AudioTrack, SeriesBadge, ActBanner, Caption, SignOffCard, CAP_LEAD,
} from './shell.jsx';
import { CAST, POSE, blendPose, useBreathe, useBlink, useTalk } from './characters.jsx';
import { Person3D, Stage3D } from './characters3d.jsx';

/**
 * The reference synthetic-reel component. Copy this SHAPE:
 *   - each visual group is an IIFE gated on win(t, beat.t, beat.out)
 *   - colors ONLY from theme.js `C`, fonts from FONT — never hardcoded hex
 *   - every time anchor comes from the spec (which cites measured onsets)
 *   - layout budget: content lives between y=380 and y=1560; the caption band
 *     owns the bottom ~360px and the act banner sits at y=168
 *   - the shell owns the frame (badge, banner, captions, sign-off); only the
 *     middle is per-topic
 */
export const PipelineDemoReel = ({ spec }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const t = frame / fps;

  const beat = (kind) => spec.beats.find((b) => b.kind === kind);
  const act = [...spec.acts].reverse().find((a) => t >= a.t && t < a.out);
  const cap = [...spec.captions].reverse().find((c) => t >= c.t - CAP_LEAD && t < c.out);
  const M = spec.moments;

  const pop = (at) =>
    spring({ frame: Math.max(0, Math.round((t - at) * fps)), fps, config: { damping: 13, mass: 0.5 } });

  return (
    <AbsoluteFill style={{ background: C.ground, fontFamily: FONT.sans, overflow: 'hidden' }}>
      <Backdrop />
      <AudioTrack src={spec.audio} />

      <SeriesBadge t={t} fps={fps} beat={beat('badge')} main={spec.badge.main} sub={spec.badge.sub} />
      <ActBanner t={t} fps={fps} act={act} width={width} />

      {/* ── hook: three counters ── */}
      {(() => {
        const b = beat('hook');
        const o = win(t, b.t, b.out, 0.3);
        if (o <= 0) return null;
        const rows = [
          { n: '0', label: 'CAMERAS', at: 0.20, col: C.rose },
          { n: '0', label: 'STOCK CLIPS', at: M.everyFrame, col: C.rose },
          { n: '1', label: 'SPEC FILE', at: M.rendered, col: C.lime },
        ];
        return (
          <div style={{ position: 'absolute', top: 560, width, opacity: o, display: 'flex', flexDirection: 'column', gap: 46, alignItems: 'center' }}>
            {rows.map((r) => {
              const s = pop(r.at);
              if (t < r.at) return <div key={r.label} style={{ height: 130 }} />;
              return (
                <div key={r.label} style={{
                  display: 'flex', alignItems: 'baseline', gap: 30,
                  transform: `scale(${interpolate(s, [0, 1], [1.3, 1])})`,
                }}>
                  <span style={{ fontSize: 130, fontWeight: 800, color: r.col, textShadow: `0 0 60px ${r.col}66` }}>{r.n}</span>
                  <span style={{ fontSize: 52, fontWeight: 800, letterSpacing: 4, color: C.textHi }}>{r.label}</span>
                </div>
              );
            })}
          </div>
        );
      })()}

      {/* ── the spec file ── */}
      {(() => {
        const b = beat('specfile');
        const o = win(t, b.t, b.out, 0.3);
        if (o <= 0) return null;
        return (
          <div style={{
            position: 'absolute', top: 480, left: 90, width: 900, opacity: o,
            background: C.codeBg, border: `2px solid ${C.dim}`, borderRadius: 20,
            padding: '38px 46px', fontFamily: FONT.mono,
            boxShadow: '0 22px 60px rgba(0,0,0,.6)',
          }}>
            <div style={{ fontSize: 30, color: C.dimText, marginBottom: 24 }}>specs/pipeline-demo.js</div>
            {spec.specLines.map((l, i) => (
              <div key={i} style={{
                fontSize: 36, lineHeight: 1.9, color: i === 1 ? C.lime : C.text,
                opacity: t >= l.t ? 1 : 0.08,
              }}>{l.text}</div>
            ))}
          </div>
        );
      })()}

      {/* ── step 1: the measured waveform ── */}
      {(() => {
        const b = beat('measure');
        const o = win(t, b.t, b.out, 0.3);
        if (o <= 0) return null;
        const N = 46;
        const playX = interpolate(t, [b.t, b.out], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        return (
          <div style={{ position: 'absolute', top: 560, left: 90, width: 900, height: 420, opacity: o }}>
            {/* deterministic bars — pseudo-random from index, never Math.random */}
            <div style={{ position: 'absolute', top: 90, width: 900, height: 220, display: 'flex', alignItems: 'center', gap: 6 }}>
              {Array.from({ length: N }, (_, i) => {
                const h = 30 + Math.abs(Math.sin(i * 12.9898) * 170);
                const lit = i / N <= playX;
                return <div key={i} style={{
                  width: (900 - 6 * (N - 1)) / N, height: h, borderRadius: 4,
                  background: lit ? C.violet : C.dim,
                }} />;
              })}
            </div>
            {/* measured-onset chips pop above the bar they belong to */}
            {spec.onsetChips.map((c) => {
              if (t < c.at) return null;
              const s = pop(c.at);
              const x = interpolate(c.at, [b.t, b.out], [0, 860]);
              return (
                <div key={c.label} style={{
                  position: 'absolute', top: 0, left: x,
                  transform: `translateX(-50%) scale(${interpolate(s, [0, 1], [1.4, 1])})`,
                  padding: '8px 22px', borderRadius: 999,
                  background: `${C.ground}EE`, border: `3px solid ${C.lime}`,
                  fontSize: 32, fontWeight: 800, color: C.lime, fontFamily: FONT.mono,
                }}>{c.label}</div>
              );
            })}
            <div style={{ position: 'absolute', top: 340, width: 900, textAlign: 'center', fontSize: 32, fontWeight: 700, color: C.dimText }}>
              find-onset.py — the start of every word, measured
            </div>
          </div>
        );
      })()}

      {/* ── step 2: captions snap onto the timeline ── */}
      {(() => {
        const b = beat('pin');
        const o = win(t, b.t, b.out, 0.3);
        if (o <= 0) return null;
        const chips = [
          { label: 'CAPTION', at: M.pins, slot: 0 },
          { label: 'GESTURE', at: M.toTimes, slot: 1 },
          { label: 'DIAGRAM', at: M.spoken, slot: 2 },
        ];
        return (
          <div style={{ position: 'absolute', top: 600, left: 90, width: 900, height: 360, opacity: o }}>
            {/* the ruler */}
            <div style={{ position: 'absolute', top: 250, width: 900, height: 8, borderRadius: 4, background: C.dim }} />
            {[0, 1, 2, 3].map((i) => (
              <div key={i} style={{
                position: 'absolute', top: 230, left: 60 + i * 260, width: 6, height: 48,
                borderRadius: 3, background: C.violet,
              }} />
            ))}
            {chips.map((c) => {
              if (t < c.at) return null;
              const s = pop(c.at);
              const y = interpolate(s, [0, 1], [-200, 0]);
              const landed = s > 0.85;
              // resting top puts the chip's bottom edge ON the tick it pins to
              return (
                <div key={c.label} style={{
                  position: 'absolute', top: 164 + y, left: 193 + c.slot * 260,
                  transform: 'translateX(-50%)',
                  padding: '14px 26px', borderRadius: 12,
                  background: landed ? `${C.lime}22` : C.surface,
                  border: `3px solid ${landed ? C.lime : C.dim}`,
                  fontSize: 30, fontWeight: 800, color: landed ? C.lime : C.text,
                }}>{c.label}</div>
              );
            })}
            {t >= M.already && (
              <div style={{
                position: 'absolute', top: 320, width: 900, textAlign: 'center',
                fontSize: 40, fontWeight: 800, color: C.lime,
                transform: `scale(${interpolate(pop(M.already), [0, 1], [1.25, 1])})`,
              }}>locked to the voice 🔒</div>
            )}
          </div>
        );
      })()}

      {/* ── step 3: the render graph ── */}
      {(() => {
        const b = beat('render');
        const o = win(t, b.t, b.out, 0.3);
        if (o <= 0) return null;
        const nodes = [
          { label: 'SPEC', at: b.t, col: C.violet },
          { label: 'RENDERER', at: M.draws, col: C.rose },
          { label: 'MP4', at: M.sameInput, col: C.lime },
        ];
        return (
          <div style={{ position: 'absolute', top: 640, width, opacity: o, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 34 }}>
            {nodes.map((n, i) => {
              const on = t >= n.at;
              const s = pop(n.at);
              return (
                <React.Fragment key={n.label}>
                  {i > 0 && (
                    <div style={{ fontSize: 60, fontWeight: 800, color: on ? n.col : C.dim }}>→</div>
                  )}
                  <div style={{
                    padding: '34px 44px', borderRadius: 20,
                    background: on ? `${n.col}1E` : C.surface,
                    border: `4px solid ${on ? n.col : C.dim}`,
                    fontSize: 46, fontWeight: 800, fontFamily: FONT.mono,
                    color: on ? n.col : C.dimText,
                    transform: on ? `scale(${interpolate(s, [0, 1], [1.15, 1])})` : 'none',
                    boxShadow: on ? `0 0 50px ${n.col}44` : 'none',
                  }}>{n.label}</div>
                </React.Fragment>
              );
            })}
          </div>
        );
      })()}

      {/* ── the character beat: the 3D cast, posed from data ── */}
      {(() => {
        const b = beat('chars');
        const o = win(t, b.t, b.out, 0.3);
        if (o <= 0) return null;
        // the child celebrates on "just geometry" — a gesture on a measured onset
        const cheer = interpolate(t, [M.geometry, M.geometry + 0.5], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        const childPose = blendPose(POSE.idle, POSE.celebrate, cheer);
        return (
          <div style={{ position: 'absolute', top: 520, left: (width - 760) / 2, width: 760, height: 470, opacity: o }}>
            <Stage3D width={760} height={470} camZ={4.2} lookY={1.02}>
              <Person3D
                cast={CAST.mother} x={-1.35} yaw={0.5} flip
                {...POSE.reassure} smile={0.55}
                breathe={useBreathe(t, 3.6, 0.4)} blink={useBlink(t, 1)} mouth={0}
              />
              <Person3D
                cast={CAST.child} x={0.02} z={0.25}
                {...childPose} smile={0.6}
                breathe={useBreathe(t, 2.9, 1.1)} blink={useBlink(t, 2)} mouth={0}
              />
              <Person3D
                cast={CAST.father} x={1.35} yaw={-0.5}
                {...POSE.present} smile={0.5}
                breathe={useBreathe(t, 3.2, 2.2)} blink={useBlink(t, 3)}
                mouth={useTalk(t, true, 0)}
              />
            </Stage3D>
            <div style={{
              position: 'absolute', bottom: -70, width: 760, textAlign: 'center',
              fontSize: 32, fontWeight: 700, color: C.dimText, fontFamily: FONT.mono,
            }}>{'<Person3D {...POSE.celebrate} />'}</div>
          </div>
        );
      })()}

      <Caption t={t} fps={fps} cap={cap} width={width} signoffBeat={beat('signoff')} />
      <SignOffCard
        t={t} fps={fps} beat={beat('signoff')}
        line2At={spec.signoff.line2At} handleAt={spec.signoff.handleAt}
        initial={spec.signoff.initial} name={spec.signoff.name}
        role={spec.signoff.role} tagline={spec.signoff.tagline} handle={spec.signoff.handle}
      />
    </AbsoluteFill>
  );
};
