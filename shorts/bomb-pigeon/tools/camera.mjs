// node tools/camera.mjs : how much the camera zooms, from the keyframes (compare with the reference numbers in the skill)
import { SHOTS, viewAt, DURATION } from '../src/scene.js';
const z = []; for (let f = 0; f < DURATION * 30 - 3; f += 3) { const at = (t) => viewAt(SHOTS, t), t = f / 30, i = SHOTS.findLastIndex((x) => t >= x.t - 1e-6), s = SHOTS[i]; if (t + 0.1 >= (SHOTS[i + 1]?.t ?? DURATION) && !SHOTS[i + 1]?.g) continue; const o = (x) => (typeof s.o === 'function' ? s.o(x) : s.o || 0), A = at(t), B = at(t + 0.1); z.push([Math.log(A.d / B.d) * 1000, Math.hypot(B.look.x - o(t + 0.1) - A.look.x + o(t), B.look.y - A.look.y) / A.d * 1000]); }
const a = z.map((v) => Math.abs(v[0])).sort((x, y) => x - y), q = (p) => Math.round(a[Math.floor(a.length * p)]), pc = (f) => Math.round(z.filter(f).length / z.length * 100) + '%';
console.log('in', pc((v) => v[0] > 2), 'out', pc((v) => v[0] < -2), 'near still (<12%/s)', pc((v) => Math.abs(v[0]) < 12), '| speed %/s p50', q(.5), 'p75', q(.75), 'p90', q(.9), 'p97', q(.97));
console.log('hard cuts', SHOTS.slice(1).filter((s) => !s.g).length, 'glides', SHOTS.filter((s) => s.g).length);
