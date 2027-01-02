import * as THREE from "three";
import type { Look } from "../characters.ts";
import { limbs, makeTraveler, outline } from "../view/travelers.ts";
import { rest, toward } from "../view/moves.ts";
import { FONT } from "../view/look.ts";
import { MOVE } from "./rules.ts";
import type { Body } from "./sim.ts";

/* A traveler in the match: the same figure as on the board, moved by the same clips, with a few poses for the air. */
const Q = new THREE.Quaternion(), E = new THREE.Euler();
const pose = (o: THREE.Object3D, x: number, y: number, z: number, k: number) => o.quaternion.slerp(Q.setFromEuler(E.set(x, y, z)), k);
const plate = (name: string, color: string) => { const c = document.createElement("canvas"); c.width = 320; c.height = 84; const g = c.getContext("2d")!; g.font = `400 38px ${FONT}`; const w = Math.min(300, g.measureText(name).width + 44); g.fillStyle = color; g.beginPath(); g.roundRect(160 - w / 2, 8, w, 58, 29); g.fill(); g.lineWidth = 5; g.strokeStyle = "#fff"; g.stroke(); g.beginPath(); g.moveTo(148, 68); g.lineTo(172, 68); g.lineTo(160, 82); g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(name, 160, 39, 270); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
/** a little larger than life, so faces can be read on a phone */
const SIZE = 1.34;
export class Hero {
  root = new THREE.Group(); readonly body: THREE.Group; private ring: THREE.Mesh; private shade: THREE.Mesh; readonly tag: THREE.Sprite; private phase = 0; private t = Math.random() * 9; private run = 0; private air = 0; private squash = 0; private squashV = 0; private tilt = 0; private stun = 0; private trash: { dispose(): void }[] = []; cheer = false;
  constructor(seat: number, look: Look | undefined, name: string, color: string, me: boolean) {
    this.body = makeTraveler(seat, look); outline(this.body); this.body.traverse((o) => { o.frustumCulled = false; const g = (o as THREE.Mesh).geometry; if (g) this.trash.push(g); }); this.root.add(this.body);
    const rg = new THREE.RingGeometry(0.46, me ? 0.6 : 0.54, 36).rotateX(-Math.PI / 2), rm = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3 }); this.ring = new THREE.Mesh(rg, rm);
    const sg = new THREE.CircleGeometry(0.36, 28).rotateX(-Math.PI / 2), sm = new THREE.MeshBasicMaterial({ color: "#1b2a4a", transparent: true, opacity: 0.34, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 }); this.shade = new THREE.Mesh(sg, sm);
    const tt = plate(name, color), tm = new THREE.SpriteMaterial({ map: tt, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }); this.tag = new THREE.Sprite(tm); this.tag.scale.set(1.9, 0.5, 1); this.tag.visible = !me; this.tag.renderOrder = 5; this.trash.push(rg, rm, sg, sm, tt, tm);
  }
  into(s: THREE.Scene) { s.add(this.root, this.ring, this.shade, this.tag); }
  land(hard: number) { this.squashV -= 3.2 * hard; }
  hop() { this.squashV += 3; }
  hit() { this.stun = 0.45; }
  /** b = where the body is now (between two steps), floor = height of the ground below, or null over a hole */
  update(b: Body, x: number, y: number, z: number, floor: number | null, dt: number, far: number) {
    const l = limbs(this.body), out = y < -0.8, sp = Math.hypot(b.vx, b.vz), ease = (k: number) => 1 - Math.exp(-k * dt); this.t += dt; this.root.visible = y > -8.4; this.root.position.set(x, y, z); { let d = b.yaw - this.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); this.root.rotation.y += d * ease(18); }
    this.run += ((b.ground ? Math.min(1, sp / MOVE.speed) : 0) - this.run) * ease(14); this.air += ((b.ground ? 0 : 1) - this.air) * ease(18); this.phase += dt * (0.6 + 2.05 * Math.min(1.25, sp / MOVE.speed)); this.stun = Math.max(0, this.stun - dt);
    rest(l); if (this.cheer) toward(l, "cheer", (this.t / 1.1) % 1, 1); else { toward(l, "idle", (this.t / 3) % 1, 1); if (this.run > 0.02) toward(l, "walk", this.phase % 1, this.run); }
    if (this.air > 0.02 && !this.cheer) { const k = this.air, up = b.vy > 0, w = Math.sin(this.t * (out ? 26 : 13)) * (out ? 0.8 : 0.16); l.arms.forEach((a, i) => pose(a, out ? w * (i ? 1 : -1) : up ? -0.5 : -0.25, 0, (i ? 1 : -1) * (out ? 2.1 + w : up ? 2.2 : 1.65 + w), k)); l.elbows.forEach((a) => pose(a, -0.3, 0, 0, k)); l.legs.forEach((a, i) => pose(a, out ? Math.sin(this.t * 22 + i * 3) * 0.9 : (i ? -1 : 1) * (up ? 0.75 : 0.35) * Math.max(0.35, l.swing / 0.62), 0, 0, k)); l.knees.forEach((a, i) => pose(a, out ? 0.6 : i === (up ? 1 : 0) ? 1.1 : 0.35, 0, 0, k)); }
    if (this.stun > 0) { const k = Math.min(1, this.stun * 5); pose(l.head, 0.1, Math.sin(this.t * 30) * 0.25, Math.sin(this.t * 24) * 0.22, k); l.arms.forEach((a, i) => pose(a, -0.6, 0, (i ? 1 : -1) * 1.3, k * 0.8)); }
    this.tilt += ((this.stun > 0 ? -0.35 : 0.2 * this.run) - this.tilt) * ease(12); this.body.rotation.x = this.tilt; if (out) this.body.rotation.x = Math.sin(this.t * 5) * 0.5;
    l.lids.visible = (this.t * 0.29) % 1 < 0.035; this.squashV += (-this.squash * 260 - this.squashV * 17) * Math.min(dt, 0.03); this.squash = Math.max(-0.32, Math.min(0.24, this.squash + this.squashV * Math.min(dt, 0.03))); const q = 1 + this.squash; this.body.scale.set(SIZE / Math.sqrt(q), SIZE * q, SIZE / Math.sqrt(q));
    const on = floor !== null && !out; this.ring.visible = this.shade.visible = on; if (on) { const h = Math.max(0, y - floor); this.ring.position.set(x, floor + 0.035, z); this.shade.position.set(x, floor + 0.04, z); this.shade.scale.setScalar(Math.max(0.45, 1 - h * 0.3)); this.ring.scale.setScalar(1 + h * 0.12); }
    const size = Math.min(1.5, Math.max(0.75, far * 0.1)); this.tag.position.set(x, y + 1.78 + size * 0.2, z); this.tag.scale.set(1.9 * size, 0.5 * size, 1); this.tag.material.opacity = out ? 0 : 1;
  }
  close() { this.trash.forEach((x) => x.dispose()); }
}
