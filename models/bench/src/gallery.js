// The review page: every model, the way the site will show it. Built into one file by bench/build-gallery.mjs.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import { inkPart, shared, setWaterline, setResolution } from './ink.js';

const $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const DATA = JSON.parse($('#plates').textContent), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, Q = new URLSearchParams(location.search), REEF = 'reef-cutaway', OPEN = .55;
const plate = $('.plate'), canvas = $('canvas'), bar = $('.bar'), caption = $('figcaption'), slider = $('#apart'), line = $('.line');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: true }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setClearColor(0, 0);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, 1, .01, 60), ctrl = new OrbitControls(cam, canvas); ctrl.enableDamping = !calm; ctrl.enablePan = false;
canvas.style.touchAction = 'pan-y';      // sideways turns the model, up and down still scrolls the page. OrbitControls sets this inline, so it must be undone here
const ticks = [...document.querySelectorAll('.scale > *')], loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), cache = new Map();
let cur, parts = [], rows = [], x = 0, xTo = 0, wl = 0, wlTo = 0, chosen = null, fault = null, drawn = false, dirty = true, touched = false, request = 0, goal = null;
canvas.addEventListener('webglcontextrestored', () => dirty = true);

// ---------------------------------------------------------------- loading
const bytes = id => { const b = atob($('#glb-' + id).textContent), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
async function build(id) {
  const root = (await loader.parseAsync(bytes(id), '')).scene, list = [], nodes = []; root.traverse(o => { if (o.userData.part) nodes.push(o); });
  for (const n of nodes) { const u = n.userData, off = u.finish === 'drawn'; list.push({ id: u.part, label: u.label, order: u.order, role: u.role, opens: u.opens, scenery: off, option: !!u.option, home: n.position.clone(), ex: new THREE.Vector3(...u.explode), node: n, ctl: inkPart(n), now: { fill: off ? 0 : 1, dim: 0, hot: 0 } }); }
  root.updateMatrixWorld(true);
  for (const p of list) { p.box = new THREE.Box3().setFromObject(p.node); p.mid = p.node.userData.anchor ? new THREE.Vector3(...p.node.userData.anchor).multiplyScalar(.001) : p.box.getCenter(new THREE.Vector3()); p.ctl.fill = p.now.fill; }
  return { root, list: list.sort((a, b) => a.order - b.order) };
}
const get = id => { if (!cache.has(id)) cache.set(id, build(id).catch(e => { cache.delete(id); throw e; })); return cache.get(id); };

async function open(id, byHand) {
  const me = ++request; plate.classList.add('loading'); plate.classList.remove('failed'); await new Promise(r => setTimeout(r, 30));
  try {
    const g = await get(id); if (me !== request) return;                    // a later click won
    for (const o of [...scene.children]) scene.remove(o); cur = id; scene.add(g.root); parts = g.list; chosen = fault = goal = null; x = xTo = 0; slider.value = 0; touched = false; list(); paint(); aim({ reset: true });
    if (byHand) $('#cap').focus({ preventScroll: true });
  } catch (e) { if (me === request) plate.classList.add('failed'); console.error(e); } finally { if (me === request) plate.classList.remove('loading'); dirty = true; }
}

// ---------------------------------------------------------------- the page beside the plate
function list() {
  const d = DATA.find(p => p.id === cur), reef = cur === REEF; document.querySelectorAll('.plates button').forEach(b => b.dataset.id === cur ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
  $('#cap-n').textContent = `Plate ${DATA.indexOf(d) + 1}`; $('#cap-t').textContent = d.caption; $('#apart-l').textContent = reef ? 'Go down' : 'Pull apart'; $('#parts-h').textContent = reef ? 'Machines' : 'Parts';
  rows = []; for (const p of reef ? parts.filter(p => p.role === 'machine') : parts) { const r = rows.find(r => r.label === p.label); r ? r.parts.push(p) : rows.push({ label: p.label, parts: [p] }); }
  $('.parts ol').replaceChildren(...rows.map((r, i) => {
    r.n = i + 1; const li = el('li'), b = r.btn = el('button', 'row'), to = r.parts[0].opens; b.type = 'button'; b.append(el('span', 'num', String(r.n)), el('span', 'name', r.label + (r.parts.length > 1 ? ` ×${r.parts.length}` : '')));
    b.onclick = () => { if (to) return open(to, true); fault = null; chosen = chosen === r ? null : r; paint(); reveal(); }; li.append(b);
    if (reef) { li.append(el('span', 'none', to ? 'open plate' : 'simple model')); return li; }
    const s = d.parts[r.parts[0].id], k = s?.products[0]; if (!k) { li.append(el('span', 'none', 'not sold alone')); return li; }
    const a = el('a', 'shop', s.note ? 'in your shop, check' : 'in your shop'); a.href = 'https://reefshops.com/products/' + k; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('aria-label', `${r.label}: see the product in your shop`); if (s.note) a.title = s.note; li.append(a); return li;
  }));
  $('.faults').hidden = !d.symptoms.length; $('.chips').replaceChildren(...d.symptoms.map(s => { const b = s.btn = el('button', 'chip', s.say); b.type = 'button'; b.onclick = () => { chosen = null; fault = fault === s ? null : s; paint(); reveal(); }; return b; }));
  $('.ask').hidden = !d.ask.length; $('.ask ul').replaceChildren(...d.ask.map(q => el('li', null, q))); $('.safety').hidden = !d.safety; $('.safety').textContent = d.safety || '';
}
function paint() {
  const lit = fault ? new Set(fault.parts) : null, pick = chosen ? new Set(chosen.parts) : null;
  for (const p of parts) p.want = { fill: p.scenery || drawn ? 0 : pick ? +pick.has(p) : 1, hot: lit?.has(p.id) ? 1 : 0, dim: lit && !lit.has(p.id) ? .62 : 0 };
  for (const r of rows) { r.btn.setAttribute('aria-pressed', chosen === r); r.btn.classList.toggle('lit', !!lit && r.parts.some(p => lit.has(p.id))); }
  for (const s of DATA.find(p => p.id === cur).symptoms) s.btn.setAttribute('aria-pressed', fault === s);
  $('#why').textContent = fault ? fault.because + (fault.sure ? '' : ' Part of this is reasoning, not yet confirmed.') : ''; dirty = true;
}
// A part inside a closed machine cannot be seen, so asking for one opens the machine.
function reveal() { if (cur === REEF) return; if ((chosen || fault) && x < OPEN) pull(1); else aim({ glide: true }); }
function pull(to) { xTo = to; if (calm) { x = to; slider.value = x; aim(); } dirty = true; }

// ---------------------------------------------------------------- camera
const V = new THREE.Vector3(), B = new THREE.Box3(), rad = THREE.MathUtils.degToRad, mix = THREE.MathUtils.lerp;
const lens = () => { const D = cam.position.distanceTo(ctrl.target); cam.near = D / 80; cam.far = D * 12 + 4; cam.updateProjectionMatrix(); };
const land = () => { ctrl.target.copy(goal.t); cam.position.copy(goal.p); goal = null; lens(); ctrl.update(); };
function around(set, room) { B.makeEmpty(); for (const p of parts) if (!(p.option && x < .5) && (!set || set.has(p))) B.union(p.box.clone().translate(V.copy(p.ex).multiplyScalar(x * .001))); const c = B.getCenter(new THREE.Vector3()), s = B.getSize(new THREE.Vector3()); if (room) s.setLength(Math.max(.16, s.length() * room)); return { c, s }; }
function aim({ reset, glide } = {}) {
  const d = DATA.find(p => p.id === cur), dir = cam.position.clone().sub(ctrl.target);
  if (reset || !dir.lengthSq()) { const a = rad(+(Q.get('turn') ?? d.turn)), t = rad(+(Q.get('tilt') ?? d.tilt)); dir.set(Math.sin(a) * Math.cos(t), Math.sin(t), Math.cos(a) * Math.cos(t)); } dir.normalize(); let c, s, whole = 1.9;
  if (cur === REEF) { // the descent: whole system, then the reef, then the cabinet
    const S = [[0, .83, 1.72], [.4, 1.06, .74], [1, .37, .80]], i = x < .4 ? 0 : 1, k = THREE.MathUtils.smoothstep(x, S[i][0], S[i + 1][0]); c = new THREE.Vector3(0, mix(S[i][1], S[i + 1][1], k), 0); s = new THREE.Vector3(1, mix(S[i][2], S[i + 1][2], k), .3);
  } else {
    ({ c, s } = around()); whole = s.length(); const set = x > OPEN && (chosen ? new Set(chosen.parts.slice(0, 1)) : fault ? new Set(parts.filter(p => fault.parts.includes(p.id))) : null);
    if (set) { const n = around(set, chosen ? 1.9 : 1.6); if (n.s.length() < s.length() * .9) ({ c, s } = n); }
  }
  const h = plate.clientHeight, top = caption.offsetHeight + 30, low = bar.offsetHeight + 40, room = Math.max(.35, (h - top - low) / h);      // keep clear of the caption and the controls
  const f = rad(cam.fov) / 2, flat = Math.hypot(dir.x, dir.z) || 1, ax = Math.abs(dir.x / flat), az = Math.abs(dir.z / flat), hw = (az * s.x + ax * s.z) / 2, hh = (s.y * flat + Math.abs(dir.y) * (ax * s.x + az * s.z)) / 2;
  const D = Math.max(hh / Math.tan(f) / room, hw / (Math.tan(f) * cam.aspect)) * 1.04 + Math.max(s.x, s.z) * .35, up = new THREE.Vector3(-dir.x * dir.y, flat * flat, -dir.z * dir.y).normalize();
  c.addScaledVector(up, -(low - top) / h * D * Math.tan(f)); ctrl.minDistance = Math.min(.12, D * .3); ctrl.maxDistance = Math.max(D * 1.8, whole * 5); /* always room to see the whole machine */ goal = { t: c, p: c.clone().addScaledVector(dir, D) }; if (!glide || calm) land(); dirty = true;
}
function nudge(turn, tilt, zoom) { goal = null; touched = true; const o = cam.position.clone().sub(ctrl.target), q = new THREE.Spherical().setFromVector3(o); q.theta += turn; q.phi = Math.min(Math.PI - .05, Math.max(.05, q.phi + tilt)); q.radius = Math.min(ctrl.maxDistance, Math.max(ctrl.minDistance, q.radius * zoom)); cam.position.copy(ctrl.target).add(o.setFromSpherical(q)); lens(); dirty = true; }
canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [-.14, 0, 1], ArrowRight: [.14, 0, 1], ArrowUp: [0, -.1, 1], ArrowDown: [0, .1, 1], '+': [0, 0, .85], '=': [0, 0, .85], '-': [0, 0, 1.18] }[e.key]; if (k) { nudge(...k); e.preventDefault(); } });

// ---------------------------------------------------------------- numbered leader lines, in two margins so they never cross
const svg = $('.leaders'), NS = 'http://www.w3.org/2000/svg', mark = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
function leaders() {
  const w = plate.clientWidth, h = plate.clientHeight, reef = cur === REEF; svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.replaceChildren(); if (!reef && x <= OPEN) return; const L = [], R = [], mid = V.copy(ctrl.target).project(cam).x;
  for (const r of rows) { const p = r.parts[0]; if (p.option && x < .5) continue; const m = p.mid.clone(); if (!reef) m.addScaledVector(p.ex, x * .001); m.project(cam); if (Math.abs(m.x) > 1.02 || Math.abs(m.y) > .97 || m.z > 1) continue; (m.x < mid ? L : R).push({ r, ax: (m.x + 1) / 2 * w, ay: (1 - m.y) / 2 * h }); }
  const last = h - bar.offsetHeight - 42;
  for (const [side, col] of [[-1, L], [1, R]]) {
    if (!col.length) continue; col.sort((a, b) => a.ay - b.ay); const top = side < 0 ? caption.offsetHeight + 34 : 48, n = col.length - 1, gap = Math.min(30, Math.max(12, (last - top) / Math.max(1, n))), xs = col.map(i => i.ax), edge = side < 0 ? Math.max(24, Math.min(...xs) - 90) : Math.min(w - (w > 700 ? 74 : 24), Math.max(...xs) + 90); let y = top;
    for (const i of col) { i.y = Math.max(y, i.ay); y = i.y + gap; } col.forEach((i, k) => i.y = Math.max(top, Math.min(i.y, last - (n - k) * gap)));
    for (const i of col) {
      const on = chosen === i.r || (fault && i.r.parts.some(p => fault.parts.includes(p.id))), g = mark('g', { class: (i.y < wl * h ? 'n ' : '') + (on ? 'on' : '') }), t = mark('text', { x: edge, y: i.y + 3.6 }); t.textContent = i.r.n;
      g.append(mark('path', { d: `M${edge} ${i.y}L${edge - side * 26} ${i.y}L${i.ax} ${i.ay}` }), mark('circle', { cx: i.ax, cy: i.ay, r: 2, class: 'dot' }), mark('circle', { cx: edge, cy: i.y, r: 11 }), t); svg.append(g);
    }
  }
}

// ---------------------------------------------------------------- the waterline
function water(v, now) { wlTo = Math.min(1, Math.max(0, v)); if (now || calm) wl = wlTo; dirty = true; }
function showWater() {
  setWaterline(wl); plate.style.setProperty('--wl', wl * 100 + '%'); for (const t of ticks) t.classList.toggle('n', parseFloat(t.style.top) < wl * 100); caption.classList.toggle('n', wl * plate.clientHeight > 44); document.body.classList.toggle('night', wl > .97);
  line.setAttribute('aria-valuenow', Math.round(wl * 100)); line.setAttribute('aria-valuetext', wl < .02 ? 'Lights on' : wl > .98 ? 'Lights out' : `Lights out down to ${Math.round(wl * 100)} percent`); $('#lights').textContent = wlTo > .5 ? 'Lights on' : 'Lights out'; $('.grip').textContent = wl > .5 ? 'pull up' : 'pull down';
}
line.addEventListener('pointerdown', e => {
  if (e.button) return; line.setPointerCapture(e.pointerId); const move = m => { if (m.pointerId === e.pointerId) water((m.clientY - plate.getBoundingClientRect().top) / plate.clientHeight, true); };
  const end = m => { if (m.pointerId !== e.pointerId) return; line.removeEventListener('pointermove', move); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) line.removeEventListener(t, end); if (wl < .03) water(0); if (wl > .94) water(1); };
  line.addEventListener('pointermove', move); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) line.addEventListener(t, end); e.preventDefault();
});
line.addEventListener('keydown', e => { const k = { ArrowDown: .05, ArrowRight: .05, ArrowUp: -.05, ArrowLeft: -.05, PageDown: .25, PageUp: -.25 }[e.key]; if (k) { water(wlTo + k); e.preventDefault(); } if (e.key === 'Home') water(0); if (e.key === 'End') water(1); });

// ---------------------------------------------------------------- pressing a part on the model
const ray = new THREE.Raycaster(), live = new Set(); let tap = null;
canvas.addEventListener('pointerdown', e => { live.add(e.pointerId); tap = live.size === 1 && e.isPrimary && !e.button ? [e.clientX, e.clientY] : null; });
for (const t of ['pointercancel', 'lostpointercapture']) canvas.addEventListener(t, e => { live.delete(e.pointerId); if (t === 'pointercancel') tap = null; });
canvas.addEventListener('pointerup', e => {
  const start = tap; tap = null; live.delete(e.pointerId); if (!start || live.size || Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 6) return;
  const b = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam);
  const hit = ray.intersectObjects(parts.filter(p => p.node.visible && !['tank', 'water'].includes(p.id)).map(p => p.node), true)[0]; let o = hit?.object; while (o && !o.userData.part) o = o.parent; const r = o && rows.find(r => r.parts.some(p => p.node === o));
  if (r) r.btn.click(); else if (chosen || fault) { chosen = fault = null; paint(); reveal(); }
});

// ---------------------------------------------------------------- controls and the draw loop
slider.oninput = () => { x = xTo = +slider.value; aim(); }; $('#drawn').onchange = e => { drawn = e.target.checked; paint(); }; $('#lights').onclick = () => water(wlTo > .5 ? 0 : 1);
$('#reset').onclick = () => { chosen = fault = null; touched = false; paint(); aim({ reset: true, glide: true }); }; ctrl.addEventListener('change', () => dirty = true); ctrl.addEventListener('start', () => { touched = true; goal = null; });
DATA.forEach((d, i) => { const b = el('button'); b.type = 'button'; b.dataset.id = d.id; b.append(el('span', 'num', String(i + 1)), el('span', null, d.name)); b.onclick = () => open(d.id, true); $('.plates').append(b); });
function resize() { const w = plate.clientWidth, h = plate.clientHeight, d = Math.min(devicePixelRatio, 2); renderer.setPixelRatio(d); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); setResolution(w, h, d); plate.style.setProperty('--bar', (w < 700 ? bar.offsetHeight + 42 : 24) + 'px'); if (cur && !touched) aim(); dirty = true; }
const P0 = new THREE.Vector3(), step = (a, b, k, e = .004) => Math.abs(a - b) < e ? b : a + (b - a) * k;
function frame() {
  if (wl !== wlTo) { wl = step(wl, wlTo, .11); dirty = true; }
  if (x !== xTo) { x = step(x, xTo, .10, .006); slider.value = x; aim({ glide: x !== xTo }); }
  if (goal) { ctrl.target.lerp(goal.t, .13); cam.position.lerp(goal.p, .13); lens(); if (cam.position.distanceTo(goal.p) < .002) land(); dirty = true; }
  if (ctrl.update()) { lens(); dirty = true; }
  for (const p of parts) { const n = p.now, t = p.want; if (t && (n.fill !== t.fill || n.hot !== t.hot || n.dim !== t.dim)) { for (const q of ['fill', 'hot', 'dim']) n[q] = step(n[q], t[q], calm ? 1 : .16); p.ctl.fill = n.fill; p.ctl.hot = n.hot; p.ctl.dim = n.dim; dirty = true; } }
  if (dirty && cur) {
    const px = shared.uRes.value.y / shared.uDpr.value / (2 * Math.tan(rad(cam.fov / 2))); dirty = false;
    for (const p of parts) { if (cur !== REEF) p.node.position.copy(p.home).addScaledVector(p.ex, x); p.node.visible = !(p.option && x < .5); p.ctl.detail = THREE.MathUtils.smoothstep(px / cam.position.distanceTo(p.node.getWorldPosition(P0)) * .001, .55, 1.5); p.ctl.sync(); }
    showWater(); renderer.render(scene, cam); draws++; leaders();
  }
  requestAnimationFrame(frame);
}
let draws = 0; window.__state = () => ({ cur, x, wl, roots: scene.children.length, draws, turn: Math.atan2(cam.position.x - ctrl.target.x, cam.position.z - ctrl.target.z), far: cam.position.distanceTo(ctrl.target), max: ctrl.maxDistance, tris: renderer.info.render.triangles, lit: parts.filter(p => p.now.hot > .5).length });      // read by bench/test-gallery.mjs
new ResizeObserver(resize).observe(plate); resize(); await open(Q.get('m') || REEF);
if (Q.get('x')) { x = xTo = +Q.get('x'); slider.value = x; aim(); } if (Q.get('wl')) water(+Q.get('wl'), true); if (Q.get('fault')) DATA.find(p => p.id === cur).symptoms[+Q.get('fault')].btn.click(); if (Q.get('pick')) rows[+Q.get('pick')].btn.click(); frame();
setTimeout(() => window.__ready = { plate: cur, x: +x.toFixed(2), parts: parts.length, tris: renderer.info.render.triangles }, +(Q.get('wait') || 1500));
