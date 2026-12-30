import * as THREE from "three";
import type { Mode } from "../core/types.ts";
import { Kit } from "./kit.ts";
import { LOD, thin } from "./matter.ts";
import { MODE } from "./look.ts";
import { makePlane } from "./travelers.ts";

const wheel = (k: Kit, x: number, y: number, z: number, r: number) => k.add(new THREE.CylinderGeometry(r, r, 0.07, 16).rotateZ(Math.PI / 2), "#2b2936", x, y, z).add(new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.08, 12).rotateZ(Math.PI / 2), "#e9eef4", x, y, z);
const M: Record<Exclude<Mode, "plane">, (k: Kit, c: string, d: string) => void> = {
  bus: (k, c, d) => { k.box(0.52, 0.3, 1.15, c, 0, 0.1, 0).box(0.53, 0.05, 1.16, "#ffffff", 0, 0.24, 0).box(0.5, 0.06, 0.3, c, 0, 0.4, -0.42).box(0.5, 0.2, 0.04, "#cdeefa", 0, 0.4, 0.52).box(0.4, 0.06, 0.03, d, 0, 0.13, 0.58); for (const s of [-1, 1]) { k.box(0.03, 0.12, 1.12, c, s * 0.24, 0.4, 0); for (const z of [-0.35, 0.35]) wheel(k, s * 0.25, 0.11, z, 0.12); k.ball(0.04, "#fff2b0", s * 0.17, 0.2, 0.58); } for (const z of [-0.18, 0.12]) k.box(0.42, 0.1, 0.12, "#7a4b38", 0, 0.4, z); },
  train: (k, c, d) => {
    k.box(0.42, 0.12, 0.95, d, 0, 0.1, 0.62).add(new THREE.CylinderGeometry(0.19, 0.19, 0.55, 18).rotateX(Math.PI / 2), c, 0, 0.4, 0.78).add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 18).rotateX(Math.PI / 2), "#ffd34d", 0, 0.4, 1.05).box(0.4, 0.46, 0.34, c, 0, 0.22, 0.32).box(0.48, 0.05, 0.42, "#ffffff", 0, 0.68, 0.32).cyl(0.075, 0.05, 0.22, d, 0, 0.56, 0.92, 12).ball(0.06, "#ffd34d", 0, 0.62, 0.68).ball(0.05, "#fff2b0", 0, 0.4, 1.09);
    k.box(0.44, 0.12, 0.8, d, 0, 0.1, -0.4).box(0.44, 0.14, 0.8, "#fff4e2", 0, 0.22, -0.4).box(0.46, 0.03, 0.82, c, 0, 0.34, -0.4); for (const s of [-1, 1]) for (const z of [0.95, 0.65, 0.32, -0.15, -0.65]) wheel(k, s * 0.2, 0.09, z, 0.09);
  },
  ferry: (k, c, d) => { const s = new THREE.Shape(); s.moveTo(-0.3, -0.7); s.lineTo(0.3, -0.7); s.lineTo(0.3, 0.35); s.quadraticCurveTo(0.25, 0.72, 0, 0.9); s.quadraticCurveTo(-0.25, 0.72, -0.3, 0.35); k.add(new THREE.ExtrudeGeometry(s, { depth: 0.26, bevelEnabled: false }).rotateX(Math.PI / 2), c, 0, 0.26, 0).add(new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false }).scale(1.05, 1.04, 1).rotateX(Math.PI / 2), "#ffffff", 0, 0.3, 0).box(0.46, 0.2, 0.36, "#ffffff", 0, 0.28, -0.42).box(0.47, 0.07, 0.3, "#7fd3f2", 0, 0.36, -0.42).cyl(0.09, 0.1, 0.26, d, 0, 0.48, -0.48, 14).cyl(0.092, 0.092, 0.05, "#ffffff", 0, 0.62, -0.48, 14); for (const e of [-1, 1]) k.add(new THREE.TorusGeometry(0.06, 0.022, 6, 14).rotateY(Math.PI / 2), "#ffffff", e * 0.31, 0.14, 0.05); },
  balloon: (k, c) => { for (let i = 0; i < 12; i++) k.add(new THREE.SphereGeometry(0.62, 4, 16, (i * Math.PI) / 6, Math.PI / 6, 0, Math.PI * 0.84).scale(1, 1.1, 1), ["#ffffff", c, "#ffc72e"][i % 3], 0, 1.78, 0); k.box(0.4, 0.28, 0.4, "#b07a48", 0, 0, 0).box(0.45, 0.05, 0.45, "#7a4b2c", 0, 0.27, 0); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.bar([x * 0.19, 0.3, z * 0.19], [x * 0.26, 1.26, z * 0.26], 0.01, "#6b4630", 0.01, 4); },
};
/** Faces +z. seat = where the traveler stands inside. */
export function vehicle(mode: Mode) { let g: THREE.Group; if (mode === "plane") { g = makePlane(MODE[mode].color); g.children[0].scale.setScalar(1.35); g.children[0].position.y = 0.2; } else { LOD.k = 0.6; const k = new Kit(); M[mode](k, MODE[mode].color, MODE[mode].dark); g = new THREE.Group(); g.add(thin(k.mesh())); LOD.k = 1; } (g.children[0] as THREE.Mesh).frustumCulled = false; return g; }
export const SEAT: Record<Mode, [number, number]> = { bus: [0.22, 0.02], train: [0.24, -0.42], ferry: [0.24, 0.2], balloon: [0.06, 0], plane: [0.28, 0.05] };
