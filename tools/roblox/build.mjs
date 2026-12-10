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

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();

function main() {
  const files = [];
  const walk = (d, test) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p, test); else if (test(f)) files.push(p); } };
  walk(path.join(root, 'js'), (f) => f.endsWith('.js'));
  if (withTests) walk(path.join(root, 'tests'), (f) => f.endsWith('.mjs'));
  if (withThree) files.push(path.join(root, 'vendor/three/three.module.min.js'), path.join(root, 'vendor/three/three.core.min.js'));

  let ok = 0, warned = 0;
  const failed = [];
  for (const f of files) {
    const rel = path.relative(root, f).split(path.sep).join('/');
    try {
      const r = translate(fs.readFileSync(f, 'utf8'), { file: rel, resolve });
      const o = path.join(out, moduleId(f) + '.luau');
      fs.mkdirSync(path.dirname(o), { recursive: true });
      fs.writeFileSync(o, r.code);
      ok++;
      if (r.warnings.length) { warned++; if (process.env.VERBOSE) console.log(rel, r.warnings.join('; ')); }
    } catch (e) {
      failed.push(`${rel}: ${String(e.message).split('\n')[0]}`);
    }
  }
  console.log(`translated ${ok}/${files.length}${warned ? `, ${warned} with warnings` : ''}`);
  if (failed.length) { console.log(failed.join('\n')); process.exitCode = 1; }
}
