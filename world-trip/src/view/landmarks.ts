import * as THREE from "three";
import type { CityKey } from "../core/types.ts";
import { Kit } from "./kit.ts";

/* Six landmark toys. Built from simple shapes, about 1.2 to 1.8 units tall on a base of radius 0.75. */
const lattice = (k: Kit, h: number, w: number, c: string, c2: string, pow: number, x0 = 0, z0 = 0) => {
  const f = (t: number) => w * (1 - t) ** pow + 0.03, N = 5;
  for (let i = 0; i < N; i++) { const t = i / N, u = (i + 1) / N, a = f(t), b = f(u), col = i % 2 && c2 !== c ? c2 : c; for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { k.bar([x0 + sx * a, t * h, z0 + sz * a], [x0 + sx * b, u * h, z0 + sz * b], 0.042 - t * 0.018, col, 0.042 - u * 0.018, 6); const [nx, nz] = [sz, -sx]; k.bar([x0 + sx * a, t * h, z0 + sz * a], [x0 + nx * b, u * h, z0 + nz * b], 0.013, col, 0.013, 5); } }
  return f;
};
const B: Record<CityKey, (k: Kit) => void> = {
  paris: (k) => {
    const c = "#c08a55", d = "#9c6a3c", f = lattice(k, 1.62, 0.44, c, c, 2.1), deck = (t: number, h: number) => k.box(f(t) * 2 + 0.12, h, f(t) * 2 + 0.12, d, 0, t * 1.62, 0); deck(0.2, 0.07); deck(0.42, 0.06); k.box(0.13, 0.09, 0.13, d, 0, 1.56, 0).cyl(0.01, 0.022, 0.24, d, 0, 1.64, 0, 6);
    for (const [ry, x, z] of [[0, 0, 0.42], [0, 0, -0.42], [Math.PI / 2, 0.42, 0], [Math.PI / 2, -0.42, 0]]) k.add(new THREE.TorusGeometry(0.27, 0.026, 6, 18, Math.PI), c, x * 0.9, 0.04, z * 0.9, 0, ry); for (const [x, z] of [[0.62, 0.3], [-0.6, 0.36], [0.5, -0.5], [-0.55, -0.45]]) k.ball(0.11, "#5cb85a", x, 0.13, z).cyl(0.02, 0.02, 0.06, "#8a5a3c", x, 0, z, 6);
  },
  tokyo: (k) => {
    const f = lattice(k, 1.42, 0.27, "#f04e30", "#fff6ee", 1.7, -0.3, -0.12); k.box(f(0.45) * 2 + 0.16, 0.12, f(0.45) * 2 + 0.16, "#fff6ee", -0.3, 0.62, -0.12).box(0.14, 0.08, 0.14, "#fff6ee", -0.3, 1.1, -0.12).cyl(0.01, 0.02, 0.28, "#f04e30", -0.3, 1.4, -0.12, 6);
    for (let i = 0; i < 4; i++) { const s = 0.56 - i * 0.09, y = i * 0.25; k.box(s * 0.62, 0.17, s * 0.62, "#fff1dc", 0.34, y, 0.16).box(s * 0.66, 0.03, s * 0.66, "#b7372c", 0.34, y, 0.16).add(new THREE.CylinderGeometry(s * 0.32, s * 0.82, 0.11, 4, 1).rotateY(Math.PI / 4).translate(0, 0.055, 0), "#3d4c66", 0.34, y + 0.15, 0.16); } k.cyl(0.012, 0.018, 0.26, "#ffd34d", 0.34, 1.0, 0.16, 6);
    for (const [x, z] of [[-0.62, 0.36], [-0.32, 0.56], [0.1, 0.62]]) k.ball(0.13, "#ffb3cf", x, 0.24, z).cyl(0.022, 0.03, 0.16, "#7a4b38", x, 0, z, 6);
  },
  newyork: (k) => {
    const T: [number, number, number, number, string][] = [[-0.45, -0.28, 0.24, 0.85, "#e78a5f"], [-0.17, -0.4, 0.22, 1.12, "#5f8fc4"], [0.42, -0.36, 0.26, 0.98, "#f0c56b"], [0.5, -0.02, 0.2, 0.62, "#79b7c9"], [-0.55, 0.05, 0.2, 0.56, "#c9d3df"]];
    for (const [x, z, w, h, c] of T) { k.box(w, h, w, c, x, 0, z).box(w * 0.75, 0.05, w * 0.75, "#ffffff", x, h, z); for (let y = 0.1; y < h - 0.08; y += 0.13) k.box(w + 0.008, 0.045, w * 0.72, "#31415c", x, y, z).box(w * 0.72, 0.045, w + 0.008, "#31415c", x, y, z); }
    k.box(0.28, 0.9, 0.28, "#cfd8e4", 0.12, 0, -0.16).box(0.21, 0.28, 0.21, "#dfe6ee", 0.12, 0.9, -0.16).box(0.14, 0.16, 0.14, "#eef2f6", 0.12, 1.18, -0.16).cone(0.05, 0.36, "#f6c945", 0.12, 1.34, -0.16, 8); for (let y = 0.1; y < 1.12; y += 0.13) k.box(0.287, 0.05, 0.2, "#4c5c78", 0.12, y, -0.16).box(0.2, 0.05, 0.287, "#4c5c78", 0.12, y, -0.16);
    const g = "#69c3a4", x = -0.12, z = 0.42; k.box(0.24, 0.14, 0.24, "#e6d8bd", x, 0, z).box(0.16, 0.12, 0.16, "#f1e6cf", x, 0.14, z).cyl(0.055, 0.1, 0.34, g, x, 0.26, z).ball(0.055, g, x, 0.65, z).bar([x + 0.04, 0.55, z], [x + 0.13, 0.8, z], 0.022, g).cone(0.035, 0.09, "#ffc52e", x + 0.13, 0.81, z, 8).box(0.05, 0.09, 0.03, g, x - 0.07, 0.43, z + 0.05); for (let i = -2; i <= 2; i++) k.bar([x, 0.68, z], [x + i * 0.042, 0.77 - Math.abs(i) * 0.012, z], 0.009, g);
  },
  rio: (k) => {
    k.add(new THREE.SphereGeometry(0.5, 20, 14).scale(0.82, 1.55, 0.8), "#4aa85b", -0.12, 0.05, -0.12).add(new THREE.SphereGeometry(0.3, 18, 12).scale(0.8, 2.1, 0.8), "#a58d78", 0.5, 0.02, 0.1).ball(0.2, "#5cb765", 0.36, 0.08, 0.42).ball(0.24, "#5cb765", -0.5, 0.05, 0.32);
    const y = 0.79, w = "#fffaf0"; k.cyl(0.1, 0.13, 0.08, "#dcd2bd", -0.12, y, -0.12).add(new THREE.CylinderGeometry(0.055, 0.095, 0.44, 14).translate(0, 0.22, 0), w, -0.12, y + 0.07, -0.12).ball(0.062, w, -0.12, y + 0.57, -0.12).bar([-0.5, y + 0.43, -0.12], [0.26, y + 0.43, -0.12], 0.04, w); for (const s of [-1, 1]) k.add(new THREE.BoxGeometry(0.3, 0.13, 0.05), w, -0.12 + s * 0.2, y + 0.375, -0.12);
    k.bar([0.5, 0.63, 0.1], [0.02, 0.62, 0.22], 0.008, "#38414f").box(0.12, 0.08, 0.07, "#ffc52e", 0.28, 0.54, 0.155); for (let i = 0; i < 3; i++) { const x = -0.3 + i * 0.28; k.cyl(0.018, 0.026, 0.3, "#a9764a", x, 0, 0.6, 6); for (let j = 0; j < 6; j++) k.add(new THREE.ConeGeometry(0.035, 0.19, 4).scale(1, 1, 0.4).rotateZ(-1.95).translate(0.08, 0, 0), "#2fae57", x, 0.3, 0.6, 0, (j * Math.PI) / 3); }
  },
  sydney: (k) => {
    k.box(1.42, 0.13, 0.82, "#d9a97c", 0, 0, 0).box(1.28, 0.06, 0.7, "#f0d3b2", 0, 0.13, 0);
    // each shell is a half dome sheared forward, so its rim ends in a point
    const shell = (x: number, z: number, s: number, dir: number) => { const g = new THREE.SphereGeometry(1, 20, 14, 0, Math.PI, 0, Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), y = p.getY(i), Z = p.getZ(i); p.setXYZ(i, X * 0.27 * s, y * 0.92 * s, (-Z * 0.62 + y ** 1.7 * 0.5) * s); } g.rotateY((dir * Math.PI) / 2); k.add(g, "#fffdf7", x, 0.18, z).add(g.clone().scale(0.93, 0.93, 0.8), "#c9a27c", x - dir * 0.02 * s, 0.18, z); };
    for (const [z, q] of [[-0.2, 1], [0.2, 0.84]]) { shell(-0.34, z, 0.6 * q, -1); shell(0.02, z, 0.88 * q, -1); shell(0.36, z, 0.62 * q, -1); shell(0.4, z, 0.42 * q, 1); }
    for (const x of [-0.5, 0.1, 0.55]) k.cone(0.07, 0.16, "#ffffff", x, 0.06, 0.62, 3).add(new THREE.SphereGeometry(0.08, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1.3, 0.5, 0.6), "#ff6b57", x, 0.07, 0.62);
  },
  cairo: (k) => {
    const pyr = (r: number, h: number, x: number, z: number) => { const N = 7; for (let i = 0; i < N; i++) { const s = r * 2 * (1 - i / N); k.box(s, h / N + 0.002, s, i % 2 ? "#e9bd66" : "#f4d083", x, (i * h) / N, z); } k.cone(r * 0.2, h * 0.17, "#fff4d0", x, h * 0.93, z, 4, Math.PI / 4); };
    pyr(0.5, 1.02, -0.18, -0.16); pyr(0.29, 0.6, 0.5, 0.02); pyr(0.17, 0.35, 0.62, 0.5); const c = "#d9a34f";
    k.box(0.46, 0.15, 0.2, c, -0.32, 0, 0.55).box(0.24, 0.07, 0.07, c, -0.04, 0, 0.48).box(0.24, 0.07, 0.07, c, -0.04, 0, 0.62).box(0.14, 0.2, 0.15, c, -0.15, 0.14, 0.55).ball(0.082, "#e8b768", -0.13, 0.4, 0.55).box(0.12, 0.15, 0.22, "#3f8fb0", -0.18, 0.3, 0.55).cone(0.035, 0.07, "#ffd34d", -0.18, 0.45, 0.55, 6); for (const x of [0.24, 0.32]) k.cyl(0.015, 0.022, 0.26, "#a9764a", x, 0, 0.6, 6).ball(0.08, "#3aa85c", x, 0.29, 0.6, 1.2, 0.45, 1.2);
  },
};
export const HEIGHT: Record<CityKey, number> = { paris: 1.88, tokyo: 1.68, newyork: 1.7, rio: 1.42, sydney: 1.12, cairo: 1.08 };
export function landmark(key: CityKey) {
  const k = new Kit(), base = { paris: "#a9dc7c", tokyo: "#b9e08a", newyork: "#c3ccd6", rio: "#8fd07a", sydney: "#5cc5de", cairo: "#f0cf8b" }[key]; const g = new THREE.Group(), p = new Kit(); p.cyl(0.84, 0.92, 0.12, "#ffffff", 0, -0.12, 0, 40).cyl(0.8, 0.8, 0.03, base, 0, -0.01, 0, 40); B[key](k); const m = k.mesh(); m.position.y = 0.02; g.add(p.mesh(), m); return g;
}
