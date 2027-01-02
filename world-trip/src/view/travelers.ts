import * as THREE from "three";
import { Kit } from "./kit.ts";

/* The four seats and what they have in common. The figures are built in figure.ts. */
export { limbs, makeTraveler, type Limbs } from "./figure.ts";
import { character, PRESETS } from "../characters.ts";
/** A thin dark line around a person, so the silhouette stays clear in front of any town. Drawn as a slightly larger shape seen from behind. */
export const LINE = new THREE.MeshBasicMaterial({ color: "#2a1f2b", side: THREE.BackSide, toneMapped: false }); LINE.customProgramCacheKey = () => "line"; LINE.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position + normalize(normal) * .0085;"); };
export function outline(g: THREE.Object3D) { const all: THREE.Mesh[] = []; g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.castShadow && m.geometry.attributes.position.count > 420) all.push(m); }); for (const m of all) { const o = new THREE.Mesh(m.geometry, LINE); o.frustumCulled = false; o.castShadow = false; m.add(o); } }
/** A seat has a color and a character it starts with */
export const CHARA = [["#c9604f", "#93402f"], ["#4f9c98", "#2f6966"], ["#8674a6", "#5b4b7a"], ["#e5a34d", "#a86d1c"]].map(([color, dark], i) => ({ name: character(PRESETS[i]).name, color, dark }));

/** Little jet */
export function makePlane(color: string) {
  const k = new Kit(); k.add(new THREE.CapsuleGeometry(0.15, 0.62, 8, 16).rotateX(Math.PI / 2), "#ffffff", 0, 0, 0).add(new THREE.SphereGeometry(0.12, 14, 10).scale(1, 0.7, 1.2), "#7fd3f2", 0, 0.08, 0.26);
  const wing = (w: number, d: number, sweep: number) => { const s = new THREE.Shape(); s.moveTo(0, d / 2); s.lineTo(w, -d * 0.1 - sweep); s.lineTo(w, -d * 0.45 - sweep); s.lineTo(0, -d / 2); return new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false }).rotateX(Math.PI / 2); };
  for (const m of [1, -1]) k.add(wing(0.72, 0.3, 0.16).scale(m, 1, 1), color, 0, 0.0, 0.05).add(wing(0.28, 0.16, 0.08).scale(m, 1, 1), color, 0, 0.06, -0.36); k.add(new THREE.BoxGeometry(0.035, 0.24, 0.16), color, 0, 0.18, -0.4, -0.3);
  const g = new THREE.Group(); g.add(k.mesh()); return g;
}
