import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { flat, R } from "./globe.ts";
import { Land, seeded } from "./land.ts";

export const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
/** cubic-bezier(.22, 1, .36, 1): sets off at once and arrives softly */
const glide = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 4.4;
export const ease = { io: (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), out: (t: number) => 1 - (1 - t) ** 3 };
/** view = how much ground around the target is seen (units), pitch = how steeply the camera looks down, sink = 0 looks at the ground, 1 at the middle of the globe */
export interface Shot { view: number; pitch: number; sink?: number }
/** 52 degrees, with a lens of 35 degrees: the angle of the whole game. Only the line-up in front of a landmark is lower. */
const TILT = (52 * Math.PI) / 180;
export const SHOT = { turn: { view: 6, pitch: TILT }, walk: { view: 4, pitch: TILT - 0.12 }, fork: { view: 6, pitch: TILT }, event: { view: 2.9, pitch: 0.36 }, ride: { view: 6.4, pitch: TILT }, look: { view: 8, pitch: TILT }, map: { view: 17.4, pitch: 1.45, sink: 1 } } satisfies Record<string, Shot>;
type Target = THREE.Vector3 | (() => THREE.Vector3);
type Full = Required<Shot>;
const full = (s: Shot): Full => ({ view: s.view, pitch: s.pitch, sink: s.sink ?? 0 });

/** The camera moves over the globe: u = the point it looks at, f = the way ahead (up on the screen) */
export class Stage {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(35, 1, 0.3, 400); land: Land; readonly lite: boolean;
  /** playback speed */
  speed = 1; maxStep = 0.05; private sun = new THREE.DirectionalLight("#ffe9c9", 2.9); private jobs = new Set<(dt: number) => void>(); private last = 0; private sky: THREE.Mesh;
  private since = 0; u = new THREE.Vector3(0, 0, 1); f = new THREE.Vector3(0, 1, 0); focus = new THREE.Vector3(); private high = 0; private target: Target = new THREE.Vector3(0, 0, R); private ahead: THREE.Vector3 | null = null; private to: Full = full(SHOT.map); private now: Full = full(SHOT.map); private saved: { target: Target; to: Full; ahead: THREE.Vector3 | null } | null = null;
  /** what the player changed by hand; the next camera move clears it */
  private look = { x: 0, y: 0, zoom: 1 }; private resetting = false; moved = () => {}; mapMode = false; private drift = 0; private t = 0;
  /** screen area left free by the panels */
  box = { l: 0, t: 0, r: 0, b: 0 }; cx = 0; cy = 0; private pr = 1; private first = true; private age = 9; private fog = new THREE.FogExp2("#C4E6F3", 0.004); private slow = 0; private tick = 0; private skip = 1; private ratio: number;
  /** another set in front of the camera: then the globe is not drawn */
  stand: { scene: THREE.Scene; camera: THREE.PerspectiveCamera; update: (dt: number, w: number, h: number) => void } | null = null;
  private globe: THREE.Group | null = null; private wall: THREE.Texture | null = null;
  /** The title: the globe as a toy on its stand, in a warm photo studio */
  studio(on: boolean) {
    this.sky.visible = !on; this.fog.color.set(on ? "#F0DDBC" : "#C4E6F3"); if (!on) { this.scene.background = null; if (this.globe) this.globe.visible = false; return; }
    if (!this.wall) { const c = document.createElement("canvas"); c.width = 8; c.height = 512; const g = c.getContext("2d")!; const q = g.createLinearGradient(0, 0, 0, 512); for (const [a, k] of [[0, "#F3E3C6"], [0.55, "#EFDBB8"], [0.72, "#E7CEA5"], [0.8, "#E2C698"], [1, "#EBD5AF"]] as [number, string][]) q.addColorStop(a, k); g.fillStyle = q; g.fillRect(0, 0, 8, 512); this.wall = new THREE.CanvasTexture(c); this.wall.colorSpace = THREE.SRGBColorSpace; }
    this.scene.background = this.wall; if (!this.globe) { const G = (this.globe = new THREE.Group()), brass = new THREE.MeshStandardMaterial({ color: "#E3AE48", metalness: 0.7, roughness: 0.32, envMapIntensity: 1.8 }), wood = new THREE.MeshStandardMaterial({ color: "#9A623C", roughness: 0.55 }), add = (g: THREE.BufferGeometry, m: THREE.Material, y = 0) => { const x = new THREE.Mesh(g, m); x.position.y = y; x.frustumCulled = false; G.add(x); return x; }, lathe = (p: number[][]) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 48); add(new THREE.TorusGeometry(R * 1.13, 0.42, 12, 72, Math.PI * 1.16).rotateZ(-Math.PI * 0.66), brass); add(lathe([[0, 2.6], [0.9, 2.6], [1.3, 1.9], [0.8, 0.9], [1.5, 0]]), brass, -R * 1.13 - 2.6); add(lathe([[0, 0], [5.4, 0], [6, -0.4], [6.3, -1], [7.3, -1.4], [7.6, -2.2], [7.4, -2.6], [0, -2.6]]), wood, -R * 1.13 - 2.6); const sh = add(new THREE.PlaneGeometry(30, 9).rotateX(-1.25), new THREE.MeshBasicMaterial({ map: this.land.shade.mesh.material instanceof THREE.MeshBasicMaterial ? this.land.shade.mesh.material.map : null, color: "#6b4a26", transparent: true, opacity: 0.5, depthWrite: false, fog: false }), -R * 1.13 - 5.2); sh.renderOrder = -5; this.scene.add(G); } this.globe.visible = true;
  }
  constructor(host: HTMLElement) {
    this.lite = matchMedia("(pointer:coarse)").matches || innerWidth < 760; this.ratio = Math.min(devicePixelRatio, this.lite ? 1.4 : 1.6);
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" })); r.setPixelRatio(this.ratio); r.shadowMap.enabled = true; r.shadowMap.autoUpdate = false; this.skip = this.lite ? 2 : 1; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 0.94; host.append(r.domElement); r.domElement.setAttribute("aria-label", "3D globe. Drag to look around, pinch or scroll to zoom."); r.domElement.setAttribute("role", "img");
    const pm = new THREE.PMREMGenerator(r); this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.scene.environmentIntensity = 0.3; pm.dispose();
    this.scene.add(new THREE.HemisphereLight("#f3f1ea", "#cdb99a", 1.15)); const s = this.sun; s.castShadow = true; s.shadow.mapSize.setScalar(this.lite ? 1024 : 1536); s.shadow.bias = -0.0008; s.shadow.normalBias = 0.03; s.shadow.radius = 2.5; s.shadow.camera.near = 1; s.shadow.camera.far = 90; this.scene.add(s, s.target);
    this.scene.fog = this.fog; this.sky = this.paintSky(); this.scene.add(this.sky); this.land = new Land(this.lite); this.scene.add(this.land.group, this.camera); this.input(r.domElement); addEventListener("resize", () => this.resize()); this.resize(); r.setAnimationLoop((t) => this.frame(t));
  }
  /** A flat sky with clouds cut from paper, like on a travel poster. It turns with the camera. */
  private paintSky() {
    const c = document.createElement("canvas"); c.width = 2048; c.height = 1024; const g = c.getContext("2d")!, r = seeded(21); for (const [y, c2] of [[0, "#2F93D6"], [420, "#48A6E0"], [580, "#66B9E8"], [720, "#86CAEF"], [850, "#A6D9F4"]] as [number, string][]) { g.fillStyle = c2; g.fillRect(0, y, 2048, 1024 - y); }
    // big summer clouds in three rows: far and pale, near and white with a cool shadow, each with a flat base
    const puff = (x: number, y: number, s: number, lit: string, dim: string) => { const n = 5 + Math.floor(r() * 4), B: [number, number, number][] = Array.from({ length: n }, (_, i) => { const u = (i / (n - 1)) * 2 - 1; return [u * n * 0.34, -0.34 * (1 - u * u) - r() * 0.2, 0.42 + (1 - u * u) * (0.36 + r() * 0.22)]; }), half = n * 0.34 + 0.4; for (const wrap of [-2048, 0, 2048]) { g.save(); g.beginPath(); g.rect(x + wrap - s * half * 1.5, y - s * 3, s * half * 3, s * 3.18); g.clip(); for (const [col, dx, dy, k] of [[dim, 0, 0, 1], [lit, -0.09, -0.13, 0.93]] as [string, number, number, number][]) { g.fillStyle = col; for (const [a, b2, w] of B) { g.beginPath(); g.arc(x + wrap + (a + dx) * s, y + (b2 + dy) * s, w * s * k, 0, 7); g.fill(); } } g.restore(); } };
    for (let i = 0; i < 16; i++) puff(((i * 0.618) % 1) * 2048, 760 + r() * 60, 18 + r() * 14, "#D9EFF9", "#C3E4F5"); for (let i = 0; i < 11; i++) puff(((i * 0.618 + 0.21) % 1) * 2048, 610 + r() * 90, 30 + r() * 22, "#FFFFFF", "#CBE5F2"); for (let i = 0; i < 6; i++) puff(((i * 0.618 + 0.47) % 1) * 2048, 440 + r() * 90, 46 + r() * 34, "#FFFFFF", "#BFDEEF"); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; const m = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 20), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, depthWrite: false, toneMapped: false, fog: false })); m.renderOrder = -10; m.frustumCulled = false; return m;
  }
  inset(l: number, t: number, r: number, b: number) { this.box = { l, t, r: innerWidth - r, b: innerHeight - b }; }
  resize() { const w = innerWidth, h = innerHeight; this.renderer.setSize(w, h); this.camera.aspect = w / h; if (!this.box.r) this.box = { l: 0, t: 0, r: w, b: h }; }
  private input(el: HTMLElement) {
    const P = new Map<number, [number, number]>(); let gap = 0;
    el.addEventListener("pointerdown", (e) => { P.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); gap = 0; });
    el.addEventListener("pointermove", (e) => { const p = P.get(e.pointerId); if (!p) return; const n = P.size, k = this.now.view / this.pr / n / R, dx = (e.clientX - p[0]) * k, dy = ((e.clientY - p[1]) * k) / Math.max(0.5, Math.sin(this.now.pitch)); this.resetting = false; this.look.x -= dx; this.look.y += dy; if (Math.abs(dx) + Math.abs(dy) > 0.002) this.moved(); P.set(e.pointerId, [e.clientX, e.clientY]); if (n === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) this.zoom(gap / d); gap = d; } });
    const up = (e: PointerEvent) => { P.delete(e.pointerId); gap = 0; }; el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", (e) => { e.preventDefault(); this.zoom(Math.exp(e.deltaY * 0.0012)); this.moved(); }, { passive: false });
  }
  private zoom(k: number) { const v = this.to.view; this.look.zoom = Math.max(2.2 / v, Math.min(20 / v, this.look.zoom * k)); }
  recenter() { this.resetting = true; }
  /** Move the camera. A function as target is followed. ahead = a point the camera looks toward; left out, it keeps its direction. */
  shot(target: Target, s: Shot, ahead?: THREE.Vector3 | null) { const to = full(s), a = ahead ? ahead.clone() : null; this.drift = 0; if (this.mapMode) { this.saved = { target, to, ahead: a }; return; } this.target = target; this.to = to; this.ahead = a; this.age = 0; this.recenter(); }
  /** The whole globe, north up; closing it returns to where the game is */
  map(on: boolean, at?: THREE.Vector3) { if (on) { if (!this.mapMode) this.saved = { target: this.target, to: this.to, ahead: this.ahead }; this.mapMode = true; this.target = (at ?? this.u).clone(); this.to = full(at ? { view: 9, pitch: 1.2, sink: 0.2 } : SHOT.map); this.ahead = new THREE.Vector3(0, 40, 0); this.recenter(); } else if (this.mapMode) { this.mapMode = false; const s = this.saved!; this.target = s.target; this.to = s.to; this.ahead = s.ahead; this.recenter(); } }
  /** slow flight round the globe: behind the title, and before a trip */
  cruise(s: Shot = { view: 11.5, pitch: 0.72, sink: 0.5 }, pace = 0.07) { this.mapMode = false; this.drift = pace; this.since = this.t; this.to = full(s); this.ahead = new THREE.Vector3(0, 60, 0); this.recenter(); }
  every(f: (dt: number) => void) { this.jobs.add(f); return () => this.jobs.delete(f); }
  tween(sec: number, f: (t: number) => void) { return new Promise<void>((ok) => { let t = 0; const off = this.every((dt) => { t = Math.min(1, t + (dt * this.speed) / sec); f(t); if (t >= 1) { off(); ok(); } }); }); }
  wait(sec: number) { return this.tween(sec, () => {}); }
  /** jump to the target without a camera move */
  cut() { this.first = true; }
  private frame(ms: number) {
    const raw = (ms - this.last) / 1000 || 0.016, dt = Math.min(this.maxStep, raw); this.last = ms; this.t += dt;
    // slow device: lower the resolution step by step, never the frame rate
    if (raw < 0.5) { this.slow = damp(this.slow, raw > 0.027 ? 1 : 0, 0.5, dt); if (this.slow > 0.85 && this.ratio > 1) { this.ratio = Math.max(1, this.ratio - 0.25); this.renderer.setPixelRatio(this.ratio); this.slow = 0; } else if (this.slow > 0.85 && this.skip < 4) { this.skip++; this.slow = 0; } }
    if (!(this.tick++ % this.skip)) this.renderer.shadowMap.needsUpdate = true;
    for (const f of [...this.jobs]) f(dt); if (this.stand) { this.stand.update(dt, innerWidth, innerHeight); if (!this.hidden()) this.renderer.render(this.stand.scene, this.stand.camera); return; } this.place(dt); if (this.globe?.visible) this.globe.quaternion.copy(this.camera.quaternion); this.land.update(dt, this); if (!this.hidden()) this.renderer.render(this.scene, this.camera);
  }
  /** nothing is drawn while a full page covers the window */
  hidden: () => boolean = () => false;
  /** pixels per unit at distance 1 */
  get focal() { return innerHeight / 2 / Math.tan((this.camera.fov * Math.PI) / 360); }
  private turn = 0;
  private place(dt: number) {
    const b = this.box, n = this.now, l = this.look, fast = Math.sqrt(this.speed), e0 = glide(this.age / 2.1), e1 = glide((this.age += dt * fast) / 2.1), k = this.first ? 1 : Math.max(1 - Math.exp(-2.6 * fast * dt), e0 < 0.995 ? (e1 - e0) / (1 - e0) : 0), k2 = this.first ? 1 : 1 - Math.exp(-6 * dt); this.first = false; const u = this.u, f = this.f;
    if (this.drift) { const a = (this.t - this.since) * this.drift - 0.75, y = 0.34 + Math.sin(a * 0.8) * 0.16; this.target = new THREE.Vector3(Math.cos(a) * Math.cos(y), Math.sin(y), Math.sin(a) * Math.cos(y)).multiplyScalar(R); }
    if (this.resetting) { l.x -= l.x * k; l.y -= l.y * k; l.zoom += (1 - l.zoom) * k; if (Math.abs(l.x) + Math.abs(l.y) + Math.abs(l.zoom - 1) < 0.004) this.resetting = false; }
    const goal = (typeof this.target === "function" ? this.target() : this.target).clone(), h = goal.length() - R; goal.normalize(); const right = new THREE.Vector3().crossVectors(f, u).normalize(); if (l.x || l.y) goal.applyAxisAngle(u, 0).applyQuaternion(new THREE.Quaternion().setFromAxisAngle(right, -l.y)).applyQuaternion(new THREE.Quaternion().setFromAxisAngle(f, l.x)).normalize();
    // the direction travels along with the point, then turns toward the way ahead
    if (u.dot(goal) < -0.999) goal.applyAxisAngle(right, 0.05); if (k >= 1) u.copy(goal); else { const w = u.angleTo(goal); if (w > 1e-6) { const ax = new THREE.Vector3().crossVectors(u, goal).normalize(); u.applyAxisAngle(ax, w * k).normalize(); f.applyAxisAngle(ax, w * k); } } flat(f, u);
    if (this.ahead) { const g = this.ahead.clone().normalize(); if (Math.abs(g.dot(u)) < 0.9995) { flat(g, u); const a = Math.atan2(new THREE.Vector3().crossVectors(f, g).dot(u), f.dot(g)) * k; f.applyAxisAngle(u, a); this.turn += a; } }
    this.high += (Math.max(0, Math.min(3, h)) - this.high) * k; n.view = Math.exp(Math.log(n.view) + (Math.log(this.to.view * l.zoom) - Math.log(n.view)) * k); n.pitch += (this.to.pitch - n.pitch) * k; n.sink += (this.to.sink - n.sink) * k;
    this.cx += ((b.l + b.r) / 2 - this.cx) * k2; this.cy += ((b.t + b.b) / 2 - this.cy) * k2; this.pr += (Math.max(70, Math.min(b.r - b.l, (b.b - b.t) * 1.15) / 2) - this.pr) * k2;
    const d = (n.view * this.focal) / this.pr, W = innerWidth, H = innerHeight, c = this.camera; this.focus.copy(u).multiplyScalar((R + this.high + 0.35) * (1 - n.sink)); c.position.copy(this.focus).addScaledVector(u, Math.sin(n.pitch) * d).addScaledVector(f, -Math.cos(n.pitch) * d); const low = R + 0.9, len = c.position.length(); if (len < low) c.position.multiplyScalar(low / len); c.up.copy(n.pitch > 1.2 ? f : u); c.near = Math.max(0.2, d * 0.06); c.far = 500; c.lookAt(this.focus); c.setViewOffset(W, H, W / 2 - this.cx, H / 2 - this.cy, W, H); c.updateMatrixWorld(); this.fog.density = 0.1 / d;
    const x = new THREE.Vector3().crossVectors(u, f); this.sky.position.copy(c.position); this.sky.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, u, f)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -this.turn + this.t * 0.004));
    const e = Math.max(7, Math.min(20, n.view * 1.9)), s = this.sun.shadow.camera, at = u.clone().multiplyScalar(R * (1 - n.sink * 0.6)); if (Math.abs(s.right - e) > e * 0.06) { s.left = s.bottom = -e; s.right = s.top = e; s.updateProjectionMatrix(); }
    this.sun.target.position.copy(at); this.sun.position.copy(at).addScaledVector(u, 30).addScaledVector(x, 19 + Math.sin(this.t * 0.035) * 6).addScaledVector(f, -9 + Math.cos(this.t * 0.027) * 4); this.sun.target.updateMatrixWorld();
  }
  get dist() { return this.camera.position.distanceTo(this.focus); }
  /** Screen position of a point, in pixels */
  screen(p: THREE.Vector3): [number, number] { const v = p.clone().applyMatrix4(this.camera.matrixWorldInverse), z = Math.max(0.1, -v.z); return [this.cx + (v.x / z) * this.focal, this.cy - (v.y / z) * this.focal]; }
  /** Is a point of the ground (with something r wide on it) on screen, and not behind the globe? */
  sees(p: THREE.Vector3, r: number) { const c = this.camera.position, h = p.length(), a = Math.acos(Math.min(1, R / Math.max(R, c.length()))) + Math.acos(Math.min(1, R / (h + r * 0.6))); if (c.angleTo(p) > a) return false; const v = p.clone().applyMatrix4(this.camera.matrixWorldInverse), z = -v.z; if (z < -r) return false; if (z < r + 0.5) return true; const q = this.focal / z, X = this.cx + v.x * q, Y = this.cy - v.y * q, m = r * q * 1.4; return X > -m && X < innerWidth + m && Y > -m && Y < innerHeight + m; }
}
