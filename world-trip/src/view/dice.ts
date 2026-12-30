import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { ease, type Stage } from "./stage.ts";

const FACE = [3, 4, 1, 6, 2, 5], N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((v) => new THREE.Vector3(...v));
const PIP: Record<number, number[][]> = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] };
function pip(n: number) { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!; g.fillStyle = "#fffdf8"; g.fillRect(0, 0, 256, 256); g.fillStyle = n === 1 ? "#ff3b4e" : "#23364d"; for (const [x, y] of PIP[n]) { g.beginPath(); g.arc(128 + x * 58, 128 + y * 58, n === 1 ? 44 : 25, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

/** カメラの前に浮かぶサイコロ */
export class Dice {
  private stage: Stage; private box: THREE.Mesh[]; private spin = false;
  constructor(stage: Stage) { this.stage = stage;
    const geo = new RoundedBoxGeometry(0.4, 0.4, 0.4, 5, 0.075), mats = FACE.map((n) => new THREE.MeshStandardMaterial({ map: pip(n), roughness: 0.3 }));
    this.box = [0, 1].map(() => { const m = new THREE.Mesh(geo, mats); m.visible = false; m.renderOrder = 5; stage.camera.add(m); return m; });
    stage.every((dt) => { if (this.spin) this.box.forEach((b, i) => { b.rotation.x += dt * (8 + i); b.rotation.y += dt * (11 - i * 2); }); });
  }
  private home(i: number, n: number) { return new THREE.Vector3((i - (n - 1) / 2) * 0.6, this.stage.camera.aspect < 1 ? -0.72 : -0.56, -4); }
  /** 振る前の待ち。くるくる回り続ける */
  ready(n: number) { this.box.forEach((b, i) => { b.visible = i < n; b.scale.setScalar(1); b.position.copy(this.home(i, n)); }); this.spin = true; }
  hide() { this.spin = false; this.box.forEach((b) => (b.visible = false)); }
  async roll(v: number[]) {
    this.ready(v.length); await this.stage.tween(0.4, (t) => this.box.forEach((b, i) => { b.position.copy(this.home(i, v.length)); b.position.y += Math.sin(t * Math.PI) * 0.34; })); this.spin = false;
    const from = this.box.map((b) => b.quaternion.clone()), to = v.map((x, i) => { const n = N[FACE.indexOf(x)], q = new THREE.Quaternion().setFromUnitVectors(n, N[4]); return new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2, i ? 0.2 : -0.2, 0)).multiply(q); });
    await this.stage.tween(0.34, (t) => v.forEach((_, i) => { this.box[i].quaternion.slerpQuaternions(from[i], to[i], ease.out(t)); this.box[i].scale.setScalar(1 + Math.sin(t * Math.PI) * 0.3); })); await this.stage.wait(0.55);
  }
  async away() { await this.stage.tween(0.18, (t) => this.box.forEach((b) => b.scale.setScalar(Math.max(0.001, 1 - t)))); this.hide(); }
}
