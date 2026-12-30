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
const vgrad = (g, x0, y0, x1, y1, ...c) => { const r = g.createLinearGradient(x0, y0, x1, y1); c.forEach((k, i) => r.addColorStop(i / (c.length - 1), k)); return r; };
export function drawCloud(g) {
  const b = [[-120, -40, 40], [-70, -70, 52], [-5, -92, 66], [65, -70, 54], [120, -42, 42], [0, -40, 50]];
  g.beginPath(); for (const [x, y, r] of b) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.fillStyle = vgrad(g, 0, -160, 0, 0, '#fffdf8', '#dfe6fb'); g.fill();
}
