// Turns Blender's raw export into the file the website loads: welded, outlined, compressed.
// usage: node tools/pack.mjs [id ...]   (default: every out/*.raw.glb)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { NodeIO, Primitive } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dedup, prune, weld, quantize, reorder } from '@gltf-transform/functions'; import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../out'); await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const ids = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(out).filter(f => f.endsWith('.raw.glb')).map(f => f.replace('.raw.glb', ''));

// One smooth-normal, thinned shell per mesh. The site pushes it outward behind the part to draw the ink outline.
function shell(doc, prims, mat, buf, keep) {
  const pos = [], key = new Map(), idx = [];
  for (const p of prims) {
    const P = p.getAttribute('POSITION'), I = p.getIndices(), v = [0, 0, 0], n = I ? I.getCount() : P.getCount();
    for (let i = 0; i < n; i++) { P.getElement(I ? I.getScalar(i) : i, v); const k = v.map(x => Math.round(x * 100)).join(); let j = key.get(k); if (j === undefined) { key.set(k, j = pos.length / 3); pos.push(...v); } idx.push(j); }
  }
  let I = []; for (let i = 0; i < idx.length; i += 3) if (idx[i] !== idx[i + 1] && idx[i + 1] !== idx[i + 2] && idx[i] !== idx[i + 2]) I.push(idx[i], idx[i + 1], idx[i + 2]);
  let V = new Float32Array(pos), T = new Uint32Array(I); const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < V.length; i++) { lo[i % 3] = Math.min(lo[i % 3], V[i]); hi[i % 3] = Math.max(hi[i % 3], V[i]); }
  const span = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
  if (T.length > 900) [T] = MeshoptSimplifier.simplify(T, V, 3, Math.floor(T.length * keep / 3) * 3, Math.min(.003, .12 / span), ['LockBorder']);   // never drifts more than about 0.1 mm
  const N = new Float32Array(V.length);
  for (let i = 0; i < T.length; i += 3) {
    const [a, b, c] = [T[i] * 3, T[i + 1] * 3, T[i + 2] * 3], e = [0, 1, 2].map(k => V[b + k] - V[a + k]), f = [0, 1, 2].map(k => V[c + k] - V[a + k]), x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], L = Math.hypot(...x) || 1;
    // weight by angle so a corner's outline points straight out, whatever the triangulation
    for (const [p, q, r] of [[a, b, c], [b, c, a], [c, a, b]]) { const u = [0, 1, 2].map(k => V[q + k] - V[p + k]), w = [0, 1, 2].map(k => V[r + k] - V[p + k]), d = (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / ((Math.hypot(...u) * Math.hypot(...w)) || 1), an = Math.acos(Math.max(-1, Math.min(1, d))); for (let k = 0; k < 3; k++) N[p + k] += x[k] / L * an; }
  }
  const map = new Map(), vv = [], nn = [], ti = []; for (const t of T) { let j = map.get(t); if (j === undefined) { map.set(t, j = vv.length / 3); const L = Math.hypot(N[t * 3], N[t * 3 + 1], N[t * 3 + 2]) || 1; for (let k = 0; k < 3; k++) { vv.push(V[t * 3 + k]); nn.push(N[t * 3 + k] / L); } } ti.push(j); }
  const acc = (type, arr) => doc.createAccessor().setType(type).setArray(arr).setBuffer(buf);
  return doc.createPrimitive().setMaterial(mat).setIndices(acc('SCALAR', vv.length / 3 > 65535 ? new Uint32Array(ti) : new Uint16Array(ti))).setAttribute('POSITION', acc('VEC3', new Float32Array(vv))).setAttribute('NORMAL', acc('VEC3', new Float32Array(nn)));
}

// The scene holds many small things, so it can take coarser numbers than a machine seen close up.
const SCENE = { outline: .24, pos: 13, nor: 8 }, MACHINE = { outline: .4, pos: 14, nor: 10 };
for (const id of ids) {
  const q = id.startsWith('reef-') ? SCENE : MACHINE;
  const doc = await io.read(path.join(out, id + '.raw.glb')), root = doc.getRoot(), buf = root.listBuffers()[0], mat = doc.createMaterial('hull'); let solid = 0, hull = 0, seg = 0;
  for (const mesh of root.listMeshes()) {
    const tri = mesh.listPrimitives().filter(p => p.getMode() === Primitive.Mode.TRIANGLES), opaque = tri.filter(p => p.getMaterial()?.getExtras().kind !== 'clear' && !/^print-/.test(p.getMaterial()?.getName() || ''))      // print is ink already: outlining it would clog the letters;
    for (const p of mesh.listPrimitives()) if (p.getMode() === Primitive.Mode.LINES) seg += (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 2;
    for (const p of tri) solid += p.getIndices().getCount() / 3;
    if (opaque.length) { const h = shell(doc, opaque, mat, buf, q.outline); hull += h.getIndices().getCount() / 3; mesh.addPrimitive(h); }
  }
  // shading needs no more than 32 steps of grey, and coarse steps compress far better
  for (const mesh of root.listMeshes()) for (const p of mesh.listPrimitives()) { const c = p.getAttribute('COLOR_0'); if (!c) continue; const n = c.getCount(), a = new Uint8Array(n * 4), e = []; for (let i = 0; i < n; i++) { c.getElement(i, e); const v = Math.min(255, Math.round(e[0] * 31) * 8 + 7); a.set([v, v, v, 255], i * 4); } p.setAttribute('COLOR_0', doc.createAccessor().setType('VEC4').setArray(a).setNormalized(true).setBuffer(buf)); }
  await doc.transform(dedup(), prune({ keepAttributes: true, keepExtras: true }), weld(), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: q.pos, quantizeNormal: q.nor, quantizeColor: 8 }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  const f = path.join(out, id + '.glb'); await io.write(f, doc); const kb = fs.statSync(f).size / 1024, man = path.join(out, id + '.json');
  if (fs.existsSync(man)) { const m = JSON.parse(fs.readFileSync(man)); m.web = { kb: Math.round(kb), solid_tris: solid, outline_tris: hull, ink_segments: seg }; fs.writeFileSync(man, JSON.stringify(m, null, 1)); }
  console.log(`PACKED ${id}: ${kb.toFixed(0)} KB, ${solid} solid + ${hull} outline triangles stored, ${seg} ink segments`);
}
