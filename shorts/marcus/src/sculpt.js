// Sculpting tools: every part of a character is one of these four things.
import * as THREE from 'three';
export const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
export const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
// a drawn outline (y down, 1 = half size) as a radius for every angle
export const radial = (P) => {
  const c = new THREE.CatmullRomCurve3(P.map(([x, y]) => V(x, -y)), true).getPoints(900), N = 360, T = Array(N).fill(0);
  for (const p of c) { const i = Math.round(((Math.atan2(p.y, p.x) / (2 * Math.PI) + 1) % 1) * N) % N; T[i] = Math.max(T[i], Math.hypot(p.x, p.y)); }
  for (let i = 0; i < N; i++) if (!T[i]) T[i] = T[(i + N - 1) % N] || T[(i + 1) % N];
  const mean = T.reduce((a, b) => a + b) / N, f = (a) => { const u = ((a / (2 * Math.PI) + 2) % 1) * N, i = Math.floor(u); return mix(T[i % N], T[(i + 1) % N], u - i); }; f.mean = mean; return f;
};
// a lump: the outline from the front, rounded through its depth. `at(dir)` gives the skin point in any direction
export const lump = (R, sx, sy, sz, tweak) => { const at = (d, k = 1) => { const rho = Math.hypot(d.x, d.y), q = mix(R.mean, R(Math.atan2(d.y, d.x)), ss(0.05, 0.95, rho)) * k, p = V(d.x * q * sx, d.y * q * sy, d.z * k * sz); return tweak ? tweak(p, d) : p; }; return at; };
export const skinGeo = (at, k = () => 1, w = 150, h = 110) => { const g = new THREE.SphereGeometry(1, w, h), p = g.attributes.position, d = V(0, 0); for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); const q = at(d, k(d)); p.setXYZ(i, q.x, q.y, q.z); } weldNormals(g, w); return g; };
const weldNormals = (g, w) => { g.computeVertexNormals(); const n = g.attributes.normal, rows = n.count / (w + 1); for (let j = 0; j < rows; j++) { const a = j * (w + 1), b = a + w, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } };
// a soft tube along a line; r(t) is its radius. flat < 1 squashes it along `up`
export const tube = (pts, r, { closed = false, flat = 1, up, n = 48, m = 18, caps = true, tension } = {}) => {
  const c = new THREE.CatmullRomCurve3(pts, closed, tension == null ? 'centripetal' : 'catmullrom', tension), R = typeof r === 'number' ? () => r : r, pos = [], uv = [], idx = [], F = c.computeFrenetFrames(n, closed), rings = [];
  for (let i = 0; i <= n; i++) rings.push([i / n, 1, 0]);
  if (!closed && caps) { const e = []; for (let k = 1; k <= 6; k++) { const a = (k / 6) * Math.PI / 2; e.push([Math.max(0.0001, Math.cos(a)), Math.sin(a)]); } for (const [s, o] of e) { rings.unshift([0, s, -o]); rings.push([1, s, o]); } }
  for (const [t, s, o] of rings) { const p = c.getPointAt(t), i = Math.round(t * n), T = F.tangents[i]; let N = F.normals[i], B = F.binormals[i]; if (up) { const u = typeof up === 'function' ? up(p, t) : up; B = V(0, 0).crossVectors(T, u).normalize(); N = V(0, 0).crossVectors(B, T).normalize(); }
    const q = R(t); p.addScaledVector(T, o * q * (flat < 1 ? 0.6 : 1)); for (let j = 0; j <= m; j++) { const a = (j / m) * Math.PI * 2, x = p.clone().addScaledVector(N, Math.cos(a) * q * s * flat).addScaledVector(B, Math.sin(a) * q * s); pos.push(x.x, x.y, x.z); uv.push(j / m, t * c.getLength()); } }
  const w = m + 1; for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * w + j; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); weldNormals(g, m);
  // point outwards whichever way the frame was handed
  const A = g.attributes.position, Q = g.attributes.normal, mid = Math.floor(rings.length / 2) * w, ce = c.getPointAt(rings[Math.floor(rings.length / 2)][0]); if ((A.getX(mid) - ce.x) * Q.getX(mid) + (A.getY(mid) - ce.y) * Q.getY(mid) + (A.getZ(mid) - ce.z) * Q.getZ(mid) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); weldNormals(g, m); }
  return g;
};
// something laid on a surface: a filled 2D outline pushed out to the front of it
export const front = (...geos) => { const ms = geos.map((g) => new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: 2 }))), rc = new THREE.Raycaster(); let last = 0; return (x, y) => { rc.set(V(x, y, 9), V(0, 0, -1)); const h = rc.intersectObjects(ms)[0]; return h ? (last = h.point.z) : last; }; };
export const patch = (z, P, off, { rings = 9, puff = 0 } = {}) => {
  const n = P.length, cx = P.reduce((a, p) => a + p[0], 0) / n, cy = P.reduce((a, p) => a + p[1], 0) / n, pos = [cx, cy, z(cx, cy) + off + puff], uv = [cx, cy], idx = [];
  for (let k = 1; k <= rings; k++) for (const [x, y] of P) { const t = k / rings, X = mix(cx, x, t), Y = mix(cy, y, t); pos.push(X, Y, z(X, Y) + off * (k === rings && puff ? 0 : 1) + puff * Math.sqrt(1 - t * t)); uv.push(X, Y); }
  let area = 0; P.forEach((p, i) => { const q = P[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; }); const s = area > 0;
  const tri = (a, b, c) => (s ? idx.push(a, b, c) : idx.push(a, c, b));
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(0, 1 + i, 1 + j); for (let k = 0; k < rings - 1; k++) { const a = 1 + k * n; tri(a + i, a + n + i, a + n + j); tri(a + i, a + n + j, a + j); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
// cloth hanging open at the bottom: r(t) is its half width from top to hem, with folds that deepen on the way down
export const skirt = (top, bot, r, kz, fold = 0, nf = 9, N = 144, K = 40) => { const pos = [], uv = [], idx = []; for (let i = 0; i <= K; i++) for (let j = 0; j <= N; j++) { const t = i / K, a = j / N * Math.PI * 2, R = r(t) * (1 + fold * t * (Math.sin(a * nf) + 0.5 * Math.sin(a * (nf * 2 - 1) + 1))); pos.push(Math.sin(a) * R, mix(top, bot, t), Math.cos(a) * R * kz); uv.push(Math.sin(a) * R * 1.5, mix(top, bot, t) * 1.5); if (i < K && j < N) { const q = i * (N + 1) + j, b = q + N + 1; idx.push(q, b, q + 1, q + 1, b, b + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); weldNormals(g, N); return g; };
export const smooth = (P, n = 48) => new THREE.CatmullRomCurve3(P.map(([x, y]) => V(x, y)), true).getPoints(n).slice(0, n).map((p) => [p.x, p.y]);
