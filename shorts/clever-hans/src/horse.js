// Hans. Same units and line style as the people: 100 = 1 world unit, hooves at y 0, facing +x, head about 260 tall.
import { INK, vg, sh, ov, ln } from './stick.js';
const C = { c: '#b8703f', c2: '#8a4a30', d: '#74392b', mane: '#33222e', mz: '#edcfa6' };
/* p: tap 0..1 near front hoof lifted, nod head turn (+ down), hx/hy head shift, lx/ly where the eyes look (-1..1), blind 0..1 blinders on,
   grad mortarboard on, wag tail, step walk phase (undefined = standing), mood, blink, talk, jelly, bob, ears */
export function drawHorse(g, p) {
  const { tap = 0, nod = 0, hx = 0, hy = 0, lx = 0.4, ly = 0, blind = 0, grad = 0, wag = 0, step, mood = 'calm', blink = 0, talk = 0, jelly: J, bob = 0, ears = 0 } = p;
  g.lineCap = g.lineJoin = 'round';
  const leg = (x, top, fx, fy, bend, far) => { const P = [[x, top], [(x + fx) / 2 + bend, (top + fy) / 2 - 2], [fx, fy - 9]]; ln(g, 21, P); ln(g, 14.5, P, far ? C.d : C.c); g.save(); g.translate(fx, fy); g.rotate(-fy * -0.012 * (fy < 0 ? 1 : 0)); sh(g, '#3a2830', () => { g.moveTo(-9, -13); g.lineTo(9, -13); g.lineTo(13, 0); g.lineTo(-11, 0); g.closePath(); }, 3); ln(g, 1.6, [[-6, -10], [-7, -3]], 'rgba(255,255,255,.35)'); g.restore(); };
  const w = (ph) => (step === undefined ? [0, 0, 0] : [Math.sin(step + ph) * 26, -Math.max(0, Math.cos(step + ph)) * 20, Math.max(0, Math.cos(step + ph)) * 10]);
  const top = -100 + bob;
  // tail
  sh(g, vg(g, -140, 0, -90, 0, '#4a3040', C.mane), () => { const s = wag * 14; g.moveTo(-94, -158 + bob); g.bezierCurveTo(-128, -176 + bob, -140 - s, -120, -130 - s * 1.6, -58); g.bezierCurveTo(-122 - s, -70, -114 - s, -66, -112 - s, -52); g.bezierCurveTo(-106, -84, -104, -116, -90, -138 + bob); g.closePath(); }, 3);
  { const a = w(0.6), b = w(3.6); leg(-64, top, -60 + a[0], a[1], -7 - a[2], 1); leg(32, top, 32 + b[0], b[1], 3 + b[2], 1); }
  // body
  const body = () => { g.moveTo(-100, -132 + bob); g.bezierCurveTo(-106, -176 + bob, -66, -178 + bob, -26, -166 + bob); g.bezierCurveTo(6, -160 + bob, 26, -178 + bob, 52, -174 + bob); g.bezierCurveTo(80, -164 + bob, 82, -112 + bob, 54, -96 + bob); g.bezierCurveTo(14, -78 + bob, -42, -80 + bob, -78, -90 + bob); g.bezierCurveTo(-98, -98 + bob, -99, -116 + bob, -100, -132 + bob); g.closePath(); };
  sh(g, vg(g, 0, -178, 0, -78, '#cc8650', C.c, C.c2), body, 3.2); g.save(); g.beginPath(); body(); g.clip(); ov(g, -20, -86 + bob, 62, 14, 'rgba(60,20,60,.22)', 0); ln(g, 1.6, [[-74, -112 + bob], [-58, -130 + bob, -66, -150 + bob]], 'rgba(40,16,34,.4)'); ln(g, 1.6, [[36, -106 + bob], [24, -124 + bob, 30, -144 + bob]], 'rgba(40,16,34,.4)'); g.restore();
  { const a = w(3.74), b = w(0.45); leg(-80, top - 4, -80 + a[0], a[1], -7 - a[2]); if (step === undefined) leg(48, top - 2, 48 + tap * 30, -tap * 40, 4 + tap * 26); else leg(48, top - 2, 48 + b[0], b[1], 3 + b[2]); }
  // neck, then the mane down its back
  const X = 76 + hx, Y = -222 + hy + bob * 1.4;
  const neck = () => { g.moveTo(4, -160 + bob); g.bezierCurveTo(26, -178 + bob, 34, -206 + hy * 0.5, X - 24, Y - 12); g.lineTo(X + 22, Y + 24); g.bezierCurveTo(X - 2, Y + 50, 84, -150 + bob, 66, -122 + bob); };
  g.beginPath(); neck(); g.fillStyle = vg(g, 10, 0, 90, 0, '#cc8650', C.c, C.c2); g.fill(); ln(g, 3.2, [[4, -160 + bob], [26, -178 + bob, 34, -206 + hy * 0.5, X - 24, Y - 12]]); ln(g, 3.2, [[X + 22, Y + 24], [X - 2, Y + 50, 84, -150 + bob, 66, -122 + bob]]);
  sh(g, vg(g, 0, -250, 0, -150, '#4a3040', C.mane), () => { const s = wag * 4; g.moveTo(X - 10, Y - 34); g.bezierCurveTo(X - 44, Y - 26, 22 - s, -210 + hy * 0.5, 2 - s, -172 + bob); g.bezierCurveTo(8 - s, -170 + bob, 12, -170 + bob, 14, -166 + bob); g.bezierCurveTo(16, -174 + bob, 24, -178 + bob, 30, -174 + bob); g.bezierCurveTo(28, -188 + bob, 36, -196 + hy * 0.4, 44, -192 + hy * 0.5); g.bezierCurveTo(40, -206 + hy * 0.6, X - 26, Y + 10, X - 12, Y - 6); g.closePath(); }, 3);
  // head
  g.save(); g.translate(X, Y); g.rotate(nod); g.scale(1.3, 1.3); if (J) { g.translate(-6, 16); g.transform(1 + J.a, 0, J.k * 0.8, 1 / (1 + J.a), 0, 0); g.translate(6, -16); }
  const b1 = J ? J.h[0] * 60 * Math.sin(J.h[1]) : 0, b2 = J ? J.h[0] * 60 * Math.cos(J.h[1]) : 0;
  const ear = (x, y, r, far) => { g.save(); g.translate(x, y); g.rotate(r + ears * (far ? 0.3 : -0.3)); sh(g, far ? C.d : C.c, () => { g.moveTo(-7, 2); g.bezierCurveTo(-10, -14, -4, -24, 1, -28); g.bezierCurveTo(8, -20, 10, -8, 7, 2); g.closePath(); }, 2.6); if (!far) sh(g, '#e5a68c', () => { g.moveTo(-3, 0); g.bezierCurveTo(-4, -10, -1, -17, 1, -20); g.bezierCurveTo(5, -14, 5, -6, 3, 0); g.closePath(); }, 0); g.restore(); };
  ear(11, -24, 0.24, 1);
  const skull = () => { g.moveTo(-26 - b1, -6); g.bezierCurveTo(-28, -30 - b2, 2, -38 - b2, 20, -25 + b1); g.bezierCurveTo(36, -16, 48, -10, 62, -4 - b1); g.bezierCurveTo(80 + b2, 4, 78 + b2, 32, 58, 34 + b1); g.bezierCurveTo(40, 36, 28, 31, 12, 31 + b2); g.bezierCurveTo(-14, 32, -26, 16, -26 - b1, -6); g.closePath(); };
  sh(g, vg(g, 0, -34, 0, 34, '#d08a54', C.c, C.c2), skull, 0); g.save(); g.beginPath(); skull(); g.clip(); ov(g, 62, 17, 25, 25, C.mz, 1.6, 0, 'rgba(40,16,34,.35)'); sh(g, '#fdf3e2', () => { g.moveTo(16, -30); g.bezierCurveTo(22, -14, 40, -8, 50, -4); g.lineTo(54, -14); g.lineTo(24, -34); g.closePath(); }, 0); g.fillStyle = vg(g, 0, 8, 0, 36, 'rgba(60,20,70,0)', 'rgba(60,20,70,.3)'); g.fillRect(-32, 4, 120, 36); g.restore(); sh(g, null, skull, 3);
  ov(g, 65, 7, 3, 4, '#5a2c30', 1.4, 0.4);
  // mouth
  const mo = talk > 0.1 ? 'talk' : mood;
  if (mo === 'talk' || mo === 'grin' || mo === 'happy') { const h = mo === 'talk' ? 4 + talk * 9 : 9; g.save(); sh(g, mo === 'talk' ? '#6a1a2c' : '#fff', () => { g.moveTo(38, 19); g.quadraticCurveTo(54, 24, 72, 17); g.quadraticCurveTo(68, 20 + h * 1.25, 54, 21 + h * 1.1); g.quadraticCurveTo(42, 20 + h, 38, 19); g.closePath(); }, 2.3); g.clip(); if (mo === 'talk') { g.fillStyle = '#fff'; g.fillRect(36, 14, 40, 9); } else { for (let i = 0; i < 6; i++) ln(g, 1.1, [[42 + i * 5.6, 15], [43 + i * 5.2, 36]]); ln(g, 1.1, [[38, 25.5], [55, 28, 72, 23.5]]); } g.restore(); }
  else if (mo === 'shock') ov(g, 58, 25, 4.5, 5.5, '#6a1a2c', 2.2);
  else if (mo === 'worry') ln(g, 2.5, [[42, 25], [48, 19, 54, 24], [60, 29, 68, 22]]);
  else if (mo === 'smug') { ln(g, 2.6, [[44, 25], [58, 30, 71, 16]]); ln(g, 2, [[68, 13], [74, 17]]); }
  else ln(g, 2.5, [[44, 24], [56, 28, 69, 21]]);
  // eyes: the far one peeks over the nose
  [[23, -9, 0.84], [2, -3, 1]].forEach(([x, y, s], i) => {
    if (mood === 'happy' || blink) { g.beginPath(); mood === 'happy' ? g.arc(x, y + 5, 8 * s, Math.PI * 1.1, Math.PI * 1.9) : g.arc(x, y - 4, 8 * s, Math.PI * 0.12, Math.PI * 0.88); g.strokeStyle = INK; g.lineWidth = 2.8; g.stroke(); } else {
      const R = mood === 'shock' ? 11.5 : 9.6; g.save(); sh(g, '#fff', () => g.ellipse(x, y, R * s, R * 1.2 * s, 0, 0, 7), 2.5); g.clip(); const k = mood === 'shock' ? 2.6 : 4.6; ov(g, x + lx * 4.6 * s, y + ly * 5.5 * s, k * s, k * 1.25 * s, INK, 0); ov(g, x + lx * 4.6 * s - 1.4, y + ly * 5.5 * s - 2, 1.3, 1.5, '#fff', 0); if (mood === 'smug') { g.fillStyle = C.c; g.fillRect(x - 14, y - 16, 28, 14.5); ln(g, 2.6, [[x - 13, y - 1.5], [x + 13, y - 1.5]]); } g.restore(); sh(g, null, () => g.ellipse(x, y, R * s, R * 1.2 * s, 0, 0, 7), 2.5); }
 });
  if (p.wink) { g.fillStyle = C.c; ov(g, 2, -3, 11, 13, C.c, 0); ln(g, 3, [[-7, -3], [2, 4, 11, -3]]); }
  // forelock, near ear
  sh(g, C.mane, () => { g.moveTo(-10, -30 - b2); g.bezierCurveTo(4, -44, 18, -38, 22, -27); g.bezierCurveTo(17, -29, 13, -29, 11, -25); g.bezierCurveTo(7, -31, 0, -30, -4, -25); g.bezierCurveTo(-4, -26, -8, -28, -10, -30 - b2); g.closePath(); }, 2.4); ear(-13, -24, -0.22, 0);
  { const y = -3, T = { worry: [1.5, -4], shock: [-4, -4], smug: [0, 1.5], angry: [-3, 3] }[mood] || [-1, -1]; ln(g, 4, [[-6, y - 15.5 + T[0]], [2, y - 18 + (T[0] + T[1]) / 2, 10, y - 15.5 + T[1]]], '#5a3038'); }
  if (blind > 0.01) { const u = (1 - blind) * -70; g.save(); g.translate(0, u); ln(g, 7.5, [[-14, -32], [-20, 0, -8, 30]]); ln(g, 4, [[-14, -32], [-20, 0, -8, 30]], '#7a4a34'); ln(g, 7.5, [[-17, 4], [20, 14, 46, 32]]); ln(g, 4, [[-17, 4], [20, 14, 46, 32]], '#7a4a34'); sh(g, vg(g, 0, -26, 0, 14, '#6a4452', '#3c2434'), () => g.roundRect(15, -30, 21, 31, 7), 3); sh(g, vg(g, 0, -26, 0, 14, '#7c5260', '#46293a'), () => g.roundRect(-13, -26, 30, 36, 9), 3); ln(g, 1.8, [[-8, -20], [8, -20]], 'rgba(255,255,255,.4)'); g.setLineDash([3, 3]); sh(g, null, () => g.roundRect(-9.5, -22.5, 23, 29, 6), 1.1, '#d8a878'); g.setLineDash([]); g.restore(); }
  if (grad) drawGrad(g, { x: 3, y: -34, r: -0.12, sway: wag });
  g.restore();
}
export function drawGrad(g, { x = 0, y = 0, r = 0, sway = 0, s = 1 }) {
  g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); sh(g, '#2c2a48', () => { g.moveTo(-15, 3); g.lineTo(-15, -9); g.lineTo(15, -9); g.lineTo(15, 3); g.quadraticCurveTo(0, 7, -15, 3); g.closePath(); }, 2.6);
  sh(g, vg(g, 0, -24, 0, 0, '#565488', '#343258'), () => { g.moveTo(-33, -11); g.lineTo(0, -21); g.lineTo(33, -11); g.lineTo(0, -1); g.closePath(); }, 2.8); ln(g, 2.4, [[0, -11], [22, -8, 25 + sway * 3, 6]], '#f0c04a'); sh(g, '#f0c04a', () => g.rect(22 + sway * 3, 5, 6, 10), 1.6); g.restore();
}
