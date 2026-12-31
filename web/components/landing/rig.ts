import * as THREE from 'three';
import * as S from '@/gen/stage.js';
import type { Part, Pose } from '@/gen/stage.js';

// The landing page has one control: the scroll bar. This file turns its position into a camera, a waterline and a filter coming apart.
// Nothing here moves the page. Text scrolls natively; the drawing follows it.
const lerp = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (t: number) => t * t * (3 - 2 * t), span = (y: number, a: number, b: number) => clamp((y - a) / (b - a)), glide = (y: number, a: number, b: number) => ease(span(y, a, b));
const mix = (a: Pose, b: Pose, t: number): Pose => ({ t: a.t.map((v, i) => lerp(v, b.t[i], t)), turn: lerp(a.turn, b.turn, t), tilt: lerp(a.tilt, b.tilt, t), D: lerp(a.D, b.D, t), s: a.s * (b.s / a.s) ** t, cx: lerp(a.cx, b.cx, t), cy: lerp(a.cy, b.cy, t) });
const soft = (x: number, w: number) => (x > w * 8 ? x : w * Math.log1p(Math.exp(x / w)));      // max(0, x) with a gentle start
const TANK_BOX = S.OPENING;
const HOME = [-.275, .068, .02], RIM = .068 + .325;      // where the filter stands in the cabinet

export type Files = { reef: string; filter: string };
// Room for the labels: the small parts of the pump sit further apart here than in the manual (metres, added on the way up).
const AIR: Record<string, number> = { 'head-seal': .012, 'rotor-cover': .030, 'cover-gasket': .048, 'bush-bottom': .056, rotor: .072, shaft: .088, 'bush-top': .094, 'quartz-tube': .034, 'uv-lamp': .066, 'pump-head': .108, primer: .112, 'valve-block': .124 };
const HALF = .185, HALF_PHONE = .158;      // half the filter's width as the labels see it, metres
const PEN = 1.35, COLOUR = 2.1;      // seconds: the reef is drawn from the sand up, then colour runs down it
export function start(root: HTMLElement, files: Files) {
  const $ = <E extends HTMLElement = HTMLElement>(s: string) => root.querySelector<E>(s)!, stage = $('.stage'), canvas = document.createElement('canvas'), html = document.documentElement, bar = document.querySelector<HTMLElement>('.top');
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches; let W = 1, H = 1, V = 1, dpr = 1, rem = 16, dead = false, raf = 0, seen = true, ready = false, restless = 0, drawn = false;
  canvas.setAttribute('aria-hidden', 'true'); stage.prepend(canvas); let r: THREE.WebGLRenderer; try { r = S.renderer(canvas, 1, 1, 1); } catch { canvas.remove(); html.classList.remove('live'); return () => {}; }
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(), sea = S.water(); let reef: S.Plate, lamp: S.Plate, shoal: S.Shoal, halo: THREE.Mesh, can: S.Plate | null = null, last: { g: THREE.Group; spin: THREE.Group; rotor: S.Plate; shaft: S.Plate } | null = null;

  // ---------------------------------------------------------------- where things are on the page
  type Tag = { el: HTMLElement; part: Part; side: number; dy: number; home: number[]; over: boolean };
  const L = { hero: {} as Pose, full: {} as Pose, dive: {} as Pose, mid: {} as Pose, can: {} as Pose, fall: 0, sink: 0, two: 0, go: 0, k: 1, top: 1, last: 0, end: 0, pan: 0, frame: [0, 0, 0, 0], flat: false }; let tags: Tag[] = [];
  const padding = () => (W < 760 ? 8 : Math.max(46, W * .034));      // from the filter to its labels
  function measure() {
    W = stage.clientWidth; H = stage.clientHeight; V = innerHeight; rem = parseFloat(getComputedStyle(html).fontSize) || 16; const phone = W < 760, top = root.getBoundingClientRect().top, box = (e: HTMLElement) => { const b = e.getBoundingClientRect(); return [b.left, b.top - top, b.width, b.height]; }, [fx, fy, fw, fh] = box($('.hero .frame'));
    const most = phone ? 1.7e6 : 3.6e6; dpr = Math.min(devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(most / (W * H)))) * scale; S.size(r, W, H, dpr);
    const s = Math.min(fw / TANK_BOX.w, fh / TANK_BOX.h), base = { t: TANK_BOX.at, turn: TANK_BOX.turn, tilt: TANK_BOX.tilt, D: TANK_BOX.D }; L.hero = { ...base, s, cx: fx + fw / 2, cy: fy + fh / 2 };
    const big = Math.max(s * 1.06, Math.min(W * (phone ? 1.3 : .92) / 1.06, H * .72 / .66)); L.full = { ...base, t: [0, 1.02, 0], turn: 21, s: big, cx: W / 2, cy: Math.min(H * .68, Math.max(H * .53, .50 * big + 16)) };
    const near = Math.max(W / .86, H / .50); L.pan = Math.max(0, (.72 - W / near) / 2); L.dive = { t: [-L.pan, .972, 0], turn: 13, tilt: 6, D: 2.1, s: near, cx: W / 2, cy: H / 2 };
    L.mid = { t: [-.02, .60, 0], turn: 23, tilt: 12, D: 4.2, s: Math.min(W * (phone ? 1.05 : .9) / 1.05, H * .66 / .92), cx: W / 2, cy: H * .52 };
    const low = H < 540, widest = Math.max(140, ...[...root.querySelectorAll<HTMLElement>('.tag a')].map(a => a.offsetWidth)), sc = Math.min(H * (phone ? .50 : low ? .54 : .60) / .47, phone ? W * .56 / .30 : (W / 2 - padding() - widest - 24) / HALF);      // big, but never so big that the names run off the screen
    L.can = { t: [HOME[0], HOME[1] + .215, HOME[2]], turn: 32, tilt: 20, D: 3.4, s: sc, cx: phone ? W * .322 : W / 2, cy: H * (phone ? .655 : low ? .69 : .645) };
    L.k = sc * Math.cos(L.can.tilt * Math.PI / 180); if (can) L.top = Math.max(...Object.values(can.parts).map(p => p.ex[1])); const apart = $('.apart'); apart.style.height = `${Math.round(L.top * L.k + H * .04)}px`;
    L.fall = box($('.fall'))[1]; L.sink = box($('.sink'))[1]; const two = box($('.two')); L.two = two[1]; L.go = two[1] + two[3] - V; const e = box($('.last')); L.last = e[1]; L.end = root.offsetHeight - H; root.style.setProperty('--at', `${Math.round(L.can.cx + HALF_PHONE * L.can.s + padding())}px`); L.frame = box($('.last .frame')); L.frame[1] -= stuck(); L.flat = !phone; place();
  }
  // Labels sit where their part ends up, spread out so none overlap.
  function place() {
    if (!can) return; const phone = W < 760; tags = [...root.querySelectorAll<HTMLElement>('.tag')].filter(el => getComputedStyle(el).display !== 'none').map(el => { const part = can!.parts[el.dataset.part!], c = [0, 1, 2].map(k => (part.lo[k] + part.hi[k]) / 2 + HOME[k]); return { el, part, side: phone ? 1 : el.dataset.side === 'l' ? -1 : 1, dy: 0, home: c, over: false }; });
    for (const side of [-1, 1]) { const col = tags.filter(t => t.side === side).map(t => ({ t, y: -(t.home[1] + t.part.ex[1]) * L.k, h: (t.el.firstElementChild as HTMLElement).offsetHeight + (phone ? 10 : rem * 1.1) })).sort((a, b) => a.y - b.y), at = col.map(c => c.y); for (let n = 0; n < 60; n++) for (let i = 1; i < col.length; i++) { const need = (col[i].h + col[i - 1].h) / 2 - (at[i] - at[i - 1]); if (need > 0) { at[i] += need / 2; at[i - 1] -= need / 2; } } col.forEach((c, i) => { c.t.dy = at[i] - c.y; }); }
  }

  // ---------------------------------------------------------------- one frame of the story
  const born = performance.now(); let finished = () => {}; const opened = new Promise<void>(r => { finished = r; }); let y = 0, was = 0,  mx = 0, my = 0, tx = 0, ty = 0, told = -1, clock = 0, spin = 0, slow = 0, frames = 0, scale = 1, night = html.hasAttribute('data-night') ? 1 : 0, lit = night;
  const scrollNow = () => Math.max(-300, -root.getBoundingClientRect().top);
  function pose(): Pose {
    const q = { ...L.hero, cy: L.hero.cy - y }; let p = mix(q, L.full, ease(span(y, 0, V * .72)));
    p = mix(p, L.dive, glide(y, L.fall - V * .06, L.fall + V * .72)); const pan = glide(y, L.fall + V * .5, L.sink + V * .1); p.t[0] += L.pan * 2 * pan * glide(y, L.fall, L.fall + V * .5); p.turn -= 17 * pan;
    if (y > L.sink) { p = mix(p, L.mid, glide(y, L.sink, L.sink + V * .74)); p = mix(p, L.can, glide(y, L.sink + V * .62, L.two + V * .02)); } return p;
  }
  function frame(now: number) {
    raf = requestAnimationFrame(frame); if (!seen || document.hidden || !ready) return; const gap = Math.max(0, now - was), dt = Math.min(.05, gap / 1000);      /* the first frame's clock can read a hair before the start */ const goal = scrollNow(), moving = Math.abs(goal - y) > .4;
    if (!fine && !moving && restless++ % 2) return; was = now; clock += dt; const k = 1 - Math.exp(-dt * 17); y = moving ? lerp(y, goal, k) : goal; mx = lerp(mx, tx, 1 - Math.exp(-dt * 3)); my = lerp(my, ty, 1 - Math.exp(-dt * 3)); lit = Math.abs(night - lit) < .01 ? night : lerp(lit, night, k * .5);
    // slow machine: draw fewer pixels rather than fewer frames
    if ((moving || fine) && gap < 70) { slow = lerp(slow, gap, .05); if (++frames > 70 && slow > 24 && scale > .55) { scale *= .84; frames = 0; slow = 16; measure(); } }
    const p = pose(), calm = 1 - glide(y, L.two - V * .3, L.two); p.turn += mx * (1.2 + 2.6 * calm); p.tilt = Math.max(1, p.tilt - my * (.5 + 1.1 * calm)); S.aim(cam, p, W, H);
    const E = S.env; E.uTime.value = clock; E.uNight.value = lit > .5 ? 1 : 0;
    // the opening, told once: the reef is drawn into the empty tank, then colour runs down it. Scrolling on skips to the end
    if (told >= 0 && told < 1e3) { told = y > V * .45 ? 1e3 : told + dt; const a = clamp(told / PEN), b = clamp((told - PEN * .72) / COLOUR); E.uSketch.value = a < 1 ? lerp(.56, 1.52, 1 - (1 - a) ** 1.7) : 9; E.uFlood.value = b < 1 ? lerp(1.36, .70, ease(b)) : -9; if (b >= 1) told = 1e3; if (told >= 1e3) { E.uSketch.value = 9; E.uFlood.value = -9; finished(); } }
    E.uFloor.value = y < L.sink - V * .3 ? .742 : y > L.sink + V * .42 ? -9 : lerp(.742, -.12, glide(y, L.sink - V * .3, L.sink + V * .42));
    // the light goes blue from the top of the picture down to the foot of the tank, and leaves with it
    const line = Math.min(lerp(-8, H + 40, span(y, V * .60, L.fall + V * .22)), S.spot(cam, 0, .742, .235, W, H)[1] - glide(y, L.sink + V * .5, L.two - V * .16) * H * .42); S.waterline(line, H); bar?.toggleAttribute('data-blue', line > 34 && y < root.offsetHeight - 40); root.style.setProperty('--two', String(glide(y, L.two - V * .13, L.two + V * .05))); root.style.setProperty('--says', String(1 - glide(y, L.go + V * .02, L.go + V * .2)));      /* the small text bows out before the labels arrive */ root.style.setProperty('--blue', String(glide(y, L.fall + V * .35, L.fall + V * .6) * (1 - glide(y, L.sink - V * .25, L.sink + V * .02))));
    const away = glide(y, L.sink + V * .62, L.two - V * .06); reef.fade = away; reef.sync(); lamp.fade = away; lamp.sync(); lamp.position.y = lerp(.62, 0, ease(span(y, V * .10, V * .66))); E.uLamp.value = clamp(1 - lamp.position.y / .12) * (1 - away); lamp.visible = y > V * .05 && away < .99; const wet = away < .02 && y < L.sink + V * .74; sea.visible = shoal.visible = away < .5 && y < L.sink + V * .9; halo.visible = wet; if (shoal.visible) shoal.swim(clock);
    if (can) {
      can.visible = y > L.sink - V * .2 && y < L.last + V * .3; const d = (y - L.go) / L.k, open = glide(y, L.two + V * .02, L.go), parts = Object.values(can.parts);
      if (can.visible) { for (const q of parts) { const side = q.id.startsWith('latch'), up = soft(d - (L.top - q.ex[1]), .012); q.move.x = side ? q.ex[0] * open : 0; q.move.z = side ? q.ex[2] * open : 0; q.move.y = up; } for (const t of tags) t.part.hot = lerp(t.part.hot, t.over ? 1 : 0, 1 - Math.exp(-dt * 12)); can.sync(); }
      const box = tagBox.getBoundingClientRect(), shift = box.top - stage.getBoundingClientRect().top, half = (W < 760 ? HALF_PHONE : HALF) * L.can.s, pad = padding();
      for (const t of tags) {
        const up = t.part.move.y, [px, py] = S.spot(cam, t.home[0] + t.part.move.x, t.home[1] + up, t.home[2] + t.part.move.z, W, H), on = clamp((up - Math.max(.012, RIM - t.home[1])) / .05) * clamp((py + 60) / 110) * (y < L.last + V * .4 ? 1 : 0), wide = Math.min(half, ((t.part.hi[0] - t.part.lo[0]) * .85 + (t.part.hi[2] - t.part.lo[2]) * .53) / 2 * L.can.s) * (t.part.id === 'head-seal' ? .80 : t.part.id === 'cover-gasket' ? .73 : t.part.id === 'rotor' ? .5 : .70), x = L.can.cx + t.side * (half + pad), ly = py + t.dy;
        t.el.style.opacity = on.toFixed(3); t.el.toggleAttribute('data-on', on > .5); t.el.style.transform = `translate3d(${x.toFixed(1)}px,${(ly - shift).toFixed(1)}px,0)`; if (on > 0) { const ex = px + t.side * wide - x, ey = -t.dy; t.el.style.setProperty('--len', `${Math.hypot(ex, ey).toFixed(1)}px`); t.el.style.setProperty('--dir', `${Math.atan2(ey, ex).toFixed(4)}rad`); }
      }
    }
    if (last) {
      const [lx, ly, lw, lh] = L.frame, cy = ly + lh / 2 - Math.min(y, L.end) + stuck(), out = glide(y, L.last - V * .28, L.last + V * .42), show = cy > -lh && cy < H + lh; last.g.visible = show;
      if (show) { const s = L.flat ? Math.min(lw / .18, lh / .084) : Math.min(lw / .088, lh / .182); spin += dt * (.5 + Math.min(9, Math.abs(goal - y) * .035)) * (1 - out * .92); last.spin.rotation.y = spin; last.shaft.position.y = out * .078; last.rotor.position.y = -out * .034 ; last.shaft.position.y -= out * .034; last.rotor.parts.rotor.fill = 1 - glide(out, .45, 1); last.rotor.parts.rotor.dim = .55 * glide(out, .5, 1); last.rotor.sync(); S.hang(last.g, cam, p, lx + lw / 2, cy, s, L.flat ? -1.36 : -.16, L.flat ? .22 : .30); }
    }
    r.render(scene, cam); if (!drawn) { drawn = true; stage.classList.add('ready'); }
  }
  const tagBox = $('.apart .tags'), pin = $('.last .pin'), stuck = () => { const b = pin.getBoundingClientRect().top - $('.last').getBoundingClientRect().top; return b; };

  // ---------------------------------------------------------------- loading
  const early = (window as unknown as { reef?: Promise<ArrayBuffer> }).reef; delete (window as unknown as { reef?: unknown }).reef;
  /** The pen on the page finishes its last stroke before the live drawing takes over. */
  const penDown = () => { const pen = root.querySelector('.pen'), a = (pen?.getAnimations?.({ subtree: true }) ?? []).filter(x => x.effect?.getComputedTiming().iterations !== Infinity); return Promise.race([Promise.allSettled(a.map(x => x.finished)), new Promise(r => setTimeout(r, 1600))]); };
  async function open() {
    const a = await S.load(await (early ?? Promise.reject()).catch(() => files.reef)); if (dead) return; const next = fetch(files.filter).then(q => { if (!q.ok) throw new Error(`filter ${q.status}`); return q.arrayBuffer(); }); next.catch(() => {});
    S.caustics(r); shoal = new S.Shoal(a); lamp = new S.Plate(a, 'extras', { only: ['light'] }); reef = new S.Plate(a, 'reef'); halo = S.halos(a.meta.glow); lamp.visible = false; reef.parts.tank.draw = reef.parts.water.draw = 2; scene.add(S.ground(), sea, reef, shoal, halo, lamp); measure(); await r.compileAsync(scene, cam); if (dead) return;
    y = scrollNow(); if (y < V * .45) await penDown(); if (dead) return; const skip = scrollNow() > V * .45; S.env.uSketch.value = skip ? 9 : .56; S.env.uFlood.value = skip ? -9 : 1.36; told = skip ? 1e3 : 0; if (skip) finished(); measure(); y = scrollNow(); ready = true; was = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    // the filter waits until the opening has been told, so nothing makes it stutter
    const b = await S.load(await next.catch(() => files.filter)); await opened; if (dead) return; const mk = (id: string) => new S.Plate(b, 'canister', { only: [id], px: 1.9, line: 1.5, fine: .9 }), rotor = mk('rotor'), shaft = mk('shaft'), whole = new S.Plate(b, 'canister'); whole.position.set(HOME[0], HOME[1], HOME[2]); whole.visible = false;
    for (const p of Object.values(whole.parts)) { p.ex[1] += AIR[p.id] ?? 0; } for (const p of Object.values(whole.parts)) if (p.id.startsWith('latch')) { p.ex[1] = whole.parts['valve-block'].ex[1] + .085; p.ex[0] *= .42; p.ex[2] *= .42; }
    const q = rotor.parts.rotor, c = [0, 1, 2].map(i => (q.lo[i] + q.hi[i]) / 2), wrap = (x: S.Plate) => { const g = new THREE.Group(); g.add(...x.children); g.position.set(-c[0], -c[1], -c[2]); x.add(g); return x; }; const g = new THREE.Group(), s = new THREE.Group(); s.add(wrap(rotor), wrap(shaft)); g.add(s); g.visible = false; whole.sync(); scene.add(whole, g); await r.compileAsync(scene, cam); if (dead) return; can = whole; last = { g, spin: s, rotor, shaft }; measure();
  }
  const fail = (e: unknown) => { console.error(e); if (!ready) { html.classList.remove('live'); } };

  const stop = new AbortController(), o = { signal: stop.signal, passive: true } as const; let wide = 0, tall = 0;
  new ResizeObserver((_, ob) => { if (dead) return ob.disconnect(); if (stage.clientWidth === wide && Math.abs(stage.clientHeight - tall) < 2) return; wide = stage.clientWidth; tall = stage.clientHeight; if (ready) measure(); }).observe(stage);
  const eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; was = performance.now(); if (!seen) bar?.removeAttribute('data-blue'); }, { rootMargin: '80px' }); eye.observe(stage);
  if (fine) addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; }, o);
  addEventListener('lights', () => { night = html.hasAttribute('data-night') ? 1 : 0; lit = night; if (ready && seen) { S.env.uNight.value = night; r.render(scene, cam); } }, o);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; drawn = false; stage.classList.remove('ready'); }, { signal: stop.signal }); canvas.addEventListener('webglcontextrestored', () => { S.caustics(r); told = 1e3; S.env.uSketch.value = 9; S.env.uFlood.value = -9; finished(); ready = true; }, o);
  for (const el of root.querySelectorAll<HTMLElement>('.tag')) { const hit = (v: boolean) => () => { const t = tags.find(t => t.el === el); if (t) t.over = v; }; el.addEventListener('pointerenter', hit(true), o); el.addEventListener('pointerleave', hit(false), o); el.addEventListener('focusin', () => { hit(true)(); const t = tags.find(t => t.el === el); if (!t || !el.querySelector(':focus-visible')) return; const rest = S.spot(cam, t.home[0], t.home[1], t.home[2], W, H)[1], want = L.go + (L.top - t.part.ex[1]) * L.k + Math.max(.07 * L.k, rest - V * .5); scrollTo({ top: want + root.getBoundingClientRect().top + scrollY, behavior: 'smooth' }); }, o); el.addEventListener('focusout', hit(false), o); }
  open().catch(fail);
  if (process.env.NODE_ENV !== 'production' || location.search.includes('probe')) (window as unknown as { rig: unknown }).rig = { L, get y() { return y; }, spot: (a: number, b: number, c: number) => S.spot(cam, a, b, c, W, H), get tags() { return tags.map(t => ({ id: t.part.id, on: t.el.style.opacity, tf: t.el.style.transform })); }, get info() { return { calls: r.info.render.calls, tris: r.info.render.triangles, dpr, scale, slow: +slow.toFixed(1), ready, can: !!can, told, age: Math.round(performance.now() - born) }; } };
  return () => { dead = true; stop.abort(); eye.disconnect(); cancelAnimationFrame(raf); bar?.removeAttribute('data-blue'); scene.traverse(x => { const m = x as THREE.Mesh; m.geometry?.dispose(); (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []).forEach(q => q.dispose()); }); S.env.uCaustic.value?.dispose?.(); r.dispose(); r.forceContextLoss(); canvas.remove(); stage.classList.remove('ready'); };
}
