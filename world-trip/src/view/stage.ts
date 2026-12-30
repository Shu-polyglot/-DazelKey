import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Globe, R } from "./globe.ts";

export const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
export const ease = { io: (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), out: (t: number) => 1 - (1 - t) ** 3 };
/** Radius the camera keeps in view: FULL fits the planet and everything standing on it, CLOSE fits the planet itself */
export const FULL = R * 1.3, CLOSE = R * 1.15;
const Yaxis = new THREE.Vector3(0, 1, 0);

export class Stage {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(30, 1, 0.5, 300); globe: Globe; readonly lite: boolean;
  /** playback speed (fast-forward button) */
  speed = 1; private sun = new THREE.DirectionalLight("#fff0d8", 2.7); private jobs = new Set<(dt: number) => void>(); private last = 0;
  private focus = new THREE.Vector3(0, 0.4, 1).normalize(); private aim = this.focus.clone(); private follow: (() => THREE.Vector3) | null = null; private spin = 0;
  private want = FULL; private view = FULL; private tilt = 0.7; private aimTilt = 0.7; private look = { yaw: 0, pitch: 0, zoom: 1 };
  /** free screen area for the planet, in pixels */
  private box = { l: 0, t: 0, r: 0, b: 0 }; private cx = 0; private cy = 0; private pr = 1; private first = true; private mode: "title" | "game" = "title"; private slow = 0; private ratio: number;
  constructor(host: HTMLElement) {
    this.lite = matchMedia("(pointer:coarse)").matches || innerWidth < 760; this.ratio = Math.min(devicePixelRatio, this.lite ? 1.75 : 2);
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" })); r.setPixelRatio(this.ratio); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.02; host.append(r.domElement); r.domElement.setAttribute("aria-label", "3D planet board. Drag to look around."); r.domElement.setAttribute("role", "img");
    const c = document.createElement("canvas"); c.width = 8; c.height = 512; const g = c.getContext("2d")!, q = g.createLinearGradient(0, 0, 0, 512); for (const [o, k] of [[0, "#6f7be8"], [0.42, "#b9a4f0"], [0.72, "#ffc3b8"], [1, "#ffe6bd"]] as [number, string][]) q.addColorStop(o, k); g.fillStyle = q; g.fillRect(0, 0, 8, 512); const bg = new THREE.CanvasTexture(c); bg.colorSpace = THREE.SRGBColorSpace; this.scene.background = bg;
    const pm = new THREE.PMREMGenerator(r); this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.scene.environmentIntensity = 0.4; pm.dispose();
    this.scene.add(new THREE.HemisphereLight("#f4f0ff", "#ffcfa8", 1.05)); const s = this.sun; s.castShadow = true; s.shadow.mapSize.setScalar(this.lite ? 1024 : 2048); s.shadow.bias = -0.0005; s.shadow.normalBias = 0.03; s.shadow.radius = 3; const sc = s.shadow.camera; sc.left = sc.bottom = -7.6; sc.right = sc.top = 7.6; sc.near = 1; sc.far = 40; this.scene.add(s, s.target);
    this.globe = new Globe(this.lite); this.scene.add(this.globe.group, this.camera); this.input(r.domElement); addEventListener("resize", () => this.resize()); this.resize(); r.setAnimationLoop((t) => this.frame(t));
  }
  layout(mode: "title" | "game") { this.mode = mode; this.resize(); }
  resize() {
    const w = innerWidth, h = innerHeight; this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); const tall = w <= h, low = h < 480 && !tall;
    this.box = this.mode === "title" ? (tall ? { l: 0, r: w, t: h * 0.09, b: Math.max(h * 0.4, h - 452) } : { l: 0, r: w - Math.min(440, w * 0.5), t: h * 0.24, b: h - 8 })
      : tall ? { l: 0, r: w, t: 158, b: h - 214 } : low ? { l: 150, r: w - 230, t: 6, b: h - 6 } : { l: 190, r: w - 190, t: 78, b: h - 168 };
  }
  private input(el: HTMLElement) {
    const P = new Map<number, [number, number]>(); let gap = 0;
    el.addEventListener("pointerdown", (e) => { P.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); gap = 0; });
    el.addEventListener("pointermove", (e) => { const p = P.get(e.pointerId); if (!p) return; if (P.size === 1) { const k = 0.75 / this.pr; this.look.yaw -= (e.clientX - p[0]) * k; this.look.pitch = Math.max(-1.1, Math.min(1.1, this.look.pitch + (e.clientY - p[1]) * k)); } P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) this.zoom(gap / d); gap = d; } });
    const up = (e: PointerEvent) => { P.delete(e.pointerId); gap = 0; }; el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", (e) => { e.preventDefault(); this.zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
  }
  private zoom(k: number) { this.look.zoom = Math.max(0.55, Math.min(1.5, this.look.zoom * k)); }
  resetLook() { this.look.yaw = Math.atan2(Math.sin(this.look.yaw), Math.cos(this.look.yaw)); this.resetting = true; } private resetting = false;
  /** Follow something on the planet. The planet itself always stays in frame. */
  shot(target: THREE.Vector3 | (() => THREE.Vector3), view = FULL, tilt = 0.6) { this.follow = typeof target === "function" ? target : () => target; this.want = view; this.aimTilt = tilt; this.spin = 0; this.resetLook(); }
  orbit() { this.follow = null; this.spin = 0.16; this.want = FULL; this.aimTilt = 0.22; this.resetLook(); }
  every(f: (dt: number) => void) { this.jobs.add(f); return () => this.jobs.delete(f); }
  tween(sec: number, f: (t: number) => void) { return new Promise<void>((ok) => { let t = 0; const off = this.every((dt) => { t = Math.min(1, t + (dt * this.speed) / sec); f(t); if (t >= 1) { off(); ok(); } }); }); }
  wait(sec: number) { return this.tween(sec, () => {}); }
  private frame(ms: number) {
    const raw = (ms - this.last) / 1000 || 0.016, dt = Math.min(0.05, raw); this.last = ms;
    // slow device: lower the resolution step by step, never the frame rate
    if (raw < 0.5) { this.slow = damp(this.slow, raw > 0.027 ? 1 : 0, 0.5, dt); if (this.slow > 0.85 && this.ratio > 1) { this.ratio = Math.max(1, this.ratio - 0.25); this.renderer.setPixelRatio(this.ratio); this.slow = 0; } }
    for (const f of [...this.jobs]) f(dt);
    if (this.follow) this.aim.copy(this.follow()).normalize(); else if (this.spin) { this.aim.applyAxisAngle(Yaxis, this.spin * dt); this.aim.y = damp(this.aim.y, 0.3, 1, dt); this.aim.normalize(); }
    const k = 3.2 * Math.sqrt(this.speed), a = this.focus.angleTo(this.aim); if (a > 1e-5) { const ax = new THREE.Vector3().crossVectors(this.focus, this.aim); if (ax.lengthSq() < 1e-10) ax.copy(Yaxis); this.focus.applyAxisAngle(ax.normalize(), a * (1 - Math.exp(-k * dt))).normalize(); }
    if (this.resetting) { const l = this.look; l.yaw = damp(l.yaw, 0, 6, dt); l.pitch = damp(l.pitch, 0, 6, dt); l.zoom = damp(l.zoom, 1, 6, dt); if (Math.abs(l.yaw) + Math.abs(l.pitch) + Math.abs(l.zoom - 1) < 0.01) this.resetting = false; }
    this.view = damp(this.view, this.want * this.look.zoom, k * 0.7, dt); this.tilt = damp(this.tilt, this.aimTilt, k * 0.7, dt); this.globe.update(dt); this.place(dt); this.renderer.render(this.scene, this.camera);
  }
  /** pixels per unit at distance 1 */
  private get f() { return innerHeight / 2 / Math.tan((this.camera.fov * Math.PI) / 360); }
  private place(dt: number) {
    const b = this.box, k = this.first ? 1 : 1 - Math.exp(-5 * dt); this.first = false; this.cx += ((b.l + b.r) / 2 - this.cx) * k; this.cy += ((b.t + b.b) / 2 - this.cy) * k; this.pr += (Math.max(60, Math.min(b.r - b.l, b.b - b.t) / 2 - 4) - this.pr) * k;
    // The camera looks at the planet's centre. The followed point sits in the upper half, so travelers stand up against the sky.
    const n = this.focus, north = new THREE.Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize(), c = Math.cos(this.tilt), s = Math.sin(this.tilt), dir = n.clone().multiplyScalar(c).addScaledVector(north, -s), up = north.clone().multiplyScalar(c).addScaledVector(n, s);
    dir.applyAxisAngle(up, this.look.yaw); const right = new THREE.Vector3().crossVectors(up, dir).normalize(); dir.applyAxisAngle(right, -this.look.pitch); up.applyAxisAngle(right, -this.look.pitch);
    const dist = this.view * Math.sqrt(1 + (this.f / this.pr) ** 2), W = innerWidth, H = innerHeight; this.camera.up.copy(up); this.camera.position.copy(dir).multiplyScalar(dist); this.camera.lookAt(0, 0, 0); this.camera.setViewOffset(W, H, W / 2 - this.cx, H / 2 - this.cy, W, H);
    this.sun.target.position.set(0, 0, 0); this.sun.position.copy(dir).multiplyScalar(13).addScaledVector(up, 11).addScaledVector(right, -9);
  }
  /** Where the die rests, in camera space. DICE is chosen so that it is about 78 px wide on a phone. */
  private depth() { const px = Math.min(innerWidth, innerHeight) < 480 ? 76 : 96; return (0.62 * this.f) / px; }
  dicePoint() { const z = this.depth(), W = innerWidth, H = innerHeight, tall = W <= H, low = H < 480 && !tall, x = low ? W - 300 : tall ? W / 2 : W / 2 + 292, y = low ? H - 62 : H - (tall ? 240 : 96); return new THREE.Vector3(((x - this.cx) / this.f) * z, ((this.cy - y) / this.f) * z, -z); }
  /** 1 = seen from straight above, 0 = at the edge of the planet */
  facing(n: THREE.Vector3) { return n.dot(this.camera.position) / this.camera.position.length(); }
  /** how far to the side the die enters from */
  diceRoom() { return ((innerWidth < innerHeight ? 0.42 : 0.24) * innerWidth * this.depth()) / this.f; }
}
