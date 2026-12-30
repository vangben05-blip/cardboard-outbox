// Ink and blur are separate passes on purpose: sharing one pass wipes the lines out.
import * as THREE from 'three';
const vs = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
export function makePost(renderer, W, H) {
  const rt = (depth) => {
    const t = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
    if (depth) { t.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); t.depthTexture.format = THREE.DepthFormat; }
    return t;
  };
  const A = rt(true), B = rt(false), hw = W >> 2, hh = H >> 2, C1 = new THREE.WebGLRenderTarget(hw, hh, { type: THREE.HalfFloatType }), C2 = C1.clone();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false;
  const scene = new THREE.Scene().add(quad), cam = new THREE.Camera();
  const common = { tD: { value: A.depthTexture }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, nf: { value: new THREE.Vector2() } };
  // raw depth is linear in 1/z, so its laplacian is zero on every flat surface
  const iz = 'float iz(vec2 p){ float d=texture2D(tD,p).r; return 1./nf.x - d*(1./nf.x-1./nf.y); }';
  const ink = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...common, tC: { value: A.texture }, k: { value: W / 1080 }, ink: { value: 0.5 }, aspect: { value: W / H } }, vertexShader: vs, fragmentShader: `
    varying vec2 v; uniform sampler2D tC,tD; uniform vec2 px,nf; uniform float k,ink,aspect; ${iz}
    float rnd(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){ float c=iz(v); vec2 o=px*k*1.7;
      float a=iz(v+vec2(o.x,0.)),b=iz(v-vec2(o.x,0.)),d=iz(v+vec2(0.,o.y)),e=iz(v-vec2(0.,o.y));
      float l=max(abs(a+b-2.*c),abs(d+e-2.*c))/max(c,.0001);
      float near=smoothstep(.012,.05,c);
      float t=smoothstep(.006,.02,l)*mix(.25,1.,near);
      float occ=0.,ja=rnd(gl_FragCoord.xy)*.7854,jr=.75+.5*rnd(gl_FragCoord.yx+3.);
      for(int i=0;i<12;i++){ float an=ja+float(i)*.7854*.5+float(i/4)*.4, R=(i<4?.10:i<8?.26:.55)*jr*c*1.3; R=min(R,.12); vec2 s=vec2(cos(an),sin(an)*aspect)*R; float q=(iz(v+s)+iz(v-s)-2.*c)/max(c,.0001); occ+=smoothstep(.004,.07,q)*(1.-smoothstep(.22,.6,q)); }
      vec3 base=texture2D(tC,v).rgb*mix(vec3(1.),vec3(.20,.15,.28),clamp(occ/12.*1.5,0.,.85)*smoothstep(.018,.05,c));
      gl_FragColor=vec4(mix(base,vec3(.010,.005,.022),t*ink),1.); }` });
  // glow: keep only what is brighter than paper white, blur it at quarter size, add it back in the last pass
  const blur = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, d: { value: new THREE.Vector2() }, cut: { value: 0 } }, vertexShader: vs, fragmentShader: `
    varying vec2 v; uniform sampler2D t; uniform vec2 d; uniform float cut;
    void main(){ vec3 s=vec3(0.); float w=0.; for(int i=-10;i<=10;i++){ float k=exp(-float(i*i)/38.); vec3 c=min(texture2D(t,v+d*float(i)).rgb,vec3(6.)); if(cut>0.) c*=smoothstep(cut,cut*2.2,max(c.r,max(c.g,c.b))); s+=c*k; w+=k; } gl_FragColor=vec4(s/w,1.); }` });
  const taps = Array.from({ length: 18 }, (_, i) => { const r = Math.sqrt((i + 0.6) / 18), a = i * 2.39996; return `vec2(${(r * Math.cos(a)).toFixed(4)},${(r * Math.sin(a)).toFixed(4)})`; });
  const fin = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...common, tC: { value: B.texture }, focus: { value: 8 }, K: { value: 95 * W / 1080 }, maxC: { value: 13 * W / 1080 }, tint: { value: new THREE.Color(1, 1, 1) }, sh: { value: new THREE.Color() }, seed: { value: 0 }, tG: { value: C1.texture }, glow: { value: 0.5 } }, vertexShader: vs, fragmentShader: `
    varying vec2 v; uniform sampler2D tC,tD; uniform vec2 px,nf; uniform float focus,K,maxC,seed; uniform vec3 tint,sh; uniform sampler2D tG; uniform float glow; ${iz}
    float coc(vec2 p){ return clamp(abs(iz(p)-1./focus)*K-.9*(K/95.),0.,maxC); }
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      float c0=coc(v); vec3 s=texture2D(tC,v).rgb; float w=1.;
      vec2 T[18]; ${taps.map((t, i) => `T[${i}]=${t};`).join('')}
      float R=max(c0,.75);
      for(int i=0;i<18;i++){ vec2 q=v+T[i]*R*px; float g=max(coc(q),.75); float ww=g>=length(T[i])*R*.8?1.:.05; s+=texture2D(tC,q).rgb*ww; w+=ww; }
      vec3 c=s/w; c+=texture2D(tG,v).rgb*glow; c*=tint;
      float l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l),c,1.08),0.);
      c=mix(c,1.-exp(-(c-.75)*4.)*.25,step(.75,c)); c=clamp(pow(c,vec3(1./2.35)),0.,1.); c=mix(c,c*c*(3.-2.*c),.42);
      l=dot(c,vec3(.3,.6,.1)); c+=sh*(1.-smoothstep(0.,.5,l));
      vec2 u=v-.5; c*=1.-dot(u,u)*.46; c+=(h(v*vec2(1080.,1920.)+seed)-.5)*.022;
      gl_FragColor=vec4(c,1.); }` });
  return (world, camera, look) => {
    common.nf.value.set(camera.near, camera.far);
    ink.uniforms.nf.value = fin.uniforms.nf.value = common.nf.value;
    fin.uniforms.focus.value = look.focus; fin.uniforms.K.value = 95 * W / 1080 * (look.blur ?? 1); fin.uniforms.tint.value.copy(look.tint); fin.uniforms.sh.value.copy(look.lift); fin.uniforms.seed.value = look.frame % 97;
    renderer.setRenderTarget(A); renderer.render(world, camera);
    quad.material = ink; renderer.setRenderTarget(B); renderer.render(scene, cam);
    fin.uniforms.glow.value = look.glow ?? 0.5; quad.material = blur;
    for (const [src, dst, x, y, cut] of [[B, C2, 1.1 / hw, 0, look.cut ?? 1.1], [C2, C1, 0, 1.1 / hh, 0], [C1, C2, 3 / hw, 0, 0], [C2, C1, 0, 3 / hh, 0]]) { blur.uniforms.t.value = src.texture; blur.uniforms.d.value.set(x, y); blur.uniforms.cut.value = cut; renderer.setRenderTarget(dst); renderer.render(scene, cam); }
    quad.material = fin; renderer.setRenderTarget(null); renderer.render(scene, cam);
  };
}
