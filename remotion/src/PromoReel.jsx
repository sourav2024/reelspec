import React from 'react';
import {
  AbsoluteFill, Img, OffthreadVideo, staticFile,
  useCurrentFrame, useVideoConfig, interpolate, spring, Easing,
} from 'remotion';
import { C, FONT } from './theme.js';
import {
  win, Backdrop, AudioTrack, SeriesBadge, ActBanner, Caption, CAP_LEAD,
} from './shell.jsx';

/**
 * The promo reel for reelspec — built with reelspec.
 *
 * Same discipline as any other reel here: the shell owns the frame, every
 * anchor comes from the spec (which cites measured onsets), each act is an
 * IIFE gated on win(), and colors come from theme.js. The only thing new is
 * that two acts show REAL captured evidence — the repo screenshots in
 * public/promo/ and the finished pipeline-demo mp4 itself.
 */

/** A window-chrome frame — used for the terminal and the screenshot shots. */
const Chrome = ({ title, children, style }) => (
  <div style={{
    borderRadius: 18, overflow: 'hidden', border: `2px solid ${C.dim}`,
    background: C.codeBg, boxShadow: '0 30px 90px rgba(0,0,0,.75)', ...style,
  }}>
    <div style={{
      height: 54, background: C.surface, borderBottom: `2px solid ${C.dim}`,
      display: 'flex', alignItems: 'center', gap: 10, padding: '0 22px',
    }}>
      {[C.rose, '#F5B944', C.lime].map((c) => (
        <div key={c} style={{ width: 15, height: 15, borderRadius: 999, background: c, opacity: 0.85 }} />
      ))}
      <span style={{
        marginLeft: 14, fontFamily: FONT.mono, fontSize: 24, color: C.dimText,
      }}>{title}</span>
    </div>
    {children}
  </div>
);

/**
 * A cropped region of a screenshot, scaled to fill `w`. `crop` is in
 * fractions of the source image so the numbers survive a re-capture at a
 * different resolution.
 */
const CropShot = ({ src, crop, w, h, scale = 1, originX = 0.5, originY = 0.5 }) => (
  <div style={{ width: w, height: h, overflow: 'hidden', position: 'relative' }}>
    <div style={{
      position: 'absolute', inset: 0,
      transform: `scale(${scale})`, transformOrigin: `${originX * 100}% ${originY * 100}%`,
    }}>
      <Img
        src={staticFile(src)}
        style={{
          position: 'absolute',
          width: `${100 / crop.w}%`,
          left: `${(-crop.x / crop.w) * 100}%`,
          top: `${(-crop.y / crop.h) * 100 * (crop.h / crop.w) * (w / h) * (crop.w / crop.h)}%`,
          maxWidth: 'none',
        }}
      />
    </div>
  </div>
);

export const PromoReel = ({ spec }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;

  const beat = (kind) => spec.beats.find((b) => b.kind === kind);
  const act = [...spec.acts].reverse().find((a) => t >= a.t && t < a.out);
  const cap = [...spec.captions].reverse().find((c) => t >= c.t - CAP_LEAD && t < c.out);

  const pop = (at, damping = 13) =>
    spring({ frame: Math.max(0, Math.round((t - at) * fps)), fps, config: { damping, mass: 0.5 } });
  const fade = (at, dur = 0.3) =>
    interpolate(t, [at, at + dur], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ background: C.ground, fontFamily: FONT.sans, overflow: 'hidden' }}>
      <Backdrop />
      <AudioTrack src={spec.audio} />

      <SeriesBadge t={t} fps={fps} beat={beat('badge')} main={spec.badge.main} sub={spec.badge.sub} />
      <ActBanner t={t} fps={fps} act={act} width={width} />

      {/* ── 1. HOOK — the claim, typed into a terminal ── */}
      {(() => {
        const b = beat('hook');
        const o = win(t, b.t, b.out, 0.25);
        if (o <= 0) return null;
        const H = spec.hook;
        const typed = Math.round(interpolate(t, [H.typeFrom, H.typeTo], [0, H.line.length],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
        const caretOn = Math.floor(t * 2.6) % 2 === 0;
        return (
          <AbsoluteFill style={{ opacity: o }}>
            <div style={{ position: 'absolute', top: 430, width, padding: '0 66px' }}>
              <div style={{
                fontSize: 86, fontWeight: 800, letterSpacing: -3, lineHeight: 1.08,
                color: C.textHi, fontFamily: FONT.mono,
              }}>
                {H.line.slice(0, typed)}
                {t < H.line2At && caretOn && (
                  <span style={{ color: C.lime }}>▌</span>
                )}
              </div>
              {t >= H.line2At && (
                <div style={{
                  marginTop: 14, fontSize: 104, fontWeight: 800, letterSpacing: -4,
                  color: C.lime, fontFamily: FONT.mono,
                  textShadow: `0 0 60px ${C.lime}70`,
                  transform: `scale(${interpolate(pop(H.line2At), [0, 1], [1.18, 1])})`,
                  transformOrigin: 'left center',
                }}>{H.line2}{caretOn && <span style={{ opacity: 0.7 }}>▌</span>}</div>
              )}
              {t >= H.subAt && (
                <div style={{
                  marginTop: 34, fontSize: 40, fontWeight: 700, color: C.dimText,
                  opacity: fade(H.subAt, 0.25),
                }}>{H.sub}</div>
              )}
            </div>

            {/* the chain flashes in under the claim */}
            <div style={{
              position: 'absolute', top: 940, width,
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
            }}>
              {H.chain.map((c, i) => {
                if (t < c.at) return null;
                const s = pop(c.at, 12);
                return (
                  <React.Fragment key={c.label}>
                    {i > 0 && <div style={{ fontSize: 34, color: C.violet, opacity: 0.8 }}>↓</div>}
                    <div style={{
                      padding: '12px 30px', borderRadius: 12,
                      border: `2px solid ${C.violet}`, background: `${C.violetDp}22`,
                      fontFamily: FONT.mono, fontSize: 38, fontWeight: 700, color: C.textHi,
                      transform: `scale(${interpolate(s, [0, 1], [1.25, 1])})`,
                    }}>{c.label}</div>
                  </React.Fragment>
                );
              })}
            </div>
          </AbsoluteFill>
        );
      })()}

      {/* ── 2. PAIN — the manual workflow, struck through ── */}
      {(() => {
        const b = beat('pain');
        const o = win(t, b.t, b.out, 0.25);
        if (o <= 0) return null;
        const struck = t >= spec.painStrike;
        return (
          <div style={{
            position: 'absolute', top: 430, width, opacity: o,
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10,
          }}>
            {spec.pain.map((p, i) => {
              if (t < p.at) return null;
              const s = pop(p.at, 14);
              return (
                <React.Fragment key={p.label}>
                  {i > 0 && <div style={{ fontSize: 30, color: C.rose, opacity: 0.75 }}>↓</div>}
                  <div style={{
                    position: 'relative',
                    padding: '14px 40px', borderRadius: 12,
                    border: `2px solid ${struck ? C.dim : C.rose}`,
                    background: struck ? 'transparent' : `${C.roseDp}1E`,
                    fontSize: 44, fontWeight: 700,
                    color: struck ? C.dimText : C.text,
                    transform: `translateX(${interpolate(s, [0, 1], [-40, 0])}px)`,
                    opacity: struck ? 0.5 : 1,
                  }}>
                    {p.label}
                    {struck && (
                      <div style={{
                        position: 'absolute', left: 22, right: 22, top: '50%', height: 4,
                        background: C.rose, borderRadius: 2,
                        transform: `scaleX(${interpolate(t, [spec.painStrike, spec.painStrike + 0.35], [0, 1],
                          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })})`,
                        transformOrigin: 'left center',
                      }} />
                    )}
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        );
      })()}

      {/* ── 3. REVEAL — the name, then the pipeline ── */}
      {(() => {
        const b = beat('reveal');
        const o = win(t, b.t, b.out, 0.25);
        if (o <= 0) return null;
        const nameS = pop(b.t, 11);
        return (
          <AbsoluteFill style={{ opacity: o }}>
            <div style={{
              position: 'absolute', top: 300, width, textAlign: 'center',
              fontSize: 148, fontWeight: 800, letterSpacing: -6, color: C.textHi,
              textShadow: `0 0 90px ${C.violet}90`,
              transform: `scale(${interpolate(nameS, [0, 1], [1.3, 1])})`,
            }}>reelspec</div>

            <div style={{
              position: 'absolute', top: 500, width,
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
            }}>
              {spec.chain.map((c, i) => {
                if (t < c.at) return null;
                const s = pop(c.at, 12);
                const last = i === spec.chain.length - 1;
                const col = last ? C.lime : C.violet;
                return (
                  <React.Fragment key={c.label}>
                    {i > 0 && (
                      <div style={{
                        width: 4, height: 26, background: col, opacity: 0.65, borderRadius: 2,
                      }} />
                    )}
                    <div style={{
                      padding: '14px 36px', borderRadius: 14,
                      border: `3px solid ${col}`, background: `${last ? C.limeDp : C.violetDp}26`,
                      fontFamily: FONT.mono, fontSize: 42, fontWeight: 800, color: last ? C.lime : C.textHi,
                      boxShadow: `0 0 44px ${col}44`,
                      transform: `scale(${interpolate(s, [0, 1], [1.2, 1])})`,
                    }}>{c.label}</div>
                  </React.Fragment>
                );
              })}
            </div>
          </AbsoluteFill>
        );
      })()}

      {/* ── 4. SPEC — the real file, callouts on measured onsets ── */}
      {(() => {
        const b = beat('spec');
        const o = win(t, b.t, b.out, 0.25);
        if (o <= 0) return null;
        const S = spec.specShot;
        // slow push-in so a static screenshot never sits still
        const zoom = interpolate(t, [b.t, b.out], [1.0, 1.09],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad) });
        return (
          <AbsoluteFill style={{ opacity: o }}>
            <div style={{ position: 'absolute', top: 360, left: 60, width: 960 }}>
              <Chrome title="remotion/src/specs/pipeline-demo.js">
                <CropShot src={S.src} crop={S.crop} w={956} h={640} scale={zoom} originY={0.35} />
              </Chrome>
            </div>
            {S.callouts.map((c) => {
              if (t < c.at) return null;
              const s = pop(c.at, 12);
              const idx = S.callouts.indexOf(c);
              return (
                <div key={c.text} style={{
                  position: 'absolute', top: 1090 + idx * 96, width, textAlign: 'center',
                  transform: `scale(${interpolate(s, [0, 1], [1.15, 1])})`,
                }}>
                  <span style={{
                    display: 'inline-block', padding: '12px 32px', borderRadius: 999,
                    background: `${C.ground}EE`, border: `3px solid ${C.lime}`,
                    fontSize: 40, fontWeight: 800, color: C.lime,
                  }}>{c.text}</span>
                </div>
              );
            })}
          </AbsoluteFill>
        );
      })()}

      {/* ── 5. RENDER — the finished demo reel playing inside this one ── */}
      {(() => {
        const b = beat('render');
        const o = win(t, b.t, b.out, 0.25);
        if (o <= 0) return null;
        const R = spec.renderShot;
        const PH_W = 620, PH_H = 1102;   // 9:16 phone frame
        return (
          <AbsoluteFill style={{ opacity: o }}>
            <div style={{
              position: 'absolute', top: 400, left: (width - PH_W) / 2,
              width: PH_W, height: PH_H, borderRadius: 42,
              border: `6px solid ${C.dim}`, overflow: 'hidden',
              boxShadow: `0 40px 120px rgba(0,0,0,.8), 0 0 80px ${C.violet}33`,
              background: '#000',
            }}>
              <OffthreadVideo
                src={staticFile(R.src)}
                startFrom={Math.round(R.startFrom * fps)}
                muted
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>
            {[R.overlay1, R.overlay2].map((ov, i) => {
              if (!ov || t < ov.at) return null;
              const s = pop(ov.at, 12);
              return (
                <div key={ov.text} style={{
                  position: 'absolute', top: i === 0 ? 250 : 1560, width, textAlign: 'center',
                  transform: `scale(${interpolate(s, [0, 1], [1.18, 1])})`,
                }}>
                  <span style={{
                    display: 'inline-block', padding: '12px 34px', borderRadius: 999,
                    background: `${C.ground}F2`, border: `3px solid ${i === 0 ? C.violet : C.lime}`,
                    fontSize: 42, fontWeight: 800, color: i === 0 ? C.violet : C.lime,
                  }}>{ov.text}</span>
                </div>
              );
            })}
          </AbsoluteFill>
        );
      })()}

      {/* ── 6. VERIFY — the real terminal output ── */}
      {(() => {
        const b = beat('verify');
        const o = win(t, b.t, b.out, 0.25);
        if (o <= 0) return null;
        return (
          <div style={{ position: 'absolute', top: 470, left: 60, width: 960, opacity: o }}>
            <Chrome title="zsh — reelspec">
              <div style={{ padding: '30px 34px', fontFamily: FONT.mono, minHeight: 470 }}>
                {spec.verifyLines.map((l) => {
                  if (t < l.at) return null;
                  return (
                    <div key={l.text} style={{
                      fontSize: l.kind === 'hi' ? 40 : 34,
                      lineHeight: 1.75, fontWeight: l.kind === 'cmd' ? 700 : 600,
                      color: l.kind === 'cmd' ? C.textHi : l.kind === 'hi' ? C.lime : C.text,
                      opacity: fade(l.at, 0.12),
                      textShadow: l.kind === 'hi' ? `0 0 34px ${C.lime}66` : 'none',
                    }}>{l.text}</div>
                  );
                })}
              </div>
            </Chrome>
          </div>
        );
      })()}

      {/* ── 7. CLAUDE CODE — the committed skill ── */}
      {(() => {
        const b = beat('claude');
        const o = win(t, b.t, b.out, 0.25);
        if (o <= 0) return null;
        const S = spec.claudeShot;
        const zoom = interpolate(t, [b.t, b.out], [1.0, 1.07],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad) });
        return (
          <AbsoluteFill style={{ opacity: o }}>
            <div style={{ position: 'absolute', top: 400, left: 60, width: 960 }}>
              <Chrome title={S.caption}>
                <CropShot src={S.src} crop={S.crop} w={956} h={700} scale={zoom} originY={0.3} />
              </Chrome>
            </div>
          </AbsoluteFill>
        );
      })()}

      {/* ── 8. META — the payoff: this reel came out of that pipeline ── */}
      {(() => {
        const b = beat('meta');
        const o = win(t, b.t, b.out, 0.25);
        if (o <= 0) return null;
        const M = spec.metaShot;
        const PH_W = 560, PH_H = 996;
        return (
          <AbsoluteFill style={{ opacity: o }}>
            <div style={{
              position: 'absolute', top: 470, left: (width - PH_W) / 2,
              width: PH_W, height: PH_H, borderRadius: 40,
              border: `6px solid ${C.dim}`, overflow: 'hidden',
              boxShadow: `0 40px 120px rgba(0,0,0,.85), 0 0 90px ${C.lime}2E`,
              background: '#000',
            }}>
              <OffthreadVideo
                src={staticFile(M.src)}
                startFrom={Math.round(M.startFrom * fps)}
                muted
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>
            {t >= M.line1.at && (
              <div style={{
                position: 'absolute', top: 300, width, textAlign: 'center',
                fontSize: 96, fontWeight: 800, letterSpacing: -3, color: C.textHi,
                transform: `scale(${interpolate(pop(M.line1.at, 11), [0, 1], [1.3, 1])})`,
              }}>{M.line1.text}</div>
            )}
            {t >= M.line2.at && (
              <div style={{
                position: 'absolute', top: 1500, width, padding: '0 60px', textAlign: 'center',
                transform: `scale(${interpolate(pop(M.line2.at, 12), [0, 1], [1.15, 1])})`,
              }}>
                <span style={{
                  display: 'inline-block', padding: '16px 34px', borderRadius: 18,
                  background: `${C.ground}F2`, border: `4px solid ${C.lime}`,
                  fontSize: 46, fontWeight: 800, color: C.lime, lineHeight: 1.2,
                }}>{M.line2.text}</span>
              </div>
            )}
          </AbsoluteFill>
        );
      })()}

      {/* ── 9. CTA ── */}
      {(() => {
        const b = beat('cta');
        const o = win(t, b.t, b.out, 0.3);
        if (o <= 0) return null;
        const K = spec.cta;
        const s = pop(b.t, 11);
        return (
          <AbsoluteFill style={{ opacity: o }}>
            {/* a full opaque slate: nothing from the previous act may ghost through */}
            <AbsoluteFill style={{ background: C.ground }} />
            <AbsoluteFill style={{
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center', gap: 30,
            }}>
              <div style={{
                fontSize: 150, fontWeight: 800, letterSpacing: -6, color: C.textHi,
                textShadow: `0 0 90px ${C.violet}90`,
                transform: `scale(${interpolate(s, [0, 1], [0.86, 1])})`,
              }}>{K.name}</div>
              {t >= K.line1At && (
                <div style={{ fontSize: 56, fontWeight: 800, color: C.violet, letterSpacing: 2, opacity: fade(K.line1At, 0.2) }}>
                  {K.line1}
                </div>
              )}
              {t >= K.line2At && (
                <div style={{ fontSize: 52, fontWeight: 800, color: C.lime, opacity: fade(K.line2At, 0.2) }}>
                  {K.line2}
                </div>
              )}
              {t >= K.urlAt && (
                <div style={{
                  marginTop: 26, padding: '18px 44px', borderRadius: 999,
                  background: `${C.surface}`, border: `3px solid ${C.dim}`,
                  fontFamily: FONT.mono, fontSize: 40, fontWeight: 800, color: C.textHi,
                  opacity: fade(K.urlAt, 0.2),
                }}>{K.url}</div>
              )}
              {t >= K.starAt && (
                <div style={{ marginTop: 8, fontSize: 36, fontWeight: 700, color: C.dimText, opacity: fade(K.starAt, 0.2) }}>
                  {K.star}
                </div>
              )}
            </AbsoluteFill>
          </AbsoluteFill>
        );
      })()}

      <Caption t={t} fps={fps} cap={cap} width={width} signoffBeat={beat('cta')} base={50} />
    </AbsoluteFill>
  );
};
