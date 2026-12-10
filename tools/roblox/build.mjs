// Translates the game's JavaScript into Luau modules: node tools/roblox/build.mjs <outDir> [--tests] [--three]
// Each file becomes <outDir>/<path without extension>.luau; its module id is that path (e.g. "js/core/math").
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { translate } from './translate.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const out = path.resolve(args.find((a) => !a.startsWith('--')) || path.join(root, 'build/roblox'));
const withTests = args.includes('--tests'), withThree = args.includes('--three');

export const moduleId = (abs) => path.relative(root, abs).split(path.sep).join('/').replace(/\.(m?js)$/, '');
export function resolve(spec, file) {
  if (!spec.startsWith('.')) return spec;
  return moduleId(path.resolve(root, path.dirname(file), spec));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = buildTo(out, { tests: withTests, three: withThree });
  console.log(`translated ${r.ok}/${r.total}${r.warned ? `, ${r.warned} with warnings` : ''}`);
  if (r.failed.length) { console.log(r.failed.join('\n')); process.exitCode = 1; }
}

// Translates into `out`; returns { ok, total, warned, failed: ['file: reason'], ids: [module ids written] }.
export function buildTo(out, { tests = false, three = false } = {}) {
  const files = [];
  const walk = (d, test) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p, test); else if (test(f)) files.push(p); } };
  walk(path.join(root, 'js'), (f) => f.endsWith('.js'));
  walk(path.join(root, 'tools/roblox/smoke'), (f) => f.endsWith('.mjs'));
  walk(path.join(root, 'tools/roblox/js'), (f) => f.endsWith('.js'));
  if (tests) walk(path.join(root, 'tests'), (f) => f.endsWith('.mjs'));
  if (three) files.push(path.join(root, 'vendor/three/three.module.min.js'), path.join(root, 'vendor/three/three.core.min.js'));

  let ok = 0, warned = 0;
  const failed = [], ids = [];
  for (const f of files) {
    const rel = path.relative(root, f).split(path.sep).join('/');
    try {
      const r = translate(fs.readFileSync(f, 'utf8'), { file: rel, resolve });
      const o = path.join(out, moduleId(f) + '.luau');
      fs.mkdirSync(path.dirname(o), { recursive: true });
      fs.writeFileSync(o, r.code);
      ids.push(moduleId(f));
      ok++;
      if (r.warnings.length) { warned++; if (process.env.VERBOSE) console.log(rel, r.warnings.join('; ')); }
    } catch (e) {
      failed.push(`${rel}: ${String(e.message).split('\n')[0]}`);
    }
  }
  return { ok, total: files.length, warned, failed, ids };
}
