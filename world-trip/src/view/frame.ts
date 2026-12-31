import * as THREE from "three";
import { R } from "./globe.ts";
import { geo } from "./models.ts";
import { painted } from "./paint.ts";
import type { Stage } from "./stage.ts";

/* The brass instrument that holds the globe: a meridian ring with engraved degrees, and a turned stand. Both are Blender models (art/models.py). */
/** A quarter of the scale, 0 to 90 degrees: engraved lines and figures */
function scale() {
  const c = document.createElement("canvas"); c.width = 2048; c.height = 96; const g = c.getContext("2d")!, W = 2048 / 90; g.fillStyle = "#fff"; g.fillRect(0, 0, 2048, 96); g.fillStyle = "#3a2408"; g.fillRect(0, 88, 2048, 3); g.fillRect(0, 6, 2048, 2);
  for (let i = 0; i < 90; i++) { const x = i * W, L = i % 10 ? (i % 5 ? 14 : 26) : 40; g.fillRect(x - (i % 10 ? 1.2 : 2.2), 88 - L, i % 10 ? 2.4 : 4.4, L); if (i % 10 === 5) continue; if (i % 10 === 0 && i) { g.font = "600 36px Georgia,'Times New Roman',serif"; g.textAlign = "center"; g.fillText(String(i), x, 40); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
/** Polished brass and dark wood */
export function brass(env: THREE.Texture | null, engraved = false) {
  const m = painted(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, envMap: env, envMapIntensity: 1.5 }), 0.8), base = m.onBeforeCompile, marks = engraved ? scale() : null;
  if (marks) { m.onBeforeCompile = (s, r) => { base.call(m, s, r); s.uniforms.marks = { value: marks }; s.fragmentShader = s.fragmentShader.replace("uniform sampler2D surface;", "uniform sampler2D surface,marks;").replace("#include <roughnessmap_fragment>", "{float rr=length(pp.xy),a=-atan(pp.y,pp.x)/6.2831853*4.;vec2 q=vec2(a,(rr-1.006)/.063);if(q.y>0.&&q.y<1.&&abs(pn.z)>.6){vec2 gx=vec2(dFdx(pp.x*pp.y),dFdy(pp.x*pp.y));float e=textureGrad(marks,q,vec2(length(dFdx(pp.xy))*.64,0.),vec2(0.,length(dFdy(pp.xy))/.063)).r;if(pn.z<0.)e=1.;diffuseColor.rgb*=mix(.14,1.,e);}}{float an=atan(pp.y,pp.x),v=cameraPosition.x*.02+cameraPosition.z*.02;diffuseColor.rgb*=vec3(.93,.88,.80)*(.50+.85*pow(abs(cos(an*1.5-.9+v)),5.)+.38*pow(abs(cos(an*3.5+.6-v)),7.));}\n#include <roughnessmap_fragment>"); }; m.customProgramCacheKey = () => "engraved"; }
  return m;
}
/** The frame keeps its place before the camera, so the globe seems to turn inside it. Close to the ground it is seen as an arch behind the horizon. */
export class Frame {
  group = new THREE.Group(); private x = new THREE.Vector3(); private y = new THREE.Vector3(); private z = new THREE.Vector3(); private m = new THREE.Matrix4(); private q = new THREE.Quaternion();
  constructor(env: THREE.Texture | null) { const ring = new THREE.Mesh(geo("x_ring"), brass(env, true)), foot = new THREE.Mesh(geo("x_stand"), brass(env)); ring.frustumCulled = foot.frustumCulled = false; this.group.add(ring, foot); }
  update(st: Stage) {
    const c = st.camera.position, D = c.length(), far = Math.min(1, Math.max(0, (D - 26) / 14)); this.z.copy(c).normalize(); this.x.setFromMatrixColumn(st.camera.matrixWorld, 0); this.x.addScaledVector(this.z, -this.x.dot(this.z)).normalize(); this.y.crossVectors(this.z, this.x);
    this.group.quaternion.setFromRotationMatrix(this.m.makeBasis(this.x, this.y, this.z)).multiply(this.q.setFromEuler(new THREE.Euler(0, 0.3 * far, 0)));
    this.group.position.copy(this.z).multiplyScalar((R * R) / D); this.group.scale.setScalar(R * Math.sqrt(1 - (R / D) ** 2) * (1.035 + 0.05 * far)); this.group.children[1].visible = far > 0.3;
  }
}
