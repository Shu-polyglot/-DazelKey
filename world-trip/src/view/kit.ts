import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { clad, edged, guess, lay, seg as S } from "./matter.ts";

/** One shared material for everything that is built from shapes: wood, stone, roofs, cloth, skin. See matter.ts */
export const PAINT = clad(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, envMapIntensity: 0.7 }));
const HSL = { h: 0, s: 0, l: 0 }, X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const jit = (n: number) => { const x = Math.sin(n * 91.7 + 3.1) * 43758.5; return x - Math.floor(x); };

/** Builds a thing from simple shapes and merges it into a single mesh */
export class Kit {
  private parts: THREE.BufferGeometry[] = []; private no = 0;
  /** colour -> material; what is missing is guessed from the colour */
  of = new Map<string, number>(); /** what everything else is made of */ base: number | null = null; /** 1 = colours as they are; less = calmer, for the world */ calm = 0.7; /** height of the ground it stands on */ floor = 0; /** how different single parts of one colour are */ vary = 0.14;
  /** page = what it is made of, along = direction of the grain (long side if missing) */
  add(g: THREE.BufferGeometry, c: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, page = this.of.get(c) ?? this.base ?? guess(c), along?: THREE.Vector3) {
    let dir = along?.clone() ?? null; if (!dir && page === 1) { g.computeBoundingBox(); const s = g.boundingBox!.getSize(new THREE.Vector3()); dir = (s.x > s.y && s.x > s.z ? X : s.z > s.y ? Z : Y).clone(); } dir?.applyAxisAngle(X, rx).applyAxisAngle(Y, ry).applyAxisAngle(Z, rz);
    const q = g.index ? g.toNonIndexed() : g; q.rotateX(rx); q.rotateY(ry); q.rotateZ(rz); q.translate(x, y, z); lay(q, page, dir, this.floor, this.no++);
    const k = new THREE.Color(c), n = q.attributes.position.count, a = new Float32Array(n * 3); if (this.calm < 1) { k.getHSL(HSL, THREE.SRGBColorSpace); k.setHSL(HSL.h, HSL.s * this.calm * (HSL.h > 0.64 && HSL.h < 0.9 ? 0.62 : 1), HSL.l * 0.92, THREE.SRGBColorSpace); } k.multiplyScalar(1 + (jit(this.no) - 0.5) * this.vary * 2); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); q.setAttribute("color", new THREE.BufferAttribute(a, 3)); this.parts.push(q); return this;
  }
  box(w: number, h: number, d: number, c: string, x = 0, y = 0, z = 0, ry = 0, page?: number) { return this.add(edged(new THREE.BoxGeometry(w, h, d), w, h, d).translate(0, h / 2, 0), c, x, y, z, 0, ry, 0, page); }
  /** a flat picture on a wall: window, door */
  pane(w: number, h: number, c: string, page: number, x: number, y: number, z: number, ry = 0) { return this.add(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), c, x, y, z, 0, ry, 0, page); }
  cyl(a: number, b: number, h: number, c: string, x = 0, y = 0, z = 0, seg = 18) { const r = Math.max(a, b); return this.add(new THREE.CylinderGeometry(a, b, h, S(Math.min(seg, r < 0.05 ? 5 : r < 0.12 ? 7 : r < 0.3 ? 10 : 20))).translate(0, h / 2, 0), c, x, y, z); }
  cone(r: number, h: number, c: string, x = 0, y = 0, z = 0, seg = 16, ry = 0) { return this.add(new THREE.ConeGeometry(r, h, S(Math.min(seg, r < 0.06 ? 5 : r < 0.2 ? 8 : 14))).translate(0, h / 2, 0), c, x, y, z, 0, ry); }
  ball(r: number, c: string, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) { return this.add(new THREE.SphereGeometry(r, S(r < 0.05 ? 6 : r < 0.14 ? 9 : 14, 5), S(r < 0.05 ? 4 : r < 0.14 ? 6 : 10, 3)).scale(sx, sy, sz), c, x, y, z); }
  /** a round bar from a to b */
  bar(a: number[], b: number[], r: number, c: string, r2 = r, seg = 8) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r2, r, d.length(), S(Math.min(seg, r < 0.03 ? 4 : r < 0.06 ? 6 : 9), 3), 1, r < 0.03); d.normalize(); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d)); A.add(B).multiplyScalar(0.5); return this.add(g, c, A.x, A.y, A.z, 0, 0, 0, undefined, d); }
  /** Tints the part added last, point by point: f gives a color and how much of it */
  tint(f: (x: number, y: number, z: number) => [string, number]) { const g = this.parts.at(-1)!, p = g.attributes.position, c = g.attributes.color, a = new THREE.Color(), b = new THREE.Color(); for (let i = 0; i < p.count; i++) { const [k, t] = f(p.getX(i), p.getY(i), p.getZ(i)); if (t <= 0) continue; a.fromBufferAttribute(c as THREE.BufferAttribute, i).lerp(b.set(k), Math.min(1, t)); c.setXYZ(i, a.r, a.g, a.b); } return this; }
  /** Puts a finished thing into this one, turned by ry and moved */
  join(o: Kit, x: number, y: number, z: number, ry = 0, s = 1, sy = s) { const m = new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(s, sy, s)).setPosition(x, y, z); for (const g of o.parts) this.parts.push(g.applyMatrix4(m)); return this; }
  get empty() { return !this.parts.length; }
  top() { return Math.max(...this.parts.map((p) => { p.computeBoundingBox(); return p.boundingBox!.max.y; })); }
  lift(y: number) { for (const p of this.parts) p.translate(0, y, 0); }
  mesh() { const m = new THREE.Mesh(mergeGeometries(this.parts), PAINT); m.castShadow = m.receiveShadow = true; return m; }
}
