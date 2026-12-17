// Write music/index.json: the recorded tracks that exist, their lengths, and a gain that brings each to the same
// loudness (EBU R128, -16 LUFS integrated), so one piece is not much louder than the next. Needs ffmpeg and ffprobe.
// node tools/music/index.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { TRACKS, trackFile } from '../../js/audio/score.js';

const TARGET = -16, STEP = 0.25;
// Where a track is really playing: its loudness every quarter second, and the first and last stretch within 15 dB
// (start) and 10 dB (end) of its median, so a loop skips a quiet lead-in and a ringing end.
function body(f) {
  const out = execFileSync('sh', ['-c', `ffmpeg -hide_banner -nostats -i "$1" -af asetnsamples=${44100 * STEP},astats=metadata=1:reset=1,ametadata=print:key=lavfi.astats.Overall.RMS_level -f null - 2>&1`, 'sh', f], { maxBuffer: 1 << 26 }).toString();
  const rms = [...out.matchAll(/RMS_level=(-?[\d.]+|-inf)/g)].map((m) => (m[1] === '-inf' ? -120 : Number(m[1])));
  const med = [...rms].sort((a, b) => a - b)[rms.length >> 1];
  const a = rms.findIndex((v) => v > med - 15), b = rms.findLastIndex((v) => v > med - 10);
  return { loopStart: Math.max(0, a) * STEP, loopEnd: (b + 1) * STEP };
}
const tracks = [];
for (const t of TRACKS) {
  const f = trackFile(t);
  if (!existsSync(f)) continue;
  const duration = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim());
  // ffmpeg's loudness report goes to stderr; the summary's "I:" line is the integrated loudness
  const report = execFileSync('sh', ['-c', 'ffmpeg -hide_banner -nostats -i "$1" -af ebur128 -f null - 2>&1 | tail -12', 'sh', f]).toString();
  const I = Number(/I:\s+(-?[\d.]+) LUFS/.exec(report)?.[1]);
  const gain = Number.isFinite(I) ? Math.min(1.5, Math.max(0.1, 10 ** ((TARGET - I) / 20))) : 0.5;
  const { loopStart, loopEnd } = body(f);
  tracks.push({ id: t.id, cue: t.cue, duration: Math.round(duration * 100) / 100, loopStart, loopEnd: Math.min(loopEnd, duration), lufs: Number.isFinite(I) ? I : null, gain: Math.round(gain * 1000) / 1000 });
}
writeFileSync('music/index.json', JSON.stringify({ target: TARGET, tracks }, null, 1) + '\n');
console.log(`${tracks.length} tracks in music/index.json`);
