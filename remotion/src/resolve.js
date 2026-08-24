/**
 * Resolve a spec's timeline into concrete visual state at an arbitrary frame.
 *
 * This is the heart of the Remotion rewrite. Previously CSS transitions owned
 * the in-between motion, which is exactly why capture-based recording stuttered:
 * the browser decided when to paint. Here every intermediate value is computed
 * from the frame number, so frame N is identical no matter when it renders.
 */
import { interpolate, Easing } from 'remotion';

const EASE = Easing.bezier(0.65, 0, 0.35, 1);
const EASE_BACK = Easing.bezier(0.34, 1.4, 0.64, 1);

/** Last step at or before `frame`, per field (fields persist until changed). */
function activeAt(steps, frame, field) {
  let found;
  for (const s of steps) {
    if (s.frame > frame) break;
    if (s[field] !== undefined) found = s;
  }
  return found;
}

/** Value of `field` at `frame`, plus how many frames since it was set. */
function fieldAt(steps, frame, field) {
  const s = activeAt(steps, frame, field);
  if (!s) return { value: undefined, since: 0, from: undefined };
  // previous distinct value, for interpolating a change
  let prev;
  for (const p of steps) {
    if (p.frame >= s.frame) break;
    if (p[field] !== undefined) prev = p;
  }
  return { value: s[field], since: frame - s.frame, from: prev ? prev[field] : undefined };
}

/**
 * Smoothly interpolated numeric field (used for cursor + markers), so the
 * pointer glides between indices instead of teleporting.
 */
export function smoothIndex(steps, frame, field, fps, durSec = 0.62) {
  const { value, since, from } = fieldAt(steps, frame, field);
  if (value === undefined || value === null) return { value, visible: value !== null && value !== undefined };
  if (from === undefined || from === null || from === value) return { value, visible: true };
  const d = Math.max(1, Math.round(durSec * fps));
  const t = Math.min(1, since / d);
  return { value: interpolate(t, [0, 1], [from, value], { easing: EASE }), visible: true };
}

/** Per-block state string at `frame`. */
export function blocksAt(steps, frame, n) {
  const { value } = fieldAt(steps, frame, 'blocks');
  if (!value) return Array.from({ length: n }, () => '');
  const fn = typeof value === 'function' ? value : new Function('i', 'n', `return (${value})(i,n)`);
  return Array.from({ length: n }, (_, i) => fn(i, n) || '');
}

/** Slot each original block occupies at `frame`, interpolated so swaps glide. */
export function orderAt(steps, frame, n, fps, durSec = 0.42) {
  const { value, since, from } = fieldAt(steps, frame, 'order');
  const identity = Array.from({ length: n }, (_, i) => i);
  const target = value || identity;
  const prev = from || identity;
  const d = Math.max(1, Math.round(durSec * fps));
  const t = Math.min(1, since / d);
  const eased = EASE_BACK(t);

  // slotOf[orig] = animated slot position
  const slotOf = new Array(n).fill(0);
  for (let slot = 0; slot < n; slot++) {
    const orig = target[slot];
    const prevSlot = prev.indexOf(orig);
    slotOf[orig] = prevSlot < 0 ? slot : prevSlot + (slot - prevSlot) * eased;
  }
  return slotOf;
}

/** Simple latest-wins fields. */
export const valueAt = (steps, frame, field) => fieldAt(steps, frame, field).value;
export const sinceAt = (steps, frame, field) => fieldAt(steps, frame, field).since;

/** Entry animation progress (0..1) for something that appeared at `since`. */
export const enterT = (since, fps, durSec = 0.38) =>
  Math.min(1, Math.max(0, since / Math.max(1, Math.round(durSec * fps))));
