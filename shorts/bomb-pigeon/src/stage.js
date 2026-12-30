// Shared stage: renderer, lights, camera moves, paint helpers and the per-frame loop. Each film adds its own sets, shots and acting.
import * as THREE from 'three';
import { Flat, canvasTex, rng, clamp, lerp, smooth, ramp, pop } from './art.js';
import { drawStick, jelly, INK } from './stick.js';
import { makePost } from './post.js';
import { surface, plain, fbm } from './surface.js';
export const FPS = 30, V = (a) => new THREE.Vector3(...a), H = Math.PI / 2;
// key = the one clear light, fill = sky colour in the shade, rim / shade = the bright edge and the dark side of the flat characters
const BASE = { env: 0.75, ground: '#a07a5c', shade: '#b4a8dc', rk: 1, glow: 0.35, cut: 1.25, star: 0, white: 0.62, tint: '#fffaf2', lift: [0.03, 0.012, 0.07], sc: '#fff0c0', cloud: '#ffffff' };
const MOODS = {
  day: { key: '#fff0cf', ki: 4.4, fill: '#b4ccff', fi: 1.35, top: '#3f86dc', bot: '#d8ecf4', dir: [-6, 7, 5.5], rim: '#fff2c8' },
  hot: { key: '#ffe2a4', ki: 4.9, fill: '#c4bcec', fi: 1.25, top: '#4f9cdc', bot: '#ffe4b0', dir: [-6, 7.5, 5], rim: '#ffeab0', shade: '#c0a4cc' },
  gold: { key: '#ffb768', ki: 5.4, fill: '#a99cf0', ground: '#a8604c', fi: 1.2, top: '#5f78d0', bot: '#ffc98c', dir: [-7, 3.9, 5], sc: '#ffba62', tint: '#fff8ee', lift: [0.045, 0.012, 0.09], rim: '#ffd894', shade: '#b39ad8', rk: 1.25, glow: 0.5, cut: 1.1, cloud: '#ffe4cc' },
  dusk: { key: '#ff9a62', ki: 5.0, fill: '#a08cec', ground: '#7a4a58', fi: 1.25, top: '#43309a', bot: '#ff9a80', dir: [-7, 3.2, 4.5], sc: '#ff9a5a', tint: '#fff8f4', lift: [0.045, 0.01, 0.1], rim: '#ffc08a', shade: '#a488d4', rk: 1.3, glow: 0.55, cut: 1.05, cloud: '#ffb8a8' },
  morn: { key: '#ffe6bc', ki: 4.5, fill: '#a8c4ff', fi: 1.35, top: '#6cb2e4', bot: '#fff0d2', dir: [7, 5.4, 5.5], rim: '#fff0c0' },
  night: { env: 0.8, key: '#a4b8ff', ki: 2.1, fill: '#6a70d8', ground: '#383468', fi: 1.05, top: '#0a0d33', bot: '#3c3f94', dir: [6, 7, 5], sun: [7, 5, -9], sc: '#c8d4ff', star: 1.1, tint: '#f8f8ff', lift: [0.012, 0.012, 0.07], rim: '#d0dcff', shade: '#8c88d4', glow: 0.7, cut: 0.95, cloud: '#4a4c94' },
  lamp2: { env: 0.8, key: '#8fa4ff', ki: 1.15, fill: '#7a74d8', ground: '#4a3454', fi: 1.0, top: '#0a0d33', bot: '#3c3a90', dir: [6, 7, 3], sun: [7, 5, -9], sc: '#c8d4ff', star: 1.1, tint: '#fffaf4', lift: [0.012, 0.012, 0.07], rim: '#ffc878', shade: '#9a84cc', rk: 1.25, glow: 0.7, cut: 0.95, cloud: '#44468c' },
  sand: { key: '#ffe6b4', ki: 4.8, fill: '#bcc0f4', fi: 1.25, top: '#4a98dc', bot: '#ffe8c0', dir: [-6, 6.6, 5.5], rim: '#ffecb8', shade: '#c0a4cc' },
};
for (const n in MOODS) { const m = (MOODS[n] = { ...BASE, ...MOODS[n] }); for (const k of ['key', 'fill', 'ground', 'top', 'bot', 'tint', 'rim', 'shade', 'sc', 'cloud']) m[k] = new THREE.Color(m[k]); m.dir = V(m.dir).normalize(); m.sun = m.sun ? V(m.sun).normalize() : m.dir; m.lift = new THREE.Color(...m.lift); }
// Like the references: a quick move, then an almost still hold with a slow drift.
const ease = (u, T, lr, trav) => {
  const size = Math.max(lr, trav * 0.5); if (size < 0.14) return u;                 // already just a drift
  const move = Math.min(0.92 * T, 0.36 + 0.32 * size), rest = T - move, a = lr > 0 && T > 0.7 ? rest * 0.3 : 0, e = Math.min(0.12, 0.045 * rest / size), t = u * T, pre = rest > 0 ? e * a / rest : 0;
  if (t < a) return pre * t / a; if (t > a + move) return 1 - (e - pre) * (T - t) / Math.max(1e-3, rest - a);
  const x = (t - a) / move; return pre + (1 - e) * x * x * x * (x * (6 * x - 15) + 10); };
export function cameraAt(s, t) {
  const K = s.k; let i = 0; while (i + 2 < K.length && t >= K[i + 1][0]) i++;
  const [t0, p0, l0, r0 = 0] = K[i], [t1, p1, l1, r1 = 0] = K[i + 1], T = Math.max(0.01, t1 - t0);
  const a = V(p0).sub(V(l0)), b = V(p1).sub(V(l1)), da = a.length(), db = b.length(), ratio = Math.abs(Math.log(db / da)), u = ease(clamp((t - t0) / T), T, ratio, V(l0).distanceTo(V(l1)) / Math.min(da, db) + a.angleTo(b) * 0.6), d = da * (db / da) ** u;
  const w = ratio > 0.25 ? lerp(u, (d - da) / (db - da), Math.min(1, (ratio - 0.25) * 2)) : u;
  const look = V(l0).lerp(V(l1), w), dir = a.normalize().lerp(b.normalize(), u).normalize(), ox = typeof s.o === 'function' ? s.o(t) : s.o || 0;
  look.x += ox;
  // y: [from, to, share of the shot it takes]: the camera swings round the look point (degrees, + = from the right), then nearly rests
  const y = s.y || [0, 0], U = clamp((t - s.t) / (s.end - s.t)), yaw = lerp(y[0], y[1], 0.92 * smooth(U / (y[2] ?? 0.8)) + 0.08 * U) * Math.PI / 180;
  return { look, pos: look.clone().addScaledVector(dir.applyAxisAngle(V([0, 1, 0]), yaw), d), d, yaw, roll: lerp(r0, r1, u) };
}
// Glides. A shot with `g` (seconds) is not cut to: the camera travels there from the shot before, half before the change and half after,
// and pulls back on the way (`arc`), so that the acting changes while neither place is in the picture.
export function viewAt(SHOTS, t) {
  let i = 0; while (i + 1 < SHOTS.length && t >= SHOTS[i + 1].t - 1e-6) i++;
  const s = SHOTS[i], own = cameraAt(s, t), half = (n) => Math.min(n.g / 2, 0.3 * (n.end - n.t), 0.3 * (SHOTS[SHOTS.indexOf(n) - 1].end - SHOTS[SHOTS.indexOf(n) - 1].t));
  const n = s.g && t < s.t + half(s) ? s : SHOTS[i + 1]?.g && t > SHOTS[i + 1].t - half(SHOTS[i + 1]) ? SHOTS[i + 1] : null; if (!n) return { ...own, i, own };
  const from = SHOTS[SHOTS.indexOf(n) - 1], h = half(n), x = clamp((t - n.t + h) / (2 * h)), e = x * x * x * (x * (6 * x - 15) + 10), a = cameraAt(from, t), b = cameraAt(n, t);
  const look = a.look.clone().lerp(b.look, e), dir = a.pos.clone().sub(a.look).normalize().lerp(b.pos.clone().sub(b.look).normalize(), e).normalize(), d = a.d * (b.d / a.d) ** e * (1 + (n.arc ?? 0.45) * Math.sin(Math.PI * e) ** 2);
  return { look, pos: look.clone().addScaledVector(dir, d), d, yaw: lerp(a.yaw, b.yaw, e), roll: lerp(a.roll, b.roll, e), i, own, from, to: n, e };
}
const mixMood = (a, b, e) => { if (a === b) return a; const m = { ...b }; for (const k in m) m[k] = m[k]?.isColor || m[k]?.isVector3 ? a[k].clone().lerp(b[k], e) : typeof m[k] === 'number' ? lerp(a[k], m[k], e) : m[k]; m.dir.normalize(); if (m.sun !== m.dir) m.sun.normalize(); return m; };
// Flat characters take the light of the scene: a soft dark side, and a bright rim towards the lamp or the sun.
const cardMat = (map, U) => {
  const m = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.26 });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uL; uniform vec3 uRim, uShade; uniform float uFront, uWhite;')
    .replace('#include <opaque_fragment>', `float inside=0.; for(int i=1;i<=6;i++) inside+=smoothstep(.2,.8,texture2D(map,vMapUv-uL*float(i)).a); inside/=6.; float edge=1.-smoothstep(.2,.8,texture2D(map,vMapUv+uL*.62).a);
      outgoingLight*=mix(uShade,vec3(1.),smoothstep(0.,1.,inside)); outgoingLight+=diffuseColor.rgb*uRim*uFront*.26+uRim*edge*(.015+diffuseColor.rgb*1.1); float mx=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b)); outgoingLight*=mx>.8?(.8+.32*(1.-exp(-(mx-.8)*.8)))/mx:1.;
      // faces, coats and white feathers stay white: neutral shading instead of the colour of the lamp or the shade
      float lo=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)),hi=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),wh=smoothstep(.42,.66,lo)*(1.-smoothstep(.14,.36,hi-lo)); float lu=dot(outgoingLight,vec3(.3,.59,.11)); outgoingLight=mix(outgoingLight,vec3(1.,.985,.96)*min(1.02,max(lu*1.12,uWhite)),wh*.86);
      #include <opaque_fragment>`); };
  return m; };

export function makeStage(canvas, W, Hh) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setSize(W, Hh, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const post = makePost(renderer, W, Hh), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, W / Hh, 0.5, 260);
  const key = new THREE.DirectionalLight('#fff', 3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.04; key.shadow.radius = 2.2; scene.add(key, key.target);
  const hemi = new THREE.HemisphereLight('#fff', '#9a6a5c', 1.4); scene.add(hemi); const lamp = new THREE.PointLight('#ffb652', 0, 13, 1.35); lamp.castShadow = true; lamp.shadow.mapSize.set(512, 512); lamp.shadow.bias = -0.004; lamp.shadow.normalBias = 0.05; scene.add(lamp);
  // reflections: photograph the set (without characters) once per shot, and let paint, metal and glass mirror it
  const pm = new THREE.PMREMGenerator(renderer), crt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(0.4, 260, crt); scene.add(cc); let envId = '', envRT = null;
  const mat = (map, o = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.85, ...o }), flat = (c, r = 0.6, m = 0) => plain(c, r, m), std = surface;
  const M = { wood: std('wood', ['#7a4526', '#b87643', '#dba468'], { bump: 3 }), dwood: std('wood', ['#4a2a1e', '#7a4a32', '#9a6646'], { bump: 3 }), leaf: std('leaf', ['#3c6a34', '#6a9a48', '#a8c464'], { bump: 3 }), leaf2: std('leaf', ['#54743a', '#8ba850', '#c8d078'], { bump: 3 }), white: std('paint', ['#d8ccb4', '#f2ead8', '#fffaf0'], { bump: 0.6 }), red: std('paint', ['#8a2426', '#c03a36', '#d8544a'], { bump: 0.6, coat: 0.5 }), brass: plain('#e0a63c', 0.24, 1), black: plain('#1d1922', 0.7), dark: plain('#4a3f58', 0.6), navy: plain('#2c4478', 0.12, 0.2), stone: std('rock', ['#8c7c6c', '#b8a690', '#dccab0'], { bump: 5 }) };
  const add = (g, geo, m, x, y, z, sh = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; g.add(o); return o; };
  const box = (g, w, h, d, m, x, y, z, sh) => add(g, new THREE.BoxGeometry(w, h, d), m, x, y, z, sh), cyl = (g, a, b, h, m, x, y, z, n = 14) => add(g, new THREE.CylinderGeometry(a, b, h, n), m, x, y, z);
  const pic = (g, w, h, tex, x, y, z, o = {}) => add(g, new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, emissive: 0xffffff, emissiveMap: tex, ...o, emissiveIntensity: 0.06 }), x, y, z, false);
  const sets = {}, set = (n) => { const g = new THREE.Group(); scene.add(g); return (sets[n] = g); };
  const soft = (c0) => canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, `rgba(${c0},1)`); r.addColorStop(0.3, `rgba(${c0},.5)`); r.addColorStop(1, `rgba(${c0},0)`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const gt = soft('255,255,255'), glow = (g, x, y, z, s, c = '#ffb65a', o = 0.8) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o })); m.position.set(x, y, z); m.scale.setScalar(s); g.add(m); return m; };
  const pt = canvasTex(160, 160, (g) => { const r = rng(4); for (let i = 0; i < 26; i++) { const a = r() * 6.3, d = r() * 40, x = 80 + Math.cos(a) * d, y = 80 + Math.sin(a) * d, q = g.createRadialGradient(x, y - 5, 0, x, y, 34); q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(0.7, 'rgba(235,225,235,.35)'); q.addColorStop(1, 'rgba(220,205,220,0)'); g.fillStyle = q; g.fillRect(0, 0, 160, 160); } });
  // dust and smoke puffs come from a pool; each frame the acting asks for as many as it needs
  const puffs = Array.from({ length: 70 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: pt, depthWrite: false, transparent: true })); scene.add(m); return m; }); let pn = 0;
  const puff = (x, y, z, s, o, c = '#e8c998', r = 0) => { const m = puffs[pn++]; if (!m) return; m.visible = o > 0.01; m.position.set(x, y, z); m.scale.setScalar(s); m.material.opacity = o; m.material.color.set(c); m.material.rotation = r; };
  const trail = (t, x, { v = 3, n = 7, s = 1, z = 0.1, y = 0.15, life = 0.8, o = 0.75, c, back = 0.4 } = {}) => { for (let i = 0; i < n; i++) { const u = ((t / life + i / n) % 1 + 1) % 1, r = rng(i * 31 + Math.floor(t / life + i / n) * 7); puff(x - back - u * life * v, y + u * (0.35 + r() * 0.5) * s, z + (r() - 0.5) * 0.8, (0.45 + u * 1.25) * s, o * (1 - u) * Math.min(1, u * 8), c, r() * 6); } };
  const label = (w, h, t, size, bg, fg, sub, fam = 'Mont') => canvasTex(w * 200, h * 200, (g, a, b) => { g.fillStyle = bg; g.fillRect(0, 0, a, b); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(10, 10, a - 20, b - 20); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${size}px ${fam}`; g.fillText(t, a / 2, b * (sub ? 0.37 : 0.53)); if (sub) { g.font = `900 ${size * 0.62}px ${fam}`; g.fillText(sub, a / 2, b * 0.73); } });
  // cards: flat pictures. cast = true ones turn to face the camera; their shadow comes from an unseen twin that faces the light
  const cards = [], prop = (g, w, h, foot = 0.1, px = 420, cast = false) => { const f = new Flat(w, h, px, foot), u = { uL: { value: new THREE.Vector2() }, uRim: { value: new THREE.Color() }, uShade: { value: new THREE.Color() }, uFront: { value: 1 }, uWhite: { value: 0.6 } }; f.mesh.material = cardMat(f.tex, u); f.mesh.castShadow = f.mesh.receiveShadow = false; f.mesh.rotation.order = 'YXZ'; Object.assign(f, { u, w, h, cast }); g.add(f.mesh); cards.push(f);
    if (cast) { f.twin = new THREE.Mesh(f.mesh.geometry, new THREE.MeshLambertMaterial({ map: f.tex, alphaTest: 0.5, side: THREE.DoubleSide, colorWrite: false, depthWrite: false })); f.twin.castShadow = true; f.twin.rotation.order = 'YXZ'; g.add(f.twin); } return f; }, actor = (g) => prop(g, 2.8, 3.3, 0.12, 430, true);
  const view = { P: V([0, 0, 9]), yaw: 0, pov: false }, faceCam = (x, z) => (view.pov ? 0 : Math.atan2(view.P.x - x, view.P.z - z));
  const _w = V([0, 0, 0]), _e = new THREE.Quaternion(), _s = V([1, 1, 1]), _d = V([0, 0, 0]);
  const settle = (s, m, L, yaw) => { for (const f of cards) { const o = f.mesh; if (f.twin) f.twin.visible = o.visible; let on = o.visible; o.traverseAncestors((p) => { on = on && p.visible; }); if (!on) continue;
    if (f.cast && !s.pov) { if (f.tagged) { const c = Math.cos(yaw), n = Math.sin(yaw), dx = o.position.x - L.x, dz = o.position.z - L.z; o.position.x = L.x + c * dx + n * dz; o.position.z = L.z - n * dx + c * dz; } o.rotation.y = faceCam(o.position.x, o.position.z); }
    o.updateWorldMatrix(true, false); o.matrixWorld.decompose(_w, _e, _s); _d.set(0, 0, 1).applyQuaternion(_e); const a = Math.atan2(_d.x, _d.z), l = s.lamp ? V(s.lamp).sub(_w).setY(s.lamp[1] - 1.2) : V([m.dir.x, m.dir.y, m.dir.z]), n = l.length() || 1, sx = (l.x * Math.cos(a) - l.z * Math.sin(a)) / n, sy = l.y / n, front = (l.x * Math.sin(a) + l.z * Math.cos(a)) / n, h = Math.hypot(sx, sy) || 1, px = 0.055 / Math.max(0.3, _s.x);
    f.u.uL.value.set(sx / h * px / f.w, sy / h * px / f.h); f.u.uRim.value.copy(m.rim).multiplyScalar(m.rk * (1.15 - 0.75 * Math.max(0, front))); f.u.uShade.value.copy(m.shade); f.u.uWhite.value = m.white; f.u.uFront.value = Math.max(0, -front) * m.rk;
    if (f.twin) { f.twin.position.copy(o.position); f.twin.scale.copy(o.scale); f.twin.rotation.set(0, Math.atan2(l.x, l.z), o.rotation.z); } } };

  /* sky all the way round: gradient, sun or moon, stars, soft clouds */
  const U = { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sun: { value: V([0, 1, 0]) }, sc: { value: new THREE.Color() }, star: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(230, 40, 24), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d; uniform vec3 top,bot,sun,sc; uniform float star; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec3 n=normalize(d); float a=max(dot(n,sun),0.); vec3 c=mix(bot,top,smoothstep(-.02,.42,n.y)); c+=sc*(pow(a,10.)*.32+pow(a,90.)*.5+smoothstep(.9965,.9975,a)*2.2);
      vec2 g=vec2(atan(n.x,n.z)*46.,n.y*52.),f=floor(g); float r=h(f); vec2 o=fract(g)-.5-(vec2(h(f+3.),h(f+7.))-.5)*.6; c+=star*step(.86,r)*smoothstep(.09,.02,length(o))*smoothstep(.02,.2,n.y); gl_FragColor=vec4(c,1.); }` })); sky.renderOrder = -3; scene.add(sky);
  const cloudT = [1, 2, 3].map((k) => canvasTex(512, 256, (g) => { const r = rng(k * 17), B = Array.from({ length: 120 }, () => { const u = r() * 2 - 1, w = 1 - u * u; return [256 + u * 170, 178 - r() * 105 * w, 24 + 40 * w * (0.4 + r() * 0.6)]; }).sort((a, b) => a[1] - b[1]); for (const [x, y, R] of B) { const q = g.createRadialGradient(x - R * 0.2, y - R * 0.35, 0, x, y, R), sh = Math.round(255 - Math.max(0, y - 95) * 0.75); q.addColorStop(0, `rgba(${sh},${sh},${Math.min(255, sh + 10)},.34)`); q.addColorStop(0.5, `rgba(${sh},${sh},${Math.min(255, sh + 14)},.2)`); q.addColorStop(1, `rgba(${sh},${sh},255,0)`); g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R); } }));
  const cloudM = cloudT.map((map) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })), clouds = new THREE.Group(), cr = rng(3); scene.add(clouds); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832 + cr() * 0.16, m = new THREE.Mesh(new THREE.PlaneGeometry(2, 1), cloudM[i % 3]); m.position.set(Math.sin(a) * 185, 26 + cr() * 66, Math.cos(a) * 185); m.scale.setScalar(20 + cr() * 17); m.rotation.y = a + Math.PI; m.renderOrder = -2; clouds.add(m); }

  const ico = new THREE.IcosahedronGeometry(1, 2), apples = [];
  const tree = (g, x, z, s = 1, seed = 1, fruit = 0, m = M.leaf) => { const r = rng(seed); cyl(g, 0.12 * s, 0.2 * s, 2 * s, M.dwood, x, s, z, 7); for (let i = 0; i < 6; i++) { const b = add(g, ico, m, x + (r() - 0.5) * 1.5 * s, (2.4 + r() * 1.2) * s, z + (r() - 0.5) * 0.7 * s); b.scale.set((0.75 + r() * 0.3) * s, (0.62 + r() * 0.2) * s, 0.65 * s); } for (let i = 0; i < fruit; i++) apples.push(add(g, new THREE.SphereGeometry(0.1, 12, 10), M.red, x + (r() - 0.5) * 2.1 * s, (1.95 + r() * 1.5) * s, z + 0.72 * s)); };
  const houses = (g, z, x0, x1, seed, h0 = 4, step = 3.4) => { const r = rng(seed); for (let x = x0; x < x1; x += step) { const h = h0 + r() * 2.2, m = mat(canvasTex(192, 288, (q) => { q.fillStyle = ['#c9705a', '#e3c49a', '#a8586a', '#d99a68', '#8fa8b8'][(r() * 5) | 0]; q.fillRect(0, 0, 192, 288); for (let i = 0; i < 26; i++) { q.fillStyle = 'rgba(60,20,50,.12)'; q.fillRect(0, i * 11, 192, 2); } for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const a = 18 + j * 58, b = 20 + i * 69; q.fillStyle = '#4f7396'; q.fillRect(a, b, 35, 45); q.fillStyle = 'rgba(255,255,255,.35)'; q.fillRect(a, b, 13, 45); q.strokeStyle = '#fbeed4'; q.lineWidth = 5; q.strokeRect(a, b, 35, 45); q.strokeStyle = INK; q.lineWidth = 2; q.strokeRect(a - 3, b - 3, 41, 51); q.strokeRect(a + 17, b, 0.1, 45); } })); box(g, step - 0.15, h, 2, m, x, h / 2, z); box(g, step, 0.18, 2.2, M.white, x, h, z); if (r() > 0.4) { const f = cyl(g, 1.5, 2.35, 1.1, r() > 0.5 ? M.navy : M.leather, x, h + 0.62, z, 4); f.rotation.y = Math.PI / 4; f.scale.z = 0.7; } } };
  const arch = (g, x, z, w, y, t, sub, bg = '#a8302f', fg = '#fff2cc', size = 100) => { for (const s of [-1, 1]) { cyl(g, 0.11, 0.13, y + 0.9, M.white, x + s * w / 2, (y + 0.9) / 2, z); add(g, new THREE.SphereGeometry(0.18, 14, 10), M.brass, x + s * w / 2, y + 1.0, z); } box(g, w, 1.15, 0.1, M.dwood, x, y + 0.2, z - 0.04); pic(g, w - 0.1, 1.05, label(w - 0.1, 1.05, t, size, bg, fg, sub), x, y + 0.2, z + 0.03, { emissiveIntensity: 0.4 }); };
  void apples; void smooth; void ramp; void pop; void INK;
  /* acting helpers */
  const q = (x, n = 24) => Math.round(x * n) / n, jolt = (t, a) => (t < a ? 0 : Math.exp(-(t - a) * 8) * Math.sin((t - a) * 36) * 0.12), hide = (...f) => f.flat().forEach((x) => x && ((x.mesh ?? x).visible = false));
  const talk = (t) => q(Math.abs(Math.sin(t * 15)) * Math.abs(Math.sin(t * 4.3 + 1)), 6), sw = (t) => q((t * 1.2) % 1, 10) || 0.1;
  // every head is soft: idle sway, a small squash on each blink, plus the hits the scene lists (new expression, bump, landing)
  const soul = (t, { o = 0, hits = [], jx = 0, jy = 0 } = {}) => { const b0 = Math.floor((t + o) / 2.6) * 2.6 - o; return { blink: t - b0 < 0.11 ? 1 : 0, jelly: jelly(t, { seed: o * 1.3, hits: [[b0, 0.05], ...hits.map((h) => (Array.isArray(h) ? h : [h, 0.08]))], vx: jx, vy: jy }) }; };
  // it never crosses over to the other side within a shot, or tail, hair and cap would jump across
  const side = (v) => (v >= 0 ? 1 : -1);
  // turn is where they look in the world; as the camera swings round, the head shows more or less of its side
  const cast = (fn, f, t, x, z, { y = 0, s = 1, rot = 0, o = 0, hits, jx, jy, turn = 0, ...p } = {}) => f.draw(fn, { bob: q(Math.sin(t * 3 + o) * 1.2, 3), ...soul(t, { o, hits, jx, jy }), ...p, turn: side(turn) * q(clamp(side(turn) * 0.95 * Math.sin(Math.asin(clamp(turn / 0.95, -1, 1)) - faceCam(x, z)), 0.025, 0.8), 40) }).at(x, z, y + 0.04 * s, s, rot);
  const put = (f, t, who, x, z, p) => cast(drawStick, f, t, x, z, { who, ...p });
  const run = (t, { f = 9, a = 1, lean = 0.14 } = {}) => { const p = t * f, ft = (h) => { const s = Math.sin(h), c = Math.cos(h); return [q(s * 34 * a, 2), q(-Math.max(0, c) * 30 * a, 2), q(c > 0 ? 0.75 * c * a : 0, 20)]; }, hd = (h, sd) => [q(sd * 6 + Math.sin(h) * 34 * a, 2), q(-34 - Math.cos(h) * 7, 2)]; return { fL: ft(p), fR: ft(p + Math.PI), hL: hd(p + Math.PI, -1), hR: hd(p, 1), eL: 1, eR: 1, lean, bob: q(-Math.abs(Math.cos(p)) * 7 * a, 2), jy: Math.sin(2 * p) * 0.12 * a }; };
  const wave = (t, x = 36) => [x + q(Math.sin(t * 15) * 8, 1), -100];
  const render = (SHOTS, act, camera) => (frame) => {
    const t = frame / FPS; const C = viewAt(SHOTS, t), { look: L, pos: Pp, d: D, roll, yaw, i } = C, s = SHOTS[i], m = C.to ? mixMood(MOODS[C.from.m], MOODS[C.to.m], C.e) : MOODS[s.m], fade = C.to && C.from.lamp !== C.to.lamp ? Math.abs(2 * C.e - 1) : 1; const amp = Math.min(D, 8) * 0.004;
    if (i && !s.g) Pp.lerp(L, -Math.exp(-(t - s.t) * 9) * 0.05);
    Pp.x += Math.sin(t * 1.1) * amp; Pp.y += Math.sin(t * 1.5) * amp * 0.8; const sk = camera?.(t); if (sk) { Pp.y += sk * D * 0.12; L.y += sk * D * 0.12; }
    cam.position.copy(Pp); cam.up.set(Math.sin(roll) * Math.cos(yaw), Math.cos(roll), -Math.sin(roll) * Math.sin(yaw)); cam.lookAt(L); cam.updateMatrixWorld(); view.P.copy(Pp); view.yaw = yaw; view.pov = !!s.pov;
    key.color.copy(m.key); key.intensity = m.ki; hemi.color.copy(m.fill); hemi.groundColor.copy(m.ground); hemi.intensity = m.fi; U.top.value.copy(m.top); U.bot.value.copy(m.bot); U.sun.value.copy(m.sun); U.sc.value.copy(m.sc); U.star.value = m.star; cloudM.forEach((c) => { c.color.copy(m.cloud); c.opacity = m.star ? 0.4 : 0.95; });
    const ext = clamp(D * 1.1, 7, 26); key.target.position.set(L.x, 0.5, L.z - ext * 0.12); key.position.copy(key.target.position).addScaledVector(m.dir, 50); key.target.updateMatrixWorld(); Object.assign(key.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 5, far: 105 }); key.shadow.camera.updateProjectionMatrix();
    lamp.intensity = s.lamp ? s.lamp[3] * 1.7 * fade * (1 + Math.sin(t * 19) * 0.03) : 0; lamp.castShadow = !!s.lamp; if (s.lamp) lamp.position.set(s.lamp[0], s.lamp[1], s.lamp[2]);
    for (const [n, g] of Object.entries(sets)) g.visible = n === s.s;
    sky.position.copy(Pp); clouds.position.set(Pp.x, 0, Pp.z); clouds.rotation.y = t * 0.004; clouds.visible = !s.in;
    const play = (T) => { pn = 0; act[s.s](sets[s.s], T); for (; pn < puffs.length; pn++) puffs[pn].visible = false; };
    // always photographed at the first moment of the shot, so every part of a split render gets the same reflections
    if (envId !== s.id) { play(s.t); const off = [...cards.flatMap((f) => (f.twin ? [f.mesh, f.twin] : [f.mesh])), ...puffs], was = off.map((o) => o.visible); off.forEach((o) => { o.visible = false; }); cc.position.set(L.x, Math.max(1.2, L.y), L.z + (s.pov ? 0 : 1.4)); scene.environment = null; cc.update(renderer, scene); envRT?.dispose(); envRT = pm.fromCubemap(crt.texture); envId = s.id; off.forEach((o, i) => { o.visible = was[i]; }); }
    scene.environment = envRT.texture; scene.environmentIntensity = m.env; play(t); settle(s, m, C.own.look, C.own.yaw);
    post(scene, cam, { blur: s.blur, focus: Math.max(2.5, D), tint: m.tint, lift: m.lift, glow: m.glow, cut: m.cut, frame });
  };
  return { renderer, scene, view, faceCam, std, plain, fbm, M, mat, flat, add, box, cyl, pic, set, sets, glow, puff, trail, label, actor, prop, tree, houses, arch, q, jolt, hide, talk, sw, cast, put, run, wave, render };
}
