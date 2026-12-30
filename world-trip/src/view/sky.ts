import * as THREE from "three";
import { DROP } from "./bend.ts";

/* A painted sky: warm haze over the horizon, drifting clouds with a lit side, and three rows of far mountains that fade into the air.
   It is one shader on one shape around the camera, so it costs one draw call and no memory. */
const VERT = "varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }";
const FRAG = `
uniform sampler2D grain; uniform float time,hz; uniform vec3 sun; varying vec3 d;
float n(vec2 p){ return texture2D(grain,p).r; }
float ridge(float a,float f,float s){ float x=a*f+s; return .55*abs(sin(x))+.28*abs(sin(x*2.13+1.7))+.13*abs(sin(x*4.7+.6))+.05*abs(sin(x*11.3)); }
void main(){
  vec3 v=normalize(d); float el=asin(clamp(v.y,-1.,1.))-hz, az=atan(v.x,-v.z), up=clamp(el/.95,0.,1.); vec3 S=normalize(sun); float glow=max(0.,dot(normalize(vec3(v.x,max(v.y-sin(hz),0.),v.z)),normalize(vec3(S.x,.32,S.z))));
  vec3 c=mix(vec3(.80,.925,.90),vec3(.53,.80,.93),smoothstep(0.,.20,up)); c=mix(c,vec3(.25,.56,.86),smoothstep(.12,.62,up)); c=mix(c,vec3(.12,.36,.70),smoothstep(.55,1.,up)); c=mix(c,vec3(1.,.90,.66),.62*pow(glow,2.5)*(1.-smoothstep(.1,.9,up))); c+=vec3(1.,.78,.44)*(.12*pow(glow,4.)+.4*pow(glow,30.));
  // clouds: soft heaps above the mountains, each with a lit side; thin strokes higher up
  float t=time*.0014; vec2 q=vec2(az*1.1+t,el*3.3); float wob=n(q*3.1)-.5, e2=n(q*8.3+.4)-.5, e3=n(q*21.+.2)-.5; vec2 w=q+vec2(wob,wob*.6)*.05; float f=n(w*.62+vec2(0.,.13))*.60+n(w*1.9+.31)*.28+(e2*.12+e3*.055)+.06, band=smoothstep(.10,.23,el)*(1.-smoothstep(.46,.86,el));
  float dens=f+(band-1.)*.42, k=smoothstep(.49,.78,dens), core=smoothstep(.56,.74,dens); vec2 u=w+vec2(-.016,.045); float over=n(u*.62+vec2(0.,.13))*.60+n(u*1.9+.31)*.28+(e2*.12+e3*.055)+.06, lit=smoothstep(-.03,.05,f-over+e2*.05);
  vec3 cl=mix(mix(vec3(.74,.86,.95),vec3(.86,.90,.95),e2+.5),vec3(1.,.95,.82),lit); c=mix(c,cl,k*(.45+.55*core)*.85);
  float brush=smoothstep(.50,.80,n(vec2(az*.22+t*.6+wob*.02,el*3.4+wob*.06))+e3*.18)*smoothstep(.26,.5,el); c=mix(c,vec3(1.,.995,.97),brush*.42);
  // mountains, the farthest first
  float rough=(n(vec2(az*1.7,.3))-.5)*.022+(n(vec2(az*6.,.7))-.5)*.008, h3=.070+.120*ridge(az,2.1,.4)+rough, h2=.038+.088*ridge(az,3.1,2.2)+rough, h1=.010+.050*ridge(az,4.3,4.1)+rough*.7;
  vec3 far=vec3(.66,.83,.90),mid=vec3(.50,.72,.80),low=vec3(.42,.66,.64); float snow=smoothstep(.60,.75,el/h3+.5*e2);
  c=mix(c,mix(far,vec3(.93,.97,.98),snow*step(.115,h3)),smoothstep(.0018,-.0018,el-h3)*.92); c=mix(c,mix(mid,vec3(.74,.88,.90),smoothstep(.05,0.,el)),smoothstep(.0018,-.0018,el-h2)); c=mix(c,mix(low,vec3(.76,.90,.88),smoothstep(.035,-.01,el)),smoothstep(.0015,-.0015,el-h1));
  c=mix(c,vec3(.80,.93,.92),smoothstep(.012,-.05,el)*.75);
  gl_FragColor=vec4(pow(max(c,0.),vec3(2.2))*1.35,1.); // the lens works with linear light
}`;
export class Sky {
  mesh: THREE.Mesh; private u: Record<string, THREE.IUniform>;
  constructor(grain: THREE.Texture, sun: THREE.Vector3) {
    this.u = { grain: { value: grain }, time: { value: 0 }, hz: { value: -0.25 }, sun: { value: sun.clone().normalize() } };
    this.mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, depthWrite: false, depthTest: false, toneMapped: false, fog: false })); this.mesh.frustumCulled = false; this.mesh.renderOrder = -1000;
  }
  /** The world rolls away, so its edge lies below the eye. The sky starts exactly there. */
  update(dt: number, pitch: number) { this.u.time.value += dt; const s = Math.sin(pitch), c = Math.cos(pitch), f = 1 / Math.max(0.12, s); let top = -9; for (let v = f; v < f * 9; v *= 1.08) top = Math.max(top, -(1 + (DROP * (v - f) ** 2) / f) / ((v - s) / c)); this.u.hz.value = Math.atan(top); }
}
