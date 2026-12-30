// The pigeons. Same units and line style as the people: 100 = 1 world unit, feet at y 0, about 150 tall without a helmet.
import { INK, vg, sh, ov, ln } from './stick.js';
// every bird has its own colours, build and head
export const BIRDS = {
  ace: { l: '#aab4cc', c: '#7f8cab', d: '#4f5a7c', neck: ['#4fae8c', '#6a5fb0', '#8a4f9a'], bar: '#343a58', w: 40, h: 62, r: 31, hh: 29, sk: 0.07 },
  rust: { l: '#e8c8a4', c: '#c08a62', d: '#84543f', neck: ['#c87a4a', '#a8506a', '#7a3a5c'], bar: '#6a3828', w: 47, h: 54, r: 30, hh: 26, sk: -0.09 },
  snow: { l: '#ffffff', c: '#dcdce8', d: '#a4a2bc', neck: ['#c4e0d0', '#c8bcdc', '#bcaccc'], bar: '#8c88a4', w: 34, h: 68, r: 27, hh: 32, sk: 0.12 },
  soot: { l: '#6a6e86', c: '#474a62', d: '#2a2b40', neck: ['#2f8a78', '#4a489a', '#6a3a80'], bar: '#1a1a2a', w: 43, h: 58, r: 32, hh: 28, sk: 0.03 },
};
export const PIGEON_LEGS = 24;
/* p: who, mood calm|happy|smug|shock|worry|focus|angry, turn -1..1, up, talk, blink, tilt, lean, bob, sq, jelly,
   peck 0..1 (the head shoots forward and down), wing 0..1 (near wing up), legs false, hat, strap, seed (a grain in the beak) */
export function drawPigeon(g, p) {
  const { who = 'ace', mood = 'calm', turn = 0.4, up = 0, talk = 0, blink = 0, tilt = 0, lean = 0, bob = 0, sq = 0, peck = 0, wing = 0, wing2 = 0, jelly: J } = p, B = BIRDS[who];
  const f = turn >= 0 ? 1 : -1, k = Math.min(1, Math.abs(turn) * 1.6), { w, h, r, hh } = B, L = p.legs === false ? 0 : PIGEON_LEGS, hy = -L + bob;
  g.lineCap = g.lineJoin = 'round';
  if (L) [[-1, p.fL], [1, p.fR]].forEach(([s, t]) => { const x = s * w * 0.4, [fx, fy] = t || [s * w * 0.46, 0]; for (const [W, c] of [[7, INK], [3.8, '#e8837a']]) { ln(g, W, [[x, hy - 4], [fx, fy - 4]], c); for (const a of [-0.9, 0.1, 1.0]) ln(g, W, [[fx, fy - 4], [fx + f * 7 * k + a * 11, fy - 1 + (1 - Math.abs(a)) * 2]], c); } });
  g.save(); g.translate(0, hy); g.rotate(lean); g.scale(1 + sq, 1 - sq);
  // tail
  g.save(); g.translate(-f * w * 0.62 * k, -h * 0.3); g.rotate(-f * 0.28 * k); for (const a of [-0.13, 0.13, 0]) { g.save(); g.rotate(a); sh(g, vg(g, 0, 0, -f * 60, 0, B.c, B.d, B.bar), () => { g.moveTo(0, -11); g.lineTo(-f * (18 + 42 * k), -8); g.quadraticCurveTo(-f * (24 + 44 * k), 1, -f * (18 + 42 * k), 10); g.lineTo(0, 12); g.closePath(); }, 2.6); g.restore(); } g.restore();
  const wingAt = (s, lift, far) => { g.save(); g.translate(s * w * (0.34 + 0.32 * (1 - k)) - (far ? 0 : f * w * 0.12 * k), -h * 0.76); g.rotate(-s * (0.12 + lift * 2.1)); const l = h * (0.86 + lift * 0.25), W = 19 - 5 * (1 - k); sh(g, vg(g, 0, -8, 0, l, B.l, far ? B.d : B.c, B.d), () => { g.moveTo(-W * 0.7, -4); g.bezierCurveTo(-W * 1.3, l * 0.4, -s * 6 - W * 0.6, l * 0.8, -s * 9, l); g.lineTo(-s * 1, l * 0.86); g.lineTo(s * 2, l * 0.95); g.lineTo(s * 6, l * 0.78); g.bezierCurveTo(W * 1.1, l * 0.56, W * 1.3, l * 0.16, W * 0.7, -5); g.quadraticCurveTo(0, -14, -W * 0.7, -4); g.closePath(); }, 2.8);
    for (const y of [0.48, 0.66]) ln(g, 4.6, [[-W * 0.8, l * y], [0, l * (y + 0.07), W * 0.86, l * (y - 0.04)]], B.bar); for (const [x, y] of [[-6, 0.16], [4, 0.2], [-2, 0.32]]) ln(g, 1.3, [[x - 4, l * y], [x, l * y + 4, x + 4, l * y]], 'rgba(30,20,50,.4)'); g.restore(); };
  if (wing2 || k < 0.45) wingAt(-f, wing2, k >= 0.45);
  // plump, lopsided body
  const P = [[-0.1, -1.04], [0.46, -0.98], [0.94, -0.7], [1.08, -0.32], [0.82, 0.02], [0.24, 0.12], [-0.4, 0.1], [-0.92, -0.06], [-1.02, -0.4], [-0.74, -0.82]].map(([x, y]) => [x * w * f, y * h * (1 + B.sk * x * 0.6)]);
  const body = () => { const n = P.length, q = 0.17; g.moveTo(...P[0]); for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[i], d = P[(i + 1) % n], e = P[(i + 2) % n]; g.bezierCurveTo(b[0] + (d[0] - a[0]) * q, b[1] + (d[1] - a[1]) * q, d[0] - (e[0] - b[0]) * q, d[1] - (e[1] - b[1]) * q, ...d); } g.closePath(); };
  sh(g, vg(g, -w * 0.6, -h, w * 0.6, 6, B.l, B.c, B.d), body, 0); g.save(); g.beginPath(); body(); g.clip(); ov(g, f * w * 0.3 * k, -h * 0.34, w * 0.62, h * 0.4, 'rgba(255,250,255,.22)', 0);
  for (const [x, y] of [[0.2, -0.5], [0.55, -0.44], [0.36, -0.28], [0.04, -0.24], [0.62, -0.18], [0.24, -0.06]]) ln(g, 1.4, [[f * x * w - 4, y * h], [f * x * w, y * h + 4.5, f * x * w + 4, y * h]], 'rgba(30,20,60,.38)');
  g.fillStyle = vg(g, w * 0.1, 0, w * 1.1, 0, 'rgba(40,15,70,0)', 'rgba(40,15,70,.3)'); g.fillRect(-w * 1.3, -h * 1.2, w * 2.6, h * 1.5); g.restore(); sh(g, null, body, 3.1);
  if (p.strap) { g.save(); g.beginPath(); body(); g.clip(); for (const [W, c] of [[13, INK], [8.6, '#c8a064']]) { ln(g, W, [[-w * 1.2, -h * 0.34], [0, -h * 0.2, w * 1.2, -h * 0.4]], c); ln(g, W, [[-f * w * 0.1, -h * 1.1], [f * w * 0.5, -h * 0.7, f * w * 0.42, -h * 0.24]], c); } g.restore(); sh(g, '#e8c050', () => g.roundRect(f * w * 0.42 - 8, -h * 0.36, 16, 13, 3), 2.2); sh(g, '#8a5a34', () => g.rect(f * w * 0.42 - 3.4, -h * 0.36 + 3.6, 6.8, 5.6), 1.4); }
  wingAt(f, wing, false);
  // neck, shining green to purple, bends as the head goes for a peck
  const hx = f * (6 + 6 * k) + turn * peck * 34, yy = -h - hh * 1.06 + peck * 32, nx = f * w * 0.24 * k, ny = -h * 0.8, nw = r * 0.66;
  const neck = () => { g.moveTo(nx - w * 0.6, ny + 9); g.bezierCurveTo(nx - w * 0.5, ny - 14, hx - nw * 0.95, yy + hh * 0.9, hx - nw, yy + hh * 0.25); g.lineTo(hx + nw, yy + hh * 0.25); g.bezierCurveTo(hx + nw * 0.95, yy + hh * 0.9, nx + w * 0.62, ny - 12, nx + w * 0.62, ny + 9); };
  sh(g, vg(g, 0, yy, 0, ny + 9, B.c, ...B.neck), () => { neck(); g.quadraticCurveTo(nx + w * 0.4, ny + 22, nx + w * 0.2, ny + 13); g.quadraticCurveTo(nx, ny + 25, nx - w * 0.2, ny + 13); g.quadraticCurveTo(nx - w * 0.42, ny + 20, nx - w * 0.6, ny + 9); }, 0); sh(g, null, neck, 3);
  for (const [x, y] of [[-0.24, 0.46], [0.16, 0.56], [-0.04, 0.78], [0.32, 0.84], [-0.34, 0.9]]) { const Y = yy + (ny + 9 - yy) * y, X = hx + (nx - hx) * y + x * w; ln(g, 1.6, [[X - 4, Y], [X, Y + 4, X + 4, Y]], 'rgba(255,255,255,.4)'); }
  /* head */
  g.save(); g.translate(hx, yy); g.rotate(tilt - lean * 0.6 + f * k * peck * 0.55); if (J) { g.translate(0, hh * 0.9); g.transform(1 + J.a, 0, J.k, 1 / (1 + J.a), 0, 0); g.translate(0, -hh * 0.9); }
  const skull = () => { g.moveTo(-r * 0.08 * f, -hh * 1.04); g.bezierCurveTo(f * r * 0.66, -hh * 1.12, f * r * 1.04, -hh * 0.5, f * r * 1.0, hh * 0.06); g.bezierCurveTo(f * r * 0.96, hh * 0.66, f * r * 0.5, hh * 1.0, f * r * 0.02, hh * 0.98); g.bezierCurveTo(-f * r * 0.62, hh * 1.0, -f * r * 1.06, hh * 0.56, -f * r * 0.99, -hh * 0.06); g.bezierCurveTo(-f * r * 0.94, -hh * 0.66, -f * r * 0.62, -hh * (0.98 - B.sk), -f * r * 0.08, -hh * 1.04); g.closePath(); };
  sh(g, vg(g, -r * 0.5, -hh, r * 0.6, hh, B.l, B.c, B.d), skull, 3.1); for (const [x, y] of [[-0.66, 0.36], [0.62, 0.46], [-0.2, -0.76]]) ln(g, 1.3, [[x * r - 4, y * hh], [x * r, y * hh + 4, x * r + 4, y * hh]], 'rgba(30,20,60,.4)');
  const u = turn * 9, v = up * 5, wide = mood === 'shock' || mood === 'worry';
  // eyes: big, orange, a little mad
  [-1, 1].forEach((s) => { const x = u + s * r * 0.45, y = v - 4, q = turn * s > 0.3 ? 0.86 : 1; if (mood === 'happy' || (blink && !wide)) { g.beginPath(); mood === 'happy' ? g.arc(x, y + 3, 7 * q, Math.PI * 1.08, Math.PI * 1.92) : g.arc(x, y - 2, 7 * q, Math.PI * 0.12, Math.PI * 0.88); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); return; }
    const R = wide ? 11 : 9.6; ov(g, x, y, R * q, R * 1.04, '#fffaf0', 2.3); g.save(); g.beginPath(); g.ellipse(x, y, R * q, R * 1.04, 0, 0, 7); g.clip(); const px = x + turn * 3.4 + (p.look || 0) * 4, py = y + up * 3.4 + peck * 2, I = wide ? 5.2 : 6.9; ov(g, px, py, I, I, '#f08a24', 1.4); ov(g, px, py, I * 0.5, I * 0.52, INK, 0); ov(g, px - 1.9, py - 2.2, 1.5, 1.5, '#fff', 0);
    const lid = { smug: 9, focus: 6, angry: 6 }[mood] || 0; if (lid) { g.fillStyle = B.d; g.beginPath(); const a = mood === 'smug' ? 0 : 5; g.moveTo(x - 14, y - 14); g.lineTo(x + 14, y - 14); g.lineTo(x + 14, y - 12 + lid + (s < 0 ? a : -a * 0.4)); g.lineTo(x - 14, y - 12 + lid + (s > 0 ? a : -a * 0.4)); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.6; g.stroke(); } g.restore(); ov(g, x, y, R * q, R * 1.04, null, 2.3); });
  // beak with its white bump; it opens for talk, shock and laughter
  const bx = u * 0.8 + turn * 9, by = v + 7, len = 8 + 9 * k, tx = bx + f * len * k, ty = by + 12 - 2 * k, jaw = (mood === 'shock' ? 7 : mood === 'happy' ? 4 : 0) + talk * 7, bw = 9.5;
  if (jaw) sh(g, '#c8705c', () => { g.moveTo(bx - bw * 0.8, by + 4); g.quadraticCurveTo(tx - f * 6 * k, ty + jaw + 5, tx - f * 5 * k, ty + jaw + 1); g.lineTo(bx + bw * 0.8, by + 3); g.closePath(); }, 2.4);
  sh(g, vg(g, 0, by - 6, 0, ty + 6, '#6e6878', '#4a4456', '#332e40'), () => { g.moveTo(bx - bw, by - 1); g.quadraticCurveTo(bx, by - 8, bx + bw, by - 1); g.quadraticCurveTo(tx + (1 - k) * 5 + f * 5 * k, ty - 5, tx, ty + 4); g.quadraticCurveTo(tx - f * 7 * k - (1 - k) * 5, ty - 1, bx - bw, by + 5 - (f > 0 ? 0 : 3)); g.closePath(); }, 2.6); ln(g, 1.3, [[bx, by], [(bx + tx) / 2, (by + ty) / 2 - 3, tx, ty]], 'rgba(255,255,255,.35)');
  for (const s of [-1, 1]) ov(g, bx + s * 4.4, by - 3, 5.4, 4.4, '#fbf6f2', 2); if (p.seed) ov(g, tx + f * 2, ty + 5, 4.6, 3.4, '#f2c860', 1.8, 0.4);
  if (mood === 'worry' || mood === 'angry') [-1, 1].forEach((s) => ln(g, 4.4, [[u + s * r * 0.75, -hh * 0.62 + (mood === 'angry' ? -4 : 4)], [u + s * r * 0.2, -hh * 0.62 + (mood === 'angry' ? 4 : -4)]], INK));
  if (p.hat) { g.save(); g.scale(f, 1); const X = Math.abs(turn) * 5, lea = vg(g, -r, -hh * 1.3, r, 0, '#b87a48', '#8a5230', '#54301f');
    sh(g, lea, () => { g.moveTo(-r * 1.07, hh * 0.5); g.bezierCurveTo(-r * 1.26, -hh * 0.5, -r * 0.8, -hh * 1.3, 0, -hh * 1.3); g.bezierCurveTo(r * 0.86, -hh * 1.32, r * 1.22, -hh * 0.62, r * 1.06, hh * 0.06); g.quadraticCurveTo(r * 0.98, -hh * 0.36, r * 0.66, -hh * 0.52); g.quadraticCurveTo(0, -hh * 0.74, -r * 0.56, -hh * 0.5); g.quadraticCurveTo(-r * 0.86, -hh * 0.2, -r * 0.7, hh * 0.56); g.quadraticCurveTo(-r * 0.92, hh * 0.76, -r * 1.07, hh * 0.5); g.closePath(); }, 3);
    ln(g, 1.5, [[X * 0.6, -hh * 1.28], [X, -hh * 0.95, X * 1.1, -hh * 0.64]], 'rgba(40,16,20,.6)'); ln(g, 2.2, [[-r * 0.8, hh * 0.6], [-r * 0.4, hh * 1.05, r * 0.1, hh * 1.0]], '#54301f');
    ln(g, 8, [[-r * 1.0, -hh * 0.72], [0, -hh * 1.06, r * 1.02, -hh * 0.76]]); ln(g, 4.6, [[-r * 1.0, -hh * 0.72], [0, -hh * 1.06, r * 1.02, -hh * 0.76]], '#3c3444'); for (const s of [-1, 1]) { const x = X + s * r * 0.38; ov(g, x, -hh * 0.92, 10.5, 9, '#d8b45a', 2.4, s * 0.1); ov(g, x, -hh * 0.92, 7.2, 6, vg(g, x - 6, -hh * 1.1, x + 6, -hh * 0.7, '#e8fbff', '#7fc4e0', '#3c7aa8'), 1.6, s * 0.1); ln(g, 1.6, [[x - 4, -hh * 0.9], [x - 1, -hh * 1.03]], '#fff'); } g.restore(); }
  g.restore(); g.restore();
}
