// Stick people, version 2: fine outlines, long thin limbs, slim pill bodies, turned heads.
// 100 units = 1 world unit, feet at 0,0, about 225 tall without a hat.
export const INK = '#1b1220';
const LW = 3.1, LIMB = 4.7, TAU = Math.PI * 2;
export const vg = (g, x0, y0, x1, y1, ...c) => { const r = g.createLinearGradient(x0, y0, x1, y1); c.forEach((k, i) => r.addColorStop(i / (c.length - 1), k)); return r; };
export const sh = (g, fill, path, lw = LW, ink = INK) => { g.beginPath(); path(); if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { g.strokeStyle = ink; g.lineWidth = lw; g.stroke(); } };
export const ov = (g, x, y, rx, ry, fill, lw = LW, rot = 0, ink = INK) => sh(g, fill, () => g.ellipse(x, y, rx, ry, rot, 0, TAU), lw, ink);
export const ln = (g, w, pts, col = INK) => { g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) p.length === 6 ? g.bezierCurveTo(...p) : p.length === 4 ? g.quadraticCurveTo(...p) : g.lineTo(...p); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
// two-bone limb: from a to target b, joint pushed to side `s`
const joint = (ax, ay, bx, by, l1, l2, s) => { const dx = bx - ax, dy = by - ay, d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.4) || 1, a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), ux = dx / Math.hypot(dx, dy), uy = dy / Math.hypot(dx, dy); return [ax + ux * a - uy * h * s, ay + uy * a + ux * h * s, ax + ux * d, ay + uy * d]; };
const limb = (g, ax, ay, bx, by, l1, l2, s, w = LIMB, col = INK) => { const [kx, ky, ex, ey] = joint(ax, ay, bx, by, l1, l2, s); g.beginPath(); g.moveTo(ax, ay); g.arcTo(kx, ky, ex, ey, 5); g.lineTo(ex, ey); g.strokeStyle = col; g.lineWidth = w; g.stroke(); return [ex, ey, kx, ky]; };

/* ---------- costumes: painted inside the clipped body, w = half width, h = height, origin at hip ---------- */
const seam = 'rgba(30,16,34,.75)', fold = 'rgba(30,16,50,.28)';
const COSTUME = {
  singlet: { c: ['#fdf8ee', '#efe6dc', '#b9abc0'], draw(g, w, h, p) { sh(g, p.trim, () => { g.moveTo(-w - 4, -h * 0.72); g.lineTo(w + 4, -h * 0.42); g.lineTo(w + 4, -h * 0.26); g.lineTo(-w - 4, -h * 0.56); g.closePath(); }, 1.6); sh(g, vg(g, 0, -20, 0, 6, p.shorts, p.shorts2), () => g.rect(-w - 5, -h * 0.2, w * 2 + 10, 40), 2); ln(g, 1.4, [[0, -h * 0.2], [1, 6]], seam); ln(g, 1.4, [[-w * 0.55, -h * 0.12], [-w * 0.7, 6]], seam);
    if (p.num) { sh(g, '#fffdf6', () => g.rect(-w * 0.56, -h * 0.68, w * 1.12, 22), 1.8); g.fillStyle = INK; g.font = '900 17px Mont, Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.num, 0, -h * 0.68 + 12); for (const x of [-1, 1]) ov(g, x * w * 0.46, -h * 0.68 + 3.5, 1, 1, '#8c8794', 0); }
    ln(g, 1.6, [[-w * 0.42, -h - 2], [0, -h * 0.8, w * 0.42, -h - 2]], seam); ln(g, 1.3, [[-w * 0.3, -h * 0.3], [-w * 0.5, -h * 0.26, -w * 0.8, -h * 0.29]], fold); ln(g, 1.3, [[w * 0.9, -h * 0.75], [w * 0.6, -h * 0.72, w * 0.5, -h * 0.66]], fold); } },
  mail: { c: ['#f3ead6', '#e4d6bd', '#a794a6'], draw(g, w, h) { sh(g, vg(g, 0, -h * 0.3, 0, 8, '#6d6a86', '#454159'), () => g.rect(-w - 5, -h * 0.26, w * 2 + 10, 40), 2); ln(g, 2.6, [[-w, -h * 0.26], [w, -h * 0.26]], '#5a3420'); sh(g, '#e0b040', () => g.rect(-4, -h * 0.26 - 3.5, 8, 7), 1.4); ln(g, 1.5, [[2, -h], [2, -h * 0.28]], seam); for (let i = 0; i < 4; i++) ov(g, 5, -h * 0.86 + i * 13, 1.4, 1.4, '#8c6a58', 0.8); sh(g, '#fffaf0', () => { g.moveTo(-11, -h - 3); g.lineTo(2, -h * 0.84); g.lineTo(-9, -h * 0.76); g.lineTo(-17, -h * 0.94); g.closePath(); }, 1.6); sh(g, '#fffaf0', () => { g.moveTo(14, -h - 3); g.lineTo(2, -h * 0.84); g.lineTo(12, -h * 0.77); g.lineTo(19, -h * 0.94); g.closePath(); }, 1.6);
    ln(g, 1.4, [[w * 0.35, -h * 0.62], [w * 0.85, -h * 0.62], [w * 0.85, -h * 0.44], [w * 0.6, -h * 0.4], [w * 0.35, -h * 0.44], [w * 0.35, -h * 0.62]], seam); ln(g, 1.3, [[-w * 0.9, -h * 0.4], [-w * 0.5, -h * 0.44, -w * 0.3, -h * 0.36]], fold); ln(g, 1.3, [[-w * 0.85, -h * 0.55], [-w * 0.6, -h * 0.58, -w * 0.45, -h * 0.52]], fold); } },
  vest: { c: ['#a8453f', '#94343a', '#5a1f3a'], draw(g, w, h) { sh(g, '#fbf6ec', () => { g.moveTo(-w * 0.6, -h - 6); g.lineTo(w * 0.6, -h - 6); g.lineTo(2, -h * 0.5); g.closePath(); }, 1.8); for (let x = -12; x < 14; x += 5) ln(g, 1, [[x, -h - 4], [x * 0.35 + 1, -h * 0.55]], 'rgba(60,90,170,.55)'); sh(g, '#2f5a8c', () => { g.moveTo(1, -h * 0.94); g.lineTo(-10, -h * 1.0); g.lineTo(-10, -h * 0.84); g.lineTo(1, -h * 0.9); g.lineTo(12, -h * 0.84); g.lineTo(12, -h * 1.0); g.closePath(); }, 1.8); ln(g, 1.7, [[2, -h * 0.5], [2, 6]], seam); for (let i = 0; i < 4; i++) ov(g, 6, -h * 0.42 + i * 11, 1.8, 1.8, '#f0c65a', 1); for (const s of [-1, 1]) { ln(g, 1.4, [[s * w * 0.35, -h * 0.26], [s * w * 0.82, -h * 0.29]], seam); ln(g, 1.2, [[s * w * 0.35, -h * 0.22], [s * w * 0.82, -h * 0.25]], fold); } g.beginPath(); g.moveTo(6, -h * 0.4); g.quadraticCurveTo(w * 0.5, -h * 0.08, w * 0.62, -h * 0.27); g.strokeStyle = '#f0c65a'; g.lineWidth = 1.8; g.stroke(); } },
  duster: { c: ['#d2b483', '#bf9c6b', '#7a5a5c'], draw(g, w, h) { sh(g, '#a78252', () => { g.moveTo(-w * 0.62, -h - 6); g.lineTo(1, -h * 0.56); g.lineTo(-w * 0.35, -h * 0.5); g.lineTo(-w * 0.9, -h * 0.8); g.closePath(); }, 1.8); sh(g, '#a78252', () => { g.moveTo(w * 0.62, -h - 6); g.lineTo(1, -h * 0.56); g.lineTo(w * 0.38, -h * 0.5); g.lineTo(w * 0.9, -h * 0.8); g.closePath(); }, 1.8); sh(g, '#c8453c', () => { g.moveTo(-9, -h - 4); g.lineTo(10, -h - 4); g.lineTo(1, -h * 0.62); g.closePath(); }, 1.6); ln(g, 1.7, [[1, -h * 0.56], [1, 8]], seam); for (let i = 0; i < 3; i++) for (const x of [-7, 9]) ov(g, x, -h * 0.42 + i * 14, 2, 2, '#5a3a2c', 1); for (const s of [-1, 1]) ln(g, 1.4, [[s * w * 0.42, -h * 0.22], [s * w * 0.9, -h * 0.25], [s * w * 0.9, -h * 0.12], [s * w * 0.42, -h * 0.1], [s * w * 0.42, -h * 0.22]], seam); g.setLineDash([2.5, 2.5]); ln(g, 0.9, [[-w * 0.95, -h * 0.03], [w * 0.95, -h * 0.03]], seam); g.setLineDash([]); } },
  judge: { c: ['#46506e', '#343c5a', '#1c1d3a'], draw(g, w, h) { sh(g, '#fbf6ec', () => { g.moveTo(-w * 0.42, -h - 6); g.lineTo(w * 0.42, -h - 6); g.lineTo(3, -h * 0.36); g.closePath(); }, 1.8); sh(g, '#7a2a4a', () => { g.moveTo(-4, -h * 0.98); g.lineTo(7, -h * 0.98); g.lineTo(5, -h * 0.88); g.lineTo(9, -h * 0.58); g.lineTo(2, -h * 0.48); g.lineTo(-4, -h * 0.58); g.lineTo(-1, -h * 0.88); g.closePath(); }, 1.6); for (const s of [-1, 1]) sh(g, '#58648a', () => { g.moveTo(s * w * 0.42, -h - 6); g.lineTo(s * w * 0.74, -h * 0.72); g.lineTo(s * w * 0.5, -h * 0.64); g.lineTo(s * w * 0.6, -h * 0.57); g.lineTo(3, -h * 0.3); g.closePath(); }, 1.8); ln(g, 1.7, [[3, -h * 0.3], [3, 8]], seam); for (const y of [-0.2, -0.06]) ov(g, 9, h * y, 2.2, 2.2, '#e8b944', 1); sh(g, '#d8b23c', () => { g.moveTo(-w * 0.72, -h * 0.62); g.lineTo(-w * 0.52, -h * 0.62); g.lineTo(-w * 0.55, -h * 0.4); g.lineTo(-w * 0.62, -h * 0.44); g.lineTo(-w * 0.7, -h * 0.4); g.closePath(); }, 1.4); ov(g, -w * 0.62, -h * 0.64, 5.5, 5.5, '#f0cf5a', 1.5); ln(g, 1.4, [[-w * 0.85, -h * 0.2], [-w * 0.35, -h * 0.23]], seam); } },
};
export const CAST = {
  strong: { head: 'loaf', costume: 'singlet', w: 23, h: 74, legs: 96, hr: 35, hh: 34, hair: '#2a2024', hi: '#77626c', style: 'part', trim: '#e0a030', shorts: '#8a3b46', shorts2: '#5e2436', num: '35' },
  helper: { head: 'acorn', costume: 'vest', w: 25, h: 72, legs: 80, hr: 36, hh: 34, hair: '#2f2530', hi: '#7d6c80', style: 'sides', hat: 'cap', tash: 'curl' },
  cheat: { head: 'egg', costume: 'singlet', w: 23, h: 74, legs: 92, hr: 36, hh: 34, hair: '#7a4424', hi: '#d89a62', style: 'swoop', trim: '#c9403a', shorts: '#3c4f86', shorts2: '#26315c', num: '31', bare: 1 },
  winner: { head: 'shield', costume: 'singlet', w: 21, h: 70, legs: 96, hr: 36, hh: 35, hair: '#2b2026', hi: '#8a7486', style: 'part', trim: '#3a7f6a', shorts: '#4a4a5c', shorts2: '#2c2b3c', num: '20', bare: 1, tash: 'none' },
  postman: { head: 'acorn', costume: 'mail', w: 22, h: 62, legs: 70, hr: 36, hh: 33, hair: '#4a2c26', hi: '#94685a', style: 'curly', hat: 'beret', tash: 'curl' },
  trainer: { head: 'loaf', costume: 'vest', w: 31, h: 74, legs: 74, hr: 39, hh: 32, hair: '#b5652c', hi: '#f0b070', style: 'sides', hat: 'boater', tash: 'walrus' },
  driver: { head: 'egg', costume: 'duster', w: 25, h: 84, legs: 80, hr: 35, hh: 34, hair: '#4a3a34', hi: '#a08a78', style: 'part', hat: 'cap', goggles: 1 },
  judge: { head: 'jowl', costume: 'judge', w: 36, h: 82, legs: 66, hr: 39, hh: 36, hair: '#8f8a9a', hi: '#e4e0ea', style: 'sides', hat: 'top', tash: 'beard' },
};

/* ---------- head outlines, facing right: x is forward, 1 = half width / half height ---------- */
const HEAD = {
  egg: [[0.02, -1], [0.54, -0.87], [0.9, -0.48], [1, 0], [0.88, 0.47], [0.5, 0.85], [-0.04, 0.99], [-0.57, 0.84], [-0.91, 0.42], [-1, -0.1], [-0.88, -0.58], [-0.5, -0.9]],
  shield: [[0, -0.98], [0.56, -0.87], [0.93, -0.48], [1, 0], [0.87, 0.48], [0.52, 0.87], [0.04, 1.02], [-0.5, 0.86], [-0.88, 0.44], [-1, -0.04], [-0.93, -0.52], [-0.56, -0.88]],
  acorn: [[0, -0.98], [0.5, -0.86], [0.86, -0.44], [1.02, 0.08], [0.9, 0.52], [0.5, 0.88], [-0.04, 0.99], [-0.56, 0.87], [-0.94, 0.48], [-1.03, 0.04], [-0.86, -0.46], [-0.5, -0.86]],
  loaf: [[0, -0.95], [0.55, -0.86], [0.9, -0.5], [1, 0], [0.93, 0.48], [0.6, 0.86], [0.06, 0.98], [-0.54, 0.9], [-0.92, 0.54], [-1.02, 0.02], [-0.9, -0.5], [-0.55, -0.87]],
  jowl: [[0.02, -0.96], [0.52, -0.87], [0.86, -0.5], [0.97, -0.02], [0.98, 0.42], [0.7, 0.84], [0.12, 1], [-0.5, 0.93], [-0.94, 0.58], [-1.02, 0.12], [-0.88, -0.44], [-0.5, -0.87]],
};
/* ---------- soft heads: they squash, stretch, lean and settle like jelly, always smoothly ----------
   hits = [[time, strength]]: + squashes wide first, - stretches tall first; about .06 for a blink or new expression, .14 for a bump
   vx, vy = how far the head trails the body (drag() in physics.js). Returns { a: width change, k: lean, h: [bulge, its angle] } */
export const jelly = (t, { seed = 0, hits = [], vx = 0, vy = 0, idle = 1 } = {}) => {
  const w = (f, o) => Math.sin(TAU * f * t + o + seed * 1.7); let a = idle * (0.020 * w(0.62, 0) + 0.009 * w(1.37, 1)), k = idle * 0.032 * w(0.43, 2) - vx * 0.4, n = 0;
  for (const [t0, v] of hits) { const s = t - t0; if (s > 0 && s < 1.6) { const e = Math.exp(-s * 4.6); a += v * 0.85 * e * Math.sin(TAU * 1.9 * s); k += v * 0.45 * e * Math.sin(TAU * 1.6 * s); n += Math.abs(v) * e * Math.min(1, s * 8); } }
  a -= Math.min(0.08, Math.abs(vy) * 0.28); const R = (x, m) => Math.round(Math.min(m, Math.max(-m, x)) * 1000) / 1000;
  return { a: R(a, 0.1), k: R(k, 0.1), h: [R(idle * 0.011 + n * 0.12, 0.03), R((t * 0.9 + seed) % TAU, 7)] };
};
const headPath = (g, c, r, hh, f, h) => { const P = HEAD[c.head].map(([x, y]) => { const q = h ? 1 + h[0] * (Math.cos(2 * Math.atan2(y, x) - h[1]) + 0.6 * Math.cos(3 * Math.atan2(y, x) + h[1] * 1.3)) : 1; return [x * r * f * q, y * hh * q]; }), n = P.length, k = 0.172; g.moveTo(...P[0]); for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[i], d = P[(i + 1) % n], e = P[(i + 2) % n]; g.bezierCurveTo(b[0] + (d[0] - a[0]) * k, b[1] + (d[1] - a[1]) * k, d[0] - (e[0] - b[0]) * k, d[1] - (e[1] - b[1]) * k, d[0], d[1]); } g.closePath(); };
/* ---------- face: everything slides towards `turn` (-1..1) ---------- */
function face(g, c, p, r, hh) {
  const { mood = 'calm', turn = 0.5, up = 0, talk = 0, blink = 0 } = p, u = turn * r * 0.27, v = up * 5 + 3, sp = r * 0.36, ex = [u - sp * (turn > 0 ? 1.0 : 0.9), u + sp * (turn > 0 ? 0.9 : 1.0)], sc = [turn < -0.3 ? 0.9 : 1, turn > 0.3 ? 0.9 : 1];
  const B = c.hair, wide = mood === 'shock' || mood === 'dizzy' || mood === 'worry';
  ex.forEach((x, i) => { const s = sc[i], o = i ? 1 : -1;
    if (mood === 'happy' || (blink && !wide)) { g.beginPath(); mood === 'happy' ? g.arc(x, v + 2.5, 5.4 * s, Math.PI * 1.08, Math.PI * 1.92) : g.arc(x, v - 2.5, 5.4 * s, Math.PI * 0.12, Math.PI * 0.88); g.strokeStyle = INK; g.lineWidth = 2.6; g.stroke(); }
    else if (mood === 'pain') { ln(g, 2.6, [[x + o * 5, v - 4.5], [x - o * 4.5, v], [x + o * 5, v + 4.5]]); }
    else if (wide) { const R = mood === 'worry' ? 6.6 : 8; ov(g, x, v, R * s, (R + 0.6) * s, '#fff', 2.2); if (mood === 'dizzy') { g.beginPath(); for (let a = 0; a < 11; a += 0.4) g.lineTo(x + Math.cos(a) * a * 0.52, v + Math.sin(a) * a * 0.52); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke(); } else ov(g, x + turn * 1.8, v + up * 2, mood === 'shock' ? 2 : 2.9, mood === 'shock' ? 2 : 3.2, INK, 0); }
    else { // small upright oval with a short lid resting on it
      const half = mood === 'smug' || mood === 'tired'; g.save(); g.beginPath(); g.rect(x - 12, half ? v - 0.8 : v - 12, 24, 24); g.clip(); ov(g, x + turn * 0.6, v + (half ? 0.8 : 0), 3.7 * s, 5.9 * s, INK, 0); g.restore(); if (!half) ov(g, x + turn * 0.6 - 0.9, v - 1.8, 0.9, 1.1, '#fff', 0);
      if (half) ln(g, 2.7, [[x - 7.2 * s, v - 0.4 + (mood === 'tired' ? -o * 1.2 : 0)], [x, v - 1.5, x + 7.2 * s, v - 0.4 + (mood === 'tired' ? o * 1.2 : 0)]]); if (mood === 'tired') ln(g, 1.2, [[x - 4.5, v + 6.5], [x, v + 8.6, x + 4.5, v + 6.5]], 'rgba(90,60,120,.75)'); } });
  const by = v - (wide ? 14.8 : 11.6), T = { smug: [[1.5, -1], [-5, -3.5]], angry: [[-3.5, 2.5], [2.5, -3.5]], worry: [[2.5, -3], [-3, 2.5]], tired: [[2, -1.5], [-1.5, 2]], pain: [[-2, 2.5], [2.5, -2]], shock: [[-1, -2.5], [-2.5, -1]], dizzy: [[2, -2], [-2, 2]], happy: [[-0.5, -2], [-2, -0.5]] }[mood] || [[0, -1], [-1, 0]];
  ex.forEach((x, i) => { const [a, b] = T[i]; ln(g, 4, [[x - 6.6, by + a], [x, by + (a + b) / 2 - 1.8, x + 6.6, by + b]], B === '#8f8a9a' ? '#77728a' : B); });
  const mx = u * 1.18, my = v + hh * 0.42 + (c.tash && c.tash !== 'none' ? 2.5 : 0), R = '#6a1a2c';
  if (c.tash === 'beard') sh(g, vg(g, 0, my - 10, 0, my + 20, '#c9c4d2', '#8f8a9e'), () => { g.moveTo(mx - 17, my - 8); g.quadraticCurveTo(mx, my - 15, mx + 17, my - 8); g.quadraticCurveTo(mx + 20, my + 8, mx + 3, my + 19); g.quadraticCurveTo(mx - 17, my + 11, mx - 17, my - 8); }, 2.2);
  if (talk > 0.1 || mood === 'shout') { const k = mood === 'shout' ? 1.25 : 0.35 + talk * 0.8, W = 8 + k * 2.5, H = 9 * k; g.save(); sh(g, R, () => { g.moveTo(mx - W, my - 2); g.quadraticCurveTo(mx, my - 5, mx + W, my - 2); g.quadraticCurveTo(mx + W * 0.95, my + H, mx, my + H); g.quadraticCurveTo(mx - W * 0.95, my + H, mx - W, my - 2); g.closePath(); }, 2.3); g.clip(); ov(g, mx, my + H, W * 0.62, H * 0.42, '#f07f8c', 0); g.fillStyle = '#fff'; g.fillRect(mx - W, my - 6, W * 2, 5); g.restore(); }
  else if (mood === 'grin' || mood === 'happy' || p.grin) { const W = 14; g.save(); sh(g, '#fff', () => { g.moveTo(mx - W, my - 3); g.quadraticCurveTo(mx, my + 1.5, mx + W, my - 4); g.quadraticCurveTo(mx + W * 0.7, my + 8, mx, my + 8); g.quadraticCurveTo(mx - W * 0.7, my + 7.5, mx - W, my - 3); g.closePath(); }, 2.3); g.clip(); for (let i = -2; i < 3; i++) ln(g, 1, [[mx + i * 4.4, my - 4], [mx + i * 4, my + 8]]); g.restore(); }
  else if (mood === 'pain') { sh(g, '#fff', () => g.roundRect(mx - 9, my - 4, 18, 9.5, 3), 2.2); ln(g, 1.1, [[mx - 9, my + 0.7], [mx + 9, my + 0.7]]); for (let i = -1; i < 2; i++) ln(g, 1.1, [[mx + i * 4.6, my - 4], [mx + i * 4.6, my + 5]]); }
  else if (mood === 'shock') ov(g, mx, my + 1, 3.4, 4.6, R, 2.2);
  else if (mood === 'worry' || mood === 'dizzy') ln(g, 2.4, [[mx - 8, my + 1], [mx - 4, my - 4, mx, my + 0.5], [mx + 4, my + 4.5, mx + 8, my - 0.5]]);
  else if (mood === 'smug') { ln(g, 2.5, [[mx - 5, my + 1], [mx + 4, my + 5, mx + 9, my - 3]]); ln(g, 1.8, [[mx + 7, my - 4.2], [mx + 10.8, my - 2]]); }
  else if (mood === 'angry' || mood === 'tired') ln(g, 2.4, [[mx - 6, my + 2], [mx, my - 3, mx + 6, my + 2]]);
  else ln(g, 2.4, [[mx - 4, my], [mx, my + 2, mx + 5, my - 0.5]]);
  const ty = my - 7;
  if (c.tash === 'curl') { g.save(); g.translate(mx, ty + 2.5); g.scale(0.8, 0.8); g.translate(-mx, -ty); sh(g, c.hair, () => { g.moveTo(mx, ty - 3); g.bezierCurveTo(mx + 7, ty - 7, mx + 11, ty + 4, mx + 17, ty - 2); g.bezierCurveTo(mx + 20, ty - 7, mx + 15, ty - 9, mx + 14.5, ty - 5.5); g.bezierCurveTo(mx + 24, ty - 12, mx + 25, ty + 4, mx + 12, ty + 4.5); g.quadraticCurveTo(mx + 5, ty + 4, mx, ty + 1.5); g.quadraticCurveTo(mx - 5, ty + 4, mx - 12, ty + 4.5); g.bezierCurveTo(mx - 25, ty + 4, mx - 24, ty - 12, mx - 14.5, ty - 5.5); g.bezierCurveTo(mx - 15, ty - 9, mx - 20, ty - 7, mx - 17, ty - 2); g.bezierCurveTo(mx - 11, ty + 4, mx - 7, ty - 7, mx, ty - 3); }, 1.8); for (const s of [-1, 1]) ln(g, 1.1, [[mx + s * 4, ty - 2], [mx + s * 9, ty, mx + s * 13, ty + 1]], c.hi); g.restore(); }
  if (c.tash === 'walrus') { sh(g, c.hair, () => { g.moveTo(mx, ty - 5); g.quadraticCurveTo(mx + 13, ty - 8, mx + 17, ty + 7); g.quadraticCurveTo(mx + 8, ty + 6, mx, ty + 2.5); g.quadraticCurveTo(mx - 8, ty + 6, mx - 17, ty + 7); g.quadraticCurveTo(mx - 13, ty - 8, mx, ty - 5); }, 2); for (const s of [-1, 1]) for (const k of [0, 4]) ln(g, 1.1, [[mx + s * (3 + k), ty - 2.5], [mx + s * (8 + k), ty - 2, mx + s * (10.5 + k), ty + 3]], c.hi); }
  if (c.tash === 'beard') sh(g, '#e4e0ea', () => { g.moveTo(mx, ty - 3); g.quadraticCurveTo(mx + 12, ty - 6, mx + 17, ty + 3); g.quadraticCurveTo(mx + 7, ty + 4, mx, ty + 1); g.quadraticCurveTo(mx - 7, ty + 4, mx - 17, ty + 3); g.quadraticCurveTo(mx - 12, ty - 6, mx, ty - 3); }, 1.8);
}
/* ---------- hair is painted inside the head outline, so it follows the skull and never makes corners ---------- */
function hair(g, c, turn, r, hh) {
  const f = turn >= 0 ? 1 : -1, H = vg(g, 0, -hh, 0, hh * 0.2, c.hi === '#e4e0ea' ? '#b8b3c4' : c.hair, c.hair), Y = (y) => y * hh, X = (x) => x * r;
  const strand = (w, a, pts) => { g.globalAlpha = a; ln(g, w, pts.map((p) => p.map((v, k) => (k % 2 ? Y(v) : X(v)))), c.hi); g.globalAlpha = 1; };
  g.save(); g.scale(f, 1);
  if (c.style === 'curly') { const n = 8; sh(g, H, () => { for (let k = 0; k <= n; k++) { const a = Math.PI * 0.92 + (k / n) * Math.PI * 1.12; const x = Math.cos(a) * r * 1.0, y = Math.sin(a) * hh * 0.98; k ? g.arc(x, y, 7, a - 1.7, a + 1.7) : g.moveTo(x, y); } g.closePath(); }, 2.7); g.restore(); return; }
  g.save(); g.beginPath(); headPath(g, c, r, hh, 1); g.clip();
  const edge = { // hairline from the back of the head to the front
    part: () => { g.moveTo(X(-1.2), Y(0.3)); g.lineTo(X(-0.84), Y(0.3)); g.bezierCurveTo(X(-0.8), Y(-0.02), X(-0.76), Y(-0.3), X(-0.5), Y(-0.46)); g.quadraticCurveTo(X(-0.24), Y(-0.62), X(-0.08), Y(-0.5)); g.bezierCurveTo(X(0.24), Y(-0.62), X(0.74), Y(-0.5), X(1.2), Y(-0.02)); },
    swoop: () => { g.moveTo(X(-1.2), Y(0.34)); g.lineTo(X(-0.82), Y(0.34)); g.bezierCurveTo(X(-0.84), Y(0), X(-0.7), Y(-0.34), X(-0.3), Y(-0.44)); g.bezierCurveTo(X(0.2), Y(-0.54), X(0.66), Y(-0.6), X(1.2), Y(-0.34)); },
    sides: () => { g.moveTo(X(-1.2), Y(0.22)); g.lineTo(X(-0.56), Y(0.22)); g.bezierCurveTo(X(-0.52), Y(-0.1), X(-0.42), Y(-0.36), X(-0.18), Y(-0.5)); g.lineTo(X(-0.18), Y(-1.2)); },
  }[c.style];
  g.beginPath(); edge(); if (c.style === 'sides') g.lineTo(X(-1.2), Y(-1.2)); else { g.lineTo(X(1.2), Y(-1.3)); g.lineTo(X(-1.2), Y(-1.3)); } g.closePath(); g.fillStyle = H; g.fill(); g.beginPath(); edge(); g.strokeStyle = INK; g.lineWidth = 2.8; g.stroke();
  if (c.style === 'sides') { strand(1.3, 0.8, [[-0.86, 0.1], [-0.88, -0.3, -0.6, -0.6]]); strand(1, 0.5, [[-0.72, 0.1], [-0.72, -0.2, -0.5, -0.44]]); }
  else { const m = c.style === 'part' ? -0.08 : 0.3; strand(2, 0.8, [[-0.78, -0.42], [-0.5, -0.82, m - 0.06, -0.86]]); strand(1.2, 0.55, [[-0.72, -0.3], [-0.44, -0.68, m - 0.06, -0.74]]); strand(1.2, 0.4, [[m + 0.12, -0.84], [m + 0.4, -0.84, 0.76, -0.56]]); ln(g, 2, [[X(m), Y(c.style === 'part' ? -0.5 : -0.62)], [X(m + 0.03), Y(-0.75), X(m + 0.0), Y(-0.93)]]); }
  g.restore();
  if (c.style === 'swoop') { // a low quiff brushed forward
    sh(g, H, () => { g.moveTo(X(-0.12), Y(-0.94)); g.bezierCurveTo(X(0.14), Y(-1.3), X(0.72), Y(-1.24), X(1.02), Y(-0.82)); g.bezierCurveTo(X(1.12), Y(-0.62), X(0.98), Y(-0.5), X(0.86), Y(-0.52)); g.bezierCurveTo(X(0.66), Y(-0.78), X(0.24), Y(-0.78), X(-0.12), Y(-0.94)); g.closePath(); }, 2.8);
    strand(1.8, 0.8, [[0.2, -1.04], [0.62, -1.12, 0.88, -0.78]]); strand(1.1, 0.5, [[0.24, -0.93], [0.58, -0.96, 0.78, -0.72]]); }
  g.restore();
}
function hat(g, c, p, r, hh) {
  const y = -hh * 0.62 - (p.hatUp || 0), f = (p.turn ?? 0.5) >= 0 ? 1 : -1; g.save(); g.translate(0, y); g.scale(f, 1); g.rotate(-0.07 + (p.hatUp || 0) * 0.012);
  if (c.hat === 'beret') { sh(g, vg(g, 0, -26, 0, 6, '#4f6aa8', '#2c3f78'), () => { g.moveTo(-r * 0.98, 2); g.bezierCurveTo(-r * 1.5, -14, -r * 0.7, -30, r * 0.2, -26); g.bezierCurveTo(r * 1.0, -22, r * 1.12, -8, r * 0.92, 1); g.quadraticCurveTo(0, -7, -r * 0.98, 2); }, 2.9); ln(g, 2.6, [[r * 0.02, -26], [r * 0.06, -33]]); ln(g, 1.4, [[-r * 0.9, -12], [-r * 0.4, -21, r * 0.2, -20]], '#9ab2e4'); ln(g, 1.4, [[-r * 0.92, -1.5], [0, -10, r * 0.88, -2.5]], seam); }
  if (c.hat === 'boater') { sh(g, vg(g, 0, -26, 0, 0, '#fbe9b4', '#dcb868'), () => { g.moveTo(-r * 0.74, 0); g.lineTo(-r * 0.7, -24); g.quadraticCurveTo(0, -29, r * 0.7, -24); g.lineTo(r * 0.74, 0); g.closePath(); }, 2.9); sh(g, '#a8343a', () => { g.moveTo(-r * 0.74, -2); g.lineTo(-r * 0.72, -12); g.quadraticCurveTo(0, -16, r * 0.72, -12); g.lineTo(r * 0.74, -2); g.closePath(); }, 1.8); for (const k of [-17, -21]) ln(g, 0.9, [[-r * 0.68, k], [0, k - 4, r * 0.68, k]], 'rgba(120,80,30,.5)'); sh(g, vg(g, 0, -5, 0, 6, '#fbe9b4', '#cfa655'), () => g.ellipse(0, 1, r * 1.36, 5.6, 0, 0, TAU), 2.9); }
  if (c.hat === 'cap') { sh(g, vg(g, 0, -24, 0, 4, '#a58a63', '#6e5742'), () => { g.moveTo(-r * 1.04, 3); g.bezierCurveTo(-r * 1.12, -22, -r * 0.3, -25, r * 0.2, -22); g.bezierCurveTo(r * 0.8, -18, r * 1.02, -10, r * 1.0, 0); g.quadraticCurveTo(0, -5, -r * 1.04, 3); }, 2.9); for (const x of [-0.5, 0.05, 0.55]) ln(g, 1.1, [[r * x, -2.5], [r * x * 0.8, -12, r * 0.05, -22]], seam); sh(g, '#5a4636', () => { g.moveTo(r * 0.2, -3); g.quadraticCurveTo(r * 1.1, -5, r * 1.46, 5); g.quadraticCurveTo(r * 0.9, 3, r * 0.2, 2); g.closePath(); }, 2.4); }
  if (c.hat === 'top') { sh(g, vg(g, -r, 0, r, 0, '#6a7090', '#3c4260', '#24263e'), () => { g.moveTo(-r * 0.68, 0); g.lineTo(-r * 0.74, -46); g.quadraticCurveTo(0, -52, r * 0.74, -46); g.lineTo(r * 0.68, 0); g.closePath(); }, 3); sh(g, '#8a2f4a', () => { g.moveTo(-r * 0.68, -2); g.lineTo(-r * 0.7, -12); g.quadraticCurveTo(0, -16, r * 0.7, -12); g.lineTo(r * 0.68, -2); g.closePath(); }, 1.6); ln(g, 2.2, [[-r * 0.56, -40], [-r * 0.53, -18]], 'rgba(255,255,255,.4)'); sh(g, vg(g, 0, -4, 0, 6, '#565d80', '#2c3050'), () => g.ellipse(0, 1, r * 1.28, 6, 0, 0, TAU), 3); }
  if (c.goggles) for (const x of [-r * 0.12, r * 0.52]) { ov(g, x, -9, 9, 7.5, vg(g, x, -17, x, 0, '#bfe6f2', '#5f9ab8'), 2.4); ln(g, 1.5, [[x - 4, -10], [x, -14]], '#fff'); }
  g.restore();
}
// p: who, mood, turn, up, talk, blink, lean, tilt, bob, hL/hR (hand targets), eL/eR (elbow side), fL/fR (foot targets), kn (knee side), flip
export function drawStick(g, p) {
  const c = { ...CAST[p.who], ...(p.over || {}) }, { lean = 0, tilt = 0, bob = 0, turn = 0.5, sq = 0, back = 0 } = p, f = turn >= 0 ? 1 : -1, L = c.legs, hy = -L + bob;
  const hip = c.w * 0.42, l = L * 0.515, foot = (x, y, r = 0) => { g.save(); g.translate(x, y); g.rotate(r); ln(g, LIMB, [[0, -1], [f * 17, -1]]); g.restore(); };
  const fs = [p.fL || [-hip - 5, 0], p.fR || [hip + 5, 0]]; g.lineCap = g.lineJoin = 'round';
  fs.forEach((t, i) => { const [ex, ey, kx, ky] = limb(g, (i ? 1 : -1) * hip, hy - 3, t[0], t[1] - 2.5, l, l, -f * (p.kn ?? 1)); foot(ex, ey + 1.5, t[2] || 0);
    if (p.pants) { const hx = (i ? 1 : -1) * hip, k = p.pants > 0.6 ? 0.8 : 0, P = [[hx, hy - 6], k ? [kx, ky] : [hx + (kx - hx) * 0.72, hy + (ky - hy) * 0.72]]; if (k) P.push([kx + (ex - kx) * k, ky + (ey - ky) * k]); g.lineCap = 'butt'; ln(g, 21, P); ln(g, 15.5, [P[0], ...P.slice(1, -1), P.at(-1)], '#625f7e'); g.lineCap = 'round'; } });
  g.save(); g.translate(0, hy); g.rotate(lean); g.scale(1 + sq, 1 - sq);
  const w = c.w, h = c.h, sx = w * 0.66, sy = -h * 0.86, al = h * 0.5;
  const arm = (s, t, e) => limb(g, s * sx, sy, t[0], t[1], al, al, e);
  const hand = (x, y) => { g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fillStyle = INK; g.fill(); };
  const hL = p.hL || [-w - 8, -h * 0.02], hR = p.hR || [w + 8, -h * 0.02], eL = p.eL ?? 1, eR = p.eR ?? -1, far = f > 0 ? 0 : 1;
  const doArm = (i) => { const [x, y] = i ? arm(1, hR, eR) : arm(-1, hL, eL); hand(x, y); return [x, y]; };
  if (!p.front) doArm(far);
  // body: narrow sloping shoulders, fuller rounded bottom
  const C = COSTUME[c.costume], path = () => { g.moveTo(-w * 0.42, -h); g.quadraticCurveTo(0, -h - 4, w * 0.42, -h); g.bezierCurveTo(w * 0.8, -h * 0.96, w * 0.9, -h * 0.7, w * 0.97, -h * 0.4); g.bezierCurveTo(w * 1.06, -h * 0.05, w * 0.86, 6, w * 0.35, 6.5); g.lineTo(-w * 0.35, 6.5); g.bezierCurveTo(-w * 0.86, 6, -w * 1.06, -h * 0.05, -w * 0.97, -h * 0.4); g.bezierCurveTo(-w * 0.9, -h * 0.7, -w * 0.8, -h * 0.96, -w * 0.42, -h); g.closePath(); };
  sh(g, vg(g, -w, -h, w * 0.8, 6, ...C.c), path, 0); g.save(); g.beginPath(); path(); g.clip(); if (!back) C.draw(g, w, h, c);
  g.fillStyle = vg(g, w * 0.1, 0, w * 1.05, 0, 'rgba(40,15,70,0)', 'rgba(40,15,70,.32)'); g.fillRect(-w, -h - 6, w * 2.2, h + 14); g.fillStyle = vg(g, -w, 0, -w * 0.55, 0, 'rgba(255,248,225,.3)', 'rgba(255,248,225,0)'); g.fillRect(-w - 2, -h - 6, w, h + 14); g.fillStyle = vg(g, 0, -h, 0, -h * 0.72, 'rgba(40,15,60,.34)', 'rgba(40,15,60,0)'); g.fillRect(-w, -h - 6, w * 2, h * 0.34); g.restore(); sh(g, null, path, LW);
  // head
  const r = c.hr, hh = c.hh; g.save(); g.translate(f * 1.5, -h - hh * 0.84); g.rotate(tilt - lean * 0.5);
  if (p.jelly) { const { a, k } = p.jelly; g.translate(0, hh * 0.9); g.transform(1 + a, 0, k, 1 / (1 + a), 0, 0); g.translate(0, -hh * 0.9); }   // the chin stays on the neck
  const egg = () => headPath(g, c, r, hh, f, p.jelly?.h);
  if (c.style === 'curly' && !back) hair(g, c, turn, r, hh);
  sh(g, '#fdfaf6', egg, 0); g.save(); g.beginPath(); egg(); g.clip(); const q = g.createRadialGradient(-r * 0.25, -hh * 0.3, r * 0.55, -r * 0.05, -hh * 0.08, r * 1.16); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.6, 'rgba(214,200,232,.35)'); q.addColorStop(1, 'rgba(158,136,190,.85)'); g.fillStyle = q; g.fillRect(-r - 3, -hh - 9, r * 2 + 6, hh * 2 + 14); g.restore();
  if (back) sh(g, vg(g, -r, -hh, r, hh, c.hi, c.hair, c.hair), egg, LW); else { if (c.style !== 'curly') hair(g, c, turn, r, hh); else { g.save(); g.beginPath(); egg(); g.clip(); sh(g, c.hair, () => { g.moveTo(-r * 1.2, hh * 0.05); g.quadraticCurveTo(-r * 0.8, -hh * 0.44, 0, -hh * 0.5); g.quadraticCurveTo(r * 0.8, -hh * 0.44, r * 1.2, hh * 0.05); g.lineTo(r * 1.2, -hh * 1.3); g.lineTo(-r * 1.2, -hh * 1.3); g.closePath(); }, 2.6); g.restore(); } sh(g, null, egg, LW); face(g, c, p, r, hh); }
  if (c.hat) hat(g, c, p, r, hh);
  if (p.sweat) for (const [i, [x, y]] of [[-r - 6, -10], [r + 5, -16], [r + 9, 6]].entries()) { const d = (p.sweat * 12 + i * 5) % 14; sh(g, vg(g, x, y - 7, x, y + 9, '#d9f4ff', '#58b6ee'), () => { g.moveTo(x, y - 8 + d); g.bezierCurveTo(x + 6, y + d, x + 5, y + 6 + d, x, y + 6 + d); g.bezierCurveTo(x - 5, y + 6 + d, x - 6, y + d, x, y - 8 + d); }, 1.8); }
  g.restore();
  const near = doArm(1 - far); if (p.front) doArm(far);
  if (p.hold) { g.save(); g.translate(...near); p.hold(g); hand(0, 0); g.restore(); }
  g.restore();
}
