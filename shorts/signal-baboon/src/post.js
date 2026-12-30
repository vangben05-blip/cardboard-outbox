// Ink and blur are separate passes on purpose: sharing one pass wipes the lines out.
import * as THREE from 'three';
const vs = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
export function makePost(renderer, W, H) {
  const rt = (depth) => {
    const t = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
    if (depth) { t.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); t.depthTexture.format = THREE.DepthFormat; }
    return t;
  };
  const A = rt(true), B = rt(false);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false;
  const scene = new THREE.Scene().add(quad), cam = new THREE.Camera();
  const common = { tD: { value: A.depthTexture }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, nf: { value: new THREE.Vector2() } };
  // raw depth is linear in 1/z, so its laplacian is zero on every flat surface
  const iz = 'float iz(vec2 p){ float d=texture2D(tD,p).r; return 1./nf.x - d*(1./nf.x-1./nf.y); }';
  const ink = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...common, tC: { value: A.texture }, k: { value: W / 1080 } }, vertexShader: vs, fragmentShader: `
    varying vec2 v; uniform sampler2D tC,tD; uniform vec2 px,nf; uniform float k; ${iz}
    void main(){ float c=iz(v); vec2 o=px*k*1.7;
      float a=iz(v+vec2(o.x,0.)),b=iz(v-vec2(o.x,0.)),d=iz(v+vec2(0.,o.y)),e=iz(v-vec2(0.,o.y));
      float l=max(abs(a+b-2.*c),abs(d+e-2.*c))/max(c,.0001);
      float near=smoothstep(.012,.05,c);
      float t=smoothstep(.006,.02,l)*mix(.25,1.,near);
      float al=min(texture2D(tC,v).a,min(min(texture2D(tC,v+vec2(o.x,0.)).a,texture2D(tC,v-vec2(o.x,0.)).a),min(texture2D(tC,v+vec2(0.,o.y)).a,texture2D(tC,v-vec2(0.,o.y)).a))); t*=smoothstep(.3,.6,al);   // realistic objects get no outline
      gl_FragColor=vec4(mix(texture2D(tC,v).rgb,vec3(.010,.005,.022),t*.92),1.); }` });
  const taps = Array.from({ length: 18 }, (_, i) => { const r = Math.sqrt((i + 0.6) / 18), a = i * 2.39996; return `vec2(${(r * Math.cos(a)).toFixed(4)},${(r * Math.sin(a)).toFixed(4)})`; });
  const fin = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...common, tC: { value: B.texture }, focus: { value: 8 }, K: { value: 95 * W / 1080 }, maxC: { value: 13 * W / 1080 }, tint: { value: new THREE.Color(1, 1, 1) }, sh: { value: new THREE.Color() }, seed: { value: 0 } }, vertexShader: vs, fragmentShader: `
    varying vec2 v; uniform sampler2D tC,tD; uniform vec2 px,nf; uniform float focus,K,maxC,seed; uniform vec3 tint,sh; ${iz}
    float coc(vec2 p){ return clamp(abs(iz(p)-1./focus)*K-.9*(K/95.),0.,maxC); }
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      float c0=coc(v); vec3 s=texture2D(tC,v).rgb; float w=1.;
      vec2 T[18]; ${taps.map((t, i) => `T[${i}]=${t};`).join('')}
      float R=max(c0,.75);
      for(int i=0;i<18;i++){ vec2 q=v+T[i]*R*px; float g=max(coc(q),.75); float ww=g>=length(T[i])*R*.8?1.:.05; s+=texture2D(tC,q).rgb*ww; w+=ww; }
      vec3 c=s/w; c*=tint;
      float l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l),c,.94),0.);
      c=mix(c,1.-exp(-(c-.75)*4.)*.25,step(.75,c)); c=clamp(pow(c,vec3(1./2.35)),0.,1.); c=mix(c,c*c*(3.-2.*c),.42);
      l=dot(c,vec3(.3,.6,.1)); c+=sh*(1.-smoothstep(0.,.5,l));
      vec2 u=v-.5; c*=1.-dot(u,u)*.42; c+=(h(v*vec2(1080.,1920.)+seed)-.5)*.022;
      gl_FragColor=vec4(c,1.); }` });
  return (world, camera, look) => {
    common.nf.value.set(camera.near, camera.far);
    ink.uniforms.nf.value = fin.uniforms.nf.value = common.nf.value;
    fin.uniforms.focus.value = look.focus; fin.uniforms.K.value = 95 * W / 1080 * (look.blur ?? 1); fin.uniforms.tint.value.copy(look.tint); fin.uniforms.sh.value.copy(look.lift); fin.uniforms.seed.value = look.frame % 97;
    renderer.setRenderTarget(A); renderer.render(world, camera);
    quad.material = ink; renderer.setRenderTarget(B); renderer.render(scene, cam);
    quad.material = fin; renderer.setRenderTarget(null); renderer.render(scene, cam);
  };
}
