// Does everything still hold together? Run: node tools/check.mjs   (exit code 1 if anything is wrong)
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), read = f => JSON.parse(fs.readFileSync(path.join(root, f))), bad = [], rows = [];
const cat = new Set(read('../data/catalogue-2026-12-30.json').products.map(p => p.slug)), BASIS = ['published', 'product-photo-annotation', 'third-party-measurement', 'scaled-from-photo', 'derived', 'guess', 'measured'];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), CORAL = rgb('#FF5B35'), srgb = c => 255 * (c <= .0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - .055);
// the glow colours used with the lights out must keep clear of the button colours too
const ink = fs.readFileSync(path.join(root, 'bench/src/ink.js'), 'utf8'), nightCoral = rgb('#FF7A52'); for (const [, name, hex] of ink.slice(ink.indexOf('const FLUOR'), ink.indexOf('};', ink.indexOf('const FLUOR'))).matchAll(/'([\w-]+)': \['(#[0-9A-Fa-f]{6})'/g)) for (const c of [CORAL, nightCoral]) { const d = Math.hypot(...rgb(hex).map((v, i) => v - c[i])); if (d < 40) bad.push(`glow colour of ${name} (${hex}) is too close to the coral used for buttons`); }
const machines = fs.readdirSync(path.join(root, 'data/parts')).map(f => f.replace('.json', ''));
for (const id of [...machines, 'reef-cutaway']) {
  const need = f => { if (!fs.existsSync(path.join(root, f))) { bad.push(`${id}: missing ${f}`); return false; } return true; };
  if (!need(`out/${id}.json`) || !need(`out/${id}.glb`)) continue;
  const man = read(`out/${id}.json`), glb = fs.readFileSync(path.join(root, `out/${id}.glb`)), js = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12))), ids = new Set(man.parts.map(p => p.id)), scene = id === 'reef-cutaway';
  const inFile = new Set(js.nodes.filter(n => n.extras?.part).map(n => n.extras.part)); for (const p of ids) if (!inFile.has(p)) bad.push(`${id}: part ${p} is not in the packed file`);
  for (const m of js.materials) { if (m.name === 'hull' || m.name === 'ink') continue; const c = (m.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1]).slice(0, 3).map(srgb), d = Math.hypot(...c.map((v, i) => v - CORAL[i])); if (d < 40) bad.push(`${id}: material ${m.name} is too close to the coral used for buttons (${d.toFixed(0)})`); }
  const br = zlib.brotliCompressSync(glb, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } }).length / 1024, seg = man.ink_segments;
  if (!scene) {
    if (man.unique_tris > 110000) bad.push(`${id}: ${man.unique_tris} triangles stored, limit 110000`); if (seg > 21000) bad.push(`${id}: ${seg} ink segments, limit 21000`); if (glb.length > 1.2 * 1048576) bad.push(`${id}: ${(glb.length / 1048576).toFixed(2)} MB, limit 1.2`);
    const d = read(`data/parts/${id}.json`), slugs = [...d.complete, ...Object.values(d.parts).flatMap(p => p.products), ...d.symptoms.flatMap(s => s.source.map(x => x.catalogue).filter(Boolean))];
    for (const s of new Set(slugs)) if (!cat.has(s)) bad.push(`${id}: product ${s} is not in the catalogue`);
    for (const p of ids) if (!d.parts[p]) bad.push(`${id}: part ${p} has no entry in data/parts`); for (const p of Object.keys(d.parts)) if (!ids.has(p)) bad.push(`${id}: data/parts names ${p}, which the model does not have`);
    for (const s of d.symptoms) { if (!s.source.length) bad.push(`${id}: symptom "${s.say}" has no source`); for (const p of s.parts) if (!ids.has(p)) bad.push(`${id}: symptom "${s.say}" points to ${p}, which does not exist`); }
    const dm = read(`data/dims/${id}.json`).dims; for (const [k, v] of Object.entries(dm)) if (!BASIS.includes(v.basis) || !(typeof v.mm === 'number')) bad.push(`${id}: dimension ${k} needs a number and a known basis`);
    const n = Object.values(dm).reduce((a, v) => (a[v.basis] = (a[v.basis] || 0) + 1, a), {}); rows.push([id, ids.size, man.size_mm.join(' x '), man.unique_tris, seg, Math.round(glb.length / 1024), Math.round(br), Object.values(d.parts).filter(p => p.products.length).length, Object.entries(n).map(([k, v]) => `${v} ${k}`).join(', ')]);
  } else { for (const p of man.parts) if (p.opens && !machines.includes(p.opens)) bad.push(`${id}: ${p.id} opens ${p.opens}, which does not exist`); rows.push([id, ids.size, man.size_mm.join(' x '), man.unique_tris, seg, Math.round(glb.length / 1024), Math.round(br), '', '']); }
}
console.log('model | parts | size mm | triangles | ink | KB | KB sent (brotli) | parts sold | dimensions'); for (const r of rows) console.log(r.join(' | '));
console.log(bad.length ? '\nPROBLEMS\n' + bad.map(b => '- ' + b).join('\n') : '\nAll checks pass.'); process.exit(bad.length ? 1 : 0);
