// The drawing style. Every model has three finishes and slides between them:
//   drawn   ink lines on paper, hidden lines removed          (fill = 0)
//   moulded the real colours, shaded like a printed plate      (fill = 1)
//   actinic the same model under blue reef lighting            (night = 1)
// Shading is cool-to-warm (Gooch), the method made for technical illustration. No textures, no environment map.
import * as THREE from 'three';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// All mixing happens in sRGB, the way a printer or a designer mixes, so tokens land on screen exactly as written.
const C = h => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace);
export const TOKENS = {
  paper: '#EDF1EF', paperDeep: '#DDE5E4', ink: '#10233F', inkSoft: '#5B6F86', coral: '#FF5B35',
  night: '#061B3F', nightDeep: '#03102A', glowLine: '#8FC4FF', nightCoral: '#FF7A52',
};
// how strongly each plastic answers to blue light: [colour it glows, strength]
const FLUOR = {
  'rotor-yellow': ['#E9FF3A', .95], 'rotor-green': ['#38FF9C', 1], 'rotor-blue': ['#5C7BFF', .8], 'lid-orange': ['#FFB02E', 1], 'silicone-red': ['#FF2F55', .95],
  'hose-green': ['#A6FF4D', .9], 'barb-blue': ['#39C8FF', .85], 'key-yellow': ['#FFE14A', .8], 'key-green': ['#3DFFA0', .8], 'pump-white': ['#5E8FE8', .5], 'tube-blue': ['#2FA0FF', .95], 'tube-lime': ['#B4FF4D', .95], 'dose': ['#2F7BFF', .5], 'red-devil': ['#FF3355', .75], 'uv-glow': ['#B79CFF', 1.3], 'panel-cyan': ['#35E0FF', .7], 'button-blue': ['#2F55FF', .85],
  'foam-blue': ['#1E7BFF', .6], 'silicone': ['#8FB4FF', .5], 'print-white': ['#DCEBFF', .8], 'ceramic': ['#A9C8FF', .6], 'abs-white': ['#2C5FC4', .5], 'floss-white': ['#5E8FE8', .55], 'lcd': ['#4DE3FF', .8], 'lamp-glass': ['#A98BFF', 1.2],
  // corals and fish: this is what the switch is for
  'acro-blue': ['#3F6BFF', .95], 'acro-blue-tip': ['#7DF3FF', 1], 'acro-green': ['#1FD98A', .95], 'acro-green-tip': ['#D8FF5C', 1], 'acro-plum': ['#8B3DFF', .95], 'acro-plum-tip': ['#FF8DF0', 1],
  'monti': ['#FF2F6E', .95], 'monti-rim': ['#FFB3D0', 1], 'monti-green': ['#2BE08A', .95], 'monti-green-rim': ['#D6FF7A', 1], 'brain': ['#39E86B', .95], 'brain-valley': ['#14A88E', .9],
  'zoa-rim': ['#FFD63D', 1], 'zoa-disc': ['#FF3D8B', 1], 'zoa-eye': ['#4DFFD2', 1], 'torch': ['#2FC46A', .9], 'torch-tip': ['#EBFF5E', 1], 'torch-stem': ['#3A5A6B', .5], 'anemone': ['#7A5BD0', .75], 'anemone-tip': ['#FF86C8', 1],
  'fan': ['#9A4DFF', .9], 'shroom': ['#2F6BFF', .95], 'shroom-rim': ['#5FF0FF', 1], 'brain-red': ['#FF3D6E', .95], 'halide': ['#8FB8FF', 1.2], 'reflector': ['#5F8FE8', .6], 'clam-shell': ['#5A7FC0', .5], 'clam-mantle': ['#1FA8FF', 1], 'clam-spot': ['#A6FFF6', 1], 'clown': ['#FF9A2E', .85], 'fish-white': ['#BBD6FF', .8], 'tang': ['#FFE63D', .9], 'chromis': ['#4DE0FF', .85],
  'leather': ['#5FBF72', .75], 'leather-polyp': ['#D8FF8A', .9], 'bubble': ['#8CFFD0', .8], 'bubble-base': ['#2F8F78', .7], 'nest': ['#FF4FA0', .95], 'nest-tip': ['#FFC4E4', 1], 'gorgon': ['#C81E6E', .85], 'torch-gold': ['#C79A1E', .85], 'torch-gold-tip': ['#FFF27A', 1],
  'chalice': ['#6A35E0', .9], 'chalice-eye': ['#FFF04D', 1], 'chalice-rim': ['#B78CFF', 1], 'regal': ['#2F6BFF', .85], 'regal-dark': ['#0B1440', .6], 'gramma': ['#A34DFF', .85],
  'rock': ['#1B2F63', .55], 'rock-pink': ['#5A2F8F', .6], 'sand': ['#2A4A8C', .5],
};

const PALE = C('#8FA0AE'), _c = new THREE.Color();
export const shared = {
  uSplit: { value: 1e9 },
  uNight: { value: 0 }, uPaper: { value: C(TOKENS.paper) }, uInk: { value: C(TOKENS.ink) }, uNightBg: { value: C(TOKENS.night) }, uGlowLine: { value: C(TOKENS.glowLine) },
  uKey: { value: new THREE.Vector3(-.45, .72, .62).normalize() }, uRes: { value: new THREE.Vector2(1, 1) }, uDpr: { value: 1 },
};

const VERT = /* glsl */`
  varying vec3 vN; varying vec3 vV; varying vec3 vW; varying float vAo;
  #ifdef USE_COLOR
  #endif
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = -mv.xyz;
    vW = (modelMatrix * vec4(position, 1.)).xyz;
    #ifdef HAS_AO
      vAo = color.r;
    #else
      vAo = 1.;
    #endif
    gl_Position = projectionMatrix * mv;
  }`;

const COMMON = /* glsl */`
  uniform float uNight, uFill, uDim, uHot, uDpr, uSplit; uniform vec3 uPaper, uInk, uNightBg, uGlowLine, uKey, uBase, uFluor, uHotColor; uniform float uFluorAmt, uGloss, uMetal;
  varying vec3 vN; varying vec3 vV; varying vec3 vW; varying float vAo;
  float nightHere(){ return max(uNight, step(uSplit, gl_FragCoord.y)); }
  float hatch(vec2 p, float gap, float w){ float d = abs(fract((p.x+p.y)/gap)-.5)*gap; return 1.-smoothstep(w-.6, w+.6, d); }
`;

const FRAG_SOLID = COMMON + /* glsl */`
  void main() {
    float night = nightHere();
    vec3 N = normalize(vN), V = normalize(vV); if (!gl_FrontFacing) N = -N;
    float ndl = dot(N, uKey), w = ndl*.5+.5, nv = max(dot(N,V),0.), fres = pow(1.-nv, 3.);
    float lum = dot(uBase, vec3(.30,.59,.11));
    float t = smoothstep(.10, .90, w);
    // moulded: shade leans to ink blue, light leans to paper. Dark plastics get a wider lift so their form survives.
    vec3 cool = mix(uBase*mix(.66,.60,lum), mix(uInk, uBase, .45), mix(.55,.34,lum));
    vec3 warm = uBase + (uPaper-uBase)*mix(.15,.06,lum);
    vec3 lit = mix(cool, warm, t);
    lit = mix(lit, mix(uInk*.8, uBase*.45, .5), (1.-vAo)*.72);
    vec3 H = normalize(uKey+V); float nh = max(dot(N,H),0.);
    float spec = smoothstep(.25,.9, pow(nh, mix(14., 220., uGloss)))*mix(.07,.55,uGloss);
    lit += spec*(1.-lit);
    float band = smoothstep(.58,.63, w)*(1.-smoothstep(.80,.85, w)); lit = mix(lit, vec3(1.), uMetal*band*.45); // drawn-metal streak
    lit = mix(lit, uPaper, fres*mix(.10,.26,uGloss)*(1.-lum*.6));
    // drawn: paper with the faintest wash so form still reads
    vec3 wash = mix(uPaper, uInk, .045*(1.-t) + .10*(1.-vAo));
    vec3 day = mix(wash, lit, uFill);
    // actinic
    vec3 nb = mix(uNightBg*.80, uNightBg*1.45 + vec3(.012,.035,.10), t);
    vec3 body = mix(nb, nb + uBase*vec3(.03,.07,.20)*(.25+.9*t), uFill);
    vec3 glow = uFluor*(.30+.70*t); float ga = clamp(uFluorAmt,0.,1.)*uFill;
    vec3 ngt = mix(body, glow, ga*.92); ngt *= mix(.55,1.,vAo); ngt += fres*vec3(.04,.12,.30)*(1.-ga) + spec*vec3(.25,.42,.75)*uFill;
    vec3 col = mix(day, ngt, night), bg = mix(uPaper, uNightBg, night);
    col = mix(col, uHotColor*(.74+.34*t) + spec*.4, uHot*.86);
    gl_FragColor = vec4(mix(col, bg, uDim), 1.);
  }`;

const FRAG_CLEAR = COMMON + /* glsl */`
  uniform float uAlpha;
  void main() {
    float night = nightHere();
    vec3 N = normalize(vN), V = normalize(vV); bool front = dot(N,V) > 0.; if (!front) N = -N;   // three.js draws the two sides in separate passes, so gl_FrontFacing cannot be trusted here
    float nv = max(dot(N,V),0.), e = 1.-nv;
    // glass is drawn, not simulated: a breath of tint, an inked rim, and two reflections down the lit side
    float rim = smoothstep(.62,.95, e), nx = dot(N, normalize(vec3(uKey.x, .12, 0.)));
    float streak = front ? smoothstep(.50,.54,nx)*(1.-smoothstep(.70,.74,nx)) + .7*smoothstep(.80,.82,nx)*(1.-smoothstep(.86,.88,nx)) : 0.;
    vec3 tint = mix(uBase, uPaper, .30), day = mix(tint, mix(uInk, uBase, .35), rim); float aDay = mix(uAlpha*mix(.30,.62,uFill)*(front?1.:.6), .50, rim);
    day = mix(day, vec3(1.), streak*.9); aDay = max(aDay, streak*.62*uFill);
    float lit = clamp(uFluorAmt, 0., 1.);
    vec3 ngt = mix(mix(uNightBg*2.1, uFluor*1.02, lit), uGlowLine, rim*.7*(1.-lit*.5)); float aN = mix(uAlpha*.55 + lit*.62, .62, rim);
    ngt = mix(ngt, uGlowLine*1.08, streak*.8); aN = max(aN, streak*.45);
    vec3 col = mix(day, ngt, night); float a = mix(aDay, aN, night);
    col = mix(col, uHotColor, uHot*.75); a = mix(a, max(a,.42), uHot);
    gl_FragColor = vec4(col, a*(1.-uDim*.85));
  }`;

const HULL_VERT = /* glsl */`
  uniform float uPx, uDpr; uniform vec2 uRes;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.); vec4 clip = projectionMatrix * mv; vec4 back = projectionMatrix * vec4(mv.xyz*1.003, 1.);
    vec3 n = normalize(normalMatrix * normal); vec2 d = (projectionMatrix * vec4(n, 0.)).xy; d.x *= uRes.x/uRes.y; float L = length(d);
    d = L > 1e-5 ? d/L : vec2(0.); d.x *= uRes.y/uRes.x;
    clip.xy += d * uPx * uDpr * 2. / uRes.y * clip.w; clip.z = back.z/back.w*clip.w; gl_Position = clip;   // sit just behind the part so slivers never show through
  }`;
const HULL_FRAG = /* glsl */`
  uniform float uNight, uDim, uHot, uSplit; uniform vec3 uPaper, uInk, uNightBg, uGlowLine, uHotColor;
  void main(){ float night = max(uNight, step(uSplit, gl_FragCoord.y)); vec3 c = mix(uInk, uGlowLine, night); c = mix(c, uHotColor, uHot); c = mix(c, mix(uPaper,uNightBg,night), uDim*.72); gl_FragColor = vec4(c, 1.); }`;

// Glass gets its outline too, but only outside its own shape: a stencil stops the line showing through the body.
let glassId = 0;
function glassOutline(mesh, u, px, order) {
  const id = (glassId = glassId % 250 + 1), g = weld(mesh.geometry), st = { stencilWrite: true, stencilRef: id };
  const mask = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide, transparent: true, ...st, stencilZPass: THREE.ReplaceStencilOp }));
  const hull = new THREE.Mesh(g, Object.assign(hullMaterial(u, px), { transparent: true, depthWrite: false, ...st, stencilFunc: THREE.NotEqualStencilFunc }));
  mask.renderOrder = order; hull.renderOrder = order + .001; mesh.renderOrder = order + .002;
  for (const m of [mask, hull]) { m.raycast = () => {}; m.userData.hull = true; m.position.copy(mesh.position); m.quaternion.copy(mesh.quaternion); m.scale.copy(mesh.scale); }
  return [mask, hull];
}
const hullMaterial = (u, px) => new THREE.ShaderMaterial({ uniforms: { ...shared, ...u, uPx: { value: px } }, vertexShader: HULL_VERT, fragmentShader: HULL_FRAG, side: THREE.BackSide });

// The outline needs one smooth normal per point. Packed files bring this ready made (see tools/pack.mjs); raw ones are welded here.
function weld(geo) {
  const g = mergeVertices(new THREE.BufferGeometry().setAttribute('position', geo.attributes.position.clone()).setIndex(geo.index ? geo.index.clone() : null), 1e-3); g.computeVertexNormals(); return g;
}

/** Turns one exported part (a mesh or group plus its line children) into an inked part. Returns its controls. */
export function inkPart(node, { px = 1.55, line = 1.25, fine = .75 } = {}) {
  // fine lines fade out before they clog: detail runs 1 (close) to 0 (far)
  let detail = 1;
  const u = { uFill: { value: 1 }, uDim: { value: 0 }, uHot: { value: 0 }, uHotColor: { value: C(TOKENS.coral) } };
  const solids = [], lines = []; let clear = 0;
  const hulls = []; node.traverse(o => { if (o.isMesh && (o.material.name || '') === 'hull') hulls.push(o); });
  const packed = hulls.length > 0;
  for (const h of hulls) { h.material = hullMaterial(u, px); h.raycast = () => {}; h.userData.hull = true; }
  node.traverse(o => { if (o.userData.hull) return; if (o.isMesh) solids.push(o); else if (o.isLineSegments || o.isLine) lines.push(o); });
  for (const m of solids) {
    const src = m.material, name = (src.name || '').replace(/\.\d+$/, ''), kind = src.userData.kind || 'solid', isClear = kind === 'clear';
    const f = FLUOR[name] || ['#000000', 0], base = src.color.clone().convertLinearToSRGB();
    const mat = new THREE.ShaderMaterial({
      uniforms: { ...shared, ...u, uBase: { value: base }, uFluor: { value: C(f[0]) }, uFluorAmt: { value: f[1] }, uGloss: { value: 1 - Math.min(1, src.roughness ?? .5) }, uMetal: { value: src.metalness ?? 0 }, uAlpha: { value: src.opacity ?? 1 } },
      vertexShader: VERT, fragmentShader: isClear ? FRAG_CLEAR : FRAG_SOLID, transparent: isClear, depthWrite: !isClear, side: isClear ? THREE.DoubleSide : THREE.FrontSide,
      polygonOffset: true, polygonOffsetFactor: 1.2, polygonOffsetUnits: 1.5, defines: m.geometry.attributes.color ? { HAS_AO: 1 } : {}, vertexColors: !!m.geometry.attributes.color,
    });
    if (isClear) {
      mat.forceSinglePass = false; clear++; const extra = glassOutline(m, u, px * .8, 5 + glassId * .01);
      for (const x of extra) { if (m === node) { x.position.set(0, 0, 0); x.quaternion.identity(); x.scale.set(1, 1, 1); node.add(x); } else m.parent.add(x); }
    }
    m.material = mat; m.userData.matName = name;
    if (!isClear && !packed) {   // silhouette
      const g = m.userData.hullGeometry || weld(m.geometry);
      const h = new THREE.Mesh(g, hullMaterial(u, px));
      h.raycast = () => {}; h.userData.hull = true; h.position.copy(m.position); h.quaternion.copy(m.quaternion); h.scale.copy(m.scale); (m === node ? node : m.parent).add(h);
      if (m === node) { h.position.set(0, 0, 0); h.quaternion.identity(); h.scale.set(1, 1, 1); }
    }
  }
  const isClearPart = clear > 0 && clear === solids.length; const inks = [];
  for (const l of lines) {
    const p = l.geometry.attributes.position, ix = l.geometry.index, N = ix ? ix.count : p.count, a = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const k = ix ? ix.getX(i) : i; a[3 * i] = p.getX(k); a[3 * i + 1] = p.getY(k); a[3 * i + 2] = p.getZ(k); }
    const g = new LineSegmentsGeometry().setPositions(a), isFine = /^fine/.test(l.userData.ink || ''), onDark = /-dark$/.test(l.userData.ink || '');
    const mat = new LineMaterial({ linewidth: isFine ? fine : line, transparent: true, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -2 });
    mat.userData.night = { value: new THREE.Color() };
    mat.onBeforeCompile = sh => {
      sh.uniforms.uSplit = shared.uSplit; sh.uniforms.uNightInk = mat.userData.night;
      sh.fragmentShader = 'uniform float uSplit; uniform vec3 uNightInk;\n' + sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, alpha );', 'vec4 diffuseColor = vec4( mix( diffuse, uNightInk, step( uSplit, gl_FragCoord.y ) ), alpha );');
    };
    const s = new LineSegments2(g, mat); s.raycast = () => {}; s.renderOrder = 4; s.userData.fine = isFine; s.userData.dark = onDark; l.parent.add(s); s.position.copy(l.position); s.quaternion.copy(l.quaternion); s.scale.copy(l.scale); l.removeFromParent(); inks.push(s);
  }
  const ctl = {
    node, u, inks, isClear: isClearPart,
    set fill(v) { u.uFill.value = v; ctl.sync(); }, get fill() { return u.uFill.value; },
    set dim(v) { u.uDim.value = v; ctl.sync(); }, get dim() { return u.uDim.value; },
    set hot(v) { u.uHot.value = v; ctl.sync(); }, get hot() { return u.uHot.value; },
    /** Free the graphics memory this part holds. Call it when a page with a model goes away. */
    dispose() { node.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) m.dispose(); }); node.removeFromParent(); },
    set detail(v) { v = Math.round(v*20)/20; if (v === detail) return; detail = v; for (const s of inks) if (s.userData.fine) s.visible = v > .02; ctl.sync(); },
    // dark plastics get pale "knocked out" lines, the way a print shop would do it
    sync() {
      const fill = u.uFill.value, tone = (night, fine, dark) => shared.uInk.value.clone().lerp(PALE, dark ? fill : 0).lerp(_c.copy(shared.uGlowLine.value).multiplyScalar(dark ? .7 : .85), night)
        .lerp(u.uHotColor.value, u.uHot.value * (dark || fine ? .8 : .35)).lerp(night > .5 ? shared.uNightBg.value : shared.uPaper.value, u.uDim.value * .8);
      for (const s of inks) {
        const { fine, dark } = s.userData; s.material.color.copy(tone(shared.uNight.value, fine, dark)); s.material.userData.night.value.copy(tone(1, fine, dark));
        s.material.opacity = (fine ? .72 * detail : 1) * (dark && fill > .5 ? .30 + .5 * detail : 1); s.material.resolution.copy(shared.uRes.value);
      }
    },
  };
  ctl.sync(); return ctl;
}

export function setTheme(night) { shared.uNight.value = night; }
/** The refractometer line: 0 = all paper, 1 = all blue light, in between = blue down to that fraction of the screen. */
export function setWaterline(t) { shared.uSplit.value = t <= 0 ? 1e9 : (1 - t) * shared.uRes.value.y; }
export function setResolution(w, h, dpr) { shared.uRes.value.set(w * dpr, h * dpr); shared.uDpr.value = dpr; }
