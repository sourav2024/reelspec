#!/usr/bin/env node
/**
 * Structural checks for a synthetic reel spec.
 *
 * usage: node scripts/verify-synth.js pipeline-demo [more-slugs...]
 *        node scripts/verify-synth.js --all
 *
 * These are the mistakes that are invisible while reading a spec and obvious in
 * the finished video:
 *   - a caption gap (the frame goes silent-captioned mid-sentence)
 *   - overlapping captions (two lines fight; the finder returns the first)
 *   - a `hot` word that is not in its own `text`, so nothing highlights
 *   - captions or beats running past DURATION, or the last caption ending early
 *   - a sign-off card whose reveal times sit outside the signoff beat
 *   - DURATION disagreeing with the actual audio file
 *
 * Exits non-zero on any failure so it can gate a build.
 */
import { readdirSync, existsSync } from 'fs';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SPECS = join(ROOT, 'remotion/src/specs');

const args = process.argv.slice(2);
const slugs = args.includes('--all')
  ? readdirSync(SPECS).filter((f) => f.endsWith('.js')).map((f) => f.replace(/\.js$/, '')).sort()
  : args;

if (!slugs.length) {
  console.error('usage: verify-synth.js <slug>... | --all');
  process.exit(2);
}

/**
 * Mirror the shell's Caption normalizer EXACTLY, or this check lies. The shell
 * keeps interior punctuation and strips it from the ends; a looser rule here
 * would pass captions whose highlight is silently dead at render time.
 */
const norm = (s) => String(s)
  .replace(/[^\w().,:/×?-]/g, '')
  .replace(/^[.,:?()-]+|[.,:?()-]+$/g, '')
  .toLowerCase();

/**
 * The shell highlights a word only when norm(word) === norm(hot) — per-word
 * EQUALITY, not substring. A `.includes()` check here would pass hot:'RENDER'
 * against "RENDERED" while the shell renders no highlight at all.
 */
const hotMatches = (text, hot) =>
  String(text).split(/\s+/).some((w) => norm(w) === norm(hot));
let failed = 0;

for (const slug of slugs) {
  const file = join(SPECS, `${slug}.js`);
  if (!existsSync(file)) { console.error(`✗ ${slug}: no spec at ${file}`); failed++; continue; }

  const spec = (await import(file)).default;

  // Step-timeline specs (the <Reel> player) have no captions to check.
  if (!spec.captions && spec.steps) {
    console.log(`- ${slug}  step-timeline spec, skipped (no captions)`);
    continue;
  }

  const errs = [];
  const warn = [];
  const D = spec.duration;

  // --- captions tile the runtime, in order, without gaps or overlaps ---
  const caps = [...(spec.captions ?? [])];
  if (!caps.length) errs.push('no captions');
  for (let i = 0; i < caps.length; i++) {
    const c = caps[i];
    if (c.out <= c.t) errs.push(`caption ${i} "${c.text.slice(0, 30)}" has out <= t`);
    if (c.hot && !hotMatches(c.text, c.hot))
      errs.push(`caption ${i} hot "${c.hot}" does not match any word of its text`);
    if (i > 0) {
      const gap = +(c.t - caps[i - 1].out).toFixed(3);
      if (gap > 0.001) warn.push(`gap ${gap}s before caption ${i} "${c.text.slice(0, 30)}"`);
      if (gap < -0.001) errs.push(`caption ${i} overlaps the previous by ${-gap}s`);
    }
  }
  if (caps.length) {
    if (caps[0].t > 0.4) warn.push(`first caption starts at ${caps[0].t}s`);
    const end = caps[caps.length - 1].out;
    if (Math.abs(end - D) > 0.15) errs.push(`last caption ends at ${end}s, DURATION is ${D}s`);
  }

  // --- beats stay inside the runtime ---
  for (const b of spec.beats ?? []) {
    if (b.out > D + 0.001) errs.push(`beat "${b.kind}" runs to ${b.out}s past DURATION ${D}s`);
    if (b.out <= b.t) errs.push(`beat "${b.kind}" has out <= t`);
  }
  const signoff = (spec.beats ?? []).find((b) => b.kind === 'signoff');
  if (!signoff) warn.push('no {kind:"signoff"} beat — no sign-off card will appear');
  else if (spec.signoff) {
    if (spec.signoff.line2At < signoff.t || spec.signoff.line2At > signoff.out)
      errs.push(`signoff.line2At ${spec.signoff.line2At}s is outside the signoff beat`);
    if (spec.signoff.handleAt < signoff.t || spec.signoff.handleAt > signoff.out)
      errs.push(`signoff.handleAt ${spec.signoff.handleAt}s is outside the signoff beat`);
  }

  // --- acts stay inside the runtime ---
  for (const a of spec.acts ?? []) {
    if (a.out > D + 0.001) errs.push(`act "${a.key}" runs to ${a.out}s past DURATION ${D}s`);
  }

  // --- DURATION matches the real audio ---
  const wav = join(ROOT, 'remotion/public', spec.audio ?? '');
  if (!spec.audio || !existsSync(wav)) {
    errs.push(`audio ${spec.audio} missing from remotion/public/`);
  } else {
    const real = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries',
      'format=duration', '-of', 'csv=p=0', wav]).toString().trim());
    if (Math.abs(real - D) > 0.12)
      errs.push(`DURATION ${D}s but ${spec.audio} is ${real.toFixed(2)}s`);
  }

  const tag = errs.length ? '✗' : '✓';
  console.log(`${tag} ${slug}  ${D}s  ${caps.length} captions`);
  for (const w of warn) console.log(`    ! ${w}`);
  for (const e of errs) console.log(`    ✗ ${e}`);
  if (errs.length) failed++;
}

process.exit(failed ? 1 : 0);
