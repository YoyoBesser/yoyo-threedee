// Browser preview + STL download: docs/adjustable-laptop-stand/preview.md
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import Module from 'manifold-3d';
import { buildBase, summarize, meshToStl, fileName, DEFAULTS, PEG, PEG_FILE_NAME } from './stand.js';
import { LAPTOPS, DEFAULT_LAPTOPS, matchingLaptops } from './laptops.js';
import { initTips } from './tips.js';

const $ = (id) => document.getElementById(id);
const MAX = 6;

// ---------- state (kept in the URL so a setup can be bookmarked) ----------
const state = {
  laptops: DEFAULT_LAPTOPS.map((key) => ({ key, thickness: LAPTOPS[key].thickness })),
  clearance: DEFAULTS.clearance,
  gap: DEFAULTS.gap,
  baseWidth: DEFAULTS.baseWidth,
  showLaptops: true,
};
try {
  const q = new URLSearchParams(location.hash.slice(1));
  if (q.get('l')) {
    state.laptops = q.get('l').split(',').map((s) => {
      const [key, t] = s.split(':');
      const k = LAPTOPS[key] ? key : 'custom';
      return { key: k, thickness: Number(t) || LAPTOPS[k].thickness };
    }).slice(0, MAX);
  }
  for (const k of ['clearance', 'gap', 'baseWidth']) if (q.get(k)) state[k] = Number(q.get(k));
} catch {}
const saveHash = () => {
  const q = new URLSearchParams({
    l: state.laptops.map((l) => l.key === 'custom' ? `custom:${l.thickness}` : l.key).join(','),
    clearance: state.clearance, gap: state.gap, baseWidth: state.baseWidth,
  });
  try { history.replaceState(null, '', '#' + q); } catch {}
};

// ---------- scene ----------
const view = $('view');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
view.appendChild(renderer.domElement);
const labels = new CSS2DRenderer();
labels.domElement.style.position = 'absolute';
labels.domElement.style.inset = '0';
labels.domElement.style.pointerEvents = 'none';
view.appendChild(labels.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf4f2ee);
// Z up, like the STL and the slicer
THREE.Object3D.DEFAULT_UP.set(0, 0, 1);
const camera = new THREE.PerspectiveCamera(35, 1, 1, 5000);
camera.up.set(0, 0, 1);
camera.position.set(420, -520, 360);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 70);
controls.enableDamping = true;

scene.add(new THREE.HemisphereLight(0xffffff, 0xb9b2a6, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(250, -300, 600);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -400, right: 400, top: 400, bottom: -400, near: 10, far: 2000 });
scene.add(sun);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.ShadowMaterial({ opacity: 0.18 }));
ground.receiveShadow = true;
scene.add(ground);
// 256 mm P2S bed outline, for scale
const bed = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.PlaneGeometry(256, 256)),
  new THREE.LineBasicMaterial({ color: 0xbdb7ad }));
bed.position.z = 0.2;
scene.add(bed);

const standMat = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.65, metalness: 0 });
const pegMat = new THREE.MeshStandardMaterial({ color: 0xd8cfc0, roughness: 0.6, metalness: 0 });
let standMesh = null;
const pegGroup = new THREE.Group();
scene.add(pegGroup);
const laptopGroup = new THREE.Group();
scene.add(laptopGroup);

// windy's peg, loaded once: docs/adjustable-laptop-stand/preview.md#pegs
let pegBytes = null, pegGeo = null;
const pegReady = fetch(PEG.file).then((r) => { if (!r.ok) throw new Error(`peg STL: HTTP ${r.status}`); return r.arrayBuffer(); })
  .then((buf) => {
    pegBytes = new Uint8Array(buf);
    pegGeo = new STLLoader().parse(buf);
    pegGeo.computeBoundingBox();
    const b = pegGeo.boundingBox;
    pegGeo.translate(-(b.min.x + b.max.x) / 2, -b.min.y - PEG.keyDrop, -b.min.z); // foot on y = 0, key below
  });
// Print pose (x, y up the peg, z back from the face) to stand pose: docs/adjustable-laptop-stand/preview.md#pegs
function placePeg(x, g, baseTop) {
  const m = new THREE.Mesh(pegGeo, pegMat);
  m.castShadow = m.receiveShadow = true;
  m.matrixAutoUpdate = false;
  m.matrix.set(
    -g.dir, 0, 0, x,
    0, 0, g.dir, g.face,
    0, 1, 0, baseTop,
    0, 0, 0, 1);
  return m;
}

function resize() {
  const w = view.clientWidth, h = view.clientHeight;
  renderer.setSize(w, h);
  labels.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

// ---------- placeholder laptops ----------
function makeLaptop(l, slot, baseTop) {
  const g = new THREE.Group();
  const t = l.thickness, w = l.width, d = l.depth;
  const body = new THREE.MeshStandardMaterial({ color: l.color, roughness: 0.35, metalness: l.color > 0x888888 ? 0.6 : 0.1 });
  const seam = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
  // two halves (base and lid) with a dark seam between them
  const half = (t - 0.8) / 2;
  const mk = (thick, y) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, thick, d, 3, Math.min(thick / 2 - 0.01, 4)), body);
    m.position.set(0, y, d / 2);
    m.castShadow = true;
    return m;
  };
  g.add(mk(half, -t / 2 + half / 2));
  g.add(mk(half, t / 2 - half / 2));
  const s = new THREE.Mesh(new THREE.BoxGeometry(w - 8, 0.8, d - 8), seam);
  s.position.set(0, 0, d / 2);
  g.add(s);
  g.position.set(0, slot.center, baseTop);
  const div = document.createElement('div');
  div.className = 'tag';
  div.textContent = `${l.name} · ${t} mm`;
  const tag = new CSS2DObject(div);
  tag.position.set(w / 2 + 10, 0, d * 0.75);
  g.add(tag);
  return g;
}

// ---------- geometry ----------
let wasm = null;
let current = null;
function rebuild() {
  if (!wasm) return;
  const params = {
    laptops: state.laptops.map((l) => l.key === 'custom' ? { key: 'custom', thickness: l.thickness } : l.key),
    clearance: state.clearance, gap: state.gap, baseWidth: state.baseWidth,
  };
  if (current) current.manifold.delete();
  current = buildBase(wasm, params);
  const mesh = current.manifold.getMesh();
  const np = mesh.numProp;
  const pos = new Float32Array((mesh.vertProperties.length / np) * 3);
  for (let i = 0, j = 0; i < mesh.vertProperties.length; i += np, j += 3) {
    pos[j] = mesh.vertProperties[i]; pos[j + 1] = mesh.vertProperties[i + 1]; pos[j + 2] = mesh.vertProperties[i + 2];
  }
  let geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(new THREE.BufferAttribute(mesh.triVerts, 1));
  geo = geo.toNonIndexed(); // flat shading for crisp printed edges
  geo.computeVertexNormals();
  if (standMesh) { standMesh.geometry.dispose(); scene.remove(standMesh); }
  standMesh = new THREE.Mesh(geo, standMat);
  standMesh.castShadow = standMesh.receiveShadow = true;
  scene.add(standMesh);

  // pegs, where they sit for these laptops
  pegGroup.clear();
  const P = current.layout;
  for (const x of P.pegX) for (const g of P.pegs) pegGroup.add(placePeg(x, g, P.params.baseThickness));

  // laptops
  laptopGroup.children.slice().forEach((c) => {
    c.traverse((o) => { if (o.isCSS2DObject) o.element.remove(); if (o.geometry) o.geometry.dispose(); });
    laptopGroup.remove(c);
  });
  const L = current.layout;
  L.slots.forEach((slot) => laptopGroup.add(makeLaptop(slot.laptop, slot, L.height)));
  laptopGroup.visible = state.showLaptops;

  // stats
  const s = summarize(current.manifold, L);
  const f = (x) => x.toFixed(0);
  $('stats').innerHTML = `
    <div><span>Base size</span><span>${f(s.size[0])} × ${f(s.size[1])} × ${f(s.size[2])} mm</span></div>
    <div><span>Fits the P2S bed</span><span class="${s.fitsBed ? 'ok' : 'bad'}">${s.fitsBed ? 'Yes' : 'No, too long'}</span></div>
    <div><span>Slots</span><span>${L.slots.map((sl) => sl.width.toFixed(1)).join(' / ')} mm</span></div>
    <div><span>Base volume</span><span>${s.volumeCm3.toFixed(0)} cm³</span></div>`;
  $('printnote').textContent = `Print 1 base and ${L.pegCount} pegs for this configuration. `
    + `Each peg needs an M5×10 screw and an M5 nut. Pegs you already printed fit.`;
  $('download').disabled = s.status !== 'NoError';
  $('downloadPeg').disabled = false;
  saveHash();
}

// ---------- controls ----------
// Picker options grouped by maker, filtered by the slot's search box.
function fillOptions(sel, current, query) {
  sel.innerHTML = '';
  const groups = {};
  for (const [k, v] of matchingLaptops(query, current)) {
    const o = document.createElement('option');
    o.value = k; o.textContent = k === 'custom' ? 'Custom thickness…' : `${v.name} (${v.thickness} mm)`;
    o.selected = k === current;
    if (!v.group) { sel.appendChild(o); continue; }
    if (!groups[v.group]) sel.appendChild(groups[v.group] = Object.assign(document.createElement('optgroup'), { label: v.group }));
    groups[v.group].appendChild(o);
  }
}

function renderSlots() {
  $('count').textContent = state.laptops.length;
  $('minus').disabled = state.laptops.length <= 1;
  $('plus').disabled = state.laptops.length >= MAX;
  const ol = $('slots');
  ol.innerHTML = '';
  state.laptops.forEach((l, i) => {
    const li = document.createElement('li');
    const sel = document.createElement('select');
    const search = Object.assign(document.createElement('input'), {
      type: 'search', className: 'search', placeholder: 'Search laptops…', ariaLabel: `Search laptops for slot ${i + 1}`,
    });
    search.oninput = () => fillOptions(sel, l.key, search.value);
    fillOptions(sel, l.key, '');
    sel.onchange = () => {
      l.key = sel.value;
      if (l.key !== 'custom') l.thickness = LAPTOPS[l.key].thickness;
      renderSlots(); schedule();
    };
    const pick = document.createElement('div');
    pick.className = 'pick';
    pick.append(search, sel);
    li.appendChild(pick);
    if (l.key === 'custom') {
      const row = document.createElement('div');
      row.className = 'custom';
      const inp = document.createElement('input');
      inp.type = 'number'; inp.min = 5; inp.max = 60; inp.step = 0.1; inp.value = l.thickness;
      inp.oninput = () => { const v = Number(inp.value); if (v >= 5 && v <= 60) { l.thickness = v; schedule(); } };
      row.append('Thickness', inp, 'mm');
      li.appendChild(row);
    }
    ol.appendChild(li);
  });
}
$('minus').onclick = () => { state.laptops.pop(); renderSlots(); schedule(); };
$('plus').onclick = () => {
  const last = state.laptops[state.laptops.length - 1] || { key: 'mbp14', thickness: 15.5 };
  state.laptops.push({ ...last }); renderSlots(); schedule();
};
for (const id of ['clearance', 'gap', 'baseWidth']) {
  const el = $(id);
  el.value = state[id];
  const show = () => { $(id + 'V').textContent = `${state[id]} mm`; };
  show();
  el.oninput = () => { state[id] = Number(el.value); show(); schedule(); };
}
$('showLaptops').onchange = (e) => { state.showLaptops = e.target.checked; laptopGroup.visible = state.showLaptops; };
// claude.ai downloads capability, else link: docs/adjustable-laptop-stand/preview.md#downloads
let claudeDownloads = null;
const getDownloads = () => (claudeDownloads ??= window.claude?.use ? window.claude.use('downloads').catch(() => null) : Promise.resolve(null));
async function save(bytes, name) {
  const dl = await getDownloads();
  if (dl) {
    try { await dl.save({ filename: name, data: bytes }); }
    catch (e) { if (e?.code !== 'declined') $('dlnote').textContent = 'The download did not go through here. Try the page on a computer.'; }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([bytes], { type: 'model/stl' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
$('download').onclick = () => { if (current) save(meshToStl(current.manifold.getMesh()), fileName(current.layout)); };
$('downloadPeg').onclick = () => { if (pegBytes) save(pegBytes, PEG_FILE_NAME); };

let timer = 0;
function schedule() { clearTimeout(timer); timer = setTimeout(rebuild, 60); }

renderSlots();
initTips();
resize();
renderer.setAnimationLoop(() => { controls.update(); renderer.render(scene, camera); labels.render(scene, camera); });

Promise.all([Module(), pegReady]).then(([m]) => {
  m.setup();
  wasm = m;
  $('loading').remove();
  rebuild();
}).catch((e) => { $('loading').textContent = 'Could not load the geometry engine: ' + e.message; });
