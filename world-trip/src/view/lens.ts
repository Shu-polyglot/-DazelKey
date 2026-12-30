import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

/* The lens between the world and the screen. The scene is drawn once into a picture with depth; everything after that works on small copies of it:
   1/4 size: bright parts and open sky -> two soft blurs (used for bloom and for what is out of focus) -> light shafts away from the sun -> one last full-size pass with
   focus, mist, film curve, teal shadows, amber lights, vignette and grain. */
export interface Look { exposure: number; /** where the sun stands on the screen, 0..1, may lie outside */ sun: [number, number]; shafts: number; bloom: number; /** distance that is sharp, and how fast it gets soft in front and behind */ focus: number; near: number; far: number; vignette: number; mist: number; /** light that gathers far away, where the road goes */ well?: number; bars?: number; contrast?: number }
const V = "varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }";
const pass = (frag: string, uniforms: Record<string, unknown>) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: "varying vec2 u;\n" + frag, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])), depthTest: false, depthWrite: false, toneMapped: false });

export class Lens {
  private r: THREE.WebGLRenderer; private main: THREE.WebGLRenderTarget; private a: THREE.WebGLRenderTarget; private b: THREE.WebGLRenderTarget; private s: THREE.WebGLRenderTarget; private quad = new FullScreenQuad(); private lite: boolean; private t = 0;
  /** 0 = everything, 1 = no shafts and a smaller blur, 2 = only the last pass with its colours */
  level = 0;
  private down = pass(`uniform sampler2D c,d; uniform vec2 px; void main(){ vec3 k=min(vec3(6.),(texture2D(c,u+px*vec2(-1.,-1.)).rgb+texture2D(c,u+px*vec2(1.,-1.)).rgb+texture2D(c,u+px*vec2(-1.,1.)).rgb+texture2D(c,u+px*vec2(1.,1.)).rgb)*.25); float l=dot(k,vec3(.3,.6,.1)), z=texture2D(d,u).r; gl_FragColor=vec4(k,smoothstep(.45,1.3,l)*smoothstep(.985,.9995,z)); }`, { c: null, d: null, px: new THREE.Vector2() });
  private blur = pass(`uniform sampler2D c; uniform vec2 px; void main(){ vec4 k=texture2D(c,u)*.227; k+=(texture2D(c,u+px*1.385)+texture2D(c,u-px*1.385))*.316; k+=(texture2D(c,u+px*3.231)+texture2D(c,u-px*3.231))*.0705; gl_FragColor=k; }`, { c: null, px: new THREE.Vector2() });
  private rays = pass(`uniform sampler2D c; uniform vec2 sun; uniform float t; void main(){ vec2 s=(sun-u)/22.*.92, p=u; float a=0.,w=1.; for(int i=0;i<22;i++){ p+=s; vec2 q=clamp(p,0.,1.); a+=texture2D(c,q).a*w; w*=.95; } vec2 v=u-sun; float g=atan(v.x,-v.y), beam=.30+.95*pow(.5+.5*sin(g*23.+t*.05)*sin(g*9.-t*.035+1.),2.2); gl_FragColor=vec4(vec3(a/14.*beam),1.); }`, { c: null, sun: new THREE.Vector2(), t: 0 });
  private last = pass(`uniform sampler2D c,b,s,d; uniform vec2 res; uniform float t,n,f,focus,nearK,farK,exposure,shafts,bloom,vig,mist,bars,con,well; uniform vec2 sun;
    float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    vec3 film(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    void main(){
      float wild=step(.001,well), z=texture2D(d,u).r, w=n*f/(f-z*(f-n)); vec4 soft=texture2D(b,u); vec3 k=texture2D(c,u).rgb; vec2 o=vec2(2.5)/res; float zn=min(min(texture2D(d,u+o).r,texture2D(d,u-o).r),min(texture2D(d,u+vec2(o.x,-o.y)).r,texture2D(d,u+vec2(-o.x,o.y)).r)), wn=min(w,n*f/(f-zn*(f-n))); float blur=max(smoothstep(focus*mix(.76,.60,wild),focus*mix(.60,.34,wild),wn)*nearK,smoothstep(focus*1.7,focus*5.5,w)*farK);
      k=mix(k,soft.rgb,clamp(blur,0.,1.)); k+=max(soft.rgb-.62,0.)*bloom; float ray=texture2D(s,u).r*shafts; k+=vec3(1.,.80,.50)*ray; k=mix(k,mix(vec3(.52,.68,.60),vec3(.20,.34,.30),wild),mist*smoothstep(focus*1.2,focus*7.,w)*.5);
      { vec2 g=(u-vec2(.5+(sun.x-.5)*.22,.60))*vec2(res.x/res.y,1.)*vec2(1.,1.25); float r2=dot(g,g); k+=vec3(1.,.84,.48)*well*(exp(-r2*9.)*.75+exp(-r2*2.6)*.35)*smoothstep(focus*1.25,focus*4.6,w); }
      k=film(k*exposure); float l=dot(k,vec3(.2126,.7152,.0722)); k=mix(vec3(l),k,1.10); k=mix(k*vec3(.70,1.02,.98)+vec3(.004,.020,.020),k*vec3(1.07,1.01,.88),smoothstep(.06,.62,l)); k=mix(k,k*k*(3.-2.*k),con);
      vec2 q=(u-.5)*vec2(1.05,1.); float e=smoothstep(.36,.80,length(q)); k=mix(k,k*vec3(.10,.22,.21),e*vig); k*=step(bars,u.y)*step(u.y,1.-bars);
      k=pow(max(k,0.),vec3(1./2.2)); k+=(h(gl_FragCoord.xy+floor(t*12.)*7.13)-.5)*.034; gl_FragColor=vec4(k,1.); }`, { c: null, b: null, s: null, d: null, res: new THREE.Vector2(), t: 0, n: 0.1, f: 100, focus: 5, nearK: 1, farK: 1, exposure: 1, shafts: 1, bloom: 1, vig: 1, mist: 0, bars: 0, con: 0.22, well: 0, sun: new THREE.Vector2() });
  constructor(r: THREE.WebGLRenderer, lite: boolean) {
    this.r = r; this.lite = lite; const T = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o }); this.main = T({ samples: lite ? 2 : 4, depthBuffer: true, depthTexture: new THREE.DepthTexture(4, 4) }); this.a = T(); this.b = T(); this.s = T(); void this.lite;
  }
  private draw(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(to); this.quad.render(this.r); }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, k: Look, dt: number) {
    const r = this.r, size = r.getDrawingBufferSize(new THREE.Vector2()), W = Math.max(4, size.x), H = Math.max(4, size.y); this.t += dt; if (this.main.width !== W || this.main.height !== H) { this.main.setSize(W, H); for (const x of [this.a, this.b, this.s]) x.setSize(W >> 2, H >> 2); }
    r.setRenderTarget(this.main); r.clear(); r.render(scene, cam); const auto = r.shadowMap.needsUpdate, d = this.main.depthTexture, U = (m: THREE.ShaderMaterial, o: Record<string, unknown>) => { for (const [n, v] of Object.entries(o)) { const x = m.uniforms[n]; if (x.value instanceof THREE.Vector2 && Array.isArray(v)) x.value.set(v[0], v[1]); else x.value = v; } }; void auto; const px = 4 / W, py = 4 / H;
    if (this.level < 2) { U(this.down, { c: this.main.texture, d, px: [1 / W, 1 / H] }); this.draw(this.down, this.a); for (const s of this.level ? [1] : [1, 2.1]) { U(this.blur, { c: this.a.texture, px: [px * s, 0] }); this.draw(this.blur, this.b); U(this.blur, { c: this.b.texture, px: [0, py * s] }); this.draw(this.blur, this.a); } }
    const rays = !this.level && k.shafts > 0; if (rays) { U(this.rays, { c: this.a.texture, sun: k.sun, t: this.t }); this.draw(this.rays, this.s); }
    U(this.last, { c: this.main.texture, b: this.a.texture, s: this.s.texture, d, res: [W, H], t: this.t, n: cam.near, f: cam.far, focus: k.focus, nearK: this.level > 1 ? 0 : k.near, farK: this.level > 1 ? 0 : k.far, exposure: k.exposure, shafts: rays ? k.shafts : 0, bloom: this.level > 1 ? 0 : k.bloom, vig: k.vignette, mist: k.mist, bars: k.bars ?? 0, con: k.contrast ?? 0.22, well: k.well ?? 0, sun: k.sun }); this.draw(this.last, null);
  }
}
