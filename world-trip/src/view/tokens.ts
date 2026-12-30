import * as THREE from "three";
import { TRACK } from "../core/board.ts";
import { aimPlane, arcMesh, big, flightArc, spaceAt, spaceN, TOP } from "./board.ts";
import { CLOSE, ease, FULL, type Stage } from "./stage.ts";
import { CHARA, limbs, makePlane, makeTraveler } from "./travelers.ts";
import { sfx } from "../audio.ts";

const S = 1.84, OFF = [[-0.29, 0.2], [0.29, 0.2], [-0.29, -0.24], [0.29, -0.24]], HOME = [[-0.66, -0.06], [-0.24, 0.3], [0.24, 0.3], [0.68, -0.06]];
/** The travelers on the board: where they stand, how they face, hop, fly and cheer */
export class Tokens {
  private stage: Stage; list: THREE.Group[] = []; private at: number[] = []; private t = 0; active = -1; private busy = -1; private mark = new THREE.Group(); private ring: THREE.Mesh; private ink = new THREE.MeshBasicMaterial({ color: "#fff", toneMapped: false });
  constructor(stage: Stage) { this.stage = stage; this.ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 8, 40).rotateX(Math.PI / 2), this.ink); const c = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.2, 4).rotateX(Math.PI), this.ink); c.name = "arrow"; this.mark.add(this.ring, c); this.mark.visible = false; stage.scene.add(this.mark); stage.every((dt) => this.idle(dt)); }
  setup(charas: number[], pos: number[]) { this.clear(); this.list = charas.map((c) => { const g = makeTraveler(c); this.stage.scene.add(g); return g; }); this.at = [...pos]; this.layout(); }
  private size(p: number) { return big(this.at[p]) ? S * 0.9 : this.at.filter((x) => x === this.at[p]).length > 1 ? S * 0.76 : S; }
  private spot(p: number) {
    const id = this.at[p], n = spaceN(id), many = this.at.filter((x) => x === id).length > 1, north = new THREE.Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize(), east = new THREE.Vector3().crossVectors(north, n).normalize(), o = big(id) ? HOME[p] : many ? OFF[p] : [0, 0];
    return n.multiplyScalar(TOP).addScaledVector(east, o[0]).addScaledVector(north, o[1]);
  }
  /** Stand on the planet, looking along dir (default: south, toward the camera) */
  private face(g: THREE.Object3D, pos: THREE.Vector3, dir?: THREE.Vector3) { const n = pos.clone().normalize(), f = (dir ?? new THREE.Vector3(0, -1, 0)).clone(); f.addScaledVector(n, -f.dot(n)).normalize(); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(n, f), n, f)); g.position.copy(pos); }
  layout(except = -1) { this.list.forEach((g, p) => { if (p !== except) { this.face(g, this.spot(p)); g.scale.setScalar(this.size(p)); this.pose(g, 0); } }); }
  pos(p: number) { return () => this.list[p].position; }
  private pose(g: THREE.Object3D, up: number, swing = 0) { const l = limbs(g); l.arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.set(-up * 0.5 + swing * s, 0, s * up * 2.1); }); l.legs.forEach((a, i) => (a.rotation.x = (i ? -1 : 1) * up * 0.75 - swing * (i ? 1 : -1) * 0.8)); l.head.rotation.x = -up * 0.16; }
  /** crouch, jump along the walkway, land with a squash */
  async hop(p: number, from: number, to: number, i: number, land: (k: number) => void) {
    const g = this.list[p], a = g.position.clone(), seg = to === (from + 1) % TRACK.length ? TRACK[from] : [...TRACK[to]].reverse(), back = to !== (from + 1) % TRACK.length, line = seg.map((v) => new THREE.Vector3(...v)), start = line[0].clone().multiplyScalar(TOP), shift = a.clone().sub(start), dir = line.at(-1)!.clone().sub(line[0]); if (back) dir.negate();
    this.busy = p; this.at[p] = to; if (this.at.includes(from)) this.layout(p); const squash = (y: number) => g.scale.set(S * (1 + (1 - y) * 0.6), S * y, S * (1 + (1 - y) * 0.6));
    this.face(g, a, dir); await this.stage.tween(0.07, (t) => squash(1 - 0.2 * t)); sfx.hop(i);
    await this.stage.tween(0.34, (t) => { const u = t * (line.length - 1), k = Math.min(line.length - 2, Math.floor(u)), q = line[k].clone().lerp(line[k + 1], u - k).normalize(), h = Math.sin(t * Math.PI); this.face(g, q.multiplyScalar(TOP + h * 0.95).addScaledVector(shift, 1 - t), dir); squash(0.8 + 0.34 * Math.min(1, t * 5) - 0.14 * t); this.pose(g, h); });
    this.face(g, spaceAt(to), dir); this.pose(g, 0); await this.stage.tween(0.13, (t) => { const k = Math.sin(t * Math.PI); squash(1 - k * 0.26); land(k); }); g.scale.setScalar(S); this.busy = -1;
  }
  settle() { this.layout(); }
  async fly(p: number, to: number, chara: number) {
    const g = this.list[p], a = g.position.clone(), arc = flightArc(a, spaceN(to), TOP + 0.35, TOP + 0.35, 1.0 + a.angleTo(spaceN(to)) * 0.8), color = CHARA[chara].color, plane = makePlane(color), trail = arcMesh(arc.at, arc.w * TOP * 1.3, color, 0.06), off = this.stage.every((dt) => trail.tick(dt)); plane.scale.setScalar(1.5); this.stage.scene.add(trail.group, plane); this.busy = p; this.at[p] = to; sfx.jet(); this.stage.shot(() => plane.position, FULL, 0.55);
    limbs(g).legs.forEach((l) => (l.rotation.x = -1.35)); limbs(g).arms.forEach((l, i) => l.rotation.set(-0.4, 0, (i ? 1 : -1) * 1.9)); g.scale.setScalar(S * 0.72);
    await this.stage.tween(1.5 + arc.w * 0.75, (t) => { const e = 0.001 + ease.io(t) * 0.998; aimPlane(plane, arc.at, e); g.quaternion.copy(plane.quaternion); g.position.copy(plane.position).addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(plane.quaternion), -0.02); });
    off(); this.stage.scene.remove(trail.group, plane); trail.free(); (plane.children[0] as THREE.Mesh).geometry.dispose(); this.busy = -1; this.layout(); this.stage.shot(this.pos(p), CLOSE);
  }
  async cheer(p: number, sec = 1) { const g = this.list[p], y = limbs(g).inner; await this.stage.tween(sec, (t) => { const h = Math.abs(Math.sin(t * Math.PI * 3)); y.position.y = h * 0.34; y.rotation.y = ease.io(t) * Math.PI * 2; this.pose(g, 0.55 + h * 0.45); }); y.position.y = y.rotation.y = 0; this.pose(g, 0); }
  /** everyone jumps for joy */
  party() { return Promise.all(this.list.map((_, i) => this.stage.wait(i * 0.08).then(() => this.cheer(i, 1.1)))); }
  private idle(dt: number) {
    this.t += dt; this.list.forEach((g, p) => { const q = limbs(g).inner; q.scale.y = 1 + Math.sin(this.t * (p === this.active ? 5 : 2.4) + p) * (p === this.active ? 0.022 : 0.012); if (p !== this.busy && q.position.y === 0) limbs(g).head.rotation.z = Math.sin(this.t * 1.3 + p * 1.7) * 0.07; });
    const a = this.list[this.active]; this.mark.visible = !!a; if (a) { this.mark.position.copy(a.position); this.mark.quaternion.copy(a.quaternion); this.ring.visible = this.busy < 0; this.ring.position.y = 0.03; this.ring.scale.setScalar((a.scale.x / S) * (1 + Math.sin(this.t * 4) * 0.06)); const c = this.mark.children[1]; c.position.y = a.scale.y * 1.32 + 0.1 + Math.sin(this.t * 5) * 0.06; c.rotation.y = this.t * 2; }
  }
  setActive(p: number, chara = 0) { this.active = p; if (p >= 0) this.ink.color.set(CHARA[chara].color); }
  clear() { this.active = this.busy = -1; this.list.forEach((g) => { this.stage.scene.remove(g); g.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); }); this.list = []; }
}
