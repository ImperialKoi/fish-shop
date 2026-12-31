// Local server for the model bench: node bench/serve.mjs [port]
import esbuild from 'esbuild'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), port = +(process.argv[2] || 5178);
export const bundle = () => esbuild.build({ entryPoints: [root + '/bench/src/bench.js', root + '/bench/src/stage-bench.js'], bundle: true, format: 'esm', target: 'es2022', outdir: root + '/bench/dist', minify: true, logLevel: 'warning' });
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
export const start = p => new Promise(ok => { const s = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/bench/index.html'; const full = path.join(root, f);
  if (!full.startsWith(root + path.sep) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) { r.writeHead(404); return r.end('not found'); }
  r.writeHead(200, { 'content-type': T[path.extname(full)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(full).pipe(r);
}); s.listen(p, '127.0.0.1', () => ok(s)); });
if (process.argv[1] === fileURLToPath(import.meta.url)) { await bundle(); await start(port); console.log(`Model bench: http://127.0.0.1:${port}/`); }
