// Translates the game and its tests into Luau and runs every test file in Luau, one process per file.
//   node tools/roblox/run_tests.mjs [filter...] [--jobs N] [--timeout seconds] [--verbose]
// Needs a Luau runner built from tools/roblox/luaurun.cpp; set LUAURUN to its path (default: tools/roblox/bin/luaurun).
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const jobs = Number(flag('--jobs')) || Math.max(1, os.cpus().length);
const limit = Number(flag('--timeout')) || 300; // seconds per test file
const verbose = args.includes('--verbose');
const filters = args.filter((a) => !a.startsWith('--'));
const runner = process.env.LUAURUN || path.join(here, 'bin/luaurun');
const build = process.env.ROBLOX_BUILD || path.join(os.tmpdir(), 'overlord-roblox-test');

if (!fs.existsSync(runner)) { console.error(`No Luau runner at ${runner}. Build tools/roblox/luaurun.cpp (see its header) or set LUAURUN.`); process.exit(2); }
execFileSync(process.execPath, [path.join(here, 'build.mjs'), build, '--tests', '--three'], { stdio: 'inherit' });

// Tests of code that never ships to Roblox.
const WEB_ONLY = {
  'relay.test.mjs': 'tests the Cloudflare Worker in server/, which the web build talks to; Roblox keeps accounts in DataStores',
};
let files = fs.readdirSync(path.join(root, 'tests')).filter((f) => f.endsWith('.test.mjs') && !WEB_ONLY[f]).sort();
for (const [f, why] of Object.entries(WEB_ONLY)) if (!filters.length || filters.some((x) => f.includes(x))) console.log(`skip ${f}: ${why}`);
// Tests written in Luau for code that only exists in Roblox (tools/roblox/test/*.test.luau), run as they are.
files.push(...fs.readdirSync(path.join(here, 'test')).filter((f) => f.endsWith('.test.luau')).sort());
if (filters.length) files = files.filter((f) => filters.some((x) => f.includes(x)));

const results = [];
let next = 0, totalPass = 0, totalFail = 0;
const started = Date.now();
function runOne(file) {
  return new Promise((resolve) => {
    const id = 'tests/' + file.replace(/\.mjs$/, '');
    const t0 = Date.now();
    const p = file.endsWith('.luau')
      ? spawn(runner, [path.join(here, 'test', file), root])
      : spawn(runner, [path.join(here, 'test/harness.luau'), path.join(here, 'runtime'), build, root, id]);
    let out = '';
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { out += d; });
    const timer = setTimeout(() => { out += `\nnot ok 0 (timed out after ${limit} s)\n# pass 0 fail 1\n`; p.kill('SIGKILL'); }, limit * 1000);
    p.on('close', () => {
      clearTimeout(timer);
      const m = /# pass (\d+) fail (\d+)/.exec(out);
      const pass = m ? +m[1] : 0, fail = m ? +m[2] : 1;
      if (!m) out += '\nnot ok 0 (the runner stopped without a summary)';
      totalPass += pass; totalFail += fail;
      results.push({ file, pass, fail, out, ms: Date.now() - t0 });
      console.log(`${fail ? 'FAIL' : 'ok  '} ${file} (${pass} passed${fail ? `, ${fail} failed` : ''}, ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
      resolve();
    });
  });
}
async function worker() { while (next < files.length) await runOne(files[next++]); }
await Promise.all(Array.from({ length: jobs }, worker));

const failed = results.filter((r) => r.fail).sort((a, b) => a.file.localeCompare(b.file));
for (const r of failed) {
  console.log(`\n=== ${r.file}`);
  const lines = r.out.split('\n');
  const keep = verbose ? lines : lines.filter((l, i) => l.startsWith('not ok') || (l.startsWith('  ') && lines.slice(0, i).reverse().find((x) => !x.startsWith('  '))?.startsWith('not ok')));
  console.log(keep.slice(0, verbose ? Infinity : 60).join('\n'));
}
console.log(`\n${files.length} files, ${totalPass} tests passed, ${totalFail} failed (${((Date.now() - started) / 1000).toFixed(0)} s)`);
process.exitCode = totalFail ? 1 : 0;
