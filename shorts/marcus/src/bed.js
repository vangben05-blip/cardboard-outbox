// Shot 1, "and I'm the little spoon": looking straight down at the bed. The mattress is the plane z 0; up the frame is towards the headboard.
import * as THREE from 'three';
import { renderer, light, toy } from './studio.js'; import { add, box, can, mat, item, tex } from './toy.js';
export function bed(w, h) {
  const r = renderer(w, h), S = new THREE.Scene(); S.background = new THREE.Color('#c99a78'); light(S, { at: [-3.2, 3.6, 5.5], to: [0, 0, 0], span: 4.6, key: '#ffeccb', ground: '#d8b0a0' });
  const wood = tex(512, 512, (g) => { for (let i = 0; i < 4; i++) { g.fillStyle = ['#c9966f', '#d2a17a', '#c48f68', '#cf9c74'][i]; g.fillRect(i * 128, 0, 128, 512); g.fillStyle = '#a97653'; g.fillRect(i * 128, 0, 4, 512); g.fillRect(i * 128, (i * 197) % 512, 128, 4); } }); wood.repeat.set(4, 3); add(S, new THREE.PlaneGeometry(16, 16), mat('#fff', { map: wood }), 0, 0, -0.95);
  add(S, box(4.1, 0.34, 1.5, 0.12), mat('#8f5f52'), 0, 2.62, -0.2); add(S, box(3.9, 7, 0.7, 0.2), mat('#fff3e6'), 0, -0.95, -0.36);
  for (const [x, c, rz] of [[-1.2, '#ffd9de', 0.05], [0.02, '#fff', -0.03], [1.22, '#ffd9de', -0.06]]) { const g = box(1.16, 0.84, 0.3, 0.15), q = add(S, g, mat(c), x, 1.68, 0.06); q.rotation.z = rz; }
  const put = (who, x, y, z, rz, p) => { const G = toy(who, p); G.position.set(x, y, z); G.rotation.z = rz; S.add(G); return G; };
  put('ex', -1.22, -0.12, 0.3, 0.06, { mood: 'fedup', turn: -0.3, tilt: 0.06, look: [0.5, 0], arms: [{ to: [-0.4, 0.5, 0.2] }, { to: [0.36, 0.42, 0.34], via: [0.44, 0.6, 0.1] }] });
  put('sober', 0.0, -0.13, 0.36, 0.0, { mood: 'shock', turn: 0, tilt: -0.05, tape: 1, arms: [{ to: [-0.14, 0.56, 0.42], via: [-0.42, 0.42, 0.14] }, { to: [0.14, 0.56, 0.42], via: [0.42, 0.42, 0.14] }] });
  put('marcus', 1.16, -0.4, 0.26, 0.1, { mood: 'happy', apron: 0, turn: -0.42, tilt: 0.16, arms: [{ to: [-1.42, 0.62, 0.95], via: [-0.72, 0.84, 0.62] }, { to: [0.6, 0.62, 0.5], via: [0.72, 0.5, 0.2] }] });
  // the duvet covers everyone from the chest down
  const N = 120, g = new THREE.PlaneGeometry(4.35, 5.2, N, N), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), e = Math.min(1, (2.6 - y) / 0.2), s = Math.min(1, (2.175 - Math.abs(x)) / 0.3), q = Math.pow(Math.abs(Math.sin((x + 0.36) * 4.3) * Math.sin(y * 4.3)), 0.5), hump = 0.13 * (Math.exp(-(((x + 1.2) / 0.36) ** 2)) + Math.exp(-((x / 0.36) ** 2)) + 1.3 * Math.exp(-(((x - 1.2) / 0.5) ** 2))); P.setZ(i, (0.62 + 0.09 * q + hump) * Math.sqrt(1 - (1 - e) ** 2) * Math.sqrt(1 - (1 - s) ** 2)); } g.computeVertexNormals(); add(S, g, mat('#a9c4f2', { side: 2 }), 0, -2.02, 0.02);
  add(S, box(4.38, 0.4, 0.3, 0.14), mat('#eef4ff'), 0, 0.52, 0.62);
  // evidence from last night
  const sp = item('speaker'); sp.position.set(-1.15, -1.75, 1.02); sp.rotation.set(-0.25, 0.1, 0.3); sp.scale.setScalar(1.25); S.add(sp);
  const ph = item('phone'); ph.position.set(1.1, -1.6, 0.86); ph.rotation.set(-0.12, 0, -0.35); ph.scale.setScalar(1.5); S.add(ph);
  const sh = new THREE.Group(); add(sh, box(0.36, 0.58, 0.2, 0.08), mat('#fff'), 0, 0, 0.1); add(sh, box(0.4, 0.62, 0.07, 0.03), mat('#3fe4ff'), 0, 0, 0); add(sh, box(0.2, 0.2, 0.06, 0.03), mat('#4a3f55'), 0, -0.14, 0.18); for (const y of [0.03, 0.1, 0.17]) add(sh, box(0.18, 0.03, 0.03, 0.012), mat('#ff3d97'), 0, y, 0.205); sh.position.set(1.35, 3.45, -0.9); sh.rotation.z = -0.9; S.add(sh);
  const rug = add(S, can(1.5, 1.5, 0.05, 0.02), mat('#f3c7a6'), -1.3, 3.9, -0.95); rug.rotation.x = Math.PI / 2;
  const c = new THREE.PerspectiveCamera(24, w / h, 0.1, 60); c.position.set(0, 0.42, 18.2); c.lookAt(0, 0.42, 0); r.render(S, c); return r.domElement;
}
