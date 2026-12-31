// Packs the home page's one 3D file. Every part is merged by type (solid, outline, line, glass), so the whole scene takes about 25 draw calls.
// Each point remembers which part it belongs to, so the page can still move, fade or colour one part on its own (see bench/src/stage.js).
//   node tools/pack-stage.mjs
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
import { Document, NodeIO, Primitive } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.join(root, 'out'); await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const ink = fs.readFileSync(path.join(root, 'bench/src/ink.js'), 'utf8'), FLUOR = Function(ink.slice(ink.indexOf('const FLUOR'), ink.indexOf('};', ink.indexOf('const FLUOR')) + 2) + ' return FLUOR;')();
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), srgb = c => c <= .0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - .055, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// kinds tell the shader what it is drawing
const KIND = { plain: 0, rock: 1, sand: 2, coral: 3, fish: 4, wood: 5 };
const FLEX = [['anemone', 1], ['torch', .75], ['fan', .55], ['gorgonian', .55], ['leather', .3], ['zoas', .3], ['shrooms', .22], ['bubble', .22]];
const JOBS = {
  reef: { file: 'reef-cutaway', drop: ['canister-hw303b', 'light', 'float-valve', 'feeder', 'clown-1', 'clown-2', 'tang', 'regal', 'gramma', 'chromis-1', 'chromis-2', 'chromis-3', 'chromis-4', 'chromis-5'], quietGear: true,
    ratio: { 'dosing-mcd3': .3, 'uv-h36': .75, 'skimmer-rdc250': .5, 'wavemaker-jvp102': .5, heater: .4, 'inlet-outlet': .5, hoses: .7, sand: .9, clam: .5, plates: .6, 'plates-2': .5, 'plates-3': .5, 'plates-green': .5, chalice: .7, 'chalice-2': .7, zoas: .75, 'zoas-2': .75, 'zoas-3': .75, 'zoas-4': .75, leather: .7, table: .8, torch: .75, 'torch-2': .7, 'torch-gold': .75, anemone: .8, bubble: .6, nest: .75, fan: .8, gorgonian: .8, 'stag-blue-2': .8, 'table-2': .8 } },
  canister: { file: 'canister-hw303b', copies: { 'tray-2': 'tray-1', 'tray-3': 'tray-1', 'latch-right': 'latch-front', 'latch-back': 'latch-front', 'latch-left': 'latch-front' },
    ratio: { bucket: .55, 'pump-head': .42, 'valve-block': .42, primer: .4, 'uv-lamp': .6, 'quartz-tube': .4, 'tray-lid': .6, 'tray-1': .55, 'rotor-cover': .6, 'latch-front': .6 } },
  extras: { file: 'landing-extras', ratio: {} },
};
const FILES = { reef: ['reef', 'extras'], filter: ['canister'] };
const CORALS = /^(table|stag|plates|brain|zoas|torch|anemone|fan|clam|shrooms|leather|gorgonian|nest|bubble|chalice)/;
let doc, buf, scene, meta;

function gather(src, job) {      // flatten to world space (metres), part by part
  const parts = []; for (const n of src.getRoot().listNodes()) { const x = n.getExtras(); if (!x.part || job.drop?.includes(x.part)) continue; parts.push({ id: x.part, x, n }); } parts.sort((a, b) => a.x.order - b.x.order);
  return parts.map(({ id, x, n }) => {
    const p = { id, label: x.label, role: x.role, drawn: x.finish === 'drawn', ex: (x.explode || [0, 0, 0]).map(v => v / 1000), solid: [], lines: [] };
    const take = node => { const M = node.getWorldMatrix(), P = v => [0, 1, 2].map(i => M[i] * v[0] + M[4 + i] * v[1] + M[8 + i] * v[2] + M[12 + i]), R = v => { const q = [0, 1, 2].map(i => M[i] * v[0] + M[4 + i] * v[1] + M[8 + i] * v[2]), L = Math.hypot(...q) || 1; return q.map(c => c / L); };
      for (const pr of node.getMesh()?.listPrimitives() ?? []) {
        const A = pr.getAttribute('POSITION'), N = pr.getAttribute('NORMAL'), C = pr.getAttribute('COLOR_0'), I = pr.getIndices(), nV = A.getCount(), pos = new Float32Array(nV * 3), e = [];
        for (let i = 0; i < nV; i++) pos.set(P(A.getElement(i, e)), i * 3); const idx = I ? Uint32Array.from(I.getArray()) : Uint32Array.from({ length: nV }, (_, i) => i);
        if (pr.getMode() === Primitive.Mode.LINES) { p.lines.push({ pos, idx, ink: node.getExtras().ink || 'ink' }); continue; } if (pr.getMode() !== Primitive.Mode.TRIANGLES) continue;
        const nor = new Float32Array(nV * 3), ao = new Float32Array(nV); for (let i = 0; i < nV; i++) { nor.set(R(N.getElement(i, e)), i * 3); ao[i] = C ? C.getElement(i, e)[0] : 1; } const m = pr.getMaterial(), mx = m.getExtras(), name = m.getName().replace(/\.\d+$/, '');
        p.solid.push({ pos, nor, ao, idx, name, clear: mx.kind === 'clear', base: m.getBaseColorFactor().slice(0, 3).map(srgb), alpha: m.getAlpha?.() ?? m.getBaseColorFactor()[3], gloss: 1 - Math.min(1, m.getRoughnessFactor()), metal: m.getMetallicFactor() });
      } };
    take(n); for (const c of n.listChildren()) take(c); return p;
  });
}
// Living things are round: one normal per point unless the edge is really sharp. Half the points, and branches stop looking faceted.
function smooth(s, crease) {
  const nT = s.idx.length / 3, wid = new Map(), w = new Uint32Array(s.pos.length / 3); for (let i = 0; i < w.length; i++) { const k = `${Math.round(s.pos[i * 3] * 5e4)},${Math.round(s.pos[i * 3 + 1] * 5e4)},${Math.round(s.pos[i * 3 + 2] * 5e4)}`; let j = wid.get(k); if (j === undefined) wid.set(k, j = i); w[i] = j; }
  const fn = new Float32Array(nT * 3), at = new Map(), P = (i, k) => s.pos[i * 3 + k]; for (let t = 0; t < nT; t++) { const [a, b, c] = [0, 1, 2].map(k => s.idx[t * 3 + k]), e = [0, 1, 2].map(k => P(b, k) - P(a, k)), f = [0, 1, 2].map(k => P(c, k) - P(a, k)), x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; fn.set(x, t * 3); for (const v of [a, b, c]) { const q = w[v]; at.has(q) ? at.get(q).push(t) : at.set(q, [t]); } }
  const cos = crease > 180 ? -2 : Math.cos(crease * Math.PI / 180), len = t => Math.hypot(fn[t * 3], fn[t * 3 + 1], fn[t * 3 + 2]) || 1e-12, pos = [], nor = [], ao = [], idx = [], seen = new Map();
  for (let t = 0; t < nT; t++) for (let c = 0; c < 3; c++) { const v = s.idx[t * 3 + c], q = w[v], n = [0, 0, 0]; for (const o of at.get(q)) if ((fn[t * 3] * fn[o * 3] + fn[t * 3 + 1] * fn[o * 3 + 1] + fn[t * 3 + 2] * fn[o * 3 + 2]) / (len(t) * len(o)) > cos) for (let k = 0; k < 3; k++) n[k] += fn[o * 3 + k]; const L = Math.hypot(...n) || 1; for (let k = 0; k < 3; k++) n[k] /= L;
    const key = `${q},${n.map(x => Math.round(x * 12))}`; let j = seen.get(key); if (j === undefined) { seen.set(key, j = pos.length / 3); pos.push(P(q, 0), P(q, 1), P(q, 2)); nor.push(...n); ao.push(s.ao[v]); } idx.push(j); }
  return { ...s, pos: new Float32Array(pos), nor: new Float32Array(nor), ao: new Float32Array(ao), idx: new Uint32Array(idx) };
}
function thin(s, ratio, err = .0009) {      // fewer triangles where nobody will look closely
  if (!ratio || ratio >= 1 || s.idx.length < 300) return s; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < s.pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], s.pos[i]); hi[i % 3] = Math.max(hi[i % 3], s.pos[i]); } const span = Math.max(...hi.map((h, i) => h - lo[i]));
  const [idx] = MeshoptSimplifier.simplifyWithAttributes(s.idx, s.pos, 3, s.nor, 3, [.35, .35, .35], null, Math.floor(s.idx.length * ratio / 3) * 3, Math.min(.05, err / span), ['Permissive']); return { ...s, idx };
}
// one smooth shell per part: the site pushes it outward behind the part to draw the outline
function shell(prims, keep) {
  const pos = [], key = new Map(), idx = [], mat = []; for (const [k, s] of prims.entries()) for (const v of s.idx) { const p = [0, 1, 2].map(c => s.pos[v * 3 + c]), h = p.map(c => Math.round(c * 1e5)).join(); let j = key.get(h); if (j === undefined) { key.set(h, j = pos.length / 3); pos.push(...p); mat.push(k); } idx.push(j); }
  let I = []; for (let i = 0; i < idx.length; i += 3) if (idx[i] !== idx[i + 1] && idx[i + 1] !== idx[i + 2] && idx[i] !== idx[i + 2]) I.push(idx[i], idx[i + 1], idx[i + 2]); let V = new Float32Array(pos), T = new Uint32Array(I);
  if (T.length > 600) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < V.length; i++) { lo[i % 3] = Math.min(lo[i % 3], V[i]); hi[i % 3] = Math.max(hi[i % 3], V[i]); } const span = Math.max(...hi.map((h, i) => h - lo[i])); [T] = MeshoptSimplifier.simplify(T, V, 3, Math.floor(T.length * keep / 3) * 3, Math.min(.004, .00022 / span)); }
  const N = new Float32Array(V.length); for (let i = 0; i < T.length; i += 3) { const q = [T[i] * 3, T[i + 1] * 3, T[i + 2] * 3], g = (a, b) => [0, 1, 2].map(k => V[b + k] - V[a + k]), e = g(q[0], q[1]), f = g(q[0], q[2]), x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], L = Math.hypot(...x) || 1; for (let c = 0; c < 3; c++) { const u = g(q[c], q[(c + 1) % 3]), w = g(q[c], q[(c + 2) % 3]), d = (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / (Math.hypot(...u) * Math.hypot(...w) || 1), an = Math.acos(clamp(d, -1, 1)); for (let k = 0; k < 3; k++) N[q[c] + k] += x[k] / L * an; } }
  for (let i = 0; i < N.length; i += 3) { const L = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; for (let k = 0; k < 3; k++) N[i + k] /= L; } return { pos: V, nor: N, idx: T, mat };
}

const h13 = (x, y, z) => { const f = v => v - Math.floor(v); let a = f(x * .1031), b = f(y * .1031), c = f(z * .1031); const d = a * (c + 31.32) + b * (b + 31.32) + c * (a + 31.32); a += d; b += d; c += d; return f((a + b) * c); };
const noise = (x, y, z) => { const i = [x, y, z].map(Math.floor), f = [x - i[0], y - i[1], z - i[2]].map(t => t * t * (3 - 2 * t)), m = (a, b, t) => a + (b - a) * t, h = (a, b, c) => h13(i[0] + a, i[1] + b, i[2] + c); return m(m(m(h(0, 0, 0), h(1, 0, 0), f[0]), m(h(0, 1, 0), h(1, 1, 0), f[0]), f[1]), m(m(h(0, 0, 1), h(1, 0, 1), f[0]), m(h(0, 1, 1), h(1, 1, 1), f[0]), f[1]), f[2]); };
const step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, blend = (a, b, t) => a.map((x, k) => x + (b[k] - x) * t);
function weathered(p) {      // live rock: grey, with crusts of pink algae and a little moss
  const m = p.map(v => v * 1000 + 700), n = noise(...m.map(v => v * .035)), f = noise(...m.map(v => v * .11)), crust = step(.55, .62, noise(...m.map(v => v * .021 + 7)) * .72 + f * .28), moss = step(.60, .68, noise(...m.map(v => v * .027 + 31)) * .7 + f * .3) * (1 - crust);
  let c = blend([.47, .43, .47], [.68, .63, .62], n * .7 + f * .3); c = blend(c, [.72, .42, .60], crust * .85); c = blend(c, [.50, .58, .42], moss * .7); return { c, g: blend([.05, .10, .28], [.42, .14, .62], crust), a: .30 + .35 * crust, ao: .80 + .20 * f };
}
class Bin { constructor() { this.box = []; this.v = []; this.i = []; this.map = new Map(); this.n = 0; } add(key, row) { let j = this.map.get(key); if (j === undefined) { this.map.set(key, j = this.n++); this.v.push(row); } this.i.push(j); } }
function write(name, bin, attrs, lines, posBits = 15, norSteps = 42) {
  if (!bin.n) return null; let idx = Uint32Array.from(bin.i), rows = bin.v, stat = '';
  if (!lines) for (let a = 0; a < idx.length;) { let b = a; const part = rows[idx[a]].part[0]; while (b < idx.length && rows[idx[b]].part[0] === part) b += 3;      // best triangle order inside each part, parts stay in order
    const ids = [...new Set(idx.subarray(a, b))], at = new Map(ids.map((v, k) => [v, k])), sub = Uint32Array.from(idx.subarray(a, b), v => at.get(v)), [remap] = MeshoptEncoder.reorderMesh(sub, true, true), inv = []; ids.forEach((v, k) => { inv[remap[k]] = v; }); idx.set(sub.map(j => inv[j]), a); a = b; }
  { const [remap, n] = MeshoptEncoder.reorderMesh(idx, false, false), r = new Array(n); rows.forEach((v, i) => { if (remap[i] < n) r[remap[i]] = v; }); rows = r; }
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const r of [...rows.map(r => r.pos), ...bin.box]) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], r[k]); hi[k] = Math.max(hi[k], r[k]); } const c = lo.map((l, k) => (l + hi[k]) / 2), s = Math.max(...hi.map((h, k) => h - lo[k])) / 2 || 1, up = 2 ** (16 - posBits), q = Math.floor(32767 / up), fit = 32767 / (q * up);
  const pr = doc.createPrimitive().setMode(lines ? Primitive.Mode.LINES : Primitive.Mode.TRIANGLES), acc = (type, arr, norm) => doc.createAccessor().setType(type).setArray(arr).setNormalized(norm).setBuffer(buf);
  const P = new Int16Array(rows.length * 3); rows.forEach((r, i) => { for (let k = 0; k < 3; k++) P[i * 3 + k] = Math.round((r.pos[k] - c[k]) / s * q) * up; }); pr.setAttribute('POSITION', acc('VEC3', P, true));
  if (attrs.includes('nor')) { const N = new Int8Array(rows.length * 3); rows.forEach((r, i) => { for (let k = 0; k < 3; k++) N[i * 3 + k] = Math.round(clamp(r.nor[k], -1, 1) * norSteps) * (127 / norSteps | 0); }); pr.setAttribute('NORMAL', acc('VEC3', N, true)); }
  for (const a of attrs.filter(a => a !== 'nor')) { const A = new Uint8Array(rows.length * 4); rows.forEach((r, i) => { for (let k = 0; k < 4; k++) A[i * 4 + k] = clamp(Math.round(r[a][k]), 0, 255); }); pr.setAttribute(a === 'color' ? 'COLOR_0' : '_' + a.toUpperCase(), acc('VEC4', A, a !== 'part')); }
  pr.setIndices(acc('SCALAR', rows.length > 65535 ? idx : Uint16Array.from(idx), false)); scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(pr)).setTranslation(c).setScale([s * fit, s * fit, s * fit])); return `${name}: ${rows.length} points, ${idx.length / (lines ? 2 : 3)} ${lines ? 'segments' : 'triangles'}`;
}

for (const [file, jobs] of Object.entries(FILES)) {
doc = new Document(); buf = doc.createBuffer(); scene = doc.createScene(file); doc.createExtension(KHRMeshQuantization).setRequired(true); meta = { parts: {}, glow: [] };
for (const job of jobs) { const cfg = JOBS[job];
  const src = await io.read(path.join(out, cfg.file + '.raw.glb')), mats = Object.fromEntries(src.getRoot().listNodes().filter(n => n.getExtras().part).map(n => [n.getExtras().part, n.getWorldMatrix()])), order = p => p.role === 'life' ? 0 : 1, parts = gather(src, cfg).sort((a, b) => order(a) - order(b)), list = [], solid = new Bin(), hull = new Bin(), line = new Bin(), clear = new Bin(), chull = new Bin(), R = q => Math.round(q * 1e5);
  const rock = parts.find(p => p.id === 'rock'), rockPts = rock ? rock.solid.flatMap(s => { const a = []; for (let i = 0; i < s.pos.length; i += 9) a.push([s.pos[i], s.pos[i + 1], s.pos[i + 2]]); return a; }) : [];
  const fl = (name, p) => { const f = FLUOR[name] || ['#000000', 0], quiet = cfg.quietGear && p.role === 'machine' ? .16 : 1; return [...hex(f[0]).map(c => c * 255), Math.min(1, f[1] * quiet) * 255]; };
  // every coral lights the rock around it when the lamp goes blue: gather small lamps first, then add up their light on each point
  const lamps = []; for (const p of parts) if (CORALS.test(p.id)) { const cells = new Map(); for (const s of p.solid) { const f = FLUOR[s.name]; if (!f) continue; const col = hex(f[0]); for (let i = 0; i < s.pos.length; i += 3) { const v = [s.pos[i], s.pos[i + 1], s.pos[i + 2]], k = v.map(c => Math.floor(c / .045)).join(), c = cells.get(k) || { n: 0, v: [0, 0, 0], c: [0, 0, 0] }; c.n++; for (let q = 0; q < 3; q++) { c.v[q] += v[q]; c.c[q] += col[q] * f[1]; } cells.set(k, c); } }
    const all = [...cells.values()].filter(c => c.n > 12); for (const c of all) lamps.push({ v: c.v.map(x => x / c.n), c: c.c.map(x => x / c.n), w: Math.min(1, c.n / 160) });
    if (all.length) { const n = all.reduce((a, c) => a + c.n, 0), v = [0, 1, 2].map(k => all.reduce((a, c) => a + c.v[k], 0) / n), col = [0, 1, 2].map(k => all.reduce((a, c) => a + c.c[k], 0) / n), rad = Math.sqrt(all.reduce((a, c) => a + c.n * Math.hypot(...c.v.map((x, k) => x / c.n - v[k])) ** 2, 0) / n); meta.glow.push([...v, rad, ...col].map(x => +x.toFixed(4))); } }
  const bleed = (v, n, own) => { const b = [0, 0, 0]; for (const l of lamps) { const d = [l.v[0] - v[0], l.v[1] - v[1], l.v[2] - v[2]], r = Math.hypot(...d) || 1e-4; if (r > .16) continue; const face = clamp((d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) / r * .7 + .45), w = l.w * face / (1 + (r / .030) ** 2); for (let k = 0; k < 3; k++) b[k] += l.c[k] * w; } const top = Math.max(...b, 1e-6); return b.map(x => 255 * x / top * (1 - Math.exp(-top * .42))); };
  let living = 0;
  parts.forEach((p, i) => {
    if (cfg.copies?.[p.id]) { const a = mats[cfg.copies[p.id]], b = mats[p.id], yaw = q => Math.atan2(-q[2], q[0]), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const s of p.solid) for (let j = 0; j < s.pos.length; j++) { lo[j % 3] = Math.min(lo[j % 3], s.pos[j]); hi[j % 3] = Math.max(hi[j % 3], s.pos[j]); } for (const b of [solid, hull, line]) b.box.push(lo, hi);
      list.push({ id: p.id, label: p.label, role: null, drawn: false, ex: p.ex.map(x => +x.toFixed(4)), lo: lo.map(x => +x.toFixed(4)), hi: hi.map(x => +x.toFixed(4)), copy: { of: cfg.copies[p.id], from: [a[12], a[13], a[14]].map(x => +x.toFixed(5)), to: [b[12], b[13], b[14]].map(x => +x.toFixed(5)), yaw: +(yaw(b) - yaw(a)).toFixed(5) } }); return; }
    const kind = p.id === 'rock' ? KIND.rock : p.id === 'sand' ? KIND.sand : CORALS.test(p.id) ? KIND.coral : p.role === 'fish' ? KIND.fish : p.drawn ? KIND.wood : KIND.plain, flex = CORALS.test(p.id) ? FLEX.find(([k]) => p.id.startsWith(k))?.[1] ?? 0 : 0, phase = (i * 97) % 256; let reach = 0; const cache = new Map();
    const far = v => { const k = v.map(c => Math.round(c * 400)).join(); let d = cache.get(k); if (d === undefined) { d = 1e9; for (const r of rockPts) { const q = (r[0] - v[0]) ** 2 + (r[1] - v[1]) ** 2 + (r[2] - v[2]) ** 2; if (q < d) d = q; } cache.set(k, d = Math.sqrt(d)); } return d; };
    if (flex) for (const s of p.solid) for (let j = 0; j < s.pos.length; j += 9) reach = Math.max(reach, far([s.pos[j], s.pos[j + 1], s.pos[j + 2]])); const sway = v => flex ? flex * clamp(far(v) / (reach || 1)) ** 1.4 * 255 : 0;
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const s of p.solid) for (let j = 0; j < s.pos.length; j++) { lo[j % 3] = Math.min(lo[j % 3], s.pos[j]); hi[j % 3] = Math.max(hi[j % 3], s.pos[j]); }
    const from = [solid.i.length, hull.i.length, line.i.length, clear.i.length, chull.i.length], round = kind === KIND.rock || kind === KIND.sand ? 60 : kind === KIND.coral ? (/^(plates|chalice|shrooms|clam)/.test(p.id) ? 78 : 181) : kind === KIND.fish ? 78 : 0, keep = p.solid.map(s => thin(round ? smooth(s, round) : s, cfg.ratio[p.id])).map(s => p.id !== 'tank' && p.id !== 'water' ? s : { ...s, idx: s.idx.filter((_, j) => { const v = s.idx[j - j % 3], n = [0, 1, 2].map(k => Math.abs(s.nor[v * 3 + k])); return p.id === 'water' && n[2] < .6; }) }); const alive = kind === KIND.rock || kind === KIND.sand || kind === KIND.coral || kind === KIND.fish, under = kind === KIND.rock || kind === KIND.sand || (p.role === 'machine' && job === 'reef');
    for (const s of keep) { const bin = s.clear ? clear : solid, nm = s.name === 'rock-pink' ? 'rock' : s.name, f = fl(nm, p), base = nm === 'rock' ? hex('#8E8490') : s.base;
      for (const v of s.idx) { const pos = [s.pos[v * 3], s.pos[v * 3 + 1], s.pos[v * 3 + 2]], nor = [s.nor[v * 3], s.nor[v * 3 + 1], s.nor[v * 3 + 2]], key = `${i},${nm},${pos.map(R)},${nor.map(x => Math.round(x * 60))}`; if (bin.map.has(key)) { bin.add(key); continue; } const b = under ? bleed(pos, nor) : [0, 0, 0], r = kind === KIND.rock ? weathered(pos) : null;
        bin.add(key, { pos, nor, color: [...(r?.c ?? base).map(c => c * 255), Math.round(s.ao[v] * (r?.ao ?? 1) * 31) * 8 + 7], glow: r ? [...r.g.map(c => c * 255), r.a * 255] : f, look: [s.gloss * 255, s.metal * 255, s.alpha * 255, 0], part: [i, kind, phase, Math.round(sway(pos))], bleed: [...b.map(x => Math.round(x / 4) * 4), 0] }); } }
    if (alive) living = solid.i.length;
    for (const [prims, bin] of [[alive ? [] : keep.filter(s => !s.clear && !/^print-/.test(s.name)), hull], [p.id === 'tank' || p.id === 'water' ? [] : keep.filter(s => s.clear), chull]]) if (prims.length) { const h = shell(prims, job === 'reef' ? .34 : .45); for (const v of h.idx) { const pos = [h.pos[v * 3], h.pos[v * 3 + 1], h.pos[v * 3 + 2]], key = `${i},${v}`; if (bin.map.has(key)) { bin.add(key); continue; } bin.add(key, { pos, nor: [h.nor[v * 3], h.nor[v * 3 + 1], h.nor[v * 3 + 2]], glow: fl(prims[h.mat[v]].name === 'rock-pink' ? 'rock' : prims[h.mat[v]].name, p), part: [i, kind, phase, Math.round(sway(pos))] }); } }
    for (const l of p.lines) { const flag = (/^fine/.test(l.ink) ? 1 : 0) + (/-dark$/.test(l.ink) ? 2 : 0); for (const v of l.idx) { const pos = [l.pos[v * 3], l.pos[v * 3 + 1], l.pos[v * 3 + 2]], key = `${i},${flag},${pos.map(R)}`; if (line.map.has(key)) { line.add(key); continue; } line.add(key, { pos, part: [i, flag, phase, Math.round(sway(pos))] }); } }
    const to = [solid.i.length, hull.i.length, line.i.length, clear.i.length, chull.i.length]; list.push({ id: p.id, label: p.label, role: p.role || null, drawn: p.drawn, ex: p.ex.map(x => +x.toFixed(4)), lo: lo.map(x => +x.toFixed(4)), hi: hi.map(x => +x.toFixed(4)), range: from.map((f, k) => [f, to[k] - f]) });
  });
  meta.parts[job] = list; (meta.living ??= {})[job] = living; for (const s of [write(job + '-solid', solid, ['nor', 'color', 'glow', 'look', 'part', ...(job === 'reef' ? ['bleed'] : [])], false, job === 'reef' ? 13 : 14, job === 'reef' ? 21 : 42), write(job + '-hull', hull, ['nor', 'glow', 'part'], false, 13, 21), write(job + '-line', line, ['part'], true, 13), write(job + '-clear', clear, ['nor', 'color', 'glow', 'look', 'part'], false, 14), write(job + '-chull', chull, ['nor', 'glow', 'part'], false, 13, 21)]) if (s) console.log('  ' + s);
}
scene.setExtras(meta); doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
const f = path.join(out, `stage-${file}.glb`); await io.write(f, doc); const b = fs.readFileSync(f); if (process.argv.includes('-v')) for (const [j, l] of Object.entries(meta.parts)) console.log(j, l.filter(p => p.range).map(p => `${p.id} ${p.range[0][1] / 3 | 0}/${p.range[1][1] / 3 | 0}/${p.range[2][1] / 2}`).join('  '));
console.log(`PACKED stage-${file}: ${(b.length / 1024).toFixed(0)} KB, ${(zlib.brotliCompressSync(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } }).length / 1024).toFixed(0)} KB sent`);
}

// The empty tank as the opening view sees it, as plain lines. The page draws these with a pen while the scene is still on its way, so they must match it exactly.
{
  const { OPENING: O } = Function(fs.readFileSync(path.join(root, 'bench/src/stage.js'), 'utf8').match(/export const OPENING = .*;/)[0].replace('export const OPENING =', 'return { OPENING:').replace(/;$/, ' };'))(), a = O.turn * Math.PI / 180, b = O.tilt * Math.PI / 180, dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const back = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)], right = [Math.cos(a), 0, -Math.sin(a)], up = [-Math.sin(a) * Math.sin(b), Math.cos(b), -Math.cos(a) * Math.sin(b)], flat = p => { const q = p.map((v, i) => v - O.at[i]), k = O.D / (O.D - dot(q, back)); return [Math.round((dot(q, right) * k + O.w / 2) * 1e4) / 10, Math.round((O.h / 2 - dot(q, up) * k) * 1e4) / 10]; };
  const src = await io.read(path.join(out, 'reef-cutaway.raw.glb')), lines = {}; for (const p of gather(src, { drop: [] }).filter(p => p.id === 'tank' || p.id === 'water')) { const list = [], key = q => q.map(v => Math.round(v * 1e4)).join(); for (const l of p.lines) { const P = v => [0, 1, 2].map(k => l.pos[v * 3 + k]), at = new Map(), segs = []; for (let i = 0; i < l.idx.length; i += 2) { const s = { a: P(l.idx[i]), b: P(l.idx[i + 1]), used: false }; if (key(s.a) === key(s.b)) continue; segs.push(s); for (const e of [s.a, s.b]) at.set(key(e), [...(at.get(key(e)) ?? []), s]); }
      const straight = (x, y, z) => { const u = y.map((v, k) => v - x[k]), w = z.map((v, k) => v - y[k]); return dot(u, w) / (Math.hypot(...u) * Math.hypot(...w)) > .5; };
      for (const s of segs) { if (s.used) continue; s.used = true; const run = [s.a, s.b]; for (const end of [1, 0]) for (;;) { const tip = end ? run.at(-1) : run[0], before = end ? run.at(-2) : run[1], next = at.get(key(tip)).find(q => !q.used && straight(before, tip, key(q.a) === key(tip) ? q.b : q.a)); if (!next) break; next.used = true; const q = key(next.a) === key(tip) ? next.b : next.a; if (end) run.push(q); else run.unshift(q); } list.push(run); } }
    // edges that carry straight on become one stroke; the wave keeps every other point
    lines[p.id] = list.map(r => (p.id === 'water' ? r.filter((_, i) => i % 2 === 0 || i === r.length - 1) : [r[0], r.at(-1)]).map(flat)).filter(r => Math.hypot(r[0][0] - r.at(-1)[0], r[0][1] - r.at(-1)[1]) > 3); }
  const d = r => 'M' + r.map(p => p.join(' ')).join('L'), len = r => r.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - r[i][0], p[1] - r[i][1]), 0), o = { box: [O.w * 1000, O.h * 1000], tank: lines.tank.sort((p, q) => q[0][1] - p[0][1]).map(d), water: lines.water.sort((p, q) => len(q) - len(p)).map(d) };
  fs.writeFileSync(path.join(out, 'tank-outline.json'), JSON.stringify(o)); console.log(`Tank outline: ${o.tank.length} edges, ${o.water.length} waterlines, ${JSON.stringify(o).length} bytes`);
}
