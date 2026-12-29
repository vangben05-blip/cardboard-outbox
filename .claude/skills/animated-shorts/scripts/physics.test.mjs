// node physics.test.mjs
import assert from 'node:assert/strict';
import * as P from './physics.js';
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);
near(P.fall(P.fallTime(3), 3), 0); assert.ok(P.fall(0.1, 3) - P.fall(0.2, 3) < P.fall(0.2, 3) - P.fall(0.3, 3), 'speeds up');
const a = [0, 1, 0], b = [4, 0.5, 1], T = P.arcTime(1, 0.5, 2.5); P.arc(0, a, b, T).forEach((v, i) => near(v, a[i])); P.arc(T, a, b, T).forEach((v, i) => near(v, b[i]));
let top = 0; for (let t = 0; t < T; t += 0.001) top = Math.max(top, P.arc(t, a, b, T)[1]); near(top, 2.5, 1e-3);
const peaks = []; let prev = P.bounce(0, 3).y, up = false; for (let t = 0.001; t < 5; t += 0.001) { const y = P.bounce(t, 3).y; assert.ok(y >= 0); assert.ok(Math.abs(y - prev) < 0.03, 'no jumps'); if (up && y < prev) peaks.push(prev); up = y > prev; prev = y; }
assert.ok(peaks.length >= 2); for (let i = 1; i < peaks.length; i++) assert.ok(peaks[i] < peaks[i - 1]); near(peaks[0], 3 * 0.45 ** 2, 0.01); assert.equal(P.bounce(5, 3).y, 0);
near(P.spring(0), 0); near(P.spring(4), 1, 1e-3); assert.ok(Math.max(...Array.from({ length: 60 }, (_, i) => P.spring(i / 60))) > 1.1, 'overshoots');
assert.ok(P.drag((t) => 5 * t, 1) < 0); near(P.drag(() => 2, 1), 0);
const q = P.squash(0, 8, 0.2); assert.ok(q.y < 1 && q.xz > 1); near(q.y * q.xz ** 2, 1); near(P.squash(2, 8).y, 1, 1e-3); assert.deepEqual(P.squash(Infinity), { y: 1, xz: 1 });
let h = 0; for (let t = 0; t < 2; t += 0.001) { const j = P.jump(t, 1.2); h = Math.max(h, j.y); assert.ok(j.y >= -1e-9 && j.crouch >= 0 && j.crouch <= 1); } near(h, 1.2, 1e-3);
for (const side of [0, 1]) { let w = null; for (let x = 0; x < 8; x += 0.01) { const [o, y] = P.foot(x, side); if (y === 0) { if (w !== null) near(x + o, w, 1e-6); w = x + o; } else w = null; } }
assert.deepEqual(P.shake(Infinity), [0, 0]); near(P.shake(2)[1], 0, 1e-6);
console.log('physics ok');
