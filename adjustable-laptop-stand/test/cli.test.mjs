// The command line makes the base STL, copies windy's peg, and reports the same facts as the page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, statSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const cli = (...args) => execFileSync(process.execPath, ['cli.mjs', ...args], { cwd: root, encoding: 'utf8' });

test('cli writes an STL into a folder and prints its facts', () => {
  const dir = mkdtempSync(join(tmpdir(), 'stand-'));
  try {
    const out = JSON.parse(cli('--laptops', 'x1c13,mbp14,custom:21.5', '--clearance', '3', '--gap', '2', '--out', dir));
    assert.equal(out.file, join(dir, 'laptop-stand-base_x1c13-mbp14-custom21.5_room3_gap2.stl'));
    assert.equal(out.pegFile, join(dir, 'laptop-stand-peg.stl'));
    assert.deepEqual(readFileSync(out.pegFile), readFileSync(join(root, 'original/supportx4.stl')));
    assert.deepEqual(out.print, { base: 1, pegs: 12, m5x10Screws: 12, m5Nuts: 12 });
    assert.equal(out.status, 'NoError');
    assert.equal(out.fitsP2S, true);
    assert.deepEqual(out.laptops.map((l) => l.split('slot ')[1]), ['20.9 mm', '18.5 mm', '24.5 mm']);
    const bytes = readFileSync(out.file);
    assert.equal(statSync(out.file).size, 84 + 50 * bytes.readUInt32LE(80));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('cli takes any DEFAULTS number as an option', () => {
  const dir = mkdtempSync(join(tmpdir(), 'stand-'));
  try {
    const out = JSON.parse(cli('--laptops', 'mbp14', '--baseWidth', '200', '--lipHeight', '4', '--out', join(dir, 'a.stl')));
    assert.deepEqual(out.sizeMm, [200, 120, 12]);
    assert.equal(out.pegFile, join(dir, 'laptop-stand-peg.stl'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('cli rejects unknown options', () => {
  assert.throws(() => execFileSync(process.execPath, ['cli.mjs', '--nope', '1'], { cwd: root, stdio: 'pipe' }));
});
