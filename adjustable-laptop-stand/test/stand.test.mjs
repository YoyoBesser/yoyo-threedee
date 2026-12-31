// Geometry tests: the solid is valid, fits the P2S bed, and its sizes match
// the settings (slots, gaps between peg pairs, heights, tracks).
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { buildStand, layout, summarize, meshToStl, fileName, DEFAULTS } from '../src/stand.js';
import { LAPTOPS } from '../src/laptops.js';

let wasm;
before(async () => { wasm = await Module(); wasm.setup(); });

const near = (a, b, msg, eps = 0.05) => assert.ok(Math.abs(a - b) <= eps, `${msg}: ${a} != ${b}`);
const three = ['x1c13', 'mbp14', 'mbp14'];

// Solid volume of the stand inside an axis-aligned box.
function volumeIn(stand, [x0, y0, z0], [x1, y1, z1]) {
  const box = wasm.Manifold.cube([x1 - x0, y1 - y0, z1 - z0]).translate([x0, y0, z0]);
  const cut = stand.intersect(box);
  const v = cut.volume();
  box.delete(); cut.delete();
  return v;
}
function build(params) {
  const r = buildStand(wasm, params);
  return { ...r, s: summarize(r.manifold, r.layout) };
}

test('default stand is a valid solid that fits the 256 mm bed', () => {
  const { manifold, layout: L, s } = build({});
  assert.equal(s.status, 'NoError');
  assert.equal(manifold.numVert() > 0, true);
  assert.equal(s.fitsBed, true);
  near(s.size[0], DEFAULTS.baseWidth, 'width');
  near(s.size[1], L.length, 'length');
  near(s.size[2], DEFAULTS.baseThickness + DEFAULTS.pegHeight, 'height');
  manifold.delete();
});

test('each slot is the laptop thickness plus the room setting', () => {
  const L = layout({ laptops: three, clearance: 3 });
  assert.deepEqual(L.slots.map((sl) => +sl.width.toFixed(2)),
    three.map((k) => +(LAPTOPS[k].thickness + 3).toFixed(2)));
});

test('every laptop has its own pair of pegs, one each side of its slot', () => {
  const L = layout({ laptops: three });
  assert.equal(L.pegs.length, 2 * three.length);
  L.slots.forEach((sl, i) => {
    assert.deepEqual(L.pegs[2 * i], { face: sl.y0, dir: -1 });
    assert.deepEqual(L.pegs[2 * i + 1], { face: sl.y1, dir: 1 });
  });
});

test('space between laptops is the dead space between neighbouring peg feet', () => {
  for (const gap of [0, 12, 30]) {
    const L = layout({ laptops: three, gap });
    const foot = DEFAULTS.wall + DEFAULTS.rib;
    for (let i = 0; i + 1 < L.slots.length; i++) {
      near(L.slots[i + 1].y0 - foot - (L.slots[i].y1 + foot), gap, `gap ${gap} after laptop ${i}`);
    }
  }
});

test('the dead space between peg pairs really is empty above the base', () => {
  const gap = 12;
  const { manifold, layout: L } = build({ laptops: three, gap });
  const foot = DEFAULTS.wall + DEFAULTS.rib;
  const y0 = L.slots[0].y1 + foot, y1 = L.slots[1].y0 - foot;
  const T = DEFAULTS.baseThickness;
  near(volumeIn(manifold, [-100, y0 + 0.1, T + 0.01], [100, y1 - 0.1, T + 100]), 0, 'solid in the gap', 0.01);
  manifold.delete();
});

test('the two pegs of a pair are mirror images', () => {
  const { manifold, layout: L } = build({ laptops: ['mbp14'] });
  const x = L.pegX[1], T = DEFAULTS.baseThickness, w = DEFAULTS.pegWidthBottom / 2 + 1;
  const foot = DEFAULTS.wall + DEFAULTS.rib;
  const sl = L.slots[0];
  const front = volumeIn(manifold, [x - w, sl.y0 - foot - 1, T], [x + w, sl.y0, T + 200]);
  const back = volumeIn(manifold, [x - w, sl.y1, T], [x + w, sl.y1 + foot + 1, T + 200]);
  assert.ok(front > 1000, 'front peg has volume');
  near(front, back, 'front vs back peg volume', 1);
  manifold.delete();
});

test('pegs reach the set height and the slot is open between them', () => {
  const pegHeight = 95;
  const { manifold, layout: L } = build({ laptops: ['mbp14'], pegHeight });
  near(manifold.boundingBox().max[2], DEFAULTS.baseThickness + pegHeight, 'top');
  const sl = L.slots[0];
  near(volumeIn(manifold, [-100, sl.y0 + 0.05, DEFAULTS.baseThickness + 0.01], [100, sl.y1 - 0.05, 300]), 0, 'solid in the slot', 0.01);
  manifold.delete();
});

test('each row of pegs stands in a recessed track', () => {
  const { manifold, layout: L } = build({ laptops: three });
  const T = DEFAULTS.baseThickness, d = DEFAULTS.trackDepth;
  const x = L.pegX[0], tw = L.track.width;
  assert.ok(tw > DEFAULTS.pegWidthBottom, 'track wider than the peg feet');
  // the strip of track beside a peg foot is cut down to the track floor
  const side = x + DEFAULTS.pegWidthBottom / 2 + 0.2;
  // (kept 2 mm clear of the track ends, whose corners are rounded)
  near(volumeIn(manifold, [side, L.track.y0 + 2, T - d + 0.01], [x + tw / 2 - 0.2, L.track.y1 - 2, T]), 0, 'solid in the track', 0.01);
  // and solid below the floor
  assert.ok(volumeIn(manifold, [side, L.track.y0 + 0.2, 0], [x + tw / 2 - 0.2, L.track.y1 - 0.2, T - d - 0.01]) > 10);
  // the track covers every peg foot
  near(L.track.y1 - L.track.y0, L.slots.at(-1).y1 - L.slots[0].y0 + 2 * (DEFAULTS.wall + DEFAULTS.rib) + 2 * DEFAULTS.trackSide, 'track length');
  manifold.delete();
});

test('trackDepth 0 leaves the base flat', () => {
  const { manifold, layout: L, s } = build({ laptops: three, trackDepth: 0 });
  assert.equal(s.status, 'NoError');
  const T = DEFAULTS.baseThickness, x = L.pegX[0];
  const side = x + DEFAULTS.pegWidthBottom / 2 + 0.2;
  const box = [[side, L.track.y0 + 2, T - 1], [side + 1, L.track.y1 - 2, T - 0.01]];
  near(volumeIn(manifold, ...box), (box[1][0] - box[0][0]) * (box[1][1] - box[0][1]) * (box[1][2] - box[0][2]), 'full base', 0.5);
  manifold.delete();
});

test('the base is never shallower than minBaseLength', () => {
  const { manifold, s } = build({ laptops: ['mbp14'] });
  near(s.size[1], DEFAULTS.minBaseLength, 'one-laptop base length');
  manifold.delete();
});

test('a stand too long for the bed is reported as not fitting', () => {
  const { manifold, s } = build({ laptops: three, gap: 35 });
  assert.equal(s.status, 'NoError');
  assert.ok(s.size[1] > 256);
  assert.equal(s.fitsBed, false);
  manifold.delete();
});

test('custom laptops and every preset build valid solids', () => {
  for (const laptops of [['x1c13'], ['mbp14'], ['mbp16'], [{ key: 'custom', thickness: 25 }], ['mbp16', 'mbp16', 'mbp16']]) {
    const { manifold, s } = build({ laptops });
    assert.equal(s.status, 'NoError', JSON.stringify(laptops));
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
  assert.equal(fileName(L), 'laptop-stand_x1c13-mbp14-mbp14_room4_gap12.stl');
  manifold.delete();
});
