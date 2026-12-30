// Realistic surfaces made in code: each gives a colour map, a height map (bumps) and a roughness map that tile without a seam.
import * as THREE from 'three';
// bumps: no divide-by-zero (one bad pixel would spread through every reflection), and they fade far away so nothing shimmers
THREE.ShaderChunk.bumpmap_pars_fragment = THREE.ShaderChunk.bumpmap_pars_fragment.replace('normalize( dFdx( surf_pos.xyz ) )', 'dFdx( surf_pos.xyz ) / max( length( dFdx( surf_pos.xyz ) ), 1e-7 )').replace('normalize( dFdy( surf_pos.xyz ) )', 'dFdy( surf_pos.xyz ) / max( length( dFdy( surf_pos.xyz ) ), 1e-7 )').replace('return normalize( abs( fDet ) * surf_norm - vGrad );', 'vGrad *= 1. - smoothstep( 9., 30., length( surf_pos ) ); vec3 o = abs( fDet ) * surf_norm - vGrad; float l = length( o ); return l > 1e-4 ? o / l : surf_norm;');
THREE.ShaderChunk.opaque_fragment = 'if ( ! ( outgoingLight.r + outgoingLight.g + outgoingLight.b < 1e4 ) ) outgoingLight = diffuseColor.rgb * .3;\n' + THREE.ShaderChunk.opaque_fragment;
const N = 512, fr = (x) => x - Math.floor(x), h2 = (x, y, s) => fr(Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453);
const vn = (x, y, px, py, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), m = (a, p) => ((a % p) + p) % p, a = h2(m(i, px), m(j, py), s), b = h2(m(i + 1, px), m(j, py), s), c = h2(m(i, px), m(j + 1, py), s), d = h2(m(i + 1, px), m(j + 1, py), s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
export const fbm = (x, y, px, py, o = 4, s = 1) => { let v = 0, a = 0.5, t = 0; for (let k = 0; k < o; k++) { v += a * vn(x * px, y * py, px, py, s + k); t += a; a *= 0.5; px *= 2; py *= 2; } return v / t; };
const mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hex = (c) => { const k = new THREE.Color(c).convertLinearToSRGB(); return [k.r, k.g, k.b]; };
// f(u, v) returns [colour 0..1 along the ramp, height 0..1, roughness 0..1, optional darkening]
function bake(ramp, f, rep) {
  const cv = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = c.height = N; return c; }), cx = cv.map((c) => c.getContext('2d')), im = cx.map((g) => g.createImageData(N, N)), R = ramp.map(hex);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const [c, h, r, d = 1] = f(x / N, y / N), p = (y * N + x) * 4, t = Math.min(0.9999, Math.max(0, c)) * (R.length - 1), i = Math.floor(t), k = t - i;
    for (let q = 0; q < 3; q++) { im[0].data[p + q] = mix(R[i][q], R[i + 1][q], k) * d * 255; im[1].data[p + q] = h * 255; im[2].data[p + q] = r * 255; } im[0].data[p + 3] = im[1].data[p + 3] = im[2].data[p + 3] = 255; }
  return cx.map((g, i) => { g.putImageData(im[i], 0, 0); const t = new THREE.CanvasTexture(cv[i]); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(...rep); if (!i) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
}
const KIND = {
  sand: (u, v) => { const w = fbm(u, v, 4, 4, 3, 5), rip = 0.5 + 0.5 * Math.sin((v * 22 + w * 3.4) * 6.2832), g = h2(u * 512, v * 512, 2), l = fbm(u, v, 5, 5, 4, 1); return [l * 0.72 + rip * 0.16 + g * 0.12, rip * 0.55 + l * 0.3 + g * 0.15, 0.94]; },
  cloth: (u, v) => { const a = Math.sin(u * 128 * 6.2832), b = Math.sin(v * 128 * 6.2832), l = fbm(u, v, 4, 4, 5, 9), fold = fbm(u, v, 6, 2, 3, 12); return [l * 0.75 + fold * 0.25, fold * 0.75 + (a * b) * 0.08 + 0.12, 0.92, 0.94 + a * b * 0.05]; },
  paint: (u, v) => { const l = fbm(u, v, 5, 5, 5, 3), dust = sm(0.5, 0.78, fbm(u, v, 3, 3, 5, 21)), sc = sm(0.985, 1, h2(Math.floor(u * 90), Math.floor(v * 512), 8)) * sm(0.55, 0.7, vn(u * 9, v * 40, 9, 40, 3)); return [l * 0.55 + dust * 0.45, 0.5 + l * 0.05 - sc * 0.25, 0.26 + dust * 0.4 + sc * 0.3]; },
  wood: (u, v) => { const n = fbm(u, v, 2, 14, 4, 6), g = 0.5 + 0.5 * Math.sin((v * 34 + n * 7) * 6.2832), f = fbm(u, v, 6, 160, 2, 4); return [n * 0.5 + g * 0.22 + f * 0.28, g * 0.35 + f * 0.65, 0.72 + f * 0.15]; },
  rock: (u, v) => { const l = fbm(u, v, 5, 5, 6, 7), c = Math.abs(fbm(u, v, 7, 7, 4, 17) - 0.5) * 2; return [l * 0.8 + c * 0.2, l * 0.6 + sm(0, 0.14, c) * 0.4, 0.93]; },
  rust: (u, v) => { const l = fbm(u, v, 5, 5, 5, 31), r = sm(0.56, 0.68, l); return [r * 0.7 + l * 0.3, 0.55 - r * 0.2 + fbm(u, v, 40, 40, 2, 3) * 0.2 * r, 0.3 + r * 0.55]; },
  leaf: (u, v) => { const l = fbm(u, v, 6, 30, 3, 5); return [l, l, 0.55]; },
};
export const surface = (kind, ramp, { rep, bump = 1, rough = 1, metal = 0, coat = 0, ...o } = {}) => { const [map, bumpMap, roughnessMap] = bake(ramp, KIND[kind], rep); const M = coat ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial; return new M({ map, bumpMap, bumpScale: bump, roughnessMap, roughness: rough, metalness: metal, ...(coat ? { clearcoat: coat, clearcoatRoughness: 0.12 } : {}), ...o }); };
export const plain = (color, roughness = 0.5, metalness = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o });
