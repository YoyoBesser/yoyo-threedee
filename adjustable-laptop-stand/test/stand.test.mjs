// Base geometry: valid solid, bed fit, windy's slots and pegs, sizes match settings.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import Module from 'manifold-3d';
import { buildBase, layout, summarize, meshToStl, fileName, DEFAULTS, PEG } from '../src/stand.js';
import { LAPTOPS } from '../src/laptops.js';

let wasm;
before(async () => { wasm = await Module(); wasm.setup(); });

const near = (a, b, msg, eps = 0.05) => assert.ok(Math.abs(a - b) <= eps, `${msg}: ${a} != ${b}`);
const three = ['x1c13', 'mbp14', 'mbp14'];
const T = DEFAULTS.baseThickness;

// Solid volume inside an axis-aligned box.
function volumeIn(m, [x0, y0, z0], [x1, y1, z1]) {
  const box = wasm.Manifold.cube([x1 - x0, y1 - y0, z1 - z0]).translate([x0, y0, z0]);
  const cut = m.intersect(box);
  const v = cut.volume();
  box.delete(); cut.delete();
  return v;
}
const boxVolume = ([x0, y0, z0], [x1, y1, z1]) => (x1 - x0) * (y1 - y0) * (z1 - z0);
function build(params) {
  const r = buildBase(wasm, params);
  return { ...r, s: summarize(r.manifold, r.layout) };
}
// Binary STL: bounding box and volume (signed tetrahedra).
function readStl(path) {
  const b = readFileSync(new URL(`../${path}`, import.meta.url));
  const n = b.readUInt32LE(80);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  let vol = 0;
  for (let i = 0; i < n; i++) {
    const o = 84 + 50 * i + 12;
    const v = [0, 1, 2].map((k) => [0, 1, 2].map((j) => b.readFloatLE(o + 12 * k + 4 * j)));
    for (const p of v) p.forEach((c, j) => { min[j] = Math.min(min[j], c); max[j] = Math.max(max[j], c); });
    const [a, c, d] = v;
    vol += (a[0] * (c[1] * d[2] - c[2] * d[1]) - a[1] * (c[0] * d[2] - c[2] * d[0]) + a[2] * (c[0] * d[1] - c[1] * d[0])) / 6;
  }
  return { size: max.map((x, j) => x - min[j]), volume: Math.abs(vol) };
}

test('default base is a valid solid that fits the 256 mm bed', () => {
  const { manifold, layout: L, s } = build({});
  assert.equal(s.status, 'NoError');
  assert.equal(s.fitsBed, true);
  near(s.size[0], DEFAULTS.baseWidth, 'width');
  near(s.size[1], L.length, 'length');
  near(s.size[2], T + DEFAULTS.lipHeight, 'height');
  manifold.delete();
});

test('a one-laptop base matches windy\'s original base', () => {
  const { manifold, s } = build({ laptops: ['x1c13'] });
  const orig = readStl('original/base.stl');
  s.size.forEach((v, i) => near(v, orig.size[i], `size ${i}`, 0.01));
  // the original also has engraved text and a 0.2 mm bottom chamfer
  near(manifold.volume(), orig.volume, 'volume', orig.volume * 0.005);
  manifold.delete();
});

test('peg constants match windy\'s peg file', () => {
  const peg = readStl(PEG.file);
  // lying flat as printed: width x (height + key) x depth
  near(peg.size[0], PEG.width, 'width', 0.1);
  near(peg.size[1], PEG.height + PEG.keyDrop, 'height', 0.01);
  near(peg.size[2], PEG.depth, 'depth', 0.01);
});

test('slots have windy\'s profile: 6 mm through, 8.4 mm channel above', () => {
  const { manifold, layout: L } = build({ laptops: three });
  const y0 = L.track.y0, y1 = L.track.y1;
  for (const x of L.pegX) {
    near(volumeIn(manifold, [x - 2.9, y0, -1], [x + 2.9, y1, 3.4]), 0, 'narrow slot open', 0.01);
    near(volumeIn(manifold, [x - 4.1, y0, 3.6], [x + 4.1, y1, T + 1]), 0, 'channel open', 0.01);
    // walls: solid beside the narrow slot under the channel
    const wall = [[x + 3.1, y0, 0.1], [x + 4.1, y1, 3.4]];
    near(volumeIn(manifold, ...wall), boxVolume(...wall), 'shoulder under the channel', 0.5);
  }
  near(L.pegX[1] - L.pegX[0], 114, 'slot spacing');
  manifold.delete();
});

test('each slot is the laptop thickness plus the room setting', () => {
  const L = layout({ laptops: three, clearance: 3 });
  assert.deepEqual(L.slots.map((sl) => +sl.width.toFixed(2)),
    three.map((k) => +(LAPTOPS[k].thickness + 3).toFixed(2)));
});

test('every laptop has 4 pegs: a pair on each slot, facing each other', () => {
  const L = layout({ laptops: three });
  assert.equal(L.pegCount, 4 * three.length);
  L.slots.forEach((sl, i) => {
    assert.deepEqual(L.pegs[2 * i], { face: sl.y0, dir: -1, screw: sl.y0 - PEG.screw });
    assert.deepEqual(L.pegs[2 * i + 1], { face: sl.y1, dir: 1, screw: sl.y1 + PEG.screw });
  });
});

test('space between laptops is the dead space between neighbouring peg feet', () => {
  for (const gap of [0, 12, 30]) {
    const L = layout({ laptops: three, gap });
    for (let i = 0; i + 1 < L.slots.length; i++) {
      near(L.slots[i + 1].y0 - PEG.depth - (L.slots[i].y1 + PEG.depth), gap, `gap ${gap} after laptop ${i}`);
    }
  }
});

test('every screw sits in the slot with slotTravel to spare, and the base is long enough', () => {
  for (const slotTravel of [0, 5, 15]) {
    const L = layout({ laptops: three, slotTravel });
    const screws = L.pegs.map((g) => g.screw);
    assert.ok(Math.min(...screws) - slotTravel >= L.track.y0 - 1e-9, 'front end');
    assert.ok(Math.max(...screws) + slotTravel <= L.track.y1 + 1e-9, 'back end');
    near(L.length / 2 - L.track.y1, 4.2 + 8.8, 'end wall like the original');
    // peg feet stay on the base
    assert.ok(L.pegs.at(-1).face + PEG.depth <= L.length / 2);
  }
});

test('the base is never shorter than windy\'s 120 mm', () => {
  const { manifold, layout: L, s } = build({ laptops: ['mbp14'] });
  near(s.size[1], DEFAULTS.minBaseLength, 'one-laptop base length');
  near(L.track.y1, 47, 'slot as long as the original');
  manifold.delete();
});

test('a base too long for the bed is reported as not fitting', () => {
  const { manifold, s } = build({ laptops: three, gap: 35 });
  assert.equal(s.status, 'NoError');
  assert.ok(s.size[1] > 256);
  assert.equal(s.fitsBed, false);
  manifold.delete();
});

test('custom laptops, width and every preset build valid solids', () => {
  const cases = [...Object.keys(LAPTOPS).filter((k) => k !== 'custom').map((k) => ({ laptops: [k] })),
    { laptops: [{ key: 'custom', thickness: 25 }] }, { laptops: ['mbp16', 'mbp16', 'mbp16'] }, { baseWidth: 160 }, { baseWidth: 250 }];
  for (const params of cases) {
    const { manifold, s } = build(params);
    assert.equal(s.status, 'NoError', JSON.stringify(params));
    if (params.baseWidth) near(s.size[0], params.baseWidth, 'width');
    manifold.delete();
  }
});

test('STL output has one 50-byte record per triangle', () => {
  const { manifold, layout: L } = build({});
  const mesh = manifold.getMesh();
  const stl = meshToStl(mesh);
  const n = mesh.triVerts.length / 3;
  assert.equal(new DataView(stl.buffer).getUint32(80, true), n);
  assert.equal(stl.length, 84 + 50 * n);
  assert.equal(fileName(L), 'laptop-stand-base_x1c13-mbp14-mbp14_room4_gap5.stl');
  manifold.delete();
});
