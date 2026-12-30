import * as THREE from "three";
import { BLINK } from "../core/signal.ts";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BOARD, placeId, START } from "../core/board.ts";
import type { Mode, SpaceKind } from "../core/types.ts";
import { FERRIES, PLACES, RAILS } from "../core/world.ts";
import { Kit, PAINT } from "./kit.ts";
import { BODY, plain } from "./figure.ts";
import { groundAt, lonlat } from "./land.ts";
import { sight } from "./landmarks.ts";
import { LOD, M, thin } from "./matter.ts";
import { drawStep, FONT, GLYPH, KIND, MODE } from "./look.ts";
import { bridgeParts, drive, lane, PILLARS, rideWay, roadLines, SPOT, strip, planks, cobbles, track, trail, walkWay, type Way } from "./paths.ts";
import { SITES } from "./site.ts";
import type { Stage } from "./stage.ts";
import { Names } from "./names.ts";
import { REGION_OF, type RegionKey } from "../core/regions.ts";
import { localLook } from "../avatar.ts";
import { localIn } from "../core/rpg.ts";
import { at as height, plan } from "./plan.ts";
import { cottage, LAMPS, prop, town, villager } from "./towns.ts";
import { limbs, makeTraveler, statue, twin } from "./travelers.ts";
import { vehicle } from "./vehicles.ts";
import { t as say } from "../i18n.ts";

/** The spaces are stepping stones in the street now, not the picture itself */
const THICK = 0.09, radius = (k: SpaceKind) => (k === "start" ? 0.5 : k === "city" ? 0.48 : k === "stop" ? 0.44 : 0.33);
export const wide = (id: number) => BOARD[id].kind === "start" || BOARD[id].kind === "city";
export const site = (id: number) => { const [x, z] = SITES[id]; return new THREE.Vector3(x, Math.max(0.12, groundAt(...lonlat(x, z))) + 0.1, z); };
/** Landmarks tower over the towns, to be seen from the next one */
const UPSIZE = 1.42, SPREAD = 1.16;

function pill(name: string, fill: string, ink: string, glyph?: keyof typeof GLYPH) {
  const c = document.createElement("canvas"), g = c.getContext("2d")!, f = `800 54px ${FONT}`; g.font = f; const pad = glyph ? 78 : 30, w = Math.ceil(g.measureText(name).width) + pad + 30; c.width = w + 12; c.height = 100; g.font = f; g.lineWidth = 6; g.strokeStyle = "#ffffff"; g.fillStyle = fill; g.beginPath(); g.roundRect(6, 6, w, 88, 28); g.fill(); g.stroke(); g.fillStyle = ink; g.textBaseline = "middle"; g.fillText(name, pad + 6, 54); if (glyph) { g.save(); g.translate(20, 22); g.scale(2.3, 2.3); g.fill(new Path2D(GLYPH[glyph]), "evenodd"); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { t, r: c.width / c.height };
}
/** The name of a town, set in the sky above it like a chapter: large letters, a thin line, no board. A stamp that is still missing has its sign beside the name. */
function board(name: string, o: { color: string; glyph?: keyof typeof GLYPH; done?: boolean }) {
  const c = document.createElement("canvas"), g = c.getContext("2d")!, f = `900 74px "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP","Noto Serif CJK JP",Georgia,serif`; g.font = f; g.letterSpacing = "6px"; const pad = o.glyph ? 92 : 30, w = Math.ceil(g.measureText(name).width) + pad + 34, H = 150; c.width = w; c.height = H; const y = 62;
  const G = g.createLinearGradient(0, 0, w, 0); G.addColorStop(0, "rgba(8,40,56,0)"); G.addColorStop(0.2, "rgba(8,40,40,.16)"); G.addColorStop(0.8, "rgba(8,40,40,.16)"); G.addColorStop(1, "rgba(8,40,56,0)"); g.fillStyle = G; g.fillRect(0, 8, w, 104);
  const L = g.createLinearGradient(0, 0, w, 0); L.addColorStop(0, "rgba(255,253,244,0)"); L.addColorStop(0.25, "rgba(255,253,244,.95)"); L.addColorStop(0.75, "rgba(255,253,244,.95)"); L.addColorStop(1, "rgba(255,253,244,0)"); g.fillStyle = L; g.fillRect(0, 112, w, 3); g.fillStyle = "#fffdf4"; g.beginPath(); g.moveTo(w / 2, 104); g.lineTo(w / 2 + 10, 113.5); g.lineTo(w / 2, 123); g.lineTo(w / 2 - 10, 113.5); g.fill();
  if (o.glyph) { g.fillStyle = o.color; g.beginPath(); g.arc(56, y, 31, 0, 7); g.fill(); g.strokeStyle = "#fffdf4"; g.lineWidth = 3; g.stroke(); g.fillStyle = "#fff"; g.save(); g.translate(56 - 20, y - 20); g.scale(1.68, 1.68); g.fill(new Path2D(GLYPH[o.glyph]), "evenodd"); g.restore(); }
  g.font = f; g.letterSpacing = "6px"; g.textBaseline = "middle"; g.shadowColor = "rgba(4,28,42,.9)"; g.shadowBlur = 12; g.fillStyle = o.done ? "#d9efe9" : "#fffdf4"; g.fillText(name, pad, y + 2); g.fillText(name, pad, y + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { t, r: c.width / c.height };
}
const boards = (p: (typeof PLACES)[number]) => { const c = p.kind === "city", glyph = c ? ("city" as const) : p.kind === "start" ? ("start" as const) : undefined, color = KIND[p.kind].color; return [board(say(p.name), { color, glyph }), c ? board(say(p.name), { color: "#4d9a55", glyph, done: true }) : null] as const; };
/** The mark over a local: gold with "!" when there is a quest, white with dots when there is only a chat */
function bubble(quest: boolean) { const c = document.createElement("canvas"); c.width = 128; c.height = 144; const g = c.getContext("2d")!; g.lineWidth = 9; g.lineJoin = "round"; g.strokeStyle = quest ? "#7a4b00" : "#4a4458"; g.fillStyle = quest ? "#ffcb3d" : "#ffffff"; g.beginPath(); g.roundRect(10, 8, 108, 96, 34); g.moveTo(50, 104); g.lineTo(64, 134); g.lineTo(80, 104); g.stroke(); g.fill(); g.fillStyle = quest ? "#5b3500" : "#4a4458"; if (quest) { g.font = `900 92px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("!", 64, 62); } else for (const x of [38, 64, 90]) { g.beginPath(); g.arc(x, 56, 8.5, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { t, r: 128 / 144 }; }
function sprite(p: { t: THREE.Texture; r: number }) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: p.t, transparent: true, toneMapped: false, depthTest: false, depthWrite: false, fog: false })); s.center.set(0.5, 0); s.renderOrder = 10; s.userData.r = p.r; s.frustumCulled = false; s.layers.set(1); return s; }

export class BoardView {
  group = new THREE.Group(); private stage: Stage; private t = 0; private marks: { o: THREE.Mesh }[] = [];
  private signs: { id: number; s: THREE.Sprite; at: THREE.Vector3; top: number; todo?: THREE.Texture; done?: THREE.Texture }[] = []; private hots = new Map<string, { g: THREE.Group; s: THREE.Sprite; k: number; on: boolean }>();
  private chunks: { m: THREE.Mesh; x: number; z: number }[] = []; private rings: THREE.InstancedMesh; private pin = new THREE.Group(); private pinAt: THREE.Vector3 | null = null; private traffic: { o: THREE.Object3D; w: Way; sec: number; off: number; air: boolean }[] = []; private floats: THREE.Object3D[] = [];
  constructor(stage: Stage) {
    this.stage = stage; this.group.add(this.names.mesh); LOD.k = stage.lite ? 0.4 : 0.7; this.tiles(); this.roads(); this.places(); this.people(); this.moving(); LOD.k = 1;
    this.rings = new THREE.InstancedMesh(new THREE.TorusGeometry(0.6, 0.028, 6, 36).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffe2a0", toneMapped: false }), 64); this.rings.count = 0; this.rings.frustumCulled = false; this.group.add(this.rings);
    const k = new Kit(); k.add(new THREE.ConeGeometry(0.15, 0.42, 4).rotateX(Math.PI), "#fff3c9", 0, 0.21, 0).add(new THREE.ConeGeometry(0.15, 0.16, 4), "#ffffff", 0, 0.5, 0); this.pin.add(k.mesh()); this.pin.visible = false; this.group.add(this.pin); stage.scene.add(this.group); stage.every((dt) => this.update(dt));
  }
  private names = new Names();
  
  /** Writes all names on the board again, after a change of language */
  relabel() {
    this.names.write();
    const swap = (s: THREE.Sprite, p: { t: THREE.Texture; r: number }) => { s.material.map = p.t; s.material.needsUpdate = true; s.userData.r = p.r; };
    for (const g of this.signs) { const p = BOARD[g.id].place!, was = g.done && g.s.material.map === g.done, [a, b] = boards(p); g.todo?.dispose(); g.done?.dispose(); g.todo = a.t; g.done = b?.t; swap(g.s, was && b ? b : a); }
    for (const x of this.hots.values()) { x.s.material.map?.dispose(); swap(x.s, pill(say("HOT SPOT"), "#e02440", "#ffe9a8", "hot")); }
  }
  /* All spaces are two draw calls: one worn stone for all, and one picture sheet for what is carved into them. Only the ones in view are sent. */
  private rim!: THREE.InstancedMesh; private cap!: THREE.InstancedMesh; private cell!: THREE.InstancedBufferAttribute; private dips = new Float32Array(BOARD.length); private kinds = [...new Set(BOARD.map((s) => s.kind))]; private shown = "";
  /** the signs on the stones always stand upright for the camera */
  private turn = { value: new THREE.Vector2(1, 0) };
  private tiles() {
    const c = document.createElement("canvas"), g = c.getContext("2d")!, n = 4, S = 256; c.width = c.height = n * S; this.kinds.forEach((k, i) => g.drawImage(drawStep(k, S), (i % n) * S, Math.floor(i / n) * S)); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const k = new Kit(); k.of.set("#6b6857", M.rock); k.add(new THREE.LatheGeometry([[0.86, -THICK], [1, -THICK * 0.55], [1, -THICK * 0.2], [0.94, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 18), "#6b6857"); const worn = (g: THREE.BufferGeometry) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), w = 1 + 0.05 * Math.sin(a * 3 + 0.6) + 0.035 * Math.sin(a * 7 + 1); p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * w); } return g; }; this.rim = new THREE.InstancedMesh(worn(k.mesh().geometry), PAINT, BOARD.length);
    const cg = new THREE.CircleGeometry(0.95, 20).rotateX(-Math.PI / 2).translate(0, 0.004, 0); this.cell = new THREE.InstancedBufferAttribute(new Float32Array(BOARD.length * 2), 2); cg.setAttribute("cell", this.cell); const m = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.92, envMapIntensity: 0.2 }); m.customProgramCacheKey = () => "steps"; m.onBeforeCompile = (s) => { s.uniforms.turn = this.turn; s.vertexShader = "attribute vec2 cell; uniform vec2 turn;\n" + s.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\n{ vec2 e=uv-.5; vMapUv=(vec2(e.x*turn.x+e.y*turn.y,e.y*turn.x-e.x*turn.y)*.97+.5+cell)*.25; }"); };
    this.cap = new THREE.InstancedMesh(worn(cg), m, BOARD.length); this.rim.castShadow = false; this.rim.receiveShadow = this.cap.receiveShadow = true; this.rim.frustumCulled = this.cap.frustumCulled = false; this.group.add(this.rim, this.cap);
  }
  private lay(force = false) {
    const st = this.stage, ids: number[] = []; for (const s of BOARD) { const p = SPOT[s.id]; if (st.sees(p.x, p.y, p.z, 0.8)) ids.push(s.id); } const key = ids.join(); if (!force && key === this.shown) return; this.shown = key;
    const o = new THREE.Object3D(); ids.forEach((id, i) => { const k = BOARD[id].kind, r = radius(k), p = SPOT[id], q = this.kinds.indexOf(k); o.position.set(p.x, p.y - this.dips[id], p.z); o.scale.set(r, 1, r); o.updateMatrix(); this.rim.setMatrixAt(i, o.matrix); this.cap.setMatrixAt(i, o.matrix); this.cell.setXY(i, q % 4, 3 - Math.floor(q / 4)); }); this.rim.count = this.cap.count = ids.length; this.rim.instanceMatrix.needsUpdate = this.cap.instanceMatrix.needsUpdate = this.cell.needsUpdate = true;
  }
  private roads() {
    const cell = new Map<string, THREE.BufferGeometry[]>(), put = (g: THREE.BufferGeometry | null, p: THREE.Vector3) => { if (!g) return; const k = Math.round(p.x / 9) + "," + Math.round(p.z / 9); cell.set(k, [...(cell.get(k) ?? []), g]); }, build = (p: THREE.Vector3, f: (k: Kit) => void) => { const k = new Kit(); f(k); if (!k.empty) put(k.mesh().geometry, p); };
    const each = (P: THREE.Vector3[], n: number, f: (q: THREE.Vector3[]) => THREE.BufferGeometry | null) => { for (let i = 0; i < P.length - 1; i += n) { const q = P.slice(i, i + n + 1); if (q.length > 1) put(f(q), q[q.length >> 1]); } }, WOOD = "#68452e", DARK = "#4a3323";
    // paths of trodden earth with old stones in them; over water they become wooden bridges
    const wet = new Set(bridgeParts().flat()); for (const P of roadLines()) { let part: THREE.Vector3[] = []; const flush = () => { if (part.length > 1) { each(part, 10, (q) => strip(q, [[-0.98, -0.3], [-0.5, -0.01], [-0.3, 0.022], [-0.08, 0.004], [0.14, 0.006], [0.32, 0.024], [0.5, -0.01], [0.98, -0.3]], "#6b573f", M.earth, 0.5)); each(part, 16, (q) => cobbles(q, 0.36, 0.024)); } }; P.forEach((p, i) => { part.push(p); if (wet.has(p) || i === P.length - 1) { if (part.some((q) => !wet.has(q))) flush(); part = [p]; } }); }
    for (const P of bridgeParts()) {
      each(P, 12, (q) => planks(q, 0.33, 0.022)); each(P, 16, (q) => strip(q, [[-0.33, -0.1], [-0.33, -0.012], [0.33, -0.012], [0.33, -0.1]], "#1d1510", M.wood));
      for (const s of [-1, 1]) { each(P, 12, (q) => strip(q, [[s * 0.4 - 0.022, 0.24], [s * 0.4 - 0.022, 0.285], [s * 0.4 + 0.022, 0.285], [s * 0.4 + 0.022, 0.24]], DARK, M.wood)); each(P, 12, (q) => strip(q, [[s * 0.4, 0.12], [s * 0.4 + 0.012, 0.145], [s * 0.4, 0.15]], "#a08a62", M.cloth));
        for (let i = 0; i < P.length; i += 4) { const d = P[Math.min(P.length - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]), l = Math.hypot(d.x, d.z) || 1, x = P[i].x - (d.z / l) * s * 0.4, z = P[i].z + (d.x / l) * s * 0.4, a = Math.atan2(d.x, d.z); build(P[i], (k) => { k.floor = P[i].y - 9; k.box(0.06, 0.44, 0.06, WOOD, x, P[i].y - 0.08, z, a).box(0.075, 0.03, 0.075, "#4b4a46", x, P[i].y + 0.2, z, a, M.metal); }); } }
    }
    // legs: two posts with a brace, green where the water reaches them
    for (const p of PILLARS) build(p, (k) => { k.floor = -0.12; for (const s of [-1, 1]) k.bar([p.x + s * 0.34, -0.4, p.z], [p.x + s * 0.24, p.y - 0.06, p.z], 0.075, WOOD, 0.06, 7); k.bar([p.x - 0.32, 0.02, p.z], [p.x + 0.27, p.y - 0.16, p.z], 0.035, DARK, 0.035, 5).box(0.72, 0.08, 0.12, DARK, p.x, p.y - 0.17, p.z); });
    // cottages, fields and the things beside the spaces go into the same pieces, so they cost no extra draw calls
    for (const l of plan().lots) if (l.town < 0) build(new THREE.Vector3(l.x, 0, l.z), (k) => cottage(k, l)); for (const p of plan().props) build(new THREE.Vector3(p.x, 0, p.z), (k) => prop(k, BOARD[p.id].kind, p.id, p.x, p.z));
    for (const l of RAILS) for (let i = 0; i < l.length - 1; i++) { const P = track(l[i], l[i + 1]).slice(3, -3); for (let q = 2; q < P.length - 2; q += 2) { const d = P[q + 1].clone().sub(P[q - 1]); build(P[q], (k) => { k.floor = P[q].y - 9; k.box(0.34, 0.04, 0.09, WOOD, P[q].x, P[q].y - 0.02, P[q].z, Math.atan2(d.x, d.z)); }); } for (const s of [-1, 1]) each(P, 16, (q) => strip(q, [[s * 0.1 - 0.018, 0.01], [s * 0.1 - 0.018, 0.055], [s * 0.1 + 0.018, 0.055], [s * 0.1 + 0.018, 0.01]], "#5a5f66", M.metal)); }
    for (const [k, G] of cell) { const [x, z] = k.split(",").map((v) => Number(v) * 9), m = thin(new THREE.Mesh(mergeGeometries(G), PAINT)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.group.add(m); this.chunks.push({ m, x, z }); }
    const o = new THREE.Object3D(), D: THREE.Matrix4[] = []; for (const f of FERRIES) { const P = lane(f.a, f.b), w: Way = { len: P.length * 0.2, at: (t, q = new THREE.Vector3()) => { const u = t * (P.length - 1), i = Math.min(P.length - 2, Math.floor(u)); return q.copy(P[i]).lerp(P[i + 1], u - i); } }, L = P.reduce((n, p, i) => (i ? n + p.distanceTo(P[i - 1]) : 0), 0), n = Math.floor(L / 0.62); for (let i = 0; i < n; i++) { drive(o, w, (i + 0.5) / n, true); o.scale.set(1, 1, 1); o.position.y = 0.05; o.updateMatrix(); D.push(o.matrix.clone()); } }
    const dash = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.06, 0.24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#c8dcd6", transparent: true, opacity: 0.4, depthWrite: false }), D.length); D.forEach((m, i) => dash.setMatrixAt(i, m)); dash.frustumCulled = false; this.group.add(dash);
  }
  private places() {
    for (const p of PLACES) {
      const id = placeId(p.key), at = site(id), toy = sight(p.key);
      const [todo, done] = boards(p), s = sprite(todo); this.group.add(s); this.signs.push({ id, s, at, top: toy.top * UPSIZE + 0.1, todo: todo.t, done: done?.t });
      { const T = plan(), t = PLACES.indexOf(p), c = SPOT[id], f = T.folk[t], ways = roadLines().flatMap((P) => P.filter((q) => { const d = Math.hypot(q.x - c.x, q.z - c.z); return d > 0.9 && d < 1.5; }).map((q): [number, number] => [q.x, q.z])), m = town(T.lots.filter((l) => l.town === t), c.x, c.y, c.z, REGION_OF[id], LAMPS(c.x, c.z, [...ways, [f.x, f.z]]), T.piers.find((q) => q.town === t)).join(toy.k, at.x, at.y, at.z, 0, SPREAD, UPSIZE).mesh(); thin(m); m.frustumCulled = false; this.group.add(m); this.towns.push({ m, x: c.x, z: c.z }); }
      if (id === START) continue; const g = new THREE.Group(), beam = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.42, 4.2, 28, 1, true).translate(0, 2.1, 0), new THREE.MeshBasicMaterial({ color: "#ffd9a0", transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, alphaMap: fade() })), h = sprite(pill(say("HOT SPOT"), "#e02440", "#ffe9a8", "hot")); beam.frustumCulled = false; g.add(beam); g.position.copy(SPOT[id]); g.visible = h.visible = false; this.group.add(g, h); this.hots.set(p.key, { g, s: h, k: 0, on: false });
    }
  }
  private towns: { m: THREE.Mesh; x: number; z: number }[] = []; private folk: { id: number; region: RegionKey; at: THREE.Vector3; s: THREE.Sprite; g: THREE.Group | null; b: THREE.Mesh | null }[] = []; private stone = new Map<RegionKey, THREE.BufferGeometry>(); private kin = new Map<RegionKey, THREE.Group>(); private crowd: THREE.InstancedMesh[] = []; private mk!: { quest: ReturnType<typeof bubble>; chat: ReturnType<typeof bubble> };
  /** Where the active traveler stands: the local there turns round and waves */
  guest: { id: number; at: THREE.Vector3 } | null = null;
  /** The locals, one in the square of every town, and the people of the town */
  private people() {
    this.mk = { quest: bubble(true), chat: bubble(false) }; for (const f of plan().folk) { const s = sprite(this.mk.chat), at = new THREE.Vector3(f.x, SPOT[f.id].y - 0.05, f.z); s.renderOrder = 9; this.group.add(s); this.folk.push({ id: f.id, region: REGION_OF[f.id], at, s, g: null, b: null }); }
    const n = Math.ceil(plan().walks.length / 6) + 1; for (let i = 0; i < 6; i++) { const m = new THREE.InstancedMesh(villager(i), PAINT, n); m.castShadow = !this.stage.lite; m.frustumCulled = false; this.group.add(m); this.crowd.push(m); }
  }
  /** Regions whose local has a quest to give or to finish */
  news(regions: string[]) { for (const f of this.folk) { const m = regions.includes(f.region) ? this.mk.quest.t : this.mk.chat.t; if (f.s.material.map !== m) { f.s.material.map = m; f.s.material.needsUpdate = true; } } }
  folkAt(id: number) { return this.folk.find((f) => f.id === id)?.at ?? null; }
  private live(dt: number) {
    const st = this.stage, D = st.dist, T = this.t, near = !st.mapMode && D < 26; let made = false;
    for (const f of this.folk) {
      const d = Math.hypot(f.at.x - st.focus.x, f.at.z - st.focus.z), on = near && d < D * (st.lite ? 1.4 : 2) && st.sees(f.at.x, 0.6, f.at.z, 0.9) && !st.close(f.at.x, 0.6, f.at.z); const here = this.guest?.id === f.id; if (on && (here ? !f.g : !f.b) && !made) { made = true; let k = this.kin.get(f.region); if (!k) { LOD.k = st.lite ? 0.38 : 0.55; this.kin.set(f.region, (k = makeTraveler(0, localLook(localIn(f.region))))); LOD.k = 1; } let m: THREE.Object3D; if (here) m = f.g = twin(k); else { let q = this.stone.get(f.region); if (!q) this.stone.set(f.region, (q = statue(k).geometry)); m = f.b = new THREE.Mesh(q, BODY); plain(f.b); f.b.receiveShadow = true; f.b.castShadow = !this.stage.lite; } m.position.copy(f.at); m.scale.setScalar(1.3); m.traverse((o) => (o.frustumCulled = false)); m.rotation.y = f.at.x > SPOT[f.id].x ? -0.5 : 0.5; this.group.add(m); }
      if (f.b) { f.b.visible = on && !(here && f.g); const y = f.at.x > SPOT[f.id].x ? -0.4 : 0.4; if (f.b.visible) { f.b.rotation.set(0, y + Math.sin(T * 0.5 + f.id) * 0.25, Math.sin(T * 1.6 + f.id) * 0.025); f.b.position.y = f.at.y + Math.abs(Math.sin(T * 1.6 + f.id)) * 0.015; } }
      if (f.g) { f.g.visible = on && here; if (on && here) { const l = limbs(f.g), z = f.id * 1.7, want = here ? Math.atan2(this.guest!.at.x - f.at.x, this.guest!.at.z - f.at.z) * 0.55 : f.at.x > SPOT[f.id].x ? -0.4 : 0.4, w = here ? 1 : Math.max(0, Math.sin(T * 0.5 + z)) ** 6, a = l.arms[1]; f.g.rotation.y += (want - f.g.rotation.y) * Math.min(1, dt * 4); l.inner.position.y = Math.abs(Math.sin(T * 1.6 + z)) * 0.012; l.head.rotation.z = Math.sin(T * 0.9 + z) * 0.06; a.rotation.z += (l.rest + w * (2.35 + Math.sin(T * 9) * 0.22) - a.rotation.z) * Math.min(1, dt * 9); l.lids.visible = (T + z) % 3.7 < 0.13; } }
      const h = (D * 34) / st.f, a = near && this.signsOn ? Math.max(0, Math.min(1, (D * 0.85 - d) / (D * 0.25))) * Math.max(0, Math.min(1, (f.at.distanceTo(st.camera.position) / D - 0.72) / 0.1)) : 0; f.s.visible = a > 0.02; f.s.material.opacity = a; f.s.position.copy(f.at); f.s.position.y += 1.42 + Math.abs(Math.sin(T * 2.2 + f.id)) * 0.08; f.s.scale.set(h * f.s.userData.r, h, 1);
    }
    const n = [0, 0, 0, 0, 0, 0], o = new THREE.Object3D(); if (near) plan().walks.forEach((w, i) => { const k = i % 6; if (Math.hypot(w.a[0] - st.focus.x, w.a[1] - st.focus.z) > D * 1.7 || st.close(w.a[0], 0.6, w.a[1]) || !st.sees(w.a[0], 0.4, w.a[1], 1)) return; const q = (T * 0.045 + (w.seed % 100) / 100) % 1, u = q < 0.35 ? q / 0.35 : q < 0.5 ? 1 : q < 0.85 ? 1 - (q - 0.5) / 0.35 : 0, go = q < 0.35 || (q >= 0.5 && q < 0.85), dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], x = w.a[0] + dx * u, z = w.a[1] + dz * u, back = q >= 0.5; o.position.set(x, height(x, z) + (go ? Math.abs(Math.sin(T * 7 + i)) * 0.045 : 0), z); o.rotation.set(0, go ? Math.atan2(back ? -dx : dx, back ? -dz : dz) : Math.sin(T * 0.4 + i) * 0.5, go ? Math.sin(T * 7 + i) * 0.06 : 0); o.scale.setScalar(1.12); o.updateMatrix(); this.crowd[k].setMatrixAt(n[k]++, o.matrix); }); this.crowd.forEach((m, k) => { m.count = n[k]; m.visible = n[k] > 0; m.instanceMatrix.needsUpdate = true; });
  }
  /** Trains, ships and planes that belong to the scenery */
  private moving() {
    const add = (mode: Mode, a: string, b: string, off: number) => { const w = rideWay(mode, placeId(a), placeId(b)), o = vehicle(mode); o.scale.setScalar(mode === "plane" ? 0.62 : 0.78); this.group.add(o); this.traffic.push({ o, w, sec: w.len / (mode === "plane" ? 1.5 : mode === "train" ? 1.1 : 0.55), off, air: mode === "plane" }); };
    add("train", "madrid", "beijing", 0.2); add("train", "cairo", "capetown", 0.5); add("train", "newyork", "losangeles", 0.7); add("train", "perth", "cairns", 0.4); add("ferry", "start", "newyork", 0.3); add("ferry", "dakar", "rio", 0.6); add("ferry", "manila", "tokyo", 0.1); add("ferry", "perth", "capetown", 0.5); add("ferry", "honolulu", "losangeles", 0.8); add("plane", "tokyo", "paris", 0.1); add("plane", "rio", "dubai", 0.6); add("plane", "sydney", "losangeles", 0.35);
    for (const p of PLACES) if (p.modes.includes("balloon")) { const id = placeId(p.key), a = SPOT[id], s = site(id), o = vehicle("balloon"), d = a.clone().sub(s).setY(0).normalize(), q = new THREE.Vector3(-d.z, 0, d.x); o.scale.setScalar(0.62); o.position.copy(s).addScaledVector(q, 1.5).addScaledVector(d, -0.4); o.position.y = Math.max(o.position.y, Math.max(0, groundAt(...lonlat(o.position.x, o.position.z)))) + 0.55; o.userData.y = o.position.y; this.group.add(o); this.floats.push(o); }
  }
  /** k = 0..1: the tile dips under a landing */
  bump(id: number, k: number) { this.dips[id] = k * 0.09; this.lay(true); }
  /** City signs: orange while the stamp is missing, white once it is collected */
  needs(stamps: string[]) { for (const g of this.signs) if (g.done) { const m = g.s.material, t = stamps.includes(BOARD[g.id].place!.key) ? g.done : g.todo!; if (m.map !== t) { m.map = t; m.needsUpdate = true; } } }
  /** Marks the best next stamp */
  /* ---- signals: a thin cyan light with a white core. The ring has the colour of the region. It beats faster when the traveler is close. ---- */
  private lights: { g: THREE.Group; beam: THREE.Mesh; core: THREE.Mesh; ring: THREE.Mesh; orb: THREE.Mesh; id: number; near: number; k: number; t: number }[] = [];
  private light() {
    const g = new THREE.Group(), M = (c: string, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }), beam = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 7, 20, 1, true).translate(0, 3.5, 0), M("#00c8e6")), core = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 7.5, 10, 1, true).translate(0, 3.75, 0), M("#e8fdff")), ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2).translate(0, 0.07, 0), M("#00E5FF")), orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: "#dffcff", toneMapped: false }));
    (beam.material as THREE.MeshBasicMaterial).alphaMap = (core.material as THREE.MeshBasicMaterial).alphaMap = fade(); orb.position.y = 1.5; g.add(beam, core, ring, orb); g.traverse((o) => (o.frustumCulled = false)); g.visible = false; g.renderOrder = 6; this.group.add(g); const x = { g, beam, core, ring, orb, id: -1, near: 0, k: 0, t: 0 }; this.lights.push(x); return x;
  }
  signals(list: { id: number; near: number; tint: string }[]) {
    while (this.lights.length < list.length) this.light(); this.lights.forEach((l, i) => { const x = list[i]; l.near = x?.near ?? 0; if (!x) return; if (l.id !== x.id) { l.id = x.id; l.k = 0; l.g.position.copy(SPOT[x.id]); } (l.ring.material as THREE.MeshBasicMaterial).color.set(x.tint).lerp(new THREE.Color("#00E5FF"), 0.4); });
  }
  /** The traveler stands on it: one big ring runs out over the ground */
  async found(id: number, tint: string) {
    const l = this.lights.find((x) => x.id === id) ?? this.light(); l.id = id; l.near = 4; l.k = 1; l.g.position.copy(SPOT[id]); const M = new THREE.MeshBasicMaterial({ color: "#aef6ff", transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), wave = [0, 1].map((i) => { const m = new THREE.Mesh(new THREE.RingGeometry(i ? 0.8 : 0.93, 1, 72).rotateX(-Math.PI / 2), M.clone()); if (i) (m.material as THREE.MeshBasicMaterial).color.set(tint); m.position.copy(SPOT[id]); m.position.y += 0.1; m.frustumCulled = false; m.renderOrder = 7; this.group.add(m); return m; });
    await this.stage.tween(1.5, (t) => wave.forEach((m, i) => { const e = Math.max(0, Math.min(1, t * 1.25 - i * 0.22)); m.scale.setScalar(0.2 + e * 5.5); (m.material as THREE.MeshBasicMaterial).opacity = (1 - e) * 0.95; })); wave.forEach((m) => { this.group.remove(m); m.geometry.dispose(); (m.material as THREE.Material).dispose(); }); M.dispose();
  }
  private glow(dt: number, D: number) {
    for (const l of this.lights) {
      l.k += ((l.near ? 1 : 0) - l.k) * Math.min(1, dt * 3); l.g.visible = l.k > 0.02 && this.signsOn; if (!l.g.visible) continue; l.t = (l.t + dt / (BLINK[l.near as 0] || 1.4)) % 1; const s = [0.35, 0.5, 0.7, 0.9, 1][l.near] * l.k, p = 0.72 + 0.28 * Math.cos(l.t * Math.PI * 2), w = Math.max(1, D * 0.05), o = (m: THREE.Mesh, v: number) => ((m.material as THREE.MeshBasicMaterial).opacity = v);
      o(l.beam, 0.5 * s * p); o(l.core, 0.95 * s * p); o(l.ring, s * (1 - l.t)); l.ring.scale.setScalar((0.3 + l.t * 1.25) * Math.min(2, w)); l.beam.scale.set(w, Math.min(1.8, w), w); l.core.scale.set(w, Math.min(1.8, w), w); l.orb.rotation.y += dt * 1.4; l.orb.position.y = 1.5 * Math.min(1.6, w) + Math.sin(l.orb.rotation.y) * 0.08; l.orb.scale.setScalar(w * (0.8 + 0.3 * p));
    }
  }
  target(id: number | null) { this.pinAt = id === null ? null : SPOT[id]; this.pin.visible = id !== null; }
  hot(keys: string[]) { for (const [k, h] of this.hots) h.on = keys.includes(k); }
  /** Rings on the spaces a move can end on */
  ends(ids: number[], color = "#ffffff") { this.rings.count = Math.min(64, ids.length); (this.rings.material as THREE.MeshBasicMaterial).color.set(color === "#ffffff" ? "#ffe2a0" : color); this.ringIds = ids.slice(0, 64); this.turnRings(); } private ringIds: number[] = [];
  private turnRings() { const o = new THREE.Object3D(); this.ringIds.forEach((id, i) => { o.position.copy(SPOT[id]); o.position.y += 0.08; o.scale.setScalar((radius(BOARD[id].kind) / 0.54) * (1 + Math.sin(this.t * 5) * 0.05) * 1.12); o.updateMatrix(); this.rings.setMatrixAt(i, o.matrix); }); this.rings.instanceMatrix.needsUpdate = true; }
  /** Coloured lines on the map: roads at a fork, or the way of a ride */
  roadsTo(list: { ids: number[]; color: string }[]) { this.unmark(); for (const l of list) this.mark(trail(walkWay(l.ids), l.color, 0.1)); }
  rideTo(mode: Mode, from: number, to: string[]) { this.unmark(); for (const k of to) this.mark(trail(rideWay(mode, from, placeId(k)), MODE[mode].color, 0.09, true, 0.2)); }
  unmark() { for (const { o } of this.marks) { this.group.remove(o); o.geometry.dispose(); (o.material as THREE.Material).dispose(); } this.marks = []; }
  private mark(o: THREE.Mesh) { this.group.add(o); this.marks.push({ o }); }
  signsOn = true;
  private update(dt: number) {
    this.t += dt; this.turn.value.set(Math.cos(this.stage.heading), Math.sin(this.stage.heading)); this.names.strength(this.stage.mapMode ? 1 : 0); this.live(dt); this.lay(); const near = (m: THREE.Mesh, x: number, z: number, r: number) => (m.castShadow = !this.stage.mapMode && Math.hypot(x - this.stage.focus.x, z - this.stage.focus.z) < r); const here = (x: number, z: number, r: number) => this.stage.mapMode || Math.hypot(x - this.stage.focus.x, z - this.stage.focus.z) < this.stage.dist * (this.stage.lite ? 2.35 : 2.9) + r; /* the rest is lost in the haze */ for (const c of this.towns) { c.m.visible = here(c.x, c.z, 3) && this.stage.sees(c.x, 0.8, c.z, 4.6); near(c.m, c.x, c.z, 6); } const T = this.t, st = this.stage, D = st.dist; for (const { o } of this.marks) (o.material as THREE.ShaderMaterial).uniforms.time.value = T; if (this.ringIds.length) this.turnRings();
    for (const c of this.chunks) { c.m.visible = here(c.x, c.z, 6.4) && st.sees(c.x, 0.5, c.z, 6.4); near(c.m, c.x, c.z, 7); } for (const r of this.traffic) { const u = (T / r.sec + r.off * 2) % 2, back = u > 1, t = 0.03 + (back ? 2 - u : u) * 0.94, w: Way = back ? { len: r.w.len, at: (x, o) => r.w.at(1 - x, o) } : r.w; drive(r.o, w, back ? 1 - t : t); const e = Math.min(1, Math.min(t - 0.03, 0.97 - t) * 14); r.o.scale.setScalar(Math.max(0.001, (r.air ? 0.62 : 0.78) * e)); }
    this.floats.forEach((o, i) => { o.position.y = o.userData.y + Math.sin(T * 0.9 + i) * 0.12; o.rotation.y = T * 0.15 + i; o.visible = st.sees(o.position.x, 1.5, o.position.z, 1.6); }); for (const r of this.traffic) r.o.visible = r.o.visible && st.sees(r.o.position.x, r.o.position.y, r.o.position.z, 1.6);
    this.glow(dt, D);
    if (this.pinAt) { this.pin.position.copy(this.pinAt); this.pin.position.y += 2 + Math.abs(Math.sin(T * 2.6)) * 0.25; this.pin.rotation.y = Math.sin(T) * 0.4; this.pin.scale.setScalar(Math.max(1, D * 0.045)); }
    // signs keep a readable size; far ones step back so the picture stays calm
    const h = (D * (st.mapMode ? 34 : 50)) / st.f, up = new THREE.Vector3().setFromMatrixColumn(st.camera.matrixWorld, 1); for (const g of this.signs) { const d = Math.hypot(g.at.x - st.focus.x, g.at.z - st.focus.z), a = !this.signsOn ? 0 : st.mapMode ? 1 : Math.max(0, Math.min(1, (D * 0.8 - d) / (D * 0.2))) * Math.max(0, Math.min(1, (g.at.distanceTo(st.camera.position) / D - 0.84) / 0.1)), hot = this.hots.get(BOARD[g.id].place!.key); g.s.visible = a > 0.02 && st.sees(g.at.x, 1.5, g.at.z, 1.5); g.s.material.opacity = a; g.s.scale.set(h * g.s.userData.r, h, 1); g.s.position.copy(g.at); g.s.position.y += g.top; const s = g.todo && g.s.material.map === g.done ? 0.86 : 1; g.s.scale.multiplyScalar(s);
      if (hot) { hot.k += ((hot.on ? 1 : 0) - hot.k) * Math.min(1, dt * 5); hot.g.visible = hot.k > 0.02; hot.s.visible = hot.k > 0.02 && a > 0.02; hot.g.scale.set(1, hot.k * (1 + Math.sin(T * 2.4) * 0.06), 1); hot.s.material.opacity = hot.k * a; hot.s.scale.set(h * hot.s.userData.r * 0.56, h * 0.56, 1); hot.s.position.copy(g.s.position).addScaledVector(up, h * 0.98); } }
    if (st.mapMode && this.signsOn) { // on the wide map a name never covers another one; stamps, START and hot spots come first
      const px = (h * st.f) / D, taken: number[][] = [], rank = (g: (typeof this.signs)[number]) => (this.hots.get(BOARD[g.id].place!.key)?.on ? 0 : g.todo || BOARD[g.id].kind === "start" ? 1 : 2);
      for (const g of [...this.signs].sort((a, b) => rank(a) - rank(b) || a.id - b.id)) { const [x, y] = st.screen(g.s.position), w = (px * g.s.userData.r) / 2, hot = rank(g) === 0, box = [x - w, y - px * (hot ? 1.5 : 0.5), x + w, y + px * 0.5]; if (taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1])) { g.s.visible = false; } else taken.push(box); }
    }
  }
}
let fadeMap: THREE.CanvasTexture | null = null;
function fade() { if (fadeMap) return fadeMap; const c = document.createElement("canvas"); c.width = 4; c.height = 64; const g = c.getContext("2d")!, q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, "#000"); q.addColorStop(1, "#fff"); g.fillStyle = q; g.fillRect(0, 0, 4, 64); return (fadeMap = new THREE.CanvasTexture(c)); }
