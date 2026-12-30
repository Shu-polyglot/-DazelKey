import * as THREE from "three";
import { R } from "./globe.ts";
import { spaceAt, spaceH, spaceN } from "./board.ts";
import { makePiece, makePlane, CHARA } from "./pieces.ts";
import { ease, type Stage } from "./stage.ts";
import { sfx } from "../audio.ts";

const OFF = [[-0.2, 0.13], [0.2, 0.13], [-0.2, -0.17], [0.2, -0.17]];
/** 盤の上のコマ。向き・ならび・ジャンプ */
export class Tokens {
  private stage: Stage; list: THREE.Group[] = []; private at: number[] = []; private t = 0; active = -1; private ring: THREE.Mesh;
  constructor(stage: Stage) { this.stage = stage; this.ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 8, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false })); this.ring.visible = false; stage.scene.add(this.ring); stage.every((dt) => this.idle(dt)); }
  setup(charas: number[], pos: number[]) { this.list.forEach((g) => this.stage.scene.remove(g)); this.list = charas.map((c) => { const g = makePiece(c); g.scale.setScalar(0.98); this.stage.scene.add(g); return g; }); this.at = [...pos]; this.layout(); }
  private spot(p: number, id = this.at[p]) {
    const n = spaceN(id), mates = this.at.filter((x) => x === id).length, north = new THREE.Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize(), east = new THREE.Vector3().crossVectors(north, n).normalize(), o = mates > 1 ? OFF[p] : [0, 0];
    return n.multiplyScalar(spaceH(id)).addScaledVector(east, o[0] * 1.35).addScaledVector(north, o[1] * 1.35);
  }
  private face(g: THREE.Group, pos: THREE.Vector3, dir?: THREE.Vector3) { const n = pos.clone().normalize(), f = (dir ?? new THREE.Vector3(0, -1, 0)).clone(); f.addScaledVector(n, -f.dot(n)).normalize(); const x = new THREE.Vector3().crossVectors(n, f); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, n, f)); g.position.copy(pos); }
  layout(except = -1) { this.list.forEach((g, p) => { if (p !== except) { this.face(g, this.spot(p)); g.scale.setScalar(this.at.filter((x) => x === this.at[p]).length > 1 ? 0.8 : 0.98); } }); }
  pos(p: number) { return () => this.list[p].position; }
  async hop(p: number, from: number, to: number, i: number, land: (k: number) => void) {
    const g = this.list[p], a = g.position.clone(), b = spaceAt(to), na = a.clone().normalize(), nb = b.clone().normalize(), ha = a.length(), hb = b.length(), w = na.angleTo(nb), s = Math.sin(w), dir = nb.clone().sub(na); this.at[p] = to; g.scale.setScalar(0.98); if (this.at.includes(from)) this.layout(p); sfx.hop(i);
    await this.stage.tween(0.3 + w * 0.35, (t) => { const n = na.clone().multiplyScalar(Math.sin((1 - t) * w) / s).addScaledVector(nb, Math.sin(t * w) / s).normalize(); this.face(g, n.multiplyScalar(ha + (hb - ha) * t + Math.sin(t * Math.PI) * (0.55 + w * 1.4)), dir); g.scale.set(0.98 - Math.sin(t * Math.PI) * 0.08, 0.98 + Math.sin(t * Math.PI) * 0.14, 0.98 - Math.sin(t * Math.PI) * 0.08); });
    await this.stage.tween(0.09, (t) => { const k = Math.sin(t * Math.PI); g.scale.set(0.98 + k * 0.14, 0.98 - k * 0.2, 0.98 + k * 0.14); land(k); });
  }
  hideRing() { this.ring.visible = false; }
  settle(p: number) { this.layout(); void p; }
  async fly(p: number, to: number, chara: number) {
    const g = this.list[p], a = g.position.clone().normalize(), b = spaceN(to), w = Math.max(0.05, a.angleTo(b)), pl = makePlane(CHARA[chara].color); pl.scale.setScalar(1.5); this.stage.scene.add(pl); g.visible = false; sfx.jet(); const ax = new THREE.Vector3().crossVectors(a, b); if (ax.lengthSq() < 1e-8) ax.set(0, 1, 0); ax.normalize(); this.at[p] = to;
    const place = (t: number) => { const n = a.clone().applyAxisAngle(ax, w * t); return n.multiplyScalar(R + 0.4 + Math.sin(t * Math.PI) * 2.6); }; this.stage.shot(() => pl.position, 17, 0.55);
    await this.stage.tween(1.1 + w * 0.5, (t) => { const e = ease.io(t), q = place(e), d = place(Math.min(1, e + 0.01)).sub(place(Math.max(0, e - 0.01))).normalize(), up = q.clone().normalize(), x = new THREE.Vector3().crossVectors(up, d).normalize(); pl.position.copy(q); pl.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, new THREE.Vector3().crossVectors(d, x), d)); });
    this.stage.scene.remove(pl); g.visible = true; this.layout(); this.stage.shot(this.pos(p), 10.5);
  }
  async cheer(p: number) { const y = this.list[p].getObjectByName("inner")!; await this.stage.tween(0.9, (t) => { y.position.y = Math.abs(Math.sin(t * Math.PI * 3)) * 0.45; y.rotation.y = ease.io(t) * Math.PI * 2; }); y.position.y = y.rotation.y = 0; }
  private idle(dt: number) { this.t += dt; this.list.forEach((g, p) => { const q = g.getObjectByName("inner")!; if (p === this.active) q.scale.y = 1 + Math.sin(this.t * 5) * 0.025; else q.scale.y = 1; }); const a = this.list[this.active]; this.ring.visible = !!a && a.visible; if (a) { this.ring.position.copy(a.position); this.ring.quaternion.copy(a.quaternion); this.ring.scale.setScalar(1 + Math.sin(this.t * 4) * 0.07); } }
  clear() { this.active = -1; this.list.forEach((g) => this.stage.scene.remove(g)); this.list = []; }
}
