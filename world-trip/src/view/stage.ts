import "./bend.ts";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { bent } from "./bend.ts";
import { Land } from "./land.ts";
import { Air } from "./air.ts";
import { closeLeaves } from "./foliage.ts";
import type { Grove } from "./grove.ts";
import { Lens } from "./lens.ts";
import { Sky } from "./sky.ts";
import { noise } from "./surface.ts";

export const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
export const ease = { io: (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), out: (t: number) => 1 - (1 - t) ** 3 };
/** How far the camera sees around its target (map units), how steeply it looks down, how far it turns */
export interface Shot { view: number; pitch: number; /** left out = stay as it is */ yaw?: number }
/* Playing happens behind the traveler, low between the trees. Only the wide views look down. */
export const SHOT = { turn: { view: 3.3, pitch: 0.2 }, walk: { view: 3.1, pitch: 0.19 }, fork: { view: 3.5, pitch: 0.5 }, event: { view: 2.3, pitch: 0.24 }, ride: { view: 5, pitch: 0.4 }, look: { view: 6.5, pitch: 0.95 }, map: { view: 17, pitch: 1.2 } } satisfies Record<string, Shot>;
/** Late morning sun, about 5400 K: from the front left, 40 degrees to the side and 42 degrees high, so shadows fall to the back right */
/* The sun stands behind the scene, up on the left: long soft shadows come toward the camera and every edge gets a warm line of light. */
const AZ = (-142 * Math.PI) / 180, EL = (38 * Math.PI) / 180, SUN = new THREE.Vector3(Math.sin(AZ) * Math.cos(EL), Math.sin(EL), Math.cos(AZ) * Math.cos(EL)).multiplyScalar(60);
/** Haze for the camera distance d: 2 % at the middle of the picture, 18 % three times as far */
const HAZE = 0.2;
type Target = THREE.Vector3 | (() => THREE.Vector3);

export class Stage {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(54, 1, 0.5, 400); land: Land; readonly lite: boolean;
  /** playback speed */
  speed = 1; maxStep = 0.05; private sun = new THREE.DirectionalLight("#ffe2b0", 6.4); private jobs = new Set<(dt: number) => void>(); private last = 0; private fog = new THREE.FogExp2("#b9d6bd", 0.004); private sky: Sky;
  focus = new THREE.Vector3(-7, 0, -8); private target: Target = this.focus.clone(); private to: Required<Shot> = { ...SHOT.map, yaw: 0 }; private now: Required<Shot> = { ...SHOT.map, yaw: 0 }; private saved: { target: Target; to: Required<Shot> } | null = null;
  /** what the player changed by hand; the next camera move clears it */
  private look = { x: 0, z: 0, zoom: 1 }; private resetting = false; moved = () => {}; mapMode = false; private drift = false; private t = 0;
  /** screen area left free by the panels */
  box = { l: 0, t: 0, r: 0, b: 0 }; cx = 0; cy = 0; private pr = 1; private first = true; private tick = 0; private skip = 1; private ratio: number; private lens: Lens; grove: Grove | null = null; private leaves: HTMLElement; private air: Air; /** 0 = high, 1 = balanced, 2 = performance */ tier = 0; private pin = false; private cap: number; private sum = 0; private num = 0; private calm = 0; private raised = 0; private meter: HTMLElement | null = null; private log = { n: 0, ms: 0, c: 0, t: 0 };
  /** black bars at the top and the bottom, for a moment that matters: 0..1 */
  cinema = 0; /** true while a curtain hides the whole view: nothing is drawn then */
  covered = () => false; private bars = 0;
  constructor(host: HTMLElement) {
    this.lite = matchMedia("(pointer:coarse)").matches || innerWidth < 760; this.cap = Math.min(devicePixelRatio, this.lite ? 1.25 : 1.75); this.ratio = this.cap;
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" })); r.setPixelRatio(this.ratio); r.shadowMap.enabled = true; r.shadowMap.autoUpdate = false; this.skip = this.lite ? 2 : 1; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 0.78; host.append(r.domElement); r.domElement.setAttribute("aria-label", "3D world map. Drag to look around, pinch or scroll to zoom."); r.domElement.setAttribute("role", "img");
    this.sky = new Sky(noise(), SUN); this.scene.add(this.sky.mesh); this.scene.fog = this.fog;
    const pm = new THREE.PMREMGenerator(r); this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.scene.environmentIntensity = 0.32; pm.dispose();
    this.scene.add(new THREE.HemisphereLight("#a9cfc6", "#5a5a3c", 1.45)); const s = this.sun, fill = new THREE.DirectionalLight("#a9d6d2", 0.95); fill.position.set(-3, 4, 6); this.scene.add(fill); s.castShadow = true; s.shadow.mapSize.setScalar(this.lite ? 1024 : 2048); s.shadow.bias = -0.0006; s.shadow.normalBias = 0.035; s.shadow.radius = 2.5; s.shadow.intensity = 0.8; s.shadow.camera.near = 1; s.shadow.camera.far = 160; this.scene.add(s, s.target);
    this.fog.color.setRGB(0.19, 0.34, 0.28); this.lens = new Lens(r, this.lite); this.air = new Air(SUN, this.lite); this.scene.add(this.air.group); this.scene.traverse((o) => { if ((o as THREE.Light).isLight) o.layers.enable(1); });
    this.leaves = document.createElement("div"); this.leaves.className = "leaves"; [3, 9, 14, 21].forEach((n, i) => { const c = closeLeaves(n, i === 1 ? 1 : 0).image as HTMLCanvasElement; c.className = "l" + i; this.leaves.append(c); }); host.append(this.leaves);
    this.land = new Land(this.lite); this.scene.add(this.land.group, this.camera); this.input(r.domElement); addEventListener("resize", () => this.resize()); this.resize(); r.info.autoReset = false; const Q = new URLSearchParams(location.search), q = ["high", "balanced", "performance"].indexOf(Q.get("quality") ?? ""); if (q >= 0) { this.quality(q); this.pin = true; } if (Q.has("perf")) { this.meter = document.createElement("pre"); this.meter.className = "perf"; document.body.append(this.meter); }
    r.setAnimationLoop((t) => this.frame(t));
  }
  inset(l: number, t: number, r: number, b: number) { this.box = { l, t, r: innerWidth - r, b: innerHeight - b }; }
  resize() { const w = innerWidth, h = innerHeight; this.renderer.setSize(w, h); this.camera.aspect = w / h; this.grove?.resize(w, h); if (!this.box.r) this.box = { l: 0, t: 0, r: w, b: h }; }
  private input(el: HTMLElement) {
    const P = new Map<number, [number, number]>(); let gap = 0;
    el.addEventListener("pointerdown", (e) => { P.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); gap = 0; });
    el.addEventListener("pointermove", (e) => { const p = P.get(e.pointerId); if (!p) return; const n = P.size, k = this.dist / this.f / n, s = Math.sin(this.now.yaw), c = Math.cos(this.now.yaw), dx = (e.clientX - p[0]) * k, dy = ((e.clientY - p[1]) * k) / Math.max(0.5, Math.sin(this.now.pitch)); this.resetting = false; this.look.x -= dx * c + dy * s; this.look.z -= dy * c - dx * s; if (Math.abs(dx) + Math.abs(dy) > 0.02) this.moved(); P.set(e.pointerId, [e.clientX, e.clientY]); if (n === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) this.zoom(gap / d); gap = d; } });
    const up = (e: PointerEvent) => { P.delete(e.pointerId); gap = 0; }; el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", (e) => { e.preventDefault(); this.zoom(Math.exp(e.deltaY * 0.0012)); this.moved(); }, { passive: false });
  }
  private zoom(k: number) { const v = this.to.view; this.look.zoom = Math.max(2.4 / v, Math.min(26 / v, this.look.zoom * k)); }
  recenter() { this.resetting = true; }
  /** Move the camera. A function as target is followed. */
  shot(target: Target, s: Shot) { const w = s.yaw ?? (s.pitch > 0.9 ? 0 : this.to.yaw), y = this.now.yaw, to = { view: s.view, pitch: s.pitch, yaw: y + Math.atan2(Math.sin(w - y), Math.cos(w - y)) }; this.drift = false; if (this.mapMode) { this.saved = { target, to }; return; } this.target = target; this.to = to; this.recenter(); }
  /** Whole-map view; closing it returns to where the game is */
  map(on: boolean, at?: THREE.Vector3) { if (on) { if (!this.mapMode) this.saved = { target: this.target, to: this.to }; this.mapMode = true; const wide = this.box.r - this.box.l > (this.box.b - this.box.t) * 1.3; this.target = (at ?? this.focus).clone(); this.to = { ...SHOT.map, view: at ? 9 : wide ? 20 : 17, yaw: 0 }; this.recenter(); } else if (this.mapMode) { this.mapMode = false; const s = this.saved!; this.shot(s.target, s.to); } }
  /** slow flight over the world behind the title */
  cruise() { this.drift = true; this.mapMode = false; this.to = { view: 5.6, pitch: 0.37, yaw: 0 }; this.recenter(); }
  every(f: (dt: number) => void) { this.jobs.add(f); return () => this.jobs.delete(f); }
  tween(sec: number, f: (t: number) => void) { return new Promise<void>((ok) => { let t = 0; const off = this.every((dt) => { t = Math.min(1, t + (dt * this.speed) / sec); f(t); if (t >= 1) { off(); ok(); } }); }); }
  wait(sec: number) { return this.tween(sec, () => {}); }
  /** jump to the target without a camera move */
  cut() { this.first = true; }
  private frame(ms: number) {
    const raw = (ms - this.last) / 1000 || 0.016, dt = Math.min(this.maxStep, raw); this.last = ms; this.t += dt;
    this.measure(raw);
    for (const f of [...this.jobs]) f(dt); const r = this.renderer, g = this.grove, px = innerHeight * r.getPixelRatio() / 900;
    if (g?.on) { g.update(dt, px); if (this.covered()) return; if (g.fresh) { r.shadowMap.needsUpdate = true; g.fresh = false; } this.lens.render(g.scene, g.camera, g.look, dt); return; }
    if (!(this.tick++ % this.skip)) r.shadowMap.needsUpdate = true; // on phones the shadows are redrawn every second frame, on slow ones less often
    this.place(dt); this.land.update(dt, this); this.sky.update(dt, this.now.pitch); this.air.update(dt, this.focus, px, this.tier, !this.mapMode); this.sun.intensity = (this.mapMode ? 3.4 : 6.4) * (1 + 0.025 * Math.sin(this.t * 0.31) + 0.018 * Math.sin(this.t * 0.13 + 1)); /* thin clouds pass */ this.bars = damp(this.bars, this.cinema, 2.4, dt); this.leaves.classList.toggle("off", this.mapMode);
    const d = this.dist, c = this.camera, v = SUN.clone().transformDirection(c.matrixWorldInverse), k = (0.5 * this.f) / (innerHeight / 2), sun: [number, number] = v.z < -0.05 ? [this.cx / innerWidth + ((v.x / -v.z) * k) / c.aspect, 1 - this.cy / innerHeight + (v.y / -v.z) * k] : [0.8, 1.2]; sun[0] = Math.max(-0.2, Math.min(1.2, sun[0])); sun[1] = Math.max(0.9, Math.min(1.5, sun[1]));
    if (this.covered()) return; this.lens.render(this.scene, c, { exposure: this.mapMode ? 0.95 : 0.60, sun, well: this.mapMode ? 0 : 0.34, shafts: this.mapMode || this.lite ? 0 : 0.3, bloom: 0.34, contrast: 0.7, focus: d, near: this.mapMode ? 0 : 1, far: this.mapMode ? 0 : 0.8, vignette: this.mapMode ? 0.3 : 0.8, mist: this.mapMode ? 0 : 0.22, bars: this.bars * 0.075 }, dt);
    // names, marks and the die are drawn on top, untouched by blur and grade
    c.layers.set(1); r.autoClear = false; r.clearDepth(); r.render(this.scene, c); r.autoClear = true; c.layers.set(0);
  }
  /** Three levels of quality. Slow for 2.5 seconds: one level down. Calm for ten seconds: one level up again, at most twice, so it never flickers between two. */
  private quality(t: number) { this.tier = t; const P = [this.cap, Math.min(this.cap, this.lite ? 1.1 : 1.25), 1][t]; if (P !== this.ratio) { this.ratio = P; this.renderer.setPixelRatio(P); } this.lens.level = t; const S = (this.lite ? [1024, 1024, 512] : [2048, 1536, 1024])[t], s = this.sun.shadow; if (s.mapSize.x !== S) { s.mapSize.setScalar(S); s.map?.dispose(); s.map = null; } this.skip = [this.lite ? 2 : 1, 2, 3][t]; this.sum = this.num = this.calm = 0; }
  private measure(raw: number) {
    const i = this.renderer.info; if (this.meter) { const L = this.log; L.n++; L.ms += raw; L.c += i.render.calls; L.t += i.render.triangles; if (L.ms > 0.5) { this.meter.textContent = `${Math.round(L.n / L.ms)} fps  ${((L.ms / L.n) * 1000).toFixed(1)} ms\n${Math.round(L.c / L.n)} draws  ${Math.round(L.t / L.n / 1000)}k tris\n${["High", "Balanced", "Performance"][this.tier]}  DPR ${this.ratio}`; this.log = { n: 0, ms: 0, c: 0, t: 0 }; } } i.reset();
    if (this.pin || raw > 0.4 || this.covered()) return; this.sum += raw; this.num++; if (this.sum < 2.5) return; const avg = this.sum / this.num; this.sum = this.num = 0; if (avg > 0.028 && this.tier < 2) this.quality(this.tier ? 2 : 1); else if (avg > 0.022 && this.tier < 2) this.quality(this.tier + 1); else if (avg < 0.0185 && this.tier && this.raised < 2) { this.calm += 2.5; if (this.calm >= 10) { this.raised++; this.quality(this.tier - 1); } } else this.calm = 0;
  }
  /** draw the forest once, right now */
  shoot() { const g = this.grove!; g.update(0, innerHeight / 900); this.renderer.shadowMap.needsUpdate = true; this.lens.render(g.scene, g.camera, g.look, 0); }
  /** pixels per unit at distance 1 */
  get f() { return innerHeight / 2 / Math.tan((this.camera.fov * Math.PI) / 360); }
  /** The sun always stands behind the scene. It only changes its place while nobody sees it. */
  private aim(yaw: number) { SUN.set(Math.sin(AZ + yaw) * Math.cos(EL), Math.sin(EL), Math.cos(AZ + yaw) * Math.cos(EL)).multiplyScalar(60); this.sky.aim(SUN); this.air.aim(SUN, yaw); }
  private place(dt: number) {
    const b = this.box, n = this.now, l = this.look, fast = Math.sqrt(this.speed), k = this.first ? 1 : 1 - Math.exp(-4.2 * fast * dt), k2 = this.first ? 1 : 1 - Math.exp(-6 * dt), k3 = this.first ? 1 : 1 - Math.exp(-2.3 * fast * dt); if (this.first) this.aim(this.mapMode ? 0 : this.to.yaw); this.first = false;
    if (this.drift) { const a = this.t * 0.045; (this.target as THREE.Vector3) = new THREE.Vector3(Math.sin(a) * 24, 0, -7 + Math.sin(a * 1.7) * 5); }
    if (this.resetting) { l.x -= l.x * k; l.z -= l.z * k; l.zoom += (1 - l.zoom) * k; if (Math.abs(l.x) + Math.abs(l.z) + Math.abs(l.zoom - 1) < 0.01) this.resetting = false; }
    const goal = typeof this.target === "function" ? this.target() : this.target, gx = Math.max(-37, Math.min(37, goal.x + l.x)), gz = Math.max(-19, Math.min(13, goal.z + l.z)); l.x = gx - goal.x; l.z = gz - goal.z; this.focus.x += (gx - this.focus.x) * k; this.focus.z += (gz - this.focus.z) * k; this.focus.y += (Math.min(2.5, goal.y) + (this.to.pitch < 0.3 ? 0.85 : 0.35) - this.focus.y) * k;
    n.view = Math.exp(Math.log(n.view) + (Math.log(this.to.view * l.zoom) - Math.log(n.view)) * k); n.pitch += (this.to.pitch - n.pitch) * k; n.yaw += (this.to.yaw - n.yaw) * k3;
    this.cx += ((b.l + b.r) / 2 - this.cx) * k2; this.cy += ((b.t + b.b) / 2 - this.cy) * k2; this.pr += (Math.max(70, Math.min(b.r - b.l, (b.b - b.t) * 1.15) / 2) - this.pr) * k2;
    const low = Math.min(1, Math.max(0, (0.62 - n.pitch) / 0.2)), far = (n.view * this.f) / this.pr, d = far + (Math.min(far, n.view * 2.05) - far) * low, W = innerWidth, H = innerHeight, c = this.camera, cp = Math.cos(n.pitch); c.position.set(this.focus.x + Math.sin(n.yaw) * cp * d, this.focus.y + Math.sin(n.pitch) * d, this.focus.z + Math.cos(n.yaw) * cp * d); c.near = Math.max(0.3, d * 0.1); c.lookAt(this.focus); c.setViewOffset(W, H, W / 2 - this.cx, H / 2 - this.cy, W, H); c.updateMatrixWorld();
    this.fog.density = HAZE / d; const e = Math.max(6.5, Math.min(30, n.view * 2)), s = this.sun.shadow.camera; if (Math.abs(s.right - e) > e * 0.06) { s.left = s.bottom = -e; s.right = s.top = e; s.updateProjectionMatrix(); }
    this.sun.target.position.copy(this.focus); this.sun.position.copy(this.focus).add(SUN); this.sun.target.updateMatrixWorld();
  }
  get pitch() { return this.now.pitch; }
  /** where the camera looks right now */
  get heading() { return this.now.yaw; }
  /** where the camera is turning to */
  get yaw() { return this.to.yaw; }
  get dist() { return this.camera.position.distanceTo(this.focus); }
  /** Screen position of a point on the map, in pixels */
  screen(p: THREE.Vector3): [number, number] { const v = bent(p, this.camera), z = Math.max(0.1, -v.z); return [this.cx + (v.x / z) * this.f, this.cy - (v.y / z) * this.f]; }
  private seen = new THREE.Vector3();
  /** Is a round area of the map on screen? Follows the same horizon rule as the picture, so nothing pops in. */
  sees(x: number, y: number, z: number, r: number) { const v = bent(this.seen.set(x, y, z), this.camera), d = -v.z + r; if (d < 0.5) return false; const m = (r * 1.5 * this.f) / Math.max(1, -v.z), q = this.f / Math.max(1, -v.z), X = this.cx + v.x * q, Y = this.cy - v.y * q; return -v.z < r || (X > -m && X < innerWidth + m && Y > -m && Y < innerHeight + m); }
  /** is this point clearly nearer to the lens than the traveler? People there would only stand in the way. */
  close(x: number, y: number, z: number) { return -this.seen.set(x, y, z).applyMatrix4(this.camera.matrixWorldInverse).z < this.dist * 0.84; }
  /** Where the die rests, in camera space */
  private depth() { return (0.62 * this.f) / (Math.min(innerWidth, innerHeight) < 480 ? 84 : 104); }
  dicePoint() { const z = this.depth(), y = this.box.b - Math.min(120, (this.box.b - this.box.t) * 0.25); return new THREE.Vector3(0, ((this.cy - y) / this.f) * z, -z); }
  /** how far to the side the die enters from */
  diceRoom() { return (0.42 * (this.box.r - this.box.l) * this.depth()) / this.f; }
}
