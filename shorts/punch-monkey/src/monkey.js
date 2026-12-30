// Punch, the troop and the orangutan plush. Same units and line as the people: 100 = 1 world unit, feet at y 0, facing right when turn > 0.
import { INK, vg, sh, ov, ln } from './stick.js';
const TAU = Math.PI * 2;
const FUR = {
  punch: { l: '#b79a80', c: '#93775f', d: '#5f4a45', belly: '#dccab4', face: '#f3b3a0', blush: '#ec8f86', pad: '#7a5450' },
  mom: { l: '#a99586', c: '#83706a', d: '#51434a', belly: '#cdbdb0', face: '#e8806f', blush: '#d2584f', pad: '#5e4146' },
  big: { l: '#b39f8a', c: '#8a7563', d: '#544240', belly: '#d3c3ae', face: '#e0705f', blush: '#c74b45', pad: '#5e4146' },
  boss: { l: '#97908c', c: '#6f6869', d: '#423d48', belly: '#bdb4b0', face: '#d95f52', blush: '#b8403c', pad: '#4c363d' },
  kid: { l: '#c4a684', c: '#a1815f', d: '#69503f', belly: '#e4d2b6', face: '#f4b7a2', blush: '#ec9486', pad: '#7a5450' },
  aunt: { l: '#bfa892', c: '#987e6a', d: '#5f4c48', belly: '#decfbd', face: '#ea8a78', blush: '#d5645a', pad: '#664850' },
};
// uneven soft head, wide cheeks, no two sides alike
const HEAD = [[-0.06, -1.0], [0.48, -0.9], [0.86, -0.54], [1.0, -0.04], [1.02, 0.4], [0.68, 0.82], [0.1, 0.99], [-0.48, 0.9], [-0.93, 0.52], [-1.04, 0.04], [-0.92, -0.48], [-0.58, -0.86]];
const spline = (g, P) => { const n = P.length, k = 0.172; g.moveTo(...P[0]); for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[i], d = P[(i + 1) % n], e = P[(i + 2) % n]; g.bezierCurveTo(b[0] + (d[0] - a[0]) * k, b[1] + (d[1] - a[1]) * k, d[0] - (e[0] - b[0]) * k, d[1] - (e[1] - b[1]) * k, d[0], d[1]); } g.closePath(); };
const headPts = (r, hh, f, h, seed = 0) => HEAD.map(([a, b], i) => { const M = HEAD[(12 - i) % 12], m = (f + 1) / 2, x = a * m - M[0] * (1 - m), y = b * m + M[1] * (1 - m), t = Math.atan2(y, x), q = 1 + 0.02 * Math.sin(3 * t + seed) + (h ? h[0] * (Math.cos(2 * t - h[1]) + 0.6 * Math.cos(3 * t + h[1] * 1.3)) : 0); return [x * r * q, y * hh * q]; });
// a shaggy edge: tufts along any closed list of points, hanging a little downwards
const shag = (g, P, n, amp, sag = 0.5, seed = 1) => { const N = P.length, at = (u) => { const x = (((u % 1) + 1) % 1) * N, i = Math.floor(x), k = x - i, a = P[i % N], b = P[(i + 1) % N]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }; let cx = 0, cy = 0; P.forEach((p) => { cx += p[0] / N; cy += p[1] / N; }); g.moveTo(...at(0)); for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n, m = at(u0 + 0.62 / n), e = at(u1), s = 0.7 + 0.6 * Math.abs(Math.sin(i * 7.3 + seed)), dx = m[0] - cx, dy = m[1] - cy, l = Math.hypot(dx, dy) || 1; g.quadraticCurveTo(...at(u0 + 0.3 / n).map((v, k) => v + (k ? dy : dx) / l * amp * 0.5 * s), m[0] + dx / l * amp * s, m[1] + dy / l * amp * s + amp * sag); g.quadraticCurveTo(m[0], m[1], ...e); } g.closePath(); };
const ring = (x, y, rx, ry, n = 28, rot = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, c = Math.cos(a) * rx, s = Math.sin(a) * ry; return [x + c * Math.cos(rot) - s * Math.sin(rot), y + c * Math.sin(rot) + s * Math.cos(rot)]; });
const smoothPts = (P, m = 4) => { const n = P.length, o = []; for (let i = 0; i < n; i++) { const p = [P[(i + n - 1) % n], P[i], P[(i + 1) % n], P[(i + 2) % n]]; for (let j = 0; j < m; j++) { const t = j / m; o.push([0, 1].map((k) => 0.5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t * t * t))); } } return o; };
const limb = (g, pts, W, c, out = 3) => { ln(g, W + out * 2, pts, INK); ln(g, W, pts, c); };
const tick = (g, c, ...L) => L.forEach(([x, y, s = 1]) => ln(g, 1.6, [[x - 4 * s, y], [x, y + 5 * s], [x + 4 * s, y]], c));

/* ---------- monkey head. p: mood calm|happy|grin|smug|shock|worry|sad|angry|sleep|shout, turn, up, talk, blink, back, jelly, tear */
function head(g, F, p, r, hh, baby) {
  const { mood = 'calm', turn = 0.5, up = 0, talk = 0, blink = 0, back = 0, jelly: J, seed = 0 } = p, f = Math.max(-1, Math.min(1, turn * 3));
  if (J) { g.translate(0, hh * 0.9); g.transform(1 + J.a, 0, J.k, 1 / (1 + J.a), 0, 0); g.translate(0, -hh * 0.9); }
  const P = headPts(r, hh, f, J?.h, seed), egg = () => shag(g, smoothPts(P), baby ? 26 : 30, baby ? 3.2 : 4.4, 0.35, seed), u = turn * r * 0.24, v = up * 6;
  for (const s of [-1, 1]) { const x = s * r * (0.99 - 0.1 * s * turn), y = hh * 0.02; ov(g, x, y, r * (baby ? 0.27 : 0.2), r * (baby ? 0.31 : 0.25), back ? F.c : F.face, 3); if (!back) ov(g, x + s * 1.5, y + 1.5, r * 0.13, r * 0.17, F.blush, 0); }
  sh(g, vg(g, -r * 0.5, -hh, r * 0.5, hh, F.l, F.c, F.d), egg, 3.2);
  if (baby) for (const [a, l] of [[-0.55, 12], [-0.22, 18], [0.1, 20], [0.4, 14]]) ln(g, 3, [[a * r * 0.7, -hh * 0.93], [a * r * 0.8 + 2, -hh * 1.05 - l * 0.4, a * r * 1.1 + f * 3, -hh - l * 0.75]], INK);
  if (back) { tick(g, F.d, [-r * 0.4, -hh * 0.3], [r * 0.3, -hh * 0.5], [0, 0], [r * 0.5, hh * 0.1], [-r * 0.5, hh * 0.3], [r * 0.1, hh * 0.45]); return; }
  // pink face: two rounded brows and a muzzle, like a soft heart
  g.save(); g.beginPath(); egg(); g.clip();
  const fw = r * 0.74, ft = v - hh * 0.48, mask = () => { g.moveTo(u, ft + hh * 0.1); g.bezierCurveTo(u + fw * 0.2, ft - hh * 0.2, u + fw, ft - hh * 0.1, u + fw * 1.02, v + hh * 0.06); g.bezierCurveTo(u + fw * 1.02, v + hh * 0.42, u + fw * 0.62, v + hh * 0.88, u, v + hh * 0.9); g.bezierCurveTo(u - fw * 0.62, v + hh * 0.88, u - fw * 1.02, v + hh * 0.42, u - fw * 1.02, v + hh * 0.06); g.bezierCurveTo(u - fw, ft - hh * 0.1, u - fw * 0.2, ft - hh * 0.2, u, ft + hh * 0.1); g.closePath(); };
  sh(g, vg(g, u - fw, 0, u + fw, hh * 0.4, F.face, F.face, F.blush), mask, 2.4); for (const s of [-1, 1]) { g.fillStyle = F.blush; g.globalAlpha = 0.55; g.beginPath(); g.ellipse(u + s * fw * 0.66, v + hh * 0.34, r * 0.17, r * 0.11, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
  tick(g, F.d, [-r * 0.78, -hh * 0.4], [r * 0.76, -hh * 0.46], [u * 0.4 - r * 0.2, -hh * 0.74], [u * 0.4 + r * 0.24, -hh * 0.72]); g.restore();
  const mx = u * 1.35, my = v + hh * 0.5, R = '#6a1a2c', wide = mood === 'shock' || mood === 'worry';
  for (const s of [-1, 1]) ov(g, mx + s * 3.4, v + hh * 0.24, 1.9, 1.5, '#7a3238', 0);
  if (talk > 0.1 || mood === 'shout') { const t = mood === 'shout' ? 1 : talk; ov(g, mx, my + 2, 9, 3 + t * 9, R, 2.3); if (mood === 'shout') { g.fillStyle = '#fff'; g.fillRect(mx - 6, my - 7, 12, 4); } }
  else if (mood === 'happy' || mood === 'grin') { g.save(); sh(g, mood === 'grin' ? '#fff' : R, () => { g.moveTo(mx - 13, my - 3); g.quadraticCurveTo(mx, my + 3, mx + 13, my - 3); g.quadraticCurveTo(mx + 9, my + 12, mx, my + 12); g.quadraticCurveTo(mx - 9, my + 12, mx - 13, my - 3); g.closePath(); }, 2.3); g.clip(); if (mood === 'grin') for (const i of [-1, 0, 1]) ln(g, 1.1, [[mx + i * 6, my - 4], [mx + i * 6, my + 14]]); else ov(g, mx, my + 12, 7, 5, '#f07f8c', 0); g.restore(); }
  else if (mood === 'shock') ov(g, mx, my + 3, 4.5, 6, R, 2.2);
  else if (mood === 'smug' || mood === 'sleep') ln(g, 2.5, [[mx - 7, my + 1], [mx, my + 6, mx + 8, my - 1]]);
  else if (mood === 'worry' || mood === 'sad') ln(g, 2.5, [[mx - 8, my + 6], [mx, my - 2, mx + 8, my + 6]]);
  else if (mood === 'angry') ln(g, 2.7, [[mx - 9, my + 3], [mx, my - 1, mx + 9, my + 3]]);
  else ln(g, 2.4, [[mx - 7, my + 1], [mx, my + 5, mx + 7, my + 1]]);
  const ey = v - hh * 0.08, sp = r * 0.36, E = baby ? 1.25 : 0.95;
  [-1, 1].forEach((s) => { const x = u + s * sp, sc = turn * s > 0.3 ? 0.9 : 1;
    if (mood === 'happy' || mood === 'sleep' || (blink && !wide)) { g.beginPath(); mood === 'happy' ? g.arc(x, ey + 3, 6 * E, Math.PI * 1.08, Math.PI * 1.92) : g.arc(x, ey - 2, 6 * E, Math.PI * 0.12, Math.PI * 0.88); g.strokeStyle = INK; g.lineWidth = 2.8; g.stroke(); }
    else if (wide) { ov(g, x, ey, 8.4 * E, 9 * E, '#fff', 2.3); ov(g, x + turn * 2.5, ey + up * 2.4, 3.6, 4.2, INK, 0); ov(g, x + turn * 2.5 - 1, ey - 1.6 + up * 2.4, 1.2, 1.3, '#fff', 0); }
    else { const half = mood === 'smug' || mood === 'angry'; g.save(); g.beginPath(); g.rect(x - 14, half ? ey - 2 : ey - 18, 28, 32); g.clip(); ov(g, x, ey, 5.2 * E * sc, 7 * E * sc, INK, 0); ov(g, x - 1.8 * E, ey - 2.4 * E, 1.9 * E, 2.2 * E, '#fff', 0); ov(g, x + 1.6 * E, ey + 2.6 * E, 0.9 * E, 1 * E, '#fff', 0); g.restore(); if (half) ln(g, 2.7, [[x - 8, ey - 1.5 + (mood === 'angry' ? s * 2.5 : 0)], [x + 8, ey - 1.5 + (mood === 'angry' ? s * -2.5 : 0)]]); }
    const T = { worry: [3, -4], sad: [3, -4], shock: [-3, -3], angry: [-3, 4], smug: [0, 0] }[mood] || [0, 0], a = s < 0 ? T : [T[1], T[0]]; if (baby || mood === 'angry' || mood === 'sad' || mood === 'worry') ln(g, 3.4, [[x - 6, ey - 13.5 * E + a[0]], [x, ey - 15.5 * E + (a[0] + a[1]) / 2, x + 6, ey - 13.5 * E + a[1]]], F.d); });
  if (p.tear) { const x = u + sp * 1.25, y = ey + 9 + p.tear * 16; sh(g, '#9fdcf6', () => { g.moveTo(x, y - 8); g.quadraticCurveTo(x + 6.5, y + 2, x, y + 5); g.quadraticCurveTo(x - 6.5, y + 2, x, y - 8); }, 1.8); }
}

/* ---------- a monkey. kind: who's coat; baby 1/0; pose 'stand' | 'sit' | 'walk' (on all fours) | 'lie'
   hL/hR hand targets from the hip, fL/fR feet, ph = step phase for walk, reach = front hand of a walker, held things are drawn by the caller */
export function drawMonkey(g, p) {
  const { kind = 'punch', baby = kind === 'punch' || kind === 'kid' ? 1 : 0, pose = 'stand', turn = 0.5, bob = 0, lean = 0, tilt = 0, back = 0, sq = 0 } = p, F = FUR[kind], f = turn >= 0 ? 1 : -1;
  const r = baby ? 41 : 40, hh = baby ? 37 : 37, bh = baby ? 56 : 92, w = baby ? 27 : 47, L = baby ? 34 : 42, LW = baby ? 15 : 24; g.lineCap = g.lineJoin = 'round';
  const foot = (x, y, s = 1, c = F.pad) => ov(g, x + f * 5 * s, y - 5 * s, (baby ? 12 : 16) * s, (baby ? 6.5 : 8.5) * s, c, 2.8), hand = (x, y) => ov(g, x, y, baby ? 8.5 : 11, baby ? 8 : 10, F.pad, 2.8);
  if (pose === 'walk') { const ph = p.ph || 0, bl = baby ? 46 : 74, by = -(L + (baby ? 16 : 24)) + Math.abs(Math.sin(ph)) * -3 + bob, st = (k) => [Math.sin(ph + k) * (baby ? 16 : 22), -Math.max(0, Math.cos(ph + k)) * (baby ? 10 : 13)], leg = (x, k, far) => { const [dx, dy] = st(k); limb(g, [[x, by + 6], [x + dx * 0.3 + f * 5, by * 0.45, x + dx, dy - 6]], LW, far ? F.d : F.c); foot(x + dx, dy, 0.9); };
    ln(g, baby ? 9 : 13, [[-f * bl * 0.92, by - 6], [-f * (bl * 0.92 + 14), by - 22, -f * (bl * 0.92 + 10), by - 34]], INK); ln(g, baby ? 4.5 : 8, [[-f * bl * 0.92, by - 6], [-f * (bl * 0.92 + 14), by - 22, -f * (bl * 0.92 + 10), by - 34]], F.c);
    leg(-f * bl * 0.6, 0, 1); if (!p.reach) leg(f * bl * 0.62, Math.PI, 1);
    const B = ring(0, by, bl, baby ? 25 : 38, 30); sh(g, vg(g, 0, by - 34, 0, by + 34, F.l, F.c, F.d), () => shag(g, B, 26, baby ? 4 : 6, 0.7, 2), 3.1); tick(g, F.d, [-bl * 0.5, by - 6], [0, by - 12], [bl * 0.4, by - 4], [-bl * 0.1, by + 8]);
    leg(-f * bl * 0.5, Math.PI, 0); if (p.reach) { limb(g, [[f * bl * 0.55, by + 2], [(f * bl * 0.55 + p.reach[0]) / 2, (by + p.reach[1]) / 2 + 8, p.reach[0], p.reach[1]]], LW, F.c); hand(...p.reach); } else leg(f * bl * 0.68, 0, 0);
    g.save(); g.translate(f * (bl + r * 0.42), by - hh * 0.62 + (p.hy || 0)); g.rotate(tilt); head(g, F, p, r, hh, baby); g.restore(); return; }
  if (pose === 'lie') { g.save(); g.translate(0, -20); sh(g, vg(g, 0, -28, 0, 26, F.l, F.c, F.d), () => shag(g, ring(-f * 22, 0, baby ? 44 : 70, baby ? 22 : 34), 26, 4, 0.6), 3.1); limb(g, [[-f * 50, 6], [-f * 66, 2, -f * 78, 14]], LW, F.c); foot(-f * 80, 20, 0.9); limb(g, [[f * 0, 2], [f * 18, 16, f * 34, 14]], LW * 0.9, F.c); hand(f * 38, 14); g.translate(f * 40, -r * 0.42); g.rotate(f * 0.35 + tilt); head(g, F, p, r, hh, baby); g.restore(); return; }
  const sit = pose === 'sit', hy = sit ? -10 + bob * 0.4 : -(L - 4) + bob;
  if (back && !p.only) { ln(g, baby ? 11 : 15, [[0, hy - 4], [f * 10, hy + 8, f * 16, hy - 2]], INK); ln(g, baby ? 6 : 10, [[0, hy - 4], [f * 10, hy + 8, f * 16, hy - 2]], F.c); }
  if (!sit && p.only !== 'arms') [[-1, p.fL], [1, p.fR]].forEach(([s, t]) => { const x = s * w * 0.5, [fx, fy] = t || [s * w * 0.62, 0]; limb(g, [[x, hy - 6], [(x + fx) / 2 + f * 5, (hy + fy) / 2, fx, fy - 8]], LW, s === f ? F.c : F.d); foot(fx, fy); });
  g.save(); g.translate(0, hy); g.rotate(lean); g.scale(1 + sq, 1 - sq);
  const arm = (i) => { const s = i ? 1 : -1, a = [s * w * 0.74, -bh * 0.8], t = (i ? p.hR : p.hL) || [s * (w + 8), -bh * 0.12], e = (i ? p.eR : p.eL) ?? s, dx = t[0] - a[0], dy = t[1] - a[1], d = Math.hypot(dx, dy) || 1, m = Math.max(3, (baby ? 20 : 34) - d * 0.12) * e; limb(g, [a, [(a[0] + t[0]) / 2 - (dy / d) * m, (a[1] + t[1]) / 2 + (dx / d) * m, t[0], t[1]]], LW * 0.88, s === f || p.front ? F.c : F.d); hand(...t); };
  if (p.only === 'arms') { arm(0); arm(1); g.restore(); return; }
  if (!p.front && !p.noArms) arm(f > 0 ? 0 : 1);
  const B = smoothPts([[0, -bh * 1.02], [w * 0.62, -bh * 0.94], [w * 0.92, -bh * 0.6], [w * 1.04, -bh * 0.22], [w * 0.8, bh * 0.1], [0, bh * 0.16], [-w * 0.84, bh * 0.1], [-w * 1.06, -bh * 0.24], [-w * 0.9, -bh * 0.62], [-w * 0.6, -bh * 0.94]]), body = () => shag(g, B, baby ? 24 : 32, baby ? 2.9 : 4.6, 0.6, 3);
  sh(g, vg(g, -w, -bh, w, 8, F.l, F.c, F.d), body, 3.1); g.save(); g.beginPath(); body(); g.clip(); if (!back) sh(g, vg(g, 0, -bh * 0.8, 0, 8, F.belly, F.belly, F.l), () => g.ellipse(f * w * 0.16, -bh * 0.36, w * 0.62, bh * 0.42, 0, 0, 7), 0); tick(g, F.d, [-w * 0.7, -bh * 0.4], [w * 0.74, -bh * 0.5], [-w * 0.6, -bh * 0.7], [w * 0.66, -bh * 0.14], ...(back ? [[0, -bh * 0.6], [-w * 0.2, -bh * 0.3], [w * 0.3, -bh * 0.36]] : [])); g.fillStyle = vg(g, 0, -bh, 0, -bh * 0.7, 'rgba(40,15,50,.32)', 'rgba(40,15,50,0)'); g.fillRect(-w * 1.3, -bh * 1.1, w * 2.6, bh * 0.42); g.restore();
  if (sit) for (const s of [-1, 1]) { const x = s * w * 0.95; limb(g, [[s * w * 0.5, -2], [x + s * 4, -bh * 0.42, x + s * 2, 2]], LW, F.c); foot(x, 9); }
  const nr = f > 0 ? 1 : 0, high = ((nr ? p.hR : p.hL) || [0, 0])[1] < -bh * 0.85; if (!high && !p.front && !p.noArms) arm(nr);
  g.save(); g.translate(f * 3 + (p.hx || 0), -bh - hh * 0.62 + (p.hy || 0)); g.rotate(tilt - lean * 0.5); head(g, F, p, r, hh, baby); g.restore();
  if ((high || p.front) && !p.noArms) arm(nr); if (p.front && !p.noArms) arm(1 - nr); g.restore();
}

/* ---------- the orangutan plush: our own design, orange shaggy fur, sewn seams, button eyes. pose 'sit' | 'flop' (dragged by one arm, lies along -x) */
const O = { l: '#f0924a', c: '#d96f30', d: '#93421f', skin: '#c99272', skin2: '#a87058' };
const oLimb = (g, pts, W) => { ln(g, W + 6, pts, INK); ln(g, W, pts, O.c); const n = 4; for (let i = 0; i < n; i++) { const t = (i + 0.7) / n, [a, m] = pts, k = m.length === 4 ? [m[0], m[1], m[2], m[3]] : [(a[0] + m[0]) / 2, (a[1] + m[1]) / 2, m[0], m[1]], x = (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * k[0] + t * t * k[2], y = (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * k[1] + t * t * k[3]; ln(g, 2, [[x - W * 0.35, y - 2], [x - W * 0.1, y + W * 0.42]], O.d); ln(g, 2, [[x + W * 0.2, y - 4], [x + W * 0.3, y + W * 0.36]], O.l); } };
const paw = (g, x, y, s = 1) => ov(g, x, y, 11 * s, 10 * s, O.skin, 2.8);
function plushHead(g, p) { const { tilt = 0, turn = 0.3, back = 0 } = p; g.save(); g.rotate(tilt); sh(g, vg(g, -20, -46, 20, 40, O.l, O.c, O.d), () => shag(g, smoothPts([[0, -46], [28, -40], [46, -14], [44, 16], [26, 38], [0, 43], [-28, 38], [-45, 14], [-45, -16], [-27, -41]]), 30, 6.5, 0.5, 5), 3.2);
  for (const [x, l] of [[-12, 13], [-3, 18], [7, 15], [15, 10]]) ln(g, 3, [[x, -45], [x + 2, -50 - l * 0.5, x + 5, -46 - l]], O.d); if (!back) { const u = turn * 9; ov(g, u, -9, 27, 19, O.skin, 2.4); ov(g, u, 13, 29, 21, O.skin, 2.4); ov(g, u, 1, 22, 13, O.skin, 0); for (const s of [-1, 1]) { ov(g, u + s * 11, -9, 6.6, 7.4, INK, 0); ov(g, u + s * 11 - 2, -12, 2.3, 2.6, '#fff', 0); ov(g, u + s * 4, 7, 2.2, 1.6, O.skin2, 0); } ln(g, 2.6, [[u - 15, 15], [u, 27, u + 15, 15]], '#5a2a24'); for (const x of [-9, 0, 9]) ln(g, 1.6, [[u + x, 17 + (x ? 0 : 3)], [u + x, 23 + (x ? 0 : 3)]], '#5a2a24'); } g.restore(); }
function plushBody(g) { sh(g, vg(g, -44, -90, 44, 6, O.l, O.c, O.d), () => shag(g, smoothPts([[0, -96], [30, -90], [45, -56], [48, -22], [34, -6], [0, -3], [-34, -6], [-48, -22], [-45, -56], [-30, -90]]), 34, 6, 0.7, 9), 3.2); g.globalAlpha = 0.5; sh(g, O.l, () => g.ellipse(3, -42, 25, 32, 0, 0, 7), 0); g.globalAlpha = 1; ln(g, 1.7, [[3, -72], [5, -44, 3, -14]], O.d); for (const y of [-62, -48, -34, -22]) ln(g, 1.7, [[-1, y], [9, y + 1]], O.d); for (const [x, y] of [[-32, -60], [30, -58], [-36, -28], [36, -30], [-22, -14], [24, -12]]) ln(g, 2, [[x, y], [x + 2, y + 13]], O.d); }
const plushLegs = (g) => { for (const s of [-1, 1]) { oLimb(g, [[s * 24, -16], [s * 48, -30, s * 56, -12]], 22); ov(g, s * 60, -11, 12, 14, O.skin, 2.8); } };
export function drawPlush(g, p = {}) { const { hL = [-84, -30], hR = [84, -30], turn = 0.3, tilt = 0, squish = 0, back = 0, bob = 0 } = p; g.lineCap = g.lineJoin = 'round';
  if (p.pose === 'flop') { const w = p.w || 0; g.save(); g.translate(0, -30); g.lineCap = 'round';
    for (const [y, k] of [[-4, 1], [10, -1]]) { oLimb(g, [[-40, y], [-76, y - 6 * w * k, -104, y + 8]], 21); ov(g, -110, y + 8, 12, 12, O.skin, 2.8); }
    oLimb(g, [[34, 10], [4, 26, -22, 24]], 18); paw(g, -26, 24, 0.9);
    g.save(); g.translate(-46, 2); g.rotate(Math.PI / 2 - 0.06); g.scale(0.8, 1); plushBody(g); g.restore();
    const h = p.hand || [150, -30]; oLimb(g, [[40, -6], [(40 + h[0]) / 2, 14 - w * 3, h[0], h[1] + 30]], 18); paw(g, h[0], h[1] + 30, 0.95);
    g.save(); g.translate(78, -14 + w * 2); g.scale(0.92, 0.92); plushHead(g, { tilt: 0.62 + w * 0.07, turn: 0.3 }); g.restore(); g.restore(); return; }
  g.save(); g.translate(0, bob); g.scale(1 + squish, 1 - squish); if (!p.armsOver) for (const [s, t] of [[-1, hL], [1, hR]]) { oLimb(g, [[s * 34, -80], [s * 74, -56, t[0], t[1]]], 20); paw(g, t[0], t[1]); } plushBody(g); plushLegs(g); g.save(); g.translate(0, -124); plushHead(g, { tilt, turn, back }); g.restore(); g.restore();
}
export const plushArms = (g, p) => { g.lineCap = g.lineJoin = 'round'; for (const [s, t, m] of [[-1, p.hL, p.mL], [1, p.hR, p.mR]]) { oLimb(g, [[s * 36, -82], [...(m || [s * 78, -48]), t[0], t[1]]], 20); paw(g, t[0], t[1]); } };

/* ---------- Punch and the plush on one card. mode 'hug' (he clings, face in her fur) | 'lap' (sits in her arms) | 'rest' (asleep beside her, her arm over him) */
export function drawPair(g, p) { const { mode = 'hug', t = 0, squeeze = 0 } = p, P = { kind: 'punch', turn: p.turn ?? -0.5, mood: p.mood, blink: p.blink, jelly: p.jelly, talk: p.talk, tear: p.tear, up: p.up }; void t;
  if (mode === 'rest') { drawPlushAt(g, -46, 0, { tilt: 0.24, turn: 0.75, armsOver: 1 }); g.save(); g.translate(-46, 0); plushArms(g, { hL: [-78, -22], hR: [150, -36], mR: [104, -96] }); g.restore(); g.save(); g.translate(52, 0); drawMonkey(g, { ...P, pose: 'lie', turn: -0.6, mood: 'sleep', tilt: 0.12 }); g.restore(); paw(g, 98, -36, 1.05); return; }
  if (mode === 'drag') { const f = p.turn >= 0 ? 1 : -1, ph = p.ph || 0; g.save(); g.scale(f, 1); drawPlushAt(g, -112, 0, { pose: 'flop', w: Math.sin(ph), hand: [158, -34] }, 1.05); g.translate(96, 0); drawMonkey(g, { ...P, turn: Math.abs(p.turn), pose: 'walk', ph, back: 0 }); g.restore(); const S0 = p.turn; void S0; g.save(); g.scale(f, 1); limb(g, [[122, -42], [96, -20, 54, -36]], 14, FUR.punch.c); ov(g, 54, -36, 8.5, 8, FUR.punch.pad, 2.8); g.restore(); return; }
  if (mode === 'lap') { drawPlushAt(g, 0, 0, { armsOver: 1, tilt: p.pt || 0, turn: 0.1, up: 1, hx: 0 }, 1.18); g.save(); g.translate(0, -6); g.scale(0.82, 0.82); drawMonkey(g, { ...P, pose: 'sit', hL: p.hL || [-30, -20], hR: p.hR || [30, -20] }); g.restore(); g.save(); g.scale(1.18, 1.18); plushArms(g, { hL: [-20, -30], hR: [22, -26] }); g.restore(); return; }
  g.save(); g.translate(-28, 0); g.scale(1.12, 1.12); if (p.arm !== 0) plushArms(g, { hL: [-84, -30], hR: [106, -26], mR: [112, -84] }); g.restore();
  drawPlushAt(g, -28, 0, { armsOver: 1, tilt: -0.1 + (p.pt || 0), turn: 0.6, squish: squeeze * 0.05 }, 1.12); g.save(); g.translate(44 - squeeze * 8, 0); drawMonkey(g, { ...P, pose: p.stand ? 'stand' : 'sit', front: 1, lean: -0.16 - squeeze * 0.05, tilt: -0.1 + (p.tilt || 0), hL: [-66, -58], hR: [-48, -30], eR: -1, eL: 1 }); g.restore(); if (p.arm !== 0) paw(g, 86, -27, 1.12);
}
const drawPlushAt = (g, x, y, p, s = 1) => { g.save(); g.translate(x, y); g.scale(s, s); drawPlush(g, p); g.restore(); };

// a grown monkey (or mother) holding a little one: body, then the little one, then her arms round it
export function drawCuddle(g, p) { const { by = 'aunt', who = 'punch', k = 0.6, close = 1 } = p, A = { kind: by, pose: 'sit', turn: p.turn, mood: p.big || 'happy', blink: p.blink, jelly: p.jelly, tilt: p.tilt || 0.06, bob: p.bob, back: p.back }, hy = -14;
  if (p.back) return drawMonkey(g, A); drawMonkey(g, { ...A, hL: [-30 - 30 * (1 - close), -26], hR: [36 + 34 * (1 - close), -30], eL: -1, eR: 1 }); g.save(); g.translate(4, hy + 12); g.scale(k, k); drawMonkey(g, { kind: who, pose: 'sit', turn: -(p.turn || 0.5) * 0.7, mood: p.mood || 'sleep', jelly: p.jelly, hL: [-20, -30], hR: [20, -28], tilt: -0.12, front: 1 }); g.restore(); if (close > 0.6) for (const s of [-1, 1]) ov(g, 4 + s * 27, -26, 9.5, 9, (FUR[by] || FUR.big).pad, 2.8); }
/* small things */
export const drawTowel = (g) => { g.save(); g.rotate(-0.08); sh(g, vg(g, 0, -34, 0, 0, '#ffffff', '#d8e6f2', '#9fb6d0'), () => g.roundRect(-42, -34, 84, 34, 15), 3); for (const x of [-26, -18, 20, 28]) ln(g, 3, [[x, -33], [x + 1, -1]], '#5a9ad0'); ov(g, 42, -17, 9, 16, '#eef5fb', 2.6); ln(g, 1.8, [[42, -25], [47, -17, 42, -10], [39, -14, 42, -18]]); g.restore(); };
const plushie = (g, c, c2, ears) => { ov(g, 0, -28, 25, 28, c, 3); ov(g, 0, -24, 14, 17, c2, 0); for (const s of [-1, 1]) { ov(g, s * 24, -36, 8, 13, c, 2.8, s * 0.5); ov(g, s * 14, -5, 11, 9, c, 2.8); } ears(); ov(g, 0, -70, 25, 23, c, 3); for (const s of [-1, 1]) ov(g, s * 9, -73, 3.2, 3.8, INK, 0); };
export const drawTeddy = (g) => { plushie(g, '#b98352', '#e6c398', () => { for (const s of [-1, 1]) ov(g, s * 19, -88, 9, 9, '#b98352', 2.8); }); ov(g, 0, -63, 10, 8, '#e6c398', 2); ov(g, 0, -66, 4, 3, INK, 0); };
export const drawBunny = (g) => { plushie(g, '#f4e6f0', '#ffffff', () => { for (const s of [-1, 1]) { ov(g, s * 10, -106, 8, 24, '#f4e6f0', 2.8, s * 0.14); ov(g, s * 10, -106, 3.6, 16, '#f3a9bd', 0, s * 0.14); } }); ov(g, 0, -65, 3.4, 2.6, '#e87a94', 0); ln(g, 1.8, [[-5, -59], [0, -56, 5, -59]]); };
export const drawElephant = (g) => { plushie(g, '#8fb0d4', '#c4d8ec', () => { for (const s of [-1, 1]) ov(g, s * 29, -72, 15, 18, '#8fb0d4', 2.8); }); ln(g, 15, [[0, -64], [4, -46, 15, -44]]); ln(g, 9.5, [[0, -64], [4, -46, 15, -44]], '#8fb0d4'); };
export const drawTag = (g, { s = 'PUNCH', w = 128, c = '#d8453c' }) => { sh(g, '#fffaf0', () => g.roundRect(-w / 2, -48, w, 44, 9), 3.4); sh(g, c, () => g.roundRect(-w / 2, -48, w, 11, 4), 2.4); g.fillStyle = INK; g.font = '900 27px Mont'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, -20); };
export const drawFlowers = (g, { c = 0 }) => { const K = [['#ffffff', '#f2c14e'], ['#f7a8c0', '#f2e07a'], ['#ffd45e', '#c9772c'], ['#b79ae0', '#f6e39a']]; for (const [i, [x, y]] of [[-22, -52], [0, -64], [22, -52], [-11, -40], [12, -40]].entries()) { ln(g, 3, [[x * 0.3, -6], [x, y]], '#4d8a4a'); } sh(g, '#f3e7d4', () => { g.moveTo(-32, -40); g.lineTo(32, -40); g.lineTo(8, 0); g.lineTo(-8, 0); g.closePath(); }, 2.8); for (const [i, [x, y]] of [[-22, -52], [0, -64], [22, -52], [-11, -42], [12, -42]].entries()) { const [a, b] = K[(c + i) % 4]; for (let k = 0; k < 6; k++) ov(g, x + Math.cos(k * 1.047) * 8, y + Math.sin(k * 1.047) * 8, 6, 6, a, 1.4); ov(g, x, y, 5, 5, b, 1.4); } };
export const drawPhoto = (g) => { sh(g, '#7a4a2e', () => g.roundRect(-72, -150, 144, 150, 6), 3.6); sh(g, vg(g, 0, -138, 0, -12, '#bfe0f2', '#f7e3c2'), () => g.rect(-60, -138, 120, 126), 2.6); g.save(); g.beginPath(); g.rect(-59, -137, 118, 124); g.clip(); g.translate(0, -16); g.scale(0.82, 0.82); drawMonkey(g, { kind: 'punch', pose: 'sit', turn: 0.35, mood: 'happy' }); g.restore(); };
export const drawHeart = (g, { c = '#f0506a' }) => sh(g, c, () => { g.moveTo(0, -6); g.bezierCurveTo(-34, -30, -20, -56, 0, -40); g.bezierCurveTo(20, -56, 34, -30, 0, -6); g.closePath(); }, 3);
