import * as THREE from "three";
import { Kit } from "./kit.ts";

/* Four original travelers. Each has their own hair, build, outfit and luggage, so they read as different people even as silhouettes. The figures are built in figure.ts. */
export { limbs, makeTraveler, type Limbs } from "./figure.ts";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BODY, limbs as parts, type Limbs as Parts } from "./figure.ts";
/** A thin dark line around a person, so the silhouette stays clear in front of any town. Drawn as a slightly larger shape seen from behind. */
export const LINE = new THREE.MeshBasicMaterial({ color: "#2a1f2b", side: THREE.BackSide, toneMapped: false }); LINE.customProgramCacheKey = () => "line"; LINE.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position + normalize(normal) * .0085;"); };
/** One person as a single still mesh, for everybody who only stands around */
export function statue(g: THREE.Group): THREE.Mesh {
  const all: THREE.BufferGeometry[] = [], m4 = new THREE.Matrix4(); g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), lids = parts(g).lids; g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || m === lids) return; let q = m.geometry.clone().applyMatrix4(m4.multiplyMatrices(inv, m.matrixWorld)); if (q.index) q = q.toNonIndexed(); all.push(q); });
  const m = new THREE.Mesh(mergeGeometries(all), BODY); m.castShadow = m.receiveShadow = true; return m;
}
export function outline(g: THREE.Object3D) { const all: THREE.Mesh[] = []; g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.castShadow && m.geometry.attributes.position.count > 420) all.push(m); }); for (const m of all) { const o = new THREE.Mesh(m.geometry, LINE); o.frustumCulled = false; o.castShadow = false; m.add(o); } }
/** A second person who shares all shapes with the first one but moves alone */
export function twin(g: THREE.Group): THREE.Group {
  const l = parts(g), keep = g.userData; g.userData = {}; const c = g.clone(); g.userData = keep; const to = new Map<THREE.Object3D, THREE.Object3D>(), pair = (a: THREE.Object3D, b: THREE.Object3D) => { to.set(a, b); a.children.forEach((x, i) => pair(x, b.children[i])); }; pair(g, c); const of = (o: THREE.Object3D) => to.get(o) as THREE.Group;
  c.userData.limbs = { ...l, inner: of(l.inner), chest: of(l.chest), head: of(l.head), eyes: of(l.eyes), lids: of(l.lids), arms: l.arms.map(of), elbows: l.elbows.map(of), legs: l.legs.map(of), knees: l.knees.map(of) } as Parts; return c;
}
export const CHARA = [
  { name: "Rosa", color: "#c9604f", dark: "#93402f", skin: "#8d5636", hair: "#2f1c18" },
  { name: "Finn", color: "#4f9c98", dark: "#2f6966", skin: "#f3c9a5", hair: "#c4572a" },
  { name: "Nia", color: "#8674a6", dark: "#5b4b7a", skin: "#d59b6c", hair: "#1f1a2e" },
  { name: "Otto", color: "#e5a34d", dark: "#a86d1c", skin: "#efb98f", hair: "#75655c" },
] as const;

/** Little jet */
export function makePlane(color: string) {
  const k = new Kit(); k.add(new THREE.CapsuleGeometry(0.15, 0.62, 8, 16).rotateX(Math.PI / 2), "#ffffff", 0, 0, 0).add(new THREE.SphereGeometry(0.12, 14, 10).scale(1, 0.7, 1.2), "#7fd3f2", 0, 0.08, 0.26);
  const wing = (w: number, d: number, sweep: number) => { const s = new THREE.Shape(); s.moveTo(0, d / 2); s.lineTo(w, -d * 0.1 - sweep); s.lineTo(w, -d * 0.45 - sweep); s.lineTo(0, -d / 2); return new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false }).rotateX(Math.PI / 2); };
  for (const m of [1, -1]) k.add(wing(0.72, 0.3, 0.16).scale(m, 1, 1), color, 0, 0.0, 0.05).add(wing(0.28, 0.16, 0.08).scale(m, 1, 1), color, 0, 0.06, -0.36); k.add(new THREE.BoxGeometry(0.035, 0.24, 0.16), color, 0, 0.18, -0.4, -0.3);
  const g = new THREE.Group(); g.add(k.mesh()); return g;
}
