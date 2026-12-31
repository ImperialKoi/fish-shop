import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import { inkPart, shared, setTheme, setWaterline, setResolution, TOKENS } from './ink.js';

const Q = new URLSearchParams(location.search), num = (k, d) => Q.has(k) ? parseFloat(Q.get(k)) : d;
const canvas = document.querySelector('canvas'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: true, preserveDrawingBuffer: true });
renderer.setClearColor(0, 0); renderer.outputColorSpace = THREE.LinearSRGBColorSpace;       // the ink shaders write finished sRGB themselves
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(num('fov', 22), 1, .01, 50), ctrl = new OrbitControls(cam, canvas);
ctrl.enableDamping = true;
let parts = [], root, night = num('night', 0), x = num('x', 0), fill = num('fill', 1);
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

function size() {
  const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio, 2); renderer.setPixelRatio(d); renderer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); setResolution(w, h, d); parts.forEach(p => p.ctl.sync());
}
export async function load(id) {
  const g = await loader.loadAsync(`/out/${id}${Q.get('raw') ? '.raw' : ''}.glb`); if (root) scene.remove(root); root = g.scene; scene.add(root); parts = [];
  const nodes = []; root.traverse(o => { if (o.userData.part) nodes.push(o); });
  for (const n of nodes) parts.push({ id: n.userData.part, label: n.userData.label, order: n.userData.order, drawn: n.userData.finish === 'drawn', option: !!n.userData.option, home: n.position.clone(), ex: new THREE.Vector3(...n.userData.explode), node: n, ctl: inkPart(n) });
  parts.sort((a, b) => a.order - b.order); apply(); frame();
}
function apply() {
  setTheme(night);
  const w = num('split', 0); setWaterline(w); document.body.style.background = night > .5 ? TOKENS.night : w > 0 ? `linear-gradient(${TOKENS.night} ${w * 100}%, ${TOKENS.paper} ${w * 100}%)` : Q.get('white') ? '#fff' : TOKENS.paper;
  const only = Q.get('only')?.split(','), hot = Q.get('hot')?.split(',') || [], drawn = Q.get('drawn')?.split(',') || [];
  for (const p of parts) {
    p.node.position.copy(p.home).addScaledVector(p.ex, x); p.node.visible = (!only || only.includes(p.id)) && !(p.option && x < .5);   // optional extras appear once the machine is apart
    p.ctl.fill = p.drawn || drawn.includes(p.id) ? 0 : fill; p.ctl.hot = hot.includes(p.id) ? 1 : 0; p.ctl.dim = num('dim', 0) && !hot.includes(p.id) ? num('dim', 0) : 0;
  }
}
function frame() {
  const b = new THREE.Box3(); scene.updateMatrixWorld(true); for (const p of parts) if (p.node.visible) b.expandByObject(p.node);
  const c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), a = THREE.MathUtils.degToRad(num('turn', 32)), t = THREE.MathUtils.degToRad(num('tilt', 20));
  c.x += num('cx', 0); c.y += num('cy', 0); c.z += num('cz', 0);
  const dir = new THREE.Vector3(Math.sin(a) * Math.cos(t), Math.sin(t), Math.cos(a) * Math.cos(t)), v = THREE.MathUtils.degToRad(cam.fov) / 2;
  const hw = (Math.abs(Math.cos(a)) * s.x + Math.abs(Math.sin(a)) * s.z) / 2, hh = (s.y * Math.cos(t) + Math.sin(t) * (Math.abs(Math.sin(a)) * s.x + Math.abs(Math.cos(a)) * s.z)) / 2;
  const d = Math.max(hh / Math.tan(v), hw / (Math.tan(v) * cam.aspect)) * 1.12 / num('zoom', 1) + Math.max(s.x, s.z) / 2;
  cam.position.copy(c).addScaledVector(dir, d); cam.near = d / 50; cam.far = d * 8; cam.updateProjectionMatrix(); ctrl.target.copy(c); ctrl.update();
}
if (Q.get('white')) { shared.uPaper.value.setRGB(1, 1, 1); document.documentElement.style.background = '#fff'; }
addEventListener('resize', size); size();
await load(Q.get('m') || 'canister-hw303b');
const _v = new THREE.Vector3();
renderer.setAnimationLoop(() => {
  ctrl.update(); const k = shared.uRes.value.y / shared.uDpr.value / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)));
  for (const p of parts) { const pxPerMm = k / cam.position.distanceTo(p.node.getWorldPosition(_v)) * .001; p.ctl.detail = THREE.MathUtils.smoothstep(pxPerMm, .55, 1.5) * .85 + .15 * (pxPerMm > .5); }
  renderer.render(scene, cam);
});
requestAnimationFrame(() => requestAnimationFrame(() => { window.__ready = { tris: renderer.info.render.triangles, calls: renderer.info.render.calls, parts: parts.length }; }));
window.bench = { set x(v) { x = v; apply(); }, set fill(v) { fill = v; apply(); }, set night(v) { night = v; apply(); }, parts, frame };
