import { PACE } from "../pace.ts";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Stage } from "./stage.ts";

const FACE = [3, 4, 1, 6, 2, 5], N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((v) => new THREE.Vector3(...v));
const PIP: Record<number, number[][]> = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] };
/** The die lies on an imaginary table seen from above, tipped a little toward the viewer */
const TABLE = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.95, 0, 0)), UP = new THREE.Vector3(0, 1, 0), S = 0.62;

/** A real 3D die. It is thrown in, bounces twice while tumbling, and comes to rest on the rolled number. */
export class Dice {
  private stage: Stage; private die = new THREE.Group(); private shade: THREE.Mesh; private idle = false; private t = 0;
  constructor(stage: Stage) {
    this.stage = stage; const mat = new THREE.MeshStandardMaterial({ color: "#fffdf7", roughness: 0.28 }), ink = new THREE.MeshStandardMaterial({ color: "#2b2350", roughness: 0.5 }), red = new THREE.MeshStandardMaterial({ color: "#ff5a45", roughness: 0.5 });
    this.die.add(new THREE.Mesh(new RoundedBoxGeometry(S, S, S, 5, 0.11), mat));
    const dot = new THREE.SphereGeometry(1, 16, 8), X = new THREE.Vector3(), Y = new THREE.Vector3(); // pips are real, slightly domed studs
    FACE.forEach((v, i) => { const n = N[i]; X.set(n.y || n.z ? 1 : 0, 0, n.x ? 1 : 0); Y.crossVectors(n, X); for (const [a, b] of PIP[v]) { const m = new THREE.Mesh(dot, v === 1 ? red : ink), r = v === 1 ? 0.105 : 0.062; m.scale.set(r, r, 0.012); m.quaternion.setFromUnitVectors(N[4], n); m.position.copy(n).multiplyScalar(S / 2).addScaledVector(X, a * 0.155).addScaledVector(Y, b * 0.155); this.die.add(m); } });
    const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!, q = g.createRadialGradient(32, 32, 4, 32, 32, 32); q.addColorStop(0, "rgba(30,20,70,.5)"); q.addColorStop(1, "rgba(30,20,70,0)"); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
    this.shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false })); this.shade.renderOrder = 4;
    for (const o of [this.die, this.shade]) o.traverse((x) => x.layers.set(1)); stage.camera.add(this.die, this.shade); this.hide(); stage.every((dt) => { this.t += dt; if (this.idle) this.set(0, 0.16 + Math.sin(this.t * 3) * 0.05, new THREE.Quaternion().setFromEuler(new THREE.Euler(this.t * 0.9, this.t * 1.3, 0))); });
  }
  /** x and height above the table, in die units */
  private set(x: number, y: number, q: THREE.Quaternion) {
    const o = this.stage.dicePoint(), up = UP.clone().applyQuaternion(TABLE); this.die.position.set(o.x + x, o.y, o.z).addScaledVector(up, y); this.die.quaternion.copy(TABLE).multiply(q);
    this.shade.position.set(o.x + x, o.y, o.z).addScaledVector(up, -S / 2); this.shade.quaternion.copy(TABLE).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2)); const k = 1.25 + y * 0.5; this.shade.scale.setScalar(k); (this.shade.material as THREE.MeshBasicMaterial).opacity = Math.max(0.15, 0.9 - y * 0.45);
  }
  ready() { this.die.visible = this.shade.visible = true; this.die.scale.setScalar(1); this.idle = true; }
  hide() { this.idle = false; this.die.visible = this.shade.visible = false; }
  /** the number on the top face right now (used by the tests) */
  get top(): number { const u = UP.clone().applyQuaternion(TABLE), q = this.die.quaternion; let best = 0, m = -2; N.forEach((n, i) => { const d = n.clone().applyQuaternion(q).dot(u); if (d > m) { m = d; best = FACE[i]; } }); return best; }
  async roll(v: number, bounce: () => void) {
    this.idle = false; this.die.visible = this.shade.visible = true; this.die.scale.setScalar(1);
    const n = N[FACE.indexOf(v)], rest = new THREE.Quaternion().setFromAxisAngle(UP, -0.35).multiply(new THREE.Quaternion().setFromUnitVectors(n, UP)), ax = new THREE.Vector3(0.75, 0.25 + Math.random() * 0.4, -0.65).normalize(), spin = Math.PI * 2 * (2 + Math.random() * 0.35), half = this.stage.diceRoom(), from = Math.random() < 0.5 ? half : -half;
    const hit = [0.42, 0.72, 0.9]; let k = 0;
    await this.stage.tween(PACE.dice[0], (t) => {
      const y = t < hit[0] ? 1.9 * (1 - (t / hit[0]) ** 2) : t < hit[1] ? 0.85 * (1 - (((t - hit[0]) / (hit[1] - hit[0])) * 2 - 1) ** 2) : t < hit[2] ? 0.26 * (1 - (((t - hit[1]) / (hit[2] - hit[1])) * 2 - 1) ** 2) : 0;
      if (k < 3 && t >= hit[k]) { k++; bounce(); } const left = (1 - Math.min(1, t / 0.93)) ** 1.6; this.set(from * (1 - t) ** 2.2, y, new THREE.Quaternion().setFromAxisAngle(ax, spin * left).multiply(rest));
    });
    await this.stage.tween(PACE.dice[1], (t) => this.die.scale.setScalar(1 + Math.sin(t * Math.PI) * 0.14)); await this.stage.wait(PACE.dice[2]);
  }
  async away() { await this.stage.tween(PACE.dice[3], (t) => { this.die.scale.setScalar(Math.max(0.001, 1 - t)); (this.shade.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - t); }); this.hide(); }
}
