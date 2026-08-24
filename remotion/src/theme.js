/**
 * Design tokens — "deep plum / signal".
 *
 * Deliberately distinct from the common dark-slate-and-cyan algorithm-visual
 * look: warm near-black plum ground, violet in-range accent, rose cursor,
 * lime success. Semantic ROLES are stable so specs never name a literal color.
 *
 * Swapping the palette for your brand: keep the KEYS, change the values.
 * Components read roles, never literals, so the furniture drops in unchanged.
 */
export const C = {
  ground:   '#0B0711',
  stageBg:  '#130C1C',
  surface:  '#1A1126',
  codeBg:   '#150E20',
  dim:      '#33244A',
  dimText:  '#6B5A85',
  text:     '#D6CCE6',
  textHi:   '#FBF7FF',

  violet:   '#A78BFA',   // in range
  violetDp: '#6D28D9',
  rose:     '#FB7185',   // cursor / current inspection
  roseDp:   '#9F1239',
  lime:     '#A3E635',   // found / sorted
  limeDp:   '#4D7C0F',
  red:      '#F43F5E',

  // Extruded-block shading (the array visuals). NOT accent colors: these are
  // near-ground tones and vanish against `ground` when used to mark something.
  // One reel tried slateTop for a fourth ring node and it rendered effectively
  // black — use textHi for a "just arrived" element instead. There are only
  // three accents (violet / rose / lime); a visual needing a fourth wants a
  // new token, not one of these.
  slate:    '#3B2B52',
  slateDp:  '#241735',
  slateTop: '#4E3A6B',
};

export const FONT = {
  mono: 'ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace',
  sans: '"Helvetica Neue", Helvetica, Arial, system-ui, sans-serif',
};

export const VIDEO = { width: 1080, height: 1920, fps: 30, durationInFrames: 30 * 40 };

/** Vertical zones, locked by layout measurement — these clear each other. */
export const ZONE = {
  titleTop: 96,
  sceneTop: 452,
  sceneH: 580,
  exprTop: 1020,
  shoutTop: 1104,
  codeTop: 1232,
  codeMaxBottom: 1860,
};

// gap 14 keeps the 9-block row clear of the frame edges once the 3D side
// faces (26px) are added on the right of each block
export const BLOCK = { w: 92, gap: 14, minH: 74, maxH: 150, topDepth: 30, sideDepth: 26 };

export const blockHeight = (v, min, max) =>
  max === min ? BLOCK.minH : Math.round(BLOCK.minH + ((v - min) / (max - min)) * (BLOCK.maxH - BLOCK.minH));

/** Horizontal center of slot i within a centered row of n blocks. */
export const slotX = (i, n) => {
  const rowW = n * BLOCK.w + (n - 1) * BLOCK.gap;
  return -rowW / 2 + i * (BLOCK.w + BLOCK.gap) + BLOCK.w / 2;
};
