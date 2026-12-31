import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** One shared material for every painted toy: fewer programs, fewer state changes */
export const PAINT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide });

/** Builds a toy from simple shapes and merges it into a single mesh */
export class Kit {
  private parts: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry, c: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute("uv"); q.rotateX(rx); q.rotateY(ry); q.rotateZ(rz); q.translate(x, y, z);
    const k = new THREE.Color(c), n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); q.setAttribute("color", new THREE.BufferAttribute(a, 3)); this.parts.push(q); return this;
  }
  box(w: number, h: number, d: number, c: string, x = 0, y = 0, z = 0, ry = 0) { return this.add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), c, x, y, z, 0, ry); }
  cyl(a: number, b: number, h: number, c: string, x = 0, y = 0, z = 0, seg = 18) { return this.add(new THREE.CylinderGeometry(a, b, h, seg).translate(0, h / 2, 0), c, x, y, z); }
  cone(r: number, h: number, c: string, x = 0, y = 0, z = 0, seg = 16, ry = 0) { return this.add(new THREE.ConeGeometry(r, h, seg).translate(0, h / 2, 0), c, x, y, z, 0, ry); }
  ball(r: number, c: string, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) { return this.add(new THREE.SphereGeometry(r, r < 0.05 ? 8 : 16, r < 0.05 ? 6 : 12).scale(sx, sy, sz), c, x, y, z); }
  /** a round bar from a to b */
  bar(a: number[], b: number[], r: number, c: string, r2 = r, seg = 8) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r2, r, d.length(), seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); A.add(B).multiplyScalar(0.5); return this.add(g, c, A.x, A.y, A.z); }
  /** Tints the part added last, point by point: f gives a color and how much of it */
  tint(f: (x: number, y: number, z: number) => [string, number]) { const g = this.parts.at(-1)!, p = g.attributes.position, c = g.attributes.color, a = new THREE.Color(), b = new THREE.Color(); for (let i = 0; i < p.count; i++) { const [k, t] = f(p.getX(i), p.getY(i), p.getZ(i)); if (t <= 0) continue; a.fromBufferAttribute(c as THREE.BufferAttribute, i).lerp(b.set(k), Math.min(1, t)); c.setXYZ(i, a.r, a.g, a.b); } return this; }
  /** Puts a finished toy into this one, turned by ry and moved */
  join(o: Kit, x: number, y: number, z: number, ry = 0, s = 1) { const m = new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(s, s, s)).setPosition(x, y, z); for (const g of o.parts) this.parts.push(g.applyMatrix4(m)); return this; }
  get empty() { return !this.parts.length; }
  top() { return Math.max(...this.parts.map((p) => { p.computeBoundingBox(); return p.boundingBox!.max.y; })); }
  lift(y: number) { for (const p of this.parts) p.translate(0, y, 0); }
  mesh() { const m = new THREE.Mesh(mergeGeometries(this.parts), PAINT); m.castShadow = m.receiveShadow = true; return m; }
}
