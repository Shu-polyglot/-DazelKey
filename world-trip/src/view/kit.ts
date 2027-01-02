import * as THREE from "three";
import { dye, dyeInto } from "./dye.ts";
import { painted } from "./paint.ts";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** The colours of the world. Everything built from shapes is drawn toward the nearest of them, so towns, toys and vehicles belong together. */
export const PAL = { sea: "#2A8288", deep: "#14555E", grass: "#93A354", terrain: "#CDA25A", sand: "#EBD9A6", stone: "#AFA694", roof: "#C2543A", wood: "#8A5A35", building: "#F3E5C3", paper: "#F8EFD8", text: "#23393D", accent: "#DDA73F" } as const;
const NEAREST = Object.values(PAL).map((c) => new THREE.Color(c).convertLinearToSRGB());
export function soften(g: THREE.BufferGeometry, k = 0.3) { const c = g.attributes.color as THREE.BufferAttribute, a = new THREE.Color(), done = new Map<string, THREE.Color>(); for (let i = 0; i < c.count; i++) { a.fromBufferAttribute(c, i); const key = a.getHexString(); let q = done.get(key); if (!q) { q = a.clone().convertLinearToSRGB(); let best = NEAREST[0], v = 9; for (const n of NEAREST) { const d = (n.r - q.r) ** 2 + (n.g - q.g) ** 2 * 1.4 + (n.b - q.b) ** 2; if (d < v) { v = d; best = n; } } q.lerp(best, k).convertSRGBToLinear(); done.set(key, q); } c.setXYZ(i, q.r, q.g, q.b); } return g; }
/** One shared material for every painted toy: fewer programs, fewer state changes */
export const PAINT = painted(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide }), 1, 1.5, true);

/** Builds a toy from simple shapes and merges it into a single mesh */
export class Kit {
  /** a kit for something on the head */
  static top() { const k = new Kit(); k.head = true; return k; }
  /** fine = for portraits and postcards; the world on the globe uses fewer points */
  static fine = false;
  parts: THREE.BufferGeometry[] = []; /** part of a head (see dye.ts) */ head = false;
  add(g: THREE.BufferGeometry, c: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute("uv"); q.rotateX(rx); q.rotateY(ry); q.rotateZ(rz); q.translate(x, y, z);
    const k = new THREE.Color(dye(c, this.head)), n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); q.setAttribute("color", new THREE.BufferAttribute(a, 3)); this.parts.push(q); return this;
  }
  box(w: number, h: number, d: number, c: string, x = 0, y = 0, z = 0, ry = 0) { return this.add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), c, x, y, z, 0, ry); }
  cyl(a: number, b: number, h: number, c: string, x = 0, y = 0, z = 0, seg = Kit.fine ? 18 : 12) { return this.add(new THREE.CylinderGeometry(a, b, h, seg).translate(0, h / 2, 0), c, x, y, z); }
  cone(r: number, h: number, c: string, x = 0, y = 0, z = 0, seg = Kit.fine ? 16 : 10, ry = 0) { return this.add(new THREE.ConeGeometry(r, h, seg).translate(0, h / 2, 0), c, x, y, z, 0, ry); }
  ball(r: number, c: string, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) { return this.add(new THREE.SphereGeometry(r, ...((r < 0.05 ? (Kit.fine ? [8, 6] : [6, 4]) : Kit.fine ? [16, 12] : [10, 7]) as [number, number])).scale(sx, sy, sz), c, x, y, z); }
  /** a round bar from a to b */
  bar(a: number[], b: number[], r: number, c: string, r2 = r, seg = 8) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r2, r, d.length(), seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); A.add(B).multiplyScalar(0.5); return this.add(g, c, A.x, A.y, A.z); }
  /** Tints the part added last, point by point: f gives a color and how much of it */
  tint(f: (x: number, y: number, z: number) => [string, number]) { const g = this.parts.at(-1)!, p = g.attributes.position, c = g.attributes.color, a = new THREE.Color(), b = new THREE.Color(); for (let i = 0; i < p.count; i++) { const [k, t] = f(p.getX(i), p.getY(i), p.getZ(i)); if (t <= 0) continue; a.fromBufferAttribute(c as THREE.BufferAttribute, i).lerp(b.set(dyeInto(k, this.head)), Math.min(1, t)); c.setXYZ(i, a.r, a.g, a.b); } return this; }
  /** Puts a finished toy into this one, turned by ry and moved */
  join(o: Kit, x: number, y: number, z: number, ry = 0, s = 1) { const m = new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(s, s, s)).setPosition(x, y, z); for (const g of o.parts) this.parts.push(g.applyMatrix4(m)); return this; }
  get empty() { return !this.parts.length; }
  top() { return Math.max(...this.parts.map((p) => { p.computeBoundingBox(); return p.boundingBox!.max.y; })); }
  lift(y: number) { for (const p of this.parts) p.translate(0, y, 0); }
  /** own = people keep their own colours */
  mesh(own = false) { const g = mergeGeometries(this.parts), m = new THREE.Mesh(own ? g : soften(g), PAINT); m.castShadow = m.receiveShadow = true; return m; }
}
