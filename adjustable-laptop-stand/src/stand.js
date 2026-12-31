// Base geometry (remix of windy's Printables 986699, CC BY-NC-SA 4.0): docs/adjustable-laptop-stand/geometry.md
import { resolveLaptop, DEFAULT_LAPTOPS } from './laptops.js';

// windy's peg, measured from original/supportx4.stl: docs/adjustable-laptop-stand/geometry.md#original-peg
export const PEG = { file: 'original/supportx4.stl', depth: 28, height: 80, width: 30, screw: 15.5, keyDrop: 2 };
// windy's slot profile, measured from original/base.stl: docs/adjustable-laptop-stand/geometry.md#slots
const SLOT = { narrow: 6, narrowDepth: 3.5, channel: 8.4, endWall: 8.8 };

export const DEFAULTS = {
  laptops: DEFAULT_LAPTOPS,
  clearance: 4,       // extra room in each slot beyond the laptop's thickness
  gap: 5,             // dead space between one laptop's back peg foot and the next one's front peg foot
  slotTravel: 5,      // slot beyond the outermost screws, each end, to fine-tune peg positions
  baseWidth: 180,     // along the laptops' long side (original: 180)
  baseThickness: 8,   // original: 8
  lipHeight: 3,       // raised strip along each long edge (original: 3)
  minBaseLength: 120, // original: 120
  cornerRadius: 10,   // original: 10
  slotX: 57,          // slot centre to base centre (original: 57)
  bedSize: 256,       // Bambu P2S: 256 x 256 x 256
};

export function withDefaults(p = {}) {
  const o = { ...DEFAULTS, ...p };
  o.laptops = (o.laptops && o.laptops.length ? o.laptops : DEFAULT_LAPTOPS).map(resolveLaptop);
  return o;
}

// Slot and peg positions along Y, for the base and for placing preview pegs and laptops.
export function layout(params) {
  const p = withDefaults(params);
  const slots = p.laptops.map((l) => l.thickness + p.clearance);
  const inner = slots.reduce((a, b) => a + b, 0) + 2 * PEG.depth * slots.length + p.gap * (slots.length - 1);
  let y = -inner / 2;
  const slotList = [];
  const pegs = []; // face: Y of the laptop-facing side; dir: which way the buttress points; screw: Y of its screw
  slots.forEach((w, i) => {
    const y0 = y + PEG.depth, y1 = y0 + w;
    slotList.push({ y0, y1, center: y0 + w / 2, width: w, laptop: p.laptops[i] });
    pegs.push({ face: y0, dir: -1, screw: y0 - PEG.screw }, { face: y1, dir: 1, screw: y1 + PEG.screw });
    y = y1 + PEG.depth + p.gap;
  });
  // slot ends: docs/adjustable-laptop-stand/geometry.md#slots
  const end = SLOT.channel / 2 + SLOT.endWall;
  const reach = pegs.at(-1).screw + p.slotTravel;
  const length = Math.max(p.minBaseLength, 2 * (reach + end));
  return {
    params: p,
    length,
    width: p.baseWidth,
    height: p.baseThickness + p.lipHeight,
    slots: slotList,
    pegs,
    pegX: [-p.slotX, p.slotX],
    pegCount: 2 * pegs.length,
    track: { y0: -(length / 2 - end), y1: length / 2 - end }, // screw travel along each slot
  };
}

// Build the base as one solid. `wasm` is the initialised manifold-3d module.
export function buildBase(wasm, params) {
  const { Manifold, CrossSection } = wasm;
  // Free every intermediate: docs/adjustable-laptop-stand/geometry.md#wasm-memory
  const tmp = [];
  const t = (o) => { tmp.push(o); return o; };
  const L = layout(params);
  const p = L.params;
  const T = p.baseThickness, W = p.baseWidth;
  const rr = (w, l, r) =>
    t(t(CrossSection.square([Math.max(w - 2 * r, 0.01), Math.max(l - 2 * r, 0.01)], true)).offset(r, 'Round', 2, 64));
  const r = Math.min(p.cornerRadius, W / 2 - 2, L.length / 2 - 2);
  const outline = rr(W, L.length, r);

  // Plate plus a lip along each long edge: docs/adjustable-laptop-stand/geometry.md#base
  const plate = t(Manifold.extrude(outline, T));
  const h = p.lipHeight;
  const lip2d = (s) => t(new CrossSection([[[0, -1], [17.7, -1], [17.7, 0], [17.0, 0.2], [16.4, 0.5],
    [15.2, 2.0], [14.9, h - 0.2], [14.6, h], [0, h]].map(([u, z]) => [s * (W / 2 - u), T + z])[s > 0 ? 'reverse' : 'slice']()]));
  const lips = [-1, 1].map((s) => {
    const prism = t(Manifold.extrude(lip2d(s), L.length + 2, 0, 0, 1, true));
    return t(t(prism.rotate([90, 0, 0])).intersect(t(Manifold.extrude(outline, T + h))));
  });
  const base = t(Manifold.union([plate, ...lips]));

  // Two slots like windy's: narrow through-slot under a wider channel.
  const len = L.track.y1 - L.track.y0;
  const cuts = L.pegX.flatMap((x) => [
    t(t(Manifold.extrude(rr(SLOT.narrow, len + SLOT.narrow, SLOT.narrow / 2), SLOT.narrowDepth + 2)).translate([x, 0, -1])),
    t(t(Manifold.extrude(rr(SLOT.channel, len + SLOT.channel, SLOT.channel / 2), T - SLOT.narrowDepth + 1)).translate([x, 0, SLOT.narrowDepth])),
  ]);
  const out = base.subtract(t(Manifold.union(cuts)));
  for (const o of tmp) o.delete();
  return { manifold: out, layout: L };
}

// Facts for the UI and CLI: size, bed fit, solid volume.
export function summarize(manifold, L) {
  const bb = manifold.boundingBox();
  const size = [0, 1, 2].map((i) => bb.max[i] - bb.min[i]);
  const bed = L.params.bedSize;
  return {
    size,
    fitsBed: size[0] <= bed && size[1] <= bed && size[2] <= bed,
    volumeCm3: manifold.volume() / 1000,
    status: manifold.status(),
  };
}

// Binary STL from a manifold-3d mesh.
export function meshToStl(mesh, header = 'yoyo-threedee laptop stand base') {
  const nTri = mesh.triVerts.length / 3;
  const np = mesh.numProp;
  const vp = mesh.vertProperties;
  const buf = new ArrayBuffer(84 + 50 * nTri);
  const dv = new DataView(buf);
  for (let i = 0; i < Math.min(80, header.length); i++) dv.setUint8(i, header.charCodeAt(i) & 0x7f);
  dv.setUint32(80, nTri, true);
  let o = 84;
  const P = (k) => [vp[k * np], vp[k * np + 1], vp[k * np + 2]];
  for (let t = 0; t < nTri; t++) {
    const a = P(mesh.triVerts[3 * t]), b = P(mesh.triVerts[3 * t + 1]), c = P(mesh.triVerts[3 * t + 2]);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(...n) || 1; n = n.map((x) => x / len);
    for (const val of [...n, ...a, ...b, ...c]) { dv.setFloat32(o, val, true); o += 4; }
    dv.setUint16(o, 0, true); o += 2;
  }
  return new Uint8Array(buf);
}

export function fileName(L) {
  const p = L.params;
  const names = p.laptops.map((l) => l.key === 'custom' ? `custom${l.thickness}` : l.key).join('-');
  return `laptop-stand-base_${names}_room${p.clearance}_gap${p.gap}.stl`;
}

export const PEG_FILE_NAME = 'laptop-stand-peg.stl';
