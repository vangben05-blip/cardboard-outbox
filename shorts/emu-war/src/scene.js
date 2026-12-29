// The whole film: one long outback strip, sets along x, camera and acting keyed to narration seconds.
import * as THREE from 'three';
import { Flat, flatGeo, flatMat, canvasTex, painted, planks, rng, clamp, lerp, smooth, ramp, pop, INK, drawMan, drawEmu, drawBang, drawPuff, drawFlash, drawClick, drawCloud, drawRoo, wheatTex } from './art.js';
import { makePost } from './post.js';

export const FPS = 30, DURATION = 54;
const V = (a) => new THREE.Vector3(...a);
const GLIDE = 23 / FPS;

// t: start, a/b: camera from -> to, la/lb: look from -> to, mood
export const SHOTS = [
  { t: 0, a: [0, 1.9, 10.2], b: [0, 1.75, 8.8], la: [0.05, 1.0, 0], lb: [0.05, 1.05, 0], mood: 'day' },
  { t: 3.72, a: [30, 3.6, 13.5], b: [31.5, 3.2, 11.5], la: [30.6, 0.9, 0], lb: [32, 0.9, 0], mood: 'day' },
  { t: 8.45, a: [60, 1.8, 7.4], b: [60, 1.7, 6.6], la: [60, 1.0, 0], lb: [60, 1.05, 0], mood: 'day' },
  { t: 9.85, a: [66, 2.3, 11.5], b: [66.1, 2.0, 9.6], la: [66, 0.75, 0], lb: [66.1, 0.8, 0], mood: 'day' },
  { t: 13.7, a: [66, 1.95, 5.4], b: [66, 1.92, 4.8], la: [66, 1.35, 0], lb: [66, 1.38, 0], mood: 'day' },
  { t: 14.75, a: [97.2, 2.3, 13], b: [97.6, 2.2, 12], la: [97.2, 0.8, 0], lb: [97.7, 0.8, 0], mood: 'day' },
  { t: 16.9, a: [129.3, 2.6, 12], b: [129.7, 2.1, 9.6], la: [129.3, 0.7, 0], lb: [129.7, 0.8, 0], mood: 'day' },
  { t: 20.45, a: [129.6, 1.8, 8.2], b: [129.6, 1.7, 7.4], la: [129.6, 0.85, 0], lb: [129.6, 0.9, 0], mood: 'day' },
  { t: 21.85, a: [163.2, 2.6, 13], b: [186.7, 2.2, 12], la: [163.5, 0.8, 0], lb: [187, 0.8, 0], mood: 'day', linear: true },
  { t: 25.1, a: [220, 11, 25], b: [220, 9.6, 21], la: [220, 0, -2], lb: [220, 0, -2], mood: 'night' },
  { t: 30.0, a: [240, 2.7, 11], b: [240.1, 2.2, 8.8], la: [240, 0.95, 0], lb: [240.1, 1.1, 0], mood: 'night' },
  { t: 34.65, a: [240.9, 2.1, 10.4], b: [240.95, 2.0, 9.8], la: [240.9, 0.95, 0], lb: [240.95, 1.0, 0], mood: 'night' },
  { t: 37.45, a: [270, 1.9, 8.2], b: [270, 1.8, 7.2], la: [270, 0.8, 0], lb: [270, 0.85, 0], mood: 'gold' },
  { t: 40.1, a: [270, 4.6, 11], b: [270, 6.2, 13], la: [270, 0.3, -3], lb: [270, 0.2, -5], mood: 'gold' },
  { t: 42.35, a: [300, 2.4, 12], b: [300, 2.2, 11], la: [300, 0.8, 0], lb: [300, 0.85, 0], mood: 'dusk' },
  { t: 44.3, a: [320, 2.2, 10.6], b: [320, 2.0, 9.8], la: [320, 0.75, 0], lb: [320, 0.8, 0], mood: 'dusk' },
  { t: 45.7, a: [337, 1.95, 6.2], b: [337, 1.9, 5.4], la: [337, 1.2, 0], lb: [337, 1.22, 0], mood: 'dusk' },
  { t: 47.0, a: [350, 3.0, 15], b: [350, 2.8, 12.4], la: [350, 1.95, -0.8], lb: [350, 1.85, -0.6], mood: 'dusk' },
];
for (const s of SHOTS) if (s.a[1] < 4) { s.la[1] += 0.27; s.lb[1] += 0.27; } // lift the frame: captions sit under the feet
const MOODS = {
  day: { key: '#ffe3ad', ki: 3.5, fill: '#7fa4ff', fi: 1.45, top: '#1f8fe0', bot: '#bfeaf2', fog: '#a9d6e4', dir: [-6, 9, 7], tint: '#fffaf2', lift: [0.02, 0.01, 0.07], sun: '#fff3b0', sunP: [-16, 26] },
  night: { key: '#b8d0ff', ki: 3.1, fill: '#4a5cf0', fi: 1.7, top: '#101c78', bot: '#4a7ae0', fog: '#3558c8', dir: [5, 9, 5], tint: '#e2ecff', lift: [0.025, 0.02, 0.09], sun: '#fdf6d8', sunP: [9, 27] },
  gold: { key: '#ffe2b4', ki: 3.4, fill: '#8a90ff', fi: 1.35, top: '#3a8fd8', bot: '#ffe7b8', fog: '#ecd6b6', dir: [-7, 7, 6], tint: '#fff6ea', lift: [0.04, 0.01, 0.08], sun: '#fff0a8', sunP: [-13, 22] },
  dusk: { key: '#ffc795', ki: 3.2, fill: '#8a5cf0', fi: 1.5, top: '#5a3fb0', bot: '#ffb469', fog: '#e59a80', dir: [-8, 5.5, 6], tint: '#f6f0ff', lift: [0.05, 0.005, 0.1], sun: '#ffe07a', sunP: [-7, 13] },
};
for (const m of Object.values(MOODS)) { for (const k of ['key', 'fill', 'top', 'bot', 'fog', 'tint', 'sun']) m[k] = new THREE.Color(m[k]); m.dir = V(m.dir); m.lift = new THREE.Color(...m.lift); }

export function buildFilm(canvas, W, H) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const post = makePost(renderer, W, H);
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#fff', 30, 95);
  const cam = new THREE.PerspectiveCamera(38, W / H, 1, 400);
  const key = new THREE.DirectionalLight('#fff', 3); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.03;
  scene.add(key, key.target);
  const hemi = new THREE.HemisphereLight('#fff', '#b0643c', 1.4); scene.add(hemi);
  const lamp = new THREE.PointLight('#ffb04a', 0, 9, 1.2); scene.add(lamp);

  const bands = new THREE.DataTexture(new Uint8Array([95, 175, 255].flatMap((v) => [v, v, v, 255])), 3, 1);
  bands.magFilter = bands.minFilter = THREE.NearestFilter; bands.needsUpdate = true;
  const toon = (map, color = '#fff') => new THREE.MeshToonMaterial({ map, color, gradientMap: bands });
  const M = {
    wood: toon(planks('#b8733a', ['#d9964f', '#8f5228', '#c98544'], 4)),
    redwood: toon(planks('#c4442f', ['#e0644a', '#96301f', '#d25238'], 6)),
    green: toon(planks('#4f7d45', ['#6c9b55', '#38603a', '#7faa5c'], 3)),
    crate: toon(planks('#c98a42', ['#e6ab5c', '#a0652c', '#d89a4e'], 4)),
    roof: toon(canvasTex(256, 256, (g) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#8fa8bd' : '#6d879f'; g.fillRect(i * 16, 0, 16, 256); g.fillStyle = '#3c4d6b'; g.fillRect(i * 16, 0, 2, 256); } const r = rng(4); for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(190,90,40,.35)'; g.fillRect(r() * 256, r() * 256, 5 + r() * 14, 10 + r() * 40); } })),
    metal: toon(painted('#5d6b82', ['#8594ab', '#434e66', '#6f7f98'], { n: 160, len: 60 })),
    dark: toon(painted('#3a3548', ['#544d66', '#292538'], { n: 120 })),
    leaf: toon(painted('#5f9a3c', ['#86bd4a', '#3f7434', '#a5cf58'], { n: 420, len: 16, wid: 9 })),
    bush: toon(painted('#7a9c3a', ['#a5c14b', '#56762e', '#c1d162'], { n: 420, len: 16, wid: 9 })),
    bark: toon(painted('#d9b48c', ['#f0d3ae', '#a97c58', '#c49a70'], { n: 200, len: 50, ang: 1.57 })),
    rock: toon(painted('#c4693f', ['#e08a58', '#98482e', '#d1794a'], { n: 260, len: 30, wid: 8 })),
    mesa: toon(painted('#cf5f38', ['#e88350', '#a8432e', '#d97345'], { n: 260, len: 70, wid: 9 })),
    white: toon(painted('#f3ead6', ['#fffaf0', '#d9cbb0'], { n: 120 })),
  };
  const mesh = (geo, mat, x, y, z, parent = scene, shadow = true) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
  };
  const box = (w, h, d, mat, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, p);
  const cyl = (r1, r2, h, mat, x, y, z, p, n = 12) => mesh(new THREE.CylinderGeometry(r1, r2, h, n), mat, x, y, z, p);

  // one group per set, hidden when the camera is far away
  const sets = []; const set = (x) => { const g = new THREE.Group(); g.userData.x = x; scene.add(g); sets.push(g); return g; };

  /* ground, sky, hills */
  const gt = painted('#c67a50', ['#d99467', '#ad6243', '#e0a878', '#a05a42'], { size: 512, n: 900, len: 26, wid: 5, repeat: [90, 26] });
  const ground = mesh(new THREE.PlaneGeometry(720, 208), toon(gt), 180, 0, -40, scene, false); ground.rotation.x = -Math.PI / 2;
  const skyU = { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() } };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(500, 200), new THREE.ShaderMaterial({ uniforms: skyU, depthWrite: false, vertexShader: 'varying float y; void main(){ y=(modelMatrix*vec4(position,1.)).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float y; uniform vec3 top,bot; void main(){ gl_FragColor=vec4(mix(bot,top,smoothstep(0.,42.,y)),1.); }' }));
  sky.renderOrder = -2; scene.add(sky);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(3.6, 40), new THREE.MeshBasicMaterial({ fog: false, depthWrite: false })); sun.renderOrder = -1; scene.add(sun);
  const R = rng(21);
  for (let x = -50; x < 420; x += 13 + R() * 9) {
    const h = 4 + R() * 7, w = 6 + R() * 8;
    const m = mesh(new THREE.CylinderGeometry(w * 0.72, w, h, 9, 1), M.mesa, x, h / 2 - 0.3, -58 - R() * 14, scene, false); m.rotation.y = R() * 3; m.scale.z = 0.5;
  }
  const stars = new THREE.Group(); scene.add(stars); const starMat = new THREE.MeshBasicMaterial({ color: '#fff6d0', fog: false, transparent: true, depthWrite: false }); const sr = rng(66);
  for (let i = 0; i < 90; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.1 + sr() * 0.22, 4), starMat); m.position.set((sr() - 0.5) * 70, 9 + sr() * 38, 0); m.renderOrder = -1; stars.add(m); }
  const cloud = new Flat(4, 2, 128, 0.1, false).draw(drawCloud); const clouds = [];
  for (let i = 0; i < 34; i++) { const m = new THREE.Mesh(cloud.mesh.geometry, cloud.mesh.material); m.position.set(-40 + i * 13.5, 15 + R() * 17, -80 - R() * 4); m.scale.setScalar(3 + R() * 3); scene.add(m); clouds.push([m, m.position.x]); }

  /* vegetation */
  const wt = wheatTex(); const wheatMat = new THREE.MeshLambertMaterial({ map: wt, alphaTest: 0.5, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: wt, emissiveIntensity: 0.12 });
  const wind = { value: 0 };
  wheatMat.onBeforeCompile = (s) => { s.uniforms.wind = wind; s.vertexShader = 'uniform float wind;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec4 ip=instanceMatrix*vec4(0.,0.,0.,1.); transformed.x+=sin(wind*2.2+ip.x*.7+ip.z*.4)*.13*position.y;'); };
  const wheatGeo = new THREE.PlaneGeometry(1.3, 1.2).translate(0, 0.58, 0);
  const wheat = (g, x0, x1, z0, z1, n, seed = 1, skip) => {
    const r = rng(seed), im = new THREE.InstancedMesh(wheatGeo, wheatMat, n), m = new THREE.Matrix4(); let k = 0;
    for (let i = 0; i < n; i++) {
      const row = Math.floor(r() * ((z1 - z0) / 0.7)), x = lerp(x0, x1, r()), z = z1 - row * 0.7 - r() * 0.12; const s = 0.8 + r() * 0.45;
      if (skip && skip(x, z)) continue;
      m.compose(V([x, 0, z]), new THREE.Quaternion(), V([s, s, s])); im.setMatrixAt(k++, m);
    }
    im.count = k; im.receiveShadow = true; im.frustumCulled = false; g.add(im);
  };
  const blob = new THREE.IcosahedronGeometry(1, 1);
  const tree = (g, x, z, s = 1, seed = 1) => {
    const r = rng(seed), t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); g.add(t);
    cyl(0.13, 0.24, 3, M.bark, 0, 1.5, 0, t, 8).rotation.z = (r() - 0.5) * 0.2;
    for (const d of [-1, 1]) { const b = cyl(0.07, 0.12, 1.5, M.bark, d * 0.45, 2.9, 0, t, 7); b.rotation.z = -d * 0.75; }
    for (const d of [-1, 1]) mesh(blob, M.leaf, d * 0.95, 3.35, 0.1, t).scale.set(0.8, 0.55, 0.7);
    for (let i = 0; i < 7; i++) { const b = mesh(blob, M.leaf, (r() - 0.5) * 3, 3.5 + r() * 1.3, (r() - 0.5) * 1.4, t); b.scale.set(0.75 + r() * 0.45, 0.5 + r() * 0.25, 0.7); b.rotation.y = r() * 6; }
  };
  const bush = (g, x, z, s = 1) => { for (const [dx, dy, k] of [[-0.55, 0.3, 0.6], [0.1, 0.45, 0.75], [0.7, 0.28, 0.55]]) { const b = mesh(blob, M.bush, x + dx * s, dy * s, z, g); b.scale.set(k * s, k * s * 0.85, k * s * 0.7); } };
  const rock = (g, x, z, s = 1) => { const b = mesh(new THREE.DodecahedronGeometry(0.5, 0), M.rock, x, 0.2 * s, z, g); b.scale.set(s * 1.3, s * 0.8, s); b.rotation.set(0.4, x, 0.2); return b; };
  const fence = (g, x0, x1, z) => { for (let x = x0; x <= x1; x += 1.7) { box(0.16, 1.15, 0.16, M.wood, x, 0.55, z, g); if (x + 1.7 <= x1 + 0.01) for (const y of [0.45, 0.88]) box(1.7, 0.13, 0.08, M.wood, x + 0.85, y, z, g); } };
  const fans = [];
  const mill = (g, x, z, s = 1) => {
    const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); g.add(t);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = box(0.12, 5.2, 0.12, M.metal, a * 0.38, 2.5, b * 0.38, t); l.rotation.z = a * 0.1; l.rotation.x = -b * 0.1; }
    for (const y of [1, 2.2, 3.4]) box(1.1 - y * 0.17, 0.09, 0.09, M.metal, 0, y, 0.4 - y * 0.05, t);
    const f = new THREE.Group(); f.position.set(0, 5.2, 0.4); t.add(f);
    for (let i = 0; i < 12; i++) { const b = box(0.3, 1.15, 0.04, i % 2 ? M.white : M.redwood, Math.sin(i * 0.5236) * 0.85, Math.cos(i * 0.5236) * 0.85, 0, f); b.rotation.set(0, 0.35, -i * 0.5236, 'ZYX'); }
    cyl(0.16, 0.16, 0.2, M.dark, 0, 0, 0, f).rotation.x = Math.PI / 2; box(0.9, 0.5, 0.05, M.redwood, 0.1, 5.25, -0.7, t).rotation.y = 1.2; fans.push(f);
  };
  const house = (g, x, z, s = 1) => {
    const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); g.add(t);
    box(4.4, 2.2, 3, M.redwood, 0, 1.1, 0, t); const r = mesh(new THREE.CylinderGeometry(0.02, 2.6, 1.5, 4, 1), M.roof, 0, 2.9, 0, t); r.rotation.y = Math.PI / 4; r.scale.set(1.5, 1, 1.15);
    box(0.8, 1.6, 0.1, M.wood, -0.9, 0.8, 1.53, t); box(0.9, 0.8, 0.1, M.dark, 0.9, 1.25, 1.53, t); box(1.1, 0.12, 0.2, M.white, 0.9, 0.8, 1.56, t);
    box(4.8, 0.12, 1.4, M.roof, 0, 2.05, 2.1, t).rotation.x = 0.2; for (const q of [-2.2, 2.2]) box(0.12, 2, 0.12, M.white, q, 1, 2.7, t);
    cyl(0.75, 0.75, 1.8, M.roof, 3.2, 0.9, 0.4, t, 16);
  };
  const gun = (g, x, z, y = 0, dir = 1) => {     // drum-fed gun on a tripod
    const t = new THREE.Group(); t.position.set(x, y, z); t.scale.x = dir; g.add(t);
    for (const [a, b] of [[-0.35, 0.25], [0.35, 0.25], [0, -0.4]]) { const l = cyl(0.03, 0.035, 0.72, M.dark, a * 0.5, 0.31, b * 0.5, t, 6); l.rotation.z = a * 1.4; l.rotation.x = -b * 1.4; }
    const b = new THREE.Group(); b.position.y = 0.68; t.add(b);
    const c = cyl(0.095, 0.095, 0.85, M.metal, 0.45, 0, 0, b); c.rotation.z = Math.PI / 2; const c2 = cyl(0.04, 0.05, 0.3, M.dark, 0.98, 0, 0, b); c2.rotation.z = Math.PI / 2;
    box(0.5, 0.15, 0.13, M.dark, -0.1, 0, 0, b); cyl(0.24, 0.24, 0.1, M.metal, 0.02, 0.14, 0, b, 16); box(0.38, 0.17, 0.08, M.wood, -0.5, -0.05, 0, b).rotation.z = 0.15;
    t.userData.b = b; return t;
  };
  const label = (w, h, text, size, bg = '#e8b768', fg = INK, sub) => new THREE.MeshLambertMaterial({ map: canvasTex(w * 200, h * 200, (g, W2, H2) => {
    g.fillStyle = bg; g.fillRect(0, 0, W2, H2); const r = rng(8); for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(120,60,20,.13)'; g.fillRect(r() * W2, r() * H2, 60 + r() * 160, 3); }
    g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(10, 10, W2 - 20, H2 - 20); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = size + 'px Lucky'; g.fillText(text, W2 / 2, H2 * (sub ? 0.42 : 0.55)); if (sub) { g.font = size * 0.5 + 'px Lucky'; g.fillText(sub, W2 / 2, H2 * 0.76); } }) });
  const sign = (g, x, z, w, h, y, mat) => { for (const d of [-1, 1]) box(0.14, y + h / 2, 0.14, M.wood, x + d * w * 0.33, (y + h / 2) / 2, z - 0.1, g); box(w, h, 0.12, M.wood, x, y, z, g); mesh(new THREE.PlaneGeometry(w * 0.95, h * 0.9), mat, x, y, z + 0.075, g); };
  const crate = (g, x, z, s = 1) => { box(1.5 * s, 0.95 * s, 0.9 * s, M.crate, x, 0.475 * s, z, g); for (const d of [-1, 1]) box(0.14 * s, 1.0 * s, 0.98 * s, M.wood, x + d * 0.72 * s, 0.49 * s, z, g); mesh(new THREE.PlaneGeometry(1.2 * s, 0.68 * s), label(1.8, 1.02, '10,000', 88, '#f0c477', '#8a1f1c', 'BULLETS'), x, 0.48 * s, z + 0.46 * s, g); };

  /* flat actors */
  const man = (g, w = 2.4) => { const f = new Flat(w, 2.9, 320); g.add(f.mesh); return f; };
  const emu = (g) => { const f = new Flat(3, 2.75, 320); g.add(f.mesh); return f; };
  const prop = (g, fn, p = {}, w = 1.7, h = 1.3) => { const f = new Flat(w, h, 220, 0.1, false); f.draw(fn, p); g.add(f.mesh); f.mesh.visible = false; return f; };
  // crowd poses are drawn once, then shared
  const bake = (p) => { const f = new Flat(3, 2.75, 150); f.draw(drawEmu, p); return f.mesh.material; };
  const POSE = { run: [[], []], eat: [[], []], stand: [[], []] };
  for (const flip of [0, 1]) {
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; POSE.run[flip].push(bake({ flip: !!flip, run: a, amp: 0.95, bob: -Math.abs(Math.sin(a)) * 9, neck: 0.5 + Math.sin(a * 2) * 0.2 })); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; POSE.eat[flip].push(bake({ flip: !!flip, dip: 0.92 + Math.sin(a) * 0.08, beak: i % 2 })); POSE.stand[flip].push(bake({ flip: !!flip, neck: Math.sin(a) * 0.35, blink: i === 5 ? 1 : 0, tilt: Math.sin(a) * 0.08 })); }
  }
  const eg = flatGeo(3, 2.75, 0.15);
  const crowd = (g, n, seed) => { const r = rng(seed); return Array.from({ length: n }, () => { const m = new THREE.Mesh(eg, POSE.stand[0][0]); m.castShadow = true; g.add(m); return { m, u: r(), v: r(), w: r(), q: r() }; }); };
  const put = (e, pose, ph, flip, x, z, s = 1, y = 0) => { const L = POSE[pose][flip ? 1 : 0]; e.m.material = L[((Math.floor(ph * L.length) % L.length) + L.length) % L.length]; e.m.position.set(x, y, z); e.m.scale.setScalar(s); };
  const blinkAt = (t, o = 0) => ((t + o) % 2.7 < 0.11 ? 1 : 0);
  const q = (x, n = 24) => Math.round(x * n) / n;

  /* ---------- set 1: the bird won ---------- */
  const s1 = set(0); wheat(s1, -9, 9, -13, -3.2, 420, 2); fence(s1, -8.5, 8.5, -2.4); mill(s1, 1.9, -8, 0.95); tree(s1, -4.2, -7, 1.25, 4); rock(s1, 1.5, 1.6, 0.5); rock(s1, -1.7, -1.2, 0.7);
  const a1 = { e: emu(s1), s: man(s1, 3.2), fl: prop(s1, drawFlash, {}, 1.8, 1.4), c: crowd(s1, 9, 3) };
  /* ---------- set 2: 20,000 emus ---------- */
  const s2 = set(33); wheat(s2, 18, 50, -20, -1.6, 900, 5, (x, z) => z > -9 && z < -2.4 ? (x * 7.3 % 1) > 0.25 : false); house(s2, 33.6, -15, 1.25); mill(s2, 29.3, -13, 1.15); tree(s2, 38, -12, 1.3, 9); sign(s2, 32.4, 2.4, 1.5, 0.75, 1.0, label(1.5, 0.75, '1932', 104));
  const a2 = { c: crowd(s2, 64, 11), h: [emu(s2), emu(s2)] };
  /* ---------- set 3: farmer, army ---------- */
  const s3 = set(63); wheat(s3, 52, 74, -14, -3, 620, 6); house(s3, 58.4, -8.5, 0.95); fence(s3, 55, 72.2, -2.2); tree(s3, 68.6, -8, 1.3, 12); crate(s3, 66, 1.5, 0.95); gun(s3, 64.95, 0.7); gun(s3, 67.05, 0.7, 0, -1);
  const a3 = { f: man(s3), s: [man(s3), man(s3)], o: man(s3) };
  /* ---------- set 4: scatter ---------- */
  const s4 = set(97); wheat(s4, 86, 109, -16, -4, 560, 7); tree(s4, 94, -8, 1.3, 14); mill(s4, 99.3, -11, 1); rock(s4, 96.4, 2.2, 0.6); const g4 = gun(s4, 96.0, 0.25);
  const a4 = { s: man(s4), c: crowd(s4, 12, 17), h: emu(s4), fl: prop(s4, drawFlash, {}, 1.8, 1.4) };
  /* ---------- set 5: ambush at the dam ---------- */
  const s5 = set(130); wheat(s5, 119, 141, -22, -12, 380, 8); tree(s5, 126.6, -7, 1.35, 3); tree(s5, 134.5, -10, 1.2, 7); bush(s5, 128.55, 0.75, 0.95); bush(s5, 127.2, 0.4, 1.0); rock(s5, 131.9, 1.6, 0.6);
  const dam = mesh(new THREE.CircleGeometry(3.4, 40), toon(painted('#2f8fc4', ['#56b6e0', '#1f6fa6', '#8fdcf0'], { n: 200, len: 60, wid: 5 })), 130.9, 0.02, -4.2, s5, false); dam.rotation.x = -Math.PI / 2; dam.scale.y = 0.6;
  const g5 = gun(s5, 129.2, 0.35);
  const a5 = { s: [man(s5), man(s5)], h: [emu(s5), emu(s5)], c: crowd(s5, 30, 23), pf: prop(s5, drawPuff), ck: prop(s5, drawClick, {}, 2.2, 1.0) };
  /* ---------- set 6: truck ---------- */
  const s6 = set(176); wheat(s6, 152, 200, -16, -4, 1000, 9); for (let i = 0; i < 6; i++) tree(s6, 158 + i * 7, -7 - (i % 2) * 3, 1.15, 30 + i); fence(s6, 152, 200, -3); for (let i = 0; i < 9; i++) rock(s6, 158 + i * 4.1, 1.9 + (i % 3) * 0.5, 0.35 + (i % 2) * 0.2);
  const makeTruck = (g) => {
    const t = new THREE.Group(); g.add(t); const b = new THREE.Group(); t.add(b);
    box(3.1, 0.2, 1.3, M.dark, 0, 0.62, 0, b); box(1.75, 0.45, 1.4, M.green, -0.68, 0.92, 0, b); box(0.95, 0.95, 1.3, M.green, 0.62, 1.15, 0, b); box(1.05, 0.1, 1.42, M.green, 0.62, 1.66, 0, b);
    box(0.55, 0.42, 1.34, M.dark, 0.64, 1.32, 0, b); box(0.85, 0.55, 1.05, M.green, 1.45, 0.95, 0, b); box(0.08, 0.5, 0.9, M.metal, 1.9, 0.95, 0, b); for (const z of [-0.42, 0.42]) { const l = cyl(0.14, 0.14, 0.12, M.white, 1.93, 1.18, z, b); l.rotation.z = Math.PI / 2; }
    const wh = []; for (const x of [-1.05, 1.35]) for (const z of [-0.66, 0.66]) { const w = new THREE.Group(); w.position.set(x, 0.4, z); t.add(w); const o = cyl(0.4, 0.4, 0.2, M.dark, 0, 0, 0, w, 18); o.rotation.x = Math.PI / 2; const h = cyl(0.2, 0.2, 0.23, M.crate, 0, 0, 0, w, 12); h.rotation.x = Math.PI / 2; box(0.62, 0.07, 0.22, M.wood, 0, 0, 0, w); wh.push(w); }
    return { t, b, wh };
  };
  const tr6 = makeTruck(s6); gun(tr6.b, -0.25, 0, 1.12);
  const a6 = { s: new Flat(2.4, 2.9, 320), h: [emu(s6), emu(s6), emu(s6)], c: crowd(s6, 14, 31), pf: Array.from({ length: 7 }, () => prop(s6, drawPuff, { c: '#f0b27a' })) }; tr6.b.add(a6.s.mesh);
  /* ---------- set 7: night, the army splits ---------- */
  const s7 = set(220); wheat(s7, 204, 236, -30, -19, 700, 10); tree(s7, 214.6, -13, 1.4, 41); tree(s7, 226, -11, 1.4, 42); rock(s7, 223.5, 7, 0.9); rock(s7, 216, 8, 0.8);
  const a7 = { c: crowd(s7, 70, 37) };
  const LOOK = [[-2.1, 3.7], [2.1, 3.0], [0, -0.6], [-3.2, -6.2], [3.3, -7.0]];
  /* ---------- set 8: the lookout ---------- */
  const s8 = set(240); wheat(s8, 229, 252, -15, -5, 560, 12); tree(s8, 236.8, -6.5, 1.35, 51); tree(s8, 244, -8, 1.2, 52); const rk = rock(s8, 240, -0.4, 1.7); rk.scale.set(2.0, 1.5, 1.5); bush(s8, 242.45, 0.9, 0.85);
  const a8 = { h: emu(s8), s: man(s8), c: crowd(s8, 9, 43), b: prop(s8, drawBang, {}, 1.5, 1.5) };
  const lantern = new THREE.Group(); s8.add(lantern); cyl(0.09, 0.11, 0.2, new THREE.MeshBasicMaterial({ color: '#ffd97a' }), 0, 0, 0, lantern); cyl(0.12, 0.12, 0.05, M.dark, 0, 0.13, 0, lantern); cyl(0.13, 0.13, 0.05, M.dark, 0, -0.13, 0, lantern);
  /* ---------- set 9: ten thousand vs twenty thousand ---------- */
  const s9 = set(270); wheat(s9, 252, 288, -46, -34, 700, 13); crate(s9, 270.55, 0.5, 1.15); tree(s9, 264.6, -9, 1.2, 61); tree(s9, 275.6, -14, 1.2, 62);
  const a9 = { s: man(s9), c: crowd(s9, 170, 47) };
  /* ---------- set 10: army goes home ---------- */
  const s10 = set(300); wheat(s10, 288, 313, -16, -5, 620, 14); tree(s10, 296.4, -7, 1.35, 71); fence(s10, 289, 311, -3.2); mill(s10, 303, -11, 1.1);
  const tr10 = makeTruck(s10); const a10 = { s: [new Flat(2.4, 2.9, 320), new Flat(2.4, 2.9, 320)], h: [emu(s10), emu(s10)], pf: Array.from({ length: 5 }, () => prop(s10, drawPuff, { c: '#e08a5c' })) }; for (const s of a10.s) tr10.b.add(s.mesh);
  /* ---------- set 11: dinner ---------- */
  const s11 = set(320); wheat(s11, 309, 332, -14, -3.4, 640, 15); house(s11, 323, -10, 1); tree(s11, 316, -7, 1.2, 81);
  box(2.5, 0.12, 1.0, M.wood, 320, 0.82, 0.5, s11); for (const x of [-1.05, 1.05]) box(0.12, 0.8, 0.8, M.wood, 320 + x, 0.4, 0.5, s11); box(0.7, 0.03, 1.03, M.redwood, 320, 0.885, 0.5, s11);
  for (const x of [-0.72, 0.72]) { cyl(0.32, 0.24, 0.06, M.white, 320 + x, 0.92, 0.65, s11, 20); for (let i = 0; i < 3; i++) { const w = mesh(new THREE.PlaneGeometry(0.42, 0.42), wheatFlat(wt), 320 + x + (i - 1) * 0.1, 1.12, 0.62 + i * 0.03, s11); w.rotation.z = (i - 1) * 0.5; } }
  cyl(0.05, 0.07, 0.32, M.white, 320, 1.05, 0.6, s11); mesh(new THREE.SphereGeometry(0.05, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffd96a' }), 320, 1.27, 0.6, s11, false).scale.y = 1.7;
  const a11 = { h: [emu(s11), emu(s11)] };
  /* ---------- set 12: the logo ---------- */
  const s12 = set(350); wheat(s12, 328, 362, -18, -5, 900, 16); fence(s12, 330, 343, -2.6); tree(s12, 345.6, -8, 1.3, 91); tree(s12, 354.6, -9, 1.2, 92);
  const board = canvasTex(1024, 1024, (g, W2, H2) => {
    g.fillStyle = '#2b4a8c'; g.fillRect(0, 0, W2, H2); const r = rng(5); for (let i = 0; i < 240; i++) { g.strokeStyle = i % 2 ? 'rgba(90,130,210,.35)' : 'rgba(20,30,80,.3)'; g.lineWidth = 7; const x = r() * W2, y = r() * H2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 90, y + r() * 14); g.stroke(); }
    g.strokeStyle = '#f3c24a'; g.lineWidth = 22; g.strokeRect(24, 24, W2 - 48, H2 - 48);
    g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 14;
    g.beginPath(); g.moveTo(392, 330); g.lineTo(632, 330); g.lineTo(632, 560); g.quadraticCurveTo(620, 690, 512, 740); g.quadraticCurveTo(404, 690, 392, 560); g.closePath(); g.fillStyle = '#fff3d6'; g.fill(); g.stroke();
    g.save(); g.clip(); g.fillStyle = '#d8392f'; g.fillRect(392, 505, 240, 40); g.fillRect(492, 330, 40, 420); g.restore();
    const star = (x, y, R1, n) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -1.5708 + i * Math.PI / n, d = i % 2 ? R1 * 0.5 : R1; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); g.fillStyle = '#ffd23f'; g.fill(); g.lineWidth = 10; g.strokeStyle = INK; g.stroke(); };
    star(512, 215, 92, 7);
    g.save(); g.translate(240, 740); g.scale(2.35, 2.35); drawRoo(g); g.restore();
    g.save(); g.translate(790, 748); g.scale(-2.3, 2.3); g.lineCap = g.lineJoin = 'round'; drawEmu(g, { eye: 'smug', neck: 0 }); g.restore();
    g.fillStyle = '#ffe9b8'; g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.moveTo(150, 800); g.quadraticCurveTo(512, 850, 874, 800); g.lineTo(874, 915); g.quadraticCurveTo(512, 965, 150, 915); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = INK; g.font = '100px Lucky'; g.textAlign = 'center'; g.fillText('AUSTRALIA', 512, 922);
  });
  sign(s12, 350, -1.6, 3.5, 3.5, 4.05, new THREE.MeshLambertMaterial({ map: board, emissive: 0xffffff, emissiveMap: board, emissiveIntensity: 0.12 }));
  const a12 = { o: man(s12), h: emu(s12), s: man(s12) };

  function wheatFlat(map) { return new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide }); }
  const run = (h, t, x, z, { s = 1, amp = 0.95, rate = 13, flip = false, y = 0, ...p } = {}) => h.draw(drawEmu, { flip, run: q(t * rate, 8), amp, bob: q(-Math.abs(Math.sin(t * rate)) * 9 * amp, 2), neck: q(0.4 + Math.sin(t * rate * 2) * 0.2), ...p }).at(x, z, y, s);
  const idle = (h, t, x, z, { s = 1, o = 0, y = 0, ...p } = {}) => h.draw(drawEmu, { neck: q(Math.sin(t * 2.1 + o) * 0.22), tilt: q(Math.sin(t * 1.7 + o) * 0.07, 40), bob: q(Math.sin(t * 3 + o) * 1.6, 3), blink: blinkAt(t, o), ...p }).at(x, z, y, s);
  const guy = (h, t, x, z, { s = 1, o = 0, y = 0, rot = 0, ...p } = {}) => h.draw(drawMan, { bob: q(Math.sin(t * 3.2 + o) * 1.4, 3), blink: blinkAt(t, o + 0.8), ...p }).at(x, z, y, s, rot);
  const jolt = (t, a) => (t < a ? 0 : Math.exp(-(t - a) * 7) * Math.sin((t - a) * 34) * 0.12);
  const show = (f, t, a, b, x, y, z, s = 1) => { const on = t >= a && t < b; f.at(x, z, y, on ? s * pop(t, a, 0.18) : 0); };
  const puffs = (list, t, x, z, rate = 5) => list.forEach((p, i) => { const ph = (t * rate / list.length + i / list.length) % 1; p.at(x - ph * 2.2, z + (i % 2) * 0.3, 0.05 + ph * 0.5, 0.25 + ph * 0.65); });

  function act(t) {
    const near = (g, r = 24) => Math.abs(g.userData.x - camX) < r;
    if (near(s1)) {
      const won = pop(t, 2.25, 0.35), lose = t > 1.95;
      idle(a1.e, t, -0.78, 0, { eye: lose ? 'smug' : 'angry', crown: q(won, 40), medal: q(pop(t, 2.55, 0.3), 40), look: [4, 0], y: lose ? Math.abs(Math.sin((t - 1.95) * 9)) * 0.12 * Math.exp(-(t - 1.95) * 2) : 0 });
      if (!lose) guy(a1.s, t, 1.06, 0.15, { flip: true, kind: 'officer', face: 'angry', lean: q(0.06 + jolt(t, 0.35), 60), aL: [1.0, 1.7], aR: [0.8, 1.7], hold: 'rifle', gunA: 0 });
      else guy(a1.s, t, 1.06, 0.15, { flip: true, kind: 'officer', face: t < 2.6 ? 'shock' : 'worry', hold: 'flag', wave: q(Math.sin(t * 11)), aL: [0.5, 1.2], aR: [-1.2, -2.7], sweat: 1, squash: q(jolt(t, 1.95), 60), hatUp: q(clamp(1 - (t - 1.95) * 3) * 22, 1) });
      a1.fl.at(0, 0, 0, 0);
      a1.c.forEach((e, i) => put(e, 'stand', t * 0.35 + e.u, i > 4, -3.2 + i * 0.85, -3.6 - e.v * 1.2, 0.85, lose ? Math.abs(Math.sin(t * 8 + i)) * 0.18 : 0));
    }
    if (near(s2, 30)) {
      const d = (t - 3.3) * 1.25;
      a2.c.forEach((e, i) => put(e, 'run', t * 1.35 + e.u, false, 21 + (i % 13) * 1.35 + e.v * 0.6 + d, -1.0 - Math.floor(i / 13) * 1.55 - e.w * 0.5, 0.92 + e.q * 0.16));
      run(a2.h[0], t, 28.9 + d * 1.15, 0.9, { rate: 8.5, amp: 0.75, eye: 'angry', hat: 1, s: 1.12 }); run(a2.h[1], t + 0.35, 26.9 + d * 1.15, 0.5, { rate: 8.5, amp: 0.75, eye: 'smug' });
    }
    if (near(s3)) {
      guy(a3.f, t, 60, 0, { kind: 'farmer', face: 'worry', sweat: 1, aL: [1.1, q(2.5 + Math.sin(t * 14) * 0.25)], aR: [q(-1.1), q(-2.5 - Math.sin(t * 14) * 0.25)], squash: q(Math.sin(t * 14) * 0.03, 60), look: [3, -2] });
      const land = (a) => { const k = clamp((t - a) / 0.28); return (1 - k * k) * 5; };
      a3.s.forEach((h, i) => { const a = 10.45 + i * 0.22; guy(h, t, 64.7 + i * 2.6, 0.1, { flip: i === 1, face: t < 12.4 ? 'calm' : 'happy', o: i, aL: t > 13.0 ? [0.5, 2.5] : [0.7, 1.4], aR: [-0.25, 0.1], y: land(a), squash: q(jolt(t, a + 0.28) * 1.6, 60) }); });
      const e = t > 13.5;
      guy(a3.o, t, 66, -0.35, { kind: 'officer', face: e ? 'smug' : 'happy', tilt: q(e ? ramp(t, 13.7, 14.0) * 0.14 : 0, 60), blink: t > 14.2 && t < 14.4 ? 1 : 0, look: [3, 0], aL: e ? [0.9, 2.6] : [0.9, 2.2], aR: [-0.7, 0.4], y: land(10.75), squash: q(jolt(t, 11.03) * 1.6, 60) });
    }
    if (near(s4)) {
      const fire = t > 15.25 && t < 16.3, sc = t - 15.85;
      g4.userData.b.position.x = fire ? Math.sin(t * 90) * 0.04 : 0;
      guy(a4.s, t, 95.25, 0.05, { face: sc > 0.35 ? 'shock' : 'angry', lean: 0.16, aL: [0.9, 1.4], aR: [0.8, 1.35], squash: q(fire ? Math.sin(t * 60) * 0.02 : 0, 60) });
      a4.fl.at(97.25, 0.3, 0.16, fire && Math.floor(t * 15) % 2 ? 0.75 : 0);
      a4.c.forEach((e, i) => { const x0 = 97.8 + (i % 4) * 0.95 + e.u * 0.4, z0 = -0.6 - Math.floor(i / 4) * 1.5, a = -0.4 + i / 11 * 3.6, dist = Math.max(0, sc - e.v * 0.2) ** 1.5 * 9; sc < e.v * 0.2 ? put(e, i % 3 ? 'stand' : 'eat', t * 0.5 + e.u, i % 2, x0, z0) : put(e, 'run', t * 2.6 + e.u, Math.cos(a) < 0, x0 + Math.cos(a) * dist, z0 - Math.abs(Math.sin(a)) * dist * 0.6, 1, Math.abs(Math.sin(t * 16 + i)) * 0.15); });
      if (sc < 0.1) idle(a4.h, t, 98.5, 0.5, { flip: true, eye: t > 15.3 ? 'shock' : 'calm', y: t > 15.3 ? Math.abs(Math.sin(t * 14)) * 0.1 : 0 }); else run(a4.h, t, 98.5 + (sc - 0.1) ** 1.6 * 7, 0.5 + sc * 0.6, { rate: 19, eye: 'shock', beak: 1 });
    }
    if (near(s5)) {
      const jam = t > 20.75, up = ramp(t, 18.6, 20.2);
      a5.s.forEach((h, i) => guy(h, t, 128.45 - i * 1.15, 0.05 - i * 0.35, { face: jam ? 'shock' : t < 18.5 ? 'smug' : 'happy', look: [4, 0], aL: [1.0, 1.5], aR: [0.9, 1.4], lean: 0.12, y: jam ? 0.0 : lerp(-0.62, -0.35, ramp(t, 17.6, 18.2)), squash: q(jolt(t, 20.75) * 1.5, 60), hatUp: jam ? q(clamp(1 - (t - 20.75) * 2.6) * 26, 1) : 0, sweat: jam ? 1 : 0, kind: i ? 'soldier' : 'officer', o: i }));
      g5.userData.b.rotation.z = jam ? -0.22 * pop(t, 20.75, 0.3) + jolt(t, 20.75) : 0;
      const w = up < 1 && t > 18.5; const hx = lerp(134.6, 130.7, up);
      if (w) run(a5.h[0], t, hx, 0.45, { flip: true, rate: 9, amp: 0.7 * (1 - up * 0.6) }); else idle(a5.h[0], t, hx, 0.45, { flip: true, eye: jam ? (t > 21.3 ? 'smug' : 'calm') : 'calm', tilt: q(jam ? 0.28 * pop(t, 20.95, 0.3) : 0.05, 40), neck: q(jam ? 0.8 * ramp(t, 20.9, 21.3) : 0), beak: jam && t > 21.3 ? q(0.5 + 0.5 * Math.sin(t * 22), 4) : 0 });
      if (w) run(a5.h[1], t + 0.2, hx + 1.35, -0.4, { flip: true, rate: 9, amp: 0.6 }); else idle(a5.h[1], t, hx + 1.35, -0.4, { flip: true, o: 1.4 });
      a5.c.forEach((e, i) => { const r = Math.floor(i / 7), k = ramp(t, 18.3 + e.u * 0.3, 20.3 + e.u * 0.3), x = 128.4 + (i % 7) * 1.05 + e.v * 0.5 + (1 - k) * 4.5, z = -1.7 - r * 1.5 - e.w * 0.4 - (1 - k) * 4; put(e, k > 0 && k < 1 ? 'run' : i % 4 ? 'stand' : 'eat', t * (k > 0 && k < 1 ? 1.4 : 0.4) + e.u, true, x, z); });
      show(a5.pf, t, 20.75, 21.35, 129.65, 0.6 + (t - 20.75) * 0.5, 0.75, 0.8); show(a5.ck, t, 20.8, 21.9, 130.0, 1.95, 0.8, 0.85);
    }
    if (near(s6, 40)) {
      const x = 163.6 + (t - 21.6) * 5.75, bump = Math.sin(t * 13) * 0.05 + Math.abs(Math.sin(t * 7.3)) * 0.09;
      tr6.t.position.set(x, 0, -0.5); tr6.b.position.y = bump; tr6.b.rotation.z = Math.sin(t * 11) * 0.035; tr6.wh.forEach((w) => (w.rotation.z = -t * 12));
      a6.s.draw(drawMan, { face: t > 23.7 ? 'worry' : 'angry', lean: q(0.15 + Math.sin(t * 13) * 0.08), aL: [1.0, 1.5], aR: [0.9, 1.4], sweat: t > 23.7 ? 1 : 0, look: [4, 0], hatUp: q(Math.abs(Math.sin(t * 13)) * 7, 1) }).at(-1.05, 0.05, 0.72, 0.92);
      a6.h.forEach((h, i) => run(h, t + i * 0.23, x + [-4.2, -5.8, -2.4][i] + (t - 21.6) * [2.35, 2.2, 1.75][i], [1.25, 0.95, 1.75][i], { rate: 19, eye: i === 1 ? 'smug' : 'calm', look: t > 23.4 && i === 0 ? [-5, 0] : [3, 0], s: 0.98 }));
      a6.c.forEach((e, i) => put(e, 'run', t * 2.8 + e.u, false, x - 6 + (i % 7) * 1.7 + (t - 21.6) * (1.2 + e.v), -2 - Math.floor(i / 7) * 1.3, 0.9));
      puffs(a6.pf, t, x - 1.8, 0.2, 9);
    }
    if (near(s7, 34)) {
      const k = ramp(t, 27.9, 29.3), m = clamp((t - 25) * 0.5);
      a7.c.forEach((e, i) => {
        const gi = i % 5, L = LOOK[gi], lead = i < 5, a = e.u * 6.283, rr = lead ? 0 : 0.7 + Math.sqrt(e.v) * 0.85;
        const c = [(i % 10 - 4.5) * 0.92 + e.w * 0.3, -Math.floor(i / 10) * 1.35 + 3.0], g2 = [L[0] + Math.cos(a) * rr, L[1] + Math.sin(a) * rr * 0.85];
        const x = 220 + lerp(c[0], g2[0], k) + (m - 1) * 1.5, z = lerp(c[1], g2[1], k), mv = t < 27 || (k > 0.01 && k < 0.99);
        put(e, mv ? 'run' : lead ? 'stand' : k >= 0.99 ? 'eat' : 'stand', t * (mv ? 1.4 : 0.45) + e.u, k > 0 && k < 1 ? g2[0] < c[0] : i % 2 && k >= 0.99, x, z, lead ? lerp(1, 1.35, k) : 0.95);
      });
    }
    lamp.intensity = 0;
    if (near(s8)) {
      const spot = t > 35.55, go = t - 36.1;
      if (go < 0) idle(a8.h, t, 239.75, -0.25, { y: 0.62, s: 1.12, eye: spot ? 'shock' : 'angry', look: spot ? [5, 1] : [q(Math.sin(t * 1.6) * 5), 0], tilt: q(spot ? 0.12 + jolt(t, 35.55) : Math.sin(t * 1.6) * 0.1, 40), beak: spot ? 1 : 0, blink: spot ? 0 : blinkAt(t, 0.4), hat: 1 });
      else run(a8.h, t, 239.75 - go ** 1.5 * 6.5, 0.3 + go * 0.4, { flip: true, rate: 20, y: Math.max(0, 0.62 - go * 2.5), eye: 'shock', beak: 1, s: 1.12, hat: 1 });
      a8.c.forEach((e, i) => { const x0 = 237.4 + i * 0.72 + e.u * 0.3 + (i > 4 ? 0.5 : 0), z0 = i % 2 ? 0.9 + e.v * 0.5 : -1.8 - e.v, d = Math.max(0, go - e.w * 0.25) ** 1.5 * 7; d === 0 ? put(e, spot ? 'stand' : 'eat', t * 0.7 + e.u, i % 2, x0, z0, 0.88, spot ? Math.abs(Math.sin(t * 15 + i)) * 0.1 : 0) : put(e, 'run', t * 2.8 + e.u, i % 3 !== 0, x0 + (i % 3 ? -d : d), z0 - d * 0.15, 0.9); });
      const r = ramp(t, 35.1, 35.5);
      guy(a8.s, t, 242.2, 0.35, { flip: true, face: go > 0.5 ? 'worry' : 'smug', y: lerp(-2.2, 0, r), aL: [1.3, 1.9], aR: [-0.3, 0.2], look: [4, 0] });
      lantern.position.set(241.47, lerp(-1, 1.32, r), 0.6); lantern.visible = r > 0.02; if (Math.abs(camX - 241) < 6) { lamp.position.set(241.5, 1.4, 1.5); lamp.intensity = 5.5 * r * (1 + Math.sin(t * 17) * 0.06); }
      show(a8.b, t, 35.6, 36.35, 239.95, 2.55, 0.2, 0.8);
    }
    if (near(s9, 34)) {
      const un = t > 40.75;
      guy(a9.s, t, 269.25, 0.55, { kind: 'officer', face: un ? 'shock' : t > 38.4 ? 'smug' : 'happy', aL: un ? [1.2, 2.7] : [1.0, 1.9], aR: un ? [-1.2, -2.7] : [-0.9, 0.5], look: un ? [0, -5] : [4, 0], hatUp: un ? q(clamp(1 - (t - 40.75) * 1.6) * 34, 1) : 0, squash: q(jolt(t, 40.75) * 1.4, 60), sweat: un ? 1 : 0, y: un ? Math.abs(Math.sin((t - 40.75) * 8)) * 0.35 * Math.exp(-(t - 40.75) * 2.5) : 0 });
      const rise = ramp(t, 39.6, 40.7);
      a9.c.forEach((e, i) => { const row = Math.floor(i / 14), x = 270 + (i % 14 - 6.5) * (1.02 + row * 0.07) + (e.u - 0.5) * 0.7, z = -2.6 - row * 1.8 - e.v * 0.8; put(e, 'stand', t * 0.45 + e.u, x > 270, x, z, 0.98, lerp(-3.4, 0, clamp(rise * 1.6 - row * 0.05)) + (rise >= 1 ? Math.abs(Math.sin(t * 7 + i)) * 0.08 : 0)); });
    }
    if (near(s10)) {
      const x = 298.9 + Math.max(0, t - 42.3) ** 1.35 * 2.3; tr10.t.position.set(x, 0, -0.6); tr10.b.position.y = Math.abs(Math.sin(t * 7)) * 0.06; tr10.wh.forEach((w) => (w.rotation.z = -x * 2.4));
      a10.s.forEach((s, i) => s.draw(drawMan, { kind: i ? 'soldier' : 'officer', face: 'sad', flip: !!i, aL: [0.15, 0.3], aR: [-0.1, 0.1], lean: 0.12, tilt: 0.2, blink: blinkAt(t, i), hold: i ? undefined : 'flag', wave: q(Math.sin(t * 6)) , ...(i ? {} : { aR: [-1.0, -2.6] }) }).at(-1.15 + i * 0.75, 0.1 * i, 0.72, 0.85));
      idle(a10.h[0], t, 298.75, 1.3, { eye: 'smug', wing: q(0.8 + Math.sin(t * 15) * 0.5), crown: 1 }); idle(a10.h[1], t, 297.75, 0.7, { o: 1, eye: 'calm', wing: q(0.8 + Math.sin(t * 13 + 1) * 0.5) });
      puffs(a10.pf, t, x - 1.9, 0.2, 4);
    }
    if (near(s11)) {
      a11.h.forEach((h, i) => { const c = 0.5 + 0.5 * Math.sin(t * 9 + i * 2); h.draw(drawEmu, { flip: i === 1, napkin: 1, crown: i ? 0 : 1, dip: q(0.1 + c * 0.18, 40), beak: q(c, 6), eye: 'smug', blink: blinkAt(t, i), neck: -0.3 }).at(320 + (i ? 1.35 : -1.35), -0.1, 0, 1); });
    }
    if (near(s12)) {
      const see = t > 47.9, end = t > 51.3;
      guy(a12.o, t, 349.0, 0.2, { kind: 'officer', face: see ? (end ? 'sad' : 'shock') : 'worry', sweat: see ? 1 : 0, look: see ? [3, -4] : [4, 0], tilt: q(see ? -0.12 : 0.08 * Math.sin(t * 3), 60), aL: see && !end ? [1.0, 2.8] : [0.2, 0.4], aR: see && !end ? [-1.0, -2.8] : [-0.2, 0.1], hatUp: see ? q(clamp(1 - (t - 47.9) * 1.8) * 30, 1) : 0, squash: q(jolt(t, 47.9) * 1.5, 60), hold: undefined });
      if (t < 47.6) guy(a12.s, t, 337, 0.2, { kind: 'officer', face: t > 46.4 ? 'worry' : 'sad', sweat: 1, look: [t > 46.4 ? 5 : 0, 0], tilt: q(0.06 * Math.sin(t * 3), 60), aL: [0.2, 0.4], aR: [-0.2, 0.1] }); else a12.s.at(0, 0, 0, 0);
      const k = ramp(t, 48.4, 49.5);
      if (k < 1) run(a12.h, t, lerp(355, 351.25, k), 0.3, { flip: true, rate: 9, amp: 0.7, eye: 'smug', crown: 1 });
      else idle(a12.h, t, 351.25, 0.3, { flip: true, eye: t > 52.0 && t < 52.9 ? 'wink' : 'smug', crown: 1, medal: q(pop(t, 51.8, 0.3), 40), look: [4, 0], blink: 0 });
    }
  }

  let camX = 0; const tmpA = new THREE.Color(), P = new THREE.Vector3(), L = new THREE.Vector3();
  const poseOf = (i, t) => { const s = SHOTS[i], e = i + 1 < SHOTS.length ? SHOTS[i + 1].t : DURATION, u = clamp((t - s.t + 0.4) / (e - s.t + 0.8), 0, 1), k = s.linear ? u : lerp(u, smooth(u), 0.35); return [V(s.a).lerp(V(s.b), k), V(s.la).lerp(V(s.lb), k)]; };
  return function render(frame) {
    const t = frame / FPS; let i = 0; while (i + 1 < SHOTS.length && t >= SHOTS[i + 1].t - GLIDE / 2) i++;
    let [p, l] = poseOf(i, t), mix = 1;
    if (i > 0) { mix = smooth((t - (SHOTS[i].t - GLIDE / 2)) / GLIDE); if (mix < 1) { const [p0, l0] = poseOf(i - 1, t); const far = Math.min(1, Math.abs(p.x - p0.x) / 20), arc = Math.sin(mix * Math.PI) * far; p = p0.lerp(p, mix); l = l0.lerp(l, mix); p.y += arc * 1.6; p.z += arc * 3; } }
    P.copy(p); L.copy(l); P.x += Math.sin(t * 0.9) * 0.03; P.y += Math.sin(t * 1.3) * 0.02;
    camX = L.x; cam.position.copy(P); cam.lookAt(L); cam.updateMatrixWorld();
    const m0 = MOODS[SHOTS[Math.max(0, i - 1)].mood], m1 = MOODS[SHOTS[i].mood], C = (k) => tmpA.copy(m0[k]).lerp(m1[k], mix), n = (a, b) => lerp(a, b, mix);
    key.color.copy(C('key')); key.intensity = n(m0.ki, m1.ki); hemi.color.copy(C('fill')); hemi.intensity = n(m0.fi, m1.fi); scene.fog.color.copy(C('fog')); skyU.top.value.copy(C('top')); skyU.bot.value.copy(C('bot')); sun.material.color.copy(C('sun'));
    const D = L.distanceTo(P), ext = clamp(D * 0.75, 7, 20), dir = m0.dir.clone().lerp(m1.dir, mix).normalize();
    key.target.position.set(L.x, 0, L.z - ext * 0.25); key.position.copy(key.target.position).addScaledVector(dir, 40); key.target.updateMatrixWorld();
    Object.assign(key.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 5, far: 80 }); key.shadow.camera.updateProjectionMatrix();
    sky.position.set(camX, 40, -95); sun.position.set(camX + n(m0.sunP[0], m1.sunP[0]), n(m0.sunP[1], m1.sunP[1]), -90);
    stars.position.set(camX, 0, -91); starMat.opacity = n(m0 === MOODS.night ? 1 : 0, m1 === MOODS.night ? 1 : 0); stars.visible = starMat.opacity > 0.01;
    clouds.forEach(([m, x], j) => (m.position.x = x + t * (0.25 + (j % 3) * 0.1)));
    fans.forEach((f, j) => (f.rotation.z = t * (1.8 + j * 0.2))); wind.value = t;
    sets.forEach((g) => (g.visible = Math.abs(g.userData.x - camX) < (g === s6 ? 42 : 30)));
    act(t);
    post(scene, cam, { focus: D, tint: C('tint').clone(), lift: m0.lift.clone().lerp(m1.lift, mix), frame });
  };
}
