// Pictures for visitors who never get the 3D: no WebGL, or "reduce motion" switched on. Everyone else sees the tank drawn live, never a picture of it.
//   node scripts/make-stills.mjs          run after changing the models or the opening view, then npm run sync
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import sharp from 'sharp';
const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), models = path.join(web, '../models'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stills-')), P = 'page=bench/stage.html&dpr=2';
// The opening view is OPENING in models/bench/src/stage.js
const TANK = 't=0,.996,0&turn=24&tilt=9&D=4&s=1000&floor=.742&time=0', JOBS = [
  ['reef', `${P}&white=1&${TANK}`, '1120x730', 1600, 76], ['night', `${P}&night=1&t=0,.972,0&turn=4&tilt=6&D=2.1&s=1500&time=7`, '1200x750', 1800, 74],
  ['filter', `${P}&white=1&filter=1&solo=1&x=1&t=-.275,.768,.02&turn=32&tilt=20&D=5&s=680`, '640x1040', 1100, 78], ['shaft', `${P}&white=1&end=1&out=1&rf=0&rd=.55&roll=-1.30&et=.22&es=4300`, '900x330', 1400, 80],
  ...[['canister-hw303b', 32, 20], ['skimmer-rdc250', -22, 14], ['dosing-mcd3', -26, 24], ['wavemaker-jvp102', -34, 20], ['uv-h36', 28, 20]].map(([id, turn, tilt]) => [id, `m=${id}&x=1&turn=${turn}&tilt=${tilt}&white=1&dpr=2`, '720x820', 1000, 78]),
];
execFileSync('node', [path.join(models, 'bench/shot.mjs'), ...JOBS.flatMap(([id, q, wh]) => [path.join(tmp, id + '.png'), q, wh])], { cwd: models, stdio: 'inherit' });
fs.mkdirSync(path.join(web, 'stills'), { recursive: true });
// The machines sit on many grounds, so their white paper becomes clear glass: how much ink a point carries is how solid it is. Then the picture sits on any ground, day or night, with no box around it. (The full reef stays solid: it is only ever shown on the page's own paper.)
const clear = async im => { const { data, info } = await im.removeAlpha().raw().toBuffer({ resolveWithObject: true }), out = Buffer.alloc(info.width * info.height * 4); for (let i = 0, j = 0; i < data.length; i += 3, j += 4) { let m = Math.min(data[i], data[i + 1], data[i + 2]); if (m > 251) continue; const a = 255 - m; for (let k = 0; k < 3; k++) out[j + k] = Math.round((data[i + k] - m) * 255 / a); out[j + 3] = a; } return sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }); };
for (const [id, , , w, q] of JOBS) { const solid = id === 'reef' || id === 'night', f = path.join(web, 'stills', id + (solid ? '.webp' : '.avif')); let im = sharp(path.join(tmp, id + '.png')); if (!solid) im = sharp(await im.trim({ background: '#ffffff', threshold: 6 }).toBuffer()); im = sharp(await im.resize({ width: w, height: w, fit: 'inside', withoutEnlargement: true }).png().toBuffer()); if (!solid) im = await clear(im); await (solid ? im.webp({ quality: q, effort: 6, smartSubsample: true }) : im.avif({ quality: 52, effort: 6 })).toFile(f); console.log(id, Math.round(fs.statSync(f).size / 1024) + ' KB'); }
fs.rmSync(tmp, { recursive: true, force: true });
