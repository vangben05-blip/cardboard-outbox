// Soft, even daylight with gentle shadows: matte toys, no gloss.
import * as THREE from 'three';
import { toy, POSE } from './toy.js';
export const studio = { shadow: 2048 };   // the film uses a smaller, much faster shadow map
export const BG = { sober: '#aab4cb', drunk: '#5b2aa0', marcus: '#f2b76f', ex: '#f0a9a4' };
export function renderer(w, h) { const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(w, h, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.VSMShadowMap; r.toneMapping = THREE.NeutralToneMapping; return r; }
export function light(S, { night = 0, sky = '#fffaf2', ground = '#cdb5b0', key = '#fff3e2', at = [-2.4, 4.6, 4.4], to = [0, 1.2, 0], span = 2.4 } = {}) {
  S.add(new THREE.HemisphereLight(night ? '#ffeaff' : sky, night ? '#b07ad0' : ground, night ? 2.0 : 2.3)); const k = new THREE.DirectionalLight(night ? '#ffe0f4' : key, night ? 1.7 : 1.9); k.position.set(...at); k.target.position.set(...to); S.add(k, k.target); k.castShadow = true; const Q = studio.shadow; k.shadow.mapSize.set(Q, Q); k.shadow.radius = Q / 341; k.shadow.blurSamples = Q > 1500 ? 20 : 10; k.shadow.bias = -0.0004; k.shadow.normalBias = 0.02; Object.assign(k.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 0.5, far: 14 });
  if (night) for (const [c, i, ...p] of [['#ff2fa8', 2.6, 3, 2.5, -3], ['#20d8ff', 2.6, -3.4, 1.6, -2.2]]) { const d = new THREE.DirectionalLight(c, i); d.position.set(...p); S.add(d); } }
export function portrait(r, who, p, cam, w, h) { const S = new THREE.Scene(); S.background = new THREE.Color(BG[who] || '#cfe0d6'); light(S, { night: who === 'drunk' }); const f = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.22, color: '#2a1030' })); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; S.add(f); const G = toy(who, p); S.add(G); const c = new THREE.PerspectiveCamera(cam.fov, w / h, 0.1, 60); c.position.set(...cam.from); c.lookAt(...cam.to); r.render(S, c); return r.domElement; }
export { POSE, toy };
