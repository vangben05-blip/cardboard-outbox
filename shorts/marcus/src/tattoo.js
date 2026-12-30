// The tattoos, drawn flat. Tramp stamp: 1024 x 640, clear background. Dragon: 1024 x 1024.
const { sin, cos, PI, max, pow } = Math;
// a tapered stroke through points: thick in the middle, sharp at both ends, like tribal ink
function blade(g, P, w, peak = 0.4) {
  const at = (t) => { const n = P.length - 1, i = Math.min(n - 1, Math.floor(t * n)), u = t * n - i, q = (k) => P[max(0, Math.min(n, k))], a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2); return [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u ** 3)); };
  const L = [], R = []; for (let i = 0; i <= 60; i++) { const t = i / 60, [x, y] = at(t), [x2, y2] = at(Math.min(1, t + 0.004)), [x1, y1] = at(max(0, t - 0.004)), l = Math.hypot(x2 - x1, y2 - y1) || 1, e = t < peak ? t / peak : (1 - t) / (1 - peak), r = w / 2 * pow(max(0, e), 0.75), nx = -(y2 - y1) / l * r, ny = (x2 - x1) / l * r; L.push([x + nx, y + ny]); R.unshift([x - nx, y - ny]); }
  g.beginPath(); [...L, ...R].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
}
const INK = '#1d1836';
export function stamp(g, lines, { glow = 0 } = {}) {
  g.save(); g.lineJoin = g.lineCap = 'round'; const ink = INK; if (glow) { g.shadowColor = '#20f0ff'; g.shadowBlur = 44; }
  g.fillStyle = ink; for (const s of [-1, 1]) { g.save(); g.translate(512, 0); g.scale(s, 1);
    blade(g, [[95, 235], [190, 150], [300, 165], [380, 245], [490, 215]], 50); blade(g, [[110, 290], [210, 335], [310, 300], [390, 330], [470, 300]], 40);
    blade(g, [[215, 175], [225, 95], [300, 62], [350, 100], [325, 142], [290, 125]], 30, 0.3); blade(g, [[330, 195], [385, 135], [450, 128], [482, 160], [455, 185]], 26, 0.35); blade(g, [[225, 318], [255, 375], [320, 382], [345, 350], [318, 335]], 24, 0.35); blade(g, [[180, 215], [250, 262], [330, 240]], 26); blade(g, [[150, 160], [130, 95], [165, 45]], 24); g.restore(); }
  // butterfly
  for (const s of [-1, 1]) { g.save(); g.translate(512, 0); g.scale(s, 1); g.lineWidth = 13; g.strokeStyle = ink;
    const w = g.createLinearGradient(0, 60, 150, 260); w.addColorStop(0, '#ff5fc0'); w.addColorStop(1, '#8a3df0'); const v = g.createLinearGradient(0, 230, 110, 360); v.addColorStop(0, '#37d3ff'); v.addColorStop(1, '#5a4df0');
    g.fillStyle = w; g.beginPath(); g.moveTo(8, 215); g.bezierCurveTo(20, 90, 90, 20, 150, 45); g.bezierCurveTo(200, 70, 165, 190, 110, 220); g.bezierCurveTo(70, 240, 30, 235, 8, 215); g.fill(); g.stroke();
    g.fillStyle = v; g.beginPath(); g.moveTo(8, 225); g.bezierCurveTo(60, 235, 125, 250, 122, 305); g.bezierCurveTo(115, 365, 70, 345, 55, 385); g.bezierCurveTo(30, 350, 15, 290, 8, 225); g.fill(); g.stroke();
    g.shadowBlur = 0; g.fillStyle = '#ffe36b'; for (const [x, y, r] of [[128, 88, 15], [108, 128, 10], [86, 302, 12]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.lineWidth = 6; g.beginPath(); g.moveTo(14, 205); g.quadraticCurveTo(50, 130, 105, 95); g.moveTo(14, 212); g.quadraticCurveTo(70, 170, 125, 165); g.stroke();
    g.lineWidth = 8; g.beginPath(); g.moveTo(5, 130); g.quadraticCurveTo(15, 70, 48, 48); g.stroke(); g.fillStyle = ink; g.beginPath(); g.arc(50, 46, 9, 0, 7); g.fill(); g.restore(); }
  g.fillStyle = ink; g.beginPath(); g.ellipse(512, 225, 15, 105, 0, 0, 7); g.fill();
  // the curly writing
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; lines.forEach(([s, size, y]) => { g.font = `${size}px Pacifico`; g.fillText(s, 512, y); }); g.restore();
}
export const LOST = [['If lost, return to', 92, 490], ['Marcus', 124, 610]], IAM = [["I'm Marcus", 150, 565]];
// what he thinks he got
export function dragon(g) {
  g.lineJoin = g.lineCap = 'round'; const S = []; for (let i = 0; i <= 120; i++) { const t = i / 120; S.push([512 + sin(t * PI * 2.6 + 0.5) * mix(150, 300, t) * (1 - 0.2 * t), mix(300, 960, t), mix(78, 6, pow(t, 1.4))]); } function mix(a, b, t) { return a + (b - a) * t; }
  const nrm = (i) => { const a = S[max(0, i - 1)], b = S[Math.min(120, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  g.fillStyle = '#ff7a2a'; for (const [x, y, k, r] of [[190, 420, 1, -0.3], [850, 640, 1.1, 0.4], [230, 800, 0.9, 0.1], [820, 330, 0.8, 0.2]]) { g.save(); g.translate(x, y); g.rotate(r); g.scale(k, k); blade(g, [[0, 80], [-40, 10], [0, -40], [-10, -100]], 60, 0.35); g.fillStyle = '#ffd23c'; blade(g, [[4, 74], [-18, 30], [6, -10], [0, -50]], 30, 0.35); g.fillStyle = '#ff7a2a'; g.restore(); }
  g.fillStyle = '#e0243f'; for (let i = 4; i < 112; i += 6) { const [x, y, w] = S[i], [nx, ny] = nrm(i), [tx, ty] = [ny, -nx]; g.beginPath(); g.moveTo(x + nx * w + tx * 20, y + ny * w + ty * 20); g.lineTo(x + nx * (w + 46), y + ny * (w + 46)); g.lineTo(x + nx * w - tx * 20, y + ny * w - ty * 20); g.fill(); }
  const body = (k, c) => { g.fillStyle = c; g.beginPath(); S.forEach(([x, y, w], i) => { const [a, b] = nrm(i); g[i ? 'lineTo' : 'moveTo'](x + a * w * k, y + b * w * k); }); [...S.keys()].reverse().forEach((i) => { const [x, y, w] = S[i], [a, b] = nrm(i); g.lineTo(x - a * w * k, y - b * w * k); }); g.fill(); }; body(1.14, INK); body(1, '#18a06b');
  g.strokeStyle = '#ffe08a'; for (let i = 2; i < 112; i += 4) { const [x, y, w] = S[i], [a, b] = nrm(i); g.lineWidth = max(2, w * 0.12); g.beginPath(); g.moveTo(x - a * w * 0.92, y - b * w * 0.92); g.lineTo(x - a * w * 0.25, y - b * w * 0.25); g.stroke(); }
  g.fillStyle = INK; for (const [i, s] of [[34, 1], [72, -1]]) { const [x, y] = S[i]; for (const d of [-0.5, 0, 0.5]) { g.save(); g.translate(x + s * 125, y + 40); g.rotate(d * s); blade(g, [[-s * 80, -20], [0, 0], [s * 62, 26]], 34, 0.4); g.restore(); } }
  // head, side on, breathing fire
  g.save(); g.translate(S[0][0] + 8, 235); g.scale(1.25, 1.25); g.fillStyle = '#ff7a2a'; blade(g, [[-105, 25], [-190, 45], [-250, 5], [-330, 40]], 92, 0.3); g.fillStyle = '#ffd23c'; blade(g, [[-105, 25], [-180, 38], [-260, 25]], 46, 0.3);
  g.lineWidth = 12; g.strokeStyle = INK; g.fillStyle = '#e0243f'; for (const [a, b, c] of [[62, -30, -110], [30, -40, -130]]) { g.beginPath(); g.moveTo(a - 22, b); g.quadraticCurveTo(a + 40, c + 20, a + 70, c); g.quadraticCurveTo(a + 60, c + 60, a + 22, b + 12); g.closePath(); g.stroke(); g.fill(); }
  g.fillStyle = '#18a06b'; g.beginPath(); g.moveTo(80, 70); g.quadraticCurveTo(110, -20, 40, -50); g.quadraticCurveTo(-30, -62, -60, -30); g.lineTo(-128, -22); g.quadraticCurveTo(-150, 0, -120, 14); g.lineTo(-40, 22); g.lineTo(-112, 48); g.quadraticCurveTo(-110, 78, -60, 76); g.quadraticCurveTo(0, 90, 80, 70); g.closePath(); g.stroke(); g.fill();
  g.fillStyle = '#fff'; for (const x of [-105, -78, -52]) { g.beginPath(); g.moveTo(x - 10, 13); g.lineTo(x, 34); g.lineTo(x + 10, 15); g.fill(); } g.fillStyle = '#ffe14d'; g.beginPath(); g.ellipse(-14, -16, 21, 15, -0.2, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.ellipse(-17, -16, 5, 13, 0, 0, 7); g.fill(); g.lineWidth = 11; g.beginPath(); g.moveTo(-44, -30); g.lineTo(12, -44); g.stroke(); g.restore();
}
