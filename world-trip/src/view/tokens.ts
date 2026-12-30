import * as THREE from "three";
import type { Mode } from "../core/types.ts";
import { sfx } from "../audio.ts";
import { site, wide } from "./board.ts";
import { between, drive, rideWay, SPOT, trail } from "./paths.ts";
import { ease, SHOT, type Stage } from "./stage.ts";
import { CHARA, limbs, makeTraveler } from "./travelers.ts";
import { MODE } from "./look.ts";
import { SEAT, vehicle } from "./vehicles.ts";

const S = 1.42, NEAR = [[-0.27, 0.16], [0.27, 0.16], [-0.27, -0.24], [0.27, -0.24]], WIDE = [[-0.46, 0.2], [0.46, 0.2], [-0.32, -0.36], [0.32, -0.36]];
/** The travelers on the map: where they stand, how they face, hop, ride and cheer */
export class Tokens {
  private stage: Stage; list: THREE.Group[] = []; private at: number[] = []; private yaw: number[] = []; private t = 0; active = -1; private busy = -1; private mark = new THREE.Group(); private ring: THREE.Mesh; private ink = new THREE.MeshBasicMaterial({ color: "#fff", toneMapped: false });
  constructor(stage: Stage) { this.stage = stage; this.ring = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.04, 8, 40).rotateX(Math.PI / 2), this.ink); this.mark.add(this.ring, new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.24, 4).rotateX(Math.PI), this.ink)); this.mark.visible = false; stage.scene.add(this.mark); stage.every((dt) => this.idle(dt)); }
  private plates: (THREE.Group | null)[] = [];
  /** Round picture above the head, for people who chose one. undefined = no picture. */
  picture(p: number, url?: string) {
    this.unplate(p); const g = this.list[p]; if (!url || !g) return; const img = new Image(), o = new THREE.Group(), q = CHARA[this.who[p]]; this.plates[p] = o; img.onload = () => { if (this.plates[p] !== o) return; const c = document.createElement("canvas"); c.width = c.height = 128; c.getContext("2d")!.drawImage(img, 0, 0, 128, 128); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const ring = new THREE.Mesh(new THREE.CircleGeometry(0.33, 36), new THREE.MeshBasicMaterial({ color: q.color, toneMapped: false })), pic = new THREE.Mesh(new THREE.CircleGeometry(0.285, 36).translate(0, 0, 0.01), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false })); ring.frustumCulled = pic.frustumCulled = false; o.add(ring, pic); this.stage.scene.add(o); }; img.src = url;
  }
  private unplate(p: number) { const o = this.plates[p]; if (!o) return; this.stage.scene.remove(o); o.children.forEach((m) => { const x = m as THREE.Mesh, y = x.material as THREE.MeshBasicMaterial; x.geometry.dispose(); y.map?.dispose(); y.dispose(); }); this.plates[p] = null; }
  private who: number[] = [];
  /** two travelers trade places */
  async swap(p: number, q: number, a: number, b: number) { const g = this.list[p], k = this.list[q], x = g.position.clone(), y = k.position.clone(); this.at[p] = b; this.at[q] = a; await this.stage.tween(0.9, (t) => { const e = ease.io(t), up = Math.sin(t * Math.PI) * 2.4; g.position.lerpVectors(x, y, e); k.position.lerpVectors(y, x, e); g.position.y += up; k.position.y += up * 0.7; g.rotation.y = this.yaw[p] + e * Math.PI * 4; k.rotation.y = this.yaw[q] - e * Math.PI * 4; }); this.layout(); }
  setup(charas: number[], pos: number[]) { this.clear(); this.who = [...charas]; this.list = charas.map((c) => { const g = makeTraveler(c); g.traverse((o) => (o.frustumCulled = false)); this.stage.scene.add(g); return g; }); this.at = [...pos]; this.yaw = charas.map(() => 0); this.layout(); }
  private crowd(p: number) { return this.at.filter((x) => x === this.at[p]).length > 1; }
  private size(p: number) { return this.crowd(p) && !wide(this.at[p]) ? S * 0.78 : S; }
  private spot(p: number) { const id = this.at[p], o = !this.crowd(p) ? [0, 0] : wide(id) ? WIDE[p] : NEAR[p]; return SPOT[id].clone().add(new THREE.Vector3(o[0], 0, o[1])); }
  layout(except = -1) { this.list.forEach((g, p) => { if (p === except) return; g.position.copy(this.spot(p)); g.rotation.set(0, this.yaw[p], 0); g.scale.setScalar(this.size(p)); this.pose(g, 0); }); }
  pos(p: number) { return () => this.list[p].position; }
  /** turn toward a point, so the traveler looks where they are going */
  async face(p: number, to: THREE.Vector3, sec = 0.2) { const g = this.list[p], a = this.yaw[p], d = Math.atan2(to.x - g.position.x, to.z - g.position.z); const b = a + Math.atan2(Math.sin(d - a), Math.cos(d - a)); this.yaw[p] = b; await this.stage.tween(sec, (t) => (g.rotation.y = a + (b - a) * ease.out(t))); }
  /** turn round to the camera */
  toCamera(p: number, turn = 0) { const g = this.list[p]; return this.face(p, new THREE.Vector3(g.position.x + Math.sin(turn), 0, g.position.z + Math.cos(turn)), 0.3); }
  private pose(g: THREE.Object3D, up: number) { const l = limbs(g); l.arms.forEach((a, i) => a.rotation.set(-up * 0.5, 0, (i ? 1 : -1) * up * 2.1)); l.legs.forEach((a, i) => (a.rotation.x = (i ? -1 : 1) * up * 0.75)); l.head.rotation.x = -up * 0.16; }
  /** crouch, jump along the road, land with a squash */
  async hop(p: number, from: number, to: number, i: number, land: (k: number) => void) {
    const g = this.list[p], way = between(from, to), shift = g.position.clone().sub(way.at(0)); this.busy = p; this.at[p] = to; if (this.at.includes(from)) this.layout(p); const squash = (y: number) => g.scale.set(S * (1 + (1 - y) * 0.6), S * y, S * (1 + (1 - y) * 0.6)), e = way.at(1).sub(way.at(0)), a = this.yaw[p], d = Math.atan2(e.x, e.z), b = a + Math.atan2(Math.sin(d - a), Math.cos(d - a)); this.yaw[p] = b;
    await this.stage.tween(0.06, (t) => { squash(1 - 0.2 * t); g.rotation.y = a + (b - a) * t; }); sfx.hop(i);
    await this.stage.tween(0.3, (t) => { const h = Math.sin(t * Math.PI); way.at(t, g.position).addScaledVector(shift, 1 - t); g.position.y += h * 0.85; squash(0.8 + 0.34 * Math.min(1, t * 5) - 0.14 * t); this.pose(g, h); });
    g.position.copy(SPOT[to]); this.pose(g, 0); await this.stage.tween(0.1, (t) => { const k = Math.sin(t * Math.PI); squash(1 - k * 0.26); land(k); }); g.scale.setScalar(S); this.busy = -1;
  }
  settle() { this.layout(); }
  /** climb in, ride along the real line, climb out */
  async ride(p: number, mode: Mode, from: number, to: number) {
    const g = this.list[p], w = rideWay(mode, from, to), v = vehicle(mode), [sy, sz] = SEAT[mode], level = mode === "balloon", big = mode === "balloon" ? 1.25 : 1.5, line = trail(w, MODE[mode].color, 0.07, true, 0.06); this.stage.scene.add(v, line); this.busy = p; const a = g.position.clone(); drive(v, w, 0.002, level); v.scale.setScalar(0.01);
    await this.stage.tween(0.35, (t) => { v.scale.setScalar(big * ease.out(t)); g.position.copy(a); g.position.y += Math.sin(t * Math.PI) * 0.8 + sy * big * t; g.scale.setScalar(S * (1 - 0.35 * t)); }); (mode === "plane" ? sfx.jet : mode === "ferry" ? sfx.horn : mode === "train" ? sfx.whistle : sfx.card)(); this.at[p] = to; if (this.at.includes(from)) this.layout(p);
    const d = SPOT[to].clone().sub(SPOT[from]); this.stage.shot(() => v.position, { ...SHOT.ride, yaw: lean(d) }); const up = new THREE.Vector3();
    await this.stage.tween(Math.min(3.2, 1.3 + w.len * 0.075), (t) => { const e = 0.002 + ease.io(t) * 0.996; drive(v, w, e, level); if (level) v.position.y += Math.sin(t * 9) * 0.05; (line.material as THREE.ShaderMaterial).uniforms.time.value = t * 4; g.quaternion.copy(v.quaternion); up.set(0, sy * big, sz * big).applyQuaternion(v.quaternion); g.position.copy(v.position).add(up); });
    this.yaw[p] = 0; const b = g.position.clone(), c = this.spot(p); g.rotation.set(0, 0, 0); await this.stage.tween(0.35, (t) => { v.scale.setScalar(Math.max(0.01, big * (1 - ease.out(t)))); g.position.copy(b).lerp(c, t); g.position.y += Math.sin(t * Math.PI) * 0.7; g.scale.setScalar(S * (0.65 + 0.35 * t)); }); this.stage.scene.remove(v, line); line.geometry.dispose(); (line.material as THREE.Material).dispose(); (v.children[0] as THREE.Mesh).geometry.dispose(); this.busy = -1; this.layout();
  }
  async cheer(p: number, sec = 1) { const g = this.list[p], y = limbs(g).inner; await this.stage.tween(sec, (t) => { const h = Math.abs(Math.sin(t * Math.PI * 3)); y.position.y = h * 0.34; y.rotation.y = ease.io(t) * Math.PI * 2; this.pose(g, 0.55 + h * 0.45); }); y.position.y = y.rotation.y = 0; this.pose(g, 0); }
  async slump(p: number) { const l = limbs(this.list[p]); await this.stage.tween(0.7, (t) => { const k = Math.sin(t * Math.PI); l.head.rotation.x = k * 0.5; l.inner.scale.y = 1 - k * 0.1; }); }
  private idle(dt: number) {
    this.t += dt; this.list.forEach((g, p) => { const q = limbs(g).inner; q.scale.y = 1 + Math.sin(this.t * (p === this.active ? 5 : 2.4) + p) * (p === this.active ? 0.022 : 0.012); if (p !== this.busy && q.position.y === 0) limbs(g).head.rotation.z = Math.sin(this.t * 1.3 + p * 1.7) * 0.07; });
    this.plates.forEach((o, p) => { const g = this.list[p]; if (!o || !g) return; o.position.copy(g.position); o.position.y += g.scale.y * 1.28 + 0.3; o.quaternion.copy(this.stage.camera.quaternion); });
    const a = this.list[this.active]; this.mark.visible = !!a; if (a) { this.mark.position.copy(a.position); this.ring.visible = this.busy < 0; this.ring.position.y = 0.04; this.ring.scale.setScalar((a.scale.x / S) * (1.15 + Math.sin(this.t * 4) * 0.06)); const c = this.mark.children[1]; c.position.y = a.scale.y * 1.32 + (this.plates[this.active] ? 0.78 : 0.12) + Math.sin(this.t * 5) * 0.06; c.rotation.y = this.t * 2; c.scale.setScalar(Math.max(1, this.stage.dist * 0.05)); }
  }
  setActive(p: number, chara = 0) { this.active = p; if (p >= 0) this.ink.color.set(CHARA[chara].color); }
  clear() { this.plates.forEach((_, p) => this.unplate(p)); this.plates = []; this.active = this.busy = -1; this.list.forEach((g) => { this.stage.scene.remove(g); g.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); }); this.list = []; }
}
/** The camera turns a little toward the way ahead, never more than 25 degrees */
export const lean = (d: THREE.Vector3) => { const l = Math.hypot(d.x, d.z); return l < 0.01 ? 0 : -0.42 * (d.x / l); };
/** Between a place and its landmark: the centre of an event close-up */
export const scene = (id: number, who: THREE.Vector3) => { const s = site(id); return s.setY(s.y + 0.45).lerp(who.clone().setY(who.y + 0.5), 0.5); };
