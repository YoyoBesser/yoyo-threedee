#!/usr/bin/env node
// Base STL + windy's peg STL from the command line. Usage: node cli.mjs --help
import { writeFileSync, mkdirSync, statSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import Module from 'manifold-3d';
import { buildBase, summarize, meshToStl, fileName, DEFAULTS, PEG, PEG_FILE_NAME } from './src/stand.js';
import { LAPTOPS } from './src/laptops.js';

const args = process.argv.slice(2);
const opt = {};
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '-h' || a === '--help') opt.help = true;
  else if (a.startsWith('--')) { const k = a.slice(2); const v = args[i + 1]; i++; opt[k] = v; }
}
if (opt.help) {
  console.log(`Usage: node cli.mjs [--laptops a,b,c] [--clearance mm] [--gap mm] [--baseWidth mm] [--out file-or-dir]
Writes the base STL and a copy of windy's peg STL next to it.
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
const { manifold, layout } = buildBase(wasm, params);
const s = summarize(manifold, layout);
let out = opt.out || 'stl';
let isDir = !out.endsWith('.stl');
try { isDir = statSync(out).isDirectory(); } catch {}
const file = isDir ? join(out, fileName(layout)) : out;
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, meshToStl(manifold.getMesh()));
const pegFile = join(dirname(file), PEG_FILE_NAME);
copyFileSync(fileURLToPath(new URL(PEG.file, import.meta.url)), pegFile);
console.log(JSON.stringify({
  file,
  pegFile,
  print: { base: 1, pegs: layout.pegCount, m5x10Screws: layout.pegCount, m5Nuts: layout.pegCount },
  laptops: layout.slots.map((sl) => `${sl.laptop.name}: slot ${sl.width.toFixed(1)} mm`),
  sizeMm: s.size.map((x) => +x.toFixed(1)),
  fitsP2S: s.fitsBed,
  solidVolumeCm3: +s.volumeCm3.toFixed(1),
  status: s.status,
}, null, 2));
