import * as THREE from "three";
import { BOARD, CITIES, TRACK } from "../core/board.ts";
import type { CityKey, Space, SpaceKind } from "../core/types.ts";
import { groundAt, R, stand, v3 } from "./globe.ts";
import { HEIGHT, landmark } from "./landmarks.ts";
import { Kit } from "./kit.ts";
import { makePlane } from "./travelers.ts";
import type { Stage } from "./stage.ts";

export const KIND: Record<SpaceKind, { label: string; color: string; dark: string }> = {
  start: { label: "START", color: "#ff5f8f", dark: "#c93263" }, city: { label: "STAMP", color: "#ffffff", dark: "#ff8a3c" }, bonus: { label: "BONUS", color: "#ffc72e", dark: "#d18f00" },
  chance: { label: "CHANCE", color: "#8a5cf0", dark: "#5f34c4" }, rest: { label: "REST", color: "#2bb3a3", dark: "#12796e" }, festival: { label: "FESTIVAL", color: "#ff6b57", dark: "#c63d2b" },
};
export const FONT = '"Grandstander Variable",sans-serif';
/** Every tile floats at the same height above the planet, on a short pillar */
export const TOP = R + 0.62; const THICK = 0.2;
export const spaceN = (id: number) => v3(BOARD[id].lon, BOARD[id].lat, 1);
export const spaceAt = (id: number) => spaceN(id).multiplyScalar(TOP);
export const big = (id: number) => BOARD[id].kind === "start";
const radius = (s: Space) => (s.kind === "start" ? 1.0 : s.city ? 0.66 : 0.56);

function star(g: CanvasRenderingContext2D, r: number, r2: number, n = 5) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n - Math.PI / 2, q = i % 2 ? r2 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); }
/** Icon plus one English word */
export function drawFace(kind: SpaceKind, size = 256) {
  const c = document.createElement("canvas"); c.width = c.height = size; const g = c.getContext("2d")!, k = KIND[kind]; g.scale(size / 256, size / 256); g.fillStyle = kind === "city" ? k.dark : "#ffffff"; g.fillRect(0, 0, 256, 256); g.translate(128, 128);
  g.fillStyle = k.color; g.beginPath(); g.arc(0, 0, 108, 0, 7); g.fill(); const ink = kind === "bonus" ? "#4b2f00" : kind === "city" ? "#c4500a" : "#ffffff"; g.fillStyle = g.strokeStyle = ink; g.lineWidth = 12; g.lineCap = g.lineJoin = "round"; g.save(); g.translate(0, -22);
  if (kind === "bonus") { g.rotate(-0.14); g.beginPath(); g.roundRect(-56, -32, 112, 64, 12); g.fill(); g.fillStyle = k.color; for (const x of [-56, 56]) { g.beginPath(); g.arc(x, 0, 14, 0, 7); g.fill(); } star(g, 22, 10); g.fill(); }
  else if (kind === "chance") { g.font = `900 124px ${FONT}`; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillText("?", 0, 44); }
  else if (kind === "rest") { g.beginPath(); g.arc(-4, 0, 46, 0.35, 5.2); g.arc(20, -18, 40, 4.6, 0.95, true); g.closePath(); g.fill(); g.font = `800 40px ${FONT}`; g.fillText("z", 34, 0); g.font = `800 28px ${FONT}`; g.fillText("z", 56, -24); }
  else if (kind === "festival") { for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5; g.beginPath(); g.moveTo(Math.cos(a) * 16, Math.sin(a) * 16); g.lineTo(Math.cos(a) * 34, Math.sin(a) * 34); g.stroke(); g.beginPath(); g.arc(Math.cos(a) * 52, Math.sin(a) * 52, 7, 0, 7); g.fill(); } }
  else if (kind === "start") { g.beginPath(); g.moveTo(-34, 48); g.lineTo(-34, -48); g.stroke(); g.beginPath(); g.moveTo(-34, -46); g.lineTo(48, -24); g.lineTo(-34, 4); g.fill(); }
  else { g.beginPath(); g.roundRect(-46, 30, 92, 18, 6); g.fill(); g.beginPath(); g.moveTo(-34, 22); g.lineTo(34, 22); g.lineTo(26, 2); g.quadraticCurveTo(8, -6, 12, -24); g.arc(0, -36, 20, 0.6, Math.PI - 0.6, true); g.quadraticCurveTo(-8, -6, -26, 2); g.closePath(); g.fill(); }
  g.restore(); g.fillStyle = ink; const w = k.label; g.font = `800 ${w.length > 7 ? 33 : w.length > 5 ? 38 : 42}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillText(w, 0, 74); return c;
}
function label(name: string) {
  const c = document.createElement("canvas"), g = c.getContext("2d")!, f = `800 58px ${FONT}`; g.font = f; const w = Math.ceil(g.measureText(name).width) + 56; c.width = w; c.height = 92; g.font = f; g.fillStyle = "#2b2350"; g.beginPath(); g.roundRect(0, 0, w, 92, 30); g.fill(); g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(name, w / 2, 51);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, toneMapped: false })); s.scale.set((w / 92) * 0.58, 0.58, 1); s.center.set(0.5, 0); return s;
}
/** Great-circle arc that rises above the planet */
export function flightArc(a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number, lift: number) {
  const A = a.clone().normalize(), B = b.clone().normalize(), w = Math.max(0.02, A.angleTo(B)), ax = new THREE.Vector3().crossVectors(A, B); if (ax.lengthSq() < 1e-8) ax.set(0, 1, 0); ax.normalize();
  return { w, at: (t: number, out = new THREE.Vector3()) => out.copy(A).applyAxisAngle(ax, w * t).multiplyScalar(ra + (rb - ra) * t + Math.sin(t * Math.PI) * lift) };
}
export function aimPlane(p: THREE.Object3D, at: (t: number) => THREE.Vector3, t: number) { const q = at(t), d = at(Math.min(1, t + 0.01)).sub(at(Math.max(0, t - 0.01))).normalize(), x = new THREE.Vector3().crossVectors(q.clone().normalize(), d).normalize(); p.position.copy(q); p.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, new THREE.Vector3().crossVectors(d, x), d)); }
export function arcMesh(at: (t: number) => THREE.Vector3, len: number, color: string, r = 0.045) {
  class C extends THREE.Curve<THREE.Vector3> { getPoint(t: number, o = new THREE.Vector3()) { return o.copy(at(t)); } }
  const g = new THREE.Group(), u = { time: { value: 0 }, n: { value: Math.max(5, Math.round(len / 0.5)) }, c: { value: new THREE.Color(color) } }, curve = new C();
  const mat = (halo: boolean) => new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: "varying vec2 q;varying vec3 n;varying vec3 v;void main(){q=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}",
    fragmentShader: `uniform float time;uniform float n;uniform vec3 c;varying vec2 q;varying vec3 n2;void main(){}`.replace("varying vec3 n2;void main(){}", halo ? "varying vec3 v;void main(){float e=smoothstep(0.,.06,q.x)*smoothstep(1.,.94,q.x);float d=.55+.45*sin(q.x*n*6.2832-time*5.);gl_FragColor=vec4(c,.3*e*d);}" : "varying vec3 v;void main(){float d=abs(fract(q.x*n-time*.8)-.5);float a=smoothstep(.33,.28,d)*smoothstep(0.,.03,q.x)*smoothstep(1.,.97,q.x);if(a<.02)discard;gl_FragColor=vec4(mix(vec3(1.),c,.12),a);}") });
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, r * 2.6, 8), mat(true)), new THREE.Mesh(new THREE.TubeGeometry(curve, 64, r, 6), mat(false))); g.children.forEach((m, i) => (m.renderOrder = 2 + i));
  return { group: g, tick: (dt: number) => (u.time.value += dt), free: () => g.children.forEach((m) => { (m as THREE.Mesh).geometry.dispose(); ((m as THREE.Mesh).material as THREE.Material).dispose(); }) };
}

export class BoardView {
  group = new THREE.Group(); private tiles: THREE.Mesh[] = []; private t = 0; private routes: { at: (t: number) => THREE.Vector3; plane: THREE.Object3D; tick: (dt: number) => void; sec: number; o: number; back: boolean }[] = []; private balloons: THREE.Object3D[] = []; private pin = new THREE.Group(); private signs: { s: THREE.Sprite; n: THREE.Vector3; base: number; h: number }[] = []; private stage: Stage;
  constructor(stage: Stage) {
    this.stage = stage; const geo = new Map<number, THREE.BufferGeometry>(), mats: Partial<Record<SpaceKind, THREE.Material[]>> = {}, pill = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.3, 1, 14), new THREE.MeshStandardMaterial({ color: "#fff4e2", roughness: 0.7 }), BOARD.length), o = new THREE.Object3D();
    for (const s of BOARD) {
      const r = radius(s), k = KIND[s.kind]; if (!geo.has(r)) geo.set(r, new THREE.LatheGeometry([[0, -THICK], [r * 0.86, -THICK], [r * 1.0, -THICK * 0.55], [r, -THICK * 0.2], [r * 0.965, -0.012], [r * 0.93, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 44));
      if (!mats[s.kind]) { const t = new THREE.CanvasTexture(drawFace(s.kind)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; mats[s.kind] = [new THREE.MeshStandardMaterial({ color: k.dark, roughness: 0.45 }), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, envMapIntensity: 0.35 })]; }
      const n = spaceN(s.id), rim = new THREE.Mesh(geo.get(r)!, mats[s.kind]![0]), cap = new THREE.Mesh(new THREE.CircleGeometry(r * 0.94, 44).rotateX(-Math.PI / 2), mats[s.kind]![1]); cap.position.y = 0.002; rim.add(cap); rim.position.copy(n).multiplyScalar(TOP); stand(rim, n); rim.castShadow = rim.receiveShadow = cap.receiveShadow = true; this.group.add(rim); this.tiles.push(rim);
      const base = groundAt(s.lon, s.lat) - 0.05, h = TOP - THICK - base; o.position.copy(n).multiplyScalar(base + h / 2); stand(o, n); o.scale.set(s.kind === "start" ? 2.4 : 1, h, s.kind === "start" ? 2.4 : 1); o.updateMatrix(); pill.setMatrixAt(s.id, o.matrix);
    }
    pill.castShadow = pill.receiveShadow = true; this.group.add(pill, this.bridge()); this.places(); this.festival(); this.flights(); this.sky(); this.group.add(this.pin); this.makePin(); stage.every((dt) => this.update(dt));
  }
  /** The raised walkway between the tiles */
  private bridge() {
    const pts = TRACK.flatMap((t) => t.slice(0, -1)).map((p) => new THREE.Vector3(...p)), n = pts.length, W = 0.2, y1 = TOP - 0.1, y0 = y1 - 0.1, pos: number[] = [], idx: number[] = [];
    pts.forEach((p, i) => { const d = pts[(i + 1) % n].clone().sub(pts[(i - 1 + n) % n]), x = new THREE.Vector3().crossVectors(d, p).normalize(); for (const [s, y] of [[-1, y1], [1, y1], [1, y0], [-1, y0]]) { const q = p.clone().multiplyScalar(y).addScaledVector(x, s * W); pos.push(q.x, q.y, q.z); } const a = i * 4, b = ((i + 1) % n) * 4; for (let j = 0; j < 4; j++) { const k = (j + 1) % 4; idx.push(a + j, a + k, b + j, a + k, b + k, b + j); } });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); const m = new THREE.Mesh(f, new THREE.MeshStandardMaterial({ color: "#fff4e2", roughness: 0.7, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; return m;
  }
  private places() {
    for (const c of Object.values(CITIES)) { const n = v3(c.lon, c.lat, 1), g = new THREE.Group(), y = Math.max(R + 0.02, groundAt(c.lon, c.lat)) + 0.1; g.position.copy(n).multiplyScalar(y); stand(g, n); const m = landmark(c.key), S = 1.28; m.scale.setScalar(S); g.add(m); const l = label(c.name); this.signs.push({ s: l, n, base: y, h: HEIGHT[c.key] * S + 0.14 }); this.group.add(g, l); }
  }
  /** Bunting and lanterns around START */
  private festival() {
    const g = new THREE.Group(), n = spaceN(0), k = new Kit(), col = ["#ff6b57", "#14b3a4", "#8a5cf0", "#ffc72e"], P: THREE.Vector3[] = []; for (let i = 0; i < 7; i++) { const a = -Math.PI * 0.94 + (i / 6) * Math.PI * 0.88, x = Math.cos(a) * 1.22, z = Math.sin(a) * 1.22; P.push(new THREE.Vector3(x, 1.25, z)); k.bar([x, -0.1, z], [x, 1.27, z], 0.028, "#fff4e2").ball(0.07, col[i % 4], x, 1.3, z); }
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { const sag = (t: number) => P[i].clone().lerp(P[i + 1], t).setY(1.24 - Math.sin(t * Math.PI) * 0.16), a = sag(j / 5), b = sag((j + 1) / 5), m = a.clone().lerp(b, 0.5); k.bar(a.toArray(), b.toArray(), 0.008, "#ffffff", 0.008, 5); const d = b.clone().sub(a); k.add(new THREE.ConeGeometry(0.075, 0.17, 3).scale(1, 1, 0.16).rotateX(Math.PI), col[(i + j) % 4], m.x, m.y - 0.09, m.z, 0, Math.atan2(-d.z, d.x)); }
    g.add(k.mesh()); g.position.copy(n).multiplyScalar(TOP); stand(g, n); this.group.add(g);
  }
  private flights() {
    const L: [CityKey, CityKey, string][] = [["newyork", "paris", "#ffb52e"], ["cairo", "tokyo", "#ff7a66"], ["tokyo", "sydney", "#9a74ff"], ["rio", "cairo", "#1fc0ae"], ["sydney", "newyork", "#ff8fc0"]];
    L.forEach(([a, b, color], i) => { const A = CITIES[a], B = CITIES[b], p = v3(A.lon, A.lat, 1), q = v3(B.lon, B.lat, 1), w = p.angleTo(q), arc = flightArc(p, q, R + 1.1, R + 1.1, 0.7 + w * 0.75), m = arcMesh(arc.at, w * R * 1.25, color), plane = makePlane(color); plane.scale.setScalar(0.8); this.group.add(m.group, plane); this.routes.push({ at: arc.at, plane, tick: m.tick, sec: 3 + w * 2.6, o: i * 1.7, back: false }); });
  }
  private sky() {
    [["#ff6b57", "#ffe6bd", 60, -8], ["#14b3a4", "#ffffff", -100, 14], ["#8a5cf0", "#ffc72e", 176, 6]].forEach(([a, b, lon, lat]) => { const k = new Kit(); for (let i = 0; i < 10; i++) k.add(new THREE.SphereGeometry(0.34, 6, 16, (i * Math.PI) / 5, Math.PI / 5, 0, Math.PI * 0.82).scale(1, 1.12, 1), (i % 2 ? a : b) as string, 0, 0.62, 0); k.box(0.15, 0.12, 0.15, "#a9764a", 0, 0, 0); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.bar([x * 0.07, 0.1, z * 0.07], [x * 0.13, 0.33, z * 0.13], 0.007, "#6b4630", 0.007, 4); const g = new THREE.Group(), m = k.mesh(); g.add(m); const n = v3(lon as number, lat as number, 1); g.position.copy(n).multiplyScalar(R + 1.7); stand(g, n); g.userData = { n }; this.group.add(g); this.balloons.push(g); });
  }
  private makePin() { const k = new Kit(); k.add(new THREE.ConeGeometry(0.16, 0.3, 20).rotateX(Math.PI), "#ff5f8f", 0, 0.15, 0).ball(0.17, "#ff5f8f", 0, 0.36, 0).ball(0.075, "#ffffff", 0, 0.38, 0.12); const m = k.mesh(); m.castShadow = false; this.pin.add(m); this.pin.visible = false; }
  /** Marks where the active traveler gets the next stamp */
  target(id: number | null) { this.pin.visible = id !== null; if (id === null) return; const n = spaceN(id); this.pin.userData = { n }; stand(this.pin, n); }
  /** k = 0..1: the tile dips under a landing */
  bump(id: number, k: number) { this.tiles[id].position.copy(spaceN(id)).multiplyScalar(TOP - k * 0.1); }
  get planes() { return this.routes.map((r) => r.plane.position.toArray()); }
  private update(dt: number) {
    this.t += dt; for (const r of this.routes) { r.tick(dt); const u = ((this.t + r.o) / r.sec) % 2, b = u > 1, t = b ? 2 - u : u, e = 0.02 + t * 0.96, at = b ? (x: number) => r.at(1 - x) : r.at; aimPlane(r.plane, at, b ? 1 - e : e); r.plane.scale.setScalar(0.8 * Math.min(1, Math.min(t, 1 - t) * 14 + 0.001)); }
    // City names stand above a landmark at the edge of the planet, and slide below it when seen from above
    const up = this.stage.camera.up; for (const { s, n, base, h } of this.signs) { const f = Math.min(1, Math.max(0, (this.stage.facing(n) - 0.45) / 0.35)), k = f * f * (3 - 2 * f); s.position.copy(n).multiplyScalar(base + h * (1 - k) + 0.7 * k).addScaledVector(up, -1.75 * k); }
    this.balloons.forEach((b, i) => { const n = b.userData.n as THREE.Vector3; b.position.copy(n).multiplyScalar(R + 1.75 + Math.sin(this.t * 0.9 + i * 2) * 0.14); }); if (this.pin.visible) this.pin.position.copy(this.pin.userData.n as THREE.Vector3).multiplyScalar(TOP + 0.3 + Math.abs(Math.sin(this.t * 2.8)) * 0.24);
  }
}
