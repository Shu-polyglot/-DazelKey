import * as THREE from "three";
import { SUNNY } from "./paint.ts";
import cloudsUrl from "../art/clouds.webp";
/* The sky behind the globe: a fall of deep teal with the lines of a sea chart and three rows of clouds (photographed from Blender models) that move against each other when the camera travels. It covers the screen, so it looks the same from every side. */
const T = new THREE.Texture(); export const loadClouds = () => new Promise<void>((ok) => { const i = new Image(); i.onload = i.onerror = () => { if (i.width) { T.image = i; T.needsUpdate = true; } ok(); }; i.src = cloudsUrl; });
export function skyDome() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, toneMapped: false, fog: false, uniforms: { sunny: SUNNY, clouds: { value: T }, shift: { value: new THREE.Vector2() }, time: { value: 0 }, aspect: { value: 1 } }, vertexShader: "varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,1.,1.);}", fragmentShader: `
    uniform sampler2D clouds;uniform vec2 shift;uniform float time,aspect,sunny;varying vec2 p;float h(float n){return fract(sin(n*91.7)*4375.5);}
    vec4 row(float y,float w,float skip,float far,float drift,float seed){float k=min(1.,.55+aspect*.45);w*=k;float x=(p.x-.5)*aspect/w+shift.x*far+time*drift+seed*3.7,id=floor(x);if(h(id+seed)<skip)return vec4(0.);vec2 q=vec2(fract(x),(p.y-y-shift.y*far*.3-(h(id*1.7+seed)-.5)*.13)/(w*.5)+.5);float z=.72+.28*h(id*2.3+seed);q=(q-.5)/z+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return vec4(0.);if(h(id*3.1+seed)>.5)q.x=1.-q.x;float n=floor(h(id*5.3+seed)*3.99);return textureLod(clouds,vec2((q.x+mod(n,2.))*.5,(q.y+1.-floor(n*.5))*.5),0.);}
    void main(){vec3 c=mix(vec3(.80,.77,.58),vec3(.24,.50,.50),smoothstep(.0,.55,p.y));c=mix(c,vec3(.055,.25,.29),smoothstep(.42,1.02,p.y));
      vec3 b=mix(vec3(.80,.94,.93),vec3(.42,.77,.93),smoothstep(.0,.5,p.y));b=mix(b,vec3(.13,.52,.82),smoothstep(.4,1.05,p.y));c=mix(c,b,sunny);
      // the sheet of a sea chart: lines of bearing from two wind roses
      vec2 g=vec2((p.x-.5)*aspect,p.y);float q=0.;for(int i=0;i<2;i++){vec2 o=i==0?vec2(-.42*aspect,.98):vec2(.46*aspect,.70);vec2 d=g-o;float a=atan(d.y,d.x)*5.0929582,r=length(d);q+=1.-smoothstep(.0,.0016,abs(fract(a+.5)-.5)*r/5.09);}c+=vec3(.95,.83,.52)*min(q,1.)*mix(.13,.05,sunny);
      vec4 a=row(.30,.34,.25,1.3,.004,1.);c=mix(c,mix(a.rgb,mix(vec3(.52,.66,.62),vec3(.72,.90,.97),sunny),.62),a.a*.7);a=row(.56,.52,.3,2.6,.006,2.);c=mix(c,mix(a.rgb*vec3(1.,.95,.84),mix(vec3(.60,.70,.64),vec3(.84,.95,1.),sunny),.35),a.a*.85);a=row(.83,.8,.34,4.6,.009,3.);c=mix(c,a.rgb*vec3(1.,.96,.86),a.a*.92);gl_FragColor=vec4(c,1.);}` })); m.renderOrder = -10; m.frustumCulled = false; return m;
}
