// Shared stage: renderer, lights, camera moves, paint helpers and the per-frame loop. Each film adds its own sets, shots and acting.
import * as THREE from 'three';
import { Flat, canvasTex, painted, planks, rng, clamp, lerp, smooth, ramp, pop, drawCloud } from './art.js';
import { drawStick, jelly, INK } from './stick.js';
import { makePost } from './post.js';
export const FPS = 30, V = (a) => new THREE.Vector3(...a), H = Math.PI / 2;
const MOODS = {
  day: { key: '#ffe9bf', ki: 3.0, fill: '#8fb0ff', fi: 1.55, top: '#3f9be6', bot: '#e2f2f0', dir: [-6, 9, 8], tint: '#fffaf4', lift: [0.02, 0.012, 0.07] },
  hot: { key: '#ffdf9c', ki: 3.2, fill: '#c0a0d8', fi: 1.45, top: '#59a8dc', bot: '#ffe0a0', dir: [-3, 11, 7], tint: '#fff6e4', lift: [0.035, 0.012, 0.06] },
  gold: { key: '#ffcf8c', ki: 3.1, fill: '#a192f0', fi: 1.45, top: '#6f8fe0', bot: '#ffd9a2', dir: [-8, 6, 7], tint: '#fff6ec', lift: [0.04, 0.012, 0.09] },
  dusk: { key: '#ffd8b4', ki: 2.9, fill: '#a596ee', fi: 1.5, top: '#5b3fae', bot: '#ff9f86', dir: [-7, 6, 7], tint: '#fff8f6', lift: [0.045, 0.01, 0.1] },
  morn: { key: '#fff0cc', ki: 2.9, fill: '#9cc4ff', fi: 1.6, top: '#7cc3ea', bot: '#fff0d2', dir: [6, 8, 8], tint: '#fffaf0', lift: [0.03, 0.02, 0.06] },
  lamp: { key: '#ffe2ba', ki: 1.8, fill: '#7a66cc', fi: 1.1, top: '#1b1440', bot: '#3b2a6a', dir: [-3, 9, 6], tint: '#fff4e6', lift: [0.03, 0.012, 0.07] },
  night: { key: '#b9c8ff', ki: 1.9, fill: '#5a5ad0', fi: 1.35, top: '#0e1240', bot: '#3a3f8a', dir: [5, 9, 7], tint: '#f0f4ff', lift: [0.02, 0.016, 0.09] },
  lamp2: { key: '#ffd9a0', ki: 2.1, fill: '#a088d8', fi: 1.25, top: '#1b1440', bot: '#3b2a6a', dir: [-3, 7, 9], tint: '#fff4e4', lift: [0.03, 0.012, 0.07] },
  sand: { key: '#ffe6b0', ki: 3.1, fill: '#b0a0e0', fi: 1.45, top: '#4ba3dc', bot: '#ffe8bc', dir: [-5, 9, 8], tint: '#fff8ea', lift: [0.03, 0.012, 0.07] },
  sea: { key: '#fff0d0', ki: 2.9, fill: '#8fc0ff', fi: 1.6, top: '#4aa0dc', bot: '#d8f0f4', dir: [-6, 9, 8], tint: '#fbfcff', lift: [0.02, 0.018, 0.07] },
};
for (const m of Object.values(MOODS)) { for (const k of ['key', 'fill', 'top', 'bot', 'tint']) m[k] = new THREE.Color(m[k]); m.dir = V(m.dir).normalize(); m.lift = new THREE.Color(...m.lift); }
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
  look.x += ox; return { look, pos: look.clone().addScaledVector(dir, d), d, roll: lerp(r0, r1, u) };
}

export function makeStage(canvas, W, Hh) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setSize(W, Hh, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const post = makePost(renderer, W, Hh), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, W / Hh, 0.5, 260);
  const key = new THREE.DirectionalLight('#fff', 3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.03; scene.add(key, key.target);
  const hemi = new THREE.HemisphereLight('#fff', '#9a6a5c', 1.4); scene.add(hemi); const lamp = new THREE.PointLight('#ffb652', 0, 11, 1.3); scene.add(lamp);
  const mat = (map, o = {}) => new THREE.MeshLambertMaterial({ map, ...o }), flat = (c) => new THREE.MeshLambertMaterial({ color: c });
  const wall = (b, c, o = {}) => mat(painted(b, c, { size: 512, n: 420, len: 60, wid: 12, ...o }));
  const M = { wood: mat(planks('#a8683a', ['#c98a50', '#83492a', '#b87843'], 4)), dwood: mat(planks('#6e3c2a', ['#8b5236', '#50281f', '#7c4630'], 3)), leaf: wall('#5f9f58', ['#84c06a', '#3f7c50', '#a0d078'], { n: 520, len: 14, wid: 9 }), leaf2: wall('#86a64c', ['#a8c464', '#64883e', '#c4cc74'], { n: 520, len: 14, wid: 9 }), white: flat('#f6eedd'), red: flat('#b03a3c'), brass: flat('#e2a93a'), black: flat('#2a2234'), dark: flat('#4a3f58'), navy: flat('#33487c'), stone: mat(painted('#b6a894', ['#cbbfaa', '#95867c', '#a89a8a'], { n: 200, len: 18, wid: 12 })), hill: wall('#8fb35a', ['#a6c66a', '#74984c', '#b9cc72'], { n: 500, len: 26 }), hill2: wall('#7f9f86', ['#93b290', '#6b8c7c'], { n: 300 }), leather: wall('#7c3a34', ['#94504a', '#642a2c'], { n: 160, len: 24 }), carred: wall('#b83a34', ['#cc5044', '#9a2c30'], { n: 90, len: 60 }) };
  const add = (g, geo, m, x, y, z, sh = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; g.add(o); return o; };
  const box = (g, w, h, d, m, x, y, z, sh) => add(g, new THREE.BoxGeometry(w, h, d), m, x, y, z, sh), cyl = (g, a, b, h, m, x, y, z, n = 14) => add(g, new THREE.CylinderGeometry(a, b, h, n), m, x, y, z);
  const pic = (g, w, h, tex, x, y, z, o = {}) => add(g, new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.22, ...o }), x, y, z, false);
  const sets = {}, set = (n) => { const g = new THREE.Group(); scene.add(g); return (sets[n] = g); };
  const soft = (c0) => canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, `rgba(${c0},1)`); r.addColorStop(0.3, `rgba(${c0},.5)`); r.addColorStop(1, `rgba(${c0},0)`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const gt = soft('255,255,255'), glow = (g, x, y, z, s, c = '#ffb65a', o = 0.8) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o })); m.position.set(x, y, z); m.scale.setScalar(s); g.add(m); return m; };
  const pt = canvasTex(160, 160, (g) => { const r = rng(4); for (let i = 0; i < 26; i++) { const a = r() * 6.3, d = r() * 40, x = 80 + Math.cos(a) * d, y = 80 + Math.sin(a) * d, q = g.createRadialGradient(x, y - 5, 0, x, y, 34); q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(0.7, 'rgba(235,225,235,.35)'); q.addColorStop(1, 'rgba(220,205,220,0)'); g.fillStyle = q; g.fillRect(0, 0, 160, 160); } });
  // dust and smoke puffs come from a pool; each frame the acting asks for as many as it needs
  const puffs = Array.from({ length: 70 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: pt, depthWrite: false, transparent: true })); scene.add(m); return m; }); let pn = 0;
  const puff = (x, y, z, s, o, c = '#e8c998', r = 0) => { const m = puffs[pn++]; if (!m) return; m.visible = o > 0.01; m.position.set(x, y, z); m.scale.setScalar(s); m.material.opacity = o; m.material.color.set(c); m.material.rotation = r; };
  const trail = (t, x, { v = 3, n = 7, s = 1, z = 0.1, y = 0.15, life = 0.8, o = 0.75, c, back = 0.4 } = {}) => { for (let i = 0; i < n; i++) { const u = ((t / life + i / n) % 1 + 1) % 1, r = rng(i * 31 + Math.floor(t / life + i / n) * 7); puff(x - back - u * life * v, y + u * (0.35 + r() * 0.5) * s, z + (r() - 0.5) * 0.8, (0.45 + u * 1.25) * s, o * (1 - u) * Math.min(1, u * 8), c, r() * 6); } };
  const label = (w, h, t, size, bg, fg, sub, fam = 'Mont') => canvasTex(w * 200, h * 200, (g, a, b) => { g.fillStyle = bg; g.fillRect(0, 0, a, b); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(10, 10, a - 20, b - 20); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${size}px ${fam}`; g.fillText(t, a / 2, b * (sub ? 0.37 : 0.53)); if (sub) { g.font = `900 ${size * 0.62}px ${fam}`; g.fillText(sub, a / 2, b * 0.73); } });
  const actor = (g) => { const f = new Flat(2.8, 3.3, 430, 0.12); f.mesh.receiveShadow = false; g.add(f.mesh); return f; }, prop = (g, w, h, foot = 0.1, px = 420) => { const f = new Flat(w, h, px, foot); g.add(f.mesh); return f; };

  /* sky, clouds */
  const U = { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() } };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(420, 220), new THREE.ShaderMaterial({ uniforms: U, depthWrite: false, vertexShader: 'varying float y; void main(){ y=(modelMatrix*vec4(position,1.)).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float y; uniform vec3 top,bot; void main(){ gl_FragColor=vec4(mix(bot,top,smoothstep(0.,48.,y)),1.); }' })); sky.renderOrder = -3; scene.add(sky);
  const cg = new Flat(4, 2, 128, 0.1, false).draw(drawCloud), clouds = new THREE.Group(), cr = rng(3); scene.add(clouds); for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(cg.mesh.geometry, cg.mesh.material); m.position.set(-60 + i * 9, 13 + cr() * 24, -100); m.scale.setScalar(2.4 + cr() * 3); clouds.add(m); }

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
  const cast = (fn, f, t, x, z, { y = 0, s = 1, rot = 0, o = 0, hits, jx, jy, ...p } = {}) => f.draw(fn, { bob: q(Math.sin(t * 3 + o) * 1.2, 3), ...soul(t, { o, hits, jx, jy }), ...p }).at(x, z, y + 0.04 * s, s, rot);
  const put = (f, t, who, x, z, p) => cast(drawStick, f, t, x, z, { who, ...p });
  const run = (t, { f = 9, a = 1, lean = 0.14 } = {}) => { const p = t * f, ft = (h) => { const s = Math.sin(h), c = Math.cos(h); return [q(s * 34 * a, 2), q(-Math.max(0, c) * 30 * a, 2), q(c > 0 ? 0.75 * c * a : 0, 20)]; }, hd = (h, sd) => [q(sd * 6 + Math.sin(h) * 34 * a, 2), q(-34 - Math.cos(h) * 7, 2)]; return { fL: ft(p), fR: ft(p + Math.PI), hL: hd(p + Math.PI, -1), hR: hd(p, 1), eL: 1, eR: 1, lean, bob: q(-Math.abs(Math.cos(p)) * 7 * a, 2), jy: Math.sin(2 * p) * 0.12 * a }; };
  const wave = (t, x = 36) => [x + q(Math.sin(t * 15) * 8, 1), -100];
  const render = (SHOTS, act, camera) => (frame) => {
    const t = frame / FPS; let i = 0; while (i + 1 < SHOTS.length && t >= SHOTS[i + 1].t - 1e-6) i++;
    const s = SHOTS[i], m = MOODS[s.m], { look: L, pos: Pp, d: D, roll } = cameraAt(s, t); const amp = Math.min(D, 8) * 0.004;
    if (i) Pp.lerp(L, -Math.exp(-(t - s.t) * 9) * 0.05);
    Pp.x += Math.sin(t * 1.1) * amp; Pp.y += Math.sin(t * 1.5) * amp * 0.8; const sk = camera?.(t); if (sk) { Pp.y += sk * D * 0.12; L.y += sk * D * 0.12; }
    cam.position.copy(Pp); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(L); cam.updateMatrixWorld();
    key.color.copy(m.key); key.intensity = m.ki; hemi.color.copy(m.fill); hemi.intensity = m.fi; U.top.value.copy(m.top); U.bot.value.copy(m.bot);
    const ext = clamp(D * 0.95, 6, 26); key.target.position.set(L.x, 0.5, Math.min(0, L.z) - ext * 0.12); key.position.copy(key.target.position).addScaledVector(m.dir, 45); key.target.updateMatrixWorld(); Object.assign(key.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 5, far: 95 }); key.shadow.camera.updateProjectionMatrix();
    lamp.intensity = s.lamp ? s.lamp[3] * (1 + Math.sin(t * 19) * 0.03) : 0; if (s.lamp) lamp.position.set(s.lamp[0], s.lamp[1], s.lamp[2]);
    for (const [n, g] of Object.entries(sets)) g.visible = n === s.s;
    if (s.pov === 1) { sky.position.set(Pp.x + 170, 44, Pp.z); sky.rotation.y = clouds.rotation.y = -H; clouds.position.set(Pp.x + 65, 0, Pp.z - t * 0.4); } else { sky.position.set(L.x, 44, -112); sky.rotation.y = clouds.rotation.y = 0; clouds.position.set(L.x * 0.9 + t * 0.4, 0, 0); } clouds.visible = !s.in; pn = 0; act[s.s](sets[s.s], t); for (; pn < puffs.length; pn++) puffs[pn].visible = false;
    post(scene, cam, { blur: s.blur, focus: Math.max(2.5, D), tint: m.tint, lift: m.lift, frame });
  };
  return { renderer, scene, M, mat, flat, wall, add, box, cyl, pic, set, sets, glow, puff, trail, label, actor, prop, tree, houses, arch, q, jolt, hide, talk, sw, cast, put, run, wave, render };
}
