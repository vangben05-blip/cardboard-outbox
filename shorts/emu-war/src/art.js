// Everything flat: painted textures and 2D characters, drawn on canvases.
import * as THREE from 'three';

export const INK = '#1a1026';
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
  ? new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.16 })
  : new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, fog: false });

const shape = (g, fill, path, lw = 4) => {
  g.beginPath(); path(); g.fillStyle = fill; g.fill();
  if (lw) { g.strokeStyle = INK; g.lineWidth = lw; g.stroke(); }
};
const ell = (g, x, y, rx, ry, fill, lw = 4, rot = 0) => shape(g, fill, () => g.ellipse(x, y, rx, ry, rot, 0, 7), lw);
function limb(g, x, y, a1, l1, a2, l2, w, col, end) {      // angle 0 = down, + = forward
  const kx = x + Math.sin(a1) * l1, ky = y + Math.cos(a1) * l1;
  const ex = kx + Math.sin(a2) * l2, ey = ky + Math.cos(a2) * l2;
  const p = () => { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(kx, ky, (kx + ex) / 2, (ky + ey) / 2); g.lineTo(ex, ey); };
  p(); g.strokeStyle = INK; g.lineWidth = w + 7; g.stroke();
  p(); g.strokeStyle = col; g.lineWidth = w; g.stroke();
  if (end) end(ex, ey, a2);
  return [ex, ey];
}

const SKIN = '#f2b184', SKIN2 = '#d98a63';
const KIT = {
  soldier: { shirt: '#b5923f', dark: '#8a6a2c', trou: '#9c7a36', hat: '#a8803a', band: '#6b3a24', boot: '#5a2d22' },
  officer: { shirt: '#8f8a3c', dark: '#66642a', trou: '#77702f', hat: '#8d7a35', band: '#c43a2c', boot: '#4a2520' },
  farmer: { shirt: '#d9503a', dark: '#a8342a', trou: '#3f6fb5', hat: '#efc64f', band: '#c4562c', boot: '#5a3522' },
};
export function drawMan(g, p) {
  const k = KIT[p.kind || 'soldier'];
  const { face = 'calm', lean = 0, bob = 0, aL = [0.3, 0.5], aR = [-0.3, 0.2], walk = 0, amp = 0, look = [4, 0], blink = 0, hold, squash = 0 } = p;
  const s1 = Math.sin(walk) * amp, s2 = -s1;
  const boot = (x, y) => shape(g, k.boot, () => { g.moveTo(x - 9, y - 8); g.lineTo(x + 8, y - 8); g.quadraticCurveTo(x + 24, y - 4, x + 22, y + 5); g.lineTo(x - 9, y + 5); g.closePath(); });
  const lift = (s) => Math.max(0, s) * 0.7;
  limb(g, -8, -78 + bob, s1, 37, s1 - lift(-s1) * 1.6, 36, 12, k.trou, boot);
  limb(g, 9, -78 + bob, s2, 37, s2 - lift(-s2) * 1.6, 36, 12, k.trou, boot);
  g.save(); g.translate(0, -76 + bob); g.rotate(lean); g.scale(1 + squash, 1 - squash);
  const hand = (x, y) => ell(g, x, y, 8, 8, SKIN);
  if (hold === 'flag') {
    const a = aR[1], hx = -17 + Math.sin(aR[0]) * 28 + Math.sin(a) * 28, hy = -52 + Math.cos(aR[0]) * 28 + Math.cos(a) * 28;
    g.save(); g.translate(hx, hy); g.rotate((p.wave || 0) * 0.35);
    shape(g, '#a8743f', () => g.rect(-3, -88, 6, 108));
    shape(g, '#fffbe8', () => { const w = (p.wave || 0) * 8; g.moveTo(-3, -86); g.quadraticCurveTo(-28, -98 + w, -56, -84 - w); g.lineTo(-54, -46 - w); g.quadraticCurveTo(-28, -58 + w, -3, -46); g.closePath(); });
    g.restore();
  }
  limb(g, -17, -52, aR[0], 28, aR[1], 28, 11, k.dark, hand);
  // torso
  shape(g, k.shirt, () => { g.moveTo(-19, -60); g.quadraticCurveTo(0, -68, 19, -60); g.lineTo(17, 4); g.lineTo(-17, 4); g.closePath(); });
  g.fillStyle = 'rgba(40,20,70,.22)'; g.fillRect(-15, -58, 9, 58);
  if (p.kind === 'farmer') {
    shape(g, k.trou, () => { g.moveTo(-13, -40); g.lineTo(13, -40); g.lineTo(16, 5); g.lineTo(-16, 5); g.closePath(); }, 3);
    for (const x of [-10, 10]) shape(g, k.trou, () => g.rect(x - 3, -60, 6, 22), 2.5);
  } else {
    shape(g, k.band, () => g.rect(-18, -6, 36, 9), 3); shape(g, '#f3d060', () => g.rect(-5, -7, 10, 11), 2.5);
    shape(g, k.dark, () => g.rect(3, -44, 11, 12), 2.5);
    if (p.kind === 'officer') { ell(g, -9, -40, 4, 4, '#ffd84a', 2); ell(g, -9, -29, 4, 4, '#e2503a', 2); }
  }
  // head: 3.5 heads tall overall, round
  g.save(); g.translate(1, -90); g.rotate((p.tilt || 0) - lean * 0.6);
  shape(g, SKIN2, () => g.rect(-6, 20, 12, 16), 3.5);
  ell(g, 0, 0, 28, 28, SKIN);
  g.fillStyle = 'rgba(200,70,60,.35)'; g.beginPath(); g.ellipse(17, 9, 6, 4, 0, 0, 7); g.ellipse(-13, 9, 6, 4, 0, 0, 7); g.fill();
  ell(g, -26, 3, 5, 7, SKIN, 3);
  const big = face === 'shock' ? 1.35 : face === 'worry' ? 1.12 : 1;
  for (const ex of [-7, 13]) {
    if (blink || face === 'happy') {
      g.beginPath(); g.arc(ex, face === 'happy' ? 0 : -4, 6, face === 'happy' ? Math.PI : 0, face === 'happy' ? 0 : Math.PI); g.strokeStyle = INK; g.lineWidth = 3.5; g.stroke();
    } else {
      ell(g, ex, -2, 7.5 * big, 9.5 * big, '#fffdf5', 3);
      const pr = face === 'shock' ? 2.4 : 4;
      g.fillStyle = INK; g.beginPath(); g.arc(ex + look[0] * 0.7, -2 + look[1] * 0.7, pr, 0, 7); g.fill();
      if (face === 'smug') { g.fillStyle = SKIN; g.fillRect(ex - 8, -13, 16, 9); g.beginPath(); g.moveTo(ex - 8, -4); g.lineTo(ex + 8, -4); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); }
    }
  }
  g.strokeStyle = p.kind === 'farmer' ? '#8a5a2c' : '#5a2f1c'; g.lineWidth = 4.5;
  const br = { angry: [[-14, -16, -1, -11], [8, -11, 21, -16]], worry: [[-14, -13, -2, -19], [8, -19, 20, -13]], shock: [[-14, -20, -2, -22], [8, -22, 20, -20]] }[face];
  for (const b of br || [[-13, -15, -2, -16], [8, -16, 19, -15]]) { g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(b[2], b[3]); g.stroke(); }
  const mouth = (d) => { g.beginPath(); d(); g.strokeStyle = INK; g.lineWidth = 3.5; g.stroke(); };
  if (face === 'shock') ell(g, 4, 16, 6, 8, '#7a1f2b', 3);
  else if (face === 'happy') shape(g, '#7a1f2b', () => { g.moveTo(-6, 10); g.lineTo(15, 10); g.quadraticCurveTo(5, 27, -6, 10); g.closePath(); }, 3);
  else if (face === 'smug') mouth(() => { g.moveTo(-3, 14); g.quadraticCurveTo(8, 19, 16, 9); });
  else if (face === 'worry') mouth(() => { g.moveTo(-4, 17); g.quadraticCurveTo(0, 11, 4, 16); g.quadraticCurveTo(9, 20, 13, 14); });
  else if (face === 'angry') mouth(() => { g.moveTo(-4, 16); g.quadraticCurveTo(5, 10, 13, 16); });
  else if (face === 'sad') mouth(() => { g.moveTo(-4, 18); g.quadraticCurveTo(5, 10, 14, 18); });
  else mouth(() => { g.moveTo(-3, 13); g.quadraticCurveTo(5, 17, 13, 13); });
  ell(g, 5, 6, 4.5, 4, SKIN2, 2.5);
  if (p.kind === 'officer') shape(g, '#6b3a1e', () => { g.moveTo(5, 9); g.quadraticCurveTo(-8, 6, -14, 13); g.quadraticCurveTo(-4, 16, 5, 12); g.quadraticCurveTo(14, 16, 23, 13); g.quadraticCurveTo(17, 6, 5, 9); }, 2.5);
  if (p.kind === 'farmer') shape(g, '#c98a45', () => { g.moveTo(-22, 14); g.quadraticCurveTo(-14, 44, 6, 40); g.quadraticCurveTo(26, 36, 25, 12); g.quadraticCurveTo(14, 25, 4, 23); g.quadraticCurveTo(-10, 25, -22, 14); }, 3);
  if (!p.noHat) {
    g.save(); g.translate(0, -(p.hatUp || 0)); g.rotate((p.hatUp || 0) * 0.008);
    shape(g, k.hat, () => { g.moveTo(-23, -15); g.quadraticCurveTo(-23, -46, -4, -41); g.quadraticCurveTo(5, -38, 12, -42); g.quadraticCurveTo(25, -43, 24, -15); g.closePath(); });
    shape(g, k.band, () => { g.moveTo(-23, -23); g.quadraticCurveTo(0, -17, 24, -23); g.lineTo(24, -14); g.quadraticCurveTo(0, -8, -23, -14); g.closePath(); }, 3);
    if (p.kind === 'farmer') shape(g, k.hat, () => g.ellipse(0, -13, 47, 8, 0, 0, 7));
    else { // slouch hat, one side pinned up
      shape(g, k.hat, () => { g.moveTo(-20, -11); g.quadraticCurveTo(10, -20, 46, -11); g.quadraticCurveTo(20, -1, -20, -8); g.closePath(); });
      shape(g, k.hat, () => { g.moveTo(-14, -9); g.quadraticCurveTo(-38, -14, -30, -44); g.quadraticCurveTo(-18, -34, -14, -9); });
      ell(g, -23, -26, 4, 4, '#ffd84a', 2);
    }
    g.restore();
  }
  if (p.sweat) for (const [x, y] of [[36, -14], [40, 6], [-38, -4]]) shape(g, '#8fdcff', () => { g.moveTo(x, y - 8); g.quadraticCurveTo(x + 7, y + 4, x, y + 5); g.quadraticCurveTo(x - 7, y + 4, x, y - 8); }, 2.5);
  g.restore();
  limb(g, 17, -52, aL[0], 28, aL[1], 28, 11, k.shirt, hand);
  if (hold === 'rifle') {
    g.save(); g.translate(17 + Math.sin(aL[0]) * 28 + Math.sin(aL[1]) * 28, -52 + Math.cos(aL[0]) * 28 + Math.cos(aL[1]) * 28); g.rotate(p.gunA || 0);
    shape(g, '#8a4b28', () => { g.moveTo(-46, 2); g.lineTo(-44, 16); g.lineTo(-20, 6); g.lineTo(26, 4); g.lineTo(26, -5); g.lineTo(-22, -5); g.closePath(); });
    shape(g, '#5b6478', () => g.rect(10, -9, 58, 6), 3); ell(g, 0, 2, 8, 8, SKIN); g.restore();
  }
  g.restore();
}

const feather = rng(77), FEATHERS = Array.from({ length: 46 }, () => [feather(), feather(), feather()]);
export function drawEmu(g, p) {
  const { run = 0, amp = 0, bob = 0, neck = 0, dip = 0, eye = 'calm', beak = 0, look = [2, 0], blink = 0, tilt = 0, wing = 0 } = p;
  const by = -108 + bob, S = Math.sin(run) * amp;
  const leg = (s, x, col) => {
    const th = s * 0.8, up = Math.max(0, Math.cos(run + (s === S ? 0 : Math.PI))) * amp;
    limb(g, x, by + 20, th - 0.25 + up * 0.35, 44, th + 0.22 - up * 1.15, 46 - bob * 0.2, 9, col, (ex, ey, a) => {
      g.save(); g.translate(ex, ey); g.rotate(-(a - 0.22) * 0.6);
      for (const q of [[20, 3], [15, 9], [-9, 4]]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(q[0], q[1]); g.strokeStyle = INK; g.lineWidth = 11; g.stroke(); g.strokeStyle = col; g.lineWidth = 5; g.stroke(); }
      g.restore();
    });
  };
  leg(-S, 12, '#7d6a5e');
  // neck follows a curve; dip = 1 puts the head on the ground
  const nx = 40, ny = by - 12;
  const hx = lerp(56 + neck * 16, 104, dip), hy = lerp(by - 92 + Math.abs(neck) * 8, -14, dip);
  const c1 = [lerp(66 + neck * 8, 92, dip), lerp(by - 34, by - 6, dip)];
  const nk = () => { g.beginPath(); g.moveTo(nx - 6, ny + 8); g.quadraticCurveTo(c1[0], c1[1], hx, hy); };
  nk(); g.strokeStyle = INK; g.lineWidth = 27; g.stroke();
  nk(); g.strokeStyle = '#5a7fa8'; g.lineWidth = 19; g.stroke();
  g.save(); g.translate(-5, 1); nk(); g.strokeStyle = 'rgba(30,20,70,.28)'; g.lineWidth = 7; g.stroke(); g.restore();
  // shaggy body
  g.beginPath();
  for (let i = 0; i <= 44; i++) {
    const a = (i / 44) * Math.PI * 2, j = i % 2 ? 1.1 : 0.97;
    const tail = Math.max(0, -Math.cos(a)) ** 4 * 14, down = Math.max(0, Math.sin(a)) * 5;
    g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 54 * j - tail, by + Math.sin(a) * 35 * j + down + tail * 0.8);
  }
  g.closePath(); g.fillStyle = '#7b4a35'; g.fill(); g.strokeStyle = INK; g.lineWidth = 4.5; g.stroke();
  g.save(); g.clip();
  g.fillStyle = 'rgba(48,20,66,.38)'; g.beginPath(); g.ellipse(-4, by + 30, 62, 25, 0, 0, 7); g.fill();
  for (const [u, v, w] of FEATHERS) {
    const x = (u - 0.5) * 104, y = by + (v - 0.5) * 66;
    g.beginPath(); g.moveTo(x + 9, y - 5); g.quadraticCurveTo(x, y, x - 11, y + 8);
    g.strokeStyle = w > 0.55 ? '#c08a58' : w > 0.25 ? '#5a3128' : '#3d2230'; g.lineWidth = 3.4; g.stroke();
  }
  g.restore();
  g.save(); g.translate(0, by + 2); g.rotate(-wing * 0.9);
  shape(g, '#94593c', () => { g.moveTo(18, -8); g.quadraticCurveTo(-8, -18, -28, 6); g.lineTo(-18, 6); g.lineTo(-22, 14); g.lineTo(-8, 11); g.quadraticCurveTo(14, 12, 18, -8); }, 3.5);
  g.restore();
  leg(S, -4, '#96806f');
  // head
  g.save(); g.translate(hx, hy); g.rotate(tilt + dip * 1.0);
  for (const a of [-1.0, -0.65, -0.3, 0.02, 0.3]) { g.beginPath(); g.moveTo(-3, -9); g.lineTo(-4 + Math.sin(a) * 24, -10 - Math.cos(a) * 21); g.strokeStyle = INK; g.lineWidth = 4.5; g.stroke(); }
  shape(g, '#e8a13c', () => { g.moveTo(10, 2); g.lineTo(40, 5 + beak * 9); g.quadraticCurveTo(24, 13 + beak * 11, 8, 10); g.closePath(); }, 3.5);
  shape(g, '#f7bd4d', () => { g.moveTo(9, -8); g.quadraticCurveTo(32, -9, 43, 4 - beak * 3); g.quadraticCurveTo(26, 6, 9, 5); g.closePath(); }, 3.5);
  ell(g, 0, 0, 18, 17, '#48628c');
  if (blink || eye === 'wink') { g.beginPath(); g.arc(4, -7, 8, 0.2, Math.PI - 0.2); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); }
  else {
    const R = eye === 'shock' ? 13 : 11;
    ell(g, 4, -6, R, R, '#fff8e6', 3.2); ell(g, 4 + look[0], -6 + look[1], eye === 'shock' ? 3.5 : 6, eye === 'shock' ? 3.5 : 6, '#f0832a', 0);
    g.fillStyle = INK; g.beginPath(); g.arc(4 + look[0], -6 + look[1], eye === 'shock' ? 2.2 : 3.6, 0, 7); g.fill();
    if (eye === 'smug' || eye === 'angry') {
      const o = eye === 'angry' ? 7 : 0;
      shape(g, '#48628c', () => { g.moveTo(-9, -19); g.lineTo(17, -19 + o); g.lineTo(17, -8 + o * 0.5); g.lineTo(-9, -8 - o * 0.7); g.closePath(); }, 0);
      g.beginPath(); g.moveTo(-8, -8 - o * 0.7); g.lineTo(16, -8 + o * 0.5); g.strokeStyle = INK; g.lineWidth = 4; g.stroke();
    }
  }
  if (p.hat) { g.translate(-3, -15); g.rotate(-0.12); g.scale(0.8, 0.8); g.scale(p.hat, p.hat);
    shape(g, KIT.soldier.hat, () => { g.moveTo(-21, 0); g.quadraticCurveTo(-22, -31, -4, -27); g.quadraticCurveTo(12, -34, 23, -26); g.lineTo(23, 0); g.closePath(); });
    shape(g, KIT.soldier.band, () => g.rect(-21, -8, 44, 8), 3); shape(g, KIT.soldier.hat, () => g.ellipse(2, 1, 38, 6, 0, 0, 7)); }
  if (p.crown) { g.translate(-3, -14); g.rotate(-0.15); g.scale(p.crown, p.crown);
    shape(g, '#ffd23f', () => { g.moveTo(-17, 0); g.lineTo(-20, -25); g.lineTo(-9, -13); g.lineTo(0, -30); g.lineTo(9, -13); g.lineTo(20, -25); g.lineTo(17, 0); g.closePath(); }); ell(g, 0, -7, 4, 4, '#e2443a', 2); }
  g.restore();
  if (p.napkin) shape(g, '#fff6e4', () => { g.moveTo(40, by - 32); g.lineTo(74, by - 34); g.lineTo(62, by + 8); g.closePath(); });
  if (p.medal) { g.save(); g.translate(44, by + 4); g.scale(p.medal, p.medal); shape(g, '#e2443a', () => { g.moveTo(-8, -18); g.lineTo(8, -18); g.lineTo(3, 0); g.lineTo(-3, 0); g.closePath(); }, 3); ell(g, 0, 8, 11, 11, '#ffd23f', 3.5); g.restore(); }
}

/* ---------- small flat props ---------- */
export function drawBang(g) {
  shape(g, '#ffd23f', () => { for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283, r = i % 2 ? 36 : 54; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, -60 + Math.sin(a) * r); } g.closePath(); }, 5);
  shape(g, '#e2342f', () => { g.moveTo(-8, -92); g.lineTo(8, -92); g.lineTo(4, -54); g.lineTo(-4, -54); g.closePath(); }, 4); ell(g, 0, -40, 6, 6, '#e2342f', 4);
}
export function drawPuff(g, { c = '#fff1d8', s = 1 }) {
  g.beginPath(); for (const [x, y, r] of [[-24, -26, 20], [0, -40, 27], [25, -28, 21], [3, -18, 24]]) { g.moveTo(x + r * s, y); g.arc(x, y, r * s, 0, 7); }
  g.strokeStyle = INK; g.lineWidth = 8; g.stroke(); g.fillStyle = c; g.fill();
}
export function drawFlash(g) {
  for (const [r, q, c] of [[52, 24, '#ff8a1f'], [34, 15, '#fff27a']]) shape(g, c, () => { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, d = i % 2 ? q : r; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d * 1.3, -55 + Math.sin(a) * d); } g.closePath(); }, c[1] === 'f' && r > 40 ? 4 : 0);
}
export function drawClick(g) {
  g.font = '60px Lucky'; g.textAlign = 'center'; g.rotate(-0.12); g.lineWidth = 14; g.strokeStyle = INK; g.strokeText('CLICK', 0, -30); g.fillStyle = '#ffd23f'; g.fillText('CLICK', 0, -30);
}
export function drawCloud(g) {
  const b = [[-120, -40, 40], [-70, -70, 52], [-5, -92, 66], [65, -70, 54], [120, -42, 42], [0, -40, 50]];
  g.beginPath(); for (const [x, y, r] of b) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.fillStyle = '#fff6e6'; g.fill();
  g.save(); g.clip(); g.fillStyle = 'rgba(120,150,220,.45)'; g.fillRect(-200, -42, 400, 60); g.restore();
}
export function wheatTex() {
  return canvasTex(256, 256, (g, w, h) => {
    const r = rng(9); g.lineCap = 'round';
    for (let i = 0; i < 13; i++) {
      const x = 20 + i * 18, tx = x + (r() - 0.5) * 34, ty = 26 + r() * 70;
      g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x, h * 0.6, tx, ty); g.strokeStyle = '#8a5414'; g.lineWidth = 9; g.stroke();
      g.strokeStyle = i % 3 ? '#e9a92a' : '#c98320'; g.lineWidth = 5; g.stroke();
      for (let k = 0; k < 5; k++) for (const s of [-1, 1]) { g.beginPath(); g.ellipse(tx + s * 6, ty + k * 11, 5, 9, s * 0.5, 0, 7); g.fillStyle = k % 2 ? '#ffd35a' : '#f3b431'; g.fill(); g.strokeStyle = '#8a5414'; g.lineWidth = 2.5; g.stroke(); }
    }
  });
}
export function drawRoo(g) {
  const c = '#c9752e';
  shape(g, c, () => { g.moveTo(-34, -52); g.quadraticCurveTo(-70, -26, -96, -6); g.quadraticCurveTo(-60, -2, -18, -28); g.closePath(); }, 5);
  shape(g, c, () => { g.moveTo(4, -168); g.quadraticCurveTo(-8, -120, -30, -96); g.quadraticCurveTo(-54, -58, -26, -28); g.quadraticCurveTo(8, -14, 22, -44); g.quadraticCurveTo(38, -84, 24, -122); g.lineTo(26, -164); g.closePath(); }, 5);
  shape(g, c, () => { g.ellipse(-6, -46, 26, 30, 0.4, 0, 7); }, 5);
  shape(g, c, () => { g.moveTo(-6, -22); g.lineTo(40, -8); g.quadraticCurveTo(48, 2, 36, 3); g.lineTo(-14, 2); g.closePath(); }, 5);
  limb(g, 22, -118, 1.2, 26, 1.9, 24, 10, c);
  for (const a of [-0.25, 0.2]) { g.save(); g.translate(10, -190); g.rotate(a); shape(g, c, () => g.ellipse(0, -20, 8, 22, 0, 0, 7), 5); g.restore(); }
  shape(g, c, () => { g.ellipse(16, -178, 22, 18, 0.2, 0, 7); }, 5); shape(g, '#e59a50', () => g.ellipse(36, -170, 15, 10, 0.2, 0, 7), 4);
  ell(g, 48, -174, 4, 4, INK, 0); ell(g, 18, -183, 4.5, 5.5, INK, 0);
}
