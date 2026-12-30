import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Globe, R, v3 } from "./globe.ts";

export const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
export const ease = { io: (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), out: (t: number) => 1 - (1 - t) ** 3, back: (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2 };

export class Stage {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200); globe: Globe;
  /** コマ送りの速さ（はやおくり用） */
  speed = 1; private sun = new THREE.DirectionalLight("#fff4dc", 2.5); private jobs = new Set<(dt: number) => void>(); private last = 0;
  private focus = v3(150, 25, 1); private aim = v3(150, 25, 1); private dist = 40; private aimDist = 30; private tilt = 0.2; private aimTilt = 0.2; private spin = 0; private follow: (() => THREE.Vector3) | null = null;
  private look = { lon: 0, lat: 0, zoom: 1, held: false }; readonly lite: boolean; private shift = 0; lift = 0;
  constructor(host: HTMLElement) {
    this.lite = matchMedia("(pointer:coarse)").matches || innerWidth < 760;
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" })); r.setPixelRatio(Math.min(devicePixelRatio, this.lite ? 1.75 : 2)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.04; host.append(r.domElement);
    const c = document.createElement("canvas"); c.width = 8; c.height = 512; const g = c.getContext("2d")!, q = g.createLinearGradient(0, 0, 0, 512); for (const [o, k] of [[0, "#2f9be8"], [0.5, "#86d3f8"], [1, "#e6f8ff"]] as [number, string][]) q.addColorStop(o, k); g.fillStyle = q; g.fillRect(0, 0, 8, 512); const bg = new THREE.CanvasTexture(c); bg.colorSpace = THREE.SRGBColorSpace; this.scene.background = bg;
    const pm = new THREE.PMREMGenerator(r); this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.scene.environmentIntensity = 0.42; pm.dispose();
    this.scene.add(new THREE.HemisphereLight("#eaf7ff", "#7fb7a0", 0.95)); const s = this.sun; s.castShadow = true; s.shadow.mapSize.setScalar(this.lite ? 1024 : 2048); s.shadow.bias = -0.0006; s.shadow.normalBias = 0.025; const sc = s.shadow.camera; sc.left = sc.bottom = -9; sc.right = sc.top = 9; sc.near = 1; sc.far = 60; this.scene.add(s, s.target);
    this.globe = new Globe(this.lite); this.scene.add(this.globe.group, this.camera); this.input(r.domElement); addEventListener("resize", () => this.resize()); this.resize(); r.setAnimationLoop((t) => this.frame(t));
  }
  resize() { const w = innerWidth, h = innerHeight; this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.fov = w < h ? 46 : 36; this.camera.updateProjectionMatrix(); }
  private get narrow() { return innerWidth < innerHeight; }
  private input(el: HTMLElement) {
    const P = new Map<number, [number, number]>(); let gap = 0;
    el.addEventListener("pointerdown", (e) => { P.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); this.look.held = true; gap = 0; });
    el.addEventListener("pointermove", (e) => { const p = P.get(e.pointerId); if (!p) return; if (P.size === 1) { const k = (this.dist / 30) * 0.32; this.look.lon -= (e.clientX - p[0]) * k; this.look.lat = Math.max(-70, Math.min(70, this.look.lat + (e.clientY - p[1]) * k)); } P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) this.zoom(gap / d); gap = d; } });
    const up = (e: PointerEvent) => { P.delete(e.pointerId); gap = 0; if (!P.size) this.look.held = false; }; el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", (e) => { e.preventDefault(); this.zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
  }
  private zoom(k: number) { this.look.zoom = Math.max(0.5, Math.min(2.6, this.look.zoom * k)); }
  resetLook() { this.look.lon = this.look.lat = 0; this.look.zoom = 1; }
  /** 追いかける相手、距離、かたむき */
  shot(target: THREE.Vector3 | (() => THREE.Vector3), dist: number, tilt = 0.75, keep = false) { this.follow = typeof target === "function" ? target : () => target; this.aimDist = dist * (this.narrow ? 1.22 : 1); this.aimTilt = tilt; this.spin = 0; if (!keep) this.resetLook(); }
  orbit(dist: number) { this.follow = null; this.spin = 0.14; this.aimDist = dist * (this.narrow ? 1.35 : 1); this.aimTilt = 0.12; this.resetLook(); }
  cut() { this.track(); this.focus.copy(this.aim); this.dist = this.aimDist; this.tilt = this.aimTilt; }
  private track() { if (this.follow) this.aim.copy(this.follow()).normalize(); }
  every(f: (dt: number) => void) { this.jobs.add(f); return () => this.jobs.delete(f); }
  tween(sec: number, f: (t: number) => void) { return new Promise<void>((ok) => { let t = 0; const off = this.every((dt) => { t = Math.min(1, t + (dt * this.speed) / sec); f(t); if (t >= 1) { off(); ok(); } }); }); }
  wait(sec: number) { return this.tween(sec, () => {}); }
  private frame(ms: number) {
    const dt = Math.min(0.05, (ms - this.last) / 1000 || 0.016); this.last = ms; for (const f of [...this.jobs]) f(dt);
    this.track(); if (this.spin) this.aim.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.spin * dt);
    const k = 3.6 * Math.sqrt(this.speed), a = this.focus.angleTo(this.aim); if (a > 1e-5) { const ax = new THREE.Vector3().crossVectors(this.focus, this.aim); if (ax.lengthSq() < 1e-10) ax.set(0, 1, 0); this.focus.applyAxisAngle(ax.normalize(), a * (1 - Math.exp(-k * dt))).normalize(); }
    this.dist = damp(this.dist, this.aimDist * this.look.zoom, k * 0.8, dt); this.tilt = damp(this.tilt, this.aimTilt, k * 0.8, dt); this.shift = damp(this.shift, this.lift, 5, dt); this.globe.update(dt); this.place(this.focus); this.renderer.render(this.scene, this.camera);
  }
  private place(f: THREE.Vector3) {
    let lat = Math.asin(f.y) * 57.2958 + this.look.lat, lon = Math.atan2(f.z, -f.x) * 57.2958 - 180 + this.look.lon; lat = Math.max(-78, Math.min(78, lat)); const n = v3(lon, lat, 1), north = new THREE.Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize(), east = new THREE.Vector3().crossVectors(north, n).normalize(), at = n.clone().multiplyScalar(R + 0.35);
    this.camera.up.copy(north); this.camera.position.copy(at).addScaledVector(n, this.dist * Math.cos(this.tilt)).addScaledVector(north, -this.dist * Math.sin(this.tilt)); this.camera.lookAt(at); this.camera.setViewOffset(innerWidth, innerHeight, 0, this.shift * innerHeight, innerWidth, innerHeight);
    this.sun.target.position.copy(n).multiplyScalar(R); this.sun.position.copy(n).multiplyScalar(R + 20).addScaledVector(north, 11).addScaledVector(east, -13);
  }
  /** 名所の前で記念写真。画面の描画をそのまま小さく切り取る */
  snap(at: THREE.Vector3, up: THREE.Vector3, from: THREE.Vector3): string {
    const part = Math.min(1, (this.camera.aspect * 330) / 420), c = new THREE.PerspectiveCamera((Math.atan(Math.tan(0.28) / part) * 360) / Math.PI, this.camera.aspect, 0.1, 100); c.position.copy(from); c.up.copy(up); c.lookAt(at); const e = this.renderer.domElement; this.renderer.render(this.scene, c);
    const o = document.createElement("canvas"); o.width = 420; o.height = 330; const h = Math.min(e.height, (e.width * 330) / 420) , w = (h * 420) / 330; o.getContext("2d")!.drawImage(e, (e.width - w) / 2, (e.height - h) / 2, w, h, 0, 0, 420, 330); const url = o.toDataURL("image/jpeg", 0.86); this.renderer.render(this.scene, this.camera); return url;
  }
}
