// Everything flat: painted textures and 2D characters, drawn on canvases.
import * as THREE from 'three';

export const INK = '#17101c';
export const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
export const ramp = (t, a, b) => smooth((t - a) / (b - a));
export const pop = (t, a, d = 0.25) => {            // 0 -> 1 with overshoot
  const x = clamp((t - a) / d);
  return x <= 0 ? 0 : 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2;
};

export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
function strokes(g, w, h, r, cols, n, len, wid, ang = 0) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, a = ang + (r() - 0.5) * 0.5, l = len * (0.4 + r());
    g.strokeStyle = cols[(r() * cols.length) | 0];
    g.globalAlpha = 0.25 + r() * 0.5; g.lineWidth = wid * (0.4 + r()); g.lineCap = 'round';
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
      if (x + dx < -l || x + dx > w + l || y + dy < -l || y + dy > h + l) continue;
      g.beginPath(); g.moveTo(x + dx, y + dy);
      g.lineTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); g.stroke();
    }
  }
  g.globalAlpha = 1;
}
export const painted = (base, cols, { size = 256, n = 260, len = 40, wid = 6, ang = 0, repeat, seed = 1 } = {}) =>
  canvasTex(size, size, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    strokes(g, w, h, rng(seed), cols, n, len, wid, ang);
  }, repeat);
export const planks = (base, cols, count = 5, repeat, seed = 3) =>
  canvasTex(256, 256, (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    strokes(g, w, h, r, cols, 240, 90, 4);
    const ph = h / count;
    for (let i = 0; i < count; i++) {
      g.fillStyle = '#2b1420'; g.fillRect(0, i * ph, w, 6);
      g.fillStyle = 'rgba(255,225,170,.35)'; g.fillRect(0, i * ph + 6, w, 4);
      for (const x of [14, w - 14]) { g.beginPath(); g.arc(x, i * ph + ph / 2, 4, 0, 7); g.fillStyle = '#2b1420'; g.fill(); }
    }
  }, repeat);

/* ---------- characters: 100 drawing units = 1 world unit, feet at 0,0 ---------- */
export class Flat {
  constructor(w, h, px = 300, foot = 0.15, lit = true) {
    this.c = document.createElement('canvas');
    this.c.width = w * px; this.c.height = h * px;
    this.g = this.c.getContext('2d'); this.px = px; this.foot = foot;
    this.tex = new THREE.CanvasTexture(this.c);
    this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    this.mesh = new THREE.Mesh(flatGeo(w, h, foot), flatMat(this.tex, lit));
    this.mesh.castShadow = lit; this.mesh.receiveShadow = lit;
    this.last = '';
  }
  draw(fn, p = {}) {
    const key = fn.name + JSON.stringify(p);
    if (key === this.last) return this;
    this.last = key;
    const { g, c, px } = this;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    const s = px / 100;
    g.setTransform(p.flip ? -s : s, 0, 0, s, c.width / 2, c.height - this.foot * px);
    g.lineCap = g.lineJoin = 'round';
    fn(g, p); this.tex.needsUpdate = true;
    return this;
  }
  at(x, z, y = 0, s = 1, rot = 0) {
    this.mesh.position.set(x, y, z); this.mesh.scale.setScalar(Math.max(s, 1e-4)); this.mesh.rotation.z = rot;
    this.mesh.visible = s > 0.01;
    return this;
  }
}
export const flatGeo = (w, h, foot) => new THREE.PlaneGeometry(w, h).translate(0, h / 2 - foot, 0);
export const flatMat = (map, lit = true) => lit
  ? new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.34 })
  : new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, fog: false });

export const shape = (g, fill, path, lw = 4) => {
  g.beginPath(); path(); g.fillStyle = fill; g.fill();
  if (lw) { g.strokeStyle = INK; g.lineWidth = lw; g.stroke(); }
};
export const ell = (g, x, y, rx, ry, fill, lw = 4, rot = 0) => shape(g, fill, () => g.ellipse(x, y, rx, ry, rot, 0, 7), lw);
function limb(g, x, y, a1, l1, a2, l2, w, col, end) {      // angle 0 = down, + = forward
  const kx = x + Math.sin(a1) * l1, ky = y + Math.cos(a1) * l1;
  const ex = kx + Math.sin(a2) * l2, ey = ky + Math.cos(a2) * l2;
  const p = () => { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(kx, ky, (kx + ex) / 2, (ky + ey) / 2); g.lineTo(ex, ey); };
  p(); g.strokeStyle = INK; g.lineWidth = w + 7; g.stroke();
  p(); g.strokeStyle = col; g.lineWidth = w; g.stroke();
  if (end) end(ex, ey, a2);
  return [ex, ey];
}


/* ---------- stick people: white head = 1/3 of height, pill body, thin black limbs ---------- */
const COST = {
  con: { a: '#33518f', b: '#182a5c' }, dealer: { a: '#c98a3d', b: '#8a5220' }, green: { a: '#4f9a72', b: '#24604a' },
  red: { a: '#cf4a3c', b: '#8c2430' }, purple: { a: '#7d59b0', b: '#47307a' }, cop: { a: '#2f4a8a', b: '#16244f' }, stripes: { a: '#f1ead9', b: '#b9b0b8' }, grey: { a: '#7f8aa0', b: '#4a5268' },
};
const line = (g, w, pts, col = INK) => { g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) p.length === 4 ? g.quadraticCurveTo(...p) : g.lineTo(...p); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
function stickLimb(g, x, y, a1, l1, a2, l2, w) {
  const kx = x + Math.sin(a1) * l1, ky = y + Math.cos(a1) * l1, ex = kx + Math.sin(a2) * l2, ey = ky + Math.cos(a2) * l2;
  g.beginPath(); g.moveTo(x, y); g.lineTo(lerp(x, kx, 0.72), lerp(y, ky, 0.72)); g.quadraticCurveTo(kx, ky, lerp(kx, ex, 0.28), lerp(ky, ey, 0.28)); g.lineTo(ex, ey);
  g.strokeStyle = INK; g.lineWidth = w; g.stroke(); return [ex, ey];
}
const vgrad = (g, x0, y0, x1, y1, ...c) => { const r = g.createLinearGradient(x0, y0, x1, y1); c.forEach((k, i) => r.addColorStop(i / (c.length - 1), k)); return r; };
export function drawStick(g, p) {
  const k = COST[p.kind || 'con'];
  const { face = 'smug', lean = 0, bob = 0, aL = [0.35, 0.1], aR = [-0.35, -0.1], walk = 0, amp = 0, look = [0, 0], blink = 0, tilt = 0, sq = 0, mouth = 0, back = 0, sit = 0, turn = 1 } = p;
  const leg = (x, s) => {
    if (sit) { const [ex, ey] = stickLimb(g, x, -58 + bob, 1.25, 30, 0.1, 44, 7.5); line(g, 7.5, [[ex, ey], [ex + 13, ey]]); return; }
    const a = Math.sin(walk + s) * amp, up = Math.max(0, Math.cos(walk + s)) * amp;
    const [ex, ey] = stickLimb(g, x, -66 + bob, a + up * 0.4, 33, a - up * 1.0 + (amp ? 0 : x * 0.004), 33 - bob * 0.5, 7.5);
    line(g, 7.5, [[ex, ey], [ex + 13 * turn, ey - (amp ? up * 5 : 0)]]);
  };
  leg(-10, 0); leg(11, Math.PI);
  g.save(); g.translate(0, -64 + bob); g.rotate(lean); g.scale(1 + sq, 1 - sq);
  const arm = (x, a) => { const [ex, ey] = stickLimb(g, x, -66, a[0], 34, a[1], 32, 8); g.beginPath(); g.arc(ex, ey, 7.5, 0, 7); g.fillStyle = INK; g.fill(); return [ex, ey]; };
  if (!p.front) arm(-24, aR);
  // body
  const w = p.wide || 28, body = () => { g.moveTo(-w * 0.72, -78); g.quadraticCurveTo(0, -88, w * 0.72, -78); g.quadraticCurveTo(w, -70, w, -46); g.lineTo(w, -10); g.quadraticCurveTo(w, 8, w - 14, 8); g.lineTo(-w + 14, 8); g.quadraticCurveTo(-w, 8, -w, -10); g.lineTo(-w, -46); g.quadraticCurveTo(-w, -70, -w * 0.72, -78); g.closePath(); };
  shape(g, vgrad(g, -w, -80, w, 10, k.a, k.a, k.b), body, 7);
  g.save(); g.beginPath(); body(); g.clip();
  if (!back) {
    if (p.kind === 'con' || !p.kind || p.kind === 'purple' || p.kind === 'cop' || p.kind === 'grey') {
      if (!p.kind || p.kind === 'con') { g.strokeStyle = 'rgba(190,210,255,.28)'; g.lineWidth = 1.6; for (let x = -24; x < 28; x += 8) { g.beginPath(); g.moveTo(x, -90); g.lineTo(x, 10); g.stroke(); } }
      shape(g, '#fffaf0', () => { g.moveTo(-13, -88); g.lineTo(13, -88); g.lineTo(1, -42); g.closePath(); }, 0);
      shape(g, p.kind === 'cop' ? '#17101c' : '#e9ab32', () => { g.moveTo(-5, -80); g.lineTo(6, -80); g.lineTo(3, -72); g.lineTo(6, -50); g.lineTo(0.5, -44); g.lineTo(-5, -50); g.lineTo(-2, -72); g.closePath(); }, 2.5);
      for (const s of [-1, 1]) shape(g, k.b, () => { g.moveTo(s * 11, -90); g.lineTo(s * 23, -70); g.lineTo(s * 15, -63); g.lineTo(s * 19, -58); g.lineTo(1, -38); g.closePath(); }, 3);
      line(g, 3, [[1, -40], [1, 10]]);
      for (const y of [-26, -11]) for (const x of [-9, 11]) ell(g, x, y, 2.6, 2.6, '#f2c14e', 1.5);
    } else if (p.kind === 'stripes') { for (let y = -84; y < 12; y += 17) { g.fillStyle = '#3a3448'; g.fillRect(-40, y, 80, 8); } }
    else {
      shape(g, '#fffaf0', () => { g.moveTo(-10, -88); g.lineTo(10, -88); g.lineTo(0, -56); g.closePath(); }, 2.5);
      shape(g, p.kind === 'dealer' ? '#3b7a6b' : '#3a3448', () => { g.moveTo(-9, -79); g.lineTo(0, -73); g.lineTo(9, -79); g.lineTo(9, -66); g.lineTo(0, -71); g.lineTo(-9, -66); g.closePath(); }, 2.5);
      line(g, 3, [[0, -56], [0, 10]]); for (const y of [-42, -26, -10]) ell(g, 6, y, 2.6, 2.6, '#f7dca0', 1.5);
      for (const x of [-19, 11]) line(g, 2.4, [[x, -16], [x + 10, -16], [x + 10, -5], [x, -5], [x, -16]]);
    }
  }
  g.fillStyle = vgrad(g, -w, 0, -w + 15, 0, 'rgba(255,245,210,.5)', 'rgba(255,245,210,0)'); g.fillRect(-w, -90, 15, 100);
  g.restore();
  if (p.flower && !back) { ell(g, -17, -57, 6.5, 6, '#e23b3b', 2.5); line(g, 2, [[-19, -58], [-16, -55], [-14, -59]], '#8c1626'); }
  // head
  g.save(); g.translate(0, -112); g.rotate(tilt - lean * 0.5);
  const hr = 39, hh = 36;
  const hg = g.createRadialGradient(-10, -12, 8, 2, 2, 46); hg.addColorStop(0, '#fffefb'); hg.addColorStop(0.62, '#fbf4ee'); hg.addColorStop(1, '#c9b6d2');
  const HAIR = p.hair || '#2b1c1e';
  ell(g, 0, 0, hr, hh, back ? vgrad(g, -20, -30, 20, 34, '#6b4436', HAIR) : hg, 7);
  if (!back) {
    const u = look[0] * 1.0, v = look[1], ex = [-13 + u, 15 + u], y0 = -1 + v, wd = face === 'shock' ? 1.3 : 1;
    g.lineCap = 'round';
    for (const [i, x] of ex.entries()) {
      if (blink || face === 'happy') { g.beginPath(); face === 'happy' ? g.arc(x, y0 + 3, 7, Math.PI * 1.1, Math.PI * 1.9) : g.arc(x, y0 - 4, 7, Math.PI * 0.12, Math.PI * 0.88); g.strokeStyle = INK; g.lineWidth = 3.6; g.stroke(); continue; }
      if (face === 'shock' || face === 'worry') { ell(g, x, y0, 9 * wd, 10 * wd, '#fff', 3.2); g.fillStyle = INK; g.beginPath(); g.arc(x + look[0] * 0.45, y0 + look[1] * 0.45, face === 'shock' ? 2.8 : 3.6, 0, 7); g.fill(); continue; }
      // relaxed eye: solid pupil under a flat lid
      const low = face === 'smug' || face === 'angry' ? 1 : 0; g.fillStyle = INK; g.beginPath(); g.ellipse(x, y0 + 2, 4.6, low ? 4.6 : 6.8, 0, low ? 0 : 0, low ? Math.PI : 7); g.fill();
      if (low) line(g, 3.6, [[x - 8, y0 + 1.5 - (face === 'angry' ? (i ? -1 : 1) * 2.5 : 0)], [x + 8, y0 + 1.5 + (face === 'angry' ? (i ? -1 : 1) * 2.5 : 0)]]);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 1.4, y0 + (low ? 4 : -1), 1.4, 0, 7); g.fill();
    }
    const B = { angry: [6, -3], worry: [-4, 4], shock: [-1, 1], smug: [1, -2], happy: [0, 0], calm: [0, 0], sad: [-5, 4] }[face] || [0, 0], by = y0 - (face === 'shock' ? 19 : 14);
    line(g, 4.4, [[ex[0] - 8, by - B[0]], [ex[0] + 7, by + B[0] * 0.5]], HAIR); line(g, 4.4, [[ex[1] - 7, by + (face === 'smug' ? -6 : B[0] * 0.5)], [ex[1] + 8, by - (face === 'smug' ? 4 : B[0])]], HAIR);
    if (p.glasses) for (const x of ex) { g.beginPath(); g.arc(x, y0, 12.5, 0, 7); g.strokeStyle = '#5a3a1c'; g.lineWidth = 3; g.stroke(); g.fillStyle = 'rgba(180,225,255,.22)'; g.fill(); }
    if (p.glasses) line(g, 3, [[ex[0] + 12.5, y0], [ex[1] - 12.5, y0]], '#5a3a1c');
    const my = (p.tash === 'thin' ? 22 : 19) + v * 0.6, mx = 2 + u;
    if (mouth > 0.12 && face !== 'shock') { shape(g, '#6b1a2a', () => { g.moveTo(mx - 10, my - 2); g.quadraticCurveTo(mx, my - 4, mx + 11, my - 3); g.quadraticCurveTo(mx + 7, my + 4 + mouth * 8, mx, my + 4 + mouth * 8); g.quadraticCurveTo(mx - 8, my + 3 + mouth * 7, mx - 10, my - 2); g.closePath(); }, 3); }
    else if (face === 'shock') ell(g, mx, my + 2, 5.5, 7, '#6b1a2a', 3);
    else if (face === 'happy' || p.grin) shape(g, '#fff', () => { g.moveTo(mx - 13, my - 4); g.quadraticCurveTo(mx, my + 1, mx + 14, my - 6); g.quadraticCurveTo(mx + 6, my + 11, mx - 3, my + 9); g.quadraticCurveTo(mx - 11, my + 5, mx - 13, my - 4); g.closePath(); }, 3.2);
    else if (face === 'worry') line(g, 3.6, [[mx - 9, my + 2], [mx - 4, my - 5, mx, my + 1], [mx + 5, my + 6, mx + 10, my - 1]]);
    else if (face === 'smug') line(g, 3.6, [[mx - 7, my + 1], [mx + 5, my + 6, mx + 12, my - 4]]);
    else if (face === 'angry' || face === 'sad') line(g, 3.6, [[mx - 8, my + 4], [mx, my - 4, mx + 9, my + 4]]);
    else line(g, 3.6, [[mx - 6, my], [mx, my + 3, mx + 7, my]]);
    if (p.tash === 'thin') for (const s of [-1, 1]) shape(g, HAIR, () => { g.moveTo(mx + s * 1.2, my - 12); g.quadraticCurveTo(mx + s * 10, my - 14, mx + s * 19, my - 7.5); g.quadraticCurveTo(mx + s * 9, my - 8.5, mx + s * 1.2, my - 9); g.closePath(); }, 1.6);
    if (p.tash === 'big') shape(g, HAIR, () => { g.moveTo(mx, my - 11); g.quadraticCurveTo(mx - 14, my - 14, mx - 20, my - 1); g.quadraticCurveTo(mx - 8, my + 1, mx, my - 4); g.quadraticCurveTo(mx + 8, my + 1, mx + 20, my - 1); g.quadraticCurveTo(mx + 14, my - 14, mx, my - 11); }, 2.5);
  }
  // hair and hats
  const cap = () => { g.moveTo(-39, 2); g.quadraticCurveTo(-43, -30, -14, -40); g.quadraticCurveTo(20, -46, 36, -20); g.quadraticCurveTo(41, -8, 38, 4); };
  if (!back && p.do === 'slick') { shape(g, vgrad(g, -20, -40, 20, -10, '#6a4a4c', HAIR, HAIR), () => { cap(); g.quadraticCurveTo(34, -8, 29, -17); g.quadraticCurveTo(4, -8, -17, -24); g.quadraticCurveTo(-31, -14, -39, 2); g.closePath(); }, 5.5); line(g, 3, [[-14, -34], [6, -38, 23, -27]], 'rgba(255,235,220,.5)'); }
  if (!back && p.do === 'sides') for (const s of [-1, 1]) shape(g, HAIR, () => { g.moveTo(s * 37, -17); g.quadraticCurveTo(s * 47, -4, s * 38, 12); g.quadraticCurveTo(s * 32, 2, s * 37, -17); }, 4);
  if (!back && p.do === 'mop') shape(g, HAIR, () => { cap(); g.lineTo(31, -8); g.lineTo(22, -17); g.lineTo(12, -9); g.lineTo(1, -18); g.lineTo(-10, -9); g.lineTo(-21, -17); g.lineTo(-30, -6); g.closePath(); }, 5.5);
  if (p.hat) { g.save(); g.translate(0, -26 - (p.hatUp || 0)); g.rotate((p.hatUp || 0) * 0.01 - 0.04);
    if (p.hat === 'top') { shape(g, vgrad(g, -26, 0, 26, 0, '#6d7894', '#434c66', '#2c3349'), () => { g.moveTo(-26, 0); g.lineTo(-29, -52); g.quadraticCurveTo(0, -60, 29, -52); g.lineTo(26, 0); g.closePath(); }, 6); g.fillStyle = '#d8453f'; g.fillRect(-25, -14, 50, 11); line(g, 2.5, [[-26, -15], [26, -15]]); shape(g, '#434c66', () => g.ellipse(0, 0, 47, 8, 0, 0, 7), 6); }
    if (p.hat === 'bowler') { shape(g, vgrad(g, -26, -30, 26, 0, '#7a5a48', '#4a3028'), () => { g.moveTo(-31, 0); g.quadraticCurveTo(-32, -37, 0, -38); g.quadraticCurveTo(32, -37, 31, 0); g.closePath(); }, 6); g.fillStyle = '#2b1a1a'; g.fillRect(-30, -11, 60, 8); shape(g, '#5d4034', () => g.ellipse(0, 0, 47, 7.5, 0, 0, 7), 6); }
    if (p.hat === 'flat') shape(g, vgrad(g, -30, -25, 30, 4, '#8fa39a', '#50645c'), () => { g.moveTo(-40, 3); g.quadraticCurveTo(-36, -27, 2, -25); g.quadraticCurveTo(36, -22, 50, 1); g.quadraticCurveTo(10, 8, -40, 3); g.closePath(); }, 6);
    if (p.hat === 'kepi') { shape(g, vgrad(g, -30, 0, 30, 0, '#3f5fae', '#1d2f66'), () => { g.moveTo(-34, 0); g.lineTo(-30, -31); g.lineTo(30, -31); g.lineTo(35, 0); g.closePath(); }, 6); g.fillStyle = '#e4b43c'; g.fillRect(-33, -10, 67, 6); shape(g, '#17101c', () => { g.moveTo(-6, 0); g.lineTo(38, 0); g.quadraticCurveTo(52, 8, 44, 10); g.quadraticCurveTo(20, 4, -6, 5); g.closePath(); }, 4); ell(g, 6, -20, 5, 5, '#ffd84a', 2.5); }
    g.restore(); }
  if (p.sweat) for (const [i, [x, y]] of [[-45, -14], [44, -20], [49, 6]].entries()) { const d = (p.sweat * 9 + i * 5) % 14; shape(g, vgrad(g, x, y - 8, x, y + 14, '#c9efff', '#4fb2ec'), () => { g.moveTo(x, y - 9 + d); g.quadraticCurveTo(x + 8, y + 4 + d, x, y + 6 + d); g.quadraticCurveTo(x - 8, y + 4 + d, x, y - 9 + d); }, 3); }
  g.restore();
  const h = arm(24, aL); if (p.front) arm(-24, aR);
  if (p.hold) { g.save(); g.translate(...h); HOLD[p.hold](g, p); g.beginPath(); g.arc(0, 0, 7.5, 0, 7); g.fillStyle = INK; g.fill(); g.restore(); }
  g.restore();
}
const HOLD = {
  paper: (g) => { g.rotate(-0.12); paper(g, -26, -58, 52, 66); },
  cash: (g) => { for (let i = 2; i >= 0; i--) { g.save(); g.rotate(i * 0.22 - 0.2); bill(g, -4, -26, 52, 25); g.restore(); } },
  case: (g) => { shape(g, vgrad(g, 0, 8, 0, 52, '#b0623a', '#6b3222'), () => g.roundRect(-36, 10, 72, 46, 6), 5); line(g, 5, [[-12, 10], [-10, 0], [10, 0], [12, 10]]); for (const x of [-22, 16]) shape(g, '#f0c24a', () => g.rect(x, 18, 8, 9), 2.5); for (const [x, r] of [[-20, 0.3], [6, -0.2]]) { g.save(); g.translate(x, 8); g.rotate(r); bill(g, 0, -9, 22, 12); g.restore(); } },
  pen: (g) => line(g, 5, [[0, 0], [14, -24]], '#c8453c'),
};
function paper(g, x, y, w, h) { shape(g, vgrad(g, x, y, x + w, y + h, '#fffaf0', '#ead9bd'), () => g.rect(x, y, w, h), 4); g.fillStyle = '#3558a8'; g.fillRect(x + 6, y + 6, w - 12, 5); for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(40,30,60,.5)'; g.fillRect(x + 7, y + 19 + i * 8, w - 14 - (i % 2) * 9, 2.6); } ell(g, x + w - 13, y + h - 12, 6.5, 6.5, '#d8453f', 2); }
export function bill(g, x, y, w, h) { shape(g, vgrad(g, x, y, x + w, y + h, '#a9dc9a', '#5fa86c'), () => g.rect(x, y, w, h), 3); ell(g, x + w / 2, y + h / 2, h * 0.3, h * 0.3, '#d9f2c4', 1.8); g.strokeStyle = 'rgba(20,80,50,.6)'; g.lineWidth = 1.5; g.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7); }
export function drawPigeon(g, { hop = 0, fly = 0 }) {
  g.translate(0, -hop); if (!fly) for (const x of [-3, 5]) line(g, 2.5, [[x, -10], [x, 0], [x + 5, 0]], '#d8743c');
  shape(g, vgrad(g, -20, -30, 10, -6, '#a9b4cc', '#66708e'), () => { g.moveTo(-26, -12); g.quadraticCurveTo(-8, -32, 9, -28); g.quadraticCurveTo(20, -8, 0, -8); g.closePath(); }, 4); ell(g, 12, -33, 8, 8, '#7f8cae', 4); shape(g, '#f0b04a', () => { g.moveTo(19, -36); g.lineTo(28, -32); g.lineTo(19, -30); g.closePath(); }, 2.5); ell(g, 14, -35, 2, 2, INK, 0);
  if (fly) shape(g, '#c3cce0', () => { g.moveTo(-6, -22); g.quadraticCurveTo(-20, -22 - 34 * Math.sin(fly), -30, -20 - 40 * Math.sin(fly)); g.quadraticCurveTo(-4, -30, 5, -20); g.closePath(); }, 3.5);
}
export function drawSay(g, { t = '', w = 300 }) { // speech bubble
  shape(g, '#fffdf6', () => { g.roundRect(-w / 2, -128, w, 88, 26); }, 6); shape(g, '#fffdf6', () => { g.moveTo(-20, -44); g.lineTo(-34, -8); g.lineTo(10, -44); }, 6); g.fillStyle = '#fffdf6'; g.fillRect(-26, -52, 44, 12);
  g.fillStyle = INK; g.font = '42px Mont'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, -83);
}
export function drawCloud(g) {
  const b = [[-120, -40, 40], [-70, -70, 52], [-5, -92, 66], [65, -70, 54], [120, -42, 42], [0, -40, 50]];
  g.beginPath(); for (const [x, y, r] of b) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.fillStyle = vgrad(g, 0, -160, 0, 0, '#fffdf8', '#dfe6fb'); g.fill();
}
