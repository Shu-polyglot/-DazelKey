import * as THREE from "three";
import { Kit } from "./kit.ts";
/** A townsperson: few triangles, because there are many. Six kinds of hair, clothes and skin. */
export function villager(i: number): THREE.BufferGeometry {
  const k = new Kit(), skin = ["#f3c9a5", "#8d5636", "#d59b6c", "#efb98f", "#6d3f28", "#e4ae80"][i], hair = ["#5b3423", "#231a1c", "#2b2024", "#d9b25c", "#1c1517", "#8c8c94"][i], cloth = ["#4f86b8", "#e2a03c", "#b8506a", "#5f9a68", "#7a62b0", "#c8654a"][i], low = ["#3b4a63", "#6b4630", "#b8506a", "#4a5b48", "#ffe9c0", "#4b4a57"][i];
  k.add(new THREE.CylinderGeometry(0.11, i % 2 ? 0.21 : 0.17, 0.3, 10).translate(0, 0.27, 0), cloth); for (const s of [-1, 1]) k.add(new THREE.CapsuleGeometry(0.055, 0.08, 2, 6).translate(0, 0.07, 0), low, s * 0.075).add(new THREE.CapsuleGeometry(0.042, 0.16, 2, 6), cloth, s * 0.18, 0.29, 0.02, 0, 0, s * 0.35).ball(0.045, skin, s * 0.215, 0.2, 0.03);
  k.add(new THREE.SphereGeometry(0.235, 16, 12), skin, 0, 0.62, 0).add(new THREE.SphereGeometry(0.25, 16, 9, 0, Math.PI * 2, 0, Math.PI * 0.52), hair, 0, 0.635, -0.025, -0.35); for (const s of [-1, 1]) k.ball(0.03, "#2a1c1e", s * 0.085, 0.6, 0.218, 0.8, 1.25, 0.4).ball(0.035, "#ea7a68", s * 0.14, 0.545, 0.185, 1, 0.5, 0.3); k.add(new THREE.TorusGeometry(0.03, 0.008, 4, 8, Math.PI).rotateZ(Math.PI), "#8c3f38", 0, 0.545, 0.225);
  if (i === 0) k.cyl(0.33, 0.33, 0.025, "#e6c98a", 0, 0.75, 0, 14).cyl(0.17, 0.2, 0.13, "#e6c98a", 0, 0.76, 0, 12); if (i === 2) k.ball(0.1, hair, 0, 0.9, -0.05); if (i === 4) k.add(new THREE.SphereGeometry(0.26, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), "#e2a03c", 0, 0.65, -0.03, -0.3); if (i === 5) k.box(0.2, 0.16, 0.12, "#a8764a", 0, 0.2, 0.24); if (i === 3) k.ball(0.09, hair, -0.2, 0.6, -0.1, 0.8, 1.6, 0.8).ball(0.09, hair, 0.2, 0.6, -0.1, 0.8, 1.6, 0.8);
  return k.mesh(true).geometry;
}
