import * as THREE from "three";
import { Kit } from "./kit.ts";

/* Four original travelers. Each has their own hair, build, outfit and luggage, so they read as different people even as silhouettes. The figures are built in figure.ts. */
export { limbs, makeTraveler, type Limbs } from "./figure.ts";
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
