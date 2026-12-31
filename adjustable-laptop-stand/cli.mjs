#!/usr/bin/env node
// Make a stand STL from the command line.
//   node cli.mjs --laptops x1c13,mbp14,mbp14 --clearance 4 --gap 12 --out stl/
// A custom laptop is "custom:THICKNESS", e.g. --laptops mbp14,custom:21.5
import { writeFileSync, mkdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import Module from 'manifold-3d';
import { buildStand, summarize, meshToStl, fileName, DEFAULTS } from './src/stand.js';
import { LAPTOPS } from './src/laptops.js';

const args = process.argv.slice(2);
const opt = {};
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '-h' || a === '--help') opt.help = true;
  else if (a.startsWith('--')) { const k = a.slice(2); const v = args[i + 1]; i++; opt[k] = v; }
}
if (opt.help) {
  console.log(`Usage: node cli.mjs [--laptops a,b,c] [--clearance mm] [--gap mm] [--pegHeight mm] [--baseWidth mm] [--out file-or-dir]
Laptops: ${Object.keys(LAPTOPS).filter((k) => k !== 'custom').join(', ')}, or custom:THICKNESS
Other numbers: ${Object.keys(DEFAULTS).filter((k) => typeof DEFAULTS[k] === 'number').join(', ')}`);
  process.exit(0);
}
const params = {};
for (const [k, v] of Object.entries(opt)) {
  if (k === 'out') continue;
  if (k === 'laptops') {
    params.laptops = v.split(',').map((s) => s.trim()).filter(Boolean).map((s) =>
      s.startsWith('custom:') ? { key: 'custom', thickness: Number(s.slice(7)) } : s);
  } else if (k in DEFAULTS) params[k] = Number(v);
  else { console.error(`Unknown option --${k}`); process.exit(1); }
}

const wasm = await Module();
wasm.setup();
const { manifold, layout } = buildStand(wasm, params);
const s = summarize(manifold, layout);
let out = opt.out || 'stl';
let isDir = !out.endsWith('.stl');
try { isDir = statSync(out).isDirectory(); } catch {}
const file = isDir ? join(out, fileName(layout)) : out;
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, meshToStl(manifold.getMesh()));
console.log(JSON.stringify({
  file,
  laptops: layout.slots.map((sl) => `${sl.laptop.name}: slot ${sl.width.toFixed(1)} mm`),
  sizeMm: s.size.map((x) => +x.toFixed(1)),
  fitsP2S: s.fitsBed,
  solidVolumeCm3: +s.volumeCm3.toFixed(1),
  status: s.status,
}, null, 2));
