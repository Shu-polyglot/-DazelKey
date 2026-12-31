import * as THREE from "three";
import type { Mode } from "../core/types.ts";
import { sfx } from "../audio.ts";
import type { Look } from "../avatar.ts";
import { drive, rideWay } from "./board.ts";
import { between, dots, flat, northAt, radius, SPOT, UP, upright } from "./globe.ts";
import { damp, ease, SHOT, type Stage } from "./stage.ts";
import { CHARA, limbs, makeTraveler, outline, type Limbs } from "./travelers.ts";
import { MODE } from "./look.ts";
import { strike } from "./souvenir.ts";
import { SEAT, vehicle } from "./vehicles.ts";

/** Size on the globe: about as tall as a house, so the travelers are the first thing to see */
const S = 1.6, NEAR = [[-0.32, 0.2], [0.32, 0.2], [-0.32, -0.3], [0.32, -0.3]], WIDE = [[-0.5, 0.36], [0.5, 0.36], [-0.5, -0.46], [0.5, -0.46]], wide = (id: number) => radius(id) > 0.9;
type V3 = THREE.Vector3;
/** The travelers on the globe: where they stand, where they look (a direction along the ground), walk, ride and cheer */
export class Tokens {
  private stage: Stage; list: THREE.Group[] = []; private at: number[] = []; private dir: V3[] = []; private t = 0; active = -1; private busy = -1; private mark = new THREE.Group(); private ring: THREE.Mesh; private ink = new THREE.MeshBasicMaterial({ color: "#fff", toneMapped: false });
  constructor(stage: Stage) { this.stage = stage; this.ring = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.05, 8, 40).rotateX(Math.PI / 2), this.ink); this.mark.add(this.ring); this.mark.visible = false; stage.scene.add(this.mark); stage.every((dt) => this.idle(dt)); }
  /** stand: on the ground under the position, looking along f */
  private aim(g: THREE.Object3D, f: V3) { const up = g.position.clone().normalize(); flat(f, up); upright(up, f, g.quaternion); }
  /** two travelers trade places */
  async swap(p: number, q: number, a: number, b: number) { const L = [[this.list[p], a, b], [this.list[q], b, a]] as [THREE.Group, number, number][], P = L.map(([g]) => g.position.clone()), W = L.map(([, x, y]) => rideWay("plane", x, y)); this.at[p] = b; this.at[q] = a; await this.stage.tween(1.8, (t) => { const e = ease.io(t); L.forEach(([g], i) => { W[i].at(e, g.position).addScaledVector(P[i].clone().sub(W[i].at(0)), (1 - e) ** 2); const f = this.dir[i ? q : p].clone(); flat(f, g.position.clone().normalize()); f.applyAxisAngle(g.position.clone().normalize(), e * Math.PI * 4); this.aim(g, f); }); }); this.layout(); }
  setup(charas: number[], pos: number[], looks: (Look | undefined)[] = []) { this.clear(); this.list = charas.map((c, i) => { const g = makeTraveler(c, looks[i]); outline(g); g.traverse((o) => (o.frustumCulled = false)); this.stage.scene.add(g); return g; }); this.at = [...pos]; this.dir = charas.map((_, i) => northAt(UP[pos[i]]).negate()); this.layout(); }
  private crowd(p: number) { return this.at.filter((x) => x === this.at[p]).length > 1; }
  private size(p: number) { return this.crowd(p) ? S * 0.76 : S; }
  private spot(p: number) { const id = this.at[p], o = !this.crowd(p) ? [0, 0] : wide(id) ? WIDE[p] : NEAR[p], n = northAt(UP[id]); return SPOT[id].clone().addScaledVector(n, o[1]).addScaledVector(new THREE.Vector3().crossVectors(n, UP[id]), o[0]); }
  layout(except = -1) { this.list.forEach((g, p) => { if (p === except) return; g.position.copy(this.spot(p)); this.aim(g, this.dir[p]); g.scale.setScalar(this.size(p)); this.pose(g, 0); }); }
  pos(p: number) { return () => this.list[p].position; }
  /** turn toward a point, so the traveler looks where they are going */
  async face(p: number, to: V3, sec = 0.2) { const g = this.list[p], up = g.position.clone().normalize(), a = this.dir[p].clone(), b = flat(to.clone().sub(g.position), up); flat(a, up); const w = Math.atan2(new THREE.Vector3().crossVectors(a, b).dot(up), a.dot(b)); this.dir[p] = b; await this.stage.tween(sec, (t) => { upright(up, a.clone().applyAxisAngle(up, w * ease.out(t)), g.quaternion); }); }
  /** turn round to the camera; back = the way the camera looks */
  toCamera(p: number, back: V3 = this.stage.f, turn = 0) { const g = this.list[p], up = g.position.clone().normalize(), f = flat(back.clone(), up).negate().applyAxisAngle(up, turn); return this.face(p, g.position.clone().add(f), 0.35); }
  /** up = 0: standing. up = 1: both arms in the air */
  private pose(g: THREE.Object3D, up: number) { const l = limbs(g); l.arms.forEach((a, i) => a.rotation.set(-up * 0.4, 0, (i ? 1 : -1) * (l.rest + up * (2.5 - l.rest)))); l.elbows.forEach((e) => (e.rotation.x = -0.22 - up * 0.35)); l.legs.forEach((a, i) => (a.rotation.x = -up * (i ? 0.5 : 0.15))); l.knees.forEach((k, i) => (k.rotation.x = up * (i ? 0.95 : 0.3))); l.head.rotation.x = -up * 0.16; l.chest.rotation.set(0, 0, 0); l.inner.position.set(0, 0, 0); }
  /** One stride per space, so the feet keep pace with the ground: the leg on the ground moves back exactly as fast as the body goes on. c = 0..1 */
  private stride(l: Limbs, c: number, k: number) {
    const A = c * Math.PI * 2, swing = l.swing * k, arm = 0.6 * k; l.legs.forEach((g, i) => { const a = A + (i ? Math.PI : 0), up = Math.max(0, Math.cos(a)); g.rotation.x = -Math.sin(a) * swing - 0.05 * k; l.knees[i].rotation.x = (0.1 + up * 0.95) * k; });
    l.arms.forEach((g, i) => { const a = A + (i ? 0 : Math.PI); g.rotation.set(-Math.sin(a) * arm, 0, (i ? 1 : -1) * l.rest); l.elbows[i].rotation.x = -0.22 - (0.3 + 0.18 * Math.sin(a)) * k; });
    l.inner.position.y = Math.abs(Math.sin(A)) * 0.035 * k; l.inner.rotation.x = 0.05 * k; l.chest.rotation.y = Math.sin(A) * 0.11 * k; l.chest.rotation.z = 0; l.inner.rotation.z = Math.sin(A) * 0.05 * k; l.inner.position.x = 0; l.head.rotation.set(-0.03 * k, -Math.sin(A) * 0.08 * k, 0);
  }
  private gait = 0; private car: { o: THREE.Group; mode: Mode; big: number; up: number } | null = null;
  /** Climbs into a vehicle that then drives along the road, space by space. null = gets out */
  async mount(p: number, mode: Mode | null) {
    const g = this.list[p]; if (mode) { this.unload(); const o = vehicle(mode), big = mode === "balloon" ? 1.25 : 1.45, up = mode === "heli" ? 1.1 : mode === "balloon" ? 0.75 : 0; this.car = { o, mode, big, up }; const at = g.position.clone(), n = UP[this.at[p]]; o.position.copy(at); o.quaternion.copy(g.quaternion); o.scale.setScalar(0.01); this.stage.scene.add(o); this.busy = p; (mode === "train" ? sfx.whistle : mode === "taxi" ? sfx.card : sfx.jet)(); await this.stage.tween(0.7, (t) => { const e = ease.out(t); o.scale.setScalar(Math.max(0.01, big * e)); o.position.copy(at).addScaledVector(n, up * e); g.position.copy(o.position).addScaledVector(n, SEAT[mode][0] * big * e); g.scale.setScalar(S * (1 - 0.35 * e)); }); }
    else if (this.car) { const c = this.car, y = g.position.clone(), y1 = SPOT[this.at[p]]; await this.stage.tween(0.5, (t) => { const e = ease.out(t); c.o.scale.setScalar(Math.max(0.01, c.big * (1 - e))); g.position.lerpVectors(y, y1, e); g.scale.setScalar(S * (0.65 + 0.35 * e)); }); this.unload(); this.busy = -1; }
  }
  private unload() { if (!this.car) return; this.stage.scene.remove(this.car.o); (this.car.o.children[0] as THREE.Mesh).geometry.dispose(); this.car = null; }
  /** walk along the road to the next space */
  async hop(p: number, from: number, to: number, i: number, land: (k: number) => void, sec = 0.44) {
    const g = this.list[p], l = limbs(g), way = between(from, to), shift = this.car ? new THREE.Vector3() : g.position.clone().sub(way.at(0)), first = i === 0, k0 = this.gait; this.busy = p; this.at[p] = to; if (this.at.includes(from)) this.layout(p); const car = this.car; if (!car) g.scale.setScalar(S); const old = this.dir[p].clone(), up = new THREE.Vector3(), f = new THREE.Vector3(); sfx.hop(i);
    /** looks along the road, after a short turn */
    const turn = (t: number) => { up.copy(g.position).normalize(); way.at(Math.min(1, t + 0.03), f).sub(way.at(Math.max(0, t - 0.03))); flat(f, up); const a = flat(old.clone(), up), w = Math.atan2(new THREE.Vector3().crossVectors(a, f).dot(up), a.dot(f)); return a.applyAxisAngle(up, w * ease.out(Math.min(1, t * 2.4))); };
    await this.stage.tween(sec, (t) => { way.at(t, g.position).addScaledVector(shift, (1 - t) ** 2); const d = turn(t); this.dir[p].copy(d); upright(up, d, g.quaternion); const dip = Math.max(0, Math.sin((t - 0.6) * Math.PI * 1.25)) * 0.35;
      if (car) { car.o.position.copy(g.position).addScaledVector(up, car.up + (car.up ? Math.sin(this.t * 3) * 0.05 : 0)); car.o.quaternion.copy(g.quaternion); g.position.copy(car.o.position).addScaledVector(up, SEAT[car.mode][0] * car.big).addScaledVector(d, SEAT[car.mode][1] * car.big); this.pose(g, 0); land(car.up ? 0 : dip); return; }
      this.gait = first ? Math.min(1, t * 4) : Math.max(k0, Math.min(1, t * 4)); this.stride(l, (t * 2) % 1, this.gait); land(dip); });
    if (car) return; g.position.copy(SPOT[to]); this.busy = -1;
  }
  settle() { this.layout(); }
  /** climb in, ride along the real line, climb out */
  async ride(p: number, mode: Mode, from: number, to: number) {
    const g = this.list[p], w = rideWay(mode, from, to), v = vehicle(mode), [sy, sz] = SEAT[mode], big = 1.6, line = dots(w, MODE[mode].color, 0.1, 0.5); this.stage.scene.add(v, line); this.busy = p; const a = g.position.clone(), n = UP[from]; drive(v, w, 0.002); v.scale.setScalar(0.01);
    await this.stage.tween(0.6, (t) => { v.scale.setScalar(Math.max(0.01, big * ease.out(t))); g.position.copy(a).addScaledVector(n, Math.sin(t * Math.PI) * 0.8 + sy * big * t); g.scale.setScalar(S * (1 - 0.35 * t)); }); (mode === "plane" ? sfx.jet : mode === "ferry" ? sfx.horn : sfx.card)(); this.at[p] = to; if (this.at.includes(from)) this.layout(p);
    this.stage.shot(() => v.position, SHOT.ride, SPOT[to]); const q = new THREE.Vector3();
    await this.stage.tween(Math.min(5.2, 2.6 + w.len * 0.09), (t) => { drive(v, w, 0.002 + ease.io(t) * 0.996); (line.material as THREE.ShaderMaterial).uniforms.time.value = t * 4; g.quaternion.copy(v.quaternion); g.position.copy(v.position).add(q.set(0, sy * big, sz * big).applyQuaternion(v.quaternion)); });
    const b = g.position.clone(), c = this.spot(p), m = UP[to]; this.dir[p] = new THREE.Vector3(0, 0, 1).applyQuaternion(v.quaternion); await this.stage.tween(0.5, (t) => { v.scale.setScalar(Math.max(0.01, big * (1 - ease.out(t)))); g.position.copy(b).lerp(c, t).addScaledVector(m, Math.sin(t * Math.PI) * 0.7); g.scale.setScalar(S * (0.65 + 0.35 * t)); }); this.stage.scene.remove(v, line); line.geometry.dispose(); (line.material as THREE.Material).dispose(); (v.children[0] as THREE.Mesh).geometry.dispose(); this.busy = -1; this.layout();
  }
  async cheer(p: number, sec = 1) { const g = this.list[p], y = limbs(g).inner; this.busy = p; await this.stage.tween(sec, (t) => { const h = Math.abs(Math.sin(t * Math.PI * 3)), in_ = Math.min(1, t * 6, (1 - t) * 5); this.pose(g, in_ * (0.62 + h * 0.38)); y.position.y = h * 0.16 * in_; }); this.pose(g, 0); this.busy = -1; }
  /** Holds the pose for the photo */
  async strike(p: number, theme: number) { const g = this.list[p]; this.busy = p; await this.stage.tween(0.5, (t) => strike(g, theme, ease.out(t))); await this.stage.wait(0.7); }
  free() { this.busy = -1; }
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
    this.t += dt; this.list.forEach((g, p) => { const l = limbs(g); this.live(l, dt); if (p !== this.busy) this.stand(l, dt); });
    const a = this.list[this.active]; this.mark.visible = !!a; if (a) { this.mark.position.copy(a.position); upright(a.position.clone().normalize(), flat(new THREE.Vector3(0, 1, 0), a.position.clone().normalize()), this.mark.quaternion); this.ring.visible = this.busy < 0; this.ring.position.y = 0.04; this.ring.scale.setScalar((a.scale.x / S) * (1.15 + Math.sin(this.t * 4) * 0.06)); }
  }
  setActive(p: number, chara = 0) { this.active = p; if (p >= 0) this.ink.color.set(CHARA[chara].color); }
  clear() { this.unload(); this.active = this.busy = -1; this.list.forEach((g) => { this.stage.scene.remove(g); g.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); }); this.list = []; }
}
