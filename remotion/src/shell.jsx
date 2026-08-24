import React from 'react';
import { AbsoluteFill, Audio, staticFile, interpolate, spring, Easing } from 'remotion';
import { C, FONT } from './theme.js';

/**
 * Shared furniture for fully-synthetic reels.
 *
 * History lesson baked into this module: early reels each carried their own
 * copy of the badge, the act banner, the caption engine and the sign-off card
 * — four near-identical implementations, and a bug fixed in one did not reach
 * the others (one reel was missing the caption suppression its siblings had,
 * so its subtitle drew over the sign-off card). Everything since imports these.
 *
 * Only the MIDDLE of a reel is genuinely per-topic; this module owns the frame.
 */

export const EASE = Easing.bezier(0.65, 0, 0.35, 1);

/** Progress 0..1 for a window, with eased in/out shoulders. */
export const win = (t, at, out, ramp = 0.25) => {
  if (t < at || t > out) return 0;
  const inT = interpolate(t, [at, at + ramp], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const outT = interpolate(t, [out - ramp, out], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return Math.min(inT, outT);
};

/**
 * Captions lead the voice by 90ms so they read as locked to it. A caption that
 * appears exactly ON the word onset reads as lagging (the eye needs a beat
 * before the ear); this small lead was tuned by watching renders, not derived.
 */
export const CAP_LEAD = 0.09;

/**
 * Series badge — e.g. main="DAY 21" sub="/ 100 🚀" for a numbered series.
 * Keep it spec-driven; a hardcoded badge is how a series ships "DAY 12" twice.
 */
export const SeriesBadge = ({ t, fps, beat, main, sub }) => {
  const o = beat ? win(t, beat.t, beat.out, 0.4) : 0;
  if (o <= 0 || !main) return null;
  return (
    <div style={{
      position: 'absolute', top: 62, left: 52, opacity: o,
      display: 'flex', alignItems: 'center', gap: 14,
      padding: '13px 26px', borderRadius: 999,
      background: `${C.ground}D9`, border: `2px solid ${C.violet}`,
    }}>
      <span style={{ fontSize: 30, fontWeight: 800, color: C.violet, letterSpacing: 1 }}>{main}</span>
      {sub && <span style={{ fontSize: 26, fontWeight: 700, color: C.text }}>{sub}</span>}
    </div>
  );
};

export const ActBanner = ({ t, fps, act, width, col = C.lime, top = 168 }) => {
  if (!act || !act.label) return null;
  const s = spring({ frame: Math.max(0, Math.round((t - act.t) * fps)), fps, config: { damping: 12, mass: 0.5 } });
  return (
    <div style={{ position: 'absolute', left: 0, top, width, textAlign: 'center' }}>
      <div style={{
        display: 'inline-block', padding: '8px 34px', borderRadius: 999,
        background: `${C.ground}EE`, border: `3px solid ${col}`,
        fontSize: 40, fontWeight: 800, color: col, letterSpacing: 2,
        transform: `scale(${interpolate(s, [0, 1], [1.12, 1])})`,
      }}>{act.label}</div>
    </div>
  );
};

/**
 * Caption line. Returns null once the sign-off card is up — the card is a full
 * slate and carries its own text, so a caption over it is always a bug.
 *
 * NOTE for non-Latin scripts: the hot-word normalizer below relies on `\w`,
 * which does NOT match Devanagari (or most non-Latin scripts) — every word
 * normalizes to the empty string, matches the hot word, and the entire caption
 * highlights. Write a script-aware caption component for those languages
 * instead of reusing this one (match on the raw word minus punctuation).
 */
export const Caption = ({ t, fps, cap, width, signoffBeat, bottom = 92, base = 54 }) => {
  if (!cap) return null;
  if (signoffBeat && t >= signoffBeat.t) return null;
  const since = t - (cap.t - CAP_LEAD);
  const o = interpolate(since, [0, 0.12], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const s = spring({ frame: Math.max(0, Math.round(since * fps)), fps, config: { damping: 15, mass: 0.45 } });
  const words = cap.text.split(/\s+/);
  /**
   * Normalize for hot-word matching.
   *
   * The inner class keeps `.`/`,`/`:` etc so tokens like "p99." or "2ms" stay
   * comparable — but that also meant a hot word sitting before punctuation
   * never matched its own text: `hot: 'CRASHED'` against "Nothing CRASHED."
   * compared "crashed" to "crashed." and silently rendered no highlight at all.
   * 23 captions across 13 videos shipped that way before it was noticed.
   *
   * So: keep the interior punctuation, but strip it from the ENDS. "p99." and
   * "p99" now agree, while "3.5" and "and/or" are untouched. Both paren
   * directions are stripped at both ends — an earlier version had the classes
   * swapped (leading stripped ")" but not "("), so "(code" never matched
   * `hot: 'code'`. If you edit this, edit scripts/verify-synth.js in the same
   * commit; the gate must mirror this EXACTLY or it lies.
   */
  const norm = (w) => w
    .replace(/[^\w().,:/×?-]/g, '')
    .replace(/^[.,:?()-]+|[.,:?()-]+$/g, '')
    .toLowerCase();
  return (
    <div style={{
      position: 'absolute', bottom, width, padding: '0 54px',
      textAlign: 'center', opacity: o,
      transform: `scale(${interpolate(s, [0, 1], [0.94, 1])})`,
    }}>
      <div style={{
        display: 'inline-flex', flexWrap: 'wrap', justifyContent: 'center',
        gap: '0 15px', lineHeight: 1.14,
      }}>
        {words.map((w, i) => {
          const isHot = cap.hot && norm(w) === norm(cap.hot);
          // A `scale()` transform grows the glyphs OUTSIDE the layout box, but
          // the flex gap is measured on the un-scaled box — so a long hot word
          // visibly ran into its neighbour ("OVERKILLat 5", "serviceINSTANCE").
          // Reserve the overflow as real margin: half the width the scale adds
          // on each side, estimated from the character count. Only the hot word
          // pays it, so ordinary spacing is unchanged.
          const hotScale = isHot ? interpolate(s, [0, 1], [1.2, 1]) : 1;
          const grow = isHot ? (base * 1.22 * 0.55 * w.length * (hotScale - 1)) / 2 : 0;
          return (
            <span key={i} style={{
              fontSize: isHot ? base * 1.22 : base,
              fontWeight: 800, letterSpacing: -1.5,
              color: isHot ? C.lime : C.textHi,
              textShadow: isHot
                ? `0 0 38px ${C.lime}85, 0 4px 16px rgba(0,0,0,.85)`
                : '0 4px 16px rgba(0,0,0,.9)',
              transform: isHot ? `scale(${hotScale})` : 'none',
              margin: isHot ? `0 ${Math.max(0, grow).toFixed(1)}px` : undefined,
              display: 'inline-block',
            }}>{w}</span>
          );
        })}
      </div>
    </div>
  );
};

/**
 * The sign-off card — the reel's closing identity slate.
 *
 * `line2At` / `handleAt` are the MEASURED onsets of the tagline and the
 * channel-name lines in that reel's audio, so the card reveals in step with
 * the narration. Identity goes at the END of a reel, never the front: a spoken
 * intro spends the retention-deciding first seconds on who is talking before
 * any value lands. Hook first, sign-off last.
 *
 * All identity fields come from the spec (`spec.signoff`) so the shell carries
 * no channel branding:
 *   initial   one letter for the avatar circle
 *   name      display name
 *   role      small-caps role line
 *   tagline   quoted line, revealed at line2At
 *   handle    on-screen handle, revealed at handleAt — double-check this
 *             string character by character; an on-screen handle with a typo
 *             points every viewer at someone else's account
 */
export const SignOffCard = ({ t, fps, beat, line2At, handleAt, initial, name, role, tagline, handle }) => {
  const o = beat ? win(t, beat.t, beat.out, 0.35) : 0;
  if (o <= 0) return null;
  const s = spring({ frame: Math.max(0, Math.round((t - beat.t) * fps)), fps, config: { damping: 12, mass: 0.5 } });
  return (
    <AbsoluteFill style={{ opacity: o }}>
      {/* fully opaque: at ~91% the outro beneath ghosted through the card */}
      <AbsoluteFill style={{ background: C.ground }} />
      <AbsoluteFill style={{
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', gap: 26,
      }}>
        <div style={{
          transform: `scale(${interpolate(s, [0, 1], [0.86, 1])})`,
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26,
        }}>
          <div style={{
            width: 190, height: 190, borderRadius: 999,
            background: `${C.violetDp}44`, border: `5px solid ${C.violet}`,
            boxShadow: `0 0 70px ${C.violet}66`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 96, fontWeight: 800, color: C.textHi,
          }}>{initial}</div>
          <div style={{
            fontSize: 104, fontWeight: 800, color: C.textHi, letterSpacing: -3,
            textShadow: `0 0 60px ${C.violet}90`,
          }}>{name}</div>
          {role && (
            <div style={{ fontSize: 34, fontWeight: 800, color: C.violet, letterSpacing: 4 }}>
              {role}
            </div>
          )}
          {tagline && t >= line2At && (
            <div style={{
              marginTop: 8, maxWidth: 840, textAlign: 'center',
              fontSize: 44, fontWeight: 800, color: C.lime, lineHeight: 1.25,
            }} dangerouslySetInnerHTML={{ __html: `"${tagline}"` }} />
          )}
          {handle && t >= handleAt && (
            <div style={{
              marginTop: 14, padding: '14px 40px', borderRadius: 999,
              background: `${C.ground}EE`, border: `3px solid ${C.lime}`,
              fontSize: 42, fontWeight: 800, color: C.lime, fontFamily: FONT.mono,
            }}>{handle}</div>
          )}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** The ambient two-tone glow every synthetic reel sits on. */
export const Backdrop = ({ topTint = C.violetDp, botTint = C.limeDp }) => (
  <AbsoluteFill style={{
    background: `radial-gradient(ellipse 70% 40% at 50% 24%, ${topTint}2A, transparent 70%),
                 radial-gradient(ellipse 70% 40% at 50% 76%, ${botTint}22, transparent 70%)`,
  }} />
);

export const AudioTrack = ({ src }) => <Audio src={staticFile(src)} />;
