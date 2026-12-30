// Jack the baboon. Same units and line style as the people: 100 = 1 world unit, feet at y 0, about 175 tall without his cap.
import { INK, vg, sh, ov, ln } from './stick.js';
const F = { l: '#a58a68', c: '#7f6850', d: '#54433f', skin: '#cfae98', skin2: '#a98482', hand: '#4a3a40', tuft: 'rgba(40,20,34,.5)' };
export const JACK_LEGS = 44;
/* p: mood calm|happy|grin|smug|shock|worry|focus, turn -1..1 (0 looks straight at us), up, talk, blink, tilt, lean, bob, sit 0..1, sq, jelly,
   hL/hR hand targets from the hip, eL/eR elbow side, fL/fR feet, cap, vest, front (both arms in front), hold(g) by name in ITEMS */
export function drawJack(g, p) {
  const { mood = 'calm', turn = 0.4, up = 0, talk = 0, blink = 0, tilt = 0, lean = 0, bob = 0, sit = 0, sq = 0, jelly: J } = p;
  const L = JACK_LEGS, bh = 78, w = 27, r = 35, hh = 31, f = turn >= 0 ? 1 : -1, hy = -L * (1 - sit) - 9 * sit + bob;
  g.lineCap = g.lineJoin = 'round';
  const thick = (pts, W, col) => { ln(g, W + 6, pts); ln(g, W, pts, col); };
  // tail: up, then it breaks and hangs down, as a chacma's does
  const tx = -f * w * 0.7, ty = hy - 10, sw = (p.tail || 0) * 8, T = [[tx, ty], [tx - f * 30, ty - 20, tx - f * (34 + sw), ty - 62, tx - f * (54 + sw), ty - 52], [tx - f * (72 + sw), ty - 44, tx - f * (62 + sw), ty - 8, tx - f * (66 + sw * 1.5), ty + 10]];
  g.save(); g.translate(tx, ty); g.scale(p.tailS || 1, p.tailS || 1); g.translate(-tx, -ty); thick(T, 6.5, F.c); ov(g, tx - f * (66 + sw * 1.5), ty + 10, 6, 9, F.d, 2.6); g.restore();
  [[-1, p.fL], [1, p.fR]].forEach(([s, t]) => { const x = s * w * 0.5, [fx, fy, fr = 0] = t || (sit > 0.5 ? [s * w * 1.05 + f * 10, 0] : [s * w * 0.72, 0]), far = s !== f; thick([[x, hy - 4], [(x + fx) / 2 + f * (sit > 0.5 ? 16 : 9), (hy + fy) / 2 - (sit > 0.5 ? 14 : 0), fx, fy - 7]], 14, far ? F.d : F.c); g.save(); g.translate(fx, fy - 4); g.rotate(fr); sh(g, F.hand, () => g.ellipse(f * 9, 0, 17, 5, 0, 0, 7), 2.6); g.restore(); });
  g.save(); g.translate(0, hy); g.rotate(lean); g.scale(1 + sq, 1 - sq);
  // an arm: shoulder, bent elbow, wrist. The two bones keep their length, so a short reach folds the elbow; soft = grows out of the fur with no line at the shoulder
  const limb = (a, t, e, col, soft) => {
    const dx = t[0] - a[0], dy = t[1] - a[1], d = Math.hypot(dx, dy) || 1, len = Math.max(72, d * 1.1), m = Math.sqrt(len * len - d * d) * 0.5 * e, E = [a[0] + dx * 0.48 - (dy / d) * m, a[1] + dy * 0.48 + (dx / d) * m];
    const c1 = [a[0] + (E[0] - a[0]) * 0.9, a[1] + (E[1] - a[1]) * 0.9], c2 = [t[0] + (E[0] - t[0]) * 0.8, t[1] + (E[1] - t[1]) * 0.8], N = 22, A = [], B = [];
    for (let n = 0; n <= N; n++) { const u = n / N, v = 1 - u, P = [0, 1].map((k) => v * v * v * a[k] + 3 * v * v * u * c1[k] + 3 * v * u * u * c2[k] + u * u * u * t[k]), T = [0, 1].map((k) => v * v * (c1[k] - a[k]) + 2 * v * u * (c2[k] - c1[k]) + u * u * (t[k] - c2[k])), l = Math.hypot(...T) || 1, r = 8.6 - 3.2 * u + Math.sin(u * Math.PI) * 0.5; A.push([P[0] - (T[1] / l) * r, P[1] + (T[0] / l) * r]); B.push([P[0] + (T[1] / l) * r, P[1] - (T[0] / l) * r]); }
    const line = (Q) => { g.moveTo(...Q[0]); for (const q of Q.slice(1)) g.lineTo(...q); }, l = Math.hypot(c1[0] - a[0], c1[1] - a[1]) || 1, ux = (c1[0] - a[0]) / l, uy = (c1[1] - a[1]) / l;
    let fill = col; if (soft) { fill = g.createLinearGradient(a[0] - ux * 5, a[1] - uy * 5, a[0] + ux * 13, a[1] + uy * 13); fill.addColorStop(0, col + '00'); fill.addColorStop(1, col); }
    g.fillStyle = fill; g.beginPath(); line([...A, ...[...B].reverse()]); g.closePath(); g.fill(); if (!soft) { g.fillStyle = INK; g.beginPath(); g.arc(...a, 11.4, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(...a, 8.6, 0, 7); g.fill(); g.beginPath(); line([...A, ...[...B].reverse()]); g.fill(); }
    const k = soft ? 4 : 1; g.strokeStyle = INK; g.lineWidth = 3; for (const Q of [A, B]) { g.beginPath(); line(Q.slice(k)); g.stroke(); }
  };
  const far = f > 0 ? 0 : 1, held = {}, arm = (i) => { const s = i ? 1 : -1, a = [s * w * 0.72, -bh * 0.8], t = (i ? p.hR : p.hL) || [s * (w + 9), -4], e = (i ? p.eR : p.eL) ?? (i ? -1 : 1), c = i === far && !p.front ? F.d : F.c; limb(a, t, e, c, i === far && !p.front ? 0 : !p.vest && (t[1] < -44 || t[0] * s < 5)); ov(g, ...t, 8, 7.5, F.hand, 2.6); for (const q of [-4, 0, 4]) ln(g, 1.1, [[t[0] + q, t[1] - 5], [t[0] + q, t[1] - 1]], 'rgba(255,220,200,.4)'); held[i] = t; };
  if (!p.front) arm(far);
  const B = [[-0.5, -1.05], [0.5, -1.0], [0.96, -0.8], [0.92, -0.52], [1.2, -0.24], [0.98, 0.04], [0.36, 0.1], [-0.4, 0.09], [-0.88, -0.02], [-0.86, -0.34], [-1.2, -0.68], [-1.02, -0.95]].map(([x, y]) => [x * w * f, y * bh]);
  const body = () => { const n = B.length, k = 0.17; g.moveTo(...B[0]); for (let q = 0; q < n; q++) { const a = B[(q + n - 1) % n], b = B[q], d = B[(q + 1) % n], e = B[(q + 2) % n]; g.bezierCurveTo(b[0] + (d[0] - a[0]) * k, b[1] + (d[1] - a[1]) * k, d[0] - (e[0] - b[0]) * k, d[1] - (e[1] - b[1]) * k, ...d); } g.closePath(); };
  sh(g, vg(g, -w, -bh, w, 6, F.l, F.c, F.d), body, 0); g.save(); g.beginPath(); body(); g.clip();
  ov(g, f * 4, -bh * 0.36, w * 0.62, bh * 0.4, '#b89a78', 0); for (const [x, y] of [[-0.7, -0.7], [0.66, -0.74], [-0.78, -0.3], [0.74, -0.34], [0, -0.5], [-0.2, -0.26], [0.26, -0.2]]) ln(g, 1.5, [[x * w - 4, y * bh], [x * w, y * bh + 6], [x * w + 4, y * bh]], F.tuft);
  if (p.vest) { for (const s of [-1, 1]) { sh(g, vg(g, -w, -bh, w, 0, '#48619a', '#2c3f70'), () => { g.moveTo(s * w * 1.3, -bh - 8); g.lineTo(s * w * 0.42, -bh - 8); g.lineTo(s * 1, -bh * 0.52); g.lineTo(s * 1, -bh * 0.1); g.lineTo(s * w * 0.5, 1); g.lineTo(s * w * 1.3, -4); g.closePath(); }, 2.2); ln(g, 1.4, [[s * w * 0.45, -bh * 0.3], [s * w * 0.82, -bh * 0.33]], 'rgba(20,14,40,.8)'); } for (let i = 0; i < 3; i++) ov(g, 5, -bh * 0.44 + i * 12, 2.5, 2.5, '#f0c850', 1); }
  g.fillStyle = vg(g, 2, 0, w * 1.1, 0, 'rgba(40,15,70,0)', 'rgba(40,15,70,.32)'); g.fillRect(-w * 1.3, -bh - 9, w * 2.6, bh + 20); g.fillStyle = vg(g, 0, -bh, 0, -bh * 0.7, 'rgba(40,15,60,.4)', 'rgba(40,15,60,0)'); g.fillRect(-w * 1.3, -bh - 9, w * 2.6, bh * 0.36); g.restore(); sh(g, null, body, 3.1);
  arm(1 - far); if (p.front) arm(far); // arms go on before the head, so a shoulder can never cover his face
  /* head */
  g.save(); g.translate(f * 6, -bh - hh * 0.72); g.rotate(tilt - lean * 0.5); if (J) { g.translate(0, hh * 0.9); g.transform(1 + J.a, 0, J.k, 1 / (1 + J.a), 0, 0); g.translate(0, -hh * 0.9); }
  const u = turn * 9, v = up * 5;
  for (const s of [-1, 1]) { const x = s * r * 0.93 - turn * 7, k = 1 - Math.max(0, s * turn) * 0.35; const big = s === f ? 0.86 : 1.22, y = s === f ? -8 : 0; ov(g, x, y, 9 * k * big, 11 * big, F.c, 2.8); ov(g, x + s, y + 1, 4.6 * k * big, 6.4 * big, F.skin2, 0); }
  // skull with shaggy cheek ruffs
  const skull = () => { g.moveTo(-r * 0.12, -hh * 1.04); g.bezierCurveTo(r * 0.6, -hh * 1.12, r * 0.98, -hh * 0.6, r * 0.96, -hh * 0.02); for (const [x, y, X, Y] of [[1.2, 0.2, 0.98, 0.3], [1.14, 0.56, 0.84, 0.58], [0.9, 0.92, 0.56, 0.84]]) { g.quadraticCurveTo(r * (x - 0.1), hh * (y - 0.1), r * x, hh * y); g.quadraticCurveTo(r * (X + 0.04), hh * (Y + 0.02), r * X, hh * Y); } g.quadraticCurveTo(0, hh * 1.12, -r * 0.56, hh * 0.84); for (const [x, y, X, Y] of [[0.9, 0.92, 0.84, 0.58], [1.14, 0.56, 0.98, 0.3], [1.2, 0.2, 0.96, -0.02]]) { g.quadraticCurveTo(-r * (x - 0.06), hh * y, -r * x, hh * y); g.quadraticCurveTo(-r * (X + 0.02), hh * (Y + 0.06), -r * X, hh * Y); } g.bezierCurveTo(-r * 0.98, -hh * 0.6, -r * 0.7, -hh * 1.06, -r * 0.12, -hh * 1.04); g.closePath(); };
  const lop = () => { g.save(); g.scale(f, 1); g.transform(1, 0.07, -0.09, 1, 0, 0); skull(); g.restore(); };
  sh(g, vg(g, -r * 0.5, -hh, r * 0.5, hh, F.l, F.c, F.d), lop, 3.1);
  for (const [x, y] of [[-0.82, 0.12], [0.82, 0.12], [-0.7, 0.5], [0.7, 0.5], [-0.25, -0.82], [0.2, -0.84]]) ln(g, 1.4, [[x * r - 4, y * hh], [x * r, y * hh + 5], [x * r + 4, y * hh]], F.tuft);
  // bare face, then the long muzzle: two circles joined, the front one swinging with the turn
  sh(g, vg(g, 0, -hh * 0.6, 0, hh * 0.5, '#dcbea6', F.skin), () => { g.moveTo(u, -hh * 0.42 + v); g.bezierCurveTo(u + 8, -hh * 0.72 + v, u + 27, -hh * 0.62 + v, u + 25, -hh * 0.1 + v); g.bezierCurveTo(u + 23, hh * 0.3 + v, u + 12, hh * 0.5 + v, u, hh * 0.5 + v); g.bezierCurveTo(u - 12, hh * 0.5 + v, u - 23, hh * 0.3 + v, u - 25, -hh * 0.1 + v); g.bezierCurveTo(u - 27, -hh * 0.62 + v, u - 8, -hh * 0.72 + v, u, -hh * 0.42 + v); }, 2.2);
  const ax = u + turn * 2, ay = v + 3, bx = u + turn * 25, by = v + 19 - Math.abs(turn) * 3, R0 = 10.5, R1 = 14.5, an = Math.atan2(by - ay, bx - ax), jaw = talk > 0.1 || mood === 'shock' || mood === 'happy' ? (mood === 'shock' ? 9 : mood === 'happy' ? 7 : talk * 9) : 0;
  if (jaw) { ov(g, bx - turn * 2, by + 8 + jaw * 0.6, 10.5, 6 + jaw * 0.7, '#6a1a2c', 2.6); ov(g, bx - turn * 2, by + 11 + jaw * 0.9, 6, 3.4, '#f07f8c', 0); }
  sh(g, vg(g, bx - 12, by - 16, bx + 10, by + 14, '#d8b6a2', '#b48f8a', '#8c6a72'), () => { g.arc(ax, ay, R0, an + 1.45, an - 1.45); g.arc(bx, by, R1, an - 1.45, an + 1.45); g.closePath(); }, 0);
  sh(g, null, () => { g.moveTo(ax + Math.cos(an - 1.45) * R0 * 0.98 + Math.cos(an) * 15, ay + Math.sin(an - 1.45) * R0 * 0.98 + Math.sin(an) * 15); g.arc(bx, by, R1, an - 1.45, an + 1.45); g.lineTo(ax + Math.cos(an + 1.45) * R0 * 0.98 + Math.cos(an) * 7, ay + Math.sin(an + 1.45) * R0 * 0.98 + Math.sin(an) * 7); }, 2.7);
  for (const s of [-1, 1]) ln(g, 1.3, [[ax + s * 5, ay - 1], [(ax + bx) / 2 + s * 7, (ay + by) / 2 - 1, bx + s * 7, by - 8]], 'rgba(90,40,60,.45)');
  sh(g, '#3a2a34', () => g.ellipse(bx + turn * 4, by - 5, 9, 5, 0, 0, 7), 0); for (const s of [-1, 1]) ov(g, bx + turn * 4 + s * 3.6, by - 4.6, 1.9, 1.6, '#120a14', 0); ln(g, 1.3, [[bx + turn * 4 - 4, by - 8], [bx + turn * 4 + 2, by - 9]], 'rgba(255,255,255,.55)');
  const my = by + 6;
  if (!jaw) { if (mood === 'grin') { sh(g, '#fff', () => { g.moveTo(bx - 11, my - 2); g.quadraticCurveTo(bx, my + 2, bx + 11, my - 2); g.quadraticCurveTo(bx + 7, my + 8, bx, my + 8); g.quadraticCurveTo(bx - 7, my + 8, bx - 11, my - 2); }, 2.2); for (const q of [-5, 0, 5]) ln(g, 1, [[bx + q, my], [bx + q * 0.9, my + 7]]); } else ln(g, 2.4, mood === 'smug' ? [[bx - 8, my + 1], [bx + 3, my + 6, bx + 11, my - 4]] : mood === 'worry' ? [[bx - 9, my + 4], [bx, my - 3, bx + 9, my + 4]] : [[bx - 9, my + 1], [bx, my + 4, bx + 9, my + 1]]); }
  // eyes under one heavy brow
  const ey = v - 7, wide = mood === 'shock' || mood === 'worry';
  [-1, 1].forEach((s) => { const x = u + s * 11, k = turn * s > 0.3 ? 0.88 : 1;
    if (mood === 'happy' || (blink && !wide)) { g.beginPath(); mood === 'happy' ? g.arc(x, ey + 3, 5.6 * k, Math.PI * 1.08, Math.PI * 1.92) : g.arc(x, ey - 2, 5.6 * k, Math.PI * 0.12, Math.PI * 0.88); g.strokeStyle = INK; g.lineWidth = 2.7; g.stroke(); return; }
    const R = wide ? 8.6 : 7.2, half = mood === 'smug' || mood === 'focus'; ov(g, x, ey, R * k, R * 1.04, '#fff8ea', 1.9); g.save(); g.beginPath(); g.ellipse(x, ey, R * k, R * 1.04, 0, 0, 7); g.clip(); const px = x + turn * 2.6, py = ey + up * 2.6; ov(g, px, py, wide ? 3.6 : 4.9, wide ? 3.6 : 5, '#d98a24', 1.2); ov(g, px, py, wide ? 1.7 : 2.7, wide ? 1.7 : 2.8, INK, 0); ov(g, px - 1.3, py - 1.6, 1.1, 1.1, '#fff', 0); if (half) { g.fillStyle = F.skin2; g.fillRect(x - 12, ey - 14, 24, 12.4); } g.restore(); if (half) ln(g, 2.6, [[x - 7.5 * k, ey - 1.6], [x + 7.5 * k, ey - 1.6]]); });
  const T2 = { shock: [-6, -6], worry: [-1, -6], smug: [2, -3], focus: [0, 3], happy: [-3, -4] }[mood] || [0, 0];
  [-1, 1].forEach((s) => { const x = u + s * 10.5, y = ey - 11; ln(g, 5.4, [[x + s * 9, y + T2[0] + 1], [x, y - 2 + (T2[0] + T2[1]) / 2, x - s * 8, y + T2[1] + 1]], '#3e2e30'); });
  if (p.cap) { g.save(); g.translate(0, -hh * 0.78); g.scale(f, 1); g.rotate(-0.06); const q = r * 0.92;
    sh(g, vg(g, 0, -30, 0, 0, '#4c66a4', '#26376a'), () => { g.moveTo(-q * 0.9, -7); g.bezierCurveTo(-q * 1.3, -20, -q * 0.9, -30, 0, -29); g.bezierCurveTo(q * 1.0, -31, q * 1.3, -18, q * 0.92, -8); g.closePath(); }, 3); sh(g, '#c23a36', () => { g.moveTo(-q * 0.92, 3); g.lineTo(-q * 0.92, -9); g.quadraticCurveTo(0, -14, q * 0.94, -10); g.lineTo(q * 0.94, 1); g.quadraticCurveTo(0, -3, -q * 0.92, 3); g.closePath(); }, 2.2); const k = Math.min(1, Math.abs(turn) * 2.2), xa = q * (-0.86 + 0.88 * k), xb = q * (0.86 + 0.46 * k); sh(g, '#15182c', () => { g.moveTo(xa, -2); g.quadraticCurveTo((xa + xb) / 2, -8 + 2 * k, xb, -2 + 8 * k); g.quadraticCurveTo((xa + xb) / 2 + 3 * k, 15 - 6 * k, xa, 3 * k - 1); g.closePath(); }, 2.4); ov(g, turn * f * q * 0.42, -14, 7, 7, '#f0c850', 1.9); ln(g, 1.6, [[-q * 0.7, -20], [-q * 0.4, -26, 0, -25]], 'rgba(255,255,255,.45)'); g.restore(); }
  g.restore();
  if (p.item) { g.save(); g.translate(...held[p.itemL ? 0 : 1]); ITEMS[p.item](g); g.restore(); }
  g.restore();
}
export const ITEMS = {
  rope: (g) => { for (const [w, c] of [[6.5, INK], [3.2, '#e0b878']]) ln(g, w, [[-2, 0], [30, 26, 92, -34]], c); },
  key: (g) => { g.rotate(-0.25); const K = (w, c) => { ln(g, w, [[0, 8], [0, -44]], c); ln(g, w, [[0, -40], [14, -40]], c); ln(g, w, [[0, -28], [10, -28]], c); g.beginPath(); g.arc(0, 18, 11, 0, 7); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }; K(11, INK); K(5.5, '#f0bc42'); sh(g, '#fff6df', () => g.roundRect(-46, 18, 34, 20, 3), 2.2); g.fillStyle = '#a8302f'; g.font = '900 10px Mont'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('COAL', -29, 28.5); },
  beer: (g) => { g.rotate(-0.15); sh(g, vg(g, -10, 0, 10, 0, '#b8763a', '#7a4426', '#4a2a22'), () => { g.moveTo(-10, 14); g.lineTo(-10, -22); g.quadraticCurveTo(-10, -30, -4, -35); g.lineTo(-4, -50); g.lineTo(4, -50); g.lineTo(4, -35); g.quadraticCurveTo(10, -30, 10, -22); g.lineTo(10, 14); g.closePath(); }, 2.8); sh(g, '#f8e8c0', () => g.rect(-10, -18, 20, 18), 1.8); },
};
