// A world the camera can walk all the way round. Three ideas on top of the older stage:
//  1. characters are flat cards that always turn to face the camera, while the 3D set turns behind them;
//  2. which way a person looks is stored as a direction in the world, so they show a cheek, a profile or their back as we pass;
//  3. every card is shaded from the side the light is on: soft shade on the far side, a bright rim on the near side.
import * as THREE from 'three';
import { Flat, canvasTex, clamp, lerp, rng } from './art.js';
import { jelly } from './stick.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { makePost } from './post.js';
export const RAD = Math.PI / 180, V = (a) => new THREE.Vector3(...a), wrap = (a) => ((a + 540) % 360 + 360) % 360 - 180;
export const q = (x, n = 24) => Math.round(x * n) / n;

// k: [[time, yaw, pitch, distance, [look], roll]]  yaw 0 is in front (+z), 90 is from the right (+x). One smooth curve through all the keys.
export function orbitAt(k, t) {
  const f = (key) => [key[1], key[2], Math.log(key[3]), ...key[4], key[5] || 0], n = k.length; let i = 0; while (i + 2 < n && t >= k[i + 1][0]) i++;
  const T = k[i + 1][0] - k[i][0], u = clamp((t - k[i][0]) / T), a = f(k[i]), b = f(k[i + 1]);
  const slope = (j, c) => { if (j === 0 || j === n - 1) return 0; const l = (f(k[j])[c] - f(k[j - 1])[c]) / (k[j][0] - k[j - 1][0]), r = (f(k[j + 1])[c] - f(k[j])[c]) / (k[j + 1][0] - k[j][0]); return l * r <= 0 ? 0 : (2 * l * r) / (l + r); };
  const o = a.map((x, c) => { const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * x + (u3 - 2 * u2 + u) * T * slope(i, c) + (3 * u2 - 2 * u3) * b[c] + (u3 - u2) * T * slope(i + 1, c); });
  const [yaw, pit, ld, x, y, z, roll] = o, d = Math.exp(ld), Y = yaw * RAD, P = pit * RAD, look = V([x, y, z]);
  return { yaw, d, roll, look, pos: look.clone().add(V([Math.sin(Y) * Math.cos(P), Math.sin(P), Math.cos(Y) * Math.cos(P)]).multiplyScalar(d)) };
}

const cardMat = (map, U) => {
  const m = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.26 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uL; uniform vec3 uRim, uShade; uniform float uFront;')
      .replace('#include <opaque_fragment>', `
        float inside=0.; for(int i=1;i<=6;i++) inside+=smoothstep(.2,.8,texture2D(map,vMapUv-uL*float(i)*1.0).a); inside/=6.;
        float edge=1.-smoothstep(.2,.8,texture2D(map,vMapUv+uL*.62).a);
        outgoingLight*=mix(uShade,vec3(1.),smoothstep(0.,1.,inside));
        outgoingLight+=diffuseColor.rgb*uRim*uFront*.26; outgoingLight+=uRim*edge*(.015+diffuseColor.rgb*1.1); float mx=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b)); outgoingLight*=mx>.8?(.8+.32*(1.-exp(-(mx-.8)*.8)))/mx:1.;
        #include <opaque_fragment>`);
  };
  return m;
};

export function makeWorld(canvas, W, Hh) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true }); renderer.setSize(W, Hh, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const post = makePost(renderer, W, Hh), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, W / Hh, 0.3, 260);
  const key = new THREE.DirectionalLight('#fff', 3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.04; key.shadow.radius = 2.2; scene.add(key, key.target);
  const hemi = new THREE.HemisphereLight('#fff', '#8a5a5c', 1); scene.add(hemi);
  const lamp = new THREE.PointLight('#ffb050', 0, 13, 1.35); lamp.castShadow = true; lamp.shadow.mapSize.set(512, 512); lamp.shadow.bias = -0.004; lamp.shadow.normalBias = 0.05; scene.add(lamp);
  const spot = new THREE.SpotLight('#fff2d0', 0, 40, 0.24, 0.35, 0.6); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.002; scene.add(spot, spot.target);
  // reflections: photograph the set (without characters) from beside the truck once per lighting state, and let every surface mirror it
  const pm = new THREE.PMREMGenerator(renderer), crt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(0.4, 260, crt), envs = {}; cc.position.set(0.6, 1.7, 1.6); scene.add(cc);
  const reflect = (id, hideThese) => { if (!envs[id]) { const was = hideThese.map((o) => o.visible); hideThese.forEach((o) => { o.visible = false; }); scene.environment = null; cc.update(renderer, scene); envs[id] = pm.fromCubemap(crt.texture).texture; hideThese.forEach((o, i) => { o.visible = was[i]; }); } scene.environment = envs[id]; };
  const add = (g, geo, m, x, y, z, sh = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; g.add(o); return o; };
  const box = (g, w, h, d, m, x, y, z, sh) => add(g, new THREE.BoxGeometry(w, h, d), m, x, y, z, sh), cyl = (g, a, b, h, m, x, y, z, n = 14) => add(g, new THREE.CylinderGeometry(a, b, h, n), m, x, y, z);
  const flat = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o }), shiny = (c, s = 40, k = 0.5, o = {}) => new THREE.MeshPhongMaterial({ color: c, specular: new THREE.Color(k, k, k), shininess: s, ...o });
  const gt = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const glow = (g, x, y, z, s, c, o = 0.8) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o })); m.position.set(x, y, z); m.scale.setScalar(s); g.add(m); return m; };
  /* sky all the way round: gradient, sun or moon, stars */
  const U = { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sun: { value: V([0, 1, 0]) }, sc: { value: new THREE.Color() }, star: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(220, 40, 24), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d; uniform vec3 top,bot,sun,sc; uniform float star; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec3 n=normalize(d); float a=max(dot(n,sun),0.); vec3 c=mix(bot,top,smoothstep(-.02,.42,n.y)); c+=sc*(pow(a,10.)*.32+pow(a,90.)*.5+smoothstep(.9965,.9975,a)*2.2);
      vec2 g=vec2(atan(n.x,n.z)*46.,n.y*52.),f=floor(g); float r=h(f); vec2 o=fract(g)-.5-(vec2(h(f+3.),h(f+7.))-.5)*.6; c+=star*step(.86,r)*smoothstep(.09,.02,length(o))*smoothstep(.02,.2,n.y); gl_FragColor=vec4(c,1.); }` })); sky.renderOrder = -3; scene.add(sky);

  /* cards */
  const cards = [], card = (g, w, h, px, foot = 0.14) => {
    const f = new Flat(w, h, px, foot), u = { uL: { value: new THREE.Vector2() }, uRim: { value: new THREE.Color() }, uShade: { value: new THREE.Color() }, uFront: { value: 1 } };
    f.mesh.material = cardMat(f.tex, u); f.mesh.castShadow = f.mesh.receiveShadow = false; f.mesh.rotation.order = 'YXZ'; f.u = u; f.w = w; f.h = h;
    // its shadow comes from an invisible twin that faces the light, so the shadow never thins out as the camera turns
    f.twin = new THREE.Mesh(f.mesh.geometry, new THREE.MeshLambertMaterial({ map: f.tex, alphaTest: 0.5, side: THREE.DoubleSide, colorWrite: false, depthWrite: false })); f.twin.castShadow = true; f.twin.rotation.order = 'YXZ';
    g.add(f.mesh, f.twin); cards.push(f); return f; };
  let cy = 0, cp = V([0, 0, 0]);
  const soul = (t, o, hits, jx, jy) => { const b0 = Math.floor((t + o) / 2.6) * 2.6 - o; return { blink: t - b0 < 0.11 ? 1 : 0, jelly: jelly(t, { seed: o * 1.3, hits: [[b0, 0.05], ...hits.map((h) => (Array.isArray(h) ? h : [h, 0.08]))], vx: jx, vy: jy }) }; };
  // face: the direction the character looks, in degrees, in the world
  const put = (f, fn, t, x, z, { face = 0, y = 0, s = 1, o = 0, hits = [], jx = 0, jy = 0, noBack, ...p } = {}) => {
    const rel = wrap(Math.atan2(cp.x - x, cp.z - z) / RAD - face), turn = q(-Math.sin(rel * RAD) * 0.95, 20), back = !noBack && Math.abs(rel) > 98 ? 1 : 0;
    f.draw(fn, { bob: q(Math.sin(t * 3 + o) * 1.2, 3), ...soul(t, o, hits, jx, jy), turn, ...(back ? { back } : {}), ...p }); f.mesh.position.set(x, y + 0.04 * s, z); f.mesh.scale.setScalar(s); f.hold = null; f.mesh.visible = true; return f; };
  // something held: offsets are across the screen, up, and towards the camera, so it stays in the hand from every side
  const hold = (f, of, fn, p, dx, dy, dz, s = 1, rot = 0) => { f.draw(fn, p); f.hold = { of, dx, dy, dz, rot }; f.mesh.scale.setScalar(s); f.mesh.visible = true; return f; };
  const _a = V([0, 0, 0]);
  const settle = (light) => { for (const f of cards) { f.twin.visible = f.mesh.visible; if (!f.mesh.visible) continue; const m = f.mesh;
    if (f.hold) { const h = f.hold, b = h.of.mesh, a = b.rotation.y; m.position.set(b.position.x + Math.cos(a) * h.dx + Math.sin(a) * h.dz, b.position.y + h.dy, b.position.z - Math.sin(a) * h.dx + Math.cos(a) * h.dz); m.rotation.set(0, a, h.rot); } else m.rotation.set(0, Math.atan2(cp.x - m.position.x, cp.z - m.position.z), m.rotation.z);
    const L = light.at ? _a.set(...light.at).sub(m.position).setY(light.at[1] - 1.4) : _a.set(...light.dir), n = L.length() || 1, a = m.rotation.y, sx = (L.x * Math.cos(a) - L.z * Math.sin(a)) / n, sy = L.y / n, front = (L.x * Math.sin(a) + L.z * Math.cos(a)) / n, l = Math.hypot(sx, sy) || 1, px = 0.055 / Math.max(0.3, m.scale.x);
    f.u.uL.value.set((sx / l) * px / f.w, (sy / l) * px / f.h); f.u.uRim.value.set(light.rim).multiplyScalar((light.k ?? 1) * (1.15 - 0.75 * Math.max(0, front))); f.u.uShade.value.set(light.shade); f.u.uFront.value = Math.max(0, -front) * (light.k ?? 1);
    f.twin.position.copy(m.position); f.twin.scale.copy(m.scale); f.twin.rotation.set(0, light.at ? Math.atan2(L.x, L.z) : Math.atan2(light.dir[0], light.dir[2]), m.rotation.z); } };
  // the light shaft of a lamp: a soft cone, brighter near the source
  const shaft = (g) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 1, 1, 40, 1, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color('#ffe6b0') }, o: { value: 0 } }, vertexShader: 'varying float k; varying vec3 n,e; void main(){ k=uv.y; vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); e=normalize(-p.xyz); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying float k; varying vec3 n,e; uniform vec3 c; uniform float o; void main(){ float r=abs(dot(normalize(n),normalize(e))); gl_FragColor=vec4(c*o*smoothstep(0.,.75,r)*(.22+.78*k*k),1.); }' })); g.add(m); return m; };

  // water that really mirrors the people, the truck and the lamps: a wobbly pool shape, ripples, stronger towards a low angle
  const pool = (x, z, rx, rz, seed = 1) => { const s = new THREE.Shape(), r = rng(seed), k = [r() * 6, r() * 6, r() * 6]; for (let i = 0; i <= 80; i++) { const a = i / 80 * 6.28318, w = 1 + 0.13 * Math.sin(a * 2 + k[0]) + 0.09 * Math.sin(a * 3 + k[1]) + 0.04 * Math.sin(a * 5 + k[2]); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rx * w, Math.sin(a) * rz * w); }
    const sh = { name: 'Pool', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, time: { value: 0 }, deep: { value: new THREE.Color('#1c3040') } }, vertexShader: 'uniform mat4 textureMatrix; varying vec4 u; varying vec3 w; void main(){ u=textureMatrix*vec4(position,1.); vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: 'uniform sampler2D tDiffuse; uniform float time; uniform vec3 deep,color; varying vec4 u; varying vec3 w; void main(){ vec2 r=vec2(sin(w.x*9.+w.z*5.+time*1.7)+.6*sin(w.x*19.-w.z*13.-time*2.3),sin(w.z*11.-w.x*4.+time*1.4)+.6*sin(w.z*21.+w.x*8.+time*2.)); vec2 p=u.xy/u.w+r*.0035; float f=clamp(normalize(cameraPosition-w).y,0.,1.); float k=.42+.55*pow(1.-f,2.); gl_FragColor=vec4(mix(deep*(.5+.5*color),min(texture2D(tDiffuse,p).rgb,vec3(4.)),k),1.); }' };
    const m = new Reflector(new THREE.ShapeGeometry(s), { textureWidth: W >> 1, textureHeight: Hh >> 1, shader: sh, clipBias: 0.002, multisample: 0 }); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.022, z); scene.add(m);
    const e = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshStandardMaterial({ color: '#7a5236', roughness: 0.35 })); e.rotation.x = m.rotation.x; e.scale.setScalar(1.09); e.position.set(x, 0.012, z); e.receiveShadow = true; scene.add(e); m.edge = e; pools.push(m); api.noReflect.push(m); return m; }, pools = [];

  const frame = (shot, t, fr, act) => {
    const c = orbitAt(shot.k, t); pools.forEach((p) => { p.material.uniforms.time.value = t; }); cy = c.yaw; cp.copy(c.pos); cp.y += Math.sin(t * 1.5) * 0.01 * Math.min(8, c.d) * 0.4; cam.position.copy(cp); cam.up.set(Math.sin(c.roll) * Math.cos(cy * RAD), Math.cos(c.roll), -Math.sin(c.roll) * Math.sin(cy * RAD)); cam.lookAt(c.look); cam.updateMatrixWorld();
    const m = typeof shot.m === 'function' ? shot.m(t) : shot.m; key.color.set(m.key); key.intensity = m.ki; hemi.color.set(m.fill); hemi.groundColor.set(m.ground ?? '#8a5a5c'); hemi.intensity = m.fi; U.top.value.set(m.top); U.bot.value.set(m.bot); U.sun.value.copy(V(m.sun ?? m.dir)).normalize(); U.sc.value.set(m.sc); U.star.value = m.star ?? 0;
    const ext = clamp(c.d * 1.4, 9, 24); key.target.position.copy(c.look).setY(0); key.position.copy(key.target.position).addScaledVector(V(m.dir).normalize(), 50); key.target.updateMatrixWorld(); Object.assign(key.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 5, far: 100 }); key.shadow.camera.updateProjectionMatrix();
    lamp.intensity = 0; spot.intensity = 0; act(t, { yaw: cy, m }); settle(m.lit ?? { dir: m.dir, rim: m.rim, shade: m.shade, k: m.rk });
    lamp.castShadow = lamp.intensity > 0 && shot.s !== 'globe'; spot.castShadow = spot.intensity > 0; sky.position.copy(cp); cc.position.set(...(shot.cc ?? [0, 1.6, 3])); reflect((shot.s ?? '') + m.id + (spot.intensity > 0 ? '+' : ''), [...cards.flatMap((f) => [f.mesh, f.twin]), ...api.noReflect]); scene.environmentIntensity = m.env ?? 1; post(scene, cam, { focus: Math.max(2, c.d), tint: new THREE.Color(m.tint), lift: new THREE.Color(...m.lift), frame: fr, glow: m.glow, cut: m.cut });
  };
  const puffT = gt, puff = (g, c = '#e8d6b8') => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, color: c, depthWrite: false, transparent: true, opacity: 0 })); g.add(m); return m; };
  const api = { puff, reflectList: envs,  noReflect: [], scene, add, box, cyl, flat, shiny, glow, card, put, hold, shaft, pool, lamp, spot, frame, V, lerp, rng };
  return api;
}
