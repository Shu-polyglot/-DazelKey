import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { flat, R } from "./globe.ts";
import { skyDome } from "./sky.ts";
import { Land } from "./land.ts";
import { Frame } from "./frame.ts";
import { NIGHT, SUNNY } from "./paint.ts";

export const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
/** cubic-bezier(.22, 1, .36, 1): sets off at once and arrives softly */
const glide = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 4.4;
export const ease = { io: (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), out: (t: number) => 1 - (1 - t) ** 3 };
/** view = how much ground around the target is seen (units), pitch = how steeply the camera looks down, sink = 0 looks at the ground, 1 at the middle of the globe */
export interface Shot { view: number; pitch: number; sink?: number }
/** 52 degrees, with a lens of 35 degrees: the angle of the whole game. Only the line-up in front of a landmark is lower. */
const TILT = (52 * Math.PI) / 180;
export const SHOT = { turn: { view: 7.4, pitch: TILT }, walk: { view: 4.6, pitch: TILT - 0.16 }, fork: { view: 7, pitch: TILT }, event: { view: 2.9, pitch: 0.36 }, ride: { view: 6.4, pitch: TILT }, look: { view: 8, pitch: TILT }, map: { view: 17.4, pitch: 1.45, sink: 1 } } satisfies Record<string, Shot>;
/** on the whole globe no place is spared: a direction no point has */
const UPWARD = new THREE.Vector3(0, 0, 0);
type Target = THREE.Vector3 | (() => THREE.Vector3);
type Full = Required<Shot>;
const full = (s: Shot): Full => ({ view: s.view, pitch: s.pitch, sink: s.sink ?? 0 });

/** The camera moves over the globe: u = the point it looks at, f = the way ahead (up on the screen) */
export class Stage {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(35, 1, 0.3, 400); land: Land; private instrument: Frame; private day = new THREE.Vector3(); readonly lite: boolean;
  /** playback speed */
  speed = 1; maxStep = 0.05; private sun = new THREE.DirectionalLight("#ffeccb", 3.5); private jobs = new Set<(dt: number) => void>(); private last = 0; private sky: THREE.Mesh;
  private was = new THREE.Vector3(0, 0, 1); private since = 0; u = new THREE.Vector3(0, 0, 1); f = new THREE.Vector3(0, 1, 0); focus = new THREE.Vector3(); private high = 0; private target: Target = new THREE.Vector3(0, 0, R); private ahead: THREE.Vector3 | null = null; private to: Full = full(SHOT.map); private now: Full = full(SHOT.map); private saved: { target: Target; to: Full; ahead: THREE.Vector3 | null } | null = null;
  /** what the player changed by hand; the next camera move clears it */
  private look = { zoom: 1 }; private resetting = false; moved = () => {}; mapMode = false; private drift = 0; private t = 0;
  /** screen area left free by the panels */
  box = { l: 0, t: 0, r: 0, b: 0 }; cx = 0; cy = 0; private pr = 1; private first = true; private age = 9; private fog = new THREE.FogExp2("#A9B79E", 0.004); private slow = 0; private tick = 0; private skip = 1; private ratio: number;
  /** another set in front of the camera: then the globe is not drawn */
  stand: { scene: THREE.Scene; camera: THREE.PerspectiveCamera; update: (dt: number, w: number, h: number) => void } | null = null;
  constructor(host: HTMLElement) {
    this.lite = matchMedia("(pointer:coarse)").matches || innerWidth < 760; this.ratio = Math.min(devicePixelRatio, this.lite ? 1.4 : 1.6);
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" })); r.setPixelRatio(this.ratio); r.shadowMap.enabled = true; r.shadowMap.autoUpdate = false; this.skip = this.lite ? 2 : 1; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1; host.append(r.domElement); r.domElement.setAttribute("aria-label", "3D globe. Drag to look around, pinch or scroll to zoom."); r.domElement.setAttribute("role", "img");
    const pm = new THREE.PMREMGenerator(r); this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.scene.environmentIntensity = 0.26; pm.dispose();
    this.scene.add(new THREE.HemisphereLight("#e9e6cf", "#b99a68", 1.05)); const s = this.sun; s.castShadow = true; s.shadow.mapSize.setScalar(this.lite ? 1024 : 1536); s.shadow.bias = -0.0008; s.shadow.normalBias = 0.03; s.shadow.radius = 2.5; s.shadow.camera.near = 1; s.shadow.camera.far = 90; this.scene.add(s, s.target);
    this.scene.fog = this.fog; this.sky = skyDome(); this.scene.add(this.sky); this.land = new Land(this.lite); this.instrument = new Frame(this.scene.environment); this.scene.add(this.instrument.group, this.land.group, this.camera); this.input(r.domElement); addEventListener("resize", () => this.resize()); this.resize(); r.setAnimationLoop((t) => this.frame(t));
  }
  /** auto = as sharp as the device can keep smooth; high and low stay as they are */
  private fixed = false; quality(q: "auto" | "high" | "low") { this.fixed = q !== "auto"; this.slow = 0; this.ratio = q === "high" ? Math.min(devicePixelRatio, 2) : q === "low" ? Math.min(1, devicePixelRatio * 0.75) : Math.min(devicePixelRatio, this.lite ? 1.4 : 1.6); this.skip = q === "low" ? 3 : q === "high" ? 1 : this.lite ? 2 : 1; this.renderer.setPixelRatio(this.ratio); this.resize(); }
  inset(l: number, t: number, r: number, b: number) { this.box = { l, t, r: innerWidth - r, b: innerHeight - b }; }
  resize() { const w = innerWidth, h = innerHeight; this.renderer.setSize(w, h); this.camera.aspect = w / h; if (!this.box.r) this.box = { l: 0, t: 0, r: w, b: h }; }
  /* ---- the hand on the globe: the point that was taken stays under the pointer. Nothing lags behind, and a push lets the globe run on. ---- */
  /** free = the view belongs to the hand until the next camera move. hold = the point of the globe that sticks to a place on the screen */
  private free = false; private hold: { g: THREE.Vector3; x: number; y: number; till: number } | null = null; private fingers = new Map<number, [number, number]>(); private spin = new THREE.Vector3(); private stir = 0; private calm = matchMedia("(prefers-reduced-motion:reduce)");
  private input(el: HTMLElement) {
    const P = this.fingers; let gap = 0, way = 0; el.style.cursor = "grab";
    const mid = (): [number, number] => { const L = [...P.values()]; return [L.reduce((n, p) => n + p[0], 0) / L.length, L.reduce((n, p) => n + p[1], 0) / L.length]; }, take = () => { gap = 0; if (!P.size) return; const [x, y] = mid(); this.hold = { g: this.touch(x, y), x, y, till: Infinity }; };
    el.addEventListener("pointerdown", (e) => { if (e.button > 0) return; P.set(e.pointerId, [e.clientX, e.clientY]); try { el.setPointerCapture(e.pointerId); } catch { /* the finger is gone already */ } if (P.size === 1) way = 0; this.spin.set(0, 0, 0); el.style.cursor = "grabbing"; take(); });
    el.addEventListener("pointermove", (e) => {
      const p = P.get(e.pointerId), h = this.hold; if (!p || !h) return; way += Math.hypot(e.clientX - p[0], e.clientY - p[1]); P.set(e.pointerId, [e.clientX, e.clientY]); if (way < 4) return; // a tap is no drag
      if (!this.free) { this.grip(); h.g = this.touch(h.x, h.y); } this.moved(); this.stir = this.t; [h.x, h.y] = mid(); if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap && d > 8) this.zoom(gap / d); gap = d; }
    });
    const up = (e: PointerEvent) => { if (!P.delete(e.pointerId)) return; if (P.size) { take(); return; } this.hold = null; el.style.cursor = "grab"; if (this.t - this.stir > 0.09 || this.calm.matches) this.spin.set(0, 0, 0); this.stir = this.t; if (this.late) { this.late = false; this.recenter(); } }; el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); el.addEventListener("lostpointercapture", up);
    // the wheel (or two fingers on a touchpad) zooms toward the pointer
    el.addEventListener("wheel", (e) => { e.preventDefault(); const px = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1); this.grip(); this.spin.set(0, 0, 0); this.zoom(Math.exp(Math.max(-90, Math.min(90, px)) * (e.ctrlKey ? 0.01 : 0.0022))); if (!P.size) { const h = this.hold; if (!h || Math.hypot(h.x - e.clientX, h.y - e.clientY) > 3) this.hold = { g: this.touch(e.clientX, e.clientY), x: e.clientX, y: e.clientY, till: 0 }; this.hold!.till = this.t + 0.5; } this.stir = this.t; this.moved(); }, { passive: false });
  }
  private late = false;
  private grip() { if (this.free) return; this.free = true; this.resetting = false; this.look.zoom = this.now.view / this.to.view; }
  /** The point of the globe under a place on the screen, as a direction. Beside the globe it is the nearest point of its edge. */
  private touch(x: number, y: number) { const c = this.camera, o = c.position, d = new THREE.Vector3((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2, 0.5).unproject(c).sub(o).normalize(), b = o.dot(d), q = b * b - o.lengthSq() + R * R; return o.clone().addScaledVector(d, q > 0 ? -b - Math.sqrt(q) : -b).normalize(); }
  /** Turns the view so that the point that is held lies under the pointer again */
  private follow(dt: number) {
    const h = this.hold, q = new THREE.Quaternion(), ax = new THREE.Vector3(); if (h && this.t > h.till) this.hold = null;
    if (this.hold) {
      const p = this.touch(h!.x, h!.y); let a = p.angleTo(h!.g); ax.crossVectors(p, h!.g); if (ax.lengthSq() > 1e-14) { ax.normalize(); // close to the edge a pixel is a very long way: there the globe turns at a speed that can be followed
        const most = 2.6 * dt; if (a > most) { a = most; } q.setFromAxisAngle(ax, a); this.u.applyQuaternion(q).normalize(); this.f.applyQuaternion(q); if (a >= most) h!.g.copy(p.applyQuaternion(q)); } else a = 0;
      if (h!.till === Infinity) this.spin.lerp(ax.multiplyScalar(a / Math.max(0.004, dt)), 1 - Math.exp(-dt * 22));
    } else if (this.spin.lengthSq() > 0.0004) { const v = Math.min(3, this.spin.length()); q.setFromAxisAngle(ax.copy(this.spin).normalize(), v * dt); this.u.applyQuaternion(q).normalize(); this.f.applyQuaternion(q); this.spin.multiplyScalar(Math.exp(-3.4 * dt)); this.stir = this.t; } else this.spin.set(0, 0, 0);
    flat(this.f, this.u);
  }
  private zoom(k: number) { const v = this.to.view, near = this.to.sink > 0.6 ? ((R + 6) * this.pr) / this.focal : 2.2; this.look.zoom = Math.max(near / v, Math.min(Math.max(20, v) / v, this.look.zoom * k)); }
  /** back to where the game is; while a finger is down it waits for the finger */
  recenter() { if (this.fingers.size && this.free) { this.late = true; return; } this.free = false; this.hold = null; this.spin.set(0, 0, 0); this.age = 0; this.resetting = true; }
  /** Move the camera. A function as target is followed. ahead = a point the camera looks toward; left out, it keeps its direction. */
  shot(target: Target, s: Shot, ahead?: THREE.Vector3 | null) { const to = full(s), a = ahead ? ahead.clone() : null; this.drift = 0; if (this.mapMode) { this.saved = { target, to, ahead: a }; return; } this.target = target; this.to = to; this.ahead = a; this.age = 0; this.recenter(); }
  /** The whole globe, north up; closing it returns to where the game is */
  map(on: boolean, at?: THREE.Vector3) { if (on) { if (!this.mapMode) this.saved = { target: this.target, to: this.to, ahead: this.ahead }; this.mapMode = true; this.target = (at ?? this.u).clone(); this.to = full(at ? { view: 9, pitch: 1.2, sink: 0.2 } : SHOT.map); this.ahead = new THREE.Vector3(0, 40, 0); this.recenter(); } else if (this.mapMode) { this.mapMode = false; const s = this.saved!; this.target = s.target; this.to = s.to; this.ahead = s.ahead; this.recenter(); } }
  /** slow flight round the globe: behind the title, and before a trip */
  /** the bright morning of the title */ sunny = false;
  cruise(s: Shot = { view: 11.5, pitch: 0.72, sink: 0.5 }, pace = 0.07) { this.day.set(0, 0, 0); this.mapMode = false; this.drift = pace; this.since = this.t; this.to = full(s); this.ahead = new THREE.Vector3(0, 60, 0); this.recenter(); }
  every(f: (dt: number) => void) { this.jobs.add(f); return () => this.jobs.delete(f); }
  tween(sec: number, f: (t: number) => void) { return new Promise<void>((ok) => { let t = 0; const off = this.every((dt) => { t = Math.min(1, t + (dt * this.speed) / sec); f(t); if (t >= 1) { off(); ok(); } }); }); }
  wait(sec: number) { return this.tween(sec, () => {}); }
  /** jump to the target without a camera move */
  cut() { this.day.set(0, 0, 0); this.first = true; this.fingers.clear(); this.late = false; this.recenter(); }
  private frame(ms: number) {
    const raw = (ms - this.last) / 1000 || 0.016, dt = Math.min(this.maxStep, raw); this.last = ms; this.t += dt;
    // slow device: lower the resolution step by step, never the frame rate
    if (raw < 0.5 && !this.fixed) { this.slow = damp(this.slow, raw > 0.027 ? 1 : 0, 0.5, dt); if (this.slow > 0.85 && this.ratio > 1) { this.ratio = Math.max(1, this.ratio - 0.25); this.renderer.setPixelRatio(this.ratio); this.slow = 0; } else if (this.slow > 0.85 && this.skip < 4) { this.skip++; this.slow = 0; } }
    if (!(this.tick++ % this.skip)) this.renderer.shadowMap.needsUpdate = true;
    for (const f of [...this.jobs]) f(dt); if (this.stand) { this.stand.update(dt, innerWidth, innerHeight); if (!this.hidden()) this.renderer.render(this.stand.scene, this.stand.camera); return; } this.place(dt); this.land.update(dt, this); if (this.hidden()) return; this.instrument.update(this); this.sunset(dt); SUNNY.value += ((this.sunny ? 1 : 0) - SUNNY.value) * (1 - Math.exp(-1.3 * dt)); NIGHT.on.value = 1 - SUNNY.value; this.renderer.render(this.scene, this.camera); NIGHT.on.value = 0;
  }
  /** Night comes in slowly from the side away from the sun, and swings back. It never reaches the place where the game is. */
  private sunset(dt: number) { const a = this.t * 0.03, x = new THREE.Vector3().crossVectors(this.u, this.f), v = this.u.clone().multiplyScalar(0.42 + 0.16 * Math.sin(a * 0.7)).addScaledVector(x, 0.9).addScaledVector(this.f, 0.55 * Math.sin(a)).normalize(); if (this.day.lengthSq() < 0.1) this.day.copy(v); this.day.lerp(v, 1 - Math.exp(-0.7 * dt)).normalize(); NIGHT.way.value.copy(this.day); NIGHT.here.value.copy(this.now.sink > 0.6 ? UPWARD : this.u); }
  /** nothing is drawn while a full page covers the window */
  hidden: () => boolean = () => false;
  /** pixels per unit at distance 1 */
  get focal() { return innerHeight / 2 / Math.tan((this.camera.fov * Math.PI) / 360); }
  private place(dt: number) {
    const b = this.box, n = this.now, l = this.look, fast = Math.sqrt(this.speed), e0 = glide(this.age / 2.1), e1 = glide((this.age += dt * fast) / 2.1), k = this.first ? 1 : Math.max(1 - Math.exp(-2.6 * fast * dt), e0 < 0.995 ? (e1 - e0) / (1 - e0) : 0), k2 = this.first ? 1 : 1 - Math.exp(-6 * dt); this.first = false; const u = this.u, f = this.f;
    if (this.drift) { const a = (this.t - this.since) * this.drift - 0.75, y = 0.34 + Math.sin(a * 0.8) * 0.16; this.target = new THREE.Vector3(Math.cos(a) * Math.cos(y), Math.sin(y), Math.sin(a) * Math.cos(y)).multiplyScalar(R); }
    if (this.resetting) { l.zoom += (1 - l.zoom) * k; if (Math.abs(l.zoom - 1) < 0.004) { l.zoom = 1; this.resetting = false; } }
    if (this.free && this.drift && !this.fingers.size && this.t - this.stir > 3.5) this.recenter(); // behind the title the flight goes on after a while
    const mine = this.free; if (mine) { this.follow(dt); if (this.mapMode && !this.hold) { const g = flat(new THREE.Vector3(0, 1, 0), u), a = Math.atan2(new THREE.Vector3().crossVectors(f, g).dot(u), f.dot(g)); f.applyAxisAngle(u, a * (1 - Math.exp(-4 * dt))); } }
    else {
    const goal = (typeof this.target === "function" ? this.target() : this.target).clone(), h = goal.length() - R; goal.normalize(); const right = new THREE.Vector3().crossVectors(f, u).normalize(); this.high += (Math.max(0, Math.min(3, h)) - this.high) * k;
    // the direction travels along with the point, then turns toward the way ahead
    if (u.dot(goal) < -0.999) goal.applyAxisAngle(right, 0.05); if (k >= 1) u.copy(goal); else { const w = u.angleTo(goal); if (w > 1e-6) { const ax = new THREE.Vector3().crossVectors(u, goal).normalize(); u.applyAxisAngle(ax, w * k).normalize(); f.applyAxisAngle(ax, w * k); } } flat(f, u);
    if (this.ahead) { const g = this.ahead.clone().normalize(); if (Math.abs(g.dot(u)) < 0.9995) { flat(g, u); const a = Math.atan2(new THREE.Vector3().crossVectors(f, g).dot(u), f.dot(g)) * k; f.applyAxisAngle(u, a); } }
    }
    n.view = Math.exp(Math.log(n.view) + (Math.log(this.to.view * l.zoom) - Math.log(n.view)) * (mine ? 1 - Math.exp(-14 * dt) : k)); n.pitch += (this.to.pitch - n.pitch) * k; n.sink += (this.to.sink - n.sink) * k;
    this.cx += ((b.l + b.r) / 2 - this.cx) * k2; this.cy += ((b.t + b.b) / 2 - this.cy) * k2; this.pr += (Math.max(70, Math.min(b.r - b.l, (b.b - b.t) * 1.15) / 2) - this.pr) * k2;
    const d = (n.view * this.focal) / this.pr, W = innerWidth, H = innerHeight, c = this.camera; this.focus.copy(u).multiplyScalar((R + this.high + 0.35) * (1 - n.sink)); c.position.copy(this.focus).addScaledVector(u, Math.sin(n.pitch) * d).addScaledVector(f, -Math.cos(n.pitch) * d); const low = R + 0.9, len = c.position.length(); if (len < low) c.position.multiplyScalar(low / len); c.up.copy(n.pitch > 1.2 ? f : u); c.near = Math.max(0.2, d * 0.06); c.far = 500; c.lookAt(this.focus); c.setViewOffset(W, H, W / 2 - this.cx, H / 2 - this.cy, W, H); c.updateMatrixWorld(); this.fog.density = 0.1 / d;
    const x = new THREE.Vector3().crossVectors(u, f); { const q = (this.sky.material as THREE.ShaderMaterial).uniforms, v = u.clone().sub(this.was); this.was.copy(u); q.shift.value.x += Math.max(-0.2, Math.min(0.2, v.dot(x))); q.shift.value.y = Math.max(-0.12, Math.min(0.12, q.shift.value.y * 0.985 - v.dot(f) * 0.35)); q.time.value = this.t; q.aspect.value = W / H; }
    const e = Math.max(7, Math.min(20, n.view * 1.9)), s = this.sun.shadow.camera, at = u.clone().multiplyScalar(R * (1 - n.sink * 0.6)); if (Math.abs(s.right - e) > e * 0.06) { s.left = s.bottom = -e; s.right = s.top = e; s.updateProjectionMatrix(); }
    this.sun.target.position.copy(at); this.sun.position.copy(at).addScaledVector(u, 30).addScaledVector(x, 19 + Math.sin(this.t * 0.035) * 6).addScaledVector(f, -9 + Math.cos(this.t * 0.027) * 4); this.sun.target.updateMatrixWorld();
  }
  get dist() { return this.camera.position.distanceTo(this.focus); }
  /** Screen position of a point, in pixels */
  screen(p: THREE.Vector3): [number, number] { const v = p.clone().applyMatrix4(this.camera.matrixWorldInverse), z = Math.max(0.1, -v.z); return [this.cx + (v.x / z) * this.focal, this.cy - (v.y / z) * this.focal]; }
  /** Is a point of the ground (with something r wide on it) on screen, and not behind the globe? */
  sees(p: THREE.Vector3, r: number) { const c = this.camera.position, h = p.length(), a = Math.acos(Math.min(1, R / Math.max(R, c.length()))) + Math.acos(Math.min(1, R / (h + r * 0.6))); if (c.angleTo(p) > a) return false; const v = p.clone().applyMatrix4(this.camera.matrixWorldInverse), z = -v.z; if (z < -r) return false; if (z < r + 0.5) return true; const q = this.focal / z, X = this.cx + v.x * q, Y = this.cy - v.y * q, m = r * q * 1.4; return X > -m && X < innerWidth + m && Y > -m && Y < innerHeight + m; }
}
