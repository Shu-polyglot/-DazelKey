import * as THREE from "three";
import { BOARD, vec } from "../core/board.ts";

/* The globe: a ball with the radius R. Everything stands on it upright, so "up" is different everywhere. */
export const R = 15;
const V = (n: [number, number, number]) => new THREE.Vector3(...n);
/** the direction from the middle of the globe, and a point h above the ground */
export const dirOf = (lon: number, lat: number) => V(vec(lon, lat));
export const on = (lon: number, lat: number, h = 0) => dirOf(lon, lat).multiplyScalar(R + h);
export const NORTH = new THREE.Vector3(0, 1, 0);
/** Takes the part of f that points along the ground */
export const flat = (f: THREE.Vector3, up: THREE.Vector3) => { f.addScaledVector(up, -f.dot(up)); if (f.lengthSq() < 1e-8) f.set(up.y, up.z, up.x).addScaledVector(up, -(up.y * up.x + up.z * up.y + up.x * up.z)); return f.normalize(); };
export const northAt = (up: THREE.Vector3) => flat(NORTH.clone(), up);
const X = new THREE.Vector3(), M = new THREE.Matrix4();
/** An object that stands on the ground at up and looks along f */
export const upright = (up: THREE.Vector3, f: THREE.Vector3, q = new THREE.Quaternion()) => q.setFromRotationMatrix(M.makeBasis(X.crossVectors(up, f).normalize(), up, f));
/** Puts an object on the ground: facing = degrees clockwise from north */
export function put(o: THREE.Object3D, up: THREE.Vector3, facing: number, h = 0) { const f = northAt(up).applyAxisAngle(up, -facing); upright(up, f, o.quaternion); o.position.copy(up).multiplyScalar(R + h); return o; }
/** A point some way off, a = clockwise from north, d = distance on the ground */
export function beside(up: THREE.Vector3, a: number, d: number) { const f = northAt(up).applyAxisAngle(up, -a); return up.clone().multiplyScalar(Math.cos(d / R)).addScaledVector(f, Math.sin(d / R)).normalize(); }
/** The direction from one point to another, clockwise from north */
export function bearing(up: THREE.Vector3, to: THREE.Vector3) { const f = flat(to.clone(), up), n = northAt(up); return Math.atan2(-new THREE.Vector3().crossVectors(n, f).dot(up), n.dot(f)); }
export const slerp = (a: THREE.Vector3, b: THREE.Vector3, t: number, o = new THREE.Vector3()) => { const w = Math.acos(Math.max(-1, Math.min(1, a.dot(b)))), s = Math.sin(w); if (s < 1e-5) return o.copy(a).lerp(b, t).normalize(); return o.copy(a).multiplyScalar(Math.sin((1 - t) * w) / s).addScaledVector(b, Math.sin(t * w) / s).normalize(); };
export const arc = (a: THREE.Vector3, b: THREE.Vector3) => Math.acos(Math.max(-1, Math.min(1, a.dot(b)))) * R;

/** the top of the discs */
export const TOP = 0.13;
export const UP: THREE.Vector3[] = BOARD.map((s) => dirOf(s.lon, s.lat));
export const SPOT: THREE.Vector3[] = UP.map((u) => u.clone().multiplyScalar(R + TOP));
/** half the width of a disc */
export const radius = (id: number) => (BOARD[id].place ? 1.02 : 0.52);

export type Way = { len: number; at: (t: number, o?: THREE.Vector3) => THREE.Vector3 };
/** Over the ground from a to b, lift = the highest point in between */
export function way(a: THREE.Vector3, b: THREE.Vector3, lift = 0, base = TOP): Way { const len = arc(a, b); return { len, at: (t, o = new THREE.Vector3()) => slerp(a, b, t, o).multiplyScalar(R + base + Math.sin(Math.max(0, Math.min(1, t)) * Math.PI) ** 0.8 * lift) }; }
export const between = (a: number, b: number) => way(UP[a], UP[b]);
export function through(ids: number[], base = 0.2): Way { const n = ids.length - 1; return { len: n * 2.9, at: (t, o = new THREE.Vector3()) => { const u = Math.max(0, Math.min(0.99999, t)) * n, i = Math.floor(u); return slerp(UP[ids[i]], UP[ids[i + 1]], u - i, o).multiplyScalar(R + base); } }; }

/** A row of glowing dots along a way, with a bright one running ahead. time is a uniform. */
export function dots(w: Way, color: string, size = 0.12, gap = 0.42) {
  const n = Math.max(2, Math.round(w.len / gap)), m = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 8, 6), new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(color) }, time: { value: 0 }, n: { value: n } }, vertexShader: "uniform float time,n;varying float k;void main(){float i=float(gl_InstanceID);float p=fract(time*.55)*(n+4.)-2.;k=exp(-pow((i-p)*.7,2.));gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position*(1.+k*.75),1.);}", fragmentShader: "uniform vec3 c;varying float k;void main(){gl_FragColor=vec4(mix(c,vec3(1.),k*.75),1.);\n#include <colorspace_fragment>\n}" }), n), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) { w.at((i + 0.5) / n, o.position); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.frustumCulled = false; return m as unknown as THREE.Mesh;
}

/** The great circle between two places: the shortest course over the globe, drawn in the air like a wire, light over dark ink */
export function course(w: Way, color: string, thick = 0.06) {
  const P: THREE.Vector3[] = []; for (let i = 0; i <= 20; i++) P.push(w.at(i / 20)); const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 36, thick, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).lerp(new THREE.Color("#FFF1C9"), 0.2), toneMapped: false, transparent: true, opacity: 0.9 })); m.frustumCulled = false; return m;
}
