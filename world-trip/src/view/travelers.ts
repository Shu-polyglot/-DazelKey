import * as THREE from "three";
import { Kit } from "./kit.ts";

/* Four original travelers. Each has their own hair, build, outfit and luggage, so they read as different people even as silhouettes. The figures are built in figure.ts. */
export { limbs, makeTraveler, type Limbs } from "./figure.ts";
import { BODY, limbs as parts, plain, rig, type Limbs as Parts } from "./figure.ts";
/** One person as a single still mesh, for everybody who only stands around */
export function statue(g: THREE.Group): THREE.Mesh {
  g.updateMatrixWorld(true); const s = g.children.find((o) => (o as THREE.SkinnedMesh).isSkinnedMesh) as THREE.SkinnedMesh, q = s.geometry.clone(), inv = g.matrixWorld.clone().invert(), B = s.skeleton.bones.map((b) => inv.clone().multiply(b.matrixWorld)), N = B.map((m) => new THREE.Matrix3().getNormalMatrix(m)), p = q.attributes.position, n = q.attributes.normal, k = q.attributes.skinIndex, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const b = k.getX(i); v.fromBufferAttribute(p, i).applyMatrix4(B[b]); p.setXYZ(i, v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyNormalMatrix(N[b]); n.setXYZ(i, v.x, v.y, v.z); }
  q.deleteAttribute("skinIndex"); q.deleteAttribute("skinWeight"); const m = new THREE.Mesh(q, BODY); q.userData = s.geometry.userData; plain(m); m.castShadow = m.receiveShadow = true; return m;
}
/** A second person who shares all shapes with the first one but moves alone */
export function twin(g: THREE.Group): THREE.Group {
  const l = parts(g), keep = g.userData; g.userData = {}; const c = g.clone(); g.userData = keep; const to = new Map<THREE.Object3D, THREE.Object3D>(), pair = (a: THREE.Object3D, b: THREE.Object3D) => { to.set(a, b); a.children.forEach((x, i) => pair(x, b.children[i])); }; pair(g, c); const of = (o: THREE.Object3D) => to.get(o) as THREE.Group;
  { const a = g.children.find((o) => (o as THREE.SkinnedMesh).isSkinnedMesh) as THREE.SkinnedMesh; const nb = of(a) as unknown as THREE.SkinnedMesh; plain(nb); rig(nb, a.skeleton.bones.map(of)); } c.userData.limbs = { ...l, inner: of(l.inner), chest: of(l.chest), head: of(l.head), eyes: of(l.eyes), lids: of(l.lids), arms: l.arms.map(of), elbows: l.elbows.map(of), legs: l.legs.map(of), knees: l.knees.map(of) } as Parts; return c;
}
export const CHARA = [
  { name: "Rosa", color: "#ff6b57", dark: "#d8432f", skin: "#8d5636", hair: "#2f1c18" },
  { name: "Finn", color: "#14b3a4", dark: "#0b8277", skin: "#f3c9a5", hair: "#c4572a" },
  { name: "Nia", color: "#8a5cf0", dark: "#6238c4", skin: "#d59b6c", hair: "#1f1a2e" },
  { name: "Otto", color: "#ffc72e", dark: "#d99500", skin: "#efb98f", hair: "#75655c" },
] as const;

/** Little jet */
export function makePlane(color: string) {
  const k = new Kit(); k.add(new THREE.CapsuleGeometry(0.15, 0.62, 8, 16).rotateX(Math.PI / 2), "#ffffff", 0, 0, 0).add(new THREE.SphereGeometry(0.12, 14, 10).scale(1, 0.7, 1.2), "#7fd3f2", 0, 0.08, 0.26);
  const wing = (w: number, d: number, sweep: number) => { const s = new THREE.Shape(); s.moveTo(0, d / 2); s.lineTo(w, -d * 0.1 - sweep); s.lineTo(w, -d * 0.45 - sweep); s.lineTo(0, -d / 2); return new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false }).rotateX(Math.PI / 2); };
  for (const m of [1, -1]) k.add(wing(0.72, 0.3, 0.16).scale(m, 1, 1), color, 0, 0.0, 0.05).add(wing(0.28, 0.16, 0.08).scale(m, 1, 1), color, 0, 0.06, -0.36); k.add(new THREE.BoxGeometry(0.035, 0.24, 0.16), color, 0, 0.18, -0.4, -0.3);
  const g = new THREE.Group(); g.add(k.mesh()); return g;
}
