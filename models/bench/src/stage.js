// The home page's drawing engine. Same ink style as ink.js, but every part of a scene shares a handful of merged meshes, so a phone can keep up.
// Reads the files made by tools/pack-stage.mjs. Plain three.js: no framework, no page elements.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/decoder';

const C = h => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace);
export const env = {
  uTime: { value: 0 }, uCaustic: { value: null }, uSway: { value: 1 }, uNight: { value: 0 }, uSplit: { value: 1e9 }, uFlood: { value: -9 }, uFloor: { value: -9 }, uSketch: { value: 9 }, uLamp: { value: 0 }, uFocal: { value: 1 }, uDpr: { value: 1 }, uRes: { value: new THREE.Vector2(1, 1) },
  uPaper: { value: C('#EDF1EF') }, uInk: { value: C('#10233F') }, uNightBg: { value: C('#061B3F') }, uGlowLine: { value: C('#8FC4FF') }, uHotColor: { value: C('#FF5B35') }, uKey: { value: new THREE.Vector3(-.45, .72, .62).normalize() },
};
/** The opening view: what it shows (metres, at the middle of the tank) and from where. */
export const OPENING = { w: 1.12, h: .73, at: [0, .996, 0], turn: 24, tilt: 9, D: 4 };
const TANK = { x: .4385, z: .2085, y0: .758, y1: 1.196 };       // inside of the glass, metres

const HEAD = /* glsl */`
  uniform sampler2D uCaustic; uniform float uTime, uSway, uNight, uSplit, uFlood, uFloor, uSketch, uLamp, uFocal, uDpr; uniform vec2 uRes; uniform vec3 uPaper, uInk, uNightBg, uGlowLine, uHotColor, uKey;
  float nightHere(){ return max(uNight, step(uSplit, gl_FragCoord.y)); }`.replace(/float nightHere.*\n?/, '');
const NIGHT = /* glsl */`float inked(vec3 w, float who){ return uSketch > 8. ? 1. : (uSketch - (who - .5)*.11 + .016*sin(w.x*47. + w.z*31.) + .011*sin(w.x*113. - w.y*60.) - w.y)/.055; }
  float blank(float y){ return 1. - smoothstep(uFloor - .030, uFloor + .004, y); } float nightHere(){ return max(uNight, step(uSplit, gl_FragCoord.y)); }`;

// Where a point ends up: swaying if it is soft, moved with its part, or swimming if it is a fish.
const PLACE = /* glsl */`
  attribute vec4 _part;
  #ifdef FISH
    attribute vec3 iSwim;
    vec4 worldOf(vec3 p){ vec4 l = modelMatrix * vec4(p, 1.); float tail = 1. - smoothstep(-.62, .12, l.x/iSwim.z); l.z += tail*tail*.11*iSwim.z*sin(l.x/iSwim.z*4.2 + iSwim.x + uTime*iSwim.y)*uSway; return instanceMatrix * l; }
    vec4 lookOf(){ return vec4(1., 0., 0., 1.); }
  #else
    uniform vec4 uMove[PARTS], uLook[PARTS];
    vec4 worldOf(vec3 p){
      vec4 w = modelMatrix * vec4(p, 1.); float a = _part.w/255.;
      if (a > .004) { float ph = _part.z*.0246; a *= uSway; w.x += a*.0085*(sin(uTime*.95 + ph + w.x*11. + w.y*7.)*.7 + sin(uTime*1.9 + ph*2.3 + w.z*23.)*.3); w.z += a*.0055*sin(uTime*.8 + ph*1.7 + w.x*13.); w.y -= a*.0018*(1.+sin(uTime*.95 + ph)); }
      vec4 m = uMove[int(_part.x + .5)]; w.xyz += m.xyz; if (m.w < .5) w = vec4(0., 0., 1e6, 1.); return w;
    }
    vec4 lookOf(){ return uLook[int(_part.x + .5)]; }
  #endif`;

const SOLID_V = HEAD + PLACE + /* glsl */`
  attribute vec4 color, _glow, _look;
  #ifdef BLEED
    attribute vec4 _bleed; varying vec3 vBleed;
  #endif
  varying vec4 vColor, vGlow, vSet; varying vec3 vN, vV, vW, vM; varying vec3 vKind;
  void main(){
    vec4 w = worldOf(position), mv = viewMatrix * w; vec3 n = normalize(mat3(modelMatrix) * normal);
    #ifdef FISH
      n = mat3(instanceMatrix) * n;
    #endif
    vN = normalize(mat3(viewMatrix) * n); vM = n; vV = -mv.xyz; vW = w.xyz; vColor = color; vGlow = _glow; vSet = lookOf(); vKind = vec3(_part.y, uFocal/max(.05, -mv.z)*.001, _part.z/255.);
    vColor.a = color.a; vSet.w = _look.x + floor(_look.y + .5)*2.;
    #ifdef BLEED
      vBleed = _bleed.rgb;
    #endif
    gl_Position = projectionMatrix * mv;
  }`;

const PATTERNS = NIGHT + /* glsl */`
  float h11(float p){ p = fract(p*.1031); p *= p + 33.33; p *= p + p; return fract(p); }
  vec3 h32(vec2 p){ vec3 q = fract(vec3(p.xyx)*vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz)*q.zyx); }
  float h13(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y)*p.z); }
  float noise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(mix(h13(i), h13(i+vec3(1,0,0)), f.x), mix(h13(i+vec3(0,1,0)), h13(i+vec3(1,1,0)), f.x), f.y), mix(mix(h13(i+vec3(0,0,1)), h13(i+vec3(1,0,1)), f.x), mix(h13(i+vec3(0,1,1)), h13(i+vec3(1,1,1)), f.x), f.y), f.z); }
  // Stipple: the dots of a natural-history engraving. They sit on the surface, and split in two as you come closer, so their size on screen holds.
  float dots(vec2 q, float dark, float px){ vec2 i = floor(q), f = fract(q) - .5; vec3 h = h32(i); f += (h.xy - .5)*.52; float r = .46*sqrt(clamp(dark*1.25 - h.z*.42, 0., 1.)); return r*px < .32 ? 0. : 1. - smoothstep(r - .55/px, r + .55/px, length(f)); }
  float stipple(vec3 mm, vec3 n, float dark, float ppm){
    vec3 a = abs(n); if (dark < .05) return 0.; vec2 q = a.y > max(a.x, a.z) ? mm.xz : a.x > a.z ? mm.zy : mm.xy; float l = log2(3.7*uDpr/ppm), c = exp2(floor(l)), k = smoothstep(.3, .7, fract(l));
    return (k < .99 ? dots(q/c, dark, ppm*c)*(1. - k) : 0.) + (k > .01 ? dots(q/c*.5 + 17., dark, ppm*c*2.)*k : 0.);
  }
float caustic(vec2 p, float t){ vec2 q = p*.159; return min(texture2D(uCaustic, q + vec2(t*.031, t*.019)).r, texture2D(uCaustic, q*1.13 - vec2(t*.027, -t*.023) + .37).r)*1.9; }`;

const SOLID_F = HEAD + PATTERNS + /* glsl */`
  varying vec4 vColor, vGlow, vSet; varying vec3 vN, vV, vW, vM; varying vec3 vKind;
  #ifdef BLEED
    varying vec3 vBleed;
  #endif
  void main(){
    float pen = inked(vW, vKind.z); if (pen < 0.) discard;
    float night = nightHere(), kind = floor(vKind.x + .5), ppm = vKind.y, metal = floor(vSet.w*.5), gloss = vSet.w - metal*2., ao = vColor.a; vec3 base = vColor.rgb, fluor = vGlow.rgb, mm = vW*1000.; float ga = vGlow.a;
    vec3 N = normalize(vN), V = normalize(vV), M = normalize(vM); if (!gl_FrontFacing) { N = -N; M = -M; }
    float fill = vSet.x * smoothstep(uFlood - .012, uFlood + .012, vW.y + .010*sin(vW.x*23. + uTime*1.3) + .006*sin(vW.x*61. - uTime*2.1));
    bool living = kind > .5 && kind < 4.5;
    if (kind == 2.) { float g = h13(floor(mm*1.1)); base *= .95 + .09*g; fluor = vec3(.10,.22,.55); ga = .35; }
    float ndl = dot(N, uKey), w = ndl*.5 + .5, nv = max(dot(N, V), 0.), fres = pow(1. - nv, 3.), lum = dot(base, vec3(.30,.59,.11)), t = smoothstep(.10, .90, w);
    // moulded colour: shade leans to ink blue, light leans to paper
    vec3 cool = mix(base*mix(.66, .60, lum), mix(uInk, base, .45), mix(.55, .34, lum)), warm = base + (uPaper - base)*mix(.15, .06, lum), lit = mix(cool, warm, t); lit = mix(lit, mix(uInk*.8, base*.45, .5), (1. - ao)*.72);
    float nh = max(dot(N, normalize(uKey + V)), 0.), spec = smoothstep(.25, .9, pow(nh, mix(14., 220., gloss)))*mix(.07, .55, gloss)*(living && kind != 4. ? .35 : 1.); lit += spec*(1. - lit);
    float band = smoothstep(.58, .63, w)*(1. - smoothstep(.80, .85, w)); lit = mix(lit, vec3(1.), metal*band*.45); lit = mix(lit, uPaper, fres*mix(.10, .26, gloss)*(1. - lum*.6));
    float dots_ = 0., ca = 0., deep = 0.;
    if (living) {
      dots_ = stipple(mm, M, (1. - t*(.45 + .55*ao) - .06)*min(1., pen), ppm); deep = (1. - smoothstep(-.20, .17, vW.z))*(kind == 4. ? .16 : .42);
      if (vW.y < ${TANK.y1.toFixed(3)}) ca = caustic(vec2(vW.x + vW.y*.22, vW.z*1.3 - vW.y*.31)*15., uTime*.42)*smoothstep(-.05, .75, M.y)*(kind == 4. ? .7 : 1.);
      lit = mix(lit, mix(uInk, base*.42, .55), dots_*(kind == 4. ? .22 : .42)); lit += ca*.20*(1. - lit*.4); lit = mix(lit, vec3(.86,.925,.94), deep*.55);
    }
    // drawn: ink on paper. Living things are stippled, everything else keeps the faintest wash
    vec3 wash = living ? mix(uPaper, uInk, dots_*.80 + .05*(1. - ao)) : mix(uPaper, uInk, .045*(1. - t) + .10*(1. - ao)); wash = mix(wash, uPaper, deep*.7); vec3 day = mix(wash, lit, fill);
    // actinic: near black, lit only by what glows
    vec3 amb = mix(vec3(.012,.036,.115), vec3(.040,.115,.330), M.y*.5 + .5), body = amb*(.40 + .85*t); body = mix(body, body + base*vec3(.03,.07,.17)*(.25 + .75*t), fill);
    vec3 glow = fluor*(.38 + .76*t)*mix(.60, 1., ao) + fluor*fres*.45; vec3 ngt = mix(body, glow, clamp(ga, 0., 1.)*fill*.94)*mix(.60, 1., ao);
    #ifdef BLEED
      vec3 bl = vBleed*vBleed; ngt += (bl*.55 + vBleed*.10)*(living ? 1. : .4)*fill*(.25 + .75*ao)*(.55 + .45*t);
    #endif
    ngt = mix(ngt, ngt*.45, dots_*.55*fill); ngt += ca*vec3(.05,.17,.42)*(1. - ga*.4)*fill; if (living) ngt = mix(ngt, vec3(.020,.075,.235), deep); ngt += fres*vec3(.02,.07,.20)*(1. - ga) + spec*vec3(.25,.42,.75)*fill*.8;
    vec3 col = mix(day, ngt, night), bg = mix(uPaper, uNightBg, night); col = mix(col, uHotColor*(.74 + .34*t) + spec*.4, vSet.z*.86);
    gl_FragColor = vec4(mix(col, bg, max(vSet.y, blank(vW.y))), 1.);
  }`;

const HULL_V = HEAD + PLACE + /* glsl */`
  attribute vec4 _glow; uniform float uPx; varying vec4 vGlow, vSet; varying vec4 vY;
  void main(){
    vec4 w = worldOf(position), mv = viewMatrix * w, clip = projectionMatrix * mv; vec3 n = normalize(mat3(modelMatrix) * normal);
    #ifdef FISH
      n = mat3(instanceMatrix) * n;
    #endif
    n = normalize(mat3(viewMatrix) * n); vec2 d = n.xy; float L = length(d); d = L > 1e-4 ? d/L : vec2(0.); vec4 back = projectionMatrix * vec4(mv.xyz*1.0006 - vec3(0., 0., .0016), 1.);
    clip.xy += d*uPx*uDpr*2./uRes*clip.w; clip.z = back.z/back.w*clip.w; vGlow = _glow; vSet = lookOf(); vY = vec4(w.xyz, _part.z/255.); gl_Position = clip;
  }`;
const HULL_F = HEAD + NIGHT + /* glsl */`
  varying vec4 vGlow, vSet; varying vec4 vY;
  void main(){ float pen = inked(vY.xyz, vY.w); if (pen < 0.) discard; float night = nightHere(); vec3 g = mix(uGlowLine*.62, vGlow.rgb*.34, min(1., vGlow.a*1.2)); vec3 c = mix(uInk, g, night); c = mix(c, uHotColor*.8, vSet.z); gl_FragColor = vec4(mix(c, mix(uPaper, uNightBg, night), max(max(vSet.y, blank(vY.y)), uSketch > 8. ? 0. : 1. - smoothstep(1.2, 2.4, pen))), 1.); }`;      // an outline goes on after its shape, so the inside of a half-drawn rock never shows

// A line is two triangles, widened on screen. Fine lines fade before they clog; a line can also grow, as if a pen were drawing it.
const LINE_V = HEAD + /* glsl */`
  attribute vec3 iA, iB; attribute vec4 iPart; uniform float uWide, uFine; varying vec4 vSet; varying vec4 vL; varying vec4 vInk;
  #ifdef FISH
    attribute vec3 iSwim; attribute vec4 m0, m1, m2, m3;
    vec4 put(vec3 p){ vec4 l = modelMatrix * vec4(p, 1.); float tail = 1. - smoothstep(-.62, .12, l.x/iSwim.z); l.z += tail*tail*.11*iSwim.z*sin(l.x/iSwim.z*4.2 + iSwim.x + uTime*iSwim.y)*uSway; return mat4(m0, m1, m2, m3) * l; }
  #else
    uniform vec4 uMove[PARTS], uLook[PARTS];
    vec4 put(vec3 p){ vec4 m = uMove[int(iPart.x + .5)], w = modelMatrix * vec4(p, 1.); float a = iPart.w/255.; if (a > .004) { float ph = iPart.z*.0246; a *= uSway; w.x += a*.0085*(sin(uTime*.95 + ph + w.x*11. + w.y*7.)*.7 + sin(uTime*1.9 + ph*2.3 + w.z*23.)*.3); w.z += a*.0055*sin(uTime*.8 + ph*1.7 + w.x*13.); w.y -= a*.0018*(1.+sin(uTime*.95 + ph)); } w.xyz += m.xyz; if (m.w < .5) w = vec4(0., 0., 1e6, 1.); return w; }
  #endif
  void main(){
    #ifdef FISH
      vSet = vec4(1., 0., 0., 1.);
    #else
      vSet = uLook[int(iPart.x + .5)];
    #endif
    float flag = floor(iPart.y + .5), fine = mod(flag, 2.), dark = step(1.5, flag); vec4 wa = put(iA), wb = put(iB); wb = mix(wa, wb, clamp(vSet.w, 0., 1.)); vec4 a = projectionMatrix*viewMatrix*wa, b = projectionMatrix*viewMatrix*wb;
    vec2 sa = a.xy/a.w*uRes*.5, sb = b.xy/b.w*uRes*.5, d = sb - sa; float L = length(d); d = L > 1e-3 ? d/L : vec2(1., 0.); float wide = mix(uWide, uFine, fine)*uDpr, half_ = wide*.5 + .6;
    vec4 c = position.x < .5 ? a : b; vec2 o = vec2(-d.y, d.x)*position.y*half_ + d*(position.x*2. - 1.)*wide*.35; c.xy += o/(uRes*.5)*c.w; c.z -= .00035*c.w; 
    float ppm = uFocal/max(.05, a.w)*.001/uDpr, seen = fine > .5 ? smoothstep(.55, 1.5, ppm) : 1.; vL = vec4(position.y*half_, wide*.5, (fine > .5 ? .70*seen : 1.)*(dark > .5 ? .32 + .48*smoothstep(.5, 1.4, ppm) : 1.), mix(wa.y, wb.y, position.x)); vInk = vec4(mix(wa.xyz, wb.xyz, position.x), vSet.w > 1.5 ? -1. : iPart.z/255.); vSet.w = dark; gl_Position = vL.z < .02 ? vec4(2., 2., 2., 1.) : c;
  }`;
const LINE_F = HEAD + NIGHT + /* glsl */`
  varying vec4 vSet; varying vec4 vL; varying vec4 vInk;
  void main(){ if (vInk.w >= 0. && inked(vInk.xyz, vInk.w) < 0.) discard; float night = nightHere(), dark = vSet.w*vSet.x; vec3 day = mix(uInk, vec3(.56,.63,.68), dark), c = mix(day, uGlowLine*mix(.62, .5, vSet.w), night); c = mix(c, uHotColor*.7, vSet.z*.5); float a = (1. - smoothstep(vL.y - .5, vL.y + .5, abs(vL.x)))*vL.z*(1. - vSet.y)*(1. - blank(vL.w)); gl_FragColor = vec4(c, a); }`;

const CLEAR_F = HEAD + NIGHT + /* glsl */`
  varying vec4 vColor, vGlow, vSet; varying vec3 vN, vV, vW, vM; varying vec3 vKind;
  void main(){
    if (inked(vW, vKind.z) < 0.) discard; float night = nightHere(), alpha = vColor.a; vec3 N = normalize(vN), V = normalize(vV), base = vColor.rgb; bool front = dot(N, V) > 0.; if (!front) N = -N; float fill = vSet.x*smoothstep(uFlood - .012, uFlood + .012, vW.y);
    float nv = max(dot(N, V), 0.), e = 1. - nv, rim = smoothstep(.62, .95, e), nx = dot(N, normalize(vec3(uKey.x, .12, 0.))), streak = front ? smoothstep(.50, .54, nx)*(1. - smoothstep(.70, .74, nx)) + .7*smoothstep(.80, .82, nx)*(1. - smoothstep(.86, .88, nx)) : 0.;
    vec3 day = mix(mix(base, uPaper, mix(.88, .30, fill)), mix(uInk, base, .35*fill), rim); float aDay = mix(alpha*mix(.30, .62, fill)*(front ? 1. : .6), .50, rim); day = mix(day, vec3(1.), streak*.9); aDay = max(aDay, streak*.62*fill);
    float lit = vGlow.a; vec3 ngt = mix(mix(uNightBg*1.9, vGlow.rgb, lit), uGlowLine*.8, rim*.55*(1. - lit*.5)); float aN = mix(alpha*.42 + lit*.62, .46, rim); ngt = mix(ngt, uGlowLine, streak*.7); aN = max(aN, streak*.30);
    vec3 col = mix(day, ngt, night); float a = mix(aDay, aN, night); col = mix(col, uHotColor, vSet.z*.75); a = mix(a, max(a, .42), vSet.z); gl_FragColor = vec4(col, a*(1. - vSet.y)*(1. - blank(vW.y)));
  }`;
const CLEAR_V = SOLID_V.replace('vColor.a = color.a;', 'vColor.a = _look.z;').replace('vSet.w = _look.x + floor(_look.y + .5)*2.;', '');

const mat = (o, v, f, u = {}) => new THREE.ShaderMaterial({ uniforms: { ...env, ...u }, vertexShader: v, fragmentShader: f, ...o });
const quad = new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3), quadIx = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1);

/** `from` is an address, or the bytes themselves if the page already asked for them. */
export async function load(from) {
  const l = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), g = await (typeof from === 'string' ? l.loadAsync(from) : l.parseAsync(from, '')), nodes = {}; for (const o of g.scene.children) nodes[o.name] = o; return { nodes, meta: g.scene.userData };
}

// Copies (three trays, four buckles) are stored once and repeated here.
function repeat(node, list, slot) {
  const jobs = list.map((p, i) => ({ p, i })).filter(({ p }) => p.copy); if (!node || !jobs.length) return; const g = node.geometry, ix = g.index.array, S = node.scale.x, T = node.position, k = 1 / 32767;
  const add = jobs.map(({ p, i }) => { const [a, n] = list.find(q => q.id === p.copy.of).range[slot], sub = ix.subarray(a, a + n), ids = [...new Set(sub)]; return { p, i, sub, ids, at: new Map(ids.map((v, j) => [v, j])) }; }), V0 = g.attributes.position.count, V = V0 + add.reduce((s, a) => s + a.ids.length, 0), I = ix.length + add.reduce((s, a) => s + a.sub.length, 0), index = V > 65535 ? new Uint32Array(I) : new Uint16Array(I); index.set(ix); let v = V0, e = ix.length;
  const flat = {}; for (const [name, at] of Object.entries(g.attributes)) { const w = at.itemSize, arr = new (at.isInterleavedBufferAttribute ? at.data.array : at.array).constructor(V * w); for (let j = 0; j < V0; j++) for (let c = 0; c < w; c++) arr[j * w + c] = at.isInterleavedBufferAttribute ? at.data.array[j * at.data.stride + at.offset + c] : at.array[j * w + c]; flat[name] = { arr, w, norm: at.normalized }; }
  for (const { p, i, sub, ids, at } of add) {
    const { from, to, yaw } = p.copy, co = Math.cos(yaw), si = Math.sin(yaw), P = flat.position.arr, N = flat.normal?.arr; p.range = p.range || []; p.range[slot] = [e, sub.length];
    ids.forEach((id, j) => { const q = v + j; for (const f of Object.values(flat)) for (let c = 0; c < f.w; c++) f.arr[q * f.w + c] = f.arr[id * f.w + c]; const x = P[id * 3] * k * S + T.x - from[0], y = P[id * 3 + 1] * k * S + T.y - from[1], z = P[id * 3 + 2] * k * S + T.z - from[2], r = [x * co + z * si + to[0], y + to[1], -x * si + z * co + to[2]]; for (let c = 0; c < 3; c++) P[q * 3 + c] = Math.round((r[c] - T.getComponent(c)) / S / k); if (N) { const a = N[id * 3], b = N[id * 3 + 2]; N[q * 3] = Math.round(a * co + b * si); N[q * 3 + 2] = Math.round(-a * si + b * co); } flat._part.arr[q * 4] = i; });
    sub.forEach((id, j) => { index[e + j] = v + at.get(id); }); v += ids.length; e += sub.length;
  }
  const out = new THREE.BufferGeometry(); for (const [name, f] of Object.entries(flat)) out.setAttribute(name, new THREE.BufferAttribute(f.arr, f.w, f.norm)); out.setIndex(new THREE.BufferAttribute(index, 1)); node.geometry = out;
}

function lineGeo(node) {
  const g = node.geometry, p = g.attributes.position, q = g.attributes._part, ix = g.index.array, n = ix.length / 2, A = new Int16Array(n * 8), Q = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const a = ix[2 * i], b = ix[2 * i + 1]; for (let c = 0; c < 3; c++) { A[i * 8 + c] = Math.round(p.getComponent(a, c) * 32767); A[i * 8 + 4 + c] = Math.round(p.getComponent(b, c) * 32767); } for (let c = 0; c < 4; c++) Q[i * 4 + c] = Math.max(q.getComponent(a, c), c === 3 ? q.getComponent(b, c) : 0); }
  const o = new THREE.InstancedBufferGeometry(), I = new THREE.InstancedInterleavedBuffer(A, 8); o.setAttribute('position', quad); o.setIndex(quadIx); o.setAttribute('iA', new THREE.InterleavedBufferAttribute(I, 3, 0, true)); o.setAttribute('iB', new THREE.InterleavedBufferAttribute(I, 3, 4, true)); o.setAttribute('iPart', new THREE.InstancedBufferAttribute(Q, 4)); o.instanceCount = n; return o;
}

/** One merged scene. parts[id] has: move {x, y, z}, show, fill, dim, hot, draw. Call sync() after changing any of them. */
export class Plate extends THREE.Group {
  constructor(pack, job, { px = 1.5, line = 1.2, fine = .75, only } = {}) {
    super(); const list = pack.meta.parts[job], slots = { solid: 0, hull: 1, line: 2, clear: 3, chull: 4 }, pick = only && new Set(only), node = t => { const n = pack.nodes[`${job}-${t}`]; if (!n || !pick) return n; const hit = list.filter(p => pick.has(p.id) && p.range?.[slots[t]]?.[1]); if (!hit.length) return null; const m = n.clone(), g = new THREE.BufferGeometry(); for (const k in n.geometry.attributes) g.setAttribute(k, n.geometry.attributes[k]); const at = hit.map(p => p.range[slots[t]]), ix = n.geometry.index.array, out = new ix.constructor(at.reduce((a, r) => a + r[1], 0)); let o = 0; for (const [a, c] of at) { out.set(ix.subarray(a, a + c), o); o += c; } g.setIndex(new THREE.BufferAttribute(out, 1)); m.geometry = g; return m; }, n = list.length; this.list = list; if (!pick) ['solid', 'hull', 'line'].forEach((t, k) => repeat(node(t), list, k));
    this.fade = 0; const move = new Float32Array(n * 4), look = new Float32Array(n * 4), u = { uMove: { value: move }, uLook: { value: look } }, defs = { PARTS: n }; this.parts = {}; list.forEach((p, i) => { this.parts[p.id] = { ...p, i, move: { x: 0, y: 0, z: 0 }, show: true, fill: p.drawn ? 0 : 1, dim: 0, hot: 0, draw: 1 }; });
    this.sync = () => { this.visible = this.fade < .995; for (const p of Object.values(this.parts)) { const k = p.i * 4; move[k] = p.move.x; move[k + 1] = p.move.y; move[k + 2] = p.move.z; const dim = 1 - (1 - p.dim) * (1 - this.fade); move[k + 3] = p.show && dim < .995 ? 1 : 0; look[k] = p.fill; look[k + 1] = dim; look[k + 2] = p.hot; look[k + 3] = p.draw; } }; this.sync();
    const put = (src, geo, m, order) => { const o = new THREE.Mesh(geo, m); o.position.copy(src.position); o.scale.copy(src.scale); o.renderOrder = order; o.frustumCulled = false; this.add(o); return o; }, hull = (x = {}) => mat({ side: THREE.BackSide, defines: { ...defs }, ...x }, HULL_V, HULL_F, { ...u, uPx: { value: px } });
    const s = node('solid'); if (s) { const B = !!s.geometry.attributes._bleed; put(s, s.geometry, mat({ defines: { ...defs, ...(B ? { BLEED: 1 } : {}) }, polygonOffset: true, polygonOffsetFactor: 1.2, polygonOffsetUnits: 1.5 }, SOLID_V, SOLID_F, u), 1); const live = !pick && pack.meta.living?.[job]; if (live) { const g = new THREE.BufferGeometry(); for (const k in s.geometry.attributes) g.setAttribute(k, s.geometry.attributes[k]); g.setIndex(s.geometry.index); g.setDrawRange(0, live); put(s, g, hull(), 2); } }
    if (node('hull')) put(node('hull'), node('hull').geometry, hull(), 2);
    if (node('line')) put(node('line'), lineGeo(node('line')), mat({ defines: { ...defs }, transparent: true, depthWrite: false, side: THREE.DoubleSide }, LINE_V, LINE_F, { ...u, uWide: { value: line }, uFine: { value: fine } }), 3);
    const c = node('clear'); if (c) { // glass: its outline is drawn only outside its own shape, with a stencil
      const st = { stencilWrite: true, stencilRef: 1 }, h = node('chull'); if (h) { put(h, h.geometry, hull({ side: THREE.DoubleSide, colorWrite: false, depthWrite: false, transparent: true, ...st, stencilZPass: THREE.ReplaceStencilOp }), 5).material.uniforms.uPx = { value: 0 }; put(h, h.geometry, hull({ transparent: true, depthWrite: false, ...st, stencilFunc: THREE.NotEqualStencilFunc }), 5.1); }
      for (const [side, o] of [[THREE.BackSide, 6], [THREE.FrontSide, 6.1]]) put(c, c.geometry, mat({ defines: { ...defs }, side, transparent: true, depthWrite: false }, CLEAR_V, CLEAR_F, u), o);
    }
  }
  dispose() { this.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); this.removeFromParent(); }
}

// ---------------------------------------------------------------- fish
const LEN = { clown: .056, tang: .112, chromis: .040, regal: .098, gramma: .046 }, TAU = Math.PI * 2;
// each loop: centre, half-widths, seconds per lap, and how many fish follow each other round it
const SHOAL = [
  ['chromis', [.080, 1.146, .030], [.165, .010, .075], 27, 9, .62, 15], ['tang', [-.045, 1.045, .128], [.255, .040, .038], 41, 1, 0], ['regal', [.03, 1.105, -.158], [.290, .030, .022], 47, 1, 0, 6], ['clown', [.268, .985, .062], [.040, .020, .022], 11, 2, 4.6], ['gramma', [.052, .858, .030], [.030, .012, .014], 15, 2, 6.8],
];
export class Shoal extends THREE.Group {
  constructor(pack) {
    super(); const list = pack.meta.parts.extras, solid = pack.nodes['extras-solid'], line = pack.nodes['extras-line'], lines = lineGeo(line); this.kinds = [];
    for (const [id, c, r, lap, n, gap, start = 0] of SHOAL) {
      const p = list.find(q => q.id === id), sw = new Float32Array(n * 3); for (let i = 0; i < n; i++) sw.set([i * 2.1 + start, id === 'chromis' ? 11 : id === 'tang' || id === 'regal' ? 5.2 : 8, LEN[id]], i * 3); const swim = new THREE.InstancedBufferAttribute(sw, 3), base = new THREE.BufferGeometry(); for (const k in solid.geometry.attributes) base.setAttribute(k, solid.geometry.attributes[k]); base.setIndex(solid.geometry.index); base.setDrawRange(...p.range[0]); base.setAttribute('iSwim', swim);
      const mk = (m, o) => { const x = new THREE.InstancedMesh(base, m, n); x.position.copy(solid.position); x.scale.copy(solid.scale); x.renderOrder = o; x.frustumCulled = false; this.add(x); return x; }, a = mk(mat({ defines: { FISH: 1, PARTS: 1 }, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.2, polygonOffsetUnits: 1.5 }, SOLID_V, SOLID_F), 1), b = mk(mat({ defines: { FISH: 1, PARTS: 1 }, side: THREE.BackSide }, HULL_V, HULL_F, { uPx: { value: 1.35 } }), 2); b.instanceMatrix = a.instanceMatrix;
      const [f, k] = p.range[2].map(v => v / 2), g = new THREE.InstancedBufferGeometry(), L = new Float32Array(k * n * 6), M = [0, 1, 2, 3].map(() => new Float32Array(k * n * 4)), S = new Float32Array(k * n * 3), Q = new Uint8Array(k * n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const q = i * k + j; for (let x = 0; x < 3; x++) { L[q * 6 + x] = lines.attributes.iA.getComponent(f + j, x); L[q * 6 + 3 + x] = lines.attributes.iB.getComponent(f + j, x); S[q * 3 + x] = sw[i * 3 + x]; } for (let x = 0; x < 4; x++) Q[q * 4 + x] = lines.attributes.iPart.getComponent(f + j, x); }
      const I = new THREE.InstancedInterleavedBuffer(L, 6); g.setAttribute('position', quad); g.setIndex(quadIx); g.setAttribute('iA', new THREE.InterleavedBufferAttribute(I, 3, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(I, 3, 3)); g.setAttribute('iPart', new THREE.InstancedBufferAttribute(Q, 4)); g.setAttribute('iSwim', new THREE.InstancedBufferAttribute(S, 3)); M.forEach((m, i) => g.setAttribute('m' + i, new THREE.InstancedBufferAttribute(m, 4).setUsage(THREE.DynamicDrawUsage))); g.instanceCount = k * n;
      const l = new THREE.Mesh(g, mat({ defines: { FISH: 1, PARTS: 1 }, transparent: true, depthWrite: false, side: THREE.DoubleSide }, LINE_V, LINE_F, { uWide: { value: 1 }, uFine: { value: .7 } })); l.position.copy(line.position); l.scale.copy(line.scale); l.renderOrder = 3; l.frustumCulled = false; this.add(l); this.kinds.push({ id, c, r, lap, n, gap, start, a, M, k, g });
    }
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.one = new THREE.Vector3(1, 1, 1); this.v = new THREE.Vector3(); this.swim(0);
  }
  swim(t) {
    for (const s of this.kinds) {
      const at = (i, t) => { const k = (t + s.start - i * s.gap) / s.lap * TAU, j = i * 2.399, sc = s.id === 'chromis' ? 1 : .25; return [s.c[0] + Math.cos(k) * s.r[0] + Math.sin(j) * .026 * sc, s.c[1] + Math.sin(k * 2 + j) * s.r[1] + Math.cos(j * 1.7) * (s.id === 'chromis' ? .016 : .024) * sc, s.c[2] + Math.sin(k) * s.r[2] + Math.cos(j * 2.3) * .024 * sc]; };
      for (let i = 0; i < s.n; i++) { const p = at(i, t), d = at(i, t + .25), x = d[0] - p[0], y = d[1] - p[1], z = d[2] - p[2]; this.e.set(0, Math.atan2(-z, x), Math.max(-.35, Math.min(.35, Math.atan2(y, Math.hypot(x, z)) * .7))); this.m.compose(this.v.set(...p), this.q.setFromEuler(this.e), this.one); s.a.setMatrixAt(i, this.m); const E = this.m.elements; for (let j = 0; j < s.k; j++) for (let c = 0; c < 4; c++) s.M[c].set([E[c * 4], E[c * 4 + 1], E[c * 4 + 2], E[c * 4 + 3]], (i * s.k + j) * 4); }
      s.a.instanceMatrix.needsUpdate = true; for (let c = 0; c < 4; c++) s.g.attributes['m' + c].needsUpdate = true;
    }
  }
}

// ---------------------------------------------------------------- water, light, and the page behind it all
/** Fills the sheet: paper below the waterline, night above it. Draw this instead of clearing. */
export function ground() { const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), m = new THREE.Mesh(g, mat({ depthTest: false, depthWrite: false }, 'void main(){ gl_Position = vec4(position.xy, 1., 1.); }', HEAD + NIGHT + 'void main(){ gl_FragColor = vec4(mix(uPaper, uNightBg, nightHere()), 1.); }')); m.renderOrder = -10; m.frustumCulled = false; return m; }

const LAMP = 1.42;
export function water() {
  const group = new THREE.Group(), V = 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }', h = TANK.y1 - TANK.y0;
const RAY = /* glsl */`float rays(vec3 w){ float d = ${LAMP.toFixed(2)} - w.y, u = w.x/d + w.z*.4; return .5 + .22*sin(u*17. + uTime*.13) * sin(u*7.3 - uTime*.09 + 1.) + .18*sin(u*41. - uTime*.21 + 2.)*sin(u*23. + uTime*.17) + .10*sin(u*83. + uTime*.3); }`;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(TANK.x * 2, h), mat({ transparent: true, depthWrite: false }, V, HEAD + PATTERNS + RAY + /* glsl */`varying vec3 vW;
    void main(){ float night = nightHere(), y = (vW.y - ${TANK.y0})/${h.toFixed(3)}, r = rays(vW), side = 1. - smoothstep(.15, .50, abs(vW.x)); float f = smoothstep(uFlood - .012, uFlood + .012, vW.y + .010*sin(vW.x*23. + uTime*1.3));
      vec3 day = mix(vec3(.735,.865,.900), vec3(.880,.945,.955), smoothstep(0., 1., y)) + (r - .5)*.10*y; vec3 deep = vec3(.010,.042,.150), glow = vec3(.050,.215,.700); vec3 ngt = mix(deep, glow, pow(clamp(y, 0., 1.), 1.5)*(.35 + .65*side)*(.55 + .75*r)); gl_FragColor = vec4(mix(day, ngt, night), mix(f, 1., night)*clamp(inked(vW, .5), 0., 1.)); }`)); wall.position.set(0, TANK.y0 + h / 2, -TANK.z); wall.renderOrder = -5; group.add(wall);
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(TANK.x * 2, h), mat({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }, V, HEAD + PATTERNS + RAY + /* glsl */`varying vec3 vW;
    void main(){ float night = nightHere(), y = (vW.y - ${TANK.y0})/${h.toFixed(3)}, r = smoothstep(.50, .92, rays(vW)), edge = (1. - smoothstep(.30, .43, abs(vW.x))); gl_FragColor = vec4(mix(vec3(1.), vec3(.16,.42,1.), night), r*pow(clamp(y, 0., 1.), 1.3)*edge*mix(.16, .50, night)*smoothstep(uFlood - .1, uFlood + .1, vW.y)*clamp(inked(vW, .5), 0., 1.)); }`));
  beam.position.set(0, TANK.y0 + h / 2, .10); beam.renderOrder = 4; group.add(beam);
  // the lamp's light on its way down to the water, once it is blue
  const cone = new THREE.Mesh(new THREE.PlaneGeometry(1, LAMP - TANK.y1), mat({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }, V, HEAD + NIGHT + /* glsl */`varying vec3 vW; void main(){ float t = (${LAMP.toFixed(2)} - vW.y)/${(LAMP - TANK.y1).toFixed(3)}, half_ = mix(.150, .400, t), x = abs(vW.x)/half_; gl_FragColor = vec4(vec3(.16,.42,1.), (1. - smoothstep(.55, 1., x))*mix(.42, .16, t)*nightHere()*uLamp); }`)); cone.position.set(0, (LAMP + TANK.y1) / 2, 0); cone.renderOrder = 4; group.add(cone);
  // drifting specks
  const n = 170, P = new Float32Array(n * 3); for (let i = 0; i < n; i++) P.set([(Math.random() * 2 - 1) * TANK.x * .96, Math.random(), (Math.random() * 2 - 1) * TANK.z * .92], i * 3);
  const motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(P, 3)), mat({ transparent: true, depthWrite: false }, HEAD + /* glsl */`varying float vA; void main(){ float k = fract(position.y - uTime*.006*(1. + fract(position.x*91.))), s = fract(position.x*517.3); vec3 w = vec3(position.x + .012*sin(uTime*.23 + s*40.), mix(${TANK.y0 + .045}, ${TANK.y1 - .01}, k), position.z + .010*cos(uTime*.19 + s*70.)); vec4 mv = viewMatrix*vec4(w, 1.); vA = (.25 + .75*s)*smoothstep(0., .1, k)*(1. - smoothstep(.9, 1., k))*(.6 + .4*sin(uTime*1.1 + s*30.)); gl_PointSize = clamp(uFocal/-mv.z*.0011*(.6 + s), 1.2*uDpr, 5.*uDpr); gl_Position = projectionMatrix*mv; }`,
    HEAD + NIGHT + 'varying float vA; void main(){ float d = length(gl_PointCoord - .5), n = nightHere(); gl_FragColor = vec4(mix(vec3(1.), vec3(.62,.86,1.), n), (1. - smoothstep(.1, .5, d))*vA*mix(.55, .75, n)*step(uFlood, -1.)*step(8., uSketch)); }')); motes.frustumCulled = false; motes.renderOrder = 4.5; group.add(motes); return group;
}

/** The dancing net of light on the sand, drawn once into a small tile that repeats without a seam. */
export function caustics(r) {
  const t = new THREE.WebGLRenderTarget(256, 256, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), sc = new THREE.Scene(), m = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), new THREE.ShaderMaterial({ depthTest: false, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy*.5 + .5; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 vP; float caustic(vec2 p, float t){ p = mod(p, 6.2832) - 250.; vec2 i = p; float c = 1.; for (int n = 0; n < 4; n++) { float s = t*(1. - 3.5/float(n + 1)); i = p + vec2(cos(s - i.x) + sin(s + i.y), sin(s - i.y) + cos(s + i.x)); c += 1./length(vec2(p.x/(sin(i.x + s)/.005), p.y/(cos(i.y + s)/.005))); } c = 1.17 - pow(c*.25, 1.4); return pow(abs(c), 8.); } void main(){ gl_FragColor = vec4(vec3(clamp(caustic(vP*6.2832, 3.), 0., 1.)), 1.); }` })); m.frustumCulled = false; sc.add(m); r.setRenderTarget(t); r.render(sc, new THREE.Camera()); r.setRenderTarget(null); m.geometry.dispose(); m.material.dispose(); env.uCaustic.value = t.texture; return t;
}

/** Soft light around each coral, seen only at night. Cheaper than blurring the whole picture. */
export function halos(list) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex(quadIx); g.setAttribute('iAt', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(l => l.slice(0, 4))), 4)); g.setAttribute('iHue', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(l => l.slice(4, 7))), 3)); g.instanceCount = list.length;
  const m = new THREE.Mesh(g, mat({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }, HEAD + 'attribute vec4 iAt; attribute vec3 iHue; varying vec2 vP; varying vec3 vC; void main(){ vP = position.xy; vC = iHue; vec4 mv = viewMatrix*vec4(iAt.xyz, 1.); mv.xy += position.xy*(iAt.w*2.3 + .028); mv.z += .03; gl_Position = projectionMatrix*mv; }',
    HEAD + NIGHT + 'varying vec2 vP; varying vec3 vC; void main(){ float d = 1. - min(1., length(vP)); gl_FragColor = vec4(vC, d*d*d*.42*nightHere()*(uSketch > 8. ? 1. : 0.)); }')); m.frustumCulled = false; m.renderOrder = 4.2; return m;
}

/** Points the camera. Target t (metres) lands on the screen at (cx, cy), at s pixels per metre, seen from `turn` and `tilt` degrees at distance D. */
export function aim(cam, { t, turn, tilt, D, s, cx, cy }, W, H) {
  const a = turn * Math.PI / 180, b = tilt * Math.PI / 180; cam.position.set(t[0] + Math.sin(a) * Math.cos(b) * D, t[1] + Math.sin(b) * D, t[2] + Math.cos(a) * Math.cos(b) * D); cam.up.set(0, 1, 0); cam.lookAt(t[0], t[1], t[2]);
  cam.fov = 2 * Math.atan(H / (2 * s * D)) * 180 / Math.PI; cam.aspect = W / H; cam.near = D * .15; cam.far = D * 2 + 6; cam.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); env.uFocal.value = s * D * env.uDpr.value;
}
export function renderer(canvas, W, H, dpr) { const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, stencil: true, powerPreference: 'high-performance' }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClearColor = false; size(r, W, H, dpr); return r; }
export function size(r, W, H, dpr) { r.setPixelRatio(dpr); r.setSize(W, H, false); env.uDpr.value = dpr; env.uRes.value.set(W * dpr, H * dpr); }
/** 0 is all paper; y pixels from the top of the picture is where night ends. */
export const waterline = (y, H) => { env.uSplit.value = y <= 0 ? 1e9 : (H - y) * env.uDpr.value; };
const _p = new THREE.Vector3();
/** Where a point (metres) falls on the picture, in pixels. */
export function spot(cam, x, y, z, W, H) { _p.set(x, y, z).project(cam); return [(_p.x + 1) / 2 * W, (1 - _p.y) / 2 * H]; }
/** Hang an object in front of the camera so its origin sits at (x, y) on the picture, at s pixels per metre, whatever the camera is doing. */
export function hang(obj, cam, pose, x, y, s, roll = 0, tilt = 0) { const e = cam.matrixWorld.elements, a = (x - pose.cx) / pose.s, b = (pose.cy - y) / pose.s; obj.position.set(pose.t[0] + e[0] * a + e[4] * b, pose.t[1] + e[1] * a + e[5] * b, pose.t[2] + e[2] * a + e[6] * b); obj.quaternion.copy(cam.quaternion).multiply(_q.setFromEuler(_e.set(tilt, 0, roll, 'ZXY'))); obj.scale.setScalar(s / pose.s); }
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
