// Pictures of a model exactly as the site draws it.
// usage: node bench/shot.mjs out.png "m=test-rotor&x=1&turn=30" 1200x900 [out2.png "query" WxH ...]
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { bundle, start } from './serve.mjs';
const a = process.argv.slice(2), jobs = []; for (let i = 0; i < a.length; i += 3) jobs.push({ out: a[i], q: a[i + 1], wh: (a[i + 2] || '1200x900').split('x').map(Number) });
// Never more than two browsers at once: this shares the small-laptop manners of tools/blender.sh
const slots = path.join(os.tmpdir(), 'rfm-shot-slots'); fs.mkdirSync(slots, { recursive: true }); let slot;
while (!slot) {
  for (const i of [1, 2]) { const d = path.join(slots, String(i)); try { fs.mkdirSync(d); fs.writeFileSync(d + '/pid', String(process.pid)); slot = d; break; } catch { try { process.kill(+fs.readFileSync(d + '/pid', 'utf8'), 0); } catch (e) { if (e.code === 'ESRCH') fs.rmSync(d, { recursive: true, force: true }); } } }
  if (!slot) await new Promise(r => setTimeout(r, 300));
}
process.on('exit', () => { try { fs.rmSync(slot, { recursive: true, force: true }); } catch {} });
await bundle(); const srv = await start(0), port = srv.address().port, prof = fs.mkdtempSync(path.join(os.tmpdir(), 'rfm-shot-'));
const ch = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--hide-scrollbars', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--remote-debugging-port=0', '--user-data-dir=' + prof, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const done = c => { try { ch.kill(); } catch {} srv.close(); setTimeout(() => { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); process.exit(c); }, 300); };
const url = await new Promise(r => { let b = ''; ch.stderr.on('data', d => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) r(m[0]); }); });
const ws = new WebSocket(url); await new Promise(r => ws.onopen = r); let id = 0; const pend = {}, logs = [];
ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d.result || d); delete pend[d.id]; } if (d.method === 'Runtime.exceptionThrown') logs.push(d.params.exceptionDetails.exception?.description?.slice(0, 600)); if (d.method === 'Runtime.consoleAPICalled' && /error|warn/.test(d.params.type)) logs.push(d.params.args.map(x => x.value || x.description).join(' ').slice(0, 900)); };
const send = (method, params = {}, sessionId) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
let bad = 0;
for (const j of jobs) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' }), { sessionId: s } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Runtime.enable', {}, s); await send('Page.enable', {}, s); const dpr = +(new URLSearchParams(j.q).get('dpr') || 1);
  await send('Emulation.setDeviceMetricsOverride', { width: j.wh[0], height: j.wh[1], deviceScaleFactor: dpr, mobile: false }, s);
  const page = new URLSearchParams(j.q).get('page') || ''; await send('Page.navigate', { url: `http://127.0.0.1:${port}/${page}?${j.q}` }, s); let ok; const t0 = Date.now();
  while (!ok && Date.now() - t0 < 25000) { await new Promise(r => setTimeout(r, 120)); ok = (await send('Runtime.evaluate', { expression: 'JSON.stringify(window.__ready||null)', returnByValue: true }, s)).result?.value; if (ok === 'null') ok = null; if (logs.length && !ok && Date.now() - t0 > 4000) break; }
  await new Promise(r => setTimeout(r, 150)); const { data } = await send('Page.captureScreenshot', { format: 'png' }, s); fs.mkdirSync(path.dirname(path.resolve(j.out)), { recursive: true }); fs.writeFileSync(j.out, Buffer.from(data, 'base64'));
  console.log(ok ? 'OK ' : 'FAIL', j.out, ok || '', logs.splice(0).join(' | ')); if (!ok) bad = 1; await send('Target.closeTarget', { targetId });
}
done(bad);
