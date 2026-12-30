import * as THREE from "three";
import type { Mode } from "../core/types.ts";
import { sfx } from "../audio.ts";
import type { Look } from "../avatar.ts";
import { site, wide } from "./board.ts";
import { between, drive, rideWay, SPOT, trail } from "./paths.ts";
import { damp, ease, SHOT, type Stage } from "./stage.ts";
import { LOD } from "./matter.ts";
import { limbs, makeTraveler, type Limbs } from "./travelers.ts";
import { MODE } from "./look.ts";
import { SEAT, vehicle } from "./vehicles.ts";

/** Light on the ground around the traveler whose turn it is: a soft pool with one fine line, like a lantern */
function halo() { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!, q = g.createRadialGradient(128, 128, 20, 128, 128, 126); q.addColorStop(0, "rgba(255,255,255,.62)"); q.addColorStop(0.45, "rgba(255,255,255,.30)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, 256, 256); g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 2.5; g.beginPath(); g.arc(128, 128, 70, 0, 7); g.stroke(); g.lineWidth = 5; g.setLineDash([3, 33.6]); g.beginPath(); g.arc(128, 128, 80, 0, 7); g.stroke(); return new THREE.CanvasTexture(c); }
/** Size on the map: a little taller than a door, so the travelers are the first thing to see */
const S = 1.5, NEAR = [[-0.33, 0.2], [0.33, 0.2], [-0.33, -0.3], [0.33, -0.3]], WIDE = [[-0.5, 0.26], [0.5, 0.26], [-0.46, -0.46], [0.46, -0.46]];
/** The travelers on the map: where they stand, how they face, hop, ride and cheer */
export class Tokens {
  private stage: Stage; list: THREE.Group[] = []; private at: number[] = []; private yaw: number[] = []; private t = 0; active = -1; private busy = -1; private mark = new THREE.Group(); private ring: THREE.Mesh; private ink = new THREE.MeshBasicMaterial({ color: "#ffd98a", toneMapped: false });
  constructor(stage: Stage) { this.stage = stage; this.ring = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: halo(), color: "#ffc766", transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, fog: false })); this.ring.renderOrder = 3; this.mark.add(this.ring, new THREE.Mesh(new THREE.OctahedronGeometry(0.075).scale(0.75, 1.5, 0.75), this.ink)); this.mark.visible = false; stage.scene.add(this.mark); stage.every((dt) => this.idle(dt)); }
  /** two travelers trade places */
  async swap(p: number, q: number, a: number, b: number) { const g = this.list[p], k = this.list[q], x = g.position.clone(), y = k.position.clone(); this.at[p] = b; this.at[q] = a; await this.stage.tween(0.9, (t) => { const e = ease.io(t), up = Math.sin(t * Math.PI) * 2.4; g.position.lerpVectors(x, y, e); k.position.lerpVectors(y, x, e); g.position.y += up; k.position.y += up * 0.7; g.rotation.y = this.yaw[p] + e * Math.PI * 4; k.rotation.y = this.yaw[q] - e * Math.PI * 4; }); this.layout(); }
  setup(charas: number[], pos: number[], looks: (Look | undefined)[] = []) { this.clear(); LOD.k = this.stage.lite ? 0.55 : 0.9; this.list = charas.map((c, i) => { const g = makeTraveler(c, looks[i]); g.traverse((o) => (o.frustumCulled = false)); this.stage.scene.add(g); return g; }); LOD.k = 1; this.at = [...pos]; this.yaw = charas.map(() => 0); this.layout(); }
  private crowd(p: number) { return this.at.filter((x) => x === this.at[p]).length > 1; }
  private size(p: number) { return this.crowd(p) && !wide(this.at[p]) ? S * 0.78 : S; }
  private spot(p: number) { const id = this.at[p], o = !this.crowd(p) ? [0, 0] : wide(id) ? WIDE[p] : NEAR[p]; return SPOT[id].clone().add(new THREE.Vector3(o[0], 0, o[1])); }
  layout(except = -1) { this.list.forEach((g, p) => { if (p === except) return; g.position.copy(this.spot(p)); g.rotation.set(0, this.yaw[p], 0); g.scale.setScalar(this.size(p)); this.pose(g, 0); }); }
  pos(p: number) { return () => this.list[p].position; }
  /** turn toward a point, so the traveler looks where they are going */
  async face(p: number, to: THREE.Vector3, sec = 0.2) { const g = this.list[p], a = this.yaw[p], d = Math.atan2(to.x - g.position.x, to.z - g.position.z); const b = a + Math.atan2(Math.sin(d - a), Math.cos(d - a)); this.yaw[p] = b; await this.stage.tween(sec, (t) => (g.rotation.y = a + (b - a) * ease.out(t))); }
  /** turn round to the camera */
  toCamera(p: number, turn = 0) { const g = this.list[p]; return this.face(p, new THREE.Vector3(g.position.x + Math.sin(turn + this.stage.yaw), 0, g.position.z + Math.cos(turn + this.stage.yaw)), 0.3); }
  /** up = 0: standing. up = 1: both arms in the air */
  private pose(g: THREE.Object3D, up: number) { const l = limbs(g); l.arms.forEach((a, i) => a.rotation.set(-up * 0.4, 0, (i ? 1 : -1) * (l.rest + up * (2.5 - l.rest)))); l.elbows.forEach((e) => (e.rotation.x = -0.22 - up * 0.35)); l.legs.forEach((a, i) => (a.rotation.x = -up * (i ? 0.5 : 0.15))); l.knees.forEach((k, i) => (k.rotation.x = up * (i ? 0.95 : 0.3))); l.head.rotation.x = -up * 0.16; l.chest.rotation.set(0, 0, 0); l.inner.position.set(0, 0, 0); }
  /** One stride per space, so the feet keep pace with the ground: the leg on the ground moves back exactly as fast as the body goes on. c = 0..1 */
  private stride(l: Limbs, c: number, k: number) {
    const A = c * Math.PI * 2, swing = l.swing * k, arm = 0.6 * k; l.legs.forEach((g, i) => { const a = A + (i ? Math.PI : 0), up = Math.max(0, Math.cos(a)); g.rotation.x = -Math.sin(a) * swing - 0.05 * k; l.knees[i].rotation.x = (0.1 + up * 0.95) * k; });
    l.arms.forEach((g, i) => { const a = A + (i ? 0 : Math.PI); g.rotation.set(-Math.sin(a) * arm, 0, (i ? 1 : -1) * l.rest); l.elbows[i].rotation.x = -0.22 - (0.3 + 0.18 * Math.sin(a)) * k; });
    l.inner.position.y = Math.abs(Math.sin(A)) * 0.035 * k; l.inner.rotation.x = 0.05 * k; l.chest.rotation.y = Math.sin(A) * 0.11 * k; l.chest.rotation.z = 0; l.inner.rotation.z = Math.sin(A) * 0.05 * k; l.inner.position.x = 0; l.head.rotation.set(-0.03 * k, -Math.sin(A) * 0.08 * k, 0);
  }
  private gait = 0;
  /** walk along the road to the next space */
  async hop(p: number, from: number, to: number, i: number, land: (k: number) => void, sec = 0.9) {
    const g = this.list[p], l = limbs(g), way = between(from, to), shift = g.position.clone().sub(way.at(0)), first = i === 0, k0 = this.gait; this.busy = p; this.at[p] = to; if (this.at.includes(from)) this.layout(p); g.scale.setScalar(S); const e = way.at(0.5).sub(way.at(0)), a = this.yaw[p], d = Math.atan2(e.x, e.z), b = a + Math.atan2(Math.sin(d - a), Math.cos(d - a)); this.yaw[p] = b; sfx.hop(i);
    await this.stage.tween(sec, (t) => { const k = first ? Math.min(1, t * 4) : Math.max(k0, Math.min(1, t * 4)); const u = t + (ease.io(t) - t) * 0.55; way.at(u, g.position).addScaledVector(shift, (1 - t) ** 2); g.rotation.y = a + (b - a) * ease.out(Math.min(1, t * 2.4)); this.gait = k; this.stride(l, (u * 2) % 1, k * (1 - 0.45 * Math.max(0, t * 8 - 7))); land(Math.max(0, Math.sin((t - 0.6) * Math.PI * 1.25)) * 0.35); });
    g.position.copy(SPOT[to]); this.busy = -1;
  }
  settle() { this.layout(); }
  /** climb in, ride along the real line, climb out */
  async ride(p: number, mode: Mode, from: number, to: number) {
    const g = this.list[p], w = rideWay(mode, from, to), v = vehicle(mode), [sy, sz] = SEAT[mode], level = mode === "balloon", big = mode === "balloon" ? 1.25 : 1.5, line = trail(w, MODE[mode].color, 0.07, true, 0.06); this.stage.scene.add(v, line); this.busy = p; const a = g.position.clone(); drive(v, w, 0.002, level); v.scale.setScalar(0.01);
    await this.stage.tween(0.35, (t) => { v.scale.setScalar(big * ease.out(t)); g.position.copy(a); g.position.y += Math.sin(t * Math.PI) * 0.8 + sy * big * t; g.scale.setScalar(S * (1 - 0.35 * t)); }); (mode === "plane" ? sfx.jet : mode === "ferry" ? sfx.horn : mode === "train" ? sfx.whistle : sfx.card)(); this.at[p] = to; if (this.at.includes(from)) this.layout(p);
    const d = SPOT[to].clone().sub(SPOT[from]); this.stage.shot(() => v.position, { ...SHOT.ride, yaw: behind(d) }); const up = new THREE.Vector3();
    await this.stage.tween(Math.min(3.2, 1.3 + w.len * 0.075), (t) => { const e = 0.002 + ease.io(t) * 0.996; drive(v, w, e, level); if (level) v.position.y += Math.sin(t * 9) * 0.05; (line.material as THREE.ShaderMaterial).uniforms.time.value = t * 4; g.quaternion.copy(v.quaternion); up.set(0, sy * big, sz * big).applyQuaternion(v.quaternion); g.position.copy(v.position).add(up); });
    this.yaw[p] = 0; const b = g.position.clone(), c = this.spot(p); g.rotation.set(0, 0, 0); await this.stage.tween(0.35, (t) => { v.scale.setScalar(Math.max(0.01, big * (1 - ease.out(t)))); g.position.copy(b).lerp(c, t); g.position.y += Math.sin(t * Math.PI) * 0.7; g.scale.setScalar(S * (0.65 + 0.35 * t)); }); this.stage.scene.remove(v, line); line.geometry.dispose(); (line.material as THREE.Material).dispose(); (v.children[0] as THREE.Mesh).geometry.dispose(); this.busy = -1; this.layout();
  }
  async cheer(p: number, sec = 1) { const g = this.list[p], y = limbs(g).inner; this.busy = p; await this.stage.tween(sec, (t) => { const h = Math.abs(Math.sin(t * Math.PI * 3)), in_ = Math.min(1, t * 6, (1 - t) * 5); this.pose(g, in_ * (0.62 + h * 0.38)); y.position.y = h * 0.16 * in_; }); this.pose(g, 0); this.busy = -1; }
  async slump(p: number) { const l = limbs(this.list[p]); this.busy = p; await this.stage.tween(0.8, (t) => { const k = Math.sin(t * Math.PI); l.head.rotation.x = k * 0.55; l.chest.rotation.x = k * 0.2; l.arms.forEach((a) => (a.rotation.x = -k * 0.22)); l.knees.forEach((a) => (a.rotation.x = k * 0.28)); l.legs.forEach((a) => (a.rotation.x = -k * 0.14)); l.inner.position.y = -k * 0.012; }); this.busy = -1; }
  /** Blinking (every 2.5 to 5.5 seconds) and small looks around. Everybody has their own rhythm, from the seed of the avatar. */
  private live(l: Limbs, _dt: number) {
    const q = (n: number) => { const x = Math.sin(l.seed * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); }, T = this.t + q(1) * 20, every = 4, n = Math.floor(T / every), at = 0.05 + q(n + 3) * 1.3, x = T - n * every - at; l.lids.visible = x > 0 && x < 0.13;
    const m = Math.floor(T / 1.9), f = Math.min(1, (T / 1.9 - m) * 9), gx = (k: number) => (q(k + 50) < 0.45 ? 0 : (q(k + 90) - 0.5) * 0.0036), gy = (k: number) => (q(k + 50) < 0.45 ? 0 : (q(k + 130) - 0.5) * 0.0014); l.eyes.position.set(gx(m - 1) + (gx(m) - gx(m - 1)) * f, gy(m - 1) + (gy(m) - gy(m - 1)) * f, 0);
  }
  /** Standing: breathing every 3 to 5 seconds, the weight moves slowly from one leg to the other. Comes out of a walk without a jump. */
  private stand(l: Limbs, dt: number) {
    this.gait = this.busy < 0 ? Math.max(0, this.gait - dt * 5) : this.gait; const z = l.seed % 97, br = Math.sin((this.t * Math.PI * 2) / (3 + (z % 20) / 10) + z), sh = Math.sin((this.t * Math.PI * 2) / (7 + (z % 5)) + z * 2), D = (o: THREE.Euler, x: number, y: number, r: number) => { o.x = damp(o.x, x, 9, dt); o.y = damp(o.y, y, 9, dt); o.z = damp(o.z, r, 9, dt); };
    l.chest.scale.set(1 + br * 0.006, 1 + br * 0.003, 1 + br * 0.012); l.inner.position.x = damp(l.inner.position.x, sh * 0.009, 6, dt); l.inner.position.y = damp(l.inner.position.y, 0, 12, dt); D(l.inner.rotation, 0, 0, 0); D(l.chest.rotation, 0, sh * 0.03, -sh * 0.018); D(l.head.rotation, br * 0.012, Math.sin(this.t * 0.37 + z) * 0.16, sh * 0.03);
    l.arms.forEach((a, i) => D(a.rotation, br * 0.015, 0, (i ? 1 : -1) * (l.rest + br * 0.012))); l.elbows.forEach((e) => D(e.rotation, -0.22, 0, 0)); l.legs.forEach((a, i) => { const rel = (i ? -1 : 1) * sh, bend = Math.max(0, rel) * 0.1; D(a.rotation, -bend * 0.6, 0, -sh * 0.018); D(l.knees[i].rotation, bend, 0, 0); });
  }
  private idle(dt: number) {
    this.t += dt; this.list.forEach((g, p) => { const l = limbs(g); this.live(l, dt); if (p !== this.busy) this.stand(l, dt); g.visible = p === this.active || p === this.busy || this.active < 0 || !this.stage.close(g.position.x, g.position.y + 0.6, g.position.z); });
    const a = this.list[this.active]; this.mark.visible = !!a; if (a) { this.mark.position.copy(a.position); this.ring.position.y = 0.05; (this.ring.material as THREE.MeshBasicMaterial).opacity = 0.62 + 0.16 * Math.sin(this.t * 2.1); this.ring.scale.setScalar((a.scale.x / S) * (1 + Math.sin(this.t * 2.1) * 0.03)); const c = this.mark.children[1]; c.position.y = a.scale.y * 1.12 + 0.24 + Math.sin(this.t * 5) * 0.06; c.rotation.y = this.t * 2; c.scale.setScalar(Math.max(1, this.stage.dist * 0.07)); }
  }
  setActive(p: number, _chara = 0) { this.active = p; /* on phones only the traveler in the middle of the picture throws a real shadow */ if (this.stage.lite) this.list.forEach((g, i) => g.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh) { m.userData.cast ??= m.castShadow; m.castShadow = m.userData.cast && (p < 0 || i === p); } })); }
  clear() { this.active = this.busy = -1; this.list.forEach((g) => { this.stage.scene.remove(g); g.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); }); this.list = []; }
}
/** The camera stands behind the traveler and looks the way ahead */
export const behind = (d: THREE.Vector3) => (Math.hypot(d.x, d.z) < 0.01 ? 0 : Math.atan2(-d.x, -d.z));
/** Between a place and its landmark: the centre of an event close-up */
export const scene = (id: number, who: THREE.Vector3) => { const s = site(id); return s.setY(s.y + 0.45).lerp(who.clone().setY(who.y + 0.5), 0.5); };
