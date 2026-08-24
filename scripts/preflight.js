#!/usr/bin/env node
/**
 * preflight — is a finished reel actually publishable?
 *
 * Every check here exists because something silently shipped wrong at least
 * once. Run before posting:  node scripts/preflight.js [slug ...]
 * With no args it checks every mp4 in remotion/out/.
 *
 * It validates the DELIVERED FILE, not the spec — the spec being right is no
 * guarantee the mp4 on disk matches it (finished reels have sat un-copied in a
 * build directory for days while the specs were perfect).
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'remotion/out');

// Vertical-video platform limits (Instagram Reels via the Graph API is the
// strictest common target; adjust for yours).
const LIMITS = {
  minDur: 3, maxDur: 900,          // 3s - 15min
  width: 1080, height: 1920,       // 9:16
  maxBytes: 1024 * 1024 * 1024,    // 1GB API ceiling
  maxPeakDb: -0.1,                 // clipping guard
  maxNoiseFloorDb: -35,            // p5 level; above this the music bed is audible in pauses
};

const probe = (file, args) =>
  execFileSync('ffprobe', ['-v', 'error', ...args, '-of', 'json', file], { encoding: 'utf8' });

function videoInfo(file) {
  const j = JSON.parse(probe(file, ['-show_streams', '-show_format']));
  const v = j.streams.find((s) => s.codec_type === 'video');
  const a = j.streams.find((s) => s.codec_type === 'audio');
  return { v, a, dur: parseFloat(j.format.duration), bytes: parseInt(j.format.size, 10) };
}

/**
 * Peak dBFS and the p5 "noise floor", both measured from the real audio.
 * NOTE: ffmpeg writes its measurements to STDERR, not stdout — capture stderr
 * or every value comes back null.
 */
function ffmpegStderr(args) {
  const r = spawnSync('ffmpeg', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return (r.stderr || '') + (r.stdout || '');
}

function audioLevels(file) {
  const raw = ffmpegStderr(['-i', file, '-af', 'volumedetect', '-f', 'null', '-']);
  const peak = parseFloat((raw.match(/max_volume:\s*(-?[\d.]+)/) || [])[1]);
  const st = ffmpegStderr(['-i', file, '-ac', '1', '-ar', '8000',
    '-af', 'astats=metadata=1:reset=2,ametadata=print:key=lavfi.astats.Overall.RMS_level',
    '-f', 'null', '-']);
  const lv = [...st.matchAll(/RMS_level=(-?[\d.]+|-inf)/g)]
    .map((m) => parseFloat(m[1])).filter(Number.isFinite).sort((x, y) => x - y);
  const floor = lv.length ? lv[Math.floor(lv.length * 0.05)] : NaN;
  return { peak, floor };
}

function checkReel(slug) {
  const file = join(OUT, `${slug}.mp4`);
  const rows = [];
  if (!existsSync(file)) return [['FAIL', `remotion/out/${slug}.mp4 missing`]];

  const { v, a, dur, bytes } = videoInfo(file);
  const [num, den] = v.r_frame_rate.split('/').map(Number);
  const fps = num / (den || 1);

  rows.push([v.width === LIMITS.width && v.height === LIMITS.height ? 'ok' : 'FAIL',
    `${v.width}x${v.height} (need ${LIMITS.width}x${LIMITS.height})`]);
  rows.push([v.codec_name === 'h264' ? 'ok' : 'FAIL', `codec ${v.codec_name}`]);
  rows.push([v.pix_fmt === 'yuv420p' ? 'ok' : 'FAIL',
    `pix_fmt ${v.pix_fmt}${v.pix_fmt === 'yuvj420p' ? '  <- full-range trap, see docs/playbook.md' : ''}`]);
  rows.push([fps === 30 ? 'ok' : 'FAIL', `${fps} fps`]);
  rows.push([dur >= LIMITS.minDur && dur <= LIMITS.maxDur ? 'ok' : 'FAIL', `${dur.toFixed(1)}s`]);
  rows.push([bytes <= LIMITS.maxBytes ? 'ok' : 'FAIL', `${(bytes / 1048576).toFixed(0)} MB`]);

  if (!a) rows.push(['FAIL', 'NO AUDIO TRACK']);
  else {
    rows.push([a.codec_name === 'aac' ? 'ok' : 'WARN', `audio ${a.codec_name} ${a.sample_rate}Hz`]);
    const { peak, floor } = audioLevels(file);
    rows.push([peak <= LIMITS.maxPeakDb ? 'ok' : 'FAIL', `peak ${peak} dB`]);
    rows.push([floor <= LIMITS.maxNoiseFloorDb ? 'ok' : 'WARN',
      `noise floor ${Number.isFinite(floor) ? floor.toFixed(1) : '?'} dB`]);
  }

  // frame count must match the spec, or the audio will drift against captions
  const specFile = join(ROOT, 'remotion/src/specs', `${slug}.js`);
  if (existsSync(specFile)) {
    const m = readFileSync(specFile, 'utf8').match(/export const DURATION\s*=\s*([\d.]+)/);
    if (m) {
      const want = parseFloat(m[1]);
      rows.push([Math.abs(dur - want) < 0.25 ? 'ok' : 'FAIL',
        `duration matches spec (${want}s)`]);
    }
  }
  return rows;
}

const slugs = process.argv.slice(2).length
  ? process.argv.slice(2)
  : (existsSync(OUT) ? readdirSync(OUT) : []).filter((f) => f.endsWith('.mp4')).map((f) => f.replace(/\.mp4$/, '')).sort();

if (!slugs.length) { console.log('nothing to check — no mp4 in remotion/out/'); process.exit(0); }

let failed = 0;
for (const slug of slugs) {
  console.log(`\n${slug}`);
  for (const [state, msg] of checkReel(slug)) {
    if (state === 'FAIL') failed++;
    console.log(`  ${state === 'ok' ? '✓' : state === 'WARN' ? '!' : '✗'} ${msg}`);
  }
}
console.log(failed ? `\n✗ ${failed} check(s) failed` : `\n✓ all reels publishable`);
process.exit(failed ? 1 : 0);
