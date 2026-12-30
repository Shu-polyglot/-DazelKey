import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const CHARA = [
  { name: "ねこ", color: "#ff5a4d", dark: "#c92f28", body: "#ffb454", face: "#fff3df" },
  { name: "ペンギン", color: "#2f8fff", dark: "#1763c7", body: "#33466b", face: "#ffffff" },
  { name: "かえる", color: "#23b562", dark: "#128043", body: "#7fdc6a", face: "#f2ffe0" },
  { name: "うさぎ", color: "#ffb300", dark: "#c47a00", body: "#fff7f2", face: "#ffffff" },
] as const;

/** 旅する動物のコマ。高さ約1 */
export function makePiece(ch: number): THREE.Group {
  const c = CHARA[ch], P: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, col: string, x = 0, y = 0, z = 0) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute("uv"); q.translate(x, y, z); const k = new THREE.Color(col), n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); q.setAttribute("color", new THREE.BufferAttribute(a, 3)); P.push(q); };
  const ball = (r: number, col: string, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => add(new THREE.SphereGeometry(r, 24, 18).scale(sx, sy, sz), col, x, y, z);
  add(new THREE.CylinderGeometry(0.3, 0.33, 0.09, 28), c.color, 0, 0.045, 0); add(new THREE.TorusGeometry(0.3, 0.03, 8, 28).rotateX(Math.PI / 2), "#ffffff", 0, 0.09, 0);
  ball(0.2, c.body, 0, 0.27, 0, 1, 1.05, 0.95); ball(0.14, c.face, 0, 0.26, 0.085, 1, 1.1, 0.85);
  add(new THREE.TorusGeometry(0.135, 0.05, 10, 22).rotateX(Math.PI / 2), c.color, 0, 0.42, 0); add(new THREE.BoxGeometry(0.07, 0.17, 0.04), c.dark, 0.09, 0.34, 0.17); // マフラー
  ball(0.25, c.body, 0, 0.62, 0, 1.08, 0.94, 0.96);
  if (ch === 1) { ball(0.2, c.face, 0, 0.6, 0.085, 1.05, 0.95, 0.88); add(new THREE.ConeGeometry(0.05, 0.12, 10).rotateX(Math.PI / 2), "#ffab2e", 0, 0.58, 0.29); }
  else ball(0.12, c.face, 0, 0.545, 0.175, 1.2, 0.75, 0.7);
  const ey = ch === 2 ? 0.8 : 0.64, ex = ch === 2 ? 0.13 : 0.095, ez = ch === 2 ? 0.1 : 0.215;
  for (const s of [-1, 1]) {
    if (ch === 2) ball(0.085, c.body, s * ex, 0.8, 0.04); if (ch === 2) ball(0.065, "#ffffff", s * ex, 0.805, 0.075);
    ball(0.034, "#2a1c1c", s * ex, ey, ez + (ch === 2 ? 0.025 : 0), 1, 1.25, 0.7); ball(0.011, "#ffffff", s * ex + 0.012, ey + 0.016, ez + (ch === 2 ? 0.05 : 0.025));
    ball(0.035, "#ff9c9c", s * 0.165, 0.555, 0.165, 1.2, 0.7, 0.6);
    if (ch === 0) { add(new THREE.ConeGeometry(0.085, 0.16, 4).rotateY(0.785).rotateZ(-s * 0.3), c.body, s * 0.155, 0.84, 0); }
    if (ch === 3) { ball(0.062, c.body, s * 0.09, 0.98, -0.02, 0.9, 2.9, 0.6); ball(0.036, "#ffb9c6", s * 0.09, 0.98, 0.015, 0.8, 3.3, 0.5); }
    ball(0.06, c.body, s * 0.2, 0.3, 0.05, 0.8, 1.5, 0.8); ball(0.07, ch === 1 ? "#ffab2e" : c.body, s * 0.1, 0.11, 0.09, 1, 0.6, 1.3);
  }
  if (ch !== 1) ball(0.026, ch === 2 ? "#4fae48" : "#7a3b34", 0, 0.575, 0.262);
  if (ch !== 3 && ch !== 2) { add(new THREE.CylinderGeometry(0.13, 0.15, 0.1, 20), c.color, 0, 0.88, 0); add(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 24), c.color, 0, 0.835, 0); add(new THREE.CylinderGeometry(0.152, 0.152, 0.03, 20), "#ffffff", 0, 0.855, 0); }
  add(new THREE.BoxGeometry(0.13, 0.18, 0.2), "#a9663a", -0.28, 0.2, 0.02); add(new THREE.BoxGeometry(0.135, 0.185, 0.035), "#ffd36b", -0.28, 0.2, 0.02); add(new THREE.TorusGeometry(0.035, 0.01, 6, 12), "#6b3d20", -0.28, 0.3, 0.02); // かばん
  const m = new THREE.Mesh(mergeGeometries(P), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 })); m.castShadow = true;
  const g = new THREE.Group(), inner = new THREE.Group(); inner.name = "inner"; inner.add(m); g.add(inner); return g;
}
/** ジェットの演出で乗る飛行機 */
export function makePlane(color: string) {
  const g = new THREE.Group(), M = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 }), add = (geo: THREE.BufferGeometry, c: string, x: number, y: number, z: number) => { const m = new THREE.Mesh(geo, M(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); };
  add(new THREE.CapsuleGeometry(0.24, 0.9, 8, 18).rotateX(Math.PI / 2), "#ffffff", 0, 0.1, 0); add(new THREE.BoxGeometry(1.7, 0.05, 0.34), color, 0, 0.08, 0.05); add(new THREE.BoxGeometry(0.62, 0.04, 0.2), color, 0, 0.18, -0.58); add(new THREE.BoxGeometry(0.05, 0.36, 0.24), color, 0, 0.36, -0.58);
  for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.075, 0.075, 0.26, 12).rotateX(Math.PI / 2), "#ffd34d", s * 0.45, -0.02, 0.12);
  return g;
}
