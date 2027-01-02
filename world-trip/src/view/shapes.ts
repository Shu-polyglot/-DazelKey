import * as THREE from "three";
import { note } from "./dye.ts";
import { Kit } from "./kit.ts";

/* The soft shapes every character is made of */
export type V3 = [number, number, number];
/** Fewer points for the figures on the globe, all of them for portraits */
export let FINE = 1; export const detail = (q: number) => { FINE = q; }; export const less = (n: number, min = 6) => Math.max(min, Math.round(n * FINE));
export const mixc = (a: string, b: string, t: number) => note("#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString(), a, b, t);
export const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A closed tube through rings [height, half width, half depth, forward]. Clothes are made of these, a little wider than the body, with a rolled edge. */
export function loft(rings: number[][], open = false, seg = 24, square = 0) {
  seg = less(seg);
  const pos: number[] = [], idx: number[] = []; rings.forEach(([y, rx, rz, z = 0]) => { for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = 1 + square * Math.sin(2 * a) ** 2; pos.push(c * rx * k, y, s * rz * k + z); } });
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < seg; i++) { const j = (i + 1) % seg, a = r * seg + i, b = r * seg + j, c = a + seg, d = b + seg; idx.push(a, c, b, b, c, d); }
  if (!open) for (const r of [0, rings.length - 1]) { const m = pos.length / 3; pos.push(0, rings[r][0], rings[r][3] ?? 0); for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; if (r) idx.push(r * seg + i, m, r * seg + j); else idx.push(i, j, m); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** A rounded limb from the origin down: [distance, radius, sideways, forward] */
export const limb = (rings: number[][], seg = 12) => loft(rings.map(([y, r, z = 0, f = 1]) => [-y, r, r * f, z]).reverse(), false, seg);
/** A lock of hair: thick at the root, pointed at the tip, flat like a ribbon */
export function lock(pts: V3[], w: number, flat = 0.5) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n = FINE < 1 ? 4 : 5, R = FINE < 1 ? 4 : 5, pos: number[] = [], idx: number[] = [], up = new THREE.Vector3(), side = new THREE.Vector3(), out = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPoint(t), d = c.getTangent(t), r = w * (t < 0.25 ? 0.78 + t * 0.9 : Math.sqrt(Math.max(0, 1 - ((t - 0.25) / 0.75) ** 2)) + 0.03); out.copy(p).normalize(); side.crossVectors(d, out).normalize(); up.crossVectors(side, d).normalize(); for (let k = 0; k < R; k++) { const a = (k / R) * Math.PI * 2; pos.push(p.x + side.x * Math.cos(a) * r + up.x * Math.sin(a) * r * flat, p.y + side.y * Math.cos(a) * r + up.y * Math.sin(a) * r * flat, p.z + side.z * Math.cos(a) * r + up.z * Math.sin(a) * r * flat); } }
  for (let i = 0; i < n; i++) for (let k = 0; k < R; k++) { const a = i * R + k, b = i * R + ((k + 1) % R); idx.push(a, b, a + R, b, b + R, a + R); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* ---- the skull: width at the temples, jaw, cheeks, chin ---- */
export interface Shape { w: number; jaw: number; cheek: number; chin: number; long: number }
const DEPTH = 0.93;
export class Skull {
  s: Shape; constructor(s: Shape) { this.s = s; }
  /** half width of the head for a height -1..1, as a factor of the round one */
  wide(y: number) { const t = Math.max(0, -y); return this.s.w * 1.16 * (1 + this.s.jaw * smooth(0.15, 0.75, t) + this.s.cheek * Math.exp(-(((y + 0.28) / 0.2) ** 2))); }
  at(x: number, y: number, z: number, out = 1): V3 { const t = Math.max(0, -y); let Z = z * DEPTH; if (z < 0) Z *= 1.02 - 0.16 * smooth(0.15, 0.95, t); else Z = DEPTH * (z ** 0.86) * (1 - 0.1 * smooth(0.5, 0.95, y)) + (this.s.chin + 0.1) * smooth(0.45, 0.95, t) * z; return [x * this.wide(y) * out, y * (out > 1 && y > 0 ? 1 + (out - 1) * 0.8 : 1), Z * out]; }
  /** the skin at a point of the face seen from the front, in head units */
  face(X: number, y: number, lift = 0): V3 { const r = Math.sqrt(1 - y * y), x = X / this.wide(y); return [X, y, this.at(x, y, Math.sqrt(Math.max(0.0004, r * r - x * x)))[2] + lift]; }
  mesh(n = 30) { const g = new THREE.SphereGeometry(1, less(n), less(Math.round(n * 0.74))), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = this.at(p.getX(i), p.getY(i), p.getZ(i)); if (q[2] > 0) for (const s of [-1, 1]) q[2] -= 0.03 * Math.exp(-(((q[0] - s * 0.36) / 0.2) ** 2) - (((q[1] + 0.12) / 0.2) ** 2)); p.setXYZ(i, ...q); } g.computeVertexNormals(); return g; }
  /** the scalp: the part of the skull above an uneven hairline, a little thicker than the skin */
  scalp(thick: number, line: (a: number) => number) { const g = new THREE.SphereGeometry(1, less(40), less(26)), p = g.attributes.position, ix = g.index!, keep: number[] = [], inside = (i: number) => p.getY(i) > line(Math.abs(Math.atan2(p.getX(i), p.getZ(i)))) + 0.035 * Math.sin(Math.atan2(p.getX(i), p.getZ(i)) * 17) ; for (let i = 0; i < ix.count; i += 3) { const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (t.some(inside)) keep.push(...t); } const Q = Array.from({ length: p.count }, (_, i) => { const y = p.getY(i), d = y - line(Math.abs(Math.atan2(p.getX(i), p.getZ(i)))); return this.at(p.getX(i), y, p.getZ(i), 1 + thick * smooth(-0.1, 0.22, d) - 0.012); }); Q.forEach((q, i) => p.setXYZ(i, ...q)); g.setIndex(keep); g.computeVertexNormals(); return g; }
}
/** Hairline: forehead, temples, over the ear, down to the nape. a = 0 in front, PI at the back */
export const LINE = (a: number) => (a < 0.55 ? 0.6 - a * 0.1 : a < 1.05 ? 0.545 - (a - 0.55) * 0.62 : a < 1.5 ? 0.235 - (a - 1.05) * 0.1 : a < 2 ? 0.19 - (a - 1.5) * 0.9 : -0.26 - (a - 2) * 0.3);

/** Builds something on the left side (+x) and its mirror image on the right */
export function pair(k: Kit, f: (q: Kit) => void) { const q = new Kit(); q.head = k.head; f(q); for (const g of q.parts) { k.parts.push(g, mirror(g)); } return k; }
export function mirror(g: THREE.BufferGeometry) { const m = g.clone(); for (const n of ["position", "normal"]) { const a = m.attributes[n]; for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); } for (const a of Object.values(m.attributes)) { const v = a.array, n = a.itemSize; for (let i = 0; i < a.count; i += 3) for (let j = 0; j < n; j++) { const p = (i + 1) * n + j, q = (i + 2) * n + j, t = v[p]; v[p] = v[q]; v[q] = t; } } return m; }
const vec = (P: V3[]) => P.map((p) => new THREE.Vector3(...p));
/** A round cord through points; r may change from r0 to r1 */
export function cord(P: V3[], r0: number, r1 = r0, seg = 8) { const c = new THREE.CatmullRomCurve3(vec(P)), n = less(P.length * 6, 6), g = new THREE.TubeGeometry(c, n, 1, seg), p = g.attributes.position, m = seg + 1, o = new THREE.Vector3(); for (let i = 0; i <= n; i++) { const r = r0 + (r1 - r0) * (i / n); c.getPointAt(i / n, o); for (let j = 0; j < m; j++) { const q = i * m + j; p.setXYZ(q, o.x + (p.getX(q) - o.x) * r, o.y + (p.getY(q) - o.y) * r, o.z + (p.getZ(q) - o.z) * r); } } g.computeVertexNormals(); return g; }
/** An egg: half sizes, turned and moved by Kit.add */
export const egg = (x: number, y: number, z: number, n = 18) => new THREE.SphereGeometry(1, less(n), less(Math.round(n * 0.75), 5)).scale(x, y, z);
/** A flat shape with soft edges, standing in the x-y plane */
export const slab = (P: [number, number][], t: number, round = false) => { const S = new THREE.Shape(); if (round) S.setFromPoints(new THREE.CatmullRomCurve3(P.map(([a, b]) => new THREE.Vector3(a, b, 0)), true).getPoints(less(36, 18)).map((p) => new THREE.Vector2(p.x, p.y))); else P.forEach(([a, b], i) => (i ? S.lineTo(a, b) : S.moveTo(a, b))); const e = t * 0.3; return new THREE.ExtrudeGeometry(S, { depth: t, bevelEnabled: true, bevelSize: e, bevelThickness: e, bevelSegments: 1, curveSegments: less(12, 6) }).translate(0, 0, -t / 2); };
