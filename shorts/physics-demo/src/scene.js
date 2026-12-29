// 8 s, no sound: one chain of cause and effect that uses every function in physics.js.
import * as THREE from 'three';
import { Flat, canvasTex, clamp, drawCloud, lerp, painted, planks, ramp, rng } from '../../marathon-1904/src/art.js';
import { drawStick, jelly, sh, vg, ln, INK } from '../../marathon-1904/src/stick.js';
import { drawApple } from '../../marathon-1904/src/props.js';
import { makePost } from '../../marathon-1904/src/post.js';
import { cameraAt } from '../../marathon-1904/src/scene.js';
import * as F from './physics.js';

export const FPS = 30, DURATION = 8;
const H = Math.PI / 2, q = (x, n = 2) => Math.round(x * n) / n, V = (a) => new THREE.Vector3(...a);

/* ---------- timing: each event causes the next ---------- */
const STOP = 1.65, JUMP = 2.5, PREP = 0.32, UP = 1.0;                          // walk in, crouch, jump
const OFF = JUMP + PREP, GRAB = OFF + Math.sqrt((2 * UP) / F.G), LAND = 2 * GRAB - OFF;
const THROW = 4.08, HATY = 2.32, JX = 4.2, A0 = [0.62, 2.0, 0.3], A1 = [JX - 0.3, 2.5, 0.3], TA = F.arcTime(A0[1], A1[1], 3.3), HIT = THROW + TA;
const HG = 7.5, HEAD = 2.21, TH = F.arcTime(HATY, HEAD, 5.1, HG), CATCH = HIT + TH;   // the light hat floats: lower g
const ANVIL = HIT + 0.62, AH = 11, BONK = 7.3;                                    // the heavy anvil lands
const HOP = { r: 0.34, j: 0.26 };                                                // the thud throws everybody up

const STRIDE = 1.5, D = 4.3;
const walkX = (t) => -D * (1 - clamp(t / STOP)) ** 1.55;
const hop = (t, h) => { const s = t - ANVIL, v = Math.sqrt(2 * F.G * h); return s > 0 ? Math.max(0, v * s - 0.5 * F.G * s * s) : 0; };
const bodyY = (t) => F.jump(t - JUMP, UP, PREP).y + hop(t, HOP.r);
const shots = { k: [
  [0, [2.0, 1.2, 6.3], [0.35, 1.35, 0]], [1.35, [1.2, 1.2, 5.9], [0.15, 1.4, 0]], [1.95, [0.25, 1.9, 2.7], [0.04, 1.9, 0], 0.03], [2.38, [0.2, 1.88, 2.5], [0.04, 1.92, 0], 0.03], [2.95, [0.9, 0.8, 6.8], [0.05, 1.95, 0]], [3.3, [0.9, 1.0, 6.9], [0.05, 2.0, 0]],
  [4.0, [-0.7, 1.7, 5.4], [0.2, 1.65, 0], -0.03], [HIT, [3.0, 2.1, 6.4], [3.85, 2.25, 0], 0.02], [HIT + 0.5, [2.2, 3.0, 14.8], [2.1, 3.0, 0]], [CATCH - 0.45, [2.1, 2.9, 14.3], [2.1, 2.9, 0]],
  [CATCH + 0.3, [0.4, 2.1, 4.5], [0, 2.15, 0]], [8, [0.25, 2.1, 3.9], [0, 2.2, 0], 0.02]], o: walkX };

const drawBall = (g, p) => { g.translate(0, 14); drawApple(g, p); };   // centred, so it spins about its middle
const drawHat = (g, { r = 36 }) => {
  sh(g, vg(g, -r, 0, r, 0, '#6a7090', '#3c4260', '#24263e'), () => { g.moveTo(-r * 0.68, 0); g.lineTo(-r * 0.74, -46); g.quadraticCurveTo(0, -52, r * 0.74, -46); g.lineTo(r * 0.68, 0); g.closePath(); }, 3);
  sh(g, '#8a2f4a', () => { g.moveTo(-r * 0.68, -2); g.lineTo(-r * 0.7, -12); g.quadraticCurveTo(0, -16, r * 0.7, -12); g.lineTo(r * 0.68, -2); g.closePath(); }, 1.6);
  ln(g, 2.2, [[-r * 0.56, -40], [-r * 0.53, -18]], 'rgba(255,255,255,.4)'); sh(g, vg(g, 0, -4, 0, 6, '#565d80', '#2c3050'), () => g.ellipse(0, 1, r * 1.28, 6, 0, 0, 7), 3);
};
// the runner plus a scarf whose tail trails the body's own motion
const drawRunner = (g, p) => {
  const { scarf, neck, ...rest } = p, w = [9, 10, 11, 12, 13, 14, 14];
  const tail = (dx, dy) => { const P = scarf.map(([x, y]) => [x + dx, y + dy]); sh(g, '#2f9a8c', () => { P.forEach(([x, y], i) => g.lineTo(x, y - w[i] / 2)); [...P].reverse().forEach(([x, y], i) => g.lineTo(x, y + w[6 - i] / 2)); g.closePath(); }, 2.6); };
  tail(...neck); drawStick(g, rest);
  g.save(); g.translate(...neck); sh(g, '#3fb5a4', () => g.roundRect(-15, -7, 31, 12, 6), 2.6); g.restore();
};

export function buildFilm(canvas, W, Hh) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setSize(W, Hh, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const post = makePost(renderer, W, Hh), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, W / Hh, 0.5, 260);
  const key = new THREE.DirectionalLight('#ffe9bf', 3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.03; scene.add(key, key.target, new THREE.HemisphereLight('#8fb0ff', '#9a6a5c', 1.55));
  const mat = (map) => new THREE.MeshLambertMaterial({ map }), flat = (c) => new THREE.MeshLambertMaterial({ color: c });
  const wall = (b, c, o = {}) => mat(painted(b, c, { size: 512, n: 420, len: 60, wid: 12, ...o }));
  const leafO = { n: 520, len: 14, wid: 9 }, M = { wood: mat(planks('#a8683a', ['#c98a50', '#83492a', '#b87843'], 4)), dwood: mat(planks('#6e3c2a', ['#8b5236', '#50281f', '#7c4630'], 3)), leaf: wall('#5f9f58', ['#84c06a', '#3f7c50', '#a0d078'], leafO), leaf2: wall('#86a64c', ['#a8c464', '#64883e', '#c4cc74'], leafO), hill: wall('#8fb35a', ['#a6c66a', '#74984c', '#b9cc72'], { n: 500, len: 26 }), hill2: wall('#7f9f86', ['#93b290', '#6b8c7c'], { n: 300 }), iron: wall('#4b4d63', ['#62657e', '#393a50', '#575a72'], { n: 160, len: 40 }), stone: flat('#b6a894') };
  const add = (g, geo, m, x, y, z, s = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = s; o.receiveShadow = true; g.add(o); return o; };
  const box = (g, w, h, d, m, x, y, z, s) => add(g, new THREE.BoxGeometry(w, h, d), m, x, y, z, s), cyl = (g, a, b, h, m, x, y, z, n = 14) => add(g, new THREE.CylinderGeometry(a, b, h, n), m, x, y, z);

  /* sky and set */
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(420, 220), new THREE.ShaderMaterial({ depthWrite: false, uniforms: { top: { value: new THREE.Color('#3f9be6') }, bot: { value: new THREE.Color('#e2f2f0') } }, vertexShader: 'varying float y; void main(){ y=(modelMatrix*vec4(position,1.)).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float y; uniform vec3 top,bot; void main(){ gl_FragColor=vec4(mix(bot,top,smoothstep(0.,48.,y)),1.); }' })); sky.renderOrder = -3; sky.position.set(0, 44, -112); scene.add(sky);
  const cg = new Flat(4, 2, 128, 0.1, false).draw(drawCloud), clouds = new THREE.Group(), cr = rng(5); scene.add(clouds); for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(cg.mesh.geometry, cg.mesh.material); m.position.set(-60 + i * 9, 13 + cr() * 24, -100); m.scale.setScalar(2.4 + cr() * 3); clouds.add(m); }
  const r = rng(12), L = 80; box(scene, L, 0.2, 130, mat(painted('#9fb556', ['#b9c866', '#7f9c48', '#cfd07c', '#8caa50'], { size: 512, n: 900, len: 22, wid: 7, ang: H, repeat: [10, 16] })), 0, -0.13, -30, false); box(scene, L, 0.2, 5.6, mat(painted('#e2b981', ['#efcf9c', '#cd9f6a', '#d9ab74', '#f3d9aa'], { size: 512, n: 520, len: 50, wid: 7, repeat: [11, 1] })), 0, -0.1, 0.4, false);
  for (let x = -36; x < 36; x += 2.4) box(scene, 0.14, 1.05, 0.14, M.wood, x, 0.5, -3.3); for (const y of [0.45, 0.82]) box(scene, 72, 0.1, 0.06, M.wood, 0, y, -3.24);
  const ico = new THREE.IcosahedronGeometry(1, 2);
  const tree = (x, z, s, seed, m) => { const k = rng(seed); cyl(scene, 0.12 * s, 0.2 * s, 2 * s, M.dwood, x, s, z, 7); for (let i = 0; i < 6; i++) add(scene, ico, m, x + (k() - 0.5) * 1.5 * s, (2.4 + k() * 1.2) * s, z + (k() - 0.5) * 0.7 * s).scale.set((0.75 + k() * 0.3) * s, (0.62 + k() * 0.2) * s, 0.65 * s); };
  for (let i = 0; i < 9; i++) tree(-30 + i * 7.6 + r() * 2, -9 - r() * 10, 1.1 + r() * 0.6, i + 3, r() > 0.45 ? M.leaf : M.leaf2);
  for (let i = 0; i < 8; i++) add(scene, new THREE.SphereGeometry(1, 20, 12), i % 2 ? M.hill : M.hill2, -50 + i * 15, -3, -52 - (i % 2 ? 0 : 16)).scale.set(15 + r() * 8, 8 + r() * 6 + (i % 2 ? 0 : 5), 9);
  for (let i = 0; i < 40; i++) { const x = -20 + r() * 40, z = r() > 0.5 ? 3.5 + r() : -2.6 - r() * 0.4; for (const d of [-0.1, 0, 0.1]) add(scene, new THREE.ConeGeometry(0.09, 0.42, 4), i % 3 ? M.leaf2 : M.leaf, x + d, 0.17, z).rotation.z = -d * 3; }
  // the apple tree: the crown and the branch turn around the trunk so they can wobble
  cyl(scene, 0.2, 0.32, 3.4, M.dwood, -1.5, 1.7, -1.7, 9); const crown = new THREE.Group(); crown.position.set(-1.5, 2.6, -1.7); scene.add(crown); { const k = rng(8); for (let i = 0; i < 9; i++) add(crown, ico, M.leaf, (k() - 0.4) * 3.0, 1.5 + k() * 1.5, (k() - 0.5) * 0.8).scale.set(1.15 + k() * 0.4, 0.85 + k() * 0.3, 0.8); }
  const branch = new THREE.Group(); branch.position.set(-1.5, 3.0, -1.2); scene.add(branch); { const b = cyl(branch, 0.05, 0.1, 2.4, M.dwood, 0.85, 0.62, 0.7, 7); b.rotation.set(0.62, 0, -1.2, 'YXZ'); b.rotation.set(0, -0.68, -1.12, 'YXZ'); for (const [x, y, z, s] of [[1.75, 1.18, 1.25, 0.34], [1.45, 1.22, 1.1, 0.4]]) add(branch, ico, M.leaf, x, y, z).scale.set(s, s * 0.55, s * 0.6); }
  // anvil: rigid and heavy, so it never squashes
  const anvil = new THREE.Group(); scene.add(anvil); box(anvil, 1.15, 0.24, 0.8, M.iron, 0, 0.12, 0); box(anvil, 0.55, 0.42, 0.5, M.iron, 0, 0.42, 0); box(anvil, 1.3, 0.36, 0.66, M.iron, 0.08, 0.78, 0); { const c = add(anvil, new THREE.ConeGeometry(0.17, 0.62, 14), M.iron, -0.85, 0.82, 0); c.rotation.z = H; }
  const crackT = canvasTex(256, 256, (g) => { const k = rng(6); g.strokeStyle = '#6b4630'; g.lineCap = 'round'; for (let i = 0; i < 11; i++) { let a = i / 11 * 6.28 + k() * 0.3, x = 128 + Math.cos(a) * 30, y = 128 + Math.sin(a) * 30; for (let j = 0; j < 4; j++) { g.lineWidth = 7 - j * 1.6; g.beginPath(); g.moveTo(x, y); a += (k() - 0.5) * 0.9; x += Math.cos(a) * 21; y += Math.sin(a) * 21; g.lineTo(x, y); g.stroke(); } } });
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.4), new THREE.MeshLambertMaterial({ map: crackT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); crack.rotation.x = -H; crack.position.set(2.15, 0.012, 0.2); crack.receiveShadow = true; scene.add(crack);

  const pt = canvasTex(160, 160, (g) => { const k = rng(4); for (let i = 0; i < 26; i++) { const a = k() * 6.3, d = k() * 40, x = 80 + Math.cos(a) * d, y = 80 + Math.sin(a) * d, c = g.createRadialGradient(x, y - 5, 0, x, y, 34); c.addColorStop(0, 'rgba(255,255,255,.55)'); c.addColorStop(0.7, 'rgba(235,225,235,.35)'); c.addColorStop(1, 'rgba(220,205,220,0)'); g.fillStyle = c; g.fillRect(0, 0, 160, 160); } });
  const puffs = Array.from({ length: 90 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: pt, depthWrite: false, transparent: true, color: '#e8c998' })); scene.add(m); return m; }); let pn = 0;
  // dust thrown out by a landing: fast at first, then dragged to a stop by the air
  const burst = (hit, x, n, power, seed = 1, z = 0.4) => { if (!(hit >= 0) || hit > 0.9) return; const k = rng(seed), u = hit / 0.9; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, d = (1 - Math.exp(-hit * 7)) * power * (0.4 + k() * 0.8), m = puffs[pn++]; if (!m) return; m.visible = true; m.position.set(x + s * d, 0.12 + u * power * 0.35 * k(), z + (k() - 0.5) * 0.5); m.scale.setScalar(power * (0.25 + u * 0.55)); m.material.opacity = 0.8 * (1 - u) ** 1.5; m.material.rotation = k() * 6; } };

  const flatP = (w, h, foot, px = 430) => { const f = new Flat(w, h, px, foot); f.mesh.receiveShadow = false; scene.add(f.mesh); return f; };
  const runner = flatP(3, 3.4, 0.12), judge = flatP(3, 3.4, 0.12), hat = flatP(1.3, 1.1, 0.3, 430), ap = Array.from({ length: 6 }, () => flatP(0.64, 0.64, 0.32, 450));
  const apple = (i, x, y, z, rot = 0, bite = 0, s = 0.82) => ap[i].draw(drawBall, { bite, bad: 0 }).at(x, z, y, s, rot);

  function poseRunner(t) {
    const x = walkX(t), j = F.jump(t - JUMP, UP, PREP), y = bodyY(t), h = hop(t, HOP.r), walking = t < STOP, air = j.y > 0.001;
    const p = { who: 'cheat', turn: 0.5, blink: 0, over: {} };
    // feet: driven by distance, so they stay planted; the walk ends with both feet down
    const trav = x + STRIDE * 6 + 0.0275 * STRIDE, ft = [0, 1].map((s) => F.foot(trav, s, STRIDE)), off = ft.map(([a], i) => a * 100 - (i ? 9.7 : -9.7));
    let bob = 92 - 3 - Math.min(...ft.map(([, up], i) => up ? 99 : Math.sqrt(94 ** 2 - off[i] ** 2) - 0)) + 3; bob = Math.max(0, bob);
    let feet = ft.map(([a, up]) => [a * 100, -up * 100, up ? (up * 1.4) : 0]);
    if (air) { const u = (t - OFF) / (LAND - OFF), tuck = Math.sin(Math.PI * clamp(u)); feet = [[lerp(lerp(37, -20, u), -4, tuck), 8 * tuck, 0.5 * tuck], [lerp(lerp(-37, 20, u), 14, tuck), -20 * tuck, 0.7 * tuck]]; bob = lerp(7, 0, u); }
    if (t >= LAND) { feet = [[-20, 0, 0], [20, 0, 0]]; bob = 0; }
    let hc = Math.exp(-Math.max(0, t - ANVIL - 0.39) * 9) * (t > ANVIL + 0.39 ? 0.5 : 0), catchD = t > CATCH ? (1 - F.spring(t - CATCH, 3, 0.4)) * 0.0 + Math.exp(-(t - CATCH) * 9) * 0.45 : 0, bonk = t > BONK ? Math.exp(-(t - BONK) * 8) * 0.55 : 0;
    const crouch = Math.max(j.crouch, hc, catchD, bonk); bob += crouch * 34;
    const speed = walking ? (walkX(t + 0.01) - walkX(t - 0.01)) / 0.02 : 0;
    p.lean = speed * 0.028 + j.crouch * 0.24; p.tilt = -p.lean * 0.4;
    // arms: counter-swing in the walk, back in the crouch, up for the apple, then a full throw
    const sw = Math.cos((trav / STRIDE) * Math.PI * 2) * clamp(speed / 1.6); p.hL = [-24 + sw * 34, -8 - Math.abs(sw) * 8]; p.hR = [24 - sw * 34, -8 - Math.abs(sw) * 8]; p.eL = 1; p.eR = speed > 0.4 ? 1 : -1; p.mood = 'calm';
    const mixA = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    // face: whistle while walking, stop, blink, look left, look up, spot the apple, grin
    p.talk = t < 1.4 ? 0.12 + 0.1 * Math.max(0, Math.sin(t * 9)) : 0; p.blink = [0.55, 1.72, 2.02, 3.6, CATCH + 0.42].some((b) => t >= b && t < b + 0.1) ? 1 : 0;
    p.turn = 0.5 - 0.42 * ramp(t, 1.62, 1.82) + 0.62 * ramp(t, 1.96, 2.12) - 0.2 * ramp(t, LAND, LAND + 0.3); p.up = -0.7 * ramp(t, 1.98, 2.14) * (1 - ramp(t, GRAB + 0.1, LAND + 0.2));
    if (t > 2.12) p.talk = 0.75 * F.spring(t - 2.12, 4, 0.5) * (t < 2.32 ? 1 : 0); if (t > 2.32) p.mood = 'grin'; if (t > OFF && t < GRAB) p.talk = 0.9;
    const back = ramp(t, JUMP, JUMP + 0.2), reach = ramp(t, OFF - 0.06, OFF + 0.2);
    p.hL = mixA(p.hL, [-50, -26], back); p.hR = mixA(p.hR, [-32, -14], back); if (reach > 0) { p.hR = mixA([-32, -14], [50, -126], reach); p.hL = mixA([-50, -26], [-50, -74], reach); p.eR = 1; }
    const down = ramp(t, GRAB + 0.1, LAND + 0.15); if (down > 0) { p.hR = mixA([50, -126], [50, -42], down); p.hL = mixA([-50, -74], [-36, -22], down); p.eR = down > 0.5 ? -1 : 1; }
    const wind = ramp(t, THROW - 0.5, THROW - 0.2), fling = clamp((t - (THROW - 0.09)) / 0.18), rest = ramp(t, THROW + 0.2, THROW + 0.6);
    if (wind > 0) { p.hR = mixA([50, -42], [-26, -22], wind); p.eR = -1; p.hL = mixA([-36, -22], [48, -76], wind); p.eL = -1; p.lean = -0.2 * wind; p.mood = 'smug'; bob += 5 * wind * (1 - rest); }
    if (fling > 0) { const f1 = fling < 0.5 ? mixA([-26, -22], [60, -96], fling * 2) : mixA([60, -96], [66, -84], fling * 2 - 1); p.hR = f1; p.hL = mixA([48, -76], [-44, -30], fling); p.lean = lerp(-0.2, 0.24, fling); p.eR = -1; p.mood = 'grin'; }
    if (rest > 0) { p.hR = mixA([66, -84], [34, -12], rest); p.hL = mixA([-44, -30], [-34, -12], rest); p.lean = lerp(0.24, 0, rest); p.eL = 1; p.mood = 'grin'; }
    if (t > HIT + 0.05) { p.mood = 'worry'; p.up = -1; }
    if (t > ANVIL) { const e = Math.exp(-(t - ANVIL) * 2.2); p.mood = 'shock'; p.hL = mixA([-34, -12], [-52, -92], e); p.hR = mixA([34, -12], [54, -92], e); p.eL = -1; p.eR = 1; if (e < 0.35) { p.eL = 1; p.eR = -1; } }
    if (h > 0) feet = feet.map(([a, b], i) => [a * 0.8, b - (i ? 6 : 0), 0.5]);
    if (t > CATCH) { p.up = -1 * (1 - ramp(t, CATCH + 0.25, CATCH + 0.4)); p.over = { hat: 'top' }; const g = ramp(t, CATCH + 0.2, CATCH + 0.45); p.mood = t < CATCH + 0.22 ? 'shock' : t < BONK ? 'smug' : t < BONK + 0.4 ? 'pain' : 'happy'; p.hL = mixA([-34, -12], [-42, -10], g); p.hR = mixA([34, -12], [42, -10], g); p.eL = 1; p.eR = -1; p.tilt = 0.1 * g; if (t > BONK + 0.4) p.talk = 0.45 + 0.4 * Math.sin((t - BONK) * 26); p.turn = 0.5 - 0.3 * ramp(t, CATCH + 0.5, CATCH + 0.6) + 0.3 * ramp(t, CATCH + 0.72, CATCH + 0.82); }
    const sq = F.squash(t > ANVIL + 0.4 ? t - ANVIL - 0.39 : t - LAND, 6, 0.6); p.sq = clamp((1 - sq.y) * 0.6, -0.1, 0.16);
    p.tilt += (1 - F.spring(t - LAND, 2.6, 0.3)) * (t > LAND ? 0.13 : 0) + (t > BONK ? (1 - F.spring(t - BONK, 3, 0.25)) * 0.16 : 0);
    p.jelly = jelly(t, { vx: F.drag(walkX, t, 0.1, 0.25), vy: F.drag(bodyY, t, 0.08, 0.4), hits: [[0.53, 0.05], [1.66, -0.07], [1.72, 0.06], [2.0, 0.05], [2.1, -0.1], [2.3, 0.1], [OFF, -0.08], [LAND, 0.12], [3.6, 0.04], [THROW - 0.45, 0.06], [THROW, -0.07], [HIT + 0.05, -0.06], [ANVIL, -0.1], [ANVIL + 0.39, 0.12], [CATCH, 0.13], [CATCH + 0.22, -0.06], [CATCH + 0.42, 0.06], [BONK, 0.17], [BONK + 0.38, -0.08], [BONK + 0.52, 0.07], [BONK + 0.64, -0.05]] });
    p.fL = feet[0]; p.fR = feet[1]; p.bob = bob;
    // scarf: every link points where the neck was a moment ago, plus a little droop
    const nx = Math.sin(p.lean) * 74, ny = -(92 - bob) - Math.cos(p.lean) * 74 * (1 - p.sq) + 3; let P = [-8, 0]; const sc = [[-8, 0]];
    for (let i = 1; i < 7; i++) { const g = i * 0.03, vx = F.drag(walkX, t, 0.03 + g, 2) * 7.5, vy = F.drag(bodyY, t, 0.03 + g, 2) * 7.5; let dx = vx - 0.6 + Math.sin(t * 5 - i * 0.8) * 0.12 * (1 + Math.abs(vx)), dy = -vy + 0.8 + Math.sin(t * 7 - i) * 0.12 * Math.abs(vx); const n = Math.hypot(dx, dy) || 1; P = [P[0] + (dx / n) * 12.5, P[1] + (dy / n) * 12.5]; sc.push([q(P[0]), q(P[1])]); }
    p.scarf = sc; p.neck = [q(nx), q(ny)]; for (const k of ['hL', 'hR', 'fL', 'fR']) p[k] = p[k].map((v, i) => (i < 2 ? q(v) : q(v, 40))); p.bob = q(bob, 4); p.turn = q(p.turn, 50); p.up = q(p.up, 20); p.talk = q(p.talk, 20); p.lean = q(p.lean, 200); p.tilt = q(p.tilt, 200); p.sq = q(p.sq, 100);
    runner.draw(drawRunner, p).at(x, 0.2, y);
    // where the right hand really is, for the apple
    const S = [0.66 * 23, -0.86 * 74], dx = p.hR[0] - S[0], dy = p.hR[1] - S[1], d = Math.min(1, 73.6 / Math.hypot(dx, dy)), hx = (S[0] + dx * d) * (1 + p.sq), hy = (S[1] + dy * d) * (1 - p.sq), c = Math.cos(p.lean), s = Math.sin(p.lean);
    return [x + (hx * c - hy * s) / 100, y + (92 - bob - (hx * s + hy * c)) / 100];
  }
  let relA = null; const handAt = (t) => poseRunner(t);

  return function render(frame) {
    const t = frame / FPS; pn = 0; relA ??= [...handAt(THROW), 0.3];
    const grabAt = handAt(GRAB), hand = handAt(t);
    // tree: pulled down with the apple, then springs back
    const pull = t > GRAB ? (1 - F.spring(t - GRAB, 2.6, 0.16)) * -0.09 : Math.sin(t * 1.7) * 0.006; branch.rotation.z = pull; crown.rotation.z = pull * 0.35; const thud = t > ANVIL ? (1 - F.spring(t - ANVIL, 3, 0.16)) * 0.03 : 0; crown.rotation.z += thud; branch.rotation.z += thud;
    // the thrown apple: on the branch, in the hand, along an arc, then off the hat and bouncing
    const T = F.arcTime(relA[1], A1[1], 3.4), hit0 = HIT; void TA;
    if (t < GRAB) apple(0, grabAt[0], grabAt[1] + 0.04 + Math.sin(t * 1.7) * 0.01, 0.3); else if (t < THROW) apple(0, hand[0], hand[1] + 0.05, 0.3); else if (t < hit0) { const u = (t - THROW) * (T / (hit0 - THROW)), a = F.arc(u, relA, A1, T); apple(0, a[0], a[1], 0.3, -u * 11); }
    else { const s = t - hit0, b = F.bounce(s, A1[1] - 0.17, 0.45), dx = 0.95 * (1 - Math.exp(-s * 1.5)); apple(0, A1[0] - dx, b.y + 0.17 + hop(t, 0.2) * (b.y ? 0 : 1), 0.45, dx * 5.4); if (b.hit < 0.5 && b.v > 4) burst(b.hit, A1[0] - 0.62, 4, 0.35, 5, 0.5); }
    // shaken loose: each falls and bounces on its own
    [[GRAB + 0.12, -1.0, 3.7, 0.55, -0.5], [GRAB + 0.3, 0.75, 4.05, -0.45, 0.55], [GRAB + 0.42, -0.45, 3.9, 0.75, -0.35]].forEach(([t0, x, h, z, roll], i) => { const s = t - t0, b = F.bounce(s, h, [0.45, 0.5, 0.4][i]), lt = F.fallTime(h), dx = s > lt ? roll * (1 - Math.exp(-(s - lt) * 2)) : 0; apple(i + 1, x + dx, b.y + 0.17 + (b.y || s < lt ? 0 : hop(t, [0.3, 0.42, 0.22][i])), z, -dx * 5.6); if (s < 0) ap[i + 1].mesh.visible = false; if (s > lt && s < lt + 0.5) burst(s - lt, x, 4, 0.3, i + 7, z + 0.1); });
    { const h = 7 - (HEAD + 0.47), s = t - (BONK - F.fallTime(h)), y0 = HEAD + 0.47; if (s < 0) ap[4].mesh.visible = false; else if (t < BONK) apple(4, 0.02, y0 + 0.14 + F.fall(s, h), 0.35, s * 3); else { const k = t - BONK, a = F.arc(k, [0.02, y0 + 0.14, 0.35], [0.95, 0.17, 0.5], F.arcTime(y0 + 0.14, 0.17, y0 + 0.6)); apple(4, a[0], a[1], a[2], -k * 9); } } ap[5].mesh.visible = false;

    // judge: loses the hat, recoils, is thrown up by the anvil, then glares
    { const s = t - HIT, rec = s > 0 ? 1 - F.spring(s, 2.2, 0.28) : 0, y = hop(t, HOP.j), land = t - ANVIL - 2 * Math.sqrt((2 * HOP.j) / F.G), sq = F.squash(land, 5, 0.8), after = t > ANVIL ? Math.exp(-(t - ANVIL) * 2) : 0;
      judge.draw(drawStick, { who: 'judge', jelly: jelly(t, { seed: 2, vy: F.drag((u) => hop(u, HOP.j), t, 0.08, 0.4), hits: [[HIT - 0.42, 0.05], [HIT, 0.15], [ANVIL, -0.1], [ANVIL + 0.34, 0.12], [CATCH, -0.07]] }), turn: s > 0.9 ? -0.6 : -0.5, up: s > 0 && s < 1.6 ? -1 : 0, blink: t > HIT - 0.42 && t < HIT - 0.32 ? 1 : 0, mood: s < 0 ? 'smug' : t < CATCH ? 'shock' : 'pain', over: s >= 0 ? { hat: null } : {}, lean: q(rec * 0.16, 200), tilt: q(rec * 0.22, 200), sq: q(clamp((1 - sq.y) * 0.5, -0.08, 0.12), 100), bob: q(land > 0 ? Math.exp(-land * 9) * 14 : 0), hL: s < 0 ? [-40, -16] : [q(lerp(-46, -56, after)), q(lerp(-26, -84, Math.max(after, Math.exp(-s * 2))))], hR: s < 0 ? [40, -16] : [q(lerp(46, 56, after)), q(lerp(-26, -84, Math.max(after, Math.exp(-s * 2))))], eL: 1, eR: -1, fL: [-22, y > 0 ? 4 : 0, 0], fR: [20, y > 0 ? -3 : 0, 0] }).at(JX, 0.1, y); }
    // hat: light, so it floats and tumbles, and lands on the wrong head
    if (t >= HIT && t < CATCH) { const s = t - HIT, a = F.arc(s, [JX, HATY, 0.25], [0.0, HEAD, 0.25], TH, HG); hat.draw(drawHat, { r: 37 }).at(a[0], a[2], a[1], 1, (s / TH) * Math.PI * 4); } else hat.mesh.visible = false;

    // anvil
    { const s = t - (ANVIL - F.fallTime(AH)), b = F.bounce(s, AH, 0.07); anvil.visible = s > 0; anvil.position.set(2.15, b.y - (t > ANVIL ? 0.07 : 0), 0.1); anvil.rotation.z = t > ANVIL ? 0.05 * F.spring(t - ANVIL, 4, 0.4) : 0; crack.visible = t >= ANVIL; burst(t - ANVIL, 2.15, 26, 1.5, 3, 0.7); }
    burst(t - LAND, 0, 10, 0.65, 2); burst(t - ANVIL - 2 * Math.sqrt((2 * HOP.r) / F.G), 0, 6, 0.45, 11); burst(t - ANVIL - 2 * Math.sqrt((2 * HOP.j) / F.G), JX, 6, 0.45, 12);
    // heel dust: one small puff at the spot where each foot comes down
    for (let k = 0; k < 8; k++) { const xk = -(k * STRIDE) / 2 - 0.0275 * STRIDE, u = 1 - (-xk / D) ** (1 / 1.55), tk = u * STOP; if (xk > -D && t > tk && t < tk + 0.5) burst(t - tk, xk + 0.41, 3, 0.22, k + 20); }
    for (; pn < puffs.length; pn++) puffs[pn].visible = false;

    const { look: Lk, pos, d, roll } = cameraAt(shots, t), sk = F.shake(t - ANVIL, 0.32), sk2 = F.shake(t - LAND, 0.05); const ax = sk[0] + sk2[0], ay = sk[1] + sk2[1]; pos.x += ax + Math.sin(t * 1.1) * 0.015; pos.y += ay + Math.sin(t * 1.5) * 0.012; Lk.x += ax; Lk.y += ay;
    cam.position.copy(pos); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(Lk); cam.updateMatrixWorld();
    const ext = clamp(d * 0.95, 6, 20); key.target.position.set(Lk.x, 0.5, -ext * 0.12); key.position.copy(key.target.position).addScaledVector(V([-6, 9, 8]).normalize(), 45); key.target.updateMatrixWorld(); Object.assign(key.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 5, far: 95 }); key.shadow.camera.updateProjectionMatrix(); clouds.position.x = t * 0.4;
    post(scene, cam, { focus: Math.max(2.5, d), tint: new THREE.Color('#fffaf4'), lift: new THREE.Color(0.02, 0.012, 0.07), frame });
  };
}
void INK;
