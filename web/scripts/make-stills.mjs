// Pictures for the moment before the 3D is ready, and for visitors who never get it. Taken from the same camera as the live scene.
//   node scripts/make-stills.mjs          run after changing the models or the opening view, then npm run sync
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import sharp from 'sharp';
const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), models = path.join(web, '../models'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stills-')), P = 'page=bench/stage.html&dpr=2';
// The opening picture shows 1.12 x 0.73 m around (0, 0.996, 0): keep in step with TANK_BOX in components/landing/rig.ts
const TANK = 't=0,.996,0&turn=24&tilt=9&D=4&s=1000&floor=.742&time=0', JOBS = [
  ['reef-ink', `${P}&white=1&flood=9&${TANK}`, '1120x730', 1800, 62], ['reef', `${P}&white=1&${TANK}`, '1120x730', 1600, 76], ['night', `${P}&night=1&t=0,.972,0&turn=4&tilt=6&D=2.1&s=1500&time=7`, '1200x750', 1800, 74],
  ['filter', `${P}&white=1&filter=1&solo=1&x=1&t=-.275,.768,.02&turn=32&tilt=20&D=5&s=680`, '640x1040', 1100, 78], ['shaft', `${P}&white=1&end=1&out=1&rf=0&rd=.55&roll=-1.30&et=.22&es=4300`, '900x330', 1400, 80],
  ...[['canister-hw303b', 32, 20], ['skimmer-rdc250', -22, 14], ['dosing-mcd3', -26, 24], ['wavemaker-jvp102', -34, 20], ['uv-h36', 28, 20]].map(([id, turn, tilt]) => [id, `m=${id}&x=1&turn=${turn}&tilt=${tilt}&white=1&dpr=2`, '720x820', 1000, 78]),
];
execFileSync('node', [path.join(models, 'bench/shot.mjs'), ...JOBS.flatMap(([id, q, wh]) => [path.join(tmp, id + '.png'), q, wh])], { cwd: models, stdio: 'inherit' });
const q0 = id => fs.existsSync(path.join(models, 'data/parts', id + '.json'));
fs.mkdirSync(path.join(web, 'stills'), { recursive: true });
for (const [id, , , w, q] of JOBS) { const first = id === 'reef-ink', f = path.join(web, 'stills', id + (first ? '.avif' : '.webp')); const tight = ['filter', 'shaft'].includes(id) || q0(id); let im = sharp(path.join(tmp, id + '.png')); if (tight) im = sharp(await im.trim({ background: '#ffffff', threshold: 6 }).toBuffer()); await im.resize({ width: w, height: w, fit: 'inside', withoutEnlargement: true })[first ? 'avif' : 'webp'](first ? { quality: 42, effort: 7 } : { quality: q, effort: 6, smartSubsample: true }).toFile(f); console.log(id, Math.round(fs.statSync(f).size / 1024) + ' KB'); }
fs.rmSync(tmp, { recursive: true, force: true });
