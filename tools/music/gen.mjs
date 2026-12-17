// Make the game's recorded score with the ElevenLabs Music API: node tools/music/gen.mjs [--wave 1] [--only a,b] [--jobs 2]
// Tracks come from js/audio/score.js (TRACKS); each lands at music/<id>.mp3, and one already there is skipped.
// The key is never in this file: run it where the xi-api-key header is added for api.elevenlabs.io (a network secret
// of the cloud environment), or set ELEVENLABS_API_KEY. It stops before a track the month's credits cannot cover.
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, statSync, appendFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { TRACKS, trackPrompt, trackFile } from '../../js/audio/score.js';

const run = promisify(execFile);
const API = 'https://api.elevenlabs.io';
const KEY = process.env.ELEVENLABS_API_KEY || 'set-by-the-network-secret';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const wave = Number(arg('wave', 1)), only = arg('only', '')?.split(',').filter(Boolean), jobs = Number(arg('jobs', 2));
const PER_SEC = 12.5; // credits per second of music, measured (10 s = 125 credits)
const LOG = 'tools/music/gen.log';
const log = (s) => { const line = `${new Date().toISOString()} ${s}`; console.log(line); appendFileSync(LOG, line + '\n'); };

async function credits() {
  const { stdout } = await run('curl', ['-s', API + '/v1/user/subscription', '-H', 'xi-api-key: ' + KEY]);
  const s = JSON.parse(stdout);
  return s.character_limit - s.character_count;
}

async function make(t) {
  const out = trackFile(t), tmp = out + '.part';
  const body = JSON.stringify({ prompt: trackPrompt(t), music_length_ms: t.sec * 1000, model_id: 'music_v1', force_instrumental: !t.vocal });
  const { stdout } = await run('curl', ['-s', '-X', 'POST', `${API}/v1/music?output_format=mp3_44100_128`, '-H', 'xi-api-key: ' + KEY,
    '-H', 'Content-Type: application/json', '--data-binary', body, '-o', tmp, '-w', '%{http_code}', '--max-time', '900'], { maxBuffer: 1 << 20 });
  const ok = stdout.trim() === '200' && existsSync(tmp) && statSync(tmp).size > 20000;
  if (!ok) { const why = existsSync(tmp) ? (await run('head', ['-c', '400', tmp])).stdout : ''; log(`FAIL ${t.id} HTTP ${stdout.trim()} ${why}`); return false; }
  renameSync(tmp, out);
  log(`ok ${t.id} ${(statSync(out).size / 1024 | 0)} KB`);
  return true;
}

mkdirSync('music', { recursive: true });
const todo = TRACKS.filter((t) => (only?.length ? only.includes(t.id) : t.wave <= wave) && !existsSync(trackFile(t)));
log(`${todo.length} to make: ${todo.map((t) => t.id).join(', ')}`);
let left = await credits();
log(`credits left ${left}`);
const queue = [...todo];
await Promise.all(Array.from({ length: jobs }, async () => {
  while (queue.length) {
    const t = queue.shift();
    const cost = Math.ceil(t.sec * PER_SEC * 1.06);
    if (cost > left) { log(`skip ${t.id}: needs ~${cost}, ${left} left`); continue; }
    left -= cost;
    if (!(await make(t))) left += cost;
  }
}));
log(`done; credits left ${await credits()}`);
