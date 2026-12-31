// Parametric vertical laptop stand.
// Remix of "Adjustable laptop stand" by windy (Chen Ma), Printables model
// 986699, CC BY-NC-SA 4.0. The base footprint, peg height and peg taper follow
// the original; the pegs are fixed in place for the laptops you pick instead
// of sliding on M5 screws. Every laptop sits between its own pair of
// identical pegs (one mirrored), with dead space between neighbouring pairs.
// Each row of pegs stands in a shallow track recessed into the base, like the
// original's slot track.
//
// Axes: X = along the laptops' long side, Y = laptops stacked side by side,
// Z = up. Base centred on X/Y, sitting on Z = 0. Units: mm.
import { resolveLaptop, DEFAULT_LAPTOPS } from './laptops.js';

export const DEFAULTS = {
  laptops: DEFAULT_LAPTOPS,
  clearance: 4,       // extra room in each slot beyond the laptop's thickness
  gap: 12,            // dead space between one laptop's back peg foot and the next one's front peg foot
  baseWidth: 180,     // along the laptops' long side (original: 180)
  baseThickness: 8,
  margin: 6,          // base beyond the outer pegs, front and back
  minBaseLength: 120, // never shallower than the original base, for stability
  cornerRadius: 10,
  pegHeight: 82,      // above the base (original: 82)
  pegWidthBottom: 30, // original: 30, tapering to about 16 at the top
  pegWidthTop: 16,
  pegInset: 15,       // base edge to the outside of each peg column
  wall: 4,            // outer peg's flat plate (original: 4)
  rib: 16,            // outer peg's buttress depth at the base
  ribHeight: 0.7,     // buttress height, as a share of peg height
  leadIn: 2,          // chamfer on peg tops so laptops slide in
  trackDepth: 2,      // recessed track under each row of pegs, into the base
  trackSide: 2,       // track beyond the pegs' feet, each side and at the ends
  bedSize: 256,       // Bambu P2S: 256 x 256 x 256
};

export function withDefaults(p = {}) {
  const o = { ...DEFAULTS, ...p };
  o.laptops = (o.laptops && o.laptops.length ? o.laptops : DEFAULT_LAPTOPS).map(resolveLaptop);
  return o;
}

// Slot positions along Y, for the geometry and for placing preview laptops.
export function layout(params) {
  const p = withDefaults(params);
  const peg = p.wall + p.rib; // one peg's footprint along Y
  const slots = p.laptops.map((l) => l.thickness + p.clearance);
  const inner = slots.reduce((a, b) => a + b, 0) + 2 * peg * slots.length + p.gap * (slots.length - 1);
  const length = Math.max(p.minBaseLength, 2 * p.margin + inner);
  let y = -inner / 2;
  const slotList = [];
  const pegs = []; // face: Y of the laptop-facing side; dir: which way the buttress points
  slots.forEach((w, i) => {
    const y0 = y + peg, y1 = y0 + w;
    slotList.push({ y0, y1, center: y0 + w / 2, width: w, laptop: p.laptops[i] });
    pegs.push({ face: y0, dir: -1 }, { face: y1, dir: 1 });
    y = y1 + peg + p.gap;
  });
  const pegX = p.baseWidth / 2 - p.pegInset - p.pegWidthBottom / 2;
  return {
    params: p,
    length,
    width: p.baseWidth,
    height: p.baseThickness + p.pegHeight,
    slots: slotList,
    pegs,
    pegX: [-pegX, pegX],
    // track under each peg row: covers every peg foot plus trackSide around it
    track: {
      width: p.pegWidthBottom + 2 * p.trackSide,
      y0: -inner / 2 - p.trackSide,
      y1: inner / 2 + p.trackSide,
    },
  };
}

// Build the stand as one solid. `wasm` is the initialised manifold-3d module.
export function buildStand(wasm, params) {
  const { Manifold, CrossSection } = wasm;
  // Every intermediate wasm object is freed at the end, so rebuilding on each
  // slider move doesn't leak memory in the page.
  const tmp = [];
  const t = (o) => { tmp.push(o); return o; };
  const L = layout(params);
  const p = L.params;
  const T = p.baseThickness;
  const H = p.pegHeight;
  // pegs reach down to the track floor, plus 1 mm into it so the union is solid
  const sink = Math.min(p.trackDepth, T - 2) + 1;

  // Base: rounded plate with a stepped top edge, like the original, and a
  // small bottom chamfer against elephant's foot.
  const rr = (w, l, r) =>
    t(t(CrossSection.square([w - 2 * r, l - 2 * r], true)).offset(r, 'Round', 2, 64));
  const r = Math.min(p.cornerRadius, p.baseWidth / 2 - 2, L.length / 2 - 2);
  const step = 1.5, foot = 0.6;
  const base = t(Manifold.union([
    t(Manifold.extrude(rr(p.baseWidth - 2 * foot, L.length - 2 * foot, r - foot), foot)),
    t(t(Manifold.extrude(rr(p.baseWidth, L.length, r), T - step - foot)).translate([0, 0, foot])),
    t(t(Manifold.extrude(rr(p.baseWidth - 2 * step, L.length - 2 * step, r - step), step)).translate([0, 0, T - step])),
  ]));
  // Recessed track under each row of pegs.
  const tk = L.track, tDepth = sink - 1;
  const tracks = tDepth > 0 ? L.pegX.map((x) =>
    t(t(Manifold.extrude(rr(tk.width, tk.y1 - tk.y0, 1.5), tDepth + 1))
      .translate([x, (tk.y0 + tk.y1) / 2, T - tDepth]))) : [];
  const trackedBase = tracks.length ? t(base.subtract(t(Manifold.union(tracks)))) : base;

  // Side taper of every peg (seen from the front): 30 mm at the base to
  // 16 mm at the top, top corners rounded. Extruded through all of Y.
  const tr = 3;
  const taper2d = t(t(t(new CrossSection([[
    [-p.pegWidthBottom / 2, -sink - 5], [p.pegWidthBottom / 2, -sink - 5],
    [p.pegWidthBottom / 2, 0], [p.pegWidthTop / 2, H], [-p.pegWidthTop / 2, H],
    [-p.pegWidthBottom / 2, 0],
  ]])).offset(-tr, 'Round', 2, 32)).offset(tr, 'Round', 2, 32));
  // extrude along Z, then rotate so the sketch's Y becomes world Z
  const taper = t(t(Manifold.extrude(taper2d, L.length + 20, 0, 0, 1, true)).rotate([90, 0, 0]));

  // A peg's side profile in (u, z): u = distance from its laptop-facing side.
  // Extruded along world X: (u, z, w) -> (w, u, z).
  const profileToPeg = (poly) =>
    t(t(Manifold.extrude(t(new CrossSection([poly])), p.pegWidthBottom + 2, 0, 0, 1, true))
      .warp((v) => { const [u, z, w] = v; v[0] = w; v[1] = u; v[2] = z; }));

  const lead = Math.min(p.leadIn, p.wall - 0.8);
  const ribH = p.ribHeight * H;
  // Every peg: flat plate with a sloped buttress behind it.
  const outerProfile = [
    [0, -sink], [p.wall + p.rib, -sink], [p.wall + p.rib, 0], [p.wall, ribH],
    [p.wall, H], [lead, H], [0, H - lead],
  ];
  const backPeg = t(profileToPeg(outerProfile).intersect(taper)); // buttress points +Y
  const frontPeg = t(backPeg.mirror([0, 1, 0]));                    // buttress points -Y

  const pegs = [];
  for (const x of L.pegX) {
    for (const g of L.pegs) pegs.push(t((g.dir < 0 ? frontPeg : backPeg).translate([x, g.face, T])));
  }
  const stand = Manifold.union([trackedBase, ...pegs]);
  for (const o of tmp) o.delete();
  return { manifold: stand, layout: L };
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
export function meshToStl(mesh, header = 'yoyo-threedee laptop stand') {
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
  return `laptop-stand_${names}_room${p.clearance}_gap${p.gap}.stl`;
}
