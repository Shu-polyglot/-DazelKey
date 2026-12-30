import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BOARD, placeId, START } from "../core/board.ts";
import type { Mode, SpaceKind } from "../core/types.ts";
import { FERRIES, PLACES, RAILS } from "../core/world.ts";
import { Kit, PAINT } from "./kit.ts";
import { groundAt, lonlat, seeded } from "./land.ts";
import { landmark } from "./landmarks.ts";
import { drawFace, FONT, GLYPH, KIND, MODE } from "./look.ts";
import { bridgeParts, drive, lane, PILLARS, rideWay, roadLines, SPOT, strip, track, trail, walkWay, type Way } from "./paths.ts";
import { SITES } from "./site.ts";
import type { Stage } from "./stage.ts";
import { Names } from "./names.ts";
import { vivid } from "./surface.ts";
import { vehicle } from "./vehicles.ts";
import { t as say } from "../i18n.ts";

const THICK = 0.17, radius = (k: SpaceKind) => (k === "start" ? 1.02 : k === "city" ? 0.84 : k === "stop" ? 0.72 : 0.54);
export const wide = (id: number) => BOARD[id].kind === "start" || BOARD[id].kind === "city";
export const site = (id: number) => { const [x, z] = SITES[id]; return new THREE.Vector3(x, Math.max(0.12, groundAt(...lonlat(x, z))) + 0.1, z); };
const UPSIZE = 1.12;

function pill(name: string, fill: string, ink: string, glyph?: keyof typeof GLYPH) {
  const c = document.createElement("canvas"), g = c.getContext("2d")!, f = `800 54px ${FONT}`; g.font = f; const pad = glyph ? 78 : 30, w = Math.ceil(g.measureText(name).width) + pad + 30; c.width = w + 12; c.height = 100; g.font = f; g.lineWidth = 6; g.strokeStyle = "#ffffff"; g.fillStyle = fill; g.beginPath(); g.roundRect(6, 6, w, 88, 28); g.fill(); g.stroke(); g.fillStyle = ink; g.textBaseline = "middle"; g.fillText(name, pad + 6, 54); if (glyph) { g.save(); g.translate(20, 22); g.scale(2.3, 2.3); g.fill(new Path2D(GLYPH[glyph]), "evenodd"); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { t, r: c.width / c.height };
}
function sprite(p: { t: THREE.Texture; r: number }) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: p.t, transparent: true, toneMapped: false, depthTest: false, depthWrite: false, fog: false })); s.center.set(0.5, 0); s.renderOrder = 10; s.userData.r = p.r; s.frustumCulled = false; return s; }

export class BoardView {
  group = new THREE.Group(); private stage: Stage; private t = 0; private slot: [THREE.InstancedMesh, THREE.InstancedMesh, number][] = []; private marks: { o: THREE.Mesh }[] = [];
  private signs: { id: number; s: THREE.Sprite; at: THREE.Vector3; top: number; todo?: THREE.Texture; done?: THREE.Texture; toy: THREE.Object3D }[] = []; private hots = new Map<string, { g: THREE.Group; s: THREE.Sprite; k: number; on: boolean }>();
  private chunks: { m: THREE.Mesh; x: number; z: number }[] = []; private rings: THREE.InstancedMesh; private pin = new THREE.Group(); private pinAt: THREE.Vector3 | null = null; private traffic: { o: THREE.Object3D; w: Way; sec: number; off: number; air: boolean }[] = []; private floats: THREE.Object3D[] = [];
  constructor(stage: Stage) {
    this.stage = stage; this.group.add(this.names.mesh); this.tiles(); this.roads(); this.places(); this.moving(); this.clouds();
    this.rings = new THREE.InstancedMesh(new THREE.TorusGeometry(0.62, 0.075, 8, 36).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), 64); this.rings.count = 0; this.rings.frustumCulled = false; this.group.add(this.rings);
    const k = new Kit(); k.add(new THREE.ConeGeometry(0.17, 0.34, 20).rotateX(Math.PI), "#ff3d6e", 0, 0.17, 0).ball(0.2, "#ff3d6e", 0, 0.42, 0).ball(0.09, "#ffffff", 0, 0.46, 0.14); this.pin.add(k.mesh()); this.pin.visible = false; this.group.add(this.pin); stage.scene.add(this.group); stage.every((dt) => this.update(dt));
  }
  private names = new Names();
  private faces: { kind: SpaceKind; tx: THREE.CanvasTexture }[] = [];
  /** Writes all names on the board again, after a change of language */
  relabel() {
    this.names.write();
    for (const f of this.faces) { drawFace(f.kind, 256, f.tx.image as HTMLCanvasElement); f.tx.needsUpdate = true; }
    const swap = (s: THREE.Sprite, p: { t: THREE.Texture; r: number }) => { s.material.map = p.t; s.material.needsUpdate = true; s.userData.r = p.r; };
    for (const g of this.signs) { const p = BOARD[g.id].place!, c = p.kind === "city", was = g.done && g.s.material.map === g.done, a = pill(say(p.name), KIND[p.kind].dark, "#ffffff", c ? "city" : p.kind === "start" ? "start" : undefined), b = c ? pill(say(p.name), "#ffffff", KIND.city.dark, "city") : null; g.todo?.dispose(); g.done?.dispose(); g.todo = a.t; g.done = b?.t; swap(g.s, was && b ? b : a); }
    for (const x of this.hots.values()) { x.s.material.map?.dispose(); swap(x.s, pill(say("HOT SPOT"), "#e02440", "#ffe9a8", "hot")); }
  }
  private tiles() {
    const by = new Map<SpaceKind, number[]>(); for (const s of BOARD) by.set(s.kind, [...(by.get(s.kind) ?? []), s.id]); const o = new THREE.Object3D();
    for (const [kind, ids] of by) {
      const r = radius(kind), rim = new THREE.InstancedMesh(new THREE.LatheGeometry([[0, -THICK], [r * 0.88, -THICK], [r, -THICK * 0.55], [r, -THICK * 0.2], [r * 0.965, -0.012], [r * 0.93, 0]].map(([x, y]) => new THREE.Vector2(x, y)), kind === "city" || kind === "stop" || kind === "start" ? 36 : 26), vivid(new THREE.MeshStandardMaterial({ color: KIND[kind].dark, roughness: 0.45 })), ids.length), tx = new THREE.CanvasTexture(drawFace(kind)); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; this.faces.push({ kind, tx });
      const cap = new THREE.InstancedMesh(new THREE.CircleGeometry(r * 0.945, 32).rotateX(-Math.PI / 2).translate(0, 0.004, 0), vivid(new THREE.MeshStandardMaterial({ map: tx, roughness: 0.8, envMapIntensity: 0.3 })), ids.length);
      ids.forEach((id, i) => { o.position.copy(SPOT[id]); o.updateMatrix(); rim.setMatrixAt(i, o.matrix); cap.setMatrixAt(i, o.matrix); this.slot[id] = [rim, cap, i]; }); rim.castShadow = rim.receiveShadow = cap.receiveShadow = true; rim.frustumCulled = cap.frustumCulled = false; this.group.add(rim, cap);
    }
  }
  private roads() {
    const cell = new Map<string, THREE.BufferGeometry[]>(), put = (g: THREE.BufferGeometry, p: THREE.Vector3) => { const k = Math.round(p.x / 9) + "," + Math.round(p.z / 9); g.deleteAttribute("uv"); cell.set(k, [...(cell.get(k) ?? []), g.index ? g.toNonIndexed() : g]); };
    const run = (P: THREE.Vector3[], x0: number, x1: number, y0: number, y1: number, c: string) => { for (let i = 0; i < P.length - 1; i += 16) { const q = P.slice(i, i + 17); if (q.length > 1) put(strip(q, x0, x1, y0, y1, c), q[q.length >> 1]); } };
    for (const P of roadLines()) run(P, -0.24, 0.24, -0.06, 0.03, "#fff1d9"); for (const P of bridgeParts()) for (const s of [-1, 1]) run(P, s * 0.27 - 0.03, s * 0.27 + 0.03, -0.09, 0.07, "#ff8a5c");
    for (const l of RAILS) for (let i = 0; i < l.length - 1; i++) { const P = track(l[i], l[i + 1]).slice(3, -3); for (let k = 2; k < P.length - 2; k += 2) { const d = P[k + 1].clone().sub(P[k - 1]); put(paint(new THREE.BoxGeometry(0.34, 0.04, 0.09).rotateY(Math.atan2(d.x, d.z)).translate(P[k].x, P[k].y, P[k].z), "#8a6248"), P[k]); } for (const s of [-1, 1]) run(P, s * 0.1 - 0.02, s * 0.1 + 0.02, 0.01, 0.06, "#5c6b86"); }
    for (const [k, G] of cell) { const [x, z] = k.split(",").map((v) => Number(v) * 9), m = new THREE.Mesh(mergeGeometries(G), PAINT); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.group.add(m); this.chunks.push({ m, x, z }); }
    const o = new THREE.Object3D(), leg = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.19, 1, 12), new THREE.MeshStandardMaterial({ color: "#fff1d9", roughness: 0.7 }), PILLARS.length); PILLARS.forEach((p, i) => { const h = p.y - 0.12 + 0.4; o.position.set(p.x, p.y - 0.12 - h / 2, p.z); o.scale.set(1, h, 1); o.updateMatrix(); leg.setMatrixAt(i, o.matrix); }); leg.castShadow = leg.receiveShadow = true; leg.frustumCulled = false; this.group.add(leg);
    for (const f of FERRIES) { const P = lane(f.a, f.b), w: Way = { len: P.length * 0.2, at: (t, q = new THREE.Vector3()) => { const u = t * (P.length - 1), i = Math.min(P.length - 2, Math.floor(u)); return q.copy(P[i]).lerp(P[i + 1], u - i); } }, L = P.reduce((n, p, i) => (i ? n + p.distanceTo(P[i - 1]) : 0), 0), d = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.02, 0.26), new THREE.MeshBasicMaterial({ color: "#eafcff", transparent: true, opacity: 0.85 }), Math.floor(L / 0.62)); for (let i = 0; i < d.count; i++) { drive(o, w, (i + 0.5) / d.count, true); o.scale.set(1, 1, 1); o.position.y = 0.05; o.updateMatrix(); d.setMatrixAt(i, o.matrix); } d.frustumCulled = false; this.group.add(d); }
  }
  private places() {
    for (const p of PLACES) {
      const id = placeId(p.key), at = site(id), toy = landmark(p.key); toy.position.copy(at); toy.scale.setScalar(UPSIZE); toy.traverse((o) => (o.frustumCulled = false)); this.group.add(toy);
      const c = p.kind === "city", todo = pill(say(p.name), KIND[p.kind].dark, "#ffffff", c ? "city" : p.kind === "start" ? "start" : undefined), done = c ? pill(say(p.name), "#ffffff", KIND.city.dark, "city") : null, s = sprite(todo); this.group.add(s); this.signs.push({ id, s, at, top: toy.userData.top * UPSIZE + 0.18, todo: todo.t, done: done?.t, toy });
      if (id === START) continue; const g = new THREE.Group(), beam = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.66, 3.2, 28, 1, true).translate(0, 1.6, 0), new THREE.MeshBasicMaterial({ color: "#ffb43c", transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, alphaMap: fade() })), h = sprite(pill(say("HOT SPOT"), "#e02440", "#ffe9a8", "hot")); beam.frustumCulled = false; g.add(beam); g.position.copy(SPOT[id]); g.visible = h.visible = false; this.group.add(g, h); this.hots.set(p.key, { g, s: h, k: 0, on: false });
    }
  }
  /** Trains, ships and planes that belong to the scenery */
  private moving() {
    const add = (mode: Mode, a: string, b: string, off: number) => { const w = rideWay(mode, placeId(a), placeId(b)), o = vehicle(mode); o.scale.setScalar(mode === "plane" ? 0.62 : 0.78); this.group.add(o); this.traffic.push({ o, w, sec: w.len / (mode === "plane" ? 1.5 : mode === "train" ? 1.1 : 0.55), off, air: mode === "plane" }); };
    add("train", "madrid", "beijing", 0.2); add("train", "cairo", "capetown", 0.5); add("train", "newyork", "losangeles", 0.7); add("train", "perth", "cairns", 0.4); add("ferry", "start", "newyork", 0.3); add("ferry", "dakar", "rio", 0.6); add("ferry", "manila", "tokyo", 0.1); add("ferry", "perth", "capetown", 0.5); add("ferry", "honolulu", "losangeles", 0.8); add("plane", "tokyo", "paris", 0.1); add("plane", "rio", "dubai", 0.6); add("plane", "sydney", "losangeles", 0.35);
    for (const p of PLACES) if (p.modes.includes("balloon")) { const id = placeId(p.key), a = SPOT[id], s = site(id), o = vehicle("balloon"), d = a.clone().sub(s).setY(0).normalize(), q = new THREE.Vector3(-d.z, 0, d.x); o.scale.setScalar(0.62); o.position.copy(s).addScaledVector(q, 1.5).addScaledVector(d, -0.4); o.position.y = Math.max(o.position.y, Math.max(0, groundAt(...lonlat(o.position.x, o.position.z)))) + 0.55; o.userData.y = o.position.y; this.group.add(o); this.floats.push(o); }
  }
  private clouds() {
    const n = this.stage.lite ? 40 : 60, m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, emissive: "#bfd8ea", emissiveIntensity: 0.35 }), n * 4), o = new THREE.Object3D(), r = seeded(5); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, x = Math.cos(a) * (43 + r() * 9), z = -3 + Math.sin(a) * (24 + r() * 7), s = 1.1 + r() * 1.3; for (let j = 0; j < 4; j++) { o.position.set(x + (j - 1.5) * s * 0.95, 1.1 + (j % 3 ? 0.5 * s : 0) + r() * 0.3, z + (r() - 0.5) * s); o.scale.set(s, s * 0.62, s * 0.8); o.updateMatrix(); m.setMatrixAt(i * 4 + j, o.matrix); } } m.frustumCulled = false; this.group.add(m);
  }
  /** k = 0..1: the tile dips under a landing */
  bump(id: number, k: number) { const [a, b, i] = this.slot[id], m = new THREE.Matrix4().makeTranslation(SPOT[id].x, SPOT[id].y - k * 0.09, SPOT[id].z); for (const x of [a, b]) { x.setMatrixAt(i, m); x.instanceMatrix.needsUpdate = true; } }
  /** City signs: orange while the stamp is missing, white once it is collected */
  needs(stamps: string[]) { for (const g of this.signs) if (g.done) { const m = g.s.material, t = stamps.includes(BOARD[g.id].place!.key) ? g.done : g.todo!; if (m.map !== t) { m.map = t; m.needsUpdate = true; } } }
  /** Marks the best next stamp */
  target(id: number | null) { this.pinAt = id === null ? null : SPOT[id]; this.pin.visible = id !== null; }
  hot(keys: string[]) { for (const [k, h] of this.hots) h.on = keys.includes(k); }
  /** Rings on the spaces a move can end on */
  ends(ids: number[], color = "#ffffff") { this.rings.count = Math.min(64, ids.length); (this.rings.material as THREE.MeshBasicMaterial).color.set(color); this.ringIds = ids.slice(0, 64); this.turnRings(); } private ringIds: number[] = [];
  private turnRings() { const o = new THREE.Object3D(); this.ringIds.forEach((id, i) => { o.position.copy(SPOT[id]); o.position.y += 0.08; o.scale.setScalar((radius(BOARD[id].kind) / 0.54) * (1 + Math.sin(this.t * 5) * 0.05)); o.updateMatrix(); this.rings.setMatrixAt(i, o.matrix); }); this.rings.instanceMatrix.needsUpdate = true; }
  /** Coloured lines on the map: roads at a fork, or the way of a ride */
  roadsTo(list: { ids: number[]; color: string }[]) { this.unmark(); for (const l of list) this.mark(trail(walkWay(l.ids), l.color, 0.1)); }
  rideTo(mode: Mode, from: number, to: string[]) { this.unmark(); for (const k of to) this.mark(trail(rideWay(mode, from, placeId(k)), MODE[mode].color, 0.09, true, 0.2)); }
  unmark() { for (const { o } of this.marks) { this.group.remove(o); o.geometry.dispose(); (o.material as THREE.Material).dispose(); } this.marks = []; }
  private mark(o: THREE.Mesh) { this.group.add(o); this.marks.push({ o }); }
  signsOn = true;
  private update(dt: number) {
    this.t += dt; this.names.strength(this.stage.mapMode ? 1 : 0.6); const T = this.t, st = this.stage, D = st.dist; for (const { o } of this.marks) (o.material as THREE.ShaderMaterial).uniforms.time.value = T; if (this.ringIds.length) this.turnRings();
    for (const c of this.chunks) c.m.visible = st.sees(c.x, 0.5, c.z, 7.5); for (const r of this.traffic) { const u = (T / r.sec + r.off * 2) % 2, back = u > 1, t = 0.03 + (back ? 2 - u : u) * 0.94, w: Way = back ? { len: r.w.len, at: (x, o) => r.w.at(1 - x, o) } : r.w; drive(r.o, w, back ? 1 - t : t); const e = Math.min(1, Math.min(t - 0.03, 0.97 - t) * 14); r.o.scale.setScalar(Math.max(0.001, (r.air ? 0.62 : 0.78) * e)); }
    this.floats.forEach((o, i) => { o.position.y = o.userData.y + Math.sin(T * 0.9 + i) * 0.12; o.rotation.y = T * 0.15 + i; });
    if (this.pinAt) { this.pin.position.copy(this.pinAt); this.pin.position.y += 1.75 + Math.abs(Math.sin(T * 2.6)) * 0.25; this.pin.rotation.y = Math.sin(T) * 0.4; this.pin.scale.setScalar(Math.max(1, D * 0.045)); }
    // signs keep a readable size; far ones step back so the picture stays calm
    const h = (D * (st.mapMode ? 22 : 27)) / st.f, up = new THREE.Vector3().setFromMatrixColumn(st.camera.matrixWorld, 1); for (const g of this.signs) { g.toy.visible = st.sees(g.at.x, 1, g.at.z, 2.4); const d = Math.hypot(g.at.x - st.focus.x, g.at.z - st.focus.z), a = !this.signsOn ? 0 : st.mapMode ? 1 : Math.max(0, Math.min(1, (D * 0.95 - d) / (D * 0.25))), hot = this.hots.get(BOARD[g.id].place!.key); g.s.visible = a > 0.02; g.s.material.opacity = a; g.s.scale.set(h * g.s.userData.r, h, 1); g.s.position.copy(g.at); g.s.position.y += g.top; const s = g.todo && g.s.material.map === g.done ? 0.86 : 1; g.s.scale.multiplyScalar(s);
      if (hot) { hot.k += ((hot.on ? 1 : 0) - hot.k) * Math.min(1, dt * 5); hot.g.visible = hot.k > 0.02; hot.s.visible = hot.k > 0.02 && a > 0.02; hot.g.scale.set(1, hot.k * (1 + Math.sin(T * 2.4) * 0.06), 1); hot.s.material.opacity = hot.k * a; hot.s.scale.set(h * hot.s.userData.r * 0.86, h * 0.86, 1); hot.s.position.copy(g.s.position).addScaledVector(up, h * 0.98); } }
    if (st.mapMode && this.signsOn) { // on the wide map a name never covers another one; stamps, START and hot spots come first
      const px = (h * st.f) / D, taken: number[][] = [], rank = (g: (typeof this.signs)[number]) => (this.hots.get(BOARD[g.id].place!.key)?.on ? 0 : g.todo || BOARD[g.id].kind === "start" ? 1 : 2);
      for (const g of [...this.signs].sort((a, b) => rank(a) - rank(b) || a.id - b.id)) { const [x, y] = st.screen(g.s.position), w = (px * g.s.userData.r) / 2, hot = rank(g) === 0, box = [x - w, y - px * (hot ? 1.5 : 0.5), x + w, y + px * 0.5]; if (taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1])) { g.s.visible = false; } else taken.push(box); }
    }
  }
}
function paint(g: THREE.BufferGeometry, c: string) { const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g; }
let fadeMap: THREE.CanvasTexture | null = null;
function fade() { if (fadeMap) return fadeMap; const c = document.createElement("canvas"); c.width = 4; c.height = 64; const g = c.getContext("2d")!, q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, "#000"); q.addColorStop(1, "#fff"); g.fillStyle = q; g.fillRect(0, 0, 4, 64); return (fadeMap = new THREE.CanvasTexture(c)); }
